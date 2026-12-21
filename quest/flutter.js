// WILD QUEST — meadow butterflies: one instanced mesh, wings flapped in the vertex shader, each insect wandering over the
// grass near the camera and hiding at night, in rain and inside shrines.
import * as THREE from '../vendor/three.module.min.js';
import {heightAt,inLake,forestDensity} from './terrain.js';
const COLS=[0xffb03a,0xf2f2ff,0x6ad0ff,0xff6a8a,0xffe05a,0xc08aff];
export class Butterflies{
 constructor(scene,n=36){this.n=n;
  // two wings hinged on the body axis (z); uv.x marks the wing tip for the flap
  const P=[],UV=[];const wing=s=>{const q=[[0,0,-.03],[s*.11,0,-.07],[s*.13,0,.05],[0,0,.04],[s*.07,0,.09],[s*.02,0,.1]];
   const t=[[0,1,2],[0,2,3],[3,2,4],[3,4,5]];for(const tri of t)for(const i of tri){P.push(...q[i]);UV.push(Math.abs(q[i][0])/.13,0);}};wing(1);wing(-1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.6,emissive:0x222222});this.U={uT:{value:0}};
  m.onBeforeCompile=sh=>{sh.uniforms.uT=this.U.uT;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7;\n#else\nfloat ph=0.;\n#endif\nfloat fl=sin(uT*22.+ph)*1.1;float ang=fl*sign(transformed.x)*uv.x;float r=abs(transformed.x);transformed.y+=sin(abs(ang))*r*1.2;transformed.x=sign(transformed.x)*cos(ang)*r;');};
  m.customProgramCacheKey=()=>'quest-butterfly';
  this.mesh=new THREE.InstancedMesh(g,m,n);this.mesh.frustumCulled=false;this.mesh.castShadow=false;scene.add(this.mesh);
  const c=new THREE.Color();this.b=[];for(let i=0;i<n;i++){this.mesh.setColorAt(i,c.setHex(COLS[i%COLS.length]));this.b.push({p:new THREE.Vector3(1e5,0,0),h:new THREE.Vector3(),yaw:0,t:Math.random()*9,life:0});}
  this.mesh.instanceColor.needsUpdate=true;this.m4=new THREE.Matrix4();this.q=new THREE.Quaternion();this.e=new THREE.Euler();this.s=new THREE.Vector3(1,1,1);}
 update(dt,cam,show){this.U.uT.value+=dt;this.mesh.visible=show>.05;if(!this.mesh.visible)return;const cp=cam.position;
  for(let i=0;i<this.n;i++){const b=this.b[i];b.t+=dt;b.life-=dt;const far=Math.hypot(b.p.x-cp.x,b.p.z-cp.z)>34;
   if(far||b.life<=0&&Math.random()<dt){// respawn on open grass near the camera
    for(let k=0;k<6;k++){const a=Math.random()*6.28,d=6+Math.random()*24,x=cp.x+Math.cos(a)*d,z=cp.z+Math.sin(a)*d,h=heightAt(x,z);if(h<2.5||h>70||inLake(x,z)||forestDensity(x,z)>.6)continue;b.p.set(x,h+.6+Math.random()*1.2,z);b.h.copy(b.p);b.life=8+Math.random()*12;break;}}
   // drift: a wandering heading, bobbing height that hugs the ground
   b.yaw+=(Math.sin(b.t*.9+i)*1.6+Math.sin(b.t*2.3+i*3))*dt;const sp=1.4+Math.sin(b.t*1.3+i)*.5;b.p.x+=Math.sin(b.yaw)*sp*dt;b.p.z+=Math.cos(b.yaw)*sp*dt;
   const gh=heightAt(b.p.x,b.p.z);b.p.y+=((gh+.5+(Math.sin(b.t*1.7+i)*.5+.5)*1.4)-b.p.y)*Math.min(1,dt*2)+Math.sin(b.t*9+i)*dt*.6;
   this.m4.compose(b.p,this.q.setFromEuler(this.e.set(Math.sin(b.t*3+i)*.25,b.yaw,0)),this.s.setScalar(show*(1+(i%3)*.15)));this.mesh.setMatrixAt(i,this.m4);}
  this.mesh.instanceMatrix.needsUpdate=true;}}
