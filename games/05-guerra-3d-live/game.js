'use strict';
// ===== game.js: sound, fx, combat loop, scorestreaks =====
// ===== AudioEngine: real recorded SFX (sfx/*.mp3) -> AudioBuffers -> gain buses -> compressor -> master =====
const Snd={ctx:null,on:P.get('mute')!=='1',last:{},buf:{},ready:false,loaded:0,failed:[],voices:0,maxVoices:28,droneSeen:-1e9,loops:{},
 FILES:['rifle','minigun','shotgun','ak','dogs','drone','explosion','rain','ambience_day','ambience_night','cheer','heal'],
 WPN:['rifle','minigun','shotgun','ak'],
 VOL:{rifle:.42,minigun:.36,shotgun:.85,ak:.6,dogs:.8,explosion:1,cheer:.55,heal:.7},
 init(){if(this.ctx)return this.ctx;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;const c=this.ctx=new AC();
   this.m=c.createGain();this.m.gain.value=this.on?.8:0;const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.knee.value=8;comp.ratio.value=6;comp.attack.value=.003;comp.release.value=.2;
   this.m.connect(comp);comp.connect(c.destination);this.sfx=c.createGain();this.sfx.gain.value=1;this.sfx.connect(this.m);this.amb=c.createGain();this.amb.gain.value=1;this.amb.connect(this.m);
   this.load();}catch(e){this.ctx=null;}return this.ctx;},
 prefetch(){if(this.raw)return;this.raw={};this.FILES.forEach(n=>{this.raw[n]=fetch('sfx/'+n+'.mp3').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.arrayBuffer();}).catch(e=>null);});},
 load(){const c=this.ctx;this.prefetch();this.pending=Promise.all(this.FILES.map(n=>this.raw[n].then(ab=>{if(!ab)throw new Error('fetch');return new Promise((res,rej)=>{const p=c.decodeAudioData(ab,res,rej);if(p&&p.catch)p.catch(rej);});})
   .then(b=>{this.buf[n]=b;this.loaded++;}).catch(e=>{this.failed.push(n);}))).then(()=>{this.ready=true;this.startLoops();});return this.pending;},
 unlock(){const c=this.init();if(c&&c.state!=='running')c.resume().catch(()=>{});},
 setOn(v){this.on=v;const c=this.ctx;if(!c)return;const t=c.currentTime;this.m.gain.cancelScheduledValues(t);this.m.gain.setValueAtTime(this.m.gain.value,t);this.m.gain.linearRampToValueAtTime(v?.8:0,t+.25);},
 live(){return this.on&&this.ctx&&this.ctx.state==='running';},
 gap(k,ms){const n=performance.now();if(this.last[k]&&n-this.last[k]<ms)return false;this.last[k]=n;return true;},
 one(n,vol,rate,delay){const b=this.buf[n];if(!b||!this.live()||this.voices>=this.maxVoices)return;try{const c=this.ctx,s=c.createBufferSource(),g=c.createGain();
   s.buffer=b;s.playbackRate.value=rate||1;g.gain.value=(vol??1)*(this.VOL[n]??1);s.connect(g);g.connect(this.sfx);this.voices++;s.onended=()=>{this.voices--;try{g.disconnect();}catch(e){}};s.start(c.currentTime+(delay||0));}catch(e){}},
 shot(ti){const n=this.WPN[ti]||'rifle';if(!this.gap('w'+ti,n==='minigun'?55:n==='shotgun'?120:70))return;
   // fewer voices when the firefight is dense, so overlapping bursts never pile up / clip
   const busy=this.voices>16?.6:1;this.one(n,rand(.85,1)*busy,rand(.94,1.06));},
 startLoops(){const c=this.ctx;if(!c)return;for(const n of ['drone','rain','ambience_day','ambience_night']){const b=this.buf[n];if(!b||this.loops[n])continue;try{
   const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g);g.connect(this.amb);s.start();this.loops[n]={s,g,v:0};}catch(e){}}},
 fadeLoop(n,target,tc){const L=this.loops[n];if(!L||Math.abs(L.v-target)<.002)return;L.v=target;const t=this.ctx.currentTime;try{L.g.gain.cancelScheduledValues(t);L.g.gain.setTargetAtTime(target,t,tc);}catch(e){}},
 tick(){if(!this.ctx||!this.ready)return;try{
   const night=typeof presetAt==='function'?clamp(presetAt().reduce((s,[p,w])=>s+p.lamp*w,0),0,1):0,rl=typeof Sky!=='undefined'?Sky.rainL:0;
   this.fadeLoop('ambience_day',.22*(1-night)*(1-rl*.6),1.2);this.fadeLoop('ambience_night',.26*night*(1-rl*.5),1.2);
   this.fadeLoop('rain',.5*clamp(rl,0,1),.8);this.fadeLoop('drone',performance.now()-this.droneSeen<300?.45:0,.35);}catch(e){}},
 play(k){if(!this.live())return;
  if(k==='pew'){if(this.gap('dronegun',90))this.one('rifle',.45,rand(1.05,1.15));}
  else if(k==='boom'){if(this.gap(k,60))this.one('explosion',rand(.9,1),rand(.94,1.04));}
  else if(k==='pop'){if(this.gap(k,200))this.one('explosion',.55,.8);}
  else if(k==='bark'){if(this.gap(k,1500))this.one('dogs',1,rand(.95,1.05));}
  else if(k==='heal'){if(this.gap(k,200))this.one('heal',1,1);}
  else if(k==='drone')this.droneSeen=performance.now();
  else if(k==='win'){if(this.gap('cheer',300)){this.one('cheer',1,1);this.one('cheer',.7,.92,.35);}}
  else if(k==='join'){if(this.gap('cheer',900))this.one('cheer',.55,rand(.97,1.08));}}};
// 'hit' and 'throw' stay silent on purpose (the real gunshots + explosion carry the scene)
Snd.prefetch();setInterval(()=>Snd.tick(),120);
['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,()=>Snd.unlock(),{passive:true}));
window.Snd=Snd;
// fx sprites
const fx=[];
function sprite(o){if(fx.length>500)return;const m=new THREE.SpriteMaterial({map:o.tex||TX.soft,color:o.color??0xffffff,transparent:true,opacity:o.op??1,depthWrite:false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending});
 const s=new THREE.Sprite(m);s.position.copy(o.pos);s.scale.setScalar(o.size||1);scene.add(s);fx.push({s,age:0,life:o.life||.6,vel:o.vel||new V3(),g:o.g||0,s0:o.size||1,grow:o.grow??1.5,op:o.op??1});}
function updFx(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.age+=dt;const k=f.age/f.life;if(k>=1){scene.remove(f.s);f.s.material.dispose();fx.splice(i,1);continue;}
 f.vel.y-=f.g*dt;f.s.position.addScaledVector(f.vel,dt);f.s.scale.setScalar(f.s0*(1+(f.grow-1)*k));f.s.material.opacity=f.op*(1-k*k);}}
function explosion(p){Snd.play('boom');Cam.shake=.7;sprite({pos:p.clone().setY(p.y+.8),tex:TX.flash,size:5,life:.35,add:true,grow:1.4});
 for(let i=0;i<10;i++)sprite({pos:p.clone().add(new V3(rand(-.5,.5),rand(.3,1),rand(-.5,.5))),color:pick([0xff9a3c,0xffc94a,0xff6a2a]),size:rand(.8,1.4),life:rand(.3,.6),vel:new V3(rand(-3,3),rand(2,5),rand(-3,3)),add:true});
 for(let i=0;i<12;i++)sprite({pos:p.clone().add(new V3(rand(-.8,.8),rand(.2,1.2),rand(-.8,.8))),color:pick([0x9a9a9a,0xbdbdbd,0x7d7d7d]),size:rand(1,1.8),life:rand(1.2,2.2),vel:new V3(rand(-1,1),rand(.8,2),rand(-1,1)),grow:2.6,op:.8});
 for(let i=0;i<10;i++)sprite({pos:p.clone().setY(.6),color:0x6b4a2a,size:.25,life:.9,vel:new V3(rand(-5,5),rand(4,8),rand(-5,5)),g:16,grow:1});}
function smoke(p){for(let i=0;i<8;i++)sprite({pos:p.clone().add(new V3(rand(-.6,.6),rand(0,.8),rand(-.6,.6))),color:0xd6d6d6,size:rand(1,1.6),life:rand(1.5,2.5),vel:new V3(rand(-.5,.5),rand(.3,.9),rand(-.5,.5)),grow:2.4,op:.75});}
const spark=p=>{sprite({pos:p,tex:TX.flash,size:.55,life:.14,add:true});Snd.play('hit');};
// bullets (pooled)
const bGeo=new THREE.BoxGeometry(.08,.08,.75),bMats=TEAMS.map(t=>new THREE.MeshBasicMaterial({color:new THREE.Color(t.color).lerp(new THREE.Color(0xfff3a0),.6)})),bullets=[],bPool=[];
function shoot(from,to,ti,onHit,speed){const m=bPool.pop()||new THREE.Mesh(bGeo,bMats[0]);m.material=bMats[ti];m.position.copy(from);m.lookAt(to);scene.add(m);bullets.push({m,from:from.clone(),to:to.clone(),t:0,d:from.distanceTo(to)/(speed||48),onHit});}
function updBullets(dt){for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.t+=dt;const k=Math.min(1,b.t/b.d);b.m.position.lerpVectors(b.from,b.to,k);if(k>=1){scene.remove(b.m);bPool.push(b.m);bullets.splice(i,1);b.onHit&&b.onHit(b.to);}}}
// damage
function refreshBarrier(ti){const b=bases[ti],c=chars[ti],n=Math.ceil(b.blocks.length*c.bhp/c.bmax);b.blocks.forEach((m,i)=>{const vis=i>=b.blocks.length-n;if(m.visible&&!vis)for(let k=0;k<4;k++)sprite({pos:m.getWorldPosition(new V3()),color:0x8a6a4a,size:.3,life:.8,vel:new V3(rand(-3,3),rand(2,5),rand(-3,3)),g:14,grow:1});m.visible=vis;});}
function damage(ti,dc,db){const c=chars[ti];if(c.dead||Round.end)return;if(db){if(c.bhp>0){c.bhp=Math.max(0,c.bhp-db);refreshBarrier(ti);}else dc+=db*.5;}
 if(dc){c.hp=Math.max(0,c.hp-dc);if(c.hp<=0)kill(c);}}
function kill(c){c.dead=true;c.deadT=0;c.push=null;Snd.play('pop');smoke(charW(c.ti,1));toast('💥 Time '+TEAMS[c.ti].name+' caiu!');}
const aliveEnemies=ti=>chars.filter(c=>!c.dead&&c.ti!==ti).map(c=>c.ti);
const flashM=new THREE.SpriteMaterial({map:TX.flash,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
const WPN=[{n:5,iv:.13,d:1.8},{n:10,iv:.065,d:.9},{n:2,iv:.45,d:.75,pel:4},{n:6,iv:.11,d:1.6}];
function fire(c,mult){const wp=WPN[c.ti],t=c.target;if(t<0||chars[t].dead)return;const from=c.w.userData.mz.getWorldPosition(new V3()),tc=chars[t];
 for(let k=0;k<(wp.pel||1);k++){let to,bar=false;const exposed=tc.crouch<.5||!!tc.push;
  if(Math.random()<.12){shoot(from,charW(t,rand(2.5,4)).add(new V3(rand(-3,3),0,rand(-3,3))),c.ti,null);continue;}
  if(tc.bhp>0&&(!exposed||Math.random()<.3)){to=barrierW(t);bar=true;}else to=charW(t);
  if(wp.pel)to.add(new V3(rand(-.4,.4),rand(-.3,.3),rand(-.4,.4)));
  const dmg=wp.d*(mult||1);shoot(from,to,c.ti,p=>{spark(p);bar?damage(t,0,dmg*1.2):damage(t,dmg,0);});}
 Snd.shot(c.ti);const f=new THREE.Sprite(flashM);f.position.copy(from);f.scale.setScalar(rand(.5,.8));scene.add(f);setTimeout(()=>scene.remove(f),55);c.w.position.z=.34;}
// character AI: crouch -> peek -> burst -> crouch
const tmpV=new V3();
function applyPose(c){c.legs.scale.y=1-.5*c.crouch;c.up.position.y=-.26*c.crouch;c.head.position.y=1.32+Math.sin(performance.now()/300+c.ti)*.015;}
function updChar(c,dt,time){
 if(c.dead){c.deadT+=dt;c.up.rotation.x=Math.max(-1.35,c.up.rotation.x-dt*4);c.root.position.y=Math.max(-.35,c.root.position.y-dt);c.head.material.rotation=Math.min(1.3,c.deadT*4);c.head.material.color.setHex(0xb0b0b0);return;}
 if(c.cel>0){c.cel-=dt;c.root.position.y=Math.abs(Math.sin(time*8))*.6;c.crouch+=(0-c.crouch)*Math.min(1,dt*10);c.root.rotation.y+=dt*3;applyPose(c);return;}
 let want=1;
 if(c.push){const p=c.push;p.t+=dt;want=0;
  if(p.ph===0){const k=ease(Math.min(1,p.t/.75));c.root.position.z=k*p.dist;c.root.position.y=Math.sin(k*Math.PI)*(p.mini?.4:1);if(p.t>=.75){p.ph=1;p.t=0;}}
  else if(p.ph===1){c.root.position.y=0;p.sh-=dt;if(p.sh<=0){p.sh=p.mini?.25:.08;const e=aliveEnemies(c.ti);if(e.length){c.target=pick(e);fire(c,p.mini?1:2.4);}}if(p.t>=p.dur){p.ph=2;p.t=0;}}
  else{const k=ease(Math.min(1,p.t/.7));c.root.position.z=(1-k)*p.dist;c.root.position.y=Math.sin(k*Math.PI)*.6;if(p.t>=.7){c.push=null;c.root.position.set(0,0,0);c.st='cover';c.tm=rand(1,2);}}}
 else{c.tm-=dt;
  if(c.st==='cover'){if(c.tm<=0){const e=aliveEnemies(c.ti);if(e.length){c.target=pick(e);c.st='rise';c.tm=.28;}else c.tm=1;}}
  else if(c.st==='rise'){want=0;if(c.tm<=0){c.st='fire';c.shots=WPN[c.ti].n+((Math.random()*3)|0);c.st2=0;}}
  else if(c.st==='fire'){want=0;c.st2-=dt;if(c.st2<=0){if(chars[c.target].dead){c.st='lower';c.tm=.2;}else{fire(c);c.shots--;c.st2=WPN[c.ti].iv;if(c.shots<=0){c.st='lower';c.tm=.25;}}}}
  else if(c.st==='lower'){want=0;if(c.tm<=0){c.st='cover';c.tm=rand(1.2,3.4);}}}
 c.crouch+=(want-c.crouch)*Math.min(1,dt*11);
 if(c.target>=0){const l=bases[c.ti].g.worldToLocal(chars[c.target].root.getWorldPosition(tmpV).clone()).sub(c.root.position);c.yaw+=(Math.atan2(l.x,l.z)-c.yaw)*Math.min(1,dt*8);}
 c.root.rotation.y=c.yaw;c.w.position.z+=(.42-c.w.position.z)*Math.min(1,dt*14);if(c.w.userData.rot&&(c.st==='fire'||c.push))c.w.userData.rot.rotation.z+=dt*30;
 c.bhp=Math.min(c.bmax,c.bhp+dt*.35);applyPose(c);}
// fans on bleachers
const NAMES=['ana','leo','biel','duda','rafa','juju','caio','bia','teo','lari','gui','mel','davi','nina','vini','luna'];
function avatarTex(name,url,col){const t=ctex(128,128,g=>{const h=(name.charCodeAt(1)*47)%360,gr=g.createLinearGradient(0,0,128,128);gr.addColorStop(0,'hsl('+h+',80%,68%)');gr.addColorStop(1,'hsl('+(h+40)+',75%,52%)');
 g.fillStyle=col;g.beginPath();g.arc(64,64,64,0,7);g.fill();g.fillStyle=gr;g.beginPath();g.arc(64,64,57,0,7);g.fill();g.fillStyle='#fff';g.font='800 56px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(name.replace('@','').slice(0,1).toUpperCase(),64,68);});
 if(url){const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{const g=t.image.getContext('2d');g.save();g.beginPath();g.arc(64,64,57,0,7);g.clip();g.drawImage(img,7,7,114,114);g.restore();t.needsUpdate=true;};img.src=url;}return t;}
const fanGeo=new THREE.CapsuleGeometry(.17,.22,4,8);
function addFan(ti,name,url){const b=bases[ti];if(b.fans.length>=b.seats.length){const o=b.fans.shift();b.bl.remove(o.g);o.s.material.map.dispose();o.s.material.dispose();}
 const used=new Set(b.fans.map(f=>f.seat));let seat=b.seats.findIndex((s,i)=>!used.has(i));if(seat<0)seat=0;
 const g=new THREE.Group();g.position.copy(b.seats[seat]);b.bl.add(g);mesh(fanGeo,TEAMS[ti].color,g,0,.3,0);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:avatarTex(name,url,TEAMS[ti].css),transparent:true,alphaTest:.1}));s.center.set(.5,0);s.scale.set(.85,.85,1);s.position.y=.5;g.add(s);
 b.fans.push({g,s,seat,ph:rand(0,6),cheer:2.5,name});}
function updFans(dt,time){for(const b of bases)for(const f of b.fans){f.cheer=Math.max(0,f.cheer-dt);f.g.position.y=b.seats[f.seat].y+Math.abs(Math.sin(time*(f.cheer>0?9:2.2)+f.ph))*(f.cheer>0?.35:.06);}}
const cheer=ti=>{for(const f of bases[ti].fans)f.cheer=2.2;};
// scorestreaks
const actors=[];
function enemyOf(ti,o){return o.target!=null&&chars[o.target]&&!chars[o.target].dead&&o.target!==ti?o.target:pick(aliveEnemies(ti));}
function grenade(ti,o){const c=chars[ti];if(c.dead)return;const e=enemyOf(ti,o);if(e==null)return;
 const g=new THREE.Group();mesh(GEO.sph,0x4b7a3a,g,0,0,0,.24,.28,.24);bx(g,0x888888,0,.28,0,.08,.12,.08);scene.add(g);
 const from=c.w.getWorldPosition(new V3()).add(new V3(0,.5,0)),to=bases[e].bar.localToWorld(new V3(rand(-1,1),0,rand(-1.6,-.6))).setY(.25);
 c.crouch=0;Snd.play('throw');let t=0;const a={upd(dt){t+=dt;const k=Math.min(1,t/1.25);g.position.lerpVectors(from,to,k);g.position.y+=Math.sin(k*Math.PI)*7;g.rotation.x+=dt*10;
  if(k>=1){scene.remove(g);if(o.mini){smoke(to);damage(e,10,20);}else{explosion(to);damage(e,chars[e].crouch>.5?60:95,130);}cheer(ti);return false;}return true;},pos:()=>g.position};
 actors.push(a);return a;}
function push(ti,o){const c=chars[ti];if(c.dead||c.push)return;c.push={ph:0,t:0,dist:o.mini?2.2:5.5,dur:o.mini?1.2:2.6,sh:0,mini:o.mini};cheer(ti);return {pos:()=>c.root.getWorldPosition(new V3())};}
function drone(ti,o){const en=aliveEnemies(ti);if(!en.length)return;const g=new THREE.Group();rbox(g,TEAMS[ti].color,0,0,0,.8,.22,.8,.08);mesh(GEO.sph,0x222222,g,0,-.15,.25,.12);const rots=[];
 for(const [x,z] of [[-.6,-.6],[.6,-.6],[-.6,.6],[.6,.6]]){bx(g,0x333333,x/2,0,z/2,.1,.06,.85).rotation.y=Math.atan2(x,z);rots.push(mesh(GEO.cyl,M(0xeeeeee,{transparent:true,opacity:.7}),g,x,.14,z,.38,.02,.38));}scene.add(g);
 const pts=[bases[ti].g.position.clone().setY(1)];for(const e of en)pts.push(bases[e].bar.localToWorld(new V3(0,0,-1)).setY(6));pts.push(bases[ti].g.position.clone().setY(7));
 const dur=7.5;let t=0,sh=0;g.position.copy(pts[0]);const a={upd(dt){t+=dt;const k=Math.min(1,t/dur),seg=k*(pts.length-1),i=Math.min(pts.length-2,Math.floor(seg)),f=ease(Math.min(1,seg-i));
  const prev=g.position.clone();g.position.lerpVectors(pts[i],pts[i+1],f);g.position.y+=Math.sin(t*3)*.3;const v=g.position.clone().sub(prev);g.rotation.z=-v.x*1.5;g.rotation.x=v.z*1.5;
  for(const r of rots)r.rotation.y+=dt*40;Snd.play('drone');sh-=dt;const e=en[Math.min(en.length-1,Math.max(0,i))];
  if(t>1&&k<.92&&sh<=0&&!chars[e].dead){sh=.12;const ex=chars[e].crouch<.5||Math.random()<.5,to=ex?charW(e):barrierW(e);shoot(g.position.clone().add(new V3(0,-.2,0)),to,ti,p=>{spark(p);ex?damage(e,3.5,0):damage(e,1,3);},55);Snd.play('pew');}
  if(k>=1){scene.remove(g);return false;}return true;},pos:()=>g.position};actors.push(a);cheer(ti);return a;}
function buildDog(col){const g=new THREE.Group(),fur=pick([0xc88a4a,0xf2e2c8,0x6b4a33,0xe0b070]),body=new THREE.Group();g.add(body);
 rbox(body,fur,0,.55,0,.42,.38,.85,.15);const h=new THREE.Group();h.position.set(0,.85,.45);body.add(h);rbox(h,fur,0,0,0,.36,.34,.36,.12);rbox(h,0x3a2a20,0,-.05,.22,.18,.14,.16,.05);mesh(GEO.sph,0x111111,h,0,0,.31,.04);
 for(const s of [-1,1]){bx(h,0x5a3a26,s*.17,.12,-.05,.08,.22,.14).rotation.z=s*.4;mesh(GEO.sph,0x111111,h,s*.09,.08,.18,.035);}
 mesh(new THREE.TorusGeometry(.17,.05,6,14),col,body,0,.72,.32).rotation.x=Math.PI/2;const tail=bx(body,fur,0,.75,-.48,.08,.08,.32);tail.rotation.x=-.8;
 const legs=[];for(const [x,z] of [[-.13,.28],[.13,.28],[-.13,-.28],[.13,-.28]]){const l=new THREE.Group();l.position.set(x,.4,z);body.add(l);bx(l,fur,0,-.18,0,.11,.36,.11);legs.push(l);}g.userData={legs,tail,body};return g;}
function dogs(ti,o){const e=enemyOf(ti,o);if(e==null)return;const pack=[],start=bases[ti].bar.localToWorld(new V3(0,0,1)),goal=bases[e].bar.localToWorld(new V3(0,0,.4));
 for(let i=0;i<3;i++){const d=buildDog(TEAMS[ti].color);d.position.copy(start).add(new V3(rand(-1,1),0,rand(-1,1)));scene.add(d);pack.push({d,off:new V3(rand(-1.2,1.2),0,rand(-.8,.8)),sp:rand(8,10)});}
 let t=0,ph=0,tick=0;Snd.play('bark');const a={upd(dt){t+=dt;
  for(const p of pack){const ud=p.d.userData,tgt=(ph===2?start:goal).clone().add(p.off),dir=tgt.clone().sub(p.d.position);dir.y=0;const dist=dir.length();
   if(ph!==1&&dist>.3){dir.normalize();p.d.position.addScaledVector(dir,Math.min(dist,p.sp*dt));p.d.rotation.y=Math.atan2(dir.x,dir.z);ud.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*22+(i%2?Math.PI:0))*.8);ud.body.position.y=Math.abs(Math.sin(t*22))*.1;}
   else if(ph===1){ud.body.position.y=Math.abs(Math.sin(t*12+p.sp))*.45;}
   ud.tail.rotation.y=Math.sin(t*25)*.6;}
  if(ph===0&&(t>6||pack.every(p=>p.d.position.distanceTo(goal.clone().add(p.off))<.5))){ph=1;t=0;}
  if(ph===1){tick-=dt;if(tick<=0){tick=.3;Snd.play('bark');damage(e,5.5,3);sprite({pos:goal.clone().setY(1.2).add(new V3(rand(-1,1),0,rand(-1,1))),tex:TX.flash,size:.7,life:.2,add:true});}if(t>3.2){ph=2;t=0;}}
  if(ph===2&&t>3.5){for(const p of pack){smoke(p.d.position);scene.remove(p.d);}return false;}return true;},pos:()=>pack[0].d.position};actors.push(a);cheer(ti);return a;}
function heal(ti){const c=chars[ti];if(c.dead)return;c.hp=Math.min(c.max,c.hp+120);c.bhp=Math.min(c.bmax,c.bhp+80);refreshBarrier(ti);Snd.play('heal');cheer(ti);
 for(let i=0;i<18;i++)sprite({pos:charW(ti,rand(.5,2.5)).add(new V3(rand(-1,1),0,rand(-1,1))),tex:i%2?TX.heart:TX.plus,color:i%3?0x34d17a:0xffc94a,size:rand(.35,.6),life:rand(1.2,1.8),vel:new V3(rand(-.3,.3),rand(1.5,2.6),rand(-.3,.3)),grow:1.2});}
