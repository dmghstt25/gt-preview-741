// Música do jogo: playlist com faixas livres (sequência ou aleatório) + "+ MP3" que aceita vários arquivos de uma vez.
// O botão MÚSICA alterna: DESLIGADA → JOGO EM SEQUÊNCIA → JOGO ALEATÓRIO → MEUS MP3 EM SEQUÊNCIA → MEUS MP3 ALEATÓRIO.
// O botão PRÓXIMA pula para a faixa seguinte. Falas dos líderes continuam abaixando a música (mesmo barramento de antes).
// 10 faixas livres (CC0, Freesound): fontes, autores e datas em sfx/SOURCES.txt. g = ganho para igualar o volume (≈ -15 LUFS).
window.MUSICAS_LIVRES=[{"f": "livre-01-phonk.mp3", "t": "PHONK", "g": 0.6}, {"f": "livre-02-dark-time.mp3", "t": "DARK TIME", "g": 0.62}, {"f": "livre-03-trap-136.mp3", "t": "TRAP 136", "g": 1.46}, {"f": "livre-04-haha-void.mp3", "t": "HAHA VOID", "g": 0.7}, {"f": "livre-05-broken-07.mp3", "t": "BROKEN 07", "g": 0.88}, {"f": "livre-06-glob-battle.mp3", "t": "GLOB BATTLE", "g": 1.43}, {"f": "livre-07-boss-155.mp3", "t": "BOSS 155", "g": 1.48}, {"f": "livre-08-battle-cry.mp3", "t": "BATTLE CRY", "g": 0.52}, {"f": "livre-09-dark-epic.mp3", "t": "DARK EPIC", "g": 1.08}, {"f": "livre-10-epic-final.mp3", "t": "EPIC FINAL", "g": 1.04}];
(function(){
const S=Snd,MU=S.music,V='?v=17';
// faixas do jogo (licenças em sfx/SOURCES.txt); lista vazia de arquivos novos cai nas faixas antigas
const NEW=(window.MUSICAS_LIVRES||[]).map(t=>({src:'sfx/music/'+t.f+V,title:t.t,gain:t.g||.8}));
const OLD=[{src:'sfx/music/war-epic.mp3',title:'ÉPICO',gain:1},{src:'sfx/music/war-heavy.mp3',title:'PESADO',gain:1},{src:'sfx/music/war-dark.mp3',title:'TÁTICO',gain:1}];
const GAME=NEW.length?NEW:OLD,MINE=[];
const MODES=[null,{label:'SEQUÊNCIA',ic:'note',list:GAME,shuf:0},{label:'ALEATÓRIO',ic:'bolt',list:GAME,shuf:1},{label:'MEUS MP3',ic:'folder',list:MINE,shuf:0,user:1},{label:'MEUS ALEAT.',ic:'folder',list:MINE,shuf:1,user:1}];
const PL=window.PLAYLIST={modes:MODES,game:GAME,mine:MINE,idx:-1,order:[],cur:null,err:[],played:0};
// the toggle shows Snd.musicTracks[mode].label/ic, so expose the five modes there
S.musicTracks=MODES;
// stop the old per-track players
try{(MU.pl||[]).forEach(a=>{if(a){a.pause();}});}catch(e){}
let A=null,AG=null;
function player(){if(A)return A;const c=S.init();A=new Audio();A.crossOrigin='anonymous';A.preload='auto';
 try{const src=c.createMediaElementSource(A);AG=c.createGain();AG.gain.value=1;src.connect(AG);AG.connect(S.musBus());}catch(e){A.volume=.8;}
 A.addEventListener('ended',()=>next());PL.el=A;A.addEventListener('error',()=>{PL.err.push(A.src);setTimeout(()=>next(),400);});return A;}
function shuffle(n){const o=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=(Math.random()*(i+1))|0;[o[i],o[j]]=[o[j],o[i]];}return o;}
function label(){const M=MODES[MU.mode];if(!M)return;const t=PL.cur?PL.cur.title:'';M.label=(M.user?'MP3 ':'')+(t||'MÚSICA').slice(0,9).toUpperCase();if(typeof updToggles==='function')updToggles();}
function playAt(k){const M=MODES[MU.mode];if(!M||!M.list.length)return;if(PL.order.length!==M.list.length)PL.order=M.shuf?shuffle(M.list.length):[...M.list.keys()];
 PL.idx=((k%M.list.length)+M.list.length)%M.list.length;const T=M.list[PL.order[PL.idx]];PL.cur=T;const a=player();
 if(AG){const c=S.ctx,t=c.currentTime;AG.gain.cancelScheduledValues(t);AG.gain.setValueAtTime(0,t);AG.gain.linearRampToValueAtTime(T.gain||1,t+.6);}
 try{a.src=T.src;a.load();const pr=a.play();if(pr&&pr.catch)pr.catch(e=>{PL.err.push('play '+(e&&e.name));MU.pending=true;});}catch(e){PL.err.push('src '+e);MU.pending=true;}PL.played++;label();}
function next(){if(!MU.mode)return;const M=MODES[MU.mode];if(M.shuf&&PL.idx+1>=PL.order.length)PL.order=shuffle(M.list.length);playAt(PL.idx+1);}
PL.next=next;
function busTo(on,fade){const c=S.ctx;if(!c)return;const bus=S.musBus(),t=c.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);bus.gain.linearRampToValueAtTime(on?MU.base:0,t+(fade||.6));}
S.setMusicMode=function(m){const N=MODES.length;m=((m%N)+N)%N;while(m&&!MODES[m].list.length)m=(m+1)%N;const prev=MU.mode;MU.mode=m;MU.on=m>0;MU.started=MU.on;
 const c=this.init();if(!c)return m;if(c.state!=='running')c.resume().catch(()=>{});
 if(!m){busTo(false,.5);setTimeout(()=>{if(!MU.mode&&A)A.pause();},600);PL.cur=null;}
 else{busTo(true,1);const sameList=prev&&MODES[prev]&&MODES[prev].list===MODES[m].list;if(!sameList||!A||A.paused||!PL.cur){PL.order=[];playAt(0);}else{PL.order=MODES[m].shuf?shuffle(MODES[m].list.length):[...MODES[m].list.keys()];label();}}
 const nb=document.getElementById('tNext');if(nb)nb.style.display=m?'':'none';return m;};
S.cycleMusic=function(){const m=this.setMusicMode(MU.mode+1);try{localStorage.setItem('g3d_music',String(m));}catch(e){}return m;};
S.musApply=S.musApply2=function(fade){busTo(!!MU.mode,fade);};
S.musTick=function(){const now=performance.now(),dt=(now-MU.last)/1000;MU.last=now;if(MU.boostT>0){MU.boostT-=dt;if(MU.boostT<=0)MU.boost=0;}
 if(!MU.mode)return;const c=this.ctx;if(!c||c.state!=='running')return;if(!MU.started){this.setMusicMode(MU.mode);return;}
 if(A&&A.paused&&MU.pending){MU.pending=false;const pr=A.play();if(pr&&pr.catch)pr.catch(()=>{});}
 if(!this.isVoicePlaying||!this.isVoicePlaying())this.musBus().gain.setTargetAtTime(MU.base*(1+.33*Math.min(1,MU.boost)),c.currentTime,.5);};
// "+ MP3": vários arquivos de uma vez; cada novo lote entra no fim da lista
S.loadUserMp3=function(files){files=[...(files&&files.length!=null?files:[files])].filter(Boolean);if(!files.length)return;
 for(const f of files){MINE.push({src:URL.createObjectURL(f),title:(f.name||'MP3').replace(/\.[^.]+$/,''),gain:.8,user:1});}
 const b=document.getElementById('tMp3');if(b)b.querySelector('small').textContent=MINE.length+' MP3';
 this.unlock();this.setMusicMode(MODES[MU.mode]&&MODES[MU.mode].user?MU.mode:3);};
try{const inp=document.querySelector('body > input[type=file]');if(inp){inp.multiple=true;inp.onchange=()=>{S.loadUserMp3(inp.files);inp.value='';};}
 const tog=document.getElementById('tog'),mp=document.getElementById('tMp3');if(tog){const b=document.createElement('button');b.className='mt rv';b.id='tNext';
  b.innerHTML='<span class="mi">'+(ICONS.next||'<svg viewBox="0 0 24 24" class="ic"><path fill="currentColor" d="M5 5l9 7-9 7zM15 5h3v14h-3z"/></svg>')+'</span><small>PRÓXIMA</small>';b.style.display='none';
  b.onclick=()=>{S.unlock();next();};tog.insertBefore(b,(mp||document.getElementById('tMus')).nextSibling);}
 const st=document.createElement('style');st.textContent='body.hideDock #tNext{display:none!important}';document.head.appendChild(st);}catch(e){PL.err.push(String(e));}
// Música liga sozinha no primeiro toque ou clique na tela (o navegador só deixa tocar som depois de um), a não ser que tenha sido desligada.
// ?music=0 desliga; ?music=1 sequência; ?music=2 aleatório; links antigos com ?music=3, 4 ou 5 caem na sequência.
{const q=P.get('music');let saved=null;try{saved=localStorage.getItem('g3d_music');}catch(e){}
 let m=q!=null?parseInt(q,10):(saved!=null?parseInt(saved,10):1);if(!(m>=0))m=1;if(m>=3&&q!=null)m=1;if(m>=3&&!MINE.length)m=1;
 MU.mode=0;PL.want=m;
 const go=e=>{if(PL.started)return;const t=e&&e.target;if(t&&t.closest&&t.closest('#tMus,#tMp3,#tNext,#tSnd'))return;PL.started=1;if(PL.want>0){S.unlock();S.setMusicMode(PL.want);}};
 if(m>0)['pointerdown','touchend','keydown','click'].forEach(ev=>addEventListener(ev,go,{capture:true}));else PL.started=1;
 ['tMus','tMp3'].forEach(id=>{const b=document.getElementById(id);if(b)b.addEventListener('click',()=>{PL.started=1;});});}
// a track the browser refused to start (no tap yet, or a phone that blocked it) gets another try on the next tap
['pointerdown','touchend','keydown'].forEach(ev=>addEventListener(ev,()=>{if(MU.mode&&A&&A.paused&&MU.pending){MU.pending=false;S.unlock();const pr=A.play();if(pr&&pr.catch)pr.catch(()=>{MU.pending=true;});}},{passive:true}));
if(typeof updToggles==='function')updToggles();
})();
