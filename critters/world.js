// HARBOR PALS — the harbour town of Brightwater and its three routes: a height function shared by walking and the terrain
// mesh, cobbled streets, cottages, the Pal Centre, the Harbour Mart, piers with moored boats, the striped lighthouse and its
// gym plaza, dunes, a meadow with a pond, cliff tops, trees, rocks and flowers; the sea (waves, depth tint and shore foam
// read from a baked height map), the sky dome with stars, and the day-night cycle (sun, lamps, windows, lighthouse beam).
import * as THREE from '../vendor/three.module.min.js';
import {untile} from '../js/kit3d/untile.js';
import {mulberry,cv,texCobble,texFlag,texPlank,texRoof,texSand,texPlaster,texWaterN,Kit,mergeColored} from './tex.js';
const V=THREE.Vector3,C=c=>new THREE.Color(c),cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);},lerp=(a,b,t)=>a+(b-a)*t;

/* ================= layout ================= */
export const BOUNDS={x0:-94,x1:90,z0:-94,z1:58};
export const TOWN={x0:-32,x1:32,z0:-30,z1:18,h:1.2};
export const SPOTS={spawn:new V(0,1.2,6),centre:new V(-12,1.2,-11.2),shop:new V(12,1.2,-11.2),gym:new V(66,0,24),lighthouse:new V(72,0,34),
 westGate:new V(-34,0,0),northGate:new V(0,0,-32),eastGate:new V(34,0,-4)};
// value noise
function hash(x,z){const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);}
function vnoise(x,z){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,ux=fx*fx*(3-2*fx),uz=fz*fz*(3-2*fz);
 return lerp(lerp(hash(ix,iz),hash(ix+1,iz),ux),lerp(hash(ix,iz+1),hash(ix+1,iz+1),ux),uz);}
const fbm=(x,z)=>vnoise(x,z)*.55+vnoise(x*2.1+5,z*2.1+9)*.3+vnoise(x*4.3+1,z*4.3+3)*.15;
// dirt paths (polylines) from the town gates out along the routes
export const PATHS=[
 [[-30,0],[-44,1],[-56,-3],[-70,2],[-84,-2],[-96,0]],
 [[0,-28],[2,-40],[-3,-52],[4,-66],[0,-80],[2,-96]],
 [[30,-4],[42,-6],[52,-1],[58,8],[63,18],[66,24],[71,29]]];
function segD(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=cl(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(px-a[0]-dx*t,pz-a[1]-dz*t);}
export function pathDist(x,z){let d=1e9;for(const P of PATHS)for(let i=0;i<P.length-1;i++)d=Math.min(d,segD(x,z,P[i],P[i+1]));return d;}
// the sea edge: z beyond coast(x) is water
function coast(x){const west=15+3*Math.sin(x*.07)+2*Math.sin(x*.19),east=21+15*Math.exp(-Math.pow((x-71)/13,2))+3*Math.sin(x*.11);
 if(x<TOWN.x0)return lerp(TOWN.z1,west,sm(TOWN.x0,TOWN.x0-8,x));if(x>TOWN.x1)return lerp(TOWN.z1,east,sm(TOWN.x1,TOWN.x1+8,x));return TOWN.z1;}
const POND={x:-12,z:-64,r:7};
// terrain height (the mesh); the walk height adds piers and decks
export function terrainH(x,z){
 const inTown=x>TOWN.x0&&x<TOWN.x1&&z>TOWN.z0&&z<TOWN.z1+.01;
 const tw=Math.min(sm(TOWN.x0,TOWN.x0-10,x)+sm(TOWN.x1,TOWN.x1+10,x)+sm(TOWN.z0,TOWN.z0-10,z),1); // 0 in town, 1 away from it
 const west=sm(-30,-44,x),east=sm(32,44,x),north=sm(-30,-44,z);
 let h=TOWN.h;
 h+=tw*(west*(fbm(x*.06,z*.06)*2.2-.6)+north*(fbm(x*.045+7,z*.045)*2.6-.5)+east*(fbm(x*.05+3,z*.05+2)*1.6));
 h+=4.6*sm(34,66,x)*(1-sm(-40,-70,z)*.3)+1.2*sm(-34,-92,z);
 // outside the play area the land climbs into a ring of hills
 const out=Math.max(BOUNDS.x0-x,x-BOUNDS.x1,BOUNDS.z0-z,0);h+=out*out*.05+out*.3;
 // paths are flattened a little
 const pd=pathDist(x,z);if(!inTown&&pd<4)h=lerp(h,h*.92+.08*TOWN.h,sm(4,1,pd));
 // pond
 const dp=Math.hypot(x-POND.x,z-POND.z);if(dp<POND.r+4)h=lerp(-1.1,h,sm(POND.r-2.5,POND.r+3,dp));
 // the sea
 const d=coast(x)-z;
 if(x>TOWN.x0-2&&x<TOWN.x1+2&&!inTown&&z>=TOWN.z1)h=-3;               // the quay drops into the harbour
 else if(x<=TOWN.x0-2){h=lerp(-2.6,h,sm(-9,7,d));}                    // beach
 else if(x>=TOWN.x1+2){h=lerp(-3.4,h,sm(-1.8,1.4,d));}                // cliffs
 if(inTown)h=TOWN.h;
 return h;}
// walkable decks over the water (piers, the gym jetty)
export const DECKS=[{x0:-16,x1:-13,z0:17.5,z1:36,h:1.05},{x0:9,x1:12,z0:17.5,z1:31,h:1.05},{x0:-19,x1:-10,z0:33,z1:36,h:1.05}];
export function walkH(x,z){for(const d of DECKS)if(x>=d.x0&&x<=d.x1&&z>=d.z0&&z<=d.z1)return d.h;return terrainH(x,z);}
// colliders: boxes {x0,x1,z0,z1} and circles {x,z,r}
const BOX=[],CIR=[];
export function blocked(x,z,r=.35){if(x<BOUNDS.x0||x>BOUNDS.x1||z<BOUNDS.z0||z>BOUNDS.z1)return true;
 for(const b of BOX)if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r)return true;
 for(const c of CIR){const dx=x-c.x,dz=z-c.z,R=c.r+r;if(dx*dx+dz*dz<R*R)return true;}
 const h=walkH(x,z);if(h<.35)return true;
 return false;}
export function slopeOK(x0,z0,x1,z1){return Math.abs(walkH(x1,z1)-walkH(x0,z0))<.6;}
// tall grass patches: route, centre, radii, angle
export const PATCHES=[
 {route:'dunes',x:-47,z:9,rx:7,rz:4.5,a:.3},{route:'dunes',x:-64,z:-9,rx:8,rz:5.5,a:-.2},{route:'dunes',x:-80,z:9,rx:6.5,rz:5,a:.5},
 {route:'meadow',x:-13,z:-43,rx:7,rz:5,a:.2},{route:'meadow',x:14,z:-50,rx:8,rz:5.5,a:-.4},{route:'meadow',x:-24,z:-76,rx:7,rz:5.5,a:.1},{route:'meadow',x:17,z:-79,rx:7.5,rz:5,a:.6},
 {route:'cliffs',x:44,z:-19,rx:6.5,rz:4.5,a:.2},{route:'cliffs',x:52,z:9,rx:5.5,rz:4,a:-.6},{route:'cliffs',x:78,z:-9,rx:7,rz:5,a:.3}];
export function inPatch(x,z){for(const p of PATCHES){const c=Math.cos(-p.a),s=Math.sin(-p.a),dx=x-p.x,dz=z-p.z,u=(dx*c-dz*s)/p.rx,v=(dx*s+dz*c)/p.rz,d=u*u+v*v;if(d<1)return{p,d};}return null;}
export function routeAt(x,z){if(x>TOWN.x0&&x<TOWN.x1&&z>TOWN.z0&&z<TOWN.z1)return'town';if(x>32)return'cliffs';if(z<-30)return'meadow';if(x<-32)return'dunes';return'town';}
export const ROUTE_NAMES={town:'BRIGHTWATER HARBOUR',dunes:'DUNE PATH',meadow:'MEADOW LANE',cliffs:'CLIFF WALK'};

/* ================= textures ================= */
function texDetail(){return cv(256,(x,n)=>{const r=mulberry(31);x.fillStyle='#808080';x.fillRect(0,0,n,n);for(let i=0;i<9000;i++){const v=r();x.fillStyle=v<.5?`rgba(40,40,40,${r()*.25})`:`rgba(230,230,230,${r()*.22})`;const s=1+r()*2.5;x.fillRect(r()*n,r()*n,s,s*(.4+r()*2));}
 for(let i=0;i<60;i++){x.strokeStyle=`rgba(60,60,60,${r()*.2})`;x.lineWidth=1;x.beginPath();const a=r()*n,b=r()*n;x.moveTo(a,b);x.lineTo(a+r()*8-4,b-4-r()*8);x.stroke();}});}
function signTex(text,bg,fg,w=512,h=128,font='Anton'){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);
 x.strokeStyle=fg;x.lineWidth=6;x.strokeRect(8,8,w-16,h-16);x.fillStyle=fg;x.font=`${h*.5}px ${font}, Impact, sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,h*.54);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function stripeTex(a,b){return cv(64,(x,n)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?a:b;x.fillRect(i*8,0,8,n);}});}
export function dotTex(){return cv(64,(x,n)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,n,n);});}

/* ================= sky ================= */
function makeSky(scene){const U={uTop:{value:C(0x3a78c8)},uHor:{value:C(0xbfd8ee)},uSun:{value:new V(0,1,0)},uSunC:{value:C(0xfff0d0)},uStars:{value:0},uTime:{value:0}};
 const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`uniform vec3 uTop,uHor,uSun,uSunC;uniform float uStars,uTime;varying vec3 vD;
  float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
  void main(){float y=max(vD.y,0.);vec3 c=mix(uHor,uTop,pow(y,.55));c=mix(c,uHor*.85,smoothstep(.0,-.2,vD.y));
   float s=max(dot(vD,normalize(uSun)),0.);c+=uSunC*(pow(s,600.)*4.+pow(s,12.)*.35+pow(s,3.)*.12);
   if(uStars>0.){vec3 q=floor(vD*220.);float st=step(.9965,h3(q))*smoothstep(.02,.3,vD.y);c+=vec3(st)*uStars*(.6+.4*sin(uTime*3.+h3(q+1.)*30.));}
   gl_FragColor=vec4(c,1.);}`});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(800,32,16),m);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);return{sky,U};}

/* ================= sea ================= */
function makeSea(scene,hTex){const N=texWaterN();N.wrapS=N.wrapT=THREE.RepeatWrapping;
 const U={uTime:{value:0},uN:{value:N},uH:{value:hTex},uB:{value:new THREE.Vector4(-170,-170,340,340)},uSun:{value:new V(0,1,0)},uSunC:{value:C(0xffffff)},uSky:{value:C(0x8ab8e0)},
  uDeep:{value:C(0x0d4a6a)},uShal:{value:C(0x2fb8b0)},uFoam:{value:C(0xffffff)},uDark:{value:0}};
 const m=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,U]),transparent:true,fog:true,depthWrite:true,
  vertexShader:`uniform float uTime;varying vec3 vW;varying float vWave;
  #include <fog_pars_vertex>
  void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;float w=sin(p.x*.35+uTime*1.3)*.07+sin(p.z*.27-uTime*1.05)*.08+sin((p.x+p.z)*.6+uTime*2.)*.03;p.y+=w;vWave=w;vW=p;
   vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
  }`,
  fragmentShader:`uniform float uTime,uDark;uniform sampler2D uN,uH;uniform vec4 uB;uniform vec3 uSun,uSunC,uSky,uDeep,uShal,uFoam;varying vec3 vW;varying float vWave;
  #include <fog_pars_fragment>
  float n2(vec2 p){return texture2D(uN,p).b;}
  void main(){vec2 uv=(vW.xz-uB.xy)/uB.zw;float ground=texture2D(uH,uv).r*20.-10.;float depth=max(0.,-ground+vWave);
   vec3 n1=texture2D(uN,vW.xz*.045+vec2(uTime*.012,uTime*.008)).xyz*2.-1.,n2v=texture2D(uN,vW.xz*.11-vec2(uTime*.02,-uTime*.015)).xyz*2.-1.;
   vec3 nr=normalize(vec3(n1.x+n2v.x,5.,n1.y+n2v.y));vec3 vd=normalize(cameraPosition-vW);
   float fr=.04+.96*pow(1.-max(dot(nr,vd),0.),5.);
   vec3 base=mix(uShal,uDeep,smoothstep(.2,4.5,depth));
   vec3 c=mix(base,uSky,fr*.7);
   vec3 hv=normalize(normalize(uSun)+vd);c+=uSunC*pow(max(dot(nr,hv),0.),220.)*2.2*(1.-uDark*.7);
   // shore foam: bands that run up toward the shore plus a broken lace
   float sh=1.-smoothstep(.0,1.3,depth);float band=sin(depth*9.-uTime*2.2+n1.x*3.)*.5+.5;
   float lace=smoothstep(.55,.8,texture2D(uN,vW.xz*.3+uTime*.02).r*.6+n1.y*.4+.3);
   float foam=sh*(smoothstep(.45,.9,band)*.8+.4)*(.55+lace*.6)+smoothstep(.6,1.,sh)*.6;
   foam+=smoothstep(.09,.15,vWave)*.25;
   c=mix(c,uFoam,clamp(foam,0.,1.)*.85);
   float a=mix(.72,.96,smoothstep(.0,2.5,depth));a=max(a,foam);
   gl_FragColor=vec4(c,a);
   #include <fog_fragment>
  }`});
 const g=new THREE.PlaneGeometry(700,700,180,180);g.rotateX(-Math.PI/2);const sea=new THREE.Mesh(g,m);sea.position.set(0,0,0);sea.renderOrder=1;scene.add(sea);return{sea,U:m.uniforms};}

/* ================= the world ================= */
export function buildWorld(scene,R,Q=2){
 const FL=texFlag(),CB=texCobble(),PL=texPlank(),RF=texRoof(),SD=texSand(),PS=texPlaster(),DT=texDetail();DT.colorSpace=THREE.NoColorSpace;
 const std=o=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,...o});
 const M={flag:std({map:FL.map,bumpMap:FL.bump,bumpScale:1.6,roughnessMap:FL.rough,roughness:.95}),stone:std({map:CB.map,bumpMap:CB.bump,bumpScale:2.2,roughnessMap:CB.rough,roughness:.95}),
  wood:std({map:PL.map,bumpMap:PL.bump,bumpScale:1.4,roughnessMap:PL.rough,roughness:.9}),roof:std({map:RF,bumpMap:RF,bumpScale:1.5,roughness:.7}),
  sand:std({map:SD,roughness:.95}),plaster:std({map:PS,roughness:.9}),paint:std({roughness:.55}),metal:std({roughness:.4,metalness:.6}),
  rock:std({roughness:.9,flatShading:true}),leaf:std({roughness:.8,flatShading:true}),
  win:new THREE.MeshStandardMaterial({vertexColors:true,color:0x8aa4b8,roughness:.12,metalness:.3,emissive:0xffb050,emissiveIntensity:0}),
  glow:new THREE.MeshBasicMaterial({vertexColors:true}),
  terrain:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,map:DT})};
 for(const k of['flag','stone','wood'])untile(M[k],{freq:.31,drift:.12});
 const K=new Kit();const W={M,lamps:[],boats:[],anim:[],H:terrainH,walkH,blocked,PATCHES,signs:[]};

 /* ---- terrain mesh + baked height map for the sea ---- */
 const TW=340,TD=340,SEG=Q===0?150:Q===1?200:240;const tg=new THREE.PlaneGeometry(TW,TD,SEG,SEG);tg.rotateX(-Math.PI/2);
 const tp=tg.attributes.position,tc=new Float32Array(tp.count*3),tuv=tg.attributes.uv;
 for(let i=0;i<tp.count;i++){const x=tp.getX(i),z=tp.getZ(i);let h=terrainH(x,z);const inTown=x>TOWN.x0+.5&&x<TOWN.x1-.5&&z>TOWN.z0+.5&&z<TOWN.z1-.5;tp.setY(i,inTown?h-.25:h);tuv.setXY(i,x/3,z/3);}
 tg.computeVertexNormals();const tn=tg.attributes.normal;
 const cGrass=C(0x6fa04a),cGrass2=C(0x8db456),cDry=C(0xb8b070),cSand=C(0xe6cf98),cWet=C(0xb09a70),cDirt=C(0xa88a62),cRock=C(0x8a8478),cDeep=C(0x6a7a6a),tmp=new THREE.Color();
 for(let i=0;i<tp.count;i++){const x=tp.getX(i),z=tp.getZ(i),h=tp.getY(i),ny=tn.getY(i),n=fbm(x*.12,z*.12);
  tmp.copy(cGrass).lerp(cGrass2,n);
  const west=sm(-30,-50,x);tmp.lerp(cDry,west*.55*(.6+n*.6));
  const d=coast(x)-z;const beach=x<TOWN.x0?sm(9,2,d):x>TOWN.x1?sm(3,.5,d)*.6:0;tmp.lerp(cSand,cl(beach+west*sm(.35,.75,fbm(x*.08+3,z*.08))*.8,0,1));
  if(h<.55)tmp.lerp(cWet,sm(.55,-.2,h));if(h<-.4)tmp.lerp(cDeep,sm(-.4,-2,h));
  const pd=pathDist(x,z);if(pd<2.6&&h>.3)tmp.lerp(cDirt,sm(2.6,1.2,pd)*.9);
  tmp.lerp(cRock,sm(.86,.62,ny));
  const ao=.86+.14*n;tc[i*3]=tmp.r*ao;tc[i*3+1]=tmp.g*ao;tc[i*3+2]=tmp.b*ao;}
 tg.setAttribute('color',new THREE.BufferAttribute(tc,3));
 const terrain=new THREE.Mesh(tg,M.terrain);terrain.receiveShadow=true;scene.add(terrain);W.terrain=terrain;
 const HN=256,hd=new Uint8Array(HN*HN*4);for(let j=0;j<HN;j++)for(let i=0;i<HN;i++){const x=-170+(i+.5)/HN*340,z=-170+(j+.5)/HN*340;let h=walkH(x,z);
  // the quay wall and pier piles count as shore for the foam
  const v=cl(Math.round((h+10)/20*255),0,255),k=(j*HN+i)*4;hd[k]=v;hd[k+1]=v;hd[k+2]=v;hd[k+3]=255;}
 const hTex=new THREE.DataTexture(hd,HN,HN,THREE.RGBAFormat);hTex.magFilter=hTex.minFilter=THREE.LinearFilter;hTex.flipY=false;hTex.needsUpdate=true;
 const SEA=makeSea(scene,hTex);W.sea=SEA;const SKY=makeSky(scene);W.sky=SKY;

 /* ---- town ground: cobbled streets, flagstone square and quay ---- */
 {const g=new THREE.PlaneGeometry(TOWN.x1-TOWN.x0,TOWN.z1-TOWN.z0,8,8);g.rotateX(-Math.PI/2);g.translate((TOWN.x0+TOWN.x1)/2,TOWN.h+.005,(TOWN.z0+TOWN.z1)/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(TOWN.x1-TOWN.x0)/3.2,uv.getY(i)*(TOWN.z1-TOWN.z0)/3.2);K.add('stone',g,'#d8ccbc');
  const sq=new THREE.CircleGeometry(9,40);sq.rotateX(-Math.PI/2);sq.translate(0,TOWN.h+.02,-4);const su=sq.attributes.uv;for(let i=0;i<su.count;i++)su.setXY(i,su.getX(i)*6,su.getY(i)*6);K.add('flag',sq,'#efe2cc');
  K.box('flag',TOWN.x0,TOWN.h-.3,12.4,TOWN.x1,TOWN.h+.03,TOWN.z1,'#e8dcc8',1.6);
  // sea wall, coping, bollards, ladders
  K.box('flag',TOWN.x0-1,-3.2,TOWN.z1-.1,TOWN.x1+1,TOWN.h-.02,TOWN.z1+.9,'#b9ab98',2);K.box('flag',TOWN.x0-1,TOWN.h-.02,TOWN.z1-.2,TOWN.x1+1,TOWN.h+.16,TOWN.z1+1,'#ddd2c0',1.2);
  for(let x=-29;x<=29;x+=5.8){if(Math.abs(x+14.5)<3||Math.abs(x-10.5)<3)continue;K.cyl('metal',x,TOWN.h+.45,TOWN.z1+.35,.16,.2,.6,'#2a2e34',10);K.sph('metal',x,TOWN.h+.78,TOWN.z1+.35,.2,.12,.2,'#2a2e34',1);CIR.push({x,z:TOWN.z1+.35,r:.25});}
  for(const x of[-22,4,24]){for(let y=-1.5;y<1;y+=.35)K.box('metal',x-.3,y,TOWN.z1+.9,x+.3,y+.05,TOWN.z1+1,'#3a3a40');K.box('metal',x-.32,-2,TOWN.z1+.92,x-.27,1.3,TOWN.z1+1,'#3a3a40');K.box('metal',x+.27,-2,TOWN.z1+.92,x+.32,1.3,TOWN.z1+1,'#3a3a40');}
  // fountain on the square
  K.cyl('flag',0,TOWN.h+.3,-4,2.6,2.8,.6,'#d8ccb8',28);K.cyl('stone',0,TOWN.h+.62,-4,2.3,2.3,.05,'#4a7a8a',28);K.cyl('flag',0,TOWN.h+1.1,-4,.35,.5,1.4,'#e0d4c0',12);K.cyl('flag',0,TOWN.h+1.85,-4,1,.6,.25,'#e0d4c0',16);
  CIR.push({x:0,z:-4,r:2.8});
  const wg=new THREE.CircleGeometry(2.3,28);wg.rotateX(-Math.PI/2);const wm=new THREE.Mesh(wg,new THREE.MeshStandardMaterial({color:0x3a8aa8,roughness:.05,metalness:.2,transparent:true,opacity:.85}));wm.position.set(0,TOWN.h+.6,-4);scene.add(wm);W.fountain=wm;}

 /* ---- buildings ---- */
 const WALLS=['#f4e6cf','#e8d4c8','#d8e4e0','#f0dcb0','#e4ccd8','#dfe7f0','#f6efe0','#e6d0b4'],ROOFS=['#b85a40','#4a6a8a','#7a4a3a','#3a6a5a','#a8443a','#5a5a6a'];
 const rnd=mulberry(77);
 function windows(cx,cz,w,d,y0,h,ry,rows,lit=true){const c=Math.cos(ry),s=Math.sin(ry);const put=(lx,lz,face)=>{const x=cx+lx*c+lz*s,z=cz-lx*s+lz*c;
   K.boxR(lit&&rnd()<.75?'win':'paint',x,0,z,.9,1.1,.08,ry+face,lit?'#ffffff':'#334050');
   W.winPos=W.winPos||[];};
  for(let r=0;r<rows;r++){const y=y0+1.4+r*1.9;for(let i=-1;i<=1;i+=2){const lx=i*w*.27;
   const fx=cx+(lx)*c+(d/2+.04)*s,fz=cz-(lx)*s+(d/2+.04)*c;const g=new THREE.BoxGeometry(.9,1.1,.08);g.rotateY(ry);g.translate(fx,y,fz);K.add(rnd()<.8?'win':'paint',g,rnd()<.8?'#ffffff':'#3a4858');
   const sh=new THREE.BoxGeometry(.28,1.15,.06);for(const sd of[-1,1]){const q=sh.clone();q.translate(sd*.62,0,0);q.rotateY(ry);q.translate(fx,y,fz);K.add('paint',q,ROOFS[(r+i+5)%ROOFS.length]);}
   const bx=new THREE.BoxGeometry(1.05,.22,.3);bx.translate(0,-.68,.12);bx.rotateY(ry);bx.translate(fx,y,fz);K.add('paint',bx,'#7a5a3a');
   for(let k=0;k<3;k++){const fl=new THREE.IcosahedronGeometry(.13,0);fl.translate(-.3+k*.3,-.5,.18);fl.rotateY(ry);fl.translate(fx,y,fz);K.add('leaf',fl,['#e84a6a','#f0c040','#ff8ac0','#ffffff'][(k+r)%4]);}
   const bk=new THREE.BoxGeometry(.9,1.1,.08);bk.rotateY(ry);bk.translate(cx-(lx)*c-(d/2+.04)*s,y,cz+(lx)*s-(d/2+.04)*c);K.add(rnd()<.5?'win':'paint',bk,'#3a4858');}}}
 function house(cx,cz,w,d,h,ry,wall,roof,o={}){const y0=TOWN.h,c=Math.cos(ry),s=Math.sin(ry);
  K.boxR('plaster',cx,y0+h/2,cz,w,h,d,ry,wall,2.5);K.boxR('stone',cx,y0+.3,cz,w+.12,.6,d+.12,ry,'#9a8f84',1.5);
  K.gable('roof',cx,y0+h,cz,w,d,o.roofH??2.2,roof,ry,.4);K.gableEnd('plaster',cx,y0+h,cz,w,d,o.roofH??2.2,wall,ry);
  // door on the front (+z local)
  const fx=cx+(d/2+.06)*s,fz=cz+(d/2+.06)*c;K.boxR('wood',fx,y0+1.1,fz,1.2,2.2,.12,ry,o.door||'#6a3a2a',1);K.boxR('paint',fx,y0+2.35,fz,1.5,.25,.3,ry,'#ffffff');
  K.boxR('flag',cx+(d/2+.5)*s,y0+.08,cz+(d/2+.5)*c,1.8,.16,.9,ry,'#cfc2b0',1);
  windows(cx,cz,w,d,y0,h,ry,Math.max(1,Math.round((h-1)/2.2)),true);
  // chimney
  const chx=cx+w*.3*c,chz=cz-w*.3*s;K.boxR('stone',chx,y0+h+1.6,chz,.7,2,.7,ry,'#8a6a5a',1);W.chimneys=W.chimneys||[];W.chimneys.push(new V(chx,y0+h+2.7,chz));
  const hw=(Math.abs(c)>.5?w:d)/2+.1,hd=(Math.abs(c)>.5?d:w)/2+.1;BOX.push({x0:cx-hw,x1:cx+hw,z0:cz-hd,z1:cz+hd});}
 // north-west and north-east blocks, south blocks by the quay, and the side streets
 const HS=[[-26,-24,8,6,5.2,0],[-27,-12,7,6,4.4,Math.PI/2],[-26,5,8,6,4.6,0],[-14,6,7,6,5.6,0],[-3.5,-24,6,6,6.4,0],[14,6,7,6,4.8,0],[26,5,8,6,5.4,0],[26,-12,7,6,6,-Math.PI/2],[25,-24,8,6,4.6,0],[5,-24,6,6,5.2,0],[-20,-24.5,4.5,5,4.2,0]];
 HS.forEach(([x,z,w,d,h,ry],i)=>house(x,z,w,d,h,ry,WALLS[i%WALLS.length],ROOFS[i%ROOFS.length]));
 // the Pal Centre (heals the team, the box) and the Harbour Mart (shop)
 function shopFront(cx,cz,w,d,h,wall,roof,text,bg,fg,awning){house(cx,cz,w,d,h,0,wall,roof,{door:'#2a6a7a',roofH:2});
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(w*.7,w*.7/4),new THREE.MeshStandardMaterial({map:signTex(text,bg,fg),emissive:0xffffff,emissiveMap:null,emissiveIntensity:0,roughness:.6}));
  sg.position.set(cx,TOWN.h+h-.75,cz+d/2+.09);scene.add(sg);W.signs.push(sg);
  if(awning){const t=stripeTex(awning[0],awning[1]);t.wrapS=THREE.RepeatWrapping;t.repeat.set(3,1);const ag=new THREE.Mesh(new THREE.BoxGeometry(w*.9,.08,1.6),new THREE.MeshStandardMaterial({map:t,roughness:.8}));ag.position.set(cx,TOWN.h+2.75,cz+d/2+.8);ag.rotation.x=.25;ag.castShadow=true;scene.add(ag);}}
 shopFront(-12,-15,11,7,5.6,'#f8f4ee','#2a8a8a','PAL CENTRE','#2aa6a0','#ffffff',null);
 shopFront(12,-15,10,7,5,'#f4e8d4','#b84a3a','HARBOUR MART','#f4e0b0','#9a2a20',['#d84a3a','#fff4e0']);
 // the Pal Centre's shell emblem above the door
 {const e=new THREE.Mesh(new THREE.CircleGeometry(.75,32),new THREE.MeshStandardMaterial({map:cv(128,(x,n)=>{x.fillStyle='#2aa6a0';x.beginPath();x.arc(64,64,62,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(64,100);x.bezierCurveTo(20,70,24,26,64,44);x.bezierCurveTo(104,26,108,70,64,100);x.fill();}),emissive:0x40ffe0,emissiveIntensity:.3}));
  e.position.set(-12,TOWN.h+3,-11.4);scene.add(e);W.emblem=e;}
 // street furniture: lamps, benches, crates, barrels, nets, flower tubs
 const LAMPS=[[-6,-9],[6,-9],[-18,-1],[18,-1],[-6,1],[6,1],[-28,13],[-14,13],[0,13],[14,13],[28,13],[-30,-6],[30,-6],[-4,-28],[4,-28]];
 for(const[x,z]of LAMPS){K.cyl('metal',x,TOWN.h+1.7,z,.07,.11,3.4,'#2a2e34',8);K.box('metal',x-.25,TOWN.h+3.35,z-.25,x+.25,TOWN.h+3.4,z+.25,'#2a2e34');K.sph('glow',x,TOWN.h+3.2,z,.2,.26,.2,'#ffe2a0',1);
  W.lamps.push(new V(x,TOWN.h+3.1,z));CIR.push({x,z,r:.2});}
 for(const[x,z,ry]of[[-4,-9,0],[4,-9,0],[-8,12,0],[8,12,0],[-22,12,0]]){K.boxR('wood',x,TOWN.h+.45,z,1.8,.08,.5,ry,'#8a5a3a',1);K.boxR('wood',x,TOWN.h+.75,z-.22,1.8,.5,.06,ry,'#8a5a3a',1);K.boxR('metal',x-.8,TOWN.h+.22,z,.06,.44,.5,ry,'#2a2a2a');K.boxR('metal',x+.8,TOWN.h+.22,z,.06,.44,.5,ry,'#2a2a2a');}
 for(const[x,z,k]of[[-29,15,0],[-27.6,15.3,1],[-28.4,14,2],[19,15.5,0],[20.3,15.4,1],[29,15,0]]){if(k===1)K.cyl('wood',x,TOWN.h+.5,z,.42,.38,1,'#7a5030',12);else K.boxR('wood',x,TOWN.h+.45,z,.9,.9,.9,k*.4,'#b08850',1);CIR.push({x,z,r:.55});}
 /* ---- piers, boats ---- */
 for(const D of DECKS){const g=new THREE.BoxGeometry(D.x1-D.x0,.2,D.z1-D.z0);g.translate((D.x0+D.x1)/2,D.h-.1,(D.z0+D.z1)/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(D.x1-D.x0)/2.5,uv.getY(i)*(D.z1-D.z0)/2.5);K.add('wood',g,'#c09a70');
  for(let z=D.z0+1;z<D.z1;z+=2.6)for(const x of[D.x0+.15,D.x1-.15])K.cyl('wood',x,-1.2,z,.16,.18,4.4,'#5a4030',8);
  for(let z=D.z0+1.2;z<D.z1;z+=4)for(const x of[D.x0+.12,D.x1-.12])K.cyl('wood',x,D.h+.35,z,.1,.1,.7,'#5a4030',6);}
 function boatGeo(L,Wd,hull,deck,cabin){const grp=new THREE.Group();const g=new THREE.BoxGeometry(L,1.1,Wd,16,3,6);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const u=x/(L/2);const bow=u>0?1-Math.pow(u,2)*.92:1-Math.pow(-u,3)*.2;z*=bow;if(y<0)z*=.5+.5*(1+y/.55)*.4;y+=u>0?Math.pow(u,2)*.35:0;p.setXYZ(i,x,y,z);}
  g.computeVertexNormals();const hm=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:hull,roughness:.55}));hm.castShadow=true;grp.add(hm);
  const stripe=new THREE.Mesh(g.clone().scale(1.005,.12,1.01).translate(0,.38,0),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5}));grp.add(stripe);
  const dk=new THREE.Mesh(new THREE.BoxGeometry(L*.86,.06,Wd*.8),new THREE.MeshStandardMaterial({color:deck,map:PL.map,roughness:.8}));dk.position.y=.5;grp.add(dk);
  if(cabin){const cb=new THREE.Mesh(new THREE.BoxGeometry(L*.28,.9,Wd*.6),new THREE.MeshStandardMaterial({color:cabin,roughness:.6}));cb.position.set(-L*.12,.98,0);cb.castShadow=true;grp.add(cb);
   const rf=new THREE.Mesh(new THREE.BoxGeometry(L*.32,.08,Wd*.68),new THREE.MeshStandardMaterial({color:0x334050}));rf.position.set(-L*.12,1.47,0);grp.add(rf);
   const wn=new THREE.Mesh(new THREE.BoxGeometry(L*.29,.3,Wd*.62),M.win);wn.position.set(-L*.12,1.12,0);grp.add(wn);}
  else{const ms=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,L*.9,6),new THREE.MeshStandardMaterial({color:0x8a6a4a}));ms.position.set(L*.08,.5+L*.45,0);grp.add(ms);
   const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(0,L*.8);sh.lineTo(-L*.42,.1);sh.lineTo(0,0);const sg=new THREE.ShapeGeometry(sh);const sl=new THREE.Mesh(sg,new THREE.MeshStandardMaterial({color:0xfff6e8,side:THREE.DoubleSide,roughness:.9}));sl.position.set(L*.06,.75,0);sl.castShadow=true;grp.add(sl);}
  return grp;}
 const BOATS=[[-18.6,24,6,2.4,0xd84a3a,0xc8a878,0xffffff,Math.PI/2],[-18.4,31,5,2,0x2a6aa8,0xc8a878,0,Math.PI/2],[-10.4,27,5.5,2.2,0x3a8a5a,0xc8a878,0xf0e0c0,-Math.PI/2],[14.6,24,7,2.6,0xf0c040,0xc8a878,0xffffff,-Math.PI/2],
  [6.4,26,4.6,1.9,0xffffff,0xb89870,0,Math.PI/2],[-2,27,8,2.8,0x2a3a5a,0xc8a878,0xe84a3a,.2],[22,30,5,2,0xd86a9a,0xc8a878,0,1.2],[-40,40,6,2.2,0xf4f4f4,0xc8a878,0,.4],[40,46,6,2.4,0x6a3a8a,0xc8a878,0,-.8]];
 for(const[x,z,L,Wd,h,d,c,ry]of BOATS){const b=boatGeo(L,Wd,h,d,c||null);b.position.set(x,0,z);b.rotation.y=ry;scene.add(b);W.boats.push({g:b,x,z,ry,ph:rnd()*6,sail:Math.hypot(x,z)>40});}
 /* ---- the lighthouse, the keeper's cottage and the gym plaza ---- */
 {const L=SPOTS.lighthouse,y0=terrainH(L.x,L.z)-.3;const prof=[];for(let i=0;i<=12;i++){const t=i/12;prof.push(new THREE.Vector2(2.6-t*1.1,t*15));}
  const lg=new THREE.LatheGeometry(prof,28);const lc=new Float32Array(lg.attributes.position.count*3);for(let i=0;i<lg.attributes.position.count;i++){const y=lg.attributes.position.getY(i);const red=Math.floor(y/2.5)%2===1;const c=red?C(0xd8402e):C(0xf8f4ee);lc[i*3]=c.r;lc[i*3+1]=c.g;lc[i*3+2]=c.b;}
  lg.setAttribute('color',new THREE.BufferAttribute(lc,3));const lm=new THREE.Mesh(lg,std({roughness:.55}));lm.position.set(L.x,y0,L.z);lm.castShadow=true;lm.receiveShadow=true;scene.add(lm);
  K.cyl('stone',L.x,y0+.5,L.z,3.4,3.6,1.2,'#9a9284',24);K.cyl('metal',L.x,y0+15.1,L.z,2.2,2.2,.25,'#2a2e34',24);
  const rail=new THREE.Mesh(new THREE.TorusGeometry(2.15,.05,6,32),M.metal);rail.rotation.x=Math.PI/2;rail.position.set(L.x,y0+15.9,L.z);scene.add(rail);
  const glass=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.15,1.6,16,1,true),new THREE.MeshStandardMaterial({color:0xfff8d0,emissive:0xffe9a0,emissiveIntensity:.4,transparent:true,opacity:.8,roughness:.1}));glass.position.set(L.x,y0+16.1,L.z);scene.add(glass);W.lantern=glass;
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1.3,20,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xc83a2a,roughness:.4,metalness:.3}));dome.position.set(L.x,y0+16.9,L.z);dome.castShadow=true;scene.add(dome);
  // two rotating beams (additive cones), shown from dusk to dawn
  const bt=cv(64,(x,n)=>{const g=x.createLinearGradient(0,0,0,n);g.addColorStop(0,'rgba(255,240,190,.9)');g.addColorStop(1,'rgba(255,240,190,0)');x.fillStyle=g;x.fillRect(0,0,n,n);});
  const bg=new THREE.ConeGeometry(4,46,20,1,true);bg.translate(0,-23,0);bg.rotateX(-Math.PI/2);
  const beam=new THREE.Group();beam.position.set(L.x,y0+16.1,L.z);for(const s of[1,-1]){const b=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({map:bt,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));b.rotation.y=s>0?0:Math.PI;beam.add(b);}
  scene.add(beam);W.beam=beam;const ll=new THREE.PointLight(0xffe2a0,0,40,1.6);ll.position.set(L.x,y0+16.1,L.z);scene.add(ll);W.lhLight=ll;
  CIR.push({x:L.x,z:L.z,r:3.6});
  // the keeper's cottage
  const cx=L.x+6,cz=L.z-6,ch=terrainH(cx,cz);K.boxR('plaster',cx,ch+1.8,cz,6,3.6,5,0,'#f2ece0',2.5);K.gable('roof',cx,ch+3.6,cz,6,5,1.8,'#3a5a7a',0,.35);K.gableEnd('plaster',cx,ch+3.6,cz,6,5,1.8,'#f2ece0',0);
  K.boxR('wood',cx,ch+1.1,cz+2.56,1.1,2.2,.1,0,'#2a4a6a',1);BOX.push({x0:cx-3.1,x1:cx+3.1,z0:cz-2.6,z1:cz+2.6});
  // the gym plaza: a ring of flagstones with a painted beacon circle
  const G=SPOTS.gym;G.y=terrainH(G.x,G.z);const pg=new THREE.CylinderGeometry(7.5,7.8,.6,40);pg.translate(G.x,G.y-.05,G.z);const pu=pg.attributes.uv;for(let i=0;i<pu.count;i++)pu.setXY(i,pu.getX(i)*5,pu.getY(i)*5);K.add('flag',pg,'#e6dccb');
  const ring=new THREE.Mesh(new THREE.RingGeometry(5.6,6.1,48),new THREE.MeshStandardMaterial({color:0xf0b030,roughness:.6,emissive:0x704000,emissiveIntensity:.2}));ring.rotation.x=-Math.PI/2;ring.position.set(G.x,G.y+.27,G.z);scene.add(ring);
  const ring2=new THREE.Mesh(new THREE.RingGeometry(.8,1.2,32),ring.material);ring2.rotation.x=-Math.PI/2;ring2.position.set(G.x,G.y+.27,G.z);scene.add(ring2);
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const x=G.x+Math.cos(a)*7.2,z=G.z+Math.sin(a)*7.2;K.cyl('flag',x,G.y+.7,z,.22,.28,1.4,'#d8ccb8',8);K.sph('glow',x,G.y+1.5,z,.18,.18,.18,'#ffe0a0',1);W.lamps.push(new V(x,G.y+1.5,z));}
  const gs=new THREE.Mesh(new THREE.PlaneGeometry(4,1),new THREE.MeshStandardMaterial({map:signTex('BEACON GYM','#203a5a','#f0c050'),roughness:.6,side:THREE.DoubleSide}));gs.position.set(G.x-5.5,G.y+2.3,G.z-6.5);gs.rotation.y=.6;scene.add(gs);
  K.cyl('wood',G.x-6.4,G.y+1,G.z-7.1,.08,.08,2.4,'#5a4030',6);K.cyl('wood',G.x-4.6,G.y+1,G.z-5.9,.08,.08,2.4,'#5a4030',6);}
 // route signs at the gates
 for(const[x,z,ry,t]of[[-33,-3.4,Math.PI/2,'← DUNE PATH'],[-3.6,-31,0,'↑ MEADOW LANE'],[33,-7.6,-Math.PI/2,'CLIFF WALK →']]){const h=terrainH(x,z);
  const s=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.65),new THREE.MeshStandardMaterial({map:signTex(t,'#5a3e28','#f4e6c8',512,128),roughness:.8,side:THREE.DoubleSide}));s.position.set(x,h+1.9,z);s.rotation.y=ry;scene.add(s);
  K.cyl('wood',x,h+.9,z,.07,.07,2,'#5a4030',6);}
 /* ---- trees, rocks, flowers (instanced) ---- */
 const rT=mulberry(5),trees=[],pines=[],rocks=[],flowers=[];
 const okSpot=(x,z,pad)=>{if(inPatch(x,z))return false;if(pathDist(x,z)<pad)return false;if(x>TOWN.x0-3&&x<TOWN.x1+3&&z>TOWN.z0-3&&z<TOWN.z1+3)return false;const h=terrainH(x,z);if(h<.8)return false;
  if(Math.hypot(x-SPOTS.gym.x,z-SPOTS.gym.z)<10||Math.hypot(x-SPOTS.lighthouse.x,z-SPOTS.lighthouse.z)<8||Math.hypot(x-78,z-28)<6)return false;return true;};
 for(let i=0;i<1400&&trees.length+pines.length<(Q===0?170:300);i++){const x=-130+rT()*250,z=-140+rT()*190;const out=x<BOUNDS.x0+6||x>BOUNDS.x1-6||z<BOUNDS.z0+6;const route=routeAt(x,z);
  const dens=out?1:route==='meadow'?.45:route==='cliffs'?.3:route==='dunes'?.12:0;if(rT()>dens||!okSpot(x,z,3.5))continue;
  const s=.8+rT()*.7;(route==='cliffs'||(out&&rT()<.5)||(route==='meadow'&&rT()<.25)?pines:trees).push([x,terrainH(x,z),z,s]);}
 for(let i=0;i<600&&rocks.length<(Q===0?60:110);i++){const x=-100+rT()*200,z=-100+rT()*160;const r=routeAt(x,z);if(r==='town'||!okSpot(x,z,2.5))continue;if(r==='meadow'&&rT()<.6)continue;rocks.push([x,terrainH(x,z),z,.4+rT()*(r==='cliffs'?1.6:.9)]);}
 for(let i=0;i<5000&&flowers.length<(Q===0?500:1400);i++){const x=-95+rT()*190,z=-95+rT()*80;const r=routeAt(x,z);if(r!=='meadow'&&!(r==='cliffs'&&rT()<.3))continue;if(!okSpot(x,z,1.6))continue;flowers.push([x,terrainH(x,z),z]);}
 const inst=(geo,mat,list,f)=>{const m=new THREE.InstancedMesh(geo,mat,list.length);const o=new THREE.Object3D(),c=new THREE.Color();list.forEach((t,i)=>{f(o,t,c,i);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c);});m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;};
 const leafM=new THREE.MeshStandardMaterial({roughness:.85,flatShading:true}),barkM=new THREE.MeshStandardMaterial({color:0x6a4a32,roughness:.9});
 const crown=new THREE.IcosahedronGeometry(1.5,1);{const p=crown.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+(hash(x*3,z*3+y)-.5)*.3;p.setXYZ(i,x*k,y*k*.85,z*k);}crown.computeVertexNormals();}
 const c2=crown.clone().scale(.7,.7,.7).translate(.7,.6,.3),c3=crown.clone().scale(.6,.6,.6).translate(-.6,.4,-.4);
 const crownG=mergeColored([[crown,C(0xffffff)],[c2,C(0xffffff)],[c3,C(0xffffff)]]);crownG.deleteAttribute('color');
 inst(new THREE.CylinderGeometry(.16,.26,2.4,6).translate(0,1.2,0),barkM,trees,(o,[x,y,z,s])=>{o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.set(0,0,0);});
 inst(crownG.translate(0,3.2,0),leafM,trees,(o,[x,y,z,s],c,i)=>{o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.y=i;c.setHSL(.24+hash(i,1)*.08,.45,.32+hash(i,2)*.1);});
 const pineG=mergeColored([[new THREE.ConeGeometry(1.5,2.6,8).translate(0,2.4,0),C(0xffffff)],[new THREE.ConeGeometry(1.15,2.2,8).translate(0,3.6,0),C(0xffffff)],[new THREE.ConeGeometry(.75,1.8,8).translate(0,4.7,0),C(0xffffff)]]);pineG.deleteAttribute('color');
 inst(new THREE.CylinderGeometry(.14,.22,1.6,6).translate(0,.8,0),barkM,pines,(o,[x,y,z,s])=>{o.position.set(x,y,z);o.scale.setScalar(s);});
 inst(pineG,leafM,pines,(o,[x,y,z,s],c,i)=>{o.position.set(x,y,z);o.scale.set(s,s*(1+hash(i,4)*.3),s);o.rotation.y=i;c.setHSL(.33+hash(i,3)*.06,.4,.22+hash(i,5)*.07);});
 const rockG=new THREE.DodecahedronGeometry(1,1);{const p=rockG.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+(hash(x*5+1,z*5+y*3)-.5)*.4;p.setXYZ(i,x*k,y*k*.7,z*k);}rockG.computeVertexNormals();}
 inst(rockG,new THREE.MeshStandardMaterial({roughness:.92,flatShading:true}),rocks,(o,[x,y,z,s],c,i)=>{o.position.set(x,y-.15*s,z);o.scale.set(s,s,s*.9);o.rotation.set(hash(i,1),i,hash(i,2)*.4);c.setHSL(.08,.08,.48+hash(i,6)*.15);});
 const flG=new THREE.IcosahedronGeometry(.09,0);inst(flG,new THREE.MeshStandardMaterial({roughness:.6,emissive:0x111111}),flowers,(o,[x,y,z],c,i)=>{o.position.set(x,y+.12,z);o.scale.setScalar(1);c.set([0xffffff,0xf0d040,0xe85a8a,0xa070e0,0xff8a40][i%5]);});
 for(const[x,,z,s]of trees)CIR.push({x,z,r:.35*s});for(const[x,,z,s]of pines)CIR.push({x,z,r:.3*s});for(const[x,,z,s]of rocks)if(s>.7)CIR.push({x,z,r:s*.8});
 // driftwood and beach huts on the dunes
 for(const[x,z,ry]of[[-46,16,.4],[-70,14,-.3],[-58,12,1.2]]){const h=terrainH(x,z);K.cyl('wood',x,h+.15,z,.18,.22,3,'#a89070',7,Math.PI/2,0,ry);}
 for(const[x,z,col]of[[-56,9,'#e84a5a'],[-74,4,'#3a8ad8']]){const h=terrainH(x,z);K.boxR('wood',x,h+1.1,z,2.2,2.2,2,0,col,1);K.gable('roof',x,h+2.2,z,2.2,2,.9,'#f4efe4',0,.2);K.gableEnd('wood',x,h+2.2,z,2.2,2,.9,col,0);BOX.push({x0:x-1.2,x1:x+1.2,z0:z-1.1,z1:z+1.1});}
 // a picnic spot and a wooden bridge-rail near the pond
 {const x=8,z=-62,h=terrainH(x,z);K.boxR('wood',x,h+.75,z,2,.08,1.2,.3,'#9a6a40',1);K.boxR('wood',x,h+.4,z,.1,.7,1,.3,'#7a5030',1);BOX.push({x0:x-1,x1:x+1,z0:z-.7,z1:z+.7});}
 W.meshes=K.build(scene,M);
 W.BOX=BOX;W.CIR=CIR;W.lampLights=[];
 for(let i=0;i<5;i++){const l=new THREE.PointLight(0xffc070,0,14,1.6);scene.add(l);W.lampLights.push(l);}
 /* ---- minimap ---- */
 {const c=document.createElement('canvas'),S=220;c.width=c.height=S;const x=c.getContext('2d'),img=x.createImageData(S,S),sx=(BOUNDS.x1-BOUNDS.x0)/S,sz=(BOUNDS.z1-BOUNDS.z0)/S;
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const wx=BOUNDS.x0+i*sx,wz=BOUNDS.z0+j*sz,h=walkH(wx,wz),k=(j*S+i)*4;let r,g,b;
   if(h<.3){r=40;g=110;b=160;}else if(wx>TOWN.x0&&wx<TOWN.x1&&wz>TOWN.z0&&wz<TOWN.z1){r=200;g=190;b=170;}else if(inPatch(wx,wz)){r=60;g=130;b=50;}else if(pathDist(wx,wz)<1.8){r=190;g=160;b=110;}else{const s=Math.min(1,h/7);r=110+s*40;g=160-s*10;b=90+s*20;}
   for(const B of BOX)if(wx>B.x0&&wx<B.x1&&wz>B.z0&&wz<B.z1){r=150;g=90;b=80;}
   img.data[k]=r;img.data[k+1]=g;img.data[k+2]=b;img.data[k+3]=255;}
  x.putImageData(img,0,0);W.minimap={canvas:c,S,toPx:(wx,wz)=>[(wx-BOUNDS.x0)/sx,(wz-BOUNDS.z0)/sz]};}

 /* ---- day-night ---- */
 const KEYS=[// hour, sun elevation colour, sky top, horizon, fog, hemi sky, hemi ground, sun intensity, night amount
  [0,0x2a3a6a,0x0a1430,0x1a2848,0x1a2440,0x3a4a7a,0x1a1a2a,.15,1],[5,0x6a5a8a,0x1a2450,0x6a5a7a,0x4a4a6a,0x5a5a8a,0x2a2a3a,.2,.85],[6.5,0xffa070,0x4a70b0,0xffb890,0xd8a890,0xa0a8d0,0x6a5048,1.5,.3],
  [8,0xfff0d8,0x3a7ac8,0xc0daf0,0xb8d0e4,0xc8daf0,0x7a6a50,2.8,0],[16,0xfff0d0,0x3a78c8,0xc4dcf0,0xbcd0e4,0xc8d8f0,0x7a6a50,2.8,0],[18,0xffa860,0x4a68b0,0xffb080,0xe0a080,0xd0a8b8,0x6a4a40,1.9,.15],
  [19.5,0xff6a50,0x2a3a7a,0xe07a6a,0x8a5a6a,0x8a7aa8,0x3a2a3a,.7,.6],[21,0x3a4a8a,0x0e1838,0x2a3a6a,0x22304e,0x4a5a8a,0x1a1a2a,.2,1],[24,0x2a3a6a,0x0a1430,0x1a2848,0x1a2440,0x3a4a7a,0x1a1a2a,.15,1]];
 const cA=new THREE.Color(),cB=new THREE.Color();
 W.sample=tod=>{let i=0;while(i<KEYS.length-2&&KEYS[i+1][0]<=tod)i++;const a=KEYS[i],b=KEYS[i+1],t=cl((tod-a[0])/(b[0]-a[0]),0,1);
  const col=k=>cA.set(a[k]).lerp(cB.set(b[k]),t).clone();return{sun:col(1),top:col(2),hor:col(3),fog:col(4),hs:col(5),hg:col(6),si:lerp(a[7],b[7],t),night:lerp(a[8],b[8],t)};};
 W.update=(dt,t,tod,cam,player,lights)=>{const S=W.sample(tod),night=S.night;
  const ang=(tod-6)/12*Math.PI;const el=Math.sin(ang),az=Math.cos(ang);const sd=el>-.05?new V(-az*.8,Math.max(.08,el),.45).normalize():new V(.4,.75,-.3).normalize();
  lights.sunDir.copy(sd);lights.sun.color.copy(S.sun);lights.sun.intensity=el>-.05?S.si:.35;if(el<=-.05)lights.sun.color.set(0x6a7ab8);
  lights.hemi.color.copy(S.hs);lights.hemi.groundColor.copy(S.hg);lights.hemi.intensity=1.1+ (1-night)*.7;
  scene.fog.color.copy(S.fog);
  SKY.U.uTop.value.copy(S.top);SKY.U.uHor.value.copy(S.hor);SKY.U.uSun.value.copy(el>-.1?sd:new V(-.3,.6,.4));SKY.U.uSunC.value.copy(el>-.1?S.sun:C(0xb8c8ff)).multiplyScalar(el>-.1?1:.4);SKY.U.uStars.value=night;SKY.U.uTime.value=t;
  SKY.sky.position.copy(cam.position);
  const U=SEA.U;U.uTime.value=t;U.uSun.value.copy(SKY.U.uSun.value);U.uSunC.value.copy(S.sun).multiplyScalar(el>-.05?1:.35);U.uSky.value.copy(S.hor).lerp(S.top,.35);U.uDark.value=night;
  U.uDeep.value.set(0x0d4a6a).lerp(C(0x06182e),night*.8);U.uShal.value.set(0x2fb8b0).lerp(C(0x14404e),night*.8);U.uFoam.value.set(0xffffff).multiplyScalar(1-night*.6);
  M.win.emissiveIntensity=night*1.6;M.glow.color.setScalar(.55+night*.9);for(const s of W.signs)s.material.emissiveIntensity=night*.35;W.emblem.material.emissiveIntensity=.3+night;
  W.lantern.material.emissiveIntensity=.4+night*2.4;W.beam.visible=night>.15;W.beam.rotation.y=t*.6;W.beam.children.forEach(b=>b.material.opacity=.3*night);W.lhLight.intensity=night*60;
  W.fountain.position.y=TOWN.h+.6+Math.sin(t*2)*.01;
  // the nearest lamps get real lights at night
  const near=W.lamps.map(p=>[p,p.distanceToSquared(player)]).sort((a,b)=>a[1]-b[1]);W.lampLights.forEach((l,i)=>{const n=near[i];l.intensity=night*14*(n&&n[1]<900?1:0);if(n)l.position.copy(n[0]);});
  for(const b of W.boats){const g=b.g;if(b.sail){const a=t*.03+b.ph;g.position.x=b.x+Math.cos(a)*14;g.position.z=b.z+Math.sin(a)*6;g.rotation.y=-a-Math.PI/2*(1);}
   g.position.y=Math.sin(t*1.1+b.ph)*.08-.05;g.rotation.z=Math.sin(t*.9+b.ph)*.03;g.rotation.x=Math.sin(t*.7+b.ph*2)*.02;}};
 return W;}
