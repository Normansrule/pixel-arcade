// PRESS AGAIN - the 3D dioramas. Each era is one fixed screen: the 20 x 11 playfield is built as bevelled blocks with
// procedural textures on the z = 0 plane, and a deep backdrop of props, skies, light and weather behind it.
import * as THREE from '../vendor/three.module.min.js';
import {roundBox} from '../js/kit3d/rbox.js';
import {COLS,ROWS} from './physics.js';
import {makeRex,makeMammoth,makeCat,makeFlyer,makeCrab,beastGeo} from './beasts.js';

const V=THREE.Vector3,C=THREE.Color,TAU=Math.PI*2;
let seed=1;export const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};const rr=(a,b)=>a+rnd()*(b-a);
export const MAGENTA=0xff2fb4;

/* ---------------- procedural textures ---------------- */
function vnoise(N,G,sd){seed=sd;const g=[];for(let i=0;i<G*G;i++)g.push(rnd());const s=t=>t*t*(3-2*t);
 return(px,py)=>{const fx=px/N*G,fy=py/N*G,i0=Math.floor(fx),j0=Math.floor(fy),tx=s(fx-i0),ty=s(fy-j0),at=(i,j)=>g[((j%G+G)%G)*G+((i%G+G)%G)];
  return(at(i0,j0)*(1-tx)+at(i0+1,j0)*tx)*(1-ty)+(at(i0,j0+1)*(1-tx)+at(i0+1,j0+1)*tx)*ty;};}
const TEX=new Map();
/** {a:'#col', b:'#col', c:'#col' (highlight), sd, kind: rock|ice|planks|tiles|brick|regolith|marble|crack, bump} -> {map,normalMap} */
export function surf(o){const key=JSON.stringify(o);if(TEX.has(key))return TEX.get(key);const N=256,cv=document.createElement('canvas');cv.width=cv.height=N;const x=cv.getContext('2d'),im=x.createImageData(N,N);
 const n1=vnoise(N,8,o.sd||3),n2=vnoise(N,24,(o.sd||3)+7),n3=vnoise(N,64,(o.sd||3)+13),h=new Float32Array(N*N);
 const A=new C(o.a),B=new C(o.b),Cc=new C(o.c||o.a),col=new C();
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let v=n1(i,j)*.55+n2(i,j)*.3+n3(i,j)*.15,hh=v;
  if(o.kind==='planks'){const row=Math.floor(j/32),u=(i+row*97)%256;hh=v*.3+(j%32<2?-.6:0)+(u%128<2?-.5:0)+.35*Math.sin(i*.09+n2(i,j)*6);v=.5+.3*Math.sin(i*.05+row*2.1+n2(i,j)*5)+(j%32<2?-.4:0);}
  if(o.kind==='tiles'){const r=Math.floor(j/22),u=(i+(r%2)*21)%42;const arch=Math.sin(u/42*Math.PI);hh=arch*.7+v*.2+(j%22<3?-.5:0);v=.35+arch*.5+v*.2-(j%22<3?.3:0);}
  if(o.kind==='brick'){const r=Math.floor(j/16),u=(i+(r%2)*24)%48;const m=(j%16<2||u<2)?1:0;hh=v*.4-m*.6;v=v*.7+.2-m*.35;}
  if(o.kind==='marble'){v=.75+.25*Math.sin(i*.04+n1(i,j)*9+n2(i,j)*3);hh=v*.1;}
  if(o.kind==='ice'){v=.62+.22*n1(i,j)+.12*Math.sin(i*.05+j*.012+n1(i,j)*4);hh=n1(i,j)*.25+n3(i,j)*.06;}
  if(o.kind==='crack'){v=.6+.4*n1(i,j);const cr=Math.abs(Math.sin(i*.07+n1(i,j)*8)*Math.sin(j*.05+n2(i,j)*6));if(cr<.04){v=.1;hh=-.8;}else hh=n2(i,j)*.2;}
  if(o.kind==='regolith'){hh=v+(n3(i,j)>.82?.6:0)-(n1(i,j)<.18?.4:0);}
  h[j*N+i]=hh;const t=Math.max(0,Math.min(1,v));col.copy(A).lerp(B,t);if(t>.72)col.lerp(Cc,(t-.72)/.28);
  const k=(j*N+i)*4;im.data[k]=col.r*255;im.data[k+1]=col.g*255;im.data[k+2]=col.b*255;im.data[k+3]=255;}
 x.putImageData(im,0,0);const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
 const nc=document.createElement('canvas');nc.width=nc.height=N;const nx=nc.getContext('2d'),ni=nx.createImageData(N,N),bp=o.bump??2.5;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const dx=h[j*N+(i+1)%N]-h[j*N+(i+N-1)%N],dy=h[((j+1)%N)*N+i]-h[((j+N-1)%N)*N+i],ax=-dx*bp,ay=-dy*bp,l=Math.hypot(ax,ay,1),k=(j*N+i)*4;
  ni.data[k]=(ax/l*.5+.5)*255;ni.data[k+1]=(ay/l*.5+.5)*255;ni.data[k+2]=(1/l*.5+.5)*255;ni.data[k+3]=255;}
 nx.putImageData(ni,0,0);const normalMap=new THREE.CanvasTexture(nc);normalMap.wrapS=normalMap.wrapT=THREE.RepeatWrapping;
 const r={map,normalMap};TEX.set(key,r);return r;}

/* ---------------- geometry helpers ---------------- */
export function merge(list){// list of [geometry, matrix, colour?]
 let n=0;const gs=list.map(([g,m,c])=>{const q=(g.index?g.toNonIndexed():g.clone()).applyMatrix4(m);n+=q.attributes.position.count;return[q,c];});
 const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),Co=new Float32Array(n*3);let o=0;
 for(const[q,c]of gs){const p=q.attributes.position,nn=q.attributes.normal,uv=q.attributes.uv,cc=c?new C(c):null;P.set(p.array,o*3);N.set(nn.array,o*3);if(uv)U.set(uv.array,o*2);
  for(let i=0;i<p.count;i++){const k=(o+i)*3;if(cc){Co[k]=cc.r;Co[k+1]=cc.g;Co[k+2]=cc.b;}else{Co[k]=Co[k+1]=Co[k+2]=1;}}o+=p.count;q.dispose();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('color',new THREE.BufferAttribute(Co,3));g.computeBoundingSphere();return g;}
const M4=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V(sx,sy,sz));
// greedy rectangles over the tile grid for a set of characters
export function rects(rows,set){const used=new Set(),out=[];const at=(c,r)=>r>=0&&r<ROWS&&c>=0&&c<COLS&&set.includes(rows[r][c])&&!used.has(c+','+r);
 for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){if(!at(c,r))continue;let w=1;while(at(c+w,r))w++;let h=1;outer:while(r+h<ROWS){for(let k=0;k<w;k++)if(!at(c+k,r+h))break outer;h++;}
  for(let j=0;j<h;j++)for(let k=0;k<w;k++)used.add((c+k)+','+(r+j));out.push({c,r,w,h});}return out;}
const cellY=r=>10-r; // bottom of row r

/* ---------------- sky dome ---------------- */
function skyDome(top,mid,bot,sunDir,sunCol,stars=0){const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
 uniforms:{uT:{value:new C(top)},uM:{value:new C(mid)},uB:{value:new C(bot)},uS:{value:sunDir.clone().normalize()},uSC:{value:new C(sunCol)},uStars:{value:stars}},
 vertexShader:'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:'uniform vec3 uT,uM,uB,uS,uSC;uniform float uStars;varying vec3 vD;float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}void main(){float y=vD.y;vec3 c=y>0.?mix(uM,uT,pow(clamp(y*1.6,0.,1.),.7)):mix(uM,uB,clamp(-y*3.,0.,1.));float s=max(0.,dot(vD,uS));c+=uSC*(pow(s,600.)*4.+pow(s,24.)*.35+pow(s,4.)*.12);if(uStars>0.){vec3 q=floor(vD*420.);float st=step(.9975,h(q));c+=vec3(st*uStars*(.4+.6*h(q+1.)));}gl_FragColor=vec4(c,1.);}'});
 const s=new THREE.Mesh(new THREE.SphereGeometry(500,48,24),m);s.renderOrder=-10;return s;}

/* ---------------- shared props ---------------- */
function lathe(pts,seg=24){return new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);}
export function makeMoment(){const g=new THREE.Group();
 const brass=new THREE.MeshStandardMaterial({color:0xc89a4a,metalness:.95,roughness:.28});
 const dark=new THREE.MeshStandardMaterial({color:0x3a2a1a,metalness:.6,roughness:.45});
 const ped=new THREE.Mesh(lathe([[0,0],[.42,0],[.44,.05],[.36,.1],[.26,.14],[.2,.32],[.18,.5],[.24,.56],[.3,.6],[.3,.66],[0,.66]]),brass);ped.castShadow=true;ped.receiveShadow=true;g.add(ped);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.18,.025,8,28),dark);ring.rotation.x=Math.PI/2;ring.position.y=.67;g.add(ring);
 const btnM=new THREE.MeshStandardMaterial({color:MAGENTA,emissive:MAGENTA,emissiveIntensity:2.2,roughness:.25});
 const btn=new THREE.Mesh(new THREE.SphereGeometry(.15,24,12,0,TAU,0,Math.PI/2),btnM);btn.scale.y=.7;btn.position.y=.66;g.add(btn);
 // engraved plaque
 const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.fillStyle='#b88a3a';x.fillRect(0,0,256,64);x.fillStyle='#5a3a12';x.font='bold 22px serif';x.textAlign='center';x.fillText('THE MOMENT',128,28);x.font='16px serif';x.fillText('DO NOT PRESS',128,52);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const pl=new THREE.Mesh(new THREE.PlaneGeometry(.34,.085),new THREE.MeshStandardMaterial({map:tex,metalness:.5,roughness:.35,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.45}));pl.position.set(0,.36,.205);pl.rotation.x=-.1;g.add(pl);
 const light=new THREE.PointLight(MAGENTA,4,4,2);light.position.y=.9;g.add(light);
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:MAGENTA,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.8}));halo.scale.setScalar(1.6);halo.position.y=.72;g.add(halo);
 g.userData={btn,btnM,light,halo,label:{c,x,tex,pl}};return g;}
let GLOW=null;export function glowTex(){if(GLOW)return GLOW;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);GLOW=new THREE.CanvasTexture(c);return GLOW;}
export function makePage(){const g=new THREE.Group();const c=document.createElement('canvas');c.width=96;c.height=128;const x=c.getContext('2d');x.fillStyle='#efe2c0';x.fillRect(0,0,96,128);x.strokeStyle='rgba(90,60,30,.55)';for(let i=0;i<11;i++){x.beginPath();x.moveTo(12,18+i*10);x.lineTo(84-((i*7)%20),18+i*10);x.stroke();}x.fillStyle='#8a2a6a';x.font='bold 13px serif';x.fillText('I.V.',62,122);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const geo=new THREE.PlaneGeometry(.42,.56,6,1);const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*7)*.03);geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.9,emissive:0x302010}));m.castShadow=true;g.add(m);
 const h=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffe0a0,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.5}));h.scale.setScalar(1.2);g.add(h);return g;}

function particles(n,box,col,size,o={}){const P=new Float32Array(n*3),S=new Float32Array(n);for(let i=0;i<n;i++){P[i*3]=rr(box[0],box[3]);P[i*3+1]=rr(box[1],box[4]);P[i*3+2]=rr(box[2],box[5]);S[i]=rnd();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aS',new THREE.BufferAttribute(S,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{uT:{value:0},uC:{value:new C(col)},uSz:{value:size},uV:{value:new V(...(o.vel||[0,-1,0]))},uB0:{value:new V(box[0],box[1],box[2])},uB1:{value:new V(box[3],box[4],box[5])},uA:{value:o.alpha??.8}},
  vertexShader:'attribute float aS;uniform float uT,uSz;uniform vec3 uV,uB0,uB1;varying float vA;void main(){vec3 p=position+uV*uT*(.6+aS*.8)+vec3(sin(uT*.7+aS*40.)*.4,0.,cos(uT*.5+aS*30.)*.3);vec3 sz=uB1-uB0;p=uB0+mod(p-uB0,sz);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uSz*(.5+aS)*300./-mv.z;vA=.5+.5*aS;}',
  fragmentShader:'uniform vec3 uC;uniform float uA;varying float vA;void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.1,length(d));gl_FragColor=vec4(uC,a*uA*vA);}'});
 const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.userData.tick=t=>{m.uniforms.uT.value=t;};return pts;}

/* ---------------- era palettes ---------------- */
export const LOOK={
 cretaceous:{sky:[0x6a7aa8,0xffc27a,0x6a3a2a],sun:[0xffc080,3.0],sunDir:[-.5,.55,.65],hemi:[0xffd8a8,0x5a3a2a,.7],fog:[0xe0a070,.012],exp:1.05,
  rock:{a:'#5a2a1e',b:'#8a4a32',c:'#b07a5a',kind:'rock',sd:4},cap:0x5a8a32,grade:{tint:0xfff0e0,saturation:1.12,warm:.12}},
 iceage:{sky:[0x5a8ad0,0xe8f2ff,0xa8c0e0],sun:[0xfff4e8,2.6],sunDir:[.4,.5,.75],hemi:[0xd8e8ff,0x8aa0c8,.8],fog:[0xd4e4f6,.014],exp:1.0,
  rock:{a:'#4a5468',b:'#7a8498',c:'#aab4c8',kind:'rock',sd:9},cap:0xf4f8ff,grade:{tint:0xeef4ff,saturation:1.0,warm:-.05}},
 pompeii:{sky:[0x3a2a2a,0xe8783a,0x4a3a34],sun:[0xff9a50,2.2],sunDir:[-.6,.35,.7],hemi:[0xffb080,0x4a3a3a,.6],fog:[0xa08070,.009],exp:1.0,
  rock:{a:'#6a5a4a',b:'#9a8a76',c:'#c0b4a0',kind:'brick',sd:5},cap:0x8a8680,grade:{tint:0xffe8d8,saturation:.95,warm:.15}},
 pirates:{sky:[0x2a3a6a,0xff9a5a,0x2a4a5a],sun:[0xffc080,3.2],sunDir:[.55,.45,.75],hemi:[0xffd8b0,0x4a6a7a,1.15],fog:[0xe8a080,.006],exp:1.2,
  rock:{a:'#3a2414',b:'#6a4428',c:'#8a5a34',kind:'planks',sd:6},cap:null,grade:{tint:0xfff0e4,saturation:1.15,warm:.1}},
 moon:{sky:[0x000000,0x020204,0x000000],sun:[0xffffff,4.2],sunDir:[-.7,.45,.55],hemi:[0x6a7088,0x202020,.12],fog:null,exp:1.0,
  rock:{a:'#3a3a3a',b:'#7a7874',c:'#a8a6a0',kind:'regolith',sd:11},cap:0x8a8884,grade:{tint:0xffffff,saturation:.6,warm:0}},
 home:{sky:[0x0a0e1a,0x141a2a,0x0a0a10],sun:[0xffe2c4,1.5],sunDir:[.3,.8,.5],hemi:[0xc8c0b0,0x3a2e24,1.1],fog:[0x101420,.008],exp:1.25,
  rock:{a:'#4a2e1a',b:'#7a4e2c',c:'#a8703e',kind:'planks',sd:2},cap:null,grade:{tint:0xe8eeff,saturation:.95,warm:-.02}},
 title:null};

/* ================= build an era ================= */
export function buildEra(scene,era,o={}){const L=LOOK[era.id],root=new THREE.Group();scene.add(root);seed=era.id.length*997+13;
 const rows=era.map,api={root,tick:[],actors:{},cells:new Map(),props:{}};
 // sky, light, fog
 const sd=new V(...L.sunDir).normalize();root.add(skyDome(L.sky[0],L.sky[1],L.sky[2],sd,L.sun[0],era.id==='moon'?1.4:era.id==='home'?.0:0));
 const hemi=new THREE.HemisphereLight(L.hemi[0],L.hemi[1],L.hemi[2]);root.add(hemi);
 const sun=new THREE.DirectionalLight(L.sun[0],L.sun[1]);sun.position.copy(sd).multiplyScalar(40).add(new V(10,5,0));sun.target.position.set(10,5,0);sun.castShadow=true;
 const sc=sun.shadow.camera;sc.left=-16;sc.right=16;sc.top=14;sc.bottom=-14;sc.near=1;sc.far=90;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;root.add(sun,sun.target);
 api.sun=sun;api.sunDir=sd;
 scene.fog=L.fog?new THREE.FogExp2(L.fog[0],L.fog[1]):null;scene.background=new C(L.sky[1]);
 // ---- playfield blocks
 const tx=surf(L.rock),rockM=new THREE.MeshStandardMaterial({map:tx.map,normalMap:tx.normalMap,normalScale:new THREE.Vector2(1,1),roughness:.9,vertexColors:true});
 const D=era.id==='pirates'?3.2:2.6,Z=.7-D/2;api.D=D;api.Z=Z;
 const solidChars=era.id==='iceage'?'#':era.id==='pompeii'?'#':'#';
 const blocks=[];for(const R of rects(rows,solidChars)){const g=roundBox(R.w,R.h,D,.14);const k=.86+rnd()*.2;blocks.push([g,M4(R.c+R.w/2,cellY(R.r+R.h-1)+R.h/2,Z),new C(k,k,k)]);}
 if(blocks.length){const tm=merge(blocks);scaleUV(tm,.5);const m=new THREE.Mesh(tm,rockM);m.castShadow=m.receiveShadow=true;root.add(m);api.rock=m;}
 // caps of moss, snow or ash on exposed tops
 if(L.cap!==null){const caps=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){if(rows[r][c]!=='#'||(r>0&&'#'.includes(rows[r-1][c])))continue;const w=1.04,g=roundBox(w,.16,D+.08,.07);caps.push([g,M4(c+.5,cellY(r)+1-.02,Z),new C(L.cap).multiplyScalar(.85+rnd()*.25)]);}
  if(caps.length){const m=new THREE.Mesh(merge(caps),new THREE.MeshStandardMaterial({vertexColors:true,roughness:era.id==='iceage'?.55:.95}));m.castShadow=m.receiveShadow=true;root.add(m);}}
 ERA_BUILD[era.id](root,rows,api,L,o);
 return api;}
function scaleUV(g,s){const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*s,u.getY(i)*s);}

/* ---------------- per-era dressing ---------------- */
const STD=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85},o));
function each(rows,ch,f){for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(rows[r][c]===ch)f(c,r);}
function runs(rows,ch){const out=[];for(let r=0;r<ROWS;r++){let c=0;while(c<COLS){if(rows[r][c]===ch){let w=1;while(c+w<COLS&&rows[r][c+w]===ch)w++;out.push({c,r,w});c+=w;}else c++;}}return out;}
function addMesh(p,g,m,x,y,z,o={}){const me=new THREE.Mesh(g,m);me.position.set(x,y,z);if(o.r)me.rotation.set(...o.r);if(o.s)me.scale.set(...(Array.isArray(o.s)?o.s:[o.s,o.s,o.s]));me.castShadow=o.cast!==false;me.receiveShadow=true;p.add(me);return me;}
function frond(len,w,col){const g=new THREE.PlaneGeometry(w,len,1,6);g.translate(0,len/2,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)/len;p.setZ(i,-t*t*len*.55);p.setX(i,p.getX(i)*(1-t*.85)*(.6+Math.sin(t*Math.PI)*.8));}g.computeVertexNormals();return g;}
function fernTuft(p,x,y,z,s,col,n=9){const mat=STD(col,{side:THREE.DoubleSide,roughness:.8});const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);for(let i=0;i<n;i++){const f=new THREE.Mesh(frond(1,.32),mat);f.rotation.set(0,i/n*TAU+rr(-.2,.2),0);f.rotateX(-rr(.35,.9));f.castShadow=true;g.add(f);}p.add(g);return g;}
function conifer(p,x,y,z,h,col,snow){const g=new THREE.Group();g.position.set(x,y,z);addMesh(g,new THREE.CylinderGeometry(.08*h/4,.14*h/4,h*.4,6),STD(0x4a3020),0,h*.2,0);const m=STD(col);for(let i=0;i<4;i++){const c=addMesh(g,new THREE.ConeGeometry(h*.22*(1-i*.17),h*.38,9),m,0,h*.35+i*h*.17,0);if(snow){addMesh(g,new THREE.ConeGeometry(h*.18*(1-i*.17),h*.12,9),STD(0xf4f8ff),0,h*.48+i*h*.17,0);}}p.add(g);return g;}
function mountains(p,z,n,h,col,y0=0,snow=null,sd=1){seed=sd;const shape=new THREE.Shape();const W=z*-1.6+60;shape.moveTo(-W,y0-20);let x=-W;shape.lineTo(-W,y0);while(x<W+30){x+=rr(8,22);shape.lineTo(x,y0+h*rr(.3,1));x+=rr(6,18);shape.lineTo(x,y0+h*rr(.05,.4));}shape.lineTo(W+30,y0-20);
 const g=new THREE.ShapeGeometry(shape);const m=addMesh(p,g,new THREE.MeshBasicMaterial({color:col,fog:true}),10,0,z,{cast:false});m.receiveShadow=false;return m;}

const ERA_BUILD={
 cretaceous(root,rows,api,L){
  // fern platforms: a mossy branch with fronds
  const bark=STD(0x5a3a22),leaf=0x3f7a2a;
  for(const R of runs(rows,'=')){const y=cellY(R.r)+.78;addMesh(root,new THREE.CylinderGeometry(.16,.2,R.w+.3,8),bark,R.c+R.w/2,y,api.Z,{r:[0,0,Math.PI/2]});
   addMesh(root,roundBox(R.w+.2,.2,1.2,.08),STD(0x4a7a2a),R.c+R.w/2,y+.12,api.Z);for(let k=0;k<R.w*2;k++)fernTuft(root,R.c+.25+k*.5,y+.15,api.Z+rr(-.4,.4),rr(.35,.55),leaf,6);}
  // the rock spire under the Moment, behind the playfield so it does not block
  const sp=api.Z-1.6;const spireM=new THREE.MeshStandardMaterial({map:surf(L.rock).map,normalMap:surf(L.rock).normalMap,roughness:.9});
  let bx=9.5,by=9;each(rows,'B',(c,r)=>{bx=c+.5;by=cellY(r);});addMesh(root,new THREE.CylinderGeometry(1.1,2.2,by-.6,9,6),spireM,bx,(by-.6)/2,sp);
  // valley floor ferns and cycads, the hollow log
  for(let i=0;i<14;i++)fernTuft(root,rr(3.2,16.8),1,api.Z+rr(-1,.8),rr(.4,.8),i%3?0x4a8a32:0x5a7a28,8);
  each(rows,'H',(c,r)=>{const lg=new THREE.Group();lg.position.set(c+.5,1.42,api.Z);root.add(lg);const g=new THREE.CylinderGeometry(.62,.66,2.4,14,1,true);addMesh(lg,g,STD(0x6a4a2a,{side:THREE.DoubleSide}),0,0,0,{r:[0,0,Math.PI/2]});
   addMesh(lg,new THREE.TorusGeometry(.62,.06,6,16),STD(0x8a6a42),1.2,0,0,{r:[0,Math.PI/2,0]});addMesh(lg,new THREE.TorusGeometry(.62,.06,6,16),STD(0x8a6a42),-1.2,0,0,{r:[0,Math.PI/2,0]});
   for(let k=0;k<5;k++)fernTuft(lg,rr(-1,1),.55,rr(-.3,.3),.3,0x5a9a3a,5);api.props.log=lg;});
  // background: tree ferns, conifers, mesas and a distant smoking volcano
  for(let i=0;i<26;i++){const x=rr(-14,34),z=rr(-26,-6);if(i%3===0)conifer(root,x,0,z,rr(5,11),0x2a4a22);else{const tr=new THREE.Group();tr.position.set(x,0,z);root.add(tr);const h=rr(2.5,5);addMesh(tr,new THREE.CylinderGeometry(.18,.28,h,7),STD(0x4a3422),0,h/2,0);fernTuft(tr,0,h,0,rr(1.1,1.6),0x3a6a26,11);}}
  addMesh(root,new THREE.PlaneGeometry(200,60),STD(0x5a3a26),10,0,-30,{r:[-Math.PI/2,0,0],cast:false});
  mountains(root,-90,1,26,0xb0785a,0,null,3);mountains(root,-60,1,14,0x8a5a42,0,null,7);
  const vol=addMesh(root,new THREE.ConeGeometry(28,34,24,1,true),new THREE.MeshBasicMaterial({color:0x7a4a3a}),-50,14,-150,{cast:false});
  const smoke=particles(220,[-62,30,-160,-38,90,-140],0x6a5a5a,2.4,{vel:[1.5,4,0],alpha:.35});root.add(smoke);api.tick.push(smoke.userData.tick);
  const spores=particles(160,[-2,0,-6,22,12,4],0xfff0b0,.05,{vel:[.2,.15,0],add:true,alpha:.6});root.add(spores);api.tick.push(spores.userData.tick);
  // pterosaurs from the Blender kit: they glide in wide loops behind the valley and flap now and then
  const pts=[];for(let i=0;i<4;i++){const f=makeFlyer('ptero');const k=i/4;f.root.scale.setScalar(i?rr(1.4,2.2):1.2);f.u={r:rr(14,26),c:[rr(0,20),rr(10,17),rr(-55,-28)],sp:rr(.08,.14)*(i%2?1:-1),a:k*6.28,h:rr(1,3)};root.add(f.root);pts.push(f);}
  api.tick.push((t,dt)=>{for(const f of pts){const u=f.u;u.a+=u.sp*dt;const x=u.c[0]+Math.cos(u.a)*u.r,z=u.c[2]+Math.sin(u.a)*u.r*.45,y=u.c[1]+Math.sin(u.a*2.3)*u.h;
   const dx=-Math.sin(u.a)*u.sp,dz=Math.cos(u.a)*u.sp*.45;f.root.position.set(x,y,z);f.root.rotation.set(Math.sin(u.a*2.3)*.12,-Math.atan2(dz,dx),-Math.sign(u.sp)*.25);
   f.st.flap+=((Math.sin(t*.4+u.a*3)>.55?1:0)-f.st.flap)*Math.min(1,dt*2);f.update(dt);}});
  // the tyrannosaur
  each(rows,'T',(c,r)=>{const rex=makeRex();rex.root.position.set(c+.5,cellY(r),api.Z-.2);root.add(rex.root);api.actors.rex=rex;});},
 iceage(root,rows,api,L){
  const iceTx=surf({a:'#6ab4e0',b:'#d8f2ff',c:'#ffffff',kind:'ice',sd:21,bump:1.2}),crackTx=surf({a:'#3a7aa8',b:'#cfeeff',c:'#ffffff',kind:'crack',sd:22,bump:2});
  const iceM=new THREE.MeshPhysicalMaterial({map:iceTx.map,normalMap:iceTx.normalMap,roughness:.12,metalness:0,clearcoat:1,clearcoatRoughness:.08,transmission:.0,ior:1.31,envMapIntensity:1.2,vertexColors:true,color:0xcfe8ff});
  const crackM=new THREE.MeshPhysicalMaterial({map:crackTx.map,normalMap:crackTx.normalMap,roughness:.25,clearcoat:.6,color:0xb8dcf4});
  const ib=[];for(const R of rects(rows,'I')){const g=roundBox(R.w,R.h,api.D,.12);ib.push([g,M4(R.c+R.w/2,cellY(R.r+R.h-1)+R.h/2,api.Z),new C(1,1,1)]);}
  if(ib.length){const g=merge(ib);scaleUV(g,.4);const m=new THREE.Mesh(g,iceM);m.castShadow=m.receiveShadow=true;root.add(m);}
  // cracking ice: one mesh per cell so each can fall
  api.cracks=[];each(rows,'C',(c,r)=>{const m=addMesh(root,roundBox(.98,1,api.D,.1),crackM,c+.5,cellY(r)+.5,api.Z);api.cells.set(c+','+r,m);api.cracks.push(m);});
  // the mammoth stands on the shelf (its marker sits in the row above the ice)
  // freezing water with drifting floes
  const wm=new THREE.MeshPhysicalMaterial({color:0x0a3a5a,roughness:.06,metalness:.1,clearcoat:1,transparent:true,opacity:.92});
  const water=addMesh(root,new THREE.PlaneGeometry(14,api.D+6,40,8),wm,10,.75,api.Z,{r:[-Math.PI/2,0,0],cast:false});const wp=water.geometry.attributes.position;const w0=Float32Array.from(wp.array);
  api.tick.push(t=>{for(let i=0;i<wp.count;i++)wp.setZ(i,w0[i*3+2]+Math.sin(w0[i*3]*1.3+t*1.6)*.04+Math.sin(w0[i*3+1]*2+t)*.03);wp.needsUpdate=true;});
  // ice ledges ('=') with icicles
  const ledgeM=new THREE.MeshPhysicalMaterial({map:iceTx.map,normalMap:iceTx.normalMap,roughness:.15,clearcoat:1,color:0xd8eeff});
  for(const R of runs(rows,'=')){addMesh(root,roundBox(R.w+.1,.32,1.6,.1),ledgeM,R.c+R.w/2,cellY(R.r)+.84,api.Z);for(let k=0;k<R.w*3;k++){const h=rr(.2,.6);addMesh(root,new THREE.ConeGeometry(.05,h,5),ledgeM,R.c+.2+k*.3,cellY(R.r)+.68-h/2,api.Z+rr(-.5,.5),{r:[Math.PI,0,0]});}}
  // glacier walls, snowy peaks, spruce, falling snow
  const gl=new THREE.MeshPhysicalMaterial({color:0xb4d6f2,roughness:.35,clearcoat:.6,normalMap:iceTx.normalMap});
  for(let i=0;i<9;i++){const w=rr(6,12),h=rr(8,18);addMesh(root,roundBox(w,h,rr(4,8),.8),gl,-10+i*5.2+rr(-1,1),h/2-1,rr(-22,-14),{r:[0,rr(-.3,.3),0]});}
  addMesh(root,new THREE.PlaneGeometry(200,60),STD(0xe8f0fa,{roughness:.6}),10,0,-30,{r:[-Math.PI/2,0,0],cast:false});
  mountains(root,-110,1,40,0xd0dcee,0,null,5);mountains(root,-70,1,22,0xb8c8e0,0,null,9);
  for(let i=0;i<22;i++)conifer(root,rr(-20,40),0,rr(-40,-24),rr(4,9),0x2a4a3a,true);
  const snow=particles(700,[-4,-1,-10,24,14,5],0xffffff,.07,{vel:[.4,-1.1,0],alpha:.85});root.add(snow);api.tick.push(snow.userData.tick);
  each(rows,'M',(c,r)=>{const mm=makeMammoth();mm.root.position.set(c+.5,cellY(r),api.Z-.1);root.add(mm.root);api.actors.mammoth=mm;});
  each(rows,'S',(c,r)=>{const cat=makeCat();cat.root.position.set(c+.5,cellY(r),api.Z+.1);root.add(cat.root);api.actors.cat=cat;});},
 pompeii(root,rows,api,L){
  const roofTx=surf({a:'#7a2a1a',b:'#c0583a',c:'#e08a5a',kind:'tiles',sd:31,bump:3});const roofM=new THREE.MeshStandardMaterial({map:roofTx.map,normalMap:roofTx.normalMap,roughness:.8});
  api.roofs=[];each(rows,'^',(c,r)=>{const m=addMesh(root,roundBox(1,.5,api.D+.4,.06),roofM,c+.5,cellY(r)+.75,api.Z);const u=m.geometry;api.cells.set(c+','+r,m);api.roofs.push(m);
   // house wall under the roof
   addMesh(root,roundBox(1,cellY(r)-1+.5,api.D-.6,.04),STD(0xc8a070,{map:surf({a:'#a8784a',b:'#d8b080',c:'#f0d0a0',kind:'rock',sd:33}).map}),c+.5,(cellY(r)+.5+1)/2,api.Z-.6,{});});
  // a floating block that is not the temple roof is the top floor of a tower house: give it walls down to the street
  for(const R of rects(rows,'#')){if(R.r>5||(R.r===2&&R.c===7))continue;const top=cellY(R.r+R.h-1),h=top-1;if(h<1)continue;
   addMesh(root,roundBox(R.w-.2,h,api.D-.7,.04),STD(0xd0a878,{map:surf({a:'#b07e50',b:'#dcb486',c:'#f4d4a4',kind:'brick',sd:34}).map}),R.c+R.w/2,1+h/2,api.Z-.55);
   for(let k=0;k<R.w-1;k++)addMesh(root,roundBox(.36,.5,.1,.03),STD(0x2a1a12),R.c+1+k,top-1.1,api.Z-.55+(api.D-.7)/2+.04);}
  // awnings and balconies
  for(const R of runs(rows,'=')){addMesh(root,roundBox(R.w+.1,.18,1.4,.05),STD(0x6a4a2a),R.c+R.w/2,cellY(R.r)+.9,api.Z);const cloth=STD(R.r<5?0xb83a2a:0xe8d8b0,{side:THREE.DoubleSide});addMesh(root,new THREE.PlaneGeometry(R.w+.1,1.1),cloth,R.c+R.w/2,cellY(R.r)+1.15,api.Z-.5,{r:[-.9,0,0]});}
  // temple: columns from the podium to the roof, pediment
  const marble=STD(0xf4ece0,{roughness:.45});
  for(let i=0;i<5;i++){const x=7.5+i;addMesh(root,new THREE.CylinderGeometry(.22,.26,5,14),marble,x,5.5,api.Z-1.1);addMesh(root,roundBox(.6,.2,.6,.05),marble,x,7.95,api.Z-1.1);}
  const ped=new THREE.Shape();ped.moveTo(-3,0);ped.lineTo(3,0);ped.lineTo(0,1.6);ped.closePath();addMesh(root,new THREE.ExtrudeGeometry(ped,{depth:.6,bevelEnabled:false}),marble,9.5,9,api.Z-1.6);
  // background town, Vesuvius with its plume, fleeing silhouettes far off
  const wallM=STD(0xb08a64,{map:surf({a:'#8a6a4a',b:'#c09a70',c:'#d8b890',kind:'brick',sd:35}).map});
  for(let i=0;i<16;i++){const w=rr(2,4),h=rr(2,5),x=rr(-12,32),z=rr(-16,-6);addMesh(root,roundBox(w,h,rr(2,3),.05),wallM,x,h/2,z);addMesh(root,new THREE.ConeGeometry(w*.75,1,4),roofM,x,h+.5,z,{r:[0,Math.PI/4,0],s:[1,1,.7]});}
  addMesh(root,new THREE.PlaneGeometry(200,60),STD(0x6a5a4e),10,0,-30,{r:[-Math.PI/2,0,0],cast:false});
  const ves=addMesh(root,new THREE.ConeGeometry(40,30,32,1,true),new THREE.MeshBasicMaterial({color:0x4a3430,fog:false}),-38,12,-120,{cast:false});
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xff5a1a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));glow.position.set(-38,27,-118);glow.scale.setScalar(26);root.add(glow);
  const plume=particles(500,[-60,26,-140,-10,110,-100],0x4a3a36,5,{vel:[2.2,6,0],alpha:.5});root.add(plume);api.tick.push(plume.userData.tick);
  const ash=particles(600,[-4,-1,-10,24,14,5],0x9a928a,.06,{vel:[.6,-1.4,0],alpha:.7});root.add(ash);api.tick.push(ash.userData.tick);
  const emb=particles(80,[-4,-1,-12,24,14,0],0xff8a3a,.05,{vel:[.8,-.8,0],add:true,alpha:.8});root.add(emb);api.tick.push(emb.userData.tick);
  const sil=[];const sm=new THREE.MeshBasicMaterial({color:0x1a1210});for(let i=0;i<10;i++){const g=new THREE.Group();addMesh(g,new THREE.CapsuleGeometry(.18,.6,3,6),sm,0,.6,0,{cast:false});addMesh(g,new THREE.SphereGeometry(.15,8,6),sm,0,1.2,0,{cast:false});g.position.set(rr(-10,30),0,rr(-14,-9));g.userData.v=rr(1.2,2.4);root.add(g);sil.push(g);}
  api.tick.push((t,dt)=>{for(const g of sil){g.position.x+=g.userData.v*dt;g.position.y=Math.abs(Math.sin(t*8+g.position.z))*.1;if(g.position.x>34)g.position.x=-14;}});
  // the surge: a wall of ash that rolls in from the volcano side
  const surge=particles(900,[-20,-1,-6,0,12,4],0x6a5e58,1.6,{vel:[0,.4,0],alpha:.9});surge.visible=false;root.add(surge);api.props.surge=surge;api.tick.push(surge.userData.tick);
  api.props.surgeFront=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshBasicMaterial({color:0x4a3e38,transparent:true,opacity:.95,depthWrite:false}));api.props.surgeFront.visible=false;root.add(api.props.surgeFront);},
 pirates(root,rows,api,L){
  const wood=surf(L.rock),plankM=new THREE.MeshStandardMaterial({map:wood.map,normalMap:wood.normalMap,roughness:.8});
  const ship=new THREE.Group();root.add(ship);api.ship=ship;
  // move the hull blocks into the ship group so the deck can pitch
  if(api.rock){root.remove(api.rock);ship.add(api.rock);}
  // hull sides and rails
  const hullM=STD(0x4a2a18,{map:wood.map});addMesh(ship,roundBox(22,2.6,.3,.1),hullM,10,.62,api.Z+api.D/2+.1);addMesh(ship,roundBox(22,.18,.4,.06),STD(0xc8a040,{metalness:.6,roughness:.4}),10,1.9,api.Z+api.D/2+.15);
  for(let x=.5;x<20;x+=1)addMesh(ship,new THREE.CylinderGeometry(.05,.05,.8,6),STD(0x5a3a22),x,2.4,api.Z-api.D/2+.2);addMesh(ship,roundBox(20,.12,.18,.04),STD(0x6a4428),10,2.85,api.Z-api.D/2+.2);
  // yards, mast, nest
  for(const R of runs(rows,'=')){addMesh(ship,new THREE.CylinderGeometry(.14,.14,R.w+.4,10),STD(0x6a4428),R.c+R.w/2,cellY(R.r)+.86,api.Z,{r:[0,0,Math.PI/2]});
   addMesh(ship,new THREE.CylinderGeometry(.24,.24,R.w,10,1,false,0,Math.PI),STD(0xe8dcc0,{side:THREE.DoubleSide}),R.c+R.w/2,cellY(R.r)+.7,api.Z-.1,{r:[0,0,Math.PI/2]});}
  addMesh(ship,new THREE.CylinderGeometry(.22,.3,11,12),STD(0x5a3a22),9.5,6.5,api.Z-.55);
  const net=new THREE.Mesh(new THREE.PlaneGeometry(1,7,1,14),new THREE.MeshStandardMaterial({color:0x8a7050,wireframe:true}));net.position.set(9.5,5.5,api.Z+.2);ship.add(net);
  const nestM=STD(0x6a4428,{side:THREE.DoubleSide,map:wood.map});addMesh(ship,new THREE.CylinderGeometry(1.9,1.6,.4,20,1,true),nestM,9.9,8.8,api.Z);addMesh(ship,new THREE.TorusGeometry(1.9,.05,6,32),nestM,9.9,9.75,api.Z,{r:[Math.PI/2,0,0]});for(let a=0;a<12;a++){const q=a/12*Math.PI*2;if(Math.sin(q)>.5)continue;addMesh(ship,new THREE.CylinderGeometry(.035,.035,.8,5),nestM,9.9+Math.cos(q)*1.88,9.35,api.Z+Math.sin(q)*1.88);}
  // sails behind the mast catching the sunset
  const sailM=STD(0xf0e0c8,{side:THREE.DoubleSide,roughness:.9});for(const[y,w,h]of[[4.2,9,3.2],[7.3,7,2.6]]){const g=new THREE.PlaneGeometry(w,h,10,4);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.cos(p.getX(i)/w*Math.PI)*.9);g.computeVertexNormals();addMesh(ship,g,sailM,9.5,y,api.Z-1.6);}
  // ropes hang from the anchors
  api.ropes=[];each(rows,'o',(c,r)=>{const g=new THREE.Group();g.position.set(c+.5,cellY(r)+.9,api.Z+.35);ship.add(g);const len=5;const m=addMesh(g,new THREE.CylinderGeometry(.04,.04,len,6),STD(0xb89a6a),0,-len/2,0);addMesh(g,new THREE.SphereGeometry(.1,8,6),STD(0x8a6a42),0,-len,0);api.ropes.push({g,len,c,x:c+.5,y:cellY(r)+.9});});
  // the sea, the navy ship, gulls
  const sea=new THREE.MeshPhysicalMaterial({color:0x1a6a7a,roughness:.18,metalness:.2,clearcoat:1,clearcoatRoughness:.15});
  const seaG=new THREE.PlaneGeometry(400,200,120,60);const sp=seaG.attributes.position,s0=Float32Array.from(sp.array);const seaM=addMesh(root,seaG,sea,10,-.3,-60,{r:[-Math.PI/2,0,0],cast:false});
  api.tick.push(t=>{for(let i=0;i<sp.count;i++){const x=s0[i*3],y=s0[i*3+1];sp.setZ(i,Math.sin(x*.15+t*1.2)*.35+Math.sin(y*.21+t*.9+x*.05)*.3);}sp.needsUpdate=true;seaG.computeVertexNormals();});
  const navy=new THREE.Group();navy.position.set(30,0,-80);navy.scale.setScalar(.8);root.add(navy);addMesh(navy,roundBox(16,3,4,.6),STD(0x3a2a24,{map:wood.map}),0,1,0);addMesh(navy,roundBox(14,.6,4.2,.1),STD(0xc8a040),0,1.8,0);
  for(const x of[-4,1,5]){addMesh(navy,new THREE.CylinderGeometry(.2,.25,14,8),STD(0x3a2a1a),x,9,0);for(const y of[6,10,13])addMesh(navy,new THREE.PlaneGeometry(5-y*.15,2.6),STD(0xe8e0d0,{side:THREE.DoubleSide}),x,y,.3);}
  api.props.navy=navy;api.props.muzzles=[-6,-3,0,3,6].map(x=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffc060,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));s.position.set(x,1.4,2.3);s.scale.setScalar(4);navy.add(s);return s;});
  const gulls=[];for(let i=0;i<6;i++){const f=makeFlyer('gull');f.root.scale.setScalar(rr(1.6,2.4));f.root.position.set(rr(-10,30),rr(11,17),rr(-30,-8));f.v=rr(2,3.4);root.add(f.root);gulls.push(f);}
  api.tick.push((t,dt)=>{gulls.forEach((f,i)=>{f.root.position.x+=dt*f.v;f.root.position.y+=Math.sin(t*.8+i)*dt*.4;if(f.root.position.x>40)f.root.position.x=-20;f.root.rotation.z=Math.sin(t*.6+i)*.15;f.st.flap+=((Math.sin(t*.7+i*2)>.2?1:0)-f.st.flap)*Math.min(1,dt*3);f.update(dt);});});
  // shore crabs scuttle sideways along the back of the open decks (Blender beast kit), stopping now and then to wave a claw
  const crabs=[];for(const R of runs(rows,'#').filter(R=>R.w>=3&&R.r>0).sort((a,b)=>b.w-a.w).slice(0,4)){let lo=R.c+.35,hi=R.c+R.w-.35;
   for(let c=R.c;c<R.c+R.w;c++)if(rows[R.r-1][c]==='#'){if(c-R.c<(lo+hi)/2-R.c)lo=Math.max(lo,c+1.35);else hi=Math.min(hi,c-.35);}if(hi-lo<1)continue;
   const k=makeCrab(crabs.length%2?0xc8562e:0xa83a24);k.root.scale.setScalar(rr(1.2,1.55));k.root.rotation.y=-Math.PI/2;k.root.position.set(rr(lo,hi),cellY(R.r)+1,api.Z-api.D/2+.45);k.u={lo,hi,dir:Math.random()<.5?1:-1,pause:rr(0,2),sp:rr(.8,1.4)};root.add(k.root);crabs.push(k);}
  api.props.crabs=crabs;
  api.tick.push((t,dt)=>{for(const k of crabs){const u=k.u;if(u.pause>0){u.pause-=dt;k.st.walk+=(0-k.st.walk)*Math.min(1,dt*8);k.st.wave+=(1-k.st.wave)*Math.min(1,dt*3);if(u.pause<=0&&Math.random()<.5)u.dir*=-1;}
    else{k.st.walk+=(1-k.st.walk)*Math.min(1,dt*8);k.st.wave*=Math.exp(-dt*4);k.root.position.x+=u.dir*u.sp*dt;if(k.root.position.x>u.hi||k.root.position.x<u.lo){k.root.position.x=Math.min(u.hi,Math.max(u.lo,k.root.position.x));u.dir*=-1;}if(Math.random()<dt*.35)u.pause=rr(.8,2.4);}
    k.update(dt);}});
  // crew and barrels are made by the actors module
 },
 moon(root,rows,api,L){
  // crater pits: dark bowls under the gaps
  const pitM=STD(0x1a1a1a,{roughness:1});for(const R of runs(rows,'v'))if(R.r===9){addMesh(root,new THREE.SphereGeometry(R.w*.6,16,10,0,TAU,Math.PI/2,Math.PI/2),pitM,R.c+R.w/2,1.9,api.Z,{s:[1,1.6,1.3]});}
  // regolith plain, boulders, the Earth, the lunar module and the flag
  const reg=surf({a:'#4a4a48',b:'#8a8884',c:'#b0aea8',kind:'regolith',sd:41,bump:3});const regM=new THREE.MeshStandardMaterial({map:reg.map,normalMap:reg.normalMap,roughness:.95});
  const pg=new THREE.PlaneGeometry(240,80,90,30);const pp=pg.attributes.position;for(let i=0;i<pp.count;i++){const x=pp.getX(i),y=pp.getY(i);let h=Math.sin(x*.3)*.2+Math.sin(y*.4+x*.1)*.2;for(const[cx,cy,cr]of[[-8,10,4],[20,18,6],[5,25,3],[30,8,5]]){const d=Math.hypot(x-cx,y-cy)/cr;if(d<1.3)h+=d<1?-(1-d*d)*1.2:(1.3-d)*1.5;}pp.setZ(i,h);}pg.computeVertexNormals();
  const plain=addMesh(root,pg,regM,10,1.95,-40,{r:[-Math.PI/2,0,0],cast:false});scaleUV(pg,12);
  const bm=STD(0x6a6864,{map:reg.map,normalMap:reg.normalMap});for(let i=0;i<30;i++){const g=new THREE.IcosahedronGeometry(rr(.3,1.6),1);const p=g.attributes.position;for(let k=0;k<p.count;k++)p.setXYZ(k,p.getX(k)*rr(.8,1.2),p.getY(k)*rr(.6,.9),p.getZ(k)*rr(.8,1.2));g.computeVertexNormals();addMesh(root,g,bm,rr(-14,34),1.9,rr(-30,-4));}
  // stack of boulders on the ridge
  for(let y=2;y<9;y+=.7)addMesh(root,new THREE.IcosahedronGeometry(rr(.7,1),1),bm,10+rr(-.3,.3),y,api.Z-1.3);
  const earthC=document.createElement('canvas');earthC.width=256;earthC.height=128;const ex=earthC.getContext('2d');ex.fillStyle='#1a4a9a';ex.fillRect(0,0,256,128);for(let i=0;i<40;i++){ex.fillStyle=i%3?'rgba(60,120,60,.9)':'rgba(180,150,90,.9)';ex.beginPath();ex.ellipse(rr(0,256),rr(20,108),rr(6,30),rr(4,16),rr(0,3),0,TAU);ex.fill();}for(let i=0;i<70;i++){ex.fillStyle='rgba(255,255,255,.7)';ex.beginPath();ex.ellipse(rr(0,256),rr(0,128),rr(4,26),rr(1,4),0,0,TAU);ex.fill();}
  const et=new THREE.CanvasTexture(earthC);et.colorSpace=THREE.SRGBColorSpace;const earth=addMesh(root,new THREE.SphereGeometry(9,48,32),new THREE.MeshStandardMaterial({map:et,roughness:.6,emissive:0x0a1a3a}),48,48,-200,{cast:false});api.tick.push((t)=>{earth.rotation.y=t*.02;});
  const lm=new THREE.Group();lm.position.set(3.5,2,-7);root.add(lm);const foil=STD(0xd8a840,{metalness:.9,roughness:.35});const grey=STD(0xb8b8b4,{metalness:.4,roughness:.5});
  addMesh(lm,new THREE.CylinderGeometry(1.6,1.6,1.4,8),foil,0,1.6,0);for(let i=0;i<4;i++){const a=i/4*TAU+Math.PI/4;addMesh(lm,new THREE.CylinderGeometry(.06,.06,2.6,6),grey,Math.cos(a)*1.9,1,Math.sin(a)*1.9,{r:[Math.sin(a)*.5,0,-Math.cos(a)*.5]});addMesh(lm,new THREE.CylinderGeometry(.35,.4,.1,12),grey,Math.cos(a)*2.5,0,Math.sin(a)*2.5);}
  const asc=new THREE.Group();asc.position.y=2.3;lm.add(asc);addMesh(asc,new THREE.DodecahedronGeometry(1.2,0),grey,0,.8,0,{s:[1.2,.9,1]});addMesh(asc,new THREE.BoxGeometry(.5,.5,.1),STD(0x101010),0,.9,1.15);addMesh(asc,new THREE.CylinderGeometry(.05,.05,1,6),grey,.6,2,0);
  api.props.ascent=asc;api.props.lm=lm;
  const flag=new THREE.Group();flag.position.set(7,2,-5);root.add(flag);addMesh(flag,new THREE.CylinderGeometry(.03,.03,2.4,6),grey,0,1.2,0);const fc=document.createElement('canvas');fc.width=76;fc.height=40;const fx=fc.getContext('2d');for(let i=0;i<13;i++){fx.fillStyle=i%2?'#ffffff':'#b22234';fx.fillRect(0,i*40/13,76,40/13);}fx.fillStyle='#3c3b6e';fx.fillRect(0,0,30,21.5);
  const ftx=new THREE.CanvasTexture(fc);ftx.colorSpace=THREE.SRGBColorSpace;addMesh(flag,new THREE.PlaneGeometry(1.4,.75),new THREE.MeshStandardMaterial({map:ftx,side:THREE.DoubleSide}),.7,2,0);addMesh(flag,new THREE.CylinderGeometry(.02,.02,1.4,5),grey,.7,2.38,0,{r:[0,0,Math.PI/2]});api.props.flag=flag;
  const dust=particles(120,[-2,1.8,-4,22,4,3],0xb0aea8,.05,{vel:[.05,.02,0],alpha:.4});root.add(dust);api.tick.push(dust.userData.tick);},
 home(root,rows,api,L){
  // night museum hall: arches, exhibits, spotlights; exhibits echo every era
  const wallT=surf({a:'#8a7e6c',b:'#b4a890',c:'#cfc4ac',kind:'brick',sd:51,bump:1.2});const wallM=new THREE.MeshStandardMaterial({color:0xb0a490,map:wallT.map,normalMap:wallT.normalMap,roughness:.9});
  addMesh(root,roundBox(40,16,.5,.1),wallM,10,8,-7);addMesh(root,roundBox(40,.4,.7,.05),STD(0x6a5a44),10,9.6,-6.7);addMesh(root,roundBox(40,.6,.7,.05),STD(0x3a3028),10,2.2,-6.7);
  for(const x of[1,6.1,10.3,14.5,19]){const w=new THREE.SpotLight(0xffd8a8,40,14,.6,.8,1.4);w.position.set(x,11,-2);w.target.position.set(x,6,-7);root.add(w,w.target);}
  // museum banner for the gallery
  {const bc=document.createElement('canvas');bc.width=512;bc.height=96;const bx=bc.getContext('2d');bx.fillStyle='#2a1a30';bx.fillRect(0,0,512,96);bx.fillStyle='#e8c070';bx.font='bold 40px serif';bx.textAlign='center';bx.fillText('HALL OF MOMENTS',256,62);const bt=new THREE.CanvasTexture(bc);bt.colorSpace=THREE.SRGBColorSpace;addMesh(root,new THREE.PlaneGeometry(6,1.1),new THREE.MeshStandardMaterial({map:bt,roughness:.8}),10,8.3,-6.7);}
  for(let i=0;i<5;i++){const x=1.5+i*4.3;addMesh(root,new THREE.CylinderGeometry(.3,.34,9,16),STD(0xd8d2c4),x,6,-6.4);}
  const bone=new THREE.MeshStandardMaterial({color:0xe8dcc0,roughness:.6});
  const skel=makeRex();skel.st.mode='idle';skel.root.traverse(o=>{if(o.isMesh)o.material=bone;});skel.root.position.set(4,1,-4.5);skel.root.scale.setScalar(.85);skel.update(.1,0);root.add(skel.root);api.props.skel=skel;
  const mm=makeMammoth();mm.root.position.set(12.4,1,-4.8);mm.root.scale.setScalar(.8);mm.update(.1,0);root.add(mm.root);
  const fr=document.createElement('canvas');fr.width=256;fr.height=160;const fx=fr.getContext('2d');fx.fillStyle='#8a2a1e';fx.fillRect(0,0,256,160);fx.fillStyle='#1a1410';fx.fillRect(14,14,228,132);fx.fillStyle='#c8a050';for(let i=0;i<6;i++){fx.beginPath();fx.arc(40+i*36,80+Math.sin(i)*20,14,0,TAU);fx.fill();}fx.fillStyle='#e8d8b0';fx.font='italic 16px serif';fx.fillText('CAVE CANEM',80,140);
  const frt=new THREE.CanvasTexture(fr);frt.colorSpace=THREE.SRGBColorSpace;addMesh(root,new THREE.PlaneGeometry(3,1.9),new THREE.MeshStandardMaterial({map:frt,roughness:.9}),8.2,5.2,-6.7);
  const glass=new THREE.MeshPhysicalMaterial({color:0xdff0ff,transmission:.9,roughness:.05,thickness:.1,transparent:true,opacity:.35});
  addMesh(root,new THREE.CylinderGeometry(.35,.35,1.4,16),glass,15.5,3.1,-5);addMesh(root,new THREE.CylinderGeometry(.12,.35,.4,16),glass,16.3,3.1,-5,{r:[0,0,-Math.PI/2]});addMesh(root,roundBox(.8,.3,.25,.05),STD(0x6a4428),15.5,2.9,-5);addMesh(root,new THREE.PlaneGeometry(.6,.5),STD(0xf4ecd8,{side:THREE.DoubleSide}),15.5,3.3,-5);
  addMesh(root,roundBox(1,2.4,1,.05),STD(0x2a2a30),15.5,1.2,-5);
  addMesh(root,roundBox(1,2.2,1,.05),STD(0x2a2a30),18.6,1.1,-5);addMesh(root,new THREE.DodecahedronGeometry(.35,1),STD(0x8a8884,{roughness:1}),18.6,2.5,-5);addMesh(root,roundBox(1,1,1,.02),glass,18.6,2.7,-5);
  for(const x of[4,8.2,12.4,15.5,18.6]){const sl=new THREE.SpotLight(0xffe6c0,60,16,.48,.55,1.2);sl.position.set(x,10,-1);sl.target.position.set(x,2,-5);sl.castShadow=x===4;root.add(sl,sl.target);}
  const dust=particles(160,[-2,0,-6,22,11,3],0xffe8c0,.03,{vel:[.05,.05,0],add:true,alpha:.5});root.add(dust);api.tick.push(dust.userData.tick);},
};
