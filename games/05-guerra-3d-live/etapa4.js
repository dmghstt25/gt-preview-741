'use strict';
// ===== etapa4.js: leader voices, soldier uniforms + signature hats, weapon silhouettes/swap, 4 distinct emotes, team jerseys,
// new aerials (Trump DRONE / Putin CAÇA), base flags. Loaded last; wraps globals from world/game/kaykit/director. =====
(()=>{
const E4=window.__E4={hats:0,gear:0,flags:0,fans:0,weapons:0,swaps:0,shots:{},emotes:{},voices:{first:0,periodic:0,event:0},air:{}};
const Qt=THREE.Quaternion,DS=THREE.DoubleSide;
const std=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.75},o||{}));
function ctex(w,h,draw){const C=document.createElement('canvas');C.width=w;C.height=h;draw(C.getContext('2d'),w,h);const t=new THREE.CanvasTexture(C);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
function add(par,geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);m.castShadow=true;par.add(m);return m;}
function star2d(g,cx,cy,R,r,fill){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r:R;g.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}g.closePath();g.fillStyle=fill;g.fill();}
function starGeo(R,r,d){const s=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,rr=i%2?r:R,x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?s.lineTo(x,y):s.moveTo(x,y);}s.closePath();return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});}
const camoTex=ctex(256,256,(g,w,h)=>{g.fillStyle='#69714a';g.fillRect(0,0,w,h);const cols=['#4a5430','#8c8058','#38352a','#7a8850'];for(let i=0;i<80;i++){g.fillStyle=cols[i%4];g.beginPath();const x=Math.random()*w,y=Math.random()*h;for(let k=0;k<8;k++){const a=k/8*6.28,r=8+Math.random()*20;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.7);}g.fill();}});
camoTex.wrapS=camoTex.wrapT=THREE.RepeatWrapping;
const furTex=(base)=>ctex(128,128,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<1400;i++){const v=Math.random();g.strokeStyle=v<.5?'rgba(0,0,0,.35)':'rgba(255,255,255,.18)';g.beginPath();const x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);g.lineTo(x+rand(-2,2),y+rand(3,7));g.stroke();}});

// ================= 1) VOICES: first unlock, periodic (camera focus), big moments =================
const CAP={'lula-picanha-e-cerveja.mp3':'Eu vou comer picanha e tomar uma cerveja!','lula-se-ta-caro-nao-compra.mp3':'Tá caro? É só não comprar, companheiro!','lula-slc-num-compensa-companheiro.mp3':'Se é louco, não compensa, meu caro companheiro!','lula-nao-estamos-no-mesmo-mundo.mp3':'Não estamos vivendo no mesmo mundo!','lula-cade-o-ze-gotinha.mp3':'Cadê o Zé Gotinha?',
 'bolsonaro-acabou-porra.mp3':'Acabou, p*rra!','bolsonaro-pegaram-meu-telefone.mp3':'Pegaram meu telefone!','bolsonaro-so-vou-tomar-um-cafe.mp3':'Ok? Só vou tomar o café.','bolsonaro-canalhas.mp3':'Canalhas! Canalhas mil vezes!','bolsonaro-historico-de-atleta.mp3':'Pelo meu histórico de atleta...',
 'trump-wrong.mp3':'Wrong!','trump-china.mp3':'China!','trump-you-are-fake-news.mp3':'You are fake news!','trump-youre-fired.mp3':"You're fired!",'trump-make-america-great-again.mp3':'We will make America great again!',
 'putin-nam-skuchno-dvizhuhi.mp3':'Нам скучно, хотим движухи! (tá chato, queremos ação)','putin-vsyu-vodku-vypit-nevozmozhno.mp3':'Всю водку не выпьешь... (não dá pra beber toda a vodka)','putin-rab-na-galerakh.mp3':'Пахал как раб на галерах! (trabalhei como escravo)','putin-s-takoy-skorostyu.mp3':'Вы с такой скоростью читаете? Да!','putin-smekh-vy-menya-rassmeshili.mp3':'(risada) Вы меня рассмешили!',
 'xandao-ultimo-heroi-da-terra.mp3':'Meu nome é Xandão... último herói da Terra!','xandao-sem-pressao-aqui-e-xandao.mp3':'Sem pressão, aqui é Xandão!','xandao-no-fim-da-escuridao.mp3':'Relaxa que no fim da escuridão tem Xandão!','xandao-fogo-nos-pagaos.mp3':'FOGO NOS PAGÃOS!','xandao-nao-fica-ansiosinho.mp3':'Não fica ansiosinho não, aguenta aí!','xandao-bafome.mp3':'BAFOMÉÉÉÉÉ!',
 'toguro-em-pleno-2022.mp3':'Em pleno 2022!','toguro-sabor-energetico.mp3':'SABOOOR... energético!','toguro-shape-fala-por-si.mp3':'Vai no shape, tio! O shape que vai dar agressividade, o shape que vai falar por si!','toguro-descarto.mp3':'Pessoas que não estão no meu foco de objetivo, eu descarto.',
 'virginia-me-mimei.mp3':'Me mimei, me mimei! Vou mostrar pra vocês esse mimo que eu estava ansiosa pra chegar.',
 'virginia-hipismo.mp3':'Eu já acordei, já levei Maria Alice no hipismo!',
 'virginia-stories.mp3':'Eu já postei 60 mil stories, tô amando!'};
function sayLine(ti,force,kind){if(!Snd.playLeaderVoice)return null;const c=chars[ti];if(!c||c.elim)return null;const r=Snd.playLeaderVoice(ti,!!force);if(!r)return null;E4.voices[kind||'event']++;E4.lastVoice=r;
 try{ticker('🗣️ '+TEAMS[ti].name+': "'+(CAP[r.f]||'')+'"',ti);callout(c,'🗣️ '+TEAMS[ti].name+'!');}catch(e){}return r;}
window.sayLine=sayLine;
let firstDone=false,nextV=0;
setInterval(()=>{try{if(!Snd.ctx)return;if(!Snd.voiceInfo.dec)Snd.voiceDecode();if(!Snd.live()||!Snd.voiceInfo.ready)return;const now=performance.now();
 if(!firstDone){firstDone=true;nextV=now+rand(6000,9000);const al=chars.filter(c=>!c.dead).map(c=>c.ti);setTimeout(()=>sayLine(pick(al.length?al:[0,1,2,3]),true,'first'),250);return;}
 if(now<nextV||Snd.isVoicePlaying())return;let ti=-1;const sh=Cam.act&&Cam.act.ti!=null?Cam.act.ti:Cam.shot&&Cam.shot.kind!=='wide'?Cam.shot.ti:-1;
 if(sh>=0&&chars[sh]&&!chars[sh].dead)ti=sh;else{const act=chars.filter(c=>!c.dead&&(c.state==='FIRE'||c.state==='EMOTE'||c.state==='TAUNT'));const al=chars.filter(c=>!c.dead);ti=(act.length?pick(act):al.length?pick(al):null)?.ti??-1;}
 if(ti<0)return;nextV=sayLine(ti,false,'periodic')?now+rand(6000,10000):now+1000;}catch(e){}},250);
// attacker tracking (bullet onHit) so a kill credits the shooter's voice
const _shoot=shoot;shoot=function(from,to,ti,onHit,speed){return _shoot(from,to,ti,onHit?(p)=>{const pa=E4.att;E4.att=ti;try{onHit(p);}finally{E4.att=pa;}}:onHit,speed);};
const _kill=kill;kill=function(c){const was=c.downed||c.elim,att=E4.att;_kill(c);if(!was&&c.downed)setTimeout(()=>sayLine(att!=null&&att>=0&&att!==c.ti&&!chars[att].dead?att:c.ti,true,'event'),1100);};
const _revive=revive;revive=function(c){const r=_revive(c);if(r)setTimeout(()=>sayLine(c.ti,true,'event'),700);return r;};
const _arm=torcidaArmada;torcidaArmada=function(ti){const r=_arm(ti);if(r)setTimeout(()=>sayLine(ti,true,'event'),400);return r;};
const _bomb=bomb;bomb=function(ti,o){const r=_bomb(ti,o);if(r)sayLine(ti,false,'event');return r;};
const _pets=pets;pets=function(ti,o){const r=_pets(ti,o);if(r)sayLine(ti,false,'event');return r;};

// ================= 2) SOLDIER UNIFORMS (bone-attached tactical gear) + SIGNATURE HATS =================
function boneAdd(model,bone,obj,off){model.updateMatrixWorld(true);const mq=model.getWorldQuaternion(new Qt()),bq=bone.getWorldQuaternion(new Qt()),inv=mq.clone().invert().multiply(bq).invert();
 obj.quaternion.copy(inv);obj.position.copy(off||new V3()).applyQuaternion(inv);bone.add(obj);obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});return obj;}
function gear(c){const K=c.kk;if(!K||K.e4)return;K.e4=1;K.c=c;const T=TEAMS[c.ti],tc=new THREE.Color(T.color),B=n=>K.model.getObjectByName(n);
 if(K.q){const nb=n=>B((K.bn&&K.bn[n])||({head:'Head',spine:'Torso'})[n]||n);['upperarml','upperarmr','lowerarml','lowerarmr','head','spine'].forEach(n=>{const b=nb(n);if(b&&!K.rest.some(r=>r[0]===b))K.rest.push([b,b.position.clone(),b.quaternion.clone()]);});
  K.ua=[nb('upperarml'),nb('upperarmr')];K.la=[nb('lowerarml'),nb('lowerarmr')];K.hd=nb('head');E4.gear++;return;}
 K.model.traverse(o=>{if(o.isMesh&&o.material&&!o.userData.e4){const n=o.name||(o.parent&&o.parent.name)||'';o.material.color.setHex(/Leg/i.test(n)?0x857a52:/Arm/i.test(n)?0x6d7a44:0x7b864e).lerp(tc,.1);}});
 const vestM=std(0xffffff,{map:camoTex,roughness:.92}),dk=std(0x23261c,{roughness:.85}),strap=std(0x17170f,{roughness:.8}),pouch=std(0x3b4128,{roughness:.9}),patch=std(T.color,{emissive:T.color,emissiveIntensity:.35});
 const ch=B('chest'),hips=B('hips'),mark=o=>{o.traverse(m=>m.userData.e4=1);return o;};
 if(ch){const v=new THREE.Group();add(v,new THREE.BoxGeometry(.86,.44,.8),vestM,0,0,0);add(v,new THREE.BoxGeometry(.62,.32,.06),dk,0,-.02,.42);add(v,new THREE.BoxGeometry(.62,.32,.06),dk,0,-.02,-.42);
  for(const x of [-.22,0,.22])add(v,new THREE.BoxGeometry(.16,.14,.09),pouch,x,-.1,.47);for(const s of [-1,1])add(v,new THREE.BoxGeometry(.11,.06,.86),strap,s*.25,.23,0);
  add(v,new THREE.BoxGeometry(.18,.11,.02),patch,.21,.11,.457);add(v,new THREE.BoxGeometry(.3,.1,.02),patch,0,.06,-.457);boneAdd(K.model,ch,mark(v),new V3(0,-.1,0));}
 if(hips){const b=new THREE.Group();add(b,new THREE.BoxGeometry(.85,.1,.81),strap,0,0,0);add(b,new THREE.BoxGeometry(.13,.08,.03),std(0xc8a860,{metalness:.7,roughness:.35}),0,0,.415);
  for(const s of [-1,1])add(b,new THREE.BoxGeometry(.13,.16,.12),pouch,s*.3,-.07,.39);boneAdd(K.model,hips,mark(b),new V3(0,.07,0));}
 for(const s of ['l','r']){const ua=B('upperarm'+s),ft=B('foot'+s);
  if(ua){const p=new THREE.Group();add(p,new THREE.BoxGeometry(.16,.03,.16),patch,0,0,0);boneAdd(K.model,ua,mark(p),new V3(s==='l'?.1:-.1,.165,0));}
  if(ft){const bt=new THREE.Group();add(bt,new THREE.BoxGeometry(.27,.2,.38),std(0x2a2118,{roughness:.6}),0,0,0);add(bt,new THREE.BoxGeometry(.28,.05,.4),std(0x111111),0,-.09,0);boneAdd(K.model,ft,mark(bt),new V3(0,-.06,.05));}}
 // extra bones for emote poses get reset every frame like the others
 ['upperarml','upperarmr','lowerarml','lowerarmr','head','spine'].forEach(n=>{const b=B(n);if(b&&!K.rest.some(r=>r[0]===b))K.rest.push([b,b.position.clone(),b.quaternion.clone()]);});
 K.ua=[B('upperarml'),B('upperarmr')];K.la=[B('lowerarml'),B('lowerarmr')];K.hd=B('head');E4.gear++;}
const CAPTX={lula:ctex(256,160,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#d8231f';g.fillRect(0,0,w,14);g.fillRect(0,h-14,w,14);star2d(g,50,80,40,17,'#d8231f');
   g.fillStyle='#111';g.font='900 86px Impact, "Arial Black", sans-serif';g.textAlign='left';g.textBaseline='middle';g.fillText('MST',96,86);}),
 trump:ctex(256,160,(g,w,h)=>{g.fillStyle='#c81d28';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='900 92px Impact, "Arial Black", sans-serif';g.fillText('MAGA',w/2,70);
   g.font='700 26px Arial, sans-serif';g.fillText('★ MAKE AMERICA GREAT AGAIN ★',w/2,134);}),
 xandao:ctex(256,160,(g,w,h)=>{g.fillStyle='#1d4ed8';g.fillRect(0,0,w,h);g.fillStyle='#38bdf8';g.fillRect(0,0,w,10);g.fillRect(0,h-10,w,10);g.shadowColor='#fde047';g.shadowBlur=18;g.fillStyle='#fde047';g.textAlign='center';g.textBaseline='middle';g.font='900 128px Impact, "Arial Black", sans-serif';g.fillText('X',w/2,76);g.shadowBlur=0;g.fillStyle='#fff';g.font='900 24px Arial, sans-serif';g.fillText('SUPER XANDÃO',w/2,140);}),
 toguro:ctex(256,160,(g,w,h)=>{g.fillStyle='#0b0b0b';g.fillRect(0,0,w,h);g.fillStyle='#f59e0b';g.fillRect(0,0,w,8);g.fillRect(0,h-8,w,8);g.fillStyle='#fbbf24';g.textAlign='center';g.textBaseline='middle';g.font='900 104px Impact, "Arial Black", sans-serif';g.fillText('M',w/2,66);g.font='900 25px Arial, sans-serif';g.fillText('MANSÃO MAROMBA',w/2,132);}),
 virginia:ctex(256,160,(g,w,h)=>{g.fillStyle='#ff4fa8';g.fillRect(0,0,w,h);g.fillStyle='#ffffff';g.fillRect(0,0,w,10);g.fillRect(0,h-10,w,10);g.fillStyle='#ffffff';g.textAlign='center';g.textBaseline='middle';g.font='900 54px Impact, Arial, sans-serif';g.fillText('WEPINK',w/2,78);})};
function glowCap(col,tex,gi,band){const h=capHat(col,tex);h.traverse(o=>{if(o.isMesh&&o.material&&o.material.map===tex){o.material.emissive=new THREE.Color(0xffffff);o.material.emissiveMap=tex;o.material.emissiveIntensity=gi;}});
 if(band){const b=add(h,new THREE.TorusGeometry(.35,.035,8,32),std(band,{emissive:band,emissiveIntensity:.5,metalness:.4}),0,-.01,0);b.rotation.x=Math.PI/2;}return h;}
function capHat(col,tex){const g=new THREE.Group(),m=std(col,{roughness:.7});const cr=add(g,new THREE.SphereGeometry(.34,28,14,0,Math.PI*2,0,Math.PI/2),m,0,0,0);cr.scale.set(1,.75,1.02);
 add(g,new THREE.CylinderGeometry(.345,.345,.06,28),m,0,.02,0);const br=add(g,new THREE.CylinderGeometry(.32,.32,.03,28,1,false,-Math.PI/2,Math.PI),m,0,.01,.17);br.scale.set(1,1,.95);br.rotation.x=.12;
 const pl=add(g,new THREE.PlaneGeometry(.36,.225),new THREE.MeshStandardMaterial({map:tex,roughness:.6}),0,.13,.3);pl.rotation.x=-.42;add(g,new THREE.SphereGeometry(.035,10,8),m,0,.255,0);return g;}
function helmet(){const g=new THREE.Group(),ol=std(0x4c5a2c,{roughness:.85}),dk=std(0x1d2214);const sh=add(g,new THREE.SphereGeometry(.4,28,16,0,Math.PI*2,0,Math.PI*.56),std(0xffffff,{map:camoTex,roughness:.9}),0,-.06,0);sh.scale.set(1,.88,1.06);
 add(g,new THREE.TorusGeometry(.385,.035,8,32),ol,0,-.04,0).rotation.x=Math.PI/2;add(g,new THREE.CylinderGeometry(.395,.395,.07,32,1,true),dk,0,.06,0);
 const net=add(g,new THREE.SphereGeometry(.415,12,8,0,Math.PI*2,0,Math.PI*.5),new THREE.MeshBasicMaterial({color:0x26301a,wireframe:true}),0,-.05,0);net.scale.set(1,.9,1.06);net.castShadow=false;
 for(let i=0;i<9;i++){const a=i/9*6.28,l=add(g,new THREE.ConeGeometry(.05,.2,5),std(i%2?0x3d6b23:0x5a7a2e),Math.cos(a)*.3,.12+Math.random()*.08,Math.sin(a)*.3);l.rotation.set(rand(-.6,.6),0,rand(-.6,.6));}
 for(const s of [-1,1]){const st=add(g,new THREE.BoxGeometry(.03,.34,.05),dk,s*.37,-.2,.05);st.rotation.z=s*-.15;}add(g,new THREE.BoxGeometry(.12,.08,.02),std(0x1f9a4b,{emissive:0x1f9a4b,emissiveIntensity:.3}),0,.12,.4);return g;}
function ushanka(){const g=new THREE.Group(),fur=std(0xffffff,{map:furTex('#3b3c40'),roughness:1}),fur2=std(0xffffff,{map:furTex('#5a5b60'),roughness:1});
 const cr=add(g,new THREE.CylinderGeometry(.33,.37,.32,28),fur,0,.13,0);add(g,new THREE.SphereGeometry(.33,24,10,0,Math.PI*2,0,Math.PI/2),fur,0,.29,0).scale.set(1,.35,1);
 add(g,new THREE.BoxGeometry(.66,.2,.14),fur2,0,.06,.33);add(g,new THREE.BoxGeometry(.68,.1,.6),fur2,0,-.02,0);
 for(const s of [-1,1]){const f=add(g,new THREE.BoxGeometry(.11,.42,.3),fur2,s*.39,-.17,0);f.rotation.z=s*.12;add(g,new THREE.BoxGeometry(.015,.18,.015),std(0x222222),s*.4,-.42,.02);}
 const stM=std(0xd52b1e,{emissive:0xd52b1e,emissiveIntensity:.35,metalness:.3});const st=add(g,starGeo(.075,.032,.025),stM,0,.08,.4);add(g,new THREE.CylinderGeometry(.095,.095,.012,20),std(0xe0b030,{metalness:.8,roughness:.3}),0,.08,.4).rotation.x=Math.PI/2;return g;}
function makeHat(ti){const k=TEAMS[ti].key;const h=k==='xandao'?glowCap(0x1d4ed8,CAPTX.xandao,.6,0xfde047):k==='toguro'?glowCap(0x0b0b0b,CAPTX.toguro,.35,0xf59e0b):k==='virginia'?capHat(0xff4fa8,CAPTX.virginia):k==='lula'?capHat(0xd8231f,CAPTX.lula):k==='trump'?capHat(0xc81d28,CAPTX.trump):k==='bolsonaro'?helmet():ushanka();h.scale.setScalar(k==='virginia'?0.98:1.18);h.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});return h;}
function hatOn(c){if(c.hat)return;c.hat=makeHat(c.ti);c.torso.add(c.hat);E4.hats++;}
const _kkA=kkAttach;kkAttach=function(c,tpl){_kkA(c,tpl);try{gear(c);hatOn(c);}catch(e){console.warn('e4 gear',e);}};
chars.forEach(c=>{hatOn(c);if(c.kk)try{gear(c);}catch(e){}});

// ================= 3) EMOTES: 4 distinct body routines (dance / flex / spin_jump / taunt_wave), no emoji text =================
const AX=new V3(1,0,0),AY=new V3(0,1,0),AZ=new V3(0,0,1),_q=new Qt(),_m=new Qt(),_a=new V3();
function rotM(K,b,axis,ang){if(!b||!ang)return;const pq=b.parent.getWorldQuaternion(new Qt()),mq=K.model.getWorldQuaternion(_m),rel=mq.clone().invert().multiply(pq);_a.copy(axis).applyQuaternion(rel.invert());b.quaternion.premultiply(_q.setFromAxisAngle(_a,ang));}
const _kcl=kkClip;kkClip=function(c){if(!c.dead&&c.state==='EMOTE'){const e=c.emote;return [e==='flex'?'Cheer':e==='spin'?'Jump_Full_Short':'Idle'];}return _kcl(c);};
const _kcr=kkCrouch;kkCrouch=function(K,k){_kcr(K,k);const c=K.c;if(!c||c.dead||c.state!=='EMOTE'||!K.ua)return;const t=c.st,e=c.emote,[uL,uR]=K.ua,[lL,lR]=K.la;K.model.updateMatrixWorld(true);
 if(e==='dance'){const s=Math.sin(t*8.5);rotM(K,K.hips,AZ,s*.22);rotM(K,K.hips,AY,Math.sin(t*4.2)*.3);K.model.updateMatrixWorld(true);rotM(K,K.chest,AZ,-s*.3);K.model.updateMatrixWorld(true);
  rotM(K,uL,AX,-1.1*s-.4);rotM(K,uL,AZ,.5);rotM(K,uR,AX,1.1*s-.4);rotM(K,uR,AZ,-.5);rotM(K,K.hd,AZ,s*.25);}
 else if(e==='flex'){const p=Math.max(0,Math.sin(t*7));rotM(K,K.chest,AX,-.32);K.model.updateMatrixWorld(true);rotM(K,uL,AZ,.25+p*.2);rotM(K,uR,AZ,-.25-p*.2);rotM(K,lL,AY,-.6-p*.3);rotM(K,lR,AY,.6+p*.3);rotM(K,K.hd,AZ,.35);rotM(K,K.hd,AX,-.25);}
 else if(e==='spin'){rotM(K,uR,AZ,-2.5);rotM(K,uL,AZ,2.1);rotM(K,K.hd,AX,-.3);}
 else{const wave=e==='wave',w=Math.sin(t*14);if(!wave){rotM(K,K.chest,AX,.42);rotM(K,K.hips,AY,Math.sin(t*3)*.2);}K.model.updateMatrixWorld(true);
  rotM(K,uR,AZ,-(1.9+w*.6));rotM(K,lR,AZ,-w*.5);if(wave){rotM(K,uL,AZ,1.9-w*.6);rotM(K,lL,AZ,w*.5);}else{rotM(K,uL,AX,-.9+Math.sin(t*6)*.5);rotM(K,K.hd,AX,-.35);}}};
const EM=['dance','flex','spin','taunt','wave'];
startEmote=function(c,time){if(c.dead||c.ctl)return;const o=EM.filter(x=>x!==c.lastEm&&!(c.lastEm==='taunt'&&x==='wave')&&!(c.lastEm==='wave'&&x==='taunt'));const e=pick(o);c.lastEm=e;c.emote=e;c.ey=c.root.position.y;c.yaw0=c.yaw;c.lastEmote=time;c.path=null;setState(c,'EMOTE');
 c.tm=e==='spin'?rand(1.5,1.9):rand(2.2,3);Snd.emote(e==='wave'?'taunt':e,charW(c.ti,1));if(e==='wave'||e==='dance')cheer(c.ti,.6);(c.emotes||(c.emotes={}))[e]=(c.emotes[e]||0)+1;E4.emotes[e]=(E4.emotes[e]||0)+1;sayLine(c.ti,false,'event');};

// ================= 3b) WEAPONS: dramatically different silhouettes/colors + frequent visible swaps =================
function recol(g,fn){g.traverse(o=>{if(o.isMesh&&!o.userData.e4){const col=fn(o.material.color.getHex(),o);if(col!=null){o.material=o.material.clone();o.material.color.setHex(col);}}});}
const WOOD=0x7a5232;
function upW(W,k){if(W.e4)return;W.e4=1;const g=W.g,dk=std(0x141518,{metalness:.5,roughness:.45}),mk=o=>(o.userData.e4=1,o);let s=1;
 if(k===4){s=1.3;recol(g,h=>h===0x3a3d42?0x5a5e66:0x111214);}
 if(k===3){s=1.32;recol(g,h=>h===WOOD?0xa8602a:h===0x8a4a22?0xb5652a:0x262626);const m=mk(add(g,new THREE.BoxGeometry(.06,.2,.09),std(0xb5652a,{roughness:.5}),0,-.28,.17));m.rotation.x=.75;mk(add(g,new THREE.BoxGeometry(.08,.11,.05),std(0x262626),0,.1,.12));}
 if(k===2){s=1.45;recol(g,h=>h===WOOD?0x3e3d2a:0x101113);mk(add(g,new THREE.CylinderGeometry(.055,.055,.6,12),dk,0,.02,.36)).rotation.x=Math.PI/2;mk(add(g,new THREE.BoxGeometry(.15,.17,.34),dk,0,0,-.04));
  for(let i=0;i<4;i++)mk(add(g,new THREE.BoxGeometry(.12,.015,.06),std(0x2b2b2b),0,.085,.2+i*.11));mk(add(g,new THREE.CylinderGeometry(.065,.05,.06,12),std(0x080808),0,.02,.69)).rotation.x=Math.PI/2;
  for(let i=0;i<5;i++)mk(add(g,new THREE.CylinderGeometry(.018,.018,.07,8),std(0xb3222c),.085,-.02,-.12+i*.05)).rotation.z=Math.PI/2;}
 if(k===1){s=1.8;recol(g,()=>0x4a5058);g.traverse(o=>{if(o.isMesh)o.material.metalness=.85;});mk(add(g,new THREE.CylinderGeometry(.16,.16,.15,20),std(0x4e5a32,{roughness:.6}),.24,-.07,-.06)).rotation.z=Math.PI/2;
  mk(add(g,new THREE.BoxGeometry(.2,.13,.24),std(0x22252a,{metalness:.6}),0,.15,-.12));for(let i=0;i<5;i++)mk(add(g,new THREE.BoxGeometry(.05,.03,.04),std(0xd8a840,{metalness:.9,roughness:.3}),.17-i*.035,-.12-i*.02,.02));
  if(W.rot)mk(add(W.rot,new THREE.CylinderGeometry(.11,.11,.05,16),std(0x2a2d32,{metalness:.8}),0,0,.15)).rotation.x=Math.PI/2;}
 if(k===0){s=1.15;recol(g,h=>h===0xd63a32?null:0x2f3136);mk(add(g,new THREE.BoxGeometry(.08,.14,.3),std(0xb59a6a,{roughness:.8}),0,-.01,-.36));mk(add(g,new THREE.BoxGeometry(.05,.06,.14),std(0x111111),0,.13,.02));}
 g.scale.setScalar(s);if(W.grip&&W.grip.isVector3)W.grip=W.grip.clone().multiplyScalar(s);if(W.fore&&W.fore.isVector3)W.fore=W.fore.clone().multiplyScalar(s);E4.weapons++;}
chars.forEach(c=>{if(c.WS)for(const k in c.WS)upW(c.WS[k],+k);});
// minigun cadence ~22 shots/s; shotgun slower and meatier
try{FIREMODES[1][0][4]=.045;FIREMODES[1][1][4]=.05;}catch(e){}
const _ss=startSwap;startSwap=function(c,time){_ss(c,time);c.nextSwap=time+rand(8,14);E4.swaps++;};
const _fire=fire;fire=function(c,mult){_fire(c,mult);E4.shots[c.wi]=(E4.shots[c.wi]||0)+1;try{const p=c.W.mz.getWorldPosition(new V3());
 if(c.wi===2){sprite({pos:p,tex:FX.flash,size:rand(2,2.6),life:.12,add:true,color:0xffc070});for(let i=0;i<4;i++)sprite({pos:p.clone(),tex:FX.smoke,color:0xbbbbbb,size:rand(.5,.8),life:.9,vel:new V3(rand(-.6,.6),rand(.3,.9),rand(-.6,.6)),grow:2.5,op:.6});}
 else if(c.wi===1)sprite({pos:p,tex:FX.flash,size:rand(.9,1.3),life:.05,add:true,color:0xffe0a0});else if(c.wi===4)sprite({pos:p,tex:FX.flash,size:.35,life:.05,add:true});}catch(e){}};

// ================= 4) CROWD: team jerseys with varied designs =================
const JV={lula:[['#d6261f','collar','#ffffff','#d6261f'],['#b81c18','band','#ffd23a','#b81c18'],['#ffffff','band','#d6261f','#d6261f'],['#e03a2a','star','#ffffff','#e03a2a']],
 bolsonaro:[['#f7d417','collar','#1f9a4b','#f7d417'],['#1f9a4b','stripes','#f7d417','#1f9a4b'],['#f7d417','band','#2a4fb0','#1f9a4b'],['#1f9a4b','collar','#f7d417','#f7d417']],
 trump:[['#1d3a8a','stars','#ffffff','#1d3a8a'],['#c8323a','stripes','#ffffff','#c8323a'],['#2e5fd0','band','#c8323a','#2e5fd0'],['#ffffff','collar','#c8323a','#1d3a8a']],
 putin:[['#ffffff','tri','#0039a6','#d52b1e'],['#2d3136','tri','#0039a6','#2d3136'],['#3b4a3f','fur','#8a8a8a','#3b4a3f'],['#1c2440','band','#d52b1e','#1c2440']],
 xandao:[['#1d4ed8','x','#fde047','#1d4ed8'],['#0f172a','x','#38bdf8','#2563eb'],['#2563eb','band','#ffffff','#0f172a'],['#111827','x','#ffffff','#111827']],
 toguro:[['#0b0b0b','mm','#f59e0b','#0b0b0b'],['#f59e0b','mm','#0b0b0b','#f59e0b'],['#111111','band','#fbbf24','#111111'],['#1c1c1c','mm','#fbbf24','#f59e0b']],
 virginia:[['#ff4fa8','band','#ffffff','#ffd6ec'],['#ffd6ec','band','#ff4fa8','#ffffff'],['#ffffff','band','#ff4fa8','#ffb6d9'],['#c2186a','band','#ffd6ec','#ff4fa8']]};
const CAPC={xandao:[0x1d4ed8,0x0f172a,0x38bdf8],toguro:[0x0b0b0b,0xf59e0b,0xfbbf24],virginia:[0xff4fa8,0xffd6ec,0xffffff],lula:[0xd6261f,0xffffff,0xffd23a],bolsonaro:[0x1f9a4b,0xf7d417,0x2a4fb0],trump:[0xc8323a,0x1d3a8a,0xffffff],putin:[0x5a5b60,0x3b3c40,0x7a6a58]};
const JC={};
function jersey(k,i){const id=k+i;if(JC[id])return JC[id];const [bg,kind,a,sl]=JV[k][i];const tex=ctex(128,128,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=a;
  if(kind==='collar'){g.fillRect(0,0,w,16);g.fillRect(0,h-10,w,10);g.fillRect(w*.47,16,w*.06,26);}
  else if(kind==='band'){g.fillRect(0,h*.42,w,h*.16);g.fillRect(0,0,w,8);}
  else if(kind==='stripes'){for(let y=0;y<h;y+=20)g.fillRect(0,y,w,9);}
  else if(kind==='star'){g.fillRect(0,0,w,10);for(const x of [32,96])star2d(g,x,64,20,8,a);}
  else if(kind==='stars'){g.fillStyle=a;for(let y=18;y<h;y+=26)for(let x=(y/26|0)%2?24:10;x<w;x+=28)star2d(g,x,y,7,3,a);g.fillStyle='#c8323a';g.fillRect(0,0,w,10);}
  else if(kind==='tri'){if(bg==='#ffffff'){g.fillStyle='#ffffff';g.fillRect(0,0,w,h/3);g.fillStyle='#0039a6';g.fillRect(0,h/3,w,h/3);g.fillStyle='#d52b1e';g.fillRect(0,2*h/3,w,h/3);}
   else{g.fillStyle='#ffffff';g.fillRect(0,44,w,9);g.fillStyle='#0039a6';g.fillRect(0,53,w,9);g.fillStyle='#d52b1e';g.fillRect(0,62,w,9);}}
  else if(kind==='x'){g.fillRect(0,0,w,9);g.save();g.translate(w/2,h*.55);g.rotate(Math.PI/4);g.fillRect(-7,-38,14,76);g.rotate(-Math.PI/2);g.fillRect(-7,-38,14,76);g.restore();}
  else if(kind==='mm'){g.fillRect(0,0,w,9);g.textAlign='center';g.textBaseline='middle';g.font='900 64px Impact, "Arial Black", sans-serif';g.fillText('M',w/2,66);g.font='900 11px Arial, sans-serif';g.fillText('MANSÃO MAROMBA',w/2,108);}
  else if(kind==='fur'){g.fillStyle=a;g.fillRect(0,0,w,22);g.fillStyle='rgba(0,0,0,.25)';for(let y=30;y<h;y+=24)g.fillRect(0,y,w,3);g.fillStyle='#d52b1e';g.fillRect(w*.7,40,14,10);}});
 return JC[id]={body:new THREE.MeshStandardMaterial({map:tex,roughness:.8}),sleeve:std(new THREE.Color(sl).getHex(),{roughness:.8})};}
function styleFan(ti,f){if(!f||f.e4)return;f.e4=1;const k=TEAMS[ti].key,vi=(Math.random()*4)|0,J=jersey(k,vi);
 f.g.children.forEach(o=>{if(!o.isMesh)return;const gt=o.geometry&&o.geometry.type;if(gt==='CapsuleGeometry')o.material=J.body;else if(gt==='CylinderGeometry'){o.material=std(pick(CAPC[k]),{roughness:k==='putin'?1:.7});}});
 (f.arms||[]).forEach(a=>a.children.forEach(m=>{if(m.isMesh)m.material=J.sleeve;}));const sy=rand(.9,1.1);f.g.scale.y*=sy;E4.fans++;}
bases.forEach((b,ti)=>b.fans.forEach(f=>styleFan(ti,f)));
const _af=addFan;addFan=function(ti,name,url){_af(ti,name,url);const b=bases[ti];styleFan(ti,b.fans[b.fans.length-1]);};

// ================= 5) AERIALS: keep Lula's TUCANO + Bolso's helicopter; Trump -> armed DRONE, Putin -> Sukhoi-style CAÇA =================
if(TEAMS[1].key==='trump'){TEAMS[1].air='DRONE MILITAR';TEAMS[1].airI='🎯';}if(TEAMS[3].key==='putin'){TEAMS[3].air='CAÇA SUKHOI';TEAMS[3].airI='✈️';}
function wingGeo(pts){const s=new THREE.Shape();pts.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();const g=new THREE.ShapeGeometry(s);g.rotateX(-Math.PI/2);return g;}
function makeJet(){const g=new THREE.Group(),A={g,wings:[],jet:true,trails:[]},hull=std(0x4c535b,{metalness:.55,roughness:.4}),dk=std(0x2b3036,{metalness:.5,roughness:.45}),red=TEAMS[3].key==='toguro'?std(0xf59e0b,{emissive:0x8a5a08,emissiveIntensity:.5,metalness:.5,roughness:.35}):std(0xd52b1e,{emissive:0x8a1208,emissiveIntensity:.4});
 add(g,new THREE.CylinderGeometry(.2,.3,3.2,14),hull,0,0,0).rotation.x=Math.PI/2;add(g,new THREE.ConeGeometry(.2,1,14),hull,0,0,2.1).rotation.x=Math.PI/2;
 const cn=add(g,new THREE.SphereGeometry(.2,16,10),new THREE.MeshStandardMaterial({color:0x1b2a3a,metalness:.8,roughness:.1}),0,.2,.95);cn.scale.set(.85,.75,2.6);
 for(const s of [-1,1]){const w=add(g,wingGeo([[.2,.7],[2.1,-.85],[2.1,-1.2],[.2,-1.35]]),new THREE.MeshStandardMaterial({color:0x4c535b,metalness:.5,roughness:.45,side:DS}),0,0,0);w.scale.x=s;
  const ht=add(g,wingGeo([[.2,-1.35],[1.1,-1.85],[1.1,-2.05],[.2,-2.0]]),new THREE.MeshStandardMaterial({color:0x40464d,side:DS}),0,0,0);ht.scale.x=s;
  const fs=new THREE.Shape();fs.moveTo(1.0,0);fs.lineTo(1.7,0);fs.lineTo(1.85,.85);fs.lineTo(1.55,.85);fs.closePath();const fin=add(g,new THREE.ShapeGeometry(fs),new THREE.MeshStandardMaterial({color:0x40464d,side:DS}),s*.28,.1,0);fin.rotation.set(0,Math.PI/2,s*-.22);
  add(g,new THREE.CylinderGeometry(.16,.18,.9,12),dk,s*.2,-.05,-1.5).rotation.x=Math.PI/2;const ab=add(g,new THREE.ConeGeometry(.15,.7,12),new THREE.MeshBasicMaterial({color:0xff9a3a,transparent:true,opacity:.85}),s*.2,-.05,-2.25);ab.rotation.x=-Math.PI/2;A.trails.push(ab);
  const st=add(g,starGeo(.26,.11,.02),red,s*1.35,.02,-.75);st.rotation.x=-Math.PI/2;const fst=add(g,starGeo(.13,.055,.02),red,s*(.28+.02),.65,-1.55);fst.rotation.y=s*Math.PI/2;
  add(g,new THREE.CylinderGeometry(.05,.05,.9,8),std(0xd8d8d0),s*1.2,-.12,-.4).rotation.x=Math.PI/2;add(g,new THREE.ConeGeometry(.05,.18,8),red,s*1.2,-.12,.14).rotation.x=Math.PI/2;}
 g.scale.setScalar(1.35);g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false;}});return A;}
function makeDrone(){const g=new THREE.Group(),A={g,wings:[],drone:true,rotors:[],leds:[]},hull=std(0x5c636b,{metalness:.45,roughness:.45}),dk=std(0x23272c,{metalness:.5,roughness:.5});
 const b=add(g,new THREE.SphereGeometry(.5,20,12),hull,0,0,0);b.scale.set(1,.42,1.4);add(g,new THREE.BoxGeometry(.5,.14,.9),dk,0,-.16,0);
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,x=Math.sin(a)*1.05,z=Math.cos(a)*1.05,arm=add(g,new THREE.BoxGeometry(.12,.08,1.1),dk,x/2,0,z/2);arm.rotation.y=a;
  add(g,new THREE.CylinderGeometry(.1,.12,.18,12),dk,x,.08,z);const r=new THREE.Group();r.position.set(x,.2,z);g.add(r);for(let k=0;k<2;k++){const bl=add(r,new THREE.BoxGeometry(.9,.015,.08),std(0x111111),0,0,0);bl.rotation.y=k*Math.PI/2;}
  add(r,new THREE.CylinderGeometry(.48,.48,.01,24),new THREE.MeshBasicMaterial({color:0x999999,transparent:true,opacity:.18,depthWrite:false}),0,0,0).castShadow=false;
  add(g,new THREE.TorusGeometry(.5,.025,6,28),dk,x,.2,z).rotation.x=Math.PI/2;A.rotors.push(r);
  const led=add(g,new THREE.SphereGeometry(.05,8,6),new THREE.MeshBasicMaterial({color:i<2?0x30ff50:0xff2020}),x,-.06,z);A.leds.push(led);}
 const pod=add(g,new THREE.SphereGeometry(.17,16,10),dk,0,-.3,.45);add(g,new THREE.SphereGeometry(.08,12,8),new THREE.MeshStandardMaterial({color:0x080808,metalness:.9,roughness:.05,emissive:0x220000}),0,-.32,.6);
 for(const s of [-1,1]){add(g,new THREE.CylinderGeometry(.06,.06,.8,10),std(0xd0d0c8),s*.38,-.24,0).rotation.x=Math.PI/2;add(g,new THREE.ConeGeometry(.06,.18,10),std(0xc8323a),s*.38,-.24,.49).rotation.x=Math.PI/2;}
 add(g,starGeo(.16,.065,.02),std(0xffffff,{emissive:0xffffff,emissiveIntensity:.2}),0,.22,-.1).rotation.x=-Math.PI/2;add(g,new THREE.CylinderGeometry(.01,.01,.35,6),dk,0,.36,-.35);
 const beam=add(g,new THREE.CylinderGeometry(.03,.03,1,8,1,true),new THREE.MeshBasicMaterial({color:0xff2a2a,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}),0,0,0);beam.visible=false;beam.castShadow=false;g.remove(beam);scene.add(beam);A.beam=beam;
 g.scale.setScalar(1.45);g.traverse(m=>{if(m.isMesh){if(m.castShadow!==false)m.castShadow=true;m.frustumCulled=false;}});return A;}
const _mkAir=makeAir;makeAir=function(ti){return ti===1?makeDrone():ti===3?makeJet():_mkAir(ti);};
function missile(from,to,ti,e,dmg){const m=new THREE.Group();add(m,new THREE.CylinderGeometry(.06,.06,.6,8),std(0xd0d0c8),0,0,0).rotation.x=Math.PI/2;add(m,new THREE.ConeGeometry(.06,.16,8),std(0xc8323a),0,0,.38).rotation.x=Math.PI/2;
 m.position.copy(from);scene.add(m);Snd.missile&&Snd.missile(from);let t=0;const d=Math.max(.45,from.distanceTo(to)/22);
 actors.push({type:'fx',ti,upd(dt){t+=dt;const k=Math.min(1,t/d),p=from.clone().lerp(to,k);p.y+=Math.sin(k*Math.PI)*.6;m.lookAt(p);m.position.copy(p);
  sprite({pos:p.clone(),tex:FX.smoke,color:0xdddddd,size:rand(.35,.55),life:.8,grow:2.4,op:.6});sprite({pos:p.clone(),tex:FX.flash,color:0xffa040,size:.4,life:.05,add:true});
  if(k>=1){scene.remove(m);freeObj(m);explosion(to,ti,false);damage(e,dmg[0],dmg[1]);return false;}return true;}});}
function air2(ti,o){const c=chars[ti];if(c.dead)return null;const e=enemyOf(ti,o);if(e==null)return null;const U=makeAir(ti),g=U.g,J=!!U.jet;scene.add(g);
 const start=baseW(ti,0,1.5,-4),tc=()=>chars[e].root.getWorldPosition(new V3());let t=0,ph=0,fireT=0,mT=.6,ang=0,tt=0,shots=0;const prev=start.clone();g.position.copy(start);cheer(ti,1.3);E4.air[ti]=(E4.air[ti]||0)+1;
 if(J)Snd.jet(start);else Snd.droneBeep(start);
 const A={type:'air',ti,e,upd(dt){t+=dt;tt+=dt;const T=tc();prev.copy(g.position);
   if(ph===0){g.position.copy(start).add(new V3(0,ease(t/(J?1.1:1.6))*(J?9:7),0));if(t>(J?1.1:1.6)){ph=1;t=0;ticker(TEAMS[ti].airI+' '+TEAMS[ti].air+(/ D[OA] /.test(TEAMS[ti].air)?'':' DO '+TEAMS[ti].name)+' NO AR!',ti);if(J)Snd.jet(g.position);}}
   else if(ph===1){const k=ease(t/(J?1.3:2)),a=start.clone().setY(J?9:8.5),b=T.clone().add(new V3(0,J?7.5:6.2,0)).addScaledVector(fwd(e),J?9:4.2);g.position.lerpVectors(a,b,k);g.position.y+=Math.sin(k*Math.PI)*2;if(t>(J?1.3:2)){ph=2;t=0;ang=Math.atan2(g.position.z-T.z,g.position.x-T.x);}}
   else if(ph===2){ang+=dt*(J?1.35:.8);const R=J?9:4.5;g.position.set(T.x+Math.cos(ang)*R,(J?7.2:6)+Math.sin(t*2)*.4,T.z+Math.sin(ang)*R);fireT-=dt;mT-=dt;const from=g.position.clone().add(new V3(0,-.4,0));
    if(J){if(fireT<=0){fireT=.1;const to=(chars[e].bhp>0&&Math.random()<.5?barrierW(e):charW(e)).add(new V3(rand(-.4,.4),0,rand(-.4,.4)));shoot(from,to,ti,p=>{spark(p);damage(e,1.4,3);},70);Snd.one('minigun',.4,1.35);}
     if(mT<=0&&shots<3){mT=1.3;shots++;missile(from,chars[e].bhp>0?barrierW(e):charW(e),ti,e,[8,20]);Snd.jet(g.position);}}
    else{if(Math.random()<dt*1.2)Snd.droneBeep(g.position);if(mT<=0&&shots<4){mT=1.05;shots++;const to=chars[e].bhp>0?barrierW(e):charW(e);missile(from,to,ti,e,[6,16]);}
     const lz=(t%1.05)<.45;U.beam.visible=lz;if(lz){const to=charW(e);U.beam.position.copy(from).lerp(to,.5);U.beam.scale.set(1,from.distanceTo(to),1);U.beam.lookAt(to);U.beam.rotateX(Math.PI/2);if(Math.random()<dt*6){spark(to);damage(e,.8,1.5);}Snd.laser(from);}}
    if(t>(J?4.6:4.4)){ph=3;t=0;if(U.beam)U.beam.visible=false;if(J)Snd.jet(g.position);}}
   else{g.position.add(new V3(0,dt*(J?8:5),0)).addScaledVector(fwd(e).negate(),dt*(J?22:10));if(t>(J?1.4:1.8)){scene.remove(g);freeObj(g);if(U.beam){scene.remove(U.beam);freeObj(U.beam);}return false;}}
   const v=g.position.clone().sub(prev);if(v.lengthSq()>1e-6){const look=g.position.clone().add(v.setY(v.y*.3));g.lookAt(look);if(J&&ph===2)g.rotateZ(-.55);if(!J)g.rotateX(.18);}
   if(J){U.trails.forEach(ab=>{ab.scale.setScalar(.8+Math.random()*.5);});if(Math.random()<.9)for(const s of [-1,1])sprite({pos:g.localToWorld(new V3(s*2.05,0,-1.1)),tex:FX.soft,color:0xffffff,size:.35,life:1.2,grow:2.2,op:.55});}
   else{U.rotors.forEach((r,i)=>r.rotation.y+=dt*(i%2?45:-45));const on=(tt*3)%1<.5;U.leds.forEach((l,i)=>l.visible=i%2?on:!on);Snd.play('drone');}
   return true;},
  cam(){const p=g.position,T=tc();if(ph===0)return {pos:baseW(ti,2.5,1.2,2.5),look:p.clone(),fov:58};const mid=p.clone().lerp(T,.4);
   return {pos:T.clone().addScaledVector(fwd(e),J?12:9).addScaledVector(right(e),4).setY(J?5.5:4.5),look:mid,fov:J?64:60};}};
 actors.push(A);return A;}
const _air=air;air=function(ti,o){const r=(ti===1||ti===3)?air2(ti,o):_air(ti,o);if(r)setTimeout(()=>sayLine(ti,true,'event'),600);return r;};

// ================= 6) BASE FLAGS: fluttering 3D flags on tall poles behind each base (above the crowd, out of camera paths) =================
const FLAGTX={
 lula:ctex(600,400,(g,w,h)=>{g.fillStyle='#d81e1e';g.fillRect(0,0,w,h);star2d(g,w/2,h/2+10,175,70,'#ffffff');g.fillStyle='#d81e1e';g.font='900 120px Impact, "Arial Black", sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('PT',w/2,h/2+28);}),
 bolsonaro:ctex(600,420,(g,w,h)=>{g.fillStyle='#009c3b';g.fillRect(0,0,w,h);g.fillStyle='#ffdf00';g.beginPath();g.moveTo(w/2,36);g.lineTo(w-50,h/2);g.lineTo(w/2,h-36);g.lineTo(50,h/2);g.closePath();g.fill();
  g.fillStyle='#002776';g.beginPath();g.arc(w/2,h/2,105,0,7);g.fill();g.save();g.beginPath();g.arc(w/2,h/2,105,0,7);g.clip();g.strokeStyle='#ffffff';g.lineWidth=20;g.beginPath();g.arc(w/2-40,h/2+250,300,-Math.PI*.72,-Math.PI*.28);g.stroke();
  g.fillStyle='#009c3b';g.font='700 13px Arial, sans-serif';g.textAlign='center';g.fillText('ORDEM E PROGRESSO',w/2,h/2-5);g.fillStyle='#fff';for(let i=0;i<22;i++)star2d(g,w/2+rand(-80,80),h/2+rand(15,85),3.5,1.5,'#fff');g.restore();}),
 trump:ctex(760,400,(g,w,h)=>{for(let i=0;i<13;i++){g.fillStyle=i%2?'#ffffff':'#b22234';g.fillRect(0,i*h/13,w,h/13+1);}const cw=w*.4,ch=h*7/13;g.fillStyle='#3c3b6e';g.fillRect(0,0,cw,ch);
  for(let r=0;r<9;r++){const n=r%2?5:6;for(let k=0;k<n;k++)star2d(g,cw/12*(2*k+1+(r%2)),ch/10*(r+1),9,3.8,'#ffffff');}}),
 putin:ctex(600,400,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h/3);g.fillStyle='#0039a6';g.fillRect(0,h/3,w,h/3+1);g.fillStyle='#d52b1e';g.fillRect(0,2*h/3,w,h/3+1);}),
 xandao:ctex(600,400,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#1e3a8a');gr.addColorStop(1,'#2563eb');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='#fbbf24';g.fillRect(0,0,w,18);g.fillRect(0,h-18,w,18);
  g.textAlign='center';g.textBaseline='middle';g.shadowColor='#38bdf8';g.shadowBlur=30;g.fillStyle='#fde047';g.font='900 300px Impact, "Arial Black", sans-serif';g.fillText('X',w/2,h/2-28);g.shadowBlur=0;g.strokeStyle='#0b1b4a';g.lineWidth=6;g.strokeText('X',w/2,h/2-28);
  g.fillStyle='#0b1b4a';g.fillRect(40,h-112,w-80,72);g.fillStyle='#ffffff';g.font='900 60px Impact, "Arial Black", sans-serif';g.fillText('XANDÃO',w/2,h-74);}),
 toguro:ctex(600,400,(g,w,h)=>{g.fillStyle='#0b0b0b';g.fillRect(0,0,w,h);g.fillStyle='#f59e0b';g.fillRect(0,0,w,20);g.fillRect(0,h-20,w,20);g.textAlign='center';g.textBaseline='middle';
  g.beginPath();g.arc(w/2,h/2-30,118,0,7);g.fillStyle='#fbbf24';g.fill();g.fillStyle='#0b0b0b';g.font='900 190px Impact, "Arial Black", sans-serif';g.fillText('M',w/2,h/2-24);
  g.fillStyle='#fbbf24';g.font='900 54px Impact, "Arial Black", sans-serif';g.fillText('MANSÃO MAROMBA',w/2,h-62);}),
 virginia:ctex(600,400,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#ff7ac0');gr.addColorStop(1,'#e83d96');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='#ffffff';g.fillRect(0,0,w,16);g.fillRect(0,h-16,w,16);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffffff';g.font='900 92px Impact, Arial, sans-serif';g.fillText('VIRGINIA',w/2,h/2-28);g.font='900 48px Impact, Arial, sans-serif';g.fillText('WEPINK',w/2,h/2+58);})};
const flags=[];
bases.forEach((b,ti)=>{const k=TEAMS[ti].key,tex=FLAGTX[k],fw=k==='trump'?3.6:3.2,fh=fw*(tex.image.height/tex.image.width);const grp=new THREE.Group(),a=(ti%2?-1:1)*.42,R=21.4;
 grp.position.set(R*Math.sin(a),0,-R*Math.cos(a));grp.rotation.y=-a;b.bl.add(grp);const pm=std(0xcfd4da,{metalness:.85,roughness:.3});add(grp,new THREE.CylinderGeometry(.07,.09,9,10),pm,0,4.5,0);
 add(grp,new THREE.SphereGeometry(.16,12,10),std(0xe8c050,{metalness:.9,roughness:.25}),0,9.1,0);add(grp,new THREE.CylinderGeometry(.35,.45,.3,12),std(0x333333),0,.15,0);
 const geo=new THREE.PlaneGeometry(fw,fh,28,12);geo.translate(fw/2+.08,0,0);const base=geo.attributes.position.array.slice();const fl=add(grp,geo,new THREE.MeshStandardMaterial({map:tex,side:DS,roughness:.8}),0,9-fh/2-.1,0);
 flags.push({geo,base,fw,ph:ti*1.7});E4.flags++;});
let fT=0,fN=0;(function wave(){requestAnimationFrame(wave);fT+=.016;if((fN++)%2)return;for(const F of flags){const p=F.geo.attributes.position.array,B=F.base;for(let i=0;i<p.length;i+=3){const x=B[i],u=x/F.fw;
  p[i+2]=Math.sin(x*2.1-fT*5.2+F.ph)*.22*u+Math.sin(x*3.7-fT*7.3+B[i+1]*1.3)*.07*u;p[i+1]=B[i+1]-u*u*.12+Math.sin(x*1.5-fT*4)*.04*u;}F.geo.attributes.position.needsUpdate=true;F.geo.computeVertexNormals();}})();

// ================= per-frame hat follow (head photo top), hidden when down =================
const _rig=rig;rig=function(c,dt,time){const r=_rig(c,dt,time);const h=c.hat;if(h){h.visible=!c.dead;const hp=c.head.position,sy=c.head.scale.y||1;const vg=TEAMS[c.ti].key==='virginia';h.position.set(hp.x,hp.y+sy*(vg?.84:.74),hp.z-(vg?.07:.03));
 h.rotation.set((c.state==='EMOTE'&&c.emote==='flex'?-.15:0)-(vg?.14:0),0,c.state==='EMOTE'&&c.emote==='dance'?Math.sin(c.st*8.5)*.15:0);}return r;};
})();
