// SWITCHUP — printed card faces drawn on canvases (coated stock, colour field, cream lozenge, corner indices, vector
// action symbols, a printed gold-foil back) and the 3D card: a thin rounded slab with separate front and back faces.
import * as THREE from '../vendor/three.module.min.js';
import {label} from './rules.js';
export const CW=.63,CH=.88,CT=.0055;
export const HEX={crimson:['#d3253a','#8e0f22'],amber:['#f2a71b','#b86a07'],jade:['#1f9e6a','#0d5c3d'],cobalt:['#1f63d6','#0c3285'],wild:['#1a1a22','#050508']};
const TW=384,TH=536,R=34;
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
function paper(x,w,h,amt=10){const id=x.getImageData(0,0,w,h),d=id.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*amt;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}x.putImageData(id,0,0);}
function lozenge(x,cx,cy,w,h){x.beginPath();x.moveTo(cx,cy-h);x.bezierCurveTo(cx+w*.62,cy-h*.62,cx+w,cy-h*.12,cx+w,cy);x.bezierCurveTo(cx+w,cy+h*.12,cx+w*.62,cy+h*.62,cx,cy+h);
 x.bezierCurveTo(cx-w*.62,cy+h*.62,cx-w,cy+h*.12,cx-w,cy);x.bezierCurveTo(cx-w,cy-h*.12,cx-w*.62,cy-h*.62,cx,cy-h);x.closePath();}
// vector symbols so every action reads at any size
function symbol(x,kind,s,col,line){x.save();x.lineCap='round';x.lineJoin='round';
 if(kind==='block'){x.lineWidth=s*.16;x.strokeStyle=col;x.beginPath();x.arc(0,0,s*.62,0,Math.PI*2);x.stroke();x.beginPath();x.moveTo(-s*.44,s*.44);x.lineTo(s*.44,-s*.44);x.stroke();}
 else if(kind==='turn'){x.lineWidth=s*.15;x.strokeStyle=col;x.fillStyle=col;for(const k of[0,1]){x.save();x.rotate(k*Math.PI);x.beginPath();x.arc(0,0,s*.52,Math.PI*1.08,Math.PI*1.82);x.stroke();
   const a=Math.PI*1.82,px=Math.cos(a)*s*.52,py=Math.sin(a)*s*.52;x.translate(px,py);x.rotate(a+Math.PI/2);x.beginPath();x.moveTo(s*.2,0);x.lineTo(-s*.1,-s*.2);x.lineTo(-s*.1,s*.2);x.closePath();x.fill();x.restore();}}
 else if(kind==='draw2'||kind==='wild4'){const n=kind==='draw2'?2:4,cw=s*.36,ch=s*.5;for(let k=0;k<n;k++){x.save();x.translate((k-(n-1)/2)*s*.2,(k-(n-1)/2)*-s*.1);x.rotate(-.18);
   rr(x,-cw/2,-ch/2,cw,ch,cw*.14);x.fillStyle=kind==='wild4'?['#d3253a','#f2a71b','#1f9e6a','#1f63d6'][k]:col;x.fill();x.lineWidth=s*.05;x.strokeStyle=line;x.stroke();x.restore();}}
 else if(kind==='wild'){const cols=['#d3253a','#f2a71b','#1f9e6a','#1f63d6'];for(let k=0;k<4;k++){x.save();x.rotate(k*Math.PI/2);x.beginPath();x.moveTo(0,0);x.lineTo(0,-s*.7);x.quadraticCurveTo(s*.22,-s*.22,s*.7,0);x.closePath();x.fillStyle=cols[k];x.fill();x.restore();}
  x.lineWidth=s*.05;x.strokeStyle=line;x.beginPath();x.moveTo(0,-s*.7);x.quadraticCurveTo(s*.22,-s*.22,s*.7,0);x.quadraticCurveTo(s*.22,s*.22,0,s*.7);x.quadraticCurveTo(-s*.22,s*.22,-s*.7,0);x.quadraticCurveTo(-s*.22,-s*.22,0,-s*.7);x.stroke();}
 x.restore();}
const faces=new Map();
export function faceTexture(c,renderer){const key=c.color+c.kind+(c.n??'');if(faces.has(key))return faces.get(key);
 const cv=document.createElement('canvas');cv.width=TW;cv.height=TH;const x=cv.getContext('2d');const[c1,c2]=HEX[c.color];
 // white card stock with a printed colour field inside a margin
 x.fillStyle='#f6f2ea';x.fillRect(0,0,TW,TH);const m=20;rr(x,m,m,TW-2*m,TH-2*m,R-8);
 const g=x.createLinearGradient(0,0,TW,TH);g.addColorStop(0,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fill();
 if(c.color==='wild'){x.save();x.clip();const q=[['#d3253a',0,0],['#f2a71b',1,0],['#1f63d6',0,1],['#1f9e6a',1,1]];for(const[col,i,j]of q){const gg=x.createRadialGradient(m+i*(TW-2*m),m+j*(TH-2*m),10,m+i*(TW-2*m),m+j*(TH-2*m),TW*.75);gg.addColorStop(0,col+'aa');gg.addColorStop(1,col+'00');x.fillStyle=gg;x.fillRect(0,0,TW,TH);}x.restore();}
 // fine engraved lines across the colour field
 x.save();rr(x,m,m,TW-2*m,TH-2*m,R-8);x.clip();x.globalAlpha=.07;x.strokeStyle='#fff';x.lineWidth=1;for(let k=-TH;k<TW;k+=7){x.beginPath();x.moveTo(k,0);x.lineTo(k+TH,TH);x.stroke();}x.restore();
 // centre lozenge
 const cx=TW/2,cy=TH/2;x.save();x.translate(cx,cy);x.rotate(-.18);lozenge(x,0,0,TW*.36,TH*.38);x.fillStyle='rgba(0,0,0,.18)';x.translate(4,6);x.fill();x.translate(-4,-6);
 lozenge(x,0,0,TW*.36,TH*.38);const lg=x.createLinearGradient(0,-TH*.38,0,TH*.38);lg.addColorStop(0,'#fffaf0');lg.addColorStop(1,'#eee6d6');x.fillStyle=lg;x.fill();x.restore();
 const ink=c.color==='wild'?'#15151c':c1,line='#fffaf0';
 x.save();x.translate(cx,cy);x.rotate(-.18);
 if(c.kind==='num'){x.font='400 230px Anton, Impact, sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=14;x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(String(c.n),0,10);x.fillStyle=ink;x.fillText(String(c.n),0,10);
  if(c.n===6||c.n===9){x.fillStyle='rgba(0,0,0,.85)';x.fillRect(-48,112,96,12);}}
 else{x.rotate(.18);symbol(x,c.kind,c.kind==='draw2'||c.kind==='wild4'?150:130,ink,'#111');if(c.kind==='draw2'||c.kind==='wild4'){x.font='400 74px Anton, Impact, sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=10;x.strokeStyle='#111';const t=c.kind==='draw2'?'+2':'+4';x.strokeText(t,0,150);x.fillStyle='#fffaf0';x.fillText(t,0,150);}}
 x.restore();
 // corner indices
 const corner=(sx,sy,rot)=>{x.save();x.translate(sx,sy);x.rotate(rot);if(c.kind==='num'){x.font='400 62px Anton, Impact, sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=7;x.strokeStyle='rgba(0,0,0,.55)';x.strokeText(String(c.n),0,0);x.fillStyle=line;x.fillText(String(c.n),0,0);}
  else symbol(x,c.kind,40,line,'#111');x.restore();};
 corner(58,72,0);corner(TW-58,TH-72,Math.PI);
 if(c.color==='wild'){x.font='700 15px "JetBrains Mono", monospace';x.textAlign='center';x.fillStyle='rgba(255,250,240,.8)';x.fillText(c.kind==='wild'?'P R I S M':'P R I S M  + 4',cx,TH-40);}
 paper(x,TW,TH,8);
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer?Math.min(8,renderer.capabilities.getMaxAnisotropy()):4;faces.set(key,t);return t;}
let backT=null;
export function backTexture(renderer){if(backT)return backT;const cv=document.createElement('canvas');cv.width=TW;cv.height=TH;const x=cv.getContext('2d');
 x.fillStyle='#f6f2ea';x.fillRect(0,0,TW,TH);const m=20;rr(x,m,m,TW-2*m,TH-2*m,R-8);const g=x.createLinearGradient(0,0,0,TH);g.addColorStop(0,'#14142a');g.addColorStop(1,'#07070f');x.fillStyle=g;x.fill();
 x.save();x.clip();x.strokeStyle='rgba(214,170,80,.33)';x.lineWidth=1.5;for(let k=-TH;k<TW+TH;k+=22){x.beginPath();x.moveTo(k,0);x.lineTo(k-TH*.6,TH);x.stroke();x.beginPath();x.moveTo(k-TH*.6,0);x.lineTo(k,TH);x.stroke();}
 for(let i=0;i<4;i++){x.strokeStyle=`rgba(214,170,80,${.75-i*.15})`;x.lineWidth=3-i*.5;rr(x,m+12+i*7,m+12+i*7,TW-2*m-24-i*14,TH-2*m-24-i*14,R-14);x.stroke();}x.restore();
 x.save();x.translate(TW/2,TH/2);x.rotate(-.18);lozenge(x,0,0,TW*.34,TH*.3);const fg=x.createLinearGradient(-TW*.34,-TH*.3,TW*.34,TH*.3);fg.addColorStop(0,'#f6d27a');fg.addColorStop(.5,'#b9852c');fg.addColorStop(1,'#f3cf74');x.fillStyle=fg;x.fill();
 lozenge(x,0,0,TW*.3,TH*.26);x.fillStyle='#0c0c1a';x.fill();x.rotate(-.18);x.font='400 62px Anton, Impact, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=fg;x.fillText('SWITCH',0,-24);x.fillText('UP',0,38);x.restore();
 paper(x,TW,TH,7);backT=new THREE.CanvasTexture(cv);backT.colorSpace=THREE.SRGBColorSpace;backT.anisotropy=renderer?Math.min(8,renderer.capabilities.getMaxAnisotropy()):4;return backT;}
// geometry shared by every card
let GEO=null;
function shape(){const s=new THREE.Shape(),w=CW/2,h=CH/2,r=.045;s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);return s;}
function geos(){if(GEO)return GEO;const s=shape();const face=new THREE.ShapeGeometry(s,6);const p=face.attributes.position,uv=face.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/CW+.5,p.getY(i)/CH+.5);
 face.rotateX(-Math.PI/2);const back=face.clone();back.rotateZ(Math.PI);back.translate(0,-CT,0);
 // flip back UVs horizontally so the back art is not mirrored
 const bu=back.attributes.uv;for(let i=0;i<bu.count;i++)bu.setX(i,1-bu.getX(i));
 const edge=new THREE.ExtrudeGeometry(s,{depth:CT,bevelEnabled:false,curveSegments:6});edge.rotateX(-Math.PI/2);edge.translate(0,-CT,0);
 GEO={face,back,edge};return GEO;}
const edgeMat=new THREE.MeshStandardMaterial({color:0xefe9dd,roughness:.85});
export function makeCard(c,renderer){const G=geos(),g=new THREE.Group();
 const fm=new THREE.MeshPhysicalMaterial({map:c?faceTexture(c,renderer):backTexture(renderer),roughness:.42,clearcoat:.55,clearcoatRoughness:.35,sheen:.2});
 const bm=new THREE.MeshPhysicalMaterial({map:backTexture(renderer),roughness:.4,clearcoat:.6,clearcoatRoughness:.3});
 const f=new THREE.Mesh(G.face,fm);f.position.y=.0002;const b=new THREE.Mesh(G.back,bm);b.position.y=-.0002;const e=new THREE.Mesh(G.edge,edgeMat);
 for(const m of[f,b,e]){m.castShadow=true;m.receiveShadow=true;g.add(m);}
 g.userData={card:c,face:f,fm};return g;}
export function setFace(g,c,renderer){g.userData.card=c;g.userData.fm.map=c?faceTexture(c,renderer):backTexture(renderer);g.userData.fm.needsUpdate=true;}
export {label};
