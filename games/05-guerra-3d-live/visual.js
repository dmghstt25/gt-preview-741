'use strict';
// ===== visual.js (v15): render overhaul. Loaded after kaykit.js and before director.js (it wraps addFan before the crowd is built).
// Stylized "toy war" look: warm key light + cool sky fill, painted sky with moving clouds, living ground, lush trees + grass tufts,
// stadium bleachers with chairs, roof and floodlights, chibi fans holding their profile-picture signs, softer materials everywhere. =====
(()=>{
const VX={};window.__VX=VX;
const std=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.7},o||{}));
const keep=o=>{o.userData.keep=true;return o;};
const G6c=keep(new THREE.CylinderGeometry(1,1,1,10)),G6b=keep(new THREE.BoxGeometry(1,1,1));

// ---------- 1) shared GLSL: value noise / fbm in world space ----------
const NOISE='float e6h(vec3 p){p=fract(p*.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n'+
 'float e6n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(e6h(i),e6h(i+vec3(1,0,0)),f.x),mix(e6h(i+vec3(0,1,0)),e6h(i+vec3(1,1,0)),f.x),f.y),mix(mix(e6h(i+vec3(0,0,1)),e6h(i+vec3(1,0,1)),f.x),mix(e6h(i+vec3(0,1,1)),e6h(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+
 'float e6f(vec3 p){float a=.5,s=0.0;for(int i=0;i<4;i++){s+=a*e6n(p);p*=2.03;a*=.5;}return s;}\n';
const WPOS_V=['#include <project_vertex>','#include <project_vertex>\nvec4 e6wp=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ne6wp=instanceMatrix*e6wp;\n#endif\ne6W=(modelMatrix*e6wp).xyz;'];

// ---------- 2) every lit material: large-scale colour variation + grime where things meet the ground ----------
// (fx.js already adds fine grain; this adds the big, slow variation that kills the "flat painted box" look)
function macro(m,k){if(!m||!m.isMeshStandardMaterial||m.userData.vx)return;m.userData.vx=1;const prev=m.onBeforeCompile;
 m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);sh.vertexShader='varying vec3 e6W;\n'+sh.vertexShader.replace(WPOS_V[0],WPOS_V[1]);
  sh.fragmentShader='varying vec3 e6W;\n'+NOISE+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float mv=e6f(e6W*.18);float g=smoothstep(.0,.55,e6W.y);diffuseColor.rgb*=mix(.62,1.0,g)*(.84+mv*.32*'+(k||1).toFixed(2)+');}');};
 const ck=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;m.customProgramCacheKey=()=>(ck?ck():'')+'vx';m.needsUpdate=true;}
VX.macro=macro;

// ---------- 3) the ground: mud with wet dark patches, dry cracked dirt, tyre-trampled tracks; the field with hue-varied grass ----------
function groundShader(m,kind){if(!m||m.userData.vxg)return;m.userData.vxg=1;m.userData.vx=1;const prev=m.onBeforeCompile;
 m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);sh.vertexShader='varying vec3 e6W;\n'+sh.vertexShader.replace(WPOS_V[0],WPOS_V[1]);
  sh.fragmentShader='varying vec3 e6W;\n'+NOISE+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(kind==='mud'?
   '{vec3 P=e6W*vec3(1,0,1);float big=e6f(P*.07),mid=e6f(P*.31+3.1),fine=e6n(P*2.7);float r=length(e6W.xz);'+
   'vec3 dry=vec3(.36,.26,.17),wet=vec3(.13,.095,.07),moss=vec3(.22,.25,.11),clay=vec3(.42,.24,.14);'+
   'float wetK=smoothstep(.52,.68,big+mid*.25);float mossK=smoothstep(.6,.78,mid)*(1.0-wetK)*smoothstep(8.0,20.0,r);float clayK=smoothstep(.62,.8,e6f(P*.12+7.0))*(1.0-wetK);'+
   'vec3 c=mix(dry,wet,wetK);c=mix(c,moss,mossK*.75);c=mix(c,clay,clayK*.6);c*=.82+fine*.3;diffuseColor.rgb=mix(diffuseColor.rgb,c,.8);e6wet=wetK;}'
   :
   '{vec3 P=e6W*vec3(1,0,1);float big=e6f(P*.045),mid=e6f(P*.21+5.0),fine=e6n(P*3.1);'+
   'vec3 g1=vec3(.30,.48,.16),g2=vec3(.47,.55,.20),g3=vec3(.22,.36,.14),dryG=vec3(.60,.55,.30);'+
   'vec3 c=mix(g1,g2,smoothstep(.35,.7,big));c=mix(c,g3,smoothstep(.55,.75,mid)*.8);c=mix(c,dryG,smoothstep(.66,.85,e6f(P*.09+11.0))*.55);c*=.85+fine*.3;diffuseColor.rgb=mix(diffuseColor.rgb,c*.9,.85);}'));
  if(kind==='mud'){sh.fragmentShader=sh.fragmentShader.replace('void main() {','float e6wet=0.0;\nvoid main() {').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.22,e6wet*.85);');}};
 const ck=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;m.customProgramCacheKey=()=>(ck?ck():'')+'vxg'+kind;m.needsUpdate=true;}
groundShader(MAT.mud,'mud');groundShader(MAT.field,'field');scene.traverse(o=>{if(o.isMesh&&o.material&&o.material!==MAT.mud&&o.material.map===MAT.mud.map&&o.material.isMeshStandardMaterial)groundShader(o.material,'mud');});

// ---------- 4) painted sky: deep gradient, sun glow, two layers of drifting fbm clouds lit by the sun, horizon haze ----------
skyU.uTime={value:0};skyU.cloudCol={value:new THREE.Color(0xffffff)};skyU.cloudShade={value:new THREE.Color(0x8a96b0)};skyU.cover={value:.48};
skyMat.fragmentShader=NOISE+'uniform vec3 top,hor,bot,sunDir,sunCol,cloudCol,cloudShade;uniform float uTime,cover;varying vec3 vP;\n'+
 'void main(){vec3 d=normalize(vP);float h=d.y;vec3 c=h>0.?mix(hor,top,pow(clamp(h,0.,1.),.5)):mix(hor,bot,clamp(-h*4.,0.,1.));'+
 'float s=max(dot(d,sunDir),0.);c+=sunCol*(pow(s,900.)*4.+pow(s,24.)*.45+pow(s,4.)*.12);c=mix(c,hor*1.08,exp(-abs(h)*10.)*.45);'+
 'if(h>0.){vec2 uv=d.xz/(h+.12);float t=uTime*.004;float n=e6f(vec3(uv*1.3+vec2(t,t*.4),t*2.));float n2=e6f(vec3(uv*3.1-vec2(t*1.6,0.),5.));'+
 'float cl=smoothstep(cover,cover+.22,n*.75+n2*.35);float lit=clamp(dot(normalize(vec3(uv,1.)),sunDir)*.5+.6,0.,1.);'+
 'vec3 ccol=mix(cloudShade,cloudCol,smoothstep(.2,.9,n2*.8+lit*.4));ccol+=sunCol*pow(s,6.)*.35;cl*=smoothstep(0.,.18,h);c=mix(c,ccol,cl*.92);}'+
 'gl_FragColor=vec4(c,1.);}';
skyMat.needsUpdate=true;
// the old flat cloud cards fight the new painted clouds: fade them out
try{for(const c of clouds){c.g.visible=false;}}catch(e){}

// ---------- 5) light: warmer, lower sun with real direction; cooler sky fill; colours of the presets (applied in director's sky cycle) ----------
VX.lightTune=()=>{try{const P=PRE;Object.assign(P.dia,{top:0x2a78e0,hor:0xa6d0f2,sun:0xffe2b0,si:3.9,sy:21,hs:0xcfe6ff,hg:0x7a6448,hi:1.0,fog:0xb8d2ea,fd:.0046,ex:1.04,cl:0xffffff});
 Object.assign(P.tarde,{top:0x3a4a8a,hor:0xffa060,sun:0xff9448,si:3.0,sy:9,hs:0xffd0a8,hg:0x5a4034,hi:.85,fog:0xe0a078,fd:.0095,ex:1.05});
 Object.assign(P.noite,{top:0x081228,hor:0x30406a,sun:0xb0c4ff,si:1.0,hs:0x6a80c0,hg:0x2c2838,hi:1.0,fog:0x1a2440,fd:.0075,ex:1.3});}catch(e){}};
rim.intensity=1.1;rim.color.setHex(0xb8d4ff);
const bounce=new THREE.DirectionalLight(0xffc89a,.45);bounce.position.set(-10,-2,8);scene.add(bounce);// warm ground bounce on the undersides

// ---------- 6) trees: add round deciduous trees (several greens + a few autumn ones) and grass tufts over the battlefield ----------
function blobTree(seed){const parts=[],R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};const tr=new THREE.CylinderGeometry(.14,.26,2.6,7);tr.translate(0,1.3,0);parts.push({g:tr,col:new THREE.Color(0x5c4330)});
 const hue=R()<.18?.08+R()*.05:.24+R()*.08,n=4+((R()*3)|0);for(let i=0;i<n;i++){const r=.9+R()*.7,g=new THREE.IcosahedronGeometry(r,2),p=g.attributes.position,cl=new Float32Array(p.count*3);
  for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),j=1+hj(x+seed%7,y,z)*.12;p.setXYZ(k,x*j,y*j*.85,z*j);const sh=.55+.6*clamp((y/r+1)/2,0,1);const c=new THREE.Color().setHSL(hue,.55,.27);cl.set([c.r*sh,c.g*sh,c.b*sh],k*3);}
  g.setAttribute('color',new THREE.BufferAttribute(cl,3));smoothSeams(g);const a=i/n*6.28;g.translate(Math.cos(a)*(i?1:0)*.9,3.0+R()*1.4+(i?0:.8),Math.sin(a)*(i?1:0)*.9);parts.push({g});}
 return mergeGeos(parts);}
const leafM=keep(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,map:TexGen.leaves().map}));
const btrees=[11,23,37,59].map(blobTree),tm=new THREE.Matrix4(),tq=new THREE.Quaternion(),ts=new V3(),tp=new V3();
btrees.forEach((geo,gi)=>{const N=22,im=new THREE.InstancedMesh(geo,leafM,N);let n=0;for(let i=0;i<N*3&&n<N;i++){const a=Math.random()*6.283,r=31+Math.random()*30;if(Math.abs(Math.sin(a*2.5))<.12)continue;
  tp.set(Math.cos(a)*r,0,Math.sin(a)*r);tq.setFromAxisAngle(new V3(0,1,0),Math.random()*6.28);const s=.8+Math.random()*.7;ts.set(s,s*(.9+Math.random()*.3),s);tm.compose(tp,tq,ts);im.setMatrixAt(n++,tm);}
 im.count=n;im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);});
// grass tufts: thousands of tiny instanced blade clusters on the berm and the edge of no-man's-land (avoid the trench areas)
{const blade=new THREE.BufferGeometry(),P=[],C=[];for(let i=0;i<7;i++){const a=i/7*6.283+Math.random(),r=.06+Math.random()*.08,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.22+Math.random()*.28,lx=Math.cos(a+1.6)*.035,lz=Math.sin(a+1.6)*.035,tx=x*2.4,tz=z*2.4;
  P.push(x-lx,0,z-lz,x+lx,0,z+lz,tx,h,tz);const c0=new THREE.Color().setHSL(.24+Math.random()*.06,.55,.2),c1=new THREE.Color().setHSL(.2+Math.random()*.05,.6,.5);C.push(c0.r,c0.g,c0.b,c0.r,c0.g,c0.b,c1.r,c1.g,c1.b);}
 blade.setAttribute('position',new THREE.Float32BufferAttribute(P,3));blade.setAttribute('color',new THREE.Float32BufferAttribute(C,3));blade.computeVertexNormals();
 const gm=keep(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9}));const N=2600,im=new THREE.InstancedMesh(blade,gm,N);let n=0;
 for(let i=0;i<N*4&&n<N;i++){const a=Math.random()*6.283,r=Math.pow(Math.random(),.6)*44;let ok=r>27;if(!ok&&r>4&&r<13)ok=Math.random()<.35;if(!ok)continue;
  let nearBase=false;for(const b of bases){const l=b.g.worldToLocal(new V3(Math.cos(a)*r,0,Math.sin(a)*r));if(Math.abs(l.x)<7&&l.z>-7&&l.z<6.5){nearBase=true;break;}}if(nearBase)continue;
  tp.set(Math.cos(a)*r,0,Math.sin(a)*r);tq.setFromAxisAngle(new V3(0,1,0),Math.random()*6.28);const s=.7+Math.random()*1.1;ts.set(s,s*(.8+Math.random()*.6),s);tm.compose(tp,tq,ts);im.setMatrixAt(n++,tm);}
 im.count=n;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);VX.grass=n;}

// ---------- 7) stadium bleachers: individual plastic chairs in team colours, a curved roof on trusses, floodlight towers ----------
{const chairG=(()=>{const parts=[];const seat=RB(.38,.06,.36,.025);parts.push({g:seat.clone().translate(0,.02,0)});const back=RB(.38,.34,.05,.02);parts.push({g:back.clone().rotateX(-.18).translate(0,.2,-.17)});return mergeGeos(parts.map(p=>({g:p.g,col:new THREE.Color(1,1,1)})));})();
 const roofSteel=keep(std(0x2e3238,{metalness:.6,roughness:.4}));
 bases.forEach((B,ti)=>{const T=TEAMS[ti],col=new THREE.Color(T.color),alt=new THREE.Color(T.acc||'#ffffff'),chairM=keep(std(0xffffff,{roughness:.45,vertexColors:true}));
  const seats=B.seats,im=new THREE.InstancedMesh(chairG,chairM,seats.length),c=new THREE.Color();
  seats.forEach((s,i)=>{const a=Math.atan2(-s.x,-s.z);tp.set(s.x,s.y-.07,s.z);tq.setFromAxisAngle(new V3(0,1,0),a);ts.set(1,1,1);tm.compose(tp,tq,ts);im.setMatrixAt(i,tm);
   const row=Math.round((s.y-1.6)/.6);c.copy(row%2?alt:col).multiplyScalar(.85+Math.random()*.2);im.setColorAt(i,c);});
  im.castShadow=true;im.receiveShadow=true;B.bl.add(im);
  const SPAN=TEAMS.length>=5?.5:.68,R1=27.6;
  // two floodlight towers at the outer ends with glowing heads (they light up at night)
  for(const sgn of [-1,1]){const a=sgn*(SPAN+.07),R=R1-.2,g=new THREE.Group();g.position.set(R*Math.sin(a),0,-R*Math.cos(a));g.rotation.y=-a;B.bl.add(g);
   const mast=new THREE.Mesh(G6c,roofSteel);mast.scale.set(.14,10.5,.14);mast.position.y=5.25;mast.castShadow=true;g.add(mast);const head=new THREE.Mesh(G6b,roofSteel);head.scale.set(1.7,.9,.25);head.position.set(0,10.4,.1);g.add(head);
   const lm=keep(new THREE.MeshStandardMaterial({color:0xfffbe8,emissive:0xfff4d0,emissiveIntensity:.2}));for(let x=-1;x<=1;x++)for(let y=0;y<2;y++){const l=new THREE.Mesh(G6b,lm);l.scale.set(.42,.3,.05);l.position.set(x*.52,10.2+y*.36,.25);l.rotation.x=-.35;g.add(l);}
   VX.flood=VX.flood||[];VX.flood.push(lm);}
 });}

// ---------- 8) the crowd: chibi supporters in team shirts holding their profile-picture sign up (the sign is the viewer's avatar) ----------
const SKIN=[0xf2c7a5,0xd9a27a,0xb57a52,0x8a5a3a,0xf6d8c0,0x6e4630],HAIR=[0x2a1a10,0x5a3a20,0x111111,0xc8a060,0x7a2a18,0xe8e0d0];
const FG={torso:keep(new THREE.CapsuleGeometry(.2,.2,4,10)),head:keep(new THREE.SphereGeometry(.2,16,12)),hair:keep(new THREE.SphereGeometry(.21,14,10,0,6.283,0,1.5)),arm:keep(new THREE.CapsuleGeometry(.055,.24,3,8)),eye:keep(new THREE.SphereGeometry(.03,8,6)),stick:keep(new THREE.CylinderGeometry(.012,.012,.55,6)),board:keep(new THREE.CylinderGeometry(.27,.27,.03,24))};
const FM={skin:SKIN.map(c=>keep(std(c,{roughness:.6}))),hair:HAIR.map(c=>keep(std(c,{roughness:.8}))),eye:keep(std(0x111111,{roughness:.3})),stick:keep(std(0x8a6a40)),
 shirt:TEAMS.map(t=>keep(std(t.color,{roughness:.65}))),shirt2:TEAMS.map(t=>keep(std(new THREE.Color(t.color).lerp(new THREE.Color(0xffffff),.35).getHex(),{roughness:.65})))};
const _af=addFan;addFan=function(ti,name,url){_af(ti,name,url);const b=bases[ti],f=b.fans[b.fans.length-1];if(!f||f.vx)return;f.vx=1;
 try{const g=f.g;// hide the old capsule body / hat, keep the avatar sprite (reused as the sign) and the arms group for animation
  g.children.forEach(o=>{if(o!==f.s&&!f.arms.includes(o))o.visible=false;});f.arms.forEach(a=>a.children.forEach(o=>{if(o.isMesh&&o.geometry&&o.geometry.type==='CapsuleGeometry')o.visible=false;}));
  const sh=Math.random()<.5?FM.shirt[ti]:FM.shirt2[ti],sk=pick(FM.skin);const t=new THREE.Mesh(FG.torso,sh);t.position.y=.32;t.scale.set(1,1,.85);g.add(t);
  const h=new THREE.Mesh(FG.head,sk);h.position.y=.78;g.add(h);if(Math.random()<.85){const hr=new THREE.Mesh(FG.hair,pick(FM.hair));hr.position.set(0,.8,-.02);hr.rotation.x=-.25;g.add(hr);}
  for(const s of [-1,1]){const e=new THREE.Mesh(FG.eye,FM.eye);e.position.set(s*.07,.8,.175);g.add(e);}
  f.arms.forEach((a,i)=>{const m=new THREE.Mesh(FG.arm,sh);m.position.y=-.14;a.add(m);const hd=new THREE.Mesh(FG.eye,sk);hd.scale.setScalar(2);hd.position.y=-.3;a.add(hd);});
  // the avatar becomes a round sign on a stick held by the right arm
  const sign=new THREE.Group();f.arms[1].add(sign);sign.position.set(0,-.3,.04);const st=new THREE.Mesh(FG.stick,FM.stick);st.position.y=.27;sign.add(st);
  f.s.center.set(.5,.5);f.s.scale.set(.5,.5,1);f.s.position.set(0,.66,0);sign.add(f.s);f.sign=sign;g.scale.setScalar(1.15);}catch(e){console.warn('fan',e);}};
// fans keep the sign arm up most of the time (it waves while cheering)
const _uf=updFans;updFans=function(dt,time){_uf(dt,time);for(const b of bases)for(const f of b.fans){if(!f.sign||f.armed)continue;const a=f.arms[1],on=f.cheer>0;a.rotation.z=(on?2.75+Math.sin(time*10+f.ph)*.3:2.5+Math.sin(time*1.3+f.ph)*.08);a.rotation.x=0;}};

// ---------- 9) soldiers: smooth the KayKit body shading (rounded instead of faceted) and round the boxy vest/pouches ----------
function smoothSkinned(geo){if(geo.userData.vxs)return;geo.userData.vxs=1;try{smoothSeams(geo);}catch(e){}}
function roundGear(o){if(!o.isMesh||!o.geometry||o.geometry.type!=='BoxGeometry'||!o.userData.e4)return;const p=o.geometry.parameters,r=Math.min(p.width,p.height,p.depth)*.32;if(r<.008)return;o.geometry=RB(p.width,p.height,p.depth,r);}
const solIv=setInterval(()=>{if(!(window.__KK&&__KK.ready))return;clearInterval(solIv);for(const c of chars){if(!c.kk)continue;const fl=c.kk.q;c.kk.model.traverse(o=>{if(o.isSkinnedMesh&&!fl)smoothSkinned(o.geometry);roundGear(o);if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>macro(m,.6));});}},400);
setTimeout(()=>clearInterval(solIv),40000);

// ---------- 10) apply the macro variation to the whole static world once (shared materials) ----------
function upgradeAll(){scene.traverse(o=>{if(!(o.isMesh||o.isInstancedMesh))return;(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(!m||!m.isMeshStandardMaterial)return;if(m.userData.vxg)return;if(m.vertexColors&&o.isInstancedMesh&&o.geometry.attributes.color)return macro(m,.7);macro(m,1);});});}
VX.upgradeAll=upgradeAll;
// time-driven bits: clouds move, floodlights glow at night
VX.tick=(dt,time,night)=>{skyU.uTime.value=time;skyU.cover.value=.48+(Sky.rainL||0)*.3-.06*(1-(Sky.rainL||0));const sc=new THREE.Color(0xffffff).lerp(new THREE.Color(0x404860),night*.85);skyU.cloudCol.value.copy(sc);skyU.cloudShade.value.copy(sc).multiplyScalar(.62);
 if(VX.flood)for(const m of VX.flood)m.emissiveIntensity=.2+night*3.2;};
VX.ready=true;})();
