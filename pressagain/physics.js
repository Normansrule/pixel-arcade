// PRESS AGAIN - movement and tile collision. Pure JavaScript (no three.js), so the solvability test can run it in Node.
// Units are tiles; the screen is a 20 x 11 grid, row 0 at the top. World y points up: row r covers y from 10-r to 11-r.
// Feel comes from the design table: run speed, time to top speed, stopping time, full and tap jump heights, time to apex,
// fall gravity, coyote time and jump buffer. Gravity = 2h / t^2, jump speed = 2h / t. Releasing jump early switches to a
// heavier "cut" gravity so a tap tops out at the tap height. Ice tiles use their own acceleration and stopping time.
export const COLS=20,ROWS=11,PW=.68,PH=1.42;
const NUDGE=.3; // how much of a ceiling corner the head may slide round

export const FEEL={
 base:{run:6,acc:.1,stop:.08,jh:3,apex:.33,tap:1.25,fall:1.8,coyote:.1,buffer:.1},
 ice:{run:7,acc:.5,stop:.8},
 moon:{run:4,acc:.3,stop:.4,jh:5,apex:.8,tap:2,fall:1.2,coyote:.15,buffer:.15},
};
export function feel(over){const f=Object.assign({},FEEL.base,over||{});f.g=2*f.jh/(f.apex*f.apex);f.v0=2*f.jh/f.apex;f.gcut=f.g*f.jh/f.tap;return f;}

// tile kinds
export const SOLID=new Set(['#','I','C','^','T','W']),ONEWAY=new Set(['=']),DEADLY=new Set(['~','v']),CLIMB=new Set(['|']);

export class Grid{
 constructor(rows){this.rows=rows.map(r=>r.padEnd(COLS,'.').slice(0,COLS));this.broken=new Set();this.marks={};
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const ch=this.rows[r][c];if(!(ch in this.marks))this.marks[ch]=[];this.marks[ch].push([c,r]);}}
 ch(c,r){if(c<0||c>=COLS)return'#';if(r<0)return'.';if(r>=ROWS)return'.';const k=c+','+r;if(this.broken.has(k))return'.';const ch=this.rows[r][c];return'.=#I C^TW~v|'.includes(ch)?ch:'.';}
 // world helpers
 static row(y){return Math.ceil(11-y-1e-9)-1;} // row whose cell contains height y (y in [10-r,11-r))
 solidAt(c,r){return SOLID.has(this.ch(c,r));}
 onewayAt(c,r){const k=this.ch(c,r);return ONEWAY.has(k)||(CLIMB.has(k)&&!CLIMB.has(this.ch(c,r-1)));} // a ladder's top rung is a one-way step
 ladderTop(c,r){while(r>0&&CLIMB.has(this.ch(c,r-1)))r--;return 11-r;}
 friction(c,r){return(this.ch(c,r)==='I'||this.ch(c,r)==='C')?'ice':null;}
 reset(){this.broken.clear();}
}

// A moving solid (mammoth back, deck, lift): {x0,y0,x1,y1,dx,dy} where dx,dy is how far it moved this step.
export class Body{
 constructor(x,y,f){this.x=x;this.y=y;this.vx=0;this.vy=0;this.f=f;this.ground=false;this.gnd=null;this.coy=0;this.buf=0;this.cut=false;this.face=1;
  this.climb=false;this.rope=null;this.dead=null;this.surface=null;this.landT=0;this.airT=0;}
 box(){return{x0:this.x-PW/2,x1:this.x+PW/2,y0:this.y,y1:this.y+PH};}
}

/** One fixed step. inp: {l,r,u,d,jump (held),jumpHit (pressed this step),act,actHit}. mov: moving solids. Returns events. */
export function step(b,inp,dt,G,mov=[],o={}){
 const f=b.f,ev=[];
 // ride a moving solid: carry by its displacement first
 if(b.ground&&b.gnd&&b.gnd.dx!==undefined){b.x+=b.gnd.dx;b.y+=b.gnd.dy;}
 const dir=(inp.r?1:0)-(inp.l?1:0);if(dir)b.face=dir;
 // surface feel
 let run=f.run,acc=f.acc,stop=f.stop;
 if(b.ground&&b.surface==='ice'&&!o.noIce){run=FEEL.ice.run;acc=FEEL.ice.acc;stop=FEEL.ice.stop;}
 if(!b.ground&&b.iceMomentum){acc=Math.max(acc,.35);stop=Math.max(stop,.6);}
 // climbing: up (or action) grabs a ladder or rigging; the top rung is a step you can stand on
 const cx=Math.floor(b.x),lad=y=>CLIMB.has(G.ch(cx,Grid.row(y)));
 if(!b.climb&&!b.rope&&((inp.u&&(lad(b.y+.5)||lad(b.y+.05)))||(inp.d&&b.ground&&lad(b.y-.2)))){b.climb=true;b.vx=0;b.vy=0;b.ground=false;ev.push('grab');}
 if(b.climb){
  b.vy=(inp.u?4:0)-(inp.d?4:0);b.vx=0;b.x+=(cx+.5-b.x)*Math.min(1,dt*14);
  if(inp.jumpHit){b.climb=false;b.vy=f.v0*.8;b.vx=dir*f.run;b.cut=false;ev.push('jump');}
  else{const r=Grid.row(b.y+.05),top=lad(b.y+.05)||lad(b.y-.05)?G.ladderTop(cx,lad(b.y+.05)?r:Grid.row(b.y-.05)):null;
   b.y+=b.vy*dt;
   if(top!==null&&b.y>=top){b.y=top;b.climb=false;b.ground=true;b.vy=0;b.surface=null;b.gnd=null;ev.push('land');}
   else if(b.vy<0&&G.solidAt(cx,Grid.row(b.y-.01))&&!lad(b.y-.01)){b.y=11-Grid.row(b.y-.01);b.climb=false;b.ground=true;b.vy=0;}
   else if(!lad(b.y+.05)&&!lad(b.y+.5)&&!lad(b.y-.05)){b.climb=false;}
   if(b.climb){if(dir&&!inp.u&&!inp.d){b.climb=false;b.vx=dir*2;}else{b.airT=0;return ev;}}}}
 // rope swinging is driven by the actor that owns the rope (o.rope)
 if(b.rope){return ev;}
 // horizontal
 const target=dir*run;
 if(dir){const a=run/acc;if(Math.sign(b.vx)&&Math.sign(b.vx)!==dir){const d=run/stop;b.vx+=dir*Math.max(a,d)*dt;}else b.vx+=Math.sign(target-b.vx)*Math.min(Math.abs(target-b.vx),a*dt);}
 else{const d=run/stop;b.vx-=Math.sign(b.vx)*Math.min(Math.abs(b.vx),d*dt);}
 if(Math.abs(b.vx)>run&&b.ground)b.vx-=Math.sign(b.vx)*Math.min(Math.abs(b.vx)-run,run/stop*dt);
 // jump: buffer and coyote time
 if(inp.jumpHit)b.buf=f.buffer+dt;else b.buf=Math.max(0,b.buf-dt);
 if(b.ground)b.coy=f.coyote;else b.coy=Math.max(0,b.coy-dt);
 if(b.buf>0&&b.coy>0){b.vy=f.v0;b.ground=false;b.coy=0;b.buf=0;b.cut=false;b.iceMomentum=b.surface==='ice';ev.push('jump');
  if(b.gnd&&b.gnd.dx!==undefined){b.vx+=b.gnd.dx/dt*.5;}}
 if(!inp.jump&&b.vy>0)b.cut=true;
 // gravity
 const g=b.vy>0?(b.cut?f.gcut:f.g):f.g*f.fall;
 b.vy-=g*dt;if(b.vy<-f.v0*1.6)b.vy=-f.v0*1.6;
 // move x then y with tile + moving-solid collision
 const wasGround=b.ground;b.ground=false;const oldY=b.y;
 moveX(b,b.vx*dt,G,mov);
 moveY(b,b.vy*dt,G,mov,oldY,inp,ev);
 if(b.ground&&!wasGround){ev.push('land');b.iceMomentum=false;}
 if(!b.ground)b.airT+=dt;else b.airT=0;
 // deadly tiles
 const bx=b.box();for(let c=Math.floor(bx.x0+.05);c<=Math.floor(bx.x1-.05);c++)for(let r=Grid.row(bx.y1-.05);r<=Grid.row(bx.y0+.15);r++)if(DEADLY.has(G.ch(c,r))){b.dead=G.ch(c,r)==='~'?'water':'pit';}
 if(b.y<-2)b.dead='pit';
 return ev;
}

function overlapsTiles(G,x0,y0,x1,y1){for(let c=Math.floor(x0);c<=Math.floor(x1-1e-6);c++)for(let r=Grid.row(y1-1e-6);r<=Grid.row(y0);r++)if(G.solidAt(c,r))return true;return false;}
function moveX(b,dx,G,mov){
 if(!dx)return;b.x+=dx;const bx=b.box();
 if(overlapsTiles(G,bx.x0,bx.y0+1e-4,bx.x1,bx.y1)){
  if(dx>0){b.x=Math.floor(bx.x1)-PW/2-1e-4;}else{b.x=Math.floor(bx.x0)+1+PW/2+1e-4;}
  // tiny step-up for rounded corners: let a 0.12 lip not stop the player
  b.vx=0;}
 for(const m of mov){if(m.passive)continue;const a=b.box();if(a.x1>m.x0&&a.x0<m.x1&&a.y1>m.y0+.02&&a.y0<m.y1-.12){if(b.x<(m.x0+m.x1)/2)b.x=m.x0-PW/2-1e-4;else b.x=m.x1+PW/2+1e-4;b.vx=m.dx?m.dx/(1/60):0;}}
 if(b.x<PW/2)b.x=PW/2,b.vx=0;if(b.x>COLS-PW/2)b.x=COLS-PW/2,b.vx=0;
}
function moveY(b,dy,G,mov,oldY,inp,ev){
 b.y+=dy;const bx=b.box();
 if(dy<0){// landing on solids or one-ways
  let land=null;
  for(let c=Math.floor(bx.x0+1e-4);c<=Math.floor(bx.x1-1e-4);c++){const r=Grid.row(bx.y0);
   const t=11-r;if(G.solidAt(c,r)){land=Math.max(land??-1e9,t);}
   else if(G.onewayAt(c,r)&&oldY>=t-1e-3&&!(inp.d&&inp.jump)){land=Math.max(land??-1e9,t);}}
  if(land!==null&&b.y<land){b.y=land;b.vy=0;b.ground=true;b.gnd=null;
   const cs=[Math.floor(b.x)];b.surface=null;for(const c of cs){const r=Grid.row(land-.5);b.surface=G.friction(c,r);b.under=[c,r];}}
  for(const m of mov){if(bx.x1>m.x0+.05&&bx.x0<m.x1-.05&&oldY>=m.y1-.05-(m.dy>0?m.dy:0)&&b.y<m.y1){b.y=m.y1;b.vy=0;b.ground=true;b.gnd=m;b.surface=m.ice?'ice':null;b.under=null;}}
 }else if(dy>0){
  // corner correction: a head that clips the corner of a block by less than a third of a tile slides round it instead of stopping the jump
  {const r=Grid.row(bx.y1),c0=Math.floor(bx.x0+1e-4),c1=Math.floor(bx.x1-1e-4),L=G.solidAt(c0,r),Rr=G.solidAt(c1,r);let mid=false;for(let c=c0+1;c<c1;c++)if(G.solidAt(c,r))mid=true;
   if(L||Rr||mid){let nx=null;if(!mid&&L&&!Rr&&c0+1-bx.x0<=NUDGE)nx=b.x+(c0+1-bx.x0)+2e-3;else if(!mid&&Rr&&!L&&bx.x1-c1<=NUDGE)nx=b.x-(bx.x1-c1)-2e-3;
    if(nx!==null&&nx>PW/2&&nx<COLS-PW/2&&!overlapsTiles(G,nx-PW/2,b.y,nx+PW/2,b.y+PH)){b.x=nx;}
    else{b.y=(10-r)-PH-1e-4;b.vy=Math.min(0,b.vy);ev.push('bonk');}}}
  for(const m of mov){if(m.passive)continue;const a=b.box();if(a.x1>m.x0&&a.x0<m.x1&&a.y1>m.y0&&a.y0<m.y0){b.y=m.y0-PH;b.vy=Math.min(0,b.vy);}}
 }
 // still standing? (walked off an edge)
 if(!b.ground&&dy<=0){const y=b.y;for(let c=Math.floor(bx.x0+1e-4);c<=Math.floor(bx.x1-1e-4);c++){const r=Grid.row(y-.01);if(Math.abs(y-(11-r))<1e-3&&(G.solidAt(c,r)||G.onewayAt(c,r))){b.ground=true;b.vy=0;b.surface=G.friction(Math.floor(b.x),r)||b.surface;b.under=[c,r];}}}
}

/** Cells the body's feet rest on (for cracking ice and roofs). */
export function feetCells(b){if(!b.ground||b.gnd)return[];const out=[],r=Grid.row(b.y-.5);const x0=b.x-PW/2,x1=b.x+PW/2;for(let c=Math.floor(x0+1e-4);c<=Math.floor(x1-1e-4);c++)out.push([c,r]);return out;}
export const overlap=(a,b)=>a.x0<b.x1&&a.x1>b.x0&&a.y0<b.y1&&a.y1>b.y0;
