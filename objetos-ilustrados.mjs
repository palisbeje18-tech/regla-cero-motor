import {crearBancoPBR} from './materiales-pbr.mjs';

const tint='#1c1921';
const tipos={pulido:[.40,47],bronce:[.25,32],verdin:[.13,21],acero:[.24,33]};

export function crearMaterialesIlustrados(T){
  const mapa=new T.DataTexture(new Uint8Array([92,166,245]),3,1,T.RedFormat);
  mapa.minFilter=mapa.magFilter=T.NearestFilter;
  mapa.needsUpdate=true;
  const cache=new Map();
  const texturas=crearBancoPBR();
  const colorTinta=new T.Color(tint);
  function crear(color,{map=null,tipo='',tinta=false,alphaTest=0,transparente=false}={}){
    const id=[color,tipo,map?.uuid??'',tinta,alphaTest,transparente].join('|');
    if(cache.has(id))return cache.get(id);
    const m=new T.MeshToonMaterial({color,map,gradientMap:mapa,
      emissive:'#29283d',emissiveIntensity:.14,alphaTest,transparent:transparente});
    m.userData.outlineParameters=tinta?{
      thickness:.0031,color:[colorTinta.r,colorTinta.g,colorTinta.b],alpha:.90,
    }:{visible:false};
    if(tipos[tipo]){
      const [brillo,n]=tipos[tipo];
      m.onBeforeCompile=s=>{
        s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 media=normalize(normalize(vec3(-.52,.70,.49))+normalize(vViewPosition));
          float reflejo=pow(max(0.,dot(normal,media)),${n}.0);
          float ribete=smoothstep(.55,.94,1.-max(0.,dot(normal,normalize(vViewPosition))));
          outgoingLight += vec3(1.,.71,.40)*(step(.27,reflejo)*reflejo*${brillo}+.038*ribete);
          #include <opaque_fragment>
        `);
      };
      m.customProgramCacheKey=()=>tipo;
    }
    cache.set(id,m);
    return m;
  }
  function desdeGLB(modelo,{color,materiales={}}={}){
    const grupo=modelo.clone(true);
    const adaptar=m=>{
      const [tipo,pigmento,rx,ry]=m.name.split('|');
      const ajuste=materiales[tipo]??{};
      const soporte=tipo==='madera'?'madera':tipo==='acero'?'acero':tipos[tipo]?'bronce':null;
      const map=ajuste.map??m.map??(soporte?texturas.createProceduralPBRMaterial(soporte,'#ffffff',{
        rx:Number(rx)||1,ry:Number(ry)||1,
      }).map:null);
      return crear(ajuste.color??color??pigmento??`#${m.color?.getHexString()??'ffffff'}`,
        {alphaTest:m.alphaTest,transparente:m.transparent,...ajuste,map,tipo:ajuste.tipo??tipo,tinta:true});
    };
    grupo.traverse(o=>{
      if(!o.isMesh)return;
      o.material=Array.isArray(o.material)?o.material.map(adaptar):adaptar(o.material);
      o.castShadow=o.receiveShadow=true;
    });
    return grupo;
  }
  return {crear,desdeGLB,dispose(){
    for(const m of cache.values())m.dispose();
    mapa.dispose();texturas.dispose();cache.clear();
  }};
}

export function crearCuerdaIlustrada(T,padre,material,{radio=.017}={}){
  const cuerda=new T.Mesh(new T.BufferGeometry(),material);
  cuerda.castShadow=true;
  padre.add(cuerda);
  return (a,b,tensa=false)=>{
    const medio=a.clone().lerp(b,.50);
    medio.y-=tensa?.045:.22;
    const curva=new T.QuadraticBezierCurve3(a,medio,b);
    cuerda.geometry.dispose();
    cuerda.geometry=new T.TubeGeometry(curva,15,radio,6,false);
  };
}


