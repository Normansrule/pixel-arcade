// SUMMIT RUSH — the mountain you see. Golden-hour (or dawn, or storm) sky and light, the snow field with corduroy, sparkle
// and rock showing through on steep faces, a far mountain range with ridged peaks fading into the haze, pine forests drawn as
// Blender pines near the camera and light cones further off, cornice rock bands, kickers, rails and boxes, race gates,
// checkpoint flags, the base lodge with its glowing windows and chimney, start and finish arches, a running chairlift, valley
// mist, falling snow and hidden ice crystals.
import * as THREE from '../vendor/three.module.min.js';
import {Sky} from '../vendor/jsm/objects/Sky.js';
import {L,cl,lerp,sstep,rnd,reseed,cx,hz,side,base,ground,mainH,SC,scX,CLIFF,KICK,RAIL,GATE,CP,CRYS,TREES,LIFT} from './course.js';
import {pineGeo,chairGeo,towerHeadGeo,gearMat} from './sculpt.js';

export const TOD={
 gold:{elev:86,az:28,turb:7,ray:2,mie:.006,sun:0xffb070,sunI:2.6,hemiS:0x8aa8f0,hemiG:0xe8c8b8,hemiI:.42,fog:0xd8b6a8,fogN:220,fogF:7200,env:.32,exp:.74},
 dawn:{elev:87.2,az:-40,turb:4,ray:3,mie:.004,sun:0xffc0c8,sunI:2.0,hemiS:0x9aa8e8,hemiG:0xd8c0d8,hemiI:.5,fog:0xc8b8d8,fogN:200,fogF:6800,env:.36,exp:.8},
 storm:{elev:60,az:28,turb:12,ray:.6,mie:.02,sun:0xe8eef8,sunI:.65,hemiS:0xd0d8e8,hemiG:0xc8ccd4,hemiI:1.05,fog:0xc4cad6,fogN:12,fogF:230,env:.5,exp:.82}};

const SNOWTEX={};
function valueNoise(N,G,seed0){reseed(seed0);const g=[];for(let i=0;i<G*G;i++)g.push(rnd());return(px,py)=>{const fx=px/N*G,fy=py/N*G,i0=Math.floor(fx),j0=Math.floor(fy),tx=fx-i0,ty=fy-j0,s=t=>t*t*(3-2*t),at=(i,j)=>g[((j%G+G)%G)*G+((i%G+G)%G)];
 return lerp(lerp(at(i0,j0),at(i0+1,j0),s(tx)),lerp(at(i0,j0+1),at(i0+1,j0+1),s(tx)),s(ty));};}
function snowNormal(){const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),h=new Float32Array(N*N);
 const vn=valueNoise(N,16,5),vn2=valueNoise(N,48,9);reseed(77);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++)h[j*N+i]=vn(i,j)*.7+vn2(i,j)*.22+rnd()*.07+Math.pow(Math.abs(Math.sin(j/N*Math.PI*32)),.6)*.07;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const dx=h[j*N+(i+1)%N]-h[j*N+(i+N-1)%N],dy=h[((j+1)%N)*N+i]-h[((j+N-1)%N)*N+i],nx=-dx*3,ny=-dy*3,l=Math.hypot(nx,ny,1),k=(j*N+i)*4;
  im.data[k]=(nx/l*.5+.5)*255;im.data[k+1]=(ny/l*.5+.5)*255;im.data[k+2]=(1/l*.5+.5)*255;im.data[k+3]=255;}
 x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
// glitter: hashed world-space cells flash when the sun reflects toward the eye
export function sparkle(m,SUN,dens=.9965){m.onBeforeCompile=sh=>{sh.uniforms.uSun={value:SUN};
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform vec3 uSun;')
  .replace('#include <tonemapping_fragment>','{float hh=fract(sin(dot(floor(vWP*26.),vec3(12.9898,78.233,37.719)))*43758.5453);vec3 vd=normalize(cameraPosition-vWP);float g=pow(max(0.,dot(reflect(-normalize(uSun),vec3(0.,1.,0.)),vd)),3.);gl_FragColor.rgb+=vec3(step('+dens.toFixed(4)+',hh)*(.6+g*5.))*smoothstep(160.,20.,length(cameraPosition-vWP));}\n#include <tonemapping_fragment>');};
 m.customProgramCacheKey=()=>'snowspark'+dens;return m;}

// ridged multifractal for the far range
function hash2(i,j){let h=i*374761393+j*668265263;h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)/4294967295;}
function vnoise(x,y){const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,s=t=>t*t*(3-2*t);return lerp(lerp(hash2(i,j),hash2(i+1,j),s(fx)),lerp(hash2(i,j+1),hash2(i+1,j+1),s(fx)),s(fy));}
function ridged(x,y){let a=0,w=.55,f=1,prev=1;for(let o=0;o<6;o++){let n=1-Math.abs(vnoise(x*f,y*f)*2-1);n*=n;a+=n*w*prev;prev=n;f*=2.03;w*=.5;}return a;}

export function buildWorld(R,scene){
 const W={scene,root:new THREE.Group(),SUN:new THREE.Vector3(0,1,0),tod:null,anim:[]};scene.add(W.root);const root=W.root;
 // ---------- sky + light ----------
 const sky=new Sky();sky.scale.setScalar(20000);scene.add(sky);W.sky=sky;
 const hemi=new THREE.HemisphereLight(0x8aa8f0,0xe8c8b8,.42);scene.add(hemi);W.hemi=hemi;
 const sun=new THREE.DirectionalLight(0xffb880,2.5);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=-60;sc.right=60;sc.top=60;sc.bottom=-60;sc.near=1;sc.far=900;sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;scene.add(sun,sun.target);W.sun=sun;
 scene.fog=new THREE.Fog(0xd8b6a8,220,7200);
 const pm=new THREE.PMREMGenerator(R);
 W.setTod=(id)=>{const T=TOD[id]||TOD.gold;W.tod=id;W.T=T;W.SUN.setFromSphericalCoords(1,THREE.MathUtils.degToRad(T.elev),THREE.MathUtils.degToRad(T.az));
  const u=sky.material.uniforms;u.turbidity.value=T.turb;u.rayleigh.value=T.ray;u.mieCoefficient.value=T.mie;u.mieDirectionalG.value=.86;u.sunPosition.value.copy(W.SUN);
  sun.color.set(T.sun);sun.intensity=T.sunI;hemi.color.set(T.hemiS);hemi.groundColor.set(T.hemiG);hemi.intensity=T.hemiI;scene.fog.color.set(T.fog);scene.fog.near=T.fogN;scene.fog.far=T.fogF;
  const es=new THREE.Scene(),s2=new Sky();s2.scale.setScalar(1000);s2.material.uniforms.sunPosition.value.copy(W.SUN);for(const k of['turbidity','rayleigh','mieCoefficient','mieDirectionalG'])s2.material.uniforms[k].value=u[k].value;es.add(s2);
  if(W.envRT)W.envRT.dispose();W.envRT=pm.fromScene(es);scene.environment=W.envRT.texture;scene.environmentIntensity=T.env;
  sky.visible=id!=='storm';if(W.mist)for(const m of W.mist)m.visible=id!=='storm';scene.background=id==='storm'?new THREE.Color(T.fog):null;if(W.snowfall)W.snowfall.visible=id==='storm';if(W.mist)for(const m of W.mist)m.material.color.set(id==='dawn'?0xf0d8e8:0xffe0c0);};
 // ---------- snow field ----------
 const SNOWN=snowNormal();
 const snowMat=sparkle(new THREE.MeshStandardMaterial({color:0xf2f4fb,roughness:.6,metalness:0,vertexColors:true,normalMap:SNOWN,normalScale:new THREE.Vector2(.75,.75),envMapIntensity:.45}),W.SUN);W.snowMat=snowMat;
 const US=[-460,-380,-300,-240,-200,-170,-148,-130,-115];for(let u=-102;u<=102;u+=3)US.push(u);US.push(115,130,148,170,200,240,300,380,460);
 const Z0=-160,Z1=L+320,DZ=3,rows=Math.floor((Z1-Z0)/DZ)+1,cols=US.length;
 {const pos=new Float32Array(rows*cols*3),uv=new Float32Array(rows*cols*2),col=new Float32Array(rows*cols*3),idx=new Uint32Array((rows-1)*(cols-1)*6);
  for(let r=0;r<rows;r++){const z=Z0+r*DZ,c0=cx(z);for(let k=0;k<cols;k++){const x=c0+US[k],i=r*cols+k;pos[i*3]=x;pos[i*3+1]=base(x,z);pos[i*3+2]=z;uv[i*2]=x/7;uv[i*2+1]=z/7;}}
  let n=0;for(let r=0;r<rows-1;r++)for(let k=0;k<cols-1;k++){const a=r*cols+k,b=a+1,c=a+cols,d=c+1;idx[n++]=a;idx[n++]=c;idx[n++]=b;idx[n++]=b;idx[n++]=c;idx[n++]=d;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(idx,1));g.computeVertexNormals();
  const nr=g.attributes.normal.array,cS=new THREE.Color(0xffffff),cB=new THREE.Color(0xdde4fa),cR=new THREE.Color(0x5e5664),cR2=new THREE.Color(0x7a6a60),t=new THREE.Color(),vn=(x,z)=>vnoise(x*.05,z*.05);
  for(let r=0;r<rows;r++){const z=Z0+r*DZ;for(let k=0;k<cols;k++){const i=r*cols+k,x=pos[i*3],a=Math.abs(US[k]),ny=nr[i*3+1],nz=vn(x,z);
   t.copy(cS).lerp(cB,cl(a/110,0,1)*.8+nz*.15);const n2=vnoise(x*.012+7,z*.004),rock=sstep(.66,.42,ny+(nz-.5)*.22+(n2-.5)*.35);if(rock>0)t.lerp(nz>.5?cR:cR2,rock);col[i*3]=t.r;col[i*3+1]=t.g;col[i*3+2]=t.b;}}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const m=new THREE.Mesh(g,snowMat);m.receiveShadow=true;root.add(m);W.terrain=m;}
 // visual height of the terrain mesh (bilinear over its grid) so trails and boards sit on what you see
 const P=W.terrain.geometry.attributes.position.array;
 const rowY=(r,x)=>{const u=x-cx(Z0+r*DZ);let k;if(u<-102||u>102){k=0;while(k<cols-2&&US[k+1]<u)k++;}else k=9+Math.floor((u+102)/3);k=cl(k,0,cols-2);const u0=US[k],u1=US[k+1],t=cl((u-u0)/(u1-u0),0,1);return lerp(P[(r*cols+k)*3+1],P[(r*cols+k+1)*3+1],t);};
 W.meshY=(x,z)=>{const fr=(z-Z0)/DZ,r=cl(Math.floor(fr),0,rows-2),t=cl(fr-r,0,1);return lerp(rowY(r,x),rowY(r+1,x),t);};
 // ---------- far range ----------
 {const N=150,X0=-7500,X1=7500,ZA=-6000,ZB=10000,pos=new Float32Array((N+1)*(N+1)*3),col=new Float32Array((N+1)*(N+1)*3),idx=[];
  const H=(x,z)=>{const zc=cl(z,Z0,Z1),d=Math.abs(x-cx(zc));let h=hz(zc)+side(Math.min(d,470))+Math.max(0,d-470)*.9;
   if(z>Z1)h-=(z-Z1)*.2;if(z<Z0)h+=(Z0-z)*.45;
   const amp=sstep(380,1500,d)*1100+sstep(L+900,L+5200,z)*1900*sstep(0,600,Math.abs(x-cx(Z1))+300)+sstep(-400,-2600,z)*900;
   h+=ridged(x*.00042+3.1,z*.00042+7.7)*amp;if(d<480&&z>Z0-10&&z<Z1+10)h-=40;return h;};
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=lerp(X0,X1,i/N),z=lerp(ZA,ZB,j/N),k=(j*(N+1)+i)*3;pos[k]=x;pos[k+1]=H(x,z);pos[k+2]=z;}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;idx.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const nr=g.attributes.normal.array,cS=new THREE.Color(0xf4f6ff),cR=new THREE.Color(0x5a5266),cF=new THREE.Color(0x24382c),t=new THREE.Color();
  for(let v=0;v<(N+1)*(N+1);v++){const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2],ny=nr[v*3+1],zc=cl(z,Z0,Z1),rel=y-hz(zc)+(z>Z1?(z-Z1)*.2:0),n=vnoise(x*.004,z*.004);
   const snow=sstep(.38,.62,ny+n*.25-.1)*sstep(60,320,rel+n*220);t.copy(cR).lerp(cS,snow);const forest=sstep(380,140,rel+n*160)*sstep(.55,.8,ny);if(forest>0)t.lerp(cF,forest*.85);
   col[v*3]=t.r;col[v*3+1]=t.g;col[v*3+2]=t.b;}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0,flatShading:true,envMapIntensity:.4}));root.add(m);W.range=m;}
 // ---------- kickers ----------
 const lipMat=new THREE.MeshStandardMaterial({color:0x3a8aff,emissive:0x1a4aaa,emissiveIntensity:.8}),poleMat=new THREE.MeshStandardMaterial({color:0xff7a3a,emissive:0xff5a1a,emissiveIntensity:.6});
 for(const k of KICK){const nx=10,nz=12,Pp=[],I=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=k.x-k.w+i/nx*k.w*2,z=k.z-k.len+j/nz*k.len-.001;Pp.push(x,ground(x,z)+.02,z);}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;I.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}
  const s=Pp.length/3;for(let i=0;i<=nx;i++){const x=k.x-k.w+i/nx*k.w*2,z=k.z-.001;Pp.push(x,ground(x,z)+.02,z,x,base(x,z+.01)-.3,z+.05);}for(let i=0;i<nx;i++){const a=s+i*2;I.push(a,a+1,a+2,a+2,a+1,a+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));g.setIndex(I);g.computeVertexNormals();g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(Pp.length).fill(.97),3));
  const uvs=[];for(let i=0;i<Pp.length/3;i++)uvs.push(Pp[i*3]/7,Pp[i*3+2]/7);g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  const m=new THREE.Mesh(g,snowMat);m.castShadow=m.receiveShadow=true;root.add(m);
  const lip=new THREE.Mesh(new THREE.BoxGeometry(k.w*2,.12,.2),lipMat);lip.position.set(k.x,ground(k.x,k.z-.05)+.06,k.z-.05);root.add(lip);
  for(const s2 of[-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,1.8,6),poleMat);p.position.set(k.x+s2*(k.w+.7),base(k.x+s2*(k.w+.7),k.z)+.9,k.z);root.add(p);}}
 // ---------- rails and boxes ----------
 {const railM=new THREE.MeshStandardMaterial({color:0xd8dde6,metalness:.9,roughness:.25}),boxM=new THREE.MeshStandardMaterial({color:0xffc83a,roughness:.45,metalness:.1}),postM=new THREE.MeshStandardMaterial({color:0x2a2e38,roughness:.6});
  for(const r of RAIL){const a=new THREE.Vector3(r.x0,r.y0,r.z0),b=new THREE.Vector3(r.x1,r.y1,r.z1),mid=a.clone().add(b).multiplyScalar(.5),len=a.distanceTo(b);
   const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),b.clone().sub(a).normalize());
   const g=r.kind==='box'?new THREE.BoxGeometry(r.w*2,.12,len):new THREE.CylinderGeometry(.05,.05,len,10).rotateX(Math.PI/2);
   const m=new THREE.Mesh(g,r.kind==='box'?boxM:railM);m.position.copy(mid);if(r.kind==='box')m.position.y-=.06;m.quaternion.copy(q);m.castShadow=true;root.add(m);
   if(r.kind==='box'){const sk=new THREE.Mesh(new THREE.BoxGeometry(r.w*2-.04,.5,len),postM);sk.position.copy(mid);sk.position.y-=.37;sk.quaternion.copy(q);sk.castShadow=true;root.add(sk);}
   else for(let t=.08;t<1;t+=.28){const p=a.clone().lerp(b,t),gy=base(p.x,p.z);const post=new THREE.Mesh(new THREE.CylinderGeometry(.04,.05,p.y-gy+.3,6),postM);post.position.set(p.x,(p.y+gy-.3)/2,p.z);root.add(post);}}}
 // ---------- gates ----------
 {const poleG=new THREE.CylinderGeometry(.07,.07,2.4,6),flagS=new THREE.Shape();flagS.moveTo(0,0);flagS.lineTo(1.1,-.35);flagS.lineTo(0,-.7);flagS.closePath();const flagG=new THREE.ShapeGeometry(flagS);
  W.gateGroup=new THREE.Group();root.add(W.gateGroup);
  GATE.forEach((g,i)=>{const colr=i%2?0x3a7aff:0xff3a4a,mat=new THREE.MeshStandardMaterial({color:colr,emissive:colr,emissiveIntensity:.25,side:THREE.DoubleSide});g.mat=mat;g.poles=[];
   for(const s of[-1,1]){const x=g.x+s*4.5,y=base(x,g.z);const p=new THREE.Mesh(poleG,mat);p.position.set(x,y+1.2,g.z);p.castShadow=true;W.gateGroup.add(p);const f=new THREE.Mesh(flagG,mat);f.position.set(x,y+2.35,g.z);f.rotation.y=s>0?Math.PI:0;W.gateGroup.add(f);g.poles.push(f);}});}
 // ---------- checkpoints: tall blue banner flags either side ----------
 {const m=new THREE.MeshStandardMaterial({color:0x2a8aff,emissive:0x0a3aa0,emissiveIntensity:.5,side:THREE.DoubleSide}),pm2=new THREE.MeshStandardMaterial({color:0x22262e});
  const flag=new THREE.PlaneGeometry(1.1,3.2);flag.translate(.55,0,0);
  for(const z of CP.slice(1)){for(const s of[-1,1]){const x=cx(z)+s*30,y=base(x,z);const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,5.4,6),pm2);p.position.set(x,y+2.7,z);root.add(p);
   const f=new THREE.Mesh(flag,m);f.position.set(x,y+3.6,z);f.rotation.y=s>0?Math.PI:0;root.add(f);W.anim.push(t=>{f.rotation.y=(s>0?Math.PI:0)+Math.sin(t*2+z)*.18;});}}}
 // ---------- cornice rock bands ----------
 const rockG=new THREE.DodecahedronGeometry(1,1);{const pa=rockG.attributes.position;reseed(3);for(let i=0;i<pa.count;i++){const v=new THREE.Vector3().fromBufferAttribute(pa,i),k=1+(vnoise(v.x*2+5,v.y*2+v.z*2)-.5)*.5;pa.setXYZ(i,v.x*k,v.y*k,v.z*k);}rockG.computeVertexNormals();}
 const rockM=new THREE.MeshStandardMaterial({color:0x6a6270,roughness:.92,flatShading:true});
 {const list=[];reseed(19);
  for(const c of CLIFF){for(let d=c.a+2;d<c.b-1;d+=2.2){const z=c.z+1.2,x=cx(z)+d,top=mainH(cx(c.z-1)+d,c.z-1),bot=base(x,z+4);const s=1.4+rnd()*1.2;list.push([x,(top+bot)/2-.6,z+.6,s*1.3,Math.max(1,(top-bot)*.62),s*1.1]);}}
  for(let i=0;i<380;i++){const z=rnd()*L,u=(rnd()<.5?-1:1)*(46+rnd()*140),x=cx(z)+u,s=.8+rnd()*3.2;list.push([x,base(x,z)+s*.25,z,s,s*.7,s]);}
  const rocks=new THREE.InstancedMesh(rockG,rockM,list.length),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),Pv=new THREE.Vector3();
  list.forEach((a,i)=>{Q.setFromEuler(new THREE.Euler(rnd()*.6,rnd()*6,rnd()*.6));Pv.set(a[0],a[1],a[2]);S.set(a[3],a[4],a[5]);M.compose(Pv,Q,S);rocks.setMatrixAt(i,M);});
  rocks.castShadow=rocks.receiveShadow=true;root.add(rocks);
  // snow caps on the rock band tops
  const capM=sparkle(new THREE.MeshStandardMaterial({color:0xf4f8ff,roughness:.6}),W.SUN,.993);
  for(const c of CLIFF){const g=new THREE.BoxGeometry(c.b-c.a-6,.5,2.2,12,1,2);const pa=g.attributes.position;for(let i=0;i<pa.count;i++)pa.setY(i,pa.getY(i)+Math.sin(pa.getX(i)*1.3)*.12);g.computeVertexNormals();
   const m=new THREE.Mesh(g,capM);const d=(c.a+c.b)/2;m.position.set(cx(c.z)+d,mainH(cx(c.z-1)+d,c.z-1)-.05,c.z-.4);m.castShadow=true;root.add(m);}}
 // ---------- forest: Blender pines near the camera, light cone trees further off ----------
 {const NT=TREES.length,foliG=new THREE.ConeGeometry(1,1,8),capG=new THREE.ConeGeometry(1,1,8),trunkG=new THREE.CylinderGeometry(.18,.26,1,5);
  const foli=new THREE.InstancedMesh(foliG,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85}),NT*3),caps=new THREE.InstancedMesh(capG,sparkle(new THREE.MeshStandardMaterial({color:0xf4f8ff,roughness:.6}),W.SUN,.993),NT*3),trunks=new THREE.InstancedMesh(trunkG,new THREE.MeshStandardMaterial({color:0x4a3424,roughness:.9}),NT);
  const kitM=gearMat(),pA=new THREE.InstancedMesh(pineGeo('pineA','#2a4a32'),kitM,900),pB=new THREE.InstancedMesh(pineGeo('pineB','#304a2a'),kitM,900);
  for(const m of[foli,caps,trunks,pA,pB]){m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;root.add(m);}
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),Pv=new THREE.Vector3(),C=new THREE.Color(),Y=new THREE.Vector3(0,1,0);
  let lastX=1e9,lastZ=1e9,near=150;
  W.forest=(camX,camZ,q,force)=>{near=q===0?0:q===1?90:150;if(!force&&Math.hypot(camX-lastX,camZ-lastZ)<16)return;lastX=camX;lastZ=camZ;let nf=0,na=0,nb=0;
   for(const t of TREES){const dx=t.x-camX,dz=t.z-camZ,dd=dx*dx+dz*dz;Q.setFromAxisAngle(Y,t.r*6.28);
    if(dd<near*near&&(t.k?nb<900:na<900)){const s=t.h/(t.k?8:10);Pv.set(t.x,t.y-.3,t.z);S.set(s,s,s);M.compose(Pv,Q,S);if(t.k)pB.setMatrixAt(nb++,M);else pA.setMatrixAt(na++,M);continue;}
    const h=t.h,y=t.y;Pv.set(t.x,y+h*.12,t.z);S.set(1,h*.25,1);M.compose(Pv,Q,S);trunks.setMatrixAt(nf,M);
    for(let j=0;j<3;j++){const r=h*(.32-.075*j),th=h*.44;Pv.set(t.x,y+h*(.3+.21*j)+th*.25,t.z);S.set(r,th,r);M.compose(Pv,Q,S);foli.setMatrixAt(nf*3+j,M);C.setHSL(.38+t.r*.06,.32+t.r*.12,.12+((t.r*7)%1)*.06);foli.setColorAt(nf*3+j,C);
     Pv.y+=th*.18;S.set(r*.78,th*.62,r*.78);M.compose(Pv,Q,S);caps.setMatrixAt(nf*3+j,M);}nf++;}
   foli.count=caps.count=nf*3;trunks.count=nf;pA.count=na;pB.count=nb;for(const m of[foli,caps,trunks,pA,pB]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}};
  W.forest(0,0,2,true);}
 // ---------- base lodge, start and finish arches ----------
 {const z=L+44,x=cx(z)+26,y=base(x,z),g=new THREE.Group();
  const stone=new THREE.MeshStandardMaterial({color:0x7a7480,roughness:.92}),wood=new THREE.MeshStandardMaterial({color:0x6a3e24,roughness:.78}),dark=new THREE.MeshStandardMaterial({color:0x3a2416,roughness:.8}),
   roof=sparkle(new THREE.MeshStandardMaterial({color:0xf4f6ff,roughness:.55}),W.SUN,.993),glow=new THREE.MeshStandardMaterial({color:0xffc070,emissive:0xff9a3a,emissiveIntensity:2.6});
  const add=(geo,m,px,py,pz,ry=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(px,py,pz);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;g.add(o);return o;};
  add(new THREE.BoxGeometry(30,3,16),stone,0,1.5,0);add(new THREE.BoxGeometry(28,7,14),wood,0,6.5,0);
  const gable=new THREE.Shape();gable.moveTo(-15.5,0);gable.lineTo(0,11);gable.lineTo(15.5,0);gable.closePath();const rg=new THREE.ExtrudeGeometry(gable,{depth:18,bevelEnabled:false});rg.translate(0,0,-9);
  add(rg,roof,0,10,0).scale.set(1,1,1);const inner=new THREE.ExtrudeGeometry(gable,{depth:14.4,bevelEnabled:false});inner.translate(0,0,-7.2);add(inner,wood,0,9.9,0).scale.set(.9,.9,1);
  // glass gable facing up the hill, mullions
  const gl=new THREE.Shape();gl.moveTo(-9,0);gl.lineTo(0,7.2);gl.lineTo(9,0);gl.closePath();add(new THREE.ShapeGeometry(gl),glow,0,10.2,-7.3,Math.PI);
  for(let i=-3;i<=3;i++)add(new THREE.BoxGeometry(.25,7.6*(1-Math.abs(i)/3.6),.3),dark,i*2.6,10.2+3.8*(1-Math.abs(i)/3.6),-7.45);
  for(let i=0;i<6;i++)add(new THREE.PlaneGeometry(2.4,2.8),glow,-11+i*4.4,6.2,-7.06,Math.PI);
  add(new THREE.BoxGeometry(32,.4,6),wood,0,3.2,-10);for(let i=0;i<=16;i++)add(new THREE.BoxGeometry(.15,1.1,.15),dark,-16+i*2,3.9,-12.9);add(new THREE.BoxGeometry(32,.15,.15),dark,0,4.45,-12.9);
  const ch=add(new THREE.BoxGeometry(2,9,2),stone,9,15,3);W.smokeAt=new THREE.Vector3(x+9,y+19.6,z+3);
  // a second cabin and the lift station
  const c2=new THREE.Group();c2.add(new THREE.Mesh(new THREE.BoxGeometry(10,5,8),wood));const r2=new THREE.Mesh(new THREE.CylinderGeometry(0,7.5,4,4,1),roof);r2.rotation.y=Math.PI/4;r2.position.y=4.5;r2.scale.set(1,1,.8);c2.add(r2);c2.position.set(-30,2.5,14);c2.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});g.add(c2);
  for(let i=0;i<3;i++)add(new THREE.PlaneGeometry(1.6,1.8),glow,-33+i*3,2.8,9.95,Math.PI);
  g.position.set(x,y-1.5,z);root.add(g);const pl=new THREE.PointLight(0xffa050,80,50,2);pl.position.set(x,y+6,z-14);root.add(pl);
  // banner flags along the finish corral
  const fm=[0xff6a3a,0xffd04a,0x3a9aff,0x46e0b0];for(let i=0;i<10;i++){const zz=L+6+i*3.5;for(const s of[-1,1]){const xx=cx(zz)+s*14,yy=base(xx,zz);const p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,3.6,5),dark);p.position.set(xx,yy+1.8,zz);root.add(p);
   const f=new THREE.Mesh(new THREE.PlaneGeometry(.8,2.2).translate(.4,0,0),new THREE.MeshStandardMaterial({color:fm[(i+(s>0?1:0))%4],side:THREE.DoubleSide,emissive:fm[(i+(s>0?1:0))%4],emissiveIntensity:.2}));f.position.set(xx,yy+2.4,zz);root.add(f);W.anim.push(t=>{f.rotation.y=Math.sin(t*2.6+i)*.4+(s>0?Math.PI:0);});}}}
 // arches: inflatable-style half rings with a banner, moved to each event's start and finish
 function arch(colr,text){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:colr,roughness:.5,emissive:colr,emissiveIntensity:.25});
  const t=new THREE.Mesh(new THREE.TorusGeometry(13,.9,12,40,Math.PI),m);t.castShadow=true;g.add(t);
  const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');x.fillStyle='#14122a';x.fillRect(0,0,1024,128);x.fillStyle='#ffd04a';x.font='bold 84px Anton, Impact, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,512,68);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const b=new THREE.Mesh(new THREE.PlaneGeometry(14,1.75),new THREE.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.35,side:THREE.DoubleSide}));b.position.y=11.2;b.position.z=-.95;b.rotation.y=Math.PI;g.add(b);
  root.add(g);return g;}
 W.startArch=arch(0x3a9aff,'SUMMIT RUSH · START');W.finishArch=arch(0xff6a3a,'FINISH');
 W.placeArches=(z0,z1)=>{for(const[a,z]of[[W.startArch,z0+6],[W.finishArch,z1]]){const x=cx(z),dz=cx(z+1)-x;a.position.set(x,base(x,z)-1.2,z);a.rotation.y=Math.atan2(dz,1)*-1;}};
 // ---------- chairlift ----------
 {const T=LIFT.towers,steel=new THREE.MeshStandardMaterial({color:0x8a9098,metalness:.6,roughness:.4}),segYaw=i=>{const a=T[Math.max(0,Math.min(T.length-2,i))],b=T[Math.max(0,Math.min(T.length-2,i))+1];return Math.atan2(b.x-a.x,b.z-a.z);};
  const head=towerHeadGeo(),km=gearMat();
  T.forEach((t,ti)=>{const yaw=(segYaw(ti-1)+segYaw(ti))/2;const p=new THREE.Mesh(new THREE.CylinderGeometry(.38,.55,t.h,10),steel);p.position.set(t.x,t.y+t.h/2,t.z);p.castShadow=true;root.add(p);
   const hm=new THREE.Mesh(head,km);hm.position.set(t.x,t.top+.2,t.z);hm.rotation.y=yaw+Math.PI/2;hm.castShadow=true;root.add(hm);t.yaw=yaw;});
  const pts=[[],[]];for(const t of T){const perp=new THREE.Vector3(Math.cos(t.yaw),0,-Math.sin(t.yaw));for(let s=0;s<2;s++)pts[s].push(new THREE.Vector3(t.x,t.top-.05,t.z).addScaledVector(perp,s?2.5:-2.5));}
  const cableM=new THREE.LineBasicMaterial({color:0x22252c});for(const arr of pts){const sag=[];for(let i=0;i<arr.length-1;i++)for(let k=0;k<8;k++){const t=k/8;sag.push(arr[i].clone().lerp(arr[i+1],t).add(new THREE.Vector3(0,-Math.sin(Math.PI*t)*1.5,0)));}sag.push(arr[arr.length-1]);root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(sag),cableM));}
  // stations: a shed and a bullwheel at each end
  for(const[e,s]of[[T[0],1],[T[T.length-1],-1]]){const st=new THREE.Mesh(new THREE.BoxGeometry(8,5,10),new THREE.MeshStandardMaterial({color:0x4a5060,roughness:.6}));st.position.set(e.x,e.y+2.5,e.z+s*-6);st.castShadow=true;root.add(st);
   const bw=new THREE.Mesh(new THREE.TorusGeometry(2.5,.12,6,28),steel);bw.rotation.x=Math.PI/2;bw.position.set(e.x,e.top,e.z);root.add(bw);}
  const NC=64,chairs=new THREE.InstancedMesh(chairGeo(),km,NC);chairs.castShadow=true;chairs.frustumCulled=false;root.add(chairs);
  const lens=[0];for(let i=1;i<T.length;i++)lens.push(lens[i-1]+Math.hypot(T[i].x-T[i-1].x,T[i].z-T[i-1].z));const total=lens[lens.length-1];
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Pv=new THREE.Vector3(),S=new THREE.Vector3(1,1,1);
  let segI=1;const at=(s,arr)=>{s=((s%total)+total)%total;let i=1;while(i<lens.length-1&&lens[i]<s)i++;segI=i;const t=(s-lens[i-1])/(lens[i]-lens[i-1]);return Pv.copy(arr[i-1]).lerp(arr[i],t).add(new THREE.Vector3(0,-Math.sin(Math.PI*t)*1.5-2.4,0));};
  W.anim.push(t=>{for(let i=0;i<NC;i++){const up=i%2,s=(i>>1)/(NC/2)*total+t*2.4*(up?1:-1);at(s,pts[up]);Q.setFromAxisAngle(new THREE.Vector3(0,1,0),segYaw(segI-1)+(up?Math.PI:0));M.compose(Pv,Q,S);chairs.setMatrixAt(i,M);}chairs.instanceMatrix.needsUpdate=true;});}
 // ---------- ice crystals ----------
 {const g=new THREE.OctahedronGeometry(.55,0);g.scale(1,1.6,1);const m=new THREE.MeshStandardMaterial({color:0xaef0ff,emissive:0x4ad0ff,emissiveIntensity:1.6,metalness:.3,roughness:.1,transparent:true,opacity:.92});
  const halo=new THREE.SpriteMaterial({map:glowTex(),color:0x7ae0ff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.7});
  for(const c of CRYS){const o=new THREE.Group(),me=new THREE.Mesh(g,m);o.add(me);const s=new THREE.Sprite(halo);s.scale.setScalar(3.2);o.add(s);o.position.set(c.x,c.y,c.z);root.add(o);c.obj=o;W.anim.push(t=>{me.rotation.y=t*1.8;o.position.y=c.y+Math.sin(t*2+c.z)*.15;});}}
 // ---------- valley mist ----------
 {W.mist=[];const tx=glowTex(true);for(let i=0;i<14;i++){const z=300+i*240+rnd()*80,x=cx(Math.min(z,L))+(rnd()-.5)*260,m=new THREE.Mesh(new THREE.PlaneGeometry(520,90),new THREE.MeshBasicMaterial({map:tx,color:0xffe0c0,transparent:true,opacity:.16+rnd()*.1,depthWrite:false,fog:true}));
   m.position.set(x,hz(Math.min(z,L))+14+rnd()*20,z+400);root.add(m);W.mist.push(m);}}
 // ---------- falling snow (storm) ----------
 {const N=4000,pp=new Float32Array(N*3);for(let i=0;i<N;i++){pp[i*3]=(rnd()-.5)*80;pp[i*3+1]=rnd()*40;pp[i*3+2]=(rnd()-.5)*80;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:{value:0},uC:{value:new THREE.Vector3()}},
   vertexShader:'uniform float uT;uniform vec3 uC;void main(){vec3 p=position;p.y=mod(p.y-uT*3.5,40.)-14.;p.x+=sin(uT*.8+position.z)*1.5+uT*2.;p.xz=mod(p.xz-uC.xz+40.,80.)-40.;vec4 mv=modelViewMatrix*vec4(p+vec3(uC.x,uC.y,uC.z),1.);gl_PointSize=clamp(90./-mv.z,1.,7.);gl_Position=projectionMatrix*mv;}',
   fragmentShader:'void main(){vec2 d=gl_PointCoord-.5;if(dot(d,d)>.25)discard;gl_FragColor=vec4(1.,1.,1.,.8);}'});
  const s=new THREE.Points(g,m);s.frustumCulled=false;s.visible=false;scene.add(s);W.snowfall=s;}
 W.update=(t,cam,q)=>{for(const f of W.anim)f(t);if(W.snowfall.visible){W.snowfall.material.uniforms.uT.value=t;W.snowfall.material.uniforms.uC.value.copy(cam.position);}W.forest(cam.position.x,cam.position.z,q);for(const m of W.mist)m.quaternion.copy(cam.quaternion);};
 return W;}

let GT=null,GT2=null;
export function glowTex(wide){if(wide&&GT2)return GT2;if(!wide&&GT)return GT;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(wide?.5:.25,'rgba(255,255,255,'+(wide?.45:.5)+')');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);if(wide)GT2=t;else GT=t;return t;}
