// SWELL GUARD — the Blender-built surfers, boards and rescue craft (js/chars3d/surfers.js, made by tools/blender/surfkit.py).
// Each surfer is a hierarchy of rigid sculpted parts hung on the same 17 joints as rig.js, so the game's poses, blends and
// leg IK drive them unchanged (PartRig borrows Rig.apply and Rig.ik). Parts are decoded once, painted from a per-surfer
// palette (skin, suit, shorts, trim, hair, dark, white, accent, lip) with the baked AO, and mirrored for the right side.
import * as THREE from '../vendor/three.module.min.js';
import {SURFKIT,SURF_META} from '../js/chars3d/surfers.js';
import {Rig,BONES} from './rig.js';
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=SURFKIT[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer)};DEC.set(name,d);return d;}
// slot roughness: skin suit shorts trim hair dark white accent lip
const RGH=[.48,.3,.78,.5,.72,.32,.4,.45,.42];
const GEO=new Map();
export function partGeo(name,pal,mir=false,key=''){const ck=name+'|'+key+'|'+(mir?1:0);if(GEO.has(ck))return GEO.get(ck);const d=decode(name);if(!d)return null;
 const n=d.n,P=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3),Rg=new Float32Array(n),sx=mir?-1:1;
 for(let i=0;i<n;i++){P[i*3]*=sx;N[i*3]*=sx;const s=d.S[i],c=pal[s]||pal[0],ao=.3+.7*Math.pow(d.A[i]/255,.9);C[i*3]=c.r*ao;C[i*3+1]=c.g*ao;C[i*3+2]=c.b*ao;Rg[i]=RGH[s]??.5;}
 let I=d.I;if(mir){I=new Uint16Array(I.length);for(let i=0;i<I.length;i+=3){I[i]=d.I[i];I[i+1]=d.I[i+2];I[i+2]=d.I[i+1];}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('rgh',new THREE.BufferAttribute(Rg,1));
 g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();GEO.set(ck,g);return g;}
export const hasKit=id=>!!SURFKIT[id+'Head'];
const col=c=>new THREE.Color(c);
// look: {kit:'guard'|'kaia'|'moss'|'renzo', skin, suit, shorts, trim, hair, acc}
export function palette(L){return[col(L.skin),col(L.suit||'#15181c'),col(L.shorts||'#2d5fa0'),col(L.trim||'#f0b429'),col(L.hair||'#2a1d15'),col(L.dark||'#121418'),col(L.white||'#f2f2ee'),col(L.acc||'#ffffff'),col(L.lip||'#a8584e')];}
const REST=SURF_META._rest;
// which part hangs on which joint (L parts mirror onto R)
const ON={root:'Hips',spine:'Spine',chest:'Chest',neck:'Neck',head:'Head',shL:'ArmU',elL:'ArmF',haL:'Hand',hipL:'Thigh',knL:'Shin',ftL:'Foot',shR:'ArmU',elR:'ArmF',haR:'Hand',hipR:'Thigh',knR:'Shin',ftR:'Foot'};
const PARENT={root:null,spine:'root',chest:'spine',neck:'chest',head:'neck',shL:'chest',elL:'shL',haL:'elL',shR:'chest',elR:'shR',haR:'elR',hipL:'root',knL:'hipL',ftL:'knL',hipR:'root',knR:'hipR',ftR:'knR'};
const restOf=n=>{if(REST[n])return REST[n];const m=REST[n.replace(/R$/,'L')];return[-m[0],m[1],m[2]];};
export class PartRig{
 constructor(look,mat){this.look=look;this.s=1;const id=look.kit,pal=palette(look),key=look.key||id;this.bones=[];this.parts=[];
  for(const n of BONES){const b=new THREE.Group();b.name=n;const p=restOf(n),pp=PARENT[n]?restOf(PARENT[n]):[0,0,0];b.position.set(p[0]-pp[0],p[1]-pp[1],p[2]-pp[2]);this.bones.push(b);if(PARENT[n])this.bones[BONES.indexOf(PARENT[n])].add(b);
   const g=partGeo(id+ON[n],pal,n.endsWith('R'),key);if(g){const m=new THREE.Mesh(g,mat);m.castShadow=true;b.add(m);this.parts.push(m);}}
  this.mesh=new THREE.Group();this.mesh.add(this.bones[0]);this.root=new THREE.Group();this.root.add(this.mesh);this.b=Object.fromEntries(BONES.map((n,i)=>[n,this.bones[i]]));this.restRootY=REST.root[1];}
 setVisible(v){this.root.visible=v;}}
PartRig.prototype.apply=Rig.prototype.apply;PartRig.prototype.ik=Rig.prototype.ik;

// ---------- craft ----------
let boardMat=null,craftMat=null;
function bMat(){if(!boardMat){boardMat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.3,clearcoat:.85,clearcoatRoughness:.12,metalness:0});}return boardMat;}
function cMat(){if(!craftMat){craftMat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.35,clearcoat:.6,clearcoatRoughness:.2,metalness:.05});}return craftMat;}
// board colours: [deck, bottom, rail, stripe accent]
export function makeKitBoard(kind,cols,key){const name={short:'boardShort',fish:'boardFish',rescue:'boardRescue'}[kind]||'boardShort';
 const pal=palette({skin:'#000',suit:cols[0],shorts:cols[1],trim:cols[2]||cols[1],acc:cols[3]||cols[1],white:'#e8dcc0',dark:cols[4]||'#1b1e22'});
 const g=partGeo(name,pal,false,key||cols.join());const m=new THREE.Mesh(g,bMat());m.castShadow=true;const grp=new THREE.Group();grp.add(m);grp.userData.L=SURF_META[name].L;return grp;}
export function makeJetSki(){const pal=palette({skin:'#000',suit:'#f4f2ec',shorts:'#d8261c',trim:'#c9ccd0',acc:'#ffd21f',white:'#fff6d8',dark:'#1c1f24'});
 const g=new THREE.Group(),M=SURF_META.jetski;const hull=new THREE.Mesh(partGeo('jetski',pal,false,'ski'),cMat());hull.castShadow=true;g.add(hull);
 const bars=new THREE.Group();bars.position.fromArray(M.bars);bars.rotation.x=-.35;const bm=new THREE.Mesh(partGeo('jetskiBars',pal,false,'ski'),cMat());bars.add(bm);g.add(bars);
 const sled=new THREE.Group();const sm=new THREE.Mesh(partGeo('jetskiSled',pal,false,'ski'),cMat());sm.castShadow=true;sm.position.z=-.8;sled.add(sm);
 return{g,bars,sled,meta:M};}
