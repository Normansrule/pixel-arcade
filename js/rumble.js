/* Controller rumble for every game (hub canvas games and the 3D worlds).
   Two sources:
   1. Sound-driven: every sound graph that reaches the speakers is also tapped through a low-pass filter into an
      analyser. A sudden thump in the bass (crash, hit, explosion, landing, a win fanfare's drum) becomes a rumble whose
      strength follows the thump. This is how the arcade gets haptics in all 600+ games without touching each one.
   2. Direct: PXRumble.pulse(strong, weak, ms) for games that want a specific feel; the canvas engine's screen shake
      also calls it.
   Output: a connected pad's vibrationActuator (dual-rumble), or the phone's vibrate() when "phone buzz" is on.
   Settings come from pxd_access (js/access.js): rumble 0 (off) | 1 | 1.6 (strong), buzz true/false. */
(function(){
 if(window.PXRumble)return;
 const W=window;
 const cfg=()=>{try{const a=JSON.parse(localStorage.getItem('pxd_access')||'{}');return{k:a.rumble===undefined?1:+a.rumble,buzz:!!a.buzz};}catch(e){return{k:1,buzz:false};}};
 let C=cfg();addEventListener('pxaccess',()=>{C=cfg();});addEventListener('storage',e=>{if(e.key==='pxd_access')C=cfg();});
 const pads=()=>{try{return[...(navigator.getGamepads?navigator.getGamepads():[])].filter(p=>p&&p.connected&&p.vibrationActuator);}catch(e){return[];}};
 let lastT=0,busyTill=0;
 const touch=(()=>{try{return matchMedia('(pointer:coarse)').matches;}catch(e){return false;}})();
 function pulse(strong=.6,weak=.4,ms=120,force){const now=performance.now();if(!C.k&&!force)return false;if(now<busyTill-30&&strong<.85)return false;
  const k=force?1:C.k;strong=Math.min(1,strong*k);weak=Math.min(1,weak*k);ms=Math.max(30,Math.min(600,ms*(k>1.2?1.2:1)));
  let did=false;for(const p of pads()){try{p.vibrationActuator.playEffect(p.vibrationActuator.type==='trigger-rumble'?'trigger-rumble':'dual-rumble',{duration:ms,strongMagnitude:strong,weakMagnitude:weak,startDelay:0});did=true;}catch(e){}}
  if(!did&&C.buzz&&touch&&navigator.vibrate&&strong>.35){try{navigator.vibrate(Math.round(ms*.6));did=true;}catch(e){}}
  if(did){lastT=now;busyTill=now+ms;}return did;}

 /* ---------- sound tap ---------- */
 const taps=new WeakMap(),tapped=new WeakSet(),list=[];
 function tapFor(ctx){let t=taps.get(ctx);if(t)return t;try{const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=140;lp.Q.value=.7;const an=ctx.createAnalyser();an.fftSize=512;lp.connect(an);
  t={ctx,lp,an,buf:new Float32Array(an.fftSize),slow:0,fast:0};taps.set(ctx,t);list.push(t);}catch(e){t=null;}return t;}
 const AN=W.AudioNode&&W.AudioNode.prototype;
 if(AN&&AN.connect){const c0=AN.connect;
  AN.connect=function(dst,...a){const r=c0.call(this,dst,...a);
   try{if(dst&&W.AudioDestinationNode&&dst instanceof W.AudioDestinationNode&&!tapped.has(this)){const t=tapFor(this.context);if(t&&this!==t.lp&&this!==t.an){tapped.add(this);c0.call(this,t.lp);}}}catch(e){}
   return r;};}
 // detector: runs on its own frame clock; quiet unless a pad (or phone buzz) is there to feel it
 const raf=W.requestAnimationFrame.bind(W);let hold=0;
 function tick(){raf(tick);if(!C.k||!list.length)return;if(!pads().length&&!(C.buzz&&touch))return;
  const now=performance.now();
  for(const t of list){if(t.ctx.state!=='running')continue;t.an.getFloatTimeDomainData(t.buf);let s=0;for(let i=0;i<t.buf.length;i++)s+=t.buf[i]*t.buf[i];const rms=Math.sqrt(s/t.buf.length);
   t.fast=rms;const rise=rms-t.slow;t.slow+=(rms-t.slow)*(rms>t.slow?.15:.04);
   if(rms>.07&&rise>.05&&rms>t.slow*2&&now>hold){const st=Math.min(1,rise*5),wk=Math.min(1,rms*2.2);pulse(st,wk,90+st*160);hold=now+110;}}}
 raf(tick);
 W.PXRumble={pulse,get settings(){return{...C};},get pads(){return pads().length;},taps:()=>list.length,peek:()=>list.map(t=>[+t.fast.toFixed(3),+t.slow.toFixed(3),t.ctx.state])};
 // canvas engine: screen shake feeds the rumble too
 const hook=()=>{const A=W.A;if(!A||A._rumbleHooked)return;A._rumbleHooked=true;let prev=0;setInterval(()=>{const s=A.shake||0;if(s>prev+2.5)pulse(Math.min(1,s/10),Math.min(1,s/14),80+s*12);prev=s;},50);};
 if(document.readyState==='complete')hook();else addEventListener('load',hook);
})();
