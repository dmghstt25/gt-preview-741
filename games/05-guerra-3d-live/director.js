'use strict';
// ===== director.js: cinematic camera director, sky/weather cycle, rounds, live hook, HUD, loop =====
const Cam={vA:0,side:1,lastTi:-1,mode:P.get('cam')||'auto',i:0,shot:null,t:0,dur:6,bt:9,bd:1.4,from:null,cur:{pos:new V3(28,30,28),look:new V3(),fov:60},shake:0,act:null,queue:[],ang:rand(0,6),lock:-1,lockA:0,locks:0};
const UP=new V3(0,1,0),cpos=ti=>chars[ti].root.getWorldPosition(new V3()),alive=()=>{const a=chars.filter(c=>!c.dead).map(c=>c.ti);return a.length?a:[0];};
const SHOTS={
 wide:(t,ti)=>{const a=Cam.ang+t*.035;return {pos:new V3(Math.cos(a)*31,33,Math.sin(a)*31),look:new V3(0,-1,0),fov:66};},
 trench:(t,ti)=>{const p=cpos(ti),f=fwd(ti),r=right(ti);return {pos:p.clone().addScaledVector(r,-2.7).addScaledVector(f,3.4+t*.06).addScaledVector(UP,2.4),look:p.clone().addScaledVector(UP,1.15).addScaledVector(r,-.3),fov:56};},
 crowd:(t,ti)=>{const b=bases[ti].bl,sg=ti%2?1:-1,P=(a,R,y)=>b.localToWorld(new V3(R*Math.sin(a),y,-R*Math.cos(a)));return {pos:P(sg*(.56-t*.025),18.4,3.4),look:P(sg*(-.12+t*.03),24.2,2.7),fov:50};},
 duel:(t,ti)=>{const c=chars[ti],e=c.target>=0&&!chars[c.target].dead&&c.target!==ti?c.target:pick(aliveEnemies(ti).length?aliveEnemies(ti):[ti]),A=cpos(ti),B=cpos(e),dir=B.clone().sub(A).setY(0).normalize(),side=new V3(-dir.z,0,dir.x).multiplyScalar(Cam.side);
  return {pos:A.clone().addScaledVector(dir,-2.7-t*.05).addScaledVector(side,1.15).setY(A.y+1.75),look:A.clone().addScaledVector(dir,5).setY(A.y+.9),fov:48};},
 flank:(t,ti)=>{const p=cpos(ti),f=fwd(ti),r=right(ti),sx=chars[ti].root.position.x,sd=Math.abs(sx)>1?-Math.sign(sx):Cam.side;return {pos:p.clone().addScaledVector(r,4.6*sd).addScaledVector(f,2.2+t*.05).addScaledVector(UP,2.5),look:p.clone().addScaledVector(UP,.95).addScaledVector(f,.4),fov:50,damp:4};},
 // high establishing shot from an edge midpoint: all 4 bases + bleachers + layered horizon in one portrait frame
 vista:(t,ti)=>{const a=Cam.vA+Math.sin(t*.25)*.05;return {pos:new V3(Math.cos(a)*24,30-t*.15,Math.sin(a)*24),look:new V3(-Math.cos(a)*10,0,-Math.sin(a)*10),fov:74};},
 crane:(t,ti)=>{const p=cpos(ti),f=fwd(ti),r=right(ti);return {pos:p.clone().addScaledVector(f,-4.4).addScaledVector(r,Math.sin(Cam.ang+t*.22)*3).addScaledVector(UP,4.4-t*.12),look:p.clone().addScaledVector(f,2.2).addScaledVector(UP,.7),fov:54};},
 orbit:(t,ti)=>{const p=cpos(ti),a=bases[ti].g.rotation.y+Math.sin(Cam.ang+t*.3)*1.05;return {pos:p.clone().add(new V3(Math.sin(a)*4.6,2.3,Math.cos(a)*4.6)),look:p.clone().addScaledVector(UP,1.3),fov:50};},
 ots:(t,ti)=>{const p=cpos(ti),f=fwd(ti),r=right(ti);return {pos:p.clone().addScaledVector(f,-1.1+t*.03).addScaledVector(r,-1.05).addScaledVector(UP,ti===2?1.8:2.15),look:p.clone().addScaledVector(f,12).addScaledVector(UP,.9),fov:56};}};
// safety clamp: never inside a trench back wall/hut/net zone or behind/inside a bleacher
const _cs=new V3(),_cs2=new V3(),_ray=new THREE.Raycaster();let OCC=null,camPull=1;
// occlusion: pull the camera in front of any prop/wall/bleacher between it and the action
function camOcc(p,look){if(!OCC)OCC=scene.children.filter(o=>o.isInstancedMesh&&o!==floor&&o!==field);const d=_cs2.subVectors(p,look),L=d.length();let want=1;
 if(L>.6&&L<18){d.divideScalar(L);_ray.set(look,d);_ray.far=L;const h=_ray.intersectObjects(OCC,false).find(x=>x.distance>1.1);if(h)want=Math.max(.3,(h.distance-.35)/L);}else d.divideScalar(L||1);
 camPull+=(want-camPull)*(want<camPull?.6:.08);if(camPull<.999)p.copy(look).addScaledVector(d,L*camPull);}
// each base footprint (asymmetric cover, vehicles, bunker roof) is a no-fly box below 2.45m: lift the camera above it instead of clipping into props
function camSafe(p,my){my=my??2.45;for(const b of bases){const l=b.g.worldToLocal(_cs.copy(p));if(Math.abs(l.x)<4.9&&l.z>-3.3&&l.z<5.5&&l.y<my){l.y=my;p.copy(b.g.localToWorld(l));}}const r=Math.hypot(p.x,p.z);if(r>22.1&&r<29&&p.y<5.6){p.x*=22.1/r;p.z*=22.1/r;}}
const ORDER=['vista','flank','trench','duel','orbit','crowd','crane','ots','flank','wide','duel','orbit','crane'],BUSY=['MOVE','FIRE','PEEK_AIM','EVADE','TAUNT','RELOAD','EMOTE','SWAP','REVIVE'];
function startBlend(d){Cam.from={pos:Cam.cur.pos.clone(),look:Cam.cur.look.clone(),fov:Cam.cur.fov};Cam.bt=0;Cam.bd=d;}
function nextShot(){let kind;if(Cam.mode==='geral')kind='wide';else{kind=ORDER[Cam.i++%ORDER.length];}const al=alive();let ti=pick(al);
 const busy=chars.filter(c=>!c.dead&&BUSY.includes(c.state)&&c.ti!==Cam.lastTi);if(kind!=='wide'&&kind!=='vista'&&busy.length){const mv=busy.filter(c=>c.state==='MOVE'||c.state==='EVADE');ti=(kind==='flank'&&mv.length?pick(mv):pick(busy)).ti;}
 if(kind==='trench'){const r=chars.find(c=>!c.dead&&c.state==='RELOAD');if(r)ti=r.ti;}if(kind==='orbit'){const f=chars.find(c=>!c.dead&&c.state==='FIRE');if(f)ti=f.ti;}Cam.lastTi=kind==='wide'||kind==='vista'?-1:ti;Cam.side=Math.random()<.5?1:-1;
 Cam.shot={kind,ti};Cam.t=0;Cam.dur=kind==='wide'?(Cam.mode==='geral'?40:6.5):kind==='vista'?6:rand(5,7);Cam.ang=rand(0,6.28);Cam.vA=((Math.random()*4)|0)*Math.PI/2;startBlend(Cam.mode==='geral'?2:1.5);}
function follow(a){if(!a||!a.cam||Cam.mode!=='auto')return;if(Cam.act&&actors.includes(Cam.act)){Cam.queue.push(a);if(Cam.queue.length>2)Cam.queue.shift();return;}Cam.act=a;startBlend(.9);}
function updCam(dt){let tg=null;
 // final 10s of a downed leader: lock onto the lowest timer (orbit + push-in), overrides every other shot
 const dn=Cam.mode==='auto'&&!Round.end?chars.filter(c=>c.downed&&c.downT<=10&&c.downT>0).sort((a,b)=>a.downT-b.downT)[0]:null,lk=dn?dn.ti:-1;
 if(lk!==Cam.lock){if(lk>=0){if(Cam.lock<0)Cam.lockA=bases[lk].g.rotation.y+rand(-.9,.9);startBlend(.9);Cam.locks++;}else if(!Cam.act||!actors.includes(Cam.act)){Cam.act=null;nextShot();}Cam.lock=lk;}
 if(Cam.lock>=0)tg=lockShot(Cam.lock);
 if(!tg&&Cam.act&&!actors.includes(Cam.act)){Cam.act=null;while(Cam.queue.length){const q=Cam.queue.shift();if(actors.includes(q)){Cam.act=q;startBlend(.9);break;}}if(!Cam.act){nextShot();}}
 if(!tg&&Cam.act)tg=Cam.act.cam();
 if(!tg){Cam.t+=dt;if(!Cam.shot||Cam.t>Cam.dur)nextShot();if(chars[Cam.shot.ti].dead&&Cam.shot.kind!=='wide'&&Cam.shot.kind!=='vista')nextShot();tg=SHOTS[Cam.shot.kind](Cam.t,Cam.shot.ti);}
 const C=Cam.cur;if(Cam.bt<Cam.bd){Cam.bt+=dt;const k=ease(Cam.bt/Cam.bd);C.pos.lerpVectors(Cam.from.pos,tg.pos,k);C.look.lerpVectors(Cam.from.look,tg.look,k);C.fov=lerp(Cam.from.fov,tg.fov,k);}
 else if(Cam.act||Cam.lock>=0){const k=Math.min(1,dt*(tg.damp||5));C.pos.lerp(tg.pos,k);C.look.lerp(tg.look,Math.min(1,k*1.5));C.fov+=(tg.fov-C.fov)*k;}else{C.pos.copy(tg.pos);C.look.copy(tg.look);C.fov=tg.fov;}
 camera.position.copy(C.pos);camera.position.y=Math.max(.35,camera.position.y);camSafe(camera.position,tg.minY);camOcc(camera.position,C.look);if(Cam.shake>0){Cam.shake=Math.max(0,Cam.shake-dt*1.3);camera.position.add(new V3(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(Cam.shake*.3));}
 if(Math.abs(camera.fov-C.fov)>.01){camera.fov=C.fov;camera.updateProjectionMatrix();}camera.lookAt(C.look);}
// ---------- Etapa 3: downed cutscene, revive / elimination shots, banners, final-10s countdown ----------
function bodyPos(ti){const c=chars[ti];return c.kk&&c.kk.hips?c.kk.hips.getWorldPosition(new V3()):cpos(ti).add(new V3(0,.3,0));}
function lockShot(ti){const c=chars[ti],k=clamp(c.downT/10,0,1),p=bodyPos(ti),a=Cam.lockA+(10-c.downT)*.3,r=lerp(2.2,4.8,k),h=lerp(1.0,2.3,k);return {pos:p.clone().add(new V3(Math.sin(a)*r,h,Math.cos(a)*r)),look:p.clone().setY(p.y+.12),fov:lerp(40,54,k),damp:3.5,minY:.9};}
const PRIO=['downcut','revive','elimcut'];
function takeCam(a,bl){if(!a||Cam.mode!=='auto')return;if(Cam.act&&Cam.act!==a&&actors.includes(Cam.act)&&!PRIO.includes(Cam.act.type)){Cam.queue.unshift(Cam.act);if(Cam.queue.length>2)Cam.queue.pop();}Cam.act=a;startBlend(bl??.6);}
function cutActor(type,ti,dur,shot){let t=0;const A={type,ti,upd(dt){t+=dt;return t<dur;},cam(){return shot(t);}};actors.push(A);takeCam(A,type==='downcut'?.35:.5);return A;}
function onDowned(c){const ti=c.ti,a0=bases[ti].g.rotation.y+(Math.random()<.5?.7:-.7);banner('⚠️ '+TEAMS[ti].name+' CAÍDO! 60s PRA CURAR!',ti,'down');flash('#d2281c');Snd.musBoost(.85,4);Cam.shake=Math.max(Cam.shake,.5);
 cutActor('downcut',ti,2.6,t=>{const p=bodyPos(ti),a=a0+t*.14;return {pos:p.clone().add(new V3(Math.sin(a)*2.5,.55+t*.15,Math.cos(a)*2.5)),look:p.clone().setY(p.y+.3),fov:44,damp:6,minY:.55};});}
function onRevive(c){const ti=c.ti,a0=bases[ti].g.rotation.y+.6;banner('💚 '+TEAMS[ti].name+' REVIVEU!',ti,'up');flash('#34d17a');Snd.musBoost(.7,3);
 cutActor('revive',ti,2.6,t=>{const p=cpos(ti),a=a0-t*.25;return {pos:p.clone().add(new V3(Math.sin(a)*3.4,.9+t*.35,Math.cos(a)*3.4)),look:p.clone().setY(p.y+.8+t*.12),fov:48,damp:5,minY:.8};});}
function onElim(c){const ti=c.ti,a0=Cam.lockA+3;banner('💀 '+TEAMS[ti].name+' ELIMINADO!',ti,'dead');flash('#ff2a1a');Cam.shake=Math.max(Cam.shake,.8);
 cutActor('elimcut',ti,2.4,t=>{const p=bodyPos(ti),a=a0+t*.15,r=2.4+t*1.3;return {pos:p.clone().add(new V3(Math.sin(a)*r,1+t*1.1,Math.cos(a)*r)),look:p.clone().setY(p.y+.2),fov:46,damp:4,minY:.8};});}
let bnT=0;function banner(s,ti,kind){const el=$('#banner');el.innerHTML=iconHTML(s);el.style.setProperty('--tc',ti!=null?TEAMS[ti].css:'#e8b030');el.className='';void el.offsetWidth;el.className='on '+(kind||'');bnT=2.8;}
function updBanner(dt){if(bnT>0){bnT-=dt;if(bnT<=0)$('#banner').classList.add('out');}}
function flash(col){const el=$('#flash');el.style.background=col;el.classList.remove('go');void el.offsetWidth;el.classList.add('go');}
let cdLast=-1;function updDown(){const dn=chars.filter(c=>c.downed&&c.downT>0&&c.downT<=10).sort((a,b)=>a.downT-b.downT)[0],el=$('#cd');
 if(dn){const n=Math.ceil(dn.downT);if(n!==cdLast){cdLast=n;el.querySelector('b').textContent=n;el.style.setProperty('--tc',TEAMS[dn.ti].css);el.querySelector('small').innerHTML=ICONS.heart+' MANDA CURAR · '+TEAMS[dn.ti].name;el.classList.add('on');el.classList.remove('pulse');void el.offsetWidth;el.classList.add('pulse');Snd.cdTick(n);}Snd.musBoost(1,.6);}
 else if(cdLast!==-1){cdLast=-1;el.classList.remove('on','pulse');}}
// ---------- sky / weather ----------
const PRE={dia:{top:0x1f6ad4,hor:0x7eb6ea,sun:0xfff0cc,si:3.3,sy:30,hs:0xe6f1ff,hg:0x6e5a3c,hi:1.05,fog:0x9ec4e6,fd:.0054,ex:1.06,lamp:0,night:0,cl:0xffffff,hz:0x6ea3d4},
 tarde:{top:0x4a5a9a,hor:0xffa868,sun:0xff9a52,si:2.4,sy:8,hs:0xffc9a0,hg:0x5a4038,hi:.9,fog:0xd8a080,fd:.012,ex:1.05,lamp:.45,night:.2,cl:0xffc0a0,hz:0x6a4a48},
 noite:{top:0x070d1e,hor:0x2a3858,sun:0xa8bcff,si:.8,sy:26,hs:0x5e70a4,hg:0x2a2632,hi:.95,fog:0x223050,fd:.012,ex:1.32,lamp:1,night:1,cl:0x3a4460,hz:0x10141e}};
const Sky={mode:P.get('time')||'auto',t:.05,period:360,rain:P.get('rain')==='1',rainAuto:P.get('rain')==null,rainL:0,nextR:rand(90,170),night:0};
const CK=['top','hor','sun','hs','hg','fog','cl','hz'],NK=['si','sy','hi','fd','ex','lamp','night'],cs={},cn={};CK.forEach(k=>cs[k]=new THREE.Color());
function presetAt(){if(Sky.mode!=='auto')return [[PRE[Sky.mode],1]];const t=Sky.t%1,K=[[0,'dia'],[.42,'dia'],[.52,'tarde'],[.6,'noite'],[.88,'noite'],[.95,'tarde'],[1,'dia']];
 for(let i=0;i<K.length-1;i++)if(t>=K[i][0]&&t<=K[i+1][0]){const k=(t-K[i][0])/(K[i+1][0]-K[i][0]);return [[PRE[K[i][1]],1-k],[PRE[K[i+1][1]],k]];}return [[PRE.dia,1]];}
const rainN=1600,rainGeo=new THREE.BufferGeometry(),rainArr=new Float32Array(rainN*6);for(let i=0;i<rainN;i++){const x=rand(-22,22),y=rand(0,26),z=rand(-22,22);rainArr.set([x,y,z,x+.06,y-.7,z],i*6);}
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainArr,3));const rainMat=new THREE.LineBasicMaterial({color:0xc8d8ea,transparent:true,opacity:0}),rain=new THREE.LineSegments(rainGeo,rainMat);rain.frustumCulled=false;scene.add(rain);
const ripM=new THREE.MeshBasicMaterial({map:FX.ring,transparent:true,depthWrite:false,opacity:0,color:0xdde8f0}),rips=[];for(let i=0;i<26;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),ripM.clone());m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);rips.push({m,t:9});}
const starG=new THREE.BufferGeometry(),sa=new Float32Array(900);for(let i=0;i<300;i++){const a=rand(0,6.28),e=rand(.12,1.4);sa.set([Math.cos(a)*Math.cos(e)*400,Math.sin(e)*400,Math.sin(a)*Math.cos(e)*400],i*3);}starG.setAttribute('position',new THREE.BufferAttribute(sa,3));
const starM=new THREE.PointsMaterial({color:0xffffff,size:1.6,transparent:true,opacity:0,fog:false});scene.add(new THREE.Points(starG,starM));
let skyFirst=true;
function updSky(dt,time){if(Sky.mode==='auto')Sky.t+=dt/Sky.period;if(Sky.rainAuto){Sky.nextR-=dt;if(Sky.nextR<=0){Sky.rain=!Sky.rain;Sky.nextR=Sky.rain?rand(35,60):rand(100,220);}}
 Sky.rainL+=((Sky.rain?1:0)-Sky.rainL)*Math.min(1,dt*(skyFirst?100:.8));const tg={},tn={};CK.forEach(k=>tg[k]=new THREE.Color(0));NK.forEach(k=>tn[k]=0);
 for(const [p,w] of presetAt()){CK.forEach(k=>tg[k].add(new THREE.Color(p[k]).multiplyScalar(w)));NK.forEach(k=>tn[k]+=p[k]*w);}
 const rl=Sky.rainL,grey=new THREE.Color(0x6e7884);tg.top.lerp(grey,rl*.6);tg.hor.lerp(grey,rl*.5);tg.fog.lerp(grey,rl*.5);tg.cl.lerp(new THREE.Color(0x8a9098),rl*.7);tn.si*=1-rl*.55;tn.fd+=rl*.006;tn.lamp=Math.max(tn.lamp,rl*.5);
 const a=skyFirst?1:Math.min(1,dt*1.5);skyFirst=false;CK.forEach(k=>cs[k].lerp(tg[k],a));NK.forEach(k=>cn[k]=(cn[k]??tn[k])+(tn[k]-(cn[k]??tn[k]))*a);
 skyU.top.value.copy(cs.top);skyU.hor.value.copy(cs.hor);skyU.bot.value.copy(cs.fog);skyU.sunCol.value.copy(cs.sun).multiplyScalar(1-rl*.8);
 scene.fog.color.copy(cs.fog);scene.fog.density=cn.fd;sun.color.copy(cs.sun);sun.intensity=cn.si;sun.position.set(20,cn.sy,12);skyU.sunDir.value.copy(sun.position).normalize();
 hemi.color.copy(cs.hs);hemi.groundColor.copy(cs.hg);hemi.intensity=cn.hi;renderer.toneMappingExposure=cn.ex;Sky.night=cn.night;
 for(const l of lamps){l.pl.intensity=cn.lamp*45;l.bulbM.emissiveIntensity=cn.lamp*4;}starM.opacity=clamp((cn.night-.5)*2,0,1)*(1-rl);
 for(const c of clouds){c.m.color.copy(cs.cl);c.g.position.x+=c.v*dt;if(c.g.position.x>130)c.g.position.x=-130;}horizons.forEach(h=>h.material.color.copy(cs.hz).lerp(cs.fog,h.userData.k??.25));
 for(const m of mists){m.p.position.addScaledVector(m.v,dt);if(m.p.position.x>28)m.p.position.x=-28;m.s.position.set(m.p.position.x,.2,m.p.position.z);m.p.material.color.copy(cs.fog).lerp(new THREE.Color(0xffffff),.4);m.s.material.color.copy(m.p.material.color);}
 MAT.mud.roughness=1-rl*.4;MAT.mud.envMapIntensity=(.55+rl*.5)*(1-cn.night*.7);puddleMat.envMapIntensity=1.3*(1-cn.night*.6);for(const p of puddles)p.scale.set(p.userData.s.x*(1+rl*.3),p.userData.s.y*(1+rl*.3),1);
 rainMat.opacity=.5*rl;rain.visible=rl>.02;
 if(rain.visible){const c=Cam.cur.look;rain.position.set(c.x,0,c.z);for(let i=0;i<rainN;i++){const o=i*6;rainArr[o+1]-=dt*24;rainArr[o+4]-=dt*24;if(rainArr[o+1]<0){const y=rand(22,27);rainArr[o+1]=y;rainArr[o+4]=y-.7;}}rainGeo.attributes.position.needsUpdate=true;
  for(const r of rips){if(r.t>=.8&&Math.random()<dt*6*rl){const p=pick(puddles);r.t=0;r.m.visible=true;r.m.position.set(p.position.x+rand(-.6,.6)*p.scale.x*.6,.02,p.position.z+rand(-.4,.4)*p.scale.y*.6);}}}
 for(const r of rips){if(r.t<.8){r.t+=dt;r.m.scale.setScalar(.1+r.t*.7);r.m.material.opacity=.6*(1-r.t/.8);}else r.m.visible=false;}}
// ---------- rounds (auto-respawn so a 24h live never stops) ----------
const Round={n:1,end:false,t:0,wins:TEAMS.map(()=>0)};
function newRound(){Round.n++;Round.end=false;for(const c of chars){Object.assign(c,{hp:c.max,bhp:c.bmax,dead:false,downed:false,elim:false,downT:0,emote:null,ctl:null,cel:0,tm:rand(.5,2),nextSwap:time+rand(8,16)});setState(c,'CROUCH');{const s=bases[c.ti].coverSpots[0];c.root.position.set(s.lx,s.y,s.lz);c.spot=0;c.path=null;c.hop=0;equip(c,c.ti);c.mag=MAG[c.ti];}c.root.rotation.x=0;c.leanV=0;c.head.material.rotation=0;c.head.material.color.setHex(0xffffff);refreshBarrier(c.ti);}ticker('⚔️ RODADA '+Round.n+' — FOGO À VONTADE!');}
function checkRound(dt){if(Round.end){Round.t-=dt;if(Round.t<=0)newRound();return;}const al=chars.filter(c=>!c.dead);if(al.length>1||chars.some(c=>c.downed))return;if(Cam.act&&Cam.act.type==='elimcut'&&actors.includes(Cam.act))return;
 Round.end=true;Round.t=8;const w=al[0]||chars.slice().sort((a,b)=>(b.elimAt||0)-(a.elimAt||0))[0];Round.wins[w.ti]++;w.cel=7.5;cheer(w.ti,2);ticker('🏆 VITÓRIA DO '+TEAMS[w.ti].name+'!',w.ti);Cam.act=null;Cam.queue=[];Cam.shot={kind:'orbit',ti:w.ti};Cam.t=0;Cam.dur=8;startBlend(1.2);
 for(let i=0;i<40;i++)sprite({pos:charW(w.ti,2.5),tex:pick([FX.star,FX.heart,FX.soft]),color:pick([0xd63a32,0x2e5fd0,0x1f9a4b,0xf2c14e,0xffffff]),size:.35,life:2,vel:new V3(rand(-4,4),rand(5,9),rand(-4,4)),g:8,grow:1});}
// ---------- HUD ----------
const tq=[];let tT=0;function ticker(s,ti){tq.push([s,ti]);if(tq.length>4)tq.shift();}
function updTicker(dt){tT-=dt;if(tT>0||!tq.length)return;const [s,ti]=tq.shift(),el=$('#tkText');el.innerHTML=iconHTML(s);el.style.setProperty('--tc',ti!=null?TEAMS[ti].css:'#e8b030');el.classList.remove('in','scr');el.style.removeProperty('--ov');void el.offsetWidth;el.classList.add('in');tT=2.6;
 const ov=el.scrollWidth-el.parentNode.clientWidth;if(ov>2){el.style.setProperty('--ov',-(ov+12)+'px');el.style.setProperty('--sd',Math.max(1.6,ov/120)+'s');el.classList.add('scr');tT=Math.min(5.5,2.8+ov/120);}}
const hudEls=TEAMS.map((t,i)=>{const d=document.createElement('div');d.className='card rv';d.style.setProperty('--tc',t.css);
 d.innerHTML='<div class="cTop"><img src="heads/'+t.key+'.png" alt=""><b>'+t.name+'</b><span class="w"></span></div><span class="dn"></span><div class="hp"><i></i></div><div class="bb"><i></i></div>';$('#teams').appendChild(d);
 return {d,hp:d.querySelector('.hp i'),b:d.querySelector('.bb i'),w:d.querySelector('.w'),dn:d.querySelector('.dn')};});
function updHud(){chars.forEach((c,i)=>{const h=hudEls[i];h.hp.style.width=(c.hp/c.max*100)+'%';h.b.style.width=(c.bhp/c.bmax*100)+'%';h.w.textContent=Round.wins[i]?'★'+Round.wins[i]:'';h.d.classList.toggle('dead',!!c.elim);h.d.classList.toggle('down',!!c.downed);h.dn.innerHTML=c.downed?ICONS.skull+Math.ceil(c.downT)+'s':'';h.d.classList.toggle('low',!c.dead&&c.hp<c.max*.3);});
 $('#downs').innerHTML=chars.filter(c=>c.downed).map(c=>'<div class="dp" style="--tc:'+TEAMS[c.ti].css+'"><b>'+ICONS.warn+TEAMS[c.ti].name+' CAÍDO</b><i>'+Math.ceil(c.downT)+'s</i><span>MANDA '+ICONS.heart+' CURAR!</span></div>').join('');}
// ---------- live hook (Phase 2 TikTok bridge) ----------
const ALIAS={curar:'heal',rose:'heal',rosa:'heal',granada:'grenade',bomba:'grenade',bomb:'grenade',avanco:'push','avanço':'push',advance:'push',aereo:'drone','aéreo':'drone',air:'drone',cachorros:'dogs',dog:'dogs',pet:'dogs',mascote:'dogs',torcedor:'join',torcida:'join',fan:'join',chuva:'rain',armada:'armada',torcida_armada:'armada',torcidaarmada:'armada','torcida armada':'armada',especial:'armada',special:'armada'};
window.triggerLiveEvent=function(type,team,payload){payload=payload||{};type=String(type).toLowerCase();type=ALIAS[type]||type;
 let ti=typeof team==='string'&&isNaN(+team)?TEAMS.findIndex(t=>t.key===team.toLowerCase()||t.name.toLowerCase()===team.toLowerCase()||t.alias.includes(team.toLowerCase())):+team;if(!(ti>=0&&ti<TEAMS.length))ti=(Math.random()*TEAMS.length)|0;
 if(type==='rain'){Sky.rainAuto=false;Sky.rain=payload.on??!Sky.rain;ticker(Sky.rain?'🌧️ CHUVA NO FRONT!':'☀️ O TEMPO ABRIU');updToggles();return true;}
 if(type==='time'){Sky.mode=payload.mode||'auto';return true;}
 if(Round.end&&type!=='join')return false;const who=payload.user||payload.name,T=TEAMS[ti];let a=null;
 if(type==='heal'){a=heal(ti);if(a&&a.type==='revive')return true;if(a&&Cam.mode==='auto'){Cam.act=null;Cam.shot={kind:'orbit',ti};Cam.t=0;Cam.dur=3.5;startBlend(1);}a&&ticker('❤️ '+T.name+' SE CUROU'+(who?' · '+who:''),ti);}
 else if(type==='grenade'){a=bomb(ti,payload);}
 else if(type==='push'){a=push(ti,payload);a&&ticker('🏃 '+T.name+' AVANÇOU!',ti);}
 else if(type==='drone'){a=air(ti,payload);a&&ticker(T.airI+' '+T.air+' DECOLANDO!',ti);}
 else if(type==='dogs'){a=pets(ti,payload);a&&ticker(T.petI+' '+T.pet+' EM CAMPO!',ti);}
 else if(type==='armada'){a=torcidaArmada(ti);if(a){banner('🔥 TORCIDA ARMADA DE '+T.name+'!',ti,'fire');flash('#ff7a1a');if(!payload.silent)takeCam(a,.8);}return !!a;}
 else if(type==='join'){addFan(ti,who||'@'+pick(NAMES),payload.avatarUrl||payload.avatar);cheer(ti,1);ticker('🙋 '+(who||'NOVO SOLDADO')+' ENTROU NA TORCIDA '+T.name,ti);if(!payload.silent&&Cam.mode==='auto'&&!Cam.act){Cam.shot={kind:'crowd',ti};Cam.t=0;Cam.dur=3.5;startBlend(1);}return true;}
 else return false;if(a&&a.cam&&!payload.silent)follow(a);return !!a;};
let autoT=rand(20,30);function updAuto(dt){autoT-=dt;if(autoT>0||Round.end)return;autoT=rand(22,34);const al=chars.filter(c=>!c.dead&&!c.ctl);if(!al.length)return;push(pick(al).ti,{mini:true});}
// ---------- control dock ----------
let selTeam=0;const tabs=TEAMS.map((t,i)=>{const b=document.createElement('button');b.className='tab';b.style.setProperty('--tc',t.css);b.innerHTML='<i></i>'+t.name;b.onclick=()=>{selTeam=i;tabs.forEach(x=>x.classList.toggle('on',x===b));};$('#tabs').appendChild(b);return b;});tabs[0].classList.add('on');
[['heart','CURAR','heal'],['bomb','BOMBA','grenade'],['run','AVANÇO','push'],['plane','AÉREO','drone'],['paw','MASCOTE','dogs'],['fan','+TORCIDA','join']].forEach(([ic,l,v])=>{const b=document.createElement('button');b.className='act';b.dataset.act=v;b.innerHTML='<span>'+ICONS[ic]+'</span><b>'+l+'</b>';b.onclick=()=>window.triggerLiveEvent(v,selTeam,{user:'@teste'});$('#acts').appendChild(b);});
{const b=document.createElement('button');b.id='spec';b.className='spec';b.innerHTML='<span>'+ICONS.gun+'</span><b>TORCIDA ARMADA</b><small>★ ESPECIAL</small>';b.onclick=()=>window.triggerLiveEvent('armada',selTeam,{user:'@teste'});$('#dock').appendChild(b);}
const TIMES=['auto','dia','tarde','noite'],TL={auto:'AUTO',dia:'DIA',tarde:'TARDE',noite:'NOITE'};
function updToggles(){$('#tSnd').classList.toggle('off',!Snd.on);$('#tSnd small').textContent=Snd.on?'SOM':'MUDO';$('#tRain small').textContent=Sky.rainAuto?'AUTO':Sky.rain?'CHUVA':'SECO';$('#tTime small').textContent=TL[Sky.mode];$('#tCam small').textContent=Cam.mode==='auto'?'AUTO':'GERAL';{const mm=Snd.music.mode||0,T=(Snd.musicTracks||[])[mm];$('#tMus').classList.toggle('off',!mm);$('#tMus').querySelector('.mi').innerHTML=ICONS[T&&T.ic||'note'];$('#tMus small').textContent=T?T.label:'MÚSICA';}
 $('#tSnd .mi').innerHTML=Snd.on?ICONS.spk:ICONS.spkOff;}
$('#tSnd').onclick=()=>{Snd.unlock();Snd.setOn(!Snd.on);updToggles();};
$('#tRain').onclick=()=>{if(Sky.rainAuto){Sky.rainAuto=false;Sky.rain=true;}else if(Sky.rain)Sky.rain=false;else Sky.rainAuto=true;updToggles();};
$('#tTime').onclick=()=>{Sky.mode=TIMES[(TIMES.indexOf(Sky.mode)+1)%4];updToggles();};
$('#tCam').onclick=()=>{Cam.mode=Cam.mode==='auto'?'geral':'auto';Cam.act=null;Cam.queue=[];nextShot();updToggles();};
$('#tMus').onclick=()=>{Snd.unlock();Snd.cycleMusic();updToggles();};
$('#dockToggle').onclick=()=>document.body.classList.toggle('hideDock');addEventListener('keydown',e=>{if(e.key==='h'||e.key==='H')document.body.classList.toggle('hideDock');});
if(P.get('live')==='1')document.body.classList.add('hideDock');updToggles();
TEAMS.forEach((t,i)=>{for(let k=0;k<45;k++)addFan(i,'@'+pick(NAMES));bases[i].fans.forEach(f=>f.cheer=0);});buildBatches();ticker('⚔️ RODADA 1 — GUERRA DE TRINCHEIRA AO VIVO');
// ---------- loop ----------
const clock=new THREE.Clock();let time=0,hudT=0,smokeT=0;const TESTDT=+P.get('testdt')||0;
function frame(){const dt=TESTDT||Math.min(.05,clock.getDelta());time+=dt;
 for(const c of chars)updChar(c,dt,time);for(let i=actors.length-1;i>=0;i--){let keep=false;try{keep=actors[i].upd(dt);}catch(e){console.warn(e);}if(!keep)actors.splice(i,1);}
 updBullets(dt);updFx(dt);updFans(dt,time);updAuto(dt);checkRound(dt);updSky(dt,time);updWorld(dt);updCam(dt);updTicker(dt);updDown();updBanner(dt);
 for(const b of bases){if(b.shake>0){b.shake=Math.max(0,b.shake-dt*2);b.bar.position.x=Math.sin(time*60)*.08*b.shake;}}
 smokeT-=dt;if(smokeT<=0){smokeT=.35;sprite({pos:wreckSmoke.clone(),tex:FX.smoke,color:0x3a3632,size:1.2,life:4,vel:new V3(rand(.2,.5),rand(.8,1.2),rand(-.2,.2)),grow:3.5,op:.55});}
 for(const f of flags){const p=f.f.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=f.base[i*3];p.array[i*3+2]=Math.sin(time*4+x*4+f.ph)*.13*x;}p.needsUpdate=true;}
 hudT-=dt;if(hudT<=0){hudT=.2;updHud();}renderer.render(scene,camera);requestAnimationFrame(frame);}
window.__G={get time(){return time},down:ti=>{const c=chars[ti];if(!c.dead)damage(ti,c.hp+5,0);},chars,bases,Cam,Sky,Round,renderer,actors,setCam:m=>{Cam.mode=m;Cam.act=null;nextShot();updToggles();},setTime:m=>{Sky.mode=m;updToggles();},setRain:v=>{Sky.rainAuto=false;Sky.rain=v;updToggles();},shot:(k,ti)=>{Cam.act=null;Cam.shot={kind:k,ti:ti||0};Cam.t=0;Cam.dur=99;Cam.bt=9;}};
requestAnimationFrame(frame);
