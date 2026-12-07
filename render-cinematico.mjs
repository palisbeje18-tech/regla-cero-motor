import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {OutlineEffect} from 'three/addons/effects/OutlineEffect.js';
import {Pass} from 'three/addons/postprocessing/Pass.js';

// Usa la profundidad de RenderPass, que conserva el recorte alfa de los
// personajes. Evita dibujar de nuevo la escena para la profundidad de campo.
class BokehConProfundidad extends BokehPass {
  constructor(scene,camera){
    super(scene,camera,{aperture:.0025,maxblur:.016});
    this.materialBokeh.defines.DEPTH_PACKING=0;
    // Disco de trece muestras y salida directa en la zona enfocada.
    this.materialBokeh.fragmentShader=this.materialBokeh.fragmentShader.replace(
      /void main\(\) \{[\s\S]*$/, `void main() {
        float viewZ = getViewZ(getDepth(vUv));
        float shift = viewZ + focus;
        float blur = min(maxblur, max(0., abs(shift)-focus*.065)*aperture);
        vec4 center = texture2D(tColor,vUv);
        if (blur < .00065) { gl_FragColor = center; return; }
        vec3 sum = center.rgb * 2.;
        for (int i = 0; i < 12; i++) {
          float angle = float(i) * 2.39996323;
          vec2 offset = vec2(cos(angle),sin(angle)*aspect);
          offset *= blur * sqrt((float(i)+.5)/12.)*.53;
          float depth = getViewZ(getDepth(vUv+offset));
          float weight = 1. - smoothstep(focus*.018,focus*.09,abs(depth-viewZ));
          sum += mix(center.rgb,texture2D(tColor,vUv+offset).rgb,weight);
        }
        gl_FragColor = vec4(sum / 14., center.a);
      }`);
  }
  setSize(width,height){ this.uniforms.aspect.value=width/height; }
  render(renderer,write,read){
    this.uniforms.tDepth.value=read.depthTexture;
    this.uniforms.tColor.value=read.texture;
    renderer.setRenderTarget(this.renderToScreen?null:write);
    this._fsQuad.render(renderer);
  }
}

class OclusionDeEscena extends SSAOPass {
  constructor(...args){
    super(...args);
    // La oclusión del decorado se prueba contra la profundidad de la escena
    // completa. Así una tabla situada detrás de una cara no la oscurece.
    this.copyMaterial.depthTest=true;
    this.copyMaterial.uniforms.tProfundidadAO={value:this.normalRenderTarget.depthTexture};
    this.copyMaterial.fragmentShader=this.copyMaterial.fragmentShader
      .replace('void main()', 'uniform sampler2D tProfundidadAO;\nvoid main()')
      .replace('vec4 texel', 'gl_FragDepth = max(0., texture2D(tProfundidadAO, vUv).r - .00007);\nvec4 texel');
  }
  setSize(width,height){
    super.setSize(Math.ceil(width*.38),Math.ceil(height*.38));
  }
  render(renderer,write,read){
    const ocultos=[];
    const sombras=renderer.shadowMap.autoUpdate;
    this.scene.traverseVisible(o=>{
      if(o.isMesh&&(o.userData.sinAO||o.material?.alphaTest||o.material?.transparent||!o.material?.depthWrite)){
        o.visible=false;
        ocultos.push(o);
      }
    });
    this.ssaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix);
    this.ssaoMaterial.uniforms.cameraInverseProjectionMatrix.value.copy(this.camera.projectionMatrixInverse);
    renderer.shadowMap.autoUpdate=false;
    try { super.render(renderer,write,read); }
    finally {
      for(const o of ocultos)o.visible=true;
      renderer.shadowMap.autoUpdate=sombras;
    }
  }
}

export function crearEntornoPBR(T,renderer,scene){
  const room=new RoomEnvironment();
  const pmrem=new T.PMREMGenerator(renderer);
  const env=pmrem.fromScene(room,.045,.1,100,{size:128});
  room.dispose();
  pmrem.dispose();
  scene.environment=env.texture;
  scene.environmentIntensity=.75;
  return env;
}

export function crearPipelineCine(T,renderer,scene,camera,width,height,{tinta=false,exposicion=1.12}={}){
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=exposicion;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;
  // La revisión instalada (r187) redirige PCFSoftShadowMap al PCF filtrado.
  renderer.shadowMap.type=Number.parseInt(T.REVISION,10)>=187?T.PCFShadowMap:T.PCFSoftShadowMap;
  const entorno=crearEntornoPBR(T,renderer,scene);
  const target=new T.WebGLRenderTarget(width,height,{
    type:T.HalfFloatType,depthTexture:new T.DepthTexture(width,height),
  });
  const composer=new EffectComposer(renderer,target);
  const base=new RenderPass(scene,camera);
  const contorno=new Pass();
  contorno.enabled=tinta;
  contorno.needsSwap=false;
  if(tinta){
    const color=new T.Color('#1c1921');
    const effect=new OutlineEffect(renderer,{defaultColor:[color.r,color.g,color.b],defaultThickness:0});
    contorno.render=(r,_write,read)=>{
      const ocultos=[];
      scene.traverseVisible(o=>{
        if(!o.isMesh)return;
        const materiales=[o.material].flat();
        if(materiales.some(m=>m.userData.outlineParameters?.thickness>0))return;
        ocultos.push(o);
      });
      for(const o of ocultos)o.visible=false;
      r.setRenderTarget(read);
      try{effect.renderOutline(scene,camera);}
      finally{for(const o of ocultos)o.visible=true;}
    };
  }
  const ao=new OclusionDeEscena(scene,camera,width,height,12);
  ao.kernelRadius=6;
  ao.minDistance=.0008;
  ao.maxDistance=.034;
  for(const [i,v] of ao.kernel.entries()){
    const ang=i*2.39996323,z=(i+.5)/ao.kernel.length,r=Math.sqrt(1-z*z),s=.18+.82*z*z;
    v.set(Math.cos(ang)*r*s,Math.sin(ang)*r*s,z*s);
  }
  const dof=new BokehConProfundidad(scene,camera);
  const bloom=new UnrealBloomPass(new T.Vector2(width,height),.28,.65,.85);
  bloom.highPassUniforms.smoothWidth.value=.08;
  // Evalúa el umbral en valores perceptuales y difunde solo el excedente
  // del brillo. Así los rostros blancos conservan sus trazos y sombras.
  bloom.materialHighPassFilter.fragmentShader=bloom.materialHighPassFilter.fragmentShader
    .replace('float v = luminance( texel.xyz );',`float energy=luminance(texel.rgb);
      float x=energy*${exposicion.toFixed(4)};
      float v=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
      texel.rgb*=min(.62,max(0.,energy-1.15))/max(energy,.001);`);
  const setBloom=bloom.setSize.bind(bloom);
  bloom.setSize=(w,h)=>setBloom(Math.ceil(w*.67),Math.ceil(h*.67));
  const output=new OutputPass();
  const color=new ShaderPass({
    uniforms:{tDiffuse:{value:null}},
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v; uniform sampler2D tDiffuse;
      void main(){vec4 src=texture2D(tDiffuse,v);
        float vignette=smoothstep(.24,.72,length((v-.5)*vec2(.87,1.)));
        vec3 rgb=clamp((src.rgb-.5)*1.08+.5,0.,1.)*(1.-.15*vignette);
        gl_FragColor=vec4(rgb,src.a);}`,
  });
  const pasadas=[base,ao,contorno,dof,bloom,output,color];
  for(const pass of pasadas)composer.addPass(pass);
  composer.setSize(width,height);
  return {
    render(target){
      // CameraRig orienta la cámara hacia este punto de interés.
      dof.uniforms.focus.value=Math.max(camera.near,camera.position.distanceTo(target));
      composer.render(0);
    },
    dispose(){
      for(const pass of pasadas)pass.dispose();
      ao.ssaoMaterial.dispose();
      ao.noiseTexture.dispose();
      composer.dispose();
      entorno.dispose();
      scene.environment=null;
    },
  };
}

export function crearSombrasDeContacto(T){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createRadialGradient(64,64,2,64,64,64);
  gradient.addColorStop(0,'rgba(32,23,43,0.90)');
  gradient.addColorStop(.40,'rgba(43,31,53,0.72)');
  gradient.addColorStop(.73,'rgba(49,39,59,0.25)');
  gradient.addColorStop(1,'rgba(53,41,65,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const mapa=new T.CanvasTexture(canvas);
  mapa.colorSpace=T.SRGBColorSpace;
  const plano=new T.PlaneGeometry(1,1);
  const base=new T.MeshBasicMaterial({map:mapa,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  return (parent,x,y,z,w,d,opacity=.50)=>{
    const material=base.clone();
    material.opacity=opacity;
    const mesh=new T.Mesh(plano,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,d,1);
    mesh.rotation.x=-Math.PI/2;
    mesh.userData.sinAO=true;
    parent.add(mesh);
    return mesh;
  };
}

