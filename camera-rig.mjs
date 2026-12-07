const clamp = n => Math.max(0, Math.min(1, n));
const cubic = (a, b, c, d, u) =>
  (1-u)**3*a + 3*(1-u)**2*u*b + 3*(1-u)*u*u*c + u**3*d;

// Curva de tiempo Bézier. Hay que invertir x antes de evaluar y.
function cubicBezier(x1, y1, x2, y2, x) {
  if (x <= 0 || x >= 1) return clamp(x);
  let lo = 0, hi = 1;
  for (let i = 0; i < 16; i++) {
    const u = (lo + hi) / 2;
    if (cubic(0,x1,x2,1,u) < x) lo = u;
    else hi = u;
  }
  return cubic(0,y1,y2,1,(lo+hi)/2);
}

function springProgress(u, controls) {
  u = clamp(u);
  const eased = cubicBezier(...controls,u);
  // Respuesta amortiguada acotada en los extremos para respetar el encuadre.
  return clamp(eased - .35*u*(1-u)*Math.exp(-6*u)*Math.sin(10*u));
}

const easeInOutExpo = u => u <= 0 || u >= 1 ? clamp(u)
  : u < .5 ? 2**(20*u-10)/2 : (2-2**(10-20*u))/2;
const blend = (a,b,u) => a.map((x,i)=>x+(b[i]-x)*u);
const poseBetween = (a,b,u) => ({
  position: blend(a.position,b.position,u),
  target: blend(a.target,b.target,u),
  fov: a.fov+(b.fov-a.fov)*u,
});

// Todas las muestras dependen solo del tiempo. Remotion puede pedir cuadros
// fuera de orden o renderizarlos en procesos separados.
export class CameraRig {
  constructor(T, camera, {breath=.03,fps=30}={}) {
    this.camera=camera;
    this.breath=breath;
    this.fps=fps;
    this.ray=new T.Raycaster();
    this.ndc=new T.Vector2();
    this.target=new T.Vector3();
  }

  keyframes(frames, {curve=[.23,.25,.48,1]}={}) {
    if (!frames.length || frames.some((key,i)=>i && key.time<=frames[i-1].time))
      throw new Error('Los keyframes de cámara deben tener tiempos crecientes.');
    return t => {
      const i=Math.max(0,frames.findLastIndex(k=>k.time<=t));
      const a=frames[i],b=frames[i+1];
      return b ? poseBetween(a,b,springProgress((t-a.time)/(b.time-a.time),curve))
        : poseBetween(a,a,0);
    };
  }

  blend(from,to,progress,curve=[.22,.10,.40,1]) {
    return poseBetween(from,to,springProgress(progress,curve));
  }

  apply(pose,t,{shake=0,breath=this.breath}={}) {
    const {camera}=this;
    camera.position.fromArray(pose.position);
    camera.position.x+=breath*Math.sin(t*2.7)+shake*.046;
    camera.position.y+=breath*.64*Math.sin(t*3.9+.4)+shake*.029;
    this.target.fromArray(pose.target);
    this.target.x+=breath*.34*Math.sin(t*2.1+.6);
    if (camera.fov!==pose.fov) {
      camera.fov=pose.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(this.target);
    camera.updateMatrixWorld();
  }

  whipPan(targetPos,duration=.28,{from,to}={}) {
    if (!from || !to || duration<=0) throw new Error('Define el origen y destino del barrido.');
    const end={...to,position:targetPos};
    return elapsed=>{
      const u=clamp(elapsed/duration);
      return {
        pose:poseBetween(from,end,easeInOutExpo(u)),
        blur:Math.sin(Math.PI*u)**6,
      };
    };
  }

  dollyThrough(portalPosition,interiorPos,{from,to,duration=1.15}={}) {
    if (!from || !to || duration<=0) throw new Error('Define los dos encuadres del portal.');
    const end={...to,position:interiorPos};
    const middle=portalPosition;
    const tangent=from.position.map((x,i)=>(end.position[i]-x)*.12);
    const before=middle.map((x,i)=>x-tangent[i]);
    const after=middle.map((x,i)=>x+tangent[i]);
    return elapsed=>{
      const u=clamp(elapsed/duration);
      const head=u<.5;
      const [a,b,c,d]=head
        ? [from.position,blend(from.position,middle,.38),before,middle]
        : [middle,after,blend(middle,end.position,.68),end.position];
      const position=a.map((x,i)=>cubic(x,b[i],c[i],d[i],head?u*2:(u-.5)*2));
      return {...poseBetween(from,end,springProgress(u,[.24,.13,.51,1])),position};
    };
  }

  objectWipe(blockerMesh,newSceneCallback,{from,covered,to,duration=.44}={}) {
    const frames=Math.round(duration*this.fps);
    if (frames<6) throw new Error('El barrido con objeto necesita al menos seis cuadros.');
    const coverAt=Math.floor(frames/2)-1;
    return (elapsed,t=elapsed)=>{
      const frame=elapsed*this.fps;
      const hidden=frame>=coverAt && frame<coverAt+2;
      const pose=frame<coverAt?this.blend(from,covered,frame/coverAt)
        : hidden?covered:this.blend(covered,to,(frame-coverAt-2)/(frames-coverAt-2));
      this.apply(pose,t,{breath:hidden?0:this.breath});
      if (hidden && !this.coversLens(blockerMesh))
        throw new Error('El objeto del barrido debe ocultar el encuadre completo.');
      // La escenografía se configura en cada muestra, incluso al retroceder.
      newSceneCallback(frame>=coverAt+1);
      return {hidden};
    };
  }

  coversLens(blocker) {
    // Usa un bloqueador opaco y convexo. Comprueba esquinas y centro, evitando
    // que una columna delgada, un material transparente o el plano near engañen.
    if (!blocker.visible || !blocker.material ||
      [blocker.material].flat().some(m=>m.transparent || m.opacity<1 || m.alphaTest>0)) return false;
    blocker.updateWorldMatrix(true,false);
    this.ray.far=this.camera.far;
    this.ray.near=0;
    for (const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0]]) {
      this.ray.setFromCamera(this.ndc.set(x,y),this.camera);
      if (!this.ray.intersectObject(blocker,false).some(hit=>
        -hit.point.applyMatrix4(this.camera.matrixWorldInverse).z>=this.camera.near)) return false;
    }
    return true;
  }
}

export function slowPushIn(pose,t,{velocidad=.18,angulo=0}={}){
  const vector=pose.position.map((n,i)=>pose.target[i]-n);
  const distancia=Math.hypot(...vector)||1;
  const avance=Math.min(distancia*.56,velocidad*t);
  const position=pose.position.map((n,i)=>n+vector[i]*avance/distancia);
  position[0]+=Math.sin(t*.73)*angulo;
  return {...pose,position};
}

export function parallaxPan(pose,t,{velocidad=.32,acompanar=.36}={}){
  const offset=t*velocidad;
  return {...pose,position:[pose.position[0]+offset,...pose.position.slice(1)],
    target:[pose.target[0]+offset*acompanar,...pose.target.slice(1)]};
}

export function rackFocus(from,to,elapsed,duration=.55){
  return blend(from,to,springProgress(elapsed/duration,[.25,.16,.49,1]));
}

export function cameraShake(elapsed,duration=.30){
  return elapsed<0||elapsed>=duration?0:
    (Math.sin(elapsed*71)+.34*Math.sin(elapsed*117))*(1-elapsed/duration)**2;
}

// Seis cuadros de barrido. El cambio de decorado cae en el pico del desenfoque.
export function barridoEntreEscenas(rig,salida,entrada,frame,primerFrame){
  const local=frame-primerFrame;
  const mitad=3;
  const siguiente=local>=mitad;
  if(local<0)return {siguiente:false,pose:salida,blur:0};
  if(local>=6)return {siguiente:true,pose:entrada,blur:0};
  const base=siguiente?entrada:salida;
  const aceleracion=siguiente?(6-local)/mitad:local/mitad;
  const direccion=siguiente?-1:1;
  const desplazada={...base,position:[base.position[0]+direccion*.76,...base.position.slice(1)],
    target:[base.target[0]+direccion*1.07,...base.target.slice(1)]};
  const frameLocal=aceleracion*mitad/rig.fps;
  const pan=rig.whipPan(desplazada.position,mitad/rig.fps,{from:base,to:desplazada});
  return {siguiente,pose:pan(frameLocal).pose,blur:Math.sin(local/6*Math.PI)**2};
}

