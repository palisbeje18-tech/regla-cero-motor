import {walkCycle,dirigirMirada} from './actuacion.mjs';

const ink='#1c1921';
const size=320;
const footY=285;
const faceY=96;
const breaks={cabeza:.42,torso:.45,piernas:.13};
const headH=240*breaks.cabeza,bodyH=240*breaks.torso;
const chestY=footY-240*breaks.piernas-bodyH;
const baseY=chestY+bodyH;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,u)=>a+(b-a)*u;

const faces={
  neutral_skeptical:{cejas:[-3,3],giro:[6,-1],ojos:[4.8,5.4],boca:'lado'},
  panicked_sweat:{cejas:[-10,-9],giro:[7,-7],ojos:[11,12],boca:'dientes',sudor:true},
  smug_smile:{cejas:[-6,0],giro:[5,-4],ojos:[5.4,4.7],boca:'sonrisa'},
  exhausted:{cejas:[2,4],giro:[-5,5],ojos:[3.3,4.4],boca:'cansancio',ojeras:true},
  shocked:{cejas:[-11,-10],giro:[2,-2],ojos:[11,11],boca:'alarma'},
};
const ropa={
  tunica:{principal:'#58746e',sombra:'#324a47',claro:'#a7b9a0',cuello:'#ede1be',cinto:'#784e35'},
  delantal:{principal:'#9c7051',sombra:'#5c442f',claro:'#daad79',cuello:'#ede7d7',cinto:'#593829'},
  uniforme:{principal:'#485c78',sombra:'#2b3852',claro:'#839eb4',cuello:'#d7e5e4',cinto:'#433641'},
  abrigo:{principal:'#99644f',sombra:'#623a3f',claro:'#cf9771',cuello:'#f5dfbd',cinto:'#4c3d42'},
};

function forma(c,trazo,color,grosor=3.5){
  c.beginPath();trazo(c);
  if(color){c.fillStyle=color;c.fill();}
  if(grosor){c.strokeStyle=ink;c.lineWidth=grosor;c.stroke();}
}
const linea=(c,pts,g=2.2)=>forma(c,p=>{
  p.moveTo(...pts[0]);for(const xy of pts.slice(1))p.lineTo(...xy);
},null,g);
const curva=(c,a,m,b,g=2.2)=>forma(c,p=>{
  p.moveTo(...a);p.quadraticCurveTo(...m,...b);
},null,g);
const ovalo=(c,x,y,a,b,color,g=0)=>forma(c,p=>p.ellipse(x,y,a,b,0,0,Math.PI*2),color,g);
const panel=(c,puntos,color,g)=>
  forma(c,p=>{p.moveTo(...puntos[0]);for(const xy of puntos.slice(1))p.lineTo(...xy);p.closePath();},color,g);

function cabeza(c,d,expr,blink,gaze,t,habla,luz){
  const {piel,anchoCara,cabello,tocado,colorCabello}=d;
  const r=anchoCara;
  const contorno=p=>{
    p.moveTo(-r,1);
    p.bezierCurveTo(-r,-31,-r*.61,-headH/2,0,-headH/2);
    p.bezierCurveTo(r*.65,-headH/2,r,-31,r,0);
    p.bezierCurveTo(r,34,r*.52,50,0,headH/2);
    p.bezierCurveTo(-r*.48,50,-r,32,-r,1);p.closePath();
  };
  ovalo(c,-r+1,7,8,11,piel,2.7);
  ovalo(c,r-1,7,8,11,piel,2.7);
  forma(c,contorno,piel);
  c.save();
  c.beginPath();contorno(c);c.clip();
  const lado=luz.x>0?1:-1;
  const altura=-14-18*Math.max(0,luz.y);
  const lateral=c.createLinearGradient(r*lado,altura,-r*lado,47);
  lateral.addColorStop(0,'#fff9da65');lateral.addColorStop(.42,'#fff8e800');
  lateral.addColorStop(.71,'#61435428');lateral.addColorStop(1,'#3c304d8a');
  c.fillStyle=lateral;c.fillRect(-r-1,-52,2*r+2,104);
  const xLuz=r*lado*(.24+.42*Math.abs(luz.x));
  const brillo=c.createRadialGradient(xLuz,altura,1,xLuz,altura,46);
  brillo.addColorStop(0,'#fffff9b8');brillo.addColorStop(.44,'#fff6e84e');
  brillo.addColorStop(1,'#fff3df00');
  c.fillStyle=brillo;c.fillRect(-r-1,-52,2*r+2,104);
  const curvatura=c.createLinearGradient(0,18,0,51);
  curvatura.addColorStop(0,'#3c304d00');curvatura.addColorStop(1,'#3c304d37');
  c.fillStyle=curvatura;c.fillRect(-r-1,18,2*r+2,35);
  forma(c,p=>{
    p.moveTo(r*.7,-34);p.quadraticCurveTo(r*.79,29,-r*.30,44);
    p.quadraticCurveTo(r*.64,61,r*.96,23);p.quadraticCurveTo(r+8,-7,r*.7,-34);
  },'#59476323',0);
  if(cabello!=='rapado'){
    forma(c,p=>{
      p.moveTo(-r,0);p.quadraticCurveTo(-r*.76,-13,-r*.71,-28);
      p.quadraticCurveTo(-r*.40,-36,-r*.08,-29);
      p.bezierCurveTo(r*.27,-21,r*.68,-31,r*.75,-15);
      p.lineTo(r,5);p.lineTo(r+2,-57);p.lineTo(-r-2,-57);p.closePath();
    },colorCabello,2.2);
    curva(c,[-r*.68,-37],[-r*.24,-50],[r*.30,-37],1.15);
  }
  if(tocado==='gorra'||tocado==='casco'){
    const sombra=c.createLinearGradient(0,-28,0,-6);
    sombra.addColorStop(0,'#2821364a');sombra.addColorStop(1,'#28213600');
    c.fillStyle=sombra;c.fillRect(-r,-27,r*2,29);
  }
  c.restore();
  forma(c,contorno,null);

  if(cabello==='mono'){
    ovalo(c,3,-55,16,12,colorCabello,3.5);
    const pasador=[[-15,-55],[17,-60],[22,-57],[-15,-51]];
    panel(c,pasador,'#92bdae',2);
  }
  if(tocado==='gorra'){
    forma(c,p=>{
      p.moveTo(-r-1,-26);p.bezierCurveTo(-r+4,-57,r-9,-62,r+2,-25);
      p.quadraticCurveTo(0,-17,-r-1,-26);p.closePath();
    },'#44556b');
    forma(c,p=>{p.moveTo(-r-4,-27);p.quadraticCurveTo(-5,-29,r+5,-24);
      p.quadraticCurveTo(7,-13,-r-12,-21);p.closePath();},'#282535',2.7);
    ovalo(c,4,-32,4,3,'#edc078',1.4);
  }else if(tocado==='casco'){
    forma(c,p=>{p.moveTo(-r-4,-24);p.quadraticCurveTo(-r+1,-64,0,-62);
      p.quadraticCurveTo(r-2,-64,r+4,-24);p.closePath();},'#bc8d55');
    curva(c,[0,-60],[10,-40],[5,-25],2.1);
    forma(c,p=>p.roundRect(-r-6,-27,r*2+12,8,2),'#dabc77',2.4);
    for(const x of [-32,0,32])ovalo(c,x,-23,1.85,1.6,'#f5df9d',1.1);
  }else if(tocado==='corona'){
    panel(c,[[-r*.48,-36],[-r*.59,-58],[-r*.26,-50],[0,-65],
      [r*.26,-51],[r*.58,-58],[r*.50,-36]],'#c99a59',3);
    ovalo(c,0,-47,4.5,5,'#a64f50',1.5);
  }

  for(const [i,x] of [-r*.38,r*.38].entries()){
    const ceja=-9+expr.cejas[i],g=expr.giro[i];
    curva(c,[x-9,ceja-g*.45],[x,ceja-5],[x+9,ceja+g*.45],3);
    const a=expr.ojos[i]*(1-blink);
    if(a<1.25){
      curva(c,[x-7,8],[x,10],[x+7,7],2.3);
    }else{
      const grande=expr.ojos[i]>7;
      forma(c,p=>{
        p.moveTo(x-8,8-a*.37);p.quadraticCurveTo(x,8-a*(grande?1.6:.56),x+8,8-a*.37);
        p.bezierCurveTo(x+8,8+a*.5,x+6,8+a*.85,x,8+a*.85);
        p.bezierCurveTo(x-5,8+a*.85,x-8,8+a*.37,x-8,8-a*.37);p.closePath();
      },'#fffaf1',1.7);
      ovalo(c,x+clamp(gaze,-1,1)*3,8,grande?2.8:2.5,Math.max(1.1,a*.52),ink);
    }
    if(expr.ojeras)curva(c,[x-7,17],[x,22],[x+7,17],1.1);
  }
  curva(c,[0,14],[3,18],[0,19],1.1);
  if(expr.boca==='dientes'){
    forma(c,p=>p.roundRect(-12,24,24,13,4),'#fff9e9',2.6);
    linea(c,[[-11,30],[11,30]],1.05);
    for(const x of [-5,0,5])linea(c,[[x,25],[x+.5,36]],.9);
  }else if(expr.boca==='alarma'||habla>.60){
    ovalo(c,0,29,8,expr.boca==='alarma'?9:4.5,ink,1.3);
    ovalo(c,1,33,3.5,2,'#bc6d68');
  }else if(expr.boca==='sonrisa'){
    forma(c,p=>{p.moveTo(-10,26);p.quadraticCurveTo(2,30,10,24);
      p.quadraticCurveTo(5,41,-10,26);p.closePath();},'#fdf4e6',2.1);
  }else if(expr.boca==='cansancio'){
    curva(c,[-8,30],[-1,23],[7,31],2.2);
  }else{
    curva(c,[-7,29],[1,26],[8,28],2.2);
  }
  if(expr.sudor){
    for(const [i,side] of [1,-1,-1].entries()){
      const y=-3+i*8+Math.sin(t*8+i)*2;
      const x=side*(r-4+i*3);
      forma(c,p=>{p.moveTo(x,y-7);p.quadraticCurveTo(x+10,y+4,x+2,y+8);
        p.quadraticCurveTo(x-6,y+7,x,y-7);p.closePath();},'#83bed4',1.45);
    }
    for(let i=0;i<6;i++)ovalo(c,-r+11+i%3*3,17+Math.floor(i/3)*4,1,.82,ink);
  }
}

function vestuario(c,d,luz){
  const w=d.anchoTorso, a=chestY, b=baseY, p=d.paleta;
  const cuerpo=q=>{
    q.moveTo(160-w*.31,a);
    q.bezierCurveTo(160-w*.50,a+9,160-w*.40,b-37,160-w*.54,b-12);
    q.quadraticCurveTo(160-w*.46,b+1,160,b);
    q.quadraticCurveTo(160+w*.46,b+1,160+w*.54,b-12);
    q.bezierCurveTo(160+w*.40,b-37,160+w*.50,a+9,160+w*.31,a);
    q.closePath();
  };
  const lado=luz.x>0?1:-1;
  const valor=c.createLinearGradient(160+lado*w*.56,0,160-lado*w*.55,0);
  valor.addColorStop(0,p.claro);valor.addColorStop(.22,p.principal);
  valor.addColorStop(.61,p.principal);valor.addColorStop(1,p.sombra);
  forma(c,cuerpo,valor);
  c.save();c.beginPath();cuerpo(c);c.clip();
  if(d.vestuario==='tunica'){
    panel(c,[[136,a],[160,a+18],[180,a],[189,a+6],[160,a+38],
      [128,a+12]],p.cuello,2.2);
    panel(c,[[186,a],[190,a+11],[155,a+65],[145,a+62]],p.claro,1.3);
  }else{
    panel(c,[[133,a],[159,a+24],[177,a],[192,a+8],[177,a+28],
      [163,a+31],[150,a+24],[139,a+32],[126,a+9]],p.cuello,2);
    linea(c,[[160,a+32],[159,b-8]],1.6);
    for(const y of [a+38,a+51,a+64,b-12])ovalo(c,165,y,2.1,2.25,'#e4bc7f',1.1);
  }
  if(d.vestuario==='delantal'){
    forma(c,q=>q.roundRect(134,a+43,52,b-a-37,4),'#8b5950',2);
    forma(c,q=>q.roundRect(154,b-36,22,15,3),null,1.25);
    linea(c,[[139,a+44],[140,a+20]],3.2);
  }
  for(const [x,k] of [[-31,-1],[-19,-1],[20,1],[32,1]]){
    curva(c,[160+x,b-5],[160+x-k*6,b-24],[160+x-k*2,b-36],1.05);
  }
  forma(c,q=>q.roundRect(160-w*.57,b-32,w*1.14,11,4),p.cinto,1.8);
  forma(c,q=>q.roundRect(154,b-32,14,11,3),'#c9a365',1.5);
  forma(c,q=>q.roundRect(158,b-29.8,6,6,1.4),p.cinto,1);
  const bordado=d.bordado;
  if(bordado){
    c.globalAlpha=.69;
    for(let x=160-w*.42;x<160+w*.42;x+=7.2){
      panel(c,[[x,b-12],[x+3.2,b-8],[x,b-4],[x-3.2,b-8]],bordado,0);
    }
  }
  c.restore();
  forma(c,cuerpo,null);
}

function manoNormal(lado,t,walk){
  const swing=(walk?.brazos??0)*lado;
  return [160+lado*(50+swing*9),chestY+66+swing*8+Math.sin(t*3.1+lado)*1.4];
}

export class Puppet2D {
  constructor(T,scene,{alto=1.65,anchoCara=51,anchoTorso=86,piel='#fff3e4',
    cabello='lado',tocado='ninguno',colorCabello='#3b3238',vestuario:tipo='tunica',paleta={},
    bordado='#d6b682',fase=0}={}){
    this.T=T;
    this.diseno={alto,anchoCara,anchoTorso,piel,cabello,tocado,colorCabello,
      vestuario:tipo,paleta:{...ropa[ tipo ]??ropa.tunica,...paleta},bordado,fase};
    this.canvas=document.createElement('canvas');
    this.canvas.width=this.canvas.height=1024;
    this.ctx=this.canvas.getContext('2d');
    const map=new T.CanvasTexture(this.canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const material=new T.MeshStandardMaterial({map,color:'#f3e9e1',roughness:.71,
      alphaTest:.54,transparent:false,opacity:1,fog:false,side:T.DoubleSide,
      emissiveMap:map,emissive:'#fff8ee',emissiveIntensity:.15});
    material.userData.outlineParameters={visible:false};
    const escala=alto/240;
    this.mesh=new T.Mesh(new T.PlaneGeometry(size*escala,size*escala),material);
    this.mesh.castShadow=this.mesh.receiveShadow=true;
    this.mesh.customDepthMaterial=new T.MeshDepthMaterial({map,alphaTest:material.alphaTest,
      depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
    this.mesh.userData.sinAO=true;
    scene.add(this.mesh);
    this.escala=escala;
    this.anchuraMundo=size*escala;
    this.hands={izquierda:[160,200],derecha:[160,200]};
    this.luzCara=new T.Vector3();
    this.inversa=new T.Quaternion();
    this.ejeY=new T.Vector3(0,1,0);
  }

  render(t,{camera,position=[0,0,0],expression='neutral_skeptical',velocidad=0,
    desde=0,pose='idle',objetivo,mirada=0,giro=0,mas=-Infinity,habla=0,grips={},luzDireccional}={}){
    const d=this.diseno,c=this.ctx;
    if(camera){
      const dx=camera.position.x-position[0],dz=camera.position.z-position[2];
      this.mesh.quaternion.setFromAxisAngle(this.ejeY,Math.atan2(dx,dz));
    }
    const luz=this.luzCara;
    if(luzDireccional)luz.copy(luzDireccional)
      .applyQuaternion(this.inversa.copy(this.mesh.quaternion).invert()).normalize();
    else luz.set(-.55,.69,.48);
    const walk=velocidad?walkCycle(t,velocidad,{inicio:desde,zancada:.45}):null;
    const breath=Math.sin(t*3.2+d.fase);
    const faseBlink=((t+d.fase)%2.5+2.5)%2.5;
    const blink=faseBlink<.10?Math.sin(Math.PI*faseBlink/.10):0;
    const enfoque=dirigirMirada(t,mas,mirada,giro);
    const esfuerzo=pose==='jalar'?25*Math.PI/180:0;
    const impulso=pose==='jalar'?clamp((t-desde)*7):0;
    const tilt=esfuerzo*impulso*(objetivo&&objetivo[0]<0?-1:1);
    // El pivote del torso nace en la cadera. Los pies se dibujan en el suelo.
    c.setTransform(3.2,0,0,3.2,0,0);
    c.clearRect(0,0,size,size);c.lineCap=c.lineJoin='round';
    const bob=walk?(walk.rebote/.035)*3.3:0;
    for(const [i,lado] of [-1,1].entries()){
      const paso=walk?.piernas[i],cx=160+lado*19;
      const tobillo=cx+(paso?.avance??0)*13;
      const y=footY-3.4-(paso?.vuelo??0)*12;
      linea(c,[[cx,baseY-bob-3],[mix(cx,tobillo,.47)+lado*2,baseY+13-(paso?.vuelo??0)*3],
        [tobillo,y-2]],3.5);
      ovalo(c,tobillo+lado*3.6,y,8.8,2.9,'#322b37',1.45);
    }
    c.save();c.translate(160,baseY-bob);c.rotate(tilt);c.scale(1,1+.02*breath);c.translate(-160,-baseY);
    const manosVisibles=[];
    for(const [i,lado] of [-1,1].entries()){
      const llave=i===0?'izquierda':'derecha';
      const inicio=[160+lado*d.anchoTorso*.35,chestY+13];
      let mano=grips[llave]??manoNormal(lado,t,walk);
      if(pose==='cabeza')mano=grips[llave]??[160+lado*d.anchoCara*.86,faceY+19];
      if(pose==='senalar'&&i===1)mano=grips[llave]??[243,chestY+18];
      if(pose==='jalar')mano=grips[llave]??[(objetivo?.[0]<0?78:237)+lado*7,chestY+47+lado*7];
      const codo=[mix(inicio[0],mano[0],.48)+lado*9,mix(inicio[1],mano[1],.62)+10];
      curva(c,inicio,codo,mano,3.5);
      ovalo(c,mano[0],mano[1],5.9,5.4,d.piel,2.5);
      if(pose==='jalar')manosVisibles.push(mano);
      const y=(mano[1]-baseY)*(1+.02*breath);
      const x=mano[0]-160;
      this.hands[llave]=[160+x*Math.cos(tilt)-y*Math.sin(tilt),
        baseY-bob+x*Math.sin(tilt)+y*Math.cos(tilt)];
    }
    vestuario(c,d,luz);
    for(const [x,y] of manosVisibles){
      ovalo(c,x,y,5.9,5.4,d.piel,2.5);
      curva(c,[x-2,y-1],[x+1,y-2],[x+2,y+1],1.1);
    }
    c.save();c.translate(160,faceY);c.rotate(enfoque.cabeza+Math.sin(t*2.6+d.fase)*.023);
    cabeza(c,d,faces[expression]??faces.neutral_skeptical,blink,enfoque.ojos,t,habla,luz);
    c.restore();c.restore();
    this.mesh.position.set(position[0],position[1]+(footY-size/2)*this.escala,position[2]);
    this.mesh.material.map.needsUpdate=true;
    this.mesh.updateMatrixWorld();
  }

  handGrip(lado,destino=new this.T.Vector3()){
    const [x,y]=this.hands[lado];
    return this.mesh.localToWorld(destino.set((x-size/2)*this.escala,(size/2-y)*this.escala,.019));
  }

  dispose(){
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.map.dispose();
    this.mesh.material.dispose();
    this.mesh.customDepthMaterial.dispose();
  }
}

export const expresionesMarioneta=Object.freeze(Object.keys(faces));

