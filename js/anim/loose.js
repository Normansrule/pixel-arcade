// Loose, less stiff character motion shared by the 3D rigs (render side only, never part of a lockstep simulation).
// - Spring: damped springs instead of plain exponential smoothing, so limbs overshoot and settle (follow-through), and
//   joints further from the body's centre use softer springs, so the arms and head trail the hips (overlapping action).
// - wobble(): smooth layered sine noise that keeps an idle body alive (breathing, weight shifts, small hand drift).

// Per-joint softness: a multiplier on spring frequency. Lower is looser and lags more.
export const SOFT={hips:1,spine:.9,chest:.8,neck:.7,head:.62,armL:.72,armR:.72,foreL:.6,foreR:.6,handL:.5,handR:.5,
 legL:1,legR:1,kneeL:.95,kneeR:.95,footL:.85,footR:.85};

// One step of a damped spring on value x with velocity v toward target t; w is the natural frequency (rad/s), z the damping
// ratio (1 is critical, below 1 overshoots). Sub-steps keep it stable through frame-time spikes. Returns [x, v].
export function spring(x,v,t,w,z,dt){const n=Math.max(1,Math.ceil(dt*w/.5)),h=Math.min(dt,.1)/n;
 for(let i=0;i<n;i++){v+=((t-x)*w*w-2*z*w*v)*h;x+=v*h;}
 if(x!==x||v!==v){x=t;v=0;}return[x,v];}

// Spring three.js Euler rotations of named joints toward target arrays [x,y,z].
export function springJoints(joints,targets,vel,names,w,z,dt,soft=SOFT){
 for(const n of names){const e=joints[n].rotation,t=targets[n],V=vel[n]||(vel[n]=[0,0,0]),ww=w*(soft[n]??1);
  let r=spring(e.x,V[0],t[0],ww,z,dt);e.x=r[0];V[0]=r[1];r=spring(e.y,V[1],t[1],ww,z,dt);e.y=r[0];V[1]=r[1];r=spring(e.z,V[2],t[2],ww,z,dt);e.z=r[0];V[2]=r[1];}}

// Smooth noise in [-1,1]: three incommensurate sines, phase-shifted by a per-character seed.
export function wobble(t,seed,f=1){return(Math.sin(t*.73*f+seed)*.5+Math.sin(t*1.37*f+seed*2.3)*.3+Math.sin(t*2.11*f+seed*4.1)*.2);}

// Idle "life" layer: breathing (chest rise), a slow weight shift between the feet, and drifting gaze.
export function idleLife(t,seed){const br=Math.sin(t*1.6+seed);return{breath:br,shift:wobble(t*.35,seed),sway:wobble(t*.5,seed+7),look:wobble(t*.25,seed+3),hand:wobble(t*.9,seed+11)};}

// Spring a plain number kept by the caller: V holds the velocities by key. Returns the new value.
export function sTo(V,k,x,t,w,z,dt){const r=spring(x,V[k]||0,t,w,z,dt);V[k]=r[1];return r[0];}

// Back-out ease for falls: overshoots a little, then settles (a body that lands, not a plank that tips).
export function fallEase(x,o=.9){x=Math.min(1,Math.max(0,x));const y=x-1;return 1+(o+1)*y*y*y+o*y*y;}

// Life layer for the tactical shooter rigs (hips, spine, neck, arm IK to a gun group, legs).
// Runs after the base pose each frame: pelvis roll and twist in the walk, a counter-twisting chest, banking into turns,
// idle breathing and weight shifts, a head that looks around and steadies against the bob, and weapon sway that the
// arm IK then follows. g: the gun group to sway (or null); repose(): re-solve the arm IK after the sway moved the gun.
export function opLife(R,dt,st,sp,amp,ph,cr,g,repose){const V=R.V||(R.V={}),t=(R.lt=(R.lt||0)+dt),seed=R.seed??(R.seed=Math.random()*50),L=idleLife(t,seed);
 const S=(k,x,w,z)=>V[k+'_']=sTo(V,k,V[k+'_']??x,x,w,z,dt);
 const still=Math.max(0,1-sp/1.2),run=sp>4.5?1:0;
 // turn rate -> bank and a lagging head
 const y=R.root.rotation.y;let dy=y-(R.py??y);dy=Math.atan2(Math.sin(dy),Math.cos(dy));R.py=y;const tr=Math.max(-4,Math.min(4,dy/Math.max(dt,1e-3)));
 const bank=S('bk',-tr*.035*(.4+Math.min(1,sp/4)),7,.45);
 // pelvis: roll toward the planted leg and twist with the stride; the chest counter-twists (base values are kept and added to)
 R.hips.rotation.z=S('hz',Math.cos(ph)*amp*.07+L.shift*.035*still,12,.5);
 R.hips.rotation.y=S('hy',Math.sin(ph)*amp*.12,12,.5);
 R.hips.position.x+=L.shift*.03*still;
 R.spine.rotation.y=S('sy',R.spine.rotation.y-Math.sin(ph)*amp*.2+L.sway*.04*still,11,.5);
 R.spine.rotation.z+=bank;
 R.spine.rotation.x+=L.breath*.014*still*(1-cr*.5);
 // head: steadies against the bob, looks around when idle, trails turns
 R.neck.rotation.x=S('nx',R.neck.rotation.x-Math.abs(Math.sin(ph))*amp*.05,9,.5);
 R.neck.rotation.y=S('ny',L.look*.32*still-tr*.03,6,.55);
 R.neck.rotation.z=S('nz',L.sway*.05*still-bank*.6,7,.5);
 // weapon sway with follow-through from the stride; the arm IK follows the gun
 if(g){const key=R.cls||R.wid||'';const P=R.gs||(R.gs={x:0,y:0,z:0,k:key});if(P.k!==key){P.x=P.y=P.z=0;P.k=key;}
  const nx=S('gx',L.hand*.012*still+Math.sin(ph)*amp*.02*(1+run),10,.4),ny=S('gy',L.breath*.008*still-Math.abs(Math.cos(ph))*amp*.025-run*.02,12,.4),nz=S('gz',-tr*.004,10,.4);
  g.position.x+=nx-P.x;g.position.y+=ny-P.y;g.position.z+=nz-P.z;P.x=nx;P.y=ny;P.z=nz;if(repose)repose();}}

// Post-spring: an animator has just written its pose straight onto the objects; treat those values as targets and
// replace them with sprung values carried from the last frame. chans: [object, property, axis, key, w, z] (axis '' springs object[property] itself).
export function springAfter(V,chans,dt){for(const[o,p,a,k,w,z]of chans){const b=a?o[p]:o,f=a||p,tgt=b[f],cur=V[k+'_']??tgt;b[f]=V[k+'_']=sTo(V,k,cur,tgt,w,z,dt);}}
