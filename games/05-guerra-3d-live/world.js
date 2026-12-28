'use strict';
// ===== world.js: renderer, PBR materials, trench battlefield, atmosphere, bases, bleachers, fighters =====
const V3=THREE.Vector3,$=s=>document.querySelector(s),P=new URLSearchParams(location.search);
const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t,0,1);return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;},seg=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const TEAMS=[
 {key:'lula',name:'LULA',alias:['vermelho','red'],color:0xd63a32,css:'#d63a32',acc:'#ffffff',pos:[-11.5,-11.5],pet:'CARAMELOS',petI:'🐕',air:'TUCANO',airI:'🦜',bomb:'GRANADA',wpn:'rifle',banner:'TIME LULA'},
 {key:'trump',name:'TRUMP',alias:['azul','blue'],color:0x2e5fd0,css:'#2e5fd0',acc:'#f2c14e',pos:[11.5,-11.5],pet:'BULLDOGS',petI:'🐶',air:'ÁGUIA',airI:'🦅',bomb:'BOMBA DE OURO',wpn:'minigun',banner:'TEAM TRUMP'},
 {key:'bolsonaro',name:'BOLSO',alias:['verde','green','bolso'],color:0x1f9a4b,css:'#1f9a4b',acc:'#f6d02f',pos:[-11.5,11.5],pet:'PASTORES',petI:'🐕‍🦺',air:'APACHE',airI:'🚁',bomb:'CANISTER',wpn:'shotgun',banner:'TIME BOLSO'},
 {key:'putin',name:'PUTIN',alias:['cinza','amarelo','grey','gray'],color:0x8a96a3,css:'#8a96a3',acc:'#c9d2da',pos:[11.5,11.5],pet:'URSOS',petI:'🐻',air:'DRAGÃO',airI:'🐉',bomb:'MORTEIRO',wpn:'ak',banner:'КОМАНДА ПУТИН'}];
// Etapa 5: roster switch. Default/?roster=br -> LULA, BOLSO, SUPER XANDÃO (Trump slot), TOGURO (Putin slot). ?roster=intl -> original Trump & Putin (assets kept).
const ROSTER=(P.get('roster')||'br').toLowerCase()==='intl'?'intl':'br';window.ROSTER=ROSTER;
if(ROSTER==='br'){TEAMS[1]={key:'xandao',name:'XANDÃO',alias:['azul','blue','xandao','xandão','superxandao','trump'],color:0x2563eb,css:'#2563eb',acc:'#38bdf8',pos:[11.5,-11.5],pet:'PITBULLS',petI:'🐕',air:'DRONE DO XANDÃO',airI:'🎯',bomb:'BOMBA DO HERÓI',wpn:'minigun',banner:'SUPER XANDÃO'};
 TEAMS[3]={key:'toguro',name:'TOGURO',alias:['cinza','amarelo','grey','gray','laranja','dourado','toguro','putin'],color:0xf59e0b,css:'#f59e0b',acc:'#fbbf24',pos:[11.5,11.5],pet:'MATILHA MAROMBA',petI:'🐺',air:'JATO DA MANSÃO',airI:'✈️',bomb:'SUPINO BOMBA',wpn:'ak',banner:'MANSÃO MAROMBA'};}
TEAMS.push({key:'virginia',name:'VIRGÍNIA',alias:['virginia','virgínia','rosa','pink','wepink','we pink','virginia fonseca'],color:0xff4fa8,css:'#ff4fa8',acc:'#ffd6ec',pos:[0,16.26],pet:'POODLES COR-DE-ROSA',petI:'🐩',air:'DRONE WEPINK',airI:'💖',bomb:'PERFUME BOMBA',wpn:'pistol',banner:'TIME VIRGÍNIA'});
(function(){const R=16.263455967290593,start=-135*Math.PI/180;TEAMS.forEach((t,i)=>{const a=start+i*(Math.PI*2/TEAMS.length);t.pos=[Math.sin(a)*R,Math.cos(a)*R];});})();
const stage=$('#stage');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
stage.prepend(renderer.domElement);TexGen.aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0xb4c4cc,.0115);
const camera=new THREE.PerspectiveCamera(55,9/16,.1,700);
function resize(){const r=stage.getBoundingClientRect();if(!r.width)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(stage);resize();
// ---------- material + geometry helpers ----------
const mc={};function M(c,o){const k=c+'|'+JSON.stringify(o||{});return mc[k]||(mc[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.8,metalness:0},o)));}
const PBRc={};function PBR(name,o){const k=name+JSON.stringify(o||{});if(PBRc[k])return PBRc[k];const s=TexGen[name]();return PBRc[k]=new THREE.MeshStandardMaterial(Object.assign({map:s.map,bumpMap:s.bumpMap,roughnessMap:s.roughnessMap,bumpScale:2,roughness:1,metalness:0},o));}
const GEO={box:new THREE.BoxGeometry(1,1,1),sph:new THREE.SphereGeometry(1,20,14),cyl:new THREE.CylinderGeometry(1,1,1,16),cone:new THREE.ConeGeometry(1,1,12)};
// v15: every textured box gets a soft chamfer (light catches the edges, nothing reads as a raw cube); UVs stay in world units x density
const tbc={};function tbox(w,h,d,den){den=den||1;const k=[w,h,d,den].join();if(tbc[k])return tbc[k];const r=Math.min(.045,Math.min(w,h,d)*.2);
 if(r<.006){const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,D=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let i=0;i<4;i++){const j=f*4+i;uv.setXY(j,uv.getX(j)*D[f][0]*den,uv.getY(j)*D[f][1]*den);}return tbc[k]=g;}
 const s=new THREE.Shape(),x=w/2-r,y=h/2-r;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.lineTo(-x,-y);
 const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*r),bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2,curveSegments:1});g.translate(0,0,-(d-2*r)/2);
 const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*den,uv.getY(i)*den);g.computeVertexNormals();return tbc[k]=g;}
function smoothSeams(g){g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,mp=new Map(),v=new V3();
 for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3);(mp.get(k)||mp.set(k,[]).get(k)).push(i);}
 for(const a of mp.values()){if(a.length<2)continue;v.set(0,0,0);for(const i of a)v.x+=n.getX(i),v.y+=n.getY(i),v.z+=n.getZ(i);v.normalize();for(const i of a)n.setXYZ(i,v.x,v.y,v.z);}return g;}
const hj=(x,y,z)=>{const h=Math.sin(Math.round(x*100)*12.9898+Math.round(y*100)*78.233+Math.round(z*100)*37.719)*43758.5453;return (h-Math.floor(h))*2-1;};
const pillow=(()=>{const w=.62,h=.26,dd=.36,g=new THREE.BoxGeometry(w,h,dd,8,3,5),p=g.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const ex=Math.pow(Math.abs(x/(w/2)),3),ez=Math.pow(Math.abs(z/(dd/2)),3),ny=y/(h/2);y*=(1-.55*ex)*(1-.35*ez);z*=1-.18*ex;x*=(1-.06*ny*ny)*(1-.08*ez);p.setXYZ(i,x,y,z);}
 return smoothSeams(g);})();
function mesh(g,m,p,x,y,z,sx,sy,sz){const o=new THREE.Mesh(g,typeof m==='number'?M(m):m);o.position.set(x||0,y||0,z||0);o.scale.set(sx??1,sy??sx??1,sz??sx??1);o.castShadow=o.receiveShadow=true;if(p)p.add(o);return o;}
const rbc={};function RB(w,h,d,r){r=r||Math.min(w,h,d)*.2;const k=[w,h,d,r].map(v=>v.toFixed(3)).join();if(rbc[k])return rbc[k];const s=new THREE.Shape(),x=w/2-r,y=h/2-r;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.lineTo(-x,-y);
 const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,d-2*r),bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:3,curveSegments:1});g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();return rbc[k]=g;}
const rbox=(p,m,x,y,z,w,h,d,r)=>mesh(RB(w,h,d,r),m,p,x,y,z);
const bx=(p,m,x,y,z,w,h,d,den)=>mesh(den?tbox(w,h,d,den):GEO.box,m,p,x,y,z,den?1:w,den?1:h,den?1:d);
function mergeGeos(parts){let n=0;const pr=parts.map(({g,col,m})=>{const q=g.index?g.toNonIndexed():g.clone();if(m)q.applyMatrix4(m);n+=q.attributes.position.count;return {q,col};});
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),cl=new Float32Array(n*3);let o=0;
 for(const {q,col} of pr){const c=q.attributes.position.count,qc=q.attributes.color;pos.set(q.attributes.position.array,o*3);nor.set(q.attributes.normal.array,o*3);if(q.attributes.uv)uv.set(q.attributes.uv.array,o*2);
  for(let i=0;i<c;i++){const j=(o+i)*3;if(qc){cl[j]=qc.getX(i);cl[j+1]=qc.getY(i);cl[j+2]=qc.getZ(i);}else{cl[j]=col.r;cl[j+1]=col.g;cl[j+2]=col.b;}}o+=c;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('color',new THREE.BufferAttribute(cl,3));return g;}
// static instancing batcher (keeps draw calls low on phones)
const BATCH=new Map(),_o=new THREE.Object3D(),_m=new THREE.Matrix4();
function inst(geo,mat,par,x,y,z,rx,ry,rz,sx,sy,sz,cast){const k=geo.uuid+mat.uuid;let b=BATCH.get(k);if(!b)BATCH.set(k,b={geo,mat,l:[],cast:cast!==false});
 _o.position.set(x,y,z);_o.rotation.set(rx||0,ry||0,rz||0);_o.scale.set(sx??1,sy??sx??1,sz??sx??1);_o.updateMatrix();if(par){par.updateMatrixWorld(true);_m.multiplyMatrices(par.matrixWorld,_o.matrix);b.l.push(_m.clone());}else b.l.push(_o.matrix.clone());}
function buildBatches(){for(const b of BATCH.values()){const im=new THREE.InstancedMesh(b.geo,b.mat,b.l.length);b.l.forEach((m,i)=>im.setMatrixAt(i,m));im.castShadow=b.cast;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);}BATCH.clear();}
const MAT={mud:PBR('mud',{bumpScale:3}),field:PBR('field'),burlap:PBR('burlap'),burlapOl:PBR('burlap',{color:0x9aa874}),planks:PBR('planks'),plankRed:PBR('planks',{color:0xd26a58}),plankYel:PBR('planks',{color:0xe8d27a}),
 brick:PBR('brick'),concrete:PBR('concrete'),steel:PBR('steel',{metalness:.55}),camo:PBR('camo'),corr:PBR('corrugated',{metalness:.45}),bark:PBR('bark'),rust:PBR('steel',{color:0xb06a3a,metalness:.4}),
 gold:new THREE.MeshStandardMaterial({color:0xf2c14e,metalness:.85,roughness:.28}),wire:M(0x5a5a5a,{metalness:.7,roughness:.4}),dark:M(0x2b2d31,{metalness:.4,roughness:.5}),wood:M(0x7a5232,{roughness:.7})};
// ---------- sky dome (shader) + environment for reflections ----------
const skyU={top:{value:new THREE.Color(0x3d7cc9)},hor:{value:new THREE.Color(0xd8e4ea)},bot:{value:new THREE.Color(0x8a8a80)},sunDir:{value:new V3(.5,.6,.3).normalize()},sunCol:{value:new THREE.Color(0xfff0d0)}};
const skyMat=new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top,hor,bot,sunDir,sunCol;varying vec3 vP;void main(){float h=vP.y;vec3 c=h>0.?mix(hor,top,pow(h,.55)):mix(hor,bot,clamp(-h*4.,0.,1.));float s=max(dot(vP,sunDir),0.);c=mix(c,hor*1.04,exp(-abs(h)*16.)*.4);c+=sunCol*(pow(s,600.)*3.+pow(s,8.)*.35);gl_FragColor=vec4(c,1.);}'});
const sky=new THREE.Mesh(new THREE.SphereGeometry(500,32,16),skyMat);scene.add(sky);
const envMap=(()=>{const es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,16),skyMat));const pm=new THREE.PMREMGenerator(renderer);const t=pm.fromScene(es,.02).texture;pm.dispose();return t;})();
for(const m of [MAT.mud,MAT.steel,MAT.gold,MAT.corr,MAT.wire,MAT.dark]){m.envMap=envMap;m.envMapIntensity=m===MAT.mud?.55:.8;}
// ---------- lights ----------
const hemi=new THREE.HemisphereLight(0xdfeeff,0x6b5a40,1.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1d6,3);sun.position.set(20,30,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:110});sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;scene.add(sun,sun.target);
const rim=new THREE.DirectionalLight(0x9fc4ff,.7);rim.position.set(-20,12,-25);scene.add(rim);
// ---------- ground: mud disk + feathered edge + grass field + earthen berm ----------
function planarUV(g,s){const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/s,p.getY(i)/s);return g;}
const floor=new THREE.Mesh(planarUV(new THREE.CircleGeometry(34,72),11),MAT.mud);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
{const g=planarUV(new THREE.RingGeometry(34,44,72,1),11),p=g.attributes.position,c=new Float32Array(p.count*4);for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getY(i));c.set([1,1,1,r<35?1:0],i*4);}g.setAttribute('color',new THREE.BufferAttribute(c,4));
 const m=MAT.mud.clone();m.vertexColors=true;m.transparent=true;m.depthWrite=false;const ring=new THREE.Mesh(g,m);ring.rotation.x=-Math.PI/2;ring.position.y=.005;ring.receiveShadow=true;scene.add(ring);}
const fieldG=new THREE.PlaneGeometry(700,700);fieldG.attributes.uv.array.forEach((v,i,a)=>a[i]=v*80);const field=new THREE.Mesh(fieldG,MAT.field);field.rotation.x=-Math.PI/2;field.position.y=-.03;field.receiveShadow=true;scene.add(field);
{const pts=[];for(let i=0;i<=12;i++){const t=i/12;pts.push(new THREE.Vector2(29+t*5,Math.sin(t*Math.PI)*1.3*(1-t*.3)));}const g=new THREE.LatheGeometry(pts,96);g.attributes.uv.array.forEach((v,i,a)=>{if(i%2===0)a[i]=v*60;});
 mesh(g,MAT.field,scene);for(let i=0;i<70;i++){const a=i/70*Math.PI*2+rand(-.02,.02);if(Math.random()<.45)continue;for(let k=0;k<2;k++)inst(pillow,MAT.burlap,null,Math.cos(a)*(29.6+k*.05),.22+k*.24,Math.sin(a)*29.6,0,-a+Math.PI/2+rand(-.15,.15),0);}}
// ---------- no-man's-land props ----------
const scorchMat=new THREE.MeshBasicMaterial({map:TexGen.fx().scorch,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,color:0xffffff});
const puddleMat=new THREE.MeshStandardMaterial({color:0x2a2420,roughness:.04,metalness:.2,envMap,envMapIntensity:1.3,alphaMap:TexGen.fx().puddle,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});
const puddles=[];function puddle(x,z,s){const p=mesh(new THREE.PlaneGeometry(1,1),puddleMat,scene,x,.012,z,s,s*rand(.6,1),1);p.rotation.set(-Math.PI/2,0,rand(0,6));p.castShadow=false;p.userData.s=p.scale.clone();puddles.push(p);return p;}
function decal(mat,x,z,s){const p=mesh(new THREE.PlaneGeometry(1,1),mat,scene,x,.01,z,s,s,1);p.rotation.set(-Math.PI/2,0,rand(0,6));p.castShadow=false;return p;}
function crater(x,z,R){const pts=[];for(let i=0;i<=10;i++){const t=i/10,r=R*(.55+t*.95);pts.push(new THREE.Vector2(r,Math.sin(Math.min(1,t*1.7)*Math.PI*.5)*.38*R*(1-t)*1.6));}
 pts.reverse();// v15: outer->inner profile so the rim faces up (it faced down: invisible from above and casting a black ring shadow)
 const g=new THREE.LatheGeometry(pts,40);g.attributes.uv.array.forEach((v,i,a)=>{if(i%2===0)a[i]=v*R*4;});const c=mesh(g,MAT.mud,scene,x,0,z);c.rotation.y=rand(0,6);decal(scorchMat,x,z,R*1.9);if(Math.random()<.6)puddle(x+rand(-.3,.3),z+rand(-.3,.3),R*.9);}
[[0,0,1.6],[-5.5,1.2,1.1],[5,-1.5,1.2],[1,6,1],[-1.5,-6,1.15],[7.5,5.5,.8],[-7,-5,.9],[3,-9,.7],[-3.5,8.5,.75]].forEach(([x,z,r])=>crater(x,z,r));
for(let i=0;i<8;i++)puddle(rand(-18,18),rand(-18,18),rand(1,2.4));
const coil=(()=>{const L=3.6,pts=[];for(let i=0;i<=400;i++){const t=i/400,a=t*Math.PI*2*16;pts.push(new V3(-L/2+t*L,.38+Math.sin(a)*.32,Math.cos(a)*.32));}return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),800,.012,4);})();
const beam=tbox(.09,1.15,.09,2);
function wire(x,z,ry){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);for(const px of [-1.6,-.5,.6,1.6]){inst(beam,MAT.planks,g,px,.42,0,.75,0,0);inst(beam,MAT.planks,g,px,.42,0,-.75,0,0);}inst(tbox(3.6,.1,.1,2),MAT.planks,g,0,.42,0);inst(coil,MAT.wire,g,0,0,0,0,0,0,1,1,1,false);}
wire(0,-4.2,0);wire(0,4.2,0);wire(-4.2,0,Math.PI/2);wire(4.2,0,Math.PI/2);
const crateMats=[['MUNIÇÃO','#e8d9a0'],['AMMO','#f2c14e'],['7.62','#d8e8a0']].map(([l,c])=>{const s=TexGen.crate(l,c);return new THREE.MeshStandardMaterial({map:s.map,bumpMap:s.bumpMap,roughnessMap:s.roughnessMap,bumpScale:1.5});});
function crate(par,x,y,z,s,ry){inst(new THREE.BoxGeometry(1,1,1),pick(crateMats),par,x,y+s/2,z,0,ry??rand(-.4,.4),0,s*1.3,s*.8,s);}
const crateG=new THREE.BoxGeometry(1,1,1);crate=function(par,x,y,z,s,ry){inst(crateG,pick((par&&par.userData.crateMats)||crateMats),par,x,y+s*.4,z,0,ry??rand(-.4,.4),0,s*1.3,s*.8,s);};
// v15: Lula's base stacks red beer crates (engradados) instead of the same ammo boxes every base has
// v15: each team stacks its own boxes (they all used the same ammo crates)
function crateMat(label,bg,dk,fg,deco){const C=document.createElement('canvas');C.width=C.height=256;const g=C.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,256,256);
 g.strokeStyle=dk;g.lineWidth=10;g.strokeRect(5,5,246,246);g.fillStyle=dk;g.fillRect(0,118,256,6);if(deco)deco(g);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
 let fs=54;g.font='900 '+fs+'px Impact, Arial, sans-serif';while(g.measureText(label).width>220&&fs>20){fs-=4;g.font='900 '+fs+'px Impact, Arial, sans-serif';}g.fillText(label,128,170);
 for(let i=0;i<500;i++){g.fillStyle='rgba(0,0,0,'+Math.random()*.06+')';g.fillRect(Math.random()*256,Math.random()*256,2,2);}
 const t=new THREE.CanvasTexture(C);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=TexGen.aniso;return new THREE.MeshStandardMaterial({map:t,roughness:.7});}
const CRATES={xandao:[crateMat('INQUÉRITO','#e8e2cc','#2563eb','#1d3f99',g=>{g.fillStyle='#2563eb';g.font='900 64px Impact, Arial';g.textAlign='center';g.fillText('§',128,70);}),crateMat('SIGILOSO','#d9d2b8','#b8231c','#b8231c')],
 toguro:[crateMat('ENERGÉTICO','#111111','#f59e0b','#7cff3a',g=>{g.fillStyle='#f59e0b';g.font='900 80px Impact, Arial';g.textAlign='center';g.fillText('M',128,64);}),crateMat('WHEY 5KG','#f2f2f2','#111111','#111111')],
 virginia:[crateMat('WEPINK','#ff4fa8','#ffd6ec','#ffffff'),crateMat('MAKE','#ffd6ec','#ff4fa8','#ff4fa8')]};
const crateBeer=(()=>{const C=document.createElement('canvas');C.width=C.height=256;const g=C.getContext('2d');g.fillStyle='#b8231c';g.fillRect(0,0,256,256);
 g.fillStyle='#8e1913';for(let i=0;i<4;i++)for(let k=0;k<3;k++){g.beginPath();if(g.roundRect)g.roundRect(18+i*58,30+k*70,44,46,10);else g.rect(18+i*58,30+k*70,44,46);g.fill();}
 g.fillStyle='#5a2a10';for(let i=0;i<4;i++)for(let k=0;k<3;k++){g.beginPath();g.arc(40+i*58,53+k*70,15,0,7);g.fill();g.fillStyle='#e8c050';g.beginPath();g.arc(40+i*58,53+k*70,9,0,7);g.fill();g.fillStyle='#5a2a10';}
 g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,0,256,10);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,246,256,10);g.fillStyle='#fff';g.font='900 26px Impact, Arial, sans-serif';g.textAlign='center';g.fillText('CERVEJA',128,24);
 const t=new THREE.CanvasTexture(C);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=TexGen.aniso;return [new THREE.MeshStandardMaterial({map:t,roughness:.45,metalness:0})];})();
CRATES.lula=crateBeer;
[[7,-2],[-7,2],[2,7.5],[-2,-7.5],[8,8],[-8,-8]].forEach(([x,z])=>{crate(null,x,0,z,.8);crate(null,x+.2,.64,z+.1,.7);if(Math.random()<.5)crate(null,x+1.1,0,z,.75);});
const barrelG=new THREE.CylinderGeometry(.34,.34,1,18);
function barrel(x,z,fallen){const tint=pick([MAT.rust,PBR('steel',{color:0x5a6b3a,metalness:.4}),PBR('steel',{color:0x8a3a2a,metalness:.4})]);inst(barrelG,tint,null,x,fallen?.34:.5,z,fallen?Math.PI/2:0,rand(0,6),0);}
[[9,-6],[9.6,-5.4,1],[-9,6],[-6,9.5],[6.5,9],[-9.4,-5.8,1],[3.5,3],[-3,-3.2,1]].forEach(([x,z,f])=>barrel(x,z,f));
for(let i=0;i<26;i++){const a=rand(0,6.28),r=rand(5,19);inst(tbox(.12,1,.12,2),MAT.planks,null,Math.cos(a)*r,.35,Math.sin(a)*r,rand(-.5,.5),rand(0,6),rand(-.5,.5),1,rand(.5,1.1),1);}
function sandArc(x,z,ry,n){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);for(let r=0;r<2;r++)for(let i=0;i<n-r;i++){const t=(i-(n-r-1)/2)*.6;inst(pillow,MAT.burlap,g,t,.13+r*.24,-t*t*.12,0,t*.2+rand(-.08,.08),0);}}
sandArc(0,-8.6,0,5);sandArc(0,8.6,Math.PI,5);sandArc(8.6,0,-Math.PI/2,5);sandArc(-8.6,0,Math.PI/2,5);
// burnt-out tank wreck (centerpiece) with rising smoke
const wreck=new THREE.Group();wreck.position.set(-1.2,0,2.2);wreck.rotation.set(.06,.7,-.04);scene.add(wreck);
{const s=PBR('steel',{color:0x4a4038,metalness:.5});rbox(wreck,s,0,.55,0,2.2,.6,3.2,.12);rbox(wreck,s,0,1.05,-.2,1.4,.45,1.6,.15);for(const x of [-1.2,1.2]){rbox(wreck,MAT.dark,x,.38,0,.42,.62,3.4,.18);}
 const b=mesh(GEO.cyl,s,wreck,0,1.15,1.3,.07,1.8,.07);b.rotation.x=Math.PI/2+.25;mesh(GEO.box,M(0x111111),wreck,0,.9,.5,1.6,.05,1);}
const wreckSmoke=new V3(-1.2,1.5,2.2);
// ---------- sculpted pine trees / bushes / dead trees (merged + instanced) ----------
function pineGeo(seed){const parts=[],layers=5+seed%2,trunkH=1.3;const tr=new THREE.CylinderGeometry(.1,.2,trunkH+2.5,7);tr.translate(0,(trunkH+2.5)/2,0);parts.push({g:tr,col:new THREE.Color(0x5a4230)});
 for(let i=0;i<layers;i++){const t=i/(layers-1),r=lerp(1.9,.55,t)*(1+seed*.05),h=lerp(1.7,1.2,t),y=trunkH+i*.78;const c=new THREE.ConeGeometry(r,h,11,3,true),p=c.attributes.position,cl=new Float32Array(p.count*3);
  for(let k=0;k<p.count;k++){let x=p.getX(k),yy=p.getY(k),z=p.getZ(k);const f=(yy+h/2)/h,j=hj(x,yy+i,z+seed);if(f<.98){x*=1+j*.18;z*=1+hj(z,yy,x+i)*.18;}if(f<.02)yy-=(.15+.2*Math.abs(j));p.setXYZ(k,x,yy,z);
   const sh=.45+.75*f*f;const base=new THREE.Color().setHSL(.3+seed*.025,.5+seed*.04,.2+seed*.02);cl.set([base.r*sh,base.g*sh*1.05,base.b*sh],k*3);}
  c.setAttribute('color',new THREE.BufferAttribute(cl,3));smoothSeams(c);c.translate(0,y+h/2,0);parts.push({g:c});}
 return mergeGeos(parts);}
function bushGeo(seed){const parts=[];for(let i=0;i<7;i++){const r=rand(.45,.8),g=new THREE.IcosahedronGeometry(r,2),p=g.attributes.position;for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),j=1+hj(x,y,z+seed)*.16;p.setXYZ(k,x*j,y*j*.8,z*j);}
  const cl=new Float32Array(p.count*3);for(let k=0;k<p.count;k++){const sh=.55+.45*clamp((p.getY(k)/r+1)/2,0,1);const b=new THREE.Color().setHSL(.25+rand(-.02,.03),.4,.2);cl.set([b.r*sh,b.g*sh,b.b*sh],k*3);}g.setAttribute('color',new THREE.BufferAttribute(cl,3));smoothSeams(g);
  g.translate(rand(-.9,.9),r*.6+rand(0,.3),rand(-.7,.7));parts.push({g});}return mergeGeos(parts);}
const needleS=TexGen.needles(),leafS=TexGen.leaves();
const pineMat=new THREE.MeshStandardMaterial({vertexColors:true,map:needleS.map,bumpMap:needleS.bumpMap,bumpScale:2,roughness:.9,side:THREE.DoubleSide});
const bushMat=new THREE.MeshStandardMaterial({vertexColors:true,map:leafS.map,bumpMap:leafS.bumpMap,bumpScale:2,roughness:.9});
const pines=[0,1,2,3].map(pineGeo),bushes=[0,1].map(bushGeo);
for(let i=0;i<95;i++){const a=rand(0,6.28),r=rand(33,75),s=rand(.9,1.6)*(r>50?1.3:1);inst(pick(pines),pineMat,null,Math.cos(a)*r,0,Math.sin(a)*r,0,rand(0,6),0,s,s*rand(.9,1.2),s);}
for(let i=0;i<70;i++){const a=rand(0,6.28),r=rand(30,46),s=rand(.7,1.4);inst(pick(bushes),bushMat,null,Math.cos(a)*r,0,Math.sin(a)*r,0,rand(0,6),0,s);}
for(let i=0;i<7;i++){const a=rand(0,6.28),r=rand(24,28),g=new THREE.Group();g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.rotation.y=rand(0,6);scene.add(g);inst(new THREE.CylinderGeometry(.08,.22,4,7),MAT.bark,g,0,2,0,rand(-.1,.1),0,rand(-.1,.1));for(let k=0;k<3;k++)inst(new THREE.CylinderGeometry(.03,.07,1.2,5),MAT.bark,g,0,1.8+k*.6,0,0,k*2.1,1.0+rand(-.2,.2));}
// distant watchtowers + ruined buildings (hazed by fog)
for(let i=0;i<5;i++){const a=i/5*6.28+rand(-.3,.3),r=rand(48,60),g=new THREE.Group();g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.rotation.y=rand(0,6);scene.add(g);
 for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]])inst(tbox(.2,7,.2,1),MAT.planks,g,x*1.1,3.5,z*1.1,z*.04,0,-x*.04);inst(tbox(3,.25,3,1),MAT.planks,g,0,7,0);inst(tbox(3,1,.1,1),MAT.planks,g,0,7.6,1.45);inst(tbox(3,1,.1,1),MAT.planks,g,0,7.6,-1.45);inst(new THREE.ConeGeometry(2.4,1.4,4),MAT.corr,g,0,9.2,0,0,Math.PI/4,0);}
for(let i=0;i<6;i++){const a=i/6*6.28+.5+rand(-.3,.3),r=rand(58,80),g=new THREE.Group();g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.rotation.y=-a;scene.add(g);
 for(let k=0;k<5;k++){const h=rand(3,9);inst(tbox(2,h,2,.6),k%2?MAT.brick:MAT.concrete,g,(k-2)*2,h/2,rand(-.5,.5));}}
// horizon silhouette layers
// layered atmospheric ridges (near / mid / far): smooth fbm silhouettes, height gradient, colour blended into the fog every frame
const horizons=[[118,2.5,12,.16,7,.8],[166,7,25,.4,11,.92],[236,15,46,.64,23,1.04]].map(([R,h0,h1,k,seed,sh])=>{const N=360,pos=[],col=[],idx=[],F=[2,3,5,8,13,21,34],ph=F.map((f,i)=>hj(seed*.1,i*.1,f*.01)*3.14),am=F.map((f,i)=>Math.pow(.6,i)*(1+hj(i*.1,seed*.1,.5)*.3));
 for(let i=0;i<=N;i++){const a=i/N*Math.PI*2;let n=0,s=0;F.forEach((f,j)=>{n+=Math.sin(a*f+ph[j])*am[j];s+=am[j];});n=Math.pow(clamp((n/s)*.62+.5,0,1),1.4);
  const y=lerp(h0,h1,n),x=Math.cos(a)*R,z=Math.sin(a)*R;pos.push(x,-6,z,x,y*.5,z,x,y,z);col.push(sh*1.14,sh*1.14,sh*1.14,sh*1.02,sh*1.02,sh*1.02,sh*.84,sh*.86,sh*.88);
  if(i<N){const b=i*3;for(let r=0;r<2;r++)idx.push(b+r,b+3+r,b+r+1,b+r+1,b+3+r,b+4+r);}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);
 const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide,color:0x7a8a90}));m.userData.k=k;m.renderOrder=-1;scene.add(m);return m;});
// clouds + low battle mist
const FX=TexGen.fx(),clouds=[];
for(let i=0;i<14;i++){const g=new THREE.Group();g.position.set(rand(-120,120),rand(38,60),rand(-120,120));scene.add(g);const m=new THREE.SpriteMaterial({map:FX.cloud,transparent:true,depthWrite:false,fog:false,opacity:.9});
 for(let k=0;k<6;k++){const s=new THREE.Sprite(m);s.position.set(rand(-12,12),rand(-2,3),rand(-6,6));const sc=rand(14,26);s.scale.set(sc,sc*.62,1);g.add(s);}clouds.push({g,m,v:rand(.6,1.4)});}
const mists=[];for(let i=0;i<12;i++){const m=new THREE.MeshBasicMaterial({map:FX.mist,transparent:true,depthWrite:false,opacity:rand(.05,.10),color:0xe8ecee});const p=new THREE.Mesh(new THREE.PlaneGeometry(16,16),m);p.rotation.x=-Math.PI/2;p.position.set(rand(-26,26),rand(.35,1.3),rand(-26,26));scene.add(p);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:FX.mist,transparent:true,depthWrite:false,opacity:m.opacity*.8,color:0xe8ecee}));s.center.set(.5,.2);s.scale.set(14,4,1);s.position.copy(p.position).setY(.2);scene.add(s);mists.push({p,s,v:new V3(rand(.3,.8),0,rand(-.2,.2))});}
// ---------- distant battlefield atmosphere: high cirrus, far tree clusters, ruined landmarks, drifting smoke plumes ----------
for(let i=0;i<7;i++){const g=new THREE.Group();g.position.set(rand(-130,130),rand(78,96),rand(-150,150));scene.add(g);const m=new THREE.SpriteMaterial({map:FX.cloud,transparent:true,depthWrite:false,fog:false,opacity:.4});
 for(let k=0;k<4;k++){const s=new THREE.Sprite(m);s.position.set(rand(-30,30),rand(-2,2),rand(-12,12));const sc=rand(46,70);s.scale.set(sc,sc*.28,1);g.add(s);}clouds.push({g,m,v:rand(.25,.5)});}
for(let c=0;c<16;c++){const a=c/16*6.28+rand(-.15,.15),r=rand(82,100),cx=Math.cos(a)*r,cz=Math.sin(a)*r;for(let k=0;k<7;k++){const s=rand(1.4,2.3);inst(pick(pines),pineMat,null,cx+rand(-7,7),0,cz+rand(-7,7),0,rand(0,6),0,s,s*rand(.9,1.25),s,false);}}
{const L=(a,r)=>{const g=new THREE.Group();g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);g.rotation.y=-a;scene.add(g);return g;};
 const f=L(2.3,104);for(const [x,h,rr] of [[-6,18,1.3],[0,25,1.6],[6,13,1.2]])inst(new THREE.CylinderGeometry(rr*.8,rr,h,12),MAT.brick,f,x,h/2,0);inst(tbox(20,7,8,.25),MAT.concrete,f,0,3.5,4);inst(tbox(8,4,8,.25),MAT.brick,f,-12,2,3,0,0,.12);
 const ch=L(5.2,96);inst(tbox(5,15,5,.3),MAT.concrete,ch,0,7.5,0);inst(tbox(5,4,2.4,.3),MAT.concrete,ch,0,16.5,-1.3,0,0,.25);inst(tbox(12,6,7,.3),MAT.brick,ch,8,3,0);inst(tbox(6,3.5,7,.3),MAT.brick,ch,13,1.75,0,0,0,-.2);
 const wt=L(.9,88);for(const [x,z] of [[-1.6,-1.6],[1.6,-1.6],[-1.6,1.6],[1.6,1.6]])inst(tbox(.35,17,.35,1),MAT.steel,wt,x,8.5,z,z*.02,0,-x*.02);inst(tbox(4.4,.4,4.4,1),MAT.planks,wt,0,17,0);inst(tbox(4.4,1.4,4.4,1),MAT.planks,wt,0,18,0,0,0,.08);
 const tk=L(3.9,70);inst(tbox(3,1.4,5.5,1),MAT.rust,tk,0,.7,0,0,.6,.1);inst(tbox(2,1,2.2,1),MAT.rust,tk,.2,1.8,.3,0,.9,.12);}
const plumes=[];{const pm=new THREE.SpriteMaterial({map:FX.smoke,transparent:true,depthWrite:false,color:0x3d3a36,opacity:.5});
 for(let i=0;i<6;i++){const a=i/6*6.28+rand(-.4,.4),r=rand(52,95),b=new V3(Math.cos(a)*r,0,Math.sin(a)*r),ps=[];for(let k=0;k<12;k++){const s=new THREE.Sprite(pm.clone());scene.add(s);ps.push({s,t:k/12});}plumes.push({b,H:rand(22,38),ps,v:rand(.035,.06),w:rand(.6,1.4)});}}
function updWorld(dt){for(const p of plumes)for(const q of p.ps){q.t=(q.t+dt*p.v)%1;const t=q.t;q.s.position.set(p.b.x+t*t*p.H*.5*p.w,t*p.H,p.b.z+t*t*p.H*.25);const sc=3+t*14;q.s.scale.set(sc,sc,1);q.s.material.opacity=.55*Math.sin(Math.min(1,t*1.4)*Math.PI)*(1-t*.4);}}
// ---------- team bases (trenches) + bleachers ----------
const bases=[],lamps=[],flags=[];
function flagPole(par,x,z,ti,h){inst(new THREE.CylinderGeometry(.04,.05,h,8),MAT.dark,par,x,h/2,z);const geo=new THREE.PlaneGeometry(1.5,.95,12,5);geo.translate(.75,0,0);
 const f=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:TexGen.flag(ti),side:THREE.DoubleSide,roughness:.9,transparent:true,alphaTest:.3}));f.position.set(x,h-.5,z);f.castShadow=true;par.add(f);flags.push({f,base:geo.attributes.position.array.slice(),ph:rand(0,6)});}
function bannerBoard(par,ti,y,z,w){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*96/512),new THREE.MeshStandardMaterial({map:TexGen.banner(ti,TEAMS[ti].banner),roughness:.85,side:THREE.DoubleSide}));m.position.set(0,y,z);par.add(m);return m;}
const WHEEL=new THREE.CylinderGeometry(.42,.42,.3,16),WHEELH=new THREE.CylinderGeometry(.5,.5,.38,16);
function jerseyG(){if(jerseyG.g)return jerseyG.g;const sh=new THREE.Shape();sh.moveTo(-.32,0);sh.lineTo(.32,0);sh.lineTo(.18,.2);sh.lineTo(.11,1);sh.lineTo(-.11,1);sh.lineTo(-.18,.2);sh.lineTo(-.32,0);
 const jg=new THREE.ExtrudeGeometry(sh,{depth:.72,bevelEnabled:false});jg.translate(0,0,-.36);jg.rotateY(Math.PI/2);jg.attributes.uv.array.forEach((v,i,a)=>a[i]=v*.9);return jerseyG.g=jg;}
function makeBase(ti){const T=TEAMS[ti],g=new THREE.Group();g.position.set(T.pos[0],0,T.pos[1]);g.rotation.y=Math.atan2(-T.pos[0],-T.pos[1]);scene.add(g);g.updateMatrixWorld(true);
 const bar=new THREE.Group();bar.position.z=1.8;g.add(bar);const blocks=[],add=m=>(blocks.push(m),m);
 for(let x=-2.25;x<=2.3;x+=.5)inst(tbox(.46,.05,2.6,1.2),MAT.planks,g,x,.03,.2);
 const S=[],spot=(name,x,z,ch,pd,y)=>S.push({name,lx:x,lz:z,y:y||0,coverHeight:ch,peekDir:pd}),brk=tbox(.76,.38,.42,1.6),glass=M(0x14181c,{metalness:.6,roughness:.25});
 const sub=(x,z,ry,par)=>{const v=new THREE.Group();v.position.set(x,0,z);v.rotation.y=ry||0;(par||g).add(v);v.updateMatrixWorld(true);return v;};
 g.userData.crateMats=CRATES[T.key];
 if(ti===0){// LULA: ruined brick trench + wrecked pickup, red barricade cloth
  const hs=[2,3,1,3,2];for(let c=0;c<5;c++)for(let r=0;r<hs[c];r++)add(bx(bar,MAT.brick,-2.1+c*.78+(r%2?.18:0),.2+r*.39,0,.76,.38,.46,1.6)).rotation.z=rand(-.05,.05);
  {const cg=new THREE.PlaneGeometry(1.9,.9,10,5),p=cg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,Math.sin((y/.9+.5)*Math.PI)*.12+hj(x,y,1)*.03);}cg.computeVertexNormals();
   const clT=(()=>{const C=document.createElement('canvas');C.width=256;C.height=128;const q=C.getContext('2d');q.fillStyle='#c22a20';q.fillRect(0,0,256,128);for(let i=0;i<256;i+=4){q.fillStyle='rgba(0,0,0,'+(.04+Math.random()*.05)+')';q.fillRect(i,0,2,128);}
   q.fillStyle='#fff';q.save();q.translate(128,64);q.beginPath();for(let i=0;i<10;i++){const r=i%2?16:40,a=i*Math.PI/5-Math.PI/2;q.lineTo(Math.cos(a)*r,Math.sin(a)*r);}q.closePath();q.fill();q.restore();const t=new THREE.CanvasTexture(C);t.colorSpace=THREE.SRGBColorSpace;return t;})();
  const cl=add(mesh(cg,new THREE.MeshStandardMaterial({map:clT,roughness:.95,side:THREE.DoubleSide}),bar,-1.32,.58,.27));/* v15: red cloth with a white star instead of a flat red block */cl.scale.set(.75,.85,.6);cl.rotation.x=.06;cl.rotation.z=.04;}
  for(const x of [-2.1,1.02])add(mesh(pillow,MAT.burlap,bar,x,.91,0)).rotation.y=rand(-.15,.15);
  const pk=sub(3.0,1.25,-.45),paint=M(0xc0432f,{roughness:.62,metalness:.05});/* v15: matte red so the pickup reads red instead of black */pk.rotation.z=.06;
  inst(tbox(1.8,.42,4.2,1),MAT.rust,pk,0,.6,0);inst(tbox(1.76,.78,1.5,1),paint,pk,0,1.2,.55,.04,0,0);inst(tbox(1.76,.34,1.2,1),paint,pk,0,.95,1.75,.2,0,.05);inst(tbox(1.55,.55,.05,1),glass,pk,0,1.32,1.33,-.45,0,0);
  for(const s of [-1,1])inst(tbox(.08,.45,2,1),paint,pk,s*.85,1.02,-1.05);inst(tbox(1.7,.08,2,1),MAT.rust,pk,0,.83,-1.05);for(const [x,z] of [[-.92,1.35],[.92,1.35],[-.92,-1.35]])inst(WHEEL,MAT.dark,pk,x,.4,z,0,0,Math.PI/2);
  inst(WHEEL,MAT.dark,g,4.4,.15,-1.0);const lw=sub(-3.3,1.6,.35),lh=[3,2,4,1];for(let c=0;c<4;c++)for(let r=0;r<lh[c];r++)inst(brk,MAT.brick,lw,(c-1.5)*.78+(r%2?.18:0),.19+r*.39,0,0,0,rand(-.04,.04));
  for(let i=0;i<8;i++)inst(brk,MAT.brick,g,rand(-4.4,-2.4),.12,rand(2.1,2.8),rand(-.5,.5),rand(0,3),rand(-.4,.4),.8,.8,.8);
  crate(g,-2.0,0,-.45,.8,.1);crate(g,-1.95,.64,-.42,.7);crate(g,-2.9,0,-.7,.65,.3);crate(g,-2.0,1.2,-.45,.5);
  inst(tbox(1.8,.45,.5,1),MAT.brick,g,.8,.22,3.95,0,.1,0);for(let i=0;i<12;i++)inst(brk,MAT.brick,g,.8+rand(-1,1),rand(.1,.55),3.95+rand(-.35,.35),rand(-.6,.6),rand(0,3),rand(-.6,.6));crate(g,1.95,0,3.85,.7,.5);
  spot('centro',-.4,.85,1.0,'up');spot('muro-esq',-3.2,.6,1.3,'right');spot('picape',2.0,-.35,1.5,'left');spot('caixotes',-1.3,-1.2,1.6,'up');spot('escombros',.8,3.2,.8,'up');}
 if(ti===2){// BOLSO: rocky dirt mound + reinforced concrete wall, sandbag nest, fuel drums, ammo boxes
  for(let c=0;c<4;c++){const x=-2.15+c*.86;add(bx(bar,MAT.concrete,x,.55,0,.82,1.1,.32,1));add(bx(bar,M(0xf6d02f,{roughness:.8}),x,.85,.165,.5,.06,.01));}
  for(const x of [-2.6,-1.72,-.86,0,.82])inst(tbox(.12,1.35,.12,1),MAT.steel,bar,x+.03,.67,-.2);for(let i=0;i<6;i++)add(mesh(pillow,MAT.burlapOl,bar,-2.3+i*.62,1.23,0)).rotation.y=rand(-.1,.1);
  const MX=2.7,MZ=.6,mh=(x,z)=>1.2*Math.sqrt(Math.max(0,1-((x-MX)/2.3)**2-((z-MZ)/2)**2)),mg=new THREE.IcosahedronGeometry(1,4),mp=mg.attributes.position;
  for(let i=0;i<mp.count;i++){const x=mp.getX(i),y=mp.getY(i),z=mp.getZ(i),j=1+hj(x,y,z)*.06+Math.sin(x*5+z*3)*.05;mp.setXYZ(i,x*j,Math.max(-.2,y)*j,z*j);}mg.attributes.uv.array.forEach((v,i,a)=>a[i]=v*4);smoothSeams(mg);
  inst(mg,MAT.mud,g,MX,0,MZ,0,.4,0,2.3,1.2,2.0);const rockG=new THREE.DodecahedronGeometry(1,0);for(let i=0;i<10;i++){const a=rand(0,6.28),s=rand(.18,.42);inst(rockG,MAT.concrete,g,MX+Math.cos(a)*rand(1.7,2.4),s*.4,MZ+Math.sin(a)*rand(1.5,2.0),rand(0,3),rand(0,3),0,s,s*.7,s);}
  for(let i=0;i<6;i++){const a=-1.1+i*.44,x=MX+Math.sin(a)*.8,z=MZ+.15+Math.cos(a)*.8;inst(pillow,MAT.burlapOl,g,x,mh(x,z)+.06,z,0,a,0);inst(pillow,MAT.burlapOl,g,x*.98+MX*.02,mh(x,z)+.3,z-.03,0,a+.1,0);}
  const fuel=[PBR('steel',{color:0x4e5a2e,metalness:.4}),PBR('steel',{color:0x8a2e22,metalness:.4})];for(const [x,z,f] of [[-3.3,1.5],[-3.0,2.15],[-3.8,2.1],[-2.6,1.6,1]])inst(barrelG,pick(fuel),g,x,f?.34:.5,z,f?Math.PI/2:0,rand(0,6),0);
  const ammoM=PBR('steel',{color:0x5d6a35,metalness:.3});for(let i=0;i<3;i++)inst(tbox(.8,.38,.5,1),ammoM,g,-3.4,.19+i*.38,.35,0,.12*i,0);inst(tbox(.8,.38,.5,1),ammoM,g,.2,.19,-1.5,0,.4,0);
  inst(tbox(2.2,1.7,.35,.8),MAT.concrete,g,-1.7,.85,-1.6);inst(tbox(2.2,.3,1.0,.8),MAT.concrete,g,-1.7,.15,-1.95);inst(tbox(2.0,.12,.02,1),M(0xf6d02f),g,-1.7,1.25,-1.42);
  const hb=tbox(.12,1.5,.12,1.5);for(const [rx,ry,rz] of [[.9,0,0],[0,0,.9],[-.7,1.1,-.5]])inst(hb,MAT.rust,g,-1.3,.5,4.3,rx,ry,rz);
  for(let i=0;i<4;i++)inst(pillow,MAT.burlapOl,g,-1.6+i*.6,.13,3.8,0,rand(-.1,.1),0);for(let i=0;i<3;i++)inst(pillow,MAT.burlapOl,g,-1.3+i*.6,.37,3.8,0,rand(-.1,.1),0);
  spot('centro',-.8,.85,1.25,'up');spot('morro',MX-.1,.45,.55,'up',1.1);spot('tambores',-2.7,.4,1.0,'right');spot('muro',-.4,-2.15,1.7,'left');spot('avanco',-.7,3.15,.6,'up');}
 if(ti===1){// TRUMP: urban steel barricade + overturned armored humvee, jersey barriers, plating, barrels
  const jg=jerseyG();for(let c=0;c<5;c++){const x=-1.25+c*.76;add(mesh(jg,MAT.concrete,bar,x,0,0));add(bx(bar,MAT.gold,x,1.02,0,.7,.05,.24));add(bx(bar,M(0x1d3f99),x,.45,.2,.7,.12,.02));}
  const navy=PBR('steel',{color:0x34404f,metalness:.5}),hv=sub(-3.05,.7,.25),up=new THREE.Group();up.position.y=1.9;up.rotation.z=Math.PI-.08;hv.add(up);
  inst(tbox(2.1,.8,4.0,1),navy,up,0,.85,0);inst(tbox(1.95,.72,1.9,1),navy,up,0,1.55,-.35);inst(tbox(2.0,.25,1.2,1),navy,up,0,1.3,1.35,-.1,0,0);inst(tbox(1.8,.4,.05,1),glass,up,0,1.6,.62);inst(tbox(1.7,.15,3.6,1),MAT.dark,up,0,.4,0);
  for(const s of [-1,1]){inst(tbox(.02,.14,3.8,1),MAT.gold,up,s*1.06,.95,0);for(const z of [-1.35,1.35])inst(WHEELH,MAT.dark,up,s*1.08,.48,z,0,0,Math.PI/2);}
  for(const [x,z,ry] of [[2.6,1.55,.5],[3.45,1.0,-.3],[4.15,.25,.7]])inst(tbox(1.25,1.55,.08,1),MAT.steel,g,x,.78,z,0,ry,rand(-.05,.05));
  const blu=PBR('steel',{color:0x24418a,metalness:.4});inst(barrelG,blu,g,3.4,.5,-.5);inst(barrelG,blu,g,4.0,.5,-1.05);inst(barrelG,blu,g,3.7,.34,.35,Math.PI/2,.4,0);inst(barrelG,MAT.rust,g,-.3,.5,-2.0);
  inst(jg,MAT.concrete,g,.55,0,3.95,0,.45,0);inst(jg,MAT.concrete,g,1.5,0,3.95,0,-.45,0);
  const crM=PBR('steel',{color:0x4a5560,metalness:.5});inst(tbox(.9,.6,.7,1),crM,g,1.15,.3,-.5);inst(tbox(.9,.6,.7,1),crM,g,1.2,.9,-.5,0,.15,0);inst(tbox(.9,.6,.7,1),crM,g,2.05,.3,-.6,0,-.1,0);
  const star=new THREE.Shape();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?.12:.3;star[i?'lineTo':'moveTo'](Math.cos(a)*r,-Math.sin(a)*r);}mesh(new THREE.ExtrudeGeometry(star,{depth:.05,bevelEnabled:false}),MAT.gold,g,1.02,.62,4.32);
  inst(tbox(1.2,.02,2.8,1),M(0xb3222c,{roughness:.9}),g,.3,.06,.2);
  spot('centro',.3,.85,1.0,'up');spot('humvee',-1.9,-.7,1.9,'right');spot('placas',2.4,.1,1.5,'left');spot('caixas',1.3,-1.3,1.2,'up');spot('avanco',1.0,3.25,1.0,'up');}
 if(ti===3){// PUTIN: heavy timber log bunker + crumbled stone ruin, munition crates, chevaux-de-frise
  for(let r=0;r<3;r++)for(let c=0;c<3;c++){const l=add(mesh(GEO.cyl,MAT.bark,bar,-1.55+c*1.55+(r%2?.22:0),.19+r*.35,0,.19,1.5,.19));l.rotation.z=Math.PI/2;l.rotation.y=rand(-.04,.04);}
  for(const x of [-2.45,2.6])inst(tbox(.24,1.4,.24,1.5),MAT.wood,bar,x,.7,-.22);
  const bk=sub(-3.85,-.75,.3);for(const [x,z] of [[-1.05,-.95],[1.05,-.95],[-1.05,.95],[1.05,.95]])inst(tbox(.26,1.9,.26,1.5),MAT.wood,bk,x,.95,z);
  for(let i=0;i<6;i++)inst(GEO.cyl,MAT.bark,bk,0,1.98,-1.1+i*.44,0,0,Math.PI/2,.21,2.7,.21);inst(tbox(2.6,.12,2.8,1),MAT.mud,bk,0,2.2,0);
  for(let r=0;r<3;r++){inst(GEO.cyl,MAT.bark,bk,0,.2+r*.38,1.05,0,0,Math.PI/2,.2,2.5,.2);inst(GEO.cyl,MAT.bark,bk,-1.12,.2+r*.38,0,Math.PI/2,0,0,.2,2.1,.2);}
  const st=[3,4,2,1,3];for(let c=0;c<5;c++)for(let r=0;r<st[c];r++)inst(tbox(.6,.45,.5,1.2),r%2?MAT.brick:MAT.concrete,g,2.2+c*.6,.22+r*.45,1.2,0,rand(-.06,.06),rand(-.05,.05));
  for(let c=0;c<3;c++)for(let r=0;r<3-c;r++)inst(tbox(.5,.45,.6,1.2),MAT.concrete,g,4.75,.22+r*.45,.75-c*.6);for(let i=0;i<7;i++)inst(tbox(.5,.4,.45,1.2),MAT.concrete,g,rand(2,4.6),.15,rand(1.6,2.4),rand(-.5,.5),rand(0,3),rand(-.5,.5));
  crate(g,1.2,0,-.5,.9,.1);crate(g,1.3,.72,-.5,.7,-.1);crate(g,2.2,0,-.7,.8);inst(tbox(1.0,.3,.45,1),MAT.wood,g,.3,.15,-.45,0,.3,0);
  for(const [x,y] of [[-1.25,.2],[-.85,.2],[-.45,.2],[-1.05,.55],[-.65,.55]])inst(GEO.cyl,MAT.bark,g,x+.2,y,3.85,Math.PI/2,0,0,.19,1.8,.19);
  inst(GEO.cyl,MAT.wood,g,.9,.5,4.6,0,0,Math.PI/2,.12,3.2,.12);for(let k=0;k<6;k++){const x=.9-1.3+k*.52;inst(GEO.cyl,MAT.wood,g,x,.5,4.6,.8,0,0,.05,1.6,.05);inst(GEO.cyl,MAT.wood,g,x,.5,4.6,-.8,0,0,.05,1.6,.05);}
  inst(coil,MAT.wire,g,.9,0,5.3,0,0,0,1,.8,1,false);
  for(let i=0;i<7;i++){const s=decal(new THREE.MeshBasicMaterial({map:FX.snow,transparent:true,depthWrite:false,opacity:.85}),0,0,rand(1.5,3));g.add(s);s.position.set(rand(-3.5,3.5),.015,rand(-2,3));}
  spot('centro',.2,.85,1.05,'up');spot('bunker',-2.0,0,1.4,'right');spot('ruina',2.6,.2,1.3,'left');spot('municao',1.3,-1.3,1.4,'up');spot('avanco',-.6,3.2,.7,'up');}
 if(ti===4){// VIRGINIA: pink glam trench, heart sandbags, vanity, perfume bottles
  const pink=M(0xff4fa8,{roughness:.55}),rose=M(0xffb6d9,{roughness:.6}),goldp=M(0xf2c14e,{metalness:.7,roughness:.3}),glassp=M(0xffd6ec,{metalness:.15,roughness:.12,transparent:true,opacity:.75});
  for(let c=0;c<5;c++)for(let r=0;r<2;r++)add(mesh(pillow,r?rose:pink,bar,-2.1+c*.85+(r%2?.2:0),.16+r*.26,0)).rotation.y=rand(-.12,.12);
  for(const x of [-2.2,-1.1,0,1.1,2.2])add(mesh(pillow,pink,bar,x,.72,0)).rotation.y=rand(-.1,.1);
  const van=sub(3.15,1.15,-.35);
  inst(tbox(1.7,.12,.7,1),rose,van,0,.72,0);inst(tbox(1.6,.9,.06,1),glassp,van,0,1.35,-.28);
  inst(tbox(1.75,.08,.08,1),goldp,van,0,1.82,-.28);
  for(const x of [-.55,-.2,.15,.5]){inst(GEO.cyl,goldp,van,x,.86,.05,0,0,0,.07,.16,.07);inst(GEO.sph,pink,van,x,.98,.05,0,0,0,.055,.055,.055);}
  crate(g,-2.1,0,-.55,.75,.2);crate(g,-2.0,.6,-.5,.62,-.15);crate(g,1.6,0,-.6,.7,.3);
  for(let i=0;i<6;i++)inst(GEO.cyl,i%2?pink:rose,g,2.4+rand(-.35,.35),.22,2.6+rand(-.3,.3),0,rand(0,6),0,.12,.42,.12);
  bannerBoard(g,ti,1.55,-2.55,2.6); // atrás da base, não cobre o rosto nas câmeras de frente
  spot('centro',-.2,.85,1.0,'up');spot('penteadeira',2.4,.2,1.4,'left');spot('mimos',-2.2,.4,1.3,'right');spot('perfumes',1.5,-1.1,1.5,'up');spot('frente',-.4,3.1,.75,'up');}
 // Etapa 3: wide pizza-slice flanks (near the bleachers) + forward wings, each grounded by small thematic cover
 {const rockG2=new THREE.DodecahedronGeometry(1,0),sandM=ti===2?MAT.burlapOl:MAT.burlap,woodM=ti===3?MAT.bark:MAT.planks;
  const sandRow=(x,z,ry,n)=>{const v=sub(x,z,ry);for(let r=0;r<2;r++)for(let i=0;i<n-r;i++)inst(pillow,sandM,v,(i-(n-r-1)/2)*.6,.13+r*.24,0,0,rand(-.1,.1),0);};
  const rocks=(x,z,n)=>{for(let i=0;i<n;i++){const s=rand(.2,.42);inst(rockG2,MAT.concrete,g,x+rand(-.7,.7),s*.4,z+rand(-.35,.35),rand(0,3),rand(0,3),0,s,s*.7,s);}};
  const barri=(x,z,ry)=>{const v=sub(x,z,ry);for(const s of [-1,1])inst(tbox(.12,.9,.12,1.5),woodM,v,s*.75,.45,0);for(let k=0;k<3;k++)inst(tbox(1.8,.16,.07,1.5),woodM,v,0,.25+k*.28,.04,0,0,rand(-.06,.06));};
  const brl=(x,z,f)=>inst(barrelG,pick([MAT.rust,PBR('steel',{color:0x5a6b3a,metalness:.4})]),g,x,f?.34:.5,z,f?Math.PI/2:0,rand(0,6),0);
  sandRow(-7.9,.2,.2,3);crate(g,-8.9,0,-.2,.7,.3);brl(-7.0,-.45);spot('flanco-esq',-7.8,-.45,.55,'right');
  barri(7.8,.25,-.2);rocks(8.8,.15,4);brl(8.9,-.55,1);spot('flanco-dir',7.8,-.4,.9,'left');
  rocks(-4.9,5.35,5);crate(g,-5.6,0,5.2,.65,.4);spot('frente-esq',-4.8,4.6,.5,'up');
  sandRow(4.9,5.4,-.15,3);brl(5.8,5.1);spot('frente-dir',4.8,4.6,.55,'up');}
 flagPole(g,-4.2,-2.3,ti,3.6);flagPole(g,4.2,-2.3,ti,3.2);
 // bleachers: wide elevated stadium arc wrapping the arena behind each base (fans face the battle, always above the trench walls)
 const D=Math.hypot(T.pos[0],T.pos[1]),bl=new THREE.Group();bl.position.z=D;g.add(bl);let seats=[];
 const seatM=[MAT.plankRed,M(0x1d3f99,{roughness:.6}),MAT.plankYel,PBR('planks',{color:0x9aa2aa}),M(0xff4fa8,{roughness:.55})][ti],frameM=[MAT.planks,MAT.concrete,PBR('steel',{color:0x5a6a32,metalness:.4}),MAT.steel,M(0xf7c6dc,{roughness:.45})][ti];
 const altM=[M(0xe8e0d0,{roughness:.7}),MAT.gold,M(0x1f9a4b,{roughness:.6}),M(0xd63a32,{roughness:.6}),M(0xffd6ec,{roughness:.5})][ti],riserM=ti===1?MAT.concrete:ti===3?MAT.steel:MAT.planks;
 const SPAN=TEAMS.length>=5?.50:.68,NS=14,ROWS=4,R0=22.6,RB=R0+ROWS*1.05+.1,arc=(a,R,y)=>new V3(R*Math.sin(a),y,-R*Math.cos(a));
 for(let r=0;r<ROWS;r++){const R=R0+r*1.05,y=1.5+r*.6,w=2*R*Math.sin(SPAN/NS)+.1;
  for(let i=0;i<NS;i++){const a=-SPAN+(i+.5)*2*SPAN/NS,p=arc(a,R,0),q=arc(a,R-.3,0);inst(tbox(w,y,1.05,1),riserM,bl,p.x,y/2,p.z,0,-a,0);inst(tbox(w,.1,.42,1),(i+r)%2?seatM:altM,bl,q.x,y+.05,q.z,0,-a,0);}
  const n=Math.floor(2*SPAN*R/.92);for(let k=0;k<n;k++)seats.push(arc(-SPAN+(k+.5)*2*SPAN/n,R+.12,y+.1));}
 {let sd=ti*7919+13;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;seats=seats.map(s=>[rnd(),s]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);}
 const wH=1.5+ROWS*.6+1.3,wW=2*RB*Math.sin(SPAN/NS)+.1;for(let i=0;i<NS;i++){const a=-SPAN+(i+.5)*2*SPAN/NS,p=arc(a,RB,0);inst(tbox(wW,wH,.25,.8),frameM,bl,p.x,wH/2,p.z,0,-a,0);
  if(ti===1)inst(new THREE.CylinderGeometry(.05,.05,wW,8),MAT.gold,bl,p.x,wH+.05,p.z,0,-a,Math.PI/2);}
 for(const a of [-.36,0,.36]){const p=arc(a,RB-.16,0),m=bannerBoard(bl,ti,wH-.75,p.z,a?5:7);m.position.x=p.x;m.rotation.y=-a;}
 for(const s of [-1,1]){const p=arc(s*(SPAN+.02),RB-.4,0);flagPole(bl,p.x,p.z,ti,wH+2.2);const p2=arc(s*(SPAN+.02),R0-.3,0);flagPole(bl,p2.x,p2.z,ti,3.4);}
 const lp=new THREE.Group(),LP=([[1.9,-2.1],[-1.4,-2.3],[1.3,-2.2],[-.9,-2.2],[1.4,-2.2]][ti])||[1.2,-2.2];lp.position.set(LP[0],0,LP[1]);g.add(lp);inst(new THREE.CylinderGeometry(.05,.07,3,8),MAT.dark,lp,0,1.5,0);
 const bulbM=new THREE.MeshStandardMaterial({color:0xfff0c0,emissive:0xffb347,emissiveIntensity:0});mesh(GEO.sph,bulbM,lp,0,3.05,0,.16);
 const pl=new THREE.PointLight(0xffb867,0,16,1.6);pl.position.copy(lp.localToWorld(new V3(0,3,.4)));scene.add(pl);lamps.push({pl,bulbM});
 blocks.sort((a,b)=>b.position.y-a.position.y);
 g.updateMatrixWorld(true);const coverSpots=S.map(s=>{const w=g.localToWorld(new V3(s.lx,0,s.lz));return Object.assign(s,{x:w.x,z:w.z});});
 bases.push({ti,g,bar,blocks,bl,seats,fans:[],gate:new V3(3.5,0,1.2),shake:0,coverSpots});}
TEAMS.forEach((t,i)=>makeBase(i));
const fwd=ti=>{const a=bases[ti].g.rotation.y;return new V3(Math.sin(a),0,Math.cos(a));},right=ti=>{const a=bases[ti].g.rotation.y;return new V3(Math.cos(a),0,-Math.sin(a));};
const barrierW=ti=>bases[ti].bar.localToWorld(new V3(rand(-1.6,1.6),rand(.4,1),.1));
const baseW=(ti,x,y,z)=>bases[ti].g.localToWorld(new V3(x,y,z));
// ---------- fighters: IK rig (no limb twists), team outfits, team weapons ----------
const loader=new THREE.TextureLoader(),DOWN=new V3(0,-1,0);
function headSprite(url,h){const s=new THREE.Sprite(new THREE.SpriteMaterial({alphaTest:.15,transparent:true}));const tx=loader.load(url,t=>s.scale.set(h*t.image.width/t.image.height,h,1));
 tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=TexGen.aniso;s.material.map=tx;s.material.needsUpdate=true;s.center.set(.5,.06);s.scale.set(h*.9,h,1);return s;}
function weapon(ti){const g=new THREE.Group(),dk=MAT.dark,o={g};let mag=new THREE.Group();
 if(ti===0){bx(g,dk,0,0,0,.08,.12,.46);bx(g,dk,0,-.01,.3,.09,.09,.3);mesh(GEO.cyl,dk,g,0,0,.6,.022,.42,.022).rotation.x=Math.PI/2;bx(g,dk,0,-.01,-.34,.07,.13,.28);bx(g,dk,0,-.1,-.06,.06,.14,.07).rotation.x=.35;bx(g,dk,0,.1,0,.03,.06,.2);bx(g,M(0xd63a32),.048,-.01,.3,.01,.04,.26);
  bx(mag,M(0x3a3a2e),0,-.08,0,.05,.17,.09).rotation.x=.2;mag.position.set(0,-.06,.1);o.grip=new V3(0,-.13,-.06);o.fore=new V3(0,-.06,.3);o.len=.8;}
 if(ti===1){bx(g,MAT.gold,0,0,0,.2,.2,.42);const rot=new THREE.Group();rot.position.z=.22;g.add(rot);for(let i=0;i<6;i++){const a=i/6*6.28;mesh(GEO.cyl,MAT.gold,rot,Math.cos(a)*.065,Math.sin(a)*.065,.3,.022,.62,.022).rotation.x=Math.PI/2;}
  mesh(new THREE.TorusGeometry(.085,.018,6,16),MAT.gold,rot,0,0,.5);bx(g,dk,0,.15,0,.04,.04,.26);bx(g,dk,0,-.02,-.26,.06,.16,.06);o.rot=rot;
  bx(mag,M(0x3d4a2a),0,0,0,.14,.16,.2);bx(mag,MAT.gold,0,.09,0,.15,.02,.21);mag.position.set(.17,-.04,0);o.grip=new V3(0,-.08,-.27);o.fore=new V3(0,.15,.04);o.len=.75;}
 if(ti===2){mesh(GEO.cyl,dk,g,0,.02,.35,.026,.8,.026).rotation.x=Math.PI/2;mesh(GEO.cyl,dk,g,0,-.04,.3,.022,.6,.022).rotation.x=Math.PI/2;bx(g,dk,0,0,-.05,.08,.12,.3);bx(g,MAT.wood,0,-.03,-.36,.07,.13,.34);
  const pump=new THREE.Group();pump.position.set(0,-.05,.32);g.add(pump);bx(pump,MAT.wood,0,0,0,.075,.075,.22);o.pump=pump;bx(mag,M(0xb3222c),0,0,0,.035,.035,.07);mag.position.set(0,-.08,-.02);o.shells=true;o.grip=new V3(0,-.11,-.16);o.fore=pump;o.len=.78;}
 if(ti===3){bx(g,dk,0,0,0,.08,.12,.42);bx(g,MAT.wood,0,-.01,.3,.09,.09,.26);mesh(GEO.cyl,dk,g,0,.01,.6,.02,.44,.02).rotation.x=Math.PI/2;bx(g,MAT.wood,0,-.02,-.34,.07,.14,.3);bx(g,MAT.wood,0,-.1,-.08,.06,.14,.07).rotation.x=.35;
  for(const s of [-1,1])mesh(GEO.cyl,dk,g,s*.03,-.04,.62,.008,.3,.008).rotation.x=Math.PI/2-.1;const m1=bx(mag,M(0x8a4a22,{roughness:.5}),0,-.06,0,.05,.13,.08);m1.rotation.x=.25;const m2=bx(mag,M(0x8a4a22,{roughness:.5}),0,-.16,.04,.05,.11,.08);m2.rotation.x=.6;mag.position.set(0,-.06,.1);
  o.grip=new V3(0,-.13,-.08);o.fore=new V3(0,-.06,.3);o.len=.82;}
 if(ti===4){const sl=M(0x3a3d42,{metalness:.55,roughness:.35});bx(g,dk,0,.01,.03,.05,.07,.25);bx(g,sl,0,.06,.04,.054,.04,.27);mesh(GEO.cyl,dk,g,0,.03,.19,.012,.06,.012).rotation.x=Math.PI/2;bx(g,M(0x2a2018),0,-.08,-.05,.046,.14,.065).rotation.x=-.25;bx(g,dk,0,-.035,.02,.012,.035,.06);bx(g,sl,0,.085,-.07,.02,.015,.02);
  bx(mag,M(0x1e1e1e),0,0,0,.036,.1,.05);mag.position.set(0,-.1,-.06);o.grip=new V3(0,-.08,-.05);o.fore=new V3(0,-.09,-.02);o.len=.24;}
 g.add(mag);o.mag=mag;const mz=new THREE.Object3D();mz.position.z=o.len;g.add(mz);o.mz=mz;g.traverse(m=>{if(m.isMesh)m.castShadow=true;});return o;}
const OUT=[{shirt:M(0xb59d6b),vest:M(0xb8302a,{roughness:.7}),pants:M(0x5c5140),boots:0x4a3222,glove:0x3a2a1e,neck:0xd63a32},
 {shirt:M(0x1d2c55),vest:M(0x23366a,{roughness:.5,metalness:.2}),pants:M(0x1a2340),boots:0x111111,glove:0x111111,neck:0xffffff,gold:true},
 {shirt:MAT.camo,vest:M(0x4e5a32),pants:MAT.camo,boots:0x2a2418,glove:0x2a2a20,neck:0x1f9a4b},
 {shirt:M(0x3a434c,{roughness:.95}),vest:M(0x2e353c,{roughness:.95}),pants:M(0x2f353b),boots:0x16181a,glove:0x22262a,neck:0x7a6a58,coat:true},
 {shirt:M(0xf4c6dc,{roughness:.7}),vest:M(0xff4fa8,{roughness:.45}),pants:M(0xc45b8c),boots:0x5a3048,glove:0xf7d0e4,neck:0xff4fa8}];
const chars=[];
function limb(par,mat,len,r){const g=new THREE.Group();par.add(g);mesh(new THREE.CapsuleGeometry(r,len,4,10),mat,g,0,-len/2,0);return g;}
function makeChar(ti){const T=TEAMS[ti],O=OUT[ti],root=new THREE.Group();bases[ti].g.add(root);const torso=new THREE.Group();root.add(torso);
 rbox(torso,O.pants,0,.02,0,.5,.24,.32,.08);bx(torso,M(0x2a2018),0,.13,0,.56,.07,.36);if(O.gold)bx(torso,MAT.gold,0,.13,.185,.1,.06,.02);
 rbox(torso,O.shirt,0,.4,0,.6,.52,.34,.14);rbox(torso,O.vest,0,.43,0,.66,.4,.4,.12);for(const x of [-.18,0,.18])rbox(torso,O.vest,x,.3,.22,.15,.13,.08,.03);
 if(ti===0)bx(torso,M(0xf2f2f2),.17,.52,.205,.08,.08,.01);
 if(O.gold){for(const s of [-1,1])rbox(torso,MAT.gold,s*.31,.62,0,.2,.07,.32,.03);bx(torso,M(0xffffff),0,.52,.205,.12,.2,.01);bx(torso,M(0xc8323a),0,.5,.212,.05,.2,.01);}
 if(ti===2){bx(torso,M(0x1f9a4b),-.33,.5,0,.06,.08,.2);bx(torso,M(0xf6d02f),-.33,.44,0,.061,.04,.2);}
 if(O.coat){const sk=mesh(new THREE.CylinderGeometry(.3,.36,.38,14,1,true),O.shirt,torso,0,-.12,0);sk.material=O.shirt.clone();sk.material.side=THREE.DoubleSide;mesh(new THREE.TorusGeometry(.2,.09,8,16),M(0x7a6a58,{roughness:1}),torso,0,.66,0).rotation.x=Math.PI/2;}
 else mesh(new THREE.TorusGeometry(.14,.05,8,14),O.neck,torso,0,.66,0).rotation.x=Math.PI/2;
 for(const s of [-1,1])mesh(GEO.sph,O.shirt,torso,s*.33,.58,0,.12);
 const LO=([[0,2,1,4],[1,0,2,4],[2,3,1,4],[3,2,1,4],[4,0,1,2]][ti])||[ti,0,1,2],W=weapon(ti),WS={[ti]:W};LO.forEach(k=>{if(!WS[k])WS[k]=weapon(k);});const gm=new THREE.Group();gm.add(W.g);torso.add(gm);
 const glove=M(O.glove),armU=[],armF=[],hands=[];for(const s of [-1,1]){armU.push(limb(torso,O.shirt,.28,.085));armF.push(limb(torso,O.shirt,.27,.075));const h=mesh(GEO.sph,glove,torso,0,0,0,.075);hands.push(h);}
 const legU=[],legF=[],boots=[];for(const s of [-1,1]){legU.push(limb(root,O.pants,.42,.1));legF.push(limb(root,O.pants,.4,.09));const b=rbox(root,O.boots,0,0,0,.17,.13,.3,.05);boots.push(b);}
 const head=headSprite('heads/'+T.key+'.png',1.25);head.position.set(0,.7,0);torso.add(head);
 const HM={};LO.forEach(k=>{const h=WS[k].mag.clone();h.visible=false;torso.add(h);HM[k]=h;});const handMag=HM[ti];
 const c={ti,wi:ti,LO,WS,HM,root,torso,gm,W,armU,armF,hands,legU,legF,boots,head,handMag,hand:new THREE.Group(),hp:1000,max:1000,bhp:500,bmax:500,dead:false,
  state:'CROUCH',st:0,tm:rand(.5,2.5),bursts:0,shots:0,cd:0,target:-1,yaw:0,cel:0,deadT:0,ctl:null,recoil:0,
  pose:{crouch:1,lean:.15,gp:new V3(-.1,.32,.2),gr:new V3(-.9,0,0),lh:null,rh:null,run:0}};
 torso.add(c.hand);chars.push(c);}
TEAMS.forEach((t,i)=>makeChar(i));
const charW=(ti,h)=>chars[ti].root.localToWorld(new V3(rand(-.2,.2),h??rand(.9,1.8),0));
const _S=new V3(),_E=new V3(),_n=new V3(),_pp=new V3();
function ik(S,T,a,b,pole,U,F,H){_n.subVectors(T,S);let d=_n.length();d=clamp(d,Math.abs(a-b)+.01,a+b-.005);_n.normalize();const ca=(a*a+d*d-b*b)/(2*a*d),sa=Math.sqrt(Math.max(0,1-ca*ca));
 _pp.copy(pole).addScaledVector(_n,-pole.dot(_n)).normalize();_E.copy(S).addScaledVector(_n,a*ca).addScaledVector(_pp,a*sa);
 U.position.copy(S);U.quaternion.setFromUnitVectors(DOWN,_S.subVectors(_E,S).normalize());F.position.copy(_E);const df=_S.subVectors(T,_E).normalize();F.quaternion.setFromUnitVectors(DOWN,df);if(H)H.position.copy(_E).addScaledVector(df,b);}
