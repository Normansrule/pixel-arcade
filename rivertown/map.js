// RIVERTOWN — the board: a mirrored valley with a river down the middle (the border between the two towns), a bay to
// the south, rolling hills to the north, a lake on each side, highway tunnels on the east and west edges and one old
// bridge across the river. Everything is generated from a seed and mirrored, so both mayors get a fair half.
import {rng,fbm,clamp} from './util.js';
export const W=64,H=48,N=W*H;
export const LAND=0,WATER=1,HILL=2,SAND=3;
export const idx=(x,z)=>z*W+x,inb=(x,z)=>x>=0&&z>=0&&x<W&&z<H;
export const wx=x=>x-W/2+.5,wz=z=>z-H/2+.5;// tile centre in world units

export function genMap(seed){
 const r=rng(seed*7919+13),p=[r()*6.3,r()*6.3,r()*6.3,r()*6.3];
 const terr=new Uint8Array(N),own=new Int8Array(N).fill(-1),hill=new Float32Array(N),forest=new Float32Array(N),sea=new Uint8Array(N),lake=new Uint8Array(N);
 const A1=1.1+r()*.8,F1=.13+r()*.06,A2=.5+r()*.5,F2=.31+r()*.1;
 const cx=z=>W/2+A1*Math.sin(z*F1+p[0])+A2*Math.sin(z*F2+p[1]),hw=z=>1.55+.35*Math.sin(z*.27+p[2]);
 const seaZ=x=>H-5.2+.9*Math.cos((x-W/2+.5)*.21+p[3]*0)+.5*Math.cos((x-W/2+.5)*.47);
 // lakes, mirrored
 const lx=9+r()*6,lz=11+r()*8,lrx=2.4+r()*1.2,lrz=1.8+r()*1;
 const ms=seed*3+1;
 for(let z=0;z<H;z++)for(let x=0;x<W;x++){const i=idx(x,z),fx=x+.5,fz=z+.5,mx=Math.min(fx,W-fx);
  const c=cx(fz),d=Math.abs(fx-c);
  // hills: north band plus noise, mirrored around the river
  let h=fbm(mx*.13,fz*.13,ms,4);h=h*1.3-.35+Math.max(0,(6.5-fz)*.16)+Math.max(0,(3.2-mx)*.12)*(fz<H*.6?1:0);
  if(fz>H-12)h-=.4;if(d<6)h-=.5;hill[i]=h;
  forest[i]=fbm(mx*.21+40,fz*.21,ms+5,3);
  const ldx=(mx-lx)/lrx,ldz=(fz-lz)/lrz;
  if(fz>=seaZ(fx)){terr[i]=WATER;sea[i]=1;}
  else if(d<hw(fz)){terr[i]=WATER;}
  else if(ldx*ldx+ldz*ldz<1+(fbm(mx*.6,fz*.6,ms+9,2)-.5)*.6){terr[i]=WATER;lake[i]=1;}
  else if(h>.5)terr[i]=HILL;
  else if(fz>=seaZ(fx)-1.6)terr[i]=SAND;
  else terr[i]=LAND;
  if(!sea[i]&&!(terr[i]===WATER&&!lake[i]))own[i]=fx<c?0:1;
 }
 // highway rows and the old bridge
 const hz=Math.floor(H*.42+r()*4),bz=Math.floor(H*.66+r()*3);
 const roads=[];
 const clearTo=(x,z,t=LAND)=>{const i=idx(x,z);if(terr[i]!==WATER||lake[i]){terr[i]=t;lake[i]=0;own[i]=(x+.5)<cx(z+.5)?0:1;}};
 for(let x=0;x<5;x++){for(let dz=-2;dz<=2;dz++){const z=hz+dz;if(terr[idx(x,z)]===HILL)clearTo(x,z);if(terr[idx(W-1-x,z)]===HILL)clearTo(W-1-x,z);}
  clearTo(x,hz);clearTo(W-1-x,hz);roads.push(idx(x,hz),idx(W-1-x,hz));}
 // bridge: water span plus one bank tile on each side
 {const c=cx(bz+.5);let x0=Math.floor(c),x1=x0;while(x0>0&&terr[idx(x0,bz)]===WATER)x0--;while(x1<W-1&&terr[idx(x1,bz)]===WATER)x1++;
  for(let x=x0-1;x<=x1+1;x++){const i=idx(x,bz);if(terr[i]===HILL)clearTo(x,bz);for(const dz of[-1,1]){const j=idx(x,bz+dz);if(terr[j]===HILL)clearTo(x,bz+dz);}roads.push(i);}}
 // tiles next to the highway mouth must stay open
 return {seed,terr,own,hill,forest,sea,lake,roads,hz,bz,cx,hw,seaZ,entries:[idx(0,hz),idx(W-1,hz)]};
}
