// PRESS AGAIN - people: Wren (the night-shift intern) and the fictional ship's crew, built from the shared Blender kit
// (sculpted head with real eyes and blinking lids, torso, muscled limb segments, hands and shoes). The figure is modelled
// facing +z at 1.7 m and scaled to 1.42 tiles; face(+1/-1) turns it to look along the screen.
// Wren adds a face that acts (gaze, brows, a mouth), a ponytail, hood, lanyard and drawstrings on springs, and a pose
// set with anticipation and follow-through: run, skid, slide, a three-phase jump, land, climb, swing, press, the rewind
// flail and a dazed shake of the head afterwards.
import * as THREE from '../vendor/three.module.min.js';
import {BODY} from '../js/chars3d/body.js';
import {LIMB} from '../js/chars3d/limbs.js';
import {geo as kitGeo,makeHead} from '../js/head3d.js';

const lerp=(a,b,k)=>a+(b-a)*k,cl=(v,a,b)=>v<a?a:v>b?b:v;
const M=new Map();const mat=(c,o={})=>{const k=c+JSON.stringify(o);if(!M.has(k))M.set(k,new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.75,metalness:0},o)));return M.get(k);};
const vmat=(c,r=.75)=>{const k='v'+c+r;if(!M.has(k))M.set(k,new THREE.MeshStandardMaterial({color:c,vertexColors:true,roughness:r}));return M.get(k);};
function bone(len,r,c,name){const d=LIMB[name],k=r/d.R,m=new THREE.Mesh(kitGeo(d,'acc'),vmat(c));m.scale.set(k,len,k);m.castShadow=true;return m;}
function limb(l1,l2,r,c1,c2,end,names){const root=new THREE.Group(),j=new THREE.Group(),e=new THREE.Group();root.add(bone(l1,r*1.12,c1,names[0]));j.position.y=-l1;root.add(j);j.add(bone(l2,r,c2,names[1]));e.position.y=-l2;j.add(e);if(end)e.add(end);return{root,j,e};}
const add=(p,g,m,x,y,z,o={})=>{const me=new THREE.Mesh(g,m);me.position.set(x,y,z);if(o.r)me.rotation.set(...o.r);if(o.s)me.scale.set(...o.s);me.castShadow=o.cast!==false;p.add(me);return me;};

// tex: a small hoodie print or stripes
function stripeTex(a,b){const c=document.createElement('canvas');c.width=16;c.height=64;const x=c.getContext('2d');x.fillStyle=a;x.fillRect(0,0,16,64);x.fillStyle=b;for(let i=0;i<64;i+=10)x.fillRect(0,i,16,5);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
let PRINT=null;function backPrint(){if(PRINT)return PRINT;const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');x.fillStyle='#f2e7c8';x.textAlign='center';x.font='bold 22px sans-serif';x.fillText('NIGHT',64,26);x.fillText('STAFF',64,52);x.strokeStyle='#f2e7c8';x.lineWidth=2;x.strokeRect(6,4,116,56);PRINT=new THREE.CanvasTexture(c);PRINT.colorSpace=THREE.SRGBColorSpace;return PRINT;}

export const OUTFITS={
 wren:{skin:0xdca784,hair:0x9a3f1e,hs:'bob',top:0x2ba79c,dark:0x1c7a74,trim:0xf2e7c8,legs:0x33405e,cuff:0x4a5a80,shoe:0xf0b82e,sole:0xf6f2e8,iris:0x4a8a3a,lip:0x9a4a42},
 sailor:{skin:0xb07a52,hair:0x2a1a10,hs:null,top:0x23305a,legs:0x6a5a44,shoe:0x2a1c14,sole:0x1a120c,band:0xb8302a,iris:0x3a2a1a},
};
/** a damped spring: x chases a target with overshoot */
const spring=(s,target,k,c,dt)=>{s.v+=((target-s.x)*k-s.v*c)*dt;s.x+=s.v*dt;return s.x;};

export function makePerson(kind='wren'){const o=OUTFITS[kind],wr=kind==='wren',root=new THREE.Group(),fig=new THREE.Group();root.add(fig);const S0=1.42/1.72;fig.scale.setScalar(S0);
 const pelvis=new THREE.Group();pelvis.position.y=.95;fig.add(pelvis);
 const hip=new THREE.Mesh(new THREE.CapsuleGeometry(.125,.12,4,10),mat(o.legs));hip.rotation.z=Math.PI/2;hip.scale.z=.82;hip.castShadow=true;pelvis.add(hip);
 const spine=new THREE.Group();spine.position.y=.08;pelvis.add(spine);
 const topMat=o.stripe?new THREE.MeshStandardMaterial({vertexColors:true,map:stripeTex('#ffffff','#'+new THREE.Color(o.stripe).getHexString()),color:o.top,roughness:.8}):vmat(o.top,.82);
 const torso=new THREE.Mesh(kitGeo(BODY.torso,'acc'),topMat);torso.position.y=-.02;torso.scale.set(.84,.9,.98);torso.castShadow=true;spine.add(torso);
 const X={};// Wren's moving extras
 if(wr){
  // the hood lies bunched on the shoulders behind a soft collar; both bounce on a spring
  const hood=new THREE.Group();hood.position.set(0,.5,-.055);spine.add(hood);X.hood=hood;
  add(hood,new THREE.SphereGeometry(.105,14,10),mat(o.top,{roughness:.86}),0,-.015,-.045,{s:[1.2,.62,.8],r:[.5,0,0]});add(hood,new THREE.TorusGeometry(.075,.028,8,16),mat(o.dark,{roughness:.86}),0,.0,-.07,{r:[1.05,0,0],s:[1.15,1,.9]});
  add(spine,new THREE.TorusGeometry(.062,.026,8,16),mat(o.top,{roughness:.86}),0,.515,.004,{r:[Math.PI/2+.22,0,0]});
  // drawstrings and the museum lanyard with its badge swing from the collar
  X.strings=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*.038,.47,.105);spine.add(g);add(g,new THREE.CylinderGeometry(.006,.006,.13,5),mat(o.trim),0,-.065,0);add(g,new THREE.SphereGeometry(.011,6,5),mat(o.trim),0,-.135,0);return g;});
  const lan=new THREE.Group();lan.position.set(0,.47,.085);spine.add(lan);X.lan=lan;
  add(lan,new THREE.TorusGeometry(.1,.006,4,16,Math.PI),mat(0xc8302a),0,-.03,-.005,{r:[-.3,0,Math.PI]});
  add(lan,new THREE.BoxGeometry(.058,.078,.008),mat(0xf4f4ee,{roughness:.3}),0,-.17,.03,{r:[-.1,0,0]});add(lan,new THREE.BoxGeometry(.04,.024,.009),mat(o.top),0,-.155,.031,{r:[-.1,0,0]});add(lan,new THREE.BoxGeometry(.036,.006,.009),mat(0x3a3a3a),0,-.185,.031,{r:[-.1,0,0]});
  // kangaroo pocket, hem band, the print on the back
  add(spine,new THREE.CapsuleGeometry(.03,.14,4,8),mat(o.dark,{roughness:.86}),0,.105,.094,{r:[0,0,Math.PI/2],s:[1,1,.45]});
  const pr=add(spine,new THREE.PlaneGeometry(.17,.085),new THREE.MeshStandardMaterial({map:backPrint(),transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}),0,.33,-.079,{r:[0,Math.PI,0],cast:false});pr.rotation.x=.04;}
 if(o.band){const bel=new THREE.Mesh(new THREE.TorusGeometry(.15,.025,6,18),mat(o.band));bel.rotation.x=Math.PI/2;bel.position.y=.02;spine.add(bel);}
 const neck=new THREE.Group();neck.position.y=wr?.525:.55;spine.add(neck);const nk=new THREE.Mesh(new THREE.CylinderGeometry(.04,.05,.09,10),mat(o.skin,{roughness:.6}));nk.position.y=.02;neck.add(nk);
 const H=makeHead({skin:o.skin,hair:o.hair,hs:o.hs,iris:o.iris,lo:!wr});const hs=wr?1.1:1;H.g.scale.set(.105*hs,.112*hs,.108*hs);H.g.position.y=wr?.155:.15;neck.add(H.g);H.g.traverse(m=>{if(m.isMesh)m.castShadow=true;});
 if(wr){
  // the mouth: a lip line that curves into a smile or a frown, and a dark opening for gasps (head units, face toward +z)
  const mg=new THREE.Group();mg.position.set(0,-.47,.75);mg.rotation.x=.16;H.g.add(mg);
  // the lip arc is bent back round the curve of the jaw so its corners sink into the cheeks instead of standing proud in profile
  const lg=new THREE.TorusGeometry(.2,.022,5,14,Math.PI*.56);lg.rotateZ(Math.PI*1.22);{const q=lg.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i);q.setZ(i,q.getZ(i)-2.6*x*x);}lg.computeVertexNormals();}
  X.lips=add(mg,lg,mat(o.lip,{roughness:.5}),0,.16,0,{cast:false});
  X.open=add(mg,new THREE.SphereGeometry(.1,12,8),mat(0x3a1418,{roughness:.6}),0,-.02,-.03,{s:[1,.7,.5],cast:false});X.open.scale.setScalar(.001);
  X.brow=H.g.children.filter(c=>c.isMesh)[1]||null;X.mouth={sm:1,op:0,br:0};
  // a short ponytail on two springs, tied with a cream band
  const pt=new THREE.Group();pt.position.set(0,.205,-.092);neck.add(pt);const hm=mat(o.hair,{roughness:.5});
  add(pt,new THREE.TorusGeometry(.024,.01,6,10),mat(o.trim),0,-.005,0,{r:[Math.PI/2,0,0]});add(pt,new THREE.SphereGeometry(.036,10,8),hm,0,-.045,0,{s:[1,1.5,1]});
  const p2=new THREE.Group();p2.position.y=-.09;pt.add(p2);add(p2,new THREE.SphereGeometry(.03,10,8),hm,0,-.04,0,{s:[.95,1.6,.95]});const p3=new THREE.Group();p3.position.y=-.08;p2.add(p3);add(p3,new THREE.ConeGeometry(.022,.07,8),hm,0,-.03,0,{r:[Math.PI,0,0]});
  X.pt=[pt,p2,p3];X.s1={x:.55,v:0};X.s2={x:0,v:0};X.sh={x:0,v:0};X.sl={x:0,v:0};}
 if(o.band){const sc=new THREE.Mesh(new THREE.SphereGeometry(.118,14,8,0,Math.PI*2,0,Math.PI*.5),mat(o.band,{roughness:.8}));sc.position.y=.17;sc.scale.set(1,.9,1.05);neck.add(sc);
  const knot=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),mat(o.band));knot.position.set(0,.2,-.12);neck.add(knot);}
 const arm=[-1,1].map(s=>{const hand=new THREE.Mesh(kitGeo(s>0?BODY.handL:BODY.handR,'acc'),vmat(o.skin,.6));hand.scale.setScalar(wr?.135:.12);hand.castShadow=true;
  const L=limb(.29,.26,.05,o.top,o.top,hand,['sleeve','sleeve']);L.root.position.set(s*.19,.46,0);spine.add(L.root);L.hand=hand;
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.058,.055,.05,12),mat(o.trim||o.top));cuff.position.y=-.245;L.j.add(cuff);return L;});
 const leg=[-1,1].map(s=>{const foot=new THREE.Group();const sh=new THREE.Mesh(kitGeo(BODY.shoe,'acc'),vmat(o.shoe,.55));sh.scale.set(wr?.4:.3,.22,.34);sh.position.set(0,.0,.02);sh.castShadow=true;foot.add(sh);
  if(wr){const so=new THREE.Mesh(kitGeo(BODY.sole,'acc'),vmat(o.sole,.6));so.scale.set(.4,.3,.34);so.position.set(0,.045,.02);foot.add(so);
   add(foot,new THREE.BoxGeometry(.05,.012,.06),mat(o.sole),0,.018,.1,{r:[-.5,0,0],cast:false});}
  const L=limb(.44,.44,.072,o.legs,o.legs,foot,['pant','pantL']);L.root.position.set(s*.095,-.02,0);pelvis.add(L.root);L.foot=foot;
  if(wr)add(L.j,new THREE.CylinderGeometry(.07,.074,.05,10),mat(o.cuff),0,-.405,0);return L;});
 const P={root,fig,pelvis,spine,neck,head:H,arm,leg,X,ph:0,lean:0,facing:1,yaw:Math.PI/2,t:0,st:'idle',stT:0,sq:{x:0,v:0},pvx:0,idleT:0,tilt:0,twist:0};
 P.face=d=>{P.facing=d;};
 /** squash-and-stretch impulses: hop() stretches for a take-off, thud(k) flattens for a landing of strength 0..1 */
 P.hop=()=>{P.sq.v=-7.5;};P.thud=k=>{P.sq.v=5+9*cl(k,0,1);};
 Object.defineProperty(P,'squash',{set(v){P.thud(v);},get(){return P.sq.x;}});
 // state: idle run skid slide jump fall land climb swing press hide mop rewind daze
 // ex: {era, look:[dx,dy] (a thing worth watching, relative to Wren), rope (angle), impact}
 P.pose=(st,vx,vy,dt,ex={})=>{P.t+=dt;if(st!==P.st){P.st=st;P.stT=0;}else P.stT+=dt;const T=P.stT,sp=Math.abs(vx);
  P.ph+=dt*(st==='run'?Math.max(7,sp*2.6):st==='climb'?Math.abs(vy)*2.2:st==='mop'?3:st==='swing'?2:0);
  const s=Math.sin(P.ph),c=Math.cos(P.ph),acc=cl((vx-P.pvx)/Math.max(dt,1e-3),-80,80)*P.facing;P.pvx=vx;P.idleT=st==='idle'?P.idleT+dt:0;
  let k=Math.min(1,dt*14),shy=[0,0],hip=[0,0],knee=[0,0],sh=[0,0],el=[0,0],shz=[0,0],lean=0,py=.95,yaw=P.facing>0?Math.PI/2:-Math.PI/2,nk=0,nkx=0,tw=0,tilt=0,sm=.6,op=0,br=0,lookY=null,lookX=null,wide=0;
  if(st==='idle'){const br2=Math.sin(P.t*2.1);knee=[.06,.04];hip=[-.03,.02];sh=[-.06+br2*.02,-.04-br2*.02];el=[-.22,-.2];shz=[.09,-.09];py=.95+br2*.007;yaw=lerp(yaw,0,.28);nk=Math.sin(P.t*.55)*.16;tilt=Math.sin(P.t*.8)*.02;sm=.8;
   if(ex.era==='iceage'){const sv=Math.sin(P.t*34)*.012,rub=Math.sin(P.t*7)*.12;sh=[-.62+rub,-.62-rub];el=[-1.95,-1.9];shz=[-.05,.05];shy=[1.05,-1.05];lean=.1;knee=[.14,.12];tilt=sv*2;py=.94;sm=-.2;nk*=.5;}
   else if(ex.era==='moon'){sh=[-.3+br2*.05,-.25];shz=[.4,-.4];el=[-.4,-.4];py=.955+Math.sin(P.t*1.3)*.012;}
   else if(P.idleT>5&&(P.idleT%7)<1.6){const q=(P.idleT%7)/1.6;sh[1]=-1.5;el[1]=-2.2;nkx=.2*Math.sin(q*Math.PI);}// a glance at an empty wrist: what time is it, anyway
  }
  else if(st==='run'){const a=Math.min(1,sp/5);hip=[(-.95*s-.12)*a,(.95*s-.12)*a];knee=[(.22+1.45*Math.max(0,c))*a,(.22+1.45*Math.max(0,-c))*a];sh=[.85*s*a,-.85*s*a];el=[-1.35-.25*s*a,-1.35+.25*s*a];shz=[.06,-.06];
   lean=.16*a+cl(acc*.006,-.18,.2);py=.93+Math.abs(s)*.05*a-.02*a;tw=-s*.24*a;tilt=c*.03*a;sm=.3;lookX=0;}
  else if(st==='skid'){hip=[-.75,-.2];knee=[.25,.9];sh=[-.5,.9];el=[-.9,-.5];shz=[.7,-.5];lean=-.34;py=.86;sm=-.3;op=.25;br=.5;}
  else if(st==='slide'){const w=Math.sin(P.t*9)*.25;hip=[-.5,.35];knee=[.5,.45];sh=[-.3+w,-.3-w];el=[-.35,-.35];shz=[1.25+w*.4,-1.25+w*.4];lean=.02+w*.1;py=.88;tilt=w*.12;op=.3;br=.6;}
  else if(st==='jump'||st==='fall'){k=Math.min(1,dt*20);const up=cl(vy/10,-1,1),ap=1-Math.min(1,Math.abs(vy)/5);// up: rising 1 .. falling -1; ap: 1 at the apex
   const r=Math.max(0,up),f=Math.max(0,-up),wob=Math.sin(P.t*16)*.12*f;
   hip=[-1.15*r-.95*ap-.3*f,-.1*r-.7*ap+.2*f];knee=[1.5*r+1.5*ap+.4*f,.3*r+1.25*ap+.25*f];sh=[-2.7*r-1.3*ap-2.5*f+wob,.55*r-1.0*ap-2.3*f-wob];el=[-.25-.4*ap,-.7*r-.4*ap-.3*f];shz=[.15+.8*ap+.55*f,-.15-.8*ap-.55*f];
   lean=.1*r-.08*f+cl(vx*.012*P.facing,-.1,.1);py=.97;lookY=cl(vy*.03,-.3,.3);op=.15+.5*f*f;br=.3+.5*f;sm=.5*r;tw=.15*r;}
  else if(st==='land'){k=Math.min(1,dt*22);const q=Math.min(1,T/.2),d=Math.sin(q*Math.PI*.5);hip=[lerp(-.95,-.2,d),lerp(-.8,-.1,d)];knee=[lerp(1.6,.3,d),lerp(1.45,.25,d)];sh=[lerp(.5,-.1,d),lerp(.4,-.1,d)];el=[-.6,-.6];shz=[lerp(.9,.15,d),lerp(-.9,-.15,d)];py=lerp(.74,.93,d);lean=lerp(.32,.05,d);sm=.4;}
  else if(st==='climb'){const a=s;hip=[-.65-a*.5,-.65+a*.5];knee=[1.15+a*.5,1.15-a*.5];sh=[-2.55-a*.5,-2.55+a*.5];el=[-.45+a*.35,-.45-a*.35];shz=[-.12,.12];yaw=Math.PI;py=.92+Math.abs(c)*.03;tilt=a*.07;tw=a*.12;nkx=-.3;sm=.2;}
  else if(st==='swing'){const a=ex.rope??0,w=cl(vx*.07,-.9,.9)*P.facing;hip=[-.45-w,-.2-w*.8];knee=[.5+Math.max(0,w)*.6,.75+Math.max(0,-w)*.4];sh=[-3.05,-2.95];el=[-.12,-.2];shz=[-.08,.08];py=.95;lean=-w*.2;tilt=0;sm=1;op=.25;br=.4;P.fig.rotation.z=lerp(P.fig.rotation.z,-a*.75,k);}
  else if(st==='press'){k=Math.min(1,dt*24);if(T<.13){sh=[.55,-.2];el=[-1.5,-.4];lean=-.1;hip=[.1,-.1];knee=[.25,.2];py=.92;tw=-.35;}else{sh=[-1.5,.5];el=[-.05,-.5];lean=.22;hip=[-.3,.25];knee=[.3,.05];py=.93;tw=.3;}sm=1;lookY=-.2;br=.5;}
  else if(st==='hide'){hip=[-1.6,-1.6];knee=[2.2,2.2];sh=[-.9,-.9];el=[-1.4,-1.4];py=.48;lean=.45;sm=-.4;br=.7;nk=Math.sin(P.t*2.4)*.35;}
  else if(st==='mop'){sh=[-.9+s*.25,-.7+s*.25];el=[-.6,-.7];lean=.2;hip=[-.1,.1];knee=[.15,.1];yaw=P.facing>0?Math.PI/2-.4:-Math.PI/2+.4;sm=.2;}
  else if(st==='rewind'){k=Math.min(1,dt*30);const j=Math.sin(P.t*70);hip=[-1.25+j*.1,-.85-j*.1];knee=[.35,.6];sh=[-1.9-j*.15,-1.5+j*.15];el=[-.15,-.3];shz=[.5,-.5];lean=-.6;py=.98;tw=j*.1;tilt=j*.05;sm=0;op=1;br=1;wide=1;nkx=.35;}
  else if(st==='daze'){const d=Math.max(0,1-T/.55);hip=[-.5,-.45];knee=[.9,.85];sh=[-.75,-.75];el=[-.5,-.5];shz=[.1,-.1];lean=.42;py=.84;nk=Math.sin(T*30)*.5*d;sm=-.3;op=.2;br=.2;yaw=lerp(yaw,0,.2);}
  P.pelvis.position.y=lerp(P.pelvis.position.y,py,k);P.lean=lerp(P.lean,lean,k);P.spine.rotation.x=P.lean;P.twist=lerp(P.twist,tw,k);P.spine.rotation.y=P.twist;P.pelvis.rotation.y=-P.twist*.45;
  P.tilt=lerp(P.tilt,tilt,k);if(st!=='swing')P.fig.rotation.z=lerp(P.fig.rotation.z,P.tilt,k);
  for(let i=0;i<2;i++){const L=P.leg[i],A=P.arm[i],sg=i?1:-1;L.root.rotation.x=lerp(L.root.rotation.x,hip[i],k);L.j.rotation.x=lerp(L.j.rotation.x,knee[i],k);L.foot.rotation.x=lerp(L.foot.rotation.x,(st==='jump'||st==='fall'||st==='swing'||st==='rewind')?.55:Math.max(0,knee[i]-.9)*.5,k);
   A.root.rotation.x=lerp(A.root.rotation.x,sh[i],k);A.root.rotation.y=lerp(A.root.rotation.y,shy[i],k);A.root.rotation.z=lerp(A.root.rotation.z,sg*-.1+shz[i]*-sg,k);A.j.rotation.x=lerp(A.j.rotation.x,el[i],k);}
  P.neck.rotation.x=lerp(P.neck.rotation.x,-P.lean*.6+nkx,k);P.neck.rotation.y=lerp(P.neck.rotation.y,nk-P.twist*.8,k);
  let dy=yaw-P.yaw;while(dy>Math.PI)dy-=Math.PI*2;while(dy<-Math.PI)dy+=Math.PI*2;P.yaw+=dy*Math.min(1,dt*16);P.fig.rotation.y=P.yaw;
  // squash and stretch on a spring, anchored at the feet
  const q=cl(spring(P.sq,0,260,15,Math.min(dt,.033)),-.6,.9);P.fig.scale.set(S0*(1+q*.2),S0*(1-q*.24),S0*(1+q*.2));
  H.update(dt);
  if(wr){const m=X.mouth;m.sm=lerp(m.sm,sm,k);m.op=lerp(m.op,op,k);m.br=lerp(m.br,br,k);
   X.lips.scale.set(1-m.op*.35,m.sm*.9+(m.sm<0?-.25:.25),1);X.lips.position.y=m.sm>=0?.16:-.14;X.lips.visible=m.op<.6;X.open.scale.set(Math.max(.001,.55+m.op*.75),Math.max(.001,m.op*1.5),Math.max(.001,m.op));
   if(X.brow){X.brow.position.y=m.br*.09;X.brow.position.z=m.br*.01;}
   if(wide)for(const l of H.lids)l.rotation.x=-.95;
   // gaze: something to watch (the Moment, a hazard), else where the jump is going
   if(ex.look&&st!=='rewind'){const fwd=ex.look[0]*P.facing;H.look(st==='idle'?cl(-P.facing*.3*(fwd<0?-1:1),-.3,.3):0,cl(ex.look[1]*.07,-.25,.3));}else if(lookY!==null)H.look(lookX??0,lookY);
   // hair, hood, lanyard and drawstrings trail the body: forward speed sweeps them back, a fall lifts them
   const fw=vx*P.facing,d=Math.min(dt,.033),rw=st==='rewind'?-1.6:0,target=.55+cl(fw*.1,-.4,.85)-cl(vy*.06,-.5,1.1)+rw+(st==='climb'?-.2:0);
   const a1=cl(spring(X.s1,target,150,7,d),-1.3,2.6),a2=cl(spring(X.s2,(a1-.55)*.7,90,5,d),-1.2,1.4);X.pt[0].rotation.x=a1;X.pt[1].rotation.x=a2*.7;X.pt[2].rotation.x=a2*.6;X.pt[0].rotation.z=P.twist*.8+Math.sin(P.t*3)*.03;
   const hb=cl(spring(X.sh,cl(-vy*.02,-.25,.3)+(st==='run'?Math.abs(c)*.06:0),200,9,d),-.4,.5);X.hood.rotation.x=hb;X.hood.position.y=.5+hb*.03;
   const sw=cl(spring(X.sl,cl(-fw*.07-acc*.004,-.9,.9)-P.lean*.9+(vy<-2?-.5:0),70,4,d),-1.4,1.4);X.lan.rotation.x=-sw;X.lan.rotation.z=st==='run'?s*.18:0;for(const g of X.strings){g.rotation.x=-sw*.8;g.rotation.z=st==='run'?-s*.25:0;}}
 };
 return P;}
