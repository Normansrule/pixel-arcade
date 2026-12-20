// PLATFORM BRAWL — stage dressing: ledge beacons, platform under-glow, accent lights, light shafts and background life
// (birds, a waterfall and rainbow, a molten pour, gulls and buoys, sky traffic and a blimp, aurora and comets).
import * as THREE from '../vendor/three.module.min.js';
const TAU=Math.PI*2,rnd=(a=1)=>Math.random()*a;
function tex(draw,w=128,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
const T={};
const glowTex=()=>T.g||(T.g=tex((x,w,h)=>{const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);}));
const shaftTex=()=>T.s||(T.s=tex((x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);const s=x.createLinearGradient(0,0,w,0);s.addColorStop(0,'rgba(0,0,0,1)');s.addColorStop(.3,'rgba(0,0,0,0)');s.addColorStop(.7,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=s;x.fillRect(0,0,w,h);},64,128));
const cloudTex=()=>T.c||(T.c=tex((x,w,h)=>{for(let i=0;i<22;i++){const cx=w*(.2+rnd(.6)),cy=h*(.4+rnd(.25)),r=w*(.1+rnd(.16));const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);}},256,128));
const addM=(c,o={})=>new THREE.MeshBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false,...o});
const lit=(c,i=2.5)=>new THREE.MeshStandardMaterial({color:0x080808,emissive:c,emissiveIntensity:i,roughness:.5});
const mat=o=>new THREE.MeshStandardMaterial({roughness:.7,metalness:.1,...o});
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);return o;};
const ACC={garden:0xffe9a0,foundry:0xff8a2a,bay:0xffd27a,spire:0x4ef0ff,zenith:0xc08aff};

function flock(add,upd,n,col,c,R,sp){const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.25,0,0,.3,1.5,0,.1],3));wg.computeVertexNormals();const m=new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide});
 for(let i=0;i<n;i++){const b=new THREE.Group(),l=new THREE.Mesh(wg,m),r=new THREE.Mesh(wg,m);r.scale.x=-1;b.add(l,r);add(b);const ph=rnd(TAU),rr=R*(.5+rnd(.7)),h=rnd(8)-4,k=sp*(.7+rnd(.6))*(i%2?1:-1),s=.7+rnd(.6);b.scale.setScalar(s);
  upd.push(t=>{const a=ph+t*k/rr*6;b.position.set(c[0]+Math.cos(a)*rr*1.8,c[1]+h+Math.sin(t*.7+ph)*1.5,c[2]+Math.sin(a)*rr*.5);b.rotation.y=-a-(k>0?Math.PI/2:-Math.PI/2)+Math.PI/2;const f=Math.sin(t*(7+s*2)+ph)*.75;l.rotation.z=f;r.rotation.z=-f;});}}
function shafts(add,upd,col,list,op=.12){const g=new THREE.PlaneGeometry(1,1);for(const[x,y,z,w,h,rz]of list){const m=addM(col,{map:shaftTex(),opacity:op});const o=mesh(g,m,x,y,z);o.scale.set(w,h,1);o.rotation.z=rz;add(o);const ph=rnd(9);upd.push(t=>{m.opacity=op*(.7+.3*Math.sin(t*.6+ph));});}}
function sprite(add,texr,col,x,y,z,w,h,op=1){const o=mesh(new THREE.PlaneGeometry(1,1),addM(col,{map:texr,opacity:op}),x,y,z);o.scale.set(w,h,1);add(o);return o;}

export function dress(id,S,grp,out){const add=o=>{grp.add(o);return o;},upd=out.upd,s=S.solids[0],acc=ACC[id]||0xffffff,AC=new THREE.Color(acc);
 // ledge beacons: a lit cap and a soft halo on every grabbable corner
 const capG=new THREE.BoxGeometry(.5,.1,5.4),halos=[];
 for(const so of S.solids){if(!so.ledge)continue;for(const sd of[-1,1]){const x=sd<0?so.x0:so.x1;add(mesh(capG,lit(acc,2.2),x-sd*.27,so.y+.03,0));halos.push(sprite(add,glowTex(),acc,x,so.y+.1,3.1,2.6,2.6,.5));}}
 upd.push(t=>{for(let i=0;i<halos.length;i++)halos[i].material.opacity=.32+.2*Math.sin(t*2.4+i*2);});
 // floating platforms: a pool of light underneath and a lit back rail
 for(const m of out.plats){const p=m.userData.p,w=p.x1-p.x0;const u=mesh(new THREE.PlaneGeometry(w*1.25,3.6),addM(acc,{map:glowTex(),opacity:.34}),0,-.62,0);u.rotation.x=Math.PI/2;m.add(u);m.add(mesh(new THREE.BoxGeometry(w*.96,.05,.05),lit(acc,1.8),0,-.05,-1.3));}
 // two coloured accent lights that wrap the fighters
 const L=(c,i,x,y,z,d=46)=>{const l=new THREE.PointLight(c,i,d,1.6);l.position.set(x,y,z);add(l);return l;};
 if(id==='garden'){L(0xffd9a0,90,-13,7,7);L(0x9ad8ff,70,13,6,-8);
  shafts(add,upd,0xfff0c0,[[-16,16,-16,9,46,-.5],[-2,18,-22,12,52,-.5],[13,17,-18,8,44,-.5]],.1);
  flock(add,upd,8,0xf4f6ff,[0,17,-46],22,1.6);
  // a waterfall spilling off the back of the island into the cloud sea
  const wm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uT:{value:0}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float uT;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float s=n(vec2(vU.x*9.,vU.y*5.+uT*2.6))*.6+n(vec2(vU.x*22.,vU.y*11.+uT*4.2))*.4;float e=smoothstep(0.,.18,vU.x)*smoothstep(1.,.82,vU.x);float a=e*(.35+.65*s)*smoothstep(0.,.5,vU.y)*.9;gl_FragColor=vec4(mix(vec3(.55,.8,.95),vec3(1.),s*s),a);}'});
  for(const[x,w]of[[-6.4,1.7],[5.2,1.1]]){const f=mesh(new THREE.PlaneGeometry(w,34),wm,x,s.y-17.2,-3.15);add(f);const mist=sprite(add,glowTex(),0xdff2ff,x,s.y-.3,-3.4,w*2.4,1.6,.5);upd.push(t=>{mist.scale.y=1.4+.3*Math.sin(t*5+x);});}
  upd.push(t=>{wm.uniforms.uT.value=t;});
  const rb=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 vU;vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}void main(){float b=sin(vU.y*3.14159);gl_FragColor=vec4(hue(.78-vU.y*.8)*b*.2*smoothstep(0.,.25,sin(vU.x*3.14159)),1.);}'});
  const arc=mesh(new THREE.RingGeometry(92,104,64,1,.25,Math.PI-.5),rb,36,-24,-240);add(arc);}
 else if(id==='foundry'){L(0xff7a2a,120,0,-3,6,40);L(0xffb060,70,-14,9,-6);
  shafts(add,upd,0xffa860,[[-15,15,-10,7,40,-.62],[0,16,-12,7,42,-.62],[15,15,-10,7,40,-.62]],.13);
  // a ladle riding an overhead rail, pouring a bright stream into the vats behind the stage
  const steel=mat({color:0x3a3d44,metalness:.7,roughness:.45}),hot=lit(0xffb040,4.5);
  add(mesh(new THREE.BoxGeometry(70,.5,.6),steel,0,17.5,-13));
  const lad=new THREE.Group();lad.add(mesh(new THREE.CylinderGeometry(1.7,1.3,2.4,14),steel,0,-3.4,0),mesh(new THREE.CylinderGeometry(1.5,1.5,.2,14),hot,0,-2.3,0),mesh(new THREE.BoxGeometry(.2,2.4,.2),steel,-1.4,-1.2,0),mesh(new THREE.BoxGeometry(.2,2.4,.2),steel,1.4,-1.2,0),mesh(new THREE.BoxGeometry(3.2,.4,1),steel,0,0,0));
  const stream=mesh(new THREE.CylinderGeometry(.16,.3,16,8),hot,1.5,-11.2,0);lad.add(stream);const sglow=sprite(o=>{lad.add(o);return o;},glowTex(),0xff9a30,1.5,-11,.3,4,19,.5);lad.position.set(0,17.3,-13);add(lad);
  const N=70,sp=new Float32Array(N*3),sv=new Float32Array(N*3),sl=new Float32Array(N);const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const pts=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffc060,size:.22,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));pts.frustumCulled=false;add(pts);let lt=0;
  upd.push((t,dt)=>{const ph=(t*.07)%1,pour=ph>.25&&ph<.75;lad.position.x=Math.sin(t*.22)*16;lad.rotation.z=pour?-.32:0;stream.visible=sglow.visible=pour;lt=Math.min(dt||0,.05);
   for(let i=0;i<N;i++){sl[i]-=lt;if(sl[i]<=0){if(!pour){sp[i*3+1]=-99;continue;}sl[i]=.4+rnd(.7);sp[i*3]=lad.position.x+1.5;sp[i*3+1]=-1.5;sp[i*3+2]=-13;sv[i*3]=rnd(8)-4;sv[i*3+1]=4+rnd(8);sv[i*3+2]=rnd(3)-1.5;}sv[i*3+1]-=18*lt;sp[i*3]+=sv[i*3]*lt;sp[i*3+1]+=sv[i*3+1]*lt;sp[i*3+2]+=sv[i*3+2]*lt;}sg.attributes.position.needsUpdate=true;});
  // hanging chains with hooks, swaying
  for(const[x,len]of[[-17,9],[-6,6],[9,7.5],[18,10]]){const c=new THREE.Group();c.position.set(x,19,-5.5);for(let i=0;i<len*2;i++)c.add(mesh(new THREE.TorusGeometry(.16,.05,5,8),steel,0,-i*.5,0)).rotation.y=i%2?Math.PI/2:0;c.add(mesh(new THREE.TorusGeometry(.42,.1,6,12,Math.PI*1.4),steel,0,-len-.3,0));add(c);const ph=rnd(9);upd.push(t=>{c.rotation.z=Math.sin(t*.9+ph)*.07;});}}
 else if(id==='bay'){const l1=L(0xffc070,70,s.x0+1.6,3.4,2.4,26),l2=L(0xffc070,70,s.x1-1.6,3.4,2.4,26);
  shafts(add,upd,0xfff2d0,[[-18,18,-30,10,56,-.42],[8,20,-40,14,60,-.42]],.07);
  flock(add,upd,7,0xffffff,[0,15,-40],24,1.9);
  for(let i=0;i<7;i++){const x0=-380+rnd(760),c=sprite(add,cloudTex(),0xffffff,x0,70+rnd(70),-420-rnd(120),150+rnd(120),50+rnd(30),.55);c.material.blending=THREE.NormalBlending;const v=1.2+rnd(1.5);upd.push(t=>{c.position.x=((x0+t*v+450)%900)-450;});}
  // dock lanterns on posts at both ends, and channel buoys with blinking lamps
  const wood=mat({color:0x4a3322,roughness:.9}),lampM=lit(0xffc878,3.4);
  for(const x of[s.x0+1.6,s.x1-1.6]){add(mesh(new THREE.CylinderGeometry(.1,.13,3.4,8),wood,x,s.y+1.7,-2.5));add(mesh(new THREE.BoxGeometry(.9,.08,.08),wood,x,s.y+3.3,-2.5));add(mesh(new THREE.BoxGeometry(.34,.46,.34),lampM,x+.35,s.y+2.95,-2.5));sprite(add,glowTex(),0xffc070,x+.35,s.y+2.95,-2.3,2.6,2.6,.6);}
  for(const[x,z]of[[-22,-16],[19,-24],[-4,-38]]){const b=new THREE.Group();b.add(mesh(new THREE.CylinderGeometry(.5,.9,1.3,10),mat({color:0xc8302a,roughness:.6}),0,.3,0),mesh(new THREE.CylinderGeometry(.06,.06,1.4,6),mat({color:0x222}),0,1.5,0));const lamp=lit(0xff5040,3);b.add(mesh(new THREE.SphereGeometry(.18,8,6),lamp,0,2.3,0));b.position.set(x,-1.6,z);add(b);
   upd.push(t=>{b.position.y=-1.5+Math.sin(x*.18+t*1.3)*.35;b.rotation.z=Math.sin(t*1.1+x)*.12;lamp.emissiveIntensity=(Math.sin(t*3+x)>.6)?5:.3;});}}
 else if(id==='spire'){L(0xff4ad8,90,-14,6,6);L(0x4ef0ff,90,14,7,-6);
  // sky traffic: lanes of light streaks threading the towers
  const sg=new THREE.BoxGeometry(2.6,.12,.12);
  for(const[y,z,v,c,n]of[[13,-46,26,0xff5ac8,7],[7,-70,-34,0x5ad8ff,8],[22,-100,20,0xffd27a,6],[-3,-58,-22,0xff5a5a,6]]){const m=addM(c);for(let i=0;i<n;i++){const o=mesh(sg,m,0,y+rnd(1.6),z+rnd(6));o.scale.x=.7+rnd(1.2);add(o);const x0=rnd(360);upd.push(t=>{o.position.x=((x0+t*v)%360+360)%360-180;});}}
  // searchlights sweeping from the rooftops
  const cg=new THREE.ConeGeometry(7,150,14,1,true);cg.translate(0,75,0);
  for(const[x,z,ph,c]of[[-58,-90,0,0x9ad8ff],[66,-120,2,0xff9ae0]]){const b=mesh(cg,addM(c,{opacity:.07}),x,-10,z);add(b);upd.push(t=>{b.rotation.z=Math.sin(t*.35+ph)*.5;b.rotation.x=Math.cos(t*.27+ph)*.25;});}
  // an advertising blimp
  const bl=new THREE.Group(),hull=mat({color:0x2a2440,roughness:.5,metalness:.3});const hb=mesh(new THREE.SphereGeometry(1,18,12),hull);hb.scale.set(11,3.6,3.6);bl.add(hb);bl.add(mesh(new THREE.BoxGeometry(3,1,1.6),hull,0,-3.8,0));for(const r of[0,1,2]){const f=mesh(new THREE.BoxGeometry(3,.2,2.6),hull,-10,0,0);f.rotation.x=r*TAU/3;bl.add(f);}
  const ad=tex((x,w,h)=>{x.fillStyle='#120a22';x.fillRect(0,0,w,h);x.font='700 44px sans-serif';x.textAlign='center';x.fillStyle='#ff5ac8';x.fillText('PIXEL ARCADE',w/2,50);x.fillStyle='#5ad8ff';x.font='700 26px sans-serif';x.fillText('LIVE · ROOFTOP BRAWL',w/2,92);},512,112);
  bl.add(mesh(new THREE.PlaneGeometry(13,2.9),new THREE.MeshBasicMaterial({map:ad,fog:false}),0,0,3.62));bl.add(mesh(new THREE.SphereGeometry(.25,8,6),lit(0xff3030,5),10.9,0,0));add(bl);upd.push(t=>{bl.position.set(((t*2.2+60)%240)-120,30+Math.sin(t*.4)*1.5,-80);});}
 else{L(0xc08aff,90,-15,6,6);L(0x6ad8ff,80,15,8,-6);
  // aurora curtains
  const am=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,uniforms:{uT:{value:0}},
   vertexShader:'uniform float uT;varying vec2 vU;void main(){vU=uv;vec3 p=position;p.z+=sin(p.x*.05+uT*.5)*14.+sin(p.x*.13-uT*.3)*6.;p.y+=sin(p.x*.08+uT*.4)*4.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:'uniform float uT;varying vec2 vU;void main(){float r=.5+.5*sin(vU.x*60.+uT*1.5+sin(vU.x*13.)*3.);float a=pow(1.-vU.y,2.)*smoothstep(0.,.15,vU.y)*(.35+.65*r)*smoothstep(0.,.2,vU.x)*smoothstep(1.,.8,vU.x);vec3 c=mix(vec3(.2,1.,.7),vec3(.7,.3,1.),vU.y*1.3+.2*sin(vU.x*9.+uT));gl_FragColor=vec4(c*a*.34,1.);}'});
  for(const[x,y,z,w,h]of[[-60,48,-260,360,70],[90,70,-340,420,90]])add(mesh(new THREE.PlaneGeometry(w,h,80,1),am,x,y,z));upd.push(t=>{am.uniforms.uT.value=t;});
  // comets
  const cg2=new THREE.PlaneGeometry(1,1);cg2.translate(.5,0,0);
  for(let i=0;i<4;i++){const c=mesh(cg2,addM(0xdfe8ff,{map:glowTex(),opacity:0}));c.scale.set(26,1.1,1);add(c);let t0=2+rnd(9),x=0,y=0,z=0,a=0;upd.push(t=>{let k=(t-t0)/1.1;if(k>1){t0=t+3+rnd(11);x=rnd(300)-150;y=40+rnd(60);z=-200-rnd(150);a=x>0?Math.PI+.3+rnd(.4):-.3-rnd(.4);k=0;}if(k<0){c.material.opacity=0;return;}c.rotation.z=a+Math.PI;c.position.set(x+Math.cos(a)*k*120,y+Math.sin(a)*k*120,z);c.material.opacity=Math.sin(k*Math.PI)*.9;});}
  for(let i=0;i<5;i++){const n=sprite(add,cloudTex(),[0x6a4ad8,0x3a8ad8,0xa84ad8][i%3],rnd(500)-250,30+rnd(90),-420,240,110,.16);const ph=rnd(9);upd.push(t=>{n.material.opacity=.11+.06*Math.sin(t*.3+ph);});}}
}
