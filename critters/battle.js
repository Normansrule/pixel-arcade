// HARBOR PALS — turn-based battles staged right where they start (in the tall grass, on a route, on the gym plaza).
// A Director runs timed beats (text, animations, effects, camera moves) so every turn reads clearly and the test hook can
// step through it. Matchups, damage, status (burn, stun), stat stages, items, switching, running, Shellcap throws with
// wobbles, experience, level-ups and new moves are resolved here; the CPU picks moves by difficulty.
import * as THREE from '../vendor/three.module.min.js';
import {SPECIES,MOVES,TYPES,ITEMS,eff,S,xpNeed,movesAt,refresh} from './data.js';
import {PalRig} from './rig.js';
const V=THREE.Vector3,$=id=>document.getElementById(id),cl=(v,a,b)=>v<a?a:v>b?b:v;
const nm=p=>p.nick||SPECIES[p.sp].n;
const mm=s=>s>=0?(2+s)/2:2/(2-s);

/* ---------------- the director: a queue of timed beats ---------------- */
export class Director{
 constructor(){this.q=[];this.cur=null;this.t=0;}
 add(d,start,upd){this.q.push({d,start,upd});return this;}
 wait(d){return this.add(d);}
 call(f){return this.add(0,f);}
 get idle(){return!this.cur&&!this.q.length;}
 update(dt){let guard=0;while(guard++<40){if(!this.cur){if(!this.q.length)return;const c=this.q.shift();this.cur=c;this.t=0;if(c.start){const r=c.start();if(this.cur!==c)continue;if(typeof r==='number')c.d=r;}}
   const c=this.cur;this.t+=dt;dt=0;const k=c.d>0?Math.min(1,this.t/c.d):1;if(c.upd)c.upd(k);if(this.cur!==c)continue;if(this.t>=c.d)this.cur=null;else return;}}
 clear(){this.q=[];this.cur=null;}}

export function damage(att,def,mv,rand=Math.random){const L=att.lvl,a=S(att),d=S(def);
 const A=a.atk*mm(att.mods.atk)*(att.st==='burn'?.75:1),D=d.def*mm(def.mods.def);
 const e=eff(mv.t,SPECIES[def.sp].t),stab=SPECIES[att.sp].t===mv.t?1.25:1,crit=rand()<.0625?1.5:1;
 const dmg=Math.max(1,Math.round(((2*L/5+2)*mv.p*A/D/18+2)*stab*e*crit*(.88+rand()*.12)));return{dmg,e,crit:crit>1};}

const ACOL={tide:0x3fa9f5,ember:0xff6a20,leaf:0x6ad84a,spark:0xffe040,stone:0xb8a080,gale:0xc8ecff,plain:0xffffff};

export class Battle{
 /** G: game services; o: {kind:'wild'|'trainer'|'gym', foe:[pals], trainer:{n,rig,ai}, A, B (Vector3 stage ends) } */
 constructor(G,o){this.G=G;this.o=o;this.kind=o.kind;this.foe=o.foe;this.fi=0;this.D=new Director();this.state='intro';this.turn=0;this.log=[];
  this.A=o.A.clone();this.B=o.B.clone();this.dir=this.B.clone().sub(this.A).setY(0).normalize();this.side=new V(-this.dir.z,0,this.dir.x);
  this.my=G.run.team.findIndex(p=>p.hp>0);this.part=new Set([this.my]);this.camT={pos:new V(),look:new V()};this.camMode='intro';this.shake=0;this.result=null;this.menu='main';
  this.rigs={me:null,foe:null};this.caps=[];this.foeT=o.trainer||null;this.nums=[];this.fled=0;this.ai=o.ai??G.diff;
  for(const p of this.foe){p.mods={atk:0,def:0,spd:0};p.st=null;}for(const p of G.run.team){p.mods={atk:0,def:0,spd:0};}
  this.ui(true);this.intro();}
 get me(){return this.G.run.team[this.my];}
 get fp(){return this.foe[this.fi];}
 gy(p){return this.G.H(p.x,p.z);}
 stage(which){const p=which==='me'?this.A.clone():this.B.clone();p.y=this.gy(p);return p;}
 face(rig,from,to){rig.root.rotation.y=Math.atan2(to.x-from.x,to.z-from.z);}
 spawnRig(p,which){const old=this.rigs[which];if(old){this.G.scene.remove(old.root);old.dispose();}
  const r=new PalRig(SPECIES[p.sp].rig||p.sp,{eye:SPECIES[p.sp].eye,scale:1.25});const at=this.stage(which);r.root.position.copy(at);this.face(r,at,which==='me'?this.B:this.A);this.G.scene.add(r.root);this.rigs[which]=r;r.pal=p;return r;}
 centre(which){const r=this.rigs[which];const p=r?r.root.position.clone():this.stage(which);p.y+=(r?r.h*.5+r.fly:.5);return p;}
 /* ---------------- UI ---------------- */
 ui(on){$('battle').hidden=!on;if(!on)return;this.cards();}
 cards(){const f=this.fp,m=this.me;const card=(el,p,mine)=>{if(!p){el.hidden=true;return;}el.hidden=false;const s=SPECIES[p.sp],T=TYPES[s.t],k=p.hp/p.max;
   el.querySelector('.nm').innerHTML=`${nm(p)} <i class="ty" style="--tc:${T.c}">${T.i} ${T.n}</i>${p.st?`<i class="st ${p.st}">${p.st==='burn'?'BURN':'STUN'}</i>`:''}`;
   el.querySelector('.lv').textContent='Lv '+p.lvl;const bar=el.querySelector('.hp i');bar.style.width=(k*100).toFixed(1)+'%';bar.className=k>.5?'':k>.2?'mid':'low';
   if(mine){el.querySelector('.hpn').textContent=`${Math.max(0,Math.ceil(p.hp))} / ${p.max}`;el.querySelector('.xp i').style.width=(p.xp/xpNeed(p.lvl)*100).toFixed(1)+'%';}
   el.querySelector('.balls').innerHTML=mine?this.G.run.team.map(q=>`<b class="${q.hp>0?'':'out'}"></b>`).join(''):(this.foeT?this.foe.map(q=>`<b class="${q.hp>0?'':'out'}"></b>`).join(''):'');};
  card($('fcard'),this.rigs.foe?f:null,false);card($('mcard'),this.rigs.me?m:null,true);}
 say(t){$('bmsg').innerHTML=t;this.log.push(t.replace(/<[^>]+>/g,''));if(this.log.length>40)this.log.shift();}
 showMenu(mode){this.menu=mode;const el=$('bmenu');const G=this.G,run=G.run;let h='';
  if(mode==='main'){h=`<button data-a="fight" class="big">FIGHT<small>1</small></button><button data-a="bag">BAG<small>2</small></button><button data-a="pals">PALS<small>3</small></button><button data-a="run">${this.kind==='wild'?'RUN':'—'}<small>4</small></button>`;
   this.say(`What will <b>${nm(this.me)}</b> do?`);}
  else if(mode==='fight'){const me=this.me,ft=SPECIES[this.fp.sp].t;h=me.moves.map((k,i)=>{const M=MOVES[k],T=TYPES[M.t],e=M.p?eff(M.t,ft):1,hint=G.diff<2&&M.p?(e>1?'<em class="up">▲ STRONG</em>':e<1?'<em class="dn">▼ WEAK</em>':''):'';
    return`<button data-a="move" data-i="${i}" style="--tc:${T.c}"><b>${M.n}</b><span>${T.i} ${T.n} · ${M.p?'POW '+M.p:(M.d||'')}</span>${hint}<small>${i+1}</small></button>`;}).join('')+'<button data-a="back" class="back">◂ BACK</button>';}
  else if(mode==='bag'){const it=run.items;h=['cap','tonic','super','revive'].map((k,i)=>{const I=ITEMS[k],dis=!it[k]||(k==='cap'&&this.kind!=='wild');return`<button data-a="item" data-k="${k}" ${dis?'disabled':''}><b>${I.i} ${I.n} ×${it[k]||0}</b><span>${k==='cap'&&this.kind!=='wild'?'Only for wild pals.':I.d}</span><small>${i+1}</small></button>`;}).join('')+'<button data-a="back" class="back">◂ BACK</button>';}
  else if(mode==='pals'||mode==='forced'||mode==='heal'||mode==='revive'){h=run.team.map((p,i)=>{const dis=mode==='revive'?p.hp>0:mode==='heal'?(p.hp<=0||p.hp>=p.max):(p.hp<=0||i===this.my);return`<button data-a="${mode==='heal'||mode==='revive'?'use':'switch'}" data-i="${i}" ${dis?'disabled':''} style="--tc:${TYPES[SPECIES[p.sp].t].c}"><b>${nm(p)} Lv${p.lvl}</b><span>${Math.max(0,Math.ceil(p.hp))}/${p.max} HP${p.hp<=0?' · FAINTED':''}</span><small>${i+1}</small></button>`;}).join('')+(mode==='forced'?'':'<button data-a="back" class="back">◂ BACK</button>');
   if(mode==='forced')this.say('Choose your next pal.');}
  else h='';
  el.innerHTML=h;el.hidden=!h;}
 /** input from buttons, keys or the test hook: (a, i|k) */
 input(a,arg){if(this.state!=='choose')return false;const G=this.G;
  if(a==='back'){this.showMenu('main');return true;}
  if(this.menu==='main'){if(a==='fight')this.showMenu('fight');else if(a==='bag')this.showMenu('bag');else if(a==='pals')this.showMenu('pals');else if(a==='run'){if(this.kind!=='wild'){this.say('You can\'t run from a trainer battle!');return true;}this.act({t:'run'});}return true;}
  if(a==='move'){const i=+arg;if(this.me.moves[i]){this.act({t:'move',i});}return true;}
  if(a==='item'){const k=arg;if(!G.run.items[k])return true;if(k==='cap'){if(this.kind!=='wild')return true;this.act({t:'cap'});return true;}
   this.pendingItem=k;this.showMenu(k==='revive'?'revive':'heal');this.say(k==='revive'?'Wake which pal?':'Use it on which pal?');return true;}
  if(a==='use'){this.act({t:'item',k:this.pendingItem,i:+arg});return true;}
  if(a==='switch'){const i=+arg,p=G.run.team[i];if(!p||p.hp<=0||(i===this.my&&this.menu!=='forced'))return true;if(this.menu==='forced'){this.state='busy';this.showMenu('');this.sendOut(i,true);this.D.call(()=>this.settle());}else this.act({t:'switch',i});return true;}
  return false;}
 /** keyboard shortcuts: number keys pick the nth button */
 key(n){const b=[...$('bmenu').querySelectorAll('button')].filter(x=>!x.disabled&&!x.classList.contains('back'))[n];if(b){b.click();return true;}return false;}
 back(){if(this.state==='choose'&&this.menu!=='main'&&this.menu!=='forced'){this.showMenu('main');return true;}return false;}

 /* ---------------- flow ---------------- */
 intro(){const D=this.D,G=this.G;this.camMode='wide';
  const foe=this.fp;D.call(()=>{G.snd.play('encounter');});
  if(this.kind==='wild'){D.add(.9,()=>{const r=this.spawnRig(foe,'foe');r.root.position.y-=1.2;r.play('happy');},k=>{const r=this.rigs.foe;r.root.position.y=this.stage('foe').y-1.2*(1-Math.sin(k*Math.PI/2));});
   D.call(()=>{this.cards();G.snd.cry(foe.sp);this.say(`A wild <b>${nm(foe)}</b> burst out of the grass!`);G.seen(foe.sp);}).wait(1.1);}
  else{D.call(()=>{this.say(`<b>${this.foeT.n}</b> wants to battle!`);this.foeT.rig.play('cheer');}).wait(1.2);
   this.throwOut('foe',foe,()=>`${this.foeT.n} sent out <b>${nm(foe)}</b>!`);}
  this.throwOut('me',this.me,()=>`Go, <b>${nm(this.me)}</b>!`);
  D.call(()=>this.choose());}
 throwOut(which,p,text){const D=this.D,G=this.G;const tr=which==='me'?G.player:this.foeT.rig;
  D.add(.7,()=>{tr.play('throw');G.snd.play('throw');const from=tr.root.position.clone().add(new V(0,1.3,0)),to=this.stage(which);this.capFly=G.capsule(from,to,.55,true);});
  D.add(.55,()=>{const r=this.spawnRig(p,which);r.root.scale.setScalar(.01);r.flash=1;r.flashC.set(0xbff8f0);G.vfx.glow.burst(this.centre(which),26,2.4,new THREE.Color(0x9ff8e8),.35,.6,{up:true});G.snd.play('pop');G.snd.cry(p.sp);
   this.cards();this.say(text());if(which==='foe')G.seen(p.sp);},k=>{this.rigs[which].root.scale.setScalar(Math.max(.01,1-Math.pow(1-k,3)*1.0));});
  D.wait(.5);}
 choose(){this.D.clear();this.state='choose';this.camMode='me';this.cards();if(this.me.hp<=0){this.forced();return;}this.showMenu('main');this.G.onChoose&&this.G.onChoose();}
 forced(){this.state='choose';this.showMenu('forced');}
 sendOut(i,announce){const D=this.D,G=this.G,old=this.rigs.me;
  if(old&&this.me.hp>0)D.add(.45,()=>{old.play('recall');G.vfx.glow.burst(this.centre('me'),20,2,new THREE.Color(0x9ff8e8),.3,.5);G.snd.play('pop');this.say(`Come back, <b>${nm(this.me)}</b>!`);},k=>old.root.scale.setScalar(Math.max(.01,1-k)));
  D.call(()=>{this.my=i;this.part.add(i);for(const k in this.me.mods)this.me.mods[k]=0;});
  this.throwOut('me',G.run.team[i],()=>`Go, <b>${nm(G.run.team[i])}</b>!`);}
 foeAction(){const f=this.fp,me=this.me,lvl=this.ai;const opts=f.moves.map((k,i)=>{const M=MOVES[k];let sc;
   if(M.p){const e=eff(M.t,SPECIES[me.sp].t),st=SPECIES[f.sp].t===M.t?1.25:1;sc=M.p*e*st*(M.a/100);}else{sc=M.e==='heal'?(f.hp<f.max*.45&&(this.heals|0)<2?120:5):(f.mods[M.e?.slice(0,3)]>=2?2:40-this.turn*6);if(M.e==='def-')sc=me.mods.def<=-2?2:38-this.turn*5;}
   return{i,sc};});
  // easy: mostly random; normal: weighted toward the best; hard: best move, heals with a tonic when low (trainers)
  if(lvl===2&&this.foeT&&!this.foeHealed&&f.hp<f.max*.28&&f.hp>0){this.foeHealed=1;return{t:'fitem'};}
  if(lvl===0&&Math.random()<.6)return{t:'move',i:Math.floor(Math.random()*opts.length)};
  opts.sort((a,b)=>b.sc-a.sc);const pick=lvl===1&&Math.random()<.3?opts[Math.min(1,opts.length-1)]:opts[0];
  // a trainer's pal patches itself up at most twice a battle, so fights never stall
  if(MOVES[f.moves[pick.i]].e==='heal')this.heals=(this.heals|0)+1;return{t:'move',i:pick.i};}
 act(a){if(this.state!=='choose')return;this.state='busy';this.showMenu('');this.turn++;const D=this.D,G=this.G;
  const fa=this.foeAction();
  const mySpd=S(this.me).spd*mm(this.me.mods.spd),foSpd=S(this.fp).spd*mm(this.fp.mods.spd);
  const meFirst=a.t!=='move'||mySpd>foSpd||(mySpd===foSpd&&Math.random()<.5);
  const doMe=()=>{if(a.t==='move')this.attack('me',a.i);else if(a.t==='run')this.tryRun();else if(a.t==='cap')this.throwCap();else if(a.t==='switch')this.sendOut(a.i);else if(a.t==='item')this.useItem(a.k,a.i);};
  const doFoe=()=>{if(fa.t==='fitem'){D.add(1,()=>{this.fp.hp=Math.min(this.fp.max,this.fp.hp+40);this.say(`${this.foeT.n} used a <b>Pearl Tonic</b>!`);G.vfx.play('heal',this.centre('foe'),this.centre('foe'),0x9affc8);G.snd.play('heal');this.cards();});}else this.attack('foe',fa.i);};
  const seq=meFirst?[doMe,doFoe]:[doFoe,doMe];seq[0]();
  D.call(()=>{if(!this.ended&&this.me.hp>0&&this.fp.hp>0&&this.rigs.me&&this.rigs.foe)seq[1]();D.call(()=>this.endTurn());});}
 attack(who,i){const D=this.D,G=this.G,att=who==='me'?this.me:this.fp,def=who==='me'?this.fp:this.me,ar=this.rigs[who],dw=who==='me'?'foe':'me',M=MOVES[att.moves[i]];
  if(att.hp<=0||def.hp<=0)return;
  if(att.st==='stun'&&Math.random()<.3){D.add(1,()=>{this.say(`<b>${nm(att)}</b> is stunned and can't move!`);ar.play('hit');G.vfx.play('bolt',this.centre(who).add(new V(0,.5,0)),this.centre(who),0xffe040);G.snd.play('zap');});return;}
  let hitAt=.3,res=null;const miss=Math.random()*100>M.a;
  D.add(1.0,()=>{this.say(`<b>${who==='foe'&&this.kind==='wild'?'Wild ':who==='foe'?'Foe ':''}${nm(att)}</b> used <b style="color:${TYPES[M.t].c}">${M.n}</b>!`);this.camMode=who==='me'?'foe':'me';
    ar.play(M.p?(M.fx==='bump'||M.fx==='dive'?'attack':'cast'):'cast');G.snd.play('m_'+M.t);
    const from=this.centre(who),to=this.centre(dw);if(M.p||M.e==='def-'){hitAt=(M.fx==='bump'||M.fx==='dive'?.28:.12)+G.vfx.play(M.fx,from,to,ACOL[M.t],{ground:this.stage(dw).y});}else hitAt=G.vfx.play(M.fx,from,from,ACOL[M.t]);
    return Math.max(1,hitAt+.55);},
   k=>{if(!res&&this.D.t>=hitAt){res=1;if(miss){this.say(`...but it missed!`);G.snd.play('miss');return;}
     if(M.p){const r=damage(att,def,M);def.hp=Math.max(0,def.hp-r.dmg);this.rigs[dw].play('hit');this.shake=r.e>1?.5:.3;G.snd.play(r.e>1?'super':r.e<1?'weak':'hit');this.num(dw,r.dmg,r.e,r.crit);this.cards();
      this.pend=r;if(M.e==='drain'&&att.hp>0){att.hp=Math.min(att.max,att.hp+Math.ceil(r.dmg/2));}
      if((M.e==='burn'||M.e==='stun')&&!def.st&&def.hp>0&&Math.random()<(M.c||0)){def.st=M.e;this.pendSt=M.e;}}
     else this.status(att,def,M);}});
  D.call(()=>{if(miss)return;const r=this.pend;this.pend=null;const msgs=[];
   if(r){if(r.crit)msgs.push('A lucky hit!');if(r.e>1)msgs.push('<em class="up">It\'s super effective!</em>');if(r.e<1)msgs.push('<em class="dn">It\'s not very effective...</em>');}
   if(M.e==='drain'&&r)msgs.push(`<b>${nm(att)}</b> sipped some energy back.`);
   if(this.pendSt){msgs.push(`<b>${nm(def)}</b> was ${this.pendSt==='burn'?'singed with a burn':'stunned by static'}!`);this.pendSt=null;}
   if(this.statusMsg){msgs.push(this.statusMsg);this.statusMsg=null;}
   if(msgs.length){this.say(msgs.join(' '));this.D.q.unshift({d:.9});}this.cards();});
  D.call(()=>{if(def.hp<=0)this.faint(dw);});}
 status(att,def,M){const G=this.G,e=M.e;let t='';
  if(e==='heal'){const h=Math.ceil(att.max/3);att.hp=Math.min(att.max,att.hp+h);t=`<b>${nm(att)}</b> feels refreshed.`;G.snd.play('heal');}
  else if(e==='def-'){def.mods.def=Math.max(-3,def.mods.def-1);t=`<b>${nm(def)}</b>'s defence fell!`;}
  else{const k=e.slice(0,3);att.mods[k]=Math.min(3,att.mods[k]+1);t=`<b>${nm(att)}</b>'s ${k==='atk'?'attack':k==='def'?'defence':'speed'} rose!`;G.snd.play('buff');}
  this.statusMsg=t;this.cards();}
 num(which,n,e,crit){const p=this.centre(which).add(new V(0,.6,0));this.nums.push({p,n,e,crit,t:0});}
 faint(which){const D=this.D,G=this.G,p=which==='me'?this.me:this.fp,r=this.rigs[which];if(!r||r.fainting)return;r.fainting=1;
  D.add(1.4,()=>{r.play('faint');G.snd.cry(p.sp,.6);this.say(`<b>${this.kind==='wild'&&which==='foe'?'Wild ':''}${nm(p)}</b> fainted!`);this.cards();},k=>{if(k>.6)r.setFade(1-(k-.6)/.4);});
  D.call(()=>{G.scene.remove(r.root);r.dispose();this.rigs[which]=null;this.cards();});
  if(which==='foe')this.giveXP();}
 settle(){if(this.ended)return;const G=this.G;
  if(this.fp.hp<=0){const next=this.foe.findIndex(q=>q.hp>0);if(next<0){this.win();return;}this.fi=next;
   this.throwOut('foe',this.fp,()=>`${this.foeT.n} sent out <b>${nm(this.fp)}</b>!`);this.D.call(()=>this.settle());return;}
  if(this.me.hp<=0){if(!G.run.team.some(q=>q.hp>0)){this.lose();return;}this.D.clear();this.state='choose';this.camMode='me';this.forced();return;}
  this.choose();}
 giveXP(){const D=this.D,G=this.G,f=this.fp,b=SPECIES[f.sp].b,base=(b[0]+b[1]+b[2]+b[3])/6.5,mult=this.kind==='wild'?1:1.5;const gain=Math.round(base*f.lvl/5*mult*(G.diff===0?1.25:1));
  G.run.team.forEach((p,i)=>{if(p.hp<=0)return;const g=this.part.has(i)?gain:Math.round(gain*.5);if(!g)return;const before=p.lvl;p.xp+=g;let ups=0;while(p.xp>=xpNeed(p.lvl)&&p.lvl<30){p.xp-=xpNeed(p.lvl);p.lvl++;ups++;}
   if(i===this.my)D.add(.9,()=>{this.say(`<b>${nm(p)}</b> gained <b>${g}</b> XP.`);this.cards();});
   if(ups){const old=p.moves.slice();refresh(p);p.moves=movesAt(p.sp,p.lvl);G.run.levelups+=ups;
    D.add(1.2,()=>{this.say(`<b>${nm(p)}</b> grew to <b>Lv ${p.lvl}</b>!`);G.snd.play('level');if(i===this.my&&this.rigs.me){this.rigs.me.play('happy');G.vfx.play('buff',this.centre('me'),this.centre('me'),0xfff080);}this.cards();});
    const nu=p.moves.filter(m=>!old.includes(m));for(const m of nu)D.add(1.1,()=>{this.say(`<b>${nm(p)}</b> learned <b style="color:${TYPES[MOVES[m].t].c}">${MOVES[m].n}</b>!`);G.snd.play('learn');});}});}
 endTurn(){if(this.ended)return;const D=this.D,G=this.G;
  for(const who of['me','foe']){const p=who==='me'?this.me:this.fp;if(!this.rigs[who]||p.hp<=0)continue;
   if(p.st==='burn'){D.add(.9,()=>{const d=Math.max(1,Math.round(p.max/12));p.hp=Math.max(0,p.hp-d);this.say(`<b>${nm(p)}</b> is hurt by its burn.`);this.rigs[who]&&this.rigs[who].play('hit');G.vfx.glow.burst(this.centre(who),14,1.5,new THREE.Color(0xff8030),.3,.5,{up:true});this.num(who,d,1,false);this.cards();});
    D.call(()=>{if(p.hp<=0)this.faint(who);});}
   else if(p.st==='stun'&&Math.random()<.2)D.add(.8,()=>{p.st=null;this.say(`<b>${nm(p)}</b> shook off the static.`);this.cards();});}
  D.call(()=>D.call(()=>this.settle()));}
 tryRun(){const D=this.D,G=this.G;this.fled++;const ok=S(this.me).spd*1.2+this.fled*15>S(this.fp).spd*Math.random()*1.5;
  D.add(1,()=>{if(ok){this.say('Got away safely!');G.snd.play('run');}else this.say('Couldn\'t get away!');});if(ok)D.call(()=>this.finish('ran'));}
 useItem(k,i){const D=this.D,G=this.G,p=G.run.team[i],I=ITEMS[k];G.run.items[k]--;
  D.add(1.1,()=>{if(k==='revive'){p.hp=Math.ceil(p.max/2);this.say(`<b>${nm(p)}</b> woke up!`);}else{const h=Math.min(I.heal,p.max-p.hp);p.hp+=h;this.say(`<b>${nm(p)}</b> recovered <b>${h}</b> HP.`);}
   G.snd.play('heal');if(i===this.my)G.vfx.play('heal',this.centre('me'),this.centre('me'),0x9affc8);this.cards();});}
 throwCap(){const D=this.D,G=this.G,f=this.fp,run=G.run;run.items.cap--;run.thrown++;
  const evo=!SPECIES[f.sp].evo;const rate=(evo?.42:1)*(G.diff===0?1.25:G.diff===2?.85:1);
  const chance=cl((3*f.max-2*f.hp)/(3*f.max)*rate*(f.st?1.35:1)*.85,.06,.97);const caught=Math.random()<chance;const shakes=caught?3:Math.min(2,Math.floor(Math.random()*3.2*chance+Math.random()*.8));
  let cap=null;const at=this.centre('foe');const ground=this.stage('foe');
  D.add(.8,()=>{this.say(`You threw a <b>Shellcap</b>!`);G.player.play('throw');G.snd.play('throw');this.camMode='foe';
   cap=G.capsule(G.player.root.position.clone().add(new V(0,1.3,0)),at,.7,false);this.cap=cap;});
  D.add(.9,()=>{cap.open=1;G.snd.play('absorb');G.vfx.stream(this.centre('foe'),cap.root.position.clone(),0x8ff8e8,.7);this.rigs.foe.flash=1;this.rigs.foe.flashC.set(0x9ff8e8);},
   k=>{const r=this.rigs.foe;r.flash=1;r.root.scale.setScalar(Math.max(.01,1-k));r.root.position.lerp(cap.root.position,k*.15);});
  D.add(.6,()=>{cap.open=0;this.rigs.foe.root.visible=false;G.snd.play('shut');},k=>{cap.root.position.y=at.y+(ground.y+.12-at.y)*k*k;});
  for(let s=0;s<shakes;s++)D.add(.85,()=>{G.snd.play('wobble');},k=>{cap.root.rotation.z=Math.sin(k*Math.PI*2)*.5*Math.sin(k*Math.PI);});
  if(caught){D.add(1.6,()=>{G.snd.play('caught');G.vfx.star.burst(cap.root.position.clone().add(new V(0,.3,0)),16,2.5,new THREE.Color(0xfff0a0),.4,.9,{up:true,spin:6});cap.glow=1;
    this.say(`Gotcha! <b>${nm(f)}</b> joined your crew!`);this.caught=f;});
   D.call(()=>{this.finish('caught');});}
  else{D.add(1,()=>{cap.open=1;G.snd.play('pop');const r=this.rigs.foe;r.root.visible=true;r.root.scale.setScalar(1);r.root.position.copy(this.stage('foe'));r.flash=1;r.play('happy');
    this.say(shakes>=2?'Argh! So close!':shakes===1?'Oh no! It broke free!':'It popped right out!');G.vfx.glow.burst(this.centre('foe'),20,2.5,new THREE.Color(0x9ff8e8),.3,.5);});
   D.call(()=>{G.dropCapsule(cap);this.cap=null;});}}
 win(){const D=this.D,G=this.G;this.ended=1;
  if(this.foeT){D.add(1.6,()=>{this.say(`You defeated <b>${this.foeT.n}</b>! <i>“${this.foeT.lose}”</i>`);G.snd.play('victory');this.rigs.me&&this.rigs.me.play('happy');G.player.play('cheer');});
   D.add(1.2,()=>{G.run.coins+=this.foeT.pay;this.say(`You got <b>${this.foeT.pay}</b> coins for winning.`);G.snd.play('coin');});}
  else D.add(.6,()=>{G.snd.play('victory');this.rigs.me&&this.rigs.me.play('happy');});
  D.call(()=>this.finish('win'));}
 lose(){const D=this.D,G=this.G;this.ended=1;D.add(1.6,()=>{this.say('All your pals are tired out... You hurry back to the Pal Centre.');G.snd.play('lose');});D.call(()=>this.finish('lose'));}
 finish(res){this.result=res;this.state='done';this.ended=1;this.showMenu('');}
 cleanup(){const G=this.G;for(const k of['me','foe']){const r=this.rigs[k];if(r){G.scene.remove(r.root);r.dispose();}}this.rigs={};if(this.cap){G.dropCapsule(this.cap);}this.ui(false);$('bnums').innerHTML='';}
 /* ---------------- per frame ---------------- */
 update(dt,cam){this.D.update(dt);for(const k of['me','foe']){const r=this.rigs[k];if(r){r.update(dt);}}
  // camera: wide establishing shot, over the shoulder toward the foe, or toward my pal
  const mid=this.A.clone().lerp(this.B,.5);mid.y=(this.stage('me').y+this.stage('foe').y)/2;const d=this.dir,s=this.side;let pos,look;
  if(this.camMode==='wide'||this.camMode==='intro'){pos=mid.clone().addScaledVector(s,6).addScaledVector(d,-1.2).add(new V(0,2.1,0));look=mid.clone().add(new V(0,.6,0));}
  else if(this.camMode==='foe'){pos=this.A.clone().addScaledVector(d,-2.3).addScaledVector(s,1.7);pos.y=mid.y+1.6;look=this.B.clone();look.y=mid.y+.55;}
  else{pos=this.A.clone().addScaledVector(d,-3.2).addScaledVector(s,2.6);pos.y=mid.y+2.0;look=mid.clone().addScaledVector(d,.6);look.y=mid.y+.5;}
  if(!this.camInit){this.camT.pos.copy(pos);this.camT.look.copy(look);this.camInit=1;}
  const k=1-Math.exp(-dt*3);this.camT.pos.lerp(pos,k);this.camT.look.lerp(look,k);
  // keep the camera above the ground
  const gy=this.G.H(this.camT.pos.x,this.camT.pos.z);if(this.camT.pos.y<gy+1.2)this.camT.pos.y=gy+1.2;
  cam.position.copy(this.camT.pos);this.shake=Math.max(0,this.shake-dt*1.6);if(this.shake>0&&!this.G.reduced)cam.position.add(new V((Math.random()-.5)*this.shake*.3,(Math.random()-.5)*this.shake*.3,0));cam.lookAt(this.camT.look);
  // floating damage numbers
  const host=$('bnums');let h='';const w=innerWidth,hh=innerHeight;this.nums=this.nums.filter(n=>{n.t+=dt;if(n.t>1.1)return false;const p=n.p.clone();p.y+=n.t*.8;p.project(cam);if(p.z>1)return true;
   h+=`<b class="dn ${n.e>1?'sup':n.e<1?'wk':''}${n.crit?' crit':''}" style="left:${((p.x*.5+.5)*w)|0}px;top:${((-p.y*.5+.5)*hh)|0}px;opacity:${Math.min(1,(1.1-n.t)*3)}">-${n.n}</b>`;return true;});host.innerHTML=h;}
}
