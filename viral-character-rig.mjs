import {walkCycle,dirigirMirada} from './actuacion.mjs';

const resolution=1024, size=320, escalaLienzo=resolution/size;
const tinta='#141118', borde=10/escalaLienzo, alambre=9/escalaLienzo;
const centro=160, altura=240, piso=285, arriba=piso-altura;
export const proporcionesCapsula=Object.freeze({cabeza:.44,torso:.34,piernas:.22});
const diametro=altura*proporcionesCapsula.cabeza;
const radio=diametro/2, caraY=arriba+radio;
const hombroY=arriba+diametro, caderaY=piso-altura*proporcionesCapsula.piernas;
const baseRopa={principal:'#3e715c',sombra:'#24463b',pantalon:'#293346',
  cuello:'#87aa82',boton:'#fff1de',cuadros:false};
const expresiones={
  happy_arc:{ojos:'arco',ceja:[0,0],inclinacion:[0,0],boca:'v'},
  smug_half_lid:{ojos:'parpado',ceja:[-3,1],inclinacion:[-2,2],boca:'lado'},
  panicked_wide:{ojos:'grande',ceja:[-9,-9],inclinacion:[-3,3],boca:'o'},
  skeptical:{ojos:'parpado',ceja:[1,-4],inclinacion:[3,-3],boca:'plana'},
  calm:{ojos:'punto',ceja:[0,0],inclinacion:[0,0],boca:'v'},
};
const equivalencias={neutral_skeptical:'skeptical',panicked_sweat:'panicked_wide',
  smug_smile:'smug_half_lid',exhausted:'skeptical',shocked:'panicked_wide'};
const rgba=(hex,alpha)=>{
  const n=parseInt(hex.slice(1),16);
  return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${alpha})`;
};
const mix=(a,b,t)=>a+(b-a)*t;
const cap=x=>Math.max(0,Math.min(1,x));

function forma(c,trazar,relleno,grosor=0){
  c.beginPath();trazar(c);
  if(relleno){c.fillStyle=relleno;c.fill();}
  if(grosor){c.strokeStyle=tinta;c.lineWidth=grosor;c.stroke();}
}
const ovalo=(c,x,y,w,h,color,grosor)=>forma(c,p=>p.ellipse(x,y,w,h,0,0,Math.PI*2),color,grosor);
const segmento=(c,puntos,grosor=alambre)=>forma(c,p=>{
  p.moveTo(...puntos[0]);for(const punto of puntos.slice(1))p.lineTo(...punto);
},null,grosor);
const curva=(c,a,medio,b,grosor)=>forma(c,p=>{
  p.moveTo(...a);p.quadraticCurveTo(...medio,...b);
},null,grosor);

function volumen(c,{x,y,w,h,luz,tinte,sombra,strength=.77}){
  const lado=luz.x>=0?1:-1;
  const sombraX=x-lado*w*.27,sombraY=y+h*.37;
  const g=c.createRadialGradient(sombraX,sombraY,0,sombraX,sombraY,Math.max(w,h)*.64);
  g.addColorStop(0,rgba(sombra,strength*.51));
  g.addColorStop(.58,rgba(sombra,strength*.30));
  g.addColorStop(1,rgba(sombra,0));
  c.fillStyle=g;c.fillRect(x-w*.6,y-h*.6,w*1.2,h*1.2);
  const claroX=x+lado*w*.25,claroY=y-h*(.16+Math.max(0,luz.y)*.12);
  const claro=c.createRadialGradient(claroX,claroY,0,claroX,claroY,Math.max(w,h)*.7);
  claro.addColorStop(0,rgba(tinte,.42));claro.addColorStop(.58,rgba(tinte,.10));claro.addColorStop(1,rgba(tinte,0));
  c.fillStyle=claro;c.fillRect(x-w*.6,y-h*.6,w*1.2,h*1.2);
}

function dibujarCabeza(c,d,e,blink,gaze,luz,tinte,sombra,habla){
  const cara=p=>p.arc(0,0,radio,0,Math.PI*2);
  forma(c,cara,d.piel);
  c.save();c.beginPath();cara(c);c.clip();
  volumen(c,{x:0,y:0,w:diametro,h:diametro,luz,tinte,sombra});
  c.save();c.scale(luz.x>0?-1:1,1);
  const luna=c.createLinearGradient(3,11,40,51);
  luna.addColorStop(0,rgba(sombra,0));luna.addColorStop(.48,rgba(sombra,.12));
  luna.addColorStop(1,rgba(sombra,.32));
  forma(c,p=>{
    p.moveTo(radio*.86,-radio*.42);
    p.bezierCurveTo(radio*.66,radio*.50,radio*.09,radio*.84,-radio*.64,radio*.75);
    p.lineTo(-radio*.75,radio+2);p.lineTo(radio+2,radio+2);p.lineTo(radio+2,-radio*.72);p.closePath();
  },luna);
  c.restore();
  for(const x of [-24,24]){
    const rubor=c.createRadialGradient(x,13,0,x,13,13);
    rubor.addColorStop(0,'#e584852c');rubor.addColorStop(1,'#e5848500');
    c.fillStyle=rubor;c.fillRect(x-14,-1,28,28);
  }
  if(d.cabello!=='rapado'){
    const fleco=p=>{
      p.moveTo(-radio,2);p.bezierCurveTo(-39,-4,-28,-32,-12,-26);
      p.bezierCurveTo(4,-19,23,-34,37,-20);p.quadraticCurveTo(46,-14,radio,-3);
      p.lineTo(radio+4,-radio-6);p.lineTo(-radio-4,-radio-6);p.closePath();
    };
    forma(c,fleco,d.colorCabello,borde*.72);
    c.save();c.beginPath();fleco(c);c.clip();
    const trazo=c.createLinearGradient(-44,-31,29,-43);
    trazo.addColorStop(0,rgba(tinte,.10));trazo.addColorStop(.56,rgba(tinte,.65));trazo.addColorStop(1,rgba(tinte,0));
    c.strokeStyle=trazo;c.lineWidth=2.1;
    for(let i=0;i<2;i++){
      c.beginPath();c.moveTo(-44+i*4,-16-i*5);
      c.bezierCurveTo(-28,-43-i*5,-8,-36-i*4,25,-39-i*3);c.stroke();
    }
    c.restore();
  }
  c.restore();forma(c,cara,null,borde);
  if(d.cabello==='mono')ovalo(c,2,-radio-2,10.6,9,d.colorCabello,borde);
  for(const [i,x] of [-17,17].entries()){
    const y=-12+e.ceja[i], angulo=e.inclinacion[i];
    curva(c,[x-7,y-angulo],[x,y-3.5],[x+7,y+angulo],2.8);
    const ojo=e.ojos;
    if(blink>.74){segmento(c,[[x-5,5],[x+5,5]],2.2);continue;}
    const apertura=1-blink*.63;
    if(ojo==='arco')curva(c,[x-7,7],[x,-3*apertura],[x+7,7],2.45);
    if(ojo==='punto')ovalo(c,x+gaze*2.5,5,2.7,4*apertura,tinta);
    if(ojo==='parpado'){
      segmento(c,[[x-8,3],[x+7,3]],2.5);
      ovalo(c,x+gaze*2.1,5.2,3.25,3.7*apertura,tinta);
    }
    if(ojo==='grande'){
      ovalo(c,x,4,9.5,10.5*apertura,'#fff7ef',2.15);
      ovalo(c,x+gaze*2.8,4.5,2.4,2.6*apertura,tinta);
    }
  }
  if(d.bigote){
    curva(c,[-10,16],[-5,10],[0,16],2.9);
    curva(c,[0,16],[5,10],[10,16],2.9);
  }
  const bocaY=d.bigote?24:19;
  if(e.boca==='o'||habla>.62){
    ovalo(c,0,bocaY+1,5.7,e.boca==='o'?7.2:3.5,tinta);
    if(e.boca==='o')ovalo(c,.5,bocaY+4,2.5,1.1,'#d37e77');
  }else if(e.boca==='v'){
    curva(c,[-5,bocaY-1],[-1,bocaY+7],[5,bocaY-2],2.25);
  }else if(e.boca==='lado'){
    curva(c,[-5,bocaY],[1,bocaY+3],[6,bocaY-1],2.2);
  }else segmento(c,[[-4,bocaY],[4,bocaY+.3]],2.2);
}

function dibujarTorso(c,d,luz,tinte,sombra){
  const w=d.anchoTorso, x=centro, y=hombroY, h=caderaY-y;
  const cuerpo=p=>p.roundRect(x-w/2,y,w,h,[w*.41,w*.41,w*.46,w*.46]);
  const r=d.ropa;
  forma(c,cuerpo,r.principal);
  c.save();c.beginPath();cuerpo(c);c.clip();
  if(r.cuadros){
    for(let v=x-w*.52;v<x+w*.52;v+=12){
      c.fillStyle='#36192529';c.fillRect(v,y,w*.069,h);
      c.fillStyle='#ffe0b965';c.fillRect(v+5,y,.72,h);
    }
    for(let v=y+5;v<y+h;v+=11){
      c.fillStyle='#3c1a2930';c.fillRect(x-w/2,v,w,3.9);
      c.fillStyle='#fff0cb60';c.fillRect(x-w/2,v+6,w,.72);
    }
  }
  forma(c,p=>{
    p.moveTo(x-w*.6,y+h*.77);p.quadraticCurveTo(x,y+h*.81,x+w*.6,y+h*.76);
    p.lineTo(x+w*.6,caderaY+3);p.lineTo(x-w*.6,caderaY+3);p.closePath();
  },r.pantalon,1.15);
  const cuello=p=>{
    p.moveTo(x-18,y+3);p.lineTo(x-11,y+1);p.lineTo(x,y+9);p.lineTo(x+12,y+1);
    p.lineTo(x+18,y+3);p.lineTo(x+9,y+17);p.lineTo(x,y+11);p.lineTo(x-8,y+17);p.closePath();
  };
  forma(c,cuello,r.cuello,1.35);
  segmento(c,[[x,y+11],[x+1,y+h*.79]],1.1);
  forma(c,p=>p.roundRect(x+w*.15,y+h*.31,w*.22,h*.17,2),null,.94);
  segmento(c,[[x+w*.15,y+h*.35],[x+w*.37,y+h*.35]],.77);
  for(const dy of [.29,.42,.55,.68])ovalo(c,x+3,y+h*dy,1.5,1.48,r.boton,.56);
  curva(c,[x-w*.43,y+h*.51],[x-w*.29,y+h*.67],[x-w*.21,y+h*.65],.85);
  curva(c,[x+w*.37,y+h*.62],[x+w*.30,y+h*.70],[x+w*.23,y+h*.69],.85);
  volumen(c,{x,y:y+h/2,w,h,luz,tinte,sombra:r.sombra??sombra,strength:.95});
  c.restore();forma(c,cuerpo,null,borde);
}

const puntoMano=(c,p)=>ovalo(c,p[0],p[1],3.2,3.2,tinta);

export class ViralCharacterRig {
  constructor(T,scene,{alto=1.65,anchoTorso=75,piel='#ffe8d6',cabello='lado',
    colorCabello='#483044',bigote=false,vestuario={},fase=0}={}){
    this.T=T;
    this.diseno={alto,anchoTorso,piel,cabello,colorCabello,bigote,fase,ropa:{...baseRopa,...vestuario}};
    this.canvas=document.createElement('canvas');
    this.canvas.width=this.canvas.height=resolution;
    this.ctx=this.canvas.getContext('2d');
    const map=new T.CanvasTexture(this.canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const material=new T.MeshStandardMaterial({map,roughness:.78,metalness:0,alphaTest:.1,
      transparent:false,side:T.DoubleSide,fog:false,emissiveMap:map,emissive:'#fff4ee',emissiveIntensity:.10});
    material.userData.outlineParameters={visible:false};
    this.escala=alto/altura;
    this.mesh=new T.Mesh(new T.PlaneGeometry(size*this.escala,size*this.escala),material);
    this.mesh.castShadow=this.mesh.receiveShadow=true;
    this.mesh.customDepthMaterial=new T.MeshDepthMaterial({map,alphaTest:.1,
      depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
    this.mesh.userData.sinAO=true;
    scene.add(this.mesh);
    this.ejeY=new T.Vector3(0,1,0);this.inversa=new T.Quaternion();this.luz=new T.Vector3();
    this.manos={izquierda:[centro-47,caderaY-4],derecha:[centro+47,caderaY-4]};
  }

  cambiarVestuario(vestuario){this.diseno.ropa={...baseRopa,...vestuario};}

  render(t,{camera,position=[0,0,0],expression='skeptical',velocidad=0,desde=0,
    pose='idle',objetivo,mirada=0,giro=0,mas=-Infinity,habla=0,grips={},codos={},
    luzDireccional,tinteLuz='#ffe1bd',sombraInterna='#786071'}={}){
    const {diseno:d,ctx:c,mesh}=this;
    if(camera)mesh.quaternion.setFromAxisAngle(this.ejeY,
      Math.atan2(camera.position.x-position[0],camera.position.z-position[2]));
    const luz=this.luz.set(-.8,.45,.29);
    if(luzDireccional)luz.copy(luzDireccional).applyQuaternion(this.inversa.copy(mesh.quaternion).invert());
    luz.normalize();
    const paso=velocidad?walkCycle(t,velocidad,{inicio:desde,zancada:.44}):null;
    const fase=((t+d.fase)%2.5+2.5)%2.5;
    const blink=fase<.125?Math.sin(Math.PI*fase/.125):0;
    const foco=dirigirMirada(t,mas,mirada,giro);
    const yScale=1+.018*Math.sin(t*3.15+d.fase);
    const bob=paso?(paso.rebote/.035)*3.2:0;
    const inclinacion=pose==='jalar'?.39*cap((t-desde)*7):pose==='correr'?.18:pose==='cargar'?.13:0;
    const tilt=inclinacion*(objetivo?.[0]<0?-1:1);
    const cadera=caderaY-bob,seno=Math.sin(tilt),coseno=Math.cos(tilt);
    const expr=expresiones[expression]??expresiones[equivalencias[expression]]??expresiones.skeptical;
    c.setTransform(escalaLienzo,0,0,escalaLienzo,0,0);c.clearRect(0,0,size,size);
    c.lineCap=c.lineJoin='round';
    for(const [i,lado] of [-1,1].entries()){
      const pie=paso?.piernas[i],x=centro+lado*d.anchoTorso*.22;
      const tobillo=x+(pie?.avance??0)*15,y=piso-alambre*.5-(pie?.vuelo??0)*13;
      segmento(c,[[x,cadera-4],[mix(x,tobillo,.39),mix(cadera,y,.50)],
        [tobillo,y],[tobillo+lado*10,y]]);
    }
    c.save();c.translate(centro,cadera);c.rotate(tilt);c.scale(1,yScale);c.translate(-centro,-caderaY);
    const manos=[];
    for(const [i,lado] of [-1,1].entries()){
      const llave=i?'derecha':'izquierda';
      const hombro=[centro+lado*d.anchoTorso*.42,hombroY+14];
      const balance=(paso?.brazos??0)*lado;
      const arribaDeLaCara=pose==='cabeza', marca=pose==='senalar'&&i===1;
      const mano=grips[llave]??(arribaDeLaCara?[centro+lado*67,caraY+7]:marca?[centro+84,hombroY+18]:
        [centro+lado*(d.anchoTorso*.62+8)+balance*8,caderaY-5+balance*5]);
      const codo=codos[llave]??[mix(hombro[0],mano[0],.46)+lado*9,mix(hombro[1],mano[1],.59)+7];
      segmento(c,[hombro,codo,mano]);manos.push(mano);
      const x=mano[0]-centro,y=(mano[1]-caderaY)*yScale;
      this.manos[llave]=[centro+x*coseno-y*seno,cadera+x*seno+y*coseno];
    }
    dibujarTorso(c,d,luz,tinteLuz,sombraInterna);
    for(const mano of manos)puntoMano(c,mano);
    c.save();c.translate(centro,caraY);c.rotate(foco.cabeza+Math.sin(t*2.6+d.fase)*.018);
    dibujarCabeza(c,d,expr,blink,foco.ojos,luz,tinteLuz,sombraInterna,habla);
    c.restore();c.restore();
    mesh.position.set(position[0],position[1]+(piso-size/2)*this.escala,position[2]);
    mesh.material.map.needsUpdate=true;mesh.updateMatrixWorld(true);
  }

  handGrip(lado,destino=new this.T.Vector3()){
    const [x,y]=this.manos[lado];
    return this.mesh.localToWorld(destino.set((x-size/2)*this.escala,(size/2-y)*this.escala,.012));
  }

  dispose(){
    this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.map.dispose();
    this.mesh.material.dispose();this.mesh.customDepthMaterial.dispose();
  }
}

