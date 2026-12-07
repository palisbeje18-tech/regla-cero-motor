import { walkCycle } from './actuacion.mjs';
import { castRoster, resolverActor } from './castRoster.js';
import { dibujarVestuario, headgearPresets, resolverVestuario } from './costumePresets.js';
import { dibujarCara, expressionPresets } from './faceArt.js';
import { INK, LIMB, clamp, elipse, mix, resolverTinte, segmentos } from './canvasDrawing.js';

export const CANVAS_SIZE = 1024;
export const posePresets = Object.freeze({
  idle: 'Reposo', handOnHip: 'Mano en la cadera', walk: 'Caminar', run: 'Correr',
  pullHeavy: 'Jalar peso', point: 'Señalar', panicHandsUp: 'Brazos al aire',
});

const X=512, FLOOR=888, HEIGHT=316/.44;
const defaults={ costume:undefined, headgear:'none', expression:undefined, pose:'idle', facing:'right', sceneTint:'neutral' };
const lados=[['left',-1],['right',1]];

export function geometriaActor(id) {
  const child=id==='leo';
  const caraAlto=child?HEIGHT*.49:316;
  const piernas=HEIGHT*(child?.19:.22);
  const top=FLOOR-HEIGHT, visibleTop=top+caraAlto, base=FLOOR-piernas;
  // El torso de radio 148 empieza bajo la cabeza. El solape conserva el 34 % visible.
  return {
    cara:{x:X,y:top+caraAlto/2,rx:child?178:165,ry:caraAlto/2},
    torso:{x:X,y:base-148,rx:118,ry:148,visibleTop},
    base, piernas,
  };
}

function postura(pose, side, frente, base, cima, caraY, swing, t) {
  const hombro=[X+side*88,cima+44];
  const esFrente=side===frente;
  if(pose==='handOnHip'&&esFrente)return {hombro,codo:[X+side*159,cima+121],mano:[X+side*87,base-44]};
  if(pose==='point'&&esFrente)return {hombro,codo:[X+side*169,cima+73],mano:[X+side*253,cima+24]};
  if(pose==='panicHandsUp')return {hombro,codo:[X+side*166,cima+18],mano:[X+side*209,caraY+15]};
  if(pose==='pullHeavy'){
    const empuje=Math.sin(t*7)*5;
    return {hombro,codo:[X+frente*(147+side*18),cima+114],mano:[X+frente*(215+side*15),cima+62+side*15+empuje]};
  }
  return {
    hombro,codo:[X+side*133+swing*12,cima+109],
    mano:[X+side*134+swing*36,base-47+swing*14+Math.sin(t*3.1+side)*4],
  };
}

function configuracion(id, opciones) {
  const actor=resolverActor(id,opciones.variation);
  const costume=opciones.costume??actor.costume;
  const headgear=opciones.headgear??'none', expression=opciones.expression??actor.expression;
  const pose=opciones.pose??'idle';
  if(!Object.hasOwn(headgearPresets,headgear))throw new RangeError(`Tocado desconocido: ${headgear}`);
  if(!Object.hasOwn(expressionPresets,expression))throw new RangeError(`Expresión desconocida: ${expression}`);
  if(!Object.hasOwn(posePresets,pose))throw new RangeError(`Pose desconocida: ${pose}`);
  if(opciones.facing!=='left'&&opciones.facing!=='right')throw new RangeError(`Orientación desconocida: ${opciones.facing}`);
  const ropa=resolverVestuario(costume,id);
  const colores=opciones.costumeColors??{};
  return {actor,costume:{...ropa,prenda:colores.prenda??ropa.prenda,
    cuello:colores.cuello??ropa.cuello,pantalon:colores.pantalon??ropa.pantalon},
    headgear,expression,pose,tinte:resolverTinte(opciones.sceneTint)};
}

export class ViralActorRig {
  constructor(THREE, opciones={}) {
    const id=opciones.actor??'teo';
    this.THREE=THREE;
    this.opciones={...defaults,...opciones,actor:id};
    this.config=configuracion(id,this.opciones);
    this.layout=geometriaActor(id);
    this.canvas=document.createElement('canvas');
    this.canvas.width=this.canvas.height=CANVAS_SIZE;
    this.ctx=this.canvas.getContext('2d');
    if(!this.ctx)throw new Error('Este navegador requiere Canvas 2D para dibujar el elenco.');

    this.texture=new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace=THREE.SRGBColorSpace;
    this.texture.anisotropy=8;
    const recorte={map:this.texture,alphaTest:.46,side:THREE.DoubleSide,
      fog:false,transparent:false,depthWrite:true};
    // El volumen y el tinte se pintan en el canvas del reparto. En el modo
    // ilustrado mantienen la paleta aunque cambie la exposición del decorado.
    const material=opciones.colorIlustrado
      ?new THREE.MeshBasicMaterial(recorte)
      :new THREE.MeshStandardMaterial({...recorte,roughness:.78,
        emissiveMap:this.texture,emissive:'#fff3eb',emissiveIntensity:.11});
    material.userData.outlineParameters={visible:false};
    this.group=new THREE.Group();this.group.name=`ViralActor:${id}`;
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),material);
    this.mesh.name='canvas-cutout';
    this.mesh.castShadow=true;this.mesh.receiveShadow=opciones.receiveShadow===true;this.mesh.userData.sinAO=true;
    this.mesh.customDepthMaterial=new THREE.MeshDepthMaterial({map:this.texture,alphaTest:recorte.alphaTest,
      depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
    this.mesh.customDistanceMaterial=new THREE.MeshDistanceMaterial({map:this.texture,alphaTest:recorte.alphaTest,side:THREE.DoubleSide});
    this.group.add(this.mesh);
    this.handSockets={left:new THREE.Object3D(),right:new THREE.Object3D()};
    for(const [name,socket] of Object.entries(this.handSockets)){
      socket.name=`handSocket:${name}`;this.mesh.add(socket);
    }
    this.handSocket=this.handSockets.right;
    this.prop=null;
    this._axis=new THREE.Vector3(0,1,0);this._world=new THREE.Vector3();
    this._cameraWorld=new THREE.Vector3();this._light=new THREE.Vector3();
    this._quaternion=new THREE.Quaternion();this._inverse=new THREE.Quaternion();
    this.size=Number.isFinite(opciones.height)&&opciones.height>0?opciones.height:1.72;
    this._updateSize();
    this.setProp(opciones.prop);
  }

  _updateSize(){
    this.unit=this.size*this.config.actor.scale/HEIGHT;
    this.mesh.geometry.dispose();
    this.mesh.geometry=new this.THREE.PlaneGeometry(CANVAS_SIZE*this.unit,CANVAS_SIZE*this.unit);
  }

  setAppearance(opciones={}) {
    const siguiente={...this.opciones,...opciones};
    const id=siguiente.actor;
    const cambio=id!==this.opciones.actor;
    const cfg=configuracion(id,siguiente);
    this.opciones=siguiente;this.config=cfg;
    const alto=Number.isFinite(siguiente.height)&&siguiente.height>0?siguiente.height:1.72;
    const cambioAlto=alto!==this.size;
    this.size=alto;
    if(cambio){this.layout=geometriaActor(id);this.group.name=`ViralActor:${id}`;}
    if(cambio||cambioAlto)this._updateSize();
    this.mesh.receiveShadow=siguiente.receiveShadow===true;
    if(Object.hasOwn(opciones,'prop'))this.setProp(opciones.prop);
  }

  setProp(prop) {
    if(!prop&&this.prop===null)return;
    const object=prop?.object??prop;
    if(object&&!object.isObject3D)throw new TypeError('El prop debe ser un objeto de Three.js.');
    const hand=prop?.hand??'right';
    if(!Object.hasOwn(this.handSockets,hand))throw new RangeError(`Mano desconocida: ${hand}`);
    if(object===this.prop?.object&&hand===this.prop.hand)return;
    this.prop?.object.removeFromParent();this.prop=null;
    if(!object)return;
    this.handSockets[hand].add(object);this.prop={object,hand};
  }

  render(t,{camera,position,lightDirection,start=0,speed,grips={},elbows={},habla}={}) {
    const c=this.ctx, {actor,costume,headgear,expression,pose,tinte}=this.config;
    const {cara,torso,base,piernas}=this.layout;
    if(position)this.group.position.fromArray(position);
    if(camera){
      this.group.getWorldPosition(this._world);
      camera.getWorldPosition(this._cameraWorld);
      const dx=this._cameraWorld.x-this._world.x,dz=this._cameraWorld.z-this._world.z;
      this._quaternion.setFromAxisAngle(this._axis,Math.atan2(dx,dz));
      this.group.getWorldQuaternion(this._inverse).invert();
      this.mesh.quaternion.copy(this._inverse.multiply(this._quaternion));
    }
    const luz=this._light.set(-.7,.53,.42);
    if(lightDirection){
      this.mesh.getWorldQuaternion(this._inverse).invert();
      luz.copy(lightDirection).applyQuaternion(this._inverse).normalize();
    }
    const frente=this.opciones.facing==='left'?-1:1;
    const velocidad=speed??(pose==='walk'?.94:pose==='run'?1.81:0);
    const locomocion=velocidad?walkCycle(t,velocidad*frente,{inicio:start,zancada:.47}):null;
    const bob=(locomocion?.rebote??0)*305;
    const breath=1+.016*Math.sin(t*3.1+actor.fase);
    const tiempo=((t+actor.fase)%2.5+2.5)%2.5;
    const blink=tiempo<.13?Math.sin(Math.PI*tiempo/.13):0;
    const tilt=frente*(pose==='pullHeavy'?-.36+.025*Math.sin(t*8):pose==='run'?.23:pose==='walk'?.055:0);
    const pies=FLOOR-LIMB/2;
    const pivot=base-24,pivoteActual=pivot-bob;
    const seno=Math.sin(tilt),coseno=Math.cos(tilt);
    const punto=([x,y])=>{
      const dx=x-X,dy=(y-pivot)*breath;
      return [X+dx*coseno-dy*seno,pivoteActual+dx*seno+dy*coseno];
    };
    const envuelto=actor.id==='leo'&&this.opciones.swaddled===true;
    c.clearRect(0,0,CANVAS_SIZE,CANVAS_SIZE);c.lineCap=c.lineJoin='round';
    if(!envuelto)for(const [i,[,side]] of lados.entries()){
      const step=locomocion?.piernas[i];
      const x=X+side*51, ankleX=x+(step?.avance??0)*piernas*.29;
      const y=pies-(step?.vuelo??0)*piernas*(pose==='run'?.37:.28);
      const hip=punto([x,base-18]);
      segmentos(c,[hip,[mix(hip[0],ankleX,.53)-side*(step?.vuelo??0)*13,mix(hip[1],y,.53)],
        [ankleX,y],[ankleX+frente*25,y]]);
    }
    c.save();c.translate(X,pivoteActual);c.rotate(tilt);c.scale(1,breath);c.translate(-X,-pivot);
    const manos=[];
    for(const [name,side] of lados){
      const swing=(locomocion?.brazos??0)*side;
      const {hombro,codo,mano}=postura(pose,side,frente,base,torso.visibleTop,cara.y,swing,t);
      const m=grips[name]??mano,e=elbows[name]??codo;
      if(!envuelto)segmentos(c,[hombro,e,m]);
      manos.push(m);
      const [mx,my]=punto(m);
      const socket=this.handSockets[name];
      socket.position.set((mx-512)*this.unit,(512-my)*this.unit,.023);
      socket.rotation.z=-tilt+(pose==='pullHeavy'?frente*.24:0);
    }
    dibujarVestuario(c,torso,costume,tinte,luz,envuelto);
    if(!envuelto)for(const m of manos)elipse(c,...m,13,13,INK);
    const giroCara=Math.sin(t*2.2+actor.fase)*.014+frente*(expression==='panicked'?.028:.013);
    c.save();c.translate(cara.x,cara.y);c.rotate(giroCara);c.translate(-cara.x,-cara.y);
    dibujarCara(c,actor,cara,tinte,luz,{expression,t,blink,facing:frente,habla,headgear});
    if(this.opciones.foreheadText){
      c.fillStyle='#a92828';c.textAlign='center';c.textBaseline='middle';
      c.font='bold 34px "Trebuchet MS", sans-serif';
      c.fillText(this.opciones.foreheadText,cara.x,cara.y-cara.ry*.57,cara.rx*1.36);
    }
    c.restore();c.restore();
    this.mesh.position.y=((envuelto?base:FLOOR)-512)*this.unit;
    this.texture.needsUpdate=true;this.group.updateMatrixWorld(true);
  }

  handGrip(hand='right',target=new this.THREE.Vector3()){
    return this.handSockets[hand].getWorldPosition(target);
  }

  dispose(){
    this.setProp(null);this.group.removeFromParent();this.mesh.geometry.dispose();
    this.mesh.material.dispose();this.mesh.customDepthMaterial.dispose();
    this.mesh.customDistanceMaterial.dispose();this.texture.dispose();
  }
}

export function crearActor3D(THREE, parent, opciones){
  const rig=new ViralActorRig(THREE,opciones);parent?.add(rig.group);return rig;
}

export { castRoster, expressionPresets };

