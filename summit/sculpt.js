// SUMMIT RUSH — the Blender-built riders, boards, chairlift chair, lift-tower head and pines (js/chars3d/summit.js, made by
// tools/blender/summitkit.py). A rider is a hierarchy of rigid sculpted parts hung on 17 joints. Poses set the upper body
// by joint angles; both legs are solved by two-bone IK so the boots stay locked in the bindings whatever the board does, and
// the arms switch to IK to reach a grab point on the board (indy, melon, nose, tail, mute, stalefish).
import * as THREE from '../vendor/three.module.min.js';
import {SUMMITKIT,SUMMIT_META} from '../js/chars3d/summit.js';
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=SUMMITKIT[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer)};DEC.set(name,d);return d;}
// slot roughness / metalness: skin jacket pants trim hair dark white helmet lens
const RGH=[.5,.42,.78,.6,.8,.5,.45,.22,.06],MET=[0,0,0,0,0,.1,0,.15,.9];
const GEO=new Map();
export function partGeo(name,pal,mir=false,key=''){const ck=name+'|'+key+'|'+(mir?1:0);if(GEO.has(ck))return GEO.get(ck);const d=decode(name);if(!d)return null;
 const n=d.n,P=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3),Rg=new Float32Array(n*2),sx=mir?-1:1;
 for(let i=0;i<n;i++){P[i*3]*=sx;N[i*3]*=sx;const s=d.S[i],c=pal[s]||pal[0],ao=.28+.72*Math.pow(d.A[i]/255,.9);C[i*3]=c.r*ao;C[i*3+1]=c.g*ao;C[i*3+2]=c.b*ao;Rg[i*2]=RGH[s]??.5;Rg[i*2+1]=MET[s]??0;}
 let I=d.I;if(mir){I=new Uint16Array(I.length);for(let i=0;i<I.length;i+=3){I[i]=d.I[i];I[i+1]=d.I[i+2];I[i+2]=d.I[i+1];}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('rm',new THREE.BufferAttribute(Rg,2));
 g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();GEO.set(ck,g);return g;}
// a standard material that reads per-vertex roughness and metalness (attribute rm) so one draw call holds fabric, plastic and mirror lens
export function kitMat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:.9,...o});
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 rm;varying vec2 vRM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRM=rm;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*vRM.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*vRM.y;');};
 m.customProgramCacheKey=()=>'summitkit';return m;}
const col=c=>new THREE.Color(c);
// look: {kit, skin, jacket, pants, trim, hair, dark, white, helm, lens}
export function palette(L){return[col(L.skin),col(L.jacket),col(L.pants),col(L.trim||'#2a2d34'),col(L.hair||'#2a1d15'),col(L.dark||'#17191e'),col(L.white||'#eef0f2'),col(L.helm||'#ffffff'),col(L.lens||'#ff9a2a')];}
export const META=SUMMIT_META,hasKit=id=>!!SUMMITKIT[id+'Head'];
const REST=SUMMIT_META._rest;
export const BONES=['root','spine','chest','neck','head','shL','elL','haL','shR','elR','haR','hipL','knL','ftL','hipR','knR','ftR'];
const ON={root:'Hips',spine:'Spine',chest:'Chest',neck:'Neck',head:'Head',shL:'ArmU',elL:'ArmF',haL:'Hand',hipL:'Thigh',knL:'Shin',ftL:'Foot',shR:'ArmU',elR:'ArmF',haR:'Hand',hipR:'Thigh',knR:'Shin',ftR:'Foot'};
const PARENT={root:null,spine:'root',chest:'spine',neck:'chest',head:'neck',shL:'chest',elL:'shL',haL:'elL',shR:'chest',elR:'shR',haR:'elR',hipL:'root',knL:'hipL',ftL:'knL',hipR:'root',knR:'hipR',ftR:'knR'};
const restOf=n=>{if(REST[n])return REST[n];const m=REST[n.replace(/R$/,'L')];return[-m[0],m[1],m[2]];};
const V=THREE.Vector3,Q=THREE.Quaternion;
const dirOf=(a,b)=>{const p=restOf(a),q=restOf(b);return new V(q[0]-p[0],q[1]-p[1],q[2]-p[2]);};
const LEN={thigh:dirOf('hipL','knL').length(),shin:dirOf('knL','ftL').length(),upper:dirOf('shL','elL').length(),fore:dirOf('elL','haL').length()};
const _m=new THREE.Matrix4(),_a=new V(),_b=new V(),_c=new V(),_d=new V(),_q=new Q(),_q2=new Q(),_e=new THREE.Euler();
// rotation taking a bone's rest frame (axis along the bone, with a forward hint) onto a target frame
function frameQ(axis,fwd,out){_a.copy(axis).normalize();_b.copy(fwd).addScaledVector(_a,-fwd.dot(_a)).normalize();_c.crossVectors(_a,_b);_m.makeBasis(_c,_a,_b);return out.setFromRotationMatrix(_m);}
const restFrame={};for(const[s,sh,el,ha,hp,kn,ft]of[['L','shL','elL','haL','hipL','knL','ftL'],['R','shR','elR','haR','hipR','knR','ftR']]){
 restFrame[sh]=frameQ(dirOf(sh,el),new V(0,0,-1),new Q());restFrame[el]=frameQ(dirOf(el,ha),new V(0,0,-1),new Q());
 restFrame[hp]=frameQ(dirOf(hp,kn),new V(0,0,1),new Q());restFrame[kn]=frameQ(dirOf(kn,ft),new V(0,0,1),new Q());}
export class Rider{
 constructor(look,mat){this.look=look;const id=look.kit,pal=palette(look),key=look.key||id;this.b={};this.parts=[];
  for(const n of BONES){const g=new THREE.Group();g.name=n;const p=restOf(n),pp=PARENT[n]?restOf(PARENT[n]):[0,0,0];g.position.set(p[0]-pp[0],p[1]-pp[1],p[2]-pp[2]);g.userData.rest=g.position.clone();this.b[n]=g;if(PARENT[n])this.b[PARENT[n]].add(g);
   const geo=partGeo(id+ON[n],pal,n.endsWith('R'),key);if(geo){const m=new THREE.Mesh(geo,mat);m.castShadow=true;g.add(m);this.parts.push(m);}}
  this.mesh=new THREE.Group();this.mesh.add(this.b.root);}
 // pose: {root:[x,y,z], rootR:[rx,ry,rz], spine, chest, neck, head, shL, elL, haL, shR, elR, haR:[rx,ry,rz]}
 pose(P){const b=this.b,r=REST.root;b.root.position.set(r[0]+(P.root?P.root[0]:0),P.root?P.root[1]:r[1],r[2]+(P.root?P.root[2]:0));
  for(const n of['root','spine','chest','neck','head','shL','elL','haL','shR','elR','haR']){const k=n==='root'?'rootR':n,e=P[k];if(e)b[n].quaternion.setFromEuler(_e.set(e[0],e[1],e[2]));else b[n].quaternion.identity();}}
 // two-bone IK: put the end of a limb at target t (mesh space), with the bend toward pole (mesh space direction)
 limbIK(top,mid,end,t,pole,L1,L2,endQ){const b=this.b,parent=b[top].parent;this.mesh.updateMatrixWorld(true);
  const inv=_q.copy(parent.getWorldQuaternion(new Q())).invert(),meshQ=this.mesh.getWorldQuaternion(new Q());
  const T=this.mesh.localToWorld(t.clone());parent.worldToLocal(T);const H=b[top].position,d=_d.copy(T).sub(H);let L=d.length();L=Math.min(L,(L1+L2)*.9995);L=Math.max(L,Math.abs(L1-L2)+1e-3);d.setLength(L);
  const pl=pole.clone().applyQuaternion(meshQ).applyQuaternion(inv);
  const ca=Math.max(-1,Math.min(1,(L1*L1+L*L-L2*L2)/(2*L1*L))),a=Math.acos(ca);const n=new V().crossVectors(d,pl);if(n.lengthSq()<1e-8)n.set(1,0,0);n.normalize();
  const dirT=d.clone().normalize().applyAxisAngle(n,a);// swing toward the pole
  const K=H.clone().addScaledVector(dirT,L1),dirS=new V().subVectors(T.set(H.x+d.x,H.y+d.y,H.z+d.z),K).normalize();
  const fw=pl.clone();const qT=frameQ(dirT,fw,new Q()).multiply(_q2.copy(restFrame[top]).invert());b[top].quaternion.copy(qT);
  const qS=frameQ(dirS,fw,new Q()).multiply(_q2.copy(restFrame[mid]).invert());b[mid].quaternion.copy(qT.clone().invert().multiply(qS));
  if(endQ){// end orientation given in mesh space
   const qE=inv.clone().multiply(meshQ).multiply(endQ);b[end].quaternion.copy(qS.clone().invert().multiply(qE));}}
 legs(fL,fR,qL,qR,spread=.25){this.limbIK('hipL','knL','ftL',fL,new V(spread,0,1),LEN.thigh,LEN.shin,qL);this.limbIK('hipR','knR','ftR',fR,new V(-spread,0,1),LEN.thigh,LEN.shin,qR);}
 arm(side,t,pole){const s=side;this.limbIK('sh'+s,'el'+s,'ha'+s,t,pole||new V(s==='L'?1:-1,-.3,-1),LEN.upper,LEN.fore,null);}}

// ---------- equipment ----------
let gearM=null;const gearMat=()=>gearM||(gearM=kitMat({envMapIntensity:1.1}));
// board colours: topsheet, base, graphic stripe, binding highback
export function makeBoard(kind,cols){const name=kind==='free'?'boardFree':'boardTwin';
 const pal=palette({skin:'#000',jacket:cols[0],pants:cols[1],trim:'#b8bcc4',hair:cols[3]||'#2a2d34',dark:'#1a1c22',white:'#e8e6de',helm:cols[2],lens:cols[4]||'#2a2d34'});
 const m=new THREE.Mesh(partGeo(name,pal,false,cols.join()),gearMat());m.castShadow=true;m.receiveShadow=true;const g=new THREE.Group();g.add(m);g.userData=META[name];return g;}
export function chairGeo(){return partGeo('chair',palette({skin:'#000',jacket:'#2a4a8a',pants:'#1a2a4a',trim:'#555',dark:'#30343c',white:'#ddd',helm:'#c8ccd4'}),false,'chair');}
export function towerHeadGeo(){return partGeo('towerHead',palette({skin:'#000',jacket:'#000',pants:'#000',dark:'#2a2e36',white:'#c8ccd4',helm:'#e0b020'}),false,'tower');}
export function pineGeo(id,needle){return partGeo(id,palette({skin:'#000',jacket:needle||'#2c4a30',pants:'#000',dark:'#4a3424',white:'#f4f8ff',helm:'#000'}),false,id+(needle||''));}
export {gearMat};
