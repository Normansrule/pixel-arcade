// Shared cinematic post-processing for the full-3D cabinets.
// Per quality level (quality(): 0 low, 1 medium, 2 ultra; G cycles it, see bindQualityKey):
//  LOW    plain render, but tone mapping carries a light built-in grade (vibrance + gentle S-curve), so it costs
//         nothing extra and no longer looks flat next to the other levels.
//  MEDIUM scene pass with a depth texture -> depth effects (fast crease ambient occlusion from depth alone, sun-lit
//         haze, light shafts when the sun is on screen) -> bloom -> grade (tone map + colour grade in one pass) ->
//         one finishing pass: FXAA (Fast Approximate Anti-Aliasing) + contrast-adaptive sharpening + film grain + dither.
//  ULTRA  as medium, with GTAO (ground-truth ambient occlusion) in place of the fast one, longer light shafts and
//         SMAA (Subpixel Morphological Anti-Aliasing) before the finishing pass.
// The returned object keeps its long-standing shape ({q,bloom,ao,grade,lens,sharp,setLens,composer,render,setSize})
// and the pass order the worlds rely on: composer.passes[0] renders the scene, [1] is the ambient occlusion when
// there is one, then bloom. Worlds insert view-model passes at index 1 or 2 and that keeps working.
import * as THREE from '../vendor/three.module.min.js';
import {EffectComposer} from '../vendor/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from '../vendor/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from '../vendor/jsm/postprocessing/UnrealBloomPass.js';
import {SMAAPass} from '../vendor/jsm/postprocessing/SMAAPass.js';
import {ShaderPass} from '../vendor/jsm/postprocessing/ShaderPass.js';
import {FullScreenQuad} from '../vendor/jsm/postprocessing/Pass.js';
import {GTAOPass} from '../vendor/jsm/postprocessing/GTAOPass.js';
import './access.js'; // accessibility pack: colour filters, calm mode, key remapping, bigger text
import './rumble.js'; // controller rumble driven by the game's own sound
import './photo.js'; // F4 photo mode in every world that uses cinematic()

const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

// ---------------------------------------------------------------- tone mapping
// TM 1 = ACES filmic (three.js's fit, the default every world was tuned with), 2 = AgX (softer highlights, truer hue
// on bright saturated lights), 3 = Khronos PBR Neutral (keeps albedo colours almost exactly, for toy-like worlds).
// cinematic({toneMap:'aces'|'agx'|'neutral'}) picks one; renderer.toneMapping = NoToneMapping still turns it off.
const TMGLSL=`
vec3 tmNeutral(vec3 c){c*=toneMappingExposure;float x=min(c.r,min(c.g,c.b));float off=x<.08?x-6.25*x*x:.04;c-=off;
 float pk=max(c.r,max(c.g,c.b));if(pk<.76)return c;float d=.24;float np=1.-d*d/(pk+d-.76);c*=np/pk;float g=1.-1./(.15*(pk-np)+1.);return mix(c,vec3(np),g);}
vec3 tmApply(vec3 c){
#if TM==1
 return ACESFilmicToneMapping(c);
#elif TM==2
 return AgXToneMapping(c);
#elif TM==3
 return clamp(tmNeutral(c),0.,1.);
#else
 return clamp(c*toneMappingExposure,0.,1.);
#endif
}`;
// LOW quality: THREE.CustomToneMapping runs inside every material, so a little grade here is free. ACES as above,
// then vibrance (dull colours lifted more than vivid ones) and a soft S-curve on luminance.
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace(
 /vec3 CustomToneMapping\( vec3 color \) \{[^}]*\}/,
 `vec3 CustomToneMapping( vec3 color ) { color = ACESFilmicToneMapping( color );
 float l = dot( color, vec3( .2126, .7152, .0722 ) ); float sp = max( color.r, max( color.g, color.b ) ) - min( color.r, min( color.g, color.b ) );
 color = mix( vec3( l ), color, 1.08 + .3 * ( 1. - smoothstep( 0., .6, sp ) ) );
 float sl = l * l * ( 3. - 2. * l ); color *= mix( 1., ( mix( l, sl, .22 ) + .001 ) / ( l + .001 ), step( .002, l ) );
 return saturate( color ); }`);
const TM_IDS={aces:1,agx:2,neutral:3};

// ---------------------------------------------------------------- grade
// Tone map + the "showroom photo" finish in one pass (it used to be OutputPass + a grade pass). Besides saturation,
// contrast and vignette it adds
//  - vibrance: lifts dull colours more than ones that are already vivid, so paint and foliage pop without neon skin
//  - split toning: cool teal in the shadows and warm gold in the highlights, the colour separation of modern racing games
//  - clarity: a gentle S-curve on luminance only, so midtones get punch while hue stays put
// All three are on by default at a light setting; cinematic({look:0}) turns them off for a world that wants it flat.
// The uniforms keep their old names (worlds animate sat, ca and tint). grain is shared with the finishing pass,
// where it now lands after anti-aliasing and sharpening, so neither smears nor amplifies it.
const Grade={uniforms:{tDiffuse:{value:null},vig:{value:.35},sat:{value:1.12},tint:{value:new THREE.Color(1,1,1)},grain:{value:.03},time:{value:0},ca:{value:.0012},con:{value:1},warm:{value:0},
 vib:{value:.38},split:{value:.7},clar:{value:.3},shTint:{value:new THREE.Color(.10,.42,.55)},hiTint:{value:new THREE.Color(1.,.72,.42)},toneMappingExposure:{value:1},uAsp:{value:1.78}},
 defines:{TM:1},
 vertexShader:VS,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float vig,sat,grain,time,ca,con,warm,vib,split,clar,uAsp;uniform vec3 tint,shTint,hiTint;varying vec2 vUv;
 #ifndef TONE_MAPPING
 #include <tonemapping_pars_fragment>
 #endif
 ${TMGLSL}
 vec3 tm(vec3 c){return sRGBTransferOETF(vec4(tmApply(c),1.)).rgb;}
 void main(){vec2 d=vUv-.5;float r=dot(d,d);vec3 c;
  if(ca>.00001){c.r=tm(texture2D(tDiffuse,vUv+d*ca).rgb).r;c.g=tm(texture2D(tDiffuse,vUv).rgb).g;c.b=tm(texture2D(tDiffuse,vUv-d*ca).rgb).b;}else c=tm(texture2D(tDiffuse,vUv).rgb);
  float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat)*tint;
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));c=mix(vec3(l),c,1.+vib*(1.-smoothstep(0.,.6,mx-mn)));
  float L2=clamp(l,0.,1.),sc=L2*L2*(3.-2.*L2);c*=mix(1.,(mix(L2,sc,clar)+.001)/(L2+.001),step(.002,L2));
  float wS=(1.-L2)*(1.-L2)*.11*split,wH=L2*L2*.09*split;c=c*(1.-wS-wH)+shTint*wS*(l+.18)*2.2+c*hiTint*wH*1.6;c=clamp((c-.5)*con+.5,0.,1.);c*=vec3(1.+warm,1.+warm*.35,1.-warm*.6);
  c*=1.-vig*smoothstep(.1,.7,r*1.6);
  gl_FragColor=vec4(c,1.);}`};

// ---------------------------------------------------------------- finishing pass
// One pass at the very end: FXAA on edges (medium only; ultra has SMAA in front), AMD-style contrast-adaptive
// sharpening everywhere else (crisp textures with no halos on hard edges), then film grain that is strongest in the
// midtones like real film, and a 1/255 dither that removes banding from skies, fog and vignettes.
const Finish={uniforms:{tDiffuse:{value:null},uAmt:{value:.18},uPx:{value:new THREE.Vector2(1/1280,1/720)},grain:{value:.03},time:{value:0}},
 defines:{FXAA:1},
 vertexShader:VS,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float uAmt,grain,time;uniform vec2 uPx;varying vec2 vUv;
 float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}
 void main(){vec3 M=texture2D(tDiffuse,vUv).rgb;
  vec3 N=texture2D(tDiffuse,vUv+vec2(0.,uPx.y)).rgb,S=texture2D(tDiffuse,vUv-vec2(0.,uPx.y)).rgb,E=texture2D(tDiffuse,vUv+vec2(uPx.x,0.)).rgb,W=texture2D(tDiffuse,vUv-vec2(uPx.x,0.)).rgb;
  vec3 c;bool edge=false;
 #if FXAA==1
  vec3 nw=texture2D(tDiffuse,vUv+vec2(-uPx.x,uPx.y)).rgb,ne=texture2D(tDiffuse,vUv+uPx).rgb,sw=texture2D(tDiffuse,vUv-uPx).rgb,se=texture2D(tDiffuse,vUv+vec2(uPx.x,-uPx.y)).rgb;
  float lM=lu(M),lNW=lu(nw),lNE=lu(ne),lSW=lu(sw),lSE=lu(se),lN=lu(N),lS=lu(S),lE=lu(E),lW=lu(W);
  float lmin=min(lM,min(min(min(lNW,lNE),min(lSW,lSE)),min(min(lN,lS),min(lE,lW)))),lmax=max(lM,max(max(max(lNW,lNE),max(lSW,lSE)),max(max(lN,lS),max(lE,lW))));
  if(lmax-lmin>max(.045,lmax*.16)){edge=true;
   vec2 dir=vec2(-((lNW+lNE)-(lSW+lSE)),(lNW+lSW)-(lNE+lSE));float red=max((lNW+lNE+lSW+lSE)*.03125,1./128.);
   float rc=1./(min(abs(dir.x),abs(dir.y))+red);dir=clamp(dir*rc,-8.,8.)*uPx;
   vec3 a=.5*(texture2D(tDiffuse,vUv+dir*(-1./6.)).rgb+texture2D(tDiffuse,vUv+dir*(1./6.)).rgb);
   vec3 b=a*.5+.25*(texture2D(tDiffuse,vUv-dir*.5).rgb+texture2D(tDiffuse,vUv+dir*.5).rgb);
   float lb=lu(b);c=(lb<lmin||lb>lmax)?a:b;}
 #endif
  if(!edge){
   vec3 mn=min(M,min(min(N,S),min(E,W))),mx=max(M,max(max(N,S),max(E,W)));
   vec3 amp=sqrt(clamp(min(mn,1.-mx)/max(mx,vec3(1e-4)),0.,1.));
   vec3 w=-amp/mix(8.,4.6,clamp(uAmt*2.6,0.,1.));
   c=uAmt>0.?clamp((M+(N+S+E+W)*w)/(1.+4.*w),0.,1.):M;}
  float l=lu(c);vec2 p=gl_FragCoord.xy;float t=floor(time*24.);
  float g=(h(p+t*17.3)+h(p*1.37+t*5.1)-1.)*grain*(.35+2.6*l*(1.-l));
  c+=g+(h(p+.5*t+41.)-.5)/255.;
  gl_FragColor=vec4(c,1.);}`};

// ---------------------------------------------------------------- lens
// Lens: what a real camera adds at speed and into the sun (all in HDR, before tone mapping).
//  - speed blur: radial streaks toward the edges, from a vanishing point, scaled by setLens({speed:0..1})
//  - sun glare, anamorphic streak, starburst and ghost chain. The sun's screen position comes from setLens({sun:dir});
//    whether it is hidden is read from the frame itself (a few taps of brightness at the sun), so trees, bridges and
//    cars cut the flare off without a depth test.
const Lens={uniforms:{tDiffuse:{value:null},uSpeed:{value:0},uC:{value:new THREE.Vector2(.5,.55)},uSun:{value:new THREE.Vector2(-9,-9)},uSunOn:{value:0},uSunC:{value:new THREE.Color(1,.92,.8)},uFlare:{value:1},uAsp:{value:1.78},uOccT:{value:1.6},uTaps:{value:8}},
 vertexShader:VS,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float uSpeed,uSunOn,uFlare,uAsp,uOccT,uTaps;uniform vec2 uC,uSun;uniform vec3 uSunC;varying vec2 vUv;
 float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 float disc(vec2 p,float r,float soft){return smoothstep(r,r*soft,length(p));}
 void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
  if(uSpeed>.002){vec2 d=vUv-uC;float m=smoothstep(.06,.62,length(d*vec2(uAsp,1.)));float s=uSpeed*m*.085;
   if(s>.0005){vec3 a=c;float w=1.;for(int i=1;i<12;i++){if(float(i)>=uTaps)break;float t=float(i)/uTaps;float k=1.-t*.55;a+=texture2D(tDiffuse,vUv-d*s*t).rgb*k;w+=k;}c=a/w;}}
  if(uSunOn>.001){
   float o=0.;for(int i=0;i<6;i++){float a=float(i)*1.0472;vec2 q=uSun+vec2(cos(a),sin(a))*vec2(1./uAsp,1.)*.006*(i<3?1.:2.);
    o+=smoothstep(uOccT*.5,uOccT,lum(texture2D(tDiffuse,clamp(q,.001,.999)).rgb));}
   float vis=uSunOn*o/6.*uFlare;
   if(vis>.001){vec2 dv=(vUv-uSun)*vec2(uAsp,1.);float r=length(dv);
    vec3 f=uSunC*(exp(-r*9.)*.55+exp(-r*2.4)*.09);
    f+=uSunC*vec3(.75,.85,1.)*exp(-abs(dv.y)*160.)*exp(-abs(dv.x)*2.2)*.22;
    float an=atan(dv.y,dv.x);f+=uSunC*pow(abs(cos(an*7.+.4)),28.)*exp(-r*5.)*.18;
    vec2 ax=vec2(.5)-uSun;
    for(int i=0;i<5;i++){float t=i==0?-.35:i==1?.45:i==2?.8:i==3?1.25:1.7;float sz=i==0?.03:i==1?.06:i==2?.025:i==3?.09:.045;
     vec3 tint=i==0?vec3(.4,.8,1.):i==1?vec3(1.,.55,.25):i==2?vec3(.5,1.,.6):i==3?vec3(.35,.45,1.):vec3(1.,.4,.7);
     vec2 gp=(vUv-(uSun+ax*2.*t))*vec2(uAsp,1.);f+=tint*disc(gp,sz,.35)*.045*(1.-float(i)*.08);}
    vec2 hp=(vUv-vec2(.5))*vec2(uAsp,1.);float hr=length(hp);vec2 sd=normalize((uSun-.5)*vec2(uAsp,1.)+1e-4);
    f+=vec3(.9,.7,1.)*smoothstep(.06,0.,abs(hr-.55))*smoothstep(.2,1.,dot(normalize(hp+1e-4),sd))*.035;
    c+=f*vis;}}
  gl_FragColor=vec4(c,1.);}`};

// ---------------------------------------------------------------- depth effects (medium and ultra)
// Runs right after the scene is drawn, while the depth buffer still holds the scene (a view-model pass inserted
// after it clears depth). All in HDR, before bloom, so lit haze and shafts bloom like real light.
//  - crease AO (medium; ultra uses GTAO): four symmetric pairs of depth taps. On a flat surface 1/z is linear in
//    screen space, so a pair averages to the centre exactly and planes get no darkening at any angle; in a crease
//    (wall meets floor, a crate on the ground, under a car) the pair sits in front of the centre and darkens it.
//    Radius is a fixed share of the screen, a range check stops halos round foreground objects, fog fades it out.
//    Convex edges get a faint lift instead, which reads as a soft edge highlight.
//  - sun haze: the world's own fog glows toward the sun (forward scattering), so distance gets depth and warmth.
//  - light shafts: a quarter-resolution mask of bright sky round the sun, blurred radially toward the sun, then
//    added back: trees, buildings and cars cut visible rays. Only while the sun is near the screen.
const DepthFX={uniforms:{tColor:{value:null},tDepth:{value:null},tShaft:{value:null},uNear:{value:.1},uFar:{value:1000},uPInv:{value:new THREE.Matrix4()},uP11:{value:1},uPx:{value:new THREE.Vector2()},
  uAO:{value:0},uAOr:{value:.018},uSunV:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color(1,.9,.75)},uHaze:{value:0},uFogC:{value:new THREE.Color()},uFog:{value:new THREE.Vector3()},uShaft:{value:0},uAsp:{value:1.78}},
 defines:{ORTHO:0,AO:1,SHAFT:1},
 vertexShader:VS,
 fragmentShader:`uniform sampler2D tColor,tDepth,tShaft;uniform float uNear,uFar,uP11,uAO,uAOr,uHaze,uShaft,uAsp;uniform mat4 uPInv;uniform vec2 uPx;uniform vec3 uSunV,uSunC,uFogC,uFog;varying vec2 vUv;
 float lz(float d){
 #if ORTHO==1
  return uNear+d*(uFar-uNear);
 #else
  return uNear*uFar/(uFar-d*(uFar-uNear));
 #endif
 }
 float zAt(vec2 uv){return lz(texture2D(tDepth,uv).x);}
 float fogF(float z){if(uFog.z<.5)return 0.;if(uFog.z<1.5)return smoothstep(uFog.x,uFog.y,z);float k=uFog.x*z;return 1.-exp(-k*k);}
 void main(){vec3 c=texture2D(tColor,vUv).rgb;float d=texture2D(tDepth,vUv).x;bool sky=d>.99999;float z=lz(d);
  float fg=sky?1.:fogF(z);float aoF=1.;
 #if AO==1
  if(!sky&&uAO>0.){float rr=uAOr;vec2 rad=vec2(rr/uAsp,rr);float R=z*rr*2./uP11;float occ=0.,lift=0.;
   for(int i=0;i<4;i++){float a=float(i)*.7854+.39;vec2 o=vec2(cos(a),sin(a))*rad;
    float za=zAt(vUv+o),zb=zAt(vUv-o);float hm=2./(1./za+1./zb);float dz=(z-hm)/R;
    float w=clamp(2.-max(abs(za-z),abs(zb-z))/R,0.,1.);occ+=clamp(dz,0.,1.)*w;lift+=clamp(-dz,0.,1.)*w;}
   float k=uAO*(1.-fg)*(1.-smoothstep(uFar*.25,uFar*.6,z));aoF=(1.-clamp(occ*.5,0.,.75)*k)*(1.+clamp(lift*.05,0.,.08)*k);c*=aoF;}
 #endif
  if(uHaze>0.&&uFog.z>.5){vec4 vp=uPInv*vec4(vUv*2.-1.,1.,1.);vec3 vd=normalize(vp.xyz/vp.w);float mu=max(dot(vd,uSunV),0.);
   float ph=pow(mu,6.)*.4+pow(mu,40.)*.8;c+=uSunC*ph*fg*uHaze*(sky?.12:1.);}
 #if SHAFT==1
  if(uShaft>0.)c+=texture2D(tShaft,vUv).rgb*uShaft;
 #endif
  gl_FragColor=vec4(c,1.);}`};
// mask: bright sky near the sun, at quarter resolution (4 taps of the full frame)
const ShaftMask={uniforms:{tColor:{value:null},tDepth:{value:null},uSun:{value:new THREE.Vector2()},uAsp:{value:1.78},uNear:{value:.1},uFar:{value:1000},uSkyZ:{value:900},uPx:{value:new THREE.Vector2()},uThr:{value:.6}},
 defines:{ORTHO:0},
 vertexShader:VS,
 fragmentShader:`uniform sampler2D tColor,tDepth;uniform vec2 uSun,uPx;uniform float uAsp,uNear,uFar,uSkyZ,uThr;varying vec2 vUv;
 float lz(float d){
 #if ORTHO==1
  return uNear+d*(uFar-uNear);
 #else
  return uNear*uFar/(uFar-d*(uFar-uNear));
 #endif
 }
 void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==1||i==3?1.:-1.,i>1?1.:-1.)*uPx;vec2 uv=vUv+o;float d=texture2D(tDepth,uv).x;
   float sky=d>.99999?1.:smoothstep(uSkyZ*.85,uSkyZ,lz(d));vec3 c=texture2D(tColor,uv).rgb;float l=dot(c,vec3(.2126,.7152,.0722));s+=c*sky*smoothstep(uThr,uThr*2.2,l);}
  float r=length((vUv-uSun)*vec2(uAsp,1.));gl_FragColor=vec4(s*.25*exp(-r*3.5),1.);}`};
// radial blur toward the sun; run twice (the second pass with a shorter step) for long smooth rays from few taps
const ShaftBlur={uniforms:{tDiffuse:{value:null},uSun:{value:new THREE.Vector2()},uLen:{value:.5}},
 defines:{TAPS:16},
 vertexShader:VS,
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 uSun;uniform float uLen;varying vec2 vUv;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 dl=(vUv-uSun)*uLen/float(TAPS);vec2 uv=vUv-dl*h(gl_FragCoord.xy);vec3 s=vec3(0.);float w=0.,k=1.;
  for(int i=0;i<TAPS;i++){s+=texture2D(tDiffuse,uv).rgb*k;w+=k;k*=.955;uv-=dl;}
  gl_FragColor=vec4(s/w,1.);}`};

const _sv=new THREE.Vector3(),_sv2=new THREE.Vector3(),_sun=new THREE.Vector3();

// Scene pass: a RenderPass (so it stays composer.passes[0] for the worlds that look) that also runs the depth
// effects while this frame's depth is still in the buffer. When it does, it writes to the other buffer and swaps.
class ScenePass extends RenderPass{
 constructor(scene,camera,o,q,renderer){super(scene,camera);this.o=o;this.q=q;this.R=renderer;
  const ortho=camera.isOrthographicCamera?1:0;
  this.mat=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.clone(DepthFX.uniforms),defines:{...DepthFX.defines,ORTHO:ortho},vertexShader:DepthFX.vertexShader,fragmentShader:DepthFX.fragmentShader,depthTest:false,depthWrite:false});
  this.U=this.mat.uniforms;this.quad=new FullScreenQuad(this.mat);
  const gtao=q>=2&&o.ao!==false;this.aoAmt=!gtao&&o.liteAO!==false&&!ortho?(o.liteAO??.85):0;this.mat.defines.AO=this.aoAmt>0?1:0;
  this.hazeAmt=o.haze===false||ortho?0:(o.haze??.3);this.shaftAmt=o.shafts===false?0:(o.shafts??.4);
  this.mat.defines.SHAFT=this.shaftAmt>0?1:0;
  this.sunDir=null;this.sunLight=null;this.scan=0;this.skyZ=null;
  if(this.shaftAmt>0){const p={type:THREE.HalfFloatType,depthBuffer:false};this.sA=new THREE.WebGLRenderTarget(4,4,p);this.sB=new THREE.WebGLRenderTarget(4,4,p);
   this.mMat=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.clone(ShaftMask.uniforms),defines:{ORTHO:ortho},vertexShader:VS,fragmentShader:ShaftMask.fragmentShader,depthTest:false,depthWrite:false});
   this.bMat=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.clone(ShaftBlur.uniforms),defines:{TAPS:q>=2?20:12},vertexShader:VS,fragmentShader:ShaftBlur.fragmentShader,depthTest:false,depthWrite:false});
   this.sq=new FullScreenQuad(this.mMat);this.U.tShaft.value=this.sB.texture;}
 }
 setSize(w,h){this.w=w;this.h=h;this.U.uPx.value.set(1/w,1/h);this.U.uAsp.value=w/Math.max(1,h);
  if(this.sA){const sw=Math.max(4,Math.round(w/4)),sh=Math.max(4,Math.round(h/4));this.sA.setSize(sw,sh);this.sB.setSize(sw,sh);this.mMat.uniforms.uPx.value.set(1/w,1/h);}}
 // the sun: setLens({sun}) wins; otherwise the brightest directional light (shadow casters first), looked up again every few seconds
 findSun(){const sc=this.scene;if(this.scan-->0)return;this.scan=180;let best=null,bs=-1,dome=0;
  sc.traverseVisible(o=>{if(o.isDirectionalLight){const s=o.intensity*(o.castShadow?3:1);if(s>bs){bs=s;best=o;}}
   else if(o.isMesh&&o.material&&o.material.side===THREE.BackSide&&o.geometry){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const r=g.boundingSphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z);if(r>dome)dome=r;}});
  this.sunLight=best;const cam=this.camera;this.skyZ=dome>cam.near*50?Math.min(cam.far*.97,dome*.62):cam.far*.95;}
 active(){return this.aoAmt>0||this.hazeAmt>0||this.shaftAmt>0;}
 render(renderer,writeBuffer,readBuffer,dt,mask){
  super.render(renderer,writeBuffer,readBuffer,dt,mask);this.needsSwap=false;
  if(!this.active()||!readBuffer.depthTexture||this.renderToScreen)return;
  const U=this.U,cam=this.camera,sc=this.scene;U.uNear.value=cam.near;U.uFar.value=cam.far;U.uPInv.value.copy(cam.projectionMatrixInverse);U.uP11.value=cam.projectionMatrix.elements[5];
  // sun direction in view space
  this.findSun();let sunOK=false;
  if(this.sunDir){_sun.copy(this.sunDir).normalize();sunOK=true;}
  else if(this.sunLight){const L=this.sunLight;L.updateMatrixWorld();if(L.target)L.target.updateMatrixWorld();_sun.setFromMatrixPosition(L.matrixWorld).sub(_sv2.setFromMatrixPosition(L.target.matrixWorld));if(_sun.lengthSq()>1e-8){_sun.normalize();sunOK=true;}
   const k=Math.min(1.2,Math.max(.25,L.intensity/3));U.uSunC.value.copy(L.color).multiplyScalar(k);if(this.o.sunColor)U.uSunC.value.set(this.o.sunColor).multiplyScalar(k);}
  if(this.sunDir&&this.o.sunColor)U.uSunC.value.set(this.o.sunColor);
  if(sunOK)U.uSunV.value.copy(_sun).transformDirection(cam.matrixWorldInverse);
  // fog
  const f=sc.fog;if(f&&this.hazeAmt>0&&sunOK){if(f.isFogExp2)U.uFog.value.set(f.density,0,2);else U.uFog.value.set(f.near,f.far,1);U.uFogC.value.copy(f.color);U.uHaze.value=this.hazeAmt;}else{U.uFog.value.set(f?(f.isFogExp2?f.density:f.near):0,f&&!f.isFogExp2?f.far:0,f?(f.isFogExp2?2:1):0);U.uHaze.value=0;}
  U.uAO.value=this.aoAmt;
  // shafts: only while the sun is in front and within a margin of the screen
  U.uShaft.value=0;
  if(this.sA&&sunOK&&!cam.isOrthographicCamera){_sv.copy(_sun).multiplyScalar(cam.far*.5).add(cam.getWorldPosition(_sv2)).project(cam);
   const m=Math.max(Math.abs(_sv.x),Math.abs(_sv.y)),inFront=_sun.dot(cam.getWorldDirection(_sv2))>.05;
   if(inFront&&_sv.z<1&&m<1.6){const fade=Math.min(1,(1.6-m)*1.6);U.uShaft.value=this.shaftAmt*fade;const sx=_sv.x*.5+.5,sy=_sv.y*.5+.5;
    const M=this.mMat.uniforms,B=this.bMat.uniforms;M.tColor.value=readBuffer.texture;M.tDepth.value=readBuffer.depthTexture;M.uSun.value.set(sx,sy);M.uAsp.value=U.uAsp.value;M.uNear.value=cam.near;M.uFar.value=cam.far;M.uSkyZ.value=this.skyZ;M.uThr.value=this.o.shaftThreshold??.8;
    B.uSun.value.set(sx,sy);const ac=renderer.autoClear;renderer.autoClear=false;
    this.sq.material=this.mMat;renderer.setRenderTarget(this.sA);this.sq.render(renderer);
    this.sq.material=this.bMat;B.tDiffuse.value=this.sA.texture;B.uLen.value=this.q>=2?.7:.6;renderer.setRenderTarget(this.sB);this.sq.render(renderer);
    if(this.q>=2){B.tDiffuse.value=this.sB.texture;B.uLen.value=.18;renderer.setRenderTarget(this.sA);this.sq.render(renderer);U.tShaft.value=this.sA.texture;}else U.tShaft.value=this.sB.texture;
    renderer.autoClear=ac;}}
  if(U.uAO.value<=0&&U.uHaze.value<=0&&U.uShaft.value<=0)return;
  U.tColor.value=readBuffer.texture;U.tDepth.value=readBuffer.depthTexture;
  const ac=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(writeBuffer);this.quad.render(renderer);renderer.autoClear=ac;this.needsSwap=true;}
 dispose(){super.dispose&&super.dispose();this.mat.dispose();if(this.sA){this.sA.dispose();this.sB.dispose();this.mMat.dispose();this.bMat.dispose();}}
}

// Cheaper GTAO. The stock pass re-draws the scene with a normal material for its depth/normal G-buffer, and that
// renderer.render() call also re-rendered every shadow map (whenever shadowMap.autoUpdate is on) and re-walked the
// scene's world matrices, although the main pass did both moments earlier in the same frame. Here the G-buffer
// pass reuses this frame's shadow maps and matrices, and the AO is multiplied straight onto the frame instead of
// copying the frame to the other buffer first. Still a GTAOPass, so the games that hook overrideVisibility/render
// to keep things out of the G-buffer work as before. (Tried and dropped because the look changed: reusing the
// main pass's depth with normals rebuilt from it - banding far away, AO on glass and fog - and half-resolution AO,
// which leaves dark halos along thin geometry such as railings.)
class LiteAO extends GTAOPass{
 constructor(scene,camera,w,h){super(scene,camera,w,h);this.needsSwap=false;}
 render(renderer,writeBuffer,readBuffer){
  if(this.output!==GTAOPass.OUTPUT.Default||this.renderToScreen){this.needsSwap=true;return super.render(renderer,writeBuffer,readBuffer);}
  this.needsSwap=false;const c=this.camera,sm=renderer.shadowMap,au=sm.autoUpdate,nu=sm.needsUpdate,sc=this.scene,mu=sc.matrixWorldAutoUpdate;
  sm.autoUpdate=false;sm.needsUpdate=false;sc.matrixWorldAutoUpdate=false;
  try{this.overrideVisibility();this.renderOverride(renderer,this.normalMaterial,this.normalRenderTarget,0x7777ff,1);this.restoreVisibility();}
  finally{sm.autoUpdate=au;sm.needsUpdate=nu;sc.matrixWorldAutoUpdate=mu;}
  const g=this.gtaoMaterial.uniforms;g.cameraNear.value=c.near;g.cameraFar.value=c.far;g.cameraProjectionMatrix.value.copy(c.projectionMatrix);g.cameraProjectionMatrixInverse.value.copy(c.projectionMatrixInverse);g.cameraWorldMatrix.value.copy(c.matrixWorld);
  this.renderPass(renderer,this.gtaoMaterial,this.gtaoRenderTarget,0xffffff,1);
  this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(c.projectionMatrixInverse);this.renderPass(renderer,this.pdMaterial,this.pdRenderTarget,0xffffff,1);
  this.blendMaterial.uniforms.intensity.value=this.blendIntensity;this.blendMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture;this.renderPass(renderer,this.blendMaterial,readBuffer);}
}

// quality: 0 = off (plain render), 1 = bloom + AA + grade + depth effects, 2 = + GTAO, SMAA, longer shafts
export function quality(){const q=+(localStorage.getItem('pxd_gfx')??(matchMedia('(pointer:coarse)').matches?1:2));return isNaN(q)?2:q;}
export function setQuality(q){try{localStorage.setItem('pxd_gfx',q);}catch(e){}}

const renderers=new Set();
// Options (all optional; old ones unchanged): exposure, bloom, bloomRadius, bloomThreshold, vignette, saturation, tint,
// grain, contrast, warm, look (0 or {vib,split,clar}), sharpen, ao (false = no ambient occlusion), aoStrength (GTAO),
// lens ({flare,occ,sunColor}), quality. New: toneMap ('aces' default | 'agx' | 'neutral'), liteAO (medium crease AO
// strength, .85), haze (sun glow in fog, .35; false = off), shafts (light shafts, .55; false = off), shaftThreshold,
// sun (THREE.Vector3 towards the sun; default: the scene's main directional light), sunColor, ca (chromatic fringe).
export function cinematic(renderer,scene,camera,o={}){
 renderers.add(renderer);
 // accessibility: calm mode (less flashing) drops grain, colour fringing and lens streaks and softens bloom
 if(window.PXAccess&&PXAccess.get().calm&&!o.__calm){o={...o,__calm:true,grain:0,ca:0,bloom:(o.bloom??.55)*.6,lens:o.lens?{...o.lens,flare:0}:o.lens};}
 const tmId=TM_IDS[o.toneMap]||1;
 const q=o.quality??quality();
 const freeGrade=o.look!==0&&(o.saturation??1.1)>=1&&tmId!==2;
 renderer.toneMapping=tmId===2?THREE.AgXToneMapping:q===0&&freeGrade?THREE.CustomToneMapping:THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=o.exposure??1;renderer.outputColorSpace=THREE.SRGBColorSpace;
 if(q===0){return photoReg({render:()=>renderer.render(scene,camera),setSize:()=>{},setLens:()=>{},grade:null,q},renderer,scene,camera,o,true);}
 const size=renderer.getSize(new THREE.Vector2()),pr=renderer.getPixelRatio();
 const caps=renderer.capabilities;const depthOK=caps.isWebGL2&&!caps.logarithmicDepthBuffer&&o.depthFX!==false;
 let rt;if(depthOK){rt=new THREE.WebGLRenderTarget(size.x*pr,size.y*pr,{type:THREE.HalfFloatType});rt.depthTexture=new THREE.DepthTexture(size.x*pr,size.y*pr);rt.texture.name='EffectComposer.rt1';}
 const comp=new EffectComposer(renderer,rt);if(rt){comp.renderTarget2.depthTexture=new THREE.DepthTexture(size.x*pr,size.y*pr);} // a clone would share the first one's GL texture
 comp.setPixelRatio(pr);comp.setSize(size.x,size.y);
 const sp=new ScenePass(scene,camera,o,q,renderer);if(!depthOK){sp.aoAmt=sp.hazeAmt=sp.shaftAmt=0;}comp.addPass(sp);
 let ao=null;if(q>=2&&o.ao!==false){ao=new LiteAO(scene,camera,size.x,size.y);ao.blendIntensity=o.aoStrength??1;comp.addPass(ao);}
 const bloom=new UnrealBloomPass(new THREE.Vector2(size.x,size.y),o.bloom??.55,o.bloomRadius??.5,o.bloomThreshold??.82);comp.addPass(bloom);
 let lens=null;if(o.lens){lens=new ShaderPass(Lens);const L=o.lens;if(L.flare!==undefined)lens.uniforms.uFlare.value=L.flare;if(L.occ!==undefined)lens.uniforms.uOccT.value=L.occ;if(L.sunColor)lens.uniforms.uSunC.value.set(L.sunColor);lens.uniforms.uTaps.value=q>=2?10:6;comp.addPass(lens);}
 const grade=new ShaderPass(Grade);const G=grade.uniforms;grade.material.defines.TM=tmId;
 if(o.vignette!==undefined)G.vig.value=o.vignette;if(o.saturation!==undefined)G.sat.value=o.saturation;if(o.tint)G.tint.value.set(o.tint);if(o.grain!==undefined)G.grain.value=o.grain;if(o.contrast!==undefined)G.con.value=o.contrast;if(o.warm!==undefined)G.warm.value=o.warm;if(o.ca!==undefined)G.ca.value=o.ca;
 if(o.look===0){G.vib.value=0;G.split.value=0;G.clar.value=0;}else if(o.look&&typeof o.look==='object'){for(const k of['vib','split','clar'])if(o.look[k]!==undefined)G[k].value=o.look[k];}
 comp.addPass(grade);
 let smaa=null;if(q>=2){smaa=new SMAAPass(size.x*pr,size.y*pr);comp.addPass(smaa);}
 const sharp=new ShaderPass(Finish);sharp.material.defines.FXAA=q>=2?0:1;sharp.uniforms.grain=G.grain;sharp.uniforms.time=G.time;sharp.uniforms.uAmt.value=o.sharpen??.16;sharp.uniforms.uPx.value.set(1/(size.x*pr),1/(size.y*pr));comp.addPass(sharp);
 const t0=performance.now();let tmSeen=renderer.toneMapping;
 // setLens({speed:0..1, sun:THREE.Vector3 direction towards the sun (world), center:[x,y] vanishing point in 0..1})
 const setLens=(p={})=>{if(p.sun)sp.sunDir=(sp.sunDir||new THREE.Vector3()).copy(p.sun);else if(p.sun===null)sp.sunDir=null;
  if(!lens)return;const U=lens.uniforms;if(p.speed!==undefined)U.uSpeed.value=Math.max(0,Math.min(1,p.speed));if(p.center)U.uC.value.set(p.center[0],p.center[1]);
  if(p.sun){camera.updateMatrixWorld();_sv.copy(p.sun).normalize().multiplyScalar(1000).add(camera.position).project(camera);
   const on=_sv.z<1&&Math.abs(_sv.x)<1.25&&Math.abs(_sv.y)<1.25;U.uSun.value.set(_sv.x*.5+.5,_sv.y*.5+.5);
   U.uSunOn.value=on?Math.min(1,(1.25-Math.max(Math.abs(_sv.x),Math.abs(_sv.y)))*2.5)*(p.sunPower??1):0;}
  else if(p.sun===null)U.uSunOn.value=0;};
 if(o.sun)sp.sunDir=new THREE.Vector3().copy(o.sun);
 return photoReg({q,bloom,ao,grade,lens,sharp,smaa,depth:sp,setLens,composer:comp,
  render:()=>{
   G.time.value=(performance.now()-t0)/1000%100;G.toneMappingExposure.value=renderer.toneMappingExposure;
   if(renderer.toneMapping!==tmSeen){tmSeen=renderer.toneMapping;const m=tmSeen===THREE.NoToneMapping?0:tmSeen===THREE.AgXToneMapping?2:tmId===3?3:1;if(grade.material.defines.TM!==m){grade.material.defines.TM=m;grade.material.needsUpdate=true;}}
   comp.render();},
  setSize:(w,h)=>{comp.setSize(w,h);bloom.setSize(w,h);if(smaa)smaa.setSize(w*pr,h*pr);if(ao)ao.setSize(w,h);G.uAsp.value=w/Math.max(1,h);if(lens)lens.uniforms.uAsp.value=w/Math.max(1,h);sharp.uniforms.uPx.value.set(1/(w*pr),1/(h*pr));}},renderer,scene,camera,o,false,size);
}
// photo mode (js/photo.js) needs to know each post stack, its camera and size; it makes its own full-size stack when the
// game's one is a split-screen half.
function photoReg(inst,renderer,scene,camera,o,plain,size){if(!o.__photo&&window.__pxRegisterCine)window.__pxRegisterCine({inst,renderer,scene,camera,w:plain?null:size.x,h:plain?null:size.y,make:cam=>cinematic(renderer,scene,cam,{...o,__photo:true})});return inst;}

// G cycles graphics quality (ultra -> medium -> low); rebuild(q) recreates the post stack.
// Also: F3 shows a performance overlay (FPS, quality, draw calls, triangles), and if the frame rate
// stays under AUTO_FPS for a few seconds the quality steps down by itself (once per few seconds,
// remembered like a manual choice). Pressing G turns the automatic drop off for the session;
// localStorage pxd_gfx_auto = '0' turns it off for good.
const AUTO_FPS=45,AUTO_SECS=4,WARMUP_MS=6000;
export function bindQualityKey(getQ,rebuild){
 let tip=null,tm=0,manual=false;
 const say=t=>{if(!tip){tip=document.createElement('div');tip.style.cssText='position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:99;padding:8px 14px;border-radius:999px;background:rgba(8,10,16,.72);color:#fff;font:600 12px/1 ui-monospace,monospace;letter-spacing:.12em;pointer-events:none;transition:opacity .3s';document.body.appendChild(tip);}
  tip.textContent=t;tip.style.opacity=1;clearTimeout(tm);tm=setTimeout(()=>tip.style.opacity=0,1800);};
 const NAMES=['LOW','MEDIUM','ULTRA'];
 const set=(q,why)=>{setQuality(q);rebuild(q);say('GRAPHICS · '+NAMES[q]+(why?' · '+why:''));};
 addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;
  if(e.code==='KeyG'&&!e.repeat){manual=true;set((getQ()+2)%3);}
  else if(e.code==='F3'){e.preventDefault();if(!e.repeat)toggleStats();}});
 // frame counter: a rAF loop of its own, so it measures what the player sees whatever the game does
 let frames=0,last=performance.now(),slow=0,hold=performance.now()+WARMUP_MS,fps=0,stats=null;
 let autoOn=true;try{autoOn=localStorage.getItem('pxd_gfx_auto')!=='0';}catch(e){}
 if(navigator.webdriver)autoOn=false; // automated tests drive frames by hand
 function toggleStats(){if(stats){stats.remove();stats=null;renderers.forEach(r=>{r.info.autoReset=true;});return;}
  stats=document.createElement('div');stats.style.cssText='position:fixed;right:12px;top:12px;z-index:99;padding:8px 10px;border-radius:8px;background:rgba(8,10,16,.78);color:#fff;font:600 11px/1.5 ui-monospace,monospace;letter-spacing:.06em;pointer-events:none;white-space:pre';
  document.body.appendChild(stats);renderers.forEach(r=>{r.info.autoReset=false;r.info.reset();});}
 let drawn=0,tris=0;
 function tick(now){frames++;
  if(stats){let c=0,t=0;renderers.forEach(r=>{c+=r.info.render.calls;t+=r.info.render.triangles;r.info.reset();});if(c){drawn=c;tris=t;}}
  if(now-last>=1000){const gap=now-last;fps=Math.round(frames*1000/gap);frames=0;last=now;
   if(stats)stats.textContent='FPS '+fps+'\nGFX '+NAMES[getQ()]+(autoOn&&!manual?' · AUTO':'')+'\nCALLS '+drawn+'\nTRIS '+(tris>=1e6?(tris/1e6).toFixed(2)+'M':Math.round(tris/1e3)+'K');
   if(autoOn&&!manual&&!document.hidden&&now>hold&&gap<5000){slow=fps<AUTO_FPS?slow+1:0;
    if(slow>=AUTO_SECS){slow=0;hold=now+WARMUP_MS;const q=getQ();if(q>0)set(q-1,'AUTO ('+fps+' FPS)');}}}
  requestAnimationFrame(tick);}
 document.addEventListener('visibilitychange',()=>{slow=0;hold=performance.now()+2000;});
 requestAnimationFrame(tick);
}
