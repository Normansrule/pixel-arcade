// Shared 3D character heads built from the Blender kit (tools/blender/charkit.py -> js/chars3d/kit.js):
// sculpted skin mesh with baked ambient occlusion, lip and blush tints; real eyeballs that can look around, with
// upper/lower lids that blink and a lash line; brows; six clumped hairstyles. Unit size: head half-height = 1, face toward +z.
import * as THREE from '../vendor/three.module.min.js';
import {KIT} from './chars3d/kit.js';

const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const GEO=new Map();
export function geo(d,kind){if(GEO.has(d))return GEO.get(d);
 const n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),I=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3),C=new Float32Array(n*3);
 for(let i=0;i<n;i++)for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
 const M=d.m?raw(d.m):null,K=d.k?raw(d.k):null,B=d.b?raw(d.b):null,T=d.t?raw(d.t):null;
 for(let i=0;i<n;i++){let ao=.35+.65*Math.pow(A[i]/255,.8),r=ao,g=ao,b=ao;
  if(kind==='skin'){const m=M[i]/255,bl=B[i]/255;const k=1-K[i]/255*.55;r*=k*(1-m*.04);g*=k;b*=k;g*=1-m*.25-bl*.12;b*=1-m*.22-bl*.14;}
  if(kind==='hair'&&T){const t=T[i]/255,k=.62+.55*t;r*=k;g*=k;b*=k;}
  C[i*3]=r;C[i*3+1]=g;C[i*3+2]=b;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));
 g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();GEO.set(d,g);return g;}

export const HAIRSTYLES=Object.keys(KIT.hair);
const MATS=new Map();
export function mat(kind,col,o={}){const key=kind+col+(o.r??'');if(MATS.has(key))return MATS.get(key);
 const m=new THREE.MeshStandardMaterial({color:col,vertexColors:true,roughness:o.r??(kind==='hair'?.5:.58),metalness:0});
 if(kind==='skin'){m.emissive=new THREE.Color(col).multiplyScalar(.07);}// a little warmth in the shadows, cheap stand-in for subsurface
 MATS.set(key,m);return m;}
const plain=new Map();function pm(col,o={}){const key=col+JSON.stringify(o);if(!plain.has(key))plain.set(key,new THREE.MeshStandardMaterial({color:col,roughness:o.r??.6,metalness:o.m??0}));return plain.get(key);}

// eyeball texture: sclera, iris (radial gradient, limbal ring, fibres), pupil, catchlights; iris centred where +z meets the sphere
const ETX=new Map();
function eyeTex(iris){if(ETX.has(iris))return ETX.get(iris);const W=256,H=128,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 const sg=x.createLinearGradient(0,0,0,H);sg.addColorStop(0,'#d9d2cc');sg.addColorStop(.5,'#f8f4ef');sg.addColorStop(1,'#e2dbd5');x.fillStyle=sg;x.fillRect(0,0,W,H);
 const cx=W*.25,cy=H*.5,R=W*.085,col=new THREE.Color(iris),hex=k=>'#'+col.clone().multiplyScalar(k).getHexString(),lt='#'+col.clone().lerp(new THREE.Color(1,1,1),.45).getHexString();
 const g=x.createRadialGradient(cx,cy,R*.15,cx,cy,R);g.addColorStop(0,lt);g.addColorStop(.55,hex(1));g.addColorStop(.88,hex(.6));g.addColorStop(1,hex(.25));
 x.fillStyle=g;x.beginPath();x.arc(cx,cy,R,0,6.283);x.fill();
 x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=1;for(let i=0;i<36;i++){const a=i/36*6.283;x.beginPath();x.moveTo(cx+Math.cos(a)*R*.4,cy+Math.sin(a)*R*.4);x.lineTo(cx+Math.cos(a)*R*.85,cy+Math.sin(a)*R*.85);x.stroke();}
 x.fillStyle='#0c0a0c';x.beginPath();x.arc(cx,cy,R*.42,0,6.283);x.fill();
 x.fillStyle='#fff';x.beginPath();x.arc(cx-R*.35,cy-R*.38,R*.2,0,6.283);x.fill();x.globalAlpha=.6;x.beginPath();x.arc(cx+R*.32,cy+R*.3,R*.09,0,6.283);x.fill();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;ETX.set(iris,t);return t;}

const EYE_R=.17;let SPH=null;
function eyeGeos(){if(SPH)return SPH;SPH={ball:new THREE.SphereGeometry(EYE_R,20,14),
 up:new THREE.SphereGeometry(EYE_R*1.07,18,8,0,Math.PI*2,0,Math.PI/2),lo:new THREE.SphereGeometry(EYE_R*1.06,18,8,0,Math.PI*2,Math.PI/2,Math.PI/2),
 lash:new THREE.TorusGeometry(EYE_R*1.08,EYE_R*.085,5,18,Math.PI).rotateX(Math.PI/2)};return SPH;}

/* o: {skin, hair, hs (style name or null for bald / under a hat), iris, brow, lo (low LOD), acc (tie colour), lash} */
export function makeHead(o={}){const g=new THREE.Group(),skin=o.skin??0xd9a27a,hairC=o.hair??0x3a2418;
 const head=new THREE.Mesh(geo(o.lo?KIT.headLo:KIT.head,'skin'),mat('skin',skin));head.castShadow=true;g.add(head);
 const E=eyeGeos(),eyes=[],lids=[];const ball=new THREE.MeshStandardMaterial({map:eyeTex(o.iris??0x3a6ea8),roughness:.18}),lidM=pm(skin,{r:.6}),lashM=pm(o.lash??0x1a1110,{r:.5});
 for(const k of['eyeL','eyeR']){const h=KIT.meta[k],c=new THREE.Group();c.position.set(h[0],h[1],h[2]-EYE_R*.5);g.add(c);
  const b=new THREE.Mesh(E.ball,ball);c.add(b);eyes.push(b);
  const up=new THREE.Group();up.add(new THREE.Mesh(E.up,lidM));const la=new THREE.Mesh(E.lash,lashM);up.add(la);c.add(up);
  const lo=new THREE.Mesh(E.lo,lidM);lo.rotation.x=.62;c.add(lo);up.rotation.x=-.6;lids.push(up);}
 if(!o.noBrows){const br=new THREE.Mesh(geo(KIT.brows,'hair'),mat('hair',o.brow??hairC));g.add(br);}
 let hair=null;if(o.hs&&KIT.hair[o.hs]){const H=KIT.hair[o.hs];hair=new THREE.Mesh(geo(H.m,'hair'),mat('hair',hairC));hair.castShadow=true;g.add(hair);
  for(const a of H.acc)g.add(new THREE.Mesh(geo(a,'acc'),pm(o.acc??0xd8483a,{r:.5})));}
 const st={t:1+Math.random()*3,lx:0,ly:0,tx:0,ty:0,sacc:2};
 return{g,head,hair,eyes,lids,
  // call every frame: blinks and small eye saccades; look(x,y) sets a gaze target in radians
  update(dt){st.t-=dt;const shut=st.t<0;if(st.t<-.13)st.t=1.8+Math.random()*3.6;const a=shut?.32:-.6;for(const l of lids)l.rotation.x+=(a-l.rotation.x)*Math.min(1,dt*40);
   st.sacc-=dt;if(st.sacc<0){st.sacc=.6+Math.random()*2.2;st.tx=(Math.random()-.5)*.35;st.ty=(Math.random()-.5)*.18;}
   st.lx+=(st.tx-st.lx)*Math.min(1,dt*25);st.ly+=(st.ty-st.ly)*Math.min(1,dt*25);for(const e of eyes)e.rotation.set(-st.ly,st.lx,0);},
  look(x,y){st.tx=x;st.ty=y;st.sacc=1.5;}};}
