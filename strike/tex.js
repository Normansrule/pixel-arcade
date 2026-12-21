// STRIKE ZONE — procedural stylised surface library: clean bright tileable albedo + normal (from a height field) + roughness,
// all generated on canvases: chunky blocks, planks and panels with painted bevels.
import * as THREE from '../vendor/three.module.min.js';

let seed=1;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const cnv=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d',{willReadFrequently:true});return c;};
// periodic value noise (fbm) in [0,1]
function fbm(size,cells,oct=4,pers=.5){const out=new Float32Array(size*size);let amp=1,tot=0;
 for(let o=0;o<oct;o++){const n=cells<<o,L=new Float32Array(n*n);for(let i=0;i<n*n;i++)L[i]=R();const s=size/n;
  for(let y=0;y<size;y++){const fy=y/s,iy=Math.floor(fy),ty=fy-iy,sy=ty*ty*(3-2*ty),y0=(iy%n)*n,y1=((iy+1)%n)*n;for(let x=0;x<size;x++){const fx=x/s,ix=Math.floor(fx),tx=fx-ix,sx=tx*tx*(3-2*tx),x0=ix%n,x1=(ix+1)%n;
    const a=L[y0+x0],b=L[y0+x1],c=L[y1+x0],d=L[y1+x1];out[y*size+x]+=((a+(b-a)*sx)*(1-sy)+(c+(d-c)*sx)*sy)*amp;}}tot+=amp;amp*=pers;}
 for(let i=0;i<out.length;i++)out[i]/=tot;return out;}
function T(c,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;}
function normalFrom(hc,str){const w=hc.width,h=hc.height,d=hc.getContext('2d').getImageData(0,0,w,h).data,c=cnv(w,h),x=c.getContext('2d'),o=x.createImageData(w,h);const L=new Float32Array(w*h);for(let i=0;i<w*h;i++)L[i]=d[i*4]/255;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dx=(L[j*w+(i+1)%w]-L[j*w+(i-1+w)%w])*str,dy=(L[((j+1)%h)*w+i]-L[((j-1+h)%h)*w+i])*str,l=Math.hypot(dx,dy,1),k=(j*w+i)*4;o.data[k]=(-dx/l*.5+.5)*255;o.data[k+1]=(dy/l*.5+.5)*255;o.data[k+2]=(1/l*.5+.5)*255;o.data[k+3]=255;}
 x.putImageData(o,0,0);return c;}
// modulate colour/height/roughness canvases with fbm: f(n,px) -> [dc (colour mult), dh (height add), dr (rough add)]
function grain(cx,hx,rx,size,cells,oct,f){const n=fbm(size,cells,oct),cd=cx.getImageData(0,0,size,size),hd=hx.getImageData(0,0,size,size);const rs=rx?rx.canvas.width:0,rd=rx?rx.getImageData(0,0,rs,rs):null;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x,k=i*4;const[m,dh,dr]=f(n[i],x,y);cd.data[k]=Math.min(255,cd.data[k]*m);cd.data[k+1]=Math.min(255,cd.data[k+1]*m);cd.data[k+2]=Math.min(255,cd.data[k+2]*m);const hv=Math.max(0,Math.min(255,hd.data[k]+dh*255));hd.data[k]=hd.data[k+1]=hd.data[k+2]=hv;
  if(rd&&dr&&!(x&1)&&!(y&1)){const q=((y>>1)*rs+(x>>1))*4;const v=Math.max(0,Math.min(255,rd.data[q]+dr*255));rd.data[q]=rd.data[q+1]=rd.data[q+2]=v;}}
 cx.putImageData(cd,0,0);hx.putImageData(hd,0,0);if(rd)rx.putImageData(rd,0,0);}
function speck(x,w,h,n,a,sz=2,col){for(let i=0;i<n;i++){const v=R();x.fillStyle=col||(v<.5?`rgba(0,0,0,${a*R()})`:`rgba(255,255,255,${a*R()*.7})`);const s=.6+R()*sz;x.fillRect(R()*w,R()*h,s,s);}}
function blot(x,w,h,n,col,r0,r1){for(let i=0;i<n;i++){const r=r0+R()*(r1-r0),cx=R()*w,cy=R()*h;for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const g=x.createRadialGradient(cx+ox,cy+oy,0,cx+ox,cy+oy,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(cx+ox-r,cy+oy-r,r*2,r*2);}}}
function streaks(x,w,h,n,col,len=.5){for(let i=0;i<n;i++){const sx=R()*w,sy=R()*h*.4,ww=2+R()*7;const g=x.createLinearGradient(0,sy,0,sy+h*len*(.4+R()));g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(sx,sy,ww,h*len*(.4+R()));}}
const gs=v=>{v=Math.max(0,Math.min(255,v|0));return`rgb(${v},${v},${v})`;};

// make one material set. draw(cx,hx,rx,S): colour ctx, height ctx (grey, mid = 128), rough ctx (half res, pre-scaled)
function mat(size,o,draw){const c=cnv(size),h=cnv(size),r=cnv(size>>1);const cx=c.getContext('2d'),hx=h.getContext('2d'),rx=r.getContext('2d');
 cx.fillStyle=o.base||'#888';cx.fillRect(0,0,size,size);hx.fillStyle='#808080';hx.fillRect(0,0,size,size);rx.fillStyle=gs((o.rough??.85)*255);rx.fillRect(0,0,size>>1,size>>1);
 draw(cx,hx,rx,size);
 return{map:T(c),normalMap:T(normalFrom(h,o.ns??2.4),false),roughnessMap:T(r,false),scale:o.scale||2,rough:1,metal:o.metal||0,nsc:o.nsc||1,env:o.env??1,col:o.col};}
const rxs=(rx,f)=>{rx.save();rx.scale(.5,.5);f();rx.restore();};

// clean stylised surfaces: bright flat colours, chunky blocks / planks / panels with painted bevels, gentle tonal drift,
// low grime. Height maps give the blocks raised, rounded edges so the normal maps catch the sun.
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
// one raised block: albedo fill + painted bevel light/shade, height pillow
function block(cx,hx,a,b,w,h,col,bv=4,r=3){cx.fillStyle=col;rr(cx,a,b,w,h,r);cx.fill();
 cx.fillStyle='rgba(255,255,255,.2)';cx.fillRect(a+r,b,w-2*r,bv);cx.fillRect(a,b+r,bv*.7,h-2*r);cx.fillStyle='rgba(0,0,0,.16)';cx.fillRect(a+r,b+h-bv,w-2*r,bv);cx.fillRect(a+w-bv*.7,b+r,bv*.7,h-2*r);
 for(let k=0;k<4;k++){hx.fillStyle=gs(120+k*32);rr(hx,a+k*bv*.45,b+k*bv*.45,w-k*bv*.9,h-k*bv*.9,r);hx.fill();}}
function drift(cx,S,n=10,a=.07){blot(cx,S,S,n,`rgba(255,255,255,${a})`,S*.1,S*.4);blot(cx,S,S,n,`rgba(0,0,0,${a})`,S*.1,S*.4);}
function tint(hex,v){const c=new THREE.Color(hex);c.offsetHSL(0,0,v);return'#'+c.getHexString();}
function rows(cx,hx,S,nr,bw,col,mortar,o={}){cx.fillStyle=mortar;cx.fillRect(0,0,S,S);hx.fillStyle=gs(60);hx.fillRect(0,0,S,S);const bh=S/nr,g=o.g||4;
 for(let r=0;r<nr;r++){const off=(r%2)*bw/2*(o.stagger??1);for(let c=-1;c<S/bw+1;c++){const v=(R()-.5)*(o.var??.07);const x=c*bw+off;for(const ox of[0,-S,S]){if(x+ox>S||x+ox+bw<0)continue;block(cx,hx,x+ox+g/2,r*bh+g/2,bw-g,bh-g,tint(col,v),o.bv||4,o.r??3);}}}}
const GEN={
 asphalt:()=>mat(512,{base:'#7c7670',scale:8,rough:.88,ns:1.2},(cx,hx,rx,S)=>{drift(cx,S,14,.05);grain(cx,hx,rx,S,24,3,n=>[.96+n*.08,(n-.5)*.05,0]);
  cx.fillStyle='#ffd24a';cx.fillRect(S*.48,0,S*.04,S*.4);cx.fillRect(S*.48,S*.6,S*.04,S*.4);}),
 brick:()=>mat(512,{base:'#d86e58',scale:2.6,rough:.82,ns:2.2},(cx,hx,rx,S)=>{rows(cx,hx,S,8,128,'#d9735c','#f2dccb',{var:.06,bv:5});drift(cx,S,8,.05);}),
 concrete:()=>mat(512,{base:'#d4cec4',scale:4,rough:.85,ns:1.6},(cx,hx,rx,S)=>{rows(cx,hx,S,2,256,'#d6d0c6','#a8a298',{stagger:0,g:5,bv:7,r:6,var:.03});drift(cx,S,10,.04);
  for(const a of[S/4,S*3/4])for(const b of[S/4,S*3/4]){cx.fillStyle='rgba(120,114,104,.45)';cx.beginPath();cx.arc(a-S/8,b-S/8,4,0,7);cx.fill();}}),
 concrete2:()=>mat(512,{base:'#8e9ab0',scale:4,rough:.8,ns:1.6},(cx,hx,rx,S)=>{rows(cx,hx,S,4,256,'#93a0b6','#6c7790',{stagger:1,g:6,bv:6,r:5,var:.04});drift(cx,S,10,.04);}),
 metal:()=>mat(512,{base:'#44a8a8',scale:3,rough:.42,metal:.25,ns:2.4},(cx,hx,rx,S)=>{for(let i=0;i<S;i+=32){const g=cx.createLinearGradient(i,0,i+32,0);g.addColorStop(0,'#3a9494');g.addColorStop(.45,'#5cc4c2');g.addColorStop(1,'#3a9494');cx.fillStyle=g;cx.fillRect(i,0,32,S);
   const h=hx.createLinearGradient(i,0,i+32,0);h.addColorStop(0,'#404040');h.addColorStop(.5,'#d0d0d0');h.addColorStop(1,'#404040');hx.fillStyle=h;hx.fillRect(i,0,32,S);}
  cx.fillStyle='#2e7c7e';cx.fillRect(0,0,S,6);cx.fillRect(0,S/2,S,4);hx.fillStyle='#202020';hx.fillRect(0,0,S,6);hx.fillRect(0,S/2,S,4);drift(cx,S,8,.05);}),
 steel:()=>mat(256,{base:'#5a6478',scale:2,rough:.4,metal:.5,ns:1.2},(cx,hx,rx,S)=>{drift(cx,S,6,.06);cx.fillStyle='rgba(255,255,255,.12)';cx.fillRect(0,0,S,3);cx.fillStyle='rgba(0,0,0,.18)';cx.fillRect(0,S-3,S,3);}),
 plate:()=>mat(256,{base:'#a4aebc',scale:1.6,rough:.38,metal:.55,ns:3},(cx,hx,rx,S)=>{const st=32;for(let y=0;y<S;y+=st/2)for(let x=0;x<S;x+=st){const ox=((y/(st/2))%2)*st/2;const cxp=x+ox+st/2,cyp=y+st/4;const ang=((y/(st/2))%2)?.6:-.6;
   for(const[ctx,c]of[[cx,'rgba(255,255,255,.35)'],[hx,'#f0f0f0']]){ctx.save();ctx.translate(cxp%S,cyp);ctx.rotate(ang);ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,0,10,2.6,0,0,7);ctx.fill();ctx.restore();}}drift(cx,S,6,.05);}),
 crate:()=>mat(256,{base:'#f2a23c',scale:1,rough:.7,ns:2.4},(cx,hx,rx,S)=>{for(let i=0;i<S;i+=32){block(cx,hx,0,i+1,S,30,tint('#f0a040',(R()-.5)*.05),3,2);}
  const f=28;cx.fillStyle='#c86a24';hx.fillStyle='#f0f0f0';for(const[a,b,c,d]of[[0,0,S,f],[0,S-f,S,f],[0,0,f,S],[S-f,0,f,S]]){cx.fillRect(a,b,c,d);hx.fillRect(a,b,c,d);}
  cx.save();cx.translate(S/2,S/2);cx.rotate(Math.PI/4);cx.fillRect(-S*.68,-f/2,S*1.36,f);cx.restore();hx.save();hx.translate(S/2,S/2);hx.rotate(Math.PI/4);hx.fillRect(-S*.68,-f/2,S*1.36,f);hx.restore();
  cx.fillStyle='rgba(255,255,255,.25)';cx.fillRect(0,0,S,3);cx.fillRect(0,0,3,S);cx.fillStyle='rgba(0,0,0,.25)';cx.fillRect(0,S-3,S,3);cx.fillRect(S-3,0,3,S);}),
 container:()=>mat(512,{base:'#ffffff',scale:1,rough:.5,metal:.2,ns:2.4},(cx,hx,rx,S)=>{for(let i=0;i<S;i+=32){const g=cx.createLinearGradient(i,0,i+32,0);g.addColorStop(0,'#c8c8c8');g.addColorStop(.35,'#ffffff');g.addColorStop(.75,'#ececec');g.addColorStop(1,'#c0c0c0');cx.fillStyle=g;cx.fillRect(i,0,32,S);
   const h=hx.createLinearGradient(i,0,i+32,0);h.addColorStop(0,'#303030');h.addColorStop(.4,'#e8e8e8');h.addColorStop(.75,'#e8e8e8');h.addColorStop(1,'#303030');hx.fillStyle=h;hx.fillRect(i,0,32,S);}
  cx.fillStyle='rgba(60,60,60,.6)';hx.fillStyle='#f0f0f0';cx.fillRect(0,0,S,18);cx.fillRect(0,S-18,S,18);hx.fillRect(0,0,S,18);hx.fillRect(0,S-18,S,18);cx.fillStyle='rgba(255,255,255,.9)';cx.font='bold 36px monospace';cx.fillText('SZCU '+(1e5+R()*8e5|0),S*.1,S*.22);}),
 tile:()=>mat(512,{base:'#f2ece2',scale:3,rough:.35,ns:2},(cx,hx,rx,S)=>{rows(cx,hx,S,6,S/6,'#f1ebe0','#b8b0a2',{stagger:0,g:5,bv:4,r:4,var:.035});}),
 terracotta:()=>mat(512,{base:'#e48a5a',scale:2.4,rough:.7,ns:2.2},(cx,hx,rx,S)=>{rows(cx,hx,S,8,S/8,'#e88e5c','#f4dcc4',{stagger:0,g:4,bv:4,var:.08});}),
 wood:()=>mat(256,{base:'#c88a50',scale:1.6,rough:.6,ns:1.6},(cx,hx,rx,S)=>{rows(cx,hx,S,8,S,'#cc8c52','#7a4e2a',{stagger:0,g:3,bv:3,r:1,var:.09});grain(cx,hx,rx,S,4,3,(n,x,y)=>[.95+.06*Math.sin(y*.5+n*10),0,0]);}),
 deck:()=>mat(512,{base:'#c4844e',scale:2.4,rough:.65,ns:2},(cx,hx,rx,S)=>{const bw=S/8;for(let i=0;i<8;i++){let y=-R()*S*.3;while(y<S){const len=S*(.35+R()*.4);block(cx,hx,i*bw+3,y,bw-6,len-4,tint('#c88850',(R()-.5)*.1),4,3);y+=len;}}}),
 membrane:()=>mat(512,{base:'#6a7286',scale:5,rough:.85,ns:1.4},(cx,hx,rx,S)=>{drift(cx,S,10,.05);cx.fillStyle='#5a6176';hx.fillStyle='#d0d0d0';for(const y of[S/3,S*2/3]){cx.fillRect(0,y,S,8);hx.fillRect(0,y,S,8);}cx.fillStyle='rgba(255,255,255,.12)';for(const y of[S/3,S*2/3])cx.fillRect(0,y,S,2);}),
 fabric:()=>mat(256,{base:'#e8e8e8',scale:1,rough:.95,ns:1},(cx,hx,rx,S)=>{for(let y=0;y<S;y+=2){cx.fillStyle=y%4?'rgba(0,0,0,.04)':'rgba(255,255,255,.05)';cx.fillRect(0,y,S,1);}}),
 glass:()=>mat(128,{base:'#5fc0ff',scale:2,rough:.05,metal:.6,ns:.3,env:1.8},(cx,hx,rx,S)=>{const g=cx.createLinearGradient(0,0,S,S);g.addColorStop(0,'#8ad8ff');g.addColorStop(.5,'#4aa8f0');g.addColorStop(1,'#7ccaff');cx.fillStyle=g;cx.fillRect(0,0,S,S);cx.fillStyle='rgba(255,255,255,.35)';cx.fillRect(S*.1,0,S*.08,S);cx.fillRect(S*.24,0,S*.03,S);}),
 cobble:()=>mat(512,{base:'#b8a894',scale:3.2,rough:.8,ns:2.6},(cx,hx,rx,S)=>{rows(cx,hx,S,8,S/6,'#c0b09a','#8a7c6a',{g:6,bv:6,r:9,var:.1});}),
 cobble2:()=>mat(512,{base:'#ece0c8',scale:4,rough:.8,ns:2},(cx,hx,rx,S)=>{rows(cx,hx,S,4,S/3,'#eee2ca','#bfb096',{g:5,bv:6,r:5,var:.06});}),
 stone:()=>mat(512,{base:'#ead8b2',scale:4.5,rough:.85,ns:2.4},(cx,hx,rx,S)=>{rows(cx,hx,S,6,S/2.5,'#ecdab4','#c4ae88',{g:5,bv:6,r:4,var:.07});}),
 plaster:()=>mat(512,{base:'#f6ecda',scale:3,rough:.9,ns:1},(cx,hx,rx,S)=>{drift(cx,S,10,.035);grain(cx,hx,rx,S,16,3,n=>[.985+n*.03,(n-.5)*.06,0]);}),
 roof:()=>mat(256,{base:'#e2603e',scale:2,rough:.7,ns:3},(cx,hx,rx,S)=>{rows(cx,hx,S,8,S/8,'#e4643f','#a8402a',{g:3,bv:5,r:5,var:.08});}),
 painted:()=>mat(256,{base:'#3f9a86',scale:2,rough:.5,metal:.15,ns:1.2},(cx,hx,rx,S)=>{drift(cx,S,6,.05);cx.fillStyle='#ffc93a';for(let i=-24;i<S;i+=24){cx.save();cx.beginPath();cx.rect(0,S-20,S,20);cx.clip();cx.beginPath();cx.moveTo(i,S);cx.lineTo(i+12,S);cx.lineTo(i+32,S-20);cx.lineTo(i+20,S-20);cx.fill();cx.restore();}cx.fillStyle='rgba(255,255,255,.18)';cx.fillRect(0,0,S,4);}),
 hazard:()=>mat(128,{base:'#ffc93a',scale:1,rough:.55,ns:1},(cx,hx,rx,S)=>{cx.fillStyle='#22242a';for(let i=-S;i<S*2;i+=32){cx.beginPath();cx.moveTo(i,0);cx.lineTo(i+16,0);cx.lineTo(i+16+S,S);cx.lineTo(i+S,S);cx.fill();}}),
};
const CACHE={};
export function surf(key){if(!GEN[key])key='concrete';if(!CACHE[key]){seed=1+[...key].reduce((a,c)=>a*31+c.charCodeAt(0),7)%9973;CACHE[key]=GEN[key]();}return CACHE[key];}
export const SURF_KEYS=Object.keys(GEN);

/* ---------- small effect / UI textures ---------- */
const FXC={};
export function fxTex(k){if(FXC[k])return FXC[k];seed=99+k.length;let c;
 if(k==='hole'){c=cnv(64);const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,'rgba(5,5,5,1)');g.addColorStop(.16,'rgba(12,10,8,.95)');g.addColorStop(.3,'rgba(50,44,38,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);x.strokeStyle='rgba(20,16,12,.55)';for(let i=0;i<7;i++){const a=R()*6.28;x.beginPath();x.moveTo(32,32);x.lineTo(32+Math.cos(a)*(10+R()*14),32+Math.sin(a)*(10+R()*14));x.stroke();}}
 else if(k==='scorch'){c=cnv(128);const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,62);g.addColorStop(0,'rgba(8,6,5,.95)');g.addColorStop(.5,'rgba(18,14,12,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);}
 else if(k==='puff'){c=cnv(128);const x=c.getContext('2d');for(let i=0;i<26;i++){const r=14+R()*30,cx=64+(R()-.5)*50,cy=64+(R()-.5)*50,g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);}
  const m=x.getImageData(0,0,128,128);for(let j=0;j<128;j++)for(let i=0;i<128;i++){const d=Math.hypot(i-64,j-64)/64;m.data[(j*128+i)*4+3]*=Math.max(0,1-d*d);}x.putImageData(m,0,0);FXC[k]=new THREE.CanvasTexture(c);return FXC[k];}
 else if(k==='flash'){c=cnv(128);const x=c.getContext('2d');x.translate(64,64);for(let i=0;i<7;i++){x.rotate(Math.PI*2/7+R()*.3);const g=x.createLinearGradient(0,0,58,0);g.addColorStop(0,'rgba(255,240,200,1)');g.addColorStop(1,'rgba(255,140,40,0)');x.fillStyle=g;x.beginPath();x.moveTo(0,-7);x.lineTo(56+R()*6,0);x.lineTo(0,7);x.fill();}
  const g=x.createRadialGradient(0,0,0,0,0,30);g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(1,'rgba(255,180,80,0)');x.fillStyle=g;x.fillRect(-64,-64,128,128);}
 else if(k==='glow'){c=cnv(64);const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);}
 else if(k==='windows'){c=cnv(256,512);const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,256,512);for(let j=0;j<32;j++){const floorOn=R()<.75;for(let i=0;i<8;i++){const on=floorOn&&R()<.38;x.fillStyle='rgba(40,50,70,.35)';x.fillRect(i*32+5,j*16+4,22,9);if(!on)continue;const v=R();x.fillStyle=v<.75?`rgba(255,${210+R()*30|0},${150+R()*50|0},${.35+R()*.45})`:v<.93?`rgba(160,210,255,${.35+R()*.4})`:`rgba(255,120,200,${.45+R()*.3})`;x.fillRect(i*32+5,j*16+4,22,9);}}}
 else if(k==='helipad'){c=cnv(512);const x=c.getContext('2d');x.clearRect(0,0,512,512);x.strokeStyle='rgba(250,240,220,.9)';x.lineWidth=18;x.beginPath();x.arc(256,256,220,0,7);x.stroke();x.fillStyle='rgba(250,240,220,.92)';x.fillRect(150,120,50,272);x.fillRect(312,120,50,272);x.fillRect(150,230,212,50);
  const d=x.getImageData(0,0,512,512);for(let i=3;i<d.data.length;i+=4)if(R()<.3)d.data[i]*=.5+R()*.4;x.putImageData(d,0,0);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(k==='windows'){t.wrapS=t.wrapT=THREE.RepeatWrapping;}FXC[k]=t;return t;}
// neon / billboard sign texture with a word and a glow
export function signTex(word,col,w=1024,h=384){const c=cnv(w,h),x=c.getContext('2d');x.fillStyle='#05040a';x.fillRect(0,0,w,h);const css='#'+new THREE.Color(col).getHexString();x.strokeStyle=css;x.lineWidth=10;x.shadowColor=css;x.shadowBlur=30;x.strokeRect(24,24,w-48,h-48);
 x.font=`${h*.52|0}px Anton, Impact, sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.shadowBlur=40;x.fillText(word,w/2,h/2+8);x.shadowBlur=0;x.fillStyle=css;x.globalAlpha=.35;x.fillText(word,w/2,h/2+8);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
