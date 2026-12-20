// PRESS AGAIN - the 3D dioramas. Each era is one fixed screen: the 20 x 11 playfield is built as bevelled blocks with
// procedural textures on the z = 0 plane, and a deep backdrop of props, skies, light and weather behind it.
import * as THREE from '../vendor/three.module.min.js';
import {roundBox} from '../js/kit3d/rbox.js';
import {COLS,ROWS} from './physics.js';
import {makeRex,makeMammoth,makeCat,makeFlyer,makeCrab,beastGeo} from './beasts.js';
import {iceMat,snowMat,snowTex,lavaTex,deckTex,marbleFloorTex,wainscotTex,frescoTex,earthTex,puffTex,bandTex,coneTex,rim} from './tex.js';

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
  h[j*N+i]=hh;const t=Math.max(0,Math.min(1,v));col.copy(A).lerp(B,t);if(t>.72)col.lerp(Cc,(t-.72)/.28);col.convertLinearToSRGB(); // the canvas holds sRGB bytes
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
 uniforms:{uT:{value:new C(top)},uM:{value:new C(mid)},uB:{value:new C(bot)},uS:{value:sunDir.clone().normalize()},uSC:{value:new C(sunCol)},uStars:{value:stars},uSf:{value:stars<1?.12:-2}},
 vertexShader:'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:'uniform vec3 uT,uM,uB,uS,uSC;uniform float uStars,uSf;varying vec3 vD;float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}void main(){float y=vD.y;vec3 c=y>0.?mix(uM,uT,pow(clamp(y*1.6,0.,1.),.7)):mix(uM,uB,clamp(-y*3.,0.,1.));float s=max(0.,dot(vD,uS));c+=uSC*(pow(s,600.)*4.+pow(s,24.)*.35+pow(s,4.)*.12);if(uStars>0.){vec3 p=vD*210.,q=floor(p);float pick=step(.986,h(q)),tw=h(q+1.),d=length(fract(p)-.5);float st=pick*smoothstep(.34*(.35+tw*.65),0.,d);vec3 tint=mix(vec3(1.,.86,.7),vec3(.75,.86,1.),h(q+2.));c+=tint*st*uStars*(.5+tw)*smoothstep(uSf,uSf+.35,y);}gl_FragColor=vec4(c,1.);}'});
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
 // a shaft of light so the Moment can be found anywhere on the screen, and two rings that orbit the button and
 // spin up when Wren is close enough to press it
 const beam=new THREE.Mesh(new THREE.PlaneGeometry(.95,6),new THREE.MeshBasicMaterial({map:coneTex(),color:MAGENTA,transparent:true,opacity:.25,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}));beam.rotation.z=Math.PI;beam.position.y=3.7;beam.renderOrder=3;g.add(beam);
 const ringM=new THREE.MeshBasicMaterial({color:0xff7ad2,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),orb=[];
 for(const[r,tilt,sp]of[[.4,1.15,1.6],[.5,-.9,-1.1]]){const o=new THREE.Group();o.position.y=.74;const t=new THREE.Mesh(new THREE.TorusGeometry(r,.011,6,48),ringM);t.rotation.x=tilt;o.add(t);const bead=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),ringM);bead.position.set(r,0,0);t.add(bead);g.add(o);orb.push({o,sp});}
 let k=0;const anim=(T,dt,near,pressed)=>{k+=((near?1:0)-k)*Math.min(1,dt*5);const p=pressed?1:0;for(const q of orb){q.o.rotation.y+=dt*q.sp*(1+k*2.5+p*6);q.o.scale.setScalar(1+k*.3+p*.5);}ringM.opacity=.55+k*.35+Math.sin(T*3)*.1;beam.material.opacity=.2+Math.sin(T*2.2)*.06+k*.22+p*.4;beam.scale.x=1+k*.5+p*1.5;};
 g.userData={btn,btnM,light,halo,label:{c,x,tex,pl},beam,anim};return g;}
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
 cretaceous:{sky:[0x5a74b0,0xffc890,0x7a4a34],sun:[0xffc890,3.0],sunDir:[-.5,.55,.65],hemi:[0xffe0b8,0x5a4030,.8],fill:[0xa8c0ff,.35],fog:[0xe6ad7e,.0105],exp:1.05,stars:0,
  rock:{a:'#5e3122',b:'#96573a',c:'#c08a62',kind:'rock',sd:4},uv:.2,cap:0x5a8a32,grade:{tint:0xfff2e4,saturation:1.12,warm:.1}},
 iceage:{sky:[0x050f2a,0x2c5c96,0x86b4dc],sun:[0xe4eeff,2.5],sunDir:[.38,.6,.7],hemi:[0xa8d0ff,0x3a5a8a,.95],fill:[0x9fd0ff,.4],fog:[0x4f82b8,.0085],exp:1.08,stars:.75,
  rock:{a:'#3a4458',b:'#6a7890',c:'#a4b4cc',kind:'rock',sd:9},uv:.2,cap:null,grade:{tint:0xe8f2ff,saturation:1.1,warm:-.08}},
 pompeii:{sky:[0x1c181e,0xb4623e,0x3a2c2a],sun:[0xffb478,2.7],sunDir:[-.45,.5,.72],hemi:[0xffc8a0,0x4a3838,.75],fill:[0x8fa8d8,.5],fog:[0x8a6a5c,.008],exp:1.05,stars:0,
  rock:{a:'#84735f',b:'#b8a58c',c:'#dccbb0',kind:'brick',sd:5,bump:1.6},uv:.11,cap:0x8f8a84,grade:{tint:0xffece0,saturation:1.0,warm:.08}},
 pirates:{sky:[0x243a78,0xff9a5a,0x1e5066],sun:[0xffc890,3.1],sunDir:[.55,.45,.75],hemi:[0xffd8b0,0x4a6a7a,1.1],fill:[0x9ac0ff,.3],fog:[0xe8a080,.006],exp:1.15,stars:0,
  rock:{a:'#3a2414',b:'#6a4428',c:'#8a5a34',kind:'planks',sd:6},cap:null,grade:{tint:0xfff0e4,saturation:1.15,warm:.08}},
 moon:{sky:[0x000000,0x020204,0x000000],sun:[0xffffff,4.4],sunDir:[-.75,.34,.56],hemi:[0x6a7088,0x202020,.14],fill:[0x7a90c0,.22],fog:null,exp:1.0,stars:1.5,
  rock:{a:'#55545a',b:'#8a8884',c:'#b8b6b0',kind:'regolith',sd:11,bump:1.8},uv:.16,cap:0x9a9894,grade:{tint:0xffffff,saturation:.7,warm:0}},
 home:{sky:[0x0a0e1a,0x141a2a,0x0a0a10],sun:[0xffe2c4,1.7],sunDir:[.3,.8,.5],hemi:[0xd8ccb8,0x4a3a2c,1.25],fill:[0xffe0c0,.35],fog:[0x101420,.006],exp:1.3,stars:0,
  rock:{a:'#3a2416',b:'#5e3c22',c:'#7a5230',kind:'planks',sd:2,bump:1.5},uv:.16,cap:null,grade:{tint:0xfff4e8,saturation:1.02,warm:.04}},
 title:null};

/* ================= build an era ================= */
export function buildEra(scene,era,o={}){const L=LOOK[era.id],root=new THREE.Group();scene.add(root);seed=era.id.length*997+13;
 const rows=era.map,api={root,tick:[],actors:{},cells:new Map(),props:{}};
 // sky, light, fog
 const sd=new V(...L.sunDir).normalize();root.add(skyDome(L.sky[0],L.sky[1],L.sky[2],sd,L.sun[0],L.stars||0));
 const hemi=new THREE.HemisphereLight(L.hemi[0],L.hemi[1],L.hemi[2]);root.add(hemi);
 const sun=new THREE.DirectionalLight(L.sun[0],L.sun[1]);sun.position.copy(sd).multiplyScalar(40).add(new V(10,5,0));sun.target.position.set(10,5,0);sun.castShadow=true;
 const sc=sun.shadow.camera;sc.left=-16;sc.right=16;sc.top=14;sc.bottom=-14;sc.near=1;sc.far=90;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;root.add(sun,sun.target);
 api.sun=sun;api.sunDir=sd;
 // a soft light from the camera side keeps the faces that look at the player readable
 if(L.fill){const fl=new THREE.DirectionalLight(L.fill[0],L.fill[1]);fl.position.set(13,10,30);fl.target.position.set(10,5,0);root.add(fl,fl.target);}
 scene.fog=L.fog?new THREE.FogExp2(L.fog[0],L.fog[1]):null;scene.background=new C(L.sky[1]);
 // ---- playfield blocks
 const tx=surf(L.rock),rockM=new THREE.MeshStandardMaterial({map:tx.map,normalMap:tx.normalMap,normalScale:new THREE.Vector2(1,1),roughness:.9,vertexColors:true});
 const D=era.id==='pirates'?3.2:2.6,Z=.7-D/2;api.D=D;api.Z=Z;
 const solidChars=era.id==='iceage'?'#':era.id==='pompeii'?'#':'#';
 const blocks=[];for(const R of rects(rows,solidChars)){const g=roundBox(R.w,R.h,D,.14);const k=.86+rnd()*.2;blocks.push([g,M4(R.c+R.w/2,cellY(R.r+R.h-1)+R.h/2,Z),new C(k,k,k)]);}
 if(blocks.length){const tm=merge(blocks);scaleUV(tm,L.uv??.5);const m=new THREE.Mesh(tm,rockM);m.castShadow=m.receiveShadow=true;root.add(m);api.rock=m;}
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
function addMesh(p,g,m,x,y,z,o={}){const me=new THREE.Mesh(g,m);me.position.set(x,y,z);if(o.r)me.rotation.set(...o.r);if(o.s)me.scale.set(...(Array.isArray(o.s)?o.s:[o.s,o.s,o.s]));me.castShadow=o.cast!==false;me.receiveShadow=o.recv!==false;p.add(me);return me;}
function frond(len,w,col){const g=new THREE.PlaneGeometry(w,len,1,6);g.translate(0,len/2,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)/len;p.setZ(i,-t*t*len*.55);p.setX(i,p.getX(i)*(1-t*.85)*(.6+Math.sin(t*Math.PI)*.8));}g.computeVertexNormals();return g;}
function fernTuft(p,x,y,z,s,col,n=9){const mat=STD(col,{side:THREE.DoubleSide,roughness:.8});const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);for(let i=0;i<n;i++){const f=new THREE.Mesh(frond(1,.32),mat);f.rotation.set(0,i/n*TAU+rr(-.2,.2),0);f.rotateX(-rr(.35,.9));f.castShadow=true;g.add(f);}p.add(g);return g;}
function conifer(p,x,y,z,h,col,snow){const g=new THREE.Group();g.position.set(x,y,z);addMesh(g,new THREE.CylinderGeometry(.08*h/4,.14*h/4,h*.4,6),STD(0x4a3020),0,h*.2,0);const m=STD(col);for(let i=0;i<4;i++){const c=addMesh(g,new THREE.ConeGeometry(h*.22*(1-i*.17),h*.38,9),m,0,h*.35+i*h*.17,0);if(snow){addMesh(g,new THREE.ConeGeometry(h*.19*(1-i*.17),h*.14,9),snow,0,h*.47+i*h*.17,0);}}p.add(g);return g;}
function mountains(p,z,n,h,col,y0=0,snow=null,sd=1){seed=sd;const shape=new THREE.Shape();const W=z*-1.6+60;shape.moveTo(-W,y0-20);let x=-W;shape.lineTo(-W,y0);while(x<W+30){x+=rr(8,22);shape.lineTo(x,y0+h*rr(.3,1));x+=rr(6,18);shape.lineTo(x,y0+h*rr(.05,.4));}shape.lineTo(W+30,y0-20);
 const g=new THREE.ShapeGeometry(shape);const m=addMesh(p,g,new THREE.MeshBasicMaterial({color:col,fog:true}),10,0,z,{cast:false});m.receiveShadow=false;return m;}
/** a drifting sheet of mist, cloud or foam: a soft band that slides sideways and wraps */
function band(root,api,x,y,z,w,h,col,op,o={}){const t=bandTex(o.sd||1).clone();t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,color:col,transparent:true,opacity:op,depthWrite:false,fog:o.fog??false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending}));
 m.position.set(x,y,z);if(o.r)m.rotation.set(...o.r);m.renderOrder=o.order??2;root.add(m);const sp=o.speed??.01,ph=rnd()*6;api.tick.push(tt=>{t.offset.x=tt*sp;m.material.opacity=op*(.8+.2*Math.sin(tt*.4+ph));});return m;}
/** a looping ballistic emitter (spray off the hull, a lava fountain, sparks): every particle is launched again each period */
function fountain(n,o){const P=new Float32Array(n*3),Vv=new Float32Array(n*3),S=new Float32Array(n);const b=o.box,v=o.vel,sv=o.spread||[1,1,1];
 for(let i=0;i<n;i++){P[i*3]=rr(b[0],b[3]);P[i*3+1]=rr(b[1],b[4]);P[i*3+2]=rr(b[2],b[5]);Vv[i*3]=v[0]+rr(-1,1)*sv[0];Vv[i*3+1]=v[1]+rr(-1,1)*sv[1];Vv[i*3+2]=v[2]+rr(-1,1)*sv[2];S[i]=rnd();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aV',new THREE.BufferAttribute(Vv,3));g.setAttribute('aS',new THREE.BufferAttribute(S,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{uT:{value:0},uC:{value:new C(o.col)},uSz:{value:o.size||.1},uG:{value:o.g??9},uP:{value:o.period||3},uJ:{value:o.jitter??1},uA:{value:o.alpha??.8},uL:{value:o.life||o.period||3}},
  vertexShader:'attribute vec3 aV;attribute float aS;uniform float uT,uSz,uG,uP,uJ,uL;varying float vA;void main(){float t=mod(uT+aS*uP*uJ,uP);vec3 p=position+aV*t;p.y-=.5*uG*t*t;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float k=clamp(t/uL,0.,1.);gl_PointSize=uSz*(.5+aS)*(1.+k)*300./-mv.z;vA=(1.-k)*smoothstep(0.,.06,k);}',
  fragmentShader:'uniform vec3 uC;uniform float uA;varying float vA;void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.1,length(d));gl_FragColor=vec4(uC,a*uA*vA);}'});
 const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.userData.tick=t=>{m.uniforms.uT.value=t;};return pts;}
/** glints that flash on and off: frost on snow, wet wood, mica in the dust. pts: flat array of positions */
function sparkles(pts,col,size,rate=1){const n=pts.length/3,S=new Float32Array(n);for(let i=0;i<n;i++)S[i]=rnd();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pts),3));g.setAttribute('aS',new THREE.BufferAttribute(S,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uC:{value:new C(col)},uSz:{value:size},uR:{value:rate}},
  vertexShader:'attribute float aS;uniform float uT,uSz,uR;varying float vA;void main(){vA=pow(max(0.,sin(uT*uR*(1.2+aS*2.6)+aS*61.)),18.);vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uSz*(.6+aS*.8)*(.4+vA)*300./-mv.z;}',
  fragmentShader:'uniform vec3 uC;varying float vA;void main(){vec2 d=abs(gl_PointCoord-.5);float core=smoothstep(.22,0.,length(d)),ray=max(0.,1.-d.x*d.y*160.)*smoothstep(.5,.05,max(d.x,d.y));gl_FragColor=vec4(uC,(core+ray*.7)*vA);}'});
 const p=new THREE.Points(g,m);p.frustumCulled=false;p.userData.tick=t=>{m.uniforms.uT.value=t;};return p;}
/** colour a merged geometry by height: low colour at y0, high colour at y1, with a little noise */
function tintByHeight(g,y0,y1,lo,hi,noise=.08){const p=g.attributes.position,c=g.attributes.color,A=new C(lo),B=new C(hi),t=new C();for(let i=0;i<p.count;i++){const k=Math.max(0,Math.min(1,(p.getY(i)-y0)/(y1-y0)));t.copy(A).lerp(B,k*k*(3-2*k)).multiplyScalar(1+(rnd()-.5)*noise);c.setXYZ(i,t.r,t.g,t.b);}c.needsUpdate=true;return g;}
const topOpen=(rows,c,r,set='#')=>set.includes(rows[r][c])&&!(r>0&&'#IC'.includes(rows[r-1][c]));
const botOpen=(rows,c,r)=>r<ROWS-1&&!'#IC~'.includes(rows[r+1][c]);
function canvasTex(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}

/** a surf() texture set re-scaled: rep is repeats per tile (roundBox UVs run at 4 per tile) */
function surfAt(o,rep){const t=surf(o),m=t.map.clone(),n=t.normalMap.clone();m.repeat.set(rep/4,rep/4);n.repeat.set(rep/4,rep/4);m.needsUpdate=n.needsUpdate=true;return{map:m,normalMap:n};}

/** a weathered boulder: an icosphere pushed in and out by smooth lumps that agree on every shared corner (so no seams
    open between faces), flattened underneath and faceted like broken basalt */
function boulder(r,sd){const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position,a=[];seed=sd*7+3;for(let i=0;i<5;i++)a.push([rr(-1,1),rr(-1,1),rr(-1,1),rr(1.5,3.5),rr(0,TAU)]);
 const sx=rr(.85,1.25),sz=rr(.85,1.25);for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k);let h=1;for(const[u,v,w,f,ph]of a)h+=Math.sin((x*u+y*v+z*w)*f+ph)*.07;
  const yy=y<-.25?-.25-(-.25-y)*.25:y;p.setXYZ(k,x*h*r*sx,yy*h*r*.72,z*h*r*sz);}g.computeVertexNormals();return g;}
const ERA_BUILD={
 cretaceous(root,rows,api,L){
  // fern platforms: a mossy branch with fronds, and vines that hang and sway beneath
  const bark=STD(0x5a3a22),leaf=0x3f7a2a,vines=[];
  for(const R of runs(rows,'=')){const y=cellY(R.r)+.78;addMesh(root,new THREE.CylinderGeometry(.16,.2,R.w+.3,8),bark,R.c+R.w/2,y,api.Z,{r:[0,0,Math.PI/2]});
   addMesh(root,roundBox(R.w+.2,.2,1.2,.08),STD(0x4a7a2a),R.c+R.w/2,y+.12,api.Z);for(let k=0;k<R.w*2;k++)fernTuft(root,R.c+.25+k*.5,y+.15,api.Z+rr(-.4,.4),rr(.35,.55),leaf,6);
   for(let k=0;k<R.w+1;k++){if(rnd()<.35)continue;const len=rr(.5,1.5),g=new THREE.Group();g.position.set(R.c+.2+rnd()*(R.w-.4),y-.12,api.Z+rr(-.5,.1));root.add(g);addMesh(g,new THREE.CylinderGeometry(.018,.012,len,4),STD(0x3a5a22),0,-len/2,0,{cast:false});
    for(let q=0;q<len*5;q++)addMesh(g,new THREE.SphereGeometry(.06,5,4),STD(q%2?0x4a8a32:0x6a9a3a),rr(-.05,.05),-q/5-.1,rr(-.04,.04),{s:[1,.5,.6],cast:false});g.userData.ph=rnd()*6;vines.push(g);}}
  api.tick.push(t=>{for(const g of vines)g.rotation.z=Math.sin(t*1.1+g.userData.ph)*.09;});
  // the rock spire under the Moment, behind the playfield so it does not block
  const sp=api.Z-1.6;const spireM=new THREE.MeshStandardMaterial({map:surf(L.rock).map,normalMap:surf(L.rock).normalMap,roughness:.9});
  let bx=9.5,by=9;each(rows,'B',(c,r)=>{bx=c+.5;by=cellY(r);});addMesh(root,new THREE.CylinderGeometry(1.1,2.2,by-.6,9,6),spireM,bx,(by-.6)/2,sp);
  // valley floor ferns, cycads and horsetails, the hollow log
  for(let i=0;i<16;i++)fernTuft(root,rr(3.2,16.8),1,api.Z+rr(-1.1,.8),rr(.4,.85),i%3?0x4a8a32:0x5a7a28,8);
  for(let i=0;i<22;i++){const x=rr(3.2,16.8),h=rr(.5,1.3);addMesh(root,new THREE.CylinderGeometry(.02,.035,h,5),STD(i%2?0x6a9a42:0x5a8a3a),x,1+h/2,api.Z-rr(.6,1.2),{r:[rr(-.08,.08),0,rr(-.1,.1)],cast:false});}
  each(rows,'H',(c,r)=>{const lg=new THREE.Group();lg.position.set(c+.5,1.42,api.Z);root.add(lg);const g=new THREE.CylinderGeometry(.62,.66,2.4,14,1,true);addMesh(lg,g,STD(0x6a4a2a,{side:THREE.DoubleSide}),0,0,0,{r:[0,0,Math.PI/2]});
   addMesh(lg,new THREE.TorusGeometry(.62,.06,6,16),STD(0x8a6a42),1.2,0,0,{r:[0,Math.PI/2,0]});addMesh(lg,new THREE.TorusGeometry(.62,.06,6,16),STD(0x8a6a42),-1.2,0,0,{r:[0,Math.PI/2,0]});
   for(let k=0;k<5;k++)fernTuft(lg,rr(-1,1),.55,rr(-.3,.3),.3,0x5a9a3a,5);for(let k=0;k<7;k++)addMesh(lg,new THREE.SphereGeometry(rr(.08,.16),6,5),STD(0x6a8a3a,{roughness:1}),rr(-1.1,1.1),.6,rr(-.2,.4),{s:[1.4,.4,1.2],cast:false});api.props.log=lg;});
  // background: tree ferns, conifers, mesas and a distant smoking volcano
  for(let i=0;i<26;i++){const x=rr(-14,34),z=rr(-26,-6);if(i%3===0)conifer(root,x,0,z,rr(5,11),0x2a4a22);else{const tr=new THREE.Group();tr.position.set(x,0,z);root.add(tr);const h=rr(2.5,5);addMesh(tr,new THREE.CylinderGeometry(.18,.28,h,7),STD(0x4a3422),0,h/2,0);fernTuft(tr,0,h,0,rr(1.1,1.6),0x3a6a26,11);}}
  addMesh(root,new THREE.PlaneGeometry(200,60),STD(0x6a4a2e),10,0,-30,{r:[-Math.PI/2,0,0],cast:false});
  mountains(root,-90,1,26,0xb0785a,0,null,3);mountains(root,-60,1,14,0x8a5a42,0,null,7);
  const vol=addMesh(root,new THREE.ConeGeometry(28,34,24,1,true),new THREE.MeshBasicMaterial({color:0x7a4a3a}),-50,14,-150,{cast:false});
  const smoke=particles(220,[-62,30,-160,-38,90,-140],0x6a5a5a,2.4,{vel:[1.5,4,0],alpha:.35});root.add(smoke);api.tick.push(smoke.userData.tick);
  const spores=particles(160,[-2,0,-6,22,12,4],0xfff0b0,.05,{vel:[.2,.15,0],add:true,alpha:.6});root.add(spores);api.tick.push(spores.userData.tick);
  // morning mist lies in the valley in layers, thinner toward the camera; warm shafts of light fall through it
  band(root,api,10,2.2,-28,90,9,0xffe0c0,.5,{sd:1,speed:.004});band(root,api,8,1.6,-16,70,6,0xffe8cc,.42,{sd:2,speed:-.006});band(root,api,12,1.5,-7,50,4.2,0xfff0d8,.36,{sd:3,speed:.009});
  band(root,api,10,1.5,api.Z-1.5,30,2.6,0xfff4e0,.3,{sd:4,speed:-.012});band(root,api,10,1.25,api.Z+api.D/2+.6,30,1.5,0xfff4e0,.2,{sd:5,speed:.016,order:4});
  for(let i=0;i<5;i++){const m=addMesh(root,new THREE.PlaneGeometry(rr(1.6,3.2),26),new THREE.MeshBasicMaterial({map:coneTex(),color:0xffd9a0,transparent:true,opacity:rr(.1,.2),depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),rr(-2,22),9,rr(-12,-4),{r:[0,0,-.62],cast:false,recv:false});m.renderOrder=2;const ph=rnd()*6,o0=m.material.opacity;api.tick.push(t=>{m.material.opacity=o0*(.7+.3*Math.sin(t*.5+ph));});}
  // dark fern fronds in the near corners frame the valley
  for(const[x,s]of[[-.6,1.5],[1.2,1.0],[18.9,1.1],[20.7,1.6]]){const f=fernTuft(root,x,-.3,api.Z+api.D/2+1.3,s,0x1f3a16,9);f.traverse(o=>{if(o.isMesh)o.castShadow=false;});}
  // pterosaurs from the Blender kit: they glide in wide loops behind the valley and flap now and then
  const pts=[];for(let i=0;i<4;i++){const f=makeFlyer('ptero');const k=i/4;f.root.scale.setScalar(i?rr(1.4,2.2):1.2);f.u={r:rr(14,26),c:[rr(0,20),rr(10,17),rr(-55,-28)],sp:rr(.08,.14)*(i%2?1:-1),a:k*6.28,h:rr(1,3)};root.add(f.root);pts.push(f);}
  api.tick.push((t,dt)=>{for(const f of pts){const u=f.u;u.a+=u.sp*dt;const x=u.c[0]+Math.cos(u.a)*u.r,z=u.c[2]+Math.sin(u.a)*u.r*.45,y=u.c[1]+Math.sin(u.a*2.3)*u.h;
   const dx=-Math.sin(u.a)*u.sp,dz=Math.cos(u.a)*u.sp*.45;f.root.position.set(x,y,z);f.root.rotation.set(Math.sin(u.a*2.3)*.12,-Math.atan2(dz,dx),-Math.sign(u.sp)*.25);
   f.st.flap+=((Math.sin(t*.4+u.a*3)>.55?1:0)-f.st.flap)*Math.min(1,dt*2);f.update(dt);}});
  // the tyrannosaur
  each(rows,'T',(c,r)=>{const rex=makeRex();rex.root.position.set(c+.5,cellY(r),api.Z-.2);root.add(rex.root);api.actors.rex=rex;});},

 iceage(root,rows,api,L){const D=api.D,Z=api.Z;
  // glacier ice lit from inside: the walkable ice, the fractured blocks that give way, the pale shelves, the icicles
  const iceM=iceMat({cracks:.3,frost:.45,sd:5}),crackM=iceMat({cracks:1,frost:.12,sd:8,glow:0x3aa0e0,glowK:.8}),ledgeM=iceMat({cracks:.18,frost:.85,sd:6,glowK:.7}),icicleM=iceMat({cracks:.08,frost:.3,sd:6,alpha:.86,glowK:1,rimK:.9}),snowM=snowMat({vc:true});
  const ib=[];for(const R of rects(rows,'I')){const g=roundBox(R.w,R.h,D,.12);ib.push([g,M4(R.c+R.w/2,cellY(R.r+R.h-1)+R.h/2,Z)]);}
  if(ib.length){const g=merge(ib);scaleUV(g,.075);const m=new THREE.Mesh(g,iceM);m.castShadow=m.receiveShadow=true;root.add(m);}
  // cracking ice: one mesh per cell so each can fall
  api.cracks=[];{const cg=roundBox(.98,1,D,.1).clone();scaleUV(cg,.09);each(rows,'C',(c,r)=>{const m=addMesh(root,cg,crackM,c+.5,cellY(r)+.5,Z);api.cells.set(c+','+r,m);api.cracks.push(m);});}
  // snow: deep caps with drifts on the rock, a rounded lip hanging over the front edge, dustings on the ice shelves
  const sn=[],ic=[],glint=[];
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const top=cellY(r)+1;
   if(topOpen(rows,c,r)){const k=.9+rnd()*.14,col=new C(k,k,k*1.02);sn.push([roundBox(1.1,.3,D+.18,.13),M4(c+.5,top+.04,Z),col]);sn.push([roundBox(1.1,.34,.36,.15),M4(c+.5,top-.03,Z+D/2+.03),col]);
    for(let q=0;q<3;q++){const s=rr(.3,.62);sn.push([new THREE.SphereGeometry(s,9,6),M4(c+rnd(),top+.12,Z+rr(-D/2+.3,D/2-.5),0,rnd()*3,0,1.5,.42,1.2),col]);}
    for(let q=0;q<7;q++)glint.push(c+rnd(),top+.24,Z+rr(-D/2+.2,D/2));
    for(let q=0;q<3;q++){if(rnd()<.4)continue;const h=rr(.14,.5);ic.push([new THREE.ConeGeometry(rr(.035,.06),h,6),M4(c+.14+q*.33+rr(-.06,.06),top-.2-h/2,Z+D/2+.1,Math.PI,0,0)]);}}
   if('I'.includes(rows[r][c])&&topOpen(rows,c,r,'I')){for(let q=0;q<2;q++){if(rnd()<.45)continue;const s=rr(.22,.42);sn.push([new THREE.SphereGeometry(s,8,6),M4(c+rnd(),top+.02,Z-rr(.45,D/2-.2),0,rnd()*3,0,1.6,.3,1.1),new C(1,1,1)]);}
    for(let q=0;q<5;q++)glint.push(c+rnd(),top+.03,Z+rr(-D/2+.2,D/2));for(let q=0;q<3;q++)glint.push(c+rnd(),top-rnd()*.9,Z+D/2+.02);}
   if('I='.includes(rows[r][c])&&botOpen(rows,c,r)&&cellY(r)>2.5){const y0=rows[r][c]==='='?top-.31:cellY(r);for(let q=0;q<4;q++){if(rnd()<.3)continue;const h=rr(.18,.85)*(q%2?1:.6);ic.push([new THREE.ConeGeometry(rr(.04,.085),h,6),M4(c+.12+q*.25+rr(-.05,.05),y0-h/2+.03,Z+rr(-.55,.6),Math.PI,0,0)]);}}}
  for(const R of runs(rows,'=')){addMesh(root,roundBox(R.w+.1,.3,1.7,.12),ledgeM,R.c+R.w/2,cellY(R.r)+.85,Z);sn.push([roundBox(R.w+.16,.1,1.76,.05),M4(R.c+R.w/2,cellY(R.r)+1.0,Z),new C(1,1,1)]);for(let q=0;q<R.w*5;q++)glint.push(R.c+rnd()*R.w,cellY(R.r)+1.07,Z+rr(-.8,.85));}
  if(sn.length){const m=new THREE.Mesh(merge(sn),snowM);m.castShadow=m.receiveShadow=true;root.add(m);scaleUV(m.geometry,.35);}
  if(ic.length){const m=new THREE.Mesh(merge(ic),icicleM);m.castShadow=true;root.add(m);}
  // freezing water with drifting floes
  const wm=new THREE.MeshPhysicalMaterial({color:0x0b4468,roughness:.05,metalness:.1,clearcoat:1,transparent:true,opacity:.93,emissive:0x06283e,emissiveIntensity:.6});
  const water=addMesh(root,new THREE.PlaneGeometry(14,D+6,40,8),wm,10,.75,Z,{r:[-Math.PI/2,0,0],cast:false});const wp=water.geometry.attributes.position;const w0=Float32Array.from(wp.array);
  api.tick.push(t=>{for(let i=0;i<wp.count;i++)wp.setZ(i,w0[i*3+2]+Math.sin(w0[i*3]*1.3+t*1.6)*.04+Math.sin(w0[i*3+1]*2+t)*.03);wp.needsUpdate=true;});
  const floes=[];for(let i=0;i<7;i++){const s=rr(.5,1.1),f=addMesh(root,new THREE.CylinderGeometry(s,s*.8,.16,7),snowM,rr(4.6,15.4),.8,Z+D/2+rr(.5,2.6),{r:[0,rnd()*3,0],s:[1,1,rr(.6,.9)]});f.geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(f.geometry.attributes.position.count*3).fill(1),3));f.userData={ph:rnd()*6,x:f.position.x,v:rr(-.08,.08)};floes.push(f);}
  api.tick.push(t=>{for(const f of floes){f.position.y=.79+Math.sin(t*1.3+f.userData.ph)*.035;f.rotation.z=Math.sin(t*.9+f.userData.ph)*.04;f.position.x=f.userData.x+Math.sin(t*.15+f.userData.ph)*.5;}});
  // the ice glows from below where the water is
  for(const x of[6.2,10,13.8]){const p=new THREE.PointLight(0x48c8ff,2.6,6,2);p.position.set(x,1.3,Z+D/2+.9);root.add(p);}
  // seracs and a glacier front behind, snowfields, drifts, frosted spruce
  const serac=(list,x,z,w,h)=>{const g=new THREE.CylinderGeometry(w*rr(.22,.4),w*.5,h,5+((rnd()*3)|0),3).toNonIndexed();const p=g.attributes.position;for(let i=0;i<p.count;i++){const px=p.getX(i),py=p.getY(i),pz=p.getZ(i),n=Math.sin(px*5.1+py*3.3)*Math.cos(pz*4.7+py*2.1);p.setXYZ(i,px*(1+n*.12),py,pz*(1+n*.12));}g.computeVertexNormals();list.push([g,M4(x,h/2-.3,z,rr(-.06,.06),rnd()*3,rr(-.09,.09))]);};
  const glM=rim(new THREE.MeshPhysicalMaterial({vertexColors:true,flatShading:true,roughness:.22,clearcoat:.7,clearcoatRoughness:.2,emissive:0x1d5a94,emissiveIntensity:.5}),'.4,.75,1.',2.5,.5,'pa-serac');
  {const far=[];for(let i=0;i<34;i++)serac(far,-16+i*1.6+rr(-.6,.6),rr(-25,-17),rr(3,5.5),rr(5,12.5)*(.75+.25*Math.sin(i*.55)));const g=tintByHeight(merge(far),0,11,0x2a86c0,0xe4f6ff);const m=new THREE.Mesh(g,glM);m.castShadow=m.receiveShadow=true;root.add(m);}
  {const near=[];for(let i=0;i<16;i++){const x=i<8?rr(-9,3.5):rr(16.5,29);serac(near,x,rr(-12,-5.5),rr(1.4,3),rr(1.6,5));}const g=tintByHeight(merge(near),0,4.5,0x3a9ad0,0xf0faff);const m=new THREE.Mesh(g,glM);m.castShadow=m.receiveShadow=true;root.add(m);}
  const st=snowTex(12),gm=new THREE.MeshStandardMaterial({map:st.map.clone(),normalMap:st.normalMap.clone(),color:0xdcecff,roughness:.8,emissive:0x2a4a7a,emissiveIntensity:.18});gm.map.repeat.set(30,9);gm.normalMap.repeat.set(30,9);gm.map.needsUpdate=gm.normalMap.needsUpdate=true;
  addMesh(root,new THREE.PlaneGeometry(200,60),gm,10,0,-30,{r:[-Math.PI/2,0,0],cast:false});
  {const dr=[];for(let i=0;i<26;i++){const s=rr(1.2,3.4);dr.push([new THREE.SphereGeometry(s,12,8),M4(rr(-16,36),-.1,rr(-16,-3.2),0,rnd()*3,0,1.8,.3,1),new C(1,1,1)]);}const m=new THREE.Mesh(merge(dr),snowM);m.receiveShadow=true;root.add(m);scaleUV(m.geometry,2);}
  mountains(root,-120,1,44,0x6f93c4,0,null,5);mountains(root,-80,1,24,0x5a82b8,0,null,9);
  const frost=STD(0xeaf4ff,{roughness:.7,emissive:0x2a4a7a,emissiveIntensity:.15});for(let i=0;i<12;i++)conifer(root,i%2?rr(-12,2):rr(18,32),0,rr(-15,-7),rr(3,6.5),0x21403a,frost);
  // the aurora: three curtains of light that ripple slowly across the sky
  const aur=[];for(const[y,z,ph,w]of[[36,-175,0,300],[46,-200,2.1,340],[29,-150,4.2,240]]){const g=new THREE.PlaneGeometry(w,34,96,1),m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uP:{value:ph}},
   vertexShader:'uniform float uT,uP;varying vec2 vU;void main(){vU=uv;vec3 p=position;p.z+=sin(p.x*.045+uT*.12+uP)*14.+sin(p.x*.11-uT*.07)*5.;p.y+=sin(p.x*.03+uT*.09+uP)*4.*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
   fragmentShader:'uniform float uT,uP;varying vec2 vU;void main(){float x=vU.x,y=vU.y;float rays=sin(x*120.+uT*.5+uP+sin(x*23.-uT*.21)*3.)*.5+.5;rays=pow(rays,1.6)*(.55+.45*sin(x*310.+uT*1.7+uP));float env=smoothstep(0.,.1,y)*pow(1.-y,1.7);float bandE=smoothstep(0.,.16,x)*smoothstep(1.,.84,x)*(.55+.45*sin(x*7.+uT*.17+uP));vec3 col=mix(vec3(.12,1.,.5),vec3(.55,.25,1.),pow(y,.75));col=mix(col,vec3(.2,.9,1.),.25*sin(x*9.+uP)*.5+.12);gl_FragColor=vec4(col*(rays*.85+.15)*env*bandE*1.5,1.);}'}));
   m.position.set(10,y,z);m.renderOrder=-5;m.frustumCulled=false;root.add(m);aur.push(m);}
  api.tick.push(t=>{for(const m of aur)m.material.uniforms.uT.value=t;});
  // weather: steady snowfall, spindrift racing along the ground, a few big soft flakes close to the lens
  const snow=particles(700,[-4,-1,-10,24,14,5],0xffffff,.07,{vel:[.5,-1.1,0],alpha:.85});root.add(snow);api.tick.push(snow.userData.tick);
  const drift=particles(320,[-6,.6,-6,26,3.6,3],0xeaf6ff,.05,{vel:[6.5,-.15,0],alpha:.5});root.add(drift);api.tick.push(drift.userData.tick);
  const big=particles(26,[-2,0,3.5,22,12,9],0xffffff,.22,{vel:[1.4,-1.7,0],alpha:.28});root.add(big);api.tick.push(big.userData.tick);
  band(root,api,10,1.1,-13,80,3.4,0xdff0ff,.3,{sd:7,speed:.03});
  const gl=sparkles(glint,0xffffff,.16,1.1);root.add(gl);api.tick.push(gl.userData.tick);
  each(rows,'M',(c,r)=>{const mm=makeMammoth();mm.root.position.set(c+.5,cellY(r),Z-.1);root.add(mm.root);api.actors.mammoth=mm;});
  each(rows,'S',(c,r)=>{const cat=makeCat();cat.root.position.set(c+.5,cellY(r),Z+.1);root.add(cat.root);api.actors.cat=cat;});},

 pompeii(root,rows,api,L){const D=api.D,Z=api.Z;
  const roofTx=surfAt({a:'#8a3220',b:'#c8623e',c:'#e89a66',kind:'tiles',sd:31,bump:3},.5);const roofM=new THREE.MeshStandardMaterial({map:roofTx.map,normalMap:roofTx.normalMap,roughness:.8});
  const fr=frescoTex().clone();fr.repeat.set(.25,.25);fr.needsUpdate=true;const stucco=STD(0xffffff,{map:fr,roughness:.8}),dado=STD(0x9a2f22,{roughness:.7}),dark=STD(0x1e1410);
  api.roofs=[];each(rows,'^',(c,r)=>{const m=addMesh(root,roundBox(1,.5,D+.4,.06),roofM,c+.5,cellY(r)+.75,Z);api.cells.set(c+','+r,m);api.roofs.push(m);
   // house wall under the roof: pale stucco over a painted red dado, with a doorway in every other bay
   const h=cellY(r)-1+.5;addMesh(root,roundBox(1,h,D-.6,.04),stucco,c+.5,1+h/2,Z-.6,{});addMesh(root,roundBox(1.01,Math.min(1.1,h*.4),D-.56,.02),dado,c+.5,1+Math.min(1.1,h*.4)/2,Z-.6);
   if(c%2&&h>2)addMesh(root,roundBox(.5,1.5,.06,.03),dark,c+.5,1.75,Z-.6+(D-.6)/2+.02,{cast:false});});
  // a floating block that is not the temple roof is the top floor of a tower house: give it walls down to the street
  for(const R of rects(rows,'#')){if(R.r>5||(R.r===2&&R.c===7))continue;const top=cellY(R.r+R.h-1),h=top-1;if(h<1)continue;
   addMesh(root,roundBox(R.w-.2,h,D-.7,.04),STD(0xdcb888,{map:surfAt({a:'#b07e50',b:'#dcb486',c:'#f4d4a4',kind:'brick',sd:34},.45).map}),R.c+R.w/2,1+h/2,Z-.55);
   for(let k=0;k<R.w-1;k++)addMesh(root,roundBox(.36,.5,.1,.03),dark,R.c+1+k,top-1.1,Z-.55+(D-.7)/2+.04);}
  // awnings and balconies
  for(const R of runs(rows,'=')){addMesh(root,roundBox(R.w+.1,.18,1.4,.05),STD(0x6a4a2a),R.c+R.w/2,cellY(R.r)+.9,Z);const cloth=STD(R.r<5?0xb83a2a:0xe8d8b0,{side:THREE.DoubleSide});addMesh(root,new THREE.PlaneGeometry(R.w+.1,1.1),cloth,R.c+R.w/2,cellY(R.r)+1.15,Z-.5,{r:[-.9,0,0]});}
  // temple: columns from the podium to the roof, pediment, two braziers burning behind the colonnade
  const marble=STD(0xf6eee2,{roughness:.42});
  for(let i=0;i<5;i++){const x=7.5+i;addMesh(root,new THREE.CylinderGeometry(.22,.26,5,14),marble,x,5.5,Z-1.1);addMesh(root,roundBox(.6,.2,.6,.05),marble,x,7.95,Z-1.1);addMesh(root,roundBox(.62,.16,.62,.05),marble,x,3.08,Z-1.1);}
  const ped=new THREE.Shape();ped.moveTo(-3,0);ped.lineTo(3,0);ped.lineTo(0,1.6);ped.closePath();addMesh(root,new THREE.ExtrudeGeometry(ped,{depth:.6,bevelEnabled:false}),marble,9.5,9,Z-1.6);
  const fires=[];const fire=(x,y,z,s,light)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xff7a22,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sp.position.set(x,y,z);sp.scale.setScalar(s);root.add(sp);const u={sp,s,ph:rnd()*9,l:null};
   if(light){u.l=new THREE.PointLight(0xff7a2a,light,7,2);u.l.position.set(x,y,z+.4);root.add(u.l);u.l0=light;}fires.push(u);};
  for(const x of[6.9,12.1]){addMesh(root,lathe([[0,0],[.12,0],[.06,.3],[.2,.5],[.26,.62],[0,.62]],10),STD(0x4a3a2a,{metalness:.6,roughness:.5}),x,3,Z-1.15);fire(x,3.85,Z-1.15,1.3,7);}
  // background town with a few roofs alight, Vesuvius, the people running
  const wallM=STD(0xc8a276,{map:surfAt({a:'#8a6a4a',b:'#c09a70',c:'#d8b890',kind:'brick',sd:35},.4).map});
  for(let i=0;i<18;i++){const w=rr(2,4),h=rr(2,5),x=rr(-12,32),z=rr(-16,-6);addMesh(root,roundBox(w,h,rr(2,3),.05),wallM,x,h/2,z);addMesh(root,new THREE.ConeGeometry(w*.75,1,4),roofM,x,h+.5,z,{r:[0,Math.PI/4,0],s:[1,1,.7]});if(i%4===0)fire(x+rr(-.5,.5),h+1.2,z+.4,rr(2.2,3.4),0);}
  addMesh(root,new THREE.PlaneGeometry(200,60),STD(0x76675a),10,0,-30,{r:[-Math.PI/2,0,0],cast:false});
  // ash lies in drifts on the street and the far ground
  {const dr=[],am=STD(0x9a948c,{vertexColors:true,roughness:1});for(let i=0;i<34;i++){const s=rr(.5,1.6),near=i<12;dr.push([new THREE.SphereGeometry(s,10,6),M4(near?(i%2?rr(2.2,5.6):rr(13.2,17.4)):rr(-14,34),near?.98:-.05,near?Z+rr(-1,1):rr(-14,-3.4),0,rnd()*3,0,1.7,.13,1),new C().setScalar(rr(.62,.8))]);}const m=new THREE.Mesh(merge(dr),am);m.receiveShadow=true;root.add(m);}
  const VX=-30,VZ=-120,ves=addMesh(root,new THREE.ConeGeometry(40,30,40,1,true),new THREE.MeshBasicMaterial({color:0x2c2022,fog:false}),VX,12,VZ,{cast:false});
  // lava: rivers down the flank that face the town, a fountain at the crater, the glow on the underside of the plume
  const lt=lavaTex(3),rivers=[];
  for(const[a0,wid,sd2]of[[1.15,1,1],[.72,1.5,2],[1.62,.8,3],[.3,1.1,4]]){const n=26,P=[],U=[],I=[];let a=a0;seed=77+sd2;for(let i=0;i<=n;i++){const k=i/n,y=26.6-k*(22+sd2*1.2),rad=40*(27-y)/30+.35;a+=rr(-.05,.05);const w=wid*(.35+k*1.5),cx=VX+Math.cos(a)*rad,cz=VZ+Math.sin(a)*rad,tx=-Math.sin(a),tz=Math.cos(a);
    P.push(cx-tx*w,y,cz-tz*w,cx+tx*w,y,cz+tz*w);U.push(0,k*2.4,.45,k*2.4);if(i<n){const q=i*2;I.push(q,q+1,q+2,q+1,q+3,q+2);}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);const tx2=lt.glow.clone();tx2.needsUpdate=true;
   const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tx2,color:new C(3.2,2.0,1.3),fog:false,side:THREE.DoubleSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.frustumCulled=false;root.add(m);rivers.push(tx2);}
  api.tick.push(t=>{rivers.forEach((x,i)=>{x.offset.y=t*(.05+i*.012);});});
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xff5a1a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));glow.position.set(VX,29,VZ+2);glow.scale.setScalar(30);root.add(glow);
  const under=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xff3a10,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:.5}));under.position.set(VX+6,48,VZ);under.scale.set(90,50,1);root.add(under);
  const fount=fountain(150,{box:[VX-2.5,26,VZ-2,VX+2.5,27.5,VZ+2],vel:[0,17,0],spread:[6,6,3],g:13,period:2.8,col:0xff8a2a,size:1.5,add:true,alpha:.95});fount.material.fog=false;root.add(fount);api.tick.push(fount.userData.tick);
  const plume=particles(520,[VX-22,26,VZ-20,VX+28,110,VZ+20],0x3a2e2c,5,{vel:[2.2,6,0],alpha:.55});root.add(plume);api.tick.push(plume.userData.tick);
  const bolt=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xd8c8ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:0}));root.add(bolt);let boltT=3;
  api.tick.push((t,dt)=>{glow.scale.setScalar(30+Math.sin(t*2.3)*3+Math.sin(t*7.1)*1.5);under.material.opacity=.42+Math.sin(t*1.7)*.1;
   for(const u of fires){const f=.8+.2*Math.sin(t*11+u.ph)+.12*Math.sin(t*23+u.ph*2);u.sp.scale.setScalar(u.s*f);if(u.l)u.l.intensity=u.l0*f;}
   boltT-=dt;if(boltT<0){boltT=rr(2.5,7);bolt.position.set(VX+rr(-14,22),rr(38,66),VZ+4);bolt.scale.set(rr(10,22),rr(14,30),1);bolt.material.opacity=1;}bolt.material.opacity*=Math.exp(-dt*9);});
  // the ash cloud spreads over the town; fine ash, heavy flakes and embers come down through the red light
  band(root,api,10,25,-70,220,22,0x1c1618,.9,{sd:21,speed:.006});band(root,api,10,17.5,-34,150,12,0x2a2024,.6,{sd:22,speed:-.009});band(root,api,10,2.4,-9,70,5,0xb07a5a,.34,{sd:23,speed:.012});
  const ash=particles(700,[-4,-1,-10,24,14,5],0xa8a098,.06,{vel:[.6,-1.4,0],alpha:.7});root.add(ash);api.tick.push(ash.userData.tick);
  const flakes=particles(70,[-2,0,3,22,12,8],0x6a625c,.24,{vel:[.9,-1.5,0],alpha:.4});root.add(flakes);api.tick.push(flakes.userData.tick);
  const emb=particles(200,[-4,-1,-12,24,14,2],0xff8a3a,.06,{vel:[.9,-.6,0],add:true,alpha:.9});root.add(emb);api.tick.push(emb.userData.tick);
  // the volcano lights the left of everything orange
  {const rl=new THREE.DirectionalLight(0xff6a2a,1.3);rl.position.set(-22,9,-6);rl.target.position.set(10,4,0);root.add(rl,rl.target);}
  const sil=[];const sm=new THREE.MeshBasicMaterial({color:0x1a1210});for(let i=0;i<10;i++){const g=new THREE.Group();addMesh(g,new THREE.CapsuleGeometry(.18,.6,3,6),sm,0,.6,0,{cast:false});addMesh(g,new THREE.SphereGeometry(.15,8,6),sm,0,1.2,0,{cast:false});g.position.set(rr(-10,30),0,rr(-14,-9));g.userData.v=rr(1.2,2.4);root.add(g);sil.push(g);}
  api.tick.push((t,dt)=>{for(const g of sil){g.position.x+=g.userData.v*dt;g.position.y=Math.abs(Math.sin(t*8+g.position.z))*.1;if(g.position.x>34)g.position.x=-14;}});
  // the surge: a wall of ash that rolls in from the volcano side
  const surge=particles(900,[-20,-1,-6,0,12,4],0x6a5e58,1.6,{vel:[0,.4,0],alpha:.9});surge.visible=false;root.add(surge);api.props.surge=surge;api.tick.push(surge.userData.tick);
  api.props.surgeFront=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshBasicMaterial({color:0x4a3e38,transparent:true,opacity:.95,depthWrite:false}));api.props.surgeFront.visible=false;root.add(api.props.surgeFront);},

 pirates(root,rows,api,L){const D=api.D,Z=api.Z;
  const wood=surf(L.rock),plankM=new THREE.MeshStandardMaterial({map:wood.map,normalMap:wood.normalMap,roughness:.8});
  const ship=new THREE.Group();root.add(ship);api.ship=ship;
  // move the hull blocks into the ship group so the deck can pitch; the deck is wet: dark boards, standing water, a sheen
  if(api.rock){root.remove(api.rock);ship.add(api.rock);const dt=deckTex(6);for(const k of['map','normalMap','roughnessMap'])dt[k].repeat.set(.19,.19);
   api.rock.material=new THREE.MeshPhysicalMaterial({map:dt.map,normalMap:dt.normalMap,roughnessMap:dt.roughnessMap,roughness:1,clearcoat:.55,clearcoatRoughness:.25,vertexColors:true});}
  // hull sides with gunports, the gilded wale, rails
  const hullM=STD(0x6a4226,{map:wood.map,normalMap:wood.normalMap}),gold=STD(0xd8ac48,{metalness:.7,roughness:.35});addMesh(ship,roundBox(22,2.6,.3,.1),hullM,10,.62,Z+D/2+.1);addMesh(ship,roundBox(22,.18,.4,.06),gold,10,1.9,Z+D/2+.15);addMesh(ship,roundBox(22,.3,.34,.06),STD(0x1e2c44,{roughness:.6}),10,1.45,Z+D/2+.13);
  for(let x=2;x<19;x+=2.4){addMesh(ship,roundBox(.62,.5,.08,.04),STD(0x0c0a0a),x,.7,Z+D/2+.27,{cast:false});addMesh(ship,roundBox(.7,.1,.2,.03),STD(0x8a2a22),x,1.02,Z+D/2+.34,{r:[-.5,0,0]});}
  for(let x=.5;x<20;x+=1)addMesh(ship,new THREE.CylinderGeometry(.05,.05,.8,6),STD(0x5a3a22),x,2.4,Z-D/2+.2);addMesh(ship,roundBox(20,.12,.18,.04),STD(0x6a4428),10,2.85,Z-D/2+.2);
  // yards, mast, nest
  const sailT=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#efe2c6';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=32){x.fillStyle='rgba(120,96,60,.28)';x.fillRect(i,0,2,h);}for(let i=0;i<900;i++){x.fillStyle='rgba('+(rnd()<.5?'90,70,40':'255,250,235')+',.08)';x.fillRect(rnd()*w,rnd()*h,rnd()*14,1);}for(let i=0;i<6;i++){x.fillStyle='rgba(110,90,60,.12)';x.beginPath();x.ellipse(rnd()*w,rnd()*h,rr(10,40),rr(6,20),rnd()*3,0,TAU);x.fill();}});
  for(const R of runs(rows,'=')){addMesh(ship,new THREE.CylinderGeometry(.14,.14,R.w+.4,10),STD(0x6a4428),R.c+R.w/2,cellY(R.r)+.86,Z,{r:[0,0,Math.PI/2]});
   addMesh(ship,new THREE.CylinderGeometry(.24,.24,R.w,10,1,false,0,Math.PI),STD(0xe8dcc0,{side:THREE.DoubleSide,map:sailT}),R.c+R.w/2,cellY(R.r)+.7,Z-.1,{r:[0,0,Math.PI/2]});}
  addMesh(ship,new THREE.CylinderGeometry(.22,.3,11,12),STD(0x6a4628,{map:wood.map}),9.5,6.5,Z-.55);
  const net=new THREE.Mesh(new THREE.PlaneGeometry(1,7,1,14),new THREE.MeshStandardMaterial({color:0x8a7050,wireframe:true}));net.position.set(9.5,5.5,Z+.2);ship.add(net);
  const nestM=STD(0x6a4428,{side:THREE.DoubleSide,map:wood.map});addMesh(ship,new THREE.CylinderGeometry(1.9,1.6,.4,20,1,true),nestM,9.9,8.8,Z);addMesh(ship,new THREE.TorusGeometry(1.9,.05,6,32),nestM,9.9,9.75,Z,{r:[Math.PI/2,0,0]});for(let a=0;a<12;a++){const q=a/12*Math.PI*2;if(Math.sin(q)>.5)continue;addMesh(ship,new THREE.CylinderGeometry(.035,.035,.8,5),nestM,9.9+Math.cos(q)*1.88,9.35,Z+Math.sin(q)*1.88);}
  // sails behind the mast catching the sunset; they breathe with the wind
  const sailM=STD(0xf4e6cc,{side:THREE.DoubleSide,roughness:.9,map:sailT}),sails=[];for(const[y,w,h]of[[4.2,9,3.2],[7.3,7,2.6]]){const g=new THREE.PlaneGeometry(w,h,10,4);const p=g.attributes.position,x0=Float32Array.from(p.array);addMesh(ship,g,sailM,9.5,y,Z-1.6);sails.push({g,p,x0,w,h});}
  api.tick.push(t=>{for(const s of sails){for(let i=0;i<s.p.count;i++){const x=s.x0[i*3],y=s.x0[i*3+1];s.p.setZ(i,Math.cos(x/s.w*Math.PI)*(.9+.14*Math.sin(t*1.3+y))*(1-Math.abs(y)/s.h*.5)+Math.sin(t*2.1+x*1.5+y*2)*.04);}s.p.needsUpdate=true;s.g.computeVertexNormals();}});
  // stern and bow lanterns
  const lamps=[];for(const x of[1.5,18.5]){addMesh(ship,new THREE.CylinderGeometry(.05,.06,2.2,6),STD(0x3a2a1c),x,5.1,Z-D/2+.3);addMesh(ship,new THREE.CylinderGeometry(.03,.03,.5,5),STD(0x3a2a1c),x+.2,6.15,Z-D/2+.3,{r:[0,0,Math.PI/2]});
   const lm=addMesh(ship,new THREE.CylinderGeometry(.13,.1,.3,6),new THREE.MeshStandardMaterial({color:0xffc060,emissive:0xffa030,emissiveIntensity:3,roughness:.4}),x+.42,5.9,Z-D/2+.3,{cast:false});addMesh(ship,new THREE.ConeGeometry(.17,.14,6),STD(0x2a2a2a,{metalness:.7}),x+.42,6.12,Z-D/2+.3);
   const pl=new THREE.PointLight(0xffa040,7,7,2);pl.position.set(x+.42,5.8,Z-D/2+.7);ship.add(pl);lamps.push({lm,pl,ph:rnd()*6});}
  api.tick.push(t=>{for(const l of lamps){const f=.85+.15*Math.sin(t*9+l.ph)*Math.sin(t*3.3+l.ph);l.pl.intensity=7*f;l.lm.rotation.z=Math.sin(t*1.2+l.ph)*.12;}});
  // ropes hang from the anchors
  api.ropes=[];each(rows,'o',(c,r)=>{const g=new THREE.Group();g.position.set(c+.5,cellY(r)+.9,Z+.35);ship.add(g);const len=5;const m=addMesh(g,new THREE.CylinderGeometry(.04,.04,len,6),STD(0xb89a6a),0,-len/2,0);addMesh(g,new THREE.SphereGeometry(.1,8,6),STD(0x8a6a42),0,-len,0);api.ropes.push({g,len,c,x:c+.5,y:cellY(r)+.9});});
  // the sea: a low sun, its glitter path, foam along the hull and spray thrown up as the ship works
  const sea=new THREE.MeshPhysicalMaterial({color:0x176e80,roughness:.16,metalness:.2,clearcoat:1,clearcoatRoughness:.12,emissive:0x06303a,emissiveIntensity:.5});
  const seaG=new THREE.PlaneGeometry(400,200,120,60);const sp=seaG.attributes.position,s0=Float32Array.from(sp.array);const seaM=addMesh(root,seaG,sea,10,-.3,-60,{r:[-Math.PI/2,0,0],cast:false});
  api.tick.push(t=>{for(let i=0;i<sp.count;i++){const x=s0[i*3],y=s0[i*3+1];sp.setZ(i,Math.sin(x*.15+t*1.2)*.35+Math.sin(y*.21+t*.9+x*.05)*.3);}sp.needsUpdate=true;seaG.computeVertexNormals();});
  {const sun=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffd6a0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));sun.position.set(40,7,-225);sun.scale.setScalar(70);sun.renderOrder=3;root.add(sun);const core=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xfff2d8,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));core.position.set(40,7,-224);core.scale.setScalar(20);core.renderOrder=3;root.add(core);
   const path=band(root,api,36,.8,-118,14,200,0xffc890,.6,{sd:31,speed:.05,add:true,r:[-Math.PI/2,0,0]});path.material.map.rotation=Math.PI/2;path.material.map.repeat.set(3,.5);}
  band(root,api,10,26,-260,520,40,0xffa878,.6,{sd:32,speed:.0015});band(root,api,10,44,-280,520,36,0xd86a78,.42,{sd:33,speed:-.002});mountains(root,-250,1,9,0x5a4a6e,-1,null,12);
  band(root,api,10,-.02,Z+D/2+1.2,30,2.2,0xffffff,.55,{sd:34,speed:.06,r:[-Math.PI/2,0,0],order:1});band(root,api,10,-.02,Z-D/2-1.4,34,2.6,0xffffff,.4,{sd:35,speed:.05,r:[-Math.PI/2,0,0],order:1});
  const spray=fountain(170,{box:[-1,-.45,Z+D/2+.35,21,-.2,Z+D/2+1],vel:[.3,5.2,.5],spread:[1.1,2.2,.5],g:9,period:3.4,jitter:.22,col:0xffffff,size:.1,alpha:.8,life:1.25});root.add(spray);api.tick.push(spray.userData.tick);
  const bow=fountain(90,{box:[19.6,-.3,Z-1,21,.1,Z+1.6],vel:[1.6,7.5,.2],spread:[1.5,2.5,1],g:9,period:3.4,jitter:.16,col:0xf4fbff,size:.14,alpha:.8,life:1.6});root.add(bow);api.tick.push(bow.userData.tick);
  const mistS=particles(120,[-3,0,-3,23,7,4],0xffffff,.035,{vel:[1.6,.2,0],alpha:.35});root.add(mistS);api.tick.push(mistS.userData.tick);
  {const gl=[];for(const R of runs(rows,'#'))if(R.r>0&&rows[R.r-1][R.c]!=='#')for(let q=0;q<R.w*4;q++)gl.push(R.c+rnd()*R.w,cellY(R.r)+1.02,Z+rr(-D/2+.2,D/2-.1));const s=sparkles(gl,0xffe2b0,.13,.8);ship.add(s);api.tick.push(s.userData.tick);}
  const navy=new THREE.Group();navy.position.set(30,0,-80);navy.scale.setScalar(.8);root.add(navy);addMesh(navy,roundBox(16,3,4,.6),STD(0x3a2a24,{map:wood.map}),0,1,0);addMesh(navy,roundBox(14,.6,4.2,.1),STD(0xc8a040),0,1.8,0);
  for(const x of[-4,1,5]){addMesh(navy,new THREE.CylinderGeometry(.2,.25,14,8),STD(0x3a2a1a),x,9,0);for(const y of[6,10,13])addMesh(navy,new THREE.PlaneGeometry(5-y*.15,2.6),STD(0xe8e0d0,{side:THREE.DoubleSide}),x,y,.3);}
  api.props.navy=navy;api.props.muzzles=[-6,-3,0,3,6].map(x=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffc060,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));s.position.set(x,1.4,2.3);s.scale.setScalar(4);navy.add(s);return s;});
  const gulls=[];for(let i=0;i<6;i++){const f=makeFlyer('gull');f.root.scale.setScalar(rr(1.6,2.4));f.root.position.set(rr(-10,30),rr(11,17),rr(-30,-8));f.v=rr(2,3.4);root.add(f.root);gulls.push(f);}
  api.tick.push((t,dt)=>{gulls.forEach((f,i)=>{f.root.position.x+=dt*f.v;f.root.position.y+=Math.sin(t*.8+i)*dt*.4;if(f.root.position.x>40)f.root.position.x=-20;f.root.rotation.z=Math.sin(t*.6+i)*.15;f.st.flap+=((Math.sin(t*.7+i*2)>.2?1:0)-f.st.flap)*Math.min(1,dt*3);f.update(dt);});});
  // shore crabs scuttle sideways along the back of the open decks (Blender beast kit), stopping now and then to wave a claw
  const crabs=[];for(const R of runs(rows,'#').filter(R=>R.w>=3&&R.r>0).sort((a,b)=>b.w-a.w).slice(0,4)){let lo=R.c+.35,hi=R.c+R.w-.35;
   for(let c=R.c;c<R.c+R.w;c++)if(rows[R.r-1][c]==='#'){if(c-R.c<(lo+hi)/2-R.c)lo=Math.max(lo,c+1.35);else hi=Math.min(hi,c-.35);}if(hi-lo<1)continue;
   const k=makeCrab(crabs.length%2?0xc8562e:0xa83a24);k.root.scale.setScalar(rr(1.2,1.55));k.root.rotation.y=-Math.PI/2;k.root.position.set(rr(lo,hi),cellY(R.r)+1,Z-D/2+.45);k.u={lo,hi,dir:Math.random()<.5?1:-1,pause:rr(0,2),sp:rr(.8,1.4)};root.add(k.root);crabs.push(k);}
  api.props.crabs=crabs;
  api.tick.push((t,dt)=>{for(const k of crabs){const u=k.u;if(u.pause>0){u.pause-=dt;k.st.walk+=(0-k.st.walk)*Math.min(1,dt*8);k.st.wave+=(1-k.st.wave)*Math.min(1,dt*3);if(u.pause<=0&&Math.random()<.5)u.dir*=-1;}
    else{k.st.walk+=(1-k.st.walk)*Math.min(1,dt*8);k.st.wave*=Math.exp(-dt*4);k.root.position.x+=u.dir*u.sp*dt;if(k.root.position.x>u.hi||k.root.position.x<u.lo){k.root.position.x=Math.min(u.hi,Math.max(u.lo,k.root.position.x));u.dir*=-1;}if(Math.random()<dt*.35)u.pause=rr(.8,2.4);}
    k.update(dt);}});
  // crew and barrels are made by the actors module
 },

 moon(root,rows,api,L){const Z=api.Z;
  // crater pits: dark bowls under the gaps
  const pitM=STD(0x161616,{roughness:1});for(const R of runs(rows,'v'))if(R.r===9){addMesh(root,new THREE.SphereGeometry(R.w*.6,16,10,0,TAU,Math.PI/2,Math.PI/2),pitM,R.c+R.w/2,1.9,Z,{s:[1,1.6,1.3]});}
  // regolith plain with real craters, boulders, a trail of bootprints
  const reg=surf({a:'#565654',b:'#96948e',c:'#c2c0b8',kind:'regolith',sd:41,bump:3});const regM=new THREE.MeshStandardMaterial({map:reg.map,normalMap:reg.normalMap,roughness:.96});
  const pg=new THREE.PlaneGeometry(240,80,120,40);const pp=pg.attributes.position;seed=41;const crat=[[-8,10,4],[20,18,6],[5,25,3],[30,8,5]];for(let i=0;i<16;i++)crat.push([rr(-60,60),rr(-8,36),rr(1,3.4)]);
  for(let i=0;i<pp.count;i++){const x=pp.getX(i),y=pp.getY(i);let h=Math.sin(x*.3)*.2+Math.sin(y*.4+x*.1)*.2+Math.sin(x*.07+y*.05)*.6;for(const[cx,cy,cr]of crat){const d=Math.hypot(x-cx,y-cy)/cr;if(d<1.35)h+=d<1?-(1-d*d)*cr*.3:(1.35-d)*cr*.38;}if(y<-30)h=Math.min(h,.1);pp.setZ(i,h);}pg.computeVertexNormals();
  const plain=addMesh(root,pg,regM,10,1.95,-40,{r:[-Math.PI/2,0,0],cast:false});scaleUV(pg,12);
  const bm=STD(0xaaa79f,{map:reg.map,normalMap:reg.normalMap,roughness:.95});for(let i=0;i<34;i++){const r=rr(.3,1.6);addMesh(root,boulder(r,seed+i),bm,rr(-14,34),1.95-r*.25,rr(-30,-4),{r:[0,rr(0,TAU),0]});}
  // stack of boulders on the ridge
  if(rows[4][9]==='#')for(let y=2;y<9;y+=.7)addMesh(root,boulder(rr(.7,1),Math.round(y*10)),bm,10+rr(-.3,.3),y,Z-1.3,{r:[rr(0,TAU),rr(0,TAU),0]});
  mountains(root,-150,1,7,0x4e4d4a,1.4,null,14).material.fog=false;mountains(root,-110,1,4,0x5e5d59,1.6,null,15).material.fog=false;
  const steps=canvasTex(256,64,(x,w,h)=>{for(let i=0;i<13;i++){for(const s of[0,1]){x.save();x.translate(12+i*19+s*9,h/2+(s?9:-9)+Math.sin(i)*3);x.rotate(.12*(s?1:-1));x.fillStyle='rgba(0,0,0,.55)';x.beginPath();x.ellipse(0,0,6.5,3.4,0,0,TAU);x.fill();x.fillStyle='rgba(255,255,255,.16)';x.fillRect(-5,-3.6,10,1);for(let q=-4;q<5;q+=2){x.fillStyle='rgba(0,0,0,.35)';x.fillRect(q,-3,1,6);}x.restore();}}});
  for(const[x,z,ry,len]of[[5.2,-5.8,.12,4.4],[9.5,-3.2,-.5,5],[1.5,-4.2,1.1,3.6]]){const m=addMesh(root,new THREE.PlaneGeometry(len,len*.22),new THREE.MeshBasicMaterial({map:steps,transparent:true,depthWrite:false,opacity:.8}),x,2.2,z,{r:[-Math.PI/2,0,ry],cast:false,recv:false});m.renderOrder=1;}
  // Earthrise: oceans, weather and a thin blue line of air, lit by the same sun
  const et=earthTex(),ER=13,eg=new THREE.Group();eg.position.set(57,39,-210);eg.rotation.z=.41;root.add(eg);
  const earth=addMesh(eg,new THREE.SphereGeometry(ER,64,40),new THREE.MeshStandardMaterial({map:et.map,roughness:.55,metalness:.05,emissive:0x061430,emissiveIntensity:.5}),0,0,0,{cast:false,recv:false});
  const clouds=addMesh(eg,new THREE.SphereGeometry(ER*1.012,64,40),new THREE.MeshStandardMaterial({map:et.clouds,transparent:true,depthWrite:false,roughness:.9}),0,0,0,{cast:false,recv:false});
  const air=new THREE.Mesh(new THREE.SphereGeometry(ER*1.09,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uS:{value:api.sunDir}},
   vertexShader:'varying vec3 vN,vW;void main(){vN=normalize(normalMatrix*normal);vW=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform vec3 uS;varying vec3 vN,vW;void main(){float f=pow(clamp(.72+dot(normalize(vN),vec3(0.,0.,1.)),0.,1.),3.);float lit=clamp(dot(vW,uS)*1.6+.35,0.,1.);gl_FragColor=vec4(vec3(.3,.6,1.)*f*lit*2.2,1.);}'}));eg.add(air);
  api.tick.push(t=>{earth.rotation.y=t*.012+1.2;clouds.rotation.y=t*.017+1.2;});
  // the lunar module: gold-foil descent stage, legs and pads, ladder, engine bell; the grey ascent stage with windows, thrusters and dish
  const lm=new THREE.Group();lm.position.set(3.5,2,-7);root.add(lm);
  const foilT=canvasTex(128,128,(x,w,h)=>{x.fillStyle='#c89a34';x.fillRect(0,0,w,h);for(let i=0;i<260;i++){x.fillStyle=['rgba(255,226,140,.5)','rgba(120,80,20,.45)','rgba(255,246,200,.35)'][i%3];x.beginPath();const px=rnd()*w,py=rnd()*h;x.moveTo(px,py);x.lineTo(px+rr(-22,22),py+rr(-22,22));x.lineTo(px+rr(-22,22),py+rr(-22,22));x.fill();}});foilT.wrapS=foilT.wrapT=THREE.RepeatWrapping;
  const foil=STD(0xffe6a0,{metalness:.85,roughness:.38,map:foilT}),grey=STD(0xc4c4be,{metalness:.35,roughness:.5}),black=STD(0x101012,{roughness:.4});
  addMesh(lm,new THREE.CylinderGeometry(1.6,1.6,1.4,8),foil,0,1.6,0);addMesh(lm,new THREE.CylinderGeometry(.35,.62,.7,14,1,true),STD(0x4a4a4e,{metalness:.8,roughness:.4,side:THREE.DoubleSide}),0,.62,0);
  for(let i=0;i<4;i++){const a=i/4*TAU+Math.PI/4;addMesh(lm,new THREE.CylinderGeometry(.06,.06,2.6,6),grey,Math.cos(a)*1.9,1,Math.sin(a)*1.9,{r:[Math.sin(a)*.5,0,-Math.cos(a)*.5]});addMesh(lm,new THREE.CylinderGeometry(.04,.04,1.5,5),foil,Math.cos(a)*1.75,1.45,Math.sin(a)*1.75,{r:[Math.sin(a)*1.1,0,-Math.cos(a)*1.1]});addMesh(lm,new THREE.CylinderGeometry(.35,.42,.1,12),foil,Math.cos(a)*2.5,0,Math.sin(a)*2.5);}
  {const a=Math.PI/4;for(let q=0;q<7;q++)addMesh(lm,new THREE.BoxGeometry(.4,.03,.04),grey,Math.cos(a)*(1.75+q*.1),.35+q*.27,Math.sin(a)*(1.75+q*.1)+.08,{r:[0,-a+Math.PI/2,0],cast:false});}
  const asc=new THREE.Group();asc.position.y=2.3;lm.add(asc);addMesh(asc,new THREE.DodecahedronGeometry(1.2,0),grey,0,.8,0,{s:[1.2,.9,1]});
  for(const s of[-1,1]){addMesh(asc,new THREE.CylinderGeometry(.2,.2,.05,3),black,s*.42,1.0,1.02,{r:[Math.PI/2,0,s*.5]});const q=new THREE.Group();q.position.set(s*1.35,.9,.2);asc.add(q);for(let k=0;k<4;k++)addMesh(q,new THREE.ConeGeometry(.07,.16,8,1,true),STD(0x3a3a3e,{metalness:.7,side:THREE.DoubleSide}),Math.cos(k*TAU/4)*.12,Math.sin(k*TAU/4)*.12,0,{r:[0,0,k*TAU/4-Math.PI/2],cast:false});}
  addMesh(asc,new THREE.BoxGeometry(.5,.5,.1),black,0,.5,1.12);addMesh(asc,new THREE.CylinderGeometry(.03,.03,1,6),grey,.6,2,0);addMesh(asc,new THREE.SphereGeometry(.34,14,8,0,TAU,0,Math.PI/2.4),STD(0xd8d8d4,{metalness:.5,roughness:.4,side:THREE.DoubleSide}),-.75,2.0,.1,{r:[-2.2,0,.4],cast:false});addMesh(asc,new THREE.CylinderGeometry(.02,.02,.5,5),grey,-.75,1.75,.1);
  api.props.ascent=asc;api.props.lm=lm;
  const flag=new THREE.Group();flag.position.set(7,2,-5);root.add(flag);addMesh(flag,new THREE.CylinderGeometry(.03,.03,2.4,6),grey,0,1.2,0);const fc=document.createElement('canvas');fc.width=76;fc.height=40;const fx=fc.getContext('2d');for(let i=0;i<13;i++){fx.fillStyle=i%2?'#ffffff':'#b22234';fx.fillRect(0,i*40/13,76,40/13);}fx.fillStyle='#3c3b6e';fx.fillRect(0,0,30,21.5);
  const ftx=new THREE.CanvasTexture(fc);ftx.colorSpace=THREE.SRGBColorSpace;{const g=new THREE.PlaneGeometry(1.4,.75,8,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*7)*.035);g.computeVertexNormals();addMesh(flag,g,new THREE.MeshStandardMaterial({map:ftx,side:THREE.DoubleSide}),.7,2,0);}addMesh(flag,new THREE.CylinderGeometry(.02,.02,1.4,5),grey,.7,2.38,0,{r:[0,0,Math.PI/2]});api.props.flag=flag;
  // glints of glass beads in the soil, and a few motes hanging where boots have been
  {const gl=[];for(let i=0;i<260;i++)gl.push(rr(-12,32),2.0+rnd()*.15,rr(-26,-2.5));for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(topOpen(rows,c,r))for(let q=0;q<3;q++)gl.push(c+rnd(),cellY(r)+1.14,Z+rr(-1.2,1.2));const s=sparkles(gl,0xffffff,.1,.5);root.add(s);api.tick.push(s.userData.tick);}
  const dust=particles(90,[-2,1.8,-4,22,3.4,3],0xb0aea8,.035,{vel:[.05,.02,0],alpha:.3});root.add(dust);api.tick.push(dust.userData.tick);},

 home(root,rows,api,L){const Z=api.Z,D=api.D;
  // the playfield plinth is panelled walnut with a brass rail, like the cases in the gallery behind it
  if(api.rock){const w=wainscotTex();for(const k of['map','normalMap','roughnessMap']){w[k].repeat.set(.78,.78);w[k].offset.set(0,.44);}
   api.rock.material=new THREE.MeshStandardMaterial({map:w.map,normalMap:w.normalMap,roughnessMap:w.roughnessMap,roughness:1,metalness:.05,vertexColors:true});}
  // night museum hall: a polished marble floor, arches, exhibits that echo every era, pools of warm light
  {const ft=marbleFloorTex();ft.map.repeat.set(.0625,.0625);ft.roughnessMap.repeat.set(.0625,.0625);const fm=new THREE.MeshPhysicalMaterial({map:ft.map,roughnessMap:ft.roughnessMap,roughness:1,metalness:.05,clearcoat:.7,clearcoatRoughness:.12});
   for(const R of runs(rows,'#'))if(R.r===9){addMesh(root,roundBox(R.w+.06,.1,D+.5,.03),fm,R.c+R.w/2,cellY(R.r)+.96,Z-.2);addMesh(root,roundBox(R.w+.1,.07,.08,.02),STD(0xc89a4a,{metalness:.9,roughness:.3}),R.c+R.w/2,cellY(R.r)+.93,Z+D/2+.05);}}
  const wallT=surfAt({a:'#9a8e7c',b:'#b4a890',c:'#cfc4ac',kind:'brick',sd:51,bump:1.2},.35);const wallM=new THREE.MeshStandardMaterial({color:0xcabfa8,map:wallT.map,normalMap:wallT.normalMap,roughness:.9});
  const brass=STD(0xc89a4a,{metalness:.9,roughness:.3}),darkW=STD(0x3a2a20,{roughness:.6}),plinth=STD(0x34343c,{roughness:.5});
  addMesh(root,roundBox(40,16,.5,.1),wallM,10,8,-7);addMesh(root,roundBox(40,.4,.7,.05),STD(0x6a5a44),10,9.6,-6.7);addMesh(root,roundBox(40,1.5,.6,.05),darkW,10,1.75,-6.75);addMesh(root,roundBox(40,.12,.66,.03),brass,10,2.56,-6.75);
  for(const x of[1,6.1,10.3,14.5,19]){const w=new THREE.SpotLight(0xffd8a8,40,14,.6,.8,1.4);w.position.set(x,11,-2);w.target.position.set(x,6,-7);root.add(w,w.target);}
  // museum banner for the gallery, hung on brass rods in front of the colonnade
  {const bt=canvasTex(512,96,(bx)=>{bx.fillStyle='#2a1a30';bx.fillRect(0,0,512,96);bx.strokeStyle='#e8c070';bx.lineWidth=3;bx.strokeRect(8,8,496,80);bx.fillStyle='#e8c070';bx.font='bold 40px serif';bx.textAlign='center';bx.fillText('HALL OF MOMENTS',256,62);});addMesh(root,new THREE.PlaneGeometry(6,1.1),new THREE.MeshStandardMaterial({map:bt,roughness:.8,emissive:0xffffff,emissiveMap:bt,emissiveIntensity:.25}),10,8.6,-5.95);for(const s2 of[-1,1])addMesh(root,new THREE.CylinderGeometry(.012,.012,1.9,4),brass,10+s2*2.7,10.1,-5.97,{cast:false});}
  for(let i=0;i<5;i++){const x=1.5+i*4.3;addMesh(root,new THREE.CylinderGeometry(.3,.34,9,16),STD(0xe2dccc,{roughness:.5}),x,6,-6.4);addMesh(root,roundBox(.9,.3,.9,.06),STD(0xe2dccc),x,1.65,-6.4);addMesh(root,roundBox(.9,.3,.9,.06),STD(0xe2dccc),x,10.3,-6.4);}
  // tall night windows between the columns: moonlight falls through them in pale shafts
  for(const x of[3.65,16.55]){const wt=canvasTex(64,192,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0c1840');g.addColorStop(1,'#3a5a9a');c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<40;i++){c.fillStyle='rgba(255,255,255,'+rnd()+')';c.fillRect(rnd()*w,rnd()*h*.7,1,1);}c.fillStyle='#2a2018';for(let i=1;i<3;i++)c.fillRect(i*w/3-1.5,0,3,h);for(let i=1;i<5;i++)c.fillRect(0,i*h/5-1.5,w,3);});
   addMesh(root,new THREE.PlaneGeometry(1.5,4.6),new THREE.MeshBasicMaterial({map:wt,toneMapped:false}),x,6.4,-6.72,{cast:false,recv:false});addMesh(root,roundBox(1.8,.2,.3,.05),darkW,x,4.0,-6.7);addMesh(root,roundBox(1.8,.2,.3,.05),darkW,x,8.8,-6.7);
   const sh=addMesh(root,new THREE.PlaneGeometry(2.6,9),new THREE.MeshBasicMaterial({map:coneTex(),color:0x8ab0ff,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending}),x+1.7,4.6,-4.6,{r:[0,0,.42],cast:false,recv:false});sh.renderOrder=2;}
  const bone=new THREE.MeshStandardMaterial({color:0xb8aa8c,roughness:.7});
  const skel=makeRex();skel.st.mode='idle';skel.root.traverse(o=>{if(o.isMesh)o.material=bone;});skel.root.position.set(4,1.3,-4.5);skel.root.scale.setScalar(.85);skel.update(.1,0);root.add(skel.root);api.props.skel=skel;addMesh(root,roundBox(6.4,.3,2,.06),plinth,4.2,1.15,-4.5);
  const mm=makeMammoth();mm.root.position.set(11.6,1.3,-4.8);mm.root.scale.setScalar(.8);mm.update(.1,0);root.add(mm.root);addMesh(root,roundBox(3.4,.3,1.8,.06),plinth,11.6,1.15,-4.8);
  // the mosaic and three paintings in gilt frames: the mountain, the ship, the grey plain under a blue marble
  const framed=(tex,x,y,w,h)=>{addMesh(root,roundBox(w+.3,h+.3,.12,.05),brass,x,y,-6.68);addMesh(root,new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tex,roughness:.85}),x,y,-6.6,{cast:false});addMesh(root,roundBox(.5,.12,.04,.02),brass,x,y-h/2-.36,-6.7,{cast:false});};
  framed(canvasTex(256,160,fx=>{fx.fillStyle='#1a1410';fx.fillRect(0,0,256,160);fx.fillStyle='#8a2a1e';fx.fillRect(0,0,256,10);fx.fillRect(0,150,256,10);fx.fillStyle='#c8a050';for(let i=0;i<6;i++){fx.beginPath();fx.arc(40+i*36,74+Math.sin(i)*20,14,0,TAU);fx.fill();}for(let i=0;i<500;i++){fx.fillStyle='rgba(0,0,0,.25)';fx.fillRect(rnd()*256,rnd()*160,1,rnd()<.5?6:1);}fx.fillStyle='#e8d8b0';fx.font='italic 16px serif';fx.fillText('CAVE CANEM',80,140);}),8.2,5.4,2.8,1.75);
  framed(canvasTex(160,128,c=>{const g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'#2a1c20');g.addColorStop(.6,'#d8683a');g.addColorStop(1,'#6a4a3a');c.fillStyle=g;c.fillRect(0,0,160,128);c.fillStyle='#2a1c1c';c.beginPath();c.moveTo(10,110);c.lineTo(80,34);c.lineTo(150,110);c.fill();c.fillStyle='#ff8a2a';c.fillRect(77,26,6,12);c.fillStyle='#ffb060';c.fillRect(79,38,2,40);c.fillStyle='#c8b090';c.fillRect(0,108,160,20);}),1.2,5.6,1.5,1.2);
  framed(canvasTex(160,128,c=>{const g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'#2a3a78');g.addColorStop(.62,'#ff9a5a');g.addColorStop(.63,'#1a6a7a');g.addColorStop(1,'#0e3a4a');c.fillStyle=g;c.fillRect(0,0,160,128);c.fillStyle='#2a1a12';c.fillRect(50,74,60,12);c.fillRect(78,24,3,52);c.fillStyle='#f0e4cc';c.fillRect(60,30,40,18);c.fillRect(64,52,32,16);}),12.9,7.2,1.5,1.2);
  framed(canvasTex(160,128,c=>{c.fillStyle='#000';c.fillRect(0,0,160,128);for(let i=0;i<60;i++){c.fillStyle='#fff';c.fillRect(rnd()*160,rnd()*80,1,1);}c.fillStyle='#8a8884';c.fillRect(0,92,160,36);c.fillStyle='#2a6ad0';c.beginPath();c.arc(112,40,20,0,TAU);c.fill();c.fillStyle='#fff';c.fillRect(100,34,22,3);c.fillRect(106,46,18,2);}),18.6,6.2,1.5,1.2);
  // cases and plinths: a ship in a bottle, a moon rock, an amphora from the buried town, a sabre-toothed cat
  const glass=new THREE.MeshPhysicalMaterial({color:0xdff0ff,roughness:.05,transparent:true,opacity:.22,clearcoat:1,depthWrite:false});
  addMesh(root,new THREE.CylinderGeometry(.35,.35,1.4,16),glass,15.5,3.1,-5,{r:[0,0,Math.PI/2],cast:false});addMesh(root,roundBox(.8,.12,.25,.05),STD(0x6a4428),15.5,2.86,-5);addMesh(root,new THREE.PlaneGeometry(.5,.42),STD(0xf4ecd8,{side:THREE.DoubleSide}),15.5,3.22,-5);addMesh(root,new THREE.CylinderGeometry(.012,.012,.6,4),STD(0x6a4428),15.5,3.15,-5);
  addMesh(root,roundBox(1.6,1.4,1,.05),plinth,15.5,1.7,-5);
  addMesh(root,roundBox(1,1.5,1,.05),plinth,18.6,1.75,-5);addMesh(root,new THREE.DodecahedronGeometry(.33,1),STD(0x8a8884,{roughness:1}),18.6,2.83,-5);addMesh(root,roundBox(1,1,1,.02),glass,18.6,3.0,-5,{cast:false});
  addMesh(root,roundBox(.9,1.0,.9,.05),plinth,8.3,1.5,-5.3);addMesh(root,lathe([[0,0],[.14,0],[.1,.08],[.3,.5],[.34,.8],[.22,1.1],[.12,1.2],[.14,1.42],[.2,1.46],[0,1.46]],18),STD(0xb8643a,{roughness:.7}),8.3,2.0,-5.3);for(const s of[-1,1])addMesh(root,new THREE.TorusGeometry(.16,.03,6,12,Math.PI),STD(0xb8643a,{roughness:.7}),8.3+s*.24,3.1,-5.3,{r:[0,0,-s*Math.PI/2]});
  {const cat=makeCat();cat.root.position.set(.9,2.2,-5.2);cat.root.scale.setScalar(.8);cat.update(.1,0);root.add(cat.root);addMesh(root,roundBox(2.2,1.2,1,.05),plinth,1.1,1.6,-5.2);}
  for(const x of[1.1,4.2,8.3,11.6,15.5,18.6])addMesh(root,roundBox(.5,.16,.03,.02),brass,x,1.9+(x===4.2||x===11.6?-.75:0),x===4.2?-3.48:x===11.6?-3.88:-4.48,{r:[-.3,0,0],cast:false});
  // brass stanchions and a red velvet rope keep visitors off the plinths
  {const xs=[.4,3.2,6,8.8,11.6,14.4,17.2,19.6],zr=-2.05,vel=STD(0x9a1c2a,{roughness:.95});for(let i=0;i<xs.length;i++){addMesh(root,new THREE.CylinderGeometry(.05,.05,1.0,10),brass,xs[i],2.5,zr);addMesh(root,new THREE.CylinderGeometry(.16,.19,.06,14),brass,xs[i],2.04,zr);addMesh(root,new THREE.SphereGeometry(.085,12,8),brass,xs[i],3.04,zr);
    if(i<xs.length-1){const a=xs[i],b=xs[i+1],cv=new THREE.CatmullRomCurve3([new V(a,2.95,zr),new V(a*.75+b*.25,2.72,zr),new V((a+b)/2,2.62,zr),new V(a*.25+b*.75,2.72,zr),new V(b,2.95,zr)]);addMesh(root,new THREE.TubeGeometry(cv,16,.035,6),vel,0,0,0);}}}
  // the night shift's things, where Wren left them: a bucket, a wet-floor sign
  addMesh(root,new THREE.CylinderGeometry(.24,.19,.42,14,1,true),STD(0x3a6ab0,{side:THREE.DoubleSide,roughness:.5}),2.6,2.22,-1.5);addMesh(root,new THREE.CircleGeometry(.22,14),new THREE.MeshPhysicalMaterial({color:0x4a5a6a,roughness:.05,clearcoat:1}),2.6,2.35,-1.5,{r:[-Math.PI/2,0,0],cast:false});addMesh(root,new THREE.TorusGeometry(.24,.012,4,14,Math.PI),STD(0x9a9aa0,{metalness:.8}),2.6,2.43,-1.5);
  {const st=canvasTex(64,96,c=>{c.fillStyle='#f2c21a';c.fillRect(0,0,64,96);c.fillStyle='#1a1a1a';c.font='bold 11px sans-serif';c.textAlign='center';c.fillText('WET',32,38);c.fillText('FLOOR',32,52);c.beginPath();c.moveTo(32,60);c.lineTo(44,82);c.lineTo(20,82);c.closePath();c.fill();}),sm=new THREE.MeshStandardMaterial({map:st,side:THREE.DoubleSide,roughness:.5});for(const s of[-1,1])addMesh(root,new THREE.PlaneGeometry(.5,.75),sm,3.6,2.38,-1.5+s*.13,{r:[s*.35,0,0]});}
  // spotlights with visible cones of dusty light over each exhibit, and an exit sign
  for(const[x,z,tz]of[[4.2,-1,-4.5],[8.3,-1.5,-5.3],[11.6,-1,-4.8],[15.5,-1.5,-5],[18.6,-1.5,-5],[1.1,-1.5,-5.2]]){const sl=new THREE.SpotLight(0xffe6c0,x===4.2||x===11.6?44:34,16,.5,.55,1.2);sl.position.set(x,10.5,z);sl.target.position.set(x,2,tz);sl.castShadow=x===4.2;root.add(sl,sl.target);
   for(const ry of[0,Math.PI/2]){const cn=addMesh(root,new THREE.PlaneGeometry(x===4.2?5.6:3.2,9),new THREE.MeshBasicMaterial({map:coneTex(),color:0xffe2b0,transparent:true,opacity:.055,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),x,6,tz+.2,{r:[0,ry,0],cast:false,recv:false});cn.renderOrder=2;}}
  {const ex=canvasTex(96,40,c=>{c.fillStyle='#0a3a1a';c.fillRect(0,0,96,40);c.fillStyle='#5aff8a';c.font='bold 26px sans-serif';c.textAlign='center';c.fillText('EXIT',48,30);});addMesh(root,new THREE.PlaneGeometry(.9,.38),new THREE.MeshBasicMaterial({map:ex}),.2,7.6,-6.68,{cast:false});const pl=new THREE.PointLight(0x4aff8a,2.5,5,2);pl.position.set(.2,7.4,-6);root.add(pl);}
  const dust=particles(220,[-2,0,-6,22,11,3],0xffe8c0,.03,{vel:[.05,.05,0],add:true,alpha:.5});root.add(dust);api.tick.push(dust.userData.tick);},
};
