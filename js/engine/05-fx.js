/* PIXEL ARCADE engine · Effects: particles, screen shake, confetti, score pops.
   A.burst(x,y,col,n,sp) throws n particles; a third of them are sparks (drawn as glowing streaks on HIGH graphics) and
   a big enough burst also leaves a shockwave ring and a flash. The random numbers a burst draws never depend on the
   graphics setting, so online lockstep games stay in step between two machines with different settings. */
(function(){
'use strict';
const A=window.A,E=A._e,{W,H,K}=A;
/* ---------- effects: particles, shake, confetti ---------- */
A.fx=[];A.shake=0;const lastB={x:W/2,y:54,t:-99};E.lastB=lastB;let ringT=-99;
A.burst=(x,y,col,n,sp)=>{if(A.silent)return;lastB.x=x;lastB.y=y;lastB.t=A.t;n=n||12;sp=sp||2;col=col||K.y;
 for(let i=0;i<n;i++){const a=A.rnd(6.283),v=sp*(0.4+A.rnd(1)),sk=i%3===0;A.fx.push({x,y,vx:Math.cos(a)*v*(sk?1.35:1),vy:Math.sin(a)*v-(sk?.4:1),t:20+A.ri(20),c:col,g:sk?.035:.08,dr:sk?.93:.985,sk,w:i%5===0?3:2});}
 // one shockwave per burst of ten or more, at most every few frames (exhaust trails burst every frame)
 if(n>=10&&A.t-ringT>=4){ringT=A.t;A.fx.push({x,y,vx:0,vy:0,g:0,t:14,m:14,ring:1,r:5+sp*5,c:col});}
 if(A.fx.length>1400)A.fx.splice(0,A.fx.length-1400);};
A.confetti=()=>{for(let i=0;i<70;i++)A.fx.push({x:A.rnd(W),y:-10-A.rnd(40),vx:A.rnd(2)-1,vy:1+A.rnd(2),t:80+A.ri(60),c:[K.y,K.p,K.c,K.g,K.o,'#ff4d00'][i%6],g:.02,w:3+A.ri(3),cf:1,ph:i*1.7});};
A.fxStep=()=>{for(const p of A.fx){p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;if(p.dr){p.vx*=p.dr;p.vy*=p.dr;}p.t--;}A.fx=A.fx.filter(p=>p.t>0);if(A.shake>0)A.shake--;};
const glowC=new Map();function glowSpr(col){let s=glowC.get(col);if(s!==undefined)return s;if(glowC.size>80)glowC.clear();s=null;try{s=document.createElement('canvas');s.width=s.height=32;const x=s.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,col);gr.addColorStop(.25,col);gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,32,32);}catch(e){s=null;}glowC.set(col,s);return s;}
E.glowSpr=glowSpr;
function popDraw(p){const c=A.c;if(!A.hd||!c.fillText){c.globalAlpha=Math.min(1,p.t/20);A.text(p.txt,p.x,p.y,p.c,2,'c');c.globalAlpha=1;return;}
 if(p.t0===undefined)p.t0=p.t;const age=p.t0-p.t,k=age<7?.55+.6*Math.sin(age/7*2.2):1,z=p.pop?11:10,s=String(p.txt).toUpperCase();
 c.save();c.globalAlpha=Math.min(1,p.t/14);c.font=z+"px 'PA Display',Anton,Impact,'Arial Narrow',sans-serif";const hw=c.measureText(s).width/2+2;c.translate(A.clamp(p.x,hw,W-hw),p.y+5);c.scale(k,k);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=2.6;c.strokeStyle='rgba(0,0,0,.75)';c.strokeText(s,0,0);c.fillStyle=p.c;c.fillText(s,0,0);c.restore();}
function ringDraw(p,hi){const c=A.c,f=p.t/p.m,k=1-f*f;c.globalAlpha=f*.9;c.strokeStyle=p.c;c.lineWidth=.4+1.8*f;c.beginPath();c.arc(p.x,p.y,Math.max(.5,p.r*k+1),0,6.2832);c.stroke();
 if(hi&&f>.55){const s=glowSpr('#ffffff');if(s){const r=(f-.55)*22;c.globalAlpha=(f-.55)*1.6;c.drawImage(s,p.x-r,p.y-r,r*2,r*2);}}}
A.fxDraw=()=>{const c=A.c,lo=A.hd&&A.gfx!=='off',hi=lo&&A.gfx==='high'&&c.drawImage;
 if(!lo){for(const p of A.fx){if(p.txt){popDraw(p);continue;}if(p.ring)continue;c.fillStyle=p.c;c.fillRect(p.x|0,p.y|0,p.w||2,p.w||2);}return;}
 const sm=c.imageSmoothingEnabled;
 if(hi){c.imageSmoothingEnabled=true;c.globalCompositeOperation='lighter';for(const p of A.fx){if(p.txt||p.cf||p.ring||typeof p.c!=='string')continue;const s=glowSpr(p.c);if(!s)continue;const a=Math.min(1,p.t/18),r=(p.w||2)*(p.sk?2:2.6)+2;c.globalAlpha=a*(p.sk?.35:.45);c.drawImage(s,p.x+1-r,p.y+1-r,r*2,r*2);}
  // sparks: short bright streaks along their velocity
  c.lineCap='round';for(const p of A.fx){if(!p.sk||typeof p.c!=='string')continue;const a=Math.min(1,p.t/14);c.globalAlpha=a;c.strokeStyle=p.c;c.lineWidth=1.1;c.beginPath();c.moveTo(p.x+1,p.y+1);c.lineTo(p.x+1-p.vx*2.6,p.y+1-p.vy*2.6);c.stroke();c.globalAlpha=a*.8;c.strokeStyle='#ffffff';c.lineWidth=.5;c.beginPath();c.moveTo(p.x+1,p.y+1);c.lineTo(p.x+1-p.vx*1.1,p.y+1-p.vy*1.1);c.stroke();}c.lineCap='butt';
  for(const p of A.fx)if(p.ring)ringDraw(p,true);
  c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=sm;}
 else for(const p of A.fx)if(p.ring)ringDraw(p,false);
 for(const p of A.fx){if(p.txt||p.ring||(hi&&p.sk))continue;const a=Math.min(1,p.t/12);c.globalAlpha=a;c.fillStyle=p.c;if(p.cf){const w=p.w,f=Math.cos(p.t*.22+p.ph),fw=w*Math.abs(f)+.5;if(f<0)c.globalAlpha=a*.7;c.fillRect(p.x+w/2-fw/2,p.y,fw,w*.62);continue;}const w=(p.w||2)*(.55+.45*a);c.fillRect(p.x+(p.w||2)/2-w/2,p.y+(p.w||2)/2-w/2,w,w);}
 c.globalAlpha=1;for(const p of A.fx)if(p.txt)popDraw(p);};
})();
