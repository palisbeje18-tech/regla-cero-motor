import {crearMotorIlustrado} from './motor-ilustrado.mjs';
import {slowPushIn,parallaxPan} from './camera-rig.mjs';
import {crearIncendioEstilizado} from './incendio-estilizado.mjs';

export const fpsCapsula=30,cuadrosCapsula=228;
const entradaFuego=2.94;
const pinza=(x)=>Math.max(0,Math.min(1,x));
const suave=(x)=>{const a=pinza(x);return a*a*(3-2*a);};
const azar=i=>{const x=Math.sin(i*70.54+9.3)*27495.137;return x-Math.floor(x);};

export function crearUtileriaRural(T,padre,{cercaDeMuestra=true,utileriaDeMuestra=true,brochaVisible=true}={}){
  const material=color=>new T.MeshStandardMaterial({color,roughness:.78});
  function pieza(geo,mat,x,y,z,p=padre){
    const m=new T.Mesh(geo,mat);p.add(m);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m;
  }
  const caja=(mat,x,y,z,w,h,d,p)=>pieza(new T.BoxGeometry(w,h,d),mat,x,y,z,p);
  const madera=material('#995f39'),ocre=material('#bd8855'),abeto=material('#755037');
  const mapa=document.createElement('canvas');mapa.width=512;mapa.height=128;
  const c=mapa.getContext('2d');c.fillStyle='#d4ab72';c.fillRect(0,0,512,128);
  for(let i=0;i<88;i++){
    const y=i*1.51,a=azar(i);
    c.beginPath();c.moveTo(0,y);
    c.bezierCurveTo(162,y+a*6,315,y-a*8,512,y+a*3);
    c.lineWidth=.35+a*1.20;c.strokeStyle=i%5?'#6e493842':'#f4ce8c73';c.stroke();
  }
  const tex=new T.CanvasTexture(mapa);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  madera.map=tex;ocre.map=tex;abeto.map=tex;
  const cerca=new T.Group();padre.add(cerca);
  cerca.visible=cercaDeMuestra;
  const hierro=material('#534355');
  for(let i=0;i<7;i++){
    const x=-4.8+i*1.60;
    caja(i%2?abeto:madera,x,.59,-.63,.108,1.18,.115,cerca);
    for(const y of [.41,.84]){
      const clavo=pieza(new T.CylinderGeometry(.011,.011,.016,8),hierro,x,y,-.536,cerca);
      clavo.rotation.x=Math.PI/2;
      if(i<6)caja(i%2?ocre:madera,x+.80,y,-.564,1.62,.105,.076,cerca);
    }
  }

  const paja=material('#bc985a'),pasto=material('#75854c'),suelo=material('#a78051');
  const tierraCanvas=document.createElement('canvas');
  tierraCanvas.width=tierraCanvas.height=512;
  const tierraCtx=tierraCanvas.getContext('2d');
  tierraCtx.fillStyle='#c6b39c';tierraCtx.fillRect(0,0,512,512);
  for(let i=0;i<2200;i++){
    tierraCtx.fillStyle=i%4===0?'#f5e3c150':i%3===0?'#56433232':'#a68c7442';
    tierraCtx.fillRect(azar(i+155)*512,azar(i+5612)*512,1+azar(i+921)*3,.7+azar(i+240)*1.7);
  }
  const tierraMap=new T.CanvasTexture(tierraCanvas);
  tierraMap.colorSpace=T.SRGBColorSpace;tierraMap.anisotropy=8;
  tierraMap.wrapS=tierraMap.wrapT=T.RepeatWrapping;tierraMap.repeat.set(10,10);
  suelo.map=tierraMap;
  const tierra=caja(suelo,0,-.09,-1.7,18,.18,24);
  tierra.castShadow=false;
  const roca=material('#c8b491'),grano=material('#927a62');
  const camellon=caja(pasto,0,-.004,-4,18,.037,4);
  camellon.castShadow=false;camellon.visible=utileriaDeMuestra;
  const pedrusco=new T.DodecahedronGeometry(1,0);
  for(let i=0;i<39;i++){
    const piedra=pieza(pedrusco,i%2?roca:grano,-4.1+azar(i+5)*9,.011,3.1-azar(i+8)*7);
    const v=.019+azar(i+91)*.063;
    piedra.scale.set(v,v*.29,v*.63);piedra.rotation.y=i*1.4;
  }
  for(let i=0;i<(utileriaDeMuestra?3:0);i++){
    const b=caja(paja,-2.31+i*.55,.19+(i%2)*.36,-2.24,.68,.37,.40);
    b.rotation.y=.13*i;
    for(const s of [-1,1])caja(abeto,b.position.x+s*.21,b.position.y,-2.03,.026,.37,.018);
  }

  const brocha=new T.Group();padre.add(brocha);brocha.visible=brochaVisible;
  caja(abeto,0,.071,0,.030,.159,.026,brocha);
  caja(hierro,0,.157,0,.096,.040,.035,brocha);
  caja(material('#ede0c6'),0,.205,0,.091,.061,.034,brocha);
  for(const x of [-.033,-.014,.005,.024])caja(abeto,x,.207,.019,.003,.053,.003,brocha);
  return {pieza,caja,material,brocha,madera,ocre,abeto,hierro};
}

export function crearCaballoRural(T,padre,u,{color='#a87549',apoyar=false}={}){
  const grupo=new T.Group();padre.add(grupo);
  const pelo=u.material(color),sombra=u.material('#694531'),crin=u.material('#50353b'),
    casco=u.material('#4b4651'),ojo=u.material('#291f28');
  const marfil=u.material('#f0dec3'), iris=u.material('#593527');
  const reflejo=new T.MeshBasicMaterial({color:'#fff1dd'});
  const esfera=new T.SphereGeometry(1,22,15);
  const cascoGeo=new T.CylinderGeometry(.041,.060,.112,11).scale(1,1,.89);
  function forma(p,mat,pos,s){
    const m=u.pieza(esfera,mat,...pos,p);m.scale.fromArray(s);return m;
  }
  function tramo(p,mat,a,b,r0,r1){
    const inicio=new T.Vector3(...a),fin=new T.Vector3(...b),d=fin.clone().sub(inicio);
    const m=u.pieza(new T.CylinderGeometry(r1,r0,d.length(),12),mat,...inicio.lerp(fin,.5).toArray(),p);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
    return m;
  }
  forma(grupo,pelo,[0,1.03,0],[.67,.31,.29]);
  forma(grupo,pelo,[-.40,1.02,0],[.38,.34,.275]);
  forma(grupo,pelo,[.40,1.07,0],[.34,.32,.264]);
  const cuello=forma(grupo,pelo,[.57,1.35,0],[.27,.51,.21]);cuello.rotation.z=-.38;
  const nuca=forma(grupo,crin,[.46,1.42,-.045],[.12,.43,.16]);nuca.rotation.z=-.38;
  const cabeza=new T.Group();cabeza.position.set(.76,1.67,0);grupo.add(cabeza);
  const frontal=forma(cabeza,pelo,[.065,-.015,0],[.207,.244,.151]);frontal.rotation.z=.42;
  const morro=forma(cabeza,pelo,[.183,-.156,.015],[.215,.124,.137]);morro.rotation.z=-.23;
  forma(cabeza,sombra,[.322,-.174,.016],[.058,.078,.112]);
  const patas=[];
  for(const s of [-1,1]){
    const orbita=new T.Group();
    orbita.position.set(.135,.030,s*.128);
    orbita.rotation.y=s>0?.24:Math.PI-.24;
    cabeza.add(orbita);
    forma(orbita,ojo,[0,0,.007],[.048,.038,.022]);
    forma(orbita,marfil,[.001,-.001,.023],[.040,.030,.010]);
    forma(orbita,iris,[s*.010,-.003,.031],[.026,.027,.007]);
    forma(orbita,ojo,[s*.011,-.004,.036],[.019,.022,.004]);
    forma(orbita,reflejo,[-.004,.007,.041],[.008,.007,.004]);
    forma(cabeza,ojo,[.298,-.139,s*.111],[.017,.012,.010]);
    const oreja=forma(cabeza,pelo,[.007,.225,s*.09],[.045,.129,.041]);oreja.rotation.z=-.32;
    for(const x of [-.42,.38]){
      const z=s*.177, atrás=x<0, rodilla=x+(atrás?-.10:.07),pata=x+(atrás?-.045:.052);
      const cadera=new T.Group(),articulacion=new T.Group();
      cadera.position.set(x,.98,z);articulacion.position.set(rodilla-x,-.52,0);
      grupo.add(cadera);cadera.add(articulacion);
      tramo(cadera,pelo,[0,0,0],[rodilla-x,-.52,0],atrás?.107:.099,.061);
      forma(articulacion,pelo,[0,-.02,0],[.064,.079,.059]);
      tramo(articulacion,sombra,[0,.03,0],[pata-rodilla,-.363,0],.060,.036);
      const pezuña=u.pieza(cascoGeo,casco,pata-rodilla+.019,-.402,0,articulacion);
      pezuña.rotation.z=.13;
      patas.push({cadera,articulacion,pezuña,atras:atrás,lado:s});
    }
  }
  const cola=new T.Group();cola.position.set(-.61,1.15,0);grupo.add(cola);
  const trayectoria=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(-.22,-.14,0),
    new T.Vector3(-.27,-.41,.04),new T.Vector3(-.38,-.62,.10)]);
  u.pieza(new T.TubeGeometry(trayectoria,16,.062,9,false),crin,0,0,0,cola);
  const suelo=new T.Vector3();
  return {grupo,cabeza,actualizar(t,toque=0,carrera=0){
    cabeza.rotation.z=-.042*Math.sin(t*2.7)+.18*toque;
    cola.rotation.x=.28*Math.sin(t*3)+.13*toque;
    cola.rotation.z=.34*carrera;
    let apoyo=Infinity;
    for(const {cadera,articulacion,pezuña,atras,lado} of patas){
      const fase=t*20+(atras?2.7:0)+lado*.52;
      cadera.rotation.z=Math.sin(fase)*.67*carrera;
      articulacion.rotation.z=(atras?1:-1)*Math.max(0,Math.cos(fase))*.88*carrera;
      if(apoyar)for(const borde of [-.047,.047]){
        suelo.set(borde,-.056,0).applyEuler(pezuña.rotation).add(pezuña.position)
          .applyEuler(articulacion.rotation).add(articulacion.position)
          .applyEuler(cadera.rotation).add(cadera.position).applyEuler(grupo.rotation);
        apoyo=Math.min(apoyo,suelo.y);
      }
    }
    if(apoyar)grupo.position.y=.009-apoyo*grupo.scale.y;
  }};
}

export function crearMuestraCapsula(T,canvas,fondo){
  const motor=crearMotorIlustrado(T,canvas,{estilo:'capsula',escenarios:{patio:{tema:'valle',fondo,
    decoradoBase:false,sueloBase:false,primerPlanoBase:false,encuadreFondo:{alto:36,ancho:1.45,posicion:[0,-.7,-25]}}}});
  const escenario=motor.etapas.patio.accion;
  const u=crearUtileriaRural(T,escenario);
  const animal=crearCaballoRural(T,escenario,u);
  animal.grupo.position.set(.41,0,-1.63);animal.grupo.rotation.y=-.14;
  const fuego=crearIncendioEstilizado(T,escenario,{origen:[-.79,0,-4.03],ancho:4.8,altura:1.64,cantidad:18});
  const ana=motor.actor('patio',{alto:1.63,cabello:'mono',colorCabello:'#613927',anchoTorso:67,fase:.39,
    vestuario:{principal:'#9c4541',cuello:'#e39d81',cuadros:true,sombra:'#773743',pantalon:'#263954'}});
  const guardian=motor.actor('patio',{alto:1.73,cabello:'rapado',anchoTorso:78,piel:'#fff0df',fase:1.09,
    vestuario:{principal:'#397356',cuello:'#a3af77',sombra:'#2f5340',pantalon:'#342d39'}});
  const mano=new T.Vector3();
  const base={position:[.61,1.78,4.91],target:[-.12,1.03,-.17],fov:42};
  const detalle={position:[.16,1.61,4.10],target:[-.38,1.08,.18],fov:39};
  const reaction={position:[.71,1.57,3.58],target:[.50,1.09,.12],fov:34};
  const salida={position:[.73,1.84,4.62],target:[.15,1.31,-.55],fov:41};
  const giro=motor.rig.whipPan(reaction.position,.20,{from:detalle,to:reaction});

  return {render(frame){
    const t=frame/fpsCapsula;
    const fuegoVivo=suave((t-entradaFuego)/.38);
    let pose,blur=0;
    if(t<2.8){
      pose=slowPushIn(motor.rig.blend(base,detalle,t/2.8),t,{velocidad:.051,angulo:.06});
    }else if(t<3){
      ({pose,blur}=giro(t-2.8));
    }else{
      pose=parallaxPan(motor.rig.blend(reaction,salida,suave((t-3)/4.4)),t-3,
        {velocidad:.072,acompanar:.4});
    }
    const caminar=t<1.05;
    motor.render({id:'patio',t,pose,iluminacion:fuegoVivo>.03?'incendio':'dia',actuar(){
      fuego.actualizar(t,fuegoVivo);animal.actualizar(t,fuegoVivo);
      const derecha=t<2.65?[237,185+Math.sin(t*8)*4]:[221,212];
      ana.render(t,{position:[-.76+.32*suave(t/1.05),0,.44],velocidad:caminar?.42:0,
        expression:t<1.60?'happy_arc':t<3.73?'smug_half_lid':'panicked_wide',
        mirada:t<2.65?.81:-.56,mas:2.65,grips:{derecha},codos:{derecha:[202,202]}});
      ana.p.handGrip('derecha',mano);
      u.brocha.position.copy(mano);u.brocha.rotation.set(.10,.04,-.58+.16*Math.sin(t*8));
      guardian.render(t,{position:[.76,0,.15],expression:t<1.55?'skeptical':t<entradaFuego?'smug_half_lid':
        t<5.10?'panicked_wide':'skeptical',mirada:t<2.7?-.60:.87,mas:2.83,pose:t>3&&t<4.7?'cabeza':'idle'});
    }});
    return blur;
  },dispose:motor.dispose};
}

