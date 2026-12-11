'use strict';
// ===== world.js: renderer, helpers, map, bases, bleachers, characters =====
const V3=THREE.Vector3, $=s=>document.querySelector(s), P=new URLSearchParams(location.search);
const rand=(a,b)=>a+Math.random()*(b-a), pick=a=>a[(Math.random()*a.length)|0], clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const TEAMS=[
 {key:'lula',name:'Vermelho',color:0xe5484d,css:'#e5484d',pos:[-13,-13],skin:0xe9b394},
 {key:'trump',name:'Azul',color:0x3b7be3,css:'#3b7be3',pos:[13,-13],skin:0xf0b088},
 {key:'bolsonaro',name:'Verde',color:0x22a559,css:'#22a559',pos:[-13,13],skin:0xeab8a0},
 {key:'putin',name:'Amarelo',color:0xf2b233,css:'#f2b233',pos:[13,13],skin:0xf1c6ab}];
const stage=$('#stage');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
stage.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8fd3ff);scene.fog=new THREE.Fog(0x8fd3ff,70,170);
const camera=new THREE.PerspectiveCamera(52,9/16,.1,400);
function resize(){const r=stage.getBoundingClientRect();if(!r.width)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(stage);resize();
const mc={};function M(c,o){const k=c+'|'+JSON.stringify(o||{});return mc[k]||(mc[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.8,metalness:0},o)));}
const GEO={box:new THREE.BoxGeometry(1,1,1),sph:new THREE.SphereGeometry(1,20,14),cyl:new THREE.CylinderGeometry(1,1,1,18),cone:new THREE.ConeGeometry(1,1,14)};
const rbc={};function RB(w,h,d,r){r=r||Math.min(w,h,d)*.2;const k=[w,h,d,r].map(v=>v.toFixed(2)).join();if(rbc[k])return rbc[k];
 const s=new THREE.Shape(),x=w/2-r,y=h/2-r;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.lineTo(-x,-y);
 const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*r),bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:3,curveSegments:1});g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();return rbc[k]=g;}
function mesh(g,m,p,x,y,z,sx,sy,sz){const o=new THREE.Mesh(g,typeof m==='number'?M(m):m);o.position.set(x||0,y||0,z||0);o.scale.set(sx??1,sy??sx??1,sz??sx??1);o.castShadow=o.receiveShadow=true;if(p)p.add(o);return o;}
const rbox=(p,m,x,y,z,w,h,d,r)=>mesh(RB(w,h,d,r),m,p,x,y,z);
const bx=(p,m,x,y,z,w,h,d)=>mesh(GEO.box,m,p,x,y,z,w,h,d);
function ctex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
const radial=(a,b)=>ctex(64,64,g=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,a);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(0,0,64,64);});
const TX={soft:radial('rgba(255,255,255,1)','rgba(255,255,255,0)'),flash:radial('rgba(255,250,200,1)','rgba(255,150,30,0)'),
 heart:ctex(64,64,g=>{g.fillStyle='#fff';g.beginPath();g.moveTo(32,56);g.bezierCurveTo(-8,30,12,0,32,18);g.bezierCurveTo(52,0,72,30,32,56);g.fill();}),
 plus:ctex(64,64,g=>{g.fillStyle='#fff';g.fillRect(24,6,16,52);g.fillRect(6,24,52,16);}),
 camo:ctex(256,256,(g,w,h)=>{g.fillStyle='#4f7a3a';g.fillRect(0,0,w,h);for(const c of ['#365a2a','#7a9a55','#2c3d22','#5f8a42'])for(let i=0;i<14;i++){g.fillStyle=c;g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,rand(10,34),rand(6,18),Math.random()*3,0,7);g.fill();}})};
// lights
const hemi=new THREE.HemisphereLight(0xe6f4ff,0xc9a77a,1.5);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1d6,3.2);sun.position.set(18,32,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:100});sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
// floor
const floorTex=ctex(1024,1024,(g,w,h)=>{g.fillStyle='#e8c993';g.fillRect(0,0,w,h);
 for(let i=0;i<90;i++){g.fillStyle='rgba(190,140,80,'+rand(.05,.12)+')';g.beginPath();g.ellipse(rand(0,w),rand(0,h),rand(20,90),rand(14,60),rand(0,3),0,7);g.fill();}
 g.strokeStyle='rgba(150,105,60,.13)';g.lineWidth=3;for(let i=0;i<=w;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}
 for(let i=0;i<4000;i++){g.fillStyle='rgba(120,80,40,'+rand(.03,.1)+')';g.fillRect(rand(0,w),rand(0,h),2,2);}
 for(let i=0;i<160;i++){const e=Math.random()<.5,x=e?pick([rand(0,60),rand(w-60,w)]):rand(0,w),y=e?rand(0,h):pick([rand(0,60),rand(h-60,h)]);g.fillStyle='rgba(110,170,70,'+rand(.4,.8)+')';g.beginPath();g.ellipse(x,y,rand(6,18),rand(4,10),0,0,7);g.fill();}});
const floorMat=new THREE.MeshStandardMaterial({map:floorTex,roughness:.92});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(44,44),floorMat);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const grass=new THREE.Mesh(new THREE.PlaneGeometry(220,220),M(0x8cc56a,{roughness:1}));grass.rotation.x=-Math.PI/2;grass.position.y=-.02;grass.receiveShadow=true;scene.add(grass);
for(let s=0;s<4;s++)for(let i=-21;i<=21;i+=2.1){const x=s<2?i:(s===2?-22.6:22.6),z=s<2?(s?22.6:-22.6):i,rot=s>=2;
 rbox(scene,pick([0xbfb4a3,0xcabfae,0xb3a895]),x,.75,z,rot?1.2:2,1.5,rot?2:1.2,.18);
 if(Math.random()<.35)mesh(GEO.sph,pick([0x6fb24a,0x5aa03c]),scene,x+rand(-.5,.5),1.65,z+rand(-.4,.4),rand(.35,.6),.4,.5);}
for(let i=0;i<46;i++){const a=rand(0,Math.PI*2),r=rand(30,60),x=Math.cos(a)*r,z=Math.sin(a)*r,h=rand(2.5,5);
 mesh(GEO.cyl,0x8a5a3a,scene,x,h*.25,z,.25,h*.5,.25);mesh(GEO.sph,pick([0x5fae44,0x4f9a3a,0x77c255]),scene,x,h*.6+1,z,rand(1.3,2.2),rand(1.4,2.2),rand(1.3,2.2));}
// center cover
[[0,0,0xe5484d],[1.6,0,0x3b7be3],[-1.6,0,0xf2b233],[0,1.6,0x22a559],[0,-1.6,0x3b7be3]].forEach(([x,z,c],i)=>rbox(scene,c,x,i?.7:1.1,z,1.5,i?1.4:2.2,1.5,.22));
function crate(p,x,z,s){const g=new THREE.Group();g.position.set(x,s/2,z);p.add(g);rbox(g,0xc48a4f,0,0,0,s,s,s,.08);bx(g,0x9a6634,0,0,s/2,s*.95,s*.14,.04);bx(g,0x9a6634,0,0,-s/2,s*.95,s*.14,.04);g.rotation.y=rand(-.4,.4);return g;}
[[6,-2],[-6,2],[2,7],[-2,-7],[7,6],[-7,-6]].forEach(([x,z])=>{crate(scene,x,z,1.2);if(Math.random()<.6)crate(scene,x,z+.1,.9).position.y=1.65;});
function sandbags(p,x,z,n,ry,c){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry||0;p.add(g);for(let r=0;r<2;r++)for(let i=0;i<n-r;i++)mesh(GEO.sph,c||0xd8c08a,g,(i-(n-r-1)/2)*.62,.2+r*.32,0,.34,.2,.26);return g;}
sandbags(scene,0,-9,5,0);sandbags(scene,0,9,5,0);sandbags(scene,9,0,5,Math.PI/2);sandbags(scene,-9,0,5,Math.PI/2);
for(const [x,z,c] of [[9.5,-8,0xd2453c],[10.2,-7.4,0x3b7be3],[-9.5,8,0xf2b233],[-8.8,8.7,0x22a559]])mesh(GEO.cyl,M(c,{roughness:.5}),scene,x,.6,z,.42,1.2,.42);
(function(){const g=new THREE.Group();g.position.set(-10,0,-1);scene.add(g);for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]])bx(g,0x9a6634,x,2,z,.25,4,.25);rbox(g,0xc48a4f,0,4.1,0,2.8,.3,2.8,.1);mesh(GEO.cone,0xd2453c,g,0,5.3,0,2.2,1.4,2.2).rotation.y=Math.PI/4;})();
const flags=[];function flag(p,x,z,tex,h){mesh(GEO.cyl,0xdddddd,p,x,h/2,z,.06,h,.06);const geo=new THREE.PlaneGeometry(1.3,.8,10,4);geo.translate(.65,0,0);const f=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex,side:THREE.DoubleSide,roughness:.9}));f.position.set(x,h-.45,z);f.castShadow=true;p.add(f);flags.push({f,base:geo.attributes.position.array.slice(),ph:rand(0,6)});}
const flagTex=(bg,draw)=>ctex(128,80,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);draw&&draw(g,w,h);});
const star=(g,cx,cy,r,col)=>{g.fillStyle=col;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;g.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}g.fill();};
// bases
const bases=[],lamps=[];
function makeBase(ti){const T=TEAMS[ti],g=new THREE.Group();g.position.set(T.pos[0],0,T.pos[1]);g.rotation.y=Math.atan2(-T.pos[0],-T.pos[1]);scene.add(g);
 const bar=new THREE.Group();bar.position.z=1.8;g.add(bar);const blocks=[],add=m=>{blocks.push(m);return m;};
 if(ti===0){for(let r=0;r<4;r++)for(let c=0;c<6;c++)add(rbox(bar,(r+c)%2?0xc8473b:0xb43c32,-1.92+c*.7+(r%2?.35:0),.19+r*.37,0,.66,.34,.55,.06));
  add(sandbags(bar,0,.55,7,0));const cr=crate(g,2.6,.6,.9);mesh(GEO.cone,M(0xf2f2f2),cr,0,.75,0,.3,.6,.3).rotation.x=Math.PI/2;
  flag(g,-2.7,.2,flagTex('#d6403a',x=>star(x,64,40,26,'#fff')),3.2);}
 if(ti===1){const gold=M(0xf2c14e,{metalness:.6,roughness:.3});for(const x of [-1.4,0,1.4])add(rbox(bar,0x2d5bd6,x,.7,0,1.3,1.35,.4,.1));
  for(const x of [-2.1,-.7,.7,2.1])add(mesh(GEO.cyl,gold,bar,x,.8,0,.16,1.6,.16));add(rbox(bar,gold,0,1.5,0,4.6,.16,.55,.05));
  for(const x of [-1.4,0,1.4])add(mesh(GEO.sph,gold,bar,x,.75,.22,.14,.14,.06));bx(g,0xc8323a,0,.01,-.3,1.6,.02,3);
  flag(g,2.7,.2,flagTex('#2d5bd6',x=>star(x,64,40,26,'#f2c14e')),3.2);}
 if(ti===2){const cm=new THREE.MeshStandardMaterial({map:TX.camo,roughness:.85});for(const x of [-1.45,0,1.45])add(rbox(bar,cm,x,.8,0,1.4,1.6,.32,.08)).rotation.x=-.2;
  add(sandbags(bar,0,.55,7,0,0x6f7f45));for(let i=0;i<3;i++){const a=rbox(g,0x5b6b34,2.7,.25+i*.42,.2,.9,.4,.6,.05);bx(a,0xf2c14e,0,0,.31,.6,.08,.02);}
  flag(g,-2.7,.2,flagTex('#1f9b52',x=>{x.fillStyle='#f6d02f';x.beginPath();x.moveTo(64,10);x.lineTo(112,40);x.lineTo(64,70);x.lineTo(16,40);x.fill();}),3.2);}
 if(ti===3){for(let r=0;r<2;r++)for(let c=0;c<3;c++)add(rbox(bar,(r+c)%2?0xd8a352:0xc9934a,-1.4+c*1.4,.38+r*.74,0,1.34,.7,.62,.08));
  for(const x of [-2.15,2.15])add(bx(bar,0x4a4f57,x,.85,0,.22,1.7,.5));add(bx(bar,0x4a4f57,0,1.62,0,4.5,.14,.5));
  for(const x of [2.5,3.1])mesh(GEO.cyl,M(0xb8562e,{roughness:.5}),g,x,.55,.3,.35,1.1,.35);
  for(const x of [-2.8,-3.5]){mesh(GEO.cone,0x2f6b3a,g,x,1.2,-1.2,.7,1.8,.7);mesh(GEO.cone,0xffffff,g,x,1.95,-1.2,.38,.5,.38);}
  flag(g,2.7,-.6,flagTex('#e8a326',x=>{x.fillStyle='#fff3cf';x.fillRect(0,30,128,20);}),3.2);}
 const bl=new THREE.Group();bl.position.z=-4.3;g.add(bl);const lc=new THREE.Color(T.color).lerp(new THREE.Color(0xffffff),.45).getHex();
 for(let r=0;r<3;r++)rbox(bl,r%2?lc:T.color,0,(.5+r*.5)/2,-r,8.6,.5+r*.5,1,.1);
 rbox(bl,0xf4efe7,0,1.9,-2.55,8.8,.6,.15,.06);
 const lp=new THREE.Group();lp.position.set(-3.1,0,-.6);g.add(lp);mesh(GEO.cyl,0x4a4f57,lp,0,1.4,0,.06,2.8,.06);
 const bulbM=new THREE.MeshStandardMaterial({color:0xfff0c0,emissive:0xffb347,emissiveIntensity:0});mesh(GEO.sph,bulbM,lp,0,2.9,0,.2);
 const pl=new THREE.PointLight(0xffb867,0,18,1.6);g.updateMatrixWorld(true);pl.position.copy(lp.localToWorld(new V3(0,2.9,.4)));scene.add(pl);lamps.push({pl,bulbM});
 blocks.sort((a,b)=>b.position.y-a.position.y);
 const b={ti,g,bar,blocks,bl,fans:[],seats:[]};for(let r=0;r<3;r++)for(let c=0;c<9;c++)b.seats.push(new V3(-3.6+c*.9,.5+r*.5,-r));
 bases.push(b);}
TEAMS.forEach((t,i)=>makeBase(i));
const fwd=ti=>{const a=bases[ti].g.rotation.y;return new V3(Math.sin(a),0,Math.cos(a));},right=ti=>{const a=bases[ti].g.rotation.y;return new V3(Math.cos(a),0,-Math.sin(a));};
const barrierW=ti=>bases[ti].bar.localToWorld(new V3(rand(-1.5,1.5),rand(.5,1.3),.2));
// heads (raw PNG cutouts, always face camera)
const loader=new THREE.TextureLoader();
function headSprite(url,h){const s=new THREE.Sprite(new THREE.SpriteMaterial({alphaTest:.12,transparent:true}));
 const tx=loader.load(url,t=>s.scale.set(h*t.image.width/t.image.height,h,1));tx.colorSpace=THREE.SRGBColorSpace;s.material.map=tx;s.material.needsUpdate=true;s.center.set(.5,.04);s.scale.set(h*.9,h,1);return s;}
function weapon(ti){const g=new THREE.Group(),dk=M(0x3a3d42,{metalness:.3,roughness:.5}),wood=M(0x8a5530);let len=.9;
 if(ti===0){bx(g,dk,0,0,.2,.14,.18,.8);bx(g,dk,0,-.16,.2,.1,.26,.14).rotation.x=.3;bx(g,dk,0,-.05,-.3,.12,.2,.35);mesh(GEO.cyl,dk,g,0,.02,.75,.04,.4,.04).rotation.x=Math.PI/2;bx(g,0xd2453c,0,.11,.25,.06,.05,.3);len=.95;}
 if(ti===1){const gold=M(0xf2c14e,{metalness:.7,roughness:.28});bx(g,gold,0,0,.05,.3,.3,.55);const rot=new THREE.Group();rot.position.z=.35;g.add(rot);
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;mesh(GEO.cyl,gold,rot,Math.cos(a)*.09,Math.sin(a)*.09,.35,.035,.75,.035).rotation.x=Math.PI/2;}g.userData.rot=rot;len=1.1;}
 if(ti===2){mesh(GEO.cyl,dk,g,0,.03,.4,.06,1.0,.06).rotation.x=Math.PI/2;bx(g,wood,0,-.06,.45,.13,.1,.3);bx(g,wood,0,-.04,-.3,.12,.2,.4);bx(g,0x5b6b34,0,0,0,.15,.17,.3);len=.95;}
 if(ti===3){bx(g,dk,0,0,.15,.14,.17,.7);bx(g,wood,0,-.03,-.3,.12,.18,.4);bx(g,wood,0,-.02,.5,.13,.12,.3);mesh(GEO.cyl,dk,g,0,-.18,.15,.16,.12,.16).rotation.z=Math.PI/2;mesh(GEO.cyl,dk,g,0,.02,.85,.035,.4,.035).rotation.x=Math.PI/2;len=1.05;}
 const mz=new THREE.Object3D();mz.position.z=len;g.add(mz);g.userData.mz=mz;return g;}
const chars=[];
function makeChar(ti){const T=TEAMS[ti],root=new THREE.Group();bases[ti].g.add(root);
 const legs=new THREE.Group(),up=new THREE.Group();root.add(legs,up);
 const camo=new THREE.MeshStandardMaterial({map:TX.camo,roughness:.85}),pc=[0xd9c4a0,0x1f2a44,null,0x2f3226][ti],pants=pc==null?camo:M(pc);
 for(const x of [-.18,.18]){mesh(new THREE.CapsuleGeometry(.15,.4,4,10),pants,legs,x,.4,0);rbox(legs,0x3b2b20,x,.08,.06,.24,.16,.36,.05);}
 const torso=[M(0xe9e0cf),M(0x24345c),camo,M(0x4a4e33)][ti];rbox(up,torso,0,1.02,0,.78,ti===3?.78:.66,.5,.18);
 if(ti===0){rbox(up,0xd2453c,0,1.02,.06,.82,.5,.46,.12);rbox(up,0x7a2a24,-.2,.9,.3,.2,.16,.08,.03);rbox(up,0x7a2a24,.2,.9,.3,.2,.16,.08,.03);}
 if(ti===1){bx(up,0xffffff,0,1.12,.25,.2,.4,.02);bx(up,0xc8323a,0,1.08,.265,.08,.36,.02);for(const y of [.95,1.1])mesh(GEO.sph,M(0xf2c14e,{metalness:.6}),up,.14,y,.26,.03);}
 if(ti===2)bx(up,0x222222,0,.78,0,.82,.08,.54);
 if(ti===3)mesh(new THREE.TorusGeometry(.32,.11,8,18),0x8b6b4a,up,0,1.36,0).rotation.x=Math.PI/2;
 const skin=M(T.skin);for(const s of [-1,1]){const a=mesh(new THREE.CapsuleGeometry(.11,.32,4,8),torso,up,s*.36,1.12,.2);a.rotation.x=-1.25;a.rotation.z=s*.25;mesh(GEO.sph,skin,up,s*.2,1.02,.48,.1);}
 const w=weapon(ti);w.position.set(.08,1.05,.42);up.add(w);
 const head=headSprite('heads/'+T.key+'.png',1.55);head.position.set(0,1.3,0);up.add(head);
 chars.push({ti,root,legs,up,w,head,hp:1000,max:1000,bhp:500,bmax:500,crouch:1,st:'cover',tm:rand(.3,2.5),shots:0,st2:0,target:-1,push:null,dead:false,yaw:0,cel:0,deadT:0});}
TEAMS.forEach((t,i)=>makeChar(i));
const charW=(ti,h)=>chars[ti].root.localToWorld(new V3(rand(-.25,.25),h??rand(1.2,2.2),0));
