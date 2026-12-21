// RUNLINE — the Blender-built people (js/chars3d/runners.js, made by tools/blender/runnerkit.py): MIRA the heroine (her own
// arms and legs are the first-person viewmodel; her whole body is the third-person and replay model), the rival runners,
// the personal-best ghost (her body in a hologram shader) and the rooftop security chasers. Every body is a hierarchy of
// rigid sculpted parts hung on its joints (hips, abdomen, chest, neck, head, shoulders, elbows, wrists, hips, knees,
// ankles) and posed procedurally per move: run, sprint, jump, vault, slide, wall-run, climb, swing, zip-line, roll.
import * as THREE from '../vendor/three.module.min.js';
import {RUNNERKIT,RUNNER_META} from '../js/chars3d/runners.js';
const _D=new THREE.Vector3(),V=THREE.Vector3,TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k;

/* ---------- decode + geometry ---------- */
const raw=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;};
const DEC=new Map();
function decode(name){let d=DEC.get(name);if(d)return d;const k=RUNNERKIT[name];if(!k)return null;const n=k.n,q=new Int16Array(raw(k.p).buffer),N=new Int8Array(raw(k.N).buffer),P=new Float32Array(n*3),NN=new Float32Array(n*3);
 for(let i=0;i<n*3;i++){const c=i%3;P[i]=k.lo[c]+(q[i]+32768)/65535*(k.hi[c]-k.lo[c]);NN[i]=N[i]/127;}
 d={n,P,N:NN,A:raw(k.a),S:raw(k.s),I:new Uint16Array(raw(k.i).buffer)};DEC.set(name,d);return d;}
// slot roughness / metalness: skin top bottom trim hair dark white accent lens
const RGH=[.52,.62,.78,.6,.7,.5,.45,.4,.08],MET=[0,0,0,0,0,.1,0,0,.9];
const GEO=new Map();
// geometry of one part; the authoring frame faces +z, the game's bodies face -z (sx/sz flip), right limbs mirror x
export function partGeo(name,pal,key,mir=false){const ck=name+'|'+key+'|'+(mir?1:0);if(GEO.has(ck))return GEO.get(ck);const d=decode(name);if(!d)return null;
 const n=d.n,P=new Float32Array(d.P),N=new Float32Array(d.N),C=new Float32Array(n*3),Rg=new Float32Array(n*2),sx=mir?1:-1,sz=-1;
 for(let i=0;i<n;i++){P[i*3]*=sx;N[i*3]*=sx;P[i*3+2]*=sz;N[i*3+2]*=sz;const s=d.S[i],c=pal[s]||pal[0],ao=.3+.7*Math.pow(d.A[i]/255,.9);C[i*3]=c.r*ao;C[i*3+1]=c.g*ao;C[i*3+2]=c.b*ao;Rg[i*2]=RGH[s]??.5;Rg[i*2+1]=MET[s]??0;}
 let I=d.I;if(sx*sz<0){I=new Uint16Array(I.length);for(let i=0;i<I.length;i+=3){I[i]=d.I[i];I[i+1]=d.I[i+2];I[i+2]=d.I[i+1];}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('rm',new THREE.BufferAttribute(Rg,2));
 g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();GEO.set(ck,g);return g;}
// a standard material that reads per-vertex roughness and metalness, so one draw call holds skin, fabric and mirrored visors
export function kitMat(o={}){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:.8,...o});
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 rm;varying vec2 vRM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRM=rm;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*vRM.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=metalness*vRM.y;');};
 m.customProgramCacheKey=()=>'runnerkit';return m;}
/* ---------- hologram material (the personal-best ghost) ---------- */
export function holoMat(col){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,
 uniforms:{uC:{value:new THREE.Color(col)},uT:{value:0},uA:{value:1}},
 vertexShader:'varying vec3 vN;varying vec3 vV;varying float vY;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;vN=normalMatrix*normal;vY=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform vec3 uC;uniform float uT,uA;varying vec3 vN;varying vec3 vV;varying float vY;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.6);float s=.72+.28*sin(vY*42.-uT*9.);float d=smoothstep(80.,3.,length(vV))*.5+.5;gl_FragColor=vec4(uC*(.8+f*1.8)*s,(.2+f*.8)*uA*d);}'});}

const col=c=>new THREE.Color(c);
// look: skin top bottom trim hair dark white acc lens
export const LOOKS={
 mira:{kit:'mira',skin:'#c48662',top:'#ecebe6',bottom:'#272b35',trim:'#3b404c',hair:'#2a1a12',dark:'#17191e',white:'#f6f6f3',acc:'#ff4d1a',lens:'#222'},
 pip:{kit:'kes',skin:'#e0b08c',top:'#9be22c',bottom:'#22262e',trim:'#2c3038',hair:'#d8a15a',dark:'#1a1c21',white:'#f0f0ee',acc:'#2fd0ff',lens:'#222'},
 kestrel:{kit:'kes',skin:'#8a5a3c',top:'#ff7a1a',bottom:'#1d2129',trim:'#f2f2ee',hair:'#160e0a',dark:'#15171c',white:'#f6f6f3',acc:'#1ad1c0',lens:'#222'},
 vanta:{kit:'vanta',skin:'#d29a76',top:'#3a2350',bottom:'#2a2a30',trim:'#1e1424',hair:'#120c0c',dark:'#121216',white:'#e8e4f0',acc:'#ff2fb4',lens:'#222'},
 zero:{kit:'zero',skin:'#b8805c',top:'#16181c',bottom:'#1e2026',trim:'#e8eaee',hair:'#0c0c0e',dark:'#0e0f12',white:'#f2f4f6',acc:'#19e3ff',lens:'#4fdcff'},
 warden:{kit:'warden',skin:'#a87050',top:'#283552',bottom:'#1f2533',trim:'#3c475e',hair:'#1a120c',dark:'#14171d',white:'#e8e8e4',acc:'#ffd21a',lens:'#222'},
 riot:{kit:'riot',skin:'#c99070',top:'#2a2e36',bottom:'#1f2329',trim:'#454b56',hair:'#14100c',dark:'#111317',white:'#e4e4e0',acc:'#ffd21a',lens:'#3a5a7a'}};
export function palette(L){return[col(L.skin),col(L.top),col(L.bottom),col(L.trim),col(L.hair),col(L.dark),col(L.white),col(L.acc),col(L.lens)];}
const REST=RUNNER_META._rest;
const restOf=n=>{if(REST[n])return REST[n];const m=REST[n.replace(/R$/,'L')];return[-m[0],m[1],m[2]];};
// the authoring frame faces +z, the game frame faces -z (x and z negated)
const fr=a=>new V(-a[0],a[1],-a[2]);
const offs=(a,b)=>fr(restOf(a)).sub(fr(restOf(b)));
let MATS=new Map();const matFor=key=>{let m=MATS.get(key);if(!m){m=kitMat();MATS.set(key,m);}return m;};

/* ======================= full-body figure ======================= */
// same posing contract as the old hologram figure: g faces -z; pose(tag, speed, vy, side, dt, t)
export class Figure{
 constructor(lookId,label,o={}){const L=LOOKS[lookId]||LOOKS.mira,pal=palette(L),kit=L.kit,key=lookId;this.look=lookId;
  const mat=this.mat=o.holo?holoMat(o.holo):matFor('solid');this.holo=!!o.holo;this.g=new THREE.Group();const g=this.g;this.parts=[];
  const mesh=(name,mir)=>{const geo=partGeo(kit+name,pal,key,mir);const m=new THREE.Mesh(geo,mat);m.castShadow=!o.holo;m.receiveShadow=false;this.parts.push(m);return m;};
  this.pelvis=new THREE.Group();this.pelvis.position.y=restOf('root')[1];g.add(this.pelvis);this.pelvis.add(mesh('Hips'));
  this.spine=new THREE.Group();this.spine.position.copy(offs('spine','root'));this.pelvis.add(this.spine);this.spine.add(mesh('Spine'));
  this.chest=new THREE.Group();this.chest.position.copy(offs('chest','spine'));this.spine.add(this.chest);this.chest.add(mesh('Chest'));
  this.neck=new THREE.Group();this.neck.position.copy(offs('neck','chest'));this.chest.add(this.neck);this.neck.add(mesh('Neck'));
  this.head=new THREE.Group();this.head.position.copy(offs('head','neck'));this.neck.add(this.head);this.head.add(mesh('Head'));
  this.arm=['L','R'].map(s=>{const r=s==='R';const root=new THREE.Group();root.position.copy(offs('sh'+s,'chest'));this.chest.add(root);root.add(mesh('ArmU',r));
   const j=new THREE.Group();j.position.copy(offs('el'+s,'sh'+s));root.add(j);j.add(mesh('ArmF',r));const end=new THREE.Group();end.position.copy(offs('ha'+s,'el'+s));j.add(end);end.add(mesh('Hand',r));return{root,j,end};});
  this.leg=['L','R'].map(s=>{const r=s==='R';const root=new THREE.Group();root.position.copy(offs('hip'+s,'root'));this.pelvis.add(root);root.add(mesh('Thigh',r));
   const j=new THREE.Group();j.position.copy(offs('kn'+s,'hip'+s));root.add(j);j.add(mesh('Shin',r));const end=new THREE.Group();end.position.copy(offs('ft'+s,'kn'+s));j.add(end);end.add(mesh('Foot',r));return{root,j,end};});
  this.col=o.tagCol||'#ffffff';if(label){const c=document.createElement('canvas');this.lc=c;c.width=256;c.height=64;
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;this.tag=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,depthTest:false,fog:false}));this.tag.scale.set(1.1,.275,1);this.tag.position.y=2.3;this.setLabel(label);this.tag.renderOrder=5;g.add(this.tag);}
  this.ph=Math.random()*6;this.lean=0;this.roll=0;this.g.frustumCulled=false;this.alpha=1;}
 setLabel(s){if(!this.lc||this.lab===s)return;this.lab=s;const x=this.lc.getContext('2d');x.clearRect(0,0,256,64);x.font="700 28px 'JetBrains Mono', monospace";x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(8,10,16,.66)';x.beginPath();x.roundRect(8,8,240,48,24);x.fill();x.fillStyle=this.col;x.fillText(s,128,33);this.tag.material.map.needsUpdate=true;}
 // fade out when the camera is inside the body (hologram fades smoothly, solid bodies hide)
 fade(a){this.alpha=a;if(this.holo)this.mat.uniforms.uA.value=a;else for(const p of this.parts)p.visible=a>.35;}
 // pose: tag r/j/w/s/u/g/m/v/f/b(swing)/z(zip)/c(climb)/t(tackle)/roll/cheer/idle, speed m/s, vy, side (wall side or swing phase)
 pose(st,sp,vy,side,dt,t){const P=this;if(this.holo)P.mat.uniforms.uT.value=t;const k=Math.min(1,dt*12);const run=st==='r'||st==='w'||st==='idle'&&sp>1;
  P.ph+=dt*(st==='w'?13:Math.max(5,sp*1.08));const s=Math.sin(P.ph),c=Math.cos(P.ph);
  let hip=[0,0],knee=[0,0],sh=[0,0],el=[0,0],shz=[0,0],lean=0,roll=0,py=.95,spX=0,headX=0;
  if(st==='idle'&&sp<1){hip=[.02,-.04];knee=[-.06,-.1];sh=[.1,-.05];el=[.3,.22];shz=[.1,-.1];py=.94+Math.sin(t*2)*.008;lean=-.03+Math.sin(t*1.3)*.01;}
  else if(st==='cheer'){hip=[0,0];knee=[-.05,-.05];sh=[2.9+Math.sin(t*6)*.15,2.7];el=[.2,.3];shz=[.25,-.25];py=.95+Math.abs(Math.sin(t*5))*.06;}
  else if(run){const a=Math.min(1,sp/9);hip=[.9*s*a+.12,-.9*s*a+.12];knee=[-(.35+1.35*Math.max(0,-c))*a-.1,-(.35+1.35*Math.max(0,c))*a-.1];sh=[-.85*s*a,.85*s*a];el=[1.45,1.45];lean=-.24*a;py=.93+Math.abs(c)*.06*a;
   if(st==='w'){roll=-side*.45;shz[side>0?1:0]=-side*1.3;sh[side>0?1:0]=.6;el[side>0?1:0]=.2;}}
  else if(st==='t'){const a=Math.min(1,sp/9);hip=[.9*s*a+.3,-.9*s*a+.3];knee=[-.9,-.9];sh=[1.5,1.6];el=[.25,.3];shz=[.2,-.2];lean=-.5;py=.85;}
  else if(st==='s'){hip=[1.45,.95];knee=[-.08,-1.7];sh=[.5,-.4];el=[.4,.9];shz=[.5,-.3];py=.42;spX=.55;}
  else if(st==='roll'){hip=[2.1,2.1];knee=[-2.2,-2.2];sh=[1.6,1.6];el=[1.2,1.2];py=.45;lean=-1.1;}
  else if(st==='u'){hip=[.7,.3];knee=[-1.1,-.6];sh=[.9,-.2];el=[.4,.5];shz=[side*.9,side*.9];py=.78;roll=side*.35;lean=-.15;}
  else if(st==='g'){hip=[.35,-.2];knee=[-.6,-.3];sh=[2.7,.2];el=[.05,.6];shz=[0,-.2];lean=-.1;py=.95;}
  else if(st==='b'){const w=Math.sin(t*4.2);hip=[.5+w*.45,.35+w*.45];knee=[-.4-Math.max(0,w)*.6,-.3-Math.max(0,w)*.6];sh=[3.05,3.05];el=[.05,.05];shz=[.12,-.12];py=.95;lean=w*.12;headX=.25;}
  else if(st==='z'){hip=[1.1,.8];knee=[-1.2,-1.0];sh=[2.95,2.85];el=[.15,.2];shz=[.05,-.05];py=.95;lean=.05;headX=.2;}
  else if(st==='m'||st==='c'){const cy=Math.sin(t*9);hip=[1.3+cy*.3,.5-cy*.3];knee=[-1.8,-1.2];sh=[2.6+cy*.2,2.6-cy*.2];el=[.5,.5];py=.85;lean=-.4;}
  else if(st==='v'){hip=[1.6,1.2];knee=[-2,-1.6];sh=[.6,.9];el=[.1,.1];shz=[-.1,.5];py=.85;lean=-.35;roll=.25;}
  else{/* air */const up=cl(vy/8,-1,1);hip=[.95,.25];knee=[-1.5,-.7];sh=[1.2-up*.6,.6+up*.4];el=[.7,.9];shz=[.5,-.5];lean=-.12;}
  P.pelvis.position.y=lerp(P.pelvis.position.y,py,k);P.lean=lerp(P.lean,lean,k);P.roll=lerp(P.roll,roll,k);P.spine.rotation.x=lerp(P.spine.rotation.x,(P.lean+spX)*.55,k);P.chest.rotation.x=lerp(P.chest.rotation.x,(P.lean+spX)*.45,k);P.g.rotation.z=P.roll;
  P.chest.rotation.y=lerp(P.chest.rotation.y,run?-s*.18*Math.min(1,sp/9):0,k);P.pelvis.rotation.y=lerp(P.pelvis.rotation.y,run?s*.12*Math.min(1,sp/9):0,k);
  for(let i=0;i<2;i++){const L=P.leg[i],A=P.arm[i],sg=i?1:-1;L.root.rotation.x=lerp(L.root.rotation.x,hip[i],k);L.j.rotation.x=lerp(L.j.rotation.x,knee[i],k);L.end.rotation.x=lerp(L.end.rotation.x,-knee[i]*.35-hip[i]*.15,k);
   A.root.rotation.x=lerp(A.root.rotation.x,sh[i],k);A.root.rotation.z=lerp(A.root.rotation.z,sg*.1+shz[i],k);A.j.rotation.x=lerp(A.j.rotation.x,el[i],k);}
  P.neck.rotation.x=-(P.spine.rotation.x+P.chest.rotation.x)*.6+headX;}
}

/* ======================= first-person viewmodel ======================= */
// MIRA's own sculpted arms (taped fingerless gloves, wrist wraps, a grapple launcher on the left forearm) and legs
export class Viewmodel{
 constructor(vmCam,vmScene){this.cam=vmCam;this.scene=vmScene;const L=LOOKS.mira,pal=palette(L),mat=kitMat({envMapIntensity:.6});
  const dev=new THREE.MeshStandardMaterial({color:0x22252c,metalness:.75,roughness:.3}),led=new THREE.MeshStandardMaterial({color:0x111111,emissive:0xff6a1a,emissiveIntensity:3});this.led=led;
  const mesh=(name,mir)=>{const m=new THREE.Mesh(partGeo('mira'+name,pal,'mira',mir),mat);m.frustumCulled=false;return m;};
  const chain=(top,mid,end,names,mir,s)=>{const root=new THREE.Group(),up=mesh(names[0],mir),j=new THREE.Group(),lo=mesh(names[1],mir),e=new THREE.Group();
   root.add(up);j.position.copy(offs(mid+s,top+s));root.add(j);j.add(lo);e.position.copy(offs(end+s,mid+s));j.add(e);e.add(mesh(names[2],mir));return{root,j,end:e,up,lo};};
  // arms hang off the camera (scaled a touch so they read at the edge of a wide FOV)
  this.arms=['L','R'].map((s,i)=>{const L=chain('sh','el','ha',['ArmU','ArmF','Hand'],s==='R',s);const sx=i?1:-1;L.root.position.set(sx*.2,-.3,.14);L.root.scale.setScalar(1.05);this.cam.add(L.root);
   if(s==='L'){const box=new THREE.Mesh(new THREE.BoxGeometry(.06,.11,.05),dev);box.position.set(-.012,-.13,-.04);L.j.add(box);const l=new THREE.Mesh(new THREE.BoxGeometry(.01,.08,.008),led);l.position.set(-.012,-.13,-.067);L.j.add(l);
    const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.013,.013,.07,8),dev);barrel.position.set(-.012,-.2,-.045);L.j.add(barrel);L.hook=barrel;L.dev=[box,l,barrel];}
   return L;});
  // legs below the eye (hips + thighs + shins + sneakers), seen when looking down, sliding, wall-running and in the air
  this.legsG=new THREE.Group();vmScene.add(this.legsG);const hp=mesh('Hips');hp.position.y=-.02;this.legsG.add(hp);
  this.legs=['L','R'].map((s,i)=>{const L=chain('hip','kn','ft',['Thigh','Shin','Foot'],s==='R',s);L.root.position.set((i?1:-1)*.095,0,0);this.legsG.add(L.root);return L;});
  this.ph=0;this.t=0;this.kick=0;this.land=0;this.dash=0;this.vis=true;}
 update(dt,R){this.t+=dt;const k=Math.min(1,dt*14),kf=Math.min(1,dt*20);const sp=R.hs,st=R.state,g=R.ground;
  this.ph+=dt*(st==='wall'?13.5:g?Math.max(4,sp*1.05):0);const s=Math.sin(this.ph),c=Math.cos(this.ph);const a=g||st==='wall'?Math.min(1,sp/10):0;
  this.dash=Math.max(0,this.dash-dt*4);this.land=Math.max(0,this.land-dt*3);
  // arm targets [shoulder pitch, shoulder roll, elbow] for left/right
  let A=[[.15,.05,.35],[.15,-.05,.35]];
  if(st==='mantle'){const m=R.mantle,kk=m?Math.min(1,m.t/m.dur):1;const pr=kk<.45?1.25:lerp(1.25,.35,(kk-.45)/.55);A=[[pr,.25,.25+kk*.5],[pr,-.25,.25+kk*.5]];}
  else if(st==='grap'){A=[[1.62,.05,.04],[.7+s*.1,-.1,1.2]];}
  else if(st==='swing'||st==='zip'){const gr=2.72;A=[[gr,.3,.12],[gr,-.3,.12]];}
  else if(st==='slide'){A=[[.95,.35,.25],[.25,-.2,.6]];}
  else if(st==='roll'){A=[[1.1,.5,1.6],[1.1,-.5,1.6]];}
  else if(st==='wall'){const w=R.wallSide>0?1:0,f=1-w;A[w]=[1.2,(w?-1:1)*-.62,.18];A[f]=[.55+.7*s,(f?-1:1)*.08,1.45];}
  else if(g&&sp>1.2){A=[[.42+.82*s*a,.12,1.55+.15*s],[.42-.82*s*a,-.12,1.55-.15*s]];}
  else if(!g){const up=cl(R.vel.y/8,-1,1);A=[[1.05-up*.25,.2,.75],[.95-up*.3,-.2,.85]];if(R.vel.y<-9){A[0][0]=1.6+Math.sin(this.t*9)*.15;A[1][0]=1.5+Math.cos(this.t*8)*.15;}if(R.climbT>0){const q=Math.sin(this.t*14);A=[[2.3+q*.35,.2,.4],[2.3-q*.35,-.2,.4]];}}
  if(this.dash>0){A[0][0]-=this.dash*.9;A[1][0]-=this.dash*.9;}
  const hang=st==='swing'||st==='zip';
  for(let i=0;i<2;i++){const L=this.arms[i],t=A[i];L.root.rotation.x+=(t[0]-L.root.rotation.x)*(st==='grap'&&i===0||hang?kf:k);L.root.rotation.z+=(t[1]-L.root.rotation.z)*k;L.j.rotation.x+=(t[2]-L.j.rotation.x)*k;L.root.rotation.y=(i?-1:1)*.12;
   L.end.rotation.x+=((hang?-.5:st==='mantle'?-.9:-.15)-L.end.rotation.x)*k;}
  this.led.emissiveIntensity=R.grapTarget||st==='grap'?6:2.2;
  // legs: hips under the eye, swing by phase
  const eye=R.eyeH,slide=st==='slide';this.legsG.position.set(0,-eye+(slide?.38:st==='roll'?.5:.93),slide?.22:.16);this.legsG.visible=st!=='roll'&&st!=='mantle';
  let Lg=[[0,-.05],[0,-.05]];
  if(slide)Lg=[[1.3,-.1],[.7,-1.5]];
  else if(st==='wall')Lg=[[.9*s+.2,-(.5+1.1*Math.max(0,-c))],[-.9*s+.2,-(.5+1.1*Math.max(0,c))]];
  else if(st==='swing'){const w=R.swing?Math.sin(R.swing.th):0;Lg=[[.4+w*.7,-.3-Math.max(0,w)*.8],[.3+w*.7,-.2-Math.max(0,w)*.8]];}
  else if(st==='zip')Lg=[[1.15,-1.1],[.9,-.95]];
  else if(g&&sp>.8)Lg=[[.8*s*a+.1,-(.3+1.2*Math.max(0,-c))*a-.08],[-.8*s*a+.1,-(.3+1.2*Math.max(0,c))*a-.08]];
  else if(!g)Lg=[[.95,-1.4],[.35,-.75]];
  for(let i=0;i<2;i++){const L=this.legs[i];L.root.rotation.x+=(Lg[i][0]-L.root.rotation.x)*k;L.j.rotation.x+=(Lg[i][1]-L.j.rotation.x)*k;L.end.rotation.x+=(-Lg[i][1]*.3-L.end.rotation.x)*k;}
  // legs follow travel direction a little
  let rel=0;if(sp>1.5&&!hang){rel=Math.atan2(R.vel.x,R.vel.z)-(R.yaw+Math.PI);rel=Math.atan2(Math.sin(rel),Math.cos(rel));rel=cl(rel,-.9,.9);}this.legsG.rotation.y+=(rel-this.legsG.rotation.y)*k*.6;
  // camera-space sway + step bob
  this.cam.position.set(0,0,0);const bob=g&&!slide?Math.abs(Math.sin(this.ph))*.014*a:0,sway=g&&!slide?Math.sin(this.ph)*.01*a:0;
  this.arms.forEach((L,i)=>{L.up.visible=!hang;if(L.dev)L.dev.forEach(o=>o.visible=!hang);
   if(hang){// hands grip above and ahead; the upper arm is out of view, so the forearm is placed straight from the grip
    const sx=i?1:-1,D=_D.set(-sx*.36,.72,-.6).normalize(),r=Math.asin(D.x),a=Math.atan2(-D.z,-D.y);L.root.rotation.set(a,0,r);L.j.rotation.x=0;
    L.root.position.set(sx*.11,.16+Math.sin(this.t*7)*.006,-.44).addScaledVector(D,-(.29+.26)*1.05);}
   else{L.root.position.y=-.3-bob-this.land*.05;L.root.position.x=(i?1:-1)*.2+sway;L.root.position.z=.14;}});}
}
