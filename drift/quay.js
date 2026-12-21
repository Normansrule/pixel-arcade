// SIDEWAYS — NEON QUAY: a night street course through a harbour district.
// Towers whose windows and shopfronts are drawn by a world-space shader (instancing never stretches them), neon signs and
// blade signs from one canvas atlas, tube-lit barriers, coloured neon spill lights that pool on the wet tarmac, an elevated
// expressway with moving traffic, scrolling video billboards, a suspension bridge over the harbour and a skyline across the water.
// All names on signs are invented.
import * as THREE from '../vendor/three.module.min.js';
import {nearestGlobal,frame} from './trackdata.js';
import {ctex,merge,M4,C} from './util.js';
import {reflective} from './fx.js';
import {sweep,sweepRange,detailNormal,noiseTex,asphaltTex,city,ridges,crowd,tyreWalls,mergeIdx} from './world.js';
const V=THREE.Vector3;
export const NEON=[[1,.16,.6],[.12,.85,1],[.62,.3,1],[1,.6,.12],[.3,1,.55],[1,.25,.2]];
const WORDS=['MOON RAMEN','KARAOKE','HOTEL ORCHID','BAR 77','NIGHT MARKET','ARCADE','SUSHI KAI','LIVE MUSIC','OPEN 24H','TATTOO','JAZZ CLUB','CAFE NOIR','GYOZA HOUSE','PHARMACY','CLUB VELVET','VINYL'];
const BLADES=['BAR','HOTEL','RAMEN','CLUB','LIVE','CAFE','SAKE','KARAOKE','NOODLE','DINER','GAMES','MOTEL','SUSHI','JAZZ','DRIFT','OPEN'];
const ADS=[['SIDEWAYS','SMOKE IS POINTS','#ff4d00','#140600'],['VOLTRA TYRES','GRIP WHEN YOU WANT IT','#2fd0ff','#001018'],['KOGANE OIL','RUN IT HOT','#ffcf3f','#120c00'],['RIDGE RADIO 88.1','ALL NIGHT DRIVE','#ff3aa8','#14000c']];

// sign atlas: 16 horizontal signs (512x80) on top, 16 vertical blades (64x384) underneath; drawn in white, tinted per sign
let ATLAS=null;
function atlas(){if(ATLAS)return ATLAS;return ATLAS=ctex(1024,1024,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);x.textAlign='center';x.textBaseline='middle';
 WORDS.forEach((t,i)=>{const cx=(i%2)*512+256,cy=Math.floor(i/2)*80+40;x.save();x.shadowColor='#fff';x.shadowBlur=14;x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=3;
  if(i%3===0){x.beginPath();x.roundRect?x.roundRect(cx-238,cy-32,476,64,14):x.rect(cx-238,cy-32,476,64);x.stroke();}
  x.fillStyle='#fff';x.font=`${i%4===1?'italic ':''}48px Anton, Impact, sans-serif`;let s=1;const m=x.measureText(t).width;if(m>440)s=440/m;x.translate(cx,cy+2);x.scale(s,1);x.fillText(t,0,0);x.restore();});
 BLADES.forEach((t,i)=>{const cx=i*64+32,y0=648;x.save();x.shadowColor='#fff';x.shadowBlur=10;x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=2.5;x.strokeRect(cx-27,y0,54,368);x.fillStyle='#fff';
  const L=t.split(''),fs=Math.min(46,340/L.length);x.font=`${fs}px Anton, Impact, sans-serif`;L.forEach((c,k)=>x.fillText(c,cx,y0+14+fs*.55+k*(340/L.length)));x.restore();});},{clamp:true});}
function adTex(){return ctex(512,1024,(x,w,h)=>{ADS.forEach(([a,b,fg,bg],i)=>{const y=i*256;const g=x.createLinearGradient(0,y,w,y+256);g.addColorStop(0,bg);g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,y,w,256);
  x.fillStyle=fg;x.globalAlpha=.25;for(let k=0;k<7;k++)x.fillRect(0,y+40+k*28,w*(.3+((k*37+i*13)%10)/14),8);x.globalAlpha=1;x.textAlign='left';x.textBaseline='alphabetic';
  x.font='86px Anton, Impact, sans-serif';x.fillStyle=fg;let m=x.measureText(a).width,s=Math.min(1,460/m);x.save();x.translate(26,y+150);x.scale(s,1);x.fillText(a,0,0);x.restore();
  x.font='30px JetBrains Mono, monospace';x.fillStyle='#fff';x.fillText(b,28,y+206);x.fillStyle=fg;x.fillRect(26,y+222,120,6);});},{clamp:true});}

// facade material: windows, glazing and shopfronts come from world position, so one instanced box serves every tower
function towerMat(lit){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,metalness:.15,envMapIntensity:.55});
 m.onBeforeCompile=sh=>{sh.uniforms.uWin={value:lit};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vQW;varying vec3 vQN;').replace('#include <project_vertex>',`#include <project_vertex>
  vec4 qW=vec4(transformed,1.);vec3 qN=objectNormal;
  #ifdef USE_INSTANCING
  qW=instanceMatrix*qW;qN=mat3(instanceMatrix)*qN;
  #endif
  vQW=(modelMatrix*qW).xyz;vQN=normalize(mat3(modelMatrix)*qN);`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vQW;varying vec3 vQN;uniform float uWin;\nfloat qh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  if(abs(vQN.y)<.5){vec2 nn=floor(vQN.xz+.5);vec2 c=vec2(abs(vQN.x)>.5?vQW.z:vQW.x,vQW.y);vec2 S=vec2(1.7,3.4);vec2 ce=floor(c/S),f=fract(c/S);
   float blk=qh(floor((vQW.xz-nn*.5)/7.)+nn*5.+.5);
   float win=step(.18,f.x)*step(f.x,.82)*step(.24,f.y)*step(f.y,.8);
   float shop=step(.5,vQW.y)*step(vQW.y,3.7);
   float up=step(4.4,vQW.y);
   float h=qh(ce+vec2(blk*31.,nn.x*7.+nn.y*3.));
   float lit=step(.5+blk*.35,h)*step(.25,qh(vec2(ce.y,blk*9.)));
   vec3 wc=mix(vec3(1.,.72,.42),vec3(.62,.8,1.),step(.74,fract(h*13.)));wc=mix(wc,vec3(.95,.45,1.),step(.95,fract(h*29.)));
   vec2 fw=fwidth(c/S);float aa=smoothstep(.18,.6,max(fw.x,fw.y));/* far away the cells shrink below a pixel: fade to their average */
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.03,.04),mix(win,.5,aa)*up);roughnessFactor=mix(roughnessFactor,.12,mix(win,.5,aa)*up);
   totalEmissiveRadiance+=mix(win*lit*wc*(.2+.6*fract(h*7.)),vec3(.95,.75,.55)*.07*(.6+blk),aa)*up*uWin;
   float sx=c.x/1.3;float sh2=qh(vec2(floor(c.x/6.5),blk*3.+nn.x));
   float open=step(.3,sh2);float sf=mix(step(.07,fract(sx)),.9,aa)*shop*step(.8,vQW.y)*step(vQW.y,3.3);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.1,.1,.11),vec3(.02),open),sf);roughnessFactor=mix(roughnessFactor,.1,sf*open);
   vec3 shc=mix(vec3(1.,.72,.45),mix(vec3(.45,.8,1.),vec3(1.,.4,.75),step(.82,sh2)),step(.62,sh2));
   totalEmissiveRadiance+=sf*open*shc*(.03+.09*sh2)*(.6+.4*smoothstep(3.3,1.,vQW.y))*uWin;
   totalEmissiveRadiance+=shop*step(3.35,vQW.y)*step(vQW.y,3.7)*shc*.25*open*uWin;}`);};
 m.customProgramCacheKey=()=>'quaytower';return m;}

export function dressQuay(R,B,out,time,q,rr){const g=out.group,fr={},night=!!time.lampsOn,lit=night?1:.06;
 const QZ=-184;// harbour edge
 const distWall=(x,z)=>{const k=nearestGlobal(B,x,z),f=frame(B,x,z,k,fr);return{d:Math.abs(f.d)-B.wl[f.i],i:f.i,side:Math.sign(f.d)};};
 // ---- jersey barriers with neon tubes along the top, colour changing every block
 const bt=ctex(256,64,(x,w,h)=>{x.fillStyle='#8c8a86';x.fillRect(0,0,w,h);for(let i=0;i<1200;i++){x.fillStyle=`rgba(0,0,0,${Math.random()*.16})`;x.fillRect(Math.random()*w,Math.random()*h,2,2);}x.fillStyle='rgba(20,20,24,.5)';x.fillRect(0,h-10,w,10);
  for(let i=0;i<8;i++){x.fillStyle=i%2?'#f2f2f2':'#1a1a1e';x.fillRect(i*32,20,32,8);}});
 const bm=new THREE.MeshStandardMaterial({map:bt,roughness:.7-time.wet*.3,envMapIntensity:.5,normalMap:detailNormal('concrete',4,1.2)});
 const prof=[{o:-.05,y:0,v:1},{o:-.02,y:.25,v:.75},{o:.22,y:.4,v:.55},{o:.32,y:.95,v:0},{o:.6,y:.95,v:0},{o:.7,y:.4,v:.55},{o:.95,y:.25,v:.75},{o:.98,y:0,v:1}];
 for(const s of[-1,1]){const m=new THREE.Mesh(sweep(B,s,prof,'wall',1,{uScale:5}),bm);m.castShadow=true;m.receiveShadow=true;g.add(m);}
 const tube=[{o:.39,y:.95},{o:.39,y:1.02},{o:.53,y:1.02},{o:.53,y:.95}],seg=Math.round(46/B.step),tubes=NEON.map(()=>[]);
 for(const s of[-1,1])for(let i=0,k=s>0?0:2;i<B.n;i+=seg,k++){const i1=Math.min(B.n,i+seg-2);tubes[k%NEON.length].push(sweepRange(B,s,tube,i,i1));}
 tubes.forEach((L,k)=>{if(!L.length)return;const c=NEON[k],m=new THREE.Mesh(mergeIdx(L),new THREE.MeshBasicMaterial({color:new THREE.Color(c[0],c[1],c[2]).multiplyScalar(night?3.2:1.1)}));g.add(m);});
 {const rngs=[];let i0=-1;for(let i=0;i<=B.n;i++){const on=i<B.n&&Math.abs(B.curv[i])>.024;if(on&&i0<0)i0=i;if(!on&&i0>=0){if(i-i0>5)rngs.push([i0-4,i+4,-Math.sign(B.curv[(i0+i>>1)%B.n])]);i0=-1;}}
  tyreWalls(g,{...B,wl:B.wl.map(v=>v-.75)},rngs,rr,q);}
 // ---- ground: wet city asphalt (mirror), pavement band, harbour water
 const gm=new THREE.MeshStandardMaterial({map:noiseTex('#232427','#34353a',30),roughnessMap:asphaltTex('lot').rough,roughness:.75-time.wet*.25,envMapIntensity:.6+time.wet*.6});gm.map.repeat.set(70,70);gm.roughnessMap.repeat.set(14,14);reflective(gm,out.mirror.U,'qground');
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(1400,800),gm);ground.rotation.x=-Math.PI/2;ground.position.set(170,-.03,QZ+400);ground.receiveShadow=true;g.add(ground);out.hideRefl.push(ground);
 const quay=new THREE.Mesh(new THREE.BoxGeometry(1400,3.2,2.4),new THREE.MeshStandardMaterial({color:0x3a3936,roughness:.85,normalMap:detailNormal('concrete',4,1.2)}));quay.position.set(170,-1.62,QZ-1.2);g.add(quay);
 const wm=new THREE.MeshStandardMaterial({color:0x020409,roughness:.06,metalness:.5,envMapIntensity:1,normalMap:detailNormal('water',9,1.4),normalScale:new THREE.Vector2(.3,.3)});wm.normalMap.repeat.set(90,90);reflective(wm,out.mirror.U,'qwater');out.water=wm;
 const water=new THREE.Mesh(new THREE.PlaneGeometry(3000,1800),wm);water.rotation.x=-Math.PI/2;water.position.set(170,-1.5,QZ-900);g.add(water);out.hideRefl.push(water);
 // bollards + chain posts on the quay edge
 {const P=[];for(let x=-500;x<840;x+=9)P.push([new THREE.CylinderGeometry(.22,.28,.7,10),M4(x,.32,QZ+.8)],[new THREE.SphereGeometry(.26,10,6),M4(x,.7,QZ+.8)]);const bo=new THREE.Mesh(merge(P),new THREE.MeshStandardMaterial({color:0x22262a,metalness:.6,roughness:.4}));g.add(bo);}
 // ---- city blocks: frontage buildings with signs along the road, towers behind
 const lots=[],signs=[],blades=[],backs=[],roofs=[],aviation=[];const S=26;
 for(let x=-260;x<620;x+=S)for(let z=QZ+18;z<480;z+=S){const cx=x+(rr()-.5)*6,cz=z+(rr()-.5)*6;const w=distWall(cx,cz);if(w.d<6)continue;
  const hs=Math.min(S/2-1.5,(w.d-3.5)/1.42);if(hs<4)continue;const hx=hs*(.75+rr()*.25),hz=hs*(.75+rr()*.25);if(Math.abs(cz-150)<hz+9)continue;// keep the expressway corridor clearconst front=w.d<24;
  const front=w.d<24,far=Math.hypot(cx-170,cz-60),h=front?7+rr()*20:14+rr()*rr()*(far<260?120:60);lots.push([cx,cz,hx,hz,h]);
  if(front&&night){const k=w.i,dx=B.x[k]-cx,dz=B.z[k]-cz;let nx=0,nz=0,fw;if(Math.abs(dx)>Math.abs(dz)){nx=Math.sign(dx);fw=hz*2;}else{nz=Math.sign(dz);fw=hx*2;}
   const fx=cx+nx*((nx?hx:hz)+.08),fz=cz+nz*((nx?hx:hz)+.08),yaw=Math.atan2(nx,nz);
   if(h>8&&rr()<.85){const sw=Math.min(fw*.85,5+rr()*7),sh=sw/6.4,sy=4.8+rr()*Math.max(0,h-7.5);const id=rr()*WORDS.length|0;signs.push([fx,sy,fz,yaw,sw,sh,id,NEON[rr()*NEON.length|0]]);
    backs.push([new THREE.BoxGeometry(sw*1.04,sh*1.15,.16),M4(fx-nx*.1,sy,fz-nz*.1,0,yaw,0),C(0x0c0c10)]);}
   if(h>11&&rr()<.55){const tx=nz,tz=-nx,off=((nx?hz:hx)-.6)*(rr()<.5?1:-1),bx=fx+nx*1.1+tx*off,bz=fz+nz*1.1+tz*off,by=4.6+rr()*Math.max(0,h-12)*.5+3.6;
    blades.push([bx,by,bz,Math.atan2(tx,tz),rr()*BLADES.length|0,NEON[rr()*NEON.length|0]]);backs.push([new THREE.BoxGeometry(.12,7.6,1.32),M4(bx,by,bz,0,yaw,0),C(0x0c0c10)],[new THREE.BoxGeometry(.08,.08,1.2),M4(bx-nx*.55,by+3.2,bz-nz*.55,0,yaw,0),C(0x3a3a40)]);}}
  if(!front&&h>60){aviation.push([cx,h+.6,cz]);if(rr()<.5)roofs.push([new THREE.BoxGeometry(hx*1.2,2.4,hz*1.2),M4(cx,h+1.2,cz),C(0x1a1c20)]);}
  if(rr()<.6)roofs.push([new THREE.BoxGeometry(2.4,1.6,2),M4(cx+(rr()-.5)*hx,h+.8,cz+(rr()-.5)*hz),C(0x55585e)]);}
 {const geo=new THREE.BoxGeometry(1,1,1);geo.translate(0,.5,0);const im=new THREE.InstancedMesh(geo,towerMat(lit),lots.length);const col=new THREE.Color(),TONES=[0x3a3d44,0x4a4640,0x2c3038,0x56504a,0x3c4450,0x6a625a,0x30343a];
  lots.forEach((l,i)=>{im.setMatrixAt(i,M4(l[0],0,l[1],0,0,0,l[2]*2,l[4],l[3]*2));im.setColorAt(i,col.set(TONES[i%TONES.length]));});im.castShadow=true;im.receiveShadow=true;g.add(im);out.towers=im;}
 if(roofs.length||backs.length){const m=new THREE.Mesh(merge([...roofs,...backs]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:.3}));g.add(m);}
 // neon signs: one merged mesh, uv into the atlas, vertex colour = neon colour
 if(signs.length||blades.length){const L=[];for(const s of signs){const p=new THREE.PlaneGeometry(1,1),uv=p.attributes.uv,u0=(s[6]%2)*.5,v1=1-Math.floor(s[6]/2)*80/1024,v0=v1-80/1024;
   for(let k=0;k<uv.count;k++)uv.setXY(k,u0+uv.getX(k)*.5,v0+uv.getY(k)*(v1-v0));L.push([p,M4(s[0],s[1],s[2],0,s[3],0,s[4],s[5],1),new THREE.Color(...s[7])]);}
  for(const b of blades){const p=new THREE.PlaneGeometry(1,1),uv=p.attributes.uv,u0=b[4]*64/1024,v0=1-(648+376)/1024,v1=1-640/1024;for(let k=0;k<uv.count;k++)uv.setXY(k,u0+uv.getX(k)*64/1024,v0+uv.getY(k)*(v1-v0));
   for(const sd of[-.07,.07])L.push([p.clone(),M4(b[0]+Math.sin(b[3])*sd,b[1],b[2]+Math.cos(b[3])*sd,0,b[3]+(sd<0?Math.PI:0),0,1.2,7.2,1),new THREE.Color(...b[5])]);}
  const sm=new THREE.Mesh(merge(L),new THREE.MeshBasicMaterial({map:atlas(),vertexColors:true,color:new THREE.Color(2.6,2.6,2.6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:true}));sm.renderOrder=3;g.add(sm);
  // the brightest signs spill coloured light onto the road (pooled spotlights; no lamp head)
  signs.filter((_,i)=>i%3===0).forEach(s=>{const c=new THREE.Color(...s[7]);const dx=Math.sin(s[3]),dz=Math.cos(s[3]);out.lamps.push({x:s[0]+dx*2,y:Math.min(9,s[1]),z:s[2]+dz*2,gx:s[0]+dx*12,gz:s[2]+dz*12,pool:0,I:260,col:c.getHex(),nohead:true});});}
 if(aviation.length&&night){const am=new THREE.MeshBasicMaterial({color:new THREE.Color(6,.25,.2)});g.add(new THREE.Mesh(merge(aviation.map(a=>[new THREE.SphereGeometry(.45,8,6),M4(a[0],a[1],a[2])])),am));out.blink=am;}
 // ---- video billboards on the tallest frontage
 const screens=[];{const tall=lots.filter(l=>distWall(l[0],l[1]).d<40&&l[4]>16).sort((a,b)=>b[4]-a[4]).slice(0,4);const at=adTex();at.repeat.set(1,.25);
  const sg=[];for(const l of tall){const w=distWall(l[0],l[1]),dx=B.x[w.i]-l[0],dz=B.z[w.i]-l[1];let nx=0,nz=0;if(Math.abs(dx)>Math.abs(dz))nx=Math.sign(dx);else nz=Math.sign(dz);const half=nx?l[2]:l[3],fw=(nx?l[3]:l[2])*2;
   const sw=Math.min(14,fw*.9),sh=sw*.5;sg.push([new THREE.PlaneGeometry(sw,sh),M4(l[0]+nx*(half+.12),l[4]-sh/2-2,l[1]+nz*(half+.12),0,Math.atan2(nx,nz),0)]);}
  if(sg.length){const m=new THREE.Mesh(merge(sg),new THREE.MeshBasicMaterial({map:at,color:new THREE.Color(1,1,1).multiplyScalar(night?1.6:.9),fog:true}));g.add(m);screens.push(at);}}
 // ---- street lamps behind the barrier, alternating sides; LED white on straights, sodium in the corners
 const st=Math.round(34/B.step),pole=[];
 for(let i=0,k=0;i<B.n;i+=st,k++){const side=k%2?1:-1,lat=side*(B.wl[i]+1.1),hx=B.x[i]+B.nx[i]*lat,hz=B.z[i]+B.nz[i]*lat;const yaw=Math.atan2(B.nx[i]*-side,B.nz[i]*-side);
  pole.push([new THREE.CylinderGeometry(.1,.15,9,8),M4(hx,4.5,hz)],[new THREE.BoxGeometry(.1,.1,3),M4(hx-B.nx[i]*side*1.5,8.9,hz-B.nz[i]*side*1.5,0,yaw,0)]);
  const lx=hx-B.nx[i]*side*2.9,lz=hz-B.nz[i]*side*2.9,corner=Math.abs(B.curv[i])>.012;out.lamps.push({x:lx,y:8.75,z:lz,gx:lx-B.nx[i]*side*.6,gz:lz-B.nz[i]*side*.6,gy:0,pool:20,I:corner?340:300,col:corner?0xffa050:0xdfe8ff});}
 g.add(new THREE.Mesh(merge(pole),new THREE.MeshStandardMaterial({color:0x34373c,metalness:.5,roughness:.55})));
 // ---- elevated expressway on z=150 with moving traffic
 const ZV=150,YV=12.5,xa=-420,xb=760;const exM=new THREE.MeshStandardMaterial({color:0x6c6a66,roughness:.8,normalMap:detailNormal('concrete',4,1.2),envMapIntensity:.4});const ex=[];
 ex.push([new THREE.BoxGeometry(xb-xa,1.3,15),M4((xa+xb)/2,YV,ZV)],[new THREE.BoxGeometry(xb-xa,1.1,.4),M4((xa+xb)/2,YV+1.2,ZV-7.3)],[new THREE.BoxGeometry(xb-xa,1.1,.4),M4((xa+xb)/2,YV+1.2,ZV+7.3)],[new THREE.BoxGeometry(xb-xa,.9,9),M4((xa+xb)/2,YV-1.1,ZV)]);
 for(let x=xa+10;x<xb;x+=28){const w=distWall(x,ZV);if(w.d<6)continue;ex.push([new THREE.BoxGeometry(2.2,YV-1.4,4.4),M4(x,(YV-1.4)/2,ZV)],[new THREE.BoxGeometry(2.8,1.2,12),M4(x,YV-1.6,ZV)]);}
 const exMesh=new THREE.Mesh(merge(ex),exM);exMesh.castShadow=true;exMesh.receiveShadow=true;g.add(exMesh);
 {const L=[];for(let x=xa+12;x<xb;x+=30)for(const s of[-1,1])L.push([new THREE.CylinderGeometry(.08,.1,4.4,6),M4(x,YV+2.8,ZV+s*7.1)],[new THREE.BoxGeometry(1.6,.18,.4),M4(x,YV+5,ZV+s*6.4)]);g.add(new THREE.Mesh(merge(L),new THREE.MeshStandardMaterial({color:0x3a3d42,metalness:.5,roughness:.5})));
  if(night){const hd=[];for(let x=xa+12;x<xb;x+=30)for(const s of[-1,1])hd.push([new THREE.BoxGeometry(1.2,.08,.3),M4(x,YV+4.88,ZV+s*6.4)]);g.add(new THREE.Mesh(merge(hd),new THREE.MeshBasicMaterial({color:new THREE.Color(5,3.2,1.6)})));
   const ul=[];for(let x=xa;x<xb;x+=7)ul.push([new THREE.BoxGeometry(2.4,.06,.18),M4(x,YV-1.58,ZV)]);g.add(new THREE.Mesh(merge(ul),new THREE.MeshBasicMaterial({color:new THREE.Color(.6,1.4,2.4)})));
   // pooled lights under the deck where the road passes beneath
   for(let x=xa;x<xb;x+=6){const w=distWall(x,ZV);if(w.d<2&&!out.lamps.some(l=>l.under&&Math.abs(l.x-x)<20))out.lamps.push({x,y:YV-2,z:ZV,gx:x,gz:ZV,pool:0,I:220,col:0x9fd0ff,nohead:true,under:1});}}}
 const NT=q>=2?56:q>=1?36:20,tb=new THREE.BoxGeometry(4.2,1.3,1.8);tb.translate(0,.65,0);const traffic=new THREE.InstancedMesh(tb,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.35,metalness:.6,envMapIntensity:1}),NT);
 const lg=new THREE.BoxGeometry(.12,.16,1.5);const hl=new THREE.InstancedMesh(lg,new THREE.MeshBasicMaterial({color:new THREE.Color(6,5.6,4.8)}),NT),tl=new THREE.InstancedMesh(lg,new THREE.MeshBasicMaterial({color:new THREE.Color(5,.25,.15)}),NT);
 const cars=[];const CC=[0x9aa0a8,0x1a1c20,0xd8d8d4,0x7a1a1a,0x1a2a4a,0x2a2a2a,0xc8b070];const col=new THREE.Color();for(let i=0;i<NT;i++){const dir=i%2?1:-1;cars.push({x:xa+rr()*(xb-xa),dir,lane:ZV+dir*(2+(i>>1)%2*3.2),v:16+rr()*12});traffic.setColorAt(i,col.set(CC[i%CC.length]));}
 g.add(traffic,hl,tl);
 const Mx=new THREE.Matrix4(),Qy=[new THREE.Quaternion().setFromAxisAngle(new V(0,1,0),0),new THREE.Quaternion()],sc=new V(1,1,1),pv=new V();
 function moveTraffic(dt){for(let i=0;i<NT;i++){const c=cars[i];c.x+=c.dir*c.v*dt;if(c.x>xb-6)c.x=xa+6;if(c.x<xa+6)c.x=xb-6;
   traffic.setMatrixAt(i,Mx.compose(pv.set(c.x,YV+.65,c.lane),Qy[0],sc));hl.setMatrixAt(i,Mx.compose(pv.set(c.x+c.dir*2.12,YV+1.3,c.lane),Qy[0],sc));tl.setMatrixAt(i,Mx.compose(pv.set(c.x-c.dir*2.12,YV+1.35,c.lane),Qy[0],sc));}
  traffic.instanceMatrix.needsUpdate=hl.instanceMatrix.needsUpdate=tl.instanceMatrix.needsUpdate=true;}
 moveTraffic(0);
 // ---- suspension bridge over the harbour + skyline across the water
 {const ZB=-620,YB=34,xa2=-700,xb2=900,T=[-80,560],ht=150,P=[];
  P.push([new THREE.BoxGeometry(xb2-xa2,3,26),M4((xa2+xb2)/2,YB,ZB)]);
  for(const tx of T){for(const s of[-1,1])P.push([new THREE.BoxGeometry(6,ht,6),M4(tx,ht/2-2,ZB+s*12)]);P.push([new THREE.BoxGeometry(6,6,30),M4(tx,ht-14,ZB)],[new THREE.BoxGeometry(6,5,30),M4(tx,YB-6,ZB)]);}
  for(let x=xa2+10;x<xb2;x+=120)if(!T.some(t=>Math.abs(t-x)<40))P.push([new THREE.BoxGeometry(8,YB+2,8),M4(x,YB/2-2,ZB)]);
  g.add(new THREE.Mesh(merge(P),new THREE.MeshStandardMaterial({color:0x5a6068,roughness:.6,metalness:.4})));
  const cab=(x)=>{const a=T[0],b=T[1],span=b-a;if(x>=a&&x<=b){const t=(x-a)/span;return YB+4+(ht-20-YB)*(4*(t-.5)**2);}const e=x<a?a-x:x-b;return Math.max(YB+3,ht-16-e*.62);};
  const pts=[],cols=[],lc=new THREE.Color(1,.82,.5);for(const s of[-1,1])for(let x=xa2;x<xb2;x+=6){pts.push(x,cab(x),ZB+s*12);cols.push(lc.r*1.8,lc.g*1.8,lc.b*1.8);}
  for(let x=xa2;x<xb2;x+=10){pts.push(x,YB+2,ZB-13,x,YB+2,ZB+13);cols.push(1.6,1.6,1.8,1.6,1.6,1.8);}
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));bg.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  if(night)g.add(new THREE.Points(bg,new THREE.PointsMaterial({size:2.2,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})));
  const cl=[];for(const s of[-1,1]){let px=xa2,py=cab(xa2);for(let x=xa2+8;x<=xb2;x+=8){const y=cab(x),len=Math.hypot(x-px,y-py);const cg=new THREE.CylinderGeometry(.5,.5,len,5);cg.rotateZ(Math.atan2(y-py,x-px)-Math.PI/2);cl.push([cg,M4((x+px)/2,(y+py)/2,ZB+s*12)]);px=x;py=y;}}
  g.add(new THREE.Mesh(merge(cl),new THREE.MeshStandardMaterial({color:0x8a9098,roughness:.5,metalness:.6})));
  if(night){const tops=T.flatMap(t=>[[new THREE.SphereGeometry(1.4,8,6),M4(t,ht+.5,ZB-12)],[new THREE.SphereGeometry(1.4,8,6),M4(t,ht+.5,ZB+12)]]);g.add(new THREE.Mesh(merge(tops),out.blink||new THREE.MeshBasicMaterial({color:new THREE.Color(6,.25,.2)})));}}
 city(g,170,-1250,2600,700,-1.4,q,rr,time);ridges(g,2300,time,.55,-20,160,rr);
 // ---- container yard + crane past the east end of the course
 {const cont=new THREE.BoxGeometry(12.2,2.6,2.44);cont.translate(0,1.3,0);const items=[],CL=[0x8a2a1c,0x1f4f8a,0x2d6a3a,0x9a9a96,0xc05a14,0x1a3a5a];
  for(let x=420;x<560;x+=14)for(let z=QZ+12;z<QZ+80;z+=3)if(rr()<.8){const w=distWall(x,z);if(w.d<4)continue;const n=1+(rr()*3|0);for(let s=0;s<n;s++)items.push([x,s*2.62,z,CL[rr()*CL.length|0]]);}
  const cm=new THREE.MeshStandardMaterial({roughness:.7,metalness:.35,map:noiseTex('#b8b8b8','#8a8a8a',6,128)});const im=new THREE.InstancedMesh(cont,cm,items.length||1);items.forEach((it,i)=>{im.setMatrixAt(i,M4(it[0],it[1],it[2]));im.setColorAt(i,col.set(it[3]));});im.count=items.length;g.add(im);
  const red=new THREE.MeshStandardMaterial({color:0xb02a1a,roughness:.55,metalness:.5}),pp=[];const X=600,Z=QZ+6;for(const dx of[-9,9])for(const dz of[-4,-18])pp.push([new THREE.BoxGeometry(1.2,38,1.2),M4(X+dx,19,Z+dz+12)]);pp.push([new THREE.BoxGeometry(1.4,2.2,80),M4(X-6,39,Z-10)],[new THREE.BoxGeometry(1.4,2.2,80),M4(X+6,39,Z-10)],[new THREE.BoxGeometry(14,5,8),M4(X,35,Z)]);
  g.add(new THREE.Mesh(merge(pp),red));}
 // ---- spectators on the pavements at the two tightest corners
 if(q>=1){const pins=[];for(let i=0;i<B.n;i++){const c=Math.abs(B.curv[i]);if(c>.026&&(!pins.length||pins.every(p=>Math.min(Math.abs(p-i),B.n-Math.abs(p-i))>60)))pins.push(i);}
  const ppl=[];for(const i of pins.slice(0,3))for(let k=-12;k<=12;k++){const kk=(i+k+B.n)%B.n,side=-Math.sign(B.curv[i]);for(let r2=0;r2<2;r2++){if(rr()<.4)continue;const lat=side*(B.wl[kk]+1.7+r2*.8+rr()*.4),x=B.x[kk]+B.nx[kk]*lat,z=B.z[kk]+B.nz[kk]*lat;if(distWall(x,z).d<1.2)continue;ppl.push([x,0,z,Math.atan2(-B.nx[kk]*side,-B.nz[kk]*side)]);}}
  out.crowd=crowd(g,ppl,rr);if(out.crowd)out.hideRefl.push(out.crowd.bm,out.crowd.hm);}
 // per-frame: expressway traffic and billboard slides
 let adT=0,adI=0;out.tick=(dt)=>{moveTraffic(dt);adT+=dt;if(adT>3.2){adT=0;adI=(adI+1)%4;for(const t of screens)t.offset.y=adI*.25;}};}
