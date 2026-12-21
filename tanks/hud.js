// IRONCLAD — HUD: scoreboard + objectives, vitals, ammo selector, module damage panel, reload, gun marker coloured by the
// chance to penetrate, a gunner's sight (stadia, range ladder, rangefinder), nameplates, damage numbers, hit results,
// minimap, death screen and the tab board.
import * as THREE from '../vendor/three.module.min.js';
import {fmt,cl} from './util.js';
import {TEAMC,SHELLS,MODS,G as GRAV} from './tanks.js';
import {B,minimapLayer} from './maps.js';
const $=id=>document.getElementById(id);
const V=new THREE.Vector3();
const SUPN={ammo:'AMMO',med:'REPAIR',bandage:'KIT'},SUPC={ammo:'#ffc640',med:'#52ff9a',bandage:'#ff8a6a'};
export class HUD{
 constructor(G){this.G=G;this.c={};this.banT=0;this.msgT=0;this.hitT=0;this.deadOn=false;this.miniT=0;this.firedT=0;this.goT=0;
  this.plates=[];for(let i=0;i<30;i++){const d=document.createElement('div');d.innerHTML='<span></span><i><b></b></i>';d.style.display='none';$('plates').appendChild(d);this.plates.push({d,s:d.firstChild,i:d.querySelector('i'),b:d.querySelector('b'),last:''});}
  this.nums=[];for(let i=0;i<16;i++){const s=document.createElement('span');s.style.display='none';$('nums').appendChild(s);this.nums.push({s,t:0,p:new THREE.Vector3()});}
  this.dirs=[];for(let i=0;i<6;i++){const e=document.createElement('i');$('dmgdir').appendChild(e);this.dirs.push({e,t:0,p:new THREE.Vector3()});}
  this.mini=$('mini').getContext('2d');this.miniBase=null;this.sc=$('sight');this.sx=this.sc.getContext('2d');this.zoomOn=false;}
 show(on){$('hud').hidden=!on;if(!on){$('vig').style.opacity=0;}}
 reset(){$('feed').innerHTML='';this.banT=0;$('banner').classList.remove('on');this.msgT=0;$('msg').classList.remove('on');this.dead(false);this.zoom(false,1);this.hitT=0;$('hitinfo').classList.remove('on');for(const n of this.nums){n.t=0;n.s.style.display='none';}for(const d of this.dirs){d.t=0;d.e.style.opacity=0;}this.miniBase=null;this.c={};}
 set(id,v){if(this.c[id]!==v){this.c[id]=v;$(id).textContent=v;}}
 html(id,v){if(this.c['h'+id]!==v){this.c['h'+id]=v;$(id).innerHTML=v;}}
 banner(t,s,col,dur=2.2){$('bt').textContent=t;$('bt').style.color=col||'#fff';$('bs').textContent=s||'';$('bs').style.display=s?'':'none';$('banner').classList.add('on');this.banT=dur;}
 msg(t,col){const m=$('msg');m.textContent=t;m.style.color=col||'#fff';m.classList.add('on');this.msgT=2.8;}
 feed(html,team,me,raw){const f=$('feed');const d=document.createElement('div');d.className=(team===0?'b':team===1?'r':'')+(me?' me':'');if(raw)d.innerHTML=html;else d.textContent=html;f.prepend(d);f.prepend(document.createElement('br'));setTimeout(()=>{d.remove();},5200);while(f.children.length>12)f.lastChild.remove();}
 dmgNum(p,amt,crit,kill){const n=this.nums.find(n=>n.t<=0)||this.nums[0];n.t=1.1;n.p.copy(p);n.s.textContent=kill?'✸ '+Math.round(amt):Math.round(amt);n.s.className=crit?'c':kill?'k':'';n.s.style.display='';}
 hit(t,col,sub){if(!t)return;const h=$('hitinfo');h.innerHTML='';const b=document.createElement('b');b.textContent=t;h.appendChild(b);if(sub){const s=document.createElement('small');s.textContent=sub;h.appendChild(s);}h.style.color=col||'#fff';h.classList.add('on');this.hitT=1.5;}
 hurt(from){const d=this.dirs.find(d=>d.t<=0)||this.dirs[0];d.t=1.2;d.p.copy(from);}
 dead(on,killer){this.deadOn=on;$('dead').hidden=!on;if(on){$('killer').textContent=killer?`${killer.name} · ${killer.H.n} / ${killer.T.n}`:'DESTROYED';}}
 fired(){this.firedT=.15;}
 go(){this.goT=.9;}
 zoom(on,lv){this.zoomOn=on;this.sc.hidden=!on;$('reticle').style.opacity=on?0:1;$('marker').style.visibility=on?'hidden':'';if(!on)this.sx.clearRect(0,0,this.sc.width,this.sc.height);}
 proj(p,cam,w,h){V.copy(p).project(cam);if(V.z>1||V.z<-1)return null;return[(V.x+1)/2*w,(1-V.y)/2*h];}
 update(dt,o){const G=this.G,P=G.player,cam=o.cam,w=innerWidth,h=innerHeight;
  if(this.banT>0){this.banT-=dt;if(this.banT<=0)$('banner').classList.remove('on');}
  if(this.msgT>0){this.msgT-=dt;if(this.msgT<=0)$('msg').classList.remove('on');}
  if(this.hitT>0){this.hitT-=dt;if(this.hitT<=0)$('hitinfo').classList.remove('on');}
  this.set('s0',Math.floor(G.score[0]));this.set('s1',Math.floor(G.score[1]));this.set('clock',fmt(o.clock));const low=o.clock<=30;if(this.c.low!==low){this.c.low=low;$('clock').className=low?'low':'';}
  this.set('goal',`FIRST TO ${o.goal} ${G.mode==='tdm'?'KILLS':G.mode==='ctf'?'CAPS':'PTS'}`);
  let ob='';if(G.cps){ob=G.cps.map(c=>{const col=c.prog>0?TEAMC[0].css:c.prog<0?TEAMC[1].css:'#888';const me=P.alive&&Math.hypot(P.p.x-c.x,P.p.z-c.z)<c.r;const own=c.owner===0?'rgba(30,70,170,.95)':c.owner===1?'rgba(170,30,25,.95)':'rgba(10,12,18,.9)';
    return`<div class="cp${me?' me':''}${c.cnt[0]&&c.cnt[1]?' ct':''}" style="--c:${col};--p:${Math.round(Math.abs(c.prog)*100)}%;--in:${own}"><span>${c.n}</span></div>`;}).join('');}
  else if(G.flags){const st=f=>f.state==='home'?'AT BASE':f.state==='dropped'?'DROPPED '+Math.ceil(f.dropT)+'S':'TAKEN · '+f.carrier.name;
   ob=`<div class="fl b${G.flags[0].state!=='home'?' warn':''}">⚑ BLUE ${st(G.flags[0])}</div><div class="fl r">⚑ RED ${st(G.flags[1])}</div>`;}
  this.html('obj',ob);
  const cd=$('cd');if(o.phase==='countdown'){const n=Math.max(1,Math.ceil(o.cdT));this.set('cd',n);cd.className='';cd.style.opacity=Math.min(1,(o.cdT%1)*2+.2);cd.style.transform=`scale(${1+(o.cdT%1)*.3})`;}
  else if(this.goT>0){this.goT-=dt;this.set('cd','ROLL OUT!');cd.className='go';cd.style.opacity=Math.min(1,this.goT*2);cd.style.transform=`scale(${1+(.9-this.goT)*.2})`;}else cd.style.opacity=0;
  // vitals
  this.set('tname',P.H.n);this.set('tspd',Math.round(Math.abs(P.v)*3.6)+' KM/H');const hf=Math.max(0,P.hp/P.max);$('hpb').style.width=(hf*100).toFixed(1)+'%';this.set('hpt',Math.ceil(Math.max(0,P.hp))+' / '+P.max);
  const hcl='hp'+(hf<.3?' low':hf<.6?' mid':'');if(this.c.hcl!==hcl){this.c.hcl=hcl;document.querySelector('#tankp .hp').className=hcl;}
  // modules
  let md='';for(const m of MODS){const s=P.modState(m.k),mm=P.mods[m.k];md+=`<span class="m${s}">${m.s}${s===2&&mm.fixT>0?' '+Math.ceil(mm.fixT):''}</span>`;}
  if(P.fire>0)md+='<span class="fire">FIRE '+Math.ceil(P.fire)+'</span>';if(G.carrierOf&&G.carrierOf(P))md+='<span class="flag">⚑ FLAG</span>';if(P.prot>0&&P.alive)md+='<span class="shield">SHIELD</span>';this.html('mods',md);
  $('vig').style.opacity=P.alive?Math.max(0,(.35-hf)*2.2)*(.75+Math.sin(G.time*6)*.25)+(P.fire>0?.25:0):0;
  // weapon + ammo selector
  const T=P.T;this.set('gname',T.n+' · '+(SHELLS.find(s=>s.k===P.loaded)||SHELLS[0]).full);let pips='';if(T.mag>1){for(let i=0;i<T.mag;i++)pips+=`<i class="${i<P.mag&&P.reload<=0||i<P.mag&&P.mag<T.mag?'':'e'}"></i>`;}this.html('pips',pips);
  let am='';SHELLS.forEach((s,i)=>{am+=`<div class="sl${P.shell===s.k?' on':''}${P.loaded===s.k?' ld':''}${P.ammo[s.k]?'':' out'}"><kbd>${i+1}</kbd><b>${s.n}</b><span>${P.ammo[s.k]}</span></div>`;});am+=`<div class="sl kit${P.kits?'':' out'}"><kbd>R</kbd><b>KIT</b><span>${P.kits}</span></div>`;this.html('ammo',am);
  let frac=1,st='READY';if(P.modState('gun')===2){frac=0;st='GUN DESTROYED';}else if(P.reload>0){const full=P.mag>0&&P.loaded===P.shell?T.rof:T.reload;frac=cl(1-P.reload/Math.max(.01,full),0,1);st=P.mag>0&&P.loaded===P.shell?'READY':'LOADING '+P.reload.toFixed(1);}
  $('rlb').style.width=(frac*100).toFixed(1)+'%';const ok=st==='READY';if(this.c.rok!==ok){this.c.rok=ok;document.querySelector('#gunp .rb').className='rb'+(ok?' ok':'');}this.set('rst',st);
  // gun marker (third person)
  const mk=$('marker');const penCls=o.pen==null?'':o.pen>.7?'g':o.pen>.3?'y':'n';
  if(o.pred&&P.alive&&o.phase!=='end'&&!o.zoom){const s=this.proj(o.pred.p,cam,w,h);if(s){mk.style.display='';const rad=cl(P.disp/Math.tan(cam.fov*Math.PI/360)*h/2,7,160)*(1+this.firedT*1.5);this.firedT=Math.max(0,this.firedT-dt);
    mk.style.transform=`translate(${s[0]}px,${s[1]}px) translate(-50%,-50%)`;mk.style.width=mk.style.height=(rad*2)+'px';const cls=o.pred.tank?(o.pred.tank.team===P.team?'a':penCls||'e'):'';if(this.c.mk!==cls){this.c.mk=cls;mk.className=cls;}
    const rl=mk.querySelector('.rl');const d=(frac*276.5).toFixed(1);if(this.c.rl!==d){this.c.rl=d;rl.setAttribute('stroke-dasharray',d+' 400');}}else mk.style.display='none';}else mk.style.display='none';
  if(o.zoom&&P.alive)this.drawSight(o,frac,st);
  for(const n of this.nums){if(n.t<=0)continue;n.t-=dt;if(n.t<=0){n.s.style.display='none';continue;}V.copy(n.p);V.y+=(1.1-n.t)*2.2;const s=this.proj(V,cam,w,h);if(!s){n.s.style.display='none';continue;}n.s.style.display='';n.s.style.left=s[0]+'px';n.s.style.top=s[1]+'px';n.s.style.opacity=Math.min(1,n.t*2.5);}
  for(const d of this.dirs){if(d.t<=0)continue;d.t-=dt;const a=Math.atan2(d.p.x-P.p.x,d.p.z-P.p.z);const rel=o.camYaw-a;d.e.style.opacity=Math.max(0,d.t);d.e.style.transform=`rotate(${rel}rad)`;}
  // nameplates + objective / supply markers
  let pi=0;const plate=(p,txt,cls,hp)=>{if(pi>=this.plates.length)return;const s=this.proj(p,cam,w,h);if(!s||s[0]<-50||s[0]>w+50||s[1]<-30||s[1]>h+30)return;const e=this.plates[pi++];e.d.style.display='';e.d.style.left=s[0]+'px';e.d.style.top=s[1]+'px';
   if(e.last!==txt+cls){e.last=txt+cls;e.s.textContent=txt;e.d.className=cls;}if(hp==null){e.i.style.display='none';}else{e.i.style.display='';e.b.style.width=(hp*100).toFixed(0)+'%';}};
  for(const t of G.tanks){if(t===P||!t.alive)continue;const ally=t.team===P.team;const d=t.p.distanceTo(cam.position);if(d>260)continue;if(!ally&&!G.isSpotted(P.team,t))continue;
   V.set(t.p.x,t.p.y+t.d.y1+2.3+d*.012,t.p.z);plate(V.clone(),t.name+(t.immobile?' ⛓':''),(ally?'a':'e')+(G.carrierOf&&G.carrierOf(t)?' fc':''),t.hp/t.max);}
  if(G.cps)for(const c of G.cps){V.set(c.x,G.W.terrain.height(c.x,c.z)+9,c.z);const d=Math.hypot(c.x-P.p.x,c.z-P.p.z);plate(V.clone(),`◆ ${c.n} · ${Math.round(d)}m`,c.owner===0?'a':c.owner===1?'e':'',null);}
  if(G.flags)for(const f of G.flags){if(f.state==='carried')continue;V.set(f.x,G.W.terrain.height(f.x,f.z)+6,f.z);const d=Math.hypot(f.x-P.p.x,f.z-P.p.z);plate(V.clone(),`⚑ ${f.team===P.team?'OUR':'ENEMY'} FLAG · ${Math.round(d)}m`,f.team===P.team?'a':'e',null);}
  if(G.supplies&&!o.zoom)for(const it of G.supplies.items){if(it.t>0)continue;const dd=Math.hypot(it.x-P.p.x,it.z-P.p.z);if(dd>80)continue;V.set(it.x,it.y+3.4,it.z);plate(V.clone(),`▼ ${SUPN[it.kind]}`,'s '+it.kind,null);}
  for(;pi<this.plates.length;pi++){const e=this.plates[pi];if(e.d.style.display!=='none')e.d.style.display='none';}
  if(this.deadOn)this.set('respawn',P.respawnT>0?`RESPAWN IN ${Math.ceil(P.respawnT)}`:'');
  this.miniT-=dt;if(!this.miniBase||(G.W.minimapDirty&&this.miniT<=0)){this.miniBase=minimapLayer(G.W,256);G.W.minimapDirty=false;this.miniT=1.5;}this.drawMini(o.camYaw);
  const tb=$('tab');if(o.tab){tb.hidden=false;if(!this.tabT||G.time-this.tabT>.5){this.tabT=G.time;const ranked=G.tanks.slice().sort((a,b)=>(b.stats.dmg+b.stats.k*100)-(a.stats.dmg+a.stats.k*100));
    tb.innerHTML=`<table><tr><th>COMMANDER</th><th>TANK</th><th>K</th><th>D</th><th>DMG</th><th>PENS</th>${G.mode==='ctf'?'<th>CAPS</th>':G.mode==='cp'?'<th>CAP</th>':''}<th>STATUS</th></tr>`+[0,1].map(tm=>ranked.filter(t=>t.team===tm).map(t=>`<tr class="t${tm}${t.human?' me':''}"><td>${t.name}</td><td>${t.H.n}<small>${t.T.n}</small></td><td>${t.stats.k}</td><td>${t.stats.d}</td><td>${Math.round(t.stats.dmg)}</td><td>${t.stats.pens}</td>${G.mode==='ctf'?`<td>${t.stats.caps}</td>`:G.mode==='cp'?`<td>${Math.round(t.stats.cp)}</td>`:''}<td>${t.alive?Math.ceil(t.hp)+' HP':'✸ '+Math.ceil(t.respawnT)+'S'}</td></tr>`).join('')).join('')+'</table>';}}
  else tb.hidden=true;}
 // gunner's sight: dark lens, stadia line with mil ticks, a range ladder for the loaded shell, rangefinder and penetration readout
 drawSight(o,frac,st){const c=this.sc,x=this.sx,w=innerWidth,h=innerHeight,G=this.G,P=G.player;if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
  x.clearRect(0,0,w,h);const cx=w/2,cy=h/2,R=Math.min(w,h)*.47;
  x.fillStyle='rgba(4,6,6,.94)';x.beginPath();x.rect(0,0,w,h);x.arc(cx,cy,R,0,Math.PI*2,true);x.fill();
  const vg=x.createRadialGradient(cx,cy,R*.62,cx,cy,R);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.75)');x.fillStyle=vg;x.beginPath();x.arc(cx,cy,R,0,Math.PI*2);x.fill();
  x.strokeStyle='rgba(40,44,40,1)';x.lineWidth=8;x.beginPath();x.arc(cx,cy,R+4,0,Math.PI*2);x.stroke();
  const pen=o.pen,col=pen==null?'#ece4c4':pen>.7?'#62ff8e':pen>.3?'#ffd84a':'#ff5a4a';const ppr=(h/2)/Math.tan(o.cam.fov*Math.PI/360);const mil=ppr*.001;
  x.strokeStyle='rgba(236,228,196,.85)';x.fillStyle='rgba(236,228,196,.85)';x.lineWidth=1.5;x.font='600 11px "JetBrains Mono",monospace';x.textAlign='center';x.textBaseline='middle';
  // stadia line with a gap at the centre, ticks every 4 mil
  x.beginPath();x.moveTo(cx-R*.92,cy);x.lineTo(cx-28,cy);x.moveTo(cx+28,cy);x.lineTo(cx+R*.92,cy);x.stroke();
  for(let k=4;k*mil<R*.9;k+=4){const L=k%16===0?10:5;for(const s of[-1,1]){x.beginPath();x.moveTo(cx+s*k*mil,cy-L);x.lineTo(cx+s*k*mil,cy+L);x.stroke();}if(k%16===0)for(const s of[-1,1])x.fillText(k,cx+s*k*mil,cy+20);}
  // range ladder below the centre: drop for the loaded shell at 100..800 m
  const S=P.T.shells[P.loaded]||P.T.shells.ap,v=S.speed;x.beginPath();x.moveTo(cx,cy+30);x.lineTo(cx,Math.min(cy+R*.9,cy+30+R));x.stroke();
  for(let d=100;d<=800;d+=100){const drop=GRAV*d/(2*v*v),y=cy+drop*ppr;if(y>cy+R*.88)break;if(y<cy+18)continue;const L=d%200===0?16:8;x.beginPath();x.moveTo(cx-L,y);x.lineTo(cx,y);x.stroke();if(d%200===0){x.textAlign='right';x.fillText(d/100,cx-L-4,y);x.textAlign='center';}}
  // centre chevron in the penetration colour
  x.strokeStyle=col;x.lineWidth=2.5;x.beginPath();x.moveTo(cx-14,cy+14);x.lineTo(cx,cy);x.lineTo(cx+14,cy+14);x.stroke();x.beginPath();x.arc(cx,cy,2,0,Math.PI*2);x.fillStyle=col;x.fill();
  // dispersion circle + reload arc
  const rad=cl(P.disp*ppr,10,R*.8);x.strokeStyle='rgba(236,228,196,.35)';x.lineWidth=1;x.beginPath();x.arc(cx,cy,rad,0,Math.PI*2);x.stroke();
  x.strokeStyle=frac>=1?col:'rgba(255,150,60,.9)';x.lineWidth=3;x.beginPath();x.arc(cx,cy,R*.24,-Math.PI/2,-Math.PI/2+Math.PI*2*frac);x.stroke();
  // readouts
  x.textAlign='left';x.font='700 13px "JetBrains Mono",monospace';x.fillStyle='rgba(236,228,196,.9)';const bx=cx+R*.34,by=cy+R*.42;
  x.fillText(`RNG ${o.range!=null?Math.round(o.range)+' M':'---'}`,bx,by);x.fillText(`${o.zoomLv}×  ${(SHELLS.find(s=>s.k===P.loaded)||SHELLS[0]).n} ${P.ammo[P.loaded]}`,bx,by+18);x.fillStyle=frac>=1?col:'#ffa050';x.fillText(st,bx,by+36);
  if(o.pred&&o.pred.tank&&o.pred.tank.team!==P.team){const t=o.pred.tank;x.textAlign='right';x.fillStyle=col;x.fillText(`${t.name} · ${t.H.n}`,cx-R*.34,by);x.fillText(`${(o.pred.face||'').toUpperCase()} ${o.plate?o.plate+' MM':''}`,cx-R*.34,by+18);
   x.fillText(pen==null?'':pen>.7?'PENETRATION LIKELY':pen>.3?'MAY PENETRATE':P.loaded==='he'?'HE · BLAST ONLY':'NO PENETRATION',cx-R*.34,by+36);}}
 drawMini(camYaw){const G=this.G,P=G.player,x=this.mini,S=220,k=S/(2*B);x.clearRect(0,0,S,S);x.save();x.beginPath();x.roundRect(0,0,S,S,14);x.clip();x.globalAlpha=.9;x.drawImage(this.miniBase,0,0,S,S);x.globalAlpha=1;
  const M=(px,pz)=>[(px+B)*k,(pz+B)*k];
  for(const s of G.W.smokes){const[a,b]=M(s.x,s.z);x.fillStyle='rgba(230,230,230,.45)';x.beginPath();x.arc(a,b,s.r*k,0,7);x.fill();}
  if(G.cps)for(const c of G.cps){const[a,b]=M(c.x,c.z);x.strokeStyle=c.owner===0?TEAMC[0].css:c.owner===1?TEAMC[1].css:'#fff';x.lineWidth=2;x.beginPath();x.arc(a,b,c.r*k,0,7);x.stroke();x.fillStyle=x.strokeStyle;x.font='bold 11px "JetBrains Mono",monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(c.n,a,b);}
  if(G.flags)for(const f of G.flags){const[a,b]=M(f.home.x,f.home.z);x.strokeStyle=TEAMC[f.team].css;x.lineWidth=1.5;x.beginPath();x.arc(a,b,5*k,0,7);x.stroke();const[c,d]=M(f.x,f.z);x.fillStyle=TEAMC[f.team].css;x.fillRect(c-1,d-9,2,10);x.beginPath();x.moveTo(c+1,d-9);x.lineTo(c+8,d-6);x.lineTo(c+1,d-3);x.fill();}
  if(G.supplies)for(const it of G.supplies.items){const[a,b]=M(it.x,it.z);x.globalAlpha=it.t>0?.3:1;x.fillStyle=SUPC[it.kind];x.fillRect(a-3,b-3,6,6);x.strokeStyle='#000';x.lineWidth=1;x.strokeRect(a-3,b-3,6,6);x.globalAlpha=1;}
  for(const w of G.wrecks||[]){const[a,b]=M(w.x,w.z);x.fillStyle='rgba(20,20,20,.8)';x.fillRect(a-2.5,b-2.5,5,5);}
  for(const t of G.tanks){if(!t.alive||t===P)continue;if(t.team!==P.team&&!G.isSpotted(P.team,t))continue;const[a,b]=M(t.p.x,t.p.z);x.save();x.translate(a,b);x.rotate(-t.yaw);x.fillStyle=t.team===P.team?'#5fa0ff':'#ff4a3a';x.beginPath();x.moveTo(0,5);x.lineTo(3.5,-3.5);x.lineTo(-3.5,-3.5);x.closePath();x.fill();x.restore();}
  if(P.alive){const[a,b]=M(P.p.x,P.p.z);x.save();x.translate(a,b);x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.moveTo(0,0);x.arc(0,0,46,Math.PI/2-camYaw-.5,Math.PI/2-camYaw+.5);x.closePath();x.fill();x.rotate(-P.yaw);x.fillStyle='#fff';x.beginPath();x.moveTo(0,7);x.lineTo(4.5,-4.5);x.lineTo(-4.5,-4.5);x.closePath();x.fill();x.restore();}
  x.restore();}}
