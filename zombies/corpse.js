// NIGHTFALL — the Blender undead (js/chars3d/undead.js, tools/blender/undeadkit.py) skinned onto one mesh per corpse.
// Each kit part is rigid on one bone (pivot at the joint), so a corpse is one SkinnedMesh and one draw call. Vertex colours
// come from a per-corpse palette (skin, shirt, trousers, bone, flesh, leather, hair, iron) through the kit's material ids,
// times its baked ambient occlusion, darkened where the kit marks blood. Limbs can be torn off: the bone collapses to its
// joint and a loose copy of the part tumbles away (gib()).
import * as THREE from '../vendor/three.module.min.js';
import {UNDEAD} from '../js/chars3d/undead.js';
import {humanMaterial} from './rig.js';
const V=THREE.Vector3,C=THREE.Color;

// same skeleton as rig.js: name, parent, offset (metres, three.js axes)
const BONES=[['root',null,0,0,0],['hips','root',0,.95,0],['spine','hips',0,.12,0],['chest','spine',0,.2,0],['neck','chest',0,.28,0],['head','neck',0,.08,0],['jaw','head',0,.05,.02],
 ['shL','chest',.21,.22,0],['elL','shL',0,-.29,0],['haL','elL',0,-.26,0],['shR','chest',-.21,.22,0],['elR','shR',0,-.29,0],['haR','elR',0,-.26,0],
 ['thL','hips',.1,-.04,0],['knL','thL',0,-.43,0],['ftL','knL',0,-.43,0],['thR','hips',-.1,-.04,0],['knR','thR',0,-.43,0],['ftR','knR',0,-.43,0]];
export const KINDS=Object.keys(UNDEAD);// shambler, runner, brute
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
// decoded once per part: positions, normals, ao, ids, blood, index
const DEC=new Map();
function dec(kind,bone){const key=kind+bone;if(DEC.has(key))return DEC.get(key);const d=UNDEAD[kind][bone];if(!d){DEC.set(key,null);return null;}
 const n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer);const P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n;i++)for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
 const o={n,P,N:NN,A:raw(d.a),M:raw(d.m),W:raw(d.w),I:new Uint16Array(raw(d.i).buffer)};DEC.set(key,o);return o;}

const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0];
const SKINS=[0x7d8c78,0x8a8c7a,0x6c7a72,0x958e78,0x7a846c,0x887f86,0x9a9a86];
const SHIRTS=[0x6a2a20,0x2e3e52,0x5a4a2e,0x3e4a34,0x7a6a58,0x48302a,0x8a8270,0x2a2a2e];
const PANTS=[0x2c3a56,0x3a3428,0x2a2c30,0x4a3e2c,0x253444,0x384050];
// a palette for one corpse; o overrides (boss: dark coat)
export function palette(kind,o={}){const lab=kind!=='brute'&&Math.random()<.18;
 const p=[pick(SKINS),lab?0xb4b2a6:pick(SHIRTS),pick(PANTS),0xd6c9a8,0x5e1612,0x3a2a1c,pick([0x1a1410,0x3a2a1a,0x55504a,0x2a2420,0x6a5a40]),0x4a4642];
 if(kind==='brute'){p[1]=pick([0x5a5048,0x6a5a44,0x4a4a40]);p[5]=0x4a3020;}
 if(kind==='runner'){p[0]=pick([0x8c8e82,0x7e8a80,0x9a9488]);}
 return Object.assign(p,o.pal||{});}

const tc=new C(),bl=new C(0x2e0404),pc=[];
function colourPart(kind,bone,d,pal,Cc,off){for(let k=0;k<8;k++)(pc[k]||(pc[k]=new C())).setHex(pal[k]);
 for(let i=0;i<d.n;i++){const id=d.M[i]&7,ao=.32+.68*Math.pow(d.A[i]/255,.85),w=d.W[i]/255;tc.copy(pc[id]);
  const x=d.P[i*3],y=d.P[i*3+1],z=d.P[i*3+2];
  if(id===0){const m=Math.sin(x*41+y*17)*Math.sin(z*37-y*23);tc.multiplyScalar(.9+.12*m);tc.r*=1+.06*Math.sin(y*60+x*20);}// mottled, bruised skin
  else if(id===1&&pal.plaid){const s=((Math.floor((x+2)*28)+Math.floor((y+2)*28))&1);tc.multiplyScalar(s?.78:1.06);}
  tc.lerp(bl,Math.min(.9,w*.85));tc.multiplyScalar(ao);Cc[(off+i)*3]=tc.r;Cc[(off+i)*3+1]=tc.g;Cc[(off+i)*3+2]=tc.b;}}

// build one corpse: {root, mesh, bones, U, mat, scale, rest, o, kind, pal}
export function buildCorpse(kind,o={}){const bones={},list=[];for(const[n,p,x,y,z]of BONES){const b=new THREE.Bone();b.name=n;b.position.set(x,y,z);if(p)bones[p].add(b);bones[n]=b;list.push(b);}
 bones.root.updateMatrixWorld(true);const pal=o.palette||palette(kind,o);pal.plaid=pal.plaid??Math.random()<.4;
 const parts=[];let n=0,ni=0;for(const b of list){const d=dec(kind,b.name);if(!d)continue;parts.push([b,d]);n+=d.n;ni+=d.I.length;}
 const Pp=new Float32Array(n*3),Nn=new Float32Array(n*3),Uu=new Float32Array(n*2),Cc=new Float32Array(n*3),Si=new Uint16Array(n*4),Sw=new Float32Array(n*4),Em=new Float32Array(n),Ix=new Uint32Array(ni);let off=0,io=0;const tv=new V();
 for(const[b,d]of parts){const bi=list.indexOf(b);b.updateMatrixWorld(true);const M=b.matrixWorld;
  for(let i=0;i<d.n;i++){tv.set(d.P[i*3],d.P[i*3+1],d.P[i*3+2]).applyMatrix4(M);const j=off+i;Pp[j*3]=tv.x;Pp[j*3+1]=tv.y;Pp[j*3+2]=tv.z;Nn[j*3]=d.N[i*3];Nn[j*3+1]=d.N[i*3+1];Nn[j*3+2]=d.N[i*3+2];
   Uu[j*2]=d.P[i*3]*2.2+d.P[i*3+2]*1.3+bi*.17;Uu[j*2+1]=d.P[i*3+1]*2.2;Si[j*4]=bi;Sw[j*4]=1;
   // glowing eyes: the two bone-white beads in the sockets
   Em[j]=b.name==='head'&&(d.M[i]&7)===3&&d.P[i*3+1]>.07&&d.P[i*3+1]<.125&&d.P[i*3+2]>.055?1:0;}
  colourPart(kind,b.name,d,pal,Cc,off);for(let k=0;k<d.I.length;k++)Ix[io++]=d.I[k]+off;off+=d.n;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(Pp,3));geo.setAttribute('normal',new THREE.BufferAttribute(Nn,3));geo.setAttribute('uv',new THREE.BufferAttribute(Uu,2));geo.setAttribute('color',new THREE.BufferAttribute(Cc,3));
 geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(Si,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(Sw,4));geo.setAttribute('aEm',new THREE.BufferAttribute(Em,1));geo.setIndex(new THREE.BufferAttribute(Ix,1));
 geo.computeBoundingSphere();geo.boundingSphere.radius*=1.7;
 const U={uDis:{value:0},uFlash:{value:0},uH:{value:1.85},uEye:{value:o.eye||new C(3.4,1.2,.25)},uRim:{value:new C(.13,.17,.28)},uEmber:{value:new C(1,.35,.08)}};
 const mat=humanMaterial(U);
 // moon lift: a faint cold fill on the albedo so bodies outside the torch read as shapes, not black cut-outs
 const hc=mat.onBeforeCompile;U.uLift={value:new C(.06,.072,.105)};mat.onBeforeCompile=sh=>{hc(sh);sh.fragmentShader=sh.fragmentShader.replace('uniform float uDis,','uniform vec3 uLift;uniform float uDis,').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uLift;');};mat.customProgramCacheKey=()=>'nf-corpse';
 const mesh=new THREE.SkinnedMesh(geo,mat);mesh.add(bones.root);mesh.bind(new THREE.Skeleton(list));mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;
 const root=new THREE.Group();root.add(mesh);const s=o.scale||1;mesh.scale.setScalar(s);
 const rest={};for(const b of list)rest[b.name]=b.position.clone();
 return{root,mesh,bones,U,mat,scale:s,rest,o,kind,pal,lost:{}};}

// tear a limb off at bone `name` (the bone and its children): returns a loose mesh in world space for the debris system
const GIB_MAT=new Map();
export function gib(h,name){if(h.lost[name])return null;const b=h.bones[name];if(!b)return null;h.lost[name]=1;
 const names=[];b.traverse(o=>{if(o.isBone)names.push(o.name);});const kind=h.kind;
 // loose copy: the parts of this bone chain in the pose they are in now, relative to the torn bone
 h.root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(b.matrixWorld).invert();let n=0,ni=0;const ds=[];
 for(const nm of names){const d=dec(kind,nm);if(d){ds.push([nm,d]);n+=d.n;ni+=d.I.length;}}
 const P=new Float32Array(n*3),N=new Float32Array(n*3),Cc=new Float32Array(n*3),I=new Uint32Array(ni);let off=0,io=0;const tv=new V(),nm3=new THREE.Matrix3();
 for(const[nm,d]of ds){const M=new THREE.Matrix4().multiplyMatrices(inv,h.bones[nm].matrixWorld);nm3.getNormalMatrix(M);
  for(let i=0;i<d.n;i++){tv.set(d.P[i*3],d.P[i*3+1],d.P[i*3+2]).applyMatrix4(M);P.set([tv.x,tv.y,tv.z],(off+i)*3);tv.set(d.N[i*3],d.N[i*3+1],d.N[i*3+2]).applyMatrix3(nm3).normalize();N.set([tv.x,tv.y,tv.z],(off+i)*3);}
  colourPart(kind,nm,d,h.pal,Cc,off);for(let k=0;k<d.I.length;k++)I[io++]=d.I[k]+off;off+=d.n;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(Cc,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();
 if(!GIB_MAT.has(0)){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8});m.envMapIntensity=.25;GIB_MAT.set(0,m);}
 const mesh=new THREE.Mesh(g,GIB_MAT.get(0));mesh.castShadow=true;
 // place it where the limb is now, then collapse the skinned bone to its joint
 b.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale);
 b.scale.setScalar(.001);return mesh;}
export function disposeGib(m){m.geometry.dispose();}

// ---------- fitted gear: shells shrink-wrapped onto a kit part so armour, coats and hats follow the sculpt ----------
// support(d): how far the part's surface reaches along unit direction d from centre c (its convex hull), over verts that pass keep()
function support(P,c,dx,dy,dz,keep){let m=-1e9;for(let i=0;i<P.length;i+=3){const x=P[i]-c[0],y=P[i+1]-c[1],z=P[i+2]-c[2];if(keep&&!keep(P[i],P[i+1],P[i+2]))continue;const s=x*dx+y*dy+z*dz;if(s>m)m=s;}return m;}
const dent=(x,y,z,seed)=>{let k=0;for(let i=0;i<5;i++){const a=seed*7.1+i*2.3,cx=Math.sin(a*1.7)*.2,cy=Math.cos(a*2.3)*.2,cz=Math.sin(a*3.1)*.2;const d2=(x-cx)**2+(y-cy)**2+(z-cz)**2;k+=Math.exp(-d2*900)*(.5+.5*Math.sin(a));}return k;};
function grid(rows,cols,fn,col){// rows x cols lattice; fn(r,c)->[x,y,z,shade]; cols wrap around
 const n=(rows+1)*cols,P=new Float32Array(n*3),Cc=new Float32Array(n*3),I=[];let j=0;
 for(let r=0;r<=rows;r++)for(let c=0;c<cols;c++,j++){const[x,y,z,s]=fn(r,c);P[j*3]=x;P[j*3+1]=y;P[j*3+2]=z;Cc[j*3]=col.r*s;Cc[j*3+1]=col.g*s;Cc[j*3+2]=col.b*s;}
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const a=r*cols+c,b=r*cols+(c+1)%cols,d=a+cols,e=b+cols;I.push(a,d,b,b,d,e);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(Cc,3));g.setIndex(I);g.computeVertexNormals();return g;}
const GEAR=new Map();
// riot helmet: a dented dome wrapped round the skull, open at the face, with a flared rim and a raised visor band over the brow
export function helmetGeo(kind='brute'){const key='helm'+kind;if(GEAR.has(key))return GEAR.get(key);const d=dec(kind,'head');const c=[0,.09,0],col=new C(0x3a3e3a);
 const cols=28,rows=12,g=grid(rows,cols,(r,ci)=>{const u=ci/cols*Math.PI*2,fz=Math.cos(u),maxE=(84-20*fz)*Math.PI/180,e=Math.max(.04,r/rows*maxE);
  const dx=Math.sin(e)*Math.sin(u),dy=Math.cos(e),dz=Math.sin(e)*Math.cos(u);let h=support(d.P,c,dx,dy,dz)+.022;
  const x0=dx*h,y0=dy*h,z0=dz*h,dn=dent(x0,y0,z0,3);h-=dn*.012;if(r===rows)h+=.012;// rim flares out
  return[c[0]+dx*h,c[1]+dy*h,c[2]+dz*h,(r>=rows-1?.6:1)*(1-dn*.35)*(.85+.15*dy)];},col);
 const vb=grid(2,14,(r,ci)=>{const u=(ci/13-.5)*1.9,e=(62+r*7)*Math.PI/180,dx=Math.sin(e)*Math.sin(u),dy=Math.cos(e),dz=Math.sin(e)*Math.cos(u);const h=support(d.P,c,dx,dy,dz)+.04;return[c[0]+dx*h,c[1]+dy*h,c[2]+dz*h,.45];},new C(0x1c1e20));
 const out={shell:g,visor:vb};GEAR.set(key,out);return out;}
// riot vest: horizontal slices of the torso (arms excluded), each wrapped and padded, split into front and back plates by darker seams
export function vestGeo(kind='brute'){const key='vest'+kind;if(GEAR.has(key))return GEAR.get(key);const d=dec(kind,'chest');const col=new C(0x464a3e);
 const rows=9,cols=32,y0=-.03,y1=.27,g=grid(rows,cols,(r,ci)=>{const u=ci/cols*Math.PI*2,y=y0+(y1-y0)*r/rows,dx=Math.sin(u),dz=Math.cos(u);
  const h=Math.max(.06,support(d.P,[0,y,0],dx,0,dz,(x,yy)=>Math.abs(yy-y)<.05&&Math.abs(x)<.2))+.03;const x=dx*h,z=dz*h,dn=dent(x,y,z,7);
  const seam=Math.abs(dx)>.93||r%3===0?.62:1;return[x*(1-dn*.05),y,z*(1-dn*.05),seam*(1-dn*.3)];},col);
 // shoulder straps over the top
 const straps=[];for(const s of[-1,1]){const f=support(d.P,[0,.26,0],0,0,1,(x,yy)=>Math.abs(yy-.26)<.05&&Math.abs(x)<.2)+.03,b=support(d.P,[0,.26,0],0,0,-1,(x,yy)=>Math.abs(yy-.26)<.05&&Math.abs(x)<.2)+.03,top=support(d.P,[s*.13,0,0],0,1,0,(x)=>Math.abs(x-s*.13)<.05)+.02;
  straps.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V(s*.13,.24,f),new V(s*.13,top,f*.4),new V(s*.13,top,-b*.4),new V(s*.13,.24,-b)]),10,.022,5));}
 const out={shell:g,straps};GEAR.set(key,out);return out;}
// gravedigger's coat skirt: hangs from the hips' widest slice and flares to the knees
export function coatGeo(kind='brute'){const key='coat'+kind;if(GEAR.has(key))return GEAR.get(key);const d=dec(kind,'hips');const col=new C(0x221d18);
 const g=grid(8,24,(r,ci)=>{const u=ci/24*Math.PI*2,t=r/8,dx=Math.sin(u),dz=Math.cos(u);const top=support(d.P,[0,0,0],dx,0,dz,(x,y)=>y>-.08)+.03;const h=top*(1+t*.55)+Math.sin(u*5+t*3)*.012*t;const torn=r===8?Math.sin(u*11)*.04:0;return[dx*h,.04-t*.78+torn,dz*h,(1-t*.3)*(Math.abs(Math.sin(u))>.97&&dz<0?.5:1)];},col);
 GEAR.set(key,g);return g;}
// top of the skull (for seating hats)
export function crownY(kind='brute'){const d=dec(kind,'head');let m=-1;for(let i=1;i<d.P.length;i+=3)m=Math.max(m,d.P[i]);return m;}
