// Shared painted face for 3D characters: eyes (sclera, gradient iris, pupil, catchlights, winged lash line), brows, blush and mouth
// are drawn on a canvas in head-angle space and wrapped on a front patch of the head sphere. Two textures (open/shut) make the blink.
import * as THREE from '../vendor/three.module.min.js';
function ctx(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
// painted face decal: drawn in head-angle space (az across, el up) onto a front patch of the head sphere
export const FP={p0:Math.PI/2-.95,pl:1.9,t0:.85,tl:1.35};const FACES=new Map();
function faceTex(o,closed){const key=JSON.stringify(o)+closed;if(FACES.has(key))return FACES.get(key);
 const w=512,h=384,t=ctx(w,h,(x)=>{const X=az=>(az+FP.pl/2)/FP.pl*w,Y=el=>(Math.PI/2-el-FP.t0)/FP.tl*h,K=w/FP.pl;
  const soft=(az,el,rx,ry,c)=>{const g=x.createRadialGradient(X(az),Y(el),0,X(az),Y(el),rx*K);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');x.save();x.translate(X(az),Y(el));x.scale(1,ry/rx);x.translate(-X(az),-Y(el));x.fillStyle=g;x.fillRect(0,0,w,h);x.restore();};
  soft(-.55,-.16,.17,.11,o.blush);soft(.55,-.16,.17,.11,o.blush);soft(0,-.12,.06,.05,'rgba(120,50,30,.18)');// cheeks, under-nose shade
  for(const s of[-1,1]){const ex=X(s*o.ex),ey=Y(o.ey),ew=o.ew*K,eh=o.eh*K;
   // brow: tapered stroke, thicker toward the nose
   x.fillStyle=o.brow;x.beginPath();const bx=ex,by=ey-eh*1.25;x.moveTo(bx-s*ew*.62,by+eh*.22);x.quadraticCurveTo(bx,by-eh*.42,bx+s*ew*.72,by+eh*.05);x.quadraticCurveTo(bx,by-eh*.12,bx-s*ew*.62,by+eh*.42);x.fill();
   if(closed){x.strokeStyle=o.lid;x.lineWidth=eh*.16;x.lineCap='round';x.beginPath();x.moveTo(ex-ew*.55,ey+eh*.02);x.quadraticCurveTo(ex,ey+eh*.38,ex+ew*.55,ey+eh*.02);x.stroke();
    x.lineWidth=eh*.08;x.beginPath();x.moveTo(ex+s*ew*.5,ey+eh*.06);x.lineTo(ex+s*ew*.72,ey-eh*.1);x.stroke();continue;}
   // almond eye path: inner corner lower, outer corner lifted
   const eye=()=>{x.beginPath();x.moveTo(ex-s*ew*.52,ey+eh*.12);x.bezierCurveTo(ex-s*ew*.3,ey-eh*.62,ex+s*ew*.38,ey-eh*.66,ex+s*ew*.56,ey-eh*.06);x.bezierCurveTo(ex+s*ew*.36,ey+eh*.5,ex-s*ew*.3,ey+eh*.52,ex-s*ew*.52,ey+eh*.12);x.closePath();};
   eye();x.fillStyle='#f7f2ea';x.fill();x.save();eye();x.clip();
   const sh=x.createLinearGradient(0,ey-eh*.6,0,ey);sh.addColorStop(0,'rgba(90,60,70,.45)');sh.addColorStop(1,'rgba(90,60,70,0)');x.fillStyle=sh;x.fillRect(ex-ew,ey-eh,ew*2,eh);
   const ix=ex+s*ew*.04,iy=ey+eh*.02,ir=eh*.46;const ig=x.createRadialGradient(ix,iy+ir*.35,ir*.1,ix,iy,ir);ig.addColorStop(0,o.iris2);ig.addColorStop(.7,o.iris);ig.addColorStop(1,o.irisRim);
   x.fillStyle=ig;x.beginPath();x.arc(ix,iy,ir,0,6.283);x.fill();x.fillStyle='#120c10';x.beginPath();x.arc(ix,iy,ir*.45,0,6.283);x.fill();
   x.fillStyle='rgba(0,0,0,.28)';x.fillRect(ex-ew,ey-eh,ew*2,eh*.42);// upper lid shadow over the iris
   x.fillStyle='#fff';x.beginPath();x.arc(ix-ir*.32,iy-ir*.34,ir*.24,0,6.283);x.fill();x.globalAlpha=.7;x.beginPath();x.arc(ix+ir*.3,iy+ir*.3,ir*.11,0,6.283);x.fill();x.globalAlpha=1;x.restore();
   // upper lash line (thick, winged), lower lid (thin)
   x.strokeStyle=o.lid;x.lineCap='round';x.lineJoin='round';x.lineWidth=eh*.17;x.beginPath();x.moveTo(ex-s*ew*.5,ey+eh*.08);x.bezierCurveTo(ex-s*ew*.3,ey-eh*.6,ex+s*ew*.38,ey-eh*.64,ex+s*ew*.56,ey-eh*.06);x.lineTo(ex+s*ew*.7,ey-eh*.2);x.stroke();
   x.lineWidth=eh*.06;x.globalAlpha=.6;x.beginPath();x.moveTo(ex-s*ew*.35,ey+eh*.36);x.quadraticCurveTo(ex+s*ew*.05,ey+eh*.52,ex+s*ew*.5,ey+eh*.1);x.stroke();x.globalAlpha=1;
   x.lineWidth=eh*.05;x.globalAlpha=.35;x.beginPath();x.moveTo(ex-s*ew*.25,ey-eh*.68);x.quadraticCurveTo(ex+s*ew*.1,ey-eh*.86,ex+s*ew*.45,ey-eh*.5);x.stroke();x.globalAlpha=1;}// lid crease
  // mouth: soft smile with a lower-lip highlight
  if(o.mw){const mx=X(0),my=Y(o.my),mw=o.mw*K;x.strokeStyle=o.lip;x.lineCap='round';x.lineWidth=mw*.12;x.beginPath();x.moveTo(mx-mw*.5,my-mw*.06);x.quadraticCurveTo(mx,my+mw*.2,mx+mw*.5,my-mw*.1);x.stroke();
  x.globalAlpha=.25;x.fillStyle='#fff';x.beginPath();x.ellipse(mx,my+mw*.3,mw*.22,mw*.06,0,0,6.283);x.fill();x.globalAlpha=1;}});
 t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;FACES.set(key,t);return t;}
export function addFace(r,parent,R,cy,sc,o){const mk=c=>faceTex(o,c);const mat=new THREE.MeshStandardMaterial({map:mk(false),transparent:true,depthWrite:false,roughness:.45,polygonOffset:true,polygonOffsetFactor:-2});
 const m=new THREE.Mesh(new THREE.SphereGeometry(R*1.006,28,20,FP.p0,FP.pl,FP.t0,FP.tl),mat);m.position.y=cy;m.scale.set(...sc);m.renderOrder=2;parent.add(m);
 r.face={m,mat,open:mk(false),shut:mk(true),t:1+Math.random()*3};}
export function blink(r,dt){const f=r.face;if(!f)return;f.t-=dt;const shut=f.t<0;if(f.mat.map!==(shut?f.shut:f.open)){f.mat.map=shut?f.shut:f.open;}if(f.t<-.12)f.t=2+Math.random()*3.5;}
