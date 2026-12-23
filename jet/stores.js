// VANTAGE — stores: the weapons catalogue, each jet's pylons and preset loadouts, and three.js models of every store
// (missiles, guided and free-fall bombs, rocket pods, drop tanks, the jammer pod) built from lathe profiles.
import * as THREE from '../vendor/three.module.min.js';
import {hazeMat} from '../sky/world.js';
const PI=Math.PI;

/* ================= catalogue ================= */
// cls: what it locks (air, ground, ship); kind: how the ordnance flies; per: rounds on one pylon; kg: weight on one pylon
export const WPN={
 fang:{id:'fang',name:'FANG SR-4',short:'SRM',cls:'air',kind:'ir',per:1,kg:90,range:4200,cone:.21,lockT:.9,desc:'Short-range heat seeker. Fire and forget; flares can fool it.'},
 lance:{id:'lance',name:'LANCE MR-7',short:'MRM',cls:'air',kind:'rad',per:1,kg:160,range:9500,cone:.32,lockT:1.5,desc:'Radar-guided, long reach. Ignores flares; beat it with a hard turn.'},
 spear:{id:'spear',name:'SPEAR AGM-3',short:'AGM',cls:'ground',kind:'agm',per:1,kg:210,range:6500,cone:.3,lockT:1.1,desc:'TV-guided missile for radars, SAMs, armour and boats.'},
 tide:{id:'tide',name:'TIDEBREAKER AS-2',short:'ASM',cls:'ship',kind:'ash',per:1,kg:520,range:14000,cone:.45,lockT:1.4,desc:'Sea-skimming anti-ship missile. Two will sink a destroyer.'},
 hammer:{id:'hammer',name:'HAMMER GB-2',short:'GBU',cls:'ground',kind:'gbu',per:1,kg:500,range:6000,cone:.55,lockT:1.0,desc:'500 kg laser-guided bomb. Lock the target, release, it steers itself.'},
 iron:{id:'iron',name:'IRON MK-5 ×3',short:'BOMB',cls:'free',kind:'bomb',per:3,kg:700,desc:'Three free-fall bombs on a rack. Dive and put the pipper on the target.'},
 storm:{id:'storm',name:'STORM RP-19',short:'RKT',cls:'free',kind:'rkt',per:19,kg:280,desc:'Pod of 19 unguided rockets. Ripple them into convoys and boats.'},
 tank:{id:'tank',name:'DROP TANK',short:'TANK',cls:'fuel',kind:'tank',per:1,kg:1100,fuel:.45,desc:'+45% fuel. Jettisoned automatically once it runs dry.'},
 ecm:{id:'ecm',name:'GHOST ECM POD',short:'ECM',cls:'pod',kind:'ecm',per:1,kg:110,desc:'Jams radar: SAMs and radar missiles track you badly.'}};
export const SELECTABLE=['fang','lance','spear','tide','hammer','iron','storm'];

// each jet's pylons as symmetric pairs; idx = hardpoints in PLANE_META[type].msl order
export const STATIONS={
 kestrel:[{n:'WINGTIPS',idx:[0,1],o:['fang','lance']},{n:'OUTER',idx:[2,3],o:['fang','lance','spear','storm','iron','none']},
  {n:'MIDDLE',idx:[4,5],o:['lance','spear','hammer','tide','iron','storm','none']},{n:'INNER',idx:[6,7],o:['tank','hammer','iron','tide','storm','none']},{n:'CENTRE',idx:[8],o:['ecm','tank','none']}],
 lancet:[{n:'OUTER',idx:[0,1],o:['fang','lance','none']},{n:'INNER',idx:[2,3],o:['fang','lance','hammer','iron','tank','none']},
  {n:'FWD BODY',idx:[4,5],o:['lance','fang','none']},{n:'AFT BODY',idx:[6,7],o:['lance','hammer','iron','none']},{n:'CENTRE',idx:[8],o:['tank','ecm','none']}],
 warden:[{n:'WINGTIPS',idx:[0,1],o:['fang','ecm','none']},{n:'OUTER',idx:[2,3],o:['storm','spear','iron','none']},
  {n:'MIDDLE',idx:[4,5],o:['hammer','iron','storm','spear','tide','none']},{n:'INNER',idx:[6,7],o:['hammer','iron','storm','tank','tide','none']},{n:'CENTRE',idx:[8],o:['tank','iron','none']}]};
export const PRESETS={
 kestrel:{'AIR SWEEP':['fang','fang','lance','tank','ecm'],'PRECISION STRIKE':['fang','spear','hammer','tank','ecm'],'SEAD':['fang','spear','spear','tank','ecm'],'ANTI-SHIP':['fang','fang','tide','tank','ecm'],'MUD MOVER':['fang','storm','iron','tank','ecm']},
 lancet:{'AIR SUPERIORITY':['fang','lance','lance','lance','tank'],'LONG REACH':['lance','lance','lance','lance','tank'],'STRIKE EAGLE':['fang','hammer','lance','hammer','tank'],'DOGFIGHT':['fang','fang','fang','none','ecm']},
 warden:{'CLOSE SUPPORT':['fang','storm','iron','hammer','tank'],'TANK BUSTER':['fang','spear','spear','hammer','tank'],'ANTI-SHIP':['ecm','spear','tide','tide','tank'],'RIPPLE':['fang','storm','storm','storm','iron']}};
export const DEFAULT_PRESET={kestrel:'AIR SWEEP',lancet:'AIR SUPERIORITY',warden:'CLOSE SUPPORT'};
export function presetLoad(type,name){const p=(PRESETS[type]||{})[name];return p?p.slice():STATIONS[type].map(s=>s.o[0]);}
// expand a loadout (one choice per station pair) into per-hardpoint stores
export function expand(type,load){const out=[];STATIONS[type].forEach((st,i)=>{const w=load[i];if(!w||w==='none')return;for(const h of st.idx)out.push({hp:h,w,n:WPN[w].per});});return out;}
export function loadKg(stores){let kg=0;for(const s of stores){const W=WPN[s.w];kg+=W.per?W.kg*(s.n/W.per):0;}return kg;}

/* ================= models ================= */
let MT=null;
function mats(){if(MT)return MT;const m=(c,r=.45,me=.25)=>hazeMat(new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:me}),'st'+c);
 MT={white:m(0xe4e2da,.42,.15),olive:m(0x4f5638,.6,.2),grey:m(0x8e959b,.45,.35),dark:m(0x1d1f23,.5,.5),seeker:new THREE.MeshPhysicalMaterial({color:0x10161c,roughness:.05,metalness:.3,clearcoat:1}),
  yellow:m(0xd2a924,.5,.1),brown:m(0x6e4b2a,.6,.1),blue:m(0x3b5d8a,.5,.1),steel:m(0xa7adb3,.3,.85),tank:m(0x7d858c,.4,.4)};return MT;}
// solid of revolution along -Z (nose) from [z, r] pairs listed tail to nose
function lathe(prof,seg=16){const g=new THREE.LatheGeometry(prof.map(([z,r])=>new THREE.Vector2(Math.max(.0005,r),z)),seg);g.rotateX(-PI/2);return g;}
function fins(g,mat,z,span,chord,n=4,rot=PI/4,th=.012,sweep=.3){for(let i=0;i<n;i++){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(span,chord*sweep);s.lineTo(span,chord*sweep+chord*.45);s.lineTo(0,chord);s.closePath();
  const geo=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:false});geo.translate(0,0,-th/2);const f=new THREE.Mesh(geo,mat);f.rotation.set(PI/2,0,0);const h=new THREE.Group();h.add(f);f.position.z=z-chord/2;
  // the fin lies in the XZ plane pointing +X; spin the holder about Z
  h.rotation.z=rot+i*2*PI/n;g.add(h);}}
function band(g,mat,z,r,w=.08){const b=new THREE.Mesh(new THREE.CylinderGeometry(r*1.004,r*1.004,w,16,1,true).rotateX(PI/2),mat);b.position.z=z;g.add(b);}
function mk(geo,mat){const m=new THREE.Mesh(geo,mat);m.castShadow=true;return m;}
const BUILD={
 fang(){const M=mats(),g=new THREE.Group(),r=.064;g.add(mk(lathe([[-1.45,0],[-1.45,r],[1.18,r],[1.32,r*.8],[1.42,r*.45],[1.46,0]]),M.white));
  const sk=mk(new THREE.SphereGeometry(r*.82,12,8,0,PI*2,0,PI/2).rotateX(-PI/2),M.seeker);sk.position.z=-1.38;g.add(sk);band(g,M.yellow,-.8,r);band(g,M.brown,-.2,r,.1);
  fins(g,M.dark,1.25,.2,.32);fins(g,M.dark,-.95,.12,.2,4,PI/4,.01,.15);return {g,r};},
 lance(){const M=mats(),g=new THREE.Group(),r=.09;g.add(mk(lathe([[-1.82,0],[-1.82,r],[1.2,r],[1.5,r*.78],[1.72,r*.4],[1.86,0]]),M.white));band(g,M.yellow,-.6,r);band(g,M.brown,.2,r,.12);
  fins(g,M.white,0,.17,.8,4,PI/4,.012,.6);fins(g,M.dark,1.6,.2,.3);return {g,r};},
 spear(){const M=mats(),g=new THREE.Group(),r=.15;g.add(mk(lathe([[-1.25,0],[-1.25,r*.8],[-1.1,r],[1.05,r],[1.25,r*.92]]),M.olive));
  const sk=mk(new THREE.SphereGeometry(r*.96,14,8,0,PI*2,0,PI/2).rotateX(-PI/2),M.seeker);sk.position.z=-1.1;g.add(sk);band(g,M.yellow,-.55,r);
  fins(g,M.olive,.05,.28,1.0,4,PI/4,.015,.5);fins(g,M.dark,1.05,.18,.3);return {g,r};},
 tide(){const M=mats(),g=new THREE.Group(),r=.17;g.add(mk(lathe([[-2.0,0],[-2.0,r],[1.4,r],[1.8,r*.7],[2.05,0]]),M.grey));
  const it=mk(lathe([[-.2,.06],[-.2,.08],[.6,.08],[.7,.02]],10),M.dark);it.position.set(0,-r*.9,0);g.add(it);band(g,M.yellow,-.9,r);
  fins(g,M.grey,-.2,.45,.5,2,0,.02,.3);fins(g,M.dark,1.75,.24,.36);return {g,r};},
 hammer(){const M=mats(),g=new THREE.Group(),r=.23;g.add(mk(lathe([[-1.25,.12],[-1.25,r*.8],[-.6,r],[.7,r],[1.15,r*.55],[1.6,.09],[1.95,.07]]),M.olive));
  const sk=mk(lathe([[1.6,.11],[1.6,.15],[1.9,.12],[2.05,.0]],12),M.steel);g.add(sk);band(g,M.yellow,1.1,r*.7);
  fins(g,M.steel,-1.55,.16,.26,4,0,.012,.2);fins(g,M.olive,1.05,.32,.5,4,PI/4,.015,.4);g.position.z=0;return {g,r};},
 iron(){const M=mats(),g=new THREE.Group(),r=.17;const rack=mk(new THREE.BoxGeometry(.18,.16,1.7),M.dark);rack.position.y=.02;g.add(rack);
  const one=()=>{const b=new THREE.Group();b.add(mk(lathe([[-1.0,.04],[-.9,r*.75],[-.4,r],[.55,r],[.95,r*.55],[1.05,0]]),M.olive));band(b,M.yellow,-.75,r*.98);fins(b,M.olive,.95,.15,.32,4,PI/4,.01,.2);return b;};
  for(const[x,y]of[[-.19,-.12],[.19,-.12],[0,-.42]]){const b=one();b.position.set(x,y,0);g.add(b);b.userData.bomb=true;}return {g,r:.08,rack:true};},
 storm(){const M=mats(),g=new THREE.Group(),r=.2;g.add(mk(lathe([[-1.05,r*.92],[-1.0,r],[.95,r],[1.05,r*.92]]),M.grey));
  const face=new THREE.Mesh(new THREE.CircleGeometry(r*.9,24),M.dark);face.position.z=-1.06;face.rotation.y=PI;g.add(face);
  for(let i=0;i<7;i++){const a=i/7*PI*2;const h=new THREE.Mesh(new THREE.CircleGeometry(.03,8),M.steel);h.position.set(i?Math.cos(a)*.11:0,i?Math.sin(a)*.11:0,-1.07);h.rotation.y=PI;g.add(h);}
  band(g,M.brown,-.6,r,.1);return {g,r};},
 tank(){const M=mats(),g=new THREE.Group(),r=.32;g.add(mk(lathe([[-1.8,0],[-1.7,r*.45],[-1.1,r*.92],[-.4,r],[.6,r],[1.35,r*.7],[1.8,.04]],18),M.tank));fins(g,M.tank,1.45,.18,.32,3,PI/2,.012,.4);return {g,r};},
 ecm(){const M=mats(),g=new THREE.Group(),r=.13;g.add(mk(lathe([[-1.15,0],[-1.05,r*.8],[-.8,r],[.85,r],[1.1,r*.6],[1.18,0]]),M.grey));
  for(const z of[-.7,.8]){const a=mk(new THREE.BoxGeometry(.02,.2,.12),M.dark);a.position.set(0,-r-.08,z);g.add(a);}band(g,M.dark,-1.0,r*.8,.06);return {g,r};}};
export function storeMesh(w){const b=BUILD[w]();b.g.userData.w=w;b.g.userData.r=b.r;b.g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return b.g;}
// in-flight bodies (a single bomb off a rack, a rocket)
export function flightMesh(w){if(w==='iron'){const g=storeMesh('iron');const b=g.children.find(c=>c.userData.bomb);const one=b.clone();one.position.set(0,0,0);return one;}
 if(w==='rkt'){const M=mats(),g=new THREE.Group();g.add(mk(lathe([[-.6,0],[-.6,.035],[.5,.035],[.6,.0]],8),M.grey));fins(g,M.dark,.55,.05,.12,4,PI/4,.006,.2);return g;}
 return storeMesh(w);}
// hang the stores on a Blender airframe; returns the store records with their meshes
export function hang(root,type,stores,hpts){const out=[];for(const s of stores){const p=hpts[s.hp];const m=storeMesh(s.w);const r=m.userData.r||.1;m.position.set(p[0],p[1]-r,p[2]);
  if(s.w==='fang'&&type==='kestrel'&&s.hp<2)m.position.y=p[1];root.add(m);out.push(Object.assign({},s,{mesh:m,max:s.n}));}return out;}
// show the right number of bombs on a rack
export function showCount(st){if(st.w==='iron'){let k=0;for(const c of st.mesh.children)if(c.userData.bomb){c.visible=k<st.n;k++;}st.mesh.visible=true;}else if(st.w==='storm'||st.w==='tank'||st.w==='ecm')st.mesh.visible=true;else st.mesh.visible=st.n>0;}
