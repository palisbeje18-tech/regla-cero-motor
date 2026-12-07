import { INK, curva, elipse, path, poligono, rgba, segmentos, tono, volumen } from './canvasDrawing.js';

const preset = (nombre, tipo, prenda, cuello, pantalon, detalle) => Object.freeze({
  nombre, tipo, prenda, cuello, pantalon, detalle,
});

export const costumePresets = Object.freeze({
  striped_hoodie: preset('Sudadera con franjas', 'sudadera', '#286297', '#bfcde6', '#26324a', '#f8f0e5'),
  school_hoodie: preset('Sudadera y mochila escolar', 'mochila', '#df7434', '#f2b375', '#3a425e', '#72a76b'),
  shop_apron: preset('Delantal de tendero', 'delantal', '#f2eade', '#4f7456', '#514639', '#d3c1a2'),
  police_uniform: preset('Uniforme policial', 'trabajo', '#293e6c', '#7994bb', '#272941', '#f5d179'),
  casual_shirt: preset('Camisa casual', 'camisa', '#3673ab', '#7dbcb9', '#23283a', '#f6e5cc'),
  plaid_rancher: preset('Camisa de cuadros', 'cuadros', '#a64d3e', '#bc6a52', '#29384f', '#fbe9c6'),
  suit_tie: preset('Traje y corbata', 'traje', '#3b3446', '#e7e1db', '#222231', '#9d424a'),
  lab_coat: preset('Bata de laboratorio', 'bata', '#e4e5db', '#adc9ce', '#414b62', '#627e91'),
  ancient_robe: preset('Túnica histórica', 'tunica', '#8f5b4b', '#c1a47b', '#493842', '#e3bf87'),
  imperial_royal: preset('Túnica imperial', 'real', '#7d344e', '#b87d45', '#45323f', '#f2cb75'),
  worker_uniform: preset('Uniforme de trabajo', 'trabajo', '#426a65', '#a9a670', '#2d3b40', '#e7d4a5'),
  prison_uniform: preset('Uniforme de prisión', 'prision', '#bf784a', '#d9a16c', '#73463c', '#f3dbba'),
  undershirt: preset('Camiseta sin mangas', 'sin_mangas', '#f4eee0', '#d0b5a1', '#4e392f', '#eee0cf'),
});

export const headgearPresets = Object.freeze({
  none: 'Sin tocado', captain_cap: 'Gorra de capitán', worker_helmet: 'Casco de trabajo',
  crown: 'Corona', scholar_hat: 'Sombrero de estudioso', hairpin_jade: 'Pasador de jade',
});

export function resolverVestuario(nombre, id) {
  if (!Object.hasOwn(costumePresets, nombre)) throw new RangeError(`Vestuario desconocido: ${nombre}`);
  const base = costumePresets[nombre];
  if (nombre === 'casual_shirt' && id === 'bruno') return { ...base, prenda: '#36684d', cuello: '#6a9571' };
  if (nombre === 'casual_shirt' && id === 'leo') return { ...base, prenda: '#c58d4e', cuello: '#edbd7d' };
  return base;
}

function tejido(c, x, y, w, h, ropa) {
  if (ropa.tipo === 'cuadros') {
    for (let i = 0; i < w; i += 28) {
      c.fillStyle = '#421a2031'; c.fillRect(x + i, y, 10, h);
      c.fillStyle = '#ffe3bb60'; c.fillRect(x + i + 14, y, 1.8, h);
      c.fillStyle = '#ffe3bb38'; c.fillRect(x + i + 18, y, .9, h);
    }
    for (let i = 0; i < h; i += 27) {
      c.fillStyle = '#561b2833'; c.fillRect(x, y + i, w, 8);
      c.fillStyle = '#fff0ce59'; c.fillRect(x, y + i + 13, w, 1.7);
    }
  } else {
    const sarga = tono(ropa.prenda, INK, .31);
    for (let i = -h; i < w; i += 7) {
      segmentos(c, [[x+i,y+h],[x+i+h*.63,y]], .8, rgba(sarga, .18));
    }
  }
}

const boton = (c, x, y, color) => {
  elipse(c,x,y,4.3,4.4,color,1.3);
  elipse(c,x+.8,y-.8,1.05,1.12,INK);
};

function bolsillo(c, x, y, w, h, ropa, tapa = false) {
  const color = tono(ropa.prenda, INK, .18);
  path(c, p => p.roundRect(x,y,w,h,[3,3,7,7]), rgba(ropa.prenda,.21), 3.5, color);
  segmentos(c, [[x+3,y+10],[x+w-3,y+10]], 1.8, rgba(color,.76));
  if (tapa) poligono(c, [[x,y],[x+w,y],[x+w*.47,y+19]], ropa.cuello, 2.7);
}

function camisa(c, ropa, y, alto) {
  poligono(c, [[-61,y-8],[-25,y-14],[0,y+21],[24,y-14],[61,y-8],[38,y+49],[0,y+28],[-36,y+49]], ropa.cuello, 4.3);
  curva(c,[0,y+27],[4,y+alto*.44],[4,y+alto], 3.6);
  const trabajo = ropa.tipo === 'trabajo', prision = ropa.tipo === 'prision';
  const frente = trabajo ? [-86,43] : [40];
  for (const x of frente) bolsillo(c,x,y+alto*.34,49,alto*.29,ropa,trabajo);
  for (const r of [.31,.47,.63,.80]) boton(c,11,y+alto*r,ropa.detalle);
  if (prision) {
    path(c,p=>p.roundRect(-74,y+alto*.40,46,23,4),ropa.detalle,2.5);
    segmentos(c,[[-64,y+alto*.40+11],[-39,y+alto*.40+11]],2,ropa.pantalon);
  }
}

function sudadera(c, ropa, y, alto) {
  for (const s of [-1, 1]) {
    if(ropa.tipo==='mochila'){
      curva(c,[s*68,y-18],[s*75,y+alto*.28],[s*80,y+alto*.86],18,tono(ropa.detalle,INK,.23));
      curva(c,[s*68,y-18],[s*75,y+alto*.28],[s*80,y+alto*.86],9,ropa.detalle);
    }else{
      curva(c, [s*91,y-18], [s*88,y+alto*.34], [s*104,y+alto*.67], 8, ropa.detalle);
      curva(c, [s*77,y-18], [s*75,y+alto*.29], [s*89,y+alto*.59], 4.5, ropa.detalle);
    }
    curva(c, [s*26,y+11], [s*16,y+alto*.27], [s*21,y+alto*.46], 3.3, ropa.cuello);
  }
  curva(c, [-61,y-19], [0,y+59], [61,y-19], 8, tono(ropa.prenda, INK, .37));
  poligono(c, [[-60,y+alto*.84],[-43,y+alto*.59],[43,y+alto*.59],[60,y+alto*.84]],
    tono(ropa.prenda, INK, .13), 3);
}

function traje(c, ropa, y, alto) {
  poligono(c,[[-77,y-20],[77,y-20],[36,y+alto],[3,y+alto*.72],[-38,y+alto]],ropa.cuello,4);
  poligono(c,[[-10,y+16],[10,y+16],[15,y+32],[2,y+43],[-14,y+32]],ropa.detalle,3);
  poligono(c,[[0,y+39],[16,y+alto*.68],[0,y+alto*.82],[-17,y+alto*.68]],ropa.detalle,3);
  for (const s of [-1,1]) {
    poligono(c,[[s*110,y-12],[s*56,y-13],[s*28,y+37],[s*49,y+56],
      [s*14,y+70],[s*7,y+alto],[s*121,y+alto]],ropa.prenda,3.9);
  }
  segmentoCostura(c,[[45,y+alto*.54],[87,y+alto*.51]],ropa.detalle);
  boton(c,18,y+alto*.85,ropa.cuello);
}

const segmentoCostura = (c,puntos,color) => segmentos(c,puntos,2.7,color);

function bata(c,ropa,y,alto) {
  poligono(c,[[-40,y-6],[39,y-6],[17,y+alto*.81],[-15,y+alto*.81]],ropa.cuello,3.5);
  for (const s of [-1,1]) {
    poligono(c,[[s*100,y-21],[s*51,y-8],[s*25,y+54],[s*48,y+62],
      [s*9,y+alto*.82],[s*4,y+alto],[s*119,y+alto]],ropa.prenda,3.7);
  }
  bolsillo(c,45,y+alto*.38,48,alto*.27,ropa);
  segmentos(c,[[70,y+alto*.38-11],[70,y+alto*.46]],4,ropa.detalle);
  for (const t of [.66,.79,.93]) boton(c,14,y+alto*t,'#b7b7af');
}

function tunica(c,ropa,y,alto) {
  const real = ropa.tipo === 'real';
  const d = real ? ropa.detalle : tono(ropa.prenda,ropa.detalle,.55);
  poligono(c,[[-79,y-7],[-45,y-16],[70,y+alto*.66],[48,y+alto*.71]],d,3.7);
  poligono(c,[[83,y-11],[46,y-13],[-46,y+alto*.73],[-80,y+alto*.65]],d,3.7);
  const cintaY = y+alto*.73;
  path(c,p=>p.roundRect(-121,cintaY,242,25,5),real?'#ab7241':'#594039',3.7);
  path(c,p=>p.roundRect(-18,cintaY+2,38,21,4),ropa.detalle,3);
  path(c,p=>p.roundRect(-7,cintaY+8,16,9,2),ropa.prenda,2.2);
  if (real) {
    for(let x=-80;x<=80;x+=20)poligono(c,[[x,cintaY+35],[x+5,cintaY+41],[x,cintaY+47],[x-5,cintaY+41]],d);
  }
}

export function dibujarVestuario(c,g,ropa,tinte,luz,envuelto=false) {
  c.save(); c.translate(g.x,0);
  const {y,rx,ry,visibleTop}=g;
  const abajo=y+ry, altoVisible=abajo-visibleTop, base=visibleTop+altoVisible*.72;
  const capsula=p=>p.ellipse(0,y,rx,ry,0,0,Math.PI*2);
  const relleno=envuelto?'#b69b7b':ropa.prenda;
  path(c,capsula,relleno);
  c.save(); c.beginPath(); capsula(c); c.clip();
  if (envuelto) {
    for(let yy=visibleTop-38;yy<abajo+46;yy+=33){
      poligono(c,[[-rx-4,yy],[-rx-4,yy+10],[rx+4,yy+57],[rx+4,yy+46]],'#e4caa4',2);
    }
  } else {
    tejido(c,-rx,y-ry,rx*2,ry*2,ropa);
    path(c,p=>{
      p.moveTo(-rx-4,base-3);p.quadraticCurveTo(0,base+10,rx+4,base-3);
      p.lineTo(rx+4,abajo+4);p.lineTo(-rx-4,abajo+4);p.closePath();
    },ropa.pantalon,3.4);
    const prendaY = visibleTop + 3, alto = base - prendaY;
    if(ropa.tipo==='traje')traje(c,ropa,prendaY,alto);
    else if(ropa.tipo==='bata')bata(c,ropa,prendaY,alto);
    else if(ropa.tipo==='tunica'||ropa.tipo==='real')tunica(c,ropa,prendaY,alto);
    else if(ropa.tipo==='sudadera'||ropa.tipo==='mochila')sudadera(c,ropa,prendaY,alto);
    else if(ropa.tipo==='delantal'){
      for(const s of [-1,1])curva(c,[s*51,prendaY-10],[s*45,prendaY+24],[s*44,prendaY+61],10,ropa.cuello);
      poligono(c,[[-54,prendaY+45],[54,prendaY+45],[86,base+8],[-86,base+8]],ropa.cuello,4);
      bolsillo(c,-36,prendaY+alto*.52,72,40,{...ropa,prenda:ropa.cuello});
    }
    else if(ropa.tipo==='sin_mangas'){
      curva(c,[-63,prendaY-15],[0,prendaY+56],[63,prendaY-15],5,ropa.cuello);
      for(const s of [-1,1])curva(c,[s*103,prendaY-13],[s*77,prendaY+29],[s*116,prendaY+53],4,ropa.cuello);
      for(const x of [-43,25,43])curva(c,[x,prendaY+57],[x+3,prendaY+88],[x+1,base-7],1.5,ropa.cuello);
    }
    else camisa(c,ropa,prendaY,alto);
    const pliegue = rgba(tono(ropa.prenda,INK,.58),.81);
    for(const s of [-1,1]){
      curva(c,[rx*s*.74,base-44],[rx*s*.58,base-33],[rx*s*.38,base-32],2.4,pliegue);
    }
    curva(c,[-rx*.30,base-16],[-rx*.19,base-15],[-rx*.10,base-8],2.3,pliegue);
  }
  volumen(c,{x:0,y,rx,ry},tinte,luz,.51);
  c.restore(); path(c,capsula,null,10); c.restore();
}

export function dibujarTocado(c,nombre,rx,ry){
  if (nombre === 'none') return;
  const ancho = rx / 165, y = -ry + 30;
  c.save(); c.translate(0,y); c.scale(ancho,ancho);
  if (nombre === 'captain_cap') {
    path(c,p=>{
      p.moveTo(-142,35);p.quadraticCurveTo(-149,-54,-71,-64);
      p.bezierCurveTo(21,-79,136,-50,142,31);p.quadraticCurveTo(17,64,-142,35);p.closePath();
    },'#394662',10);
    path(c,p=>{p.moveTo(-148,35);p.quadraticCurveTo(11,34,156,45);
      p.quadraticCurveTo(83,82,-146,53);p.closePath();},'#242332',8);
    elipse(c,13,5,13,13,'#d9ae65',4);
  } else if (nombre === 'worker_helmet') {
    path(c,p=>{p.moveTo(-147,42);p.bezierCurveTo(-147,-101,148,-101,148,42);
      p.quadraticCurveTo(20,65,-147,42);p.closePath();},'#ddab55',10);
    curva(c,[-24,-55],[-15,-15],[-17,35],5,'#b7793c');
    path(c,p=>p.roundRect(-161,30,322,21,9),'#c69543',8);
  } else if (nombre === 'crown') {
    poligono(c,[[-113,47],[-126,-42],[-72,3],[-42,-43],[0,-69],[43,-43],[71,3],[128,-43],[113,47]],'#dcb05b',9);
    path(c,p=>p.roundRect(-110,32,219,25,7),'#b58645',6);
    elipse(c,0,12,12,14,'#a74b58',3.5);
  } else if (nombre === 'scholar_hat') {
    poligono(c,[[-108,40],[-93,-43],[93,-43],[108,40]],'#47516d',8);
    poligono(c,[[-180,-33],[0,-79],[180,-33],[0,2]],'#2d3046',8);
    segmentos(c,[[149,-26],[156,26],[156,44]],5,'#d1a453');elipse(c,156,47,5,9,'#d5af60');
  } else if (nombre === 'hairpin_jade') {
    segmentos(c,[[45,40],[144,6]],9,'#406b58');
    segmentos(c,[[49,35],[145,4]],4,'#acd098');
    elipse(c,146,6,10,8,'#7fa78a',3);
  }
  c.restore();
}
