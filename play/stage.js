// The shared stage for the PLAY cabinets (play/?g=<id>): one renderer with the arcade's cinematic post stack (fx3d.js), a
// physical sky that also lights the scene through a PMREM environment, a soft-shadowed sun, reflective water with
// procedural ripple normals, textured ground, and realistic skinned people (human3d.js) with a small pose kit so a game
// can animate a throw, a swing or a walk by setting a few joint angles.
import * as THREE from '../vendor/three.module.min.js';
import {Sky} from '../vendor/jsm/objects/Sky.js';
import {Water} from '../vendor/jsm/objects/Water.js';
import {cinematic,quality} from '../js/fx3d.js';
import {makeHuman} from '../js/human3d.js';
export {THREE};
const V=THREE.Vector3;

export function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);}t.anisotropy=8;return t;}
// value noise for textures (tileable on a period)
export function noise2(per,seed=1){const r=(i,j)=>{i=((i%per)+per)%per;j=((j%per)+per)%per;let h=(i*374761393+j*668265263+seed*1442695)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296;};
 const s=t=>t*t*(3-2*t);return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),fx=s(x-i),fy=s(y-j);return r(i,j)*(1-fx)*(1-fy)+r(i+1,j)*fx*(1-fy)+r(i,j+1)*(1-fx)*fy+r(i+1,j+1)*fx*fy;};}
export function fbm(per,seed){const n=[noise2(per,seed),noise2(per*2,seed+1),noise2(per*4,seed+2),noise2(per*8,seed+3)];return(u,v)=>n[0](u*per,v*per)*.5+n[1](u*per*2,v*per*2)*.25+n[2](u*per*4,v*per*4)*.15+n[3](u*per*8,v*per*8)*.1;}
// tileable normal map of small ripples for the water
function waterNormals(){const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),im=x.createImageData(S,S),f=fbm(4,7),h=new Float32Array(S*S);
 for(let j=0;j<S;j++)for(let i=0;i<S;i++)h[j*S+i]=f(i/S,j/S);
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){const dx=h[j*S+(i+1)%S]-h[j*S+(i+S-1)%S],dy=h[((j+1)%S)*S+i]-h[((j+S-1)%S)*S+i];const n=new V(-dx*9,-dy*9,1).normalize();const k=(j*S+i)*4;
  im.data[k]=(n.x*.5+.5)*255;im.data[k+1]=(n.y*.5+.5)*255;im.data[k+2]=(n.z*.5+.5)*255;im.data[k+3]=255;}
 x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}

export function createStage(canvas,o={}){
 const R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:!!o.keep});R.setPixelRatio(Math.min(2,devicePixelRatio||1));
 R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(o.fov??42,1,.05,4000);
 // sun and sky
 const elev=o.sunElev??12,azim=o.sunAzim??200,sunDir=new V().setFromSphericalCoords(1,THREE.MathUtils.degToRad(90-elev),THREE.MathUtils.degToRad(azim));
 const sky=new Sky();sky.scale.setScalar(3000);const U=sky.material.uniforms;U.turbidity.value=o.turbidity??6;U.rayleigh.value=o.rayleigh??1.6;U.mieCoefficient.value=o.mie??.006;U.mieDirectionalG.value=.86;U.sunPosition.value.copy(sunDir);scene.add(sky);
 const pm=new THREE.PMREMGenerator(R),envScene=new THREE.Scene(),sky2=sky.clone();envScene.add(sky2);if(o.envGround!==false){const g=new THREE.Mesh(new THREE.CircleGeometry(2000,24),new THREE.MeshBasicMaterial({color:o.envGround??0x3a3a30}));g.rotation.x=-Math.PI/2;g.position.y=-20;envScene.add(g);}
 scene.environment=pm.fromScene(envScene,.02).texture;scene.environmentIntensity=o.envI??.8;
 const sunCol=new THREE.Color(o.sunColor??0xffd9a8);const sun=new THREE.DirectionalLight(sunCol,o.sunI??3.2);sun.position.copy(sunDir).multiplyScalar(60);sun.castShadow=true;
 const sm=o.shadowBox??14;Object.assign(sun.shadow.camera,{left:-sm,right:sm,top:sm,bottom:-sm,near:1,far:200});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;scene.add(sun,sun.target);
 const hemi=new THREE.HemisphereLight(o.skyCol??0x9ab8e0,o.groundCol??0x5a4a38,o.hemiI??.35);scene.add(hemi);
 if(o.fog)scene.fog=new THREE.Fog(o.fog,o.fogNear??60,o.fogFar??600);
 let q=quality(),post=null;
 const cineOpts={exposure:o.exposure??.85,bloom:o.bloom??.35,bloomThreshold:.85,vignette:o.vignette??.28,saturation:o.saturation??1.08,grain:.035,contrast:o.contrast??1.05,warm:o.warm??.04,sun:sunDir,lens:{flare:.35,sunColor:'#ffd8a0'},haze:o.haze??.3,shafts:o.shafts??.35};
 const build=()=>{post=cinematic(R,scene,cam,{...cineOpts,quality:q});};
 const resize=()=>{const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();build();};
 addEventListener('resize',resize);resize();
 const st={R,scene,cam,sky,sun,sunDir,hemi,
  follow(target,box=sm){sun.target.position.copy(target);sun.position.copy(target).addScaledVector(sunDir,60);},
  render(){if(post.setLens)post.setLens({sun:sunDir});post.render();},
  setQuality(n){q=n;build();},
  // reflective water: a mirror render with rippled normals, tinted, with the sun's glint
  water(size,y=0,c={}){const w=new Water(new THREE.PlaneGeometry(size,size,1,1),{textureWidth:q>=2?1024:512,textureHeight:q>=2?1024:512,waterNormals:waterNormals(),sunDirection:sunDir.clone(),sunColor:c.sun??0xfff0d8,waterColor:c.color??0x1b3a4a,distortionScale:c.distort??2.2,fog:!!scene.fog,alpha:1});
   w.rotation.x=-Math.PI/2;w.position.y=y;w.material.uniforms.size.value=c.scale??3;scene.add(w);w.tick=dt=>{w.material.uniforms.time.value+=dt*(c.speed??.35);};return w;},
  ground(size,tex,y=0,rep=40){const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshStandardMaterial({map:tex,roughness:.95}));if(tex){tex.repeat.set(rep,rep);}m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;scene.add(m);return m;},
  person(opts){const hu=makeHuman({lod:opts.lod??'hi',...opts});hu.root.traverse(x=>{if(x.isMesh)x.castShadow=true;});scene.add(hu.root);hu.pose=pose.bind(null,hu);hu.reset=()=>{for(const b of hu.bones)b.quaternion.identity();hu.b.hips.position.copy(hu.rest.hips);};return hu;}};
 return st;}

// pose(hu,{bone:[x,y,z] euler radians, ...}) sets bone rotations from rest (a bone not named keeps its rest)
const _e=new THREE.Euler();
function pose(hu,P,blend=1){for(const k in P){const b=hu.b[k];if(!b)continue;const a=P[k];_e.set(a[0]||0,a[1]||0,a[2]||0,'XYZ');const q=new THREE.Quaternion().setFromEuler(_e);if(blend>=1)b.quaternion.copy(q);else b.quaternion.slerp(q,blend);}}
// mix two pose objects
export function mixPose(a,b,t){const o={};const ks=new Set([...Object.keys(a),...Object.keys(b)]);for(const k of ks){const x=a[k]||[0,0,0],y=b[k]||[0,0,0];o[k]=[0,1,2].map(i=>(x[i]||0)+((y[i]||0)-(x[i]||0))*t);}return o;}
// a walk / idle cycle as a pose (phase in radians, amt 0..1)
export function walkPose(ph,amt=1,run=0){const s=Math.sin(ph),c=Math.cos(ph),k=amt*(1+run*.6);return{legL:[s*.5*k,0,0],legR:[-s*.5*k,0,0],kneeL:[Math.max(0,-c)*.8*k,0,0],kneeR:[Math.max(0,c)*.8*k,0,0],
 armL:[-s*.4*k,0,-.06],armR:[s*.4*k,0,.06],foreL:[-.25*k-run*.6,0,0],foreR:[-.25*k-run*.6,0,0],spine:[.04*k+run*.12,s*.06*k,0],chest:[0,-s*.08*k,0]};}
