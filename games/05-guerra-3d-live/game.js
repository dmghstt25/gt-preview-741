'use strict';
// ===== game.js: audio mix + foley, fx, fighter state machine, mascots, aerials, bombs, fans =====
const Snd={ctx:null,on:P.get('mute')!=='1',last:{},buf:{},ready:false,loaded:0,failed:[],voices:0,maxVoices:32,droneSeen:-1e9,loops:{},
 FILES:['rifle','minigun','shotgun','ak','dogs','drone','explosion','rain','ambience_day','ambience_night','cheer','heal'],WPN:['rifle','minigun','shotgun','ak'],
 VOL:{rifle:.62,minigun:.5,shotgun:1,ak:.8,dogs:.95,explosion:1.25,cheer:.8,heal:.8},
 init(){if(this.ctx)return this.ctx;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;const c=this.ctx=new AC();
  this.m=c.createGain();this.m.gain.value=this.on?.95:0;const comp=c.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=6;comp.ratio.value=4;comp.attack.value=.002;comp.release.value=.18;
  this.m.connect(comp);comp.connect(c.destination);this.sfx=c.createGain();this.sfx.connect(this.m);this.amb=c.createGain();this.amb.connect(this.m);
  const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;this.nbuf=nb;this.load();}catch(e){this.ctx=null;}return this.ctx;},
 prefetch(){if(this.raw)return;this.raw={};this.FILES.forEach(n=>{this.raw[n]=fetch('sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);});},
 load(){const c=this.ctx;this.prefetch();this.pending=Promise.all(this.FILES.map(n=>this.raw[n].then(ab=>{if(!ab)throw 0;return new Promise((res,rej)=>{const p=c.decodeAudioData(ab,res,rej);if(p&&p.catch)p.catch(rej);});})
  .then(b=>{this.buf[n]=b;this.loaded++;}).catch(()=>this.failed.push(n)))).then(()=>{this.ready=true;this.startLoops();});return this.pending;},
 unlock(){const c=this.init();if(c&&c.state!=='running')c.resume().catch(()=>{});},
 setOn(v){this.on=v;const c=this.ctx;if(!c)return;const t=c.currentTime;this.m.gain.cancelScheduledValues(t);this.m.gain.setValueAtTime(this.m.gain.value,t);this.m.gain.linearRampToValueAtTime(v?.95:0,t+.25);},
 live(){return this.on&&this.ctx&&this.ctx.state==='running';},
 gap(k,ms){const n=performance.now();if(this.last[k]&&n-this.last[k]<ms)return false;this.last[k]=n;return true;},
 one(n,vol,rate,delay){const b=this.buf[n];if(!b||!this.live()||this.voices>=this.maxVoices)return;try{const c=this.ctx,s=c.createBufferSource(),g=c.createGain();
  s.buffer=b;s.playbackRate.value=rate||1;g.gain.value=(vol??1)*(this.VOL[n]??1);s.connect(g);g.connect(this.sfx);this.voices++;s.onended=()=>{this.voices--;try{g.disconnect();}catch(e){}};s.start(c.currentTime+(delay||0));}catch(e){}},
 tone(type,f0,f1,dur,vol,delay){if(!this.live())return;const c=this.ctx,t=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.005);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(this.sfx);o.start(t);o.stop(t+dur+.02);},
 noise(dur,vol,ft,f0,f1,q,delay){if(!this.live())return;const c=this.ctx,t=c.currentTime+(delay||0),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nbuf;f.type=ft;f.Q.value=q||1;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1||f0),t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(this.sfx);s.start(t,Math.random());s.stop(t+dur+.02);},
 shot(ti){const n=this.WPN[ti];if(!this.gap('w'+ti,n==='minigun'?55:n==='shotgun'?150:70))return;this.one(n,rand(.88,1)*(this.voices>18?.65:1),rand(.95,1.05));if(n==='shotgun')this.tone('sine',90,40,.18,.35);},
 boom(big){if(!this.gap('boom',60))return;this.one('explosion',big?1:.7,rand(.9,1.03));this.tone('sine',72,26,1.1,big?1.1:.6);this.noise(.9,big?.55:.3,'lowpass',700,90,.7);this.noise(1.4,.18,'bandpass',2500,800,.8,.25);},
 pin(){this.tone('square',3300,3100,.025,.22);this.tone('triangle',5200,5000,.02,.18,.035);this.tone('sine',2650,2600,.35,.12,.05);},
 whoosh(){this.noise(.5,.6,'bandpass',350,1900,1.4);},
 magOut(){this.noise(.05,.5,'highpass',2400);this.tone('sine',170,90,.09,.5);},
 magIn(){this.noise(.03,.7,'highpass',3200);this.tone('square',950,600,.03,.2);this.tone('sine',210,120,.07,.55,.02);},
 rack(){this.noise(.04,.6,'highpass',2800);this.tone('square',700,500,.03,.18);this.noise(.04,.7,'highpass',3500,3500,1,.13);this.tone('sine',2400,2300,.15,.06,.14);},
 casing(){if(this.gap('cas',90))this.tone('sine',rand(3800,5200),rand(3600,5000),.09,.04,rand(.2,.4));},
 bark(ti){const r=([1.4,.78,1.02,.62,1.55][ti])||1;if(this.gap('bark'+ti,500))this.one('dogs',1,r*rand(.95,1.05));if(ti===3){this.tone('sawtooth',85,55,.7,.25);this.noise(.7,.35,'lowpass',380,140,2);}if(ti===1)this.tone('sawtooth',120,80,.3,.12);},
 squawk(ti){if(!this.gap('sq',700))return;if(ti===0){for(let i=0;i<3;i++)this.tone('square',520,340,.09,.12,i*.12);}else if(ti===1){this.tone('sawtooth',2100,1300,.45,.16);this.tone('sawtooth',2300,1500,.3,.1,.5);}else if(ti===3){this.tone('sawtooth',110,60,1,.35);this.noise(1,.5,'lowpass',900,200,1.5);}},
 fire(){if(this.gap('fire',250))this.noise(.6,.4,'bandpass',600,1400,.7);},
 cheer(v){if(this.gap('cheer',700)){this.one('cheer',v||1,rand(.96,1.06));if((v||1)>1)this.one('cheer',.6,.9,.3);}},
 startLoops(){const c=this.ctx;if(!c)return;for(const n of ['drone','rain','ambience_day','ambience_night']){const b=this.buf[n];if(!b||this.loops[n])continue;try{const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g);g.connect(this.amb);s.start();this.loops[n]={s,g,v:0};}catch(e){}}},
 fadeLoop(n,v,tc){const L=this.loops[n];if(!L||Math.abs(L.v-v)<.002)return;L.v=v;const t=this.ctx.currentTime;try{L.g.gain.cancelScheduledValues(t);L.g.gain.setTargetAtTime(v,t,tc);}catch(e){}},
 tick(){if(!this.ctx||!this.ready)return;try{const night=clamp(Sky.night||0,0,1),rl=Sky.rainL;this.fadeLoop('ambience_day',.32*(1-night)*(1-rl*.5),1.2);this.fadeLoop('ambience_night',.34*night*(1-rl*.4),1.2);
  this.fadeLoop('rain',.75*clamp(rl,0,1),.8);this.fadeLoop('drone',performance.now()-this.droneSeen<300?.55:0,.35);}catch(e){}}};
Snd.prefetch();setInterval(()=>Snd.tick(),120);['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,()=>Snd.unlock(),{passive:true}));window.Snd=Snd;
// ---------- fx ----------
const fx=[];
function sprite(o){if(fx.length>650)return;const m=new THREE.SpriteMaterial({map:o.tex||FX.soft,color:o.color??0xffffff,transparent:true,opacity:o.op??1,depthWrite:false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,rotation:rand(0,6)});
 const s=new THREE.Sprite(m);s.position.copy(o.pos);s.scale.setScalar(o.size||1);scene.add(s);fx.push({s,age:0,life:o.life||.6,vel:o.vel||new V3(),g:o.g||0,s0:o.size||1,grow:o.grow??1.5,op:o.op??1,floor:o.g>0});}
const rings=[];function shock(p,col,size){const m=new THREE.Mesh(new THREE.RingGeometry(.6,1,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.position.copy(p).setY(.15);scene.add(m);rings.push({m,t:0,size});}
function updFx(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.age+=dt;const k=f.age/f.life;if(k>=1){scene.remove(f.s);f.s.material.dispose();fx.splice(i,1);continue;}
 f.vel.y-=f.g*dt;f.s.position.addScaledVector(f.vel,dt);if(f.floor&&f.s.position.y<.05){f.s.position.y=.05;f.vel.multiplyScalar(.3);}f.s.scale.setScalar(f.s0*(1+(f.grow-1)*k));f.s.material.opacity=f.op*(1-k*k);}
 for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.t+=dt;r.m.scale.setScalar(1+r.t*r.size*2.5);r.m.material.opacity=.8*(1-r.t/.7);if(r.t>.7){scene.remove(r.m);r.m.geometry.dispose();r.m.material.dispose();rings.splice(i,1);}}
 for(let i=props.length-1;i>=0;i--){const p=props[i];p.t+=dt;p.v.y-=14*dt;p.m.position.addScaledVector(p.v,dt);p.m.rotation.x+=p.sp*dt;p.m.rotation.z+=p.sp*.7*dt;if(p.m.position.y<.04){p.m.position.y=.04;p.v.multiplyScalar(-.25);p.v.y=Math.abs(p.v.y);p.sp*=.5;}if(p.t>p.life){scene.remove(p.m);props.splice(i,1);}}}
// v15: free GPU memory of one-shot props (aerials, pets, bomb projectiles) so a 24h live does not slowly fill the GPU. Shared/cached geometry and materials are kept.
function freeObj(o){if(!o)return;const kG=new Set([...Object.values(GEO),...Object.values(tbc),...Object.values(rbc)]),kM=new Set([...Object.values(mc),...Object.values(PBRc),...Object.values(MAT)]);
 if(window.__KK)for(const k in __KK.pets)__KK.pets[k].scene.traverse(m=>{if(m.geometry)kG.add(m.geometry);});
 o.traverse(m=>{if(!(m.isMesh||m.isLine||m.isPoints))return;if(m.geometry&&!m.isSkinnedMesh&&!kG.has(m.geometry)&&!m.geometry.userData.keep)m.geometry.dispose();
  (Array.isArray(m.material)?m.material:[m.material]).forEach(x=>{if(x&&!kM.has(x)&&!(x.userData&&x.userData.keep))x.dispose();});});}
const props=[];function dropProp(obj,pos,v,life){const m=obj.clone();m.position.copy(pos);m.visible=true;scene.add(m);props.push({m,v,sp:rand(4,10),t:0,life:life||3});}
const casingM=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.06,6),new THREE.MeshStandardMaterial({color:0xd8a840,metalness:.9,roughness:.3}));
const scorches=[];
const BOOMC=[[0xff7a3a,0xd63a32,0x8a3a2a],[0xffe07a,0xf2c14e,0xc9a040],[0xd8ff6a,0x6aa83a,0x5a7a2a],[0xffffff,0xffb060,0x9aa0a8],[0xffb6e0,0xff4fa8,0xff8ec8]];
function explosion(p,ti,big){const C=BOOMC[ti??0];Snd.boom(big!==false,p);for(const c of chars){if(c.dead||c.ctl)continue;const d=c.root.getWorldPosition(new V3()).setY(0).distanceTo(p.clone().setY(0));if(d<6.5&&Math.random()<.7)evade(c,p);}Cam.shake=Math.max(Cam.shake,big===false?.35:.9);
 sprite({pos:p.clone().setY(p.y+.9),tex:FX.flash,size:big===false?3:7,life:.4,add:true,grow:1.5});shock(p,C[0],big===false?1:2.2);
 for(let i=0;i<14;i++)sprite({pos:p.clone().add(new V3(rand(-.6,.6),rand(.3,1.2),rand(-.6,.6))),tex:FX.smoke,color:pick([C[0],C[1],0xffc94a]),size:rand(1,1.8),life:rand(.35,.7),vel:new V3(rand(-3,3),rand(2,5),rand(-3,3)),add:true});
 for(let i=0;i<16;i++)sprite({pos:p.clone().add(new V3(rand(-1,1),rand(.2,1.4),rand(-1,1))),tex:FX.smoke,color:pick([C[2],0x6e6a64,0x8a847c]),size:rand(1.4,2.4),life:rand(1.6,3),vel:new V3(rand(-1,1),rand(.8,2.2),rand(-1,1)),grow:2.8,op:.85});
 for(let i=0;i<22;i++)sprite({pos:p.clone().setY(.5),tex:FX.smoke,color:pick([0x4a3826,0x5b4631,0x3a2a1c]),size:rand(.2,.45),life:rand(.9,1.4),vel:new V3(rand(-6,6),rand(5,10),rand(-6,6)),g:18,grow:1,op:1});
 if(ti===1)for(let i=0;i<16;i++)sprite({pos:p.clone().setY(1),tex:i%2?FX.dollar:FX.star,color:0xffe07a,size:rand(.4,.7),life:rand(1,1.8),vel:new V3(rand(-4,4),rand(3,7),rand(-4,4)),g:5,grow:1,add:true});
 const s=decal(scorchMat,p.x,p.z,rand(1.8,2.5));scorches.push(s);if(scorches.length>14){const o=scorches.shift();scene.remove(o);o.geometry.dispose();}}
const smoke=(p,col)=>{for(let i=0;i<8;i++)sprite({pos:p.clone().add(new V3(rand(-.6,.6),rand(0,.8),rand(-.6,.6))),tex:FX.smoke,color:col||0xd6d6d6,size:rand(1,1.6),life:rand(1.4,2.4),vel:new V3(rand(-.5,.5),rand(.3,.9),rand(-.5,.5)),grow:2.4,op:.8});};
const dust=(p,n)=>{for(let i=0;i<(n||5);i++)sprite({pos:p.clone().add(new V3(rand(-.3,.3),.15,rand(-.3,.3))),tex:FX.smoke,color:0x9a8268,size:rand(.4,.8),life:rand(.5,.9),vel:new V3(rand(-1,1),rand(.4,1.2),rand(-1,1)),grow:2,op:.7});};
const spark=p=>sprite({pos:p,tex:FX.flash,size:.5,life:.12,add:true});
// bullets (pooled tracers)
const bGeo=new THREE.BoxGeometry(.05,.05,.8),bMats=TEAMS.map(t=>new THREE.MeshBasicMaterial({color:new THREE.Color(t.color).lerp(new THREE.Color(0xfff3a0),.65)})),bullets=[],bPool=[];
function shoot(from,to,ti,onHit,speed){const m=bPool.pop()||new THREE.Mesh(bGeo,bMats[0]);m.material=bMats[ti];m.position.copy(from);m.lookAt(to);scene.add(m);bullets.push({m,from:from.clone(),to:to.clone(),t:0,d:from.distanceTo(to)/(speed||45),onHit});}
function updBullets(dt){for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.t+=dt;const k=Math.min(1,b.t/b.d);b.m.position.lerpVectors(b.from,b.to,k);if(k>=1){scene.remove(b.m);bPool.push(b.m);bullets.splice(i,1);b.onHit&&b.onHit(b.to);}}}
// ---------- damage / rounds ----------
function refreshBarrier(ti){const b=bases[ti],c=chars[ti],n=Math.ceil(b.blocks.length*c.bhp/c.bmax);b.blocks.forEach((m,i)=>{const vis=i>=b.blocks.length-n;if(m.visible&&!vis)for(let k=0;k<4;k++)sprite({pos:m.getWorldPosition(new V3()),tex:FX.smoke,color:0x6a5040,size:.3,life:.8,vel:new V3(rand(-3,3),rand(2,5),rand(-3,3)),g:14,grow:1});m.visible=vis;});}
function damage(ti,dc,db){const c=chars[ti];if(c.dead||Round.end)return;if(db){if(c.bhp>0){c.bhp=Math.max(0,c.bhp-db);refreshBarrier(ti);}else dc+=db*.5;}
 if(dc){c.hp=Math.max(0,c.hp-dc);if(dc>30&&!c.ctl&&!['HURT','MOVE','EVADE'].includes(c.state)){c.path=null;setState(c,'HURT');}if(c.hp<=0)kill(c);}}
// Etapa 3: HP 0 -> DOWNED (60s to receive CURAR) -> ELIMINATED. Downed leaders count as "dead" for targeting so nobody shoots a body.
function kill(c){if(c.downed||c.elim)return;c.dead=true;c.downed=true;c.downT=60;c.deadT=0;c.ctl=null;c.emote=null;c.path=null;c.hop=0;setState(c,'KO');Snd.downed(charW(c.ti,1));smoke(charW(c.ti,1));ticker('⚠️ '+TEAMS[c.ti].name+' CAÍDO! 60s PRA CURAR!',c.ti);if(typeof onDowned==='function')onDowned(c);}
function eliminate(c){if(!c.downed)return;c.downed=false;c.elim=true;c.downT=0;c.elimAt=performance.now();Snd.elim(charW(c.ti,1));smoke(charW(c.ti,.5),0x4a4a4a);ticker('💀 '+TEAMS[c.ti].name+' ELIMINADO!',c.ti);if(typeof onElim==='function')onElim(c);}
function revive(c){if(!c.downed||Round.end)return null;const ti=c.ti;c.dead=false;c.downed=false;c.downT=0;c.hp=Math.round(c.max*.65);c.bhp=Math.max(c.bhp,c.bmax*.4);refreshBarrier(ti);
 c.root.rotation.x=0;c.head.material.rotation=0;c.head.material.color.setHex(0xffffff);c.spot=nearestSpot(c);c.path=null;c.hop=0;c.ctl=null;c.cel=0;c.revives=(c.revives||0)+1;setState(c,'REVIVE');
 const p=c.root.getWorldPosition(new V3());Snd.revive(p);cheer(ti,1.6);shock(p,0x34d17a,1.6);shock(p,0xb8ffb0,.8);
 for(let i=0;i<34;i++)sprite({pos:p.clone().add(new V3(rand(-.9,.9),rand(.1,1.8),rand(-.9,.9))),tex:i%2?FX.plus:FX.heart,color:i%3?0x34d17a:0xb8ffb0,size:rand(.35,.7),life:rand(1.2,2),vel:new V3(rand(-.4,.4),rand(1.8,3.2),rand(-.4,.4)),grow:1.2,add:i%2===0});
 sprite({pos:p.clone().setY(p.y+1),tex:FX.flash,color:0x5aff8a,size:5,life:.5,add:true,grow:1.6});ticker('💚 '+TEAMS[ti].name+' REVIVEU!',ti);if(typeof onRevive==='function')onRevive(c);return {type:'revive'};}
const aliveEnemies=ti=>chars.filter(c=>!c.dead&&c.ti!==ti).map(c=>c.ti);
function enemyOf(ti,o){return o.target!=null&&chars[o.target]&&!chars[o.target].dead&&o.target!=ti?+o.target:pick(aliveEnemies(ti));}
// ---------- fighter state machine ----------
const WPN=[{n:6,iv:.13,d:1.8},{n:12,iv:.065,d:.9},{n:2,iv:.7,d:.8,pel:4},{n:7,iv:.11,d:1.6},{n:12,iv:.17,d:1.25}];
// Etapa 3: dynamic weapon swapping (index 0 rifle, 1 minigun, 2 shotgun, 3 ak, 4 pistol), funny emotes, floating callouts
const WNAME=['🔫 RIFLE','🔥 MINIGUN','💥 ESPINGARDA','🔫 AK-47','🔫 PISTOLA'];
function equip(c,k){if(!c.WS||!c.WS[k])return;c.handMag.visible=false;c.gm.remove(c.W.g);c.W=c.WS[k];c.W.mag.visible=true;c.gm.add(c.W.g);c.handMag=c.HM[k];c.wi=k;c.mag=MAG[k];c.pumpT=0;(c.wHist||(c.wHist={}))[k]=(c.wHist[k]||0)+1;}
function startSwap(c,time){const o=c.LO.filter(k=>k!==c.wi);c.swapTo=pick(o);c.swapped=0;c.nextSwap=time+rand(12,22);c.path=null;setState(c,'SWAP');}
const EMOTES=[['dance','💃 DANCINHA!'],['flex','💪 OLHA O MUQUE!'],['spin','🌀 GIRO MALUCO!'],['taunt','😤 VEM PRO PAU!'],['wave','👋 ALÔ TORCIDA!']];
function startEmote(c,time){if(c.dead||c.ctl)return;const e=pick(EMOTES);c.emote=e[0];c.ey=c.root.position.y;c.yaw0=c.yaw;c.lastEmote=time;c.path=null;setState(c,'EMOTE');c.tm=rand(1.8,2.5);callout(c,e[1]);Snd.emote(e[0],charW(c.ti,1));if(e[0]==='wave'||e[0]==='dance')cheer(c.ti,.6);(c.emotes||(c.emotes={}))[e[0]]=(c.emotes[e[0]]||0)+1;}
const coC={};function coTex(t){if(coC[t])return coC[t];const C=document.createElement('canvas');C.width=512;C.height=128;const g=C.getContext('2d');g.font='700 58px Oswald, Impact, "Arial Narrow", sans-serif';const w=Math.min(500,g.measureText(t).width+64),x=(512-w)/2;
 g.fillStyle='rgba(13,14,10,.88)';g.beginPath();if(g.roundRect)g.roundRect(x,16,w,96,18);else g.rect(x,16,w,96);g.fill();g.strokeStyle='#e8b030';g.lineWidth=6;g.stroke();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,256,66);
 const tx=new THREE.CanvasTexture(C);tx.colorSpace=THREE.SRGBColorSpace;return coC[t]=tx;}
// v15: name/callout plate floats above the head photo + hat (it used to sit at a fixed 2.4 m, inside the face and the cap)
const coY=c=>{const h=c.head;return h&&h.scale.y>.1?h.position.y+h.scale.y*(1-(h.center?h.center.y:0))+(c.hat?.42:.22)+.2:2.4;};
function callout(c,t){t=stripEmoji(t);if(!t)return;if(c.co){c.root.remove(c.co.s);c.co.s.material.dispose();}const s=new THREE.Sprite(new THREE.SpriteMaterial({map:coTex(t),transparent:true,depthTest:false}));s.scale.set(1.7,.425,1);s.position.set(0,coY(c),0);s.renderOrder=9;c.root.add(s);c.co={s,t:0};}
const flashM=new THREE.SpriteMaterial({map:FX.flash,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
function setState(c,s){if(c.state==='RELOAD'){c.W.mag.visible=true;c.handMag.visible=false;}if(c.state==='EMOTE'&&s!=='EMOTE'&&c.ey!=null)c.root.position.y=c.ey;c.state=s;c.st=0;logS(c,s);}
function fire(c,mult){const wp=WPN[c.wi],t=c.target;if(t<0||chars[t].dead)return;const from=c.W.mz.getWorldPosition(new V3()),tc=chars[t];
 for(let k=0;k<(wp.pel||1);k++){let to,bar=false;const exposed=tc.ctl==='push'||tc.root.position.z>2.4||['PEEK_AIM','FIRE','MOVE','TAUNT','EVADE'].includes(tc.state)||(tc.pose.crouch<.5&&!tc.kk);
  if(Math.random()<.12){shoot(from,charW(t,rand(2.5,4)).add(new V3(rand(-3,3),0,rand(-3,3))),c.ti,null);continue;}
  if(tc.bhp>0&&(!exposed||Math.random()<.3)){to=barrierW(t);bar=true;}else to=charW(t);if(wp.pel)to.add(new V3(rand(-.4,.4),rand(-.3,.3),rand(-.4,.4)));
  const dmg=wp.d*(mult||1);shoot(from,to,c.ti,p=>{spark(p);const was=chars[t].dead;bar?damage(t,0,dmg*1.2):damage(t,dmg,0);if(!was&&chars[t].dead)c.tauntReq=1;});}
 Snd.shot(c.wi,from);Snd.casing(from);const f=new THREE.Sprite(flashM);f.position.copy(from);f.scale.setScalar(rand(.5,.9));scene.add(f);setTimeout(()=>scene.remove(f),55);c.recoil=1;
 if(c.wi!==2)dropProp(casingM,c.gm.localToWorld(new V3(0,.05,.05)),c.gm.localToWorld(new V3(-1.5,2,0)).sub(c.gm.getWorldPosition(new V3())).add(new V3(rand(-.3,.3),rand(1,2),rand(-.3,.3))),1.2);}
const SH_R=new V3(-.33,.56,0),SH_L=new V3(.33,.56,0),POLE_R=new V3(-.8,-1,-.5),POLE_L=new V3(.8,-1,-.5),KNEE=new V3(0,.2,1),_t=new V3(),_t2=new V3();
const toT=(c,v)=>(v.isObject3D?v.position:v).clone().applyMatrix4(c.gm.matrix);
function poseTarget(c,time){const s0=c.state,s=s0==='MOVE'?'ADVANCE':s0==='EVADE'?'HURT':s0==='TAUNT'?'CHEER':s0,t=c.st,P={crouch:1,lean:.2,gp:[-.08,.36,.22],gr:[-1,0,.1],lh:null,rh:null,run:0};
 if(s==='PEEK_AIM'||s==='FIRE'){P.crouch=0;P.lean=.06;P.gp=[-.1,.5,.3];P.gr=[0,0,0];}
 else if(s==='RELOAD'){P.lean=.28;P.gp=[-.04,.42,.3];P.gr=[-.35,0,.55];const mag=c.W.mag.position,belt=new V3(.2,.1,.24),ch=new V3(0,.09,-.06);
  if(t<.35)P.lh=toT(c,mag);else if(t<.55)P.lh=toT(c,mag).add(new V3(0,-.15,0));else if(t<1.05)P.lh=belt;else if(t<1.5)P.lh=toT(c,mag).add(new V3(0,-.08,0));else if(t<1.6)P.lh=toT(c,mag);else if(t<1.95)P.lh=toT(c,ch).add(new V3(0,0,t>1.78?-.12:0));}
 else if(s==='THROW_PREP'||s==='THROW_RELEASE'){P.crouch=s==='THROW_PREP'?.45:.15;P.lean=s==='THROW_PREP'?.05:.25;P.gp=[-.3,.26,.02];P.gr=[1.3,0,.15];
  if(s==='THROW_PREP'){P.rh=t<.55?new V3(-.24,.08,.2):t<1.05?new V3(-.06,.46,.34):new V3(-.32,.92,-.32);P.lh=t<.55?new V3(.22,.3,.2):t<1.05?new V3(.06,.48,.36):new V3(.3,.62,.35);P.lean=t>1.05?-.12:.05;}
  else{P.rh=new V3(-.12,.72,.62);P.lh=new V3(.28,.32,.25);}}
 else if(s==='ADVANCE'){P.crouch=.12;P.lean=.18;P.gp=[-.1,.48,.3];P.gr=[0,0,0];P.run=c.running?1:0;}
 else if(s==='HURT'){P.crouch=.6;P.lean=-.3;}
 else if(s==='KO'){P.crouch=.9;P.lean=-.4;}
 else if(s==='CHEER'){P.crouch=0;P.lean=-.1;P.gp=[-.1,.75,.15];P.gr=[-1.4,0,0];}
 return P;}
function rig(c,dt,time){const P=poseTarget(c,time),p=c.pose,k=Math.min(1,dt*8);p.crouch+=(P.crouch-p.crouch)*k;p.lean+=(P.lean-p.lean)*k;p.gp.lerp(_t.fromArray(P.gp),k);p.gr.lerp(_t2.fromArray(P.gr),k);p.run+=(P.run-p.run)*k;
 c.recoil=Math.max(0,c.recoil-dt*9);const hipY=lerp(.93,.56,p.crouch);c.torso.position.set(0,hipY+Math.abs(Math.sin(time*11))*.08*p.run,-.06*p.crouch);c.torso.rotation.x=p.lean+p.run*.15-c.recoil*.04;
 c.gm.position.copy(p.gp);c.gm.position.z-=c.recoil*.07;c.gm.rotation.set(p.gr.x-c.recoil*.12,p.gr.y,p.gr.z);c.gm.updateMatrix();
 const rT=P.rh||toT(c,c.W.grip),lT=P.lh||toT(c,c.W.fore);if(!c.rh){c.rh=rT.clone();c.lh=lT.clone();}const hk=Math.min(1,dt*14);c.rh.lerp(rT,hk);c.lh.lerp(lT,hk);
 ik(SH_R,c.rh,.28,.27,POLE_R,c.armU[0],c.armF[0],c.hands[0]);ik(SH_L,c.lh,.28,.27,POLE_L,c.armU[1],c.armF[1],c.hands[1]);
 if(c.handMag.visible)c.handMag.position.copy(c.hands[1].position).add(new V3(0,-.06,0));if(c.bombHeld)c.bombHeld.position.copy(c.hands[0].position);
 for(let i=0;i<2;i++){const s=i?1:-1,ph=time*11+i*Math.PI;_t.set(s*.13,c.torso.position.y-.05,c.torso.position.z);
  _t2.set(s*.17,.1+Math.max(0,Math.cos(ph))*.18*p.run,(p.crouch>.5?(i?-.12:.28):(i?-.05:.08))*p.crouch+Math.sin(ph)*.38*p.run);
  ik(_t,_t2,.42,.4,KNEE,c.legU[i],c.legF[i],null);c.boots[i].position.set(_t2.x,_t2.y-.05,_t2.z+.06);}
 c.head.position.y=.7+Math.sin(time*2.4+c.ti)*.012+c.recoil*.03;}
// ---------- tactical brain: async per-fighter personalities, cover-to-cover movement, varied peeks/fire modes ----------
const MAG=[30,120,6,30,12],GAIT_SP={run:4.3,jog:2.6,strafe:3.0,back:1.7},LANE=.95,RDUR=[2.25,2.6,2.3,2.4,1.95];
const FIREMODES=[[['burst',.5,3,5,.1],['single',.25,1,3,.42],['spray',.25,7,11,.085]],[['spray',.6,14,26,.062],['burst',.4,6,10,.07]],[['single',.65,1,1,.75],['double',.35,2,3,.55]],[['burst',.45,3,6,.135],['single',.25,2,4,.33],['spray',.3,8,12,.12]],[['double',.45,2,3,.2],['single',.3,1,2,.34],['rapid',.25,4,6,.14]]];
function persona(c){return c.pers||(c.pers={agg:rand(.25,.9),move:rand(.3,.6),pat:rand(.7,1.4),spd:rand(.88,1.15),anim:rand(.9,1.12),jit:rand(.02,.06)});}
function logS(c,s){(c.hist||(c.hist={}))[s]=(c.hist[s]||0)+1;}
const spotOf=c=>bases[c.ti].coverSpots[c.spot|0];
function settle(c){if(c.state==='MOVE'||c.state==='EVADE'||c.root.position.y>(spotOf(c).y+.05)){const s=bases[c.ti].coverSpots[nearestSpot(c)];c.spot=bases[c.ti].coverSpots.indexOf(s);c.root.position.set(s.lx,s.y,s.lz);}c.path=null;c.hop=0;c.running=0;}
function nearestSpot(c){const B=bases[c.ti].coverSpots,p=c.root.position;let bi=0,bd=1e9;B.forEach((s,i)=>{const d=Math.hypot(s.lx-p.x,s.lz-p.z);if(d<bd){bd=d;bi=i;}});return bi;}
function tacOf(c,tg){const p=c.root.position;return tg.lz>p.z+1.2?'ADVANCE':tg.lz<p.z-1?'RETREAT':Math.abs(tg.lx-p.x)>1.4?'FLANK':'REPOSITION';}
function planMove(c,idx,tac){const tg=bases[c.ti].coverSpots[idx],p=c.root.position,wp=[];
 if(Math.abs(p.x-tg.lx)>.4){if(Math.abs(p.z-LANE)>.3)wp.push(new V3(p.x,0,LANE));if(Math.abs(tg.lz-LANE)>.3)wp.push(new V3(tg.lx,0,LANE));}
 wp.push(new V3(tg.lx,tg.y,tg.lz));c.path=wp;c.leg=p.clone();c.spot=idx;c.tac=tac||tacOf(c,tg);logS(c,'T_'+c.tac);(c.visited||(c.visited={}))[tg.name]=1;
 const r=Math.random();c.gait=c.tac==='RETREAT'?(r<.6&&wp.length===1?'back':'run'):c.tac==='FLANK'?(r<.5?'strafe':'run'):c.tac==='ADVANCE'?'run':(r<.45?'jog':'run');c.running=c.gait==='run'?1:0;setState(c,'MOVE');}
function pickSpot(c){const B=bases[c.ti].coverSpots,P=persona(c),hpk=c.hp/c.max;let best=-1,bw=-1;if(c.visited&&Object.keys(c.visited).length>=B.length-1)c.visited={};
 B.forEach((s,i)=>{if(i===(c.spot|0))return;let w=rand(.4,1);if(s.lz>2.5)w*=P.agg*(hpk>.45?1.6:.3);if(s.lz<-.5)w*=(1-P.agg)+(hpk<.45?1.2:.2);if(s.y>0)w*=1.3;const cu=B[c.spot|0];if(Math.abs(s.lx)>4)w*=1.5;if(Math.abs(s.lx-cu.lx)>4)w*=1.3;if(!(c.visited&&c.visited[s.name]))w*=1.6;if(c.lastSpot===i)w*=.35;if(w>bw){bw=w;best=i;}});return best;}
function moveOn(c,time){const i=pickSpot(c);if(i<0)return false;c.lastSpot=c.spot|0;planMove(c,i);c.lastMove=time;return true;}
function startPeek(c){const e=aliveEnemies(c.ti);if(!e.length){setState(c,'CROUCH');c.tm=1;return;}c.target=Math.random()<.6&&c.target>=0&&!chars[c.target].dead&&c.target!==c.ti?c.target:pick(e);
 const s=spotOf(c);c.peek=s.peekDir==='up'?(Math.random()<.7?'up':pick(['left','right'])):(Math.random()<.72?s.peekDir:'up');
 const FM=FIREMODES[c.wi];let r=Math.random(),m=FM[0];for(const x of FM){if(r<x[1]){m=x;break;}r-=x[1];}c.fm=m;c.pt=rand(.3,.75)*(m[0]==='single'?1.35:1);setState(c,'PEEK_AIM');}
function evade(c,from){if(c.dead||c.ctl||c.cel>0||c.state==='EVADE'||Round.end)return;const l=bases[c.ti].g.worldToLocal(from.clone()),p=c.root.position;let dx=p.x-l.x,dz=p.z-l.z;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;
 c.dodge=new V3(dx+rand(-.3,.3),0,dz*.5).normalize().multiplyScalar(rand(.9,1.5));c.dodgeFrom=p.clone();const side=c.dodge.x*Math.cos(c.yaw)-c.dodge.z*Math.sin(c.yaw);
 c.dodgeClip=Math.random()<.3?'Jump_Full_Short':side>0?'Running_Strafe_Left':'Running_Strafe_Right';c.path=null;c.hop=0;setState(c,'EVADE');}
const _mv=new V3(),wrapA=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
function updChar(c,dt,time){c.st+=dt;const P=persona(c);
 if(c.co){const o=c.co;o.t+=dt;o.s.position.y=coY(c)+o.t*.3;o.s.material.opacity=clamp(1-(o.t-1.4)/.5,0,1);if(o.t>1.9){c.root.remove(o.s);o.s.material.dispose();c.co=null;}}
 if(c.dead){c.deadT+=dt;if(c.downed&&!Round.end){c.downT-=dt;if(c.downT<=0)eliminate(c);}c.root.rotation.x=Math.max(-1.3,c.root.rotation.x-dt*3);c.head.material.rotation=Math.min(1.2,c.deadT*3);c.head.material.color.setHex(0xa0a0a0);rig(c,dt,time);return;}
 if(c.cel>0){if(c.state!=='CHEER'){settle(c);setState(c,'CHEER');}c.cel-=dt;const by=spotOf(c).y;c.root.position.y=by+Math.abs(Math.sin(time*7))*.5;c.yaw+=dt*2.5;c.root.rotation.y=c.yaw;if(c.cel<=0){c.root.position.y=by;setState(c,'CROUCH');}rig(c,dt,time);return;}
 let yawT=null,yawK=5,freeYaw=false;const p=c.root.position;
 if(!c.ctl){const s=c.state;
  if(s==='CROUCH'&&c.st>c.tm){if(c.tauntReq){c.tauntReq=0;if(Math.random()<.65)startEmote(c,time);else{setState(c,'TAUNT');c.tm=rand(1.3,2);}cheer(c.ti,.7);}
   else if(time>(c.nextSwap||12)){startSwap(c,time);}
   else if(Math.random()<((time-(c.lastMove||0))>9?.92:P.move*((time-(c.lastMove||0))>5?1.4:.55))&&moveOn(c,time)){}else if(time-(c.lastEmote??-99)>10&&Math.random()<.1){startEmote(c,time);}else if(Math.random()<.03){setState(c,'TAUNT');c.tm=rand(1,1.5);}else startPeek(c);}
  else if(s==='MOVE'){const wp=c.path&&c.path[0];if(!wp){setState(c,'CROUCH');c.tm=.3;}else{_mv.set(wp.x-p.x,0,wp.z-p.z);const L=_mv.length(),sp=(GAIT_SP[c.gait]||4)*P.spd*(c.wi===4?1.15:c.wi===1?.88:1);
    if(L<=sp*dt+.02){p.set(wp.x,wp.y,wp.z);c.path.shift();c.leg=p.clone();c.hop=0;if(!c.path.length){c.running=0;c.path=null;if(Math.random()<.45*(.5+P.agg))startPeek(c);else{setState(c,'CROUCH');c.tm=rand(.35,1.1)*P.pat;}}}
    else{_mv.divideScalar(L);p.x+=_mv.x*sp*dt;p.z+=_mv.z*sp*dt;const LL=Math.hypot(wp.x-c.leg.x,wp.z-c.leg.z)||1;let y=lerp(c.leg.y,wp.y,clamp(1-(L-sp*dt)/LL,0,1));
     const hop=p.z>1.2&&p.z<2.45&&Math.abs(p.x)<2.8;c.hop=hop?1:0;if(hop)y+=Math.sin((p.z-1.2)/1.25*Math.PI)*.55;p.y=y;
     if(c.gait==='run'||c.gait==='jog'){yawT=Math.atan2(_mv.x,_mv.z);yawK=9;}else c.gaitClip=(_mv.x*Math.cos(c.yaw)-_mv.z*Math.sin(c.yaw))>0?'Running_Strafe_Left':'Running_Strafe_Right';
     if(c.gait==='run'&&Math.random()<dt*2.5)dust(c.root.getWorldPosition(new V3()),1);}}}
  else if(s==='PEEK_AIM'&&c.st>c.pt){setState(c,'FIRE');c.shots=Math.round(rand(c.fm[2],c.fm[3]));c.cd=0;}
  else if(s==='FIRE'){c.cd-=dt;if(c.cd<=0&&c.shots>0){if(chars[c.target].dead)c.shots=0;else{fire(c,c.fm[0]==='single'?1.5:1);c.shots--;c.mag--;c.cd=c.fm[4]*rand(.8,1.25);if(c.W.pump)c.pumpT=.35;}}
   if(c.shots<=0&&c.cd<=0){if(c.mag<=0){if(Math.random()<.3)startSwap(c,time);else{setState(c,'RELOAD');c.ev=0;Snd.reload(c.wi,charW(c.ti,1));}}else if(Math.random()<((time-(c.lastMove||0))>9?.8:.22*(.6+P.agg))&&moveOn(c,time)){}else{setState(c,'CROUCH');c.tm=rand(.6,2.2)*P.pat;}}}
  else if(s==='RELOAD'){const t=c.st,wp=()=>charW(c.ti,1);if(c.wi===2){if(c.ev<3&&t>.35+c.ev*.45){c.ev++;Snd.magIn(2,wp());}if(c.ev===3&&t>1.85){c.ev++;c.pumpT=.4;Snd.rack(2,wp());}}
   else{if(c.ev===0&&t>.5){c.ev=1;c.W.mag.visible=false;Snd.magOut(c.wi,wp());dropProp(c.W.mag,c.W.mag.getWorldPosition(new V3()),new V3(rand(-.3,.3),-.5,rand(-.3,.3)),3);}
    if(c.ev===1&&t>1.05){c.ev=2;c.handMag.visible=true;}if(c.ev===2&&t>1.5){c.ev=3;c.handMag.visible=false;c.W.mag.visible=true;Snd.magIn(c.wi,wp());}if(c.ev===3&&t>1.82){c.ev=4;Snd.rack(c.wi,wp());c.recoil=.6;}}
   if(t>RDUR[c.wi]){c.mag=MAG[c.wi];if(Math.random()<.35&&moveOn(c,time)){}else{setState(c,'CROUCH');c.tm=rand(.5,1.4)*P.pat;}}}
  else if(s==='HURT'&&c.st>.5){setState(c,'CROUCH');c.tm=rand(.4,1.2);}
  else if(s==='EVADE'){const k=ease(c.st/.6);p.copy(c.dodgeFrom).addScaledVector(c.dodge,k);p.y=c.dodgeFrom.y*(1-k)+Math.sin(clamp(c.st/.6,0,1)*Math.PI)*.25;if(c.st>.6){p.y=0;c.lastMove=time;planMove(c,nearestSpot(c),'REPOSITION');}}
  else if(s==='EMOTE'){const e=c.emote,k=c.st;if(e==='wave')yawT=Math.PI+Math.sin(k*3)*.3;else if(e==='spin'){c.yaw+=dt*(k<c.tm-.3?10:2);freeYaw=true;}else if(e==='dance')yawT=c.yaw0+Math.sin(k*6)*.7;
   p.y=c.ey+(e==='spin'?Math.abs(Math.sin(k*5))*.42:e==='dance'?Math.abs(Math.sin(k*10))*.1:e==='flex'?Math.abs(Math.sin(k*7))*.05:0);if(k>c.tm){setState(c,'CROUCH');c.emote=null;c.tm=rand(.3,.8);}}
  else if(s==='SWAP'){if(!c.swapped&&c.st>.32){c.swapped=1;equip(c,c.swapTo);Snd.swap(c.wi,charW(c.ti,1));}if(c.st>.75){setState(c,'CROUCH');c.tm=rand(.15,.5);}}
  else if(s==='REVIVE'){yawT=c.yaw;if(c.st>1.5){setState(c,'TAUNT');c.tm=1.4;cheer(c.ti,1);callout(c,'💚 VOLTEI!');}}
  else if(s==='TAUNT'){yawT=Math.PI+Math.sin(c.st*2.2)*.35;if(c.st>c.tm){setState(c,'CROUCH');c.tm=rand(.4,1);}}}
 const lt=(c.state==='PEEK_AIM'||c.state==='FIRE')?(c.peek==='left'?1:c.peek==='right'?-1:0):0;c.leanV=(c.leanV||0)+(lt-(c.leanV||0))*Math.min(1,dt*8);if(c.state==='EMOTE'&&c.emote==='dance')c.leanV=Math.sin(c.st*10)*.85;
 if(c.W.pump){c.pumpT=Math.max(0,(c.pumpT||0)-dt);c.W.pump.position.z=.32-Math.sin(clamp(c.pumpT/.35,0,1)*Math.PI)*.12;}
 if(c.W.rot&&(c.state==='FIRE'||c.ctl==='push'))c.W.rot.rotation.z+=dt*32;
 if(yawT==null&&!freeYaw&&c.target>=0){const l=bases[c.ti].g.worldToLocal(chars[c.target].root.getWorldPosition(new V3())).sub(p);yawT=Math.atan2(l.x,l.z);
  if(c.state==='FIRE')yawT+=Math.sin(time*1.7+c.ti*2)*P.jit;else if(c.state==='CROUCH')yawT+=Math.sin(time*.55+c.ti*1.9)*.4;}
 if(yawT!=null)c.yaw+=wrapA(yawT-c.yaw)*Math.min(1,dt*yawK);
 c.root.rotation.y=c.yaw;c.bhp=Math.min(c.bmax,c.bhp+dt*.35);rig(c,dt,time);}
chars.forEach(c=>{const s=bases[c.ti].coverSpots[0];c.root.position.set(s.lx,s.y,s.lz);c.spot=0;c.mag=MAG[c.ti]-((Math.random()*8)|0);persona(c);c.tm=rand(.3,2.4);c.nextSwap=rand(7,15);});
// ---------- fans on bleachers (team outfits) ----------
const NAMES=['ana','leo','biel','duda','rafa','juju','caio','bia','teo','lari','gui','mel','davi','nina','vini','luna'];
function avatarTex(name,url,col){const C=document.createElement('canvas');C.width=C.height=128;const g=C.getContext('2d'),h=(name.charCodeAt(1)*47)%360,gr=g.createLinearGradient(0,0,128,128);gr.addColorStop(0,'hsl('+h+',70%,62%)');gr.addColorStop(1,'hsl('+(h+40)+',65%,45%)');
 g.fillStyle='#1a1a1a';g.beginPath();g.arc(64,64,64,0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(64,64,60,0,7);g.fill();g.fillStyle=gr;g.beginPath();g.arc(64,64,52,0,7);g.fill();g.fillStyle='#fff';g.font='800 54px Oswald, Impact, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(name.replace('@','').slice(0,1).toUpperCase(),64,68);
 const t=new THREE.CanvasTexture(C);t.colorSpace=THREE.SRGBColorSpace;if(url){const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{g.save();g.beginPath();g.arc(64,64,52,0,7);g.clip();g.drawImage(img,12,12,104,104);g.restore();t.needsUpdate=true;};img.src=url;}return t;}
const fanBody=new THREE.CapsuleGeometry(.17,.22,4,8),fanArm=new THREE.CapsuleGeometry(.05,.22,3,6),FANC=[[0xd63a32,0xd63a32],[0x2e5fd0,0xc8323a],[0xf6d02f,0x1f9a4b],[0x6a737c,0x8a7a68],[0xff4fa8,0xffd6ec]];
function addFan(ti,name,url){const b=bases[ti];if(b.fans.length>=b.seats.length){const o=b.fans.shift();b.bl.remove(o.g);o.s.material.map.dispose();o.s.material.dispose();}
 const used=new Set(b.fans.map(f=>f.seat));let seat=b.seats.findIndex((s,i)=>!used.has(i));if(seat<0)seat=0;const [sc,hc]=FANC[ti];
 const g=new THREE.Group();g.position.copy(b.seats[seat]);b.bl.add(g);mesh(fanBody,sc,g,0,.3,0);const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.2,.48,0);g.add(a);mesh(fanArm,sc,a,0,-.14,0);return a;});
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:avatarTex(name,url,TEAMS[ti].css),transparent:true,alphaTest:.1}));s.center.set(.5,0);s.scale.set(.62,.62,1);s.position.y=.5;g.add(s);
 if(ti===3){mesh(GEO.cyl,M(0x8a7a68,{roughness:1}),g,0,1.16,0,.27,.16,.27);mesh(GEO.box,0xd63a32,g,0,1.17,.27,.06,.06,.02);}else{mesh(GEO.cyl,hc,g,0,1.13,0,.2,.1,.2);mesh(GEO.cyl,hc,g,0,1.09,.12,.2,.02,.16);}
 if(Math.random()<.5){const fl=new THREE.Mesh(new THREE.PlaneGeometry(.4,.26),new THREE.MeshStandardMaterial({map:TexGen.flag(ti),side:THREE.DoubleSide,transparent:true,alphaTest:.3}));fl.position.set(.2,-.3,0);arms[1].add(fl);}
 b.fans.push({g,s,arms,seat,ph:rand(0,6),cheer:2.5,name});}
function updFans(dt,time){for(const b of bases)for(const f of b.fans){f.cheer=Math.max(0,f.cheer-dt);const on=f.cheer>0;f.g.position.y=b.seats[f.seat].y+Math.abs(Math.sin(time*(on?9:2.2)+f.ph))*(on?.3:.04);
 f.arms.forEach((a,i)=>{if(f.armed){a.rotation.x=-1.4+Math.sin(time*40+f.ph)*.04;a.rotation.z=(i?1:-1)*.18;}else{a.rotation.x=0;a.rotation.z=(i?1:-1)*(on?2.6+Math.sin(time*12+f.ph+i)*.4:.15);}});}}
const cheer=(ti,v)=>{for(const f of bases[ti].fans)f.cheer=2.4;Snd.cheer(v);};
// ---------- unique mascots ----------
function makePet(ti){const g=new THREE.Group(),col=M([0xc98a4a,0xe0c8a8,0xb07a3a,0x6b4a2e,0xff8ec8][ti]??0xc98a4a,{roughness:.9}),bel=M([0xf0d0a0,0xffffff,0x2a2018,0x8a6a4a,0xffd6ec][ti]??0xf0d0a0,{roughness:.9}),blk=M(0x111111);
 const L=[.7,.62,.85,.7,.58][ti]??.7,W=[.36,.52,.34,.56,.4][ti]??.36,H=[.36,.44,.38,.5,.4][ti]??.36;mesh(GEO.sph,col,g,0,.55,0,W/2,H/2,L/2);mesh(GEO.sph,ti===2?blk:bel,g,0,ti===2?.68:.5,ti===2?-.05:.1,W*.45,H*.4,L*.4);
 const head=new THREE.Group();head.position.set(0,.8,L/2);g.add(head);const hr=ti===1?.25:ti===3?.24:.2;mesh(GEO.sph,col,head,0,0,0,hr,hr*.92,hr);
 mesh(GEO.sph,ti===1?bel:col,head,0,-.05,hr*.85,hr*(ti===2?.45:.55),hr*.45,hr*(ti===2?.75:.5));mesh(GEO.sph,blk,head,0,0,hr*(ti===2?1.55:1.3),.05);
 for(const s of [-1,1]){mesh(GEO.sph,M(0xffffff),head,s*hr*.45,hr*.25,hr*.78,.05);mesh(GEO.sph,blk,head,s*hr*.45,hr*.25,hr*.84,.028);
  if(ti===0)mesh(GEO.sph,col,head,s*hr*.85,-.02,0,.06,.16,.1).rotation.z=s*.3;if(ti===1)mesh(GEO.sph,col,head,s*hr*.75,hr*.65,-.02,.08,.06,.06);
  if(ti===2)mesh(GEO.cone,col,head,s*hr*.5,hr*1.05,-.02,.08,.22,.06);if(ti===3)mesh(GEO.sph,col,head,s*hr*.7,hr*.8,0,.08);}
 if(ti===0)mesh(new THREE.TorusGeometry(.17,.045,6,14),M(0xd63a32),g,0,.72,L*.4).rotation.x=1.2;
 if(ti===1)mesh(new THREE.TorusGeometry(.22,.035,6,18),MAT.gold,g,0,.72,L*.38).rotation.x=1.2;
 if(ti===2){rbox(g,M(0x4e5a32),0,.74,-.02,W*.95,.12,L*.6,.04);bx(g,M(0xf6d02f),0,.81,-.02,.12,.02,.16);}
 if(ti===3){mesh(GEO.cyl,M(0x7a6a58,{roughness:1}),head,0,hr*.85,0,hr*.9,.13,hr*.9);mesh(GEO.box,0xd63a32,head,0,hr*.88,hr*.88,.05,.05,.02);}
 if(ti===4){for(const [x,y,z,sc] of [[0,.78,.05,.22],[0,.95,L*.42,.16],[-.16,.7,-.05,.14],[.16,.7,-.05,.14],[0,.72,-L*.42,.15]])mesh(GEO.sph,col,g,x,y,z,sc,sc*.9,sc);mesh(GEO.sph,M(0xff4fa8),head,0,hr*1.15,.02,.07,.05,.07);mesh(GEO.sph,M(0xffd6ec),head,-.09,hr*1.12,.02,.08,.05,.04);mesh(GEO.sph,M(0xffd6ec),head,.09,hr*1.12,.02,.08,.05,.04);}
 const tail=new THREE.Group();tail.position.set(0,.66,-L/2);g.add(tail);if(ti===3)mesh(GEO.sph,col,tail,0,0,0,.07);else mesh(GEO.cyl,col,tail,0,.14,-.05,.035,.3,.035).rotation.x=-.5;
 const legs=[];for(const [x,z] of [[-1,1],[1,1],[-1,-1],[1,-1]]){const l=new THREE.Group();l.position.set(x*W*.3,.45,z*L*.3);g.add(l);mesh(GEO.cyl,col,l,0,-.17,0,.065,.34,.065);mesh(GEO.sph,ti===1?bel:col,l,0,-.36,.03,.075,.05,.09);legs.push(l);}
 g.scale.setScalar([1.15,1.1,1.15,1.25,1.05][ti]??1.1);g.traverse(m=>{if(m.isMesh)m.castShadow=true;});return {g,head,tail,legs};}
function animPet(p,t,run,ph){p.legs.forEach((l,i)=>l.rotation.x=run?Math.sin(t*16+ph+(i<2?0:Math.PI)+(i%2)*.6)*.9:Math.sin(t*3+i)*.1);p.tail.rotation.z=Math.sin(t*18+ph)*.6;p.head.rotation.x=run?Math.sin(t*16)*.08:Math.sin(t*9+ph)*.15;}
function pets(ti,o){const c=chars[ti];if(c.dead)return null;const e=enemyOf(ti,o);if(e==null)return null;const B=bases[ti],pack=[];
 for(let i=0;i<3;i++){const p=makePet(ti);p.g.position.copy(B.g.localToWorld(new V3(3.5+(i-1)*.7,0,1.0+Math.abs(i-1)*.4)));scene.add(p.g);p.ph=rand(0,6);pack.push(p);}
 let t=0,ph=0;const tgt=()=>bases[e].bar.localToWorld(new V3(0,0,1.0)),hits=[0,0,0];cheer(ti,1.2);Snd.bark(ti);
 const A={type:'pets',ti,e,upd(dt){t+=dt;const T=tgt();
   pack.forEach((p,i)=>{const g=p.g;if(ph===0){g.position.y=Math.abs(Math.sin(t*9+p.ph))*.35;g.lookAt(T.x,g.position.y,T.z);animPet(p,t,false,p.ph);if(Math.random()<dt*1.4)Snd.bark(ti);}
    else if(ph===1){const goal=bases[e].bar.localToWorld(new V3((i-1)*1.1,0,1.1));const dir=goal.clone().sub(g.position).setY(0),dl=dir.length();if(dl>.15)g.position.addScaledVector(dir.normalize(),Math.min(dl,dt*6.2));g.position.y=Math.abs(Math.sin(t*8+p.ph))*.25;g.lookAt(goal.x,g.position.y,goal.z);animPet(p,t,true,p.ph);if(Math.random()<dt*5)dust(g.position,1);}
    else if(ph===2){const goal=bases[e].bar.localToWorld(new V3((i-1)*1.1,0,.75));const k=(t*1.6+i*.33)%1;g.position.lerp(goal,dt*3);g.position.y=Math.sin(k*Math.PI)*1.1;g.lookAt(goal.x,g.position.y,goal.z-0);animPet(p,t,true,p.ph);
     if(k>.45&&k<.55&&hits[i]<t-.3){hits[i]=t;dust(barrierW(e),4);spark(barrierW(e));damage(e,4,22);Snd.bark(ti);}}
    else{const away=g.position.clone().add(right(e).multiplyScalar(i%2?8:-8));const dir=away.sub(g.position).setY(0).normalize();g.position.addScaledVector(dir,dt*7);g.position.y=Math.abs(Math.sin(t*8+p.ph))*.25;g.lookAt(g.position.x+dir.x,g.position.y,g.position.z+dir.z);animPet(p,t,true,p.ph);}});
   if(ph===0&&t>1.5){ph=1;t=0;ticker(TEAMS[ti].petI+' '+TEAMS[ti].pet+' ATACANDO '+TEAMS[e].name+'!',ti);}else if(ph===1&&t>2.8){ph=2;t=0;}else if(ph===2&&t>2.4){ph=3;t=0;}
   else if(ph===3&&t>1.6){for(const p of pack){smoke(p.g.position);scene.remove(p.g);freeObj(p.g);}return false;}return true;},
  cam(){const c0=pack[1].g.position,T=tgt(),dir=T.clone().sub(c0).setY(0).normalize(),side=new V3(-dir.z,0,dir.x);
   if(ph===0)return {pos:c0.clone().addScaledVector(dir,4.4).addScaledVector(side,-1.6).setY(1.7),look:c0.clone().setY(.55),fov:50};
   if(ph===1)return {pos:c0.clone().addScaledVector(side,4.5).addScaledVector(dir,-1.5).setY(1.8),look:c0.clone().setY(.6),fov:55};
   return {pos:T.clone().addScaledVector(fwd(e),4.5).addScaledVector(right(e),3).setY(2.6),look:T.clone().setY(.9),fov:55};}};
 actors.push(A);return A;}
// ---------- unique aerial units ----------
function wingShape(len,w,jag){const s=new THREE.Shape();s.moveTo(0,-w*.3);s.lineTo(len*.4,-w*.5);for(let i=0;i<=4;i++){const x=len*(.45+i*.14),y=-w*(.5-i*.08);s.lineTo(Math.min(len,x),y);if(jag&&i<4)s.lineTo(x+len*.07,y+w*.25);}s.lineTo(len,w*.15);s.lineTo(len*.3,w*.35);s.lineTo(0,w*.3);return new THREE.ShapeGeometry(s);}
function makeAir(ti){const g=new THREE.Group(),A={g,wings:[]};const blk=M(0x151515),body=g;
 if(ti===0||ti===1){const bc=ti?M(0x5a3a22,{roughness:.9}):M(0x161616,{roughness:.6});mesh(GEO.sph,bc,body,0,0,0,.42,.38,.7);mesh(GEO.sph,ti?bc:M(0xffffff),body,0,-.05,.3,.32,.3,.4);
  const head=mesh(GEO.sph,ti?M(0xffffff):bc,body,0,.22,.7,.3,.28,.3);for(const s of [-1,1]){mesh(GEO.sph,ti?M(0xf2c14e):M(0x3a8ad8),body,s*.2,.3,.85,.07);mesh(GEO.sph,blk,body,s*.23,.31,.9,.035);}
  if(ti===0){const bk=mesh(GEO.cone,M(0xff8a1a,{roughness:.4}),body,0,.18,1.4,.2,1.0,.26);bk.rotation.x=Math.PI/2;mesh(GEO.sph,M(0xffd23a),body,0,.26,1.0,.17,.1,.25);mesh(GEO.sph,blk,body,0,.16,1.86,.05);}
  else{const bk=mesh(GEO.cone,M(0xf2c14e,{roughness:.4}),body,0,.12,1.08,.1,.32,.12);bk.rotation.x=Math.PI/2+.5;}
  mesh(GEO.sph,ti?M(0xffffff):bc,body,0,0,-.85,.25,.06,.4);
  for(const s of [-1,1]){const w=new THREE.Group();w.position.set(s*.3,.1,0);body.add(w);const wg=wingShape(ti?2.4:1.6,ti?1:.8,true);const m=mesh(wg,new THREE.MeshStandardMaterial({color:ti?0x4a301c:0x1a1a1a,side:THREE.DoubleSide,roughness:.8}),w,0,0,0);m.rotation.x=-Math.PI/2;m.scale.x=s;if(ti){const tip=mesh(wingShape(.7,.6,true),M(0x2a1a10,{side:THREE.DoubleSide}),w,s*1.8,.01,0);tip.rotation.x=-Math.PI/2;tip.scale.x=s;}A.wings.push({w,s});}
  g.scale.setScalar(1.25);}
 if(ti===2){const ol=PBR('camo',{color:0x9aa874});mesh(GEO.sph,ol,body,0,0,0,.55,.5,1.2);mesh(GEO.sph,new THREE.MeshStandardMaterial({color:0x18222c,metalness:.6,roughness:.15,envMap}),body,0,.25,.6,.32,.3,.5);
  const boom=mesh(GEO.cyl,ol,body,0,.1,-1.7,.12,1.8,.12);boom.rotation.x=Math.PI/2;bx(body,ol,0,.5,-2.5,.06,.7,.4);
  for(const s of [-1,1]){bx(body,ol,s*.7,-.1,0,.6,.06,.35);mesh(GEO.cyl,M(0x2a2d24),body,s*1,-.22,.1,.1,.6,.1).rotation.x=Math.PI/2;}
  const rot=new THREE.Group();rot.position.y=.62;body.add(rot);mesh(GEO.cyl,MAT.dark,rot,0,-.1,0,.06,.25,.06);for(let i=0;i<4;i++){const b=bx(rot,M(0x1e1e1e),0,0,0,.18,.03,4.4);b.rotation.y=i*Math.PI/2;}A.rot=rot;
  const tr=new THREE.Group();tr.position.set(.1,.5,-2.6);body.add(tr);for(let i=0;i<2;i++)bx(tr,M(0x1e1e1e),0,0,0,.02,1.1,.1).rotation.x=i*Math.PI/2;A.trot=tr;
  const sp=new THREE.SpotLight(0xfff2c0,60,30,.35,.5,1.2);sp.position.set(0,-.4,.9);body.add(sp);sp.target.position.set(0,-6,5);body.add(sp.target);
  const cone=mesh(new THREE.ConeGeometry(1.8,6,24,1,true),new THREE.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}),body,0,-3.2,3);cone.rotation.x=-.69;cone.castShadow=false;}
 if(ti===3){const st=PBR('steel',{color:0x5a6068,metalness:.6});mesh(GEO.sph,st,body,0,0,0,.5,.45,1.1);const neck=mesh(GEO.cyl,st,body,0,.35,1.1,.18,.9,.22);neck.rotation.x=1.0;
  const head=new THREE.Group();head.position.set(0,.7,1.5);body.add(head);rbox(head,st,0,0,.15,.4,.32,.7,.08);for(const s of [-1,1]){mesh(GEO.cone,MAT.dark,head,s*.15,.28,-.1,.06,.4,.06).rotation.x=-.8;mesh(GEO.sph,new THREE.MeshStandardMaterial({color:0xff5a1a,emissive:0xff4a10,emissiveIntensity:3}),head,s*.16,.1,.38,.05);}A.head=head;
  for(let i=0;i<5;i++)mesh(GEO.cone,MAT.dark,body,0,.42,.6-i*.35,.08,.3,.08);let tz=-1.1;for(let i=0;i<4;i++){mesh(GEO.sph,st,body,0,-.05,tz,.3-i*.06,.25-i*.05,.4);tz-=.5;}
  for(const s of [-1,1]){const w=new THREE.Group();w.position.set(s*.4,.25,.2);body.add(w);const m=mesh(wingShape(2.8,1.6,true),new THREE.MeshStandardMaterial({color:0x3a3f46,metalness:.5,roughness:.5,side:THREE.DoubleSide}),w,0,0,0);m.rotation.x=-Math.PI/2;m.scale.x=s;A.wings.push({w,s});}}
 if(ti===4){const pink=M(0xff4fa8,{roughness:.4,metalness:.15}),rose=M(0xffd6ec,{roughness:.45}),gold=M(0xf2c14e,{metalness:.7,roughness:.3});
  const b=mesh(GEO.sph,pink,body,0,0,0,.48,.28,.7);mesh(GEO.sph,rose,body,0,.12,.1,.28,.16,.36);
  A.rotors=[];
  for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,x=Math.sin(a)*.95,z=Math.cos(a)*.95;const arm=bx(body,gold,x/2,.02,z/2,.08,.05,1.05);arm.rotation.y=a;
   const r=new THREE.Group();r.position.set(x,.16,z);body.add(r);for(let k=0;k<2;k++)bx(r,rose,0,0,0,.78,.015,.07).rotation.y=k*Math.PI/2;A.rotors.push(r);
   mesh(GEO.sph,M(i<2?0xffffff:0xff4fa8),body,x,-.02,z,.05);}
  mesh(GEO.sph,gold,body,0,-.22,.42,.12,.1,.12);mesh(GEO.cyl,rose,body,0,-.42,.42,.07,.22,.07);
  g.scale.setScalar(1.35);}
 g.traverse(m=>{if(m.isMesh&&m.castShadow!==false)m.castShadow=true;});return A;}
function air(ti,o){const c=chars[ti];if(c.dead)return null;const e=enemyOf(ti,o);if(e==null)return null;const U=makeAir(ti),g=U.g;scene.add(g);
 const start=baseW(ti,0,1.5,-4),tc=()=>chars[e].root.getWorldPosition(new V3());let t=0,ph=0,fireT=0,ang=0,prev=start.clone();g.position.copy(start);cheer(ti,1.3);Snd.squawk(ti);
 const A={type:'air',ti,e,upd(dt){t+=dt;const T=tc();prev.copy(g.position);
   if(ph===0){g.position.copy(start).add(new V3(0,ease(t/1.6)*7,0));if(t>1.6){ph=1;t=0;ticker(TEAMS[ti].airI+' '+TEAMS[ti].air+(/ D[OA] /.test(TEAMS[ti].air)?'':' DO '+TEAMS[ti].name)+' NO AR!',ti);}}
   else if(ph===1){const k=ease(t/2),a=start.clone().setY(8.5),b=T.clone().add(new V3(0,6.5,0)).addScaledVector(fwd(e),4);g.position.lerpVectors(a,b,k);g.position.y+=Math.sin(k*Math.PI)*2;if(t>2){ph=2;t=0;ang=Math.atan2(g.position.z-T.z,g.position.x-T.x);}}
   else if(ph===2){ang+=dt*.9;g.position.set(T.x+Math.cos(ang)*4.2,6.2+Math.sin(t*2)*.4,T.z+Math.sin(ang)*4.2);fireT-=dt;
    if(fireT<=0){fireT=ti===3?.12:.22;const from=g.position.clone().add(new V3(0,-.3,0));
     if(ti===3){Snd.fire();for(let k=0;k<3;k++)sprite({pos:from.clone(),tex:FX.smoke,color:pick([0xff6a1a,0xffb03a,0xff3a10]),size:rand(.5,.9),life:.7,vel:T.clone().add(new V3(rand(-1,1),1,rand(-1,1))).sub(from).multiplyScalar(1.4),grow:3,add:true});if(Math.random()<.3)damage(e,3,8);}
     else{const to=chars[e].bhp>0?barrierW(e):charW(e);shoot(from,to,ti,p=>{spark(p);damage(e,2.5,6);});Snd.one(ti===2?'minigun':'rifle',.45,ti===2?1:1.25);}}
    if(t>4.2){ph=3;t=0;}}
   else{g.position.add(new V3(0,dt*5,0)).addScaledVector(fwd(e).negate(),dt*10);if(t>1.8){scene.remove(g);freeObj(g);return false;}}
   const v=g.position.clone().sub(prev);if(v.lengthSq()>1e-6){const look=g.position.clone().add(v.setY(v.y*.3));g.lookAt(look);}
   const fl=ti===3?5:ti===1?6:11;U.wings.forEach(({w,s})=>w.rotation.z=s*Math.sin(t*fl)*.7);if(U.rot){U.rot.rotation.y+=dt*30;U.trot.rotation.x+=dt*40;Snd.play('drone');}
   if(U.head)U.head.rotation.x=Math.sin(t*3)*.15;if(ti<2&&Math.random()<dt*.6)Snd.squawk(ti);if(ti===3&&ph===2&&Math.random()<dt*.4)Snd.squawk(3);return true;},
  cam(){const p=g.position,T=tc();if(ph===0)return {pos:baseW(ti,2.5,1.2,2.5),look:p.clone(),fov:58};const mid=p.clone().lerp(T,.4);
   return {pos:T.clone().addScaledVector(fwd(e),9).addScaledVector(right(e),4).setY(4.5),look:mid,fov:60};}};
 actors.push(A);return A;}
Snd.play=function(k){if(k==='drone')this.droneSeen=performance.now();};
// ---------- choreographed bombs ----------
function bombModel(ti){const g=new THREE.Group();
 if(ti===0){mesh(GEO.sph,M(0x4b5a32,{roughness:.6}),g,0,0,0,.13,.15,.13);for(let i=0;i<3;i++)mesh(new THREE.TorusGeometry(.13,.012,4,16),M(0x2e3a1e),g,0,-.07+i*.07,0).rotation.x=Math.PI/2;mesh(new THREE.TorusGeometry(.134,.02,4,16),M(0xd63a32),g,0,0,0).rotation.x=Math.PI/2;bx(g,M(0x888888,{metalness:.7}),0,.17,0,.05,.07,.05);bx(g,M(0x888888,{metalness:.7}),.05,.1,0,.02,.16,.04);}
 if(ti===1){mesh(GEO.sph,MAT.gold,g,0,0,0,.17);mesh(GEO.cyl,MAT.gold,g,0,.18,0,.05,.06,.05);mesh(GEO.cyl,M(0x332211),g,.03,.25,0,.012,.1,.012).rotation.z=-.4;}
 if(ti===2){mesh(GEO.cyl,M(0x56632f,{roughness:.6}),g,0,0,0,.08,.26,.08);mesh(GEO.cyl,M(0xf6d02f),g,0,.05,0,.082,.04,.082);mesh(GEO.cyl,M(0x333333),g,0,.15,0,.04,.05,.04);}
 if(ti===3){const pts=[];for(let i=0;i<=10;i++){const t=i/10;pts.push(new THREE.Vector2(.09*Math.sin(Math.min(1,t*1.6)*Math.PI/2)*(t>.85?.6:1),-.2+t*.42));}const sh=mesh(new THREE.LatheGeometry(pts.reverse(),16),PBR('steel',{color:0x4a4f55,metalness:.6}),g,0,0,0);sh.rotation.x=Math.PI;for(let i=0;i<4;i++)bx(g,MAT.dark,0,.24,0,.01,.1,.16).rotation.y=i*Math.PI/4;}
 g.traverse(m=>{if(m.isMesh)m.castShadow=true;});return g;}
const ringG=new THREE.Mesh(new THREE.TorusGeometry(.04,.008,6,12),new THREE.MeshStandardMaterial({color:0xcfd4da,metalness:.9,roughness:.25}));
function bomb(ti,o){const c=chars[ti];if(c.dead||c.ctl)return null;settle(c);let targets=o.all?aliveEnemies(ti):[enemyOf(ti,o)];if(targets[0]==null)return null;
 c.ctl='throw';let k=0,t=0,ph=0,proj=null,from,to,flight=2.1,bm=null;
 const begin=()=>{c.target=targets[k];setState(c,'THROW_PREP');c.st=k?.4:0;t=c.st;ph=0;bm=bombModel(ti);bm.visible=false;c.torso.add(bm);c.bombHeld=bm;};begin();
 ticker('💣 '+TEAMS[ti].name+' PUXOU O PINO!',ti);
 const A={type:'bomb',ti,upd(dt){t+=dt;const e=targets[k];
   if(ph===0){if(t>.55)bm.visible=true;if(t>1.05&&!A.pinned){A.pinned=1;Snd.pin();dropProp(ringG,c.hands[1].getWorldPosition(new V3()),new V3(rand(-1,1),2.5,rand(-1,1)),1.5);}
    if(t>1.6){ph=1;t=0;setState(c,'THROW_RELEASE');Snd.whoosh();}}
   else if(ph===1&&t>.14&&!proj){from=bm.getWorldPosition(new V3());c.torso.remove(bm);c.bombHeld=null;scene.add(bm);bm.position.copy(from);proj=bm;
    to=bases[e].bar.localToWorld(new V3(rand(-1,1),0,rand(-1.4,-.4))).setY(.2);ph=2;t=0;}
   else if(ph===2){const q=Math.min(1,t/flight);proj.position.lerpVectors(from,to,q);proj.position.y+=Math.sin(q*Math.PI)*8;proj.rotation.x+=dt*7;proj.rotation.z+=dt*4;
    if(Math.random()<.7)sprite({pos:proj.position.clone(),tex:ti===1?FX.star:FX.smoke,color:([0xff8a5a,0xffe07a,0xc8e070,0xdddddd,0xff8ec8][ti]||0xff8ec8),size:ti===1?.35:.45,life:.9,grow:2.4,op:.6,add:ti===1});
    if(t>.5&&c.state==='THROW_RELEASE')setState(c,'CROUCH');
    if(q>=1){scene.remove(proj);freeObj(proj);explosion(to,ti,true);bases[e].shake=1;damage(e,chars[e].pose.crouch>.5?70:120,150);if(!chars[e].dead&&!chars[e].ctl&&chars[e].state!=='EVADE'){settle(chars[e]);setState(chars[e],'HURT');}cheer(ti,1.4);ph=3;t=0;A.impact=to.clone();}}
   else if(ph===3&&t>1.3){k++;A.pinned=0;proj=null;if(k<targets.length&&!c.dead&&!chars[targets[k]].dead){begin();}else{c.ctl=null;setState(c,'CROUCH');c.tm=1;return false;}}
   return true;},
  cam(){const P0=c.root.getWorldPosition(new V3()),e=targets[k];if(e==null)return null;const T=chars[e].root.getWorldPosition(new V3()),dir=T.clone().sub(P0).setY(0).normalize(),side=new V3(-dir.z,0,dir.x);
   if(ph<=1)return {pos:P0.clone().addScaledVector(dir,4.4).addScaledVector(side,2.3).setY(2.1),look:P0.clone().setY(1.3),fov:52};
   if(ph===2)return {pos:proj.position.clone().addScaledVector(dir,-4.5).addScaledVector(side,4).setY(proj.position.y+2.2),look:proj.position.clone(),fov:58,damp:4};
   return {pos:A.impact.clone().addScaledVector(dir,-7).addScaledVector(side,5).setY(4.8),look:A.impact.clone().setY(.8),fov:56};}};
 actors.push(A);return A;}
// ---------- heal / advance ----------
function heal(ti){const c=chars[ti];if(c.downed)return revive(c);if(c.dead)return null;c.hp=Math.min(c.max,c.hp+150);c.bhp=Math.min(c.bmax,c.bhp+100);refreshBarrier(ti);Snd.one('heal',1,1);cheer(ti);c.tauntReq=1;shock(c.root.getWorldPosition(new V3()),0x34d17a,1);
 for(let i=0;i<20;i++)sprite({pos:charW(ti,rand(.4,2.4)).add(new V3(rand(-1,1),0,rand(-1,1))),tex:i%2?FX.heart:FX.plus,color:i%3?0x34d17a:0xffc94a,size:rand(.35,.6),life:rand(1.2,1.8),vel:new V3(rand(-.3,.3),rand(1.5,2.6),rand(-.3,.3)),grow:1.2});return {type:'heal'};}
function push(ti,o){const c=chars[ti];if(c.dead||c.ctl)return null;settle(c);c.ctl='push';c.tac='ADVANCE';setState(c,'ADVANCE');let t=0,ph=0,sh=0;const z0=c.root.position.z,y0=c.root.position.y;const dist=o.mini?3.6:5.6,dur=o.mini?1.6:3.4;
 const A={type:'push',ti,upd(dt){t+=dt;
   if(ph===0){c.running=1;const k=ease(t/1.3);c.root.position.z=z0+k*dist;const zz=c.root.position.z;c.root.position.y=(zz>1.1&&zz<2.6?Math.sin((zz-1.1)/1.5*Math.PI)*1.25:0)+y0*(1-k);if(t>=1.3){ph=1;t=0;c.running=0;}}
   else if(ph===1){c.root.position.y=0;sh-=dt;if(sh<=0){sh=WPN[c.wi].iv*1.4;const e=aliveEnemies(ti);if(e.length){c.target=pick(e);fire(c,o.mini?1:2.4);}}if(t>=dur){ph=2;t=0;}}
   else{c.running=1;const k=ease(t/1.3);c.root.position.z=z0+(1-k)*dist;const zz=c.root.position.z;c.root.position.y=(zz>1.1&&zz<2.6?Math.sin((zz-1.1)/1.5*Math.PI)*1.25:0)+y0*k;if(t>=1.3){c.running=0;c.ctl=null;c.root.position.z=z0;c.root.position.y=y0;setState(c,'CROUCH');c.tm=1.2;return false;}}
   if(c.dead){c.ctl=null;return false;}return true;},
  cam(){const P0=c.root.getWorldPosition(new V3()),f=fwd(ti),r=right(ti);return {pos:P0.clone().addScaledVector(f,5).addScaledVector(r,3).setY(2.6),look:P0.clone().setY(1.3),fov:52};}};
 actors.push(A);return A;}
const actors=[];
// ---------- ★ ESPECIAL: TORCIDA ARMADA (the team's bleachers grab glowing rifles and rain tracers on every enemy base for ~6s) ----------
const tgunM=new THREE.MeshStandardMaterial({color:0x1d1f22,metalness:.6,roughness:.4}),armadaL=new THREE.PointLight(0xffffff,0,45,1.2);scene.add(armadaL);
function torcidaArmada(ti){const c=chars[ti];if(c.elim||Round.end)return null;const foes=()=>chars.filter(x=>!x.dead&&x.ti!==ti);if(!foes().length)return null;
 const B=bases[ti],bl=B.bl,glowM=new THREE.MeshBasicMaterial({color:new THREE.Color(TEAMS[ti].color).lerp(new THREE.Color(0xfff0b0),.5)}),pool=B.fans.slice().sort(()=>Math.random()-.5).slice(0,Math.min(32,B.fans.length));
 const sh=pool.map(f=>{const g=new THREE.Group();g.position.set(0,.5,.32);f.g.add(g);const b=new THREE.Mesh(GEO.box,tgunM);b.scale.set(.07,.1,.44);g.add(b);const gl=new THREE.Mesh(GEO.box,glowM);gl.scale.set(.025,.025,.4);gl.position.set(0,.065,.02);g.add(gl);
  const st=new THREE.Mesh(GEO.box,tgunM);st.scale.set(.05,.12,.06);st.position.set(0,-.08,-.08);g.add(st);const mz=new THREE.Object3D();mz.position.z=.27;g.add(mz);f.armed=true;f.cheer=7.5;return {f,g,mz,cd:rand(.15,1.1),tg:null};});
 armadaL.color.setHex(TEAMS[ti].color);armadaL.position.copy(bl.localToWorld(new V3(0,6.5,-21)));let t=0,duck=.8;cheer(ti,2);Snd.torcida();Snd.musBoost(1,8);ticker('🔥 TORCIDA ARMADA DE '+TEAMS[ti].name+'!',ti);
 const A={type:'armada',ti,t:0,shots:0,hits:0,dmg:0,upd(dt){t+=dt;A.t=t;const live=t>.7&&t<6.7,F=foes();armadaL.intensity=live?70+Math.random()*110:Math.max(0,armadaL.intensity-dt*300);
   for(const s of sh){if(!live||!F.length)break;if(!s.tg||s.tg.dead||Math.random()<dt*.35)s.tg=pick(F);const e=s.tg.ti,bar=chars[e].bhp>0&&Math.random()<.45,to=(bar?barrierW(e):charW(e)).add(new V3(rand(-.35,.35),rand(-.2,.2),rand(-.35,.35)));s.g.lookAt(to);s.cd-=dt;
    if(s.cd<=0){s.cd=rand(.26,.6);const from=s.mz.getWorldPosition(new V3());sprite({pos:from,tex:FX.flash,size:rand(.8,1.2),life:.08,add:true,color:0xffe2a0});A.shots++;
     shoot(from,to,ti,p=>{spark(p);A.hits++;if(Math.random()<.2)dust(p,2);const h0=chars[e].hp+chars[e].bhp;bar?damage(e,0,2.6):damage(e,1.7,0);A.dmg+=h0-chars[e].hp-chars[e].bhp;bases[e].shake=Math.max(bases[e].shake,.45);},rand(55,70));Snd.crowdShot(from);}}
   duck-=dt;if(live&&duck<=0){duck=rand(1.1,1.7);Cam.shake=Math.max(Cam.shake,.22);for(const e of F){if(e.ctl)continue;if(Math.random()<.35)evade(e,armadaL.position);else if(e.state==='FIRE'||e.state==='PEEK_AIM'){setState(e,'CROUCH');e.tm=rand(.8,1.4);}}}
   if(t>7.3){for(const s of sh){s.f.g.remove(s.g);s.f.armed=false;}glowM.dispose();armadaL.intensity=0;return false;}return true;},
  cam(){const sg=ti%2?1:-1,Pp=(a,R,y)=>bl.localToWorld(new V3(R*Math.sin(a),y,-R*Math.cos(a)));
   if(t<3){const k=ease(t/3);return {pos:Pp(sg*lerp(.5,-.4,k),17.2,3.1),look:Pp(sg*lerp(.28,-.16,k),24,3.7),fov:56,damp:6};}
   return {pos:Pp(sg*.12,25.4,8.8),look:new V3(0,.8,0),fov:62,damp:2.5};}};
 for(const e of foes())if(Math.random()<.6)evade(e,armadaL.position);
 actors.push(A);return A;}
