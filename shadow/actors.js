// SILENT CONTRACT — people: the realistic skinned human (js/human3d.js) in tuxedos with bow ties, gowns, waiter jackets,
// chef whites, security with earpieces, sentries, grounds crew and underwear when stripped; hand props
// (flutes, trays, clipboards, cigarettes, violins, the silenced pistol) and a procedural pose layer: walk/run/sneak cycles, idle
// talk, drink, applaud, speech, lean on a rail, smoke, play, tray carry, cower, flee, aim, choke/strangle, drag, lying bodies, falls.
import * as THREE from '../vendor/three.module.min.js';
import {dynMat} from './world.js';
import {makeHuman,humanBone,humanHeight,humanEye,bakeHuman} from '../js/human3d.js';
const V=THREE.Vector3,PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v;
const UA=.28,LA=.26,TH=.45,SH=.45;
const M4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V(sx,sy,sz));
function rbox(w,h,d,r=.02,seg=2){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const g=new THREE.BoxGeometry(w,h,d,seg,seg,seg),p=g.attributes.position,n=g.attributes.normal,v=new V(),c=new V(),hw=w/2-r,hh=h/2-r,hd=d/2-r;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(cl(v.x,-hw,hw),cl(v.y,-hh,hh),cl(v.z,-hd,hd));v.sub(c);if(v.lengthSq()<1e-10)v.fromBufferAttribute(n,i);v.normalize();n.setXYZ(i,v.x,v.y,v.z);p.setXYZ(i,c.x+v.x*r,c.y+v.y*r,c.z+v.z*r);}return g;}
const cap=(r,len,rs=8)=>{const g=new THREE.CapsuleGeometry(r,Math.max(.001,len),3,rs);g.translate(0,-len/2,0);return g;};
const CY=(a,b,h,s=10)=>new THREE.CylinderGeometry(a,b,h,s),SP=(r,a=12,b=10,ps=0,pl=PI*2,ts=0,tl=PI)=>new THREE.SphereGeometry(r,a,b,ps,pl,ts,tl);
const lath=(pts,s=14)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),s);

const BONES=[['root',-1,0,0,0],['hips',0,0,.95,0],['spine',1,0,.08,0],['chest',2,0,.22,0],['neck',3,0,.28,0],['head',4,0,.07,0],
 ['armL',3,.19,.22,0],['foreL',6,0,-UA,0],['handL',7,0,-LA,0],['armR',3,-.19,.22,0],['foreR',9,0,-UA,0],['handR',10,0,-LA,0],
 ['thighL',1,.1,0,0],['shinL',12,0,-TH,0],['footL',13,0,-SH,0],['thighR',1,-.1,0,0],['shinR',15,0,-TH,0],['footR',16,0,-SH,0]];
const BI={};BONES.forEach((b,i)=>BI[b[0]]=i);
const BW=BONES.map(()=>new V());BONES.forEach((b,i)=>{BW[i].set(b[2],b[3],b[4]);if(b[1]>=0)BW[i].add(BW[b[1]]);});

/* ---------- looks */
const SKIN=[0xe8c0a0,0xc89070,0x8a5a3c,0xf0d0b8,0x6a4430,0xd8a888];const HAIR=[0x1a1410,0x3a2616,0x6a4a2a,0xb89058,0x8a8a8a,0x2a1a10,0xc0c0bc,0x5a2a14];
const TUX=[0x121216,0x1a1c26,0x0e1a14,0xe8e0d0,0x2a1a2a],GOWN=[0x8a1418,0x0e5a3a,0xc8a040,0x1a2a5a,0xb8b8c0,0x5a1a4a,0xd86a5a,0x101014,0xe0c8b0];
export function look(type,seed=1){let s=(seed*2654435761>>>0)%2147483646+1;const r=()=>(s=(s*16807)%2147483647)/2147483647;const pick=a=>a[r()*a.length|0];
 const base={type,skin:pick(SKIN),hair:pick(HAIR),hairS:pick(['short','short','slick','crop','bald','wavy']),female:false,face:r()};
 switch(type){
  case 'player':return{...base,skin:0xe0b494,hair:0x1a1410,hairS:'slick',jacket:0x1c1f26,shirt:0xf0f0ec,bow:0x5a1016,pants:0x1c1f26,shoes:0x0e0e10,stubble:1};
  case 'guest':{const f=r()<.5;if(f)return{...base,female:true,gown:pick(GOWN),hairS:pick(['bob','updo','long','updo']),hair:pick(HAIR),shoes:0x1a1a1a,metal:pick([0xe8c060,0xd8dce4,0xe8c060]),prop:'glass'};
   const j=pick(TUX);return{...base,jacket:j,shirt:0xf6f4ee,bow:j===0xe8e0d0?0x101010:pick([0x101010,0x101010,0x6a0e14,0x0e2a5a]),pants:j===0xe8e0d0?0x111114:j,shoes:0x0c0c0e,prop:r()<.75?'glass':0,pocket:1,metal:0xd8b060};}
  case 'waiter':return{...base,jacket:0xf2efe8,shirt:0xf8f8f4,bow:0x101010,pants:0x141418,shoes:0x0c0c0e,prop:'tray',tails:0,hairS:pick(['slick','crop','short'])};
  case 'bartender':return{...base,jacket:0x18181c,shirt:0xf8f8f4,bow:0x6a1418,pants:0x141418,shoes:0x0c0c0e,tails:0,metal:0xc0c4c8};
  case 'chef':return{...base,chefcoat:0xf6f6f2,pants:0x2e2e30,shoes:0x1a1a1a,hat:'toque',shirt:0xf8f8f4,trim:0x1a3a7a,dark:0xe0e0dc};
  case 'guard':return{...base,vestT:1,main:0x22252a,trim:0x2c3036,dark:0x1a1c1e,pants:0x26292e,shoes:0x18181a,metal:0xc8a040,hat:'cap',ear:1,hairS:'crop'};
  case 'sentry':return{...base,vestT:1,main:0x2a3038,trim:0x4a4a3a,dark:0x2e2e26,pants:0x3a3c34,shoes:0x2a2218,metal:0xd8d8d0,hat:'cap',ear:1,hairS:'crop'};
  case 'mech':return{...base,polo:1,shirt:0x2a4a6a,main:0x8a3a2a,pants:0x3a3a3c,shoes:0x3a2a1a,hat:'cap',dark:0x2a2a2a,metal:0x9a9a9a};
  case 'gardener':return{...base,polo:1,shirt:0x4a5a3a,main:0x6a5a3a,pants:0x4a4234,shoes:0x3a2a1a,hat:'cap',dark:0x2a2a2a,metal:0x9a9a9a};
  case 'somm':return{...base,jacket:0x2a1416,shirt:0xf0ece4,bow:0x5a1018,pants:0x141418,shoes:0x0c0c0e,tails:0,metal:0xd8b060};
  case 'pa':return{...base,female:true,jacket:0x16161a,shirt:0xf4f2ee,bow:0x16161a,pants:0x16161a,hairS:'bob',hair:0x2a1a10,shoes:0x101010,prop:'clip',tails:0};
  case 'musician':return{...base,jacket:0x101014,shirt:0xf6f4ee,bow:0x101010,pants:0x101014,shoes:0x0c0c0e,prop:'violin'};
  case 'vane':return{...base,skin:0xd8a888,hair:0xc8c4bc,hairS:'wavy',dbl:1,jacket:0xf2ece0,trim:0xe2d8c4,shirt:0xf8f8f4,pants:0x121214,shoes:0x0c0c0e,metal:0xd8b060,beard:0xb8b4ac,prop:'glass'};
  case 'corvo':return{...base,female:true,skin:0xe0b494,gown:0x0e5a46,trim:0x0a3a2e,hair:0x0e0c0c,hairS:'bob',metal:0xe8c060,shoes:0x101010,prop:'glass'};
  case 'under':return{...base,under:1,shirt:0xf0efe8,pants:0xb8c0d8,shoes:0x2a2a2a};}
 return base;}
// which disguise a look grants
export const DISGUISE={player:'suit',guest:'guest',vane:'guest',corvo:'guest',musician:'guest',pa:'guest',waiter:'waiter',bartender:'waiter',somm:'waiter',chef:'chef',guard:'guard',sentry:'guard',mech:'mech',gardener:'mech',under:null};
export const DNAME={suit:'YOUR SUIT',guest:'GALA GUEST',waiter:'CATERING STAFF',chef:'CHEF',guard:'SECURITY',mech:'GROUNDS CREW'};

/* ---------- outfits */
const C3=h=>new THREE.Color(h);
function outfitOf(lk){return lk.fit||(lk.under?'under':lk.gown?'gown':lk.chefcoat?'chef':lk.vestT?'tac':lk.polo||lk.overall?'work':lk.dbl?'host':lk.tails===0?'short':'tux');}
// a posed, unskinned copy for instanced crowds
export function crowdGeo(lk,rot={}){const r=new Rig(lk,null,'lo');for(const k in rot)if(r.b[k])r.b[k].rotation.set(...rot[k]);r.human.sync();
 const g=bakeHuman(r.human,r.root),P=[...g.attributes.position.array],N=[...g.attributes.normal.array],Cc=[...g.attributes.color.array],I=[...g.index.array];
 const inv=new THREE.Matrix4().copy(r.root.matrixWorld).invert(),v=new V(),nm=new THREE.Matrix3();
 for(const k in r.extras){const m=r.extras[k],e=m.geometry,M=new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld);nm.getNormalMatrix(M);const ep=e.attributes.position,en=e.attributes.normal,ec=e.attributes.color,base=P.length/3;
  for(let i=0;i<ep.count;i++){v.fromBufferAttribute(ep,i).applyMatrix4(M);P.push(v.x,v.y,v.z);v.fromBufferAttribute(en,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);Cc.push(ec.getX(i),ec.getY(i),ec.getZ(i));I.push(base+i);}}
 r.dispose();g.dispose();const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));o.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));o.setIndex(I);o.computeBoundingSphere();return o;}

/* ---------- props (plain meshes parented to bones) */
let PM=null;function propMats(){if(PM)return PM;PM={glass:new THREE.MeshStandardMaterial({color:0xe8f0f0,roughness:.05,metalness:.3,transparent:true,opacity:.55}),fizz:new THREE.MeshStandardMaterial({color:0xf0d890,roughness:.2,emissive:0x302010}),
 dark:new THREE.MeshStandardMaterial({color:0x1a1a1c,roughness:.4,metalness:.6}),silver:new THREE.MeshStandardMaterial({color:0xd8dce0,roughness:.2,metalness:.9}),paper:new THREE.MeshStandardMaterial({color:0xf0ece0,roughness:.9}),
 wood:new THREE.MeshStandardMaterial({color:0x8a3a14,roughness:.4}),ember:new THREE.MeshBasicMaterial({color:new THREE.Color(4,1.2,.3)}),white:new THREE.MeshStandardMaterial({color:0xf4f4f0,roughness:.8}),
 amber:new THREE.MeshStandardMaterial({color:0xc87a20,roughness:.1,transparent:true,opacity:.85})};return PM;}
function makeProp(kind){const m=propMats(),g=new THREE.Group();const add=(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o;};
 if(kind==='glass'){add(CY(.022,.012,.12,8),m.glass,0,.1,0);add(CY(.019,.012,.08,8),m.fizz,0,.09,0);add(CY(.003,.003,.08,4),m.glass,0,.0,0);add(CY(.025,.025,.004,8),m.glass,0,-.04,0);g.position.set(0,-.08,.04);}
 else if(kind==='whisky'){add(CY(.03,.028,.07,8),m.glass,0,0,0);add(CY(.026,.024,.03,8),m.amber,0,-.015,0);g.position.set(0,-.08,.04);}
 else if(kind==='tray'){add(CY(.2,.2,.012,18),m.silver,0,0,0);for(let i=0;i<4;i++){add(CY(.02,.012,.12,8),m.glass,Math.cos(i*1.6)*.11,.08,Math.sin(i*1.6)*.11);add(CY(.017,.012,.07,8),m.fizz,Math.cos(i*1.6)*.11,.065,Math.sin(i*1.6)*.11);}g.position.set(0,-.07,.02);}
 else if(kind==='clip'){add(new THREE.BoxGeometry(.2,.28,.012),m.wood,0,0,0);add(new THREE.BoxGeometry(.18,.24,.004),m.paper,0,-.01,.008);g.position.set(0,-.1,.03);g.rotation.set(-.3,0,.2);}
 else if(kind==='cig'){add(CY(.004,.004,.07,4),m.white,0,0,0,0,0,PI/2);add(SP(.005,4,3),m.ember,-.036,0,0);g.position.set(0,-.08,.03);}
 else if(kind==='violin'){add(new THREE.SphereGeometry(.12,10,8),m.wood,0,0,0).scale.set(.75,1.4,.32);add(new THREE.BoxGeometry(.03,.28,.02),m.dark,0,.26,0);g.position.set(.08,.1,.12);g.rotation.set(-1.2,.2,1.3);}
 else if(kind==='pistol'){add(new THREE.BoxGeometry(.035,.05,.2),m.dark,0,0,.05);add(new THREE.BoxGeometry(.03,.1,.04),m.dark,0,-.06,-.02,-.25,0,0);add(CY(.016,.016,.16,8),m.dark,0,.005,.23,PI/2,0,0);g.position.set(0,-.08,.02);g.rotation.set(-PI/2,0,0);}
 else if(kind==='wire'){add(new THREE.TorusGeometry(.04,.004,4,10),m.silver,0,0,0);g.position.set(0,-.08,.03);}
 else if(kind==='coin'){add(CY(.012,.012,.003,10),new THREE.MeshStandardMaterial({color:0xd8b048,metalness:.9,roughness:.25}),0,0,0,PI/2,0,0);g.position.set(0,-.08,.03);}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}

/* ---------- the rig */
const tE=new THREE.Euler(),tq=new THREE.Quaternion();
/* ---------- people: the realistic skinned human (js/human3d.js) wears the outfit; bow ties, pocket squares, tails, gown
   skirts, hats, earpieces and jewellery are small rigid pieces on the rig's pivots */
const IRIS=[0x4a2e18,0x3a6a8a,0x4a6a3a,0x2a1a10,0x6a5030];
function humanOpts(lk,lod){const fit=outfitOf(lk),K=lk.female?'f':'m';
 const o={body:K,lod,skin:lk.skin,hair:lk.beard&&lk.hairS==='bald'?lk.beard:lk.hair,hairStyle:lk.hairS==='bald'?'bald':['long','bob','wavy'].includes(lk.hairS)?'long':'crop',
  iris:IRIS[Math.floor((lk.face??.5)*IRIS.length)%IRIS.length],pants:lk.pants??0x1a1a1e,boots:lk.shoes??0x0c0c0e,bootH:humanBone(K,'footL').h[1]+.05,sleeve:'long'};
 if(fit==='tux'||fit==='short'||fit==='host'){o.jacket=lk.jacket??0x18181c;o.shirt=lk.shirt??0xf2f0ea;o.tuck=true;if(fit==='host')o.jacketV=.1;
  const a=C3(o.jacket),b=C3(o.pants);if(Math.abs(a.r-b.r)+Math.abs(a.g-b.g)+Math.abs(a.b-b.b)<.25)o.pants=b.multiplyScalar(.6).getHex();}
 else if(fit==='chef'){o.shirt=lk.chefcoat;o.pants=lk.pants;}
 else if(fit==='tac'){o.shirt=lk.main;o.vest=lk.dark??lk.trim;o.belt=0x111112;o.tuck=true;o.gloves=lk.dark;o.boots=lk.shoes;o.bootH=undefined;}
 else if(fit==='work'){o.shirt=lk.shirt;o.sleeve='short';o.belt=lk.dark??0x2a2a2a;o.tuck=true;o.boots=lk.shoes;o.bootH=undefined;}
 else if(fit==='gown'){o.shirt=lk.gown;o.sleeve='none';o.pants=lk.gown;o.tuck=true;}
 else if(fit==='under'){o.shirt=lk.shirt;o.sleeve='none';o.shorts=true;o.tuck=true;}
 return o;}
function mergeColoured(list){let n=0;for(const p of list)n+=p.g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let k=0;
 for(const p of list){const pa=p.g.attributes.position.array;pos.set(pa,k*3);nor.set(p.g.attributes.normal.array,k*3);for(let i=0;i<pa.length/3;i++){col[(k+i)*3]=p.c.r;col[(k+i)*3+1]=p.c.g;col[(k+i)*3+2]=p.c.b;}k+=pa.length/3;p.g.dispose();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));return g;}
// pieces in pivot space; positions come from this body's joints (j) and are checked against renders
function extrasOf(lk,K){const P={hips:[],chest:[],head:[]},fit=outfitOf(lk),f=K==='f';
 const add=(k,g,col,m)=>{g=g.clone();if(m)g.applyMatrix4(m);if(g.index)g=g.toNonIndexed();P[k].push({g,c:C3(col)});};
 const j=n=>humanBone(K,n).h,ch=j('chest'),hp=j('hips'),hd=j('head'),crown=humanHeight(K)-hd[1];
 const rel=(k,x,y,z)=>{const b=k==='chest'?ch:k==='hips'?hp:hd;return[x-b[0],y-b[1],z-b[2]];};
 const at=(k,g,col,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{const r=rel(k,x,y,z);add(k,g,col,M4(r[0],r[1],r[2],rx,ry,rz,sx,sy,sz));};
 // throat and chest front of each body (absolute rest-space coordinates)
 const T=f?{y:1.302,z:.083}:{y:1.437,z:.099};
 if(lk.bow&&fit!=='gown'){for(const s of[-1,1])at('chest',new THREE.ConeGeometry(.022,.04,4),lk.bow,s*.02,T.y,T.z,0,0,s*PI/2);at('chest',new THREE.SphereGeometry(.011,6,5),lk.bow,0,T.y,T.z+.004);}
 if(lk.pocket&&!f)at('chest',new THREE.BoxGeometry(.05,.022,.01),0xf6f4ee,.1,1.355,.122,-.1);
 if(fit==='tux'&&!f)for(const s of[-1,1])at('hips',new THREE.BoxGeometry(.13,.46,.014),lk.jacket,s*.07,.72,-.135+(s>0?0:0),.07,s*.12,0);
 if(fit==='chef'&&!f)for(const s of[-1,1])for(let i=0;i<3;i++)at('chest',new THREE.SphereGeometry(.009,6,4),lk.trim??0x1a3a7a,s*.055,1.38-i*.075,.125-i*.004);
 if(fit==='gown'){const top=hp[1]+.085,len=top-.03;at('hips',new THREE.CylinderGeometry(.158,.36,len,18,1,true),lk.gown,0,top-len/2,f?.022:.01,0,0,0,1,1,.86);
  if(lk.metal)at('chest',new THREE.TorusGeometry(.055,.005,5,18),lk.metal,0,T.y-.012,T.z-.045,PI/2-.45);}
 if(lk.hairS==='updo')at('head',new THREE.SphereGeometry(.052,10,8),lk.hair,0,hd[1]+crown-.07,hd[2]-.11);
 if(lk.hat==='cap'){const c=fit==='work'?lk.main:lk.dark??0x1a1c1e;at('head',new THREE.SphereGeometry(.104,14,8,0,PI*2,0,PI*.5),c,0,hd[1]+crown-.1,hd[2]-.012,0,0,0,1,.95,1.1);
  at('head',new THREE.BoxGeometry(.15,.012,.09),c,0,hd[1]+crown-.093,hd[2]+.105,-.15);}
 if(lk.hat==='toque'){at('head',new THREE.CylinderGeometry(.095,.1,.12,16),0xf8f8f4,0,hd[1]+crown+.0,hd[2]-.008);at('head',new THREE.SphereGeometry(.12,14,8),0xf8f8f4,0,hd[1]+crown+.09,hd[2]-.008,0,0,0,1,.65,1);}
 if(lk.ear){const e=humanEye(K,'R');at('head',new THREE.SphereGeometry(.008,6,4),0x111111,e[0]-.052,e[1]-.01,e[2]-.075);at('head',new THREE.CylinderGeometry(.0018,.0018,.12,4),0xd8d8d0,e[0]-.05,e[1]-.075,e[2]-.085,.15);}
 const out={};for(const k in P)if(P[k].length){const m=new THREE.Mesh(mergeColoured(P[k]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.05}));m.castShadow=true;out[k]=m;}return out;}
const LINK=r=>({hips:r.b.hips,spine:r.b.spine,chest:r.b.chest,neck:r.b.neck,head:r.b.head,armL:r.b.armL,foreL:r.b.foreL,handL:r.b.handL,armR:r.b.armR,foreR:r.b.foreR,handR:r.b.handR,
 legL:r.b.thighL,kneeL:r.b.shinL,footL:r.b.footL,legR:r.b.thighR,kneeR:r.b.shinR,footR:r.b.footR});
export class Rig{
 constructor(lk,cloth,lod='hi'){this.root=new THREE.Group();this.cloth=cloth;this.lod=lod;
  // the game's per-character light (sun in or out, ambient, sky share) reaches the human's materials through shade()
  this.U={sun:{value:1},amb:{value:new THREE.Color(0,0,0)},sky:{value:1}};const U=this.U;
  this.shade=sh=>{sh.uniforms.uSun=U.sun;sh.uniforms.uAmb=U.amb;sh.uniforms.uSkyK=U.sky;
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uSun,uSkyK;uniform vec3 uAmb;')
    .replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=uSun;'))
    .replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\n irradiance=irradiance*uSkyK+uAmb*(.8+.2*normal.y);');};
  const bones=BONES.map(b=>{const o=new THREE.Bone();o.name=b[0];o.position.set(b[2],b[3],b[4]);return o;});BONES.forEach((b,i)=>{if(b[1]>=0)bones[b[1]].add(bones[i]);});this.bones=bones;this.b={};for(const o of bones)this.b[o.name]=o;
  this.mesh=new THREE.Group();this.mesh.add(bones[0]);this.root.add(this.mesh);
  this.props={};this.phase=Math.random()*6;this.t=Math.random()*20;this.hy=.95;this.cur={};this.lie=0;this.fallV=0;this.ghost=null;this.scale=1;
  this.dress(lk);}
 dress(lk){this.lk=lk;if(this.human){this.mesh.remove(this.human.root);this.human.dispose();}for(const k in this.extras||{}){const m=this.extras[k];m.parent?.remove(m);m.geometry.dispose();m.material.dispose();}
  const K=lk.female?'f':'m';const hu=makeHuman({...humanOpts(lk,this.lod),shade:this.shade,shadeKey:'sc'});this.human=hu;this.mesh.add(hu.root);hu.link(LINK(this));
  this.hip0=this.b.hips.position.y;this.hk=this.hip0/.95;this.scale=humanEye(K)[1]/1.63;// head height relative to the old cast (hit spheres use it)
  const X=extrasOf(lk,K);this.extras=X;if(X.hips)this.b.hips.add(X.hips);if(X.chest)this.b.chest.add(X.chest);if(X.head)this.b.head.add(X.head);
  // held props hang along this hand's rest direction
  const hd=s=>new V().fromArray(humanBone(K,'hand'+s).h).sub(new V().fromArray(humanBone(K,'fore'+s).h)).normalize();this.handQ={L:new THREE.Quaternion().setFromUnitVectors(new V(0,-1,0),hd('L')),R:new THREE.Quaternion().setFromUnitVectors(new V(0,-1,0),hd('R'))};
  if(this.ghost){const gm=this.ghost.material,vis=this.ghost.visible;this.ghost=null;this.makeGhost(gm).visible=vis;}
  this.setProp(lk.prop||null);}
 setLook(lk){this.dress(lk);}
 setProp(kind,hand='R'){for(const k in this.props){this.props[k].parent?.remove(this.props[k]);}this.props={};if(!kind)return;const p=makeProp(kind);const s=kind==='tray'||kind==='clip'||kind==='violin'?'L':hand;
  const g=new THREE.Group();g.quaternion.copy(this.handQ[s]);g.add(p);this.b['hand'+s].add(g);this.props[kind]=g;this.propKind=kind;}
 // x-ray silhouette for instinct vision (shares the human's skeleton)
 makeGhost(mat){if(this.ghost){this.ghost.material=mat;return this.ghost;}const m=this.human.mesh,g=new THREE.SkinnedMesh(m.geometry,mat);g.bind(m.skeleton,m.bindMatrix);g.frustumCulled=false;g.renderOrder=20;m.add(g);this.ghost=g;return g;}
 light(sun,amb,sky){this.U.sun.value=sun;this.U.amb.value.setRGB(amb[0],amb[1],amb[2]);this.U.sky.value=sky;}
 dispose(){this.human.dispose();for(const k in this.extras){this.extras[k].geometry.dispose();this.extras[k].material.dispose();}}
 pose(dt,st){this._pose(dt,st);this.human.sync();}
 // st: {spd, mode, act, aim(0..1), pitch, crouch, t (act time), lie(0..1), lieFace(1 back/-1 front)}
 _pose(dt,st){const B=this.b,k=Math.min(1,dt*10);this.t+=dt;const t=this.t;const spd=st.spd||0,moving=spd>.2,run=spd>3.4,cr=st.crouch?1:0,act=st.act||'idle';
  const R=(n,x,y=0,z=0,kk=k)=>{const c=this.cur[n]||(this.cur[n]=[0,0,0]);c[0]+=(x-c[0])*kk;c[1]+=(y-c[1])*kk;c[2]+=(z-c[2])*kk;B[n].rotation.set(c[0],c[1],c[2]);};
  // ---- lying (KO / dead / dragged): body pivots onto the floor
  const lieT=st.lie?1:0;this.lie+=(lieT-this.lie)*Math.min(1,dt*(st.lie?5:3));const L=this.lie;
  if(L>.02){const face=st.lieFace||1;this.mesh.rotation.x=-PI/2*L*face;this.mesh.position.set(0,.16*L,0);
   const drag=act==='dragged';B.hips.position.y=this.hip0;R('hips',0,0,0);R('spine',0,0,0);R('chest',0,0,0);R('neck',drag?.3:-.1*face,drag?0:.6,0);R('head',0,0,0);
   if(drag){R('armL',PI*.92,0,-.15);R('armR',PI*.92,0,.15);R('foreL',-.1,0,0);R('foreR',-.1,0,0);}else{R('armL',.2,0,.5+Math.sin(this.phase)*.2);R('armR',-.1,0,-.7);R('foreL',-.5,0,0);R('foreR',-.2,0,0);}
   R('thighL',.1,0,.12);R('thighR',-.2,0,-.08);R('shinL',.15,0,0);R('shinR',.5,0,0);R('footL',-.4,0,0);R('footR',-.3,0,0);R('handL',0,0,0);R('handR',0,0,0);return;}
  this.mesh.rotation.x=0;this.mesh.position.set(0,0,0);
  // ---- locomotion
  const rate=run?PI*spd/1.9:PI*spd/(cr?1.1:1.35);if(moving)this.phase+=dt*rate;const ph=this.phase,amp=moving?Math.min(1,spd/(run?5:2.4))*(run?1:.75):0;
  let hy=.95-cr*.3-(moving?Math.abs(Math.sin(ph))*.035*amp:Math.sin(t*1.7)*.003);if(act==='cower')hy=.5;if(act==='lean')hy=.93;if(act==='sit')hy=.56;this.hy+=(hy-this.hy)*k;B.hips.position.y=this.hy*this.hk;
  R('hips',0,Math.sin(ph)*.1*amp,Math.sin(ph)*.035*amp);
  const lean=(run?.22:moving?.04:0)+cr*.35+(act==='lean'?.75:0)+(act==='cower'?.6:0)+(act==='fix'?.12:0);
  R('spine',lean*.6,-Math.sin(ph)*.08*amp,0);R('chest',lean*.4-(st.pitch||0)*.3*(st.aim||0),-Math.sin(ph)*.05*amp+(st.aim?.25:0),0);
  // legs
  for(const[s,o]of[['L',0],['R',PI]]){const p=ph+o;let th=-Math.sin(p)*amp*(run?.9:.6),kn=Math.max(0,Math.sin(p+1.3))*amp*(run?1.6:1.1)+.04,ft=moving?Math.min(0,Math.sin(p+.4))*.3*amp:0;
   if(!moving){th=s==='L'?-.04:.06;kn=.05;}if(cr){th-=.75;kn+=1.25;ft-=.4;}
   if(act==='cower'){th=-1.5;kn=2.4;ft=-.7;}if(act==='lean'){th=-.4;kn=.12;}if(act==='sit'){th=-1.42;kn=1.5+(s==='L'?Math.sin(t*.8)*.15:Math.sin(t*.8+2)*.15);ft=-.1;}if(act==='kneel'){th=s==='L'?-1.4:-.1;kn=s==='L'?1.4:1.9;ft=s==='L'?0:-.3;}
   R('thigh'+s,th,0,s==='L'?.03:-.03);R('shin'+s,kn,0,0);R('foot'+s,ft,0,0);}
  // arms: default swing, then act overrides
  let aL=[Math.sin(ph)*.45*amp+.05,0,.08],aR=[-Math.sin(ph)*.45*amp+.05,0,-.08],fL=[-.15-.4*amp*(run?1.4:1),0,0],fR=[-.15-.4*amp*(run?1.4:1),0,0],hd=[0,Math.sin(t*.4)*.18,0],hL=[0,0,0],hR=[0,0,0];
  const gest=(s,f)=>Math.sin(t*f+s)*.5+.5;
  switch(act){
   case 'talk':aR=[-.35-gest(0,1.7)*.5,.2,-.15];fR=[-.9-gest(1,2.3)*.6,0,0];aL=[.05,0,.1];hd=[Math.sin(t*1.3)*.08,Math.sin(t*.7)*.3,0];break;
   case 'drink':{const sip=Math.max(0,Math.sin(t*.5))**6;aR=[-.5-sip*.6,.15,-.15];fR=[-1.7-sip*.4,0,0];hR=[-.2+sip*.4,0,0];hd=[-sip*.3,Math.sin(t*.6)*.25,0];break;}
   case 'tray':aL=[-.35,0,.12];fL=[-1.45,0,0];hL=[0,0,PI/2*0];break;
   case 'clip':aL=[-.4,0,.15];fL=[-1.3,.3,0];aR=[-.2,0,-.1];fR=[-.9,0,0];hd=[.25,0,0];break;
   case 'applaud':{const c=Math.sin(t*14);aL=[-.7,-.35,.15];aR=[-.7,.35,-.15];fL=[-1.3,0,-.4+c*.15];fR=[-1.3,0,.4-c*.15];break;}
   case 'speech':aR=[-1.6-gest(0,1.1)*.4,.2,-.25];fR=[-.5,0,0];aL=[-.4-gest(2,.9)*.6,-.2,.2];fL=[-1-gest(3,1.4)*.4,0,0];hd=[-.1,Math.sin(t*.5)*.4,0];break;
   case 'lean':aL=[-1.25,0,.25];aR=[-1.25,0,-.25];fL=[-.6,0,0];fR=[-.6,0,0];hd=[-.3,Math.sin(t*.3)*.3,0];break;
   case 'smoke':{const p=Math.max(0,Math.sin(t*.45))**4;aR=[-.4-p*.5,.2,-.2];fR=[-1.2-p*1,0,0];aL=[-.2,.3,.25];fL=[-1.5,0,0];hd=[p*-.1,.3,0];break;}
   case 'play':{const bow=Math.sin(t*3.2);aL=[-1.1,-.6,.35];fL=[-1.4,0,0];aR=[-.6+bow*.25,.6,-.5];fR=[-1.3+bow*.4,0,0];hd=[.15,.35,-.25];break;}
   case 'cower':aL=[-2.4,0,.4];aR=[-2.4,0,-.4];fL=[-2,0,0];fR=[-2,0,0];hd=[.5,0,0];break;
   case 'flee':aL=[-1.9+Math.sin(ph)*.3,0,.4];aR=[-1.9-Math.sin(ph)*.3,0,-.4];fL=[-1.6,0,0];fR=[-1.6,0,0];break;
   case 'fix':aL=[-1.5,0,.15];aR=[-1.7+Math.sin(t*5)*.15,0,-.15];fL=[-.6,0,0];fR=[-.5+Math.sin(t*6)*.2,0,0];hd=[0,0,0];break;
   case 'use':aL=[-1.2,0,.15];aR=[-1.3,0,-.15];fL=[-.6,0,0];fR=[-.6,0,0];hd=[.25,0,0];break;
   case 'look':hd=[0,Math.sin(t*1.2)*.9,0];aR=[-.2,0,-.1];break;
   case 'choke':aL=[-1.3,-.6,.3];aR=[-1.5,.5,-.3];fL=[-1.8,0,0];fR=[-1.5,0,0];hd=[.2,0,0];break;
   case 'victim':aL=[-1.6,.3,.5];aR=[-1.6,-.3,-.5];fL=[-1.6,0,0];fR=[-1.6,0,0];hd=[-.5,Math.sin(t*20)*.1,0];break;
   case 'clutch':aL=[-.9,-.4,.3];aR=[-.9,.4,-.3];fL=[-2.1,0,0];fR=[-2.1,0,0];hd=[-.35,Math.sin(t*9)*.15,0];break;
   case 'flail':{const f=t*14;aL=[-2.5+Math.sin(f)*.6,0,.8];aR=[-2.5+Math.cos(f)*.6,0,-.8];fL=[-.5,0,0];fR=[-.5,0,0];break;}
   case 'drag':aL=[-.9,0,.2];aR=[-.9,0,-.2];fL=[-.3,0,0];fR=[-.3,0,0];break;
   case 'throw':{const p=cl(st.t*3,0,1);aR=[-2.6+p*2.2,.2,-.2];fR=[-.6+p*.4,0,0];break;}
   case 'search':aR=[-.6,.1,-.1];fR=[-.6,0,0];hd=[0,Math.sin(t*1.4)*.9,0];break;
   case 'sit':aL=[-.15,0,.35];aR=[-.15,0,-.35];fL=[-.4,0,0];fR=[-.4,0,0];hd=[-.15,Math.sin(t*.4)*.4,0];break;
   case 'shock':{const j=t*40;aL=[-1.2+Math.sin(j)*.4,0,.9+Math.cos(j*1.3)*.3];aR=[-1.2+Math.cos(j)*.4,0,-.9];fL=[-.8+Math.sin(j*1.7)*.4,0,0];fR=[-.8,0,0];hd=[-.4+Math.sin(j*.9)*.2,Math.sin(j)*.2,0];break;}
   case 'kneel':aL=[-.6,0,.2];aR=[-.7,0,-.2];fL=[-.8,0,0];fR=[-.8,0,0];hd=[.5,0,0];break;}
  if(st.aim>.05){const a=st.aim,p=st.pitch||0;aR=[-PI/2-p+.05,.25,-.05].map((v,i)=>v*a+aR[i]*(1-a));fR=[-.05,0,0].map((v,i)=>v*a+fR[i]*(1-a));aL=[-PI/2-p+.2,-.5,.2].map((v,i)=>v*a+aL[i]*(1-a));fL=[-.6,0,0].map((v,i)=>v*a+fL[i]*(1-a));hd=[p*.6,0,0];}
  R('armL',...aL);R('armR',...aR);R('foreL',...fL);R('foreR',...fR);R('handL',...hL);R('handR',...hR);R('neck',hd[0]*.4,hd[1]*.5,hd[2]);R('head',hd[0]*.6,hd[1]*.5,hd[2]);}
}
export {makeProp};
