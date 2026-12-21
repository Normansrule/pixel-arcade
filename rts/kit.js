// SHARDWAR — decoder for the Blender-built RTS kit (js/chars3d/rts.js, made by tools/blender/rtskit.py). Each part arrives
// quantised (positions, normals, baked AO, palette slot per vertex, indices); it is split into the three layers the
// renderer uses: solid paint (vertex colour x AO), team (white x brightness x AO, tinted per instance or per material with
// the owner's colour) and glow (unlit, blooms).
import * as THREE from '../vendor/three.module.min.js';
import {RTSKIT} from '../js/chars3d/rts.js';

const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const palCache=new Map();
function palOf(pal){let p=palCache.get(pal);if(p)return p;
 p=pal.map(s=>s[0]==='T'?{k:'t',v:s.length>1?+s.slice(1):1}:s[0]==='*'?{k:'g',c:new THREE.Color(s.slice(1))}:{k:'s',c:new THREE.Color(s)});palCache.set(pal,p);return p;}
function decodePart(d,pal){const n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),Cc=raw(d.c),I=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
 const L=palOf(pal),lay={s:[],t:[],g:[]};
 for(let i=0;i<I.length;i+=3){const e=L[Cc[I[i]]]||L[0];lay[e.k].push(I[i],I[i+1],I[i+2]);}
 const out={};
 for(const k of['s','t','g']){const idx=lay[k];if(!idx.length){out[k]=null;continue;}const map=new Map(),pos=[],nor=[],col=[],ix=[];
  for(const v of idx){let j=map.get(v);if(j===undefined){j=pos.length/3;map.set(v,j);pos.push(P[v*3],P[v*3+1],P[v*3+2]);nor.push(NN[v*3],NN[v*3+1],NN[v*3+2]);
    const e=L[Cc[v]]||L[0],ao=Math.pow(A[v]/255,.85),sh=.28+.72*ao;
    if(k==='s')col.push(e.c.r*sh,e.c.g*sh,e.c.b*sh);else if(k==='t')col.push(e.v*sh,e.v*sh,e.v*sh);else{const g=.75+.25*ao;col.push(e.c.r*g,e.c.g*g,e.c.b*g);}}
   ix.push(j);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeBoundingSphere();out[k]=g;}
 return out;}
export const hasKitUnit=t=>!!RTSKIT.units[t],hasKitBld=t=>!!RTSKIT.blds[t];
const uCache={},bCache={},pCache={};
// unit: {scale, air, parts:[{n, at, s, t, g}]} like models.js unitGeo
export function kitUnit(type){if(uCache[type])return uCache[type];const K=RTSKIT.units[type];const out={scale:K.scale,air:!!K.air,parts:[]};
 for(const n in K.parts){const d=K.parts[n];out.parts.push({n,at:d.at,...decodePart(d,K.pal)});}return uCache[type]=out;}
// structure parts: {main:{s,t,g}, turret?:{at,s,t,g}, spin?:{at,s,t,g}}
export function kitBld(type){if(bCache[type])return bCache[type];const K=RTSKIT.blds[type];const out={};for(const n in K.parts){const d=K.parts[n];out[n]={at:d.at,...decodePart(d,K.pal)};}return bCache[type]=out;}
export function kitProp(name){if(pCache[name])return pCache[name];const K=RTSKIT.props[name];return pCache[name]=decodePart(K.parts.main,K.pal);}
