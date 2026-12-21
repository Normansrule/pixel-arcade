// HARBOR PALS — tall grass: instanced clumps of curved blades over every route patch, swaying in the wind, parting around
// the player, flattened under a battle, and rustling hard where a wild pal hides (up to 8 rustlers at once).
import * as THREE from '../vendor/three.module.min.js';
import {PATCHES,terrainH,pathDist} from './world.js';
import {mulberry} from './tex.js';
const NR=8;
function clumpGeo(r){const pos=[],nor=[],idx=[];const blades=6;
 for(let b=0;b<blades;b++){const a=r()*Math.PI*2,ox=(r()-.5)*.35,oz=(r()-.5)*.35,h=.75+r()*.55,w=.07+r()*.03,lean=.25+r()*.35,dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx;const base=pos.length/3;
  for(let s=0;s<=4;s++){const t=s/4,ww=w*(1-t*.85),bend=lean*t*t;const cx=ox+dx*bend,cz=oz+dz*bend,y=h*t;
   pos.push(cx-px*ww,y,cz-pz*ww,cx+px*ww,y,cz+pz*ww);nor.push(dx*.4,1,dz*.4,dx*.4,1,dz*.4);}
  for(let s=0;s<4;s++){const k=base+s*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);g.computeVertexNormals();return g;}
export class Grass{
 constructor(scene,Q=2){const r=mulberry(9);this.U={uT:{value:0},uR:{value:Array.from({length:NR},()=>new THREE.Vector4(0,0,1,0))},uF:{value:[new THREE.Vector3(0,0,0),new THREE.Vector3(0,0,0)]},uP:{value:new THREE.Vector3()},uNight:{value:0}};
  const dens=Q===0?2.6:Q===1?4.5:6.5;const list=[];
  for(const P of PATCHES){const area=Math.PI*P.rx*P.rz,n=Math.round(area*dens),c=Math.cos(P.a),s=Math.sin(P.a);
   for(let i=0;i<n;i++){let u,v;do{u=r()*2-1;v=r()*2-1;}while(u*u+v*v>1);const edge=u*u+v*v;const x=P.x+(u*P.rx)*c-(v*P.rz)*s,z=P.z+(u*P.rx)*s+(v*P.rz)*c;if(pathDist(x,z)<1.1)continue;
    list.push([x,terrainH(x,z),z,(1-edge*.45)*(.8+r()*.45),r()*6.28,P.route]);}}
  const g=clumpGeo(r);const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,this.U);
   sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
uniform float uT;uniform vec4 uR[${NR}];uniform vec3 uF[2];uniform vec3 uP;varying float vH;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
vec3 ip=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float hf=clamp(position.y/1.2,0.,1.);vH=hf;float hf2=hf*hf;
vec2 off=vec2(sin(uT*1.6+ip.x*.35+ip.z*.2),cos(uT*1.3+ip.z*.3))*.12*hf2+vec2(sin(uT*4.+ip.x*2.),0.)*.025*hf2;
for(int i=0;i<${NR};i++){vec2 d=ip.xz-uR[i].xy;float L=length(d);float k=uR[i].w*(1.-smoothstep(0.,uR[i].z,L));
 off+=(L>.001?d/L:vec2(1.,0.))*k*.25*hf+vec2(sin(uT*31.+ip.x*7.),cos(uT*27.+ip.z*5.))*k*.14*hf;}
{vec2 d=ip.xz-uP.xz;float L=length(d);float k=1.-smoothstep(.2,1.1,L);off+=(L>.001?d/L:vec2(1.,0.))*k*.55*hf;transformed.y*=1.-k*.45;}
float sq=0.;for(int i=0;i<2;i++){if(uF[i].z>0.){float L=length(ip.xz-uF[i].xy);sq=max(sq,1.-smoothstep(uF[i].z*.6,uF[i].z,L));}}
transformed.y*=1.-sq*.82;off*=1.-sq*.5;
mat3 gIm=mat3(instanceMatrix);vec3 gLo=inverse(gIm)*vec3(off.x,0.,off.y);transformed+=gLo;`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vH;uniform float uNight;')
    .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.45,1.15,vH);');};
  m.customProgramCacheKey=()=>'hp-grass';
  const mesh=new THREE.InstancedMesh(g,m,list.length);const o=new THREE.Object3D(),col=new THREE.Color();
  const TINT={dunes:[.17,.42,.5],meadow:[.27,.55,.42],cliffs:[.33,.4,.38]};
  list.forEach(([x,y,z,s,a,route],i)=>{o.position.set(x,y-.05,z);o.rotation.set(0,a,0);o.scale.set(s,s*(.9+((i*7919)%100)/250),s);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
   const T=TINT[route];col.setHSL(T[0]+((i*31)%20-10)/400,T[1],T[2]+((i*17)%20-10)/250);mesh.setColorAt(i,col);});
  mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);this.mesh=mesh;this.count=list.length;this.R=Array(NR).fill(null);}
 /** set rustler i: world x,z, radius, strength (0 = off) */
 rustle(i,x,z,rad,s){const v=this.U.uR.value[i];v.set(x,z,rad,s);}
 flatten(i,x,z,rad){this.U.uF.value[i].set(x,z,rad);}
 update(t,player){this.U.uT.value=t;this.U.uP.value.copy(player);}
}
export const RUSTLERS=NR;
