'use strict';
// ===== etapa6.js (v15): lapidação. Loaded after fx.js. Wraps globals from world/game/kaykit/director/etapa4 like etapa4.js does. =====
// Parts: 1) GRÁFICOS (contorno das cabeças, luz de recorte por time, sombra de contato, sombras nítidas, enfeites das bases)
//        2) ARMAS novas (bazuca, lança-chamas, sniper) com modelo, animação e som próprios
//        3) PODERES novos (ARTILHARIA, ESCUDO, CHURRASCO, FOGOS) mantendo todos os atuais
(()=>{
const E6={heads:0,rim:0,props:0,weapons:0,shots:{},powers:{}};window.__E6=E6;
const std=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.75},o||{}));
function add(par,geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);m.castShadow=true;m.receiveShadow=true;par.add(m);return m;}
const FXON=!window.__FX||window.__FX.on;

// ================= 1) GRÁFICOS =================
// 1a) sharper sun shadows on desktop-class GPUs (the map now renders once per frame, see fx.js)
try{const big=renderer.capabilities.maxTextureSize>=8192&&!/Android|iPhone|iPad/i.test(navigator.userAgent);if(big&&FXON){sun.shadow.mapSize.set(4096,4096);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}}catch(e){}

// 1b) head photos get a die-cut "sticker" border (white + thin ink line): reads as a funny caricature instead of a pasted photo,
//     and separates the face from busy backgrounds. Face size on screen is unchanged (scale + anchor compensated).
const PADK=.05;
function stickerize(c){const sp=c.head,tx=sp.material.map,im=tx&&tx.image;if(!im||!im.width||sp.userData.stk)return false;sp.userData.stk=1;
 const W=im.width,H=im.height,p=Math.round(H*PADK),C=document.createElement('canvas');C.width=W+2*p;C.height=H+2*p;const g=C.getContext('2d');
 const S=document.createElement('canvas');S.width=C.width;S.height=C.height;const sg=S.getContext('2d');sg.drawImage(im,p,p);sg.globalCompositeOperation='source-in';sg.fillStyle='#ffffff';sg.fillRect(0,0,S.width,S.height);
 const K=document.createElement('canvas');K.width=C.width;K.height=C.height;const kg=K.getContext('2d');kg.drawImage(im,p,p);kg.globalCompositeOperation='source-in';kg.fillStyle='#16120c';kg.fillRect(0,0,K.width,K.height);
 const r1=Math.max(3,Math.round(p*.62)),r2=r1+Math.max(2,Math.round(p*.28));
 for(let a=0;a<24;a++){const s=Math.sin(a/24*6.283),co=Math.cos(a/24*6.283);g.drawImage(K,co*r2,s*r2);}
 for(let a=0;a<24;a++){const s=Math.sin(a/24*6.283),co=Math.cos(a/24*6.283);g.drawImage(S,co*r1,s*r1);}
 g.drawImage(im,p,p);
 const nt=new THREE.CanvasTexture(C);nt.colorSpace=THREE.SRGBColorSpace;nt.anisotropy=tx.anisotropy;nt.generateMipmaps=true;nt.minFilter=THREE.LinearMipmapLinearFilter;
 sp.material.map=nt;sp.material.alphaTest=.08;sp.material.needsUpdate=true;sp.userData.pad=(H+2*p)/H;sp.center.set(.5,(.06*H+p)/(H+2*p));tx.dispose();E6.heads++;return true;}
const headIv=setInterval(()=>{let n=0;for(const c of chars){if(c.head.userData.stk)n++;else if(stickerize(c))n++;}if(n===chars.length)clearInterval(headIv);},400);
setTimeout(()=>clearInterval(headIv),30000);

// 1c) team-colored rim light on the soldiers: each leader pops out of the mud and you can tell teams apart at a glance
function rimify(mat,col,k){if(!mat||mat.userData.rim||!mat.isMeshStandardMaterial)return;mat.userData.rim=1;const U={uRimC:{value:new THREE.Color(col)},uRimK:{value:k}};mat.userData.rimU=U;
 const prev=mat.onBeforeCompile;mat.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);Object.assign(sh.uniforms,U);
  sh.fragmentShader='uniform vec3 uRimC;uniform float uRimK;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float rimF=1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0);totalEmissiveRadiance+=uRimC*uRimK*pow(rimF,2.6);}');};
 mat.customProgramCacheKey=()=>'rim6';mat.needsUpdate=true;E6.rim++;}
function rimChars(){for(const c of chars){const col=new THREE.Color(TEAMS[c.ti].color).lerp(new THREE.Color(0xffffff),.25);
  if(c.kk)c.kk.model.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>rimify(m,col,.55));});}}
const rimIv=setInterval(()=>{if(window.__KK&&__KK.ready){rimChars();clearInterval(rimIv);}},500);setTimeout(()=>clearInterval(rimIv),30000);
// rim strength follows the light: stronger at night so leaders stay readable, softer at noon
setInterval(()=>{const n=Sky.night||0,k=.42+n*.5;for(const c of chars)if(c.kk)c.kk.model.traverse(o=>{if(o.isMesh&&o.material.userData&&o.material.userData.rimU)o.material.userData.rimU.uRimK.value=c.dead?0:k;});},700);

// 1d) soft contact shadow under every leader (grounds them on the mud, even inside a shadowed trench)
const blobTex=(()=>{const C=document.createElement('canvas');C.width=C.height=128;const g=C.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,62);gr.addColorStop(0,'rgba(0,0,0,.62)');gr.addColorStop(.55,'rgba(0,0,0,.32)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(C);return t;})();
const blobM=new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,toneMapped:false});blobM.userData.keep=true;
const blobG=new THREE.PlaneGeometry(1.1,1.1);blobG.rotateX(-Math.PI/2);blobG.userData.keep=true;
for(const c of chars){const b=new THREE.Mesh(blobG,blobM);b.renderOrder=1;b.castShadow=false;b.receiveShadow=false;bases[c.ti].g.add(b);c.blob=b;}
function updBlobs(){for(const c of chars){const b=c.blob;if(!b)continue;const p=c.root.position,s=bases[c.ti].coverSpots[c.spot|0],gy=s&&c.state!=='MOVE'&&c.state!=='EVADE'?s.y:(p.y<.6?0:p.y);
 b.position.set(p.x,gy+.025,p.z);const h=Math.max(0,p.y-gy),k=clamp(1-h*.8,.35,1);b.scale.setScalar((c.dead?1.5:1)*(1.15-k*.15));b.material.opacity=1;b.visible=!c.elim;}}

// 1e) themed set dressing behind each trench (old wish list: Lula churrasco, Bolso pescaria, Toguro academia/energético, Xandão academia, Virgínia ring light)
//     placed low, between the trench and the bleachers, outside every cover spot and camera no-fly box
const MATX={grill:std(0x2b2b2b,{metalness:.6,roughness:.45}),coal:std(0x1a1a1a,{emissive:0xff5a1a,emissiveIntensity:1.4}),meat:std(0xb8473a,{roughness:.55}),fat:std(0xf1dcc0,{roughness:.6}),
 can:std(0xd8d8d8,{metalness:.8,roughness:.3}),beer:std(0xf2c14e,{metalness:.7,roughness:.35}),cooler:std(0x2e6fd6,{roughness:.5}),coolerW:std(0xf2f2f2,{roughness:.5}),rod:std(0x3a2a1a,{roughness:.5}),fish:std(0x9fb0b8,{metalness:.5,roughness:.35}),
 iron:std(0x22252a,{metalness:.7,roughness:.35}),plate:std(0x111214,{metalness:.4,roughness:.5}),energy:std(0x111111,{metalness:.6,roughness:.3,emissive:0x7cff3a,emissiveIntensity:.25}),pink:std(0xff4fa8,{roughness:.4}),ring:std(0xffffff,{emissive:0xfff2f8,emissiveIntensity:1.6}),gold:std(0xf2c14e,{metalness:.85,roughness:.28}),
 bench:std(0x3a3d42,{roughness:.6}),pad:std(0x8c1b1b,{roughness:.7}),cape:std(0xc8323a,{roughness:.8,side:THREE.DoubleSide}),green:std(0x1f9a4b,{roughness:.6}),yellow:std(0xf6d02f,{roughness:.6}),camoG:std(0x4e5a32,{roughness:.8})};
Object.values(MATX).forEach(m=>m.userData.keep=true);
const G6={cyl:new THREE.CylinderGeometry(1,1,1,16),box:new THREE.BoxGeometry(1,1,1),sph:new THREE.SphereGeometry(1,16,12),tor:new THREE.TorusGeometry(1,.08,10,36)};Object.values(G6).forEach(g=>g.userData.keep=true);
const P6=(par,geo,mat,x,y,z,sx,sy,sz)=>{const m=add(par,geo,mat,x,y,z);m.scale.set(sx,sy??sx,sz??sx);return m;};
function dressing(ti){const B=bases[ti],key=TEAMS[ti].key,side=ti%2?-1:1,g=new THREE.Group();g.position.set(side*3.7,0,-4.15);g.rotation.y=-side*.35;B.g.add(g);E6.props++;
 if(key==='lula'){// churrasqueira com picanha + cooler de cerveja
  for(const [x,z] of [[-.35,-.2],[.35,-.2],[-.35,.2],[.35,.2]])P6(g,G6.cyl,MATX.grill,x,.35,z,.025,.7,.025);P6(g,G6.box,MATX.grill,0,.74,0,.9,.12,.5);P6(g,G6.box,MATX.coal,0,.79,0,.8,.03,.42);
  for(let i=0;i<5;i++)P6(g,G6.cyl,MATX.grill,0,.83,-.2+i*.1,.008,.86,.008).rotation.z=Math.PI/2;
  for(let i=0;i<3;i++){const m=new THREE.Group();m.position.set(-.25+i*.25,.86,0);g.add(m);P6(m,G6.sph,MATX.meat,0,0,0,.11,.06,.16);P6(m,G6.sph,MATX.fat,0,.035,0,.1,.03,.15);}
  P6(g,G6.box,MATX.cooler,.95,.22,.1,.5,.44,.36);P6(g,G6.box,MATX.coolerW,.95,.46,.1,.52,.06,.38);for(let i=0;i<3;i++)P6(g,G6.cyl,MATX.beer,.82+i*.12,.56,.0,.035,.13,.035);
  g.userData.smoke={p:new V3(0,1,0),col:0x9a948a};}
 else if(key==='bolsonaro'){// pescaria + caixa militar: vara, isopor, peixe pendurado
  P6(g,G6.box,MATX.coolerW,0,.22,0,.56,.44,.38);P6(g,G6.box,MATX.green,0,.46,0,.58,.06,.4);const r=P6(g,G6.cyl,MATX.rod,.55,.9,.1,.018,1.9,.018);r.rotation.z=-.55;
  const line=P6(g,G6.cyl,MATX.coolerW,1.18,.95,.1,.004,.6,.004);line.castShadow=false;const fish=new THREE.Group();fish.position.set(1.18,.6,.1);g.add(fish);P6(fish,G6.sph,MATX.fish,0,0,0,.07,.16,.04);P6(fish,G6.box,MATX.fish,0,-.18,0,.1,.06,.01).rotation.z=.785;g.userData.swing=fish;
  P6(g,G6.box,MATX.camoG,-.75,.16,.05,.6,.32,.38);P6(g,G6.box,MATX.yellow,-.75,.33,.24,.3,.04,.005);}
 else if(key==='toguro'){// academia da Mansão Maromba: supino com anilhas + latas de energético
  P6(g,G6.box,MATX.bench,0,.32,0,.32,.08,1.1);P6(g,G6.box,MATX.pad,0,.38,0,.3,.06,1.05);for(const z of [-.45,.45])P6(g,G6.box,MATX.iron,0,.16,z,.3,.32,.06);
  for(const x of [-.38,.38])P6(g,G6.cyl,MATX.iron,x,.55,-.4,.03,1.1,.03);const bar=new THREE.Group();bar.position.set(0,1.05,-.4);g.add(bar);P6(bar,G6.cyl,MATX.can,0,0,0,.025,1.7,.025).rotation.z=Math.PI/2;
  for(const s of [-1,1])for(let k=0;k<3;k++)P6(bar,G6.cyl,MATX.plate,s*(.62+k*.07),0,0,.26-k*.04,.06,.26-k*.04).rotation.z=Math.PI/2;g.userData.lift=bar;
  for(let i=0;i<4;i++)P6(g,G6.cyl,MATX.energy,.65+(i%2)*.14,.1,.3+(i>>1)*.14,.05,.2,.05);
  for(const s of [-1,1]){const d=new THREE.Group();d.position.set(-.8,.07,s*.25);g.add(d);P6(d,G6.cyl,MATX.iron,0,0,0,.025,.32,.025).rotation.x=Math.PI/2;for(const z of [-.14,.14])P6(d,G6.cyl,MATX.plate,0,0,z,.09,.06,.09).rotation.x=Math.PI/2;}}
 else if(key==='xandao'){// academia do herói: anilhas, halteres e a capa pendurada
  for(const s of [-1,1]){const d=new THREE.Group();d.position.set(s*.35,.08,0);d.rotation.y=s*.4;g.add(d);P6(d,G6.cyl,MATX.iron,0,0,0,.03,.4,.03).rotation.z=Math.PI/2;for(const x of [-.18,.18])P6(d,G6.cyl,MATX.plate,x,0,0,.12,.07,.12).rotation.z=Math.PI/2;}
  for(let k=0;k<4;k++)P6(g,G6.cyl,MATX.plate,-.9,.03+k*.06,.1,.3-k*.03,.05,.3-k*.03);
  P6(g,G6.cyl,MATX.iron,.95,.8,0,.03,1.6,.03);P6(g,G6.cyl,MATX.iron,.95,1.58,.25,.025,.5,.025).rotation.x=Math.PI/2;const cp=P6(g,new THREE.PlaneGeometry(.55,.85,4,6),MATX.cape,.95,1.15,.45,1,1,1);cp.rotation.y=Math.PI/2;g.userData.cape=cp;}
 else if(key==='virginia'){// ring light de influencer + maleta rosa
  P6(g,G6.cyl,MATX.iron,0,.7,0,.02,1.4,.02);const rl=P6(g,G6.tor,MATX.ring,0,1.55,0,.38,.38,.38);rl.castShadow=false;for(let i=0;i<3;i++){const a=i*2.094;P6(g,G6.cyl,MATX.iron,Math.sin(a)*.22,.08,Math.cos(a)*.22,.015,.5,.015).rotation.set(Math.cos(a)*.6,0,-Math.sin(a)*.6);}
  P6(g,G6.box,MATX.pink,.75,.18,.1,.5,.36,.3);P6(g,G6.box,MATX.gold,.75,.38,.1,.18,.03,.06);}
 else if(key==='trump'){P6(g,G6.box,MATX.gold,0,.25,0,.6,.5,.4);P6(g,G6.box,MATX.cooler,.75,.2,.1,.4,.4,.4);}
 else if(key==='putin'){P6(g,G6.cyl,MATX.coolerW,0,.3,0,.15,.6,.15);P6(g,G6.box,MATX.camoG,.6,.2,.1,.5,.4,.4);}
 g.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});return g;}
const DRESS=bases.map((b,i)=>{try{return dressing(i);}catch(e){console.warn('dress',e);return null;}});
let dT=0;function updDressing(dt,time){dT-=dt;for(const g of DRESS){if(!g)continue;const u=g.userData;if(u.swing)u.swing.rotation.z=Math.sin(time*2.1)*.25;if(u.cape){const p=u.cape.geometry.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setZ(i,Math.sin(time*3+y*4)*.04*(.42-y));}p.needsUpdate=true;}
  if(u.lift)u.lift.position.y=1.05+Math.max(0,Math.sin(time*1.6))*.18;}
 if(dT<=0){dT=.45;for(const g of DRESS){if(g&&g.userData.smoke){const p=g.localToWorld(g.userData.smoke.p.clone());sprite({pos:p,tex:FX.smoke,color:g.userData.smoke.col,size:rand(.35,.6),life:2.2,vel:new V3(rand(-.1,.1),rand(.5,.8),rand(-.1,.1)),grow:3,op:.4});}}}}

// 1f) hats sit ON the head: smaller cap, raised to the hairline, and the badge is printed on the curved cap front
//     (the old flat badge plate stuck out of the cap and the cap swallowed the forehead of the photo)
function rebadge(h){let plate=null;h.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.type==='PlaneGeometry'&&o.material&&o.material.map)plate=o;});if(!plate)return false;
 const tex=plate.material.map,crown=h.children.find(o=>o.isMesh&&o.geometry&&o.geometry.type==='SphereGeometry'&&o.geometry.parameters.radius>.3);if(!crown)return false;
 const r=crown.geometry.parameters.radius*1.012,geo=new THREE.SphereGeometry(r,24,10,Math.PI/2-.62,1.24,.5,.98);
 const m=new THREE.MeshStandardMaterial({map:tex,roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,emissive:plate.material.emissive||new THREE.Color(0),emissiveMap:plate.material.emissiveMap||null,emissiveIntensity:plate.material.emissiveIntensity||1});
 const d=new THREE.Mesh(geo,m);d.position.copy(crown.position);d.scale.copy(crown.scale);d.castShadow=false;d.frustumCulled=false;h.add(d);plate.parent.remove(plate);plate.geometry.dispose();return true;}
const HATK={lula:{s:1.02,dy:.07,dz:-.05},trump:{s:1.02,dy:.07,dz:-.05},xandao:{s:1.02,dy:.07,dz:-.05},toguro:{s:1.02,dy:.07,dz:-.05},virginia:{s:.9,dy:.05,dz:-.05},bolsonaro:{s:1.06,dy:.06,dz:-.04},putin:{s:1.06,dy:.06,dz:-.04}};
const hatIv=setInterval(()=>{let n=0;for(const c of chars){if(!c.hat)continue;if(!c.hat.userData.e6){c.hat.userData.e6=1;rebadge(c.hat);const k=HATK[TEAMS[c.ti].key]||{s:1};c.hat.scale.setScalar(k.s);}n++;}if(n===chars.length)clearInterval(hatIv);},300);setTimeout(()=>clearInterval(hatIv),30000);

// 1g) bodies with personality (bones scaled once; the animation only resets rotation/position) + an item in the LEFT hand (right hand keeps the gun)
const BODY={lula:{chest:[1.14,1.0,1.22],hips:[1.1,1,1.12]},bolsonaro:{chest:[1.2,1.0,1.28],hips:[1.14,1,1.16]},toguro:{chest:[1.22,1.0,1.26],hips:[1.12,1,1.14]},
 xandao:{chest:[1.3,1.06,1.12],ua:[1.35,1.15,1.35],la:[1.22,1.05,1.22]},virginia:{chest:[.92,1,.94],hips:[.94,1,.96]}};
function picanha(){const g=new THREE.Group();P6(g,G6.cyl,std(0x9a9a9a,{metalness:.8,roughness:.3}),0,.18,0,.012,.62,.012);const m=new THREE.Group();m.position.y=.36;g.add(m);
 const meat=P6(m,G6.sph,MATX.meat,0,0,0,.12,.09,.17);meat.rotation.x=.3;const fat=P6(m,G6.sph,MATX.fat,0,.055,.02,.11,.035,.15);fat.rotation.x=.3;
 for(let i=0;i<3;i++)P6(m,G6.box,std(0x4a1c12,{roughness:.8}),0,.075,-.08+i*.08,.2,.012,.018).rotation.y=.5;return g;}
function fishHand(){const g=new THREE.Group();const f=new THREE.Group();f.position.y=.08;g.add(f);P6(f,G6.sph,MATX.fish,0,-.16,0,.075,.2,.045);const t=P6(f,G6.box,MATX.fish,0,-.4,0,.14,.08,.012);t.rotation.z=.785;P6(f,G6.sph,std(0x111111),.04,-.02,.035,.014);return g;}
function canHand(){const g=new THREE.Group();P6(g,G6.cyl,MATX.energy,0,.08,0,.045,.17,.045);P6(g,G6.cyl,MATX.can,0,.17,0,.04,.012,.04);P6(g,G6.box,std(0x7cff3a,{emissive:0x7cff3a,emissiveIntensity:.6}),0,.09,.046,.05,.08,.002);return g;}
function phoneHand(){const g=new THREE.Group();P6(g,G6.box,std(0xffd6ec,{roughness:.3}),0,.08,0,.08,.15,.012);P6(g,G6.box,std(0x111111,{emissive:0x3a2a40,emissiveIntensity:.8}),0,.08,.007,.068,.13,.002);return g;}
const LEFT={lula:picanha,bolsonaro:fishHand,toguro:canHand,virginia:phoneHand};
function bodyUp(c){const K=c.kk,key=TEAMS[c.ti].key;if(!K||K.e6)return;K.e6=1;const B=BODY[key];
 if(B){const sc=(b,v)=>{if(b&&v)b.scale.set(v[0],v[1],v[2]);};sc(K.chest,B.chest);sc(K.hips,B.hips);const ua=['upperarml','upperarmr'].map(n=>K.model.getObjectByName(n)),la=['lowerarml','lowerarmr'].map(n=>K.model.getObjectByName(n));
  if(B.ua)ua.forEach(b=>sc(b,B.ua));if(B.la)la.forEach(b=>sc(b,B.la));}
 if(LEFT[key]){const it=LEFT[key]();it.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});c.torso.add(it);c.leftItem=it;}
 if(key==='lula'){const sc=new THREE.Group();const tor=P6(sc,new THREE.TorusGeometry(.19,.06,8,20),std(0xd8231f,{roughness:.85}),0,0,0,1,1,1);tor.rotation.x=Math.PI/2;tor.scale.set(1.05,1,.9);
  const knot=P6(sc,G6.sph,std(0xd8231f,{roughness:.85}),0,-.03,.2,.07,.06,.05);const tail=P6(sc,G6.box,std(0xb81d18,{roughness:.85}),.03,-.16,.22,.08,.2,.02);tail.rotation.z=.25;c.torso.add(sc);c.scarf=sc;}
 if(key==='xandao'){const cp=new THREE.Mesh(new THREE.PlaneGeometry(.62,1.0,4,8),std(0xc8323a,{roughness:.8,side:THREE.DoubleSide}));cp.castShadow=true;c.torso.add(cp);c.cape=cp;}
 E6.bodies=(E6.bodies||0)+1;}
const bodyIv=setInterval(()=>{if(window.__KK&&__KK.ready){chars.forEach(bodyUp);clearInterval(bodyIv);}},500);setTimeout(()=>clearInterval(bodyIv),30000);
const _q=new THREE.Quaternion();
function updBodies(time){for(const c of chars){const hp=c.head.position,show=!c.dead||c.downed;
 if(c.leftItem){const h=c.hands&&c.hands[1];c.leftItem.visible=!!c.kk&&!c.dead&&c.state!=='RELOAD'&&c.ctl!=='throw';if(h)c.leftItem.position.copy(h.position).add(new V3(0,-.02,.02));c.leftItem.rotation.set(-.35,0,.25);}
 if(c.scarf){c.scarf.visible=!!c.kk;c.scarf.position.set(hp.x,hp.y-.13,hp.z-.04);}
 if(c.cape){c.cape.visible=!!c.kk&&!c.dead;c.cape.position.set(hp.x,hp.y-.55,hp.z-.32);const p=c.cape.geometry.attributes.position,run=c.state==='MOVE'?1:0;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setZ(i,-(.5-y)*(.15+run*.35)+Math.sin(time*5+y*5)*.035*(.5-y));}p.needsUpdate=true;}
 if(c.hat&&c.hat.userData.e6){const k=HATK[TEAMS[c.ti].key];if(k){c.hat.position.y+=k.dy;c.hat.position.z+=k.dz;}}}}

// 1h) Lula's base: boteco corner (red plastic table + chairs) and festa-junina bandeirinhas across the back of the trench
function boteco(){const B=bases[TEAMS.findIndex(t=>t.key==='lula')];if(!B)return;const g=new THREE.Group();g.position.set(3.2,0,-2.9);g.rotation.y=-.5;B.g.add(g);const red=std(0xd8231f,{roughness:.45});
 P6(g,G6.cyl,red,0,.68,0,.38,.03,.38);P6(g,G6.cyl,red,0,.34,0,.03,.68,.03);P6(g,G6.cyl,red,0,.02,0,.22,.03,.22);
 for(let i=0;i<3;i++)P6(g,G6.cyl,MATX.beer,-.12+i*.12,.8,.05*(i%2),.03,.2,.03);
 for(const [x,z,ry] of [[-.62,.1,1.4],[.6,-.2,-1.6]]){const ch=new THREE.Group();ch.position.set(x,0,z);ch.rotation.y=ry;g.add(ch);P6(ch,G6.box,red,0,.42,0,.42,.04,.4);P6(ch,G6.box,red,0,.66,-.2,.42,.48,.04).rotation.x=-.12;
  for(const [a,b] of [[-.18,-.17],[.18,-.17],[-.18,.17],[.18,.17]])P6(ch,G6.cyl,red,a,.21,b,.022,.42,.022);}
 const L=new THREE.Group();L.position.set(0,0,-3.25);B.g.add(L);const pts=[];for(let i=0;i<=24;i++){const t=i/24,x=-3.6+t*7.2;pts.push(new V3(x,2.55-Math.sin(t*Math.PI)*.35,0));}
 const line=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.008,4,false),std(0x222222));L.add(line);
 const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-.11,0,0,.11,0,0,0,-.24,0],3));tri.computeVertexNormals();
 const fm=[std(0xd8231f,{side:THREE.DoubleSide,roughness:.8}),std(0xffffff,{side:THREE.DoubleSide,roughness:.8}),std(0xf6d02f,{side:THREE.DoubleSide,roughness:.8})];L.userData.f=[];
 for(let i=1;i<24;i++){const f=new THREE.Mesh(tri,fm[i%3]);f.position.copy(pts[i]);f.castShadow=true;L.add(f);L.userData.f.push(f);}for(const x of [-3.6,3.6])P6(L,G6.cyl,MATX.rod,x,1.3,0,.035,2.6,.035);
 B.bunting=L;E6.props+=2;}
try{boteco();}catch(e){console.warn('boteco',e);}

// per-frame hook (runs after the game update, before render)
// v15 render overhaul hooks (visual.js): sky presets, macro material variation on everything built so far, per-frame sky/flood update
try{if(window.__VX){__VX.lightTune();__VX.upgradeAll();}}catch(e){console.warn('vx',e);}
const _uw=updWorld;updWorld=function(dt){_uw(dt);try{const tm=__G.time;if(window.__VX)__VX.tick(dt,tm,Sky.night||0);updBlobs();updDressing(dt,tm);updBodies(tm);for(const b of bases)if(b.bunting)b.bunting.userData.f.forEach((f,i)=>f.rotation.x=Math.sin(tm*3+i*.7)*.25);}catch(e){console.warn(e);}};
// head sprite size compensation for the sticker border (runs after etapa4's hat follow, so hats keep their place)
const _rg=rig;rig=function(c,dt,time){const r=_rg(c,dt,time),u=c.head.userData,k=u.pad;if(k){if(c.kk)c.head.scale.multiplyScalar(k);else if(!u.padOnce){u.padOnce=1;c.head.scale.multiplyScalar(k);}}return r;};
window.__E6.ready=true;
})();
