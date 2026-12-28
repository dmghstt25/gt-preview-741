'use strict';
// ===== audio2.js (v15): real-recording sound banks, variation pools, impacts, footsteps, cinematic stingers, proper ducking,
//       two original Aura/Phonk tracks and a "+ MP3" button. Loaded right after audio.js; extends Snd. Sources: sfx/SOURCES.txt =====
(()=>{const S=Snd,V='?v=15';
// ---------- banks (every family has several takes; never the same take twice in a row) ----------
const BANK={gun_rifle:3,gun_ak:3,gun_shotgun:3,gun_pistol:3,gun_minigun:3,gun_sniper:3,gun_bazooka:3,flame_loop:1,hit_dirt:4,hit_metal:4,hit_wood:3,hit_whiz:3,boom_big:3,boom_small:3,boom_distant:2,
 whistle:2,step_mud:6,whoosh:3,cine_braam:1,cine_braam_low:1,cine_riser:1,cine_subdrop:1,pw_heal:1,pw_shield:1,pw_siren:1,pw_firework:2,pw_sizzle:1,ui_click:1,ui_pop:1,crowd_applause:1,crowd_clap:1,amb_war_bed:1};
const ONE=new Set(['flame_loop','cine_braam','cine_braam_low','cine_riser','cine_subdrop','pw_heal','pw_shield','pw_siren','pw_sizzle','ui_click','ui_pop','crowd_applause','crowd_clap','amb_war_bed']);
const files=[];for(const k in BANK){if(ONE.has(k))files.push(k);else for(let i=1;i<=BANK[k];i++)files.push(k+'_'+i);}
const RAW={};files.forEach(n=>{RAW[n]=fetch('sfx/v2/'+n+'.mp3'+V).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);});
S.bk={};S.bkReady=0;S.bkLast={};
function decodeBank(){const c=S.ctx;if(!c||S.bkDec)return;S.bkDec=1;files.forEach(n=>RAW[n].then(ab=>ab?new Promise((res,rej)=>{const q=c.decodeAudioData(ab,res,rej);if(q&&q.catch)q.catch(rej);}):null).then(b=>{if(b){S.buf['v2_'+n]=b;S.bkReady++;}}).catch(()=>{}));}
S.take=function(fam){const n=BANK[fam];if(!n)return null;if(ONE.has(fam))return this.buf['v2_'+fam]?'v2_'+fam:null;let i,g=0;do{i=1+((Math.random()*n)|0);}while(n>1&&i===this.bkLast[fam]&&g++<6);this.bkLast[fam]=i;const k='v2_'+fam+'_'+i;return this.buf[k]?k:null;};
// play one take through the 3D bus; returns false when the bank is not loaded yet (callers then fall back to the old recipes)
S.play2=function(fam,pos,o){o=o||{};const k=this.take(fam);if(!k)return false;const b=this.bus(pos,o);this.smp(b,k,{rate:(o.rate||1)*rand(1-(o.pj??.04),1+(o.pj??.04)),vol:o.v??1,delay:o.delay||0,off:o.off||0,dur:o.dur});return true;};
// ---------- mix: dedicated duck stage for music / sfx / ambience, driven by the leader voices ----------
const _init=S.init.bind(S);S.init=function(){const c=_init();if(c&&!S.duckG){try{
 // re-route: sfx and amb pass through their own duck gains before the master; music bus gets one too
 S.sfx.disconnect();S.amb.disconnect();S.duckSfx=c.createGain();S.duckAmb=c.createGain();S.sfx.connect(S.duckSfx);S.duckSfx.connect(S.m);S.amb.connect(S.duckAmb);S.duckAmb.connect(S.m);
 S.duckG=1;decodeBank();}catch(e){console.warn('mix',e);}}return c;};
if(S.ctx&&!S.duckG)S.init();
const DUCK={music:.32,sfx:.6,amb:.5};// about -10 dB music, -4.5 dB sfx, -6 dB ambience while a leader talks
S.duck=function(on){const c=this.ctx;if(!c)return;const t=c.currentTime,set=(g,v)=>{if(!g)return;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.setTargetAtTime(v,t,on?.03:.18);};
 const MU=this.music;if(MU.base0==null)MU.base0=MU.base;MU.base=on?MU.base0*DUCK.music:MU.base0;if(this.mus){this.mus.gain.cancelScheduledValues(t);this.mus.gain.setTargetAtTime(MU.mode?MU.base:0,t,on?.03:.18);}
 set(this.duckSfx,on?DUCK.sfx:1);set(this.duckAmb,on?DUCK.amb:1);if(this.sfx){this.sfx.gain.cancelScheduledValues(t);this.sfx.gain.setTargetAtTime(1,t,.1);}};
// big hits push the music down a touch so the boom reads (and the music comes back by itself)
S.punch=function(db){const c=this.ctx;if(!c||!this.mus||this.isVoicePlaying())return;const t=c.currentTime,g=this.mus.gain,v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t);g.linearRampToValueAtTime(v*Math.pow(10,-(db||4)/20),t+.03);g.setTargetAtTime(this.music.mode?this.music.base:0,t+.25,.35);};
// ---------- weapons: real recordings first, the old layered recipes stay as the fallback while loading ----------
const OLDSHOT=S.shot.bind(S),WN=['rifle','minigun','shotgun','ak','pistol','sniper','bazooka','flame'];
const GUN2={rifle:{v:1,hp:70,peak:[3200,2,1],rev:.22,panJ:.05,life:2},minigun:{v:.6,hp:160,rev:.1,panJ:.06,life:1,pj:.06},shotgun:{v:1.15,lowShelf:[110,3],rev:.4,panJ:.12,life:3},ak:{v:1.05,lowShelf:[140,3],rev:.3,panJ:.05,life:2.4},
 pistol:{v:.85,hp:300,rev:.2,panJ:.06,life:1.2},sniper:{v:1.2,lowShelf:[90,3],rev:.55,life:3.5},bazooka:{v:1.1,lowShelf:[100,3],rev:.45,life:3}};
S.shot=function(ti,pos){const n=WN[ti];if(!n)return;if(n==='flame')return this.flame(pos);if(!this.live()||!this.gap('w'+ti,n==='minigun'?40:n==='shotgun'?150:n==='pistol'?85:n==='sniper'?400:n==='bazooka'?600:60))return;
 const o=GUN2[n];if(n==='minigun')try{this.spinUp(pos);}catch(e){}
 if(!this.play2('gun_'+n,pos,{vol:o.v,hp:o.hp,peak:o.peak,lowShelf:o.lowShelf,rev:o.rev,panJ:o.panJ,life:o.life,pj:o.pj})){if(ti<5)this.last['w'+ti]=0,OLDSHOT(ti,pos);return;}
 if(n==='shotgun')setTimeout(()=>{try{this.rack(2,pos);}catch(e){}},260);if(n==='sniper')setTimeout(()=>{try{this.rack(0,pos);}catch(e){}},700);
 if(n==='bazooka'||n==='sniper')this.punch(n==='bazooka'?5:3);};
// flamethrower: one looping real fire per shooter, faded in while firing
S.flame=function(pos){if(!this.live())return;const c=this.ctx,b=this.buf.v2_flame_loop;if(!b)return;const k='fl'+((pos&&pos.x*7+pos.z)|0);let F=this.flames||(this.flames={});
 let L=F.cur;if(!L){const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter(),pn=c.createStereoPanner();s.buffer=b;s.loop=true;s.loopStart=.05;s.loopEnd=b.duration-.05;f.type='lowpass';f.frequency.value=5200;g.gain.value=0;
  s.connect(f);f.connect(g);g.connect(pn);pn.connect(this.sfx);s.start();L=F.cur={s,g,pn,t:0};}
 const sp=this.spatial(pos),t=c.currentTime;L.g.gain.setTargetAtTime(.9*sp.g,t,.05);L.pn.pan.setTargetAtTime(sp.pan,t,.05);L.t=performance.now();
 clearTimeout(L.to);L.to=setTimeout(()=>{if(performance.now()-L.t>=230){L.g.gain.setTargetAtTime(0,c.currentTime,.12);setTimeout(()=>{if(F.cur===L&&performance.now()-L.t>900){try{L.s.stop();}catch(e){}F.cur=null;}},1000);}},250);};
// ---------- explosions: real layered booms + a little sub for weight on phones ----------
const OLDBOOM=S.boom.bind(S);
S.boom=function(big,pos){big=big!==false;if(!this.live())return;if(!this.gap('boom',60))return;if(!this.play2(big?'boom_big':'boom_small',pos,{vol:big?1.25:.95,rev:.55,lowShelf:[80,2],life:5.5,pj:.06})){this.last.boom=0;return OLDBOOM(big,pos);}
 const b=this.bus(pos,{vol:big?.9:.5,rev:.2,life:2});this.osc(b,{f0:rand(52,62),f1:24,dur:big?1.1:.7,vol:big?.7:.4});
 if(big&&Math.random()<.7)this.play2('hit_dirt',pos,{vol:.5,delay:rand(.25,.5),rev:.3});this.punch(big?6:3);};
// ---------- bullet impacts + flybys: dirt / metal / wood depending on what was hit, throttled ----------
const _shoot=shoot;shoot=function(from,to,ti,onHit,speed){const cb=onHit;_shoot(from,to,ti,p=>{try{S.impact(p,to);}catch(e){}cb&&cb(p);},speed);
 try{if(S.live()&&Math.random()<.18&&S.gap('whiz',260)){const cp=camera.position,d=new V3().subVectors(to,from),t=clamp(new V3().subVectors(cp,from).dot(d)/d.lengthSq(),0,1),cl=from.clone().addScaledVector(d,t);
  if(cl.distanceTo(cp)<6)S.play2('hit_whiz',cl,{vol:.5,delay:(from.distanceTo(cl)/((speed||45)))*.9,rev:.1,life:1});}}catch(e){}};
S.impact=function(p,to){if(!this.live()||!this.gap('imp',55))return;if(Math.random()<.4)return;const y=p.y;let fam='hit_dirt';
 if(y>.25){let best=1e9,ti=-1;for(const b of bases){const d=b.bar.getWorldPosition(new V3()).distanceTo(p);if(d<best){best=d;ti=bases.indexOf(b);}}fam=best<2.6?(ti===0||ti===4?'hit_wood':(Math.random()<.6?'hit_metal':'hit_wood')):'hit_dirt';}
 this.play2(fam,p,{vol:fam==='hit_metal'?.55:.7,rev:.2,life:1.5,pj:.08});};
// ---------- footsteps in the mud for running leaders ----------
const _uc=updChar;updChar=function(c,dt,time){_uc(c,dt,time);try{if(c.dead||!S.live())return;const mv=c.state==='MOVE'||(c.ctl==='push'&&c.running);if(!mv){c.stepT=0;return;}
 c.stepT=(c.stepT||0)-dt;if(c.stepT<=0){c.stepT=c.gait==='run'||c.running?.3:.42;if(S.gap('step'+c.ti,200))S.play2('step_mud',c.root.getWorldPosition(new V3()),{vol:.55,rev:.08,life:1,pj:.07});}}catch(e){}};
// ---------- crowd: real applause under the cheers, and the bleachers clap along on big moments ----------
const OLDCHEER=S.cheer.bind(S);S.cheer=function(v){v=v||1;const ok=this.live()&&this.last.cheer;OLDCHEER(v);if(this.live()&&v>=1.2&&this.gap('appl',2500))this.play2(v>1.5?'crowd_applause':'crowd_clap',null,{vol:.45*Math.min(1.4,v),rev:.35,panJ:.5,life:7,pj:.05});};
// ---------- cinematic stingers on the big story beats (downed / revive / elimination / Torcida Armada / victory) ----------
const _dn=S.downed.bind(S);S.downed=function(pos){_dn(pos);this.play2('cine_braam_low',null,{vol:.75,rev:.3,life:6,pj:0});this.play2('cine_subdrop',null,{vol:.5,rev:0,life:3,pj:0});};
const _el=S.elim.bind(S);S.elim=function(pos){_el(pos);this.play2('cine_braam',null,{vol:.9,rev:.3,life:6,pj:0});};
const _rv=S.revive.bind(S);S.revive=function(pos){_rv(pos);this.play2('pw_heal',pos,{vol:.8,rev:.4,life:3,pj:0});this.play2('crowd_applause',null,{vol:.4,rev:.3,life:7});};
const _ta=S.torcida.bind(S);S.torcida=function(){this.play2('cine_riser',null,{vol:.7,rev:.2,life:4,pj:0});setTimeout(()=>{try{_ta();this.play2('cine_braam',null,{vol:.8,rev:.3,life:6,pj:0});}catch(e){}},900);};
S.victory=function(){this.play2('crowd_applause',null,{vol:.7,rev:.3,life:7});this.play2('pw_firework',null,{vol:.7,rev:.4,life:5,delay:.4});this.play2('pw_firework',null,{vol:.6,rev:.4,life:5,delay:1.3});};
S.whistleIn=function(pos,cb,d){const ok=this.play2('whistle',pos,{vol:.75,rev:.3,life:3,pj:.03});setTimeout(()=>{try{cb&&cb();}catch(e){}},(d||1.55)*1000);return ok;};
// ---------- ambience: real distant-war bed on top of the day/night beds ----------
const _sl=S.startLoops.bind(S);S.startLoops=function(){_sl();const c=this.ctx;if(!c||this.loops.war)return;const tryStart=()=>{const b=this.buf.v2_amb_war_bed;if(!b){setTimeout(tryStart,800);return;}if(this.loops.war)return;
 const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.loop=true;s.loopStart=.05;s.loopEnd=b.duration-.05;g.gain.value=0;s.connect(g);g.connect(this.amb);s.start();this.loops.war={s,g,v:0};};tryStart();};
const _tk=S.tick.bind(S);S.tick=function(){_tk();if(!this.ctx||!this.ready)return;try{const n=clamp(Sky.night||0,0,1);this.fadeLoop('war',.26+.08*n,2);
 if(this.live()&&Math.random()<.004)this.play2('boom_distant',null,{vol:.35,lp:700,rev:.9,panJ:.9,life:6,pj:.1});}catch(e){}};
// ---------- music: + 2 original Aura/Phonk tracks and a "+ MP3" button for the owner's own file ----------
const MTR=S.musicTracks,MU=S.music;MTR.push({src:'sfx/music/phonk-aura.mp3'+V,ic:'cowbell',label:'4·AURA'},{src:'sfx/music/phonk-drift.mp3'+V,ic:'cowbell',label:'5·PHONK'},{src:'',ic:'folder',label:'6·MP3',user:true});
MU.pl.push(null,null,null);MU.gain.push(null,null,null);const NM=MTR.length;// 7 slots: 0 off + 6 tracks
S.setMusicMode=function(m){m=((m%NM)+NM)%NM;if(MTR[m]&&MTR[m].user&&!MTR[m].src)m=0;MU.mode=m;MU.on=m>0;MU.started=MU.on;const c=this.init();if(!c)return m;if(c.state!=='running')c.resume().catch(()=>{});this.musApply2(1.0);return m;};
S.cycleMusic=function(){return this.setMusicMode(MU.mode+1);};
S.musApply2=function(fade){const c=this.ctx;if(!c)return;const t=c.currentTime,bus=this.musBus();
 for(let i=1;i<NM;i++){const on=MU.mode===i;if(!on&&!MU.pl[i])continue;if(!MTR[i].src)continue;const a=this.musPlayer(i),g=MU.gain[i];
  if(on){a.preload='auto';if(a.paused){const pr=a.play();if(pr&&pr.catch)pr.catch(()=>{MU.pending=true;});}}
  if(g){g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(on?(MTR[i].gain||1):0,t+(on?fade:.6));}
  if(!on)setTimeout(()=>{if(MU.mode!==i&&!a.paused)a.pause();},700);}
 bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);bus.gain.linearRampToValueAtTime(MU.mode?MU.base:0,t+(MU.mode?fade:.5));};
S.musApply=S.musApply2;
// the phonk loops are mixed hotter than the orchestral tracks: trim them so switching tracks keeps the same level
MTR[4].gain=.62;MTR[5].gain=.55;
S.loadUserMp3=function(file){if(!file)return;const i=NM-1,T=MTR[i];if(T.url)URL.revokeObjectURL(T.url);T.url=URL.createObjectURL(file);T.src=T.url;T.label='6·'+(file.name||'MP3').replace(/\.[^.]+$/,'').slice(0,8).toUpperCase();T.gain=.8;
 const old=MU.pl[i];if(old){try{old.pause();}catch(e){}old.src=T.src;old.load();}this.unlock();this.setMusicMode(i);if(typeof updToggles==='function')updToggles();};
// "+ MP3" button under the music toggle (owner's control panel only: hidden with ?live=1 like the rest of the dock)
try{const b=document.createElement('button');b.className='mt rv';b.id='tMp3';b.innerHTML='<span class="mi">'+ICONS.folder+'</span><small>+ MP3</small>';
 const inp=document.createElement('input');inp.type='file';inp.accept='audio/*,.mp3';inp.style.display='none';inp.onchange=()=>{S.loadUserMp3(inp.files&&inp.files[0]);inp.value='';};
 b.onclick=()=>{S.unlock();inp.click();};$('#tog').insertBefore(b,$('#tMus').nextSibling);document.body.appendChild(inp);
 const st=document.createElement('style');st.textContent='body.hideDock #tMp3{display:none}';document.head.appendChild(st);}catch(e){}
try{for(const i of [4,5]){const l=document.createElement('link');l.rel='prefetch';l.href=MTR[i].src;l.as='audio';document.head.appendChild(l);}}catch(e){}
// ?music=4 / ?music=5 start a phonk track directly
{const m=parseInt(P.get('music')||'0',10);if(m>=4&&m<=5){MU.mode=m;MU.on=true;}}
S.v2=true;})();
