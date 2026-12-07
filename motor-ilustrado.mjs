import {CameraRig} from './camera-rig.mjs';
import {Puppet2D} from './marionetas.mjs';
import {ViralCharacterRig} from './viral-character-rig.mjs';
import {crearEscenarioIlustrado} from './escena-ilustrada.mjs';
import {crearMaterialesIlustrados} from './objetos-ilustrados.mjs';
import {crearPipelineCine,crearSombrasDeContacto} from './render-cinematico.mjs';
import {configurarLuzCinematica} from './atmosfera.mjs';
import {crearActor3D} from './cast.js';
import {crearBancoPBR} from './materiales-pbr.mjs';

const lucesCapsula={
  dia:{color:'#ffcf86',posicion:[-6.8,3.4,4.6],cielo:'#c8ddf7',suelo:'#705273',fog:'#a5b6a8',cara:'#fff0d4',sombra:'#715365'},
  incendio:{color:'#ff6b35',posicion:[-6.3,2.7,4.5],cielo:'#bfa9c2',suelo:'#795267',fog:'#977d80',cara:'#ffac6b',sombra:'#8d4351'},
  noche:{color:'#6c8cff',posicion:[-7.2,3.8,4.4],cielo:'#a3bcfa',suelo:'#262a59',fog:'#36476a',cara:'#b5c4ff',sombra:'#48466e'},
};

export function crearMotorIlustrado(T,canvas,{
  escenarios,width=1080,height=1920,fps=30,breath=.016,estilo='ilustrado',alcanceSombras,
  distanciaCamara=135,exposicion=estilo==='capsula'?1.1:1.12,
}){
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(40,width/height,.045,distanciaCamara);
  const renderer=new T.WebGLRenderer({canvas,preserveDrawingBuffer:true,antialias:false});
  renderer.setSize(width,height,false);
  const capsula=estilo==='capsula';
  const luces=configurarLuzCinematica(T,renderer,scene,{resolucionSombra:capsula?2048:1024});
  if(alcanceSombras!==undefined){
    const camaraSombra=luces.luz.shadow.camera;
    Object.assign(camaraSombra,{left:-alcanceSombras,right:alcanceSombras,
      bottom:-alcanceSombras,top:alcanceSombras,far:alcanceSombras*3});
    camaraSombra.updateProjectionMatrix();
  }
  let tonoCara;
  const luzDireccional=new T.Vector3();
  const pipeline=crearPipelineCine(T,renderer,scene,camera,width,height,{tinta:true,exposicion});
  const pbr=crearBancoPBR();
  const materiales=crearMaterialesIlustrados(T);
  const rig=new CameraRig(T,camera,{fps,breath});
  const sombra=crearSombrasDeContacto(T);
  const etapas=Object.fromEntries(Object.entries(escenarios).map(([id,d])=>{
    const e=crearEscenarioIlustrado(T,scene,materiales,d);
    e.root.visible=false;
    return [id,e];
  }));

  function actor(id,diseno){
    if(diseno?.actor){
      const p=crearActor3D(T,etapas[id].accion,diseno);
      const contacto=sombra(etapas[id].accion,0,.013,0,.54,.30,.57);
      let ultimo;
      return {p,contacto,render(t,args={}){
        const tinte=diseno.sceneTint??(tonoCara&&{light:tonoCara.cara,shadow:tonoCara.sombra,amount:.69});
        const {position=[0,0,0],expression,pose,facing,sceneTint=tinte,...movimiento}=args;
        const apariencia={expression:expression??diseno.expression,pose:pose??diseno.pose??'idle',
          facing:facing??diseno.facing??'right',sceneTint};
        const clave=JSON.stringify(apariencia);
        if(clave!==ultimo){p.setAppearance(apariencia);ultimo=clave;}
        p.render(t,{...movimiento,position,camera,lightDirection:luzDireccional});
        contacto.position.set(position[0],position[1]+.013,position[2]);
      }};
    }
    const Rig=capsula?ViralCharacterRig:Puppet2D;
    const p=new Rig(T,etapas[id].accion,diseno);
    const contacto=sombra(etapas[id].accion,0,.013,0,.54,.30,.57);
    return {p,render(t,args){
      p.render(t,{luzDireccional,tinteLuz:tonoCara?.cara,sombraInterna:tonoCara?.sombra,...args,camera});
      const [x,y,z]=args.position??[0,0,0];
      contacto.position.set(x,y+.013,z);
    }};
  }

  function objeto(id,modelo,{position=[0,0,0],scale=1,footprint,piel,planoSombra=.006}={}){
    const stage=etapas[id].accion;
    const root=new T.Group();
    const figura=materiales.desdeGLB(modelo,piel);
    figura.scale.setScalar(scale);
    root.add(figura);stage.add(root);
    root.position.fromArray(position);
    if(footprint)sombra(root,0,planoSombra,0,footprint[0],footprint[1],.56);
    return {root,figura};
  }

  function render({id,t,pose,foco,shake=0,actuar,iluminacion}){
    const etapa=etapas[id];
    if(!etapa)throw new Error('No existe el decorado '+id);
    for(const e of Object.values(etapas))e.root.visible=e===etapa;
    const dia=escenarios[id].tema==='valle';
    tonoCara=capsula?lucesCapsula[iluminacion??escenarios[id].iluminacion]??lucesCapsula.dia:undefined;
    luces.luz.color.set(tonoCara?.color??(dia?'#ffe2b2':'#ffc989'));
    luces.luz.position.fromArray(tonoCara?.posicion??[-3.8,6.3,3.7]);
    if(escenarios[id].sombrasLocales||luces.luz.target.parent){
      const radio=escenarios[id].sombrasLocales??alcanceSombras??10;
      const c=luces.luz.shadow.camera;
      if(c.right!==radio){
        Object.assign(c,{left:-radio,right:radio,bottom:-radio,top:radio,far:radio*5});
        c.updateProjectionMatrix();
      }
      if(!luces.luz.target.parent)scene.add(luces.luz.target);
      luces.luz.target.position.fromArray(escenarios[id].sombrasLocales?(foco??pose.target):[0,0,0]);
      luces.luz.position.multiplyScalar(escenarios[id].sombrasLocales?Math.max(2,radio*.23):1)
        .add(luces.luz.target.position);
    }
    luzDireccional.subVectors(luces.luz.position,luces.luz.target.position).normalize();
    luces.luz.intensity=escenarios[id].intensidadLuz??(tonoCara?(tonoCara===lucesCapsula.incendio?2.66:2.18):dia?2.23:2.36);
    luces.cielo.intensity=escenarios[id].intensidadCielo??(capsula?.93:dia?.78:.64);
    if(tonoCara){luces.cielo.color.set(tonoCara.cielo);luces.cielo.groundColor.set(tonoCara.suelo);}
    luces.rim.intensity=escenarios[id].intensidadRim??.84;
    scene.fog.color.set(tonoCara?.fog??(dia?'#9cbbb5':'#9c8494'));
    scene.fog.density=escenarios[id].densidadNiebla??(dia?.046:.032);
    rig.apply(pose,t,{shake});
    etapa.mover(t);
    actuar?.(etapa);
    if(foco)rig.target.fromArray(foco);
    pipeline.render(rig.target);
  }
  function dispose(){
    const geos=new Set(),mats=new Set(),maps=new Set();
    scene.traverse(o=>{
      if(o.geometry)geos.add(o.geometry);
      for(const m of [o.material,o.customDepthMaterial].flat()){
        if(!m)continue;
        mats.add(m);
        for(const v of Object.values(m))if(v?.isTexture)maps.add(v);
      }
    });
    for(const g of geos)g.dispose();
    for(const m of mats)m.dispose();
    for(const map of maps)map.dispose();
    materiales.dispose();
    pbr.dispose();
    pipeline.dispose();
    renderer.dispose();
  }
  return {actor,objeto,etapas,rig,render,materiales,pbr,sombra,dispose};
}


