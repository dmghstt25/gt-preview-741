// Etapa 5 — poderes novos: ARTILHARIA, ESCUDO, FOGOS e FUMAÇA (todos os antigos continuam iguais).
(function(){
const E5=window.PODERES={shield:{},smoke:{},count:{arty:0,shield:0,fogos:0,smoke:0},blocked:0,dodged:0,err:[],vict:0};
const now=()=>__G.time,TC=ti=>new THREE.Color(TEAMS[ti].color),BW=(ti,x,y,z)=>bases[ti].g.localToWorld(new V3(x,y,z));
const sfx=(n,p,o)=>{try{return Snd.play2&&Snd.play2(n,p,o||{});}catch(e){return false;}};
// ---------- escudo e fumaça seguram o dano ----------
const _dmg=damage;damage=function(ti,dc,db){const t=now(),S=E5.shield[ti],F=E5.smoke[ti];
 if(S&&S.until>t&&!chars[ti].downed){E5.blocked++;S.hit=1;if(Math.random()<.35)sfx('pw_shield',chars[ti].root.getWorldPosition(new V3()),{vol:.35,rev:.2,life:2,pj:.1});return;}
 if(F&&F.until>t&&Math.random()<.5){E5.dodged++;return;}return _dmg(ti,dc,db);};
// ---------- ESCUDO: bolha de energia na cor do time ----------
const shV='varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vP=position;gl_Position=projectionMatrix*mv;}';
const shF='uniform vec3 col;uniform float a,uT,hit;varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){float f=pow(1.-abs(dot(vN,vV)),2.4);'+
 'vec2 h=vec2(atan(vP.z,vP.x)*3.,vP.y*5.);vec2 g=abs(fract(h+vec2(.5*floor(h.y),0.))-.5);float hex=smoothstep(.44,.5,max(g.x,g.y));'+
 'float scan=smoothstep(.0,.08,fract(vP.y*.9-uT*.6))*(1.-smoothstep(.08,.16,fract(vP.y*.9-uT*.6)));'+
 'float al=(f*.85+hex*.18+scan*.35+.05+hit*.5)*a;gl_FragColor=vec4(col*(.6+1.8*f+hit),al);}';
function shield(ti){const c=chars[ti];if(c.dead)return null;const t0=now(),dur=9;
 const m=new THREE.Mesh(new THREE.SphereGeometry(1.25,36,24),new THREE.ShaderMaterial({uniforms:{col:{value:TC(ti).lerp(new THREE.Color(0x9fe8ff),.35)},a:{value:0},uT:{value:0},hit:{value:0}},vertexShader:shV,fragmentShader:shF,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
 m.position.y=1;m.scale.set(1,1.15,1);m.renderOrder=5;c.root.add(m);const S=E5.shield[ti]={until:t0+dur,hit:0,m};E5.count.shield++;
 sfx('pw_shield',c.root.getWorldPosition(new V3()),{vol:.9,rev:.35,life:3});cheer(ti,1);
 const A={type:'shield',t:0,upd(dt){A.t+=dt;const k=A.t;const u=m.material.uniforms;u.uT.value=k;S.hit=Math.max(0,S.hit-dt*4);u.hit.value=S.hit;
   u.a.value=Math.min(1,k*3)*(k>dur-1?Math.max(0,dur-k):1);const s=1+Math.min(1,k*4)*0+(k<.25?(1-k*4)*-.6:0)+Math.sin(k*3)*.015;m.scale.set(s,s*1.15,s);
   if(k>=dur||c.dead){c.root.remove(m);m.geometry.dispose();m.material.dispose();if(E5.shield[ti]===S)delete E5.shield[ti];return false;}return true;},
  cam(){const p=c.root.getWorldPosition(new V3()),f=BW(ti,0,0,1).sub(BW(ti,0,0,0));return {pos:p.clone().addScaledVector(f,4.2).add(new V3(0,2.1,0)),look:p.clone().add(new V3(0,1.1,0)),fov:50};}};
 actors.push(A);return A;}
// ---------- FUMAÇA: cortina de fumaça colorida na frente da trincheira ----------
function smokeScreen(ti){const c=chars[ti];if(c.dead)return null;const dur=9,col=TEAMS[ti].color;E5.smoke[ti]={until:now()+dur};E5.count.smoke++;
 const p0=BW(ti,0,.5,3);sfx('hit_metal',p0,{vol:.6,rev:.2,life:2});setTimeout(()=>sfx('pw_sizzle',p0,{vol:.8,rev:.3,life:3}),250);
 for(let i=0;i<3;i++){const s=BW(ti,rand(-3,3),.2,rand(2.2,3.8));sprite({pos:s,tex:FX.flash,color:col,size:1.2,life:.25,add:true});}
 let t=0,em=0;const A={type:'smoke',upd(dt){t+=dt;em-=dt;if(em<=0&&t<dur-1.5){em=.06;const p=BW(ti,rand(-4.5,4.5),rand(.2,1.2),rand(1.8,4.6));
   sprite({pos:p,tex:FX.smoke,color:Math.random()<.7?col:0xe8e8e8,size:rand(1.6,2.8),life:rand(2,3.2),vel:new V3(rand(-.3,.3),rand(.25,.7),rand(-.3,.3)),grow:1.9,op:.62});}
   return t<dur;}};actors.push(A);return A;}
// ---------- ARTILHARIA: sirene, assobio e seis morteiros na trincheira inimiga ----------
const shellG=new THREE.CylinderGeometry(.07,.09,.42,10);
function artillery(ti,o){const c=chars[ti];if(c.dead)return null;const e=enemyOf(ti,o||{});if(e==null)return null;E5.count.arty++;
 sfx('pw_siren',null,{vol:.55,rev:.25,life:5});ticker('ARTILHARIA DE '+TEAMS[ti].name+' MIRANDO '+TEAMS[e].name+'!',ti);
 const n=6,spots=[];for(let i=0;i<n;i++)spots.push(BW(e,rand(-4,4),0,rand(-2.5,3)).setY(.05));
 let t=0,i=0,next=1.1;const live=[];
 const A={type:'arty',upd(dt){t+=dt;if(i<n&&t>=next){const p=spots[i++],mult=(o&&o.mult)||1;next=t+rand(.45,.75);
   const sh=new THREE.Mesh(shellG,M(0x3a3f2a,{metalness:.4,roughness:.5}));scene.add(sh);live.push({m:sh,p,k:0});
   Snd.whistleIn?Snd.whistleIn(p,null,1.3):0;}
  for(let j=live.length-1;j>=0;j--){const L=live[j];L.k+=dt/1.3;const y=(1-L.k)*22;L.m.position.set(L.p.x+(1-L.k)*3,L.p.y+y,L.p.z);L.m.rotation.z=.15;
   if(Math.random()<.6)sprite({pos:L.m.position.clone().add(new V3(0,.3,0)),tex:FX.smoke,color:0xb8b0a4,size:.35,life:.6,grow:2,op:.5});
   if(L.k>=1){scene.remove(L.m);live.splice(j,1);explosion(L.p,ti,true);const tc=chars[e];if(!tc.dead){const d=tc.root.getWorldPosition(new V3()).setY(0).distanceTo(L.p.clone().setY(0)),k=Math.max(0,1-d/6);damage(e,(5+9*k)*((o&&o.mult)||1),7);}}}
  return i<n||live.length>0;},
  cam(){const B=bases[e].g;return {pos:B.localToWorld(new V3(2.5,7.5,12)),look:B.localToWorld(new V3(0,.6,0)),fov:56};}};
 actors.push(A);return A;}
// ---------- FOGOS: queima de fogos na arquibancada, torcida e líder comemoram ----------
const _fc=[0xffd34a,0xffffff,0xff5a8a,0x5ad1ff];
function burst(p,col){const cols=[col,pick(_fc),0xffe9a8];for(let k=0;k<26;k++){const d=new V3(rand(-1,1),rand(-1,1),rand(-1,1)).normalize().multiplyScalar(rand(4,7));
  sprite({pos:p.clone(),tex:FX.star,color:pick(cols),size:rand(.35,.6),life:rand(.9,1.4),vel:d,grow:.4,add:true});}
 sprite({pos:p.clone(),tex:FX.flash,color:col,size:5,life:.3,add:true,grow:1.6});sfx('pw_firework',p,{vol:.75,rev:.5,life:4,pj:.12});}
function fireworks(ti,heal){const c=chars[ti];if(c.elim)return null;E5.count.fogos+=heal?1:0;const col=TEAMS[ti].color;let t=0,i=0,next=.2;const n=heal?7:9,live=[];
 if(heal&&!c.dead){c.hp=Math.min(c.max,c.hp+60);c.bhp=Math.min(c.bmax,c.bhp+40);refreshBarrier(ti);if(!c.ctl&&!c.downed)c.cel=Math.max(c.cel||0,2.6);}
 cheer(ti,2);try{Snd.musBoost&&Snd.musBoost(.8,4);}catch(e){}
 const A={type:'fogos',upd(dt){t+=dt;if(i<n&&t>=next){i++;next=t+rand(.3,.55);const s=BW(ti,rand(-6,6),1,rand(-14,-9));live.push({p:s,v:new V3(rand(-1,1),rand(15,19),rand(-1,1)),k:0,life:rand(.75,.95)});sfx('whoosh',s,{vol:.35,rev:.2,life:2,pj:.15});}
  for(let j=live.length-1;j>=0;j--){const L=live[j];L.k+=dt;L.p.addScaledVector(L.v,dt);L.v.y-=9*dt;sprite({pos:L.p.clone(),tex:FX.flash,color:0xffc070,size:.35,life:.35,add:true});
   if(L.k>=L.life){burst(L.p,col);live.splice(j,1);}}
  return i<n||live.length>0||t<2;},
  cam(){const B=bases[ti].g;return {pos:B.localToWorld(new V3(0,2.6,8)),look:B.localToWorld(new V3(0,8,-12)),fov:62};}};
 actors.push(A);return A;}
E5.fireworks=fireworks;
// ---------- ligação com a live (os nomes antigos continuam valendo) ----------
const AL={artilharia:'arty',artillery:'arty',morteiro:'arty',barragem:'arty',arty:'arty',escudo:'shield',shield:'shield',protecao:'shield','proteção':'shield',
 fogos:'fogos',fireworks:'fogos',festa:'fogos',firework:'fogos',fumaca:'smoke','fumaça':'smoke',smoke:'smoke',cortina:'smoke'};
const _tle=window.triggerLiveEvent;window.triggerLiveEvent=function(type,team,payload){const k=AL[String(type).toLowerCase()];if(!k)return _tle(type,team,payload);payload=payload||{};
 let ti=typeof team==='string'&&isNaN(+team)?TEAMS.findIndex(t=>t.key===team.toLowerCase()||t.name.toLowerCase()===team.toLowerCase()||t.alias.includes(team.toLowerCase())):+team;if(!(ti>=0&&ti<TEAMS.length))ti=(Math.random()*TEAMS.length)|0;
 if(Round.end)return false;const T=TEAMS[ti],who=payload.user||payload.name;let a=null;
 try{if(k==='arty'){a=artillery(ti,payload);if(a){banner('ARTILHARIA DE '+T.name+'!',ti,'fire');flash('#ff9a2a');}}
  else if(k==='shield'){a=shield(ti);a&&ticker('ESCUDO DE ENERGIA EM '+T.name+(who?' · '+who:''),ti);}
  else if(k==='fogos'){a=fireworks(ti,true);a&&ticker('QUEIMA DE FOGOS DA TORCIDA '+T.name+'!',ti);}
  else if(k==='smoke'){a=smokeScreen(ti);a&&ticker('CORTINA DE FUMAÇA EM '+T.name+'!',ti);}}catch(e){E5.err.push(String(e));console.warn('poderes',e);}
 if(a&&a.cam&&!payload.silent)(k==='arty'?takeCam:follow)(a,.7);return !!a;};
// ---------- botões novos no rádio de campo ----------
try{const acts=$('#acts');[['target','ARTILHARIA','artilharia'],['shield','ESCUDO','escudo'],['star','FOGOS','fogos'],['smoke','FUMAÇA','fumaca']].forEach(([ic,l,v])=>{const b=document.createElement('button');b.className='act';b.dataset.act=v;
  b.innerHTML='<span>'+(ICONS[ic]||'')+'</span><b>'+l+'</b>';b.onclick=()=>window.triggerLiveEvent(v,selTeam,{user:'@teste'});acts.appendChild(b);});acts.classList.add('two');}catch(e){E5.err.push(String(e));}
// ---------- vitória: fogos sobre o vencedor e aplauso ----------
const _uw=updWorld;updWorld=function(dt){_uw(dt);try{if(Round.end&&!E5.vict){E5.vict=1;try{Snd.victory&&Snd.victory();}catch(e){}const w=chars.find(c=>c.cel>0);if(w)fireworks(w.ti,false);}else if(!Round.end)E5.vict=0;}catch(e){E5.err.push(String(e));}};
})();
