// SILENT CONTRACT — the gala dressing that lives outside the baked world: crystal chandeliers, the raised infinity pool and spa
// with glowing water (it crackles when the junction box is sabotaged), loungers with sunbathers, the fireworks rack and the
// fireworks show over the bay (rockets with trails, peony, willow and crackle bursts, sky flashes), party lights (sweeping
// searchlights, coloured washes on the facade, an LED dance floor and DJ booth), instanced crowds (dancers on the terrace, a
// party yacht offshore), garden sprinkler sprays, and live reflections in the polished ballroom marble (a cube capture from
// the camera mirrored under the floor, via the shared reflection kit).
import * as THREE from '../vendor/three.module.min.js';
import {LiveReflections} from '../js/kit3d/reflect.js';
import {dynMat,U} from './world.js';
import {look,crowdGeo} from './actors.js';
const V=THREE.Vector3,PI=Math.PI;
const M4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V(s,s,s));
// merge [geometry, matrix] pairs into one non-indexed geometry (position + normal)
function merge(list){let n=0;const gs=list.map(([g,m])=>{const h=(g.index?g.toNonIndexed():g.clone());h.applyMatrix4(m);n+=h.attributes.position.count;return h;});
 const P=new Float32Array(n*3),N=new Float32Array(n*3);let o=0;for(const h of gs){P.set(h.attributes.position.array,o*3);N.set(h.attributes.normal.array,o*3);o+=h.attributes.position.count;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.computeBoundingSphere();return g;}
const glowTex=(()=>{let t=null;return()=>{if(t)return t;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);t=new THREE.CanvasTexture(c);return t;};})();
const HUES=[[1,.72,.3],[1,.25,.55],[.35,.8,1],[1,1,1],[1,.3,.2],[.4,1,.45],[.75,.45,1]];

export function buildGala(scene,L,W,R,q){const root=new THREE.Group();scene.add(root);const S={root,t:0};
 const gold=new THREE.MeshStandardMaterial({color:0xd8b060,roughness:.28,metalness:.9}),crystal=new THREE.MeshBasicMaterial({color:new THREE.Color(4.4,3.6,2.6)});
 const stone=new THREE.MeshStandardMaterial({color:0xece2cc,roughness:.75}),white=new THREE.MeshStandardMaterial({color:0xf4f2ec,roughness:.6}),dark=new THREE.MeshStandardMaterial({color:0x1a1a1e,roughness:.5,metalness:.3});
 /* ---------------- crystal chandeliers: merged gilt frames + one instanced set of crystals */
 {const frames=[],cr=[];for(const[x,y,z,s]of L.chandeliers||[]){const top=Math.min(L.ceilAt(x,z),y+6);
   for(const[r,h,n]of[[1.5,0,18],[1.05,.55,12],[.6,1.05,8]]){frames.push([new THREE.TorusGeometry(r*s,.035*s,6,32).rotateX(PI/2),M4(x,y+h*s,z)]);for(let i=0;i<n;i++){const a=i/n*PI*2+(n%2)*.2;cr.push([x+Math.cos(a)*r*s,y+(h+.08)*s,z+Math.sin(a)*r*s,1]);cr.push([x+Math.cos(a)*r*s,y+(h-.2)*s,z+Math.sin(a)*r*s,1.6]);}}
   for(let i=0;i<6;i++){const a=i/6*PI*2;frames.push([new THREE.CylinderGeometry(.015*s,.015*s,1.5*s,4),M4(x+Math.cos(a)*.75*s,y+.5*s,z+Math.sin(a)*.75*s,0,0,0)]);}
   frames.push([new THREE.CylinderGeometry(.07*s,.18*s,1.4*s,10),M4(x,y+.6*s,z)]);frames.push([new THREE.CylinderGeometry(.02,.02,Math.max(.1,top-(y+1.3*s)),5),M4(x,(top+y+1.3*s)/2,z)]);cr.push([x,y-.25*s,z,3]);}
  if(frames.length){const fm=new THREE.Mesh(merge(frames),gold);fm.castShadow=true;root.add(fm);
   const im=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.06),crystal,cr.length);cr.forEach(([x,y,z,k],i)=>im.setMatrixAt(i,new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion(),new V(k*.7,k*1.6,k*.7))));root.add(im);}}
 /* ---------------- the raised infinity pool + spa */
 const pool=L.pool;let water=null,spaW=null;
 if(pool){const wm=new THREE.ShaderMaterial({uniforms:{time:U.time,live:{value:0},sun:{value:W.sun}},transparent:true,
   vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:`uniform float time,live;varying vec3 vW;
    float cz(vec2 p,float t){float c=0.;vec2 q=p;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.7+t*.9+float(i)),cos(q.x*1.5-t*.7+float(i)*1.3))*.45;c+=abs(sin(q.x*2.1+q.y*1.3));}return c/3.;}
    void main(){vec2 p=vW.xz;float t=time;float c=pow(1.-cz(p*.9,t),3.)*1.4;vec3 v=normalize(cameraPosition-vW);float fr=pow(1.-max(v.y,0.),4.);
     vec3 deep=vec3(.02,.32,.42),glow=vec3(.25,1.25,1.45);vec3 col=mix(deep,glow,.35+c*.65);col=mix(col,vec3(1.,.62,.45),fr*.55);
     float sp=step(.985,fract(sin(dot(floor(p*9.+t*.6),vec2(12.9,78.2)))*43758.))*fr*2.;col+=sp;
     if(live>0.){float f=step(.5,fract(sin(floor(t*24.)*91.7)*43.7));col=mix(col,vec3(1.6,2.,3.),live*f*.7);}
     gl_FragColor=vec4(col,.93);}`});
  water=new THREE.Mesh(new THREE.PlaneGeometry(pool.x1-pool.x0-.5,pool.z1-pool.z0-.5).rotateX(-PI/2),wm);water.position.set((pool.x0+pool.x1)/2,.3,(pool.z0+pool.z1)/2);root.add(water);
  const sp=pool.spa;spaW=new THREE.Mesh(new THREE.PlaneGeometry(sp.x1-sp.x0-.5,sp.z1-sp.z0-.5).rotateX(-PI/2),wm);spaW.position.set((sp.x0+sp.x1)/2,.4,(sp.z0+sp.z1)/2);root.add(spaW);
  const rim=[],ring=(x0,z0,x1,z1,h)=>{const t=.28;for(const[a,b,c,d]of[[x0,z0,x1,z0+t],[x0,z1-t,x1,z1],[x0,z0,x0+t,z1],[x1-t,z0,x1,z1]])rim.push([new THREE.BoxGeometry(c-a,h,d-b),M4((a+c)/2,h/2,(b+d)/2)]);
   for(const[a,b,c,d]of[[x0-.06,z0-.06,x1+.06,z0+.3],[x0-.06,z1-.3,x1+.06,z1+.06],[x0-.06,z0-.06,x0+.3,z1+.06],[x1-.3,z0-.06,x1+.06,z1+.06]])rim.push([new THREE.BoxGeometry(c-a,.06,d-b),M4((a+c)/2,h+.03,(b+d)/2)]);};
  ring(pool.x0,pool.z0,pool.x1,pool.z1,.36);ring(sp.x0,sp.z0,sp.x1,sp.z1,.46);const rm=new THREE.Mesh(merge(rim),stone);rm.castShadow=rm.receiveShadow=true;root.add(rm);
  // underwater lights along the long walls
  const ul=[];for(let x=pool.x0+1.5;x<pool.x1-1;x+=2.5)for(const z of[pool.z0+.32,pool.z1-.32])ul.push(M4(x,.24,z));const um=new THREE.InstancedMesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,3,3.4)}),ul.length);ul.forEach((m,i)=>um.setMatrixAt(i,m));root.add(um);
  // loungers + towels, and the junction box glow
  const lg=[];for(const l of L.loungers||[]){lg.push([new THREE.BoxGeometry(.75,.08,1.9),M4(l.x,.32,l.z)],[new THREE.BoxGeometry(.75,.08,.7),M4(l.x,.55,l.z-.95,.6,0,0)]);for(const sx of[-.32,.32])for(const sz of[-.85,.85])lg.push([new THREE.BoxGeometry(.05,.3,.05),M4(l.x+sx,.15,l.z+sz)]);}
  if(lg.length){const m=new THREE.Mesh(merge(lg),white);m.castShadow=true;root.add(m);}
  S.parasols=[];for(const[x,z]of[[44,-1.2],[50,-1.2],[39,-7]]){const g=new THREE.Group();g.position.set(x,0,z);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,2.4,6),dark);pole.position.y=1.2;g.add(pole);
   const can=new THREE.Mesh(new THREE.ConeGeometry(1.3,.45,10,1,true),new THREE.MeshStandardMaterial({color:0xf2ead8,roughness:.8,side:THREE.DoubleSide}));can.position.y=2.35;can.castShadow=true;g.add(can);root.add(g);}}
 /* ---------------- fireworks rack */
 {const g=new THREE.Group();g.position.set(44,-.5,26.1);const tubes=new THREE.InstancedMesh(new THREE.CylinderGeometry(.07,.07,.6,8),dark,12);for(let i=0;i<12;i++)tubes.setMatrixAt(i,M4(-.8+(i%6)*.32,.28,(i<6?-.15:.15),(i<6?-.25:.25),0,0));g.add(tubes);root.add(g);S.rack=g;S.rackTubes=tubes;}
 /* ---------------- fireworks: one additive point cloud (rockets, trails, sparks, crackle), plus a barge offshore */
 const NP=q>=2?3200:q>=1?2000:900;const FP=new Float32Array(NP*3),FC=new Float32Array(NP*3),FS=new Float32Array(NP),VEL=new Float32Array(NP*3),LIFE=new Float32Array(NP),MAX=new Float32Array(NP),KIND=new Uint8Array(NP),BASE=new Float32Array(NP*3),DRAG=new Float32Array(NP),GRAV=new Float32Array(NP);let NA=0;
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(FP,3).setUsage(THREE.DynamicDrawUsage));fg.setAttribute('color',new THREE.BufferAttribute(FC,3).setUsage(THREE.DynamicDrawUsage));fg.setAttribute('size',new THREE.BufferAttribute(FS,1).setUsage(THREE.DynamicDrawUsage));
 const fm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{tex:{value:glowTex()},scale:{value:innerHeight*.5}},
  vertexShader:'attribute float size;attribute vec3 color;varying vec3 vC;uniform float scale;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(64.,size*scale/max(1.,-mv.z));gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D tex;varying vec3 vC;void main(){vec4 t=texture2D(tex,gl_PointCoord);gl_FragColor=vec4(vC*t.a,t.a);}'});
 const pts=new THREE.Points(fg,fm);pts.frustumCulled=false;root.add(pts);fg.setDrawRange(0,0);
 const spawn=(x,y,z,vx,vy,vz,life,col,size,kind=1,drag=.985,grav=4)=>{if(NA>=NP)return -1;const i=NA++;FP[i*3]=x;FP[i*3+1]=y;FP[i*3+2]=z;VEL[i*3]=vx;VEL[i*3+1]=vy;VEL[i*3+2]=vz;LIFE[i]=MAX[i]=life;BASE[i*3]=col[0];BASE[i*3+1]=col[1];BASE[i*3+2]=col[2];FS[i]=size;KIND[i]=kind;DRAG[i]=drag;GRAV[i]=grav;return i;};
 const BARGE=new V(18,-13.6,118);{const b=new THREE.Mesh(new THREE.BoxGeometry(10,1.2,5),dark);b.position.copy(BARGE);root.add(b);const lt=new THREE.Mesh(new THREE.SphereGeometry(.25,6,4),new THREE.MeshBasicMaterial({color:new THREE.Color(4,.6,.4)}));lt.position.set(BARGE.x+4.6,BARGE.y+1.4,BARGE.z);root.add(lt);}
 const FW={pending:[],flash:new THREE.Color(0,0,0),flashK:0,finale:0,auto:0,count:0,listeners:[]};S.fw=FW;
 FW.launch=(at=BARGE,big=1)=>{const x=at.x+(Math.random()-.5)*6,z=at.z+(Math.random()-.5)*4;const h=at===BARGE?42+Math.random()*34:26+Math.random()*12;const vy=Math.sqrt(2*4*h);
  const i=spawn(x,at.y+1,z,(Math.random()-.5)*3,vy,(Math.random()-.5)*3,vy/4,[3,2.2,1.4],1.2,0,1,4);if(i>=0){FW.count++;FW.listeners.forEach(f=>f('launch',new V(x,at.y,z)));KIND[i]=0;VEL[i*3+2]+=0;BASE[i*3]=big;}};
 FW.burst=(x,y,z,big=1,local=false)=>{const hue=HUES[Math.random()*HUES.length|0],hue2=HUES[Math.random()*HUES.length|0],type=Math.random();const n=Math.round((local?260:(90+Math.random()*90))*big*(q>=1?1:.5));
  for(let k=0;k<n;k++){const u=Math.random()*2-1,a=Math.random()*PI*2,r=Math.sqrt(1-u*u);const sp=(local?7:type<.3?9:13)*(.75+Math.random()*.35)*big;const h=k%3===0?hue2:hue;
   if(type<.3&&!local)spawn(x,y,z,r*Math.cos(a)*sp,u*sp,r*Math.sin(a)*sp,2.6+Math.random()*1.4,[1.9,1.35,.6],2,2,.965,3.2);// willow
   else spawn(x,y,z,r*Math.cos(a)*sp,u*sp,r*Math.sin(a)*sp,(local?1.1:1.5)+Math.random()*.8,[h[0]*3,h[1]*3,h[2]*3],local?.7:2.6,1,.975,local?6:3.5);}
  if(type>.75&&!local)for(let k=0;k<30;k++)FW.pending.push({t:.9+Math.random()*.9,x:x+(Math.random()-.5)*24,y:y-4+(Math.random()-.5)*14,z:z+(Math.random()-.5)*24,crackle:1});
  FW.flash.setRGB(hue[0],hue[1],hue[2]);FW.flashK=local?1.4:Math.min(1,FW.flashK+.65*big);FW.listeners.forEach(f=>f(local?'blast':'boom',new V(x,y,z)));};
 FW.startFinale=()=>{FW.finale=28;FW.auto=Math.min(FW.auto,.2);};
 /* ---------------- party lights: searchlights, facade washes, the LED dance floor and DJ booth */
 const beams=[];{const geo=new THREE.CylinderGeometry(2.6,.25,110,14,1,true).translate(0,55,0);const n=geo.attributes.position.count,col=new Float32Array(n*4);for(let i=0;i<n;i++){const y=geo.attributes.position.getY(i)/110;col[i*4]=col[i*4+1]=col[i*4+2]=1;col[i*4+3]=.16*(1-y)*(1-y);}
  geo.setAttribute('color',new THREE.BufferAttribute(col,4));
  for(const[x,z,c,ph]of[[-50,29.4,0xbfd8ff,0],[0,29.6,0xffe2b8,2],[48,29.4,0xffc8f0,4]]){const g=new THREE.Group();g.position.set(x,-1.2,z);const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:c,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}));
   const head=new THREE.Mesh(new THREE.CylinderGeometry(.35,.3,.5,10),dark);g.add(head);const lens=new THREE.Mesh(new THREE.CircleGeometry(.3,12).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(3)}));lens.position.y=.26;g.add(lens);
   const arm=new THREE.Group();arm.add(m);g.add(arm);root.add(g);beams.push({arm,ph,head,lens});}}
 const washes=[];{const tex=glowTex();for(const[x,y,z,w,h,ry]of[[-10.5,6.2,-1.86,6,4.2,0],[-3.6,6.2,-1.86,5,4,0],[3.6,6.2,-1.86,5,4,0],[10.5,6.2,-1.86,6,4.2,0],[23.5,3.4,-1.86,8,4.4,0],[-23.5,3.4,-1.86,8,4.4,0],[30.2,2.6,-16,10,4.4,PI/2],[-30.2,2.6,-16,10,4.4,-PI/2]]){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,color:0xff60c0,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.55}));m.position.set(x,y,z);m.rotation.y=ry;root.add(m);washes.push(m);}}
 let tiles=null;const TX0=-20.4,TZ0=2.7,NTX=9,NTZ=5;{tiles=new THREE.InstancedMesh(new THREE.PlaneGeometry(.94,.88).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0xffffff}),NTX*NTZ);
  for(let j=0;j<NTZ;j++)for(let i=0;i<NTX;i++){tiles.setMatrixAt(j*NTX+i,M4(TX0+.5+i,.03,TZ0+.47+j*.94));tiles.setColorAt(j*NTX+i,new THREE.Color(1,1,1));}root.add(tiles);}
 {const g=[];g.push([new THREE.CylinderGeometry(.17,.17,.04,16),M4(-21.85,1.08,3.35)],[new THREE.CylinderGeometry(.17,.17,.04,16),M4(-21.85,1.08,4.15)]);for(const z of[2.5,5.0])g.push([new THREE.BoxGeometry(.7,1.6,.6),M4(-21.85,.8,z)]);
  const m=new THREE.Mesh(merge(g),dark);m.castShadow=true;root.add(m);const strip=new THREE.Mesh(new THREE.BoxGeometry(.04,.06,1.6),new THREE.MeshBasicMaterial({color:new THREE.Color(.4,1.6,3)}));strip.position.set(-21.18,.9,3.75);root.add(strip);S.djStrip=strip;}
 /* ---------------- instanced crowds: terrace dancers, sunbathers, the party yacht */
 const crowdMat=dynMat({vertexColors:true,roughness:.62,metalness:.02},'sccrowd');{const l=W.light(-16,5);crowdMat.userData.sun.value=l[3]>.5?1:0;crowdMat.userData.amb.value.setRGB(l[0]+.08,l[1]+.05,l[2]+.1);crowdMat.userData.sky.value=1;}
 const DANCE=[{lk:look('guest',2),rot:{armL:[-2.6,0,.3],armR:[-2.4,0,-.4],foreL:[-.4,0,0],foreR:[-.6,0,0],head:[-.2,0,0]}},{lk:look('guest',5),rot:{armL:[-.9,0,.5],armR:[-1.6,0,-.3],foreL:[-1.4,0,0],foreR:[-1,0,0],thighL:[-.3,0,0],shinL:[.5,0,0]}},
  {lk:look('guest',11),rot:{armL:[-.5,0,.9],armR:[-.5,0,-.9],foreL:[-1.2,0,0],foreR:[-1.2,0,0],spine:[.1,.2,0]}},{lk:look('guest',7),rot:{armR:[-2.7,0,-.2],foreR:[-.3,0,0],armL:[-.6,0,.4],foreL:[-1.3,0,0],hips:[0,.3,0]}},
  {lk:look('guest',13),rot:{armL:[-1.2,.3,.6],armR:[-1.2,-.3,-.6],foreL:[-1.6,0,0],foreR:[-1.6,0,0],head:[.15,.3,0]}},{lk:look('guest',4),rot:{armL:[-2.5,0,.5],armR:[-2.5,0,-.5],foreL:[-.5,0,0],foreR:[-.5,0,0]}}];
 const variants=DANCE.map(d=>crowdGeo(d.lk,d.rot));const dancers=[];
 const instGroup=(spots,make,mat=crowdMat)=>{const by=new Map();spots.forEach((s,k)=>{const v=s.v??k%DANCE.length;if(!by.has(v))by.set(v,[]);by.get(v).push(s);});const out=[];
  for(const[v,list]of by){const im=new THREE.InstancedMesh(variants[v],mat,list.length);im.castShadow=true;im.frustumCulled=false;list.forEach((s,i)=>{s.im=im;s.i=i;im.setMatrixAt(i,make(s));});root.add(im);out.push(im);}return out;};
 if(L.crowd){L.crowd.forEach((c,k)=>dancers.push({x:c.x,z:c.z,yaw:Math.random()*PI*2,ph:Math.random()*6,v:k%variants.length,sc:.94+Math.random()*.1}));instGroup(dancers,s=>M4(s.x,.02,s.z,0,s.yaw,0,s.sc));}
 // sunbathers lie back on the loungers
 const LV=variants.length;variants.push(crowdGeo(look('guest',9),{armL:[.15,0,.12],armR:[.15,0,-.12],foreL:[-.25,0,0],foreR:[-.25,0,0]}),crowdGeo(look('guest',12),{armL:[-2.7,0,.5],armR:[-2.7,0,-.5],foreL:[-2.2,0,0],foreR:[-2.2,0,0],shinL:[.5,0,0],thighL:[-.35,0,0]}));
 const tan=[];for(const l of L.loungers||[])tan.push({x:l.x,z:l.z,v:LV+tan.length%2});
 instGroup(tan,s=>new THREE.Matrix4().compose(new V(s.x,.42,s.z+.95),new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2+.28,0,0)),new V(1,1,1)));
 // the party yacht: hull, two decks with glowing windows, string lights and a crowd on deck
 {const y=new THREE.Group();y.position.set(-74,-14,182);y.rotation.y=.5;const sh=new THREE.Shape();sh.moveTo(-15,-3.2);sh.lineTo(11,-3.2);sh.quadraticCurveTo(20,-2.2,24,0);sh.quadraticCurveTo(20,2.2,11,3.2);sh.lineTo(-15,3.2);sh.lineTo(-15,-3.2);
  const hull=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:3.2,bevelEnabled:false}).rotateX(-PI/2).translate(0,-.6,0),new THREE.MeshStandardMaterial({color:0xf4f4f0,roughness:.35}));y.add(hull);
  const d1=new THREE.Mesh(new THREE.BoxGeometry(18,2.2,5.4),white);d1.position.set(-2,3.7,0);y.add(d1);const d2=new THREE.Mesh(new THREE.BoxGeometry(10,1.8,4.4),white);d2.position.set(-3,5.7,0);y.add(d2);
  const wm=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,1.6,1)});for(const[x,yy,w,h,d]of[[-2,3.8,17.6,.8,5.5],[-3,5.8,9.6,.6,4.5]]){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wm);b.position.set(x,yy,0);y.add(b);}
  const bl=[];for(let i=0;i<=40;i++){const t=i/40;bl.push(M4(-14+t*36,7.6-Math.sin(t*PI)*1.2,0));}const bm=new THREE.InstancedMesh(new THREE.SphereGeometry(.14,6,4),new THREE.MeshBasicMaterial({color:new THREE.Color(5,3.4,1.8)}),bl.length);bl.forEach((m,i)=>bm.setMatrixAt(i,m));y.add(bm);
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,6,6),dark);mast.position.set(4,7,0);y.add(mast);
  root.add(y);y.updateMatrixWorld(true);const on=[];for(let i=0;i<26;i++){const lx=-13+Math.random()*30,lz=(Math.random()-.5)*4.6;if(lx>-12&&lx<8&&Math.abs(lz)<2.6&&Math.random()<.6)continue;const p=new V(lx,2.6,lz).applyMatrix4(y.matrixWorld);on.push({x:p.x,y:p.y,z:p.z,yaw:Math.random()*6,ph:Math.random()*6,v:i%variants.length,sc:1});}
  const ymat=dynMat({vertexColors:true,roughness:.62},'sccrowd2');ymat.userData.sun.value=1;ymat.userData.amb.value.setRGB(.5,.38,.35);ymat.userData.sky.value=1;instGroup(on,s=>M4(s.x,s.y,s.z,0,s.yaw,0,1),ymat);S.yacht=y;}
 /* ---------------- sprinklers (west garden) */
 const heads=[[-48,18],[-41,23],[-35,15],[-46,27],[-37,27.5],[-54,21]].map(([x,z])=>({x,z,y:L.h(x,z)||-1.2}));S.sprinklers=0;
 /* ---------------- live reflections in the polished marble */
 const refl=new LiveReflections(R,scene,{near:.08,far:70});if(W.M.polish){W.M.polish.envMapIntensity=1.5;refl.attach(W.M.polish);}refl.setQuality(q);let rf=0;const mir=new V();
 S.setQuality=k=>{refl.setQuality(k);};
 /* ---------------- per frame */
 S.update=(dt,ctx)=>{S.t+=dt;const t=S.t;
  // fireworks: automatic show from the barge, the finale, pending crackles
  if(ctx.show){FW.auto-=dt;if(FW.auto<=0){FW.auto=(FW.finale>0?.35+Math.random()*.6:5+Math.random()*9);FW.launch(BARGE,FW.finale>0?1.15:1);if(FW.finale>0&&Math.random()<.5)FW.launch(BARGE,1.2);}}
  if(FW.finale>0)FW.finale-=dt;
  for(let k=FW.pending.length-1;k>=0;k--){const p=FW.pending[k];p.t-=dt;if(p.t<=0){FW.pending.splice(k,1);spawn(p.x,p.y,p.z,0,0,0,.18,[4,4,3.6],2.2,3,1,0);}}
  // sprinkler sprays
  if(S.sprinklers>0){S.sprinklers-=dt;for(const h of heads)for(let k=0;k<(q>=1?3:1);k++){const a=t*2.2+Math.random()*.6+h.x;spawn(h.x,h.y+.35,h.z,Math.cos(a)*3.2,3.4+Math.random(),Math.sin(a)*3.2,1.1,[.55,.62,.7],.22,1,.99,9.8);}}
  // particle integration (swap-remove dead)
  for(let i=0;i<NA;i++){LIFE[i]-=dt;if(LIFE[i]<=0){if(KIND[i]===0)FW.burst(FP[i*3],FP[i*3+1],FP[i*3+2],BASE[i*3]);const j=--NA;if(i!==j){for(let c=0;c<3;c++){FP[i*3+c]=FP[j*3+c];VEL[i*3+c]=VEL[j*3+c];BASE[i*3+c]=BASE[j*3+c];}LIFE[i]=LIFE[j];MAX[i]=MAX[j];FS[i]=FS[j];KIND[i]=KIND[j];DRAG[i]=DRAG[j];GRAV[i]=GRAV[j];i--;}continue;}
   const d=Math.pow(DRAG[i],dt*60);VEL[i*3]*=d;VEL[i*3+1]=VEL[i*3+1]*d-GRAV[i]*dt;VEL[i*3+2]*=d;FP[i*3]+=VEL[i*3]*dt;FP[i*3+1]+=VEL[i*3+1]*dt;FP[i*3+2]+=VEL[i*3+2]*dt;
   const f=LIFE[i]/MAX[i];let k=KIND[i]===0?1:KIND[i]===2?Math.min(1,f*1.6):KIND[i]===3?f:Math.min(1,f*2.2)*(f<.3&&Math.random()<.3?.2:1);
   if(KIND[i]===0){k=1;if(Math.random()<.8)spawn(FP[i*3],FP[i*3+1],FP[i*3+2],(Math.random()-.5),-1,(Math.random()-.5),.5,[2.4,1.4,.6],.5,1,.95,2);FC[i*3]=3;FC[i*3+1]=2.2;FC[i*3+2]=1.4;continue;}
   FC[i*3]=BASE[i*3]*k;FC[i*3+1]=BASE[i*3+1]*k;FC[i*3+2]=BASE[i*3+2]*k;}
  fg.setDrawRange(0,NA);fg.attributes.position.needsUpdate=fg.attributes.color.needsUpdate=fg.attributes.size.needsUpdate=true;fm.uniforms.scale.value=innerHeight*.5;
  FW.flashK=Math.max(0,FW.flashK-dt*2.6);
  // party lights
  for(const b of beams){const a=t*.23+b.ph;b.arm.rotation.set(-.35-Math.sin(a*1.3)*.25,0,Math.sin(a)*.55);}
  const beat=Math.pow(Math.max(0,Math.cos(t*PI*2*2)),6);
  washes.forEach((m,i)=>{const h=(t*.05+i*.17)%1;m.material.color.setHSL(h,.85,.55);m.material.opacity=.35+.25*Math.sin(t*.7+i);});
  if(tiles){const c=new THREE.Color();for(let j=0;j<NTZ;j++)for(let i=0;i<NTX;i++){const w=Math.sin(i*.7-t*2.1)+Math.cos(j*.9+t*1.3);const h=(t*.08+i*.05+j*.09+w*.06)%1;c.setHSL((h+1)%1,.9,.38+.22*Math.max(0,w*.5)+beat*.12);tiles.setColorAt(j*NTX+i,c);}tiles.instanceColor.needsUpdate=true;}
  if(S.djStrip)S.djStrip.material.color.setHSL((t*.2)%1,1,.5+beat*.3);
  // dancers bob to the beat
  for(const d of dancers){const b=Math.abs(Math.sin(t*PI*2+d.ph))*.05;d.im.setMatrixAt(d.i,M4(d.x,.02+b,d.z,Math.sin(t*2+d.ph)*.04,d.yaw+Math.sin(t*1.1+d.ph)*.5,Math.sin(t*PI*2+d.ph)*.05,d.sc));}
  for(const im of new Set(dancers.map(d=>d.im)))im.instanceMatrix.needsUpdate=true;
  if(S.yacht)S.yacht.position.y=-14+Math.sin(t*.6)*.12;
  // pool
  if(water){water.material.uniforms.live.value=ctx.poolLive?1:0;}
  // reflections: capture from the camera mirrored under the polished floor while inside the ballroom wing
  if(ctx.reflect&&W.M.polish&&(rf++%2)===0){mir.set(ctx.cam.position.x,-ctx.cam.position.y,ctx.cam.position.z);refl.update(mir,ctx.hide);}};
 S.rackPos=new V(44,-.5,26.1);
 S.explodeRack=()=>{S.rack.visible=false;FW.burst(44,.2,26.1,1.3,true);for(let k=0;k<4;k++)FW.pending.push({t:.1+k*.15,x:44+(Math.random()-.5)*3,y:.5+Math.random()*2,z:26+(Math.random()-.5)*3,crackle:1});};
 S.resetShow=()=>{S.rack.visible=true;FW.finale=0;FW.auto=40;FW.pending.length=0;NA=0;S.sprinklers=0;FW.flashK=0;};
 return S;}
