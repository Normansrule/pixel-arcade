// PRESS AGAIN - people: Wren (the night-shift intern) and the fictional ship's crew, built from the shared Blender kit
// (sculpted head with real eyes and blinking lids, torso, muscled limb segments, hands and shoes). The figure is modelled
// facing +z at 1.7 m and scaled to 1.42 tiles; face(+1/-1) turns it to look along the screen.
import * as THREE from '../vendor/three.module.min.js';
import {BODY} from '../js/chars3d/body.js';
import {LIMB} from '../js/chars3d/limbs.js';
import {geo as kitGeo,makeHead} from '../js/head3d.js';

const lerp=(a,b,k)=>a+(b-a)*k,cl=(v,a,b)=>v<a?a:v>b?b:v;
const M=new Map();const mat=(c,o={})=>{const k=c+JSON.stringify(o);if(!M.has(k))M.set(k,new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.75,metalness:0},o)));return M.get(k);};
const vmat=(c,r=.75)=>{const k='v'+c+r;if(!M.has(k))M.set(k,new THREE.MeshStandardMaterial({color:c,vertexColors:true,roughness:r}));return M.get(k);};
function bone(len,r,c,name){const d=LIMB[name],k=r/d.R,m=new THREE.Mesh(kitGeo(d,'acc'),vmat(c));m.scale.set(k,len,k);m.castShadow=true;return m;}
function limb(l1,l2,r,c1,c2,end,names){const root=new THREE.Group(),j=new THREE.Group(),e=new THREE.Group();root.add(bone(l1,r*1.12,c1,names[0]));j.position.y=-l1;root.add(j);j.add(bone(l2,r,c2,names[1]));e.position.y=-l2;j.add(e);if(end)e.add(end);return{root,j,e};}

// tex: a small hoodie print or stripes
function stripeTex(a,b){const c=document.createElement('canvas');c.width=16;c.height=64;const x=c.getContext('2d');x.fillStyle=a;x.fillRect(0,0,16,64);x.fillStyle=b;for(let i=0;i<64;i+=10)x.fillRect(0,i,16,5);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}

export const OUTFITS={
 wren:{skin:0xd8a27c,hair:0x8a3a1e,hs:'bob',top:0x2b8c86,trim:0xf2e7c8,legs:0x24283a,shoe:0xe8b430,sole:0xf4f0e6,iris:0x4a7a3a},
 sailor:{skin:0xb07a52,hair:0x2a1a10,hs:null,top:0x23305a,legs:0x6a5a44,shoe:0x2a1c14,sole:0x1a120c,band:0xb8302a,iris:0x3a2a1a},
};

export function makePerson(kind='wren'){const o=OUTFITS[kind],root=new THREE.Group(),fig=new THREE.Group();root.add(fig);fig.scale.setScalar(1.42/1.72);
 const pelvis=new THREE.Group();pelvis.position.y=.95;fig.add(pelvis);
 const hip=new THREE.Mesh(new THREE.CapsuleGeometry(.125,.12,4,10),mat(o.legs));hip.rotation.z=Math.PI/2;hip.scale.z=.82;hip.castShadow=true;pelvis.add(hip);
 const spine=new THREE.Group();spine.position.y=.08;pelvis.add(spine);
 const topMat=o.stripe?new THREE.MeshStandardMaterial({vertexColors:true,map:stripeTex('#ffffff','#'+new THREE.Color(o.stripe).getHexString()),color:o.top,roughness:.8}):vmat(o.top,.82);
 const torso=new THREE.Mesh(kitGeo(BODY.torso,'acc'),topMat);torso.position.y=-.02;torso.scale.set(.84,.9,.98);torso.castShadow=true;spine.add(torso);
 // hood bunched behind the neck, drawstrings, and the museum lanyard with its badge
 const extras=new THREE.Group();spine.add(extras);
 if(kind==='wren'){const hood=new THREE.Mesh(new THREE.TorusGeometry(.12,.05,8,16,Math.PI*1.3),mat(o.top,{roughness:.85}));hood.position.set(0,.5,-.05);hood.rotation.set(Math.PI/2+.25,0,Math.PI*1.15);hood.castShadow=true;extras.add(hood);
  for(const s of[-1,1]){const d=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.16,4),mat(o.trim));d.position.set(s*.04,.38,.11);extras.add(d);}
  const lan=new THREE.Mesh(new THREE.TorusGeometry(.11,.006,4,16,Math.PI),mat(0xc8302a));lan.position.set(0,.42,.07);lan.rotation.set(-.35,0,Math.PI);extras.add(lan);
  const badge=new THREE.Mesh(new THREE.BoxGeometry(.06,.08,.008),mat(0xf4f4ee,{roughness:.3}));badge.position.set(0,.29,.12);badge.rotation.x=-.12;extras.add(badge);
  const ph=new THREE.Mesh(new THREE.BoxGeometry(.04,.025,.009),mat(0x2b8c86));ph.position.set(0,.305,.125);ph.rotation.x=-.12;extras.add(ph);}
 if(o.band){const bel=new THREE.Mesh(new THREE.TorusGeometry(.15,.025,6,18),mat(o.band));bel.rotation.x=Math.PI/2;bel.position.y=.02;spine.add(bel);}
 const neck=new THREE.Group();neck.position.y=.55;spine.add(neck);const nk=new THREE.Mesh(new THREE.CylinderGeometry(.045,.052,.1,10),mat(o.skin,{roughness:.6}));nk.position.y=.02;neck.add(nk);
 const H=makeHead({skin:o.skin,hair:o.hair,hs:o.hs,iris:o.iris,lo:kind!=='wren'});H.g.scale.set(.105,.112,.108);H.g.position.y=.15;neck.add(H.g);H.g.traverse(m=>{if(m.isMesh)m.castShadow=true;});
 if(o.band){const sc=new THREE.Mesh(new THREE.SphereGeometry(.118,14,8,0,Math.PI*2,0,Math.PI*.5),mat(o.band,{roughness:.8}));sc.position.y=.17;sc.scale.set(1,.9,1.05);neck.add(sc);
  const knot=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),mat(o.band));knot.position.set(0,.2,-.12);neck.add(knot);}
 const arm=[-1,1].map(s=>{const hand=new THREE.Mesh(kitGeo(s>0?BODY.handL:BODY.handR,'acc'),vmat(o.skin,.6));hand.scale.setScalar(.12);hand.castShadow=true;
  const L=limb(.29,.26,.05,o.top,o.top,hand,['sleeve','sleeve']);L.root.position.set(s*.19,.46,0);spine.add(L.root);
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.04,10),mat(o.trim||o.top));cuff.position.y=-.24;L.j.add(cuff);return L;});
 const leg=[-1,1].map(s=>{const foot=new THREE.Group();const sh=new THREE.Mesh(kitGeo(BODY.shoe,'acc'),vmat(o.shoe,.55));sh.scale.set(.3,.22,.34);sh.position.set(0,.0,.02);sh.castShadow=true;foot.add(sh);
  const L=limb(.44,.44,.072,o.legs,o.legs,foot,['pant','pantL']);L.root.position.set(s*.095,-.02,0);pelvis.add(L.root);return L;});
 // a soft blob shadow helps read the height of a jump against the backdrop
 const P={root,fig,pelvis,spine,neck,head:H,arm,leg,ph:0,lean:0,facing:1,yaw:Math.PI/2,squash:0,t:0};
 P.face=d=>{P.facing=d;};
 // state: idle run jump fall land climb swing press hide mop dead
 P.pose=(st,vx,vy,dt)=>{P.t+=dt;const k=Math.min(1,dt*14),sp=Math.abs(vx);P.ph+=dt*(st==='run'?Math.max(6,sp*2.2):st==='climb'?Math.abs(vy)*2.4:st==='mop'?3:0);
  const s=Math.sin(P.ph),c=Math.cos(P.ph);
  let hip=[0,0],knee=[0,0],sh=[0,0],el=[0,0],shz=[0,0],lean=0,py=.95,yaw=P.facing>0?Math.PI/2:-Math.PI/2,nk=0;
  if(st==='idle'){knee=[.05,.05];sh=[-.05,-.05];el=[-.2,-.2];shz=[.08,-.08];py=.95+Math.sin(P.t*2.2)*.008;nk=Math.sin(P.t*.6)*.1;yaw=lerp(yaw,0,.25);}
  else if(st==='run'){const a=Math.min(1,sp/6);hip=[-.8*s*a,.8*s*a];knee=[(.3+1.2*Math.max(0,-c))*a,(.3+1.2*Math.max(0,c))*a];sh=[.7*s*a,-.7*s*a];el=[-1.3,-1.3];lean=.18*a;py=.93+Math.abs(c)*.05*a;}
  else if(st==='jump'){hip=[-.9,-.2];knee=[1.4,.5];sh=[-2.4,-.6];el=[-.3,-.6];shz=[.2,-.2];lean=.05;py=.97;}
  else if(st==='fall'){hip=[-.4,.2];knee=[.6,.3];sh=[-2.6,-2.4];el=[-.4,-.4];shz=[.5,-.5];lean=-.05;}
  else if(st==='climb'){const a=s;hip=[-.6-a*.4,-.6+a*.4];knee=[1.1+a*.4,1.1-a*.4];sh=[-2.7+a*.35,-2.7-a*.35];el=[-.3,-.3];yaw=Math.PI;py=.92;}
  else if(st==='swing'){hip=[-.5-vx*.06,-.3-vx*.06];knee=[.7,.5];sh=[-3.0,-3.0];el=[-.1,-.1];shz=[.05,-.05];py=.95;}
  else if(st==='press'){sh=[-1.45,.05];el=[-.15,-.2];lean=.12;hip=[-.15,.1];knee=[.2,.1];}
  else if(st==='hide'){hip=[-1.6,-1.6];knee=[2.2,2.2];sh=[-.9,-.9];el=[-1.4,-1.4];py=.48;lean=.45;}
  else if(st==='mop'){sh=[-.9+s*.25,-.7+s*.25];el=[-.6,-.7];lean=.2;hip=[-.1,.1];knee=[.15,.1];yaw=P.facing>0?Math.PI/2-.4:-Math.PI/2+.4;}
  else if(st==='land'){hip=[-.6,-.6];knee=[1.1,1.1];sh=[-.6,-.6];el=[-.8,-.8];py=.8;lean=.25;}
  P.pelvis.position.y=lerp(P.pelvis.position.y,py,k);P.lean=lerp(P.lean,lean,k);P.spine.rotation.x=P.lean;
  for(let i=0;i<2;i++){const L=P.leg[i],A=P.arm[i],sg=i?1:-1;L.root.rotation.x=lerp(L.root.rotation.x,hip[i],k);L.j.rotation.x=lerp(L.j.rotation.x,knee[i],k);
   A.root.rotation.x=lerp(A.root.rotation.x,sh[i],k);A.root.rotation.z=lerp(A.root.rotation.z,sg*-.1+shz[i]*-sg,k);A.j.rotation.x=lerp(A.j.rotation.x,el[i],k);}
  P.neck.rotation.x=-P.lean*.6;P.neck.rotation.y=lerp(P.neck.rotation.y,nk,k);
  let dy=yaw-P.yaw;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;P.yaw+=dy*Math.min(1,dt*16);P.fig.rotation.y=P.yaw;
  P.squash=lerp(P.squash,0,Math.min(1,dt*10));P.fig.scale.set(1.42/1.72*(1+P.squash*.12),1.42/1.72*(1-P.squash*.15),1.42/1.72*(1+P.squash*.12));
  H.update(dt);};
 return P;}
