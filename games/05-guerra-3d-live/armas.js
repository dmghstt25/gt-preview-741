// Etapa 4 — armas novas: precisão (5), lança-foguete (6) e lança-chamas (7).
// Cada uma tem modelo próprio, tiro próprio, som próprio (audio2.js) e animação própria.
(function(){
const A=window.ARMAS={rockets:[],fires:[],shots:{5:0,6:0,7:0},hits:0,booms:0,err:[]};
// ---------- tabelas do jogo (índices 5..7) ----------
WPN.push({n:1,iv:1.4,d:7.5},{n:1,iv:2.4,d:11},{n:1,iv:.07,d:.42});
MAG.push(5,1,80);
RDUR.push(2.4,2.7,2.2);
FIREMODES.push([['single',.7,1,1,1.4],['double',.3,2,2,1.15]],[['single',1,1,1,2]],[['spray',.6,18,30,.065],['burst',.4,9,14,.07]]);
// sons de recarga das armas novas reaproveitam o tipo mais parecido (as tabelas antigas só têm 5 posições)
const MAPW={5:0,6:1,7:1};['reload','magOut','magIn','rack','swap'].forEach(n=>{const f=Snd[n];if(typeof f!=='function')return;Snd[n]=function(ti,pos){return f.call(this,ti>4?MAPW[ti]:ti,pos);};});
// ---------- modelos ----------
const cylZ=(p,m,x,y,z,r,l)=>{const o=mesh(GEO.cyl,m,p,x,y,z,r,l,r);o.rotation.x=Math.PI/2;return o;};
const glowM=c=>new THREE.MeshBasicMaterial({color:c});
function weaponNew(k){const g=new THREE.Group(),o={g,k},mag=new THREE.Group(),dk=M(0x17181b,{metalness:.55,roughness:.42});let s=1;
 if(k===5){// fuzil de precisão: corpo verde-oliva, luneta com lente, bipé e laser
  const od=M(0x4b5538,{roughness:.62}),bk=M(0x0f1012,{metalness:.6,roughness:.35});
  rbox(g,od,0,0,0,.075,.11,.5,.025);cylZ(g,bk,0,.015,.58,.017,.78);cylZ(g,bk,0,.015,.98,.027,.08);
  for(let i=0;i<3;i++)rbox(g,bk,0,.015,.955+i*.025,.06,.012,.012,.004);
  rbox(g,od,0,-.02,-.36,.08,.15,.32,.035);rbox(g,od,0,.05,-.3,.05,.05,.18,.02);bx(g,bk,0,-.1,-.08,.055,.15,.07).rotation.x=.38;
  cylZ(g,bk,0,.11,.02,.036,.34);cylZ(g,bk,0,.11,.2,.045,.05);cylZ(g,bk,0,.11,-.15,.042,.06);
  const lens=cylZ(g,glowM(0x7fd8ff),0,.11,.226,.034,.006);lens.castShadow=false;o.lens=lens;
  for(const z of [-.06,.1])rbox(g,bk,0,.07,z,.03,.05,.03,.006);
  for(const sd of [-1,1]){const l=mesh(GEO.cyl,bk,g,sd*.035,-.12,.62,.008,.26,.008);l.rotation.set(.35,0,sd*.25);}
  rbox(mag,M(0x22251f),0,0,0,.05,.09,.07,.01);mag.position.set(0,-.09,.02);
  const las=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,1,4,1,true),new THREE.MeshBasicMaterial({color:0xff2a2a,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,depthWrite:false}));
  las.rotation.x=Math.PI/2;las.scale.y=9;las.position.set(.03,-.02,1.0+4.5);las.castShadow=false;las.visible=false;g.add(las);o.laser=las;
  o.grip=new V3(0,-.14,-.08);o.fore=new V3(0,-.05,.34);o.len=1.04;s=1.12;}
 if(k===6){// lança-foguete: tubo arredondado com faixas, mira dobrável e foguete na boca
  const ol=M(0x5b6236,{roughness:.75}),ye=M(0xe2a826,{roughness:.55});
  cylZ(g,ol,0,0,.14,.075,1.12);cylZ(g,ye,0,0,.5,.079,.05);cylZ(g,ye,0,0,-.22,.079,.05);
  const fl=mesh(new THREE.CylinderGeometry(.075,.1,.12,18,1,true),dk,g,0,0,-.47);fl.rotation.x=Math.PI/2;fl.material=dk.clone();fl.material.side=THREE.DoubleSide;
  rbox(g,dk,0,.1,.22,.05,.08,.07,.01);rbox(g,dk,0,.15,.22,.06,.02,.015,.004);rbox(g,dk,-.09,0,.05,.04,.07,.16,.012);
  bx(g,dk,0,-.12,.02,.05,.15,.06).rotation.x=.25;bx(g,dk,0,-.11,.32,.045,.12,.05).rotation.x=-.1;rbox(g,M(0x2e2a22,{roughness:.95}),0,-.07,-.18,.1,.05,.22,.02);
  const wh=new THREE.Group();mesh(new THREE.ConeGeometry(.062,.24,16),M(0x3d4430,{roughness:.6}),wh,0,0,.12).rotation.x=Math.PI/2;
  cylZ(wh,M(0xc93a2a,{roughness:.5}),0,0,.005,.064,.03);mag.add(wh);mag.position.set(0,0,.72);
  o.grip=new V3(0,-.16,.02);o.fore=new V3(0,-.14,.32);o.len=.98;o.tube=true;s=1.15;}
 if(k===7){// lança-chamas: dois tanques vermelhos, mangueira e chama-piloto acesa
  const rd=M(0xb3262a,{roughness:.45,metalness:.25}),br=M(0xc9a040,{metalness:.85,roughness:.3});
  rbox(g,M(0x3a3d42,{metalness:.5,roughness:.45}),0,0,0,.09,.12,.44,.03);cylZ(g,dk,0,.02,.42,.03,.42);
  const nz=mesh(new THREE.CylinderGeometry(.04,.03,.09,14),dk,g,0,.02,.66);nz.rotation.x=Math.PI/2;
  for(let i=0;i<4;i++)cylZ(g,M(0x2a2c30,{metalness:.6}),0,.02,.3+i*.06,.036,.012);
  for(const sd of [-1,1]){cylZ(mag,rd,sd*.055,0,0,.05,.32);mesh(GEO.sph,br,mag,sd*.055,0,.16,.05,.05,.03);mesh(GEO.sph,br,mag,sd*.055,0,-.16,.05,.05,.03);}
  rbox(mag,br,0,.045,0,.03,.02,.14,.006);mag.position.set(0,-.1,-.04);
  const hose=mesh(new THREE.TorusGeometry(.09,.014,6,14,Math.PI),M(0x1a1a1a,{roughness:.9}),g,.07,-.05,.08);hose.rotation.set(0,Math.PI/2,0);
  bx(g,dk,0,-.11,-.08,.055,.14,.065).rotation.x=.3;rbox(g,dk,0,-.03,-.3,.07,.1,.2,.03);
  const pil=mesh(GEO.sph,glowM(0x6ab8ff),g,0,-.03,.71,.016,.016,.03);pil.castShadow=false;o.pilot=pil;
  o.grip=new V3(0,-.14,-.08);o.fore=new V3(0,-.06,.3);o.len=.72;o.flame=true;s=1.15;}
 g.add(mag);o.mag=mag;const mz=new THREE.Object3D();mz.position.z=o.len;g.add(mz);o.mz=mz;g.traverse(m=>{if(m.isMesh&&m.castShadow!==false)m.castShadow=true;});
 g.scale.setScalar(s);o.grip=o.grip.clone().multiplyScalar(s);o.fore=o.fore.clone().multiplyScalar(s);return o;}
A.weaponNew=weaponNew;
// cada líder ganha duas armas novas no rodízio (a principal continua a mesma)
const NEWLO={lula:[7,6],xandao:[5,6],bolso:[6,5],bolsonaro:[6,5],toguro:[7,6],virginia:[5,7],trump:[6,5],putin:[5,7]};
chars.forEach(c=>{if(!c.WS)return;const add=NEWLO[TEAMS[c.ti].key]||[5,6];add.forEach(k=>{if(c.WS[k])return;const W=weaponNew(k);c.WS[k]=W;c.LO.push(k);const h=W.mag.clone();h.visible=false;c.torso.add(h);c.HM[k]=h;});});
// ---------- tiro ----------
const _v=new V3(),UPV=new V3(0,1,0);
function pickTo(c,t){const tc=chars[t];const exposed=tc.ctl==='push'||tc.root.position.z>2.4||['PEEK_AIM','FIRE','MOVE','TAUNT','EVADE'].includes(tc.state);
 if(tc.bhp>0&&(!exposed||Math.random()<.3))return {to:barrierW(t),bar:true};return {to:charW(t),bar:false};}
function hitT(c,t,bar,dmg){const was=chars[t].dead;if(bar)damage(t,0,dmg*1.2);else damage(t,dmg,0);A.hits++;if(!was&&chars[t].dead)c.tauntReq=1;}
// risco luminoso do disparo de precisão
const trM=new THREE.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false});
const trG=new THREE.CylinderGeometry(.018,.018,1,6,1,true);trG.rotateX(Math.PI/2);trG.translate(0,0,.5);
function tracer(a,b){const m=new THREE.Mesh(trG,trM.clone());m.position.copy(a);m.lookAt(b);m.scale.set(1,1,a.distanceTo(b));scene.add(m);A.fires.push({m,t:0,life:.28,tr:1});}
function fireSniper(c,mult){const t=c.target,from=c.W.mz.getWorldPosition(new V3()),{to,bar}=pickTo(c,t),miss=Math.random()<.1;if(miss)to.add(new V3(rand(-1.5,1.5),rand(.5,1.5),rand(-1.5,1.5)));
 const wp=WPN[5];tracer(from,to);shoot(from,to,c.ti,p=>{spark(p);sprite({pos:p.clone(),tex:FX.smoke,color:0xc8b89a,size:rand(.6,1),life:.8,grow:2.2,op:.7});if(!miss)hitT(c,t,bar,wp.d*(mult||1));},140);
 Snd.shot(5,from);sprite({pos:from,tex:FX.flash,size:rand(1.4,1.8),life:.08,add:true,color:0xffd890});
 for(let i=0;i<3;i++)sprite({pos:from.clone(),tex:FX.smoke,color:0xbdbdbd,size:rand(.4,.6),life:1.1,vel:new V3(rand(-.3,.3),rand(.2,.6),rand(-.3,.3)),grow:2.6,op:.5});
 c.recoil=1.8;c.boltT=0;dropProp(casingM,c.gm.localToWorld(new V3(0,.06,.05)),new V3(rand(-1,1),rand(1.5,2.4),rand(-1,1)),1.2);}
function rocketMesh(ti){const g=new THREE.Group();mesh(GEO.cyl,M(0x4a5236,{roughness:.6}),g,0,0,0,.055,.42,.055).rotation.x=Math.PI/2;
 mesh(new THREE.ConeGeometry(.056,.2,14),M(0x3d4430),g,0,0,.31).rotation.x=Math.PI/2;cylZ(g,M(0xc93a2a),0,0,.2,.058,.03);
 for(let i=0;i<4;i++){const f=bx(g,M(0x2e3324),Math.cos(i*1.571)*.07,Math.sin(i*1.571)*.07,-.18,.012,.08,.12);f.rotation.z=i*1.571;}
 const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:FX.flash,color:0xffb050,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));fl.position.z=-.3;fl.scale.setScalar(.7);g.add(fl);g.userData.fl=fl;g.scale.setScalar(1.25);return g;}
function fireBazooka(c,mult){const t=c.target,from=c.W.mz.getWorldPosition(new V3()),{to,bar}=pickTo(c,t);const back=c.W.g.localToWorld(new V3(0,0,-.6));
 const g=rocketMesh(c.ti);g.position.copy(from);scene.add(g);const d=from.distanceTo(to);
 A.rockets.push({g,from,to,c,t,bar,dmg:WPN[6].d*(mult||1),k:0,dur:Math.max(.55,d/24),arc:Math.min(2.4,d*.08),wob:rand(0,6),sm:0});
 Snd.shot(6,from);try{Snd.play2&&Snd.play2('whoosh',from,{vol:.7,rev:.2,life:2});}catch(e){}
 sprite({pos:from,tex:FX.flash,size:2.2,life:.12,add:true,color:0xffc070});
 for(let i=0;i<7;i++)sprite({pos:back.clone(),tex:FX.smoke,color:0xd8d0c0,size:rand(.7,1.2),life:rand(.8,1.3),vel:back.clone().sub(from).normalize().multiplyScalar(rand(2,4)).add(new V3(rand(-.6,.6),rand(.2,.8),rand(-.6,.6))),grow:2.8,op:.7});
 c.recoil=2.4;c.kb=1;Cam.shake=Math.max(Cam.shake,.25);}
function updRockets(dt){for(let i=A.rockets.length-1;i>=0;i--){const r=A.rockets[i];r.k+=dt/r.dur;const k=Math.min(1,r.k);const p=_v.lerpVectors(r.from,r.to,k).clone();p.y+=Math.sin(k*Math.PI)*r.arc;
 p.x+=Math.sin(r.wob+k*14)*.05*(1-k);p.y+=Math.cos(r.wob+k*11)*.04*(1-k);r.g.lookAt(p);r.g.position.copy(p);r.g.userData.fl.scale.setScalar(rand(.55,.9));
 r.sm-=dt;if(r.sm<=0){r.sm=.022;const tail=r.g.localToWorld(new V3(0,0,-.32));sprite({pos:tail,tex:FX.smoke,color:pick([0xcfc8bc,0xb8b0a4,0xe0d8cc]),size:rand(.35,.55),life:rand(.9,1.5),grow:3.4,op:.65,vel:new V3(rand(-.15,.15),rand(.1,.35),rand(-.15,.15))});
  if(Math.random()<.5)sprite({pos:tail.clone(),tex:FX.flash,color:0xff9a40,size:rand(.3,.5),life:.12,add:true});}
 if(k>=1){scene.remove(r.g);freeObj(r.g);A.rockets.splice(i,1);A.booms++;const hp=r.to.clone();explosion(hp,r.c.ti,true);
  if(!chars[r.t].dead)hitT(r.c,r.t,r.bar,r.dmg);try{for(let n=0;n<6;n++)dropProp(GEO.box?new THREE.Mesh(GEO.box,M(0x5a4a36)):null,hp.clone().add(new V3(0,.3,0)),new V3(rand(-3,3),rand(3,6),rand(-3,3)),1.4);}catch(e){}}}}
// lança-chamas: jato de napalm em arco, chão pegando fogo no alvo
const _fm=[0xffd27a,0xffa040,0xff6a20,0xe8401a];
function fireFlame(c,mult){const t=c.target,from=c.W.mz.getWorldPosition(new V3()),{to,bar}=pickTo(c,t),d=from.distanceTo(to),sp=26,life=d/sp,dir=to.clone().sub(from).normalize();
 for(let i=0;i<3;i++){const jit=new V3(rand(-.9,.9),rand(-.2,.9),rand(-.9,.9));sprite({pos:from.clone().addScaledVector(dir,rand(0,.4)),tex:i?FX.smoke:FX.flash,color:pick(_fm),size:rand(.35,.6),life:life*rand(.9,1.1),vel:dir.clone().multiplyScalar(sp).add(jit),grow:3.6,op:.9,add:true});}
 if(Math.random()<.35)sprite({pos:from.clone().addScaledVector(dir,1.5),tex:FX.smoke,color:0x4a4038,size:rand(.5,.8),life:1.4,vel:dir.clone().multiplyScalar(4).add(new V3(0,1.2,0)),grow:3,op:.45});
 sprite({pos:from,tex:FX.flash,size:rand(.5,.8),life:.06,add:true,color:0xffb060});Snd.shot(7,from);
 setTimeout(()=>{try{if(chars[t].dead)return;hitT(c,t,bar,WPN[7].d*(mult||1));if(Math.random()<.4)A.fires.push({p:to.clone().setY(Math.max(.05,to.y-rand(.3,.8))),t:0,life:rand(1.6,2.6),em:0});
  if(Math.random()<.12&&Snd.play2&&Snd.gap&&Snd.gap('sizz',400))Snd.play2('pw_sizzle',to,{vol:.45,rev:.2,life:2});}catch(e){}},life*1000);c.recoil=.35;}
function updFires(dt){for(let i=A.fires.length-1;i>=0;i--){const f=A.fires[i];f.t+=dt;
 if(f.tr){f.m.material.opacity=.9*(1-f.t/f.life);if(f.t>=f.life){scene.remove(f.m);f.m.material.dispose();A.fires.splice(i,1);}continue;}
 f.em-=dt;if(f.em<=0){f.em=.07;sprite({pos:f.p.clone().add(new V3(rand(-.35,.35),0,rand(-.35,.35))),tex:FX.flash,color:pick(_fm),size:rand(.4,.75),life:rand(.35,.6),vel:new V3(0,rand(1,2),0),grow:.6,add:true});
  if(Math.random()<.3)sprite({pos:f.p.clone().setY(f.p.y+.5),tex:FX.smoke,color:0x3a332e,size:rand(.5,.8),life:1.3,vel:new V3(rand(-.2,.2),1.3,rand(-.2,.2)),grow:2.5,op:.4});}
 if(f.t>=f.life)A.fires.splice(i,1);}}
const _fire=fire;fire=function(c,mult){if(!c||c.wi<5)return _fire(c,mult);const t=c.target;if(t<0||!chars[t]||chars[t].dead)return;A.shots[c.wi]++;
 try{if(c.wi===5)fireSniper(c,mult);else if(c.wi===6)fireBazooka(c,mult);else fireFlame(c,mult);}catch(e){A.err.push(String(e));console.warn('armas',e);}};
// ---------- animações próprias ----------
const _rig=rig;rig=function(c,dt,time){const r=_rig(c,dt,time);try{const W=c.W,s=c.state,aim=s==='PEEK_AIM'||s==='FIRE'||s==='ADVANCE';
 if(c.wi===5){if(W.laser){W.laser.visible=aim&&!c.dead;W.laser.material.opacity=.3+Math.sin(time*9)*.1;}
  if(c.boltT!=null&&c.boltT<1.1){c.boltT+=dt;const b=c.boltT>.35&&c.boltT<.95?Math.sin((c.boltT-.35)/.6*Math.PI):0;c.gm.rotation.z+=b*.35;c.gm.rotation.x+=b*.12;c.gm.position.y+=b*.03;}
  if(s==='PEEK_AIM'&&c.st<.05&&c.fm&&!c.snipe){c.snipe=1;c.pt*=1.6;}if(s!=='PEEK_AIM')c.snipe=0;}
 else if(c.wi===6){if(aim){c.gm.position.y+=.1;c.gm.position.x-=.04;c.gm.rotation.x-=.06;}}
 else if(c.wi===7){if(W.pilot){const q=1+Math.sin(time*31+c.ti)*.3;W.pilot.scale.set(.016*q,.016*q,.03*q);}if(s==='FIRE'){c.gm.rotation.y=Math.sin(time*5.5+c.ti)*.14;c.gm.position.x+=Math.sin(time*40)*.006;}}
 if(c.kb!=null&&c.kk&&c.kk.model){const K=c.kk;if(K.z0==null)K.z0=K.model.position.z;c.kb=Math.max(0,c.kb-dt*3);K.model.position.z=K.z0-c.kb*.28;K.model.rotation.x-=c.kb*.12;if(!c.kb)c.kb=null;}
 c.gm.updateMatrix();}catch(e){}return r;};
const _uw=updWorld;updWorld=function(dt){_uw(dt);try{updRockets(dt);updFires(dt);}catch(e){A.err.push(String(e));}};
})();
