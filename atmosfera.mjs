// El cielo y el agua usan la misma paleta y la misma dirección de luz.
export const cieloPintado=`
  float hash(vec2 v){
    v=fract(v*vec2(127.1,311.7));
    v+=dot(v,v+19.19);
    return fract(v.x*v.y);
  }
  float campo(vec2 v){
    vec2 i=floor(v), f=fract(v);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
      mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  float nubes(vec2 p){
    return .57*campo(p)+.27*campo(p*2.13+3.3)+.16*campo(p*4.71-2.6);
  }
  vec3 luzDeCielo(vec3 d,vec3 s,float t,float frio){
    float alt=max(0.,d.y);
    float sol=max(dot(d,s),0.);
    vec3 claro=mix(vec3(.80,.83,.72),vec3(.205,.455,.713),pow(alt,.54));
    claro+=vec3(.24,.17,.065)*pow(sol,9.);
    vec2 p=d.xz/(.22+alt*.94);
    vec2 viento=t*vec2(.021,.009);
    float velo=nubes(p*2.13+viento+vec2(-1.2,1.1));
    float cuerpo=nubes(p*4.32-viento*1.25+vec2(5.7,2.3));
    float altura=smoothstep(.015,.17,alt)*(1.-.72*smoothstep(.69,.98,alt));
    claro=mix(claro,vec3(.84,.86,.81),.36*smoothstep(.42,.73,velo)*altura);
    float sombra=smoothstep(.49,.70,cuerpo)*altura;
    float borde=smoothstep(.09,.29,cuerpo-nubes(p*4.32-viento*1.25+vec2(5.88,2.22)));
    vec3 nube=mix(vec3(.53,.62,.69),vec3(1.,.94,.80),.36+.42*borde+.19*pow(sol,3.2));
    claro=mix(claro,nube,sombra*.83);
    claro=mix(claro,claro*vec3(.67,.81,1.13)+vec3(.007,.027,.092),frio*.72);
    vec3 halo=mix(vec3(1.,.84,.58),vec3(.70,.85,1.),frio);
    return clamp(claro+halo*pow(sol,181.)*.63,0.,1.);
  }
`;

export function configurarLuzCinematica(T,renderer,escena,{noche=false,resolucionSombra=1024}={}){
  renderer.shadowMap.enabled=true;
  // En el Three.js instalado, el PCF actual incluye el filtrado suave.
  renderer.shadowMap.type=T.PCFShadowMap ?? T.PCFSoftShadowMap;
  escena.fog=new T.FogExp2(noche?'#121d42':'#978795',.036);
  const luz=new T.DirectionalLight(noche?'#7ea8ff':'#ffcf87',2.58);
  luz.position.set(-6.1,7,1.8);
  luz.castShadow=true;
  luz.shadow.mapSize.set(resolucionSombra,resolucionSombra);
  Object.assign(luz.shadow.camera,{left:-10,right:10,bottom:-11,top:11,near:.1,far:37});
  luz.shadow.bias=-.00028;
  luz.shadow.normalBias=.023;
  const cielo=new T.HemisphereLight(noche?'#b3cbff':'#d7eaff',noche?'#121d42':'#765577',1.15);
  const rim=new T.DirectionalLight(noche?'#8ea7ff':'#a3ccff',1.24);
  rim.position.set(5.6,3.3,-4.2);
  escena.add(luz,cielo,rim);
  return {luz,cielo,rim};
}

export function crearHaces({T,padre,origen,final,anchoBase=1,intensidad=.105,color='#e3c98c'}){
  const uniforme={tiempo:{value:0},color:{value:new T.Color(color)},intensidad:{value:intensidad}};
  const material=new T.ShaderMaterial({
    uniforms:uniforme,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float tiempo;
      uniform float intensidad;
      uniform vec3 color;
      varying vec2 v;
      void main(){
        float margen=pow(max(0.,1.-abs(v.x*2.-1.)),2.35);
        float distancia=smoothstep(.03,.31,v.y)*(1.-smoothstep(.68,1.,v.y));
        float fibras=.62+.22*sin(v.x*55.+v.y*13.+tiempo*.6)+.15*sin(v.x*23.-v.y*9.);
        gl_FragColor=vec4(color,margen*distancia*fibras*intensidad);
      }`,
  });
  const direccion=new T.Vector3().subVectors(final,origen).normalize();
  const lado=new T.Vector3(),vista=new T.Vector3(),c=new T.Vector3();
  const elementos=[-.84,-.15,.62].map((desplazamiento,i)=>{
    const geo=new T.BufferGeometry();
    const posicion=new T.BufferAttribute(new Float32Array(12),3);
    geo.setAttribute('position',posicion);
    geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));
    geo.setIndex([0,2,1,1,2,3]);
    const haz=new T.Mesh(geo,material);
    haz.frustumCulled=false;
    haz.renderOrder=3;
    padre.add(haz);
    return {posicion,desplazamiento,i};
  });
  return (camara,t,tinte)=>{
    uniforme.tiempo.value=t;
    if(tinte)uniforme.color.value.copy(tinte);
    vista.subVectors(camara.position,origen).normalize();
    lado.crossVectors(direccion,vista).normalize();
    for(const {posicion,desplazamiento,i} of elementos){
      for(let esquina=0;esquina<4;esquina++){
        const arriba=esquina<2;
        const ancho=arriba?.95:1.54+i*.11;
        const offset=(desplazamiento*(arriba?.85:1.51)+(esquina%2?1:-1)*ancho*.5)*anchoBase;
        c.copy(arriba?origen:final).addScaledVector(lado,offset);
        posicion.setXYZ(esquina,c.x,c.y,c.z);
      }
      posicion.needsUpdate=true;
    }
  };
}

