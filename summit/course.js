// SUMMIT RUSH — the mountain as maths. One 2.6 km valley run described by analytic functions so physics, CPU riders and
// the terrain mesh all read the same ground: a winding fall line, rising valley walls, two shortcut gullies (a pine glade
// and an ice canyon) that split off the main run and rejoin it, two cornice cliffs on raised plateaus, kickers of three
// sizes, grind rails and boxes, race gates, checkpoints, hidden ice crystals, trees for collisions and the chairlift line.
// Also the career: eight events, each a slice of the mountain with its own mode, weather, light and time limit.
export const L=2600;
export const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);};
let seed=7;export const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};export const reseed=s=>{seed=s;};
export const cx=z=>55*Math.sin(z*.0035)+25*Math.sin(z*.0091+1);
export const hz=z=>-z*.3+6*Math.sin(z*.013);
export const side=ad=>ad<=40?0:ad<=80?(ad-40)*(ad-40)*.02:32+(ad-80)*(.8+Math.min(.6,(ad-80)/400));
// shortcut gullies: a straight-ish chute between an entry and an exit on the main run, bulging off to one side
export const SC=[{z0:500,z1:780,s:1,kind:'glade',dip:3.2,name:'PINE GLADE'},{z0:1480,z1:1790,s:-1,kind:'canyon',dip:4.5,name:'ICE CANYON'}];
for(const c of SC){c.x0=cx(c.z0);c.x1=cx(c.z1);}
export function scX(c,z){const t=(z-c.z0)/(c.z1-c.z0);return lerp(c.x0,c.x1,t)+c.s*50*Math.pow(Math.sin(Math.PI*cl(t,0,1)),.7);}
const wall=a=>a<8?a*a*.012:.77+(a-8)*.6+(a-8)*(a-8)*.04;
// cornice cliffs: a plateau on one side of the run that rises gently and then drops away
export const CLIFF=[{z:1000,a:8,b:44,h:7,name:'NORTH CORNICE'},{z:2080,a:-44,b:-7,h:8.5,name:'SOUTH CORNICE'}];
function plateau(d,z){let h=0;for(const c of CLIFF){if(z<c.z-110||z>c.z+2)continue;const m=sstep(c.a,c.a+5,d)*(1-sstep(c.b-5,c.b,d));if(m<=0)continue;h+=c.h*m*sstep(c.z-110,c.z-30,z)*(1-sstep(c.z,c.z+1.6,z));}return h;}
const bump=(x,z)=>.6*Math.sin(x*.21+z*.13)*Math.sin(z*.07-x*.05);
export function mainH(x,z){const d=x-cx(z),ad=Math.abs(d);return hz(z)+d*d*.004*Math.min(1,48/Math.max(ad,1))+side(ad)+bump(x,z)+plateau(d,z);}
export function scDepth(x,z){// height of the gully floor profile at (x,z), or Infinity outside
 let best=Infinity;for(const c of SC){if(z<c.z0-5||z>c.z1+5)continue;const t=cl((z-c.z0)/(c.z1-c.z0),0,1),dd=Math.abs(x-scX(c,z));if(dd>40)continue;best=Math.min(best,hz(z)-c.dip*Math.sin(Math.PI*t)+wall(dd)+bump(x,z)*.5);}return best;}
export function base(x,z){const m=mainH(x,z),s=scDepth(x,z);return s<m?s:m;}
export function inShortcut(x,z){for(const c of SC)if(z>c.z0+25&&z<c.z1-25&&Math.abs(x-scX(c,z))<14)return c;return null;}
// kickers: {z, x, w half width, h lip height, len ramp length}
export const KICK=[];
{const K=[[220,-6,'m'],[420,7,'s'],[640,-5,'m'],[880,6,'m'],[1180,-7,'s'],[1380,5,'m'],[1650,6,'s'],[1900,-6,'m'],[2240,5,'m'],[2440,0,'l']];
 for(const[z,o,s]of K){const S={s:{w:4.5,h:2.2,len:11},m:{w:5.5,h:3,len:14},l:{w:7.5,h:5.2,len:22}}[s];KICK.push({z,x:cx(z)+o,size:s,...S});}}
export function kick(x,z){for(const k of KICK){const dz=z-k.z;if(dz>-k.len&&dz<0){const ax=Math.abs(x-k.x);if(ax<k.w)return k.h*Math.pow((dz+k.len)/k.len,1.6)*sstep(k.w,k.w-.8,ax);}}return 0;}
export const ground=(x,z)=>base(x,z)+kick(x,z);
// rails and boxes: straight segments down the fall line, top height h above the snow at each end
export const RAIL=[];
{const R=[[300,14,'rail',16],[560,-10,'box',14],[760,12,'rail',18],[1100,-14,'box',16],[1290,13,'rail',20],[1560,-12,'rail',16],[1840,13,'box',18],[2160,-13,'rail',20],[2350,-12,'box',14]];
 for(const[z,o,kind,len]of R){const x0=cx(z)+o,z0=z,z1=z+len,x1=cx(z1)+o,h=kind==='box'?.55:.8;const y0=base(x0,z0)+h,y1=base(x1,z1)+h;RAIL.push({x0,z0,x1,z1,y0,y1,kind,len:Math.hypot(x1-x0,z1-z0),w:kind==='box'?.32:.05});}}
// gates (race): skip the stretches with kickers, rails and cliffs
export const GATE=[];
for(let z=140;z<L-60;z+=110){if(KICK.some(k=>Math.abs(k.z-z)<40)||CLIFF.some(c=>z>c.z-120&&z<c.z+20))continue;GATE.push({z,x:cx(z)+(GATE.length%2?12:-12),poles:[]});}
export const CP=[0,330,660,990,1320,1650,1980,2310];
// hidden ice crystals: up gullies, above the big kickers, on cliff tops, on the walls and behind trees
export const CRYS=[];
{const add=(x,z,dy=1.3,hint='')=>CRYS.push({x,z,y:base(x,z)+dy,hint});
 const mid=c=>(c.z0+c.z1)/2;
 add(scX(SC[0],mid(SC[0])),mid(SC[0]),1.3,'glade');add(scX(SC[1],mid(SC[1])+40),mid(SC[1])+40,1.3,'canyon');
 add(KICK[3].x,KICK[3].z+12,6.5,'air');add(KICK[9].x,KICK[9].z+20,11,'big air');add(KICK[7].x,KICK[7].z+11,6,'air');
 add(cx(CLIFF[0].z-8)+26,CLIFF[0].z-8,1.4,'cliff');add(cx(CLIFF[1].z-8)-26,CLIFF[1].z-8,1.4,'cliff');
 add(cx(1240)-58,1240,1.4,'wall');add(cx(2010)+60,2010,1.4,'wall');add(cx(430)-56,430,1.4,'wall');
 const r=RAIL[4];add(r.x1+(r.x1-r.x0)/r.len*3,r.z1+(r.z1-r.z0)/r.len*3,2.2,'rail');
 add(cx(2560)+30,2560,1.3,'lodge');}
// trees (positions for rendering and collisions), deterministic
export const TREES=[];
{reseed(31);const N=2400;for(let i=0;i<N*4&&TREES.length<N;i++){const z=-150+rnd()*(L+460),sg=rnd()<.5?-1:1,u=sg*(34+Math.pow(rnd(),1.6)*300),x=cx(z)+u;
  if(KICK.some(k=>Math.abs(k.z-z)<22&&Math.abs(k.x-x)<10))continue;if(RAIL.some(r=>z>r.z0-6&&z<r.z1+6&&Math.abs(x-r.x0)<5))continue;
  let near=false;for(const c of SC)if(z>c.z0-10&&z<c.z1+10&&Math.abs(x-scX(c,z))<10)near=true;if(near)continue;
  if(CLIFF.some(c=>z>c.z-130&&z<c.z+20&&Math.abs(x-cx(z))<48))continue;if(Math.abs(z-L)<50&&Math.abs(u)<60)continue;
  TREES.push({x,z,y:base(x,z),h:7+rnd()*11*(Math.abs(u)>60?1.3:1),k:rnd()<.5?0:1,r:rnd()});}
 // the glade: pines lining the gully and a few standing in it
 const g=SC[0];for(let z=g.z0+90;z<g.z1-80;z+=7){for(const s of[-1,1]){const x=scX(g,z)+s*(10.5+rnd()*6);TREES.push({x,z,y:base(x,z),h:8+rnd()*6,k:0,r:rnd()});}
  if(rnd()<.14){const x=scX(g,z)+(rnd()-.5)*9;TREES.push({x,z,y:base(x,z),h:7+rnd()*5,k:1,r:rnd()});}}}
// spatial hash of trunks for collisions
const TG=new Map(),tk=(i,j)=>i*4096+j;for(const t of TREES){const k=tk(Math.floor(t.x/8),Math.floor(t.z/8));if(!TG.has(k))TG.set(k,[]);TG.get(k).push(t);}
export function treeHit(x,z,r=.45){const i0=Math.floor(x/8),j0=Math.floor(z/8);for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){const a=TG.get(tk(i,j));if(a)for(const t of a){const dx=x-t.x,dz=z-t.z,rr=r+t.h*.03;if(dx*dx+dz*dz<rr*rr)return t;}}return null;}
// chairlift: from the lodge to the summit along the right-hand wall, towers every ~110 m
export const LIFT={a:{x:cx(L+60)+46,z:L+60},b:{x:cx(-60)+46,z:-60},towers:[]};
{const n=24;for(let i=0;i<=n;i++){const t=i/n,z=lerp(LIFT.a.z,LIFT.b.z,t),x=cx(z)+78;LIFT.towers.push({x,z,y:base(x,z),h:0});}
 // tower heights so the cable clears the snow by 7 m everywhere
 for(const T of LIFT.towers)T.top=T.y+11;for(let it=0;it<3;it++)for(let i=0;i<n;i++){const A=LIFT.towers[i],B=LIFT.towers[i+1];for(let k=1;k<8;k++){const t=k/8,x=lerp(A.x,B.x,t),z=lerp(A.z,B.z,t),y=lerp(A.top,B.top,t)-Math.sin(Math.PI*t)*1.5,g=base(x,z)+7;if(y<g){A.top+=(g-y)*.6;B.top+=(g-y)*.6;}}}
 for(const T of LIFT.towers){T.h=T.top-T.y;const k=tk(Math.floor(T.x/8),Math.floor(T.z/8));if(!TG.has(k))TG.set(k,[]);TG.get(k).push({x:T.x,z:T.z,h:20,tower:true});}}
export function towerHit(x,z){for(const T of LIFT.towers){const dx=x-T.x,dz=z-T.z;if(dx*dx+dz*dz<1)return T;}return null;}

// ---------- career ----------
// mode: race (beat three rivals to the bottom, gates count) or trick (out-score them; combos, grabs and rails)
// tod: gold | dawn | storm ; avalanche: a slide chases the field down the hill
export const EVENTS=[
 {id:'first',name:'FIRST TRACKS',mode:'race',from:0,to:1320,tod:'dawn',limit:120,blurb:'A short race on fresh corduroy. Learn to carve and tuck, and take the gates.'},
 {id:'jam',name:'KICKER JAM',mode:'trick',from:0,to:1320,tod:'gold',limit:120,blurb:'Trick contest on the top half. Chain spins, flips and grabs into combos.'},
 {id:'glade',name:'GLADE SPRINT',mode:'race',from:330,to:1650,tod:'gold',limit:120,blurb:'The pine glade gully cuts the corner. Thread the trees and find it.'},
 {id:'cornice',name:'CORNICE SESSION',mode:'trick',from:660,to:2310,tod:'gold',limit:150,blurb:'Huck the cornice cliffs, grind the rails and keep the combo alive.'},
 {id:'white',name:'WHITEOUT',mode:'race',from:990,to:L,tod:'storm',limit:150,blurb:'A storm rolls in. Fog, falling snow and flat light. Follow the gates.'},
 {id:'slide',name:'AVALANCHE!',mode:'race',from:0,to:1650,tod:'gold',limit:130,avalanche:true,blurb:'The slope lets go behind you. Outrun the slide, and the rivals too.'},
 {id:'slope',name:'SUMMIT SLOPESTYLE',mode:'trick',from:0,to:L,tod:'gold',limit:180,blurb:'The whole mountain as one trick run. Every feature, every combo.'},
 {id:'final',name:'SUMMIT RUSH',mode:'race',from:0,to:L,tod:'gold',limit:180,blurb:'The last run of the day: the full 2.6 km to the lodge against the best.'}];
