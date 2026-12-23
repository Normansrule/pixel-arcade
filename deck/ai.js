// SWITCHUP — computer players. EASY plays any legal card and picks colours at random. NORMAL saves its PRISM cards, dumps
// high cards, and hits a player close to going out with BLOCK / +2. HARD also remembers which colours each rival had to
// draw on, picks colours they lack, holds its +4 for the right moment and challenges +4s it thinks are bluffs.
import {COLORS,isWild,mostColor,points} from './rules.js';

export function decide(R,pi,skill){const me=R.players[pi],hand=me.hand,r=R.r;
 if(R.pending&&R.pendKind==='wild4'&&R.pending===4&&R.last4&&skill>0){const prev=R.players[R.last4.pi];
  // a big hand is more likely to have held the old colour; hard players weigh that, normal ones mostly accept
  const p=skill>=2?Math.min(.75,.15+prev.hand.length*.06):.12;if(!R.playable(pi).length&&r()<p)return{action:'challenge'};}
 const opts=R.playable(pi);if(!opts.length)return{action:'draw'};
 if(R.pending&&skill===0&&r()<.35)return{action:'draw'};
 if(skill===0){const c=opts[(r()*opts.length)|0];return{action:'play',card:c,color:isWild(c)?COLORS[(r()*4)|0]:undefined,target:target(R,pi)};}
 const nx=R.players[R.nextIndex(pi)],danger=nx.hand.length<=2,counts=colorCount(hand);
 let best=null,bv=-1e9;
 for(const c of opts){let v=0;const rest=hand.length-1;
  if(c.kind==='wild')v-=rest<=1?-2:6;
  if(c.kind==='wild4')v-=danger?-12:rest<=1?-2:10;
  if(c.kind==='block'||c.kind==='draw2')v+=danger?9:1.5;
  if(c.kind==='turn')v+=danger&&R.players.length>2?6:1;
  if(R.players.length===2&&(c.kind==='block'||c.kind==='turn')&&rest>1)v+=skill>=2?4:2;     // heads-up these give another turn
  if(c.kind==='num')v+=c.n*.25;
  if(!isWild(c))v+=counts[c.color]*.9;
  if(skill>=2&&!isWild(c)&&nx.missed.has(c.color))v+=3.5;          // they had to draw on this colour before
  if(skill>=2&&R.rules.seven0&&c.kind==='num'&&c.n===7){const t=R.players.filter(q=>q.i!==pi).sort((a,b)=>a.hand.length-b.hand.length)[0];if(t.hand.length<rest-1)v+=6;}
  v+=r()*(skill>=2?.4:1.2);
  if(v>bv){bv=v;best=c;}}
 return{action:'play',card:best,color:isWild(best)?pickColor(R,pi,hand.filter(c=>c!==best),skill):undefined,target:target(R,pi)};}

// after a draw that fits: play it unless it is a PRISM a careful player would rather keep
export function playDrawn(R,pi,card,skill){if(skill===0)return true;if(!isWild(card))return true;const nx=R.players[R.nextIndex(pi)];return card.kind==='wild'?R.players[pi].hand.length<=3:nx.hand.length<=2;}

export function pickColor(R,pi,hand,skill){if(skill===0)return COLORS[(R.r()*4)|0];let c=mostColor(hand,R.r);
 if(skill>=2){const nx=R.players[R.nextIndex(pi)];const counts=colorCount(hand);let bv=-1;for(const k of COLORS){const v=counts[k]*2+(nx.missed.has(k)?2.5:0);if(v>bv){bv=v;c=k;}}}
 return c;}
function target(R,pi){return R.players.filter(q=>q.i!==pi).sort((a,b)=>a.hand.length-b.hand.length)[0].i;}
function colorCount(h){const n={crimson:0,amber:0,jade:0,cobalt:0};for(const c of h)if(!isWild(c))n[c.color]++;return n;}
// remember to say LAST CARD (and how quickly rivals notice when someone forgets)
export const SAY_CHANCE=[.72,.93,1],CATCH_CHANCE=[.25,.55,.9],CATCH_DELAY=[2.2,1.4,.8];
export const handValue=h=>h.reduce((s,c)=>s+points(c),0);
