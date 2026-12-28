'use strict';
// ===== textures.js: procedural Canvas PBR textures (albedo map + bumpMap + roughnessMap) =====
// Everything is drawn at load time (no image files) so the game stays 100% standalone.
const TexGen=(function(){
 let seed=20261123;
 const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
 const R=(a,b)=>a+rnd()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1)), PK=a=>a[Math.floor(rnd()*a.length)];
 const api={aniso:8,cache:{}};
 function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
 function layers(w,h,base,hb,rb){const C=cv(w,h),H=cv(w,h),G=cv(w,h),c=C.getContext('2d'),hh=H.getContext('2d'),r=G.getContext('2d');
  c.fillStyle=base;c.fillRect(0,0,w,h);hh.fillStyle=hb||'#808080';hh.fillRect(0,0,w,h);r.fillStyle=rb||'#e6e6e6';r.fillRect(0,0,w,h);return {C,H,G,c,h:hh,r,w,hgt:h};}
 function grain(ctx,w,h,amt,tint){const d=ctx.getImageData(0,0,w,h),a=d.data;for(let i=0;i<a.length;i+=4){const n=(rnd()-.5)*amt;a[i]+=n;a[i+1]+=n*(tint?.92:1);a[i+2]+=n*(tint?.82:1);}ctx.putImageData(d,0,0);}
 function blob(ctx,x,y,r,col,col2){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col2||'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
 function rgba(hex,a){const n=parseInt(hex.slice(1),16);return 'rgba('+(n>>16)+','+((n>>8)&255)+','+(n&255)+','+a+')';}
 function irregular(ctx,x,y,r,jit,n){ctx.beginPath();n=n||14;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,rr=r*(1+R(-jit,jit));const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr*R(.7,1);i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();}
 function tex(canvas,srgb,mirror){const t=new THREE.CanvasTexture(canvas);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=mirror?THREE.MirroredRepeatWrapping:THREE.RepeatWrapping;t.anisotropy=api.aniso;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t;}
 function pack(L,mirror){return {map:tex(L.C,true,mirror),bumpMap:tex(L.H,false,mirror),roughnessMap:tex(L.G,false,mirror)};}
 function once(k,f){return api.cache[k]||(api.cache[k]=f());}

 // ---------- MUD BATTLEFIELD GROUND ----------
 api.mud=()=>once('mud',()=>{const S=512,L=layers(S,S,'#5b4631','#7a7a7a','#dcdcdc'),{c,h,r}=L;
  for(let i=0;i<90;i++){const x=R(0,S),y=R(0,S),rad=R(50,190);blob(c,x,y,rad,rgba(PK(['#6b543a','#4a3826','#77603f','#3f3022','#5e5a3a']),R(.3,.6)));blob(h,x,y,rad,rgba(rnd()<.5?'#a0a0a0':'#5a5a5a',R(.2,.45)));}
  // dry crusty dirt patches
  for(let i=0;i<40;i++){const x=R(0,S),y=R(0,S),rad=R(30,90);c.fillStyle=rgba('#8a7350',R(.15,.3));irregular(c,x,y,rad,.35,18);h.fillStyle='rgba(170,170,170,.35)';irregular(h,x,y,rad,.35,18);r.fillStyle='rgba(255,255,255,.4)';irregular(r,x,y,rad,.35,18);
   for(let k=0;k<6;k++){c.strokeStyle='rgba(40,28,18,.35)';c.lineWidth=1;c.beginPath();let px=x+R(-rad,rad)*.6,py=y+R(-rad,rad)*.6;c.moveTo(px,py);for(let s=0;s<5;s++){px+=R(-14,14);py+=R(-14,14);c.lineTo(px,py);}c.stroke();}}
  // tire / tank tracks
  for(let k=0;k<3;k++){const p0=[R(-100,S*.3),R(0,S)],p1=[R(S*.2,S*.8),R(0,S)],p2=[R(S*.5,S+100),R(0,S)];const gap=R(60,90),bw=R(22,30);
   for(let t=0;t<=1;t+=.0025){const u=1-t,x=u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0],y=u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1];
    const dx=2*u*(p1[0]-p0[0])+2*t*(p2[0]-p1[0]),dy=2*u*(p1[1]-p0[1])+2*t*(p2[1]-p1[1]),l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
    for(const s of [-1,1]){const cx=x+nx*gap*s/2,cy=y+ny*gap*s/2;c.fillStyle='rgba(38,28,19,.10)';c.beginPath();c.arc(cx,cy,bw/2,0,7);c.fill();h.fillStyle='rgba(40,40,40,.10)';h.beginPath();h.arc(cx,cy,bw/2,0,7);h.fill();r.fillStyle='rgba(120,120,120,.06)';r.beginPath();r.arc(cx,cy,bw/2,0,7);r.fill();
     if(Math.round(t*400)%3===0){c.strokeStyle='rgba(30,22,14,.35)';c.lineWidth=3;c.beginPath();c.moveTo(cx-nx*bw/2,cy-ny*bw/2);c.lineTo(cx+nx*bw/2,cy+ny*bw/2);c.stroke();h.strokeStyle='rgba(170,170,170,.5)';h.lineWidth=3;h.beginPath();h.moveTo(cx-nx*bw/2,cy-ny*bw/2);h.lineTo(cx+nx*bw/2,cy+ny*bw/2);h.stroke();}}}}
  // shell scorch spots
  for(let i=0;i<10;i++){const x=R(0,S),y=R(0,S),rad=R(25,60);blob(c,x,y,rad,'rgba(20,15,10,.75)','rgba(40,30,20,0)');blob(h,x,y,rad*.7,'rgba(30,30,30,.6)');for(let k=0;k<14;k++){const a=R(0,7),l=R(rad,rad*1.8);c.strokeStyle='rgba(25,18,12,.35)';c.lineWidth=R(2,5);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();}}
  // wet puddles (low roughness so they catch the sky/sun)
  for(let i=0;i<9;i++){const x=R(60,S-60),y=R(60,S-60),rad=R(18,48);for(let k=0;k<3;k++){const ox=x+R(-rad,rad)*.6,oy=y+R(-rad,rad)*.4,rr=rad*R(.5,1);
   c.fillStyle='rgba(36,30,26,.85)';irregular(c,ox,oy,rr,.25,16);h.fillStyle='#3c3c3c';irregular(h,ox,oy,rr,.25,16);r.fillStyle='#181818';irregular(r,ox,oy,rr*.92,.25,16);}
   r.fillStyle='rgba(60,60,60,.5)';irregular(r,x,y,rad*1.35,.3,16);}
  // pebbles
  for(let i=0;i<450;i++){const x=R(0,S),y=R(0,S),s=R(1.2,4.5),g=RI(70,140);c.fillStyle='rgb('+g+','+(g-8)+','+(g-20)+')';c.beginPath();c.ellipse(x,y,s,s*R(.6,1),R(0,3),0,7);c.fill();c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.arc(x-s*.3,y-s*.3,s*.4,0,7);c.fill();h.fillStyle='#d0d0d0';h.beginPath();h.arc(x,y,s,0,7);h.fill();}
  // grass tufts in clumps
  for(let k=0;k<30;k++){const cx=R(0,S),cy=R(0,S),n=RI(5,16);for(let i=0;i<n;i++){const x=cx+R(-40,40),y=cy+R(-30,30);for(let b=0;b<7;b++){const a=-Math.PI/2+R(-.9,.9),l=R(6,16);c.strokeStyle=PK(['#5d6b2c','#7a8534','#4a5626','#8c8a45','#6b6a32']);c.lineWidth=R(1,2.2);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*l*.5+R(-3,3),y+Math.sin(a)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();h.strokeStyle='#c8c8c8';h.lineWidth=1.5;h.beginPath();h.moveTo(x,y);h.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);h.stroke();}}}
  grain(c,S,S,22,true);grain(h,S,S,50);grain(r,S,S,20);return pack(L,true);});

 // ---------- OUTER FIELD (grass + mud) ----------
 api.field=()=>once('field',()=>{const S=256,L=layers(S,S,'#4e5630','#808080','#f0f0f0'),{c,h}=L;
  for(let i=0;i<50;i++)blob(c,R(0,S),R(0,S),R(30,110),rgba(PK(['#5d4a32','#3f4a26','#6a6e3a','#544630']),R(.3,.6)));
  for(let i=0;i<1400;i++){const x=R(0,S),y=R(0,S),a=-Math.PI/2+R(-.7,.7),l=R(3,9);c.strokeStyle=PK(['#5f6b30','#76803a','#3e4a22','#8a8a48','#4c5a2a']);c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();h.strokeStyle='rgba(220,220,220,.5)';h.beginPath();h.moveTo(x,y);h.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);h.stroke();}
  grain(c,S,S,16,true);grain(h,S,S,40);return pack(L,true);});

 // ---------- WOVEN BURLAP (sandbags) ----------
 api.burlap=()=>once('burlap',()=>{const S=128,L=layers(S,S,'#b39a6c','#808080','#f4f4f4'),{c,h}=L,cs=4;
  for(let y=0;y<S;y+=cs)for(let x=0;x<S;x+=cs){const hor=((x/cs)+(y/cs))%2===0,v=R(-14,14);
   const g=c.createLinearGradient(x,y,hor?x:x+cs,hor?y+cs:y);g.addColorStop(0,'rgba(255,240,210,'+(.18+v/200)+')');g.addColorStop(.5,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(40,25,10,'+(.28+v/150)+')');c.fillStyle=g;c.fillRect(x,y,cs,cs);
   const g2=h.createLinearGradient(x,y,hor?x:x+cs,hor?y+cs:y);g2.addColorStop(0,'#5a5a5a');g2.addColorStop(.5,'#c8c8c8');g2.addColorStop(1,'#5a5a5a');h.fillStyle=g2;h.fillRect(x,y,cs,cs);}
  for(let i=0;i<14;i++)blob(c,R(0,S),R(0,S),R(15,55),rgba(PK(['#5a4128','#3a2a1a','#7a6a48']),R(.2,.45)));
  for(const sx of [10,S-10]){c.strokeStyle='#4a3a24';c.lineWidth=2.5;c.setLineDash([6,5]);c.beginPath();c.moveTo(sx,0);c.lineTo(sx,S);c.stroke();h.strokeStyle='#e0e0e0';h.lineWidth=3;h.setLineDash([6,5]);h.beginPath();h.moveTo(sx,0);h.lineTo(sx,S);h.stroke();c.setLineDash([]);h.setLineDash([]);c.fillStyle='rgba(30,20,10,.25)';c.fillRect(sx-5,0,1.5,S);}
  for(let i=0;i<300;i++){c.strokeStyle='rgba(235,215,170,.35)';c.lineWidth=.7;const x=R(0,S),y=R(0,S);c.beginPath();c.moveTo(x,y);c.lineTo(x+R(-6,6),y+R(-6,6));c.stroke();}
  grain(c,S,S,26,true);grain(h,S,S,30);return pack(L);});

 // ---------- WEATHERED TIMBER PLANKS ----------
 api.planks=()=>once('planks',()=>{const S=512,L=layers(S,S,'#6d5036','#808080','#e8e8e8'),{c,h,r}=L,n=6,pw=S/n;
  for(let i=0;i<n;i++){const x0=i*pw,base=PK(['#7a5a3c','#6a4c32','#86664a','#5c432d','#72583e']);c.fillStyle=base;c.fillRect(x0,0,pw,S);
   const off=R(0,100);for(let k=0;k<34;k++){const gx=x0+R(4,pw-4),amp=R(1,5),fr=R(.01,.03);c.strokeStyle='rgba('+(rnd()<.5?'40,26,14,':'170,140,100,')+R(.15,.4)+')';c.lineWidth=R(.6,2);c.beginPath();for(let y=0;y<=S;y+=8){const x=gx+Math.sin(y*fr+off+k)*amp;y?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
    h.strokeStyle='rgba(90,90,90,.5)';h.lineWidth=1;h.beginPath();for(let y=0;y<=S;y+=8){const x=gx+Math.sin(y*fr+off+k)*amp;y?h.lineTo(x,y):h.moveTo(x,y);}h.stroke();}
   if(rnd()<.8){const kx=x0+R(14,pw-14),ky=R(60,S-60);for(let q=6;q>0;q--){c.strokeStyle='rgba(45,28,14,'+(.12*q)+')';c.lineWidth=1.2;c.beginPath();c.ellipse(kx,ky,q*2.6,q*5.5,0,0,7);c.stroke();}c.fillStyle='#2e1d10';c.beginPath();c.ellipse(kx,ky,3,6,0,0,7);c.fill();h.fillStyle='#606060';h.beginPath();h.ellipse(kx,ky,6,11,0,0,7);h.fill();}
   const wg=c.createLinearGradient(x0,0,x0+pw,0);wg.addColorStop(0,'rgba(200,180,150,.18)');wg.addColorStop(.15,'rgba(0,0,0,0)');wg.addColorStop(.85,'rgba(0,0,0,0)');wg.addColorStop(1,'rgba(20,10,5,.3)');c.fillStyle=wg;c.fillRect(x0,0,pw,S);
   c.fillStyle='#1c120a';c.fillRect(x0,0,3,S);h.fillStyle='#101010';h.fillRect(x0,0,4,S);
   for(const ny of [22,S-22])for(const nx of [x0+pw*.3,x0+pw*.7]){c.fillStyle='rgba(120,60,20,.35)';c.fillRect(nx-2,ny,4,R(10,40));c.fillStyle='#3a3a3c';c.beginPath();c.arc(nx,ny,4.5,0,7);c.fill();c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.arc(nx-1.3,ny-1.3,1.6,0,7);c.fill();h.fillStyle='#f0f0f0';h.beginPath();h.arc(nx,ny,5,0,7);h.fill();r.fillStyle='#707070';r.beginPath();r.arc(nx,ny,5,0,7);r.fill();}}
  for(let i=0;i<10;i++)blob(c,R(0,S),R(0,S),R(30,90),rgba(PK(['#2a2a20','#4a3a26','#8a8a7a']),R(.1,.25)));
  grain(c,S,S,18,true);grain(h,S,S,24);return pack(L);});

 // ---------- RED BRICK ----------
 api.brick=()=>once('brick',()=>{const S=512,L=layers(S,S,'#8a8174','#3c3c3c','#f4f4f4'),{c,h,r}=L,bw=128,bh=64,m=7;
  for(let row=0;row<S/bh;row++)for(let col=-1;col<S/bw+1;col++){const x=col*bw+(row%2?bw/2:0)+m/2,y=row*bh+m/2,w=bw-m,hh=bh-m;
   c.fillStyle=PK(['#8e3b2c','#a2452f','#7c3426','#b0553a','#963f2e','#6e2e22']);c.fillRect(x,y,w,hh);
   for(let k=0;k<5;k++)blob(c,x+R(0,w),y+R(0,hh),R(8,26),rgba(PK(['#c0704e','#5a2418','#3a2a22']),R(.2,.4)));
   for(let k=0;k<40;k++){c.fillStyle='rgba(0,0,0,'+R(.1,.3)+')';c.fillRect(x+R(0,w),y+R(0,hh),R(1,3),R(1,3));}
   const g=c.createLinearGradient(0,y,0,y+hh);g.addColorStop(0,'rgba(255,200,170,.15)');g.addColorStop(1,'rgba(0,0,0,.22)');c.fillStyle=g;c.fillRect(x,y,w,hh);
   h.fillStyle='#c4c4c4';h.fillRect(x,y,w,hh);h.fillStyle='#e0e0e0';h.fillRect(x+3,y+3,w-6,hh-6);r.fillStyle='#d2d2d2';r.fillRect(x,y,w,hh);
   if(rnd()<.35){const cx=rnd()<.5?x:x+w,cy=rnd()<.5?y:y+hh,s=R(8,18);c.fillStyle='#857c70';c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+(cx===x?s:-s),cy);c.lineTo(cx,cy+(cy===y?s:-s));c.fill();h.fillStyle='#505050';h.beginPath();h.moveTo(cx,cy);h.lineTo(cx+(cx===x?s:-s),cy);h.lineTo(cx,cy+(cy===y?s:-s));h.fill();}}
  for(let i=0;i<8;i++)blob(c,R(0,S),R(0,S),R(40,120),'rgba(20,14,10,'+R(.15,.35)+')');
  grain(c,S,S,20,true);grain(h,S,S,30);return pack(L);});

 // ---------- CRACKED CONCRETE ----------
 api.concrete=()=>once('concrete',()=>{const S=512,L=layers(S,S,'#9b9990','#9a9a9a','#e4e4e4'),{c,h,r}=L;
  for(let i=0;i<60;i++)blob(c,R(0,S),R(0,S),R(30,120),rgba(PK(['#b2b0a6','#85837a','#a8a296','#77756e']),R(.2,.45)));
  for(let i=0;i<2500;i++){const x=R(0,S),y=R(0,S),s=R(.6,2.4);c.fillStyle=rnd()<.5?'rgba(60,58,52,.5)':'rgba(220,218,210,.45)';c.fillRect(x,y,s,s);h.fillStyle=rnd()<.6?'#5a5a5a':'#d0d0d0';h.fillRect(x,y,s,s);}
  for(const y of [S/3,2*S/3]){c.fillStyle='rgba(50,48,44,.35)';c.fillRect(0,y,S,2);h.fillStyle='#4a4a4a';h.fillRect(0,y-1,S,3);}
  for(let gy=S/6;gy<S;gy+=S/3)for(let gx=S/8;gx<S;gx+=S/4){c.fillStyle='#4a4842';c.beginPath();c.arc(gx,gy,4.5,0,7);c.fill();h.fillStyle='#202020';h.beginPath();h.arc(gx,gy,5,0,7);h.fill();}
  for(let k=0;k<7;k++){let x=R(0,S),y=R(0,S),a=R(0,7);c.strokeStyle='rgba(30,28,25,.85)';h.strokeStyle='#101010';for(let s=0;s<26;s++){const nx=x+Math.cos(a)*R(6,16),ny=y+Math.sin(a)*R(6,16);c.lineWidth=R(.8,2.2);h.lineWidth=2.5;c.beginPath();c.moveTo(x,y);c.lineTo(nx,ny);c.stroke();h.beginPath();h.moveTo(x,y);h.lineTo(nx,ny);h.stroke();x=nx;y=ny;a+=R(-.6,.6);
    if(rnd()<.12){let bx=x,by=y,ba=a+R(-1.4,1.4);for(let q=0;q<6;q++){const qx=bx+Math.cos(ba)*R(4,10),qy=by+Math.sin(ba)*R(4,10);c.lineWidth=.8;c.beginPath();c.moveTo(bx,by);c.lineTo(qx,qy);c.stroke();bx=qx;by=qy;}}}}
  for(let i=0;i<10;i++){const x=R(0,S),w=R(8,30),g=c.createLinearGradient(0,0,0,S);g.addColorStop(0,'rgba(40,36,30,.3)');g.addColorStop(1,'rgba(40,36,30,0)');c.fillStyle=g;c.fillRect(x,R(0,S*.5),w,R(S*.3,S));r.fillStyle='rgba(150,150,150,.3)';r.fillRect(x,0,w,S);}
  grain(c,S,S,18);grain(h,S,S,40);return pack(L);});

 // ---------- RIVETED MILITARY STEEL ----------
 api.steel=()=>once('steel',()=>{const S=512,L=layers(S,S,'#3e444a','#808080','#8c8c8c'),{c,h,r}=L;
  for(let i=0;i<30;i++)blob(c,R(0,S),R(0,S),R(40,140),rgba(PK(['#4c535a','#323840','#4a4a44']),R(.3,.5)));
  for(let i=0;i<260;i++){const x=R(0,S),y=R(0,S),a=R(0,7),l=R(6,40);c.strokeStyle='rgba(190,200,210,'+R(.08,.25)+')';c.lineWidth=R(.5,1.2);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();r.strokeStyle='rgba(60,60,60,.5)';r.beginPath();r.moveTo(x,y);r.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);r.stroke();}
  for(let i=0;i<16;i++){const x=R(0,S),y=R(0,S),rad=R(10,45);c.fillStyle=rgba(PK(['#7a3e1c','#8e4f22','#5e3018','#a0602a']),R(.35,.7));irregular(c,x,y,rad,.5,16);r.fillStyle='rgba(250,250,250,.9)';irregular(r,x,y,rad,.5,16);h.fillStyle='rgba(150,150,150,.5)';irregular(h,x,y,rad,.5,16);const g=c.createLinearGradient(0,y,0,y+R(40,120));g.addColorStop(0,'rgba(120,60,25,.45)');g.addColorStop(1,'rgba(120,60,25,0)');c.fillStyle=g;c.fillRect(x-rad*.3,y,rad*.6,120);}
  for(const p of [0,256]){c.fillStyle='rgba(10,12,14,.9)';c.fillRect(p,0,3,S);c.fillRect(0,p,S,3);c.fillStyle='rgba(200,210,220,.25)';c.fillRect(p+3,0,1.5,S);c.fillRect(0,p+3,S,1.5);h.fillStyle='#202020';h.fillRect(p-1,0,5,S);h.fillRect(0,p-1,S,5);}
  for(const p of [16,240,272,496])for(let q=16;q<S;q+=32)for(const [x,y] of [[p,q],[q,p]]){const g=c.createRadialGradient(x-1.5,y-1.5,0,x,y,6.5);g.addColorStop(0,'#a8b0b8');g.addColorStop(.6,'#4e555c');g.addColorStop(1,'#1c2024');c.fillStyle=g;c.beginPath();c.arc(x,y,6,0,7);c.fill();
   const g2=h.createRadialGradient(x,y,0,x,y,6.5);g2.addColorStop(0,'#ffffff');g2.addColorStop(1,'#808080');h.fillStyle=g2;h.beginPath();h.arc(x,y,6.5,0,7);h.fill();r.fillStyle='#5a5a5a';r.beginPath();r.arc(x,y,6,0,7);r.fill();}
  grain(c,S,S,14);grain(h,S,S,20);grain(r,S,S,30);return pack(L);});

 // ---------- WOODLAND CAMO FABRIC ----------
 api.camo=()=>once('camo',()=>{const S=512,L=layers(S,S,'#5d6b3e','#808080','#f8f8f8'),{c,h}=L;
  for(const col of ['#7e8a54','#3d4b2a','#8a7a52','#2a2f1f'])for(let i=0;i<24;i++){c.fillStyle=col;const x=R(0,S),y=R(0,S),rr=R(18,52);irregular(c,x,y,rr,.45,12);if(x<rr+50)irregular(c,x+S,y,rr,.45,12);if(y<rr+50)irregular(c,x,y+S,rr,.45,12);if(x>S-rr-50)irregular(c,x-S,y,rr,.45,12);if(y>S-rr-50)irregular(c,x,y-S,rr,.45,12);}
  for(let y=0;y<S;y+=3){c.fillStyle='rgba(0,0,0,.06)';c.fillRect(0,y,S,1);h.fillStyle='#606060';h.fillRect(0,y,S,1);}
  for(let x=0;x<S;x+=3){c.fillStyle='rgba(255,255,255,.035)';c.fillRect(x,0,1,S);h.fillStyle='rgba(180,180,180,.5)';h.fillRect(x,0,1,S);}
  grain(c,S,S,18,true);return pack(L);});

 // ---------- CORRUGATED IRON ----------
 api.corrugated=()=>once('corr',()=>{const S=512,L=layers(S,S,'#6a6e70','#808080','#9a9a9a'),{c,h,r}=L,per=32;
  for(let x=0;x<S;x++){const k=Math.cos(x/per*Math.PI*2);c.fillStyle='rgba('+(k>0?'230,235,240,':'10,12,14,')+Math.abs(k)*.28+')';c.fillRect(x,0,1,S);const v=Math.round(128+k*110);h.fillStyle='rgb('+v+','+v+','+v+')';h.fillRect(x,0,1,S);}
  for(let i=0;i<22;i++){const x=R(0,S),y=R(0,S),rad=R(14,60);c.fillStyle=rgba(PK(['#7a3e1c','#8e4f22','#a0602a','#5e3018']),R(.4,.75));irregular(c,x,y,rad,.55,16);r.fillStyle='#f6f6f6';irregular(r,x,y,rad,.55,16);const g=c.createLinearGradient(0,y,0,y+150);g.addColorStop(0,'rgba(130,64,26,.5)');g.addColorStop(1,'rgba(130,64,26,0)');c.fillStyle=g;c.fillRect(x-6,y,12,150);}
  for(const y of [14,S-14])for(let x=per/2;x<S;x+=per){c.fillStyle='#2a2a2a';c.beginPath();c.arc(x,y,3.5,0,7);c.fill();h.fillStyle='#fff';h.beginPath();h.arc(x,y,4,0,7);h.fill();}
  grain(c,S,S,16);grain(r,S,S,30);return pack(L);});

 // ---------- TREE BARK / PINE NEEDLES / LEAVES ----------
 api.bark=()=>once('bark',()=>{const S=256,L=layers(S,S,'#4a3626','#808080','#f8f8f8'),{c,h}=L;
  for(let i=0;i<70;i++){const x=R(0,S);c.strokeStyle='rgba(20,12,6,'+R(.3,.7)+')';c.lineWidth=R(1,4);h.strokeStyle='#202020';h.lineWidth=3;c.beginPath();h.beginPath();let y=R(-20,S),px=x;c.moveTo(px,y);h.moveTo(px,y);for(let s=0;s<6;s++){px+=R(-4,4);y+=R(10,30);c.lineTo(px,y);h.lineTo(px,y);}c.stroke();h.stroke();}
  for(let i=0;i<40;i++)blob(c,R(0,S),R(0,S),R(8,30),rgba(PK(['#6a5440','#2e2016','#5a6a3a']),R(.2,.4)));grain(c,S,S,24,true);grain(h,S,S,50);return pack(L);});
 api.needles=()=>once('needles',()=>{const S=256,L=layers(S,S,'#2d4a2a','#606060','#f0f0f0'),{c,h}=L;
  for(let i=0;i<2600;i++){const x=R(0,S),y=R(0,S),a=Math.PI/2+R(-.8,.8),l=R(5,13);c.strokeStyle=PK(['#3f6a36','#22391f','#557a40','#1b2c18','#4a6e3a','#6b8a48']);c.lineWidth=R(.8,1.8);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();h.strokeStyle=rnd()<.5?'#c0c0c0':'#404040';h.beginPath();h.moveTo(x,y);h.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);h.stroke();}
  return pack(L);});
 api.leaves=()=>once('leaves',()=>{const S=256,L=layers(S,S,'#34522c','#606060','#f0f0f0'),{c,h}=L;
  for(let i=0;i<900;i++){const x=R(0,S),y=R(0,S),a=R(0,7),l=R(4,9);c.fillStyle=PK(['#48703a','#2c4a26','#5f8a44','#3a5e30','#7a9a4a','#25401f']);c.beginPath();c.ellipse(x,y,l,l*.45,a,0,7);c.fill();h.fillStyle=rnd()<.5?'#d0d0d0':'#505050';h.beginPath();h.ellipse(x,y,l,l*.45,a,0,7);h.fill();}
  return pack(L);});

 // ---------- STENCILED AMMO CRATE ----------
 api.crate=(label,col)=>once('crate'+label,()=>{const S=256,base=api.planks(),L=layers(S,S,'#6b5a3a','#808080','#e8e8e8'),{c,h}=L;
  c.drawImage(base.map.image,0,0,S,S);h.drawImage(base.bumpMap.image,0,0,S,S);c.fillStyle='rgba(70,80,40,.55)';c.fillRect(0,0,S,S);
  c.fillStyle='#2b2a1e';c.fillRect(0,0,S,18);c.fillRect(0,S-18,S,18);c.fillRect(0,0,18,S);c.fillRect(S-18,0,18,S);
  c.font='900 44px Oswald, Impact, "Arial Narrow", sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col||'#e8d9a0';c.globalAlpha=.85;c.fillText(label,S/2,S/2-14);c.font='700 22px Oswald, Impact, sans-serif';c.fillText('7.62 × 39',S/2,S/2+28);c.globalAlpha=1;
  grain(c,S,S,12,true);return pack(L);});

 // ---------- FX / ALPHA TEXTURES ----------
 function alpha(w,hh,f){const C=cv(w,hh);f(C.getContext('2d'),w,hh);const t=new THREE.CanvasTexture(C);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=api.aniso;return t;}
 api.fx=()=>once('fx',()=>{const rad=(a,b)=>alpha(128,128,g=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,a);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(0,0,128,128);});
  return {soft:rad('rgba(255,255,255,1)','rgba(255,255,255,0)'),flash:rad('rgba(255,252,220,1)','rgba(255,140,30,0)'),
   smoke:alpha(128,128,g=>{for(let i=0;i<14;i++){const x=64+R(-22,22),y=64+R(-22,22),r=R(18,36),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,'+R(.25,.5)+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}}),
   cloud:alpha(256,160,g=>{for(let i=0;i<34;i++){const x=128+R(-90,90),y=92+R(-26,16)-Math.max(0,40-Math.abs(x-128)*.4)*.6,r=R(22,52),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,'+R(.35,.6)+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,256,160);}}),
   mist:alpha(256,256,g=>{for(let i=0;i<40;i++){const x=128+R(-80,80),y=128+R(-80,80),r=R(30,70),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,'+R(.08,.2)+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);}}),
   ring:alpha(128,128,g=>{g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=7;g.beginPath();g.arc(64,64,54,0,7);g.stroke();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=14;g.beginPath();g.arc(64,64,48,0,7);g.stroke();}),
   heart:alpha(64,64,g=>{g.fillStyle='#fff';g.beginPath();g.moveTo(32,56);g.bezierCurveTo(-8,30,12,0,32,18);g.bezierCurveTo(52,0,72,30,32,56);g.fill();}),
   plus:alpha(64,64,g=>{g.fillStyle='#fff';g.fillRect(24,6,16,52);g.fillRect(6,24,52,16);}),
   star:alpha(64,64,g=>{g.fillStyle='#fff';g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?11:30;g.lineTo(32+Math.cos(a)*rr,32+Math.sin(a)*rr);}g.fill();}),
   dollar:alpha(64,64,g=>{g.fillStyle='#fff';g.font='900 54px Oswald, Impact, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('$',32,35);}),
   spark:alpha(64,64,g=>{const gr=g.createLinearGradient(0,32,64,32);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,28,64,8);g.fillRect(28,0,8,64);}),
   scorch:alpha(256,256,g=>{for(let i=0;i<16;i++){const a=R(0,7),l=R(70,125);g.strokeStyle='rgba(15,10,6,'+R(.25,.55)+')';g.lineWidth=R(5,14);g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.cos(a)*l,128+Math.sin(a)*l);g.stroke();}
     const gr=g.createRadialGradient(128,128,0,128,128,112);gr.addColorStop(0,'rgba(34,24,14,.62)');gr.addColorStop(.45,'rgba(40,28,16,.5)');gr.addColorStop(.8,'rgba(46,32,18,.18)');gr.addColorStop(1,'rgba(46,32,18,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);
     for(let i=0;i<70;i++){const a=R(0,6.283),d=R(0,95),x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,r=R(3,13);g.fillStyle=Math.random()<.35?'rgba(120,96,70,'+R(.1,.25)+')':'rgba(18,12,8,'+R(.08,.22)+')';g.beginPath();g.arc(x,y,r,0,7);g.fill();}}),
   puddle:alpha(256,256,g=>{g.fillStyle='#fff';for(let k=0;k<4;k++){const x=128+R(-30,30),y=128+R(-20,20),r=R(55,80);g.beginPath();for(let i=0;i<=20;i++){const a=i/20*Math.PI*2,rr=r*(1+R(-.12,.12));g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.8);}g.fill();}}),
   net:alpha(256,256,g=>{g.strokeStyle='rgba(50,58,32,.95)';g.lineWidth=3;for(let i=-256;i<512;i+=22){g.beginPath();g.moveTo(i,0);g.lineTo(i+256,256);g.stroke();g.beginPath();g.moveTo(i,256);g.lineTo(i+256,0);g.stroke();}
     for(let i=0;i<120;i++){g.fillStyle=PK(['#4a5a2c','#6a7238','#3a4424','#7a6a40']);g.save();g.translate(R(0,256),R(0,256));g.rotate(R(0,7));g.fillRect(-7,-4,R(10,18),R(6,10));g.restore();}}),
   snow:alpha(128,128,g=>{for(let i=0;i<10;i++){const x=64+R(-30,30),y=64+R(-30,30),r=R(16,34),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(245,248,255,.9)');gr.addColorStop(1,'rgba(245,248,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}})};});

 // ---------- TEAM FLAGS / BANNERS ----------
 api.flag=(ti)=>once('flag'+ti,()=>alpha(256,160,(g,w,h)=>{
  const star=(cx,cy,r,col)=>{g.fillStyle=col;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.42:r;g.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}g.fill();};
  if(ti===0){g.fillStyle='#c8302a';g.fillRect(0,0,w,h);for(let i=0;i<5;i++){g.fillStyle=i%2?'#a82420':'#d63a32';g.fillRect(0,i*32,w,32);}star(80,80,52,'#ffffff');}
  if(ti===1){g.fillStyle='#1d3f99';g.fillRect(0,0,w,h);g.fillStyle='#f2c14e';g.fillRect(0,h-26,w,12);g.fillRect(0,14,w,12);for(let i=0;i<5;i++)star(40+i*44,80,16,'#f2c14e');}
  if(ti===2){g.fillStyle='#1f9a4b';g.fillRect(0,0,w,h);g.fillStyle='#f6d02f';g.beginPath();g.moveTo(128,14);g.lineTo(240,80);g.lineTo(128,146);g.lineTo(16,80);g.fill();g.fillStyle='#24418f';g.beginPath();g.arc(128,80,36,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.arc(128,108,48,-2.3,-.85);g.stroke();}
  if(ti===3){g.fillStyle='#5f6872';g.fillRect(0,0,w,h);g.fillStyle='#9aa4ae';g.fillRect(0,0,w,53);g.fillStyle='#3c434b';g.fillRect(0,107,w,53);star(128,80,30,'#c9d2da');}
  g.fillStyle='rgba(0,0,0,.12)';for(let i=0;i<6;i++)g.fillRect(i*48+R(0,20),0,R(6,14),h);
  for(let i=0;i<6;i++){g.fillStyle='rgba(30,20,10,.25)';g.beginPath();g.arc(R(0,w),R(0,h),R(6,20),0,7);g.fill();}
  g.globalCompositeOperation='destination-out';for(let i=0;i<5;i++){g.beginPath();g.arc(w-R(0,8),R(0,h),R(4,12),0,7);g.fill();}g.globalCompositeOperation='source-over';}));
 api.banner=(ti,text)=>once('banner'+ti,()=>alpha(512,96,(g,w,h)=>{const bg=['#b02a24','#1d3f99','#1f8a45','#4c545d','#d63384'][ti]||'#d63384',fg=['#ffffff','#f2c14e','#f6d02f','#e6ecf2','#fff0f7'][ti]||'#fff0f7';
  g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,h-10,w,10);g.fillStyle=fg;g.fillRect(0,6,w,4);g.fillRect(0,h-16,w,4);
  g.font='900 58px Oswald, Impact, "Arial Narrow", sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(0,0,0,.35)';g.fillText(text,w/2+3,h/2+3);g.fillStyle=fg;g.fillText(text,w/2,h/2);
  for(let i=0;i<30;i++){g.fillStyle='rgba(20,14,8,'+R(.05,.2)+')';g.beginPath();g.arc(R(0,w),R(0,h),R(2,12),0,7);g.fill();}}));

 // ---------- DISTANT WAR-ZONE HORIZON SILHOUETTES ----------
 api.horizon=(layer)=>once('hz'+layer,()=>{const C=cv(2048,256),g=C.getContext('2d'),W=2048,H=256;g.fillStyle='#fff';
  g.beginPath();g.moveTo(0,H);let y=layer?150:120;for(let x=0;x<=W;x+=16){y+=R(-7,7);y=Math.max(layer?110:70,Math.min(layer?190:170,y));g.lineTo(x,y+Math.sin(x/W*Math.PI*6)*14);}g.lineTo(W,H);g.fill();
  const N=layer?14:9;for(let i=0;i<N;i++){const x=R(0,W),base=layer?175:150;const k=rnd();
   if(k<.35){const tw=layer?16:12,th=layer?R(70,100):R(50,70);g.fillRect(x-1.5,base-th,3,th);g.fillRect(x+tw-1.5,base-th,3,th);g.fillRect(x-4,base-th-14,tw+8,14);g.beginPath();g.moveTo(x-6,base-th-14);g.lineTo(x+tw/2,base-th-28);g.lineTo(x+tw+6,base-th-14);g.fill();for(let q=0;q<4;q++){g.save();g.translate(x,base-th+q*th/4);g.rotate(.5);g.fillRect(0,0,tw*1.2,1.5);g.restore();}}
   else if(k<.75){let bx=x;const bw=R(40,90);for(let q=0;q<4;q++){const ww=bw/4,hh=R(30,layer?90:70);g.beginPath();g.moveTo(bx,base);g.lineTo(bx,base-hh);for(let s=0;s<4;s++)g.lineTo(bx+ww*(s+1)/4,base-hh+R(-10,8));g.lineTo(bx+ww,base);g.fill();bx+=ww;}
    g.globalCompositeOperation='destination-out';for(let q=0;q<6;q++)g.fillRect(x+R(4,bw-10),base-R(16,50),5,7);g.globalCompositeOperation='source-over';}
   else{g.beginPath();g.moveTo(x,base);for(let q=0;q<6;q++)g.lineTo(x+q*7,base-R(20,55)*(1-Math.abs(q-2.5)/4));g.lineTo(x+42,base);g.fill();}}
  const t=new THREE.CanvasTexture(C);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;return t;});
 return api;})();
