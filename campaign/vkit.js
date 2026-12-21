// STARFALL VANGUARD — runtime side of the Blender kit (tools/blender/vanguardkit.py -> js/chars3d/vanguard.js): decodes the
// quantised parts once, bakes per-palette vertex colours (paint channel x baked AO) and splits every part into a lit body mesh,
// an unlit glow mesh and a glossy visor mesh, so each character or vehicle is assembled from rigid parts on joint pivots.
import * as THREE from '../vendor/three.module.min.js';
import {VANGUARD} from '../js/chars3d/vanguard.js';
import {panelSet} from './tex.js';

export const VK=VANGUARD;
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(d){let o=DEC.get(d);if(o)return o;const n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),Cc=raw(d.c),I=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
 o={n,P,N:NN,A,C:Cc,I};DEC.set(d,o);return o;}
// pal: [armour, dark, metal, glow, skin, visor] hex colours
const GEO=new Map();let uid=0;const ids=new WeakMap();const idOf=d=>{let i=ids.get(d);if(i==null)ids.set(d,i=uid++);return i;};
export function partGeo(d,pal){const key=idOf(d)+':'+pal.join(',');let o=GEO.get(key);if(o)return o;const D=decode(d),cols=pal.map(h=>new THREE.Color(h));
 const col=new Float32Array(D.n*3),uv=new Float32Array(D.n*2);
 for(let i=0;i<D.n;i++){const c=D.C[i],ao=.28+.72*Math.pow(D.A[i]/255,.8),b=cols[c]||cols[1];const k=c===3?1:ao;col[i*3]=b.r*k;col[i*3+1]=b.g*k;col[i*3+2]=b.b*k;
  const ax=Math.abs(D.N[i*3]),ay=Math.abs(D.N[i*3+1]),az=Math.abs(D.N[i*3+2]);const x=D.P[i*3],y=D.P[i*3+1],z=D.P[i*3+2];let u,v;
  if(ay>=ax&&ay>=az){u=x;v=z;}else if(ax>=az){u=z;v=y;}else{u=x;v=y;}uv[i*2]=u*2.2;uv[i*2+1]=v*2.2;}
 const sets=[[],[],[]];for(let t=0;t<D.I.length;t+=3){const a=D.I[t],b=D.I[t+1],c=D.I[t+2];const ca=D.C[a];const s=ca===3&&D.C[b]===3&&D.C[c]===3?1:ca===5&&D.C[b]===5&&D.C[c]===5?2:0;sets[s].push(a,b,c);}
 const mk=idx=>{if(!idx.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(D.P,3));g.setAttribute('normal',new THREE.BufferAttribute(D.N,3));
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();return g;};
 o={main:mk(sets[0]),glow:mk(sets[1]),visor:mk(sets[2])};GEO.set(key,o);return o;}
let PN=null;export function panels(){if(!PN){PN=panelSet('#808080',53);PN.normalMap.repeat.set(1,1);}return PN;}
// one material set per look: body (vertex colours + panel normal map), glow (unlit, HDR), visor (glossy mirror)
export function kitMats(o={}){const pn=panels();
 const body=new THREE.MeshStandardMaterial({vertexColors:true,roughness:o.rough??.42,metalness:o.metal??.5,normalMap:pn.normalMap,normalScale:new THREE.Vector2(.45,.45),envMapIntensity:o.env??1.1});
 const glow=new THREE.MeshBasicMaterial({color:new THREE.Color(o.glow??0xffffff).multiplyScalar(o.glowK??2.6),toneMapped:true});
 const visor=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.07,metalness:.95,envMapIntensity:2.2,emissive:new THREE.Color(o.visorE??0x000000)});
 return{body,glow,visor};}
// a part as a group (origin on its joint) holding up to three meshes
export function partGroup(d,pal,M,shadow=true){const G=partGeo(d,pal),g=new THREE.Group();
 if(G.main){const m=new THREE.Mesh(G.main,M.body);m.castShadow=shadow;m.receiveShadow=true;g.add(m);}
 if(G.glow)g.add(new THREE.Mesh(G.glow,M.glow));if(G.visor){const m=new THREE.Mesh(G.visor,M.visor);m.castShadow=shadow;g.add(m);}return g;}
