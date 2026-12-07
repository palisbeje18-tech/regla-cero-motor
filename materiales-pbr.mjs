import * as T from 'three';

const lado=1024;
const perfiles={
  bronce:{metalness:.85,roughness:.32},
  acero:{metalness:.82,roughness:.37},
  madera:{metalness:.05,roughness:.48},
  piedra:{metalness:.02,roughness:.92},
  tierra:{metalness:0,roughness:.98},
  ceramica:{metalness:.04,roughness:.38},
  textil:{metalness:0,roughness:.88},
  piel:{metalness:0,roughness:.88},
};
const byte=x=>Math.max(0,Math.min(255,Math.round(x)));
const rgba=(x,a)=>`rgba(${byte(x)},${byte(x)},${byte(x)},${a})`;

function atlas(tipo){
  let estado=0xa6230e27;
  const azar=()=>((estado=(Math.imul(1664525,estado)+1013904223)>>>0)/4294967296);
  const planos=Array.from({length:3},()=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=lado;
    return canvas.getContext('2d');
  });
  const [color,rugoso,relieve]=planos;
  const bases=tipo==='madera'?[213,226,140]:tipo==='tierra'||tipo==='piedra'?[228,242,149]:[239,229,151];
  for(const [i,ctx] of planos.entries()){
    ctx.fillStyle=rgba(bases[i],1);ctx.fillRect(0,0,lado,lado);
  }
  const metal=tipo==='bronce'||tipo==='acero';
  if(metal){
    for(let i=0;i<114;i++){
      const x=azar()*lado,y=azar()*lado,r=10+azar()*92;
      const valores=tipo==='bronce'
        ? [i%3?'rgba(55,104,76,.27)':'rgba(90,61,42,.27)',rgba(255,.55),rgba(114,.32)]
        : ['rgba(80,93,108,.19)',rgba(252,.32),rgba(135,.25)];
      for(const [j,ctx] of planos.entries()){
        const g=ctx.createRadialGradient(x,y,1,x,y,r);
        g.addColorStop(0,valores[j]);g.addColorStop(1,'transparent');
        ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
      }
    }
    for(let i=0;i<480;i++){
      const x=azar()*lado,y=azar()*lado,w=3+azar()*32;
      color.fillStyle=i%3?'#6857422c':'#fff1c66c';color.fillRect(x,y,w,.75);
      rugoso.fillStyle='#8f8f8f55';rugoso.fillRect(x,y,w,.75);
      relieve.fillStyle='#41414140';relieve.fillRect(x,y,w,.9);
    }
  }
  if(tipo==='madera'){
    for(let tabla=0;tabla<7;tabla++){
      const x=tabla*lado/7,ancho=lado/7;
      color.fillStyle=rgba(142+azar()*90,.22);color.fillRect(x,0,ancho,lado);
      for(const [i,ctx] of planos.entries()){
        ctx.fillStyle=rgba([55,247,67][i],.86);ctx.fillRect(x,0,2.6,lado);
        ctx.fillStyle=rgba([249,196,185][i],.46);ctx.fillRect(x+3,0,1.5,lado);
      }
      for(let i=0;i<108;i++){
        const xx=x+4+azar()*(ancho-8),a=1+azar()*6,p=azar()*6.28;
        for(const [j,ctx] of planos.entries()){
          ctx.strokeStyle=rgba([i%5===0?251:67,192,i%5===0?179:96][j],.11+(i%7)*.014);
          ctx.lineWidth=i%4===0?1.35:.56;
          ctx.beginPath();
          for(let y=0;y<=lado;y+=32){
            const u=xx+a*Math.sin(y/62+p)+a*.55*Math.sin(y/157+p);
            if(y===0)ctx.moveTo(u,y);else ctx.lineTo(u,y);
          }
          ctx.stroke();
        }
      }
    }
  }
  if(tipo==='piedra'||tipo==='tierra'){
    for(let i=0;i<3300;i++){
      const x=azar()*lado,y=azar()*lado,w=1+azar()*9,h=.5+azar()*5;
      const tono=i%5===0?251:95+azar()*100;
      const valores=[tono,tono>210?207:247,tono>210?203:100];
      for(const [j,ctx] of planos.entries()){
        ctx.fillStyle=rgba(valores[j],.10+.04*(i%4));
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w*.70,y-h*.50);
        ctx.lineTo(x+w,y+h*.55);ctx.lineTo(x+w*.12,y+h);ctx.closePath();ctx.fill();
      }
    }
  }
  if(tipo==='textil'){
    for(let i=0;i<lado;i+=3){
      for(const [j,ctx] of planos.entries()){
        ctx.fillStyle=rgba(i%6===0?[245,236,211][j]:[68,189,85][j],.34);
        ctx.fillRect(0,i,lado,1.25);
        ctx.fillStyle=rgba(i%6===0?[60,193,95][j]:[249,244,219][j],.26);
        ctx.fillRect(i,0,1.20,lado);
      }
    }
    for(let i=0;i<130;i++){
      const x=azar()*lado,y=azar()*lado;
      color.strokeStyle=i%2?'#f3e8c013':'#2c3b3919';
      color.beginPath();color.moveTo(x,y);color.lineTo(x+28,y+8);color.stroke();
    }
  }
  for(let i=0;i<14500;i++){
    const x=azar()*lado,y=azar()*lado,w=.52+azar()*(metal?1.65:2.1);
    const claro=i%6===0;
    for(const [j,ctx] of planos.entries()){
      ctx.fillStyle=rgba(claro?[255,187,203][j]:[76,250,57][j],metal?.36:.18);
      ctx.fillRect(x,y,w,w*(tipo==='madera'?2.5:.82));
    }
  }
  return planos.map((ctx,i)=>{
    const t=new T.CanvasTexture(ctx.canvas);
    t.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=8;
    return t;
  });
}

export function crearBancoPBR(){
  const originales=new Map(),variantes=new Map(),materiales=new Map();
  function createProceduralPBRMaterial(type,baseColor,{rx=1,ry=1,acabado={}}={}){
    const key=JSON.stringify([type,baseColor,rx,ry,acabado]);
    if(materiales.has(key))return materiales.get(key);
    if(!perfiles[type])throw new Error(`Tipo PBR desconocido: ${type}`);
    if(!originales.has(type))originales.set(type,atlas(type));
    const coord=`${type}:${rx}:${ry}`;
    if(!variantes.has(coord)){
      const original=originales.get(type);
      variantes.set(coord,rx===1&&ry===1?original:original.map(t=>{
        const copia=t.clone();copia.repeat.set(rx,ry);copia.needsUpdate=true;
        return copia;
      }));
    }
    const [map,roughnessMap,bumpMap]=variantes.get(coord);
    const m=new T.MeshStandardMaterial({color:baseColor,map,roughnessMap,bumpMap,
      bumpScale:.018,...perfiles[type],...acabado});
    materiales.set(key,m);
    return m;
  }
  return {createProceduralPBRMaterial,dispose(){
    const texturas=new Set([...originales.values(),...variantes.values()].flat());
    for(const m of materiales.values())m.dispose();
    for(const t of texturas)t.dispose();
    originales.clear();variantes.clear();materiales.clear();
  }};
}

export function extrusionBiselada(T,forma,depth){
  return new T.ExtrudeGeometry(forma,{depth,steps:1,curveSegments:12,
    bevelEnabled:true,bevelThickness:.02,bevelSize:.015,bevelSegments:3});
}


