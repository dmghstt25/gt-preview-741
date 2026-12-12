'use strict';
// ===== audio.js: pro battlefield audio engine (layered weapons, per-shot variation, 3D pan/distance, slapback tail, reloads, explosions, ambience, limiter) =====
// Extends Snd from game.js. Why v4 sounded identical: each weapon was ONE short normalized gunshot sample played dry through the same chain with only +-5% pitch,
// so all four guns shared the same transient/body/tail. Here every gun gets its own layered recipe + EQ, and every shot re-rolls pitch/offset/filters/pan.
(()=>{const S=Snd;S.maxVoices=64;S.spin=0;S.spinT=0;
S.init=function(){if(this.ctx)return this.ctx;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;const c=this.ctx=new AC();
  this.m=c.createGain();this.m.gain.value=this.on?.95:0;const glue=c.createDynamicsCompressor(),lim=c.createDynamicsCompressor(),out=c.createGain();
  glue.threshold.value=-18;glue.knee.value=8;glue.ratio.value=3.5;glue.attack.value=.004;glue.release.value=.2;lim.threshold.value=-2.5;lim.knee.value=0;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.08;out.gain.value=.92;
  this.m.connect(glue);glue.connect(lim);lim.connect(out);out.connect(c.destination);this.sfx=c.createGain();this.sfx.connect(this.m);this.amb=c.createGain();this.amb.connect(this.m);
  const sr=c.sampleRate,ir=c.createBuffer(2,(sr*2.2)|0,sr);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++){const t=i/sr;d[i]=t<.012?0:(Math.random()*2-1)*Math.pow(1-t/2.2,3.2)*.55;}
   for(const [dl,gn] of [[.085,.5],[.14,.32],[.23,.2]]){const k=((dl+(ch?.011:0))*sr)|0;for(let j=0;j<180;j++)d[k+j]+=(Math.random()*2-1)*gn*(1-j/180);}}
  this.rev=c.createConvolver();this.rev.buffer=ir;const rlp=c.createBiquadFilter(),rg=c.createGain();rlp.type='lowpass';rlp.frequency.value=3800;rg.gain.value=.5;this.rev.connect(rlp);rlp.connect(rg);rg.connect(this.m);
  const nb=c.createBuffer(1,sr*2,sr),a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;this.nbuf=nb;this.load();}catch(e){this.ctx=null;}return this.ctx;};
// camera-relative pan + distance attenuation + air absorption
S.spatial=function(pos){if(!pos||typeof camera==='undefined')return {pan:rand(-.2,.2),g:1,lp:16000,d:12};const v=pos.clone().applyMatrix4(camera.matrixWorldInverse),d=v.length();
  return {pan:clamp(v.x/(Math.abs(v.z)+3),-.85,.85),g:clamp(1.3/(1+Math.max(0,d-5)*.045),.28,1.15),lp:clamp(17000-d*230,3500,17000),d};};
S.bus=function(pos,o){const c=this.ctx,sp=this.spatial(pos),inp=c.createGain(),lp=c.createBiquadFilter(),pn=c.createStereoPanner(),snd=c.createGain();let last=lp;
  lp.type='lowpass';lp.frequency.value=Math.min(sp.lp,o.lp||20000)*rand(.9,1.05);inp.gain.value=(o.vol??1)*sp.g;inp.connect(lp);
  const add=(type,f,g,q)=>{const n=c.createBiquadFilter();n.type=type;n.frequency.value=f*rand(.92,1.08);if(g!=null)n.gain.value=g+rand(-1,1);if(q)n.Q.value=q;last.connect(n);last=n;};
  if(o.lowShelf)add('lowshelf',o.lowShelf[0],o.lowShelf[1]);if(o.peak)add('peaking',o.peak[0],o.peak[1],o.peak[2]||1);if(o.hp)add('highpass',o.hp);
  pn.pan.value=clamp(sp.pan+rand(-(o.panJ||0),o.panJ||0),-1,1);last.connect(pn);pn.connect(this.sfx);snd.gain.value=(o.rev??.25)*(.6+Math.min(1,sp.d/30));pn.connect(snd);snd.connect(this.rev);
  setTimeout(()=>{try{inp.disconnect();pn.disconnect();snd.disconnect();}catch(e){}},(o.life||2.5)*1000);return inp;};
S.smp=function(dst,n,o){const b=this.buf[n];if(!b||this.voices>=this.maxVoices)return;const c=this.ctx,s=c.createBufferSource(),g=c.createGain(),t=c.currentTime+(o.delay||0),v=o.vol??1;s.buffer=b;s.playbackRate.value=o.rate||1;g.gain.value=v;
  if(o.dur){g.gain.setValueAtTime(v,t+o.dur*.6);g.gain.linearRampToValueAtTime(0,t+o.dur);}s.connect(g);g.connect(dst);s.start(t,Math.min(o.off||0,b.duration-.05));if(o.dur)s.stop(t+o.dur+.02);this.voices++;s.onended=()=>{this.voices--;try{g.disconnect();}catch(e){}};};
S.nz=function(dst,o){const c=this.ctx,t=c.currentTime+(o.delay||0),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nbuf;f.type=o.t||'bandpass';f.Q.value=o.q||1;
  f.frequency.setValueAtTime(o.f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,o.f1||o.f0),t+o.dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.vol,t+(o.att||.002));g.gain.exponentialRampToValueAtTime(.0008,t+o.dur);
  s.connect(f);f.connect(g);g.connect(dst);s.start(t,Math.random()*Math.max(0,1.9-o.dur));s.stop(t+o.dur+.03);};
S.osc=function(dst,o){const c=this.ctx,t=c.currentTime+(o.delay||0),s=c.createOscillator(),g=c.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(o.f0,t);s.frequency.exponentialRampToValueAtTime(Math.max(20,o.f1||o.f0),t+o.dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.vol,t+(o.att||.003));g.gain.exponentialRampToValueAtTime(.0008,t+o.dur);s.connect(g);g.connect(dst);s.start(t);s.stop(t+o.dur+.03);};
// ---------- weapon recipes (each layer re-randomized every shot) ----------
const GUN={
 rifle(p){const b=S.bus(p,{vol:.95,hp:90,peak:[3400,4,1.2],lowShelf:[160,-2],rev:.22,panJ:.05,life:2});S.smp(b,'rifle',{rate:rand(1.06,1.2),vol:.85,off:rand(0,.012)});
  S.nz(b,{t:'highpass',f0:rand(3800,5200),dur:rand(.016,.026),vol:.85});S.osc(b,{f0:rand(205,255),f1:90,dur:.07,vol:.35});S.nz(b,{t:'bandpass',f0:rand(1300,1700),f1:700,q:.8,dur:.16,vol:.12,delay:.004});},
 ak(p){const b=S.bus(p,{vol:1.05,lowShelf:[170,5],peak:[650,3,.9],lp:7000,rev:.3,panJ:.05,life:2.5});S.smp(b,'ak',{rate:rand(.84,.95),vol:.95,off:rand(0,.01)});
  S.osc(b,{f0:rand(122,152),f1:48,dur:rand(.14,.18),vol:.7});S.nz(b,{t:'lowpass',f0:1800,f1:250,dur:.12,vol:.35});
  S.nz(b,{t:'bandpass',f0:rand(2500,3100),q:6,dur:.03,vol:.32,delay:rand(.045,.06)});S.osc(b,{type:'triangle',f0:rand(1650,1950),f1:1500,dur:.04,vol:.12,delay:rand(.05,.065)});},
 shotgun(p){const b=S.bus(p,{vol:1.15,lowShelf:[110,7],lp:6000,rev:.42,panJ:.04,life:3.2});S.smp(b,'shotgun',{rate:rand(.78,.88),vol:1});S.smp(b,'explosion',{rate:rand(1.7,1.95),vol:.3,dur:.45});
  S.osc(b,{f0:rand(78,92),f1:32,dur:.38,vol:.85});S.nz(b,{t:'bandpass',f0:rand(850,1050),f1:260,q:.6,dur:rand(.55,.75),vol:.28,delay:.01});S.nz(b,{t:'highpass',f0:2600,dur:.03,vol:.5});},
 minigun(p){const b=S.bus(p,{vol:.72,hp:120,peak:[2200,3,1.4],rev:.18,panJ:.08,life:1.4}),sp=S.spin;S.smp(b,'minigun',{rate:rand(.98,1.12)*(.9+sp*.15),vol:.8,off:rand(0,.35),dur:.085});
  S.nz(b,{t:'bandpass',f0:rand(1800,2400),q:2,dur:.03,vol:.4});S.osc(b,{type:'square',f0:rand(95,110)*(.9+sp*.2),f1:70,dur:.04,vol:.12});
  if(Math.random()<.45)S.osc(b,{f0:rand(4200,6200),f1:rand(3800,5600),dur:.05,vol:.05,delay:rand(.15,.4)});}};
GUN.pistol=function(p){const b=S.bus(p,{vol:.9,hp:140,peak:[2600,5,1.3],lowShelf:[200,1],rev:.28,panJ:.06,life:1.8});S.smp(b,'rifle',{rate:rand(1.35,1.55),vol:.7,off:rand(0,.008),dur:.22});
  S.nz(b,{t:'highpass',f0:rand(4200,6000),dur:rand(.01,.018),vol:.95});S.osc(b,{type:'triangle',f0:rand(300,360),f1:110,dur:.06,vol:.42});S.osc(b,{f0:rand(150,180),f1:60,dur:.09,vol:.4});
  S.nz(b,{t:'bandpass',f0:rand(1900,2400),f1:900,q:1.2,dur:.09,vol:.2,delay:.003});S.nz(b,{t:'highpass',f0:3500,dur:.015,vol:.25,delay:rand(.07,.09)});};
const WN=['rifle','minigun','shotgun','ak','pistol'];
S.shot=function(ti,pos){const n=WN[ti];if(!this.live()||!this.gap('w'+ti,n==='minigun'?45:n==='shotgun'?150:n==='pistol'?85:60))return;try{if(n==='minigun')this.spinUp(pos);GUN[n](pos);}catch(e){}};
S.spinUp=function(pos){const c=this.ctx,t=c.currentTime;this.spinT=performance.now();this.spin=Math.min(1,this.spin+.09);
  if(!this.mot){const o1=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain(),pn=c.createStereoPanner();o1.type='sawtooth';o2.type='square';o1.frequency.value=55;o2.frequency.value=57;
   f.type='bandpass';f.frequency.value=900;f.Q.value=1.2;g.gain.value=0;o1.connect(f);o2.connect(f);f.connect(g);g.connect(pn);pn.connect(this.sfx);o1.start();o2.start();this.mot={o1,o2,g,pn};}
  const M=this.mot;M.pn.pan.setTargetAtTime(this.spatial(pos).pan,t,.05);M.o1.frequency.setTargetAtTime(70+this.spin*150,t,.12);M.o2.frequency.setTargetAtTime(73+this.spin*153,t,.12);M.g.gain.setTargetAtTime(.06*this.spatial(pos).g,t,.05);};
S.casing=function(pos){if(!this.live()||!this.gap('cas',70))return;const b=this.bus(pos,{vol:.5,hp:2500,rev:.1,life:1}),d=rand(.25,.45);for(let i=0;i<2;i++)this.osc(b,{f0:rand(3600,5600),f1:rand(3200,5000),dur:.06,vol:.09/(i+1),delay:d+i*rand(.06,.1)});};
// ---------- reload foley (weapon specific) ----------
S.reload=function(ti,pos){if(!this.live())return;const b=this.bus(pos,{vol:.8,rev:.12,life:1.5});this.nz(b,{t:'bandpass',f0:rand(800,1000),f1:600,q:.7,dur:.25,vol:.18});
  this.nz(b,{t:'highpass',f0:3000,dur:.02,vol:.3,delay:.18});this.osc(b,{type:'square',f0:[1400,900,1100,1250,1650][ti||0],f1:700,dur:.02,vol:.08,delay:.18});};
S.magOut=function(ti,pos){if(!this.live())return;ti=ti||0;const b=this.bus(pos,{vol:.85,rev:.1,life:1.4}),f=[2600,1500,2200,2300,2900][ti];this.nz(b,{t:'highpass',f0:f,dur:.035,vol:.55});
  this.osc(b,{type:'square',f0:f*.4,f1:f*.25,dur:.03,vol:.12});this.osc(b,{f0:180,f1:90,dur:.09,vol:.45,delay:.02});this.nz(b,{t:'bandpass',f0:500,q:2,dur:.08,vol:.3,delay:rand(.35,.5)});};
S.magIn=function(ti,pos){if(!this.live())return;ti=ti||0;const b=this.bus(pos,{vol:.85,rev:.1,life:1.2});if(ti===2){this.nz(b,{t:'bandpass',f0:rand(1600,2000),f1:1200,q:1.5,dur:.09,vol:.4});this.osc(b,{type:'square',f0:900,f1:600,dur:.025,vol:.14,delay:.08});return;}
  const k=ti===3?.8:ti===1?.65:1;this.nz(b,{t:'bandpass',f0:1400*k,f1:1900*k,q:1.2,dur:.07,vol:.3});this.nz(b,{t:'highpass',f0:3200*k,dur:.03,vol:.7,delay:.07});this.osc(b,{type:'square',f0:950*k,f1:600*k,dur:.03,vol:.2,delay:.07});this.osc(b,{f0:210,f1:120,dur:.07,vol:.5,delay:.09});};
S.rack=function(ti,pos){if(!this.live())return;ti=ti||0;const b=this.bus(pos,{vol:.9,rev:.14,life:1.5});
  if(ti===2){this.nz(b,{t:'bandpass',f0:1300,q:1.5,dur:.07,vol:.6});this.osc(b,{type:'square',f0:420,f1:260,dur:.05,vol:.2});this.nz(b,{t:'bandpass',f0:1700,q:1.5,dur:.06,vol:.7,delay:.16});this.osc(b,{type:'square',f0:520,f1:330,dur:.05,vol:.22,delay:.16});}
  else if(ti===1){this.osc(b,{type:'sawtooth',f0:60,f1:190,dur:.5,vol:.08});this.nz(b,{t:'highpass',f0:3000,dur:.03,vol:.5,delay:.05});}
  else{const k=ti===3?.75:1;this.nz(b,{t:'highpass',f0:2600*k,dur:.04,vol:.55});this.osc(b,{type:'square',f0:800*k,f1:500*k,dur:.03,vol:.18});this.nz(b,{t:'highpass',f0:3400*k,dur:.045,vol:.75,delay:.12});this.osc(b,{type:'triangle',f0:2300*k,f1:2100*k,dur:.12,vol:.06,delay:.13});}};
// ---------- explosions: sample + sub-bass thump + low roar + debris crackle + dirt rain-down ----------
S.boom=function(big,pos){if(!this.live()||!this.gap('boom',60))return;big=big!==false;const b=this.bus(pos,{vol:big?1.25:.8,rev:.6,lowShelf:[90,4],life:4.5});this.smp(b,'explosion',{rate:rand(.78,1.08),vol:1,off:rand(0,.04)});
  this.osc(b,{f0:rand(50,66),f1:20,dur:big?1.4:.9,vol:big?1.1:.6});this.nz(b,{t:'lowpass',f0:rand(800,1100),f1:90,q:.7,dur:big?1.2:.8,vol:big?.55:.3});
  for(let i=0,n=big?14:7;i<n;i++)this.nz(b,{t:'highpass',f0:rand(2500,6000),dur:rand(.01,.03),vol:rand(.06,.22),delay:rand(.25,1.6)});this.nz(b,{t:'bandpass',f0:2400,f1:700,q:.8,dur:1.3,vol:.14,delay:.2});
  if(big&&Math.random()<.6)this.nz(b,{t:'bandpass',f0:300,f1:120,q:.9,dur:1.8,vol:.18,delay:.5});};
S.cheer=function(v){if(!this.live()||!this.gap('cheer',700))return;v=v||1;const b=this.bus(null,{vol:.85,rev:.35,life:4,panJ:.4});this.smp(b,'cheer',{rate:rand(.92,1.08),vol:v*.8,off:rand(0,.15)});if(v>1)this.smp(b,'cheer',{rate:rand(.86,.95),vol:.5,delay:rand(.2,.4)});};
// ---------- ambience: crowd murmur bed + distant front-line gunfire/artillery ----------
const _sl=S.startLoops.bind(S);S.startLoops=function(){_sl();const c=this.ctx,b=this.buf.cheer;if(!c||!b||this.loops.murmur)return;try{const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
  s.buffer=b;s.loop=true;s.playbackRate.value=.6;f.type='lowpass';f.frequency.value=650;g.gain.value=0;s.connect(f);f.connect(g);g.connect(this.amb);s.start();this.loops.murmur={s,g,v:0};}catch(e){}};
const _tk=S.tick.bind(S);S.tick=function(){_tk();if(!this.ctx||!this.ready)return;try{this.fadeLoop('murmur',.07,2);
  if(this.mot&&performance.now()-this.spinT>220){const t=this.ctx.currentTime;this.spin*=.55;this.mot.o1.frequency.setTargetAtTime(48,t,.35);this.mot.o2.frequency.setTargetAtTime(50,t,.35);this.mot.g.gain.setTargetAtTime(0,t,.3);}
  if(this.live()&&Math.random()<.035){const n=pick(['rifle','ak','minigun']),b=this.bus(null,{vol:.13,lp:1300,rev:.9,panJ:.9,life:3}),k=1+((Math.random()*4)|0);for(let i=0;i<k;i++)this.smp(b,n,{rate:rand(.6,.8),vol:1,delay:i*rand(.09,.16),dur:.3});}
  if(this.live()&&Math.random()<.006){const b=this.bus(null,{vol:.25,lp:500,rev:1,panJ:.9,life:4});this.smp(b,'explosion',{rate:rand(.55,.7),vol:1});}}catch(e){}};
// ---------- Etapa 3 foley: weapon swap, emotes, downed / countdown heartbeat / revive / elimination, Torcida Armada ----------
S.swap=function(wi,pos){if(!this.live())return;const b=this.bus(pos,{vol:.85,rev:.12,life:1.4});this.nz(b,{t:'bandpass',f0:700,f1:1400,q:1,dur:.18,vol:.22});this.nz(b,{t:'highpass',f0:3000,dur:.03,vol:.6,delay:.16});
  this.osc(b,{type:'square',f0:[900,600,500,800,1300][wi]||900,f1:500,dur:.03,vol:.16,delay:.16});this.osc(b,{f0:200,f1:110,dur:.08,vol:.4,delay:.18});};
S.emote=function(k,pos){if(!this.live()||!this.gap('emo',600))return;const b=this.bus(pos,{vol:.7,rev:.3,life:2});if(k==='spin')this.osc(b,{type:'triangle',f0:300,f1:1400,dur:.5,vol:.18});
  else if(k==='dance')[523,659,784,659].forEach((f,i)=>this.osc(b,{type:'square',f0:f,dur:.12,vol:.06,delay:i*.18}));else if(k==='flex'){this.osc(b,{type:'sawtooth',f0:110,f1:90,dur:.6,vol:.12});this.nz(b,{t:'lowpass',f0:600,dur:.3,vol:.2});}
  else{this.osc(b,{f0:1800,f1:2400,dur:.18,vol:.12});this.osc(b,{f0:1800,f1:1200,dur:.25,vol:.12,delay:.2});}};
S.downed=function(pos){if(!this.live())return;const b=this.bus(pos,{vol:1,rev:.5,life:4});this.osc(b,{f0:90,f1:30,dur:1.2,vol:.9});this.nz(b,{t:'lowpass',f0:500,f1:80,dur:.6,vol:.5,delay:.35});
  const g=this.bus(null,{vol:.6,rev:.7,life:4});[146.8,174.6,220].forEach(f=>this.osc(g,{type:'sawtooth',f0:f,f1:f*.5,dur:2.2,vol:.06,att:.08}));};
S.cdTick=function(n){if(!this.live())return;const b=this.bus(null,{vol:1,rev:.15,life:2}),u=(10-n)/9;this.osc(b,{f0:62,f1:38,dur:.18,vol:.9});this.osc(b,{f0:58,f1:36,dur:.16,vol:.7,delay:.2});
  this.osc(b,{type:'square',f0:1200+u*800,f1:1150+u*800,dur:.05,vol:.08});this.nz(b,{t:'highpass',f0:5000,dur:.012,vol:.3});if(n<=3)this.osc(b,{type:'sawtooth',f0:220,f1:440,dur:.5,vol:.05+.03*(3-n),att:.05});};
S.revive=function(pos){if(!this.live())return;const b=this.bus(pos,{vol:.9,rev:.5,life:3});this.smp(b,'heal',{vol:.9});[392,494,587,784].forEach((f,i)=>this.osc(b,{type:'triangle',f0:f,dur:.35,vol:.14,delay:i*.09}));
  this.osc(b,{f0:784,f1:1568,dur:.8,vol:.08,delay:.36});this.nz(b,{t:'bandpass',f0:2000,f1:6000,q:.7,dur:.8,vol:.12});};
S.elim=function(pos){if(!this.live())return;const b=this.bus(pos,{vol:1.2,rev:.7,lowShelf:[90,4],life:5});this.smp(b,'explosion',{rate:.7,vol:.9});this.osc(b,{f0:55,f1:22,dur:2,vol:1});const g=this.bus(null,{vol:.7,rev:.9,life:5});
  [0,.5].forEach((d,i)=>{this.osc(g,{f0:196/(i+1),f1:190/(i+1),dur:2.4,vol:.22,delay:d});this.osc(g,{f0:196*2.76/(i+1),dur:1.6,vol:.06,delay:d});});[293.7,277.2,261.6,233.1].forEach((f,i)=>this.osc(g,{type:'sawtooth',f0:f,f1:f*.98,dur:.5,vol:.07,delay:.2+i*.32,att:.03}));};
S.torcida=function(){if(!this.live())return;const b=this.bus(null,{vol:1,rev:.5,life:5,panJ:.5});this.smp(b,'cheer',{rate:.9,vol:1});this.smp(b,'cheer',{rate:1.12,vol:.7,delay:.25});this.smp(b,'cheer',{rate:.78,vol:.6,delay:.5});
  this.nz(b,{t:'bandpass',f0:500,f1:1400,q:.5,dur:2.5,vol:.35,att:.6});[0,.12,.24].forEach(d=>this.osc(b,{type:'sawtooth',f0:220,f1:440,dur:.9,vol:.06,delay:d}));};
S.crowdShot=function(pos){if(!this.live()||!this.gap('crowd',38))return;try{GUN[pick(['rifle','ak','pistol','rifle','pistol'])](pos);}catch(e){}};
// ---------- music: 3 real recorded war tracks (MP3) instead of the procedural synth score ----------
// #tMus cycles OFF -> 1 EPICO (orchestral) -> 2 PESADAO (metal) -> 3 TATICO (dark death-march) -> OFF.
// Each track = HTMLAudioElement -> MediaElementSource -> own gain (crossfade) -> music bus (LPF + gentle comp) -> master (mute-aware) -> limiter.
const MTR=[null,{src:'sfx/music/war-epic.mp3',icon:'🎵',label:'1·ÉPICO'},{src:'sfx/music/war-heavy.mp3',icon:'🎸',label:'2·PESADO'},{src:'sfx/music/war-dark.mp3',icon:'🥁',label:'3·TÁTICO'}];
const mSaved=parseInt(P.get('music')||'0',10),MU={mode:mSaved>=1&&mSaved<=3?mSaved:0,on:false,started:false,boost:0,boostT:0,pl:[null,null,null,null],gain:[null,null,null,null],last:performance.now(),base:.5};
MU.on=MU.mode>0;S.music=MU;S.musicTracks=MTR;
S.musBus=function(){if(this.mus)return this.mus;const c=this.ctx,g=c.createGain(),lp=c.createBiquadFilter(),comp=c.createDynamicsCompressor();g.gain.value=0;lp.type='lowpass';lp.frequency.value=12000;
  comp.threshold.value=-14;comp.ratio.value=2.5;comp.attack.value=.01;comp.release.value=.3;g.connect(lp);lp.connect(comp);comp.connect(this.m);this.mus=g;return g;};
S.musPlayer=function(i){if(MU.pl[i])return MU.pl[i];const c=this.ctx,a=new Audio();a.src=MTR[i].src;a.loop=true;a.preload=MU.mode===i?'auto':'none';a.crossOrigin='anonymous';
  try{const src=c.createMediaElementSource(a),g=c.createGain();g.gain.value=0;src.connect(g);g.connect(this.musBus());MU.gain[i]=g;}catch(e){a.volume=0;}
  a.addEventListener('error',()=>{MU.err=MTR[i].src;});MU.pl[i]=a;return a;};
S.musApply=function(fade){const c=this.ctx;if(!c)return;const t=c.currentTime,bus=this.musBus();
  for(let i=1;i<=3;i++){const on=MU.mode===i;if(!on&&!MU.pl[i])continue;const a=this.musPlayer(i),g=MU.gain[i];
    if(on){a.preload='auto';if(a.paused){const pr=a.play();if(pr&&pr.catch)pr.catch(()=>{MU.pending=true;});}}
    if(g){g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(on?1:0,t+(on?fade:.6));}
    if(!on)setTimeout(()=>{if(MU.mode!==i&&!a.paused)a.pause();},700);}
  bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);bus.gain.linearRampToValueAtTime(MU.mode?MU.base:0,t+(MU.mode?fade:.5));};
S.setMusicMode=function(m){MU.mode=((m%4)+4)%4;MU.on=MU.mode>0;MU.started=MU.on;const c=this.init();if(!c)return MU.mode;if(c.state!=='running')c.resume().catch(()=>{});this.musApply(1.0);return MU.mode;};
S.cycleMusic=function(){return this.setMusicMode(MU.mode+1);};
S.setMusic=function(v){return this.setMusicMode(typeof v==='number'?v:(v?(MU.mode||1):0));}; // legacy on/off still works
S.musBoost=function(v,d){MU.boost=Math.max(MU.boost,v);MU.boostT=Math.max(MU.boostT,d);};
S.musTick=function(){const now=performance.now(),dt=(now-MU.last)/1000;MU.last=now;if(MU.boostT>0){MU.boostT-=dt;if(MU.boostT<=0)MU.boost=0;}
  if(!MU.mode)return;const c=this.ctx;if(!c||c.state!=='running')return;if(!MU.started){this.setMusicMode(MU.mode);return;}
  const a=MU.pl[MU.mode];if(a&&a.paused&&MU.pending){MU.pending=false;const pr=a.play();if(pr&&pr.catch)pr.catch(()=>{});}
  // subtle dynamic lift: final-10s countdown / Torcida Armada boost the music a little (max ~+2.5 dB), never distorting
  this.musBus().gain.setTargetAtTime(MU.base*(1+.33*Math.min(1,MU.boost)),c.currentTime,.5);};
setInterval(()=>S.musTick(),100);
try{for(let i=1;i<=3;i++){const l=document.createElement('link');l.rel='prefetch';l.href=MTR[i].src;l.as='audio';document.head.appendChild(l);}}catch(e){}
})();