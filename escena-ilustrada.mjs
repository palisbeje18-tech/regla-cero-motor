import {extrusionBiselada} from './materiales-pbr.mjs';
import {cieloPintado} from './atmosfera.mjs';

export const capasIlustradas=['atmosfera','horizonte','decorado','suelo','accion','primerPlano'];
const pigmentos={
  patio:{cielo:'#a2a7bf',alto:'#365481',bajo:'#eab17e',piedra:'#bd9872',
    junta:'#483a48',suelo:'#a87e66',verde:'#516d65',sombra:'#493953',tela:'#944d51'},
  valle:{cielo:'#9eb2c3',alto:'#34577e',bajo:'#c8d8c8',piedra:'#6f8079',
    junta:'#3d4a4f',suelo:'#9a8664',verde:'#4f6c50',sombra:'#3e5349',tela:'#896042'},
};

function rng(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function canvas(T,w,h,paint){
  const cv=document.createElement('canvas');
  cv.width=w;cv.height=h;
  paint(cv.getContext('2d'));
  const t=new T.CanvasTexture(cv);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  return t;
}
function estuco(T,pal,adoquin){
  const t=canvas(T,1024,1024,c=>{
    const rand=rng(9301);
    c.fillStyle=pal.junta;c.fillRect(0,0,1024,1024);
    const w=adoquin?128:204.8,h=adoquin?96:130;
    for(let y=-h;y<1024;y+=h){
      const fila=Math.round(y/h);
      for(let j=-1;j<=1024/w;j++){
        const x=j*w+(fila%2)*w*.5;
        c.beginPath();
        c.moveTo(x+6,y+5);c.lineTo(x+w-8,y+5);
        c.lineTo(x+w-3,y+11);c.lineTo(x+w-5,y+h-9);
        c.lineTo(x+w-13,y+h-4);c.lineTo(x+13,y+h-4);
        c.lineTo(x+4,y+h-11);c.closePath();
        c.fillStyle=adoquin?pal.suelo:pal.piedra;c.fill();
        c.save();c.clip();
        c.fillStyle=rand()<.53?'#321f4526':'#ffddbb27';c.fillRect(x,y,w,h);
        c.fillStyle='#f9d9aa63';c.fillRect(x+5,y+5,w-10,4.2);
        c.fillStyle='#32263777';c.fillRect(x+5,y+h-8,w-10,5.2);
        for(let k=0;k<11;k++){
          const xx=x+9+rand()*(w-16),yy=y+11+rand()*(h-22),s=rand();
          c.fillStyle=k%2?'#ffdf9c24':'#2e293746';
          c.fillRect(xx,yy,2+s*10,1+s*1.8);
        }
        if(rand()>.40){
          c.strokeStyle='#4b3a4d72';c.lineWidth=2;
          c.beginPath();c.moveTo(x+w*.44,y+6);
          c.lineTo(x+w*.40,y+h*.22);c.lineTo(x+w*.52,y+h*.39);c.lineTo(x+w*.48,y+h*.51);c.stroke();
        }
        c.restore();
      }
    }
  });
  t.wrapS=t.wrapT=T.RepeatWrapping;
  return t;
}

function sueloNatural(T,p){
  const t=canvas(T,1024,1024,c=>{
    const rand=rng(724);
    c.fillStyle=p.suelo;c.fillRect(0,0,1024,1024);
    for(let i=0;i<5800;i++){
      const x=rand()*1024,y=rand()*1024;
      c.fillStyle=['#38294227','#ffe6a550','#54594661','#a4b08751'][i%4];
      c.beginPath();c.ellipse(x,y,rand()*9+.7,rand()*3+.48,rand()*2,0,Math.PI*2);c.fill();
    }
  });
  t.wrapS=t.wrapT=T.RepeatWrapping;
  return t;
}

function alfombra(T){
  return canvas(T,256,512,c=>{
    c.fillStyle='#552f43';c.fillRect(0,0,256,512);
    c.fillStyle='#995256';c.fillRect(17,10,222,492);
    c.strokeStyle='#dfaa6d';c.lineWidth=3;
    for(const n of [12,21,29])c.strokeRect(n,n,256-2*n,512-2*n);
    for(let y=41;y<477;y+=47)for(const x of [45,122,200]){
      c.fillStyle=x===122?'#6f5355':'#c38c5e';
      c.beginPath();c.moveTo(x,y-13);c.lineTo(x+15,y);c.lineTo(x,y+13);
      c.lineTo(x-15,y);c.closePath();c.fill();
      c.fillStyle='#e0ba79';c.fillRect(x-3,y-3,6,6);
    }
    c.globalAlpha=.20;
    for(let x=0;x<256;x+=3)c.fillRect(x,0,1,512);
  });
}

function frente(T,tipo,p){
  return canvas(T,520,760,c=>{
    c.filter='blur(4px)';
    if(tipo==='patio'){
      c.fillStyle='#45364f';c.fillRect(30,5,39,490);
      c.fillStyle='#262842';c.fillRect(12,24,452,22);
      c.fillStyle='#b99a6a';c.fillRect(69,53,370,6);
      const tejido=c.createLinearGradient(80,0,405,0);
      tejido.addColorStop(0,'#542f43');tejido.addColorStop(.43,p.tela);tejido.addColorStop(1,'#4a3048');
      c.fillStyle=tejido;
      c.beginPath();c.moveTo(102,53);c.bezierCurveTo(85,178,140,361,111,574);
      c.lineTo(261,682);c.lineTo(428,562);c.bezierCurveTo(393,362,431,224,414,54);
      c.closePath();c.fill();
      c.strokeStyle='#e0af6b';c.lineWidth=9;
      c.beginPath();c.moveTo(129,73);c.bezierCurveTo(113,266,167,396,136,553);
      c.lineTo(261,643);c.lineTo(406,548);c.bezierCurveTo(383,340,415,202,390,76);c.stroke();
      c.fillStyle='#d3ab74';c.beginPath();c.moveTo(264,223);c.lineTo(309,290);
      c.lineTo(256,347);c.lineTo(210,289);c.closePath();c.fill();
    }else{
      const rand=rng(2198);
      c.strokeStyle='#262d33';c.lineCap='round';c.lineWidth=28;
      c.beginPath();c.moveTo(414,128);c.quadraticCurveTo(296,170,94,506);c.stroke();
      for(let i=0;i<44;i++){
        const x=92+rand()*438,y=82+rand()*527;
        c.fillStyle=['#293a3d','#3b5145','#49644c','#6a7950'][i%4];
        c.save();c.translate(x,y);c.rotate(rand()*3.7);
        c.beginPath();c.moveTo(0,-47);c.quadraticCurveTo(32,-17,1,59);
        c.quadraticCurveTo(-34,-5,0,-47);c.fill();c.restore();
      }
    }
  });
}

export function crearEscenarioIlustrado(T,scene,materiales,{
  tema='patio',fondo=null,paleta={},anochecer=tema==='patio',
  decoradoBase=true,sueloBase=true,primerPlanoBase=true,encuadreFondo={},radioCielo=70,
  cieloProcedural=false,horizonteBase=true,construir,
}={}){
  if(!pigmentos[tema])throw new Error('Tema ilustrado desconocido: '+tema);
  const p={...pigmentos[tema],...paleta};
  const root=new T.Group();
  const capas=capasIlustradas.map(nombre=>{
    const g=new T.Group();g.name=nombre;root.add(g);return g;
  });
  scene.add(root);
  const [cielo,horizonte,decorado,suelo,accion,primerPlano]=capas;
  const nuevo=(padre,geo,material,x,y,z,sombra=true)=>{
    const m=new T.Mesh(geo,material);
    m.position.set(x,y,z);m.castShadow=sombra;m.receiveShadow=sombra;padre.add(m);return m;
  };
  const color=c=>new T.Color(c);
  const cieloMat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{alto:{value:color(p.alto)},bajo:{value:color(p.bajo)},tarde:{value:anochecer?1:0}},
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:cieloProcedural?`varying vec3 v;
      ${cieloPintado}
      void main(){
        vec3 d=normalize(v);
        vec3 c=luzDeCielo(d,normalize(vec3(-.50,.42,.25)),0.,0.);
        gl_FragColor=vec4(c,1.);
      }`:`varying vec3 v;uniform vec3 alto,bajo;uniform float tarde;
      void main(){vec3 d=normalize(v);
        vec3 s=normalize(vec3(-.34,.16,-.94));float ang=acos(clamp(dot(d,s),-1.,1.));
        float pano=smoothstep(-.22,.67,d.y);
        float corona=exp(-ang*5.1)*tarde;
        float rayos=.65+.35*sin(atan(d.y-s.y,d.x-s.x)*23.);
        vec3 c=mix(bajo,alto,pano)+corona*rayos*vec3(.17,.095,.038)
          +tarde*(1.-smoothstep(.078,.087,ang))*vec3(1.02,.58,.24);
        gl_FragColor=vec4(c,1.);}`,
  });
  const c=nuevo(cielo,new T.SphereGeometry(radioCielo,48,24),cieloMat,0,0,0,false);
  c.userData.sinAO=true;c.renderOrder=-30;
  if(fondo){
    const aspecto=fondo.image.width/fondo.image.height;
    const alto=encuadreFondo.alto??(tema==='patio'?35:31);
    const ancho=alto*aspecto*(encuadreFondo.ancho??1.34);
    const fondoMat=new T.MeshBasicMaterial({map:fondo,transparent:true,depthWrite:false,
      toneMapped:false,fog:false});
    fondoMat.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`
        diffuseColor.a *= 1.0-smoothstep(.83,1.,vMapUv.y);
        #include <alphatest_fragment>`);
    };
    const paisaje=nuevo(horizonte,new T.PlaneGeometry(ancho,alto),fondoMat,
      ...(encuadreFondo.posicion??[0,tema==='patio'?1.7:-.75,-26]),false);
    paisaje.userData.sinAO=true;paisaje.renderOrder=-20;
  }else if(horizonteBase){
    const far=materiales.crear(p.cielo);
    for(let i=0;i<14;i++){
      const h=1.7+Math.sin(i*1.13)**2*4.2;
      const silueta=new T.Shape().moveTo(-3,-.5).lineTo(-1,1.1).lineTo(.2,h).lineTo(2.7,.7).lineTo(3,-.5).closePath();
      nuevo(horizonte,new T.ShapeGeometry(silueta),far,(i-7)*3.3,1.5,-19-i*.67,false);
    }
  }
  let brillos=null;
  if(sueloBase){
    const pisoText=tema==='patio'?estuco(T,p,true):sueloNatural(T,p);
    pisoText.repeat.set(4,7);
    const plano=nuevo(suelo,new T.PlaneGeometry(30,38),materiales.crear('#f5e4d0',{map:pisoText}),0,.001,-8);
    plano.rotation.x=-Math.PI/2;plano.castShadow=false;
    if(tema==='patio'){
      const manta=nuevo(suelo,new T.PlaneGeometry(2.65,6.85),
        materiales.crear('#f2d5c6',{map:alfombra(T)}),0,.008,-.85);
      manta.rotation.x=-Math.PI/2;manta.castShadow=false;
    }else brillos=orilla(T,suelo,nuevo);
  }
  if(decoradoBase){
    if(tema==='patio')hacerPatio(T,decorado,p,materiales,nuevo);
    else hacerValle(T,decorado,suelo,p,materiales,nuevo);
  }
  let cercano=null;
  if(primerPlanoBase){
    const mascara=frente(T,tema,p);
    const m=new T.MeshBasicMaterial({map:mascara,transparent:true,depthWrite:false,toneMapped:false});
    cercano=nuevo(primerPlano,new T.PlaneGeometry(1.51,2.21),m,
      tema==='patio'?-1.06:1.10,2.52,3.2,false);
    cercano.userData.sinAO=true;cercano.renderOrder=7;
  }
  const personal=construir?.({capas,poner:nuevo,paleta:p,materiales});
  return {root,capas,accion,primerPlano,mover(t){
    if(cercano)cercano.rotation.z=(tema==='patio'?-.036:.064)+.029*Math.sin(t*1.12);
    if(brillos)brillos.t.value=t;
    personal?.(t);
  }};
}

function hacerPatio(T,g,pal,mats,mesh){
  const piedra=estuco(T,pal,false);
  piedra.repeat.set(1.7,1.4);
  const cantera=mats.crear('#eee1cb',{map:piedra});
  const caliza=mats.crear('#c69c76',{tinta:true});
  const moldura=mats.crear('#8d6a5f',{tinta:true});
  const laton=mats.crear('#a47950',{tipo:'bronce',tinta:true});
  const rojo=mats.crear('#974f56',{tinta:true});
  const oscuro=mats.crear('#473f50');
  for(const x of [-3.35,3.35]){
    const borde=x<0?-1:1, z=-3.7;
    const arco=new T.Shape();
    arco.moveTo(-1.83,0);arco.lineTo(-1.15,0);arco.lineTo(-1.15,2.14);
    arco.absarc(0,2.14,1.15,Math.PI,0,true);
    arco.lineTo(1.15,0);arco.lineTo(1.83,0);arco.lineTo(1.83,4.26);
    arco.lineTo(-1.83,4.26);arco.closePath();
    mesh(g,extrusionBiselada(T,arco,.32),cantera,x,0,z);
    const perfil=[[0,0],[.37,0],[.38,.11],[.32,.18],[.24,.27],
      [.23,2.39],[.25,2.47],[.32,2.51],[.34,2.64],[.39,2.70],[.39,2.78],[0,2.78]];
    for(const [j,cx] of [x-1.23,x+1.23].entries()){
      mesh(g,new T.LatheGeometry(perfil.map(([r,y])=>new T.Vector2(r,y)),30),
        caliza,cx,0,z+.45);
      for(let i=0;i<8;i++){
        const a=(i/7-.5)*Math.PI;
        const pos=[cx+.226*Math.sin(a),z+.45+.226*Math.cos(a)];
        const ranura=new T.TubeGeometry(new T.LineCurve3(new T.Vector3(pos[0],.31,pos[1]),
          new T.Vector3(pos[0],2.37,pos[1])),1,.012,5);
        mesh(g,ranura,moldura,0,0,0,false);
      }
      if(j===0)continue;
      for(let k=0;k<9;k++){
        const a=(k+.5)*Math.PI/9;
        const bloque=new T.Shape().moveTo(-.16,0).lineTo(.16,0).lineTo(.19,.28).lineTo(-.19,.28).closePath();
        const b=mesh(g,extrusionBiselada(T,bloque,.12),k%3?caliza:moldura,
          x+Math.cos(a)*1.17,2.14+Math.sin(a)*1.17,z+.40);
        b.rotation.z=a-Math.PI/2;
      }
    }
    const cornisa=mesh(g,new T.BoxGeometry(3.85,.133,.54),caliza,x,3.94,z+.18);
    cornisa.receiveShadow=true;
    mesh(g,new T.BoxGeometry(3.9,.18,.48),moldura,x,4.28,z+.17);
    const estandarte=new T.Shape().moveTo(-.29,.66).lineTo(.29,.66)
      .quadraticCurveTo(.25,.18,.31,-.48).lineTo(0,-.67).lineTo(-.28,-.48)
      .quadraticCurveTo(-.25,.15,-.29,.66).closePath();
    mesh(g,extrusionBiselada(T,estandarte,.025),rojo,x+borde*.54,3.09,z+.73);
    mesh(g,new T.BoxGeometry(.78,.034,.052),laton,x+borde*.54,3.76,z+.77);
    for(const k of [-1,1]){
      const clara=new T.MeshStandardMaterial({color:'#e9ad65',emissive:'#ffa458',emissiveIntensity:1.25});
      const marco=new T.Shape().moveTo(-.104,-.16).lineTo(.104,-.16)
        .lineTo(.076,.16).lineTo(-.076,.16).closePath();
      mesh(g,extrusionBiselada(T,marco,.08),clara,x+k*1.32,2.40,z+.71);
      for(const h of [2.23,2.56])mesh(g,new T.BoxGeometry(.25,.046,.17),oscuro,x+k*1.32,h,z+.75);
    }
  }
}

function hacerValle(T,decorado,suelo,pal,mats,mesh){
  const rand=rng(6612);
  const sombra=mats.crear(pal.sombra), verdes=['#395957','#587857','#6b865c','#879467'].map(x=>mats.crear(x));
  const tronco=mats.crear('#594438');
  for(let i=0;i<24;i++){
    const z=-2.8-i*.68;
    const x=(i%2?1:-1)*(3.25+rand()*5.0),h=2.4+rand()*3.3;
    const tallo=new T.Shape().moveTo(-.14,0).lineTo(.14,0).lineTo(.056,h*.76).lineTo(-.07,h*.70).closePath();
    mesh(decorado,extrusionBiselada(T,tallo,.16),tronco,x,0,z);
    for(let j=0;j<4;j++){
      const w=h*(.28-j*.044),base=h*(.32+j*.155);
      const f=new T.Shape().moveTo(-w,0).quadraticCurveTo(-w*.47,.20,0,h*.39)
        .quadraticCurveTo(w*.48,.10,w,0).lineTo(w*.44,.04)
        .lineTo(w*.21,-.06).lineTo(-w*.18,.015).lineTo(-w*.56,-.05).closePath();
      const m=mesh(decorado,extrusionBiselada(T,f,.17),verdes[(i+j)%4],x,base,z+.24+j*.036);
      m.rotation.y=(rand()-.5)*.48;
    }
  }
  const brizna=new T.Shape().moveTo(-.031,0).lineTo(-.008,.105)
    .quadraticCurveTo(.005,.145,.071,.202).quadraticCurveTo(.048,.087,.019,0).closePath();
  const v=new T.InstancedMesh(new T.ShapeGeometry(brizna),sombra,680);
  v.material.side=T.DoubleSide;
  const dummy=new T.Object3D();
  for(let i=0;i<v.count;i++){
    const sign=i%2?1:-1;
    dummy.position.set(sign*(1.59+rand()*7),.012,3-rand()*14);
    dummy.rotation.set(0,rand()*Math.PI,0);
    dummy.scale.setScalar(.54+rand()*1.24);dummy.updateMatrix();v.setMatrixAt(i,dummy.matrix);
    v.setColorAt(i,new T.Color(i%9===0?'#e0bb8a':i%3===0?'#9da875':'#779078'));
  }
  v.receiveShadow=true;v.userData.sinAO=true;suelo.add(v);
  const flores=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?.027:.061;
    const x=Math.cos(a)*r,y=.146+Math.sin(a)*r;
    if(i)flores.lineTo(x,y);else flores.moveTo(x,y);
  }
  flores.closePath();
  const petalos=mats.crear('#d9b2a0');petalos.side=T.DoubleSide;
  const granos=new T.InstancedMesh(new T.ShapeGeometry(flores),petalos,96);
  for(let i=0;i<granos.count;i++){
    dummy.position.set(1.37+rand()*3.5,.016,3.1-rand()*11.1);
    dummy.rotation.set(-rand()*.75,rand()*2.8,rand()*.35-.16);
    dummy.scale.setScalar(.40+rand()*.72);dummy.updateMatrix();granos.setMatrixAt(i,dummy.matrix);
    granos.setColorAt(i,new T.Color(i%3===0?'#e6ba59':i%3===1?'#e5d3c9':'#c1889c'));
  }
  granos.userData.sinAO=true;suelo.add(granos);
}

function orilla(T,padre,mesh){
  const contorno=new T.Shape().moveTo(-14,-7.5)
    .lineTo(-.88,-7.5).quadraticCurveTo(-.72,-4.8,-1.04,-2.8)
    .quadraticCurveTo(-.26,-1.1,-.67,1.2)
    .quadraticCurveTo(-1.21,4.8,-.23,9.6)
    .quadraticCurveTo(.15,11.4,-.92,15.6)
    .lineTo(-14,15.6).closePath();
  const uniforms={t:{value:0}};
  const mat=new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float t;
      void main(){
        float a=sin(p.y*11.-t*2.+2.7*sin(p.x*2.4+p.y*1.1));
        float b=sin(p.y*18.+p.x*5.-t*1.9);
        float velo=.5+.5*sin(p.y*3.2+p.x*.95+t*1.6);
        vec3 c=mix(vec3(.061,.133,.150),vec3(.205,.347,.350),velo*.68);
        c+=vec3(.17,.30,.27)*smoothstep(.89,1.,a)*smoothstep(.12,.85,b)*.47;
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const agua=mesh(padre,new T.ShapeGeometry(contorno,10),mat,0,.018,0,false);
  agua.rotation.x=-Math.PI/2;
  agua.userData.sinAO=true;
  return uniforms;
}

