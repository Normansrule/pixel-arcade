// STORM ROYALE — cartoon ink outlines as a post pass: silhouette lines wherever the depth buffer jumps (characters
// against the sky, roof edges, tree crowns, build pieces), thinner and fainter with distance so the far island stays
// clean. Slots into the cinematic() composer right after the scene pass and reads that pass's depth texture; when the
// depth lives on the buffer being drawn into, the lines are composited through the other buffer instead (no feedback).
import * as THREE from '../vendor/three.module.min.js';
import {Pass,FullScreenQuad} from '../vendor/jsm/postprocessing/Pass.js';

const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FS=`uniform sampler2D tDepth,tDiffuse;uniform vec2 uPx;uniform float uNear,uFar,uAmt,uMode,uFade;uniform vec3 uInk;varying vec2 vUv;
float lin(vec2 uv){float z=texture2D(tDepth,uv).x;return uNear*uFar/(uFar-z*(uFar-uNear));}
void main(){float c=lin(vUv);
 // the line belongs to the nearer surface (only silhouettes: creases from linear depth would band on flat walls): compare with neighbours that are farther away
 float m=0.;vec2 o=uPx*1.25;
 float d1=lin(vUv+vec2(o.x,0.)),d2=lin(vUv-vec2(o.x,0.)),d3=lin(vUv+vec2(0.,o.y)),d4=lin(vUv-vec2(0.,o.y));
 float d5=lin(vUv+o),d6=lin(vUv-o),d7=lin(vUv+vec2(o.x,-o.y)),d8=lin(vUv+vec2(-o.x,o.y));
 m=max(max(max(d1,d2),max(d3,d4)),max(max(d5,d6),max(d7,d8)))-c;
 float rel=m/max(c,.5);
 float e=smoothstep(.06,.16,rel)*smoothstep(uFade,uFade*.35,c)*uAmt;
 if(uMode>.5){vec4 col=texture2D(tDiffuse,vUv);gl_FragColor=vec4(mix(col.rgb,uInk*col.rgb*.25,e),col.a);}
 else gl_FragColor=vec4(uInk,e);}`;

export class InkPass extends Pass{
 constructor(camera,o={}){super();this.camera=camera;this.depth=null;this.needsSwap=false;
  this.mat=new THREE.ShaderMaterial({uniforms:{tDepth:{value:null},tDiffuse:{value:null},uPx:{value:new THREE.Vector2(1/1280,1/720)},uNear:{value:.1},uFar:{value:3000},uAmt:{value:o.amount??.85},uMode:{value:0},uFade:{value:o.fade??140},uInk:{value:new THREE.Color(o.ink??0x1a1426)}},
   vertexShader:VS,fragmentShader:FS,depthTest:false,depthWrite:false,transparent:true});
  this.quad=new FullScreenQuad(this.mat);}
 setSize(w,h){this.mat.uniforms.uPx.value.set(1/Math.max(1,w),1/Math.max(1,h));}
 render(renderer,writeBuffer,readBuffer){const U=this.mat.uniforms,dt=this.depth;this.needsSwap=false;if(!dt||!this.enabled)return;
  U.tDepth.value=dt;U.uNear.value=this.camera.near;U.uFar.value=this.camera.far;
  if(readBuffer.depthTexture===dt){// depth is attached to the frame we would draw into: write the inked copy to the other buffer
   U.uMode.value=1;U.tDiffuse.value=readBuffer.texture;this.mat.blending=THREE.NoBlending;renderer.setRenderTarget(writeBuffer);this.quad.render(renderer);this.needsSwap=true;}
  else{U.uMode.value=0;this.mat.blending=THREE.NormalBlending;const ac=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(readBuffer);this.quad.render(renderer);renderer.autoClear=ac;}}
 dispose(){this.mat.dispose();this.quad.dispose();}}

// add ink outlines to a cinematic() stack (quality >= 1). Returns the pass (or null at quality 0).
export function addInk(fx,camera,o){if(!fx||!fx.composer||!fx.depth)return null;const sp=fx.depth,ink=new InkPass(camera,o);
 const orig=sp.render.bind(sp);sp.render=(r,w,rb,dt,m)=>{ink.depth=rb.depthTexture||null;orig(r,w,rb,dt,m);};
 const passes=fx.composer.passes,i=passes.indexOf(sp);passes.splice(i+1,0,ink);
 const ss=fx.setSize;fx.setSize=(w,h)=>{ss(w,h);const pr=fx.composer.renderer?fx.composer.renderer.getPixelRatio():1;ink.setSize(w*pr,h*pr);};
 return ink;}
