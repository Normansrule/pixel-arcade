/* PIXEL ARCADE engine · Characters: detailed human figure (A.person) and emoji sprites. */
(function(){
'use strict';
const A=window.A,E=A._e,{W,H,K}=A;


/* ---------- detailed human figure (feet at x,y) ---------- */
const shG=new WeakMap();
const SKIN=['#f1c7a3','#e0a57c','#c68a5e','#9a6440','#6e4428','#f6d2b8'],HAIR=['#2a1a10','#5a3a1e','#1a1a1a','#c89040','#8a2a1a','#e8e0d0'];
/* Round 39 redesign: a stylised, inked figure in the spirit of modern character-driven games. Same footprint and options as
   before (feet at x,y, about 34px tall at s=1; c shirt, pants, id, skin, hair, cap, num, d facing, st walk phase, arm1/arm2
   back/front arm angles from the shoulder at y-21), so every game that calls it keeps its layout and held items. New: six
   hair styles picked from the id (o.hs overrides), coloured irises, brows, ears, a nose and a smile that face the way the
   figure walks, sleeves and hands, a collar and belt, two-tone shoes, soft light from the upper left and a thin ink line. */
const INK='rgba(22,14,28,.82)',EYE=['#4a2e1a','#2a6aa8','#3a7a44','#6a4a24','#2a2a3a','#7a5a2a'];
const lift=(c,k)=>E.lift(c,k);
A.person=(x,y,o)=>{o=o||{};const s=o.s||1,c=A.c,sh=o.c||'#2fe8d0',pants=o.pants||'#2a2a3a',seed=(o.id!==undefined?Math.abs(o.id|0):(parseInt(String(sh).slice(1,7),16)||7))%6,skin=o.skin||SKIN[seed],hair=o.hair||HAIR[(seed*5+1)%6],st=o.st||0,d=o.d||1,sw=Math.sin(st)*4,hs0=o.hs!==undefined?o.hs:(seed*7+(o.id|0))%6,hs=o.cap&&(hs0===2||hs0===4||hs0===5)?0:hs0;
 const ink=(lw)=>{c.lineWidth=(lw||.55);c.strokeStyle=INK;c.stroke();};
 c.save();c.translate(x,y);c.scale(s,s);
 if(A.hd&&A.gfx!=='off'&&c.createRadialGradient){let sg=shG.get(c);if(!sg){sg=c.createRadialGradient(0,0,0,0,0,10);sg.addColorStop(0,'rgba(0,0,0,.46)');sg.addColorStop(.55,'rgba(0,0,0,.24)');sg.addColorStop(1,'rgba(0,0,0,0)');shG.set(c,sg);}c.save();c.scale(1,.3);c.fillStyle=sg;c.beginPath();c.arc(0,0,10,0,6.283);c.fill();c.restore();}else{c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(0,0,8,2.2,0,0,6.283);c.fill();}
 const bob=Math.abs(Math.cos(st))*.6*(o.st?1:0);c.translate(0,-bob);
 const pL=lift(pants,1.18),pD=lift(pants,.72),shL=lift(sh,1.22),shD=lift(sh,.7),skD=lift(skin,.82);
 // legs: tapered trousers with a crease, two-tone shoes pointing the way the figure faces
 const leg=(lx,a,back,kn)=>{c.save();c.translate(lx,-12.5);c.rotate(a);c.beginPath();c.moveTo(-2.3,0);c.lineTo(2.3,0);c.lineTo(2.1,6);c.lineTo(-2.1,6);c.closePath();c.fillStyle=back?pD:pants;c.fill();ink();
  if(!back){c.fillStyle=pL;c.fillRect(-1.9,.5,1.1,5.2);}
  // knee: the shin swings back from here, so a stepping foot lifts and trails instead of the whole leg moving as a plank
  c.translate(0,5.4);c.rotate(kn||0);c.translate(0,-5.4);c.beginPath();c.moveTo(-2.1,5);c.lineTo(2.1,5);c.lineTo(1.9,10.6);c.lineTo(-1.9,10.6);c.closePath();c.fillStyle=back?pD:pants;c.fill();ink();
  if(!back){c.fillStyle=pL;c.fillRect(-1.9,5.6,1.1,4.5);}c.fillStyle='rgba(0,0,0,.25)';c.fillRect(-1.9,9.4,3.8,1.2);
  c.beginPath();c.moveTo(-2.3,10.4);c.lineTo(1.6,10.4);c.quadraticCurveTo(2.2*1+1.8,10.6,4,12.2);c.lineTo(-2.4,12.6);c.closePath();c.fillStyle=back?'#1e1a20':'#2a2228';c.fill();ink(.5);c.fillStyle='#e8e2d8';c.fillRect(-2.3,12,6.1,.7);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(1,10.9,1.6,.6);c.restore();};
 const mv=o.st?1:0,ph=A.t*.05+seed*1.7,cs=Math.cos(st);
 c.save();c.scale(d,1);leg(-1.9,sw*.09,true,mv*(.08+Math.max(0,-cs)*.75));leg(1.9,-sw*.09,false,mv*(.08+Math.max(0,cs)*.75));c.restore();
 // upper body pivots at the hips: a forward lean and sway while walking, breathing and a slow weight shift while standing
 const free=o.arm1===undefined&&o.arm2===undefined,lean=mv?d*(.07+Math.sin(st*2)*.015):Math.sin(ph*.45)*(free?.03:.012),br=mv?0:Math.sin(ph*1.4)*.35;
 c.save();c.translate(0,-12.5+br);c.rotate(lean);c.translate(0,12.5);
 // arms: a sleeve, a forearm and a round hand; arm angles are unchanged so held items still line up
 const arm=(ax,a,back,el)=>{c.save();c.translate(ax,-21);c.rotate(a);c.beginPath();c.moveTo(-1.9,-.6);c.lineTo(1.9,-.6);c.lineTo(1.7,5.4);c.lineTo(-1.7,5.4);c.closePath();c.fillStyle=back?shD:sh;c.fill();ink();
  if(el){c.translate(0,5.2);c.rotate(-el*d);c.translate(0,-5.2);}
  c.beginPath();c.moveTo(-1.4,5.2);c.lineTo(1.4,5.2);c.lineTo(1.2,8.8);c.lineTo(-1.2,8.8);c.closePath();c.fillStyle=back?skD:skin;c.fill();ink(.45);c.beginPath();c.arc(0,9.6,1.65,0,6.283);c.fillStyle=back?skD:skin;c.fill();ink(.45);c.restore();};
 // free arms swing with a bent elbow that bends more on the forward swing, and drift a little while standing
 const ia=mv?0:Math.sin(ph*.8)*.06,a1=o.arm1!==undefined?o.arm1:-sw*.09+ia,a2=o.arm2!==undefined?o.arm2:sw*.09-ia*.7,elb=a=>.18+Math.max(0,-a*d)*1.1;
 arm(-5,a1,true,o.arm1===undefined?elb(a1):0);
 // torso: shoulders, tapered waist, lit from the upper left, collar and belt
 c.beginPath();c.moveTo(-5.4,-21.6);c.quadraticCurveTo(-5.6,-23.4,-3.6,-23.6);c.lineTo(3.6,-23.6);c.quadraticCurveTo(5.6,-23.4,5.4,-21.6);c.lineTo(4.4,-12.2);c.lineTo(-4.4,-12.2);c.closePath();
 let gr=c.createLinearGradient?c.createLinearGradient(-5,-24,5,-12):null;if(gr&&gr.addColorStop){gr.addColorStop(0,shL);gr.addColorStop(.55,sh);gr.addColorStop(1,shD);c.fillStyle=gr;}else c.fillStyle=sh;c.fill();ink();
 c.fillStyle='rgba(0,0,0,.16)';c.beginPath();c.moveTo(4.9,-21.8);c.lineTo(4.4,-12.4);c.lineTo(2.4,-12.4);c.lineTo(3.2,-21.8);c.closePath();c.fill();
 c.fillStyle=lift(sh,1.45);c.beginPath();c.moveTo(-2.4,-23.6);c.lineTo(0,-21.4);c.lineTo(2.4,-23.6);c.closePath();c.fill();c.fillStyle=skin;c.beginPath();c.moveTo(-1.5,-23.6);c.lineTo(0,-22.2);c.lineTo(1.5,-23.6);c.closePath();c.fill();
 c.fillStyle='#2a2028';c.fillRect(-4.5,-13.9,9,1.7);c.fillStyle='#d8b450';c.fillRect(d>0?.2:-1.8,-13.8,1.6,1.5);
 if(o.num!==undefined){c.fillStyle='rgba(255,255,255,.9)';c.font='bold 5px monospace';c.textAlign='center';c.fillText(o.num,0,-15.8);}
 arm(5,a2,false,o.arm2===undefined?elb(a2):0);
 // neck and head
 c.fillStyle=skD;c.fillRect(-1.4,-25.4,2.8,2.4);
 // the head lags the bob a touch and tilts as it looks about
 const ht=mv?Math.sin(st*2+.8)*.045:Math.sin(ph*.33+seed)*.07;c.save();c.translate(0,-24.5+(mv?Math.cos(st*2+.6)*.3:0));c.rotate(ht);c.translate(0,24.5);
 const hy=-29;
 if(hs===3){c.beginPath();c.moveTo(-4.8,hy-1);c.quadraticCurveTo(-6.2,hy+5,-4.4*1,hy+7.4);c.lineTo(4.4,hy+7.4);c.quadraticCurveTo(6.2,hy+5,4.8,hy-1);c.closePath();c.fillStyle=lift(hair,.8);c.fill();ink();}
 c.beginPath();c.ellipse(0,hy,4.5,4.8,0,0,6.283);gr=c.createRadialGradient?c.createRadialGradient(-1.6,hy-1.6,.4,0,hy,5.4):null;if(gr&&gr.addColorStop){gr.addColorStop(0,lift(skin,1.12));gr.addColorStop(.7,skin);gr.addColorStop(1,skD);c.fillStyle=gr;}else c.fillStyle=skin;c.fill();ink(.6);
 // ear on the far side of the face direction
 c.beginPath();c.ellipse(-d*4.3,hy+.6,1.1,1.5,0,0,6.283);c.fillStyle=skin;c.fill();ink(.45);c.fillStyle=skD;c.fillRect(-d*4.3-.3,hy+.1,.6,1);
 // hair: crop, side part, spikes, long, bun, curls
 c.fillStyle=hair;c.beginPath();
 if(hs===2){c.moveTo(-4.8,hy+.2);for(let i=0;i<6;i++){const a0=Math.PI*(1.0+i*.2);c.lineTo(Math.cos(a0)*6.6,hy-.8+Math.sin(a0)*6.6);c.lineTo(Math.cos(a0+.32)*4.4,hy-.8+Math.sin(a0+.32)*4.4);}c.lineTo(4.8,hy-.2);c.closePath();}
 else if(hs===5){c.closePath();for(let i=0;i<8;i++){const a0=Math.PI*(.95+i*.155);c.moveTo(Math.cos(a0)*4.6+1.9,hy-.6+Math.sin(a0)*4.6);c.arc(Math.cos(a0)*4.6,hy-.6+Math.sin(a0)*4.6,1.9,0,6.283);}}
 else{c.arc(0,hy-.4,4.9,Math.PI*1.0,Math.PI*2.0);if(hs===1){c.quadraticCurveTo(d*2,hy-2.6,-d*1.6,hy-3.4);c.quadraticCurveTo(-d*3.6,hy-1.6,-4.9,hy+1.8);}else{c.quadraticCurveTo(3,hy-2.2,0,hy-3);c.quadraticCurveTo(-3,hy-2.2,-4.9,hy+1.4);}c.closePath();}
 c.fill();ink(.6);
 if(hs===3||hs===0&&seed%2){c.beginPath();c.moveTo(-d*4.9,hy-.6);c.lineTo(-d*4.6,hy+3.2+(hs===3?2:0));c.lineTo(-d*3.6,hy+1);c.closePath();c.fill();}
 if(hs===4){c.beginPath();c.arc(-d*1.4,hy-5.6,2.2,0,6.283);c.fill();ink(.5);}
 c.fillStyle='rgba(255,255,255,.28)';c.beginPath();c.ellipse(-1.4,hy-3.7,1.9,.6,-.25,0,6.283);c.fill();
 if(o.cap){c.fillStyle=o.cap;c.beginPath();c.arc(0,hy-.8,4.9,Math.PI,0);c.closePath();c.fill();ink(.55);c.fillStyle=lift(o.cap,.75);c.beginPath();c.moveTo(d*1,hy-1.2);c.lineTo(d*7.4,hy-.9);c.lineTo(d*7,hy+.1);c.lineTo(d*1,hy);c.closePath();c.fill();ink(.45);c.fillStyle='rgba(255,255,255,.25)';c.fillRect(-2.6,hy-4.6,2.4,.7);}
 // face, turned a little toward d
 const fx=d*1.1,bl=((A.t+seed*47+(o.id|0)*13)%190)<5;
 c.strokeStyle=lift(hair,.7);c.lineWidth=.55;c.beginPath();c.moveTo(fx-2.6,hy-1.6);c.lineTo(fx-1,hy-1.9);c.moveTo(fx+1,hy-1.9);c.lineTo(fx+2.6,hy-1.6);c.stroke();
 for(const ex of[fx-1.7,fx+1.7]){if(bl){c.fillStyle=INK;c.fillRect(ex-.9,hy+.1,1.8,.55);continue;}c.fillStyle='#fbf8f4';c.beginPath();c.ellipse(ex,hy+.2,.95,1.2,0,0,6.283);c.fill();c.fillStyle=EYE[seed];c.beginPath();c.arc(ex+d*.25,hy+.35,.72,0,6.283);c.fill();c.fillStyle='#120c14';c.beginPath();c.arc(ex+d*.3,hy+.4,.36,0,6.283);c.fill();c.fillStyle='#fff';c.fillRect(ex+d*.05-.1,hy-.2,.45,.45);}
 c.fillStyle=skD;c.beginPath();c.moveTo(fx+d*.4,hy+.8);c.lineTo(fx+d*1.1,hy+2.1);c.lineTo(fx,hy+2.2);c.closePath();c.fill();
 c.fillStyle='rgba(230,110,110,.28)';c.beginPath();c.ellipse(fx-2.6,hy+2.3,.9,.5,0,0,6.283);c.ellipse(fx+2.6,hy+2.3,.9,.5,0,0,6.283);c.fill();
 c.strokeStyle='rgba(110,40,40,.85)';c.lineWidth=.5;c.beginPath();c.arc(fx+d*.2,hy+2.4,1.15,.35,Math.PI-.35);c.stroke();
 c.restore();c.restore();c.restore();};

A.emoji=(ch,x,y,size)=>{const c=A.c;if(!c.fillText)return;c.save();c.font=size+'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffffff';c.fillText(ch,x,y);c.restore();};
})();
