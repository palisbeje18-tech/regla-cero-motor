const fract=x=>x-Math.floor(x);
const semilla=i=>fract(Math.sin(27.382+i*74.39)*18751.52);

export function crearIncendioEstilizado(T,padre,{origen=[0,0,0],ancho=2.5,altura=1.3,cantidad=12}={}){
  const root=new T.Group();root.position.fromArray(origen);padre.add(root);
  const llamaGeo=new T.PlaneGeometry(1,1,6,12).translate(0,.5,0);
  const llamaMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,
    depthWrite:false,toneMapped:false,uniforms:{tiempo:{value:0},potencia:{value:1}},
    vertexShader:`
      attribute float fase;
      uniform float tiempo;
      varying vec2 v;
      varying float offset;
      void main(){
        v=uv;offset=fase;
        vec3 p=position;
        p.x+=.15*p.y*sin(fase*7.+tiempo*9.+p.y*8.);
        p.y*=.86+.14*sin(tiempo*7.+fase*21.);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float tiempo;
      uniform float potencia;
      varying vec2 v;
      varying float offset;
      void main(){
        float y=v.y;
        float p=abs(v.x-.5-.062*sin(y*8.+tiempo*9.+offset*7.));
        float borde=.47*pow(1.-y,.82)+.046*sin(y*13.+offset*8.)*y;
        float alpha=(1.-smoothstep(borde-.017,borde,p))*smoothstep(0.,.04,y)*potencia;
        if(alpha<.04)discard;
        vec3 naranja=vec3(1.,.30,.05), amarillo=vec3(1.,.85,.25);
        vec3 color=mix(amarillo,naranja,smoothstep(.14,.87,y));
        float centro=(1.-smoothstep(.0,.21,p))*(1.-smoothstep(.21,.79,y));
        color=mix(color,vec3(1.,.96,.61),.64*centro);
        gl_FragColor=vec4(color,alpha);
      }`,
  });
  const lenguas=new T.InstancedMesh(llamaGeo,llamaMat,cantidad*2);
  lenguas.userData.sinAO=true;lenguas.frustumCulled=false;lenguas.renderOrder=2;root.add(lenguas);
  const fase=new Float32Array(lenguas.count);
  const dummy=new T.Object3D();
  for(let i=0;i<cantidad;i++){
    const r=semilla(i),k=semilla(i+310);
    dummy.position.set(ancho*(i/(cantidad-1||1)-.5),0,(k-.5)*.60);
    dummy.scale.set(ancho/cantidad*(2.0+r),altura*(.51+r*.65),1);
    for(let j=0;j<2;j++){
      const n=i*2+j;
      dummy.rotation.y=(k-.5)*.60+j*Math.PI/2;
      dummy.updateMatrix();lenguas.setMatrixAt(n,dummy.matrix);fase[n]=r;
    }
  }
  llamaGeo.setAttribute('fase',new T.InstancedBufferAttribute(fase,1));

  const gases=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({
    color:'#827775',roughness:.96,flatShading:true,
  }),Math.max(20,cantidad*3));
  const tonos=['#3d3a38','#49413f','#554a49','#6c5f59'].map(c=>new T.Color(c));
  gases.userData.sinAO=true;gases.frustumCulled=false;root.add(gases);
  for(let i=0;i<gases.count;i++)gases.setColorAt(i,tonos[i%tonos.length]);
  const resplandor=new T.PointLight('#ff813e',6,4.4,2);
  resplandor.position.set(0,.54,.26);root.add(resplandor);

  return {root,actualizar(t,intensidad=1){
    const fuerza=Math.max(0,Math.min(1,intensidad));
    root.visible=fuerza>0;
    if(!root.visible)return;
    llamaMat.uniforms.tiempo.value=t;llamaMat.uniforms.potencia.value=fuerza;
    resplandor.intensity=fuerza*(5.2+.9*Math.sin(t*16)+.6*Math.sin(t*23));
    for(let i=0;i<gases.count;i++){
      const grupo=Math.floor(i/4),nodo=i%4;
      const tiempo=fract(t*(.117+semilla(grupo)*.047)+semilla(grupo+170));
      const columna=grupo%3-1;
      const r=(.26+tiempo*.68)*(.74+semilla(i+21)*.40)*Math.sin(Math.PI*tiempo)**.44*fuerza;
      const deriva=tiempo*tiempo*.94;
      dummy.position.set(columna*ancho*.29+deriva+Math.sin(grupo*3+t*.5)*r*.48+(nodo-1.5)*r*.44,
        altura*.37+tiempo*(altura*2.81)+(nodo%2-.4)*r*.86,.14+(semilla(i+22)-.5)*.96+tiempo*.23);
      dummy.rotation.set(t*.23+i*.9,i*1.6+t*.17,i*.4+t*.26);
      dummy.scale.set(r*1.23,r*.91,r*.97);dummy.updateMatrix();gases.setMatrixAt(i,dummy.matrix);
    }
    gases.instanceMatrix.needsUpdate=true;
  }};
}

