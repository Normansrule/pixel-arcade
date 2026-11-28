// RIVERTOWN — the environment: diorama board (terrain, banks, strata sides, plinth), animated water, sky gradient,
// sun/moon and the day-night cycle, drifting clouds whose shadows cross the town, and birds.
import * as THREE from '../vendor/three.module.min.js';
import {W,H,N,LAND,WATER,HILL,SAND,idx,inb} from './map.js';
import {Geo} from './geo.js';
import {fbm,hash2,clamp,lerp,smooth,rng} from './util.js';

const RES=2,VW=W*RES+1,VH=H*RES+1,BOTTOM=-1.5,WL=-.1;
const C=(h)=>new THREE.Color(h);
const SKY=[// time of day -> [top, bottom, sun colour, sun intensity, hemi sky, hemi ground, hemi intensity, exposure]
 [0,  '#101c3c','#2c2c54','#9fb4ff',.55,'#5a6aa8','#2a2a3c',.8],
 [.2, '#16234e','#3c3864','#9fb4ff',.5,'#5a6aa8','#2a2a3c',.8],
 [.25,'#6d86c8','#f6b98e','#ffb070',1.1,'#b8c4e8','#e8c8a0',.85],
 [.32,'#9cc8ea','#f8e2c8','#ffe2b8',2.3,'#cfe2f6','#ecdcc0',1.05],
 [.5, '#a6d2f0','#f6ecdc','#fff4e2',2.7,'#d8eaf8','#f0e2c8',1.15],
 [.68,'#9cc6ea','#f8e0c4','#ffe0b0',2.3,'#cfe0f2','#ecd8b8',1.05],
 [.75,'#7a8ad0','#f7a982','#ff9a5a',1.2,'#b4b8e0','#e8b890',.85],
 [.8, '#1e2a5a','#5a3c66','#9fb4ff',.5,'#5a6aa8','#2a2a3c',.8],
 [1,  '#101c3c','#2c2c54','#9fb4ff',.55,'#5a6aa8','#2a2a3c',.8]];

export class World{
 constructor(sim,R){this.sim=sim;this.R=R;const s=this.scene=new THREE.Scene();this.t=0;this.tod=.32;this.night=0;
  this.cam=new THREE.PerspectiveCamera(32,1,.5,400);
  this.hemi=new THREE.HemisphereLight('#d8eaf8','#f0e2c8',1.1);s.add(this.hemi);
  this.sun=new THREE.DirectionalLight('#fff4e2',2.6);this.sun.castShadow=true;const sc=this.sun.shadow.camera;sc.near=1;sc.far=140;
  this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.025;this.sun.shadow.mapSize.set(2048,2048);s.add(this.sun);s.add(this.sun.target);
  this.amb=new THREE.AmbientLight('#ffffff',.12);s.add(this.amb);
  this.bgC=document.createElement('canvas');this.bgC.width=4;this.bgC.height=256;this.bg=new THREE.CanvasTexture(this.bgC);this.bg.colorSpace=THREE.SRGBColorSpace;s.background=this.bg;
  this.build();}
 build(){const s=this.scene;if(this.board)s.remove(this.board);const g=this.board=new THREE.Group();s.add(g);
  this.terrain();this.water();this.sides();this.makeClouds();this.makeBirds();}
 // terrain height at vertex (a,b) in half-tile units
 vh(a,b){const m=this.sim.map,ts=[];const x0=Math.floor((a-1)/2),x1=Math.floor(a/2),z0=Math.floor((b-1)/2),z1=Math.floor(b/2);
  for(const z of z0===z1?[z0]:[z0,z1])for(const x of x0===x1?[x0]:[x0,x1])if(inb(x,z))ts.push(idx(x,z));
  let land=0,wat=0,hil=0,hs=0,dep=0;for(const i of ts){const t=m.terr[i];if(t===WATER){wat++;dep+=this.depth[i];}else if(t===HILL){hil++;hs+=this.hillH[i];}else land++;}
  if(land)return 0;if(wat&&!hil)return -dep/wat;if(hil&&!wat)return hs/hil;return 0;}
 terrain(){const sim=this.sim,m=sim.map;
  // depth from distance to land; hill height from the hill field
  const ld=new Float32Array(N).fill(99),q=[];for(let i=0;i<N;i++)if(m.terr[i]!==WATER){ld[i]=0;q.push(i);}
  for(let h=0;h<q.length;h++){const i=q[h],x=i%W,z=(i/W)|0;for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz;if(!inb(X,Z))continue;const j=idx(X,Z);if(ld[j]>ld[i]+1){ld[j]=ld[i]+1;q.push(j);}}}
  this.landDist=ld;this.depth=new Float32Array(N);this.hillH=new Float32Array(N);
  for(let i=0;i<N;i++){this.depth[i]=m.sea[i]?Math.min(1.25,.32+ld[i]*.22):Math.min(.62,.3+ld[i]*.14);this.hillH[i]=m.terr[i]===HILL?clamp((m.hill[i]-.5)*5,0,2.2)+.2+fbm(i%W*.5,(i/W|0)*.5,3)*.25:0;}
  const pos=new Float32Array(VW*VH*3),col=new Float32Array(VW*VH*3),hgt=this.hgt=new Float32Array(VW*VH);
  const grassA=C('#a9d27c'),grassB=C('#92c268'),grassC=C('#b9da8c'),sand=C('#eedcaa'),bed=C('#c7b88a'),deep=C('#7aa49a'),hillA=C('#89bb63'),hillB=C('#a9b88a'),tc=new THREE.Color();
  for(let b=0;b<VH;b++)for(let a=0;a<VW;a++){const k=b*VW+a,x=a/RES-W/2,z=b/RES-H/2;let h=this.vh(a,b);hgt[k]=h;
   pos[k*3]=x;pos[k*3+1]=h;pos[k*3+2]=z;
   const tx=clamp(Math.floor(a/RES-.001),0,W-1),tz=clamp(Math.floor(b/RES-.001),0,H-1),i=idx(tx,tz),t=m.terr[i];
   const n=fbm(a*.11,b*.11,7,3),n2=fbm(a*.5,b*.5,9,2);
   if(h<-.02){tc.copy(bed).lerp(deep,clamp(-h/1.1,0,1));}
   else if(h>.05){tc.copy(hillA).lerp(hillB,clamp((h-.8)/1.4,0,1)*n*1.6).multiplyScalar(.92+n2*.16);}
   else{tc.copy(grassA).lerp(grassB,n).lerp(grassC,clamp(n2-.45,0,1));
    // sandy banks: vertices on a water edge, and beach tiles
    let wet=false;for(const[dx,dz]of[[0,0],[-1,0],[0,-1],[-1,-1]]){const X=Math.floor(a/RES)+dx,Z=Math.floor(b/RES)+dz;if(inb(X,Z)&&m.terr[idx(X,Z)]===WATER&&a%RES===0&&b%RES===0)wet=true;}
    if(t===SAND||wet)tc.copy(sand).multiplyScalar(.96+n2*.08);}
   col[k*3]=tc.r;col[k*3+1]=tc.g;col[k*3+2]=tc.b;}
  // soften the tile-stepped river and lake beds: blur only the underwater vertices so dry land (and every building) stays put
  for(let pass=0;pass<3;pass++){const src=hgt.slice();for(let b=1;b<VH-1;b++)for(let a=1;a<VW-1;a++){const k=b*VW+a;if(src[k]>=0)continue;let sm=0;for(let db=-1;db<=1;db++)for(let da=-1;da<=1;da++)sm+=src[k+db*VW+da];hgt[k]=Math.min(-.01,src[k]*.4+sm/9*.6);pos[k*3+1]=hgt[k];}}
  const ix=[];for(let b=0;b<VH-1;b++)for(let a=0;a<VW-1;a++){const k=b*VW+a;ix.push(k,k+VW,k+1,k+1,k+VW,k+VW+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();
  const tex=this.grassTex();const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,map:tex});
  const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=true;this.board.add(mesh);this.ground=mesh;}
 grassTex(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),r=rng(4);x.fillStyle='#f2f2f2';x.fillRect(0,0,256,256);
  for(let i=0;i<5000;i++){const l=200+r()*55|0;x.fillStyle=`rgb(${l},${l},${l})`;x.fillRect(r()*256,r()*256,1+r()*2,1+r()*2);}
  for(let i=0;i<300;i++){x.fillStyle='rgba(255,255,255,.5)';x.fillRect(r()*256,r()*256,2,2);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(W/4,H/4);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
 water(){const m=this.sim.map;// shore distance texture (tiles from land, 0 on land)
  const S=4,tw=W*S,th=H*S,d=new Uint8Array(tw*th*4);
  for(let z=0;z<th;z++)for(let x=0;x<tw;x++){const fx=(x+.5)/S-.5,fz=(z+.5)/S-.5;// bilinear of land distance
   const x0=clamp(Math.floor(fx),0,W-1),z0=clamp(Math.floor(fz),0,H-1),x1=Math.min(W-1,x0+1),z1=Math.min(H-1,z0+1),u=clamp(fx-x0,0,1),v=clamp(fz-z0,0,1);
   const L=(X,Z)=>Math.min(4,this.landDist[idx(X,Z)]);const val=lerp(lerp(L(x0,z0),L(x1,z0),u),lerp(L(x0,z1),L(x1,z1),u),v);
   const k=(z*tw+x)*4;d[k]=clamp(val/4*255,0,255);d[k+1]=m.sea[idx(clamp(Math.round(fx),0,W-1),clamp(Math.round(fz),0,H-1))]?255:0;d[k+2]=0;d[k+3]=255;}
  for(let pass=0;pass<3;pass++){const src=new Float32Array(tw*th);for(let k=0;k<tw*th;k++)src[k]=d[k*4];
   for(let z=0;z<th;z++)for(let x=0;x<tw;x++){let s=0,n=0;for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=tw||Z>=th)continue;s+=src[Z*tw+X];n++;}const k=(z*tw+x)*4;d[k]=src[z*tw+x]===0?0:Math.max(8,s/n);}}
  const tex=new THREE.DataTexture(d,tw,th);tex.magFilter=tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;
  this.wU={uT:{value:0},uShore:{value:tex},uNight:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uSky:{value:C('#bcd6ee')},uSunC:{value:C('#fff4e2')}};
  const mat=new THREE.ShaderMaterial({uniforms:this.wU,transparent:true,depthWrite:false,
   vertexShader:'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:`uniform float uT,uNight;uniform sampler2D uShore;uniform vec3 uSun,uSky,uSunC;varying vec2 vUv;varying vec3 vW;
   float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}
   void main(){vec4 sh=texture2D(uShore,vec2(vUv.x,1.-vUv.y));float d=sh.r*4.,sea=sh.g;
    vec2 p=vW.xz;float t=uT;
    float n1=vn(p*2.2+vec2(t*.35,t*.22)),n2=vn(p*4.1-vec2(t*.28,-t*.31)),n3=vn(p*9.+vec2(t*.6,t*.4));
    vec3 nrm=normalize(vec3((n1-.5)*.35+(n2-.5)*.22+(n3-.5)*.1,1.,(n2-.5)*.35+(n3-.5)*.14));
    vec3 V=normalize(cameraPosition-vW);float fr=pow(1.-max(dot(nrm,V),0.),3.);
    vec3 shallow=mix(vec3(.40,.78,.74),vec3(.34,.72,.80),sea),deepc=mix(vec3(.10,.42,.50),vec3(.06,.30,.48),sea);
    vec3 c=pow(mix(shallow,deepc,smoothstep(.12,1.5,d)),vec3(2.2));
    float caus=pow(vn(p*6.+vec2(t*.5,-t*.4))*vn(p*5.3-vec2(t*.3,t*.45)),2.);c+=vec3(.5,.8,.75)*caus*.22*(1.-smoothstep(.2,1.6,d));
    c=mix(c,uSky*uSky,fr*.3+.02);
    vec3 Hh=normalize(normalize(uSun)+V);float sp=pow(max(dot(nrm,Hh),0.),160.)*1.8;c+=uSunC*sp*(1.-uNight*.7);
    float foam=smoothstep(.42,.1,d+(n2-.5)*.22)*(.55+.45*sin(d*18.-t*2.2+n1*6.));c=mix(c,vec3(.97,.98,.96),clamp(foam,0.,1.)*.75);
    c*=mix(1.,.07,uNight);c+=vec3(.55,.62,.8)*sp*uNight*.25;
    float a=mix(.9,.985,smoothstep(.05,1.,d))+foam*.1;gl_FragColor=vec4(c,clamp(a,0.,1.));
    #include <colorspace_fragment>
   }`});
  const geo=new THREE.PlaneGeometry(W,H,1,1);geo.rotateX(-Math.PI/2);const w=new THREE.Mesh(geo,mat);w.position.y=WL;w.renderOrder=2;this.board.add(w);this.waterMesh=w;}
 sides(){// strata walls round the board, water cut-away where the sea or river meets the edge, a walnut plinth and a soft floor shadow
  const geo=new Geo(),soilTop=C('#6f9a4e'),soil=C('#8c6b4a'),clay=C('#b8946a'),rock=C('#9c8f80');
  const edge=(pts,nrm)=>{for(let k=0;k<pts.length-1;k++){const[a0,b0]=pts[k],[a1,b1]=pts[k+1];const h0=this.hgt[b0*VW+a0],h1=this.hgt[b1*VW+a1];
    const p0=[a0/RES-W/2,b0/RES-H/2],p1=[a1/RES-W/2,b1/RES-H/2];const wav=x=>Math.sin(x*1.3)*.04+Math.sin(x*3.1)*.02;
    const lay=[[Math.min(h0,0),Math.min(h1,0),soilTop],[-.12+wav(k),-.12+wav(k+1),soil],[-.62+wav(k*.7),-.62+wav((k+1)*.7),clay],[-1.05+wav(k*.4+3),-1.05+wav((k+1)*.4+3),rock],[BOTTOM,BOTTOM,null]];
    // the top of the wall follows the terrain
    let t0=h0,t1=h1;for(let L=0;L<lay.length-1;L++){const y0a=Math.min(t0,lay[L+1][0]),y1a=Math.min(t1,lay[L+1][1]);const c=L===0&&(h0>.05||h1>.05)?C('#8f8a70'):(L===0?soilTop:lay[L][2]);
     if(t0>y0a||t1>y1a)geo.quad([p0[0],y0a,p0[1]],[p1[0],y1a,p1[1]],[p1[0],t1,p1[1]],[p0[0],t0,p0[1]],nrm,c,[[80.5,1.5],[80.5,1.5],[80.5,1.5],[80.5,1.5]],-1);t0=y0a;t1=y1a;}
    if(h0<WL||h1<WL){geo.quad([p0[0],Math.min(h0,WL),p0[1]],[p1[0],Math.min(h1,WL),p1[1]],[p1[0],WL,p1[1]],[p0[0],WL,p0[1]],nrm,C('#3f8ca4'),[[80.5,1.5],[80.5,1.5],[80.5,1.5],[80.5,1.5]],-1);}}};
  const S=[],Nn=[],E=[],Wl=[];for(let a=0;a<VW;a++){S.push([a,VH-1]);Nn.push([VW-1-a,0]);}for(let b=0;b<VH;b++){Wl.push([0,b]);E.push([VW-1,VH-1-b]);}
  // split water strips into their own transparent mesh
  const soilG=new Geo(),watG=new Geo();const orig=geo;const run=(pts,n)=>{edge(pts,n);};
  run(S,[0,0,1]);run(Nn,[0,0,-1]);run(Wl,[-1,0,0]);run(E,[1,0,0]);
  const g=orig.geometry();const col=g.attributes.color.array;// water side quads are the blue ones: give them their own material by vertex colour test
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95});const m=new THREE.Mesh(g,mat);m.receiveShadow=true;this.board.add(m);
  // plinth
  const pl=new THREE.Mesh(new THREE.BoxGeometry(W+.8,.34,H+.8),new THREE.MeshStandardMaterial({color:'#4a3a30',roughness:.6}));pl.position.y=BOTTOM-.17;pl.receiveShadow=true;this.board.add(pl);
  const trim=new THREE.Mesh(new THREE.BoxGeometry(W+.9,.05,H+.9),new THREE.MeshStandardMaterial({color:'#f4f2ec',roughness:.5}));trim.position.y=BOTTOM-.36;this.board.add(trim);
  const sc=document.createElement('canvas');sc.width=sc.height=128;const x=sc.getContext('2d'),gr=x.createRadialGradient(64,64,10,64,64,64);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(.6,'rgba(0,0,0,.2)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(W*1.9,H*2.1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=BOTTOM-2.6;this.board.add(sh);this.floorShadow=sh;}
 makeClouds(){const r=rng(77);this.clouds=[];const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,transparent:true,opacity:.92});
  for(let k=0;k<8;k++){const g=new Geo(),n=4+(r()*4|0);for(let i=0;i<n;i++){const x=(i-n/2)*.7+(r()-.5)*.4,z=(r()-.5)*1.1;g.blob(x,r()*.25,z,.6+r()*.5,.4+r()*.25,.55+r()*.3,'#ffffff',1,.1,k*10+i);}
   const m=new THREE.Mesh(g.geometry(),mat);m.castShadow=true;m.position.set((r()-.5)*W*1.4,8.5+r()*2.5,(r()-.5)*H*1.4);m.scale.setScalar(.9+r()*.8);m.userData.v=.25+r()*.35;this.board.add(m);this.clouds.push(m);}}
 makeBirds(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.06,-.18,.03,-.04,0,0,-.04, 0,0,.06,0,0,-.04,.18,.03,-.04],3));g.computeVertexNormals();
  this.birds=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:'#3a3a44',side:THREE.DoubleSide}),24);this.birds.frustumCulled=false;this.board.add(this.birds);
  const r=rng(3);this.flock=[];for(let f=0;f<3;f++){const c={x:(r()-.5)*W,z:(r()-.5)*H,a:r()*6.3,y:5+r()*2,v:1.6+r()*.6,turn:(r()-.5)*.2,b:[]};for(let i=0;i<8;i++)c.b.push([(r()-.5)*1.6,(r()-.5)*.5,(r()-.5)*1.6,r()*6.3]);this.flock.push(c);}}
 // ---------- per frame ----------
 setTime(tod){this.tod=tod;let a=SKY[0],b=SKY[1];for(let k=0;k<SKY.length-1;k++)if(tod>=SKY[k][0]&&tod<=SKY[k+1][0]){a=SKY[k];b=SKY[k+1];break;}
  const f=smooth(0,1,(tod-a[0])/Math.max(1e-4,b[0]-a[0]));const mix=(i)=>C(a[i]).lerp(C(b[i]),f);
  const top=mix(1),bot=mix(2);const x=this.bgC.getContext('2d'),gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#'+top.getHexString());gr.addColorStop(.75,'#'+bot.getHexString());gr.addColorStop(1,'#'+bot.clone().lerp(C('#ffffff'),.12).getHexString());x.fillStyle=gr;x.fillRect(0,0,4,256);this.bg.needsUpdate=true;
  this.sun.color.copy(mix(3));this.sun.intensity=lerp(a[4],b[4],f);this.hemi.color.copy(mix(5));this.hemi.groundColor.copy(mix(6));this.hemi.intensity=lerp(a[7],b[7],f);
  // sun path: rises in the east (+x), sets in the west, leaning south; at night the light is the moon, opposite
  const day=tod>.22&&tod<.78;const ang=day?(tod-.22)/.56*Math.PI:((tod+.22)%1)/.44*Math.PI;const el=Math.sin(ang)*(day?.95:.75)+.12;
  this.sunDir=new THREE.Vector3(Math.cos(ang)*(day?1:-1)*.8,Math.max(.18,el),.55).normalize();
  this.night=1-smooth(.2,.28,tod)+smooth(.74,.81,tod);this.night=clamp(this.night,0,1);
  this.wU.uNight.value=this.night;this.wU.uSun.value.copy(this.sunDir);this.wU.uSky.value.copy(top).lerp(bot,.5);this.wU.uSunC.value.copy(this.sun.color);
  this.amb.intensity=.1+this.night*.12;this.amb.color.set(this.night>.5?'#7080c0':'#ffffff');}
 frame(dt,focus,span){this.t+=dt;this.wU.uT.value=this.t;
  const d=this.sunDir||new THREE.Vector3(.3,1,.4);this.sun.position.set(focus.x+d.x*60,d.y*60,focus.z+d.z*60);this.sun.target.position.set(focus.x,0,focus.z);
  const sc=this.sun.shadow.camera,hs=clamp(span,8,42);if(sc.right!==hs){sc.left=-hs;sc.right=hs;sc.top=hs;sc.bottom=-hs;sc.updateProjectionMatrix();}
  for(const c of this.clouds){c.position.x+=c.userData.v*dt;if(c.position.x>W*.8)c.position.x=-W*.8;}
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),s=new THREE.Vector3();let n=0;
  for(const f of this.flock){f.a+=f.turn*dt;if(Math.abs(f.x)>W*.55||Math.abs(f.z)>H*.55){f.a+=dt*1.2;}f.x+=Math.cos(f.a)*f.v*dt;f.z+=Math.sin(f.a)*f.v*dt;if(Math.random()<.003)f.turn=(Math.random()-.5)*.4;
   for(const b of f.b){const fl=Math.sin(this.t*9+b[3]);p.set(f.x+b[0],f.y+b[1]+fl*.03,f.z+b[2]);q.setFromEuler(e.set(0,-f.a+Math.PI/2,0));s.set(1,.4+fl*.9,1);M.compose(p,q,s);this.birds.setMatrixAt(n++,M);}}
  this.birds.instanceMatrix.needsUpdate=true;this.birds.visible=this.night<.6;}
}
