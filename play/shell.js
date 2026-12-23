// PLAY shell: one page (play/?g=<id>) that runs any of the full-3D arcade cabinets in play/games/. It owns everything the
// cabinets share: the menu (title, how to play, opponent and difficulty, round clock), the HUD frame (game panels, the
// clock, banners and pops), the results screen with tokens, best score and POST SCORE, keyboard/mouse/gamepad input, the
// G graphics key and the frame loop. A cabinet module only builds its scene and plays.
import {createStage,THREE} from './stage.js';
import {bindQualityKey,quality} from '../js/fx3d.js';
import {addRound,saveBest,bestScore} from '../js/kit3d/score.js';
import {stored,postButton} from '../js/kit3d/ui.js';
const $=id=>document.getElementById(id);
const GAMES={stoneskipper:'skipper.js',axehouse:'axe.js',horseshoes:'horseshoes.js',birling:'birling.js'};
const gid=new URLSearchParams(location.search).get('g')||'stoneskipper';

/* ---------------- input ---------------- */
const keys={},edge={};let mouseDown=false,mouseHit=false,pad={};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(!keys[e.code])edge[e.code]=true;keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&document.body.classList.contains('playing'))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
const any=(m,l)=>l.some(c=>m[c]);
const I={down:c=>!!keys[c],hit:c=>!!edge[c],
 get l(){return any(keys,['ArrowLeft','KeyA'])||pad.l;},get r(){return any(keys,['ArrowRight','KeyD'])||pad.r;},get u(){return any(keys,['ArrowUp','KeyW'])||pad.u;},get d(){return any(keys,['ArrowDown','KeyS'])||pad.d;},
 get a(){return any(keys,['Space','Enter','KeyF'])||mouseDown||pad.a;},get b(){return any(keys,['ShiftLeft','ShiftRight','KeyG','KeyX'])||pad.b;},
 get la(){return any(edge,['ArrowLeft','KeyA'])||pad.le;},get ra(){return any(edge,['ArrowRight','KeyD'])||pad.re;},get ua(){return any(edge,['ArrowUp','KeyW'])||pad.ue;},get da(){return any(edge,['ArrowDown','KeyS'])||pad.de;},
 get aa(){return any(edge,['Space','Enter','KeyF'])||mouseHit||pad.ae;},get ba(){return any(edge,['ShiftLeft','ShiftRight','KeyX'])||pad.be;}};
let padPrev={};
function pollPad(){const g=navigator.getGamepads?[...navigator.getGamepads()].find(Boolean):null;const n={};if(g){const ax=g.axes||[],bt=i=>g.buttons[i]&&g.buttons[i].pressed;n.l=ax[0]<-.5||bt(14);n.r=ax[0]>.5||bt(15);n.u=ax[1]<-.5||bt(12);n.d=ax[1]>.5||bt(13);n.a=bt(0);n.b=bt(1)||bt(2);}
 for(const k of['l','r','u','d','a','b'])n[k+'e']=n[k]&&!padPrev[k];padPrev=n;pad=n;}
function flush(){for(const k in edge)delete edge[k];mouseHit=false;}

/* ---------------- ui ---------------- */
const ui={
 banner(t,sub='',ms=1600){const b=$('banner');$('bt').textContent=t;$('bs').textContent=sub;$('bs').hidden=!sub;b.classList.remove('on');void b.offsetWidth;b.classList.add('on');clearTimeout(ui._bt);ui._bt=setTimeout(()=>b.classList.remove('on'),ms);},
 pop(t,cls='',x=null,y=null){const d=document.createElement('div');d.className='pop '+cls;d.textContent=t;if(x!=null){d.style.left=x+'px';d.style.top=y+'px';}else{d.style.left='50%';d.style.top='38%';}$('pops').appendChild(d);setTimeout(()=>d.remove(),1500);},
 // a free-form HUD element (the game positions it with a class from play.css or inline style)
 el(id,cls='panel'){let d=document.getElementById(id);if(!d){d=document.createElement('div');d.id=id;d.className=cls;$('hud').appendChild(d);}return d;},
 hint(t){$('hint').textContent=t||'';}};
const clockEl=$('clock');

/* ---------------- boot ---------------- */
const mod=(await import('./games/'+(GAMES[gid]||GAMES.stoneskipper))).default;
document.title=mod.name.replace(/(^|\s)\S/g,s=>s)+' · Pixel Arcade';
const S=createStage($('c'),mod.stage||{});
const opts={mode:'cpu',diff:1,clock:mod.time||180},saveOpts=stored('pxd_play_'+mod.id,opts);
$('eye').textContent='[ PIXEL ARCADE ] FULL 3D · '+mod.eye;$('title').innerHTML=mod.title.map((w,i)=>i===mod.title.length-1?w+'<em>.</em>':w).join('<br>');$('how').innerHTML=mod.how;
$('keys-t').innerHTML=mod.keys.map(([a,k])=>`<tr><td>${a}</td><td>${k.split(' ').map(x=>`<kbd>${x}</kbd>`).join('')}</td></tr>`).join('');$('keys-p').textContent=mod.note||'';
function seg(id,list,key){const el=$(id);el.innerHTML='';for(const[v,t]of list){const b=document.createElement('button');b.textContent=t;b.className=opts[key]===v?'on':'';b.onclick=()=>{opts[key]=v;saveOpts();seg(id,list,key);};el.appendChild(b);}}
if(mod.vs){seg('o-mode',[['cpu','VS CPU'],['2p','2 PLAYERS']],'mode');}else{$('l-mode').hidden=$('o-mode').hidden=true;}
if(mod.noDiff){$('l-diff').hidden=$('o-diff').hidden=true;}else seg('o-diff',[[0,'EASY'],[1,'NORMAL'],[2,'HARD']],'diff');
seg('o-clock',(mod.clocks||[[120,'2 MIN'],[180,'3 MIN'],[300,'5 MIN']]),'clock');
const showBest=()=>{const b=bestScore(mod.id);$('best').textContent=b?'YOUR BEST · '+b.toLocaleString():'';};showBest();
await mod.init(S,ui,THREE);
let state='menu',clock=0,last=performance.now(),G=null;
function start(){document.body.classList.add('playing');$('menu').hidden=true;$('over').hidden=true;$('hud').hidden=false;clock=opts.clock;state='play';mod.start({...opts},ui);$('c').focus&&$('c').focus();}
function end(){if(state!=='play')return;state='over';document.body.classList.remove('playing');const r=mod.result();const pb=saveBest(mod.id,r.score|0);const tok=addRound(Math.max(1,Math.round((r.score|0)/200)),!!r.won);
 $('o-eye').textContent=r.eye||'RESULTS';$('o-res').textContent=r.title;$('o-stats').innerHTML=(r.stats||[]).map(([k,v])=>`<tr><td>${k}</td><td>${v}</td></tr>`).join('')+`<tr><td>SCORE</td><td>${(r.score|0).toLocaleString()}${pb?' · NEW BEST':''}</td></tr>`;
 $('o-tok').textContent=tok?'+'+tok+' TOKENS':'';$('over').hidden=false;$('hud').hidden=true;showBest();postButton($('o-post'),mod.id,()=>[r.score|0,`${mod.name}: ${r.title}. ${(r.stats||[]).map(s=>s.join(' ')).join(', ')}`]);}
function toMenu(){state='menu';$('over').hidden=true;$('menu').hidden=false;$('hud').hidden=true;document.body.classList.remove('playing');mod.menu&&mod.menu();}
$('go').onclick=start;$('again').onclick=start;$('o-menu').onclick=toMenu;
$('c').addEventListener('pointerdown',e=>{if(state==='play'&&e.button===0){mouseDown=true;mouseHit=true;}});addEventListener('pointerup',()=>{mouseDown=false;});
addEventListener('keydown',e=>{if(e.code==='Escape'&&state==='play'){state='paused';$('pause').hidden=false;}else if(e.code==='Escape'&&state==='paused'){state='play';$('pause').hidden=true;}
 else if(state==='menu'&&e.code==='Enter'&&!e.repeat){start();}});
$('resume').onclick=()=>{state='play';$('pause').hidden=true;};$('quit').onclick=()=>{$('pause').hidden=true;state='play';end();};
bindQualityKey(()=>quality(),q=>S.setQuality(q));
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;pollPad();
 if(state==='play'){clock-=dt;const s=Math.max(0,Math.ceil(clock));clockEl.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');clockEl.classList.toggle('low',s<=10);
  mod.update(dt,I);const H=mod.hud();$('panels').innerHTML=H.map(([k,v,c])=>`<div${c?` class="${c}"`:''}><i>${k}</i><b>${v}</b></div>`).join('');
  if(clock<=0){mod.timeUp&&mod.timeUp();end();}else if(mod.over()){end();}}
 else if(state!=='paused'){mod.attract(dt);}
 flush();S.render();}
requestAnimationFrame(frame);
$('loading').hidden=true;
// test hook
window.PLAY={get state(){return state;},mod,S,opts,start,end,toMenu,I,keys,edge,step:(dt,n=1)=>{for(let i=0;i<n;i++){if(state==='play'){clock-=dt;mod.update(dt,I);if(clock<=0||mod.over()){end();}}else mod.attract(dt);flush();}S.render();},setClock:v=>{clock=v;}};
