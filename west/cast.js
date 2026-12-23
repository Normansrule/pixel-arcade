// DUSTWATER — the Blender-sculpted cast (tools/blender/westkit.py -> js/chars3d/west.js): riders, outlaws, townsfolk and their
// horses built from rigid parts hung on joint pivots. Every part is recoloured per figure from its palette slots and shaded by
// its baked ambient occlusion. Riders keep the joint layout of rig.js so animRig, hold and muzzleWorld drive them unchanged.
// Outfits: 'gunslinger' (duster + cattleman hat + chaps), 'outlaw' (vest, flat-crowned hat, bandana mask), 'vaquero' (poncho,
// wide hat), 'drifter' (caped duster), 'town' (waistcoat + bowler, shoes), 'lady' (blouse + skirt), 'sheriff' (vest + tin star).
// The horse has a proper footfall-timed gait cycle: four-beat lateral walk, two-beat diagonal trot, three-beat canter and a
// four-beat transverse gallop with a suspension phase, cross-faded by speed; the neck pumps, the head nods, the jaw chews.
import * as THREE from '../vendor/three.module.min.js';
import {WEST} from '../js/chars3d/west.js';
import {makeHuman,humanHeight,humanBone} from '../js/human3d.js';
import {cl,lerp} from './util.js';

const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=WEST[name];if(!k)throw new Error('west part '+name);const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){P[i*3+j]=k.lo[j]+(q[i*3+j]+32768)/65535*(k.hi[j]-k.lo[j]);NN[i*3+j]=N[i*3+j]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer)};DEC.set(name,d);return d;}
const GEO=new Map(),_c=new THREE.Color();
// geometry for a part in a palette (array of hex per slot); mirror flips x for the right-hand limbs
export function partGeo(name,pal,mirror=false,key=''){const id=name+'|'+key+'|'+(mirror?1:0);let g=GEO.get(id);if(g)return g;const d=decode(name),n=d.n;
 const P=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3),cols=pal.map(h=>new THREE.Color(h));
 for(let i=0;i<n;i++){if(mirror){P[i*3]=-P[i*3];N[i*3]=-N[i*3];}const ao=.3+.7*Math.pow(d.A[i]/255,.85),c=cols[d.S[i]]||cols[0];C[i*3]=c.r*ao;C[i*3+1]=c.g*ao;C[i*3+2]=c.b*ao;}
 let I=d.I;if(mirror){I=new Uint16Array(d.I);for(let t=0;t<I.length;t+=3){const a=I[t+1];I[t+1]=I[t+2];I[t+2]=a;}}
 g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();GEO.set(id,g);return g;}

/* ---------- materials: vertex colour + a fine object-space grain (cloth weave, horse hair) so flat colour reads as fabric ---------- */
function grainMat(o,k,amp,streak){const m=new THREE.MeshStandardMaterial({vertexColors:true,...o});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vOP;float gh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{vec3 q=vOP*${k.toFixed(1)};${streak?'q*=vec3(1.,.18,1.);':''}float g=gn(q)*.6+gn(q*2.3+7.)*.4;diffuseColor.rgb*=1.+(g-.5)*${amp.toFixed(3)};}`);};
 m.customProgramCacheKey=()=>'westgrain'+k+amp+(streak?1:0);return m;}
let MATS=null;
export function castMats(){if(MATS)return MATS;MATS={cloth:grainMat({roughness:.86,metalness:0},140,.22,false),hair:grainMat({roughness:.55,metalness:0,envMapIntensity:1.1},60,.18,true),
 gear:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.55,envMapIntensity:1.3})};return MATS;}

/* ---------- riders ---------- */
const dk=(c,k=.6)=>new THREE.Color(c).multiplyScalar(k).getHex();
// outfit -> parts
const OUTFITS={gunslinger:{torso:'rTorsoVest',over:'rDuster',tail:'rCoatTail',hat:'rHatCattle',thigh:'rThighChaps',shin:'rShinBoot'},
 drifter:{torso:'rTorsoShirt',over:'rDusterCape',tail:'rCoatTail',hat:'rHatFlat',thigh:'rThigh',shin:'rShinBoot'},
 outlaw:{torso:'rTorsoVest',hat:'rHatFlat',thigh:'rThigh',shin:'rShinBoot'},
 rustler:{torso:'rTorsoShirt',hat:'rHatCattle',thigh:'rThighChaps',shin:'rShinBoot'},
 vaquero:{torso:'rTorsoShirt',over:'rPoncho',hat:'rHatWide',thigh:'rThighChaps',shin:'rShinBoot'},
 sheriff:{torso:'rTorsoVest',hat:'rHatCattle',thigh:'rThigh',shin:'rShinBoot',badge:1},
 town:{torso:'rTorsoWaist',hat:'rHatBowler',thigh:'rThigh',shin:'rShinShoe',nobelt:1},
 lady:{torso:'rTorsoBlouse',skirt:'rSkirt',thigh:'rThigh',shin:'rShinShoe',nobelt:1,nohat:1}};
export const OUTFIT_NAMES=Object.keys(OUTFITS);
export function outfitOf(o){if(o.outfit)return o.outfit;if(o.dress)return'lady';if(o.poncho)return'vaquero';if(o.sheriff)return'sheriff';if(o.npc&&!o.coatLen)return o.hat?'town':'lady';if(o.coatLen)return o.coatLen>1.1?'drifter':'gunslinger';return o.mask?'outlaw':'rustler';}
function riderPal(o){const coat=o.coat||o.vest||0x4a3a2a,F=OUTFITS[outfitOf(o)];
 return[o.skin,o.hat||0x3a2a1e,o.band||dk(o.hat||0x3a2a1e,.45),o.shirt,o.vest,o.poncho||coat,o.pants,o.boot,o.belt,o.kerch||0x7a2018,0xb89a50,0x9a9aa2,o.glove||o.skin,o.hair,dk(o.boot,.5),o.chaps||0x6a4028,o.stripe||(o.poncho?0xe0c890:0xd8ccb0),o.dress||0x6a3a4a,
  F.over&&F.over!=='rPoncho'?coat:o.shirt,F.over&&F.over!=='rPoncho'?dk(coat,.75):dk(o.shirt,.85)];}
const piv=(p,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);p.add(g);return g;};
function add(parent,name,pal,key,mat,mirror=false){const m=new THREE.Mesh(partGeo(name,pal,mirror,key),mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
let rid=0;
// Riders and townsfolk are realistic skinned people (js/human3d.js, from the MakeHuman base mesh) wearing the sculpted cast's
// outer layers: hats, masks, vests, coats, ponchos, skirts and the gunbelt. Shirt, trousers, boots and gloves are painted on
// the skin mesh. The joint pivots are moved onto the person's own joints, so animRig, hold and muzzleWorld work unchanged.
export function makeRig(o,mat){const M=castMats(),cm=mat&&mat.isMaterial&&!mat.userData.legacy?M.cloth:M.cloth,F=OUTFITS[outfitOf(o)],pal=riderPal(o),key='r'+(rid++);
 const root=new THREE.Group(),body=piv(root,0,0,0),hips=piv(body,0,.95,0);const r={root,body,hips,o,mat:M.gear,outfit:outfitOf(o)};
 const fem=!!(F.skirt||o.dress),bodyK=fem?'f':'m',over=F.over&&F.over!=='rPoncho';
 const IR=[0x5a3a1e,0x3a6a8a,0x4a6a3a,0x4a3a2a][(o.skin>>4)%4];const hatted=!F.nohat&&o.hat!==0;
 const hu=makeHuman({body:bodyK,lod:o.npc?'lo':'hi',skin:o.skin,hair:o.hair,hairStyle:'crop',iris:IR,shirt:over?(o.coat||o.vest||0x4a3a2a):o.shirt,sleeve:'long',
  vest:(F.torso==='rTorsoVest'||F.torso==='rTorsoWaist')&&!over?o.vest:null,pants:o.pants,boots:o.boot,bootH:F.shin==='rShinShoe'?humanBone(fem?'f':'m','footL').h[1]+.05:undefined,gloves:o.glove??null});
 body.add(hu.root);r.human=hu;
 // the cast's gunbelt and pelvis sit lower on the real body's hips
 {const hp=add(hips,'rHips',pal,key,cm);hp.position.y=-.075;hp.scale.set(.93,1,.9);}
 for(const s of[-1,1]){const th=piv(hips,s*.1,-.06,0);const kn=piv(th,0,-.44,0);r[s<0?'thR':'thL']=th;r[s<0?'knR':'knL']=kn;}
 const sp=piv(hips,0,.08,0);r.spine=sp;
 const fit=g=>{g.scale.set(.98,1,.98);g.position.y=-.03;return g;};
 if(F.over&&F.over!=='rDuster')fit(add(sp,F.over,pal,key,cm));
 if(F.badge){const b=add(sp,'rBadge',pal,key,M.gear);b.position.set(.09,.27,.15);b.rotation.x=-.12;}
 if(F.tail){const tail=piv(hips,0,.05,0);const t=add(tail,F.tail,pal,key,cm);t.position.y=-.1;t.scale.set(.88,Math.max(.6,o.coatLen||1),.88);r.tail=tail;}
 if(F.skirt){const k=add(hips,F.skirt,pal,key,cm);k.position.y=-.06;k.scale.set(.92,1,.92);}
 const nk=piv(sp,0,.53,0);r.neck=nk;
 // hat, mask and moustache were placed for the cast's head: lift them to this head's crown
 const H=bodyK,crown=humanHeight(H),neckY=humanBone(H,'neck').h[1],hg=new THREE.Group();hg.position.set(0,crown-neckY-.322,humanBone(H,'head').h[2]-humanBone(H,'neck').h[2]+.012);
 hg.scale.setScalar(fem?.9:.95);nk.add(hg);
 if(hatted)add(hg,o.hatK||F.hat,pal,key,cm);if(o.mask&&o.kerch){const m=add(hg,'rMask',pal,key,cm);m.position.set(0,.03,.004);m.scale.set(.86,.9,.95);}if(o.stache){const m=add(hg,'rStache',pal,key,cm);m.position.set(0,.028,-.012);}
 for(const s of[-1,1]){const sh=piv(sp,s*.235,.43,0);const el=piv(sh,0,-.3,0);r[s<0?'shR':'shL']=sh;r[s<0?'elR':'elL']=el;}
 r.handR=piv(r.elR,0,-.31,0);r.handL=piv(r.elL,0,-.31,0);
 hu.link({hips,spine:sp,neck:nk,armL:r.shL,armR:r.shR,foreL:r.elL,foreR:r.elR,handL:r.handL,handR:r.handR,legL:r.thL,legR:r.thR,kneeL:r.knL,kneeR:r.knR});
 r.holster=piv(hips,-.21,-.06,.06);
 r.aim=piv(sp,-.16,.37,.1);r.aim.rotation.order='YXZ';r.held={};r.heldKey='';r.ph=0;r.die=0;r.tw=0;r.lean=0;r.hit=0;return r;}

/* ---------- horses ---------- */
const WHITE=0xf0ece4;
function horsePal(c,sock){return[c.c,c.m,c.l,sock?WHITE:c.l,0x2c2620,0x0a0806,c.blaze?WHITE:c.c,c.saddle||0x6a3c1c,c.saddle2||0x3a2010,c.blanket||0x7a2a1e,c.blanket2||0xc8a050,0x9a9aa2,c.roll||0x5a6a4a,dk(c.c,.5),new THREE.Color(c.c).lerp(new THREE.Color(c.dapple?0xe8e4dc:0xd8c0a0),.18).getHex()];}
let hid=0;
export function makeHorse(coat,mat){const M=castMats(),hm=M.hair,key='h'+(hid++),pal=horsePal(coat,false),palS=horsePal(coat,true);
 const root=new THREE.Group(),trunk=piv(root,0,1.42,0);const h={root,trunk,coat,legs:[],lod:[],ph:Math.random(),bob:0,jaw:null};
 add(trunk,'hBody',pal,key,hm);const tkp=piv(trunk,0,0,0);h.tack=add(tkp,'hTack',pal,key,M.cloth);
 h.seat=piv(trunk,0,.53,.08);h.back=piv(trunk,0,.5,-.56);
 const nk=piv(trunk,0,.3,.78);nk.rotation.x=.7;h.neck=nk;add(nk,'hNeck',pal,key,hm);
 const hd=piv(nk,0,.9,0);hd.rotation.x=1.5;h.head=hd;add(hd,'hHead',pal,key,hm);const jw=piv(hd,0,.24,.07);add(jw,'hJaw',pal,key,hm);h.jaw=jw;
 const tl=piv(trunk,0,.24,-.96);h.tail=tl;add(tl,'hTail',pal,key,hm);
 for(const[x,z,f]of[[.2,.68,1],[-.2,.68,1],[.215,-.63,0],[-.215,-.63,0]]){const up=piv(trunk,x,-.15,z);add(up,f?'hUpperF':'hUpperH',pal,key,hm);const lo=piv(up,0,-.58,f?0:-.07);add(lo,f?'hLowerF':'hLowerH',pal,key,hm);
  const sock=coat.sock&&!f,pa=piv(lo,0,-.43,0);add(pa,'hPastern',sock?palS:pal,sock?key+'s':key,hm);h.legs.push({up,lo,pa,f,side:x>0?'L':'R'});}
 root.scale.setScalar(.88);return h;}
export function horseLOD(h,low){}

// footfall timing per gait: offsets [LF, RF, LH, RH] in the stride cycle, duty factor (stance share), swing amplitude, flexion
const GAITS=[
 {v:0,  off:[.25,.75,0,.5],  D:.64,A:.2, K:.7, stride:1.5,bob:.012,name:'walk'},
 {v:2.4,off:[.25,.75,0,.5],  D:.62,A:.34,K:.95,stride:1.8,bob:.02, name:'walk'},
 {v:5,  off:[0,.5,.5,0],     D:.42,A:.46,K:1.2,stride:2.7,bob:.055,name:'trot'},
 {v:8.5,off:[.3,.54,0,.3],   D:.36,A:.62,K:1.25,stride:3.7,bob:.06,name:'canter'},
 {v:14, off:[.42,.56,0,.12], D:.28,A:.84,K:1.4,stride:5.6,bob:.07, name:'gallop'}];
const ease=s=>s*s*(3-2*s);
function legPose(ph,g,front,out){const D=g.D;let sw,lift=0,sink=0;if(ph<D){const s=ph/D;sw=g.A*(1-2*s);sink=Math.sin(Math.PI*s);}else{const s=(ph-D)/(1-D);sw=g.A*(-1+2*ease(s));lift=Math.pow(Math.sin(Math.PI*Math.min(1,s*1.08)),.8);}
 if(front){out.up=-sw-lift*.12;out.lo=lift*g.K*1.15;out.pa=lift*g.K*.9-sink*.22*g.K;}else{out.up=-sw*.9+.06-lift*.32;out.lo=-lift*g.K*.85-.04;out.pa=lift*g.K*.75-sink*.2*g.K;}return out;}
const _la={},_lb={},k=(a,b,t)=>a+(b-a)*t;
export function animHorse(h,st,dt,time){const v=Math.max(0,st.speed),sm=1-Math.exp(-dt*12),sm2=1-Math.exp(-dt*20);let i=0;while(i<GAITS.length-2&&v>GAITS[i+1].v)i++;const a=GAITS[i],b=GAITS[i+1],t=ease(cl((v-a.v)/(b.v-a.v),0,1)),L=(x,y)=>x+(y-x)*t;
 const moving=cl(v/1.1,0,1),stride=L(a.stride,b.stride);h.ph=(h.ph+dt*Math.max(v,.0)/stride)%1;const ph=h.ph,P2=Math.PI*2;
 const trot=cl(1-Math.abs(v-5)/2.4,0,1),gal=cl((v-7)/6,0,1),walk=cl(1-v/3.5,0,1)*moving;
 if(st.dead){h.die=Math.min(1,(h.die||0)+dt*1.4);const d=h.die;h.trunk.rotation.z=k(h.trunk.rotation.z,1.45*d*d,sm);h.trunk.position.y=k(h.trunk.position.y,1.42-.85*d,sm);for(const g of h.legs){g.up.rotation.x=k(g.up.rotation.x,(g.f?-.4:.4)*d,sm);g.lo.rotation.x=k(g.lo.rotation.x,.3*d,sm);g.pa.rotation.x=k(g.pa.rotation.x,.5*d,sm);}h.neck.rotation.x=k(h.neck.rotation.x,1.2,sm);return;}
 h.die=0;h.trunk.rotation.z=k(h.trunk.rotation.z,cl(-st.turn*v*.012,-.14,.14),sm);
 for(let j=0;j<4;j++){const g=h.legs[j];let pa=legPose((ph+a.off[j])%1,a,g.f,_la),pb=legPose((ph+b.off[j])%1,b,g.f,_lb);
  let up=L(pa.up,pb.up)*moving,lo=L(pa.lo,pb.lo)*moving,pp=L(pa.pa,pb.pa)*moving;
  if(!moving){up=g.f?0:.05;lo=g.f?0:-.03;pp=0;}
  if(st.rear&&g.f){up=-1.1;lo=1.6;pp=.9;}
  g.up.rotation.x=k(g.up.rotation.x,up,sm2);g.lo.rotation.x=k(g.lo.rotation.x,lo,sm2);g.pa.rotation.x=k(g.pa.rotation.x,pp,sm2);}
 // trunk: walk sways gently, trot bounces twice a stride, canter and gallop rock fore and aft with a lift in the suspension phase
 const bob=L(a.bob,b.bob)*moving;const yb=-Math.abs(Math.sin(ph*P2*2))*bob*(walk+trot)+Math.sin(ph*P2+.6)*bob*gal*1.2;
 h.trunk.position.y=k(h.trunk.position.y,1.42+yb+(st.rear?.5:0),sm2);h.bounce=yb;
 h.trunk.rotation.x=k(h.trunk.rotation.x,Math.sin(ph*P2)*gal*.075+(st.rear?-.75:0)+(st.slope||0),sm);h.trunk.rotation.y=Math.sin(ph*P2)*.025*walk;
 // neck and head: nod twice a stride at the walk, steady at the trot, pump with the gallop; graze when eating
 const nod=Math.sin(ph*P2*2+1.2)*.07*walk+Math.sin(ph*P2+2.4)*gal*.13;const down=st.eat?1.25:0;
 h.neck.rotation.x=k(h.neck.rotation.x,.7+gal*.28+trot*.06+nod+down+(st.rear?-.45:0),sm);
 h.head.rotation.x=k(h.head.rotation.x,1.55-gal*.22+Math.sin(time*.6)*.04*(1-moving)-down*.3-nod*.4,sm);
 h.neck.rotation.y=k(h.neck.rotation.y,cl(st.turn*.4,-.4,.4)+Math.sin(time*.37)*.12*(1-moving),sm);
 if(h.jaw)h.jaw.rotation.x=k(h.jaw.rotation.x,st.eat?.08+Math.max(0,Math.sin(time*7))*.12:gal*.1+(st.rear?.25:0),sm);
 h.tail.rotation.x=k(h.tail.rotation.x,.18+gal*.6+v*.018+Math.sin(time*1.7+ph*P2*moving)*(.06+gal*.12),sm);h.tail.rotation.z=Math.sin(time*2.1+ph*6)*.12*(1-gal*.5);}
export const gaitName=v=>v<1?'IDLE':v<3.6?'WALK':v<6.6?'TROT':v<11?'CANTER':'GALLOP';
