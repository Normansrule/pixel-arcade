// DROPZONE — nature + atmosphere: wind-swayed grass tufts in chunked instanced meshes (only chunks near the camera draw),
// instanced boulders, the grass mask shared with the ground shader, and the match conditions (time of day + weather):
// sun, sky, fog, hemisphere light, sea tint, wet streets, rain streaks around the camera and lightning.
import * as THREE from '../vendor/three.module.min.js';
import {ROADS,RW,SW} from './map.js';
import {LAND} from './world.js';
const V=THREE.Vector3;
const hh=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);};
const vn=(x,z)=>{const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,u=fx*fx*(3-2*fx),w=fz*fz*(3-2*fz);return (hh(ix,iz)*(1-u)+hh(ix+1,iz)*u)*(1-w)+(hh(ix,iz+1)*(1-u)+hh(ix+1,iz+1)*u)*w;};

// 0..1 how grassy the open ground is at (x,z): the west suburbs, the parks, the outer ring of the city (not the harbour quay)
// and noisy verges elsewhere. Roads and pavements are never grassy.
export function grassAt(x,z,parks){if(onRoad(x,z))return 0;let g=0;
 if(x<-170&&z>-170&&z<230)g=1;
 for(const q of parks)if(x>q[0]&&x<q[2]&&z>q[1]&&z<q[3])return 1;
 const e=Math.max(Math.abs(x),Math.abs(z));if(e>262&&x<236&&e<LAND-12)g=Math.max(g,.9);
 const n=vn(x*.035+11,z*.035-7);if(n>.62&&x<236)g=Math.max(g,Math.min(1,(n-.62)*6));
 if(z<-246&&x>40)g*=.3;// foundry soot
 return g;}
export function onRoad(x,z){for(const r of ROADS){if(Math.abs(x-r)<RW+SW+.4||Math.abs(z-r)<RW+SW+.4)return true;}return false;}

/* ---------- grass ---------- */
function bladeTex(){const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d');
 for(let i=0;i<34;i++){const bx=6+Math.random()*116,h=60+Math.random()*64,lean=(Math.random()-.5)*26,w=2+Math.random()*3;const g=x.createLinearGradient(0,128,0,128-h);
  const t=Math.random();g.addColorStop(0,`rgb(${40+t*20|0},${62+t*20|0},${26})`);g.addColorStop(.6,`rgb(${92+t*40|0},${122+t*30|0},${48+t*10|0})`);g.addColorStop(1,`rgb(${150+t*50|0},${160+t*30|0},${80})`);
  x.fillStyle=g;x.beginPath();x.moveTo(bx-w,128);x.quadraticCurveTo(bx+lean*.3,128-h*.6,bx+lean,128-h);x.quadraticCurveTo(bx+lean*.3+w*.3,128-h*.6,bx+w,128);x.fill();}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=2;return t;}
function tuftGeo(){const P=[],U=[],N=[],I=[];let v=0;for(let k=0;k<3;k++){const a=k*Math.PI/3,cx=Math.cos(a)*.42,cz=Math.sin(a)*.42;
  P.push(-cx,0,-cz, cx,0,cz, cx,.55,cz, -cx,.55,-cz);U.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++)N.push(0,1,0);I.push(v,v+1,v+2,v,v+2,v+3);v+=4;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g;}
export function buildGrass(scene,MAP,W){const tex=bladeTex(),geo=tuftGeo(),U={uT:{value:0},uWind:{value:1}};
 const mat=new THREE.MeshStandardMaterial({map:tex,alphaTest:.42,side:THREE.DoubleSide,roughness:.95,color:0xd8e0c0});
 mat.onBeforeCompile=s=>{s.uniforms.uT=U.uT;s.uniforms.uWind=U.uWind;s.vertexShader='uniform float uT,uWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);float sw=sin(uT*1.7+wp.x*.21+wp.z*.17)*.6+sin(uT*3.1+wp.x*.5)*.25;transformed.x+=sw*.13*uWind*position.y;transformed.z+=sw*.07*uWind*position.y;`);};
 const CH=40,chunks=new Map(),foot=MAP.foot;let sd=9;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
 for(let i=0;i<70000;i++){const x=(r()-.5)*(LAND*2-20),z=(r()-.5)*(LAND*2-20);const g=grassAt(x,z,MAP.parks);if(g<.35||r()>g)continue;
  if(foot.some(f=>x>f.x0-.6&&x<f.x1+.6&&z>f.z0-.6&&z<f.z1+.6))continue;const y=W.groundAt(x,z,1.2,.2);if(y>.3||y<-.4)continue;
  const k=Math.floor(x/CH)+','+Math.floor(z/CH);if(!chunks.has(k))chunks.set(k,[]);chunks.get(k).push([x,y,z,r()*6.3,.7+r()*.7,r()]);}
 const list=[],m4=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new V(0,1,0),col=new THREE.Color();
 for(const[k,pts]of chunks){const im=new THREE.InstancedMesh(geo,mat,pts.length);pts.forEach((p,i)=>{q.setFromAxisAngle(Y,p[3]);m4.compose(new V(p[0],p[1],p[2]),q,new V(p[4],p[4]*(.8+p[5]*.6),p[4]));im.setMatrixAt(i,m4);col.setRGB(.8+p[5]*.35,.85+p[5]*.25,.7+p[5]*.2);im.setColorAt(i,col);});
  im.computeBoundingSphere();im.receiveShadow=true;im.castShadow=false;const[cx,cz]=k.split(',').map(Number);im.userData.c=new V((cx+.5)*CH,0,(cz+.5)*CH);im.userData.n=pts.length;scene.add(im);list.push(im);}
 let dens=1;
 return{U,list,count:list.reduce((s,m)=>s+m.userData.n,0),
  setQuality(qq){dens=qq>=2?1:qq===1?.6:.3;},
  update(t,camPos,wind){U.uT.value=t;U.uWind.value=wind;const far=camPos.y>24?0:95;for(const im of list){const d=Math.hypot(im.userData.c.x-camPos.x,im.userData.c.z-camPos.z);im.visible=d<far;if(im.visible)im.count=Math.max(1,Math.floor(im.userData.n*(d<55?dens:dens*.5)));}}};}

/* ---------- boulders ---------- */
export function buildRocks(scene,MAP,T){const rocks=MAP.props.filter(p=>p.k==='rock');if(!rocks.length)return null;
 const vars=[0,1,2].map(s=>{const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position,v=new V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=vn(v.x*1.7+s*9,v.z*1.7+v.y*1.3)*.5+vn(v.x*4+s,v.y*4)*.18;const fl=v.y<0?.35:1;v.multiplyScalar(.72+n);v.y*=.62*fl;v.x*=1+s*.12;p.setXYZ(i,v.x,v.y,v.z);}
  g.computeVertexNormals();const c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const y=p.getY(i),k=.62+.38*Math.min(1,Math.max(0,y+.3))+(hh(i,s)-.5)*.08,moss=p.getY(i)>.25&&hh(i*3,s)>.6?1:0;c[i*3]=k*(moss?.72:1);c[i*3+1]=k*(moss?.86:1);c[i*3+2]=k*(moss?.62:1);}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;});
 const mat=new THREE.MeshStandardMaterial({map:T.conc.map,normalMap:T.conc.normalMap,vertexColors:true,color:0x9a968c,roughness:.92});
 const by=[[],[],[]];rocks.forEach((r,i)=>by[i%3].push(r));const m4=new THREE.Matrix4(),q=new THREE.Quaternion();const out=[];
 by.forEach((L,s)=>{if(!L.length)return;const im=new THREE.InstancedMesh(vars[s],mat,L.length);L.forEach((r,i)=>{q.setFromEuler(new THREE.Euler(0,r.r,0));m4.compose(new V(r.x,r.y,r.z),q,new V(r.s*1.05,r.s,r.s*.92));im.setMatrixAt(i,m4);});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);out.push(im);});
 return out;}

/* ---------- conditions: time of day + weather ---------- */
export const CONDS={
 clear:{n:'CLEAR MORNING',sun:[.5,.5,.28],sunC:0xfff1dc,sunI:2.6,hemS:0xbfd4ea,hemG:0x6a604e,hemI:1.0,fog:0xbccbd6,fd:.0012,top:0x3a76c2,hor:0xd4e2ec,cloud:.32,sea:0xb4c8d4,exp:1.06,tint:0xfff6ec,wet:0,rain:0,wind:.8},
 haze:{n:'HAZY NOON',sun:[.42,.62,.36],sunC:0xfff0d8,sunI:2.2,hemS:0xc4ccd4,hemG:0x6a5e4c,hemI:1.05,fog:0xc6c3b6,fd:.0017,top:0x4f7db4,hor:0xd8d2c2,cloud:.5,sea:0xb8c4c8,exp:1.05,tint:0xfff4e6,wet:0,rain:0,wind:1},
 dusk:{n:'GOLDEN HOUR',sun:[.78,.17,.32],sunC:0xffb06a,sunI:2.5,hemS:0x8e96c0,hemG:0x5e4a3a,hemI:.85,fog:0xd8a884,fd:.0015,top:0x34508e,hor:0xf2b47e,cloud:.45,sea:0xd8a080,exp:1.1,tint:0xffe8d0,wet:0,rain:0,wind:.7},
 storm:{n:'STORM FRONT',sun:[.25,.82,.3],sunC:0xc8d2dc,sunI:.85,hemS:0xa8b2bc,hemG:0x4a4c4c,hemI:1.35,fog:0x8a939c,fd:.0032,top:0x58626c,hor:0x9ca4ac,cloud:1,sea:0x8a98a0,exp:1.12,tint:0xe8f0ff,wet:1,rain:1,wind:2.2}};
export const COND_KEYS=['clear','haze','dusk','storm'];

export class Atmos{
 constructor(o){Object.assign(this,o);// {scene,sun,hemi,sky,sea,mats,sunDir,refreshEnv}
  this.k='haze';this.C=CONDS.haze;this.flash=0;this.boltT=12;this.t=0;
  const N=1600;this.rN=N;const P=new Float32Array(N*6);this.rP=P;this.rO=new Float32Array(N*3);for(let i=0;i<N;i++){this.rO[i*3]=(Math.random()-.5)*60;this.rO[i*3+1]=Math.random()*30;this.rO[i*3+2]=(Math.random()-.5)*60;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
  this.rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xb8c4d0,transparent:true,opacity:.42,depthWrite:false,fog:true}));this.rain.frustumCulled=false;this.rain.visible=false;this.scene.add(this.rain);
  this.base={sky:this.hemi.color.clone()};}
 set(k){const C=CONDS[k]||CONDS.haze;this.k=k;this.C=C;const{sun,hemi,sky,sea,scene}=this;
  this.sunDir.set(...C.sun).normalize();sun.color.set(C.sunC);sun.intensity=C.sunI;hemi.color.set(C.hemS);hemi.groundColor.set(C.hemG);hemi.intensity=C.hemI;
  scene.fog.color.set(C.fog);scene.background.set(C.fog);this.fd=C.fd;
  const U=sky.U;U.uTop.value.set(C.top);U.uHor.value.set(C.hor);U.uFog.value.set(C.fog);U.uSun.value.copy(this.sunDir);U.uSunC.value.set(C.sunC);U.uCloud.value=C.cloud;
  sea.U.uSky.value.set(C.sea);sea.U.uSun.value.copy(this.sunDir);if(sea.U.uSunC)sea.U.uSunC.value.set(C.sunC);
  // wet streets: glossier asphalt + concrete in the rain
  const M=this.mats;for(const[n,dry,wet]of[['asph',.97,.42],['conc',.95,.6],['roof',.95,.55],['plaster',.92,.75],['brick',.9,.7]])if(M[n])M[n].roughness=dry+(wet-dry)*C.wet;
  this.rain.visible=!!C.rain;if(this.refreshEnv)this.refreshEnv();}
 // dt step; cam = camera position; returns fog density
 update(dt,cam,matchT=0){this.t+=dt;const C=this.C;
  // the sun creeps across the sky over the match (about 9 degrees in 12 minutes)
  const a=matchT*.00022;const s=this.sunDir;const b=new V(...C.sun).normalize();s.set(b.x*Math.cos(a)-b.z*Math.sin(a),b.y-matchT*(this.k==='dusk'?.00009:0),b.x*Math.sin(a)+b.z*Math.cos(a)).normalize();this.sky.U.uSun.value.copy(s);
  if(C.rain&&this.rain.visible){const P=this.rP,O=this.rO,ux=cam.x,uy=cam.y,uz=cam.z,fall=this.t*24;for(let i=0;i<this.rN;i++){let ox=O[i*3],oy=O[i*3+1],oz=O[i*3+2];
    const x=ux+ox,y=uy-6+((oy-fall)%30+30)%30,z=uz+oz;const wx=x+(y-uy)*.05;P[i*6]=wx;P[i*6+1]=y;P[i*6+2]=z;P[i*6+3]=wx-.06;P[i*6+4]=y-.75;P[i*6+5]=z-.02;}
   this.rain.geometry.attributes.position.needsUpdate=true;
   this.boltT-=dt;if(this.boltT<=0){this.boltT=9+Math.random()*16;this.flash=1;if(this.onBolt)this.onBolt(1+Math.random()*2.5);}}
  // lightning: a double flicker in the hemisphere light + sky horizon
  if(this.flash>0){this.flash=Math.max(0,this.flash-dt*2.6);const f=this.flash>.6||(this.flash>.25&&this.flash<.38)?this.flash:0;this.hemi.intensity=C.hemI+f*3.2;this.sky.U.uHor.value.set(C.hor).lerp(new THREE.Color(0xe8eeff),f*.8);}
  else if(C.rain)this.hemi.intensity=C.hemI;
  return this.fd;}
}

/* ---------- trees: broadleaf (lumpy multi-lobe crown over a forked trunk) and pine (jagged layered cones) ---------- */
export function treeGeo(kind){const parts=[];const add=(g,col,dark=.55)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,c=new Float32Array(p.count*3),cc=new THREE.Color(col);let y0=1e9,y1=-1e9;for(let i=0;i<p.count;i++){y0=Math.min(y0,p.getY(i));y1=Math.max(y1,p.getY(i));}
  for(let i=0;i<p.count;i++){const k=dark+(1-dark)*(p.getY(i)-y0)/Math.max(.01,y1-y0),j=.92+hh(i*.37,p.getX(i))*.16;c[i*3]=cc.r*k*j;c[i*3+1]=cc.g*k*j;c[i*3+2]=cc.b*k*j;}g.setAttribute('color',new THREE.BufferAttribute(c,3));if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(p.count*2),2));parts.push(g);};
 const trunk=(h,r)=>{const g=new THREE.CylinderGeometry(r*.6,r,h,7,3);g.translate(0,h/2,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+Math.sin(y*1.3)*.06);}g.computeVertexNormals();return g;};
 if(kind==='pine'){add(trunk(4.2,.2),0x6a4c34,.7);for(let k=0;k<4;k++){const r=2.3-k*.48,h=2.1,g=new THREE.ConeGeometry(r,h,10,2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<-h/2+.01){const a=Math.atan2(p.getZ(i),p.getX(i));const j=1+.18*Math.sin(a*5+k);p.setX(i,p.getX(i)*j);p.setZ(i,p.getZ(i)*j);p.setY(i,y-.25*hh(i,k));}}g.computeVertexNormals();g.translate(0,2.2+k*1.35+h/2,0);add(g,[0x5a7a4a,0x62844e,0x6a8e54,0x76985c][k],.5);}}
 else{add(trunk(3.4,.2),0x6e5238,.7);for(const s of[-1,1]){const b=new THREE.CylinderGeometry(.06,.11,1.8,5);b.translate(0,.9,0);b.rotateZ(s*.55);b.translate(0,2.6,0);add(b,0x6e5238,.8);}
  const lobes=[[0,4.4,0,1.9],[1.1,3.8,.4,1.4],[-1.1,3.9,-.3,1.45],[.3,3.7,-1.1,1.35],[-.3,3.6,1.1,1.3],[0,5.3,.2,1.3]];
  lobes.forEach(([x,y,z,r],k)=>{const g=new THREE.IcosahedronGeometry(r,1);const p=g.attributes.position,v=new V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=vn(v.x*2.1+k*3,v.z*2.1+v.y*1.7);v.multiplyScalar(.82+n*.36);v.y*=.82;p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();g.translate(x,y,z);add(g,[0x6a8e48,0x76984e,0x628644,0x7a9c52,0x6e9048,0x86a85a][k],.45);});}
 // merge
 let n=0;for(const g of parts)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
 for(const g of parts){const c=g.attributes.position.count;P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);C.set(g.attributes.color.array,o*3);U.set(g.attributes.uv.array,o*2);o+=c;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.computeBoundingSphere();return g;}
