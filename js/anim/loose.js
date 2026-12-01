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
