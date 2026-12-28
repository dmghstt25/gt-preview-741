// Céu e chão com fotos do Poly Haven (CC0): céu de dia e de fim de tarde fotografados, textura real de terra e de grama
// por baixo da variação de cor que já existia. À noite o céu pintado de antes continua (estrelas e lua).
(function(){if(P.get('amb')==='0')return;
const A=window.AMB={ok:0,err:[]},L=new THREE.TextureLoader(),V='?v=17';
const tex=(f,rep)=>{const t=L.load('tex/ph/'+f+V,()=>{A.ok++;},undefined,e=>A.err.push(f));t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());}return t;};
// ---------- céu ----------
const skyA=tex('sky_dia.jpg'),skyB=tex('sky_tarde.jpg');skyA.colorSpace=skyB.colorSpace=THREE.NoColorSpace; // the sky shader writes straight to the screen, so keep the photo's own sRGB values
skyU.uPanoA={value:skyA};skyU.uPanoB={value:skyB};skyU.uPanoT={value:0};skyU.uPanoK={value:1};skyU.uPanoE={value:1};
const VCROP=(512+32)/1024; // the stored image keeps only the top half of the panorama (zenith to just below the horizon)
skyMat.fragmentShader=skyMat.fragmentShader.replace('uniform vec3 top,','uniform sampler2D uPanoA,uPanoB;uniform float uPanoT,uPanoK,uPanoE;uniform vec3 top,')
 .replace('gl_FragColor=vec4(c,1.);','if(uPanoK>0.001){float u=atan(d.z,d.x)/6.2831853+.5;float v=acos(clamp(d.y,-1.,1.))/3.1415927/'+VCROP.toFixed(5)+';vec2 q=vec2(u,1.-min(v,.995));'+
  'vec3 p=mix(texture2D(uPanoA,q).rgb,texture2D(uPanoB,q).rgb,uPanoT);p=mix(vec3(dot(p,vec3(.299,.587,.114))),p,1.22)*uPanoE;float k=uPanoK*smoothstep(-.03,.04,h);'+
  'vec3 pc=mix(p,c,exp(-max(h,0.)*9.)*.45);c=mix(c,pc,k);}gl_FragColor=vec4(c,1.);');
skyMat.needsUpdate=true;
// ---------- chão: textura de terra seca e de grama com pedras, em coordenadas do mundo ----------
const mud=tex('mud_dry.jpg',1),grass=tex('grass_rock.jpg',1);
function detail(m,kind){if(!m||m.userData.ph)return;m.userData.ph=1;const prev=m.onBeforeCompile,T=kind==='mud'?mud:grass,mean=kind==='mud'?'vec3(.452,.355,.242)':'vec3(.446,.381,.144)';
 m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);sh.uniforms.uDet={value:T};sh.fragmentShader='uniform sampler2D uDet;\n'+sh.fragmentShader;
  const mark=kind==='mud'?'e6wet=wetK;}':'diffuseColor.rgb=mix(diffuseColor.rgb,c*.9,.85);}';
  sh.fragmentShader=sh.fragmentShader.replace(mark,mark+'{vec2 tu=e6W.xz*'+(kind==='mud'?'.21':'.12')+';vec3 dt=texture2D(uDet,tu).rgb*.6+texture2D(uDet,tu*.31+.37).rgb*.4;'+
   'vec3 rel=clamp(pow(dt,vec3(2.2))/pow('+mean+',vec3(2.2)),0.,2.2);diffuseColor.rgb*=mix(vec3(1.),rel,'+(kind==='mud'?'.62':'.5')+');}');};
 const ck=m.customProgramCacheKey?m.customProgramCacheKey.bind(m):null;m.customProgramCacheKey=()=>(ck?ck():'')+'ph'+kind;m.needsUpdate=true;}
detail(MAT.mud,'mud');detail(MAT.field,'field');
try{scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.userData&&o.material.userData.vxg&&!o.material.userData.ph&&o.material!==MAT.field)detail(o.material,'mud');});}catch(e){A.err.push(String(e));}
// ---------- mistura do céu fotografado com o ciclo de dia ----------
const _uw=updWorld;updWorld=function(dt){_uw(dt);try{let tw=0;for(const [p,w] of presetAt())if(p===PRE.tarde)tw+=w;const n=Sky.night||0,rl=Sky.rainL||0;
 skyU.uPanoT.value=Math.min(1,tw);skyU.uPanoK.value=Math.max(0,1-n*1.25)*(1-rl*.7);skyU.uPanoE.value=(1-rl*.45)*(1-n*.6);}catch(e){}};
})();
