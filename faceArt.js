import { INK, STROKE, clamp, curva, elipse, path, rgba, segmentos, volumen } from './canvasDrawing.js';
import { dibujarTocado } from './costumePresets.js';

export const expressionPresets = Object.freeze({
  happy_arc: 'Alegría', smug_half: 'Sonrisa ladeada', skeptical: 'Escepticismo',
  panicked: 'Pánico', angry: 'Enojo', shocked: 'Sorpresa', talking: 'Hablando',
});

const mirada = {
  happy_arc: { ojos:'arco', cejas:[0,0], giro:[0,0], boca:'v' },
  smug_half: { ojos:'medio', cejas:[-5,6], giro:[-4,4], boca:'sesgo' },
  skeptical: { ojos:'medio', cejas:[1,-9], giro:[4,-5], boca:'duda' },
  panicked: { ojos:'amplio', cejas:[-18,-18], giro:[-8,8], boca:'grito' },
  angry: { ojos:'medio', cejas:[1,1], giro:[12,-12], boca:'dientes' },
  shocked: { ojos:'amplio', cejas:[-12,-12], giro:[0,0], boca:'o' },
  talking: { ojos:'punto', cejas:[-1,2], giro:[0,0], boca:'habla' },
};

function frente(c,d,rx,ry,tinte) {
  if (d.pelo==='rapado'||d.pelo==='patillas') return;
  const y = -ry+23;
  const perfil = p => {
    p.moveTo(-rx,6);
    if (d.pelo==='mono_lateral') {
      p.bezierCurveTo(-rx*.79,-10,-rx*.23,-42,rx*.28,-98);
      p.quadraticCurveTo(rx*.60,-58,rx+2,-38);
    } else if (d.pelo==='engominado') {
      p.bezierCurveTo(-rx*.85,-60,-rx*.58,-53,-rx*.35,-85);
      p.bezierCurveTo(rx*.01,-59,rx*.73,-84,rx+2,-22);
    } else if(d.pelo==='aprendiz') {
      p.bezierCurveTo(-rx*.81,-18,-rx*.78,-76,-rx*.48,-80);
      p.quadraticCurveTo(-rx*.21,-53,-12,-82);p.quadraticCurveTo(rx*.17,-49,rx*.38,-73);
      p.quadraticCurveTo(rx*.70,-79,rx+2,-26);
    } else {
      p.bezierCurveTo(-rx*.85,-44,-rx*.80,-77,-rx*.54,-77);
      p.bezierCurveTo(-rx*.22,-63,-rx*.06,-37,rx*.16,-52);
      p.bezierCurveTo(rx*.49,-77,rx*.84,-79,rx+2,-21);
    }
    p.lineTo(rx+4,-ry-9);p.lineTo(-rx-4,-ry-9);p.closePath();
  };
  path(c,perfil,d.colorPelo,6);
  c.save(); c.beginPath(); perfil(c); c.clip();
  const brillo = d.brilloPelo ?? tinte.light;
  const curvaUno=[[-rx*.72,y+19],[-rx*.35,y-9],[rx*.14,y+11]];
  const curvaDos=[[-rx*.57,y+34],[-rx*.19,y+5],[rx*.21,y+26]];
  curva(c,...curvaUno,5,rgba(brillo,d.pelo==='mono_lateral'?.79:.47));
  curva(c,...curvaDos,3.6,rgba(brillo,d.pelo==='mono_lateral'?.65:.31));
  c.restore();
}

function detallesCabello(c,d,rx,ry,antes) {
  if (d.pelo==='mono_lateral'&&antes) {
    elipse(c,rx*.75,ry*.37,53,59,d.colorPelo,STROKE);
    curva(c,[rx*.87,ry*.17],[rx*1.03,ry*.37],[rx*.90,ry*.58],3.8,d.brilloPelo??'#a36a54');
  }
  if(d.pelo==='mechon'&&!antes){
    path(c,p=>{
      p.moveTo(-rx*.64,-ry+34);p.quadraticCurveTo(-rx*.88,-ry+11,-rx*.79,-ry-5);
      p.quadraticCurveTo(-rx*.72,-ry-4,-rx*.65,-ry+5);
      p.quadraticCurveTo(-rx*.70,-ry-28,-rx*.55,-ry-32);
      p.quadraticCurveTo(-rx*.43,-ry-14,-rx*.53,-ry+13);
      p.quadraticCurveTo(-rx*.48,-ry+21,-rx*.42,-ry+25);p.closePath();
    },d.colorPelo,6);
  }
  if(d.pelo==='patillas'&&!antes){
    for(const s of [-1,1]){
      elipse(c,s*(rx-4),24,17,26,d.piel,6);
      c.save();c.scale(s,1);
      path(c,p=>{
        p.moveTo(rx-16,-47);p.quadraticCurveTo(rx+4,-37,rx+4,-18);
        p.lineTo(rx-4,16);p.quadraticCurveTo(rx-11,27,rx-21,19);
        p.lineTo(rx-26,-7);p.quadraticCurveTo(rx-21,-31,rx-16,-47);p.closePath();
      },d.colorPelo,5.6);
      curva(c,[rx-14,-31],[rx-7,-18],[rx-12,4],3,'#bcb9bd');c.restore();
    }
  }
}

function ojos(c,e,d,blink,lado) {
  const ojos = e.ojos==='punto'&&d.cara==='infantil'?'amplio':e.ojos;
  for (const [i,x] of [-46,46].entries()) {
    const asimetria = d.cara==='versatil'&&i===1?-5:0;
    const y=-34+e.cejas[i]+asimetria;
    const ang=e.giro[i]+(d.cara==='rival'?(i?-3:3):0);
    curva(c,[x-20,y-ang],[x,y-7],[x+20,y+ang],d.cara==='veterano'?10:8.5);
    const abre=1-blink*.92;
    if(abre<.24){segmentos(c,[[x-13,9],[x+13,9]],5.8);continue;}
    if(ojos==='arco')curva(c,[x-18,13],[x,-22*abre],[x+18,13],6.2);
    if(ojos==='amplio'){
      const r=d.cara==='infantil'?29:25;
      elipse(c,x,9,r*.88,r*abre,'#fff7ef',6.1);
      elipse(c,x+lado*6,9,r*.24,r*.25*abre,INK);
    }
    if(ojos==='punto')elipse(c,x+lado*5,9,8.5,12*abre,INK);
    if(ojos==='medio'){
      path(c,p=>{p.moveTo(x-19,5);p.lineTo(x+19,5);p.bezierCurveTo(x+18,29*abre,x-18,29*abre,x-19,5);},'#fff8ee',4.5);
      elipse(c,x+lado*6,11,8.3,8.0*abre,INK);
      segmentos(c,[[x-22,5],[x+21,5]],6.4);
    }
  }
}

function boca(c,e,d,t,habla,lado) {
  const y=d.bigote?69:55;
  if(d.bigote){
    path(c,p=>{
      p.moveTo(0,43);p.bezierCurveTo(-10,25,-21,38,-31,43);
      p.quadraticCurveTo(-21,59,0,50);p.quadraticCurveTo(21,59,31,43);
      p.bezierCurveTo(21,38,10,25,0,43);p.closePath();
    },d.bigote,4.8);
  }
  if(e.boca==='v')curva(c,[-13,y-2],[-2,y+19],[13,y-3],5.9);
  else if(e.boca==='duda')curva(c,[-14,y+5],[2,y-5],[13,y+3],5.8);
  else if(e.boca==='sesgo')curva(c,[-17,y+4],[7*lado,y+10],[17,y-6],6.3);
  else if(e.boca==='dientes'){
    path(c,p=>p.roundRect(-22,y-5,44,20,6),'#fff6e8',5.6);
    segmentos(c,[[-18,y+5],[18,y+5]],2.3);
    for(const x of [-9,0,9])segmentos(c,[[x,y-2],[x,y+13]],2.1);
  }else{
    const abrir=e.boca==='habla'?clamp(habla??(.43+.37*Math.sin(t*16)),.08,1):1;
    const h=e.boca==='grito'?25:e.boca==='o'?15:4+11*abrir;
    elipse(c,0,y+5,e.boca==='grito'?19:12,h,INK);
    if(h>=12)elipse(c,1,y+5+h*.41,7.8,3.3,'#c96d72');
  }
}

export function dibujarCara(c,d,g,tinte,luz,{expression,t,blink,facing,habla,headgear}) {
  const {x,y,rx,ry}=g;
  const e=mirada[expression]??mirada.skeptical;
  c.save(); c.translate(x,y);
  detallesCabello(c,d,rx,ry,true);
  const cara=p=>p.ellipse(0,0,rx,ry,0,0,Math.PI*2);
  path(c,cara,d.piel);
  c.save();c.beginPath();cara(c);c.clip();
  volumen(c,{x:0,y:0,rx,ry},tinte,luz,.34,true);
  for(const s of [-1,1]){
    const cx=s*91,cy=41,r=33;
    const g=c.createRadialGradient(cx,cy,0,cx,cy,r);
    g.addColorStop(0,'rgba(244,125,125,.30)');g.addColorStop(1,'rgba(244,125,125,0)');
    c.fillStyle=g;c.fillRect(cx-r,cy-r,r*2,r*2);
  }
  frente(c,d,rx,ry,tinte);
  c.restore();path(c,cara,null,STROKE);detallesCabello(c,d,rx,ry,false);
  c.save(); c.translate(facing*6,0);
  ojos(c,e,d,blink,facing); boca(c,e,d,t,habla,facing); c.restore();
  dibujarTocado(c,headgear,rx,ry);
  c.restore();
}
