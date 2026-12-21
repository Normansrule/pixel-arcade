// CRITTER KART — trackside dressing: rubber-streaked asphalt (and sand / snow / stone / crystal) with a matching normal and
// roughness map, raised striped kerbs, banner fences along the run-off line, tyre walls, grandstands packed with waving
// critter fans (one instanced mesh, bob in the vertex shader) and glowing animated boost pads.
import * as THREE from '../vendor/three.module.min.js';
import {rng,ctex,merge,M4,cl} from './util.js';
import {at,yawAt,SEA} from './course.js';

/* ---------- road surface ---------- */
// texture spans the road width (x) and 24 m of length (y). Tyre lines run where karts actually drive: the two lanes
// either side of centre, darkest on the racing line, plus skid arcs, sealed cracks, repair patches and painted edges.
const ROADS={asphalt:{base:[84,82,82],agg:40,mark:[30,29,30],edge:'#f4f4f0',edge2:null},
 sand:{base:[196,160,110],agg:30,mark:[120,86,52],edge:'rgba(255,255,255,.85)'},
 snow:{base:[200,212,236],agg:18,mark:[120,136,170],edge:'rgba(70,130,255,.75)'},
 stone:{base:[118,104,86],agg:22,mark:[50,40,30],edge:null},
 crystal:{base:[34,34,74],agg:20,mark:[14,14,34],edge:null}};
export function roadMaps(style,hi){const S=ROADS[style]||ROADS.asphalt,W=hi?512:256,H=hi?1024:512,r=rng(style.length*977+3);
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 const img=x.createImageData(W,H),d=img.data,ht=new Float32Array(W*H),ro=new Float32Array(W*H).fill(.9);
 // aggregate: per-pixel grain + clustered stones
 for(let i=0;i<W*H;i++){const g=(r()-.5)*S.agg;d[i*4]=S.base[0]+g;d[i*4+1]=S.base[1]+g;d[i*4+2]=S.base[2]+g*1.05;d[i*4+3]=255;ht[i]=r()*.35;}
 for(let k=0;k<W*H/22;k++){const px=r()*W|0,py=r()*H|0,s=1+(r()*2|0),v=(r()<.5?-1:1)*(14+r()*30);for(let a=0;a<s;a++)for(let b=0;b<s;b++){const i=((py+b)%H)*W+((px+a)%W);d[i*4]+=v;d[i*4+1]+=v;d[i*4+2]+=v;ht[i]+=.6;}}
 // large soft tone variation (wear and patches)
 const blot=(cx,cy,rx,ry,dv,dr)=>{for(let py=Math.max(0,cy-ry|0);py<Math.min(H,cy+ry);py++)for(let px=Math.max(0,cx-rx|0);px<Math.min(W,cx+rx);px++){const q=((px-cx)/rx)**2+((py-cy)/ry)**2;if(q>1)continue;const k=(1-q)*(1-q),i=py*W+px;d[i*4]+=dv*k;d[i*4+1]+=dv*k;d[i*4+2]+=dv*k;ro[i]+=dr*k;}};
 for(let k=0;k<14;k++)blot(r()*W,r()*H,W*(.08+r()*.18),H*(.04+r()*.1),(r()-.5)*16,0);
 // tyre lines: two lanes, darker and smoother (polished rubber) toward their centres
 for(const lane of[.31,.69]){const lw=W*.1;for(let py=0;py<H;py++){const wob=Math.sin(py/H*Math.PI*2*2+lane*9)*W*.012;for(let px=Math.max(0,lane*W-lw*1.6|0);px<Math.min(W,lane*W+lw*1.6);px++){const t=(px-lane*W-wob)/lw,k=Math.exp(-t*t*2)*(.55+.45*Math.abs(Math.sin(py*.013+px*.002)));const i=py*W+px;
  for(let ch=0;ch<3;ch++)d[i*4+ch]=d[i*4+ch]*(1-k*.55)+S.mark[ch]*k*.55;ro[i]-=k*.35;}}}
 const put=()=>{x.putImageData(img,0,0);};put();
 // skid arcs (drift marks) and sealed cracks drawn on top
 x.lineCap='round';for(let k=0;k<10;k++){const sx=W*(.2+r()*.6),sy=r()*H,len=H*(.06+r()*.12),bend=(r()-.5)*W*.25,a=.12+r()*.18;
  for(const off of[0,W*.05]){x.strokeStyle=`rgba(${S.mark[0]},${S.mark[1]},${S.mark[2]},${a})`;x.lineWidth=W*.014;x.beginPath();x.moveTo(sx+off,sy);x.quadraticCurveTo(sx+off+bend,sy+len*.5,sx+off+bend*.4,sy+len);x.stroke();}}
 if(style!=='crystal'){x.strokeStyle=style==='snow'?'rgba(120,140,190,.35)':'rgba(20,18,22,.38)';x.lineWidth=hi?2:1;for(let k=0;k<7;k++){let px=r()*W,py=r()*H;x.beginPath();x.moveTo(px,py);for(let j=0;j<6;j++){px+=(r()-.5)*W*.12;py+=(r()-.3)*H*.05;x.lineTo(px,py);}x.stroke();}
  for(let k=0;k<3;k++){const pw=W*(.12+r()*.14),ph=H*(.04+r()*.06),px=W*(.15+r()*.6),py=r()*H;x.fillStyle=style==='asphalt'?'rgba(30,30,36,.32)':'rgba(0,0,0,.12)';x.fillRect(px,py,pw,ph);x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=1;x.strokeRect(px,py,pw,ph);}}
 if(style==='stone'){for(let row=0;row<16;row++)for(let col=0;col<6;col++){const ox=(row%2)*W/12,px=col*W/6+ox,py=row*H/16;x.strokeStyle='rgba(30,24,18,.55)';x.lineWidth=hi?3:2;x.strokeRect(px,py,W/6,H/16);}x.fillStyle='rgba(70,120,40,.3)';for(let i=0;i<90;i++)x.fillRect(r()*W,r()*H,8,3);}
 if(style==='crystal'){x.strokeStyle='rgba(120,140,255,.35)';x.lineWidth=2;for(let i=0;i<=6;i++){x.beginPath();x.moveTo(0,i*H/6);x.lineTo(W,i*H/6);x.stroke();}}
 // painted edges (solid) and a faint dashed centre for the wide circuits
 if(S.edge){x.fillStyle=S.edge;x.fillRect(W*.025,0,W*.022,H);x.fillRect(W*.953,0,W*.022,H);if(style==='asphalt'){x.fillStyle='rgba(244,244,240,.5)';for(let k=0;k<4;k++)x.fillRect(W*.495,k*H/4,W*.01,H/8);}}
 const map=new THREE.CanvasTexture(c);map.wrapS=map.wrapT=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
 // normal map from the grain height; roughness from the rubber
 const n=document.createElement('canvas');n.width=W;n.height=H;const nx=n.getContext('2d'),nd=nx.createImageData(W,H);const h=(px,py)=>ht[((py+H)%H)*W+((px+W)%W)];
 for(let py=0;py<H;py++)for(let px=0;px<W;px++){const dx=(h(px+1,py)-h(px-1,py))*1.6,dy=(h(px,py+1)-h(px,py-1))*1.6,l=Math.hypot(dx,dy,1),i=(py*W+px)*4;nd.data[i]=(-dx/l*.5+.5)*255;nd.data[i+1]=(dy/l*.5+.5)*255;nd.data[i+2]=(1/l*.5+.5)*255;nd.data[i+3]=255;}
 nx.putImageData(nd,0,0);const nrm=new THREE.CanvasTexture(n);nrm.wrapS=nrm.wrapT=THREE.RepeatWrapping;nrm.anisotropy=4;
 const rc=document.createElement('canvas');rc.width=W/4;rc.height=H/4;const rx=rc.getContext('2d'),rd=rx.createImageData(W/4,H/4);for(let py=0;py<H/4;py++)for(let px=0;px<W/4;px++){const v=cl(ro[(py*4)*W+px*4],.62,1)*255,i=(py*W/4+px)*4;rd.data[i]=rd.data[i+1]=rd.data[i+2]=v;rd.data[i+3]=255;}
 rx.putImageData(rd,0,0);const rough=new THREE.CanvasTexture(rc);rough.wrapS=rough.wrapT=THREE.RepeatWrapping;
 return{map,nrm,rough};}

/* ---------- kerbs: raised stripes, red/white (or the world colour on the sand roads) ---------- */
export function kerbTex(a,b){const t=ctex(64,128,(x,W,H)=>{x.fillStyle=b;x.fillRect(0,0,W,H);x.fillStyle=a;x.fillRect(0,0,W,H/2);const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,'rgba(0,0,0,.25)');g.addColorStop(.3,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(0,0,0,.1)');x.fillStyle=g;x.fillRect(0,0,W,H);});return t;}

/* ---------- banners ---------- */
const BRANDS=[['CRITTER KART','#ff4d00','#fff'],['ACORN OIL','#1f2a5a','#ffcf3a'],['BERRY FIZZ','#ff3a6a','#fff'],['NUTSHELL TYRES','#141418','#ffd23a'],['HOPSCOTCH MOTORS','#2ad0c8','#0a2030'],['SPARKPLUG','#ffd23a','#1a1a1a'],['PAWPRINT RACING','#7a3aff','#fff'],['ZOOM BEANS','#3ac84a','#fff']];
export function bannerTex(){return ctex(2048,128,(x,W,H)=>{const n=BRANDS.length,pw=W/n;BRANDS.forEach(([t,bg,fg],k)=>{x.fillStyle=bg;x.fillRect(k*pw,0,pw,H);x.fillStyle='rgba(255,255,255,.14)';x.fillRect(k*pw,0,pw,10);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(k*pw,H-10,pw,10);
  x.fillStyle=fg;let fs=70;x.font=`${fs}px Anton, Impact, sans-serif`;while(x.measureText(t).width>pw-30&&fs>30){fs-=4;x.font=`${fs}px Anton, Impact, sans-serif`;}x.textAlign='center';x.textBaseline='middle';x.fillText(t,k*pw+pw/2,H/2+3);x.fillStyle='rgba(0,0,0,.4)';x.fillRect(k*pw+pw-3,0,3,H);});});}

/* fences on both sides at the run-off line (where physics stops the karts), skipping water, gaps and shortcut mouths */
export function fences(C,T,TR,grp,run){const B=C.B,n=B.n,cutPts=[];for(const K of C.cuts)for(let i=0;i<K.n;i+=2)cutPts.push([K.x[i],K.z[i]]);
 const nearCut=(x,z)=>cutPts.some(([a,b])=>(a-x)**2+(b-z)**2<14*14);const bt=bannerTex();bt.wrapS=THREE.RepeatWrapping;
 const bm=new THREE.MeshStandardMaterial({map:bt,roughness:.6});const posts=[],tyres=[];const tyreG=new THREE.TorusGeometry(.42,.2,6,12).rotateX(Math.PI/2);
 for(const s of[-1,1]){let seg=null;const segs=[];
  for(let i=0;i<=n;i++){const k=i%n,u=s*(B.w[k]+run),x=B.x[k]+B.nx[k]*u,z=B.z[k]+B.nz[k]*u,gy=TR.h(x,z);
   // the terrain is pulled down to the road near it, but the fence must not hover over the run-off: use the higher of both
   const y=Math.max(gy,B.y[k]-1.5);const ok=!B.wet[k]&&!B.gap[k]&&gy>SEA+.3&&!nearCut(x,z)&&TR.d(x,z)>B.w[k]+run-3&&Math.abs(B.curv[k])<.06;
   if(ok){if(!seg){seg=[];segs.push(seg);}seg.push([x,y,z,B.s[k]]);}else seg=null;}
  for(const sg of segs){if(sg.length<4)continue;const pos=[],uv=[],idx=[];const m2=sg.length*2;sg.forEach(([x,y,z,sl],j)=>{pos.push(x,y+.25,z,x,y+1.45,z);uv.push(sl/96,0,sl/96,1);if(j){const o=(j-1)*2;idx.push(o,o+2,o+1,o+1,o+2,o+3);}
    if(j%4===0)posts.push([x,y,z]);if(j%9===4&&sg.length>12)tyres.push([x-B.nx[0]*0,y,z]);});
   // the back face gets its own mirrored UVs so the lettering reads correctly from both sides
   const n0=pos.length/3;for(let q=0;q<n0;q++){pos.push(pos[q*3],pos[q*3+1],pos[q*3+2]);uv.push(-uv[q*2],uv[q*2+1]);}const i0=idx.length;for(let q=0;q<i0;q+=3)idx.push(idx[q]+n0,idx[q+2]+n0,idx[q+1]+n0);
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,bm);m.castShadow=true;m.receiveShadow=true;grp.add(m);}}
 if(posts.length){const pg=merge([[new THREE.CylinderGeometry(.07,.07,1.7,6),M4(0,.85,0),0xd8d8de],[new THREE.SphereGeometry(.1,6,4),M4(0,1.72,0),0xff4d00]]);const im=new THREE.InstancedMesh(pg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.5}),posts.length);posts.forEach((p,k)=>im.setMatrixAt(k,M4(p[0],p[1],p[2])));im.castShadow=true;grp.add(im);}
 return tyres.length;}

/* ---------- tyre walls on the outside of the tightest corners, just inside the fence ---------- */
export function tyreWalls(C,TR,grp,run){const B=C.B,n=B.n,pts=[],cutPts=[];for(const K of C.cuts)for(let i=0;i<K.n;i+=2)cutPts.push([K.x[i],K.z[i]]);
 for(let i=0;i<n;i+=3){const c=B.curv[i];if(Math.abs(c)<.02||B.wet[i]||B.gap[i])continue;const s=c>0?-1:1;// outside of the bend
  for(let j=0;j<2;j++){const u=s*(B.w[i]+run-1.1-j*.9),x=B.x[i]+B.nx[i]*u,z=B.z[i]+B.nz[i]*u;if(cutPts.some(([a,b])=>(a-x)**2+(b-z)**2<14*14))continue;const y=Math.max(TR.h(x,z),B.y[i]-1.5);if(y<SEA+.3)continue;pts.push([x,y,z,j]);}}
 if(!pts.length)return;const g=merge([[new THREE.TorusGeometry(.42,.22,6,12),M4(0,.22,0,Math.PI/2),0x1c1c20],[new THREE.TorusGeometry(.42,.22,6,12),M4(0,.64,0,Math.PI/2),0x1c1c20],[new THREE.TorusGeometry(.42,.22,6,12),M4(0,1.06,0,Math.PI/2),0x24242a],[new THREE.CylinderGeometry(.44,.44,.12,12),M4(0,.86,0),0xf4f4f4]]);
 const im=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),pts.length);const cc=new THREE.Color();pts.forEach((p,k)=>{im.setMatrixAt(k,M4(p[0],p[1],p[2],0,k,0));im.setColorAt(k,cc.set(k%2?0xffffff:0xff3a3a));});im.castShadow=true;im.receiveShadow=true;grp.add(im);}

/* ---------- grandstands with an instanced crowd of critter fans ---------- */
function fanGeo(){const L=[];L.push([new THREE.CapsuleGeometry(.26,.34,2,6),M4(0,.45,0),0xffffff],[new THREE.SphereGeometry(.27,8,6),M4(0,1.02,.02),0xffffff],[new THREE.SphereGeometry(.12,6,4),M4(0,.96,.24),0xf4e0c8],
  [new THREE.BoxGeometry(.06,.08,.04),M4(-.09,1.07,.25),0x111111],[new THREE.BoxGeometry(.06,.08,.04),M4(.09,1.07,.25),0x111111],[new THREE.ConeGeometry(.09,.22,4),M4(-.16,1.3,0,0,0,.3),0xffffff],[new THREE.ConeGeometry(.09,.22,4),M4(.16,1.3,0,0,0,-.3),0xffffff],
  [new THREE.BoxGeometry(.5,.32,.02),M4(.42,1.45,.05,0,0,-.2),0xffd03a],[new THREE.CylinderGeometry(.025,.025,.6,4),M4(.3,1.2,.05,0,0,-.2),0x8a6a4a]);
 return merge(L);}
export function grandstands(C,T,TR,grp,run,col,anim,count=3,hi=true){const B=C.B,n=B.n,r=rng((C.def.seed||1)*313),spots=[],cutPts=[];for(const K of C.cuts)for(let i=0;i<K.n;i+=2)cutPts.push([K.x[i],K.z[i]]);
 // start straight first, then the straightest open stretches
 const cand=[];for(let i=0;i<n;i+=6){let c=0;for(let k=-8;k<=8;k++)c+=Math.abs(B.curv[(i+k+n)%n]);cand.push([i,c+(i<n*.04||i>n*.96?-1:0)]);}cand.sort((a,b)=>a[1]-b[1]);
 for(const[i]of cand){if(spots.length>=count)break;if(spots.some(s=>Math.min(Math.abs(s.i-i),n-Math.abs(s.i-i))<n*.18))continue;for(const s of[1,-1]){const u=s*(B.w[i]+run+6),x=B.x[i]+B.nx[i]*u,z=B.z[i]+B.nz[i]*u;
   if(B.wet[i]||B.gap[i]||TR.h(x,z)<SEA+.6||cutPts.some(([a,b])=>(a-x)**2+(b-z)**2<30*30)||TR.d(x,z)<B.w[i]+run+2)continue;spots.push({i,s,x,z});break;}}
 const fans=[],FC=[0xff7a2a,0x48d86a,0x2a2e48,0xf4f4f4,0xd9c8ff,0x3a9a48,0x9a6a3a,0xffaac4,0xffd03a,0x8ad0ff,0xc88a5a,0x6a6a7a];
 const sm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}),roofM=new THREE.MeshStandardMaterial({color:new THREE.Color(col),roughness:.45,metalness:.2}),bt=bannerTex();
 for(const sp of spots){const yaw=Math.atan2(B.tx[sp.i],B.tz[sp.i]),g=new THREE.Group();const gy=Math.max(TR.h(sp.x,sp.z),B.y[sp.i]-1.5);g.position.set(sp.x,gy-.2,sp.z);g.rotation.y=yaw+(sp.s>0?Math.PI/2:-Math.PI/2);
  const Wd=34,L=[];for(let k=0;k<6;k++)L.push([new THREE.BoxGeometry(Wd,1+k*1.1,2.1),M4(0,(1+k*1.1)/2,k*2.05+1),k%2?0x5a5c68:0x4a4c58]);
  L.push([new THREE.BoxGeometry(.5,11,.5),M4(-Wd/2,5.5,13),0x3a3a44],[new THREE.BoxGeometry(.5,11,.5),M4(Wd/2,5.5,13),0x3a3a44],[new THREE.BoxGeometry(.4,11,.4),M4(0,5.5,13),0x3a3a44]);
  const st=new THREE.Mesh(merge(L),sm);st.castShadow=st.receiveShadow=true;g.add(st);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(Wd+1.5,.35,14),roofM);roof.position.set(0,11,6.2);roof.rotation.x=-.12;roof.castShadow=true;g.add(roof);
  const ban=new THREE.Mesh(new THREE.PlaneGeometry(Wd,1.6),new THREE.MeshStandardMaterial({map:bt,roughness:.6}));bt.repeat.set(.5,1);ban.position.set(0,.9,-.02);ban.rotation.y=Math.PI;g.add(ban);
  const ban2=ban.clone();ban2.position.set(0,10.2,-.65);g.add(ban2);
  g.updateMatrixWorld(true);for(let k=0;k<6;k++)for(let j=0;j<24;j++){if(r()<(hi?.12:.55))continue;const p=new THREE.Vector3(-Wd/2+1+j*1.36+(r()-.5)*.3,1+k*1.1,k*2.05+1.2).applyMatrix4(g.matrixWorld);fans.push([p,yaw+(sp.s>0?-Math.PI/2:Math.PI/2)+(r()-.5)*.5,FC[(r()*FC.length)|0],.85+r()*.3]);}
  grp.add(g);}
 if(!fans.length)return;const U={uT:{value:0}};const fm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65});
 fm.onBeforeCompile=sh=>{sh.uniforms.uT=U.uT;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\n{float ph=float(gl_InstanceID)*1.937;float j=abs(sin(uT*(4.5+mod(ph,3.))+ph));transformed.y+=j*.28*step(.5,mod(ph,2.3));transformed.x+=sin(uT*2.+ph)*.04*position.y;}');};fm.customProgramCacheKey=()=>'kartfans';
 const im=new THREE.InstancedMesh(fanGeo(),fm,fans.length);const cc=new THREE.Color();fans.forEach(([p,ya,c,s],k)=>{im.setMatrixAt(k,M4(p.x,p.y,p.z,0,ya,0,s));im.setColorAt(k,cc.set(c));});im.castShadow=false;im.receiveShadow=true;im.frustumCulled=false;grp.add(im);
 anim.push(t=>{U.uT.value=t;});}

/* ---------- boost pads: scrolling chevrons, hot core and edge glow (additive), plus a soft light pool ---------- */
let PADM=null;export function padMaterial(){if(PADM)return PADM;const U={uT:{value:0}};
 const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uT;varying vec2 vU;void main(){vec2 p=vU;float x=abs(p.x-.5)*2.;float y=p.y*3.+x*.9+uT*2.6;float ch=smoothstep(.45,.5,fract(y))*smoothstep(1.,.92,fract(y));
   float edge=smoothstep(.78,.98,x);float core=(1.-x)*.35;vec3 hot=mix(vec3(1.,.42,.05),vec3(1.,.9,.35),ch);float a=(ch*.95+edge*.8+core)*(1.-smoothstep(.98,1.,x));
   float pulse=.8+.2*sin(uT*9.);gl_FragColor=vec4(hot*a*pulse*1.6,1.);}`});m.userData.U=U;PADM=m;return m;}
