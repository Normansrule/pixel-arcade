// VANTAGE — Blender-built aircraft (js/chars3d/planes.js from tools/blender/planekit.py, js/chars3d/jets.js from tools/blender/jetkit.py): decode the parts, paint them per
// livery, hang them on hinge pivots and animate ailerons, elevators, rudders, propellers, retractable gear and the pilot's head.
import * as THREE from '../vendor/three.module.min.js';
import {PLANES as P0,PLANE_META as M0} from '../js/chars3d/planes.js';
import {PLANES as P1,PLANE_META as M1} from '../js/chars3d/jets.js';
const PLANES={...P0,...P1},PLANE_META={...M0,...M1};
import {hazeMat} from '../sky/world.js';
const V=THREE.Vector3,C=THREE.Color,Q=THREE.Quaternion;
export const BLENDER_TYPES={kestrel:'kestrel',lancet:'lancet',warden:'warden',wren:'wren',brute:'brute',stiletto:'stiletto',anvil:'anvil',bomber:'grizzly',transport:'grizzly',gull:'gull'};
export const META=PLANE_META;
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const GEO=new Map();
// class palette: 0 paint, 1 accent, 2 dark metal, 3 rubber, 4 bare metal, 5 flight suit, 6 skin, 7 helmet, 8 goggles
const FIXED={2:new C(0x2c2f33),3:new C(0x121212),4:new C(0x9aa0a6),5:new C(0x4f5236),6:new C(0xc98c66),7:new C(0x4a3020),8:new C(0x1b2630)};
const JET_HELM=new C(0xd8d6cc),JET_SUIT=new C(0x5d6450);
// decode one part (cached per livery): vertex colour = class colour (paint counter-shaded by the normal) x baked AO
function partGeo(key,liv,jet){const ck=key+'|'+liv.top.getHexString()+liv.bot.getHexString()+liv.acc.getHexString()+(jet?'j':'');if(GEO.has(ck))return GEO.get(ck);
 const d=PLANES[key],n=d.n,q=new Int16Array(raw(d.p).buffer),N=new Int8Array(raw(d.N).buffer),A=raw(d.a),K=raw(d.k),I=new Uint16Array(raw(d.i).buffer);
 const P=new Float32Array(n*3),NN=new Float32Array(n*3),Cc=new Float32Array(n*3),MK=new Float32Array(n*4),c=new C();
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){P[i*3+k]=d.lo[k]+(q[i*3+k]+32768)/65535*(d.hi[k]-d.lo[k]);NN[i*3+k]=N[i*3+k]/127;}
  const kc=K[i],ny=NN[i*3+1];
  if(kc===0){const t=Math.min(1,Math.max(0,ny*.9+.5));c.copy(liv.bot).lerp(liv.top,t*t*(3-2*t));}else if(kc===1)c.copy(liv.acc);
  else if(jet&&kc===7)c.copy(JET_HELM);else if(jet&&kc===5)c.copy(JET_SUIT);else c.copy(FIXED[kc]||FIXED[2]);
  const ao=.3+.7*Math.pow(A[i]/255,1.1);Cc[i*3]=c.r*ao;Cc[i*3+1]=c.g*ao;Cc[i*3+2]=c.b*ao;MK[i*4+3]=kc;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(NN,3));g.setAttribute('color',new THREE.BufferAttribute(Cc,3));
 g.setAttribute('aMK',new THREE.BufferAttribute(MK,4));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();GEO.set(ck,g);return g;}
// model-space position for the panel-line shader (set after the pivot is known)
function withModelPos(g,pv){const P=g.attributes.position.array,MK=g.attributes.aMK.array;for(let i=0;i<P.length/3;i++){MK[i*4]=P[i*3]+pv[0];MK[i*4+1]=P[i*3+1]+pv[1];MK[i*4+2]=P[i*3+2]+pv[2];}g.attributes.aMK.needsUpdate=true;}
let PAINT=null,GLASS=null;
function paint(){if(PAINT)return PAINT;
 PAINT=hazeMat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.3,envMapIntensity:1.15}),'bpaint',sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aMK;varying vec4 vMK;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMK=aMK;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vMK;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    {float kc=vMK.w;vec3 mp=vMK.xyz;float dl=length(vWP-cameraPosition);
     if(kc<1.5){float fz=abs(fract(mp.z*.62+.5)-.5),fx=abs(fract(mp.x*.55+.25)-.5),fy=abs(fract(mp.y*1.3)-.5);
      float fade=1.-smoothstep(25.,140.,dl);float ln=(1.-smoothstep(.0,.022,fz))*.55+(1.-smoothstep(.0,.02,fx))*.35*step(.8,abs(mp.x));
      float riv=(1.-smoothstep(.0,.05,abs(fract(mp.x*6.)-.5)))*(1.-smoothstep(.0,.03,fz-.035))*.0;
      float g=texture2D(uNoise,mp.xz*.09+mp.y*.05).r;diffuseColor.rgb*=1.-ln*.28*fade;diffuseColor.rgb*=mix(.86,1.1,g);}}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    {float kc=vMK.w;roughnessFactor=kc>3.5&&kc<4.5?.28:kc>2.5&&kc<3.5?.9:kc>4.5?.75:kc>1.5?.5:roughnessFactor;}`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    {float kc=vMK.w;metalnessFactor=kc>3.5&&kc<4.5?.92:kc>2.5&&kc<3.5?0.:kc>4.5?0.:kc>1.5?.55:metalnessFactor;}`);});
 return PAINT;}
function glass(){return GLASS||(GLASS=new THREE.MeshPhysicalMaterial({color:0x22313e,roughness:.04,metalness:.1,transparent:true,opacity:.42,envMapIntensity:2.4,clearcoat:1,depthWrite:false}));}
const isJet=t=>['stiletto','anvil','kestrel','lancet','warden'].includes(t);
/* build the full rigged aircraft. Returns a Group whose userData has: parts (body, wingL, wingR, tail, engine), surf (control
   surfaces with their hinge axes), props, gearParts, head, canopy, pilot, plus the anchors from PLANE_META. */
export function buildBlender(type,liv){const bt=BLENDER_TYPES[type],M=PLANE_META[bt],root=new THREE.Group(),ud=root.userData,jet=isJet(bt),pm=paint();ud.jet=jet;
 Object.assign(ud,{blender:true,props:[],flames:[],glows:[],msl:[],bombs:[],parts:{},surf:[],tips:[],turrets:[],engines:[],hit:[],gearParts:[],gearT:0});
 const groups={};
 const mk=name=>{const key=bt+'.'+name;if(!PLANES[key])return null;const pv=M.parts[name].pv;const g=new THREE.Group();g.position.set(pv[0],pv[1],pv[2]);
  const geo=partGeo(key,liv,jet);if(!geo.userData.mp){withModelPos(geo,pv);geo.userData.mp=1;}
  const mat=name==='canopy'?glass():pm;const m=new THREE.Mesh(geo,mat);m.castShadow=name!=='canopy';m.receiveShadow=name!=='canopy';if(name==='canopy')m.renderOrder=3;g.add(m);g.userData.mesh=m;
  root.add(g);groups[name]=g;return g;};
 // parts hang directly off the root except the ones carried by a breakable panel
 for(const name of Object.keys(M.parts)){if(/^ail|^elev|^rud/.test(name))continue;mk(name);}
 const attach=(child,parent)=>{const c=groups[child],p=groups[parent];if(!c||!p)return;root.remove(c);c.position.sub(p.position);p.add(c);};
 for(const name of Object.keys(M.parts)){if(!/^ail|^elev|^rud/.test(name))continue;mk(name);const host=name.startsWith('ail')?'wing'+name.slice(-1):'stab';attach(name,host);
  const ax=M.parts[name].ax;ud.surf.push({g:groups[name],kind:name.replace(/[LR]$/,'').replace(/\d$/,''),side:name.endsWith('L')?-1:name.endsWith('R')?1:0,axis:new V(ax[0],ax[1],ax[2]).normalize(),cur:0});}
 ud.parts={body:groups.body,wingL:groups.wingL,wingR:groups.wingR,tail:groups.stab,engine:groups.prop0||groups.body};
 // propellers: blades + spinner spin about the thrust line; a faint blur disc shows at speed
 for(const name of Object.keys(groups))if(name.startsWith('prop')){const g=groups[name],bl=g.userData.mesh;const r=bt==='grizzly'?1.9:bt==='brute'?1.75:1.6;
  const disc=new THREE.Mesh(new THREE.CircleGeometry(r,32),new THREE.MeshBasicMaterial({color:0x111111,transparent:true,opacity:.1,depthWrite:false,side:THREE.DoubleSide}));disc.visible=false;g.add(disc);
  ud.props.push({hub:g,bl,disc});}
 // retractable gear (the seaplane's floats are fixed)
 for(const name of['gearL','gearR','gearN','gearT']){const g=groups[name];if(!g)continue;const ax=M.parts[name].ax;ud.gearParts.push({g,axis:new V(ax[0],ax[1],ax[2]).normalize(),q:new Q()});}
 ud.head=groups.head;ud.canopy=groups.canopy;ud.pilot=groups.pilot;
 const v3=a=>new V(a[0],a[1],a[2]);
 ud.tips=M.tips.map(v3);ud.engines=(M.exhaust||[]).map(v3);ud.gun=(M.gun&&M.gun.length?M.gun:[[0,0,-3]]).map(v3);ud.eye=v3(M.eye);ud.gearH=M.gearH;ud.hit=M.hit;ud.pitch0=M.pitch0||0;ud.float=M.float||0;
 // jet flames
 for(const f of M.flames||[])addFlame(root,ud,f[0],f[1],f[2],f[3],f[4]);
 // gunner turrets (bombers, heavy fighter rear gunner)
 if(type!=='transport')for(const t of M.turrets||[]){const tg=new THREE.Group();tg.position.set(t[0],t[1],t[2]);tg.add(new THREE.Mesh(new THREE.SphereGeometry(bt==='grizzly'?.75:.5,14,8),glass()));
  for(const o of[-.15,.15]){const br=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.6,5).rotateX(Math.PI/2),DARKM());br.position.set(o,0,-.8);tg.add(br);}root.add(tg);ud.turrets.push(tg);}
 // nav lights + strobe
 const navR=new THREE.MeshBasicMaterial({color:new C(4,.2,.1)}),navG=new THREE.MeshBasicMaterial({color:new C(.2,4,.6)});for(let i=0;i<2;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(bt==='grizzly'?.16:.09,6,4),i?navG:navR);l.position.copy(ud.tips[i]);(i?groups.wingR:groups.wingL).add(l);l.position.sub((i?groups.wingR:groups.wingL).position);}
 const st=new THREE.Mesh(new THREE.SphereGeometry(.08,6,4),new THREE.MeshBasicMaterial({color:new C(3,3,3)}));st.position.set(0,bt==='grizzly'?2.1:1.05,1);root.add(st);ud.strobe=st;
 return root;}
let _DARK=null;const DARKM=()=>_DARK||(_DARK=new THREE.MeshStandardMaterial({color:0x22252a,roughness:.45,metalness:.7}));
const flameMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:{value:0},uP:{value:1},uAB:{value:0}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uT,uP,uAB;varying vec2 vUv;void main(){float z=vUv.y;float core=pow(1.-abs(vUv.x-.5)*2.,1.5);float diam=.5+.5*sin(z*38.-uT*40.);
  vec3 c=mix(vec3(1.,.45,.12),vec3(.5,.7,1.6),smoothstep(.55,1.,z))*(1.+diam*uAB*.8);float a=core*smoothstep(0.,.65,z)*(.35+uAB*.9)*uP;gl_FragColor=vec4(c*a*2.2,1.);}`});
function addFlame(g,ud,x,y,z,r,len){const cone=new THREE.Mesh(new THREE.ConeGeometry(r,len,12,1,true).rotateX(Math.PI/2).translate(0,0,len/2),flameMat());cone.position.set(x,y,z);cone.renderOrder=8;g.add(cone);ud.flames.push(cone);
 const glow=new THREE.Mesh(new THREE.CircleGeometry(r*.92,16),new THREE.MeshBasicMaterial({color:new C(1.6,.7,.3),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));glow.position.set(x,y,z-.01);g.add(glow);ud.glows.push(glow);}

/* per-frame animation: control surfaces follow the stick, gear retracts, the pilot looks at the nearest threat */
const _q=new Q(),_v=new V(),_m=new THREE.Matrix4();
export function animateBlender(pl,dt,lookAt){const ud=pl.mesh.userData;if(!ud.blender)return;const c=pl.ctrl,k=Math.min(1,dt*10);
 const pitch=pl.doomed?Math.sin(pl.doomed*5)*.6:Math.max(-1,Math.min(1,c.pitch||0)),roll=pl.doomed?.3:Math.max(-1,Math.min(1,c.roll||0)),yaw=Math.max(-1,Math.min(1,c.yaw||0));
 for(const s of ud.surf){let tgt=0;if(s.kind==='ail')tgt=roll*.42*s.side;else if(s.kind==='elev')tgt=-pitch*.38+(ud.jet?roll*.16*s.side:0);else if(s.kind==='rud')tgt=-yaw*.45-roll*.06;
  s.cur+=(tgt-s.cur)*k;s.g.quaternion.setFromAxisAngle(s.axis,s.cur);}
 // gear: 0 down, 1 up
 const want=pl.gear||pl.landed?0:1;ud.gearT+=(want-ud.gearT)*Math.min(1,dt*1.6);if(Math.abs(want-ud.gearT)<.002)ud.gearT=want;
 for(const gp of ud.gearParts){gp.g.quaternion.setFromAxisAngle(gp.axis,ud.gearT*Math.PI*.5);gp.g.visible=ud.gearT<.985;}
 // pilot head tracks a target (or checks six)
 if(ud.head&&!pl.ejected){let yawH=Math.sin(pl.id+performance.now()*.0004)*.5,pitchH=0;if(lookAt){_v.copy(lookAt).sub(pl.p);_q.copy(pl.q).invert();_v.applyQuaternion(_q);yawH=Math.atan2(-_v.x,-_v.z);pitchH=Math.atan2(_v.y,Math.hypot(_v.x,_v.z));yawH=Math.max(-1.9,Math.min(1.9,yawH));pitchH=Math.max(-.5,Math.min(.8,pitchH));}
  ud.hy=(ud.hy||0)+(yawH-(ud.hy||0))*Math.min(1,dt*4);ud.hp=(ud.hp||0)+(pitchH-(ud.hp||0))*Math.min(1,dt*4);ud.head.rotation.set(ud.hp,ud.hy,0,'YXZ');}
 if(ud.pilot)ud.pilot.visible=ud.head.visible=!pl.ejected;}
