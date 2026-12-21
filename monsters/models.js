// BLOCK BEASTS — builds the Blender-made voxel rigs (js/chars3d/blockbeasts.js, tools/blender/beastblockkit.py) into three.js:
// creatures (scaled to each species' size), the shared trainer rig (hats, hair, coats, capes and packs switched per character),
// capture cubes and badges. Vertex colours are palette slot × baked AO × a per-block shade jitter so every voxel reads as a
// block; the glow slot renders unlit (it blooms). Rigid parts are animated procedurally by role.
import * as THREE from '../vendor/three.module.min.js';
import {BB_GEO,BB_RIGS} from '../js/chars3d/blockbeasts.js';
import {SPECIES} from './data.js';
export {BB_RIGS};

const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const GEO=new Map();
const hsh=(a,b,c)=>{let h=(a*374761393+b*668265263+c*2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
// returns [solid geometry, glow geometry] for a part in a palette (cached per part+palette)
function geo(name,pal,vox,glowSlot=4){const key=name+'|'+pal.join(',');if(GEO.has(key))return GEO.get(key);
 const d=BB_GEO[name],n=d.n,q=new Int16Array(raw(d.p).buffer),Ab=raw(d.a),S=raw(d.s),I=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);
 const cols=pal.map(c=>new THREE.Color(c));const out=[[],[]];const ca=new THREE.Vector3(),cb=new THREE.Vector3(),cc=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3();
 for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];const glow=S[a]===glowSlot;
  ca.fromArray(P,a*3);cb.fromArray(P,b*3);cc.fromArray(P,c*3);e1.subVectors(cb,ca);e2.subVectors(cc,ca);const nrm=e1.cross(e2).normalize();
  // the voxel this face belongs to: centroid pushed half a block inward
  const cx=(ca.x+cb.x+cc.x)/3-nrm.x*vox*.5,cy=(ca.y+cb.y+cc.y)/3-nrm.y*vox*.5,cz=(ca.z+cb.z+cc.z)/3-nrm.z*vox*.5;
  const j=glow?1:.9+hsh(Math.floor(cx/vox),Math.floor(cy/vox),Math.floor(cz/vox))*.16;const L=out[glow?1:0];
  for(const v of[a,b,c]){const col=cols[S[v]]||cols[0];const ao=glow?1:(.36+.64*Math.pow(Ab[v]/255,1.1))*(.82+.18*Math.min(1,(P[v*3+1]-d.lo[1])/Math.max(.05,d.hi[1]-d.lo[1])+.3));
   L.push(P[v*3],P[v*3+1],P[v*3+2],col.r*ao*j,col.g*ao*j,col.b*ao*j);}}
 const mk=arr=>{if(!arr.length)return null;const g=new THREE.BufferGeometry(),m=arr.length/6,p=new Float32Array(m*3),cl=new Float32Array(m*3);
  for(let i=0;i<m;i++){p[i*3]=arr[i*6];p[i*3+1]=arr[i*6+1];p[i*3+2]=arr[i*6+2];cl[i*3]=arr[i*6+3];cl[i*3+1]=arr[i*6+4];cl[i*3+2]=arr[i*6+5];}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(cl,3));g.computeVertexNormals();g.computeBoundingSphere();return g;};
 const r=[mk(out[0]),mk(out[1])];GEO.set(key,r);return r;}

const baseMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0,envMapIntensity:.6});
const glowMat=new THREE.MeshBasicMaterial({vertexColors:true,color:new THREE.Color(1.9,1.9,1.9),fog:true});
const hex=c=>typeof c==='number'?c:typeof c==='string'?parseInt(c.replace('#',''),16):c;

// builds a rig: o.pal (palette override), o.scale, o.opts (Set of optional nodes to show)
function build(name,o={}){const R=BB_RIGS[name];const pal=(o.pal||R.pal).map(hex);const root=new THREE.Group(),inner=new THREE.Group();inner.add(root);
 const mat=baseMat.clone(),gm=glowMat.clone();const parts={},list=[];const sc=o.scale??1;root.scale.setScalar(sc);
 for(const n of R.nodes){if(n.o&&!(o.opts&&o.opts.has(n.o)))continue;const g=new THREE.Group();g.position.fromArray(n.at);g.rotation.set(n.rot[0],n.rot[1],n.rot[2]);if(n.m)g.scale.x=-1;
  const[sg,gg]=geo(n.g,pal,R.v);if(sg){const me=new THREE.Mesh(sg,mat);me.castShadow=true;me.receiveShadow=true;g.add(me);}if(gg){const me=new THREE.Mesh(gg,gm);g.add(me);}
  (n.p&&parts[n.p]?parts[n.p].g:root).add(g);const P={g,role:n.r,s:n.m?-1:1,id:n.id,rest:{p:g.position.clone(),r:g.rotation.clone()},i:list.length};parts[n.id]=P;list.push(P);}
 return{obj:inner,root,parts,list,mat,gm,kind:R.k,R,h:R.h*sc,r:R.r*sc,t:Math.random()*10,ph:0,flash:0};}

/* ---------- creatures ---------- */
const TEMPL={};
export function template(id){if(TEMPL[id])return TEMPL[id];const R=BB_RIGS['b'+id];const s=SPECIES[id].size/R.h;return TEMPL[id]={h:SPECIES[id].size,r:Math.max(.3,R.r*s),scale:s};}
export function makeCreature(id,o={}){const T=template(id);const m=build('b'+id,{scale:T.scale*(o.scale||1)});m.id=id;m.fly=!!SPECIES[id].fly;return m;}
// speed: 0 idle .. 1 walk .. 2 run; air: flying/hovering. m.pose: '' | 'attack' | 'hit' | 'cast' (one-shot, set m.pt=0)
export function animate(m,dt,speed=0,air=false){m.t+=dt;const t=m.t;const mv=Math.min(1,speed);m.ph+=dt*(5+speed*5)*(mv>.05?1:0);const ph=m.ph;
 const sw=Math.sin(ph)*.75*mv;const root=m.root;const k=m.kind;root.position.set(0,0,0);root.rotation.set(0,0,0);
 let atk=0,hit=0,cast=0;if(m.pose){m.pt=(m.pt||0)+dt;const d=m.pose==='cast'?.8:m.pose==='hit'?.4:.5,u=Math.min(1,m.pt/d);const s=Math.sin(u*Math.PI);if(m.pose==='attack')atk=s;else if(m.pose==='hit')hit=s;else cast=s;if(u>=1)m.pose='';}
 const breathe=Math.sin(t*2.4);const hop=(k==='blob'||k==='hop')&&mv>.05?Math.abs(Math.sin(ph*.9)):0;
 root.position.y=hop*.22*m.h+(air?Math.sin(t*2.2)*.06*m.h:0)+cast*.15*m.h;root.position.z=atk*.12*m.h-hit*.1*m.h;root.rotation.x=atk*.18-hit*.25+(air?.1*mv:0);root.rotation.y=cast*Math.PI*2*(m.pt||0)/(.8);
 const sq=hop>0?(hop<.25?(.25-hop)*.5:0):breathe*.02;root.scale.set(root.scale.x,root.scale.x,root.scale.x);
 for(const P of m.list){const g=P.g,r=P.rest,s=P.s;let rx=0,ry=0,rz=0,py=0;
  switch(P.role){
   case'body':py=Math.abs(Math.sin(ph))*.02*mv;g.scale.set(P.s*(1+sq*.5),1-sq,1+sq*.5);rz=k==='biped'?Math.sin(ph)*.05*mv:0;break;
   case'head':ry=Math.sin(t*.7)*.25*(1-mv);rx=Math.sin(t*1.3)*.06+(mv?Math.sin(ph*2)*.05:0)-atk*.3+hit*.3;break;
   case'legF':case'legB':case'leg':{const off=(P.role==='legB'?Math.PI:0)+(s<0?Math.PI:0);rx=air&&m.fly?.5:Math.sin(ph+off)*.75*mv;if(k==='crab'){rz=s*Math.sin(ph*1.5+P.i)*.3*mv;rx=0;}break;}
   case'arm':{rx=-Math.sin(ph+(s<0?Math.PI:0))*.6*mv+Math.sin(t*1.8)*.05-atk*1.4-cast*1.2;rz=s*(.05+cast*.5);break;}
   case'claw':ry=s*Math.sin(t*2)*.12;rx=-Math.max(0,Math.sin(t*3.1+s))*.2-atk*.9;break;
   case'wing':{const fl=air||m.fly&&mv>.5;const a=fl?Math.sin(t*(k==='moth'?16:12))*.7+.15:.1+Math.sin(t*1.6)*.06;rz=s*(a+cast*.8+atk*.5);break;}
   case'tail':ry=Math.sin(t*(3+mv*4)+P.i)*.35*(1+hit);rx=Math.sin(t*1.6)*.08;break;
   case'ear':rz=s*(Math.sin(t*2.3+s)*.07-hit*.3);rx=-hit*.2;break;
   case'crest':rz=s*Math.sin(t*1.9)*.04;break;
   case'fx':{const f=1+Math.sin(t*17)*.06+Math.sin(t*29)*.04;g.scale.set(f,1+Math.sin(t*13)*.08,f);ry=t*.6;break;}}
  if(P.role!=='body'&&P.role!=='fx'){}g.position.set(r.p.x,r.p.y+py,r.p.z);g.rotation.set(r.r.x+rx,r.r.y+ry,r.r.z+rz);}
 if(m.flash>0){m.flash-=dt;const f=Math.max(0,m.flash)*4;m.mat.emissive.setRGB(f,f,f);}else if(!m.keepEm)m.mat.emissive.setRGB(0,0,0);}
// trigger a one-shot pose
export function pose(m,p){if(!m)return;m.pose=p;m.pt=0;}

/* ---------- people ---------- */
// look: {skin,shirt,pants,shoe,hair,hat ('cap'|'wide'|'beanie'|'crown'|'hood'|'band'),hatCol,band,cape,coat,beard,glasses,pack,packTop,long,dark}
export function makeHuman(o={}){const opts=new Set();if(o.hat&&o.hat!=='none')opts.add(o.hat);if(o.beard)opts.add('beard');if(o.glasses)opts.add('glasses');if(o.pack)opts.add('pack');
 if(o.cape)opts.add('cape');if(o.coat){opts.add('coat');opts.add('sleeve');}if(o.long)opts.add('long');
 const pal=[o.skin||'#e8b890',o.shirt||'#3a6ab0',o.pants||'#2a2f3a',o.dark||'#1a1418',o.glowC||o.band||'#ffd860',o.beard&&!o.hair?o.beard:(o.hair||'#3a2a1a'),'#ffffff',o.hatCol||o.cape||o.packTop||'#c84a2a',o.shoe||'#2a1e18',o.coat||o.pack||'#7a5a3a'];
 const m=build('human',{pal,opts,scale:.88});return m;}
export function animHuman(m,dt,speed=0,o={}){m.t+=dt;const t=m.t;const mv=Math.min(1,speed);m.ph+=dt*(6+speed*4)*(mv>.05?1:0);const sw=Math.sin(m.ph)*.8*mv;const P=m.parts;
 const set=(id,x,y,z)=>{const p=P[id];if(!p)return;p.g.rotation.set(p.rest.r.x+x,p.rest.r.y+(y||0),p.rest.r.z+(z||0));};
 set('leg',sw,0,0);set('legR',-sw,0,0);set('arm',-sw*.9,0,-.05-Math.sin(t*1.7)*.02);set('armR',sw*.9,0,.05+Math.sin(t*1.7)*.02);
 const b=P.body;b.g.position.y=b.rest.p.y+Math.abs(Math.cos(m.ph))*.04*mv;set('head',Math.sin(t*1.1)*.03,o.look??Math.sin(t*.5)*.2*(1-mv),0);
 if(P.cape)set('cape',.12+mv*.35+Math.sin(t*3)*.04,0,0);
 if(o.throw>0)set('armR',-2.6+(1-o.throw)*3,0,.1);
 if(o.cheer){set('arm',-2.7+Math.sin(t*12)*.2,0,-.2);set('armR',-2.7-Math.sin(t*12)*.2,0,.2);}
 if(o.wave)set('arm',0,0,-2.6+Math.sin(t*10)*.3);
 if(o.point)set('armR',-1.5,0,0);
 if(o.ride){set('leg',-1.25,0,-.35);set('legR',-1.25,0,.35);}
 if(m.flash>0){m.flash-=dt;}}

/* ---------- capture cubes and badges ---------- */
export function makeCube(kind='cube'){const m=build(BB_RIGS[kind]?kind:'cube');m.root.position.y=-.15;return m;}
export function makeBadge(id){return build('badge_'+id,{scale:2.4});}
