/* 3D packaging renders for the project pages: Maharani bottles and the Oak & Awe box. */
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const img=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});
function ctex(c,r){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=r?r.capabilities.getMaxAnisotropy():8;return t;}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function grain(x,w,h,a){const d=x.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){const n=(Math.random()-.5)*a;p[i]+=n;p[i+1]+=n;p[i+2]+=n;}x.putImageData(d,0,0);}

/* renderer, environment light, soft shadow and a loop that stops when the page is closed */
function stage(el,bg){
  const r=new THREE.WebGLRenderer({antialias:true,alpha:true});
  r.setPixelRatio(Math.min((devicePixelRatio||1)*1.5,2));
  r.toneMapping=THREE.NeutralToneMapping;r.toneMappingExposure=.9;
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  el.appendChild(r.domElement);
  const sc=new THREE.Scene(),pm=new THREE.PMREMGenerator(r);
  sc.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;sc.environmentIntensity=.8;
  if(bg)sc.background=new THREE.Color(bg);
  const cam=new THREE.PerspectiveCamera(28,1,.1,300);
  const s={r,sc,cam,el,fit:null,tick:null,vis:true};
  const size=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(s.fit)s.fit(w/h);};
  const ro=new ResizeObserver(size);ro.observe(el);
  const io=new IntersectionObserver(e=>{s.vis=e[e.length-1].isIntersecting;});io.observe(el);
  const clk=new THREE.Clock();s.size=size;
  r.setAnimationLoop(()=>{
    if(!el.isConnected){r.setAnimationLoop(null);ro.disconnect();io.disconnect();
      sc.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)[].concat(o.material).forEach(m=>{if(m.map)m.map.dispose();m.dispose();});});
      pm.dispose();r.dispose();return;}
    const dt=Math.min(clk.getDelta(),.1);if(!s.vis)return;
    if(s.render){s.render(dt);return;}if(s.tick)s.tick(dt,clk.elapsedTime);r.render(sc,cam);
  });
  return s;
}
function light(sc,x,y,z,size,wall){
  const d=new THREE.DirectionalLight(0xffffff,2.4);d.position.set(x,y,z);d.castShadow=true;
  d.shadow.mapSize.set(2048,2048);const c=d.shadow.camera;c.left=-size;c.right=size;c.top=size;c.bottom=-size;c.near=1;c.far=80;
  d.shadow.bias=-.0004;d.shadow.normalBias=.03;sc.add(d);
  d.shadow.radius=10;d.shadow.blurSamples=24;d.intensity=2.8;
  /* a seamless paper sweep: floor curving up into a wall, like a photo studio */
  const R=9,N=160,L=140,pos=[],uv=[],idx=[],col=sc.background?sc.background.clone():new THREE.Color(0xffffff);
  for(let j=0;j<=N;j++){const t=j/N*L-60;let y,z;
    if(t<0){y=0;z=wall-t;}else if(t<R*Math.PI/2){const a=t/R;y=R*(1-Math.cos(a));z=wall-R*Math.sin(a);}else{y=R+(t-R*Math.PI/2);z=wall-R;}
    pos.push(-150,y,z,150,y,z);uv.push(0,j/N,1,j/N);if(j)idx.push(2*j-2,2*j-1,2*j,2*j-1,2*j+1,2*j);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));sg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));sg.setIndex(idx);sg.computeVertexNormals();
  const sw=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({color:col,roughness:.95,side:THREE.DoubleSide}));sw.receiveShadow=true;sc.add(sw);
  [[-1,.9],[1,.7]].forEach(([sx,k])=>{const rl=new THREE.DirectionalLight(0xffffff,k);rl.position.set(sx*14,8,-16);sc.add(rl);});
  const fill=new THREE.DirectionalLight(0xfff4e8,.5);fill.position.set(-x,y*.4,z);sc.add(fill);
}
function shadows(o){o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});}
function pick(s,e,list){
  const b=s.r.domElement.getBoundingClientRect(),v=new THREE.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);
  const rc=new THREE.Raycaster();rc.setFromCamera(v,s.cam);const h=rc.intersectObjects(list,true);return h.length?h[0].object:null;
}


/* ---------- Maharani: glass milkshake bottles, ray traced like a studio photo ---------- */
function studioHDR(floor){
  const W=1024,H=512,d=new Float32Array(W*H*4),fc=new THREE.Color(floor);
  const P=[[-.85,.32,.3,.62,10],[1.15,.28,.11,.7,6.5],[0,1.25,.7,.3,3.5],[2.55,.25,.07,.8,5],[-2.55,.25,.07,.8,5],[0,.12,.55,.3,1.1]];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const a=((i+.5)/W-.5)*2*Math.PI,p=((j+.5)/H-.5)*Math.PI,cp=Math.cos(p),x=Math.cos(a)*cp,z=Math.sin(a)*cp,y=Math.sin(p),yaw=Math.atan2(x,z);
    let r,g,b;if(y<-.02){r=fc.r*.45;g=fc.g*.45;b=fc.b*.45;}else{const k=.28+.08*y;r=k;g=k*.96;b=k*.9;}
    for(const [yc,pc,hw,hh,k] of P){let dy=Math.abs(yaw-yc);if(dy>Math.PI)dy=2*Math.PI-dy;if(dy<hw&&Math.abs(p-pc)<hh){const e=Math.min(1,(hw-dy)/.03,(hh-Math.abs(p-pc))/.03);r+=k*e;g+=k*e;b+=k*e*.97;}}
    const o=(j*W+i)*4;d[o]=r;d[o+1]=g;d[o+2]=b;d[o+3]=1;}
  const t=new THREE.DataTexture(d,W,H,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;
  t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
export async function maharani(el,items,onTap){
  const s=stage(el,items.bg),{sc,cam,r}=s;
  r.toneMapping=THREE.NoToneMapping;r.toneMappingExposure=1;sc.environment=studioHDR(items.bg);sc.environmentIntensity=.6;
  /* studio sweep in the page colour */
  {const R=7,N=120,pos=[],idx=[],wall=-7;for(let j=0;j<=N;j++){const t=j/N*70-35;let y,z;
    if(t<0){y=0;z=wall-t;}else if(t<R*Math.PI/2){const a=t/R;y=R*(1-Math.cos(a));z=wall-R*Math.sin(a);}else{y=R+(t-R*Math.PI/2);z=wall-R;}
    pos.push(-60,y,z,60,y,z);if(j)idx.push(2*j-2,2*j-1,2*j,2*j-1,2*j+1,2*j);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    const bc=new THREE.Color(items.bg),m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:bc.clone().multiplyScalar(.3),emissive:bc.clone().multiplyScalar(.62),roughness:1}));m.receiveShadow=true;sc.add(m);}
  const key=new THREE.DirectionalLight(0xffffff,1.2);key.position.set(-8,16,12);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-10,right:10,top:12,bottom:-4,near:1,far:60});key.shadow.radius=8;key.shadow.bias=-.0003;sc.add(key);
  /* solid glass: outer wall, over the lip, down the inside, thick base */
  const BR=1.63,T=.085,P=[[0,0],[1.3,0],[1.5,.05],[1.6,.18],[BR,.45],[BR,6.6],[1.6,7.05],[1.5,7.55],[1.35,8.05],[1.17,8.55],[1.04,9.0],[.98,9.35],[.97,9.72]];
  const outer=new THREE.SplineCurve(P.map(p=>new THREE.Vector2(p[0],p[1]))).getPoints(200);
  const rAt=y=>{for(let i=1;i<outer.length;i++)if(outer[i].y>=y){const a=outer[i-1],b=outer[i];return a.x+(b.x-a.x)*(y-a.y)/((b.y-a.y)||1);}return outer[outer.length-1].x;};
  const inner=[];for(let y=9.72;y>=.34;y-=.05)inner.push(new THREE.Vector2(Math.max(.05,rAt(y)-T),y));
  const prof=outer.concat([new THREE.Vector2(1.0,9.78),new THREE.Vector2(rAt(9.72)-T,9.76)],inner,[new THREE.Vector2(rAt(.34)-T-.15,.3),new THREE.Vector2(0,.3)]);
  const glassG=new THREE.LatheGeometry(prof,128);
  const top=7.95,lq=[new THREE.Vector2(0,.31),new THREE.Vector2(rAt(.36)-T-.16,.31)];for(let y=.38;y<top;y+=.06)lq.push(new THREE.Vector2(rAt(y)-T-.008,y));
  lq.push(new THREE.Vector2(rAt(top)-T-.02,top),new THREE.Vector2((rAt(top)-T)*.6,top+.03),new THREE.Vector2(0,top+.035));
  const liqG=new THREE.LatheGeometry(lq,128);
  const capG=new THREE.LatheGeometry(new THREE.SplineCurve([[0,9.6],[1.07,9.6],[1.11,9.67],[1.11,10.6],[1.08,10.69],[.99,10.73],[0,10.74]].map(p=>new THREE.Vector2(p[0],p[1]))).getPoints(48),128);
  const glass=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0,metalness:0,transmission:1,ior:1.5,thickness:.2,specularIntensity:1,attenuationColor:new THREE.Color(0xe9f5ee),attenuationDistance:6});
  const labels=await Promise.all(items.list.map(it=>img(it.label)));
  const LH=5.55,LY=.5+LH/2,LR=BR+.022,SP=4.15,bottles=[],group=new THREE.Group();sc.add(group);
  items.list.forEach((it,i)=>{
    const g=new THREE.Group();g.position.x=(i-1)*SP;
    const c=canvas(512,1024),x=c.getContext('2d');x.fillStyle='#'+new THREE.Color(it.liquid).lerp(new THREE.Color(0xfff4e2),.32).getHexString();x.fillRect(0,0,512,1024);
    for(let k=0;k<1400;k++){x.globalAlpha=.15+Math.random()*.45;x.fillStyle=it.fleck;x.beginPath();x.ellipse(Math.random()*512,Math.random()*1024,Math.random()*1.4+.4,Math.random()*2+.4,Math.random()*3,0,7);x.fill();}
    x.globalAlpha=1;
    const lt=new THREE.Texture(labels[i]);lt.colorSpace=THREE.SRGBColorSpace;lt.anisotropy=r.capabilities.getMaxAnisotropy();lt.needsUpdate=true;
    const arc=LH*labels[i].width/labels[i].height/LR;
    const lq=new THREE.Mesh(liqG,new THREE.MeshPhysicalMaterial({map:ctex(c,r),emissiveMap:ctex(c,r),emissive:0xffffff,emissiveIntensity:.3,roughness:.75,specularIntensity:.3}));
    const gl=new THREE.Mesh(glassG,glass);
    const lb=new THREE.Mesh(new THREE.CylinderGeometry(LR,LR,LH,128,1,true,-arc/2,arc),new THREE.MeshPhysicalMaterial({map:lt,emissiveMap:lt,emissive:0xffffff,emissiveIntensity:.55,transparent:true,alphaTest:.5,roughness:.45,clearcoat:.15,clearcoatRoughness:.2}));
    lb.position.y=LY;
    const ls=new THREE.Mesh(new THREE.CylinderGeometry(BR+.006,BR+.006,LH*1.012,128,1,true,-arc*.507,arc*1.014),new THREE.MeshBasicMaterial({color:0x2a1200,alphaMap:lt,transparent:true,opacity:.45,depthWrite:false}));
    ls.position.y=LY;g.add(ls);
    const cp=new THREE.Mesh(capG,new THREE.MeshPhysicalMaterial({color:it.cap,emissive:it.cap,emissiveIntensity:.25,roughness:.25,clearcoat:.8,clearcoatRoughness:.1}));
    g.add(lq,gl,lb,cp);lq.castShadow=lb.castShadow=cp.castShadow=true;g.traverse(m=>m.userData.i=i);
    group.add(g);bottles.push({g,rot:0,vel:0});
  });
  let sel=1,camX=0,dist=0;
  const want=()=>{const f=Math.tan(THREE.MathUtils.degToRad(cam.fov/2));return Math.max(6.05/f,6.3/(f*cam.aspect));};
  const place=()=>{cam.position.set(camX,5.5+dist*.04,dist);cam.lookAt(camX,5.35,0);};
  s.fit=()=>{dist=want();camX=(sel-1)*SP;place();dirty=true;};
  cam.fov=20;cam.updateProjectionMatrix();
  /* the ray tracer: draws a quick preview while you turn a bottle, then fills in real light */
  let pt=null,dirty=true,still=0,drag=null;
  try{const m=await import('three-gpu-pathtracer');pt=new m.WebGLPathTracer(r);pt.tiles.set(2,2);pt.minSamples=1;pt.renderDelay=0;pt.fadeDuration=300;pt.filterGlossyFactor=.5;
    pt.renderScale=Math.min(1,1.6/(r.getPixelRatio()||1));}catch(e){console.warn('ray tracer unavailable',e);pt=null;}
  s.size();
  const cv=r.domElement;cv.style.touchAction='pan-y';cv.style.cursor='grab';let lx=0,sx=0,lt=0,moved=0;
  cv.addEventListener('pointerdown',e=>{
    const o=pick(s,e,group.children);let i=o?o.userData.i:null;
    if(i==null){const b=cv.getBoundingClientRect(),u=(e.clientX-b.left)/b.width;i=u<1/3?0:u>2/3?2:1;}
    drag=bottles[i];drag.i=i;drag.hit=!!o;drag.vel=0;lx=sx=e.clientX;moved=0;lt=performance.now();cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-lx,now=performance.now();moved=Math.max(moved,Math.abs(e.clientX-sx));if(!dx)return;drag.rot+=dx*.012;drag.vel=dx*.012/Math.max(8,now-lt)*16;lx=e.clientX;lt=now;dirty=true;});
  cv.addEventListener('pointerup',()=>{if(drag&&moved<6&&drag.hit&&onTap){drag.vel=0;onTap(drag.i);}drag=null;cv.style.cursor='grab';});
  cv.addEventListener('pointercancel',()=>{drag=null;});
  let building=false,ready=false;
  s.render=()=>{
    const gx=(sel-1)*SP;let moving=!!drag;if(Math.abs(gx-camX)>.002){camX+=(gx-camX)*.12;place();moving=true;}bottles.forEach(b=>{if(b!==drag&&Math.abs(b.vel)>.0005){b.rot+=b.vel;b.vel*=.92;moving=true;}b.g.rotation.y=b.rot;});
    if(moving){dirty=true;still=0;}else still++;
    if(!pt||moving||dirty&&still<8){r.render(sc,cam);if(!moving&&dirty&&still>=8)dirty=true;return;}
    if(dirty&&!building){building=true;ready=false;sc.updateMatrixWorld(true);
      try{pt.setScene(sc,cam);ready=true;dirty=false;}catch(e){console.warn(e);pt=null;}building=false;}
    if(ready&&!dirty){if(pt.samples<400){pt.renderSample();}}else r.render(sc,cam);
  };
  return {};
}
