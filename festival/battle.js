// LANTERN STREET — turn-based battle rules with timed presses (pure logic, no rendering). The game reads this.ev (events) and
// this.ring (the active timing ring) to present it. Every ability and every foe attack runs one or more rings: the outer ring
// closes on the target over ring.dur seconds; a press within ±great of the close is GREAT, within ±good is GOOD, otherwise
// EARLY / LATE. Multi-ring abilities (PISTON PUNCH, CLAW SWIPE, BOLT CANNON) and multi-hit attacks (DOUBLE SWIPE, WICK RAIN)
// run their rings back to back. With assist on, every ring presses itself at the close and lands GOOD.
// The hero wears one costume form at a time (four moves each), can swap forms (costs the turn, +1 glow) and use items.
import {COSTUMES,FOES,HERO_GLOW} from './data.js';

export const RES_MUL={atk:{GREAT:1.5,GOOD:1.2,EARLY:.75,LATE:.75},def:{GREAT:0,GOOD:.5,EARLY:1,LATE:1}};
export class Battle{
 // o: {foes:[keys], forms:[owned costume keys], form, tape (0..3), items:{dumpling,bun}, bossWeak (0..1), assist}
 constructor(D,o,rng=Math.random){this.D=D;this.o=o;this.assist=!!o.assist;this.rng=rng;
  const tape=o.tape||0,max=this.maxHp(o.form,tape);
  this.hero={hp:max,max,glow:HERO_GLOW[0],guard:1,counter:false,buff:0,sticky:0,form:o.form,tape};
  this.forms=o.forms.slice();this.items={dumpling:o.items.dumpling||0,bun:o.items.bun||0};this.used={dumpling:0,bun:0};
  const cnt={};this.foes=o.foes.map((k,i)=>{const F=FOES[k];let hp=Math.round(F.hp*D.hp);if(k==='snuffer')hp=Math.round(hp*(1-(o.bossWeak||0)));
   cnt[k]=(cnt[k]||0)+1;return{k,i,n:F.n,hp,max:hp,atk:F.atk*D.dmg,charged:false,cd:k==='snuffer'?3:k==='bellows'?2:1,alive:true,stun:0,burn:0,weak:0,boss:k==='snuffer'};});
  const dup=k=>this.foes.filter(f=>f.k===k).length>1;let ab={};this.foes.forEach(f=>{if(dup(f.k)){ab[f.k]=(ab[f.k]||0);f.n+=' '+'ABC'[ab[f.k]++];}});
  this.phase='intro';this.wait=1.2;this.next=()=>this.toMenu();this.ring=null;this.ev=[];this.queue=[];this.round=0;this.summoned=false;
  this.st={turns:0,great:0,good:0,miss:0,rings:0,dmgTaken:0,dealt:0,swaps:0,items:0};this.over=null;this.pending=null;this.atk=null;}
 // auto-timing lands GOOD at best, so it gets a little more lamp oil to keep HARD winnable
 maxHp(f,tape){return Math.round((this.D.heroHp*COSTUMES[f].hp+tape*8)*(this.assist?1.25:1));}
 get alive(){return this.foes.filter(f=>f.alive);}
 get moves(){return COSTUMES[this.hero.form].moves;}
 get phase2(){const b=this.foes.find(f=>f.boss);return!!b&&b.alive&&b.hp<b.max*.5;}
 can(i){const m=this.moves[i];return!!m&&this.hero.glow>=m.cost&&(m.fx!=='heal'||this.hero.hp<this.hero.max||(m.k==='star'&&this.hero.sticky>0));}
 canItem(k){return this.phase==='menu'&&this.items[k]>0&&(k!=='dumpling'||this.hero.hp<this.hero.max)&&(k!=='bun'||this.hero.glow<HERO_GLOW[1]);}
 canSwap(f){return this.phase==='menu'&&f!==this.hero.form&&this.forms.includes(f);}
 toMenu(){if(this.over)return;this.phase='menu';this.round++;this.hero.guard=1;this.hero.counter=false;this.ev.push({e:'menu'});}
 // player picks move i (0..3) and a target index into foes (single-target moves); returns false when not allowed
 choose(i,ti){if(this.phase!=='menu'||!this.can(i))return false;const m=this.moves[i];let tgt=null;
  if(m.tgt==='one'){tgt=this.foes[ti];if(!tgt||!tgt.alive)tgt=this.alive[0];}
  this.hero.glow-=m.cost;this.st.turns++;this.pending={m,tgt,left:m.rings,hits:0,res:[]};this.ev.push({e:'use',move:m.k,n:m.n,tgt:tgt?tgt.i:-1,rings:m.rings});
  this.startRing('atk',this.ringDur(m));return true;}
 ringDur(m){return(m.rings>1?.62:m.tgt==='self'?.8:.95)*(m.k==='cannon'?1.15:1);}
 useItem(k){if(!this.canItem(k))return false;const H=this.hero;this.items[k]--;this.used[k]++;this.st.items++;this.st.turns++;
  if(k==='dumpling'){const a=Math.min(H.max-H.hp,20);H.hp+=a;this.ev.push({e:'heal',amt:a,res:'ITEM',item:'HOT DUMPLING'});}
  else{const g=Math.min(HERO_GLOW[1]-H.glow,3);H.glow+=g;this.ev.push({e:'glow',amt:g,item:'HONEY BUN'});}
  this.phase='resolve';this.after(.8,()=>this.foePhase());return true;}
 swap(f){if(!this.canSwap(f))return false;const H=this.hero,frac=H.hp/H.max;H.form=f;H.max=this.maxHp(f,H.tape);H.hp=Math.max(1,Math.round(frac*H.max));
  H.glow=Math.min(HERO_GLOW[1],H.glow+1);this.st.swaps++;this.st.turns++;this.ev.push({e:'swap',form:f,n:COSTUMES[f].hero});this.phase='resolve';this.after(1,()=>this.foePhase());return true;}
 startRing(kind,dur){if(kind==='def'&&this.phase2)dur*=.85;this.ring={kind,t:0,dur,great:this.D.great,good:this.D.good,res:null};this.phase=kind==='atk'?'act':'foe';this.st.rings++;this.ev.push({e:'ring',kind});}
 press(){const r=this.ring;if(!r||r.res)return null;const d=r.t-r.dur;let res;
  if(Math.abs(d)<=r.great)res='GREAT';else if(Math.abs(d)<=r.good)res='GOOD';else if(d<0)res='EARLY';else res='LATE';
  if(this.assist)res='GOOD';return this.resolve(res);}
 resolve(res){const r=this.ring;r.res=res;if(res==='GREAT')this.st.great++;else if(res==='GOOD')this.st.good++;else this.st.miss++;this.ev.push({e:'timing',kind:r.kind,res});
  if(r.kind==='atk')this.applyHero(res);else this.applyFoe(res);return res;}
 dmgMul(){const H=this.hero;return(1+H.tape*.15)*(H.buff>0?1.5:1)*(H.sticky>0?.75:1);}
 hit(f,amt,res,tag){amt=Math.max(1,Math.round(amt));f.hp=Math.max(0,f.hp-amt);this.st.dealt+=amt;this.ev.push({e:'hit',i:f.i,amt,res,tag});
  if(f.hp<=0&&f.alive){f.alive=false;f.charged=false;this.ev.push({e:'faint',i:f.i,s:f.n+(f.boss?' FALLS!':' DRIFTS AWAY!')});}}
 applyHero(res){const P=this.pending,{m,tgt}=P,H=this.hero,mul=RES_MUL.atk[res];P.left--;P.res.push(res);
  if(m.pow){const list=m.tgt==='one'?[tgt.alive?tgt:this.alive[0]].filter(Boolean):this.alive;let crit=m.fx==='crit'&&res==='GREAT'?2:1;
   for(const f of list){this.hit(f,m.pow*mul*crit*this.dmgMul()*(.92+this.rng()*.16),res,crit>1?'CRIT':null);
    if(!f.alive)continue;
    if(m.fx==='stun'&&(res==='GREAT'||(res==='GOOD'&&this.rng()<.35))&&!f.boss){f.stun=1;this.ev.push({e:'status',i:f.i,s:'STUNNED'});}
    if(m.fx==='burn'&&res!=='EARLY'&&res!=='LATE'){f.burn=3;this.ev.push({e:'status',i:f.i,s:'BURNING'});}
    if(f.charged&&(m.fx==='interrupt'||(res==='GREAT'&&m.tgt==='one'))){f.charged=false;f.cd=f.boss?3:3;this.ev.push({e:'msg',s:f.n+(f.boss?' LOSES ITS GRIP ON THE CUP!':' LOST ITS BREATH!'),i:f.i});}}
   if(res==='GREAT'){H.glow=Math.min(HERO_GLOW[1],H.glow+1);this.ev.push({e:'glow',amt:1});}}
  else if(m.fx==='guard'){H.guard=res==='GREAT'?.15:res==='GOOD'?.3:.5;H.counter=m.k==='wings';const g=m.k==='wall'?(res==='GREAT'?3:2):(res==='GREAT'?1:0);H.glow=Math.min(HERO_GLOW[1],H.glow+g);this.ev.push({e:'guard',res,g,n:m.n});}
  else if(m.fx==='heal'){const amt=Math.min(H.max-H.hp,m.heal+(res==='GREAT'?6:res==='GOOD'?3:0));H.hp+=amt;if(m.k==='star'){H.sticky=0;H.glow=Math.min(HERO_GLOW[1],H.glow+1);}this.ev.push({e:'heal',amt,res});}
  else if(m.fx==='buff'){H.buff=res==='GREAT'?3:2;if(res==='GREAT')H.glow=Math.min(HERO_GLOW[1],H.glow+1);this.ev.push({e:'buff',res,s:'OVERCLOCKED · +50% DAMAGE'});}
  else if(m.fx==='weaken'){const n=res==='EARLY'||res==='LATE'?1:2;for(const f of this.alive){f.weak=n+1;this.ev.push({e:'status',i:f.i,s:'HUSHED'});}}
  if(P.left>0&&this.alive.length){this.phase='resolve';this.after(.32,()=>this.startRing('atk',this.ringDur(m)*.85));return;}
  if(m.pow){if(H.buff>0)H.buff--;if(H.sticky>0)H.sticky--;}
  this.pending=null;this.after(.8,()=>this.foePhase());}
 foePhase(){if(!this.alive.length){this.win();return;}
  // the boss calls new Puffkins once when it is badly hurt
  const b=this.foes.find(f=>f.boss&&f.alive);if(b&&!this.summoned&&b.hp<b.max*.6){this.summoned=true;let n=0;for(const f of this.foes)if(!f.alive&&f.k==='puff'){f.alive=true;f.hp=f.max;f.burn=f.stun=f.weak=0;n++;this.ev.push({e:'summon',i:f.i});}
   if(n){this.ev.push({e:'msg',s:'THE SNUFFER CALLS MORE PUFFKINS!'});}}
  this.queue=this.alive.slice();this.nextFoe();}
 nextFoe(){if(this.over)return;const f=this.queue.shift();if(!f){this.hero.glow=Math.min(HERO_GLOW[1],this.hero.glow+1);this.toMenu();return;}if(!f.alive){this.nextFoe();return;}
  if(f.burn>0){f.burn--;this.hit(f,3*(1+this.hero.tape*.1),'BURN','BURN');if(!f.alive){if(!this.alive.length){this.after(.6,()=>this.win());return;}this.after(.5,()=>this.nextFoe());return;}}
  if(f.weak>0)f.weak--;
  if(f.stun>0){f.stun--;this.ev.push({e:'msg',s:f.n+' IS STUNNED',i:f.i});this.after(.7,()=>this.nextFoe());return;}
  const r=this.rng();let a;
  if(f.k==='bellows'||f.boss){if(f.charged){f.charged=false;a=f.boss?{move:'THE CUP COMES DOWN',mul:2.5,n:1,dur:1.15}:{move:'BIG HUFF',mul:2.3,n:1,dur:1.15};}
   else if(--f.cd<=0){f.cd=f.boss?(this.phase2?2:3):3;f.charged=true;this.ev.push({e:'inhale',i:f.i,s:f.boss?'THE SNUFFER RAISES ITS CUP... HIT IT HARD OR KNOCK IT OFF BALANCE!':'OLD BELLOWS IS INHALING... BRACE OR BASH IT!'});this.after(1.1,()=>this.nextFoe());return;}
   else if(f.boss)a=r<.45?{move:'WICK RAIN',mul:.55,n:3,dur:.62}:{move:'SNUFF OUT',mul:1.2,n:1,dur:.9};
   else a={move:'GUST',mul:1,n:1,dur:.9};}
  else if(f.k==='puff')a=r<.3?{move:'PUFF-PUFF',mul:.75,n:1,dur:.9,drain:1}:{move:'SNUFF',mul:1,n:1,dur:.9};
  else if(f.k==='smudge')a=r<.35?{move:'INK GRAB',mul:.8,n:1,dur:.9,sticky:1}:{move:'SPLAT',mul:1.05,n:1,dur:.9};
  else a=r<.45?{move:'DOUBLE SWIPE',mul:.62,n:2,dur:.62}:{move:'POUNCE',mul:1.2,n:1,dur:.8};
  a.f=f;a.left=a.n;this.atk=a;this.ev.push({e:'fatk',i:f.i,move:a.move,n:a.n,s:f.n+' USES '+a.move+'!'});this.phase='windup';this.after(.5,()=>this.startRing('def',a.dur));}
 applyFoe(res){const a=this.atk,{f,mul}=a,H=this.hero;a.left--;let amt=Math.round(f.atk*mul*(f.weak>0?.65:1)*RES_MUL.def[res]*H.guard*(.9+this.rng()*.2));if(res!=='GREAT')amt=Math.max(1,amt);
  if(res==='GREAT'){H.glow=Math.min(HERO_GLOW[1],H.glow+1);this.ev.push({e:'block',i:f.i,res,s:'PERFECT BLOCK!'});}
  else{H.hp=Math.max(0,H.hp-amt);this.st.dmgTaken+=amt;this.ev.push({e:'hurt',i:f.i,amt,res});
   if(a.drain&&H.glow>0){H.glow--;this.ev.push({e:'msg',s:'THE PUFF STOLE 1 GLOW!'});}
   if(a.sticky){H.sticky=2;this.ev.push({e:'msg',s:'STICKY INK! YOUR HITS ARE WEAKER'});}}
  if(H.counter&&(res==='GREAT'||res==='GOOD')&&f.alive){this.hit(f,4,'GOOD','SCORCH');if(f.alive)f.burn=Math.max(f.burn,2);}
  if(H.hp<=0){this.atk=null;this.after(.7,()=>this.lose());return;}
  if(a.left>0&&f.alive){this.after(.3,()=>this.startRing('def',a.dur*.9));return;}
  this.atk=null;if(!this.alive.length){this.after(.6,()=>this.win());return;}this.after(.7,()=>this.nextFoe());}
 after(t,fn){this.phase=this.phase==='act'||this.phase==='foe'?'resolve':this.phase;this.wait=t;this.next=fn;}
 win(){if(this.over)return;this.over='win';this.phase='end';this.ring=null;this.ev.push({e:'win'});}
 lose(){if(this.over)return;this.over='lose';this.phase='end';this.ring=null;this.ev.push({e:'lose'});}
 // grade from timing accuracy, damage taken, rounds and retries
 grade(tries=1){const s=this.st,acc=(s.great+s.good*.6)/Math.max(1,s.rings),hurt=Math.min(1,s.dmgTaken/this.hero.max),par=4+this.foes.length;
  const sc=acc*50+(1-hurt)*30+Math.max(0,20-Math.max(0,s.turns-par)*3)-(tries-1)*15;return{sc:Math.round(sc),g:sc>=85?'S':sc>=70?'A':sc>=50?'B':'C',acc};}
 step(dt){const r=this.ring;
  if(r&&!r.res){r.t+=dt;if(this.assist&&r.t>=r.dur)this.resolve('GOOD');else if(r.t>r.dur+r.good)this.resolve('LATE');}
  if(this.wait>0){this.wait-=dt;if(this.wait<=0){this.wait=0;if(this.ring&&this.ring.res)this.ring=null;const f=this.next;this.next=null;if(f)f();}}}
}
