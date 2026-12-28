'use strict';
// ===== kaykit.js: real .glb bodies (KayKit Adventurers, CC0) + animated .glb mascots (Quaternius, CC0) + avatar crowd =====
// Drop-in over game.js: falls back to the procedural rig/pets until the models finish loading.
const KK={ready:false,pets:{},mixers:[],err:[],petLive:0};window.__KK=KK;
const GLB=new THREE.GLTFLoader(),loadGLB=u=>new Promise((res,rej)=>GLB.load(u,res,undefined,rej));
function skClone(src){const c=src.clone(true),B={};c.traverse(o=>{if(o.isBone)B[o.name]=o;});
 c.traverse(o=>{if(o.isSkinnedMesh)o.bind(new THREE.Skeleton(o.skeleton.bones.map(b=>B[b.name]||b),o.skeleton.boneInverses),o.bindMatrix);});return c;}
// ---------- fighters ----------
const KTINT=[0xd2735e,0x6f8ae6,0x93bd68,0xaab3bd],KH=1.62,KHEAD=.9,AX=new V3(1,0,0),_kq=new THREE.Quaternion(),_kv=new V3(),_kv2=new V3();
const KS={ul:1,ll:-1,ch:1};window.KS_DEF=KS;
function kkCalib(sc,N,KS){N=N||{ull:'upperlegl',llr:'lowerlegr',lll:'lowerlegl',fl:'footl',ch:'chest',hd:'head',ulr:'upperlegr'};KS=KS||window.KS_DEF;const B=n=>sc.getObjectByName(N[n]||n),zOf=o=>sc.worldToLocal(o.getWorldPosition(new V3())).z;
 const test=(bone,probe,ang)=>{const q0=bone.quaternion.clone(),z0=(sc.updateMatrixWorld(true),zOf(probe));bone.quaternion.multiply(_kq.setFromAxisAngle(AX,ang));sc.updateMatrixWorld(true);const z1=zOf(probe);bone.quaternion.copy(q0);sc.updateMatrixWorld(true);return z1-z0;};
 KS.ul=test(B('ull'),B('lll'),.5)>0?1:-1;KS.ll=test(B('lll'),B('fl'),.5)<0?1:-1;KS.ch=test(B('ch'),B('hd'),.3)>0?1:-1;
 const L=[[B('ull'),B('lll')],[B('ulr'),B('llr')]],fy=()=>(sc.updateMatrixWorld(true),sc.worldToLocal(B('fl').getWorldPosition(new V3())).y),y0=fy(),q=L.map(([u,l])=>[u.quaternion.clone(),l.quaternion.clone()]);
 L.forEach(([u,l])=>{u.quaternion.multiply(_kq.setFromAxisAngle(AX,KS.ul*1.15));l.quaternion.multiply(_kq.setFromAxisAngle(AX,KS.ll*2.0));});KS.rise=Math.max(0,fy()-y0);L.forEach(([u,l],i)=>{u.quaternion.copy(q[i][0]);l.quaternion.copy(q[i][1]);});sc.updateMatrixWorld(true);return KS;}
function kkAttach(c,tpl){if(tpl.q)return qAttach(c,tpl);const model=skClone(tpl.scene);model.scale.setScalar(tpl.s);model.position.y=tpl.y0;
 model.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.setHex(KTINT[c.ti]);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}});
 c.root.children.forEach(ch=>{if(ch!==c.torso)ch.visible=false;});c.torso.children.forEach(ch=>{if(ch!==c.gm&&ch!==c.head&&ch!==c.handMag&&ch!==c.hand&&ch!==c.bombHeld)ch.visible=false;});
 c.root.add(model);const mixer=new THREE.AnimationMixer(model),acts={};tpl.anims.forEach(cl=>acts[cl.name]=mixer.clipAction(cl));
 const B=n=>model.getObjectByName(n),K={model,mixer,acts,cur:null,curA:null,k:1,gp:.5,gz:0,head:B('head'),hr:B('handslotr'),hl:B('handslotl'),hips:B('hips'),chest:B('chest'),
  ul:[B('upperlegl'),B('upperlegr')],ll:[B('lowerlegl'),B('lowerlegr')]};
 K.rest=[K.hips,K.chest,...K.ul,...K.ll].map(b=>[b,b.position.clone(),b.quaternion.clone()]);c.kk=K;KK.mixers.push(mixer);}

// ---------- Quaternius Ultimate Modular Men/Women (CC0): low-poly flat-shaded body per leader ----------
// the model's own head is hidden: the leader's photo sprite stays on top
const QN={ull:'UpperLegL',ulr:'UpperLegR',lll:'LowerLegL',llr:'LowerLegR',fl:'FootL',ch:'Chest',hd:'Head'};
const QCLIP={Idle:'Idle_Gun','2H_Ranged_Aiming':'Idle_Gun_Pointing','2H_Ranged_Shooting':'Idle_Gun_Shoot','2H_Ranged_Reload':'Interact',Running_A:'Run',Running_Strafe_Left:'Run_Left',
 Running_Strafe_Right:'Run_Right',Walking_Backwards:'Run_Back',Jump_Full_Short:'Roll',Cheer:'Wave',Death_A:'Death',Hit_A:'HitRecieve',Use_Item:'Interact',Throw:'Sword_Slash'};
const QBN={upperarml:'UpperArmL',upperarmr:'UpperArmR',lowerarml:'LowerArmL',lowerarmr:'LowerArmR'};
// outfit + team colours (material name -> colour)
const QDEF={
 lula:{f:'m_casual2',w:[1.34,1.3],col:{LightBrown:0xc8231f,LightBlue:0x3d5a8a,Red_Dark:0x4a3426,White:0xeeeeee,Skin:0xd9a07a,Skin_Darker:0xc68a5e}},
 xandao:{f:'m_suit',w:[1.38,1.28],col:{Suit:0x1b2a55,Tie:0xc8323a,White:0xf4f4f4,Black:0x101114,Grey:0x2b2f38,DarkBrown:0x1a1410,Skin:0xd9a07a}},
 bolsonaro:{f:'m_adventurer',w:[1.36,1.32],col:{Green:0x1f9a4b,LightGreen:0xf6d02f,Brown:0x3f4a2c,Brown2:0x2a2418,Grey:0x2a2418,Black:0x15170f,Gold:0xf6d02f,Skin:0xdba887}},
 toguro:{f:'m_beach',w:[1.45,1.32],col:{LightBrown:0x141416,Red_Dark:0xf59e0b,White:0x141416,Earrings:0xd4a63a,Skin:0xc98c62}},
 virginia:{f:'f_casual',w:[1.18,1.15],col:{White:0xff4fa8,Orange:0xffd0e6,Grey:0xffffff,Brown:0x7a3d5c,Skin:0xf0c2a0}},
 trump:{f:'m_suit',w:[1.4,1.34],col:{Suit:0x1d2c6e,Tie:0xd21f2e,White:0xffffff,Black:0x0d0e12,Grey:0x262a33,DarkBrown:0x1a1410,Skin:0xf1b48a}},
 putin:{f:'m_swat',w:[1.3,1.26],col:{Swat:0x3a434c,Swat_Black:0x1b1f23,Black:0x16181a,Grey:0x2e353c,DarkBrown:0x2a2018,Skin:0xe6bfa0}}};
const QH=1.5,QT={};window.QDEF=QDEF;
function qTpl(f){if(QT[f])return QT[f];return QT[f]=loadGLB('models/q/'+f+'.glb?v=2').then(g=>{const sc=g.scene;sc.traverse(o=>{if(/_Head$|^Pistol$/.test(o.name))o.visible=false;});sc.updateMatrixWorld(true);
  const ks=kkCalib(sc,QN,{ul:1,ll:-1,ch:1});const box=new THREE.Box3(),_b=new THREE.Box3();sc.traverse(o=>{if(o.isSkinnedMesh&&o.visible&&(!o.parent||o.parent.visible)){o.computeBoundingBox();box.union(_b.copy(o.boundingBox).applyMatrix4(o.matrixWorld));}});
  const hd=sc.getObjectByName('Head').getWorldPosition(new V3()),H=hd.y-box.min.y,s=QH/H;return {q:1,scene:sc,anims:g.animations,s,y0:-box.min.y*s,ks,f};});}
function qAttach(c,tpl){const D=QDEF[TEAMS[c.ti].key]||{},model=skClone(tpl.scene);model.scale.setScalar(tpl.s);model.position.y=tpl.y0;
 model.traverse(o=>{if(/_Head$|^Pistol$/.test(o.name))o.visible=false;if(o.isMesh){const m=o.material.clone(),k=D.col&&D.col[m.name];if(k!=null)m.color.setHex(k);m.flatShading=true;m.roughness=.78;m.metalness=0;
   m.needsUpdate=true;o.material=m;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}});
 c.root.children.forEach(ch=>{if(ch!==c.torso)ch.visible=false;});c.torso.children.forEach(ch=>{if(ch!==c.gm&&ch!==c.head&&ch!==c.handMag&&ch!==c.hand&&ch!==c.bombHeld)ch.visible=false;});
 c.root.add(model);const mixer=new THREE.AnimationMixer(model),acts={};tpl.anims.forEach(cl=>acts[cl.name]=mixer.clipAction(cl));for(const k in QCLIP)if(acts[QCLIP[k]])acts[k]=acts[QCLIP[k]];
 const B=n=>model.getObjectByName(n),slot=w=>{const W=B('Wrist'+w),m=B('Middle1'+w),o=new THREE.Object3D();if(m)o.position.copy(m.position).multiplyScalar(.75);W.add(o);return o;};
 const W=D.w||[1.3,1.25];model.scale.set(tpl.s*W[0],tpl.s,tpl.s*W[1]);const K={q:1,wx:W[0],wz:W[1],tpl,bn:QBN,model,mixer,acts,cur:null,curA:null,k:1,gp:.5,gz:0,head:B('Head'),hr:slot('R'),hl:slot('L'),hips:B('Hips'),chest:B('Chest'),ul:[B('UpperLegL'),B('UpperLegR')],ll:[B('LowerLegL'),B('LowerLegR')]};
 K.rest=[K.hips,K.chest,...K.ul,...K.ll].map(b=>[b,b.position.clone(),b.quaternion.clone()]);c.kk=K;KK.mixers.push(mixer);}
function kkPlay(K,name,once,fade){if(K.cur===name)return;const a=K.acts[name];if(!a)return;fade=fade??.25;a.reset();a.timeScale=1;a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,Infinity);a.clampWhenFinished=!!once;
 a.setEffectiveWeight(1);a.fadeIn(fade).play();if(K.curA)K.curA.fadeOut(fade);K.cur=name;K.curA=a;}
// Etapa 3: REVIVE plays Death_A backwards (get back up), emotes mix KayKit clips with procedural motion in game.js
function kkRev(K){if(K.cur==='__REV')return;const a=K.acts.Death_A;if(!a)return;if(K.curA&&K.curA!==a)K.curA.fadeOut(.2);if(K.cur!=='Death_A'){a.reset();a.time=a.getClip().duration;}
 a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.enabled=true;a.paused=false;a.timeScale=-1.25;a.setEffectiveWeight(1);a.play();K.cur='__REV';K.curA=a;}
function kkClip(c){const s=c.state;if(c.dead)return ['Death_A',1];if(s==='REVIVE')return ['__REV'];
 if(s==='EMOTE'){const e=c.emote;return [e==='spin'?'Jump_Full_Short':e==='flex'?'Use_Item':e==='taunt'?'Throw':'Cheer'];}if(s==='SWAP')return ['Use_Item',1];if(s==='CHEER'||s==='TAUNT')return ['Cheer'];if(s==='HURT')return ['Hit_A',1];
 if(s==='EVADE')return [c.dodgeClip||'Running_Strafe_Left',c.dodgeClip==='Jump_Full_Short'?1:0];
 if(s==='MOVE'){if(c.hop)return ['Jump_Full_Short',1];return [c.gait==='back'?'Walking_Backwards':c.gait==='strafe'?(c.gaitClip||'Running_Strafe_Left'):'Running_A'];}
 if(s==='CROUCH'&&c.kk&&c.kk.k>.8&&((c.st+c.ti*1.3)%5.5)>4.6)return ['2H_Ranged_Aiming'];
 if(s==='ADVANCE')return [c.running?'Running_A':'2H_Ranged_Shooting'];if(s==='RELOAD')return ['2H_Ranged_Reload'];if(s==='PEEK_AIM')return ['2H_Ranged_Aiming'];
 if(s==='FIRE')return ['2H_Ranged_Shooting'];if(s==='THROW_PREP')return [c.st<1.0?'Use_Item':'Throw',1];if(s==='THROW_RELEASE')return ['Throw',1];return ['Idle'];}
function kkCrouch(K,k){const T=K.tpl||KK.tpl,X=T.ks||KS;K.model.position.y=T.y0-k*X.rise*T.s;if(k<.005)return;
 for(let i=0;i<2;i++){K.ul[i].quaternion.multiply(_kq.setFromAxisAngle(AX,X.ul*1.15*k));K.ll[i].quaternion.multiply(_kq.setFromAxisAngle(AX,X.ll*2.0*k));}
 K.chest.quaternion.multiply(_kq.setFromAxisAngle(AX,X.ch*.32*k));}
function kkRig(c,dt){const K=c.kk,[n,once]=kkClip(c),s=c.state;if(n==='__REV')kkRev(K);else kkPlay(K,n,once);
 for(const [b,p,q] of K.rest){b.position.copy(p);b.quaternion.copy(q);}K.mixer.timeScale=(c.pers&&c.pers.anim)||1;K.mixer.update(dt);
 const pk=c.peek==='up'?0:.5,ch=c.spot!=null?(bases[c.ti].coverSpots[c.spot|0].coverHeight>=1.5?.55:1):1;
 const kt=c.dead||c.cel>0?0:s==='CROUCH'?ch:(s==='PEEK_AIM'||s==='FIRE')?pk:s==='EVADE'?.5:s==='MOVE'?(c.gait==='jog'?.3:c.hop?0:.12):s==='RELOAD'?.6:s==='SWAP'?.35:s==='HURT'?.45:(s==='THROW_PREP'&&c.st<1)?.35:0;K.k+=(kt-K.k)*Math.min(1,dt*7);kkCrouch(K,K.k);{const fx=s==='EMOTE'&&c.emote==='flex',f=fx?1+Math.max(0,Math.sin(c.st*7))*.09:1,S=(K.tpl||KK.tpl).s;K.model.scale.set(S*f*(K.wx||1),S*(fx?1.03:1),S*f*(K.wz||1));}const lv=c.leanV||0;K.model.rotation.z=-lv*.3;K.model.position.x=lv*.26;K.model.rotation.x=s==='MOVE'&&c.gait==='run'&&!c.hop?.12:0;
 c.recoil=Math.max(0,c.recoil-dt*9);if(c.dead)c.root.rotation.x=0;c.torso.position.set(0,0,0);c.torso.rotation.set(0,0,0);c.root.updateMatrixWorld(true);
 const toL=(b,v)=>c.torso.worldToLocal(b.getWorldPosition(v)),hr=toL(K.hr,_kv),hl=toL(K.hl,_kv2);
 c.gm.visible=!c.dead&&c.ctl!=='throw';let px=.35,pz=0;if(s==='PEEK_AIM'||s==='FIRE'||s==='ADVANCE'||(s==='MOVE'&&c.gait!=='run'))px=0;else if(s==='MOVE')px=.55;else if(s==='EVADE')px=.7;else if(s==='TAUNT')px=-1.25;else if(s==='RELOAD'){px=.3;pz=.55;}else if(s==='CHEER')px=-1.25;else if(s==='HURT')px=.9;else if(s==='EMOTE')px=(c.emote==='flex'||c.emote==='spin')?.9:-1.25;else if(s==='SWAP')px=1.35;else if(s==='REVIVE')px=.9;
 const kk=Math.min(1,dt*10);K.gp+=(px-K.gp)*kk;K.gz+=(pz-K.gz)*kk;c.gm.rotation.set(K.gp-c.recoil*.12,0,K.gz);
 const grip=(c.W.grip&&c.W.grip.isVector3?c.W.grip:new V3(0,-.1,-.1)).clone().applyEuler(c.gm.rotation);c.gm.position.copy(hr).sub(grip);c.gm.position.z-=c.recoil*.07;c.gm.updateMatrix();
 c.hands[0].position.copy(hr);c.hands[1].position.copy(hl);if(c.handMag.visible)c.handMag.position.copy(hl).add(new V3(0,-.06,0));if(c.bombHeld)c.bombHeld.position.copy(hr);
 const hp=toL(K.head,new V3());c.head.position.set(hp.x,hp.y-.04,hp.z+.03);const im=c.head.material.map&&c.head.material.map.image;if(im&&im.width)c.head.scale.set(KHEAD*im.width/im.height,KHEAD,1);}
const _rig=rig;rig=function(c,dt,time){if(c.kk)return kkRig(c,dt);return _rig(c,dt,time);};
loadGLB('models/soldier_kk.glb?v=5').then(g=>{const sc=g.scene;sc.updateMatrixWorld(true);kkCalib(sc);const box=new THREE.Box3().setFromObject(sc),H=box.max.y-box.min.y,s=KH/H;
 KK.tpl={scene:sc,anims:g.animations,s,y0:-box.min.y*s,ks:KS};const QP=P.get('q')==='0'?[]:chars.map(c=>{const d=QDEF[TEAMS[c.ti].key];return d?qTpl(d.f).catch(e=>{KK.err.push('q '+d.f+' '+e);return null;}):Promise.resolve(null);});
 return Promise.all(QP).then(T=>{chars.forEach((c,i)=>kkAttach(c,T[i]||KK.tpl));KK.q=T.filter(Boolean).length;KK.ready=true;KK.clips=g.animations.length;});}).catch(e=>{KK.err.push('soldier '+e);console.warn('kaykit soldier',e);});
// ---------- mascots (.glb, real skeletal run/attack/idle) ----------
const PETDEF=[{f:'ShibaInu',tint:0xe8a25a,mix:.35,h:.82,w:1},{f:'Husky',tint:0xf2c14e,mix:.6,h:.86,w:1.32},{f:'Wolf',tint:0x6e4f2e,mix:.55,h:.95,w:1},{f:'Wolf',tint:0xf4f7fb,mix:.7,h:1.25,w:1.18},{f:'ShibaInu',tint:0xff8ec8,mix:.62,h:.8,w:1.05}];
if(TEAMS[3].key==='putin'){TEAMS[3].pet='LOBOS SIBERIANOS';TEAMS[3].petI='🐺';}
['ShibaInu','Husky','Wolf'].forEach(f=>loadGLB('models/'+f+'.glb?v=5').then(g=>{g.scene.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g.scene);
 KK.pets[f]={scene:g.scene,anims:g.animations,H:b.max.y-b.min.y,y0:b.min.y};}).catch(e=>{KK.err.push(f+' '+e);console.warn('pet',f,e);}));
function petMat(m,D){m=m.clone();const l=m.color.r*.3+m.color.g*.55+m.color.b*.15;if(l>.12)m.color.lerp(new THREE.Color(D.tint),D.mix);return m;}
const _makePet=makePet;
makePet=function(ti){const D=PETDEF[ti],P=KK.pets[D.f];if(!P)return _makePet(ti);const g=new THREE.Group(),m=skClone(P.scene),s=D.h/P.H;m.scale.set(s*D.w,s,s);m.position.y=-P.y0*s;
 m.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(x=>petMat(x,D)):petMat(o.material,D);o.castShadow=true;o.frustumCulled=false;}});g.add(m);
 if(ti===1){const col=new THREE.Mesh(new THREE.TorusGeometry(.13,.035,8,20),MAT.gold);col.position.set(0,.62,.3);col.rotation.x=1.25;g.add(col);}
 if(ti===2){const vest=new THREE.Mesh(new THREE.BoxGeometry(.3,.08,.42),M(0x4e5a32));vest.position.set(0,.66,-.02);g.add(vest);}
 if(ti===4){const bow=new THREE.Mesh(new THREE.SphereGeometry(.08,10,8),M(0xff4fa8));bow.position.set(0,.78,.12);g.add(bow);for(const s of [-1,1]){const ear=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),M(0xffd6ec));ear.scale.set(1.3,.7,.6);ear.position.set(s*.12,.78,.12);g.add(ear);}}
 const mixer=new THREE.AnimationMixer(m),acts={};P.anims.forEach(cl=>acts[cl.name.split('|').pop()]=mixer.clipAction(cl));const d=()=>new THREE.Object3D();KK.petLive++;
 return {g,head:d(),tail:d(),legs:[d(),d(),d(),d()],kk:{mixer,acts,cur:null,curA:null,lt:null}};};
const _animPet=animPet;
animPet=function(p,t,run,ph){if(!p.kk)return _animPet(p,t,run,ph);const K=p.kk;let dt=K.lt==null?.016:t-K.lt;if(!(dt>0&&dt<.1))dt=.016;K.lt=t;
 const y=p.g.position.y,n=!run?'Idle':y>.35?'Attack':'Gallop';kkPlay(K,n,false,.15);K.mixer.update(dt);};
// ---------- crowd: random "viewer" avatars (photos, anime, fruit, pets, memes, pixel art) ----------
const AV=new Image();AV.src='avatars/atlas.jpg?v=5';const AVN=28,avC={};
const _avatarTex=avatarTex;
avatarTex=function(name,url,col){if(url)return _avatarTex(name,url,col);const idx=(Math.random()*AVN)|0,k=idx+col;if(avC[k])return avC[k];
 const C=document.createElement('canvas');C.width=C.height=128;const g=C.getContext('2d'),t=new THREE.CanvasTexture(C);t.colorSpace=THREE.SRGBColorSpace;
 const draw=()=>{g.clearRect(0,0,128,128);g.fillStyle='#111';g.beginPath();g.arc(64,64,64,0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(64,64,60,0,7);g.fill();
  g.save();g.beginPath();g.arc(64,64,53,0,7);g.clip();g.fillStyle='#ddd';g.fillRect(0,0,128,128);if(AV.complete&&AV.naturalWidth)g.drawImage(AV,(idx%8)*96,((idx/8)|0)*96,96,96,11,11,106,106);g.restore();t.needsUpdate=true;};
 draw();if(!(AV.complete&&AV.naturalWidth))AV.addEventListener('load',draw,{once:true});return avC[k]=t;};
const _addFan=addFan;
addFan=function(ti,name,url){_addFan(ti,name,url);const b=bases[ti],f=b.fans[b.fans.length-1];if(!f)return;const p=b.seats[f.seat];f.g.scale.setScalar(1.3);f.g.rotation.y=Math.atan2(-p.x,-p.z);f.s.material.dispose=()=>{};};
