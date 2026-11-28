// RIVERTOWN — geometry builder and the shared building material.
// Every building is assembled from boxes, prisms, cylinders and blobs into one vertex-coloured buffer per map chunk.
// Facades use one procedural atlas (8 styles x ground/upper floor); the uv of a wall vertex encodes the style and
// how many window bays and floors it spans, and the shader repeats the cell. Windows light up at dusk from a per-
// building seed, so a whole city of lit windows costs nothing but a uniform.
import * as THREE from '../vendor/three.module.min.js';
export const FLOOR=.2,BAY=.2;
export const ST={HOUSE:0,APT:1,OFFICE:2,SHOP:3,FACTORY:4,SOLID:5,BRICK:6,TOWER:7};
const NS=8;
const _c=new THREE.Color();

export class Geo{
 constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.s=[];this.seed=.5;this.mark=0;}
 get count(){return this.p.length/3;}
 begin(seed){this.mark=this.count;this.seed=seed;}
 // rotate (about y) and move everything added since begin()
 end(x,z,ry=0,y=0){const c=Math.cos(ry),s=Math.sin(ry),P=this.p,Nn=this.n;for(let i=this.mark*3;i<P.length;i+=3){const a=P[i],b=P[i+2];P[i]=a*c+b*s+x;P[i+2]=-a*s+b*c+z;P[i+1]+=y;const na=Nn[i],nb=Nn[i+2];Nn[i]=na*c+nb*s;Nn[i+2]=-na*s+nb*c;}}
 v(x,y,z,nx,ny,nz,col,u,w,lit){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.c.push(col.r,col.g,col.b);this.u.push(u,w);this.s.push(lit);}
 quad(a,b,c,d,nrm,col,uv,lit){// a b c d counter-clockwise seen from the front; uv: 4 pairs
  const V=[a,b,c,a,c,d],U=[uv[0],uv[1],uv[2],uv[0],uv[2],uv[3]];for(let k=0;k<6;k++)this.v(V[k][0],V[k][1],V[k][2],nrm[0],nrm[1],nrm[2],col,U[k][0],U[k][1],lit);}
 tri(a,b,c,col,uv=SOLID_UV){if(!col.isColor)col=new THREE.Color(col);const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0];const l=Math.hypot(nx,ny,nz);if(l<1e-10){nx=0;ny=1;nz=0;}else{nx/=l;ny/=l;nz/=l;}
  for(const q of[a,b,c])this.v(q[0],q[1],q[2],nx,ny,nz,col,uv[0],uv[1],-1);}
 // box from (x0,y0,z0) to (x1,y1,z1); o.st facade style for the walls (else solid); o.top colour for the lid; o.lit window seed
 box(x0,y0,z0,x1,y1,z1,col,o={}){const C=col.isColor?col:_c.set(col).clone(),T=o.top?(o.top.isColor?o.top:new THREE.Color(o.top)):C;
  const st=o.st??ST.SOLID,lit=st===ST.SOLID?-1:(o.lit??this.seed),v0=y0/FLOOR,v1=y1/FLOOR,su=st*16;
  const wu=(len)=>st===ST.SOLID?[su+.5,su+.5]:[su+.02,su+Math.min(15.9,Math.max(1,Math.round(len/BAY)))-.02];
  const wall=(a,b,len,nrm)=>{const[u0,u1]=wu(len);const V0=st===ST.SOLID?1.5:v0+.001,V1=st===ST.SOLID?1.5:v1-.001;
   this.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],nrm,C,[[u0,V0],[u1,V0],[u1,V1],[u0,V1]],lit);};
  wall([x0,z1],[x1,z1],x1-x0,[0,0,1]);wall([x1,z0],[x0,z0],x1-x0,[0,0,-1]);wall([x1,z1],[x1,z0],z1-z0,[1,0,0]);wall([x0,z0],[x0,z1],z1-z0,[-1,0,0]);
  if(!o.noTop)this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],T,SOLID4,-1);
  if(o.bottom)this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],C,SOLID4,-1);return this;}
 // centred box helper
 cbox(cx,y0,cz,w,h,d,col,o){return this.box(cx-w/2,y0,cz-d/2,cx+w/2,y0+h,cz+d/2,col,o);}
 // gable roof over x0..x1 / z0..z1 from y0 up by h; ridge along x (axis 'x') or z
 gable(x0,z0,x1,z1,y0,h,col,axis='x',over=.04,gableCol){const C=new THREE.Color(col),G=new THREE.Color(gableCol||col);x0-=over;x1+=over;z0-=over;z1+=over;
  if(axis==='x'){const zm=(z0+z1)/2,y1=y0+h;this.quadN([x0,y0,z1],[x1,y0,z1],[x1,y1,zm],[x0,y1,zm],C);this.quadN([x1,y0,z0],[x0,y0,z0],[x0,y1,zm],[x1,y1,zm],C);
   this.tri([x0+over,y0,z0+over],[x0+over,y0,z1-over],[x0+over,y1,zm],G);this.tri([x1-over,y0,z1-over],[x1-over,y0,z0+over],[x1-over,y1,zm],G);}
  else{const xm=(x0+x1)/2,y1=y0+h;this.quadN([x1,y0,z1],[x1,y0,z0],[xm,y1,z0],[xm,y1,z1],C);this.quadN([x0,y0,z0],[x0,y0,z1],[xm,y1,z1],[xm,y1,z0],C);
   this.tri([x0+over,y0,z1-over],[x1-over,y0,z1-over],[xm,y1,z1-over],G);this.tri([x1-over,y0,z0+over],[x0+over,y0,z0+over],[xm,y1,z0+over],G);}
  // underside so overhangs are not see-through from below
  return this;}
 hip(x0,z0,x1,z1,y0,h,col,over=.04){const C=new THREE.Color(col);x0-=over;x1+=over;z0-=over;z1+=over;const cx=(x0+x1)/2,cz=(z0+z1)/2,y1=y0+h,ins=Math.min(x1-x0,z1-z0)*.5;
  const a=[x0,y0,z1],b=[x1,y0,z1],c=[x1,y0,z0],d=[x0,y0,z0];
  if(x1-x0>=z1-z0){const r0=[x0+ins,y1,cz],r1=[x1-ins,y1,cz];this.quadN(a,b,r1,r0,C);this.quadN(c,d,r0,r1,C);this.tri(b,c,r1,C);this.tri(d,a,r0,C);}
  else{const r0=[cx,y1,z1-ins],r1=[cx,y1,z0+ins];this.quadN(b,c,r1,r0,C);this.quadN(d,a,r0,r1,C);this.tri(a,b,r0,C);this.tri(c,d,r1,C);}return this;}
 quadN(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col);}
 cyl(cx,y0,cz,r0,r1,h,seg,col,o={}){const C=new THREE.Color(col),st=o.st??ST.SOLID,lit=st===ST.SOLID?-1:this.seed;const y1=y0+h;
  for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2,am=(a0+a1)/2;const n=[Math.sin(am),(r0-r1)/h*.5,Math.cos(am)];
   const p=(a,r,y)=>[cx+Math.sin(a)*r,y,cz+Math.cos(a)*r];
   const u0=st===ST.SOLID?st*16+.5:st*16+(i%8)*.999,u1=st===ST.SOLID?u0:u0+.999,V0=st===ST.SOLID?1.5:y0/FLOOR+.001,V1=st===ST.SOLID?1.5:y1/FLOOR-.001;
   this.quad(p(a0,r0,y0),p(a1,r0,y0),p(a1,r1,y1),p(a0,r1,y1),n,C,[[u0,V0],[u1,V0],[u1,V1],[u0,V1]],lit);
   if(!o.noTop&&r1>0){const T=o.top?new THREE.Color(o.top):C;this.v(...p(a0,r1,y1),0,1,0,T,...SOLID_UV,-1);this.v(...p(a1,r1,y1),0,1,0,T,...SOLID_UV,-1);this.v(cx,y1,cz,0,1,0,T,...SOLID_UV,-1);}}
  return this;}
 // a lumpy blob (tree crowns, bushes, cloud puffs)
 blob(cx,cy,cz,rx,ry,rz,col,detail=0,jit=.12,seed=1){const g=new THREE.IcosahedronGeometry(1,detail),P=g.attributes.position,C=new THREE.Color(col);const nx=g.toNonIndexed?g:g;
  const pos=P.array;let s=seed*9301+49297;const r=()=>{s=(s*9301+49297)%233280;return s/233280;};const cache=new Map();
  for(let i=0;i<P.count;i++){const k=pos[i*3].toFixed(3)+pos[i*3+1].toFixed(3)+pos[i*3+2].toFixed(3);let d=cache.get(k);if(d===undefined){d=1+(r()-.5)*jit*2;cache.set(k,d);}pos[i*3]*=d;pos[i*3+1]*=d;pos[i*3+2]*=d;}
  for(let i=0;i<P.count;i+=3){const A=[pos[i*3]*rx+cx,pos[i*3+1]*ry+cy,pos[i*3+2]*rz+cz],B=[pos[i*3+3]*rx+cx,pos[i*3+4]*ry+cy,pos[i*3+5]*rz+cz],D=[pos[i*3+6]*rx+cx,pos[i*3+7]*ry+cy,pos[i*3+8]*rz+cz];
   const sh=.82+.3*((A[1]-cy)/ry*.5+.5);const cc=C.clone().multiplyScalar(sh);this.tri(A,B,D,cc);}
  g.dispose();return this;}
 cone(cx,y0,cz,r,h,seg,col){const C=new THREE.Color(col);for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;this.tri([cx+Math.sin(a0)*r,y0,cz+Math.cos(a0)*r],[cx+Math.sin(a1)*r,y0,cz+Math.cos(a1)*r],[cx,y0+h,cz],C);}return this;}
 // flat ground pad (lot surface)
 pad(x0,z0,x1,z1,y,col){this.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[0,1,0],new THREE.Color(col),SOLID4,-1);return this;}
 geometry(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('aSd',new THREE.Float32BufferAttribute(this.s,1));g.computeBoundingSphere();return g;}
}
const SOLID_UV=[ST.SOLID*16+.5,1.5],SOLID4=[SOLID_UV,SOLID_UV,SOLID_UV,SOLID_UV];

// ---------- facade atlas: 8 styles across, ground floor on the top row, upper floors below ----------
function atlas(){const S=128,c={width:S*NS,height:S*2};
 // RGB = facade shading (multiplied by the vertex colour), A = glass mask
 const D=new Uint8ClampedArray(c.width*c.height*4);
 const put=(px,py,v,a)=>{const k=(py*c.width+px)*4;D[k]=D[k+1]=D[k+2]=Math.max(0,Math.min(255,v*255));D[k+3]=a*255;};
 const rnd=(i)=>{const s=Math.sin(i*12.9898)*43758.5453;return s-Math.floor(s);};
 for(let col=0;col<NS;col++)for(let row=0;row<2;row++){const ox=col*S,oy=row*S,ground=row===0;
  for(let py=0;py<S;py++)for(let px=0;px<S;px++){const u=px/S,v=1-py/S;// v: 0 bottom of the floor, 1 top
   let sh=.95+rnd(px*7+py*131+col*999)*.04,a=0;
   const inR=(x0,x1,y0,y1)=>u>=x0&&u<=x1&&v>=y0&&v<=y1;
   switch(col){
    case 0:// house: framed window with sill (ground: same, door handled by geometry)
     if(inR(.28,.72,.3,.82)){a=inR(.33,.67,.35,.77)?1:0;sh=a?sh:1.04;if(a&&Math.abs(u-.5)<.02)a=0,sh=1.04;}if(inR(.24,.76,.25,.3))sh=.82;break;
    case 1:// apartment: wide window, balcony rail at the foot
     if(inR(.14,.86,.3,.86)){a=inR(.18,.82,.34,.82)?1:0;if(!a)sh=1.02;}if(inR(.08,.92,.04,.3)){const rail=(v>.26&&v<.3)||(v<.08)||(Math.floor(u*20)%2===0&&v<.3);sh=rail?.72:sh*.97;}
     if(ground&&inR(.1,.9,.06,.86)){a=inR(.14,.86,.1,.82)?1:0;sh=a?sh:.9;}break;
    case 2:// office: curtain wall with mullions and a spandrel band
     a=1;if(u<.04||u>.96||Math.abs(u-.5)<.015)a=0,sh=.78;if(v<.18)a=0,sh=.62+(v>.16?.2:0);if(ground){a=v>.04&&u>.05&&u<.95&&Math.abs(u-.5)>.015?1:0;if(!a)sh=.55;}break;
    case 3:// shop: upper floors small windows; ground a storefront with a sign band
     if(ground){if(v>.78){sh=v>.95||v<.8?.7:1.06;}else if(inR(.06,.94,.06,.74)){a=inR(.08,.92,.08,.72)?1:0;if(!a)sh=.6;if(a&&Math.abs(u-.5)<.012)a=0,sh=.6;}}
     else if(inR(.26,.74,.3,.8)){a=inR(.3,.7,.34,.76)?1:0;if(!a)sh=1.04;}break;
    case 4:// factory: corrugated cladding, strip of high windows; ground has a roller door
     sh=.86+.1*Math.abs(Math.sin(u*Math.PI*14));if(inR(.08,.92,.66,.86)){a=Math.floor(u*8)%2||(u*8%1<.1)?(u*8%1<.08?0:1):1;if(u*8%1<.08)sh=.6;}
     if(ground&&inR(.18,.82,0,.62)){a=0;sh=.55+.08*((Math.floor(v*16))%2);}break;
    case 5:sh=.96+rnd(px*3+py*17)*.03;break;
    case 6:// brick with arched windows
     {const br=Math.floor(v*16),off=(br%2)*.5,bx=(u*6+off)%1;sh=(v*16%1<.12||bx<.06)?.98:.78+rnd(br*13+Math.floor(u*6+off))*.1;}
     {const cx=.5,dx=Math.abs(u-cx);if(v>.24&&v<.8&&dx<.2&&(v<.66||Math.hypot(dx,(v-.66))<.2)){a=dx<.16&&(v<.66||Math.hypot(dx,v-.66)<.16)&&v>.28?1:0;if(!a)sh=1.02;}}
     if(ground&&Math.abs(u-.5)<.22&&v<.7){a=Math.abs(u-.5)<.18&&v<.66?1:0;if(!a)sh=1;}break;
    case 7:// tower: glass bands
     a=v>.22?1:0;if(!a)sh=.7;if(u<.03||u>.97)a=0,sh=.85;break;}
   put(ox+px,oy+py,sh,a);}}
 // raw pixels (a canvas would premultiply alpha and wipe the colour of every non-glass texel); rows flipped so v=0 is the bottom
 const w=c.width,h=c.height,F=new Uint8Array(w*h*4);for(let y=0;y<h;y++)F.set(D.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);
 const t=new THREE.DataTexture(F,w,h);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;}

export function buildingMaterial(){
 const U={uAtlas:{value:atlas()},uNight:{value:0},uGlass:{value:new THREE.Color('#557089')},uSky:{value:new THREE.Color('#bcd6ee')},uWarm:{value:new THREE.Color(1,.72,.38)},uCool:{value:new THREE.Color(.75,.88,1)}};
 const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0});
 m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aSd;varying float vSd;varying vec2 vU;')
   .replace('#include <uv_vertex>','#include <uv_vertex>\nvU=uv;vSd=aSd;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D uAtlas;uniform float uNight;uniform vec3 uGlass,uSky,uWarm,uCool;varying vec2 vU;varying float vSd;float wWin=0.,wStyle=5.,wRow=0.;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
{wStyle=floor(vU.x/16.);vec2 lc=vec2(vU.x-wStyle*16.,vU.y);wRow=vU.y<1.?0.:1.;
 vec2 au=vec2((wStyle+fract(lc.x))/${NS}.,1.-(wRow+1.-fract(lc.y))*.5);
 vec4 tx=textureGrad(uAtlas,au,dFdx(lc)/vec2(${NS}.,2.),dFdy(lc)/vec2(${NS}.,2.));
 wWin=tx.a*step(0.,vSd);
 float fr=pow(max(0.,1.-abs(dot(normalize(vNormal),normalize(vViewPosition)))),2.);
 vec3 gl=mix(uGlass,uSky,.18+.55*fr)*(1.-uNight*.75);
 diffuseColor.rgb=mix(diffuseColor.rgb*tx.rgb,gl,wWin);}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.18,wWin);')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(wWin>.01&&uNight>.01&&vSd<1.5){vec2 cell=floor(vec2(vU.x,vU.y));float h=h21(cell+vSd*97.1),h2=h21(cell.yx*1.7+vSd*13.3);
 float shop=(wStyle==3.&&wRow==0.)?1.:0.;float on=max(shop,step(h,uNight*(wStyle==2.||wStyle==7.?.62:.7)));
 vec3 wc=(wStyle==2.||wStyle==7.)&&h2<.7?uCool:uWarm*(.8+.4*h2);totalEmissiveRadiance+=wWin*on*wc*uNight*(.85+shop*.6+h2*.45);}`);};
 m.customProgramCacheKey=()=>'rt-bld';m.userData.U=U;return m;}
