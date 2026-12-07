const clamp=n=>Math.max(0,Math.min(1,n));

export function walkCycle(t,speed,{inicio=0,zancada=.53}={}) {
  const frecuencia=Math.abs(speed)/zancada;
  const local=Math.max(0,t-inicio)*frecuencia;
  const fase=(local%1)*Math.PI*2;
  const amplitud=Math.min(1,Math.abs(speed)/1.5);
  const piernas=[0,.5].map(offset=>{
    const p=(local+offset)%1;
    // Apoyo durante la mayor parte del paso. La rodilla recoge el pie libre.
    const vuelo=p<.59?0:Math.sin(Math.PI*(p-.59)/.41);
    const avance=p<.59?1-2*p/.59:-Math.cos(Math.PI*(p-.59)/.41);
    return {avance:avance*amplitud*Math.sign(speed),vuelo:vuelo*amplitud};
  });
  return {piernas,brazos:Math.cos(fase)*amplitud,rebote:Math.sin(fase)**2*.035*amplitud};
}

export function pisadas(inicio,fin,speed,{zancada=.53,fps=30}={}) {
  if (!speed || fin<=inicio) return [];
  const intervalo=zancada/(2*Math.abs(speed));
  return Array.from({length:Math.ceil((fin-inicio)/intervalo)},(_,i)=>
    Math.round((inicio+i*intervalo)*fps));
}

export function dirigirMirada(t,inicio,mira,giro) {
  const suave=u=>{u=clamp(u);return u*u*(3-2*u);};
  const edad=t-inicio;
  return {ojos:mira*suave(edad/.09),cabeza:giro*suave((edad-.10)/.20)};
}

export function actuacion(t,{fase=0,impacto,speed=0,inicio=0,fps=30}={}) {
  // Cada personaje tiene su propia fase y un intervalo de 2.5 a 3.5 s.
  const ciclo=3+.50*Math.sin(fase*1.73);
  const edad=((t+fase)%ciclo+ciclo)%ciclo;
  const parpadeo=edad<3/fps;
  const respiracion=Math.sin(t*4.6+fase);
  const tiempoImpacto=t-(impacto??Infinity);
  const cuatro=4/fps;
  const anticipa=tiempoImpacto>=-cuatro&&tiempoImpacto<0
    ? Math.sin(Math.PI*clamp(1+tiempoImpacto/cuatro)) : 0;
  const golpe=tiempoImpacto>=0&&tiempoImpacto<cuatro?1-tiempoImpacto/cuatro:0;
  const squash=.032*anticipa+.08*golpe;
  const marcha=speed?walkCycle(t,speed,{inicio}):null;
  return {marcha,parpadeo,respiracion,anticipa,
    scaleY:1+.02*respiracion-squash,scaleX:1-.01*respiracion+squash,
    cabeza:Math.sin(t*2.8+fase)*.033};
}

