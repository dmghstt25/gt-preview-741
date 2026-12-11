'use strict';
// ===== director.js: camera, sky/weather, rounds, live hook, HUD, panel, loop =====
const Cam={mode:P.get('cam')||'auto',shot:null,t:0,dur:6,from:null,glide:0,focus:null,shake:0,seq:0,ang:rand(0,6),look:null};
const UP=new V3(0,1,0);
function mkShot(kind,ti,side){side=side||(Math.random()<.5?-1:1);return {kind,ti,fn:t=>{
 if(kind==='orbit'){const a=Cam.ang+t*.07;return {pos:new V3(Math.cos(a)*21,10.5,Math.sin(a)*21),look:new V3(0,1,0)};}
 if(kind==='geral'){const a=Cam.ang+t*.03;return {pos:new V3(Math.cos(a)*30,30,Math.sin(a)*30),look:new V3(0,0,0)};}
 const Pp=chars[ti].root.getWorldPosition(new V3()).setY(0),f=fwd(ti),r=right(ti);
 if(kind==='ots')return {pos:Pp.clone().addScaledVector(f,-(6.2-.25*t)).addScaledVector(r,2.6*side).addScaledVector(UP,4.3),look:Pp.clone().addScaledVector(f,11).addScaledVector(UP,.6)};
 if(kind==='hero')return {pos:Pp.clone().addScaledVector(f,8.6-.35*t).addScaledVector(r,3.2*side).addScaledVector(UP,4.2),look:Pp.clone().addScaledVector(UP,1.7).addScaledVector(f,-.8)};
 return {pos:Pp.clone().addScaledVector(f,-7+.3*t).addScaledVector(r,1.5*side).addScaledVector(UP,7.5),look:Pp.clone().addScaledVector(f,17)};}};}
function setShot(s,dur,glide){Cam.from={pos:camera.position.clone(),look:Cam.look?Cam.look.clone():new V3()};Cam.shot=s;Cam.t=0;Cam.dur=dur;Cam.glide=glide&&Cam.look?1.1:0;}
function nextShot(){Cam.seq++;const m=Cam.mode;let s;
 if(m==='geral')s=mkShot(Cam.seq%2?'orbit':'geral');
 else if(m[0]==='t')s=mkShot(pick(['ots','hero','hero','cross']),+m[1]);
 else if(Cam.seq%4===0)s=mkShot(Math.random()<.7?'orbit':'geral');
 else{let al=chars.filter(c=>!c.dead).map(c=>c.ti);if(!al.length)al=[0];s=mkShot(pick(['ots','hero','hero','cross']),al[Cam.seq%al.length]);}
 setShot(s,rand(5,7),Math.random()<.5);}
function focus(getPos,dur,ti){if(!getPos||Cam.mode!=='auto')return;Cam.focus={get:getPos,until:dur,off:right(ti).multiplyScalar(pick([-1,1])*7).add(new V3(0,5,0)).addScaledVector(fwd(ti),-3)};}
function updCam(dt){
 if(Cam.focus){const F=Cam.focus;F.until-=dt;const tp=F.get().clone();camera.position.lerp(tp.clone().add(F.off),Math.min(1,dt*3.5));Cam.look.lerp(tp,Math.min(1,dt*6));if(F.until<=0){Cam.focus=null;nextShot();}}
 else{Cam.t+=dt;if(!Cam.shot||Cam.t>Cam.dur)nextShot();let {pos,look}=Cam.shot.fn(Cam.t);
  if(Cam.glide&&Cam.t<Cam.glide){const k=ease(Cam.t/Cam.glide);pos=Cam.from.pos.clone().lerp(pos,k);look=Cam.from.look.clone().lerp(look,k);}
  camera.position.copy(pos);Cam.look=(Cam.look||new V3()).copy(look);}
 if(Cam.shake>0){Cam.shake=Math.max(0,Cam.shake-dt*1.2);camera.position.add(new V3(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(Cam.shake*.35));}
 camera.lookAt(Cam.look);}
// sky
const PRE={dia:{sky:0x8fd3ff,sun:0xfff1d6,si:3.2,hs:0xe6f4ff,hg:0xc9a77a,hi:1.5,lamp:0,ex:1.15,sy:32},
 tarde:{sky:0xffb07a,sun:0xff9a52,si:2.3,hs:0xffd2ae,hg:0x9a6a5a,hi:1.1,lamp:.4,ex:1.1,sy:10},
 noite:{sky:0x1d2b4c,sun:0x9fb6ff,si:.6,hs:0x5a6f9f,hg:0x2a2633,hi:.75,lamp:1,ex:1.25,sy:26}};
const Sky={mode:P.get('time')||'auto',t:.05,period:360,rain:P.get('rain')==='1',rainAuto:P.get('rain')==null,rainL:0,nextR:rand(80,160)};
const cs={sky:new THREE.Color(),sun:new THREE.Color(),hs:new THREE.Color(),hg:new THREE.Color()},cn={si:3,hi:1.5,lamp:0,ex:1.1,sy:32};
function presetAt(){if(Sky.mode!=='auto')return [[PRE[Sky.mode],1]];const t=Sky.t%1,K=[[0,'dia'],[.42,'dia'],[.52,'tarde'],[.6,'noite'],[.88,'noite'],[.95,'tarde'],[1,'dia']];
 for(let i=0;i<K.length-1;i++)if(t>=K[i][0]&&t<=K[i+1][0]){const k=(t-K[i][0])/(K[i+1][0]-K[i][0]);return [[PRE[K[i][1]],1-k],[PRE[K[i+1][1]],k]];}return [[PRE.dia,1]];}
const rainN=1500,rainGeo=new THREE.BufferGeometry(),rainArr=new Float32Array(rainN*6);for(let i=0;i<rainN;i++){const x=rand(-25,25),y=rand(0,28),z=rand(-25,25);rainArr.set([x,y,z,x+.08,y-.8,z],i*6);}
rainGeo.setAttribute('position',new THREE.BufferAttribute(rainArr,3));const rainMat=new THREE.LineBasicMaterial({color:0xcfe3ff,transparent:true,opacity:0}),rain=new THREE.LineSegments(rainGeo,rainMat);rain.frustumCulled=false;scene.add(rain);
const starG=new THREE.BufferGeometry(),sa=new Float32Array(600);for(let i=0;i<200;i++){const a=rand(0,6.28),e=rand(.15,1.4);sa.set([Math.cos(a)*Math.cos(e)*150,Math.sin(e)*150,Math.sin(a)*Math.cos(e)*150],i*3);}starG.setAttribute('position',new THREE.BufferAttribute(sa,3));
const starM=new THREE.PointsMaterial({color:0xffffff,size:1.2,transparent:true,opacity:0,fog:false});scene.add(new THREE.Points(starG,starM));
let skyFirst=true;
function updSky(dt){if(Sky.mode==='auto')Sky.t+=dt/Sky.period;
 if(Sky.rainAuto){Sky.nextR-=dt;if(Sky.nextR<=0){Sky.rain=!Sky.rain;Sky.nextR=Sky.rain?rand(35,60):rand(100,220);}}
 Sky.rainL+=((Sky.rain?1:0)-Sky.rainL)*Math.min(1,dt*(skyFirst?100:.8));
 const tg={sky:new THREE.Color(0),sun:new THREE.Color(0),hs:new THREE.Color(0),hg:new THREE.Color(0)},tn={si:0,hi:0,lamp:0,ex:0,sy:0};
 for(const [p,w] of presetAt()){for(const k in tg)tg[k].add(new THREE.Color(p[k]).multiplyScalar(w));for(const k in tn)tn[k]+=p[k]*w;}
 const rl=Sky.rainL;tg.sky.lerp(new THREE.Color(0x7e8a98),rl*.55);tn.si*=1-rl*.5;tn.lamp=Math.max(tn.lamp,rl*.5);
 const a=skyFirst?1:Math.min(1,dt*1.5);skyFirst=false;for(const k in cs)cs[k].lerp(tg[k],a);for(const k in cn)cn[k]+=(tn[k]-cn[k])*a;
 scene.background.copy(cs.sky);scene.fog.color.copy(cs.sky);sun.color.copy(cs.sun);sun.intensity=cn.si;hemi.color.copy(cs.hs);hemi.groundColor.copy(cs.hg);hemi.intensity=cn.hi;renderer.toneMappingExposure=cn.ex;
 sun.position.set(18,cn.sy,10);for(const l of lamps){l.pl.intensity=cn.lamp*40;l.bulbM.emissiveIntensity=cn.lamp*3;}starM.opacity=clamp((cn.lamp-.5)*2,0,1)*(1-rl);
 floorMat.roughness=.92-rl*.45;rainMat.opacity=.55*rl;rain.visible=rl>.02;
 if(rain.visible){const c=Cam.look||new V3();rain.position.set(c.x,0,c.z);for(let i=0;i<rainN;i++){const o=i*6;rainArr[o+1]-=dt*26;rainArr[o+4]-=dt*26;if(rainArr[o+1]<0){const y=rand(24,30);rainArr[o+1]=y;rainArr[o+4]=y-.8;}}rainGeo.attributes.position.needsUpdate=true;}}
// rounds (auto-respawn so a 24h live never stops)
const Round={n:1,end:false,t:0,wins:[0,0,0,0]};
function newRound(){Round.n++;Round.end=false;for(const c of chars){Object.assign(c,{hp:c.max,bhp:c.bmax,dead:false,push:null,cel:0,st:'cover',tm:rand(.5,2)});c.root.position.set(0,0,0);c.up.rotation.x=0;c.head.material.rotation=0;c.head.material.color.setHex(0xffffff);refreshBarrier(c.ti);}toast('⚔️ Rodada '+Round.n);}
function checkRound(dt){if(Round.end){Round.t-=dt;if(Round.t<=0)newRound();return;}const al=chars.filter(c=>!c.dead);if(al.length>1)return;
 Round.end=true;Round.t=8;const w=al[0]||chars[0];Round.wins[w.ti]++;w.cel=7.5;Snd.play('win');cheer(w.ti);toast('🏆 Vitória do Time '+TEAMS[w.ti].name+'!');Cam.focus=null;setShot(mkShot('hero',w.ti),8,true);
 for(let i=0;i<40;i++)sprite({pos:charW(w.ti,2.5),tex:pick([TX.heart,TX.plus,TX.soft]),color:pick([0xe5484d,0x3b7be3,0x22a559,0xf2b233,0xffffff]),size:.35,life:2,vel:new V3(rand(-4,4),rand(5,9),rand(-4,4)),g:8,grow:1});}
// live hook
let toastT;function toast(s){const e=$('#toast');e.textContent=s;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2600);}
const ALIAS={curar:'heal',rose:'heal',rosa:'heal',granada:'grenade',avanco:'push','avanço':'push',cachorros:'dogs',dog:'dogs',torcedor:'join',fan:'join'};
const ICON={heal:'❤️ Curar',grenade:'💣 Granada',push:'🏃 Avanço',drone:'🚁 Drone',dogs:'🐕 Cachorros',join:'🙋 Torcedor'};
window.triggerLiveEvent=function(type,team,payload){payload=payload||{};type=String(type).toLowerCase();type=ALIAS[type]||type;
 let ti=typeof team==='string'&&isNaN(+team)?TEAMS.findIndex(t=>t.name.toLowerCase()===team.toLowerCase()||t.key===team.toLowerCase()):+team;if(!(ti>=0&&ti<4))ti=(Math.random()*4)|0;
 if(Round.end&&type!=='join')return false;const who=payload.user||payload.name;let a;
 if(type==='heal'){heal(ti);Cam.focus=null;if(Cam.mode==='auto')setShot(mkShot('hero',ti),3.2,true);}
 else if(type==='grenade'){a=grenade(ti,payload);a&&focus(a.pos,2.2,ti);}
 else if(type==='push'){a=push(ti,payload);if(a&&Cam.mode==='auto'){Cam.focus=null;setShot(mkShot('hero',ti),4.2,true);}}
 else if(type==='drone'){a=drone(ti,payload);a&&focus(a.pos,7.2,ti);}
 else if(type==='dogs'){a=dogs(ti,payload);a&&focus(a.pos,6.5,ti);}
 else if(type==='join'){addFan(ti,who||'@'+pick(NAMES),payload.avatarUrl||payload.avatar);Snd.play('join');if(!payload.silent&&Cam.mode==='auto'){Cam.focus=null;setShot(mkShot('hero',ti,1),2.8,true);}}
 else return false;
 if(!payload.silent&&!payload.mini)toast((who?who+' → ':'')+(ICON[type]||type)+' · '+TEAMS[ti].name);return true;};
let autoT=rand(18,28);function updAuto(dt){autoT-=dt;if(autoT>0||Round.end)return;autoT=rand(20,30);const al=chars.filter(c=>!c.dead);if(!al.length)return;const c=pick(al);Math.random()<.5?push(c.ti,{mini:true}):grenade(c.ti,{mini:true});}
// HUD
const hudEls=TEAMS.map(t=>{const d=document.createElement('div');d.className='tc';d.innerHTML='<div class="top"><img src="heads/'+t.key+'.png" alt=""><span class="w"></span></div><div class="bar"><i style="background:'+t.css+'"></i></div><div class="bar b"><i></i></div>';$('#hud').appendChild(d);return {d,hp:d.querySelector('.bar i'),b:d.querySelector('.b i'),w:d.querySelector('.w')};});
function updHud(){chars.forEach((c,i)=>{const h=hudEls[i];h.hp.style.width=(c.hp/c.max*100)+'%';h.b.style.width=(c.bhp/c.bmax*100)+'%';h.w.textContent=Round.wins[i]?'🏆'+Round.wins[i]:'';h.d.classList.toggle('dead',c.dead);});}
// panel
let selTeam=0;const mkBtns=(el,items,on)=>items.map(([lab,val])=>{const b=document.createElement('button');b.className='k';b.innerHTML=lab;b.onclick=()=>on(val,b);el.appendChild(b);return b;});
const mark=(bs,b)=>bs.forEach(x=>x.classList.toggle('on',x===b));
const tb=mkBtns($('#teamSeg'),TEAMS.map((t,i)=>['<span class="dot" style="background:'+t.css+'"></span>'+(i+1)+' '+t.name,i]),(v,b)=>{selTeam=v;mark(tb,b);});tb[0].classList.add('on');
mkBtns($('#acts'),[['❤️ Curar','heal'],['💣 Granada','grenade'],['🏃 Avanço','push'],['🚁 Drone','drone'],['🐕 Cachorros','dogs'],['🙋 +Torcedor','join']],v=>window.triggerLiveEvent(v,selTeam,{user:'@teste'}));
const camV=['auto','t0','t1','t2','t3','geral'],cb=mkBtns($('#camSeg'),[['Auto','auto'],['T1','t0'],['T2','t1'],['T3','t2'],['T4','t3'],['Geral','geral']],(v,b)=>{Cam.mode=v;Cam.focus=null;nextShot();mark(cb,b);});(cb[camV.indexOf(Cam.mode)]||cb[0]).classList.add('on');
const skyV=['auto','dia','tarde','noite'],sb=mkBtns($('#timeSeg'),[['Auto','auto'],['☀️ Dia','dia'],['🌇 Tarde','tarde'],['🌙 Noite','noite']],(v,b)=>{Sky.mode=v;mark(sb,b);});(sb[skyV.indexOf(Sky.mode)]||sb[0]).classList.add('on');
const rb=$('#rainBtn'),rbTxt=()=>rb.textContent='🌧 Chuva: '+(Sky.rainAuto?'auto':Sky.rain?'on':'off');rbTxt();rb.onclick=()=>{if(Sky.rainAuto){Sky.rainAuto=false;Sky.rain=true;}else if(Sky.rain)Sky.rain=false;else Sky.rainAuto=true;rbTxt();};
$('#sndBtn').onclick=e=>{Snd.unlock();Snd.setOn(!Snd.on);e.target.textContent='🔊 Som: '+(Snd.on?'on':'off');e.target.classList.toggle('on',Snd.on);};
const setLive=v=>{document.body.classList.toggle('live',v);setTimeout(resize,30);};$('#liveBtn').onclick=()=>setLive(true);$('#exitLive').onclick=()=>setLive(false);
addEventListener('keydown',e=>{if(e.key==='Escape')setLive(false);});let mt;addEventListener('mousemove',()=>{document.body.classList.add('mouse');clearTimeout(mt);mt=setTimeout(()=>document.body.classList.remove('mouse'),2000);});
$('#resetBtn').onclick=()=>newRound();if(P.get('live')==='1')setLive(true);
TEAMS.forEach((t,i)=>{for(let k=0;k<4;k++)addFan(i,'@'+pick(NAMES));bases[i].fans.forEach(f=>f.cheer=0);});
// loop
const clock=new THREE.Clock();let time=0,hudT=0;
function frame(){const dt=Math.min(.05,clock.getDelta());time+=dt;
 for(const c of chars)updChar(c,dt,time);for(let i=actors.length-1;i>=0;i--)if(!actors[i].upd(dt))actors.splice(i,1);
 updBullets(dt);updFx(dt);updFans(dt,time);updAuto(dt);checkRound(dt);updSky(dt);updCam(dt);
 for(const f of flags){const p=f.f.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=f.base[i*3];p.array[i*3+2]=Math.sin(time*4+x*4+f.ph)*.12*x;}p.needsUpdate=true;}
 hudT-=dt;if(hudT<=0){hudT=.2;updHud();}renderer.render(scene,camera);requestAnimationFrame(frame);}
window.__G={chars,bases,Cam,Sky,Round,renderer,setCam:m=>{Cam.mode=m;Cam.focus=null;nextShot();},setTime:m=>Sky.mode=m,setRain:v=>{Sky.rainAuto=false;Sky.rain=v;}};
requestAnimationFrame(frame);
