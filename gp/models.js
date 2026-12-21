// KART GRAND PRIX — racer assembly: Blender kart bodies and rigged drivers (drivers.js), procedural wheels (4 sets), gliders, items, rescue drone.
// Karts are built from extruded, lathed and tubular parts merged into ONE geometry per rigid piece, drawn with one shared
// physical material: a per-vertex PBR attribute (roughness, metalness, clearcoat, emissive) lets glossy paint, chrome,
// rubber, carbon and lamps live in the same draw call, and a small decal atlas supplies race numbers and sponsor stickers.
import * as THREE from '../vendor/three.module.min.js';
import {V,cl,merge,M,lumpy} from './util.js';
import {kartAtlas,ATLAS,microNormal} from './tex.js';
import {makeBody,makeDriver,poseDriver,BODY_IDS} from './drivers.js';

export const modelOpts={detail:2};
const METAL=0xb8bcc6;
const matCache=new Map();
const furMatCache=new Map();
function furMat(rough=.75,metal=0){const k=rough+'_'+metal;if(!furMatCache.has(k)){const m=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:rough,metalness:metal,normalMap:microNormal(),normalScale:new THREE.Vector2(.35,.35)});if(!metal){m.sheen=.6;m.sheenRoughness=.5;m.sheenColor=new THREE.Color(1,1,1);}furMatCache.set(k,m);}return furMatCache.get(k);}
const glowMat=new THREE.MeshBasicMaterial({vertexColors:true,color:new THREE.Color(2.4,2.4,2.4)});

/* ---------- the shared kart material ---------- */
let KMAT=null;
export function kartMat(){if(KMAT)return KMAT;const at=kartAtlas();
 const m=new THREE.MeshPhysicalMaterial({vertexColors:true,map:at.map,normalMap:at.normalMap,roughness:1,metalness:1,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.15});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 pbr;varying vec4 vPbr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPbr=pbr;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vPbr;')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vPbr.x;')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vPbr.y;')
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=vPbr.z;\n#endif')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vPbr.w;');};
 m.customProgramCacheKey=()=>'kartPBR';return KMAT=m;}
// roughness, metalness, clearcoat, emissive
const PBR={paint:[.32,.35,1,0],pearl:[.22,.5,1,0],chrome:[.06,1,0,0],metal:[.3,.85,0,0],steel:[.42,.7,0,0],dark:[.55,.1,.25,0],plastic:[.42,0,.5,0],rubber:[.9,0,0,0],carbon:[.28,.25,1,0],seat:[.85,0,0,0],glow:[.4,0,0,2.2],lamp:[.15,0,1,3.2],decal:[.35,0,1,0]};
// parts: {g, m(matrix), c(colour), k(pbr kind), uv: ATLAS rect | null}
function kmerge(parts){const gs=parts.map(p=>{let g=p.g.index?p.g.toNonIndexed():p.g.clone();if(p.m)g.applyMatrix4(p.m);return[g,p];});let n=0;gs.forEach(([g])=>n+=g.attributes.position.count);
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3),pb=new Float32Array(n*4);let o=0;const c=new THREE.Color();
 for(const[g,p]of gs){const k=g.attributes.position.count;pos.set(g.attributes.position.array,o*3);if(!g.attributes.normal)g.computeVertexNormals();nor.set(g.attributes.normal.array,o*3);
  c.set(p.c??0xffffff);const P=PBR[p.k||'paint'];const r0=p.uv||ATLAS.white,e=4/512,r=[r0[0]+e,r0[1]+e,r0[2]-e,r0[3]-e],guv=g.attributes.uv;
  for(let i=0;i<k;i++){const j=o+i;col[j*3]=c.r;col[j*3+1]=c.g;col[j*3+2]=c.b;pb.set(P,j*4);
   if(p.uv&&guv){const gu=guv.getX(i),gv=guv.getY(i);uv[j*2]=r[0]+gu*(r[2]-r[0]);uv[j*2+1]=(1-r[3])+gv*(r[3]-r[1]);}else{uv[j*2]=(r[0]+r[2])/2;uv[j*2+1]=1-(r[1]+r[3])/2;}}
  o+=k;g.dispose();}
 const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));out.setAttribute('uv',new THREE.BufferAttribute(uv,2));out.setAttribute('color',new THREE.BufferAttribute(col,3));out.setAttribute('pbr',new THREE.BufferAttribute(pb,4));
 out.computeBoundingSphere();return out;}

/* ---------- shape helpers ---------- */
const D=()=>modelOpts.detail;
function rshape(pts){const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);s.closePath();return s;}
// side-profile extrusion: shape in (z,y), thickness along x, centred on x=0
function sideEx(pts,th,bev=.04){const g=new THREE.ExtrudeGeometry(rshape(pts),{depth:Math.max(.01,th-2*bev),bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:D()>=2?3:1,curveSegments:4});g.translate(0,0,-(th-2*bev)/2);g.rotateY(-Math.PI/2);return g;}
// top-view extrusion: shape in (x,z), thickness along y going down from y=0
function topEx(pts,th,bev=.03){const g=new THREE.ExtrudeGeometry(rshape(pts),{depth:Math.max(.01,th-2*bev),bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:D()>=2?2:1});g.rotateX(Math.PI/2);return g;}
function rbox(w,h,d,r=.06){const s=new THREE.Shape(),x=w/2-r,y=h/2-r;s.moveTo(-x,-h/2);s.lineTo(x,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-y);s.lineTo(w/2,y);s.quadraticCurveTo(w/2,h/2,x,h/2);s.lineTo(-x,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,y);s.lineTo(-w/2,-y);s.quadraticCurveTo(-w/2,-h/2,-x,-h/2);
 const g=D()<1?new THREE.BoxGeometry(w,h,d):new THREE.ExtrudeGeometry(s,{depth:Math.max(.01,d-2*r),bevelEnabled:true,bevelThickness:r,bevelSize:r*.8,bevelSegments:D()>=2?3:1,curveSegments:D()>=2?4:2});if(D()<1)return g;g.translate(0,0,-(d-2*r)/2);return g;}
function tube(pts,r,closed=false){const c=new THREE.CatmullRomCurve3(pts.map(p=>new V(...p)),closed,'catmullrom',.2);return new THREE.TubeGeometry(c,Math.max(D()>=1?6:4,pts.length*(D()>=2?6:D()>=1?3:2)),r,D()>=2?8:D()>=1?5:4,closed);}
function rod(a,b,r){const A=new V(...a),Bv=new V(...b),d=Bv.clone().sub(A),l=d.length();const g=new THREE.CylinderGeometry(r,r,l,D()>=2?8:D()>=1?5:4,1,D()<1);g.translate(0,l/2,0);g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.normalize())));g.translate(A.x,A.y,A.z);return g;}
function spring(a,b,r,turns,wire){const A=new V(...a),Bv=new V(...b),d=Bv.clone().sub(A),l=d.length(),q=new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),d.clone().normalize());const pts=[];const N=turns*(D()>=2?10:5);
 for(let i=0;i<=N;i++){const t=i/N,a2=t*turns*Math.PI*2;pts.push(new V(Math.cos(a2)*r,t*l,Math.sin(a2)*r).applyQuaternion(q).add(A));}
 return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),N,wire,4,false);}
const plane=(w,h)=>new THREE.PlaneGeometry(w,h);
const disc=r=>new THREE.CircleGeometry(r,D()>=2?20:10);

const WHEEL_META={std:{r:.38,w:.32,rim:0xd0d4dc,k:'chrome'},slick:{r:.34,w:.46,rim:0xffc21a,k:'chrome'},monster:{r:.56,w:.42,rim:0x22242a,k:'steel'},cyber:{r:.4,w:.3,rim:0x2a2c34,k:'metal'}};
function wheelParts(id,brake){const m=WHEEL_META[id],P=[],R=m.r,Wd=m.w,rr=R*.58,seg=D()>=2?12:D()>=1?6:4;const p=(g,mm,k,c,uv=null)=>P.push({g,m:mm,k,c,uv});
 // tyre: four lathed quarter arcs so the tread texture repeats around the circumference
 const prof=[];const sh=Math.min(.07,Wd*.22);
 prof.push(new THREE.Vector2(rr*1.02,-Wd/2+.01),new THREE.Vector2(R*.86,-Wd/2),new THREE.Vector2(R-sh*.35,-Wd/2+sh*.25),new THREE.Vector2(R,-Wd/2+sh),new THREE.Vector2(R,Wd/2-sh),new THREE.Vector2(R-sh*.35,Wd/2-sh*.25),new THREE.Vector2(R*.86,Wd/2),new THREE.Vector2(rr*1.02,Wd/2-.01));
 for(let q=0;q<4;q++){const g=new THREE.LatheGeometry(prof,seg,q*Math.PI/2,Math.PI/2);g.rotateZ(Math.PI/2);p(g,null,'rubber',0xffffff,ATLAS.tread);}
 if(id==='monster'){for(let i=0;i<(D()>=1?14:8);i++){const a=i/14*Math.PI*2;for(const s of[-1,1])p(new THREE.BoxGeometry(Wd*.42,.07,.13),M(s*Wd*.22,Math.cos(a)*(R+.02),Math.sin(a)*(R+.02),a,s*.35,0),'rubber',0x1a1a1e);}}
 // rim barrel, face, spokes, centre lock, brake disc + caliper
 p(new THREE.CylinderGeometry(rr,rr,Wd*.92,D()>=2?20:10,1,true),M(0,0,0,0,0,Math.PI/2),m.k,m.rim);
 const nS=D()<1?4:id==='cyber'?6:id==='monster'?8:5;
 for(const s of[1]){p(new THREE.CylinderGeometry(rr*.98,rr*.98,.02,D()>=2?20:10),M(s*Wd*.28,0,0,0,0,Math.PI/2),'dark',0x15161a);
  for(let i=0;i<nS;i++){const a=i/nS*Math.PI*2;p(new THREE.BoxGeometry(.035,rr*.95,rr*.2),M(s*Wd*.33,Math.cos(a)*rr*.48,Math.sin(a)*rr*.48,a,0,0),m.k,m.rim);}
  p(new THREE.CylinderGeometry(rr*.28,rr*.32,.08,D()>=2?12:6),M(s*Wd*.34,0,0,0,0,Math.PI/2),m.k,m.rim);p(new THREE.CylinderGeometry(rr*.1,rr*.1,.12,6),M(s*Wd*.38,0,0,0,0,Math.PI/2),'chrome',0xffffff);}
 if(id==='cyber')p(new THREE.TorusGeometry(rr*.85,.022,5,D()>=2?28:14),M(Wd*.33,0,0,0,Math.PI/2,0),'glow',0x2ae0ff);
 p(new THREE.CylinderGeometry(rr*.8,rr*.8,.025,D()>=2?18:9),M(-Wd*.15,0,0,0,0,Math.PI/2),'steel',0x8a8c92);
 return{g:kmerge(P),m};}
// calipers sit on the (non-spinning) hub
function caliper(m,col){return kmerge([{g:rbox(.08,m.r*.5,m.r*.32,.02),m:M(-m.w*.15,m.r*.32,0),k:'paint',c:col}]);}

/* ---------- gliders ---------- */
function gliderGroup(id,col){const g=new THREE.Group(),cloth=new THREE.MeshStandardMaterial({color:col,roughness:.6,side:THREE.DoubleSide}),frame=new THREE.MeshStandardMaterial({color:0x2a2c34,metalness:.7,roughness:.35}),white=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6,side:THREE.DoubleSide});
 if(id==='wing'){const s=new THREE.Shape();s.moveTo(0,1.2);s.lineTo(2.6,-.8);s.lineTo(0,-.4);s.lineTo(-2.6,-.8);s.closePath();const m=new THREE.Mesh(new THREE.ShapeGeometry(s),cloth);m.rotation.x=-Math.PI/2+.12;g.add(m);
  const st=new THREE.Shape();st.moveTo(0,.6);st.lineTo(1.2,-.4);st.lineTo(0,-.2);st.closePath();const m2=new THREE.Mesh(new THREE.ShapeGeometry(st),white);m2.rotation.x=-Math.PI/2+.12;m2.position.y=.02;g.add(m2);
  const f=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,5.4,6),frame);f.rotation.z=Math.PI/2;f.position.set(0,0,-.5);g.add(f);}
 else if(id==='para'){const c=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,1.8,20,1,true,-Math.PI*.4,Math.PI*.8),cloth);c.rotation.set(Math.PI/2,0,Math.PI/2);c.scale.set(1,1,.45);c.position.y=.3;g.add(c);
  for(let i=0;i<5;i++){const st=new THREE.Mesh(new THREE.BoxGeometry(.04,.12,1.8),white);const a=-Math.PI*.4+i*Math.PI*.2;st.position.set(Math.sin(a)*2.6,Math.cos(a)*1.17+.3,0);st.rotation.z=-a;g.add(st);}}
 else{for(const s of[-1,1]){const box=new THREE.Mesh(new THREE.BoxGeometry(1.2,.7,1.2),cloth);box.position.set(s*1.3,0,0);g.add(box);const fr=new THREE.Mesh(new THREE.BoxGeometry(1.26,.74,.04),white);fr.position.set(s*1.3,0,.62);g.add(fr);}const f=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,3.8,6),frame);f.rotation.z=Math.PI/2;g.add(f);}
 for(const s of[-1,1]){const r=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,1.7,4),frame);r.position.set(s*.6,-.8,-.2);r.rotation.z=s*.35;g.add(r);}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}

/* ---------- full racer: Blender body + driver (gp/drivers.js), procedural wheels, glider, flames, aura, balloons ---------- */
const IDS={wheels:['std','slick','monster','cyber'],gliders:['wing','para','kite']};
export function makeRacer(ch,parts={body:0,wheels:0,glider:0},paint=null,o={}){
 const bid=BODY_IDS[(parts.body|0)%BODY_IDS.length],wid=IDS.wheels[parts.wheels|0]||'std',gid=IDS.gliders[parts.glider|0]||'wing',WM=WHEEL_META[wid];
 const root=new THREE.Group(),chassis=new THREE.Group();root.add(chassis);const col=paint??ch.kart,KM=kartMat();
 const kb=makeBody(bid,col,ch.acc??0xffffff),BM=kb.M;chassis.add(kb.body,kb.steer);
 const lift=WM.r-.38;chassis.position.y=lift;
 const drv=makeDriver(ch.id);drv.root.position.set(...BM.seat);chassis.add(drv.root);
 // wheels (two in line on the bike)
 const wg=wheelParts(wid),wheels=[];const ax=BM.ax;
 const spots=BM.n===2?[[0,ax[1],1],[0,ax[2],0]]:[[ax[0],ax[1],1],[-ax[0],ax[1],1],[ax[0],ax[2],0],[-ax[0],ax[2],0]];
 for(const[x,z,front]of spots){const piv=new THREE.Group();piv.position.set(x+Math.sign(x)*(WM.w-.32)/2,WM.r,z);const spin=new THREE.Group();const t=new THREE.Mesh(wg.g,KM);t.castShadow=D()>=1;if(x<0||(BM.n===2&&front))t.rotation.y=Math.PI;spin.add(t);piv.add(spin);root.add(piv);wheels.push({piv,spin,front,base:WM.r,side:Math.sign(x)||1});}
 // anti-gravity hover glow under the kart
 const hov=new THREE.Mesh(new THREE.CircleGeometry(1.6,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(.3,1.4,2.6),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));hov.position.y=.12;hov.scale.set(1,1,1.5);hov.visible=false;root.add(hov);
 // exhaust flames (boost)
 const flameMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uC:{value:new THREE.Color(2.6,1.2,.3)},uS:{value:1}},
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uT,uS;uniform vec3 uC;varying vec2 vU;void main(){float f=1.-vU.y;float n=sin(vU.x*20.+uT*40.)*.15+.85+sin(vU.y*30.-uT*60.)*.1;float a=pow(f,1.5)*n*uS;vec3 c=mix(uC,vec3(3.,3.,2.6),pow(f,5.));gl_FragColor=vec4(c*a,1.);}'});
 const flames=[];const E=BM.exh;for(const s of[-1,1]){const f=new THREE.Mesh(new THREE.ConeGeometry(.17,1.3,10,1,true),flameMat);if(BM.stack){f.position.set(s*E[0]*.0+E[0],E[1]+lift+.55,E[2]);f.rotation.x=-.4;if(s<0){f.visible=false;}}else{f.rotation.x=-Math.PI/2;f.position.set(s*E[0],E[1]+lift,E[2]-.62);}f.visible=false;root.add(f);flames.push(f);}
 if(BM.stack)flames.pop().removeFromParent();
 // glider
 const gl=gliderGroup(gid,col);gl.position.set(BM.glider[0],BM.glider[1]+lift,BM.glider[2]);gl.scale.setScalar(.001);gl.visible=false;root.add(gl);
 // aura shell
 const aura=new THREE.Mesh(new THREE.SphereGeometry(1.9,24,16),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uA:{value:0}},
  vertexShader:'varying vec3 vN,vV;varying float vY;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vY=position.y;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform float uT,uA;varying vec3 vN,vV;varying float vY;vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}void main(){float f=pow(1.-abs(dot(vN,vV)),2.);gl_FragColor=vec4(hue(fract(uT*.8+vY*.3))*f*uA*2.2,1.);}'}));
 aura.position.y=1;aura.scale.set(1,.8,1.3);aura.visible=false;root.add(aura);
 // balloons (battle)
 const bal=new THREE.Group();bal.visible=false;root.add(bal);const balloons=[];
 for(let i=0;i<5;i++){const b=new THREE.Group();const m=new THREE.Mesh(new THREE.SphereGeometry(.42,14,12).scale(1,1.15,1),new THREE.MeshPhysicalMaterial({color:col,roughness:.15,clearcoat:1}));m.position.y=.3;m.castShadow=true;b.add(m);
  const str=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,1.4,3),new THREE.MeshBasicMaterial({color:0xdddddd}));str.position.y=-.5;b.add(str);b.position.set((i-1)*.45,2.5+lift,-1.4);bal.add(b);balloons.push(b);}
 root.userData={chassis,kb,drv,wheels,hov,flames,flameMat,glider:gl,aura,bal,balloons,lift,W:WM,B:BM,col,ch,susp:0,suspV:0,squash:0,squashV:0,celebrate:0,gl:0,hv:0,body:kb.body,bike:BM.n===2};
 return root;}

export function poseRacer(m,s,dt,t){const u=m.userData,kb=u.kb,BM=u.B;
 // suspension + landing squash
 u.suspV+=(-u.susp*180-u.suspV*12)*dt;u.susp=cl(u.susp+u.suspV*dt,-.15,.12);if(s.land){u.suspV-=s.land*1.6;u.squashV+=s.land*1.4;s.land=0;}
 u.squashV+=(-u.squash*160-u.squashV*10)*dt;u.squash=cl(u.squash+u.squashV*dt,-.3,.35);
 const hv=s.hover?1:0;u.hv+=(hv-u.hv)*Math.min(1,dt*5);
 u.chassis.position.y=u.lift+u.susp+(s.idle?Math.sin(t*28)*.012:0)+u.hv*(.28+Math.sin(t*4)*.05);
 u.chassis.rotation.z=-s.steer*(u.bike?.32:.05)*Math.min(1,s.spdF+.1);u.chassis.rotation.x=-s.accel*.025;
 u.drv.root.scale.set(1+u.squash*.35,1-u.squash*.7,1+u.squash*.35);
 // steering: the wheel turns about its column, the bike bar swings on the head tube
 if(BM.steer==='bar')kb.steer.rotation.y=s.steer*.42;else kb.sw.rotation.z=s.steer*1.5;
 u.chassis.updateMatrixWorld(true);
 const cel=u.celebrate;
 poseDriver(u.drv,{steer:s.steer,spdF:s.spdF,boost:s.boost,air:s.air,trick:s.trickF||0,trickKind:s.trickKind,throw:s.throwF||0,throwBack:s.throwBack,celebrate:cel,victory:u.ch.vic,hurt:s.hurt,lookBack:s.lookBack,bikeLean:u.bike?BM.lean:0},kb.grips,dt,t);
 // wheels: steer, spin, fold flat to hover in anti-gravity
 for(const w of u.wheels){if(w.front)w.piv.rotation.y=s.steer*.45*(1-u.hv);w.spin.rotation.x+=s.spd*dt/w.base*(1-u.hv*.7);w.piv.rotation.z=w.side*u.hv*Math.PI/2*(u.bike?0:1);w.piv.position.y=w.base+u.hv*(u.bike?.25:.1);}
 u.hov.visible=u.hv>.02;if(u.hov.visible){u.hov.material.opacity=u.hv*(.55+Math.sin(t*20)*.1);u.hov.position.y=.1+u.hv*.05;}
 // flames
 u.flames.forEach(f=>{f.visible=!!s.boost;if(s.boost){f.scale.set(1,.8+Math.random()*.5*(s.boostLvl||1),1);}});u.flameMat.uniforms.uT.value=t;u.flameMat.uniforms.uC.value.set(...(s.boostCol||[2.6,1.2,.3]));
 // glider
 const gt=s.glide?1:0;u.gl+=(gt-u.gl)*Math.min(1,dt*(gt?5:8));u.glider.visible=u.gl>.02;u.glider.scale.setScalar(Math.max(.001,u.gl));u.glider.rotation.z=-s.steer*.3;
 // aura
 u.aura.visible=s.aura>0;if(s.aura>0){u.aura.material.uniforms.uT.value=t;u.aura.material.uniforms.uA.value=Math.min(1,s.aura);}
 // balloons
 if(s.balloons!==undefined){u.bal.visible=true;u.balloons.forEach((b,i)=>{b.visible=i<s.balloons;b.position.x=(i-(s.balloons-1)/2)*.5;b.rotation.x=-.25-s.spdF*.4+Math.sin(t*3+i)*.08;b.rotation.z=Math.sin(t*2.2+i*1.7)*.12;});}else u.bal.visible=false;}

/* ---------- items ---------- */
export function orbMesh(kind){const g=new THREE.Group();const col=kind==='seeker'?0xff2a3a:0x2ae08a,glow=kind==='seeker'?new THREE.Color(3,.4,.4):new THREE.Color(.4,3,1.4);
 const shell=new THREE.Mesh(new THREE.SphereGeometry(.55,20,14),new THREE.MeshPhysicalMaterial({color:col,roughness:.15,clearcoat:1,metalness:.2,emissive:col,emissiveIntensity:.35}));shell.castShadow=true;g.add(shell);
 const band=new THREE.Mesh(new THREE.TorusGeometry(.56,.07,6,24),new THREE.MeshBasicMaterial({color:glow}));band.rotation.x=Math.PI/2;g.add(band);
 if(kind==='seeker'){for(const s of[-1,1]){const f=new THREE.Mesh(new THREE.ConeGeometry(.18,.5,4),new THREE.MeshStandardMaterial({color:0xffe04a,metalness:.4,roughness:.3}));f.position.set(s*.55,.15,-.1);f.rotation.z=-s*1.2;g.add(f);}
  for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:0xffffff}));e.position.set(s*.2,.18,.48);g.add(e);}}
 g.userData.band=band;return g;}
export function peelMesh(){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xffd83a,roughness:.5,side:THREE.DoubleSide}),m2=new THREE.MeshStandardMaterial({color:0xfff2b0,roughness:.7});
 for(let i=0;i<3;i++){const f=new THREE.Mesh(new THREE.SphereGeometry(.55,10,8,0,Math.PI*.5,0,Math.PI*.55),m);f.rotation.y=i*Math.PI*2/3;f.scale.set(1,1.1,1);f.position.y=.1;f.castShadow=true;g.add(f);}
 const c=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),m2);c.position.y=.32;g.add(c);const st=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,.3,6),new THREE.MeshStandardMaterial({color:0x5a3a10}));st.position.y=.55;g.add(st);return g;}
export function bombMesh(){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.SphereGeometry(.75,20,16),new THREE.MeshPhysicalMaterial({color:0x22242c,roughness:.3,metalness:.3,clearcoat:.8}));b.castShadow=true;g.add(b);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.22,.26,.2,10),new THREE.MeshStandardMaterial({color:0x8a8c94,metalness:.8,roughness:.3}));cap.position.y=.78;g.add(cap);
 const fuse=new THREE.Mesh(new THREE.TorusGeometry(.25,.04,5,10,Math.PI),new THREE.MeshStandardMaterial({color:0xc8a060}));fuse.position.set(.25,.9,0);g.add(fuse);
 const spark=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:new THREE.Color(4,3,1)}));spark.position.set(.5,.92,0);g.add(spark);g.userData.spark=spark;
 const eyes=new THREE.Mesh(merge([[new THREE.SphereGeometry(.12,8,6),M(-.22,.15,.66,0,0,0,1,1.4,.5),0xffffff],[new THREE.SphereGeometry(.12,8,6),M(.22,.15,.66,0,0,0,1,1.4,.5),0xffffff]]),new THREE.MeshBasicMaterial({vertexColors:true}));g.add(eyes);return g;}
export function pepperMesh(){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.CapsuleGeometry(.25,.7,4,10),new THREE.MeshPhysicalMaterial({color:0xff2a1a,roughness:.2,clearcoat:1}));b.rotation.z=.4;g.add(b);
 const s=new THREE.Mesh(new THREE.CylinderGeometry(.05,.08,.3,6),new THREE.MeshStandardMaterial({color:0x2ab03a}));s.position.set(-.25,.5,0);s.rotation.z=.6;g.add(s);return g;}
export function droneMesh(){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(.7,16,12).scale(1.3,.6,1.3),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.3,clearcoat:1}));g.add(body);
 const eye=new THREE.Mesh(new THREE.BoxGeometry(.8,.18,.05),new THREE.MeshBasicMaterial({color:new THREE.Color(.3,2.6,2.2)}));eye.position.set(0,.05,.86);g.add(eye);
 const props=[];for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;const arm=new THREE.Mesh(new THREE.BoxGeometry(1.2,.08,.12),new THREE.MeshStandardMaterial({color:0x2a2c34}));arm.position.set(Math.cos(a)*.8,.2,Math.sin(a)*.8);arm.rotation.y=-a;g.add(arm);
  const p=new THREE.Mesh(new THREE.BoxGeometry(.9,.02,.12),new THREE.MeshStandardMaterial({color:0xff4d00}));p.position.set(Math.cos(a)*1.3,.3,Math.sin(a)*1.3);g.add(p);props.push(p);}
 const line=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,2,4),new THREE.MeshBasicMaterial({color:0x888888}));line.position.y=-1;g.add(line);const hook=new THREE.Mesh(new THREE.TorusGeometry(.18,.04,6,12,Math.PI*1.4),new THREE.MeshStandardMaterial({color:0x888888,metalness:.9}));hook.position.y=-2.1;g.add(hook);
 g.userData.props=props;g.traverse(o=>{if(o.isMesh)o.castShadow=true;});return g;}
// a glass "ghost" copy for time-trial ghosts
export function ghostify(root){root.traverse(o=>{if(o.isMesh){o.castShadow=false;const m=new THREE.MeshBasicMaterial({color:new THREE.Color(.5,.9,1.6),transparent:true,opacity:.28,depthWrite:false});o.material=m;}});return root;}
