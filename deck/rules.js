// SWITCHUP — the rules, with no drawing or timing in them, so they can be tested on their own.
// A 108-card deck in four colours. Match the top card's colour or its number/symbol. BLOCK skips the next player, TURN
// reverses the direction, +2 makes the next player draw two, PRISM changes the colour, PRISM +4 changes the colour and
// makes the next player draw four (it can be challenged). Empty your hand to win the hand and score what the others hold.
export const COLORS=['crimson','amber','jade','cobalt'];
export const COLOR_NAME={crimson:'CRIMSON',amber:'AMBER',jade:'JADE',cobalt:'COBALT',wild:'PRISM'};
export const KIND_NAME={num:'',block:'BLOCK',turn:'TURN',draw2:'+2',wild:'PRISM',wild4:'PRISM +4'};

export function makeDeck(){const d=[];let id=0;
 for(const c of COLORS){d.push({id:id++,color:c,kind:'num',n:0});
  for(let k=0;k<2;k++){for(let n=1;n<=9;n++)d.push({id:id++,color:c,kind:'num',n});for(const kind of['block','turn','draw2'])d.push({id:id++,color:c,kind});}}
 for(let k=0;k<4;k++){d.push({id:id++,color:'wild',kind:'wild'});d.push({id:id++,color:'wild',kind:'wild4'});}
 return d;}
export const points=c=>c.kind==='num'?c.n:c.kind==='wild'||c.kind==='wild4'?50:20;
export const label=c=>c.kind==='num'?String(c.n):KIND_NAME[c.kind];
export const isWild=c=>c.kind==='wild'||c.kind==='wild4';
export const same=(a,b)=>a.kind===b.kind&&(a.kind!=='num'||a.n===b.n);

// seeded shuffle so tests and replays are repeatable
export function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
export function shuffle(a,r=Math.random){for(let i=a.length-1;i>0;i--){const j=(r()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]];}return a;}

/* House rules (all optional):
   stack   — a +2 can answer a +2 and a +4 can answer a +4; the pile of draws passes on until someone cannot answer.
   seven0  — playing a 7 swaps hands with a player of your choice; a 0 passes every hand one seat along.
   jumpIn  — anyone holding the exact same card as the top card may play it out of turn.
   drawPlay— draw until you can play (off: draw one, and you may play it if it fits). */
export const DEFAULT_RULES={stack:true,seven0:false,jumpIn:false,drawPlay:false,target:500,hand:7};

export class Round{
 constructor(names,o={}){this.r=o.rand||Math.random;this.rules={...DEFAULT_RULES,...(o.rules||{})};
  this.players=names.map((n,i)=>({i,name:n,hand:[],said:false,score:o.scores?o.scores[i]||0:0,missed:new Set()}));
  this.deck=shuffle(makeDeck(),this.r);this.pile=[];this.dir=1;this.turn=o.dealer!==undefined?(o.dealer+1)%names.length:0;this.color=null;this.pending=0;this.pendKind=null;
  this.over=false;this.winner=-1;this.log=[];this.last4=null;this.drewThisTurn=false;this.drawnCard=null;
  for(let k=0;k<this.rules.hand;k++)for(const p of this.players)p.hand.push(this.deck.pop());
  // first card: a number card, so nobody starts under an action
  let i=this.deck.findIndex(c=>c.kind==='num');const first=this.deck.splice(i,1)[0];this.pile.push(first);this.color=first.color;}
 get top(){return this.pile[this.pile.length-1];}
 get cur(){return this.players[this.turn];}
 nextIndex(from=this.turn,steps=1){const n=this.players.length;return(((from+this.dir*steps)%n)+n)%n;}
 // can card c go on the pile now (for player pi)?
 canPlay(c,pi=this.turn){if(this.over)return false;const t=this.top;
  if(pi!==this.turn){return this.rules.jumpIn&&!this.pending&&same(c,t)&&c.color===t.color&&!isWild(c);}
  if(this.pending){if(!this.rules.stack)return false;return this.pendKind==='draw2'?c.kind==='draw2':c.kind==='wild4';}
  if(this.drewThisTurn&&!this.rules.drawPlay&&this.drawnCard&&c!==this.drawnCard)return false;
  if(isWild(c))return true;return c.color===this.color||(c.kind!=='num'?c.kind===t.kind:t.kind==='num'&&c.n===t.n);}
 playable(pi=this.turn){return this.players[pi].hand.filter(c=>this.canPlay(c,pi));}
 // refill the draw pile from the discards when it runs out (top card stays)
 refill(){if(this.deck.length)return;const top=this.pile.pop();this.deck=shuffle(this.pile,this.r);this.pile=[top];this.log.push({t:'reshuffle'});}
 take(pi,n){const got=[];for(let k=0;k<n;k++){this.refill();if(!this.deck.length)break;const c=this.deck.pop();this.players[pi].hand.push(c);got.push(c);}if(got.length)this.players[pi].said=false;return got;}
 /* play a card. o.color for wilds, o.target for a 7 under seven0, o.jump for an out-of-turn jump-in.
    Returns the list of events for the table to animate, or null if the move is illegal. */
 play(pi,card,o={}){const p=this.players[pi];const ix=p.hand.indexOf(card);if(ix<0||!this.canPlay(card,pi))return null;
  const jump=pi!==this.turn;if(jump)this.turn=pi;
  const ev=[];const prevColor=this.color;p.hand.splice(ix,1);this.pile.push(card);ev.push({t:'play',pi,card,jump});
  this.drewThisTurn=false;this.drawnCard=null;
  if(isWild(card)){this.color=COLORS.includes(o.color)?o.color:mostColor(p.hand,this.r);ev.push({t:'color',pi,color:this.color});}else this.color=card.color;
  if(card.kind==='wild4')this.last4={pi,prevColor,bluff:p.hand.some(c=>c.color===prevColor)};else this.last4=null;
  if(!p.hand.length){this.finish(pi,ev);return ev;}
  let skip=0;
  if(card.kind==='block'){skip=1;ev.push({t:'block',pi:this.nextIndex()});}
  else if(card.kind==='turn'){if(this.players.length===2){skip=1;ev.push({t:'block',pi:this.nextIndex()});}else{this.dir*=-1;ev.push({t:'turn',dir:this.dir});}}
  else if(card.kind==='draw2'||card.kind==='wild4'){this.pending+=card.kind==='draw2'?2:4;this.pendKind=card.kind;ev.push({t:'pending',n:this.pending,pi:this.nextIndex()});}
  else if(card.kind==='num'&&this.rules.seven0&&card.n===7&&p.hand.length){const t=o.target!==undefined&&o.target!==pi?o.target:this.players.filter(q=>q.i!==pi).sort((a,b)=>a.hand.length-b.hand.length)[0].i;
   const h=p.hand;p.hand=this.players[t].hand;this.players[t].hand=h;p.said=this.players[t].said=false;ev.push({t:'swap',a:pi,b:t});}
  else if(card.kind==='num'&&this.rules.seven0&&card.n===0){const hs=this.players.map(q=>q.hand),n=hs.length;this.players.forEach((q,i)=>{q.hand=hs[(((i-this.dir)%n)+n)%n];q.said=false;});ev.push({t:'rotate',dir:this.dir});}
  this.advance(1+skip);return ev;}
 // the player on turn draws: either the pending stack, or one card (or until playable under drawPlay)
 draw(pi=this.turn){if(this.over||pi!==this.turn)return null;const ev=[];
  if(this.pending){const n=this.pending,kind=this.pendKind;const got=this.take(pi,n);this.pending=0;this.pendKind=null;this.last4=null;ev.push({t:'draw',pi,cards:got,forced:true,kind});this.advance(1);return ev;}
  if(this.drewThisTurn)return null;
  const p=this.players[pi];const missColor=this.color;let got=[];
  if(this.rules.drawPlay){do{const g=this.take(pi,1);if(!g.length)break;got.push(g[0]);}while(!this.isFit(got[got.length-1])&&got.length<30);}
  else got=this.take(pi,1);
  p.missed.add(missColor);ev.push({t:'draw',pi,cards:got});const last=got[got.length-1];
  if(last&&this.isFit(last)){this.drewThisTurn=true;this.drawnCard=last;ev.push({t:'canplay',pi,card:last});}
  else{this.advance(1);}
  return ev;}
 isFit(c){if(isWild(c))return true;const t=this.top;return c.color===this.color||(c.kind!=='num'?c.kind===t.kind:t.kind==='num'&&c.n===t.n);}
 // keep the card you just drew instead of playing it
 pass(pi=this.turn){if(pi!==this.turn||!this.drewThisTurn)return null;this.drewThisTurn=false;this.drawnCard=null;this.advance(1);return[{t:'pass',pi}];}
 /* challenge a +4 just played on you: if the player who played it held a card of the previous colour they draw 4 instead;
    if not, you draw 6. Only the player facing the +4 may challenge, and only before anything else happens. */
 challenge(pi=this.turn){const L=this.last4;if(!L||pi!==this.turn||this.pendKind!=='wild4'||this.pending!==4)return null;this.last4=null;
  if(L.bluff){const got=this.take(L.pi,4);this.pending=0;this.pendKind=null;return[{t:'challenge',pi,won:true,by:L.pi},{t:'draw',pi:L.pi,cards:got,forced:true,kind:'wild4'}];}
  const got=this.take(pi,6);this.pending=0;this.pendKind=null;const ev=[{t:'challenge',pi,won:false,by:L.pi},{t:'draw',pi,cards:got,forced:true,kind:'wild4'}];this.advance(1);return ev;}
 // "LAST CARD!": a player down to one card must say so before anyone catches them
 sayLast(pi){const p=this.players[pi];if(p.hand.length<=2){p.said=true;return true;}return false;}
 catchable(){return this.players.filter(p=>p.hand.length===1&&!p.said&&!this.over).map(p=>p.i);}
 catch(by,pi){const p=this.players[pi];if(by===pi||p.hand.length!==1||p.said||this.over)return null;const got=this.take(pi,2);return[{t:'caught',by,pi},{t:'draw',pi,cards:got,forced:true,kind:'penalty'}];}
 advance(steps){this.turn=this.nextIndex(this.turn,steps);this.drewThisTurn=false;this.drawnCard=null;}
 finish(pi,ev){this.over=true;this.winner=pi;let pts=0;for(const q of this.players)if(q.i!==pi)for(const c of q.hand)pts+=points(c);
  this.players[pi].score+=pts;this.gain=pts;ev.push({t:'win',pi,pts});}
}
export function mostColor(hand,r=Math.random){const n={crimson:0,amber:0,jade:0,cobalt:0};for(const c of hand)if(!isWild(c))n[c.color]+=1+(c.kind!=='num'?.5:0);
 let best=null,bv=-1;for(const c of COLORS){const v=n[c]+r()*.01;if(v>bv){bv=v;best=c;}}return best;}
