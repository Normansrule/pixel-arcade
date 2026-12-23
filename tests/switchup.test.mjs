// SWITCHUP rules + computer players: thousands of simulated hands under every house-rule mix. Checks the deck always
// holds 108 cards, every move the AI picks is legal, hands always finish, scoring adds up, and harder CPUs win more.
// Run: node tests/switchup.test.mjs
import {Round,makeDeck,rng,points,isWild,COLORS} from '../deck/rules.js';
import {decide,playDrawn} from '../deck/ai.js';
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('  FAIL',m);}else console.log('  ok',m);};
const d=makeDeck();ok(d.length===108,'deck has 108 cards');ok(d.filter(c=>c.kind==='wild4').length===4&&d.filter(c=>c.kind==='num'&&c.n===0).length===4,'four +4s and four zeros');
ok(new Set(d.map(c=>c.id)).size===108,'unique ids');
function hand(seed,rules,skills){const r=rng(seed);const R=new Round(skills.map((_,i)=>'P'+i),{rand:r,rules});let moves=0,illegal=0;
 while(!R.over&&moves<3000){moves++;const pi=R.turn,sk=skills[pi];
  // jump-ins from anyone holding the exact card
  if(R.rules.jumpIn&&r()<.2){for(const q of R.players)if(q.i!==pi){const c=q.hand.find(c=>R.canPlay(c,q.i));if(c){R.play(q.i,c,{});break;}}if(R.over)break;}
  const a=decide(R,R.turn,sk);const p=R.turn;
  if(a.action==='challenge'){if(!R.challenge(p))illegal++;continue;}
  if(a.action==='draw'){const ev=R.draw(p);if(!ev){illegal++;break;}const cp=ev.find(e=>e.t==='canplay');if(cp){if(playDrawn(R,p,cp.card,sk)){if(!R.play(p,cp.card,{color:COLORS[0]}))illegal++;}else R.pass(p);}continue;}
  if(R.players[p].hand.length===2&&r()<.9)R.sayLast(p);
  if(!R.play(p,a.card,{color:a.color,target:a.target}))illegal++;
  for(const v of R.catchable())if(r()<.3)R.catch((v+1)%R.players.length,v);
  const total=R.deck.length+R.pile.length+R.players.reduce((s,q)=>s+q.hand.length,0);if(total!==108){illegal+=1000;break;}}
 return{R,moves,illegal};}
const mixes=[{},{stack:false},{seven0:true},{jumpIn:true},{drawPlay:true,stack:false},{seven0:true,jumpIn:true,drawPlay:true}];
for(const rules of mixes){let fin=0,ill=0,mv=0,sc=true;for(let s=1;s<=300;s++){const n=2+(s%3);const{R,moves,illegal}=hand(s*7919,rules,Array.from({length:n},(_,i)=>i%3));
  fin+=R.over?1:0;ill+=illegal;mv+=moves;if(R.over){const w=R.players[R.winner];const exp=R.players.filter(q=>q!==w).reduce((a,q)=>a+q.hand.reduce((b,c)=>b+points(c),0),0);if(w.score!==exp||w.hand.length)sc=false;}}
 ok(fin===300&&ill===0&&sc,`${JSON.stringify(rules)}: 300/300 hands finish (${fin}), no illegal moves (${ill}), scores add up, avg ${(mv/300).toFixed(0)} moves`);}
// harder CPUs win more often heads-up
let w=[0,0];for(let s=1;s<=1500;s++){const{R}=hand(s*104729,{},[0,2]);if(R.over)w[R.winner]++;}
ok(w[1]>w[0]*1.15,`HARD beats EASY heads-up ${w[1]} to ${w[0]}`);
w=[0,0];for(let s=1;s<=1500;s++){for(const sw of[0,1]){const{R}=hand(s*15485863+sw,{},sw?[2,1]:[1,2]);if(R.over)w[(R.winner===1)!==!!sw?1:0]++;}}
ok(w[1]>=w[0]*.97,`HARD holds its own against NORMAL over both seats ${w[1]} to ${w[0]}`);
// challenge: bluffing +4 is punished, an honest one punishes the challenger
{const R=new Round(['A','B','C'],{rand:rng(5)});R.color='crimson';R.pile.push({id:900,color:'crimson',kind:'num',n:5});const A=R.players[R.turn];
 A.hand=[{id:901,color:'wild',kind:'wild4'},{id:902,color:'crimson',kind:'num',n:3},{id:903,color:'jade',kind:'num',n:1}];const pa=R.turn;R.play(pa,A.hand[0],{color:'jade'});
 const ch=R.turn,h0=R.players[ch].hand.length,a0=A.hand.length;const ev=R.challenge(ch);ok(ev&&ev[0].won&&A.hand.length===a0+4&&R.players[ch].hand.length===h0&&R.turn===ch,'caught +4 bluff: the bluffer draws 4, challenger still plays');}
{const R=new Round(['A','B','C'],{rand:rng(6)});R.color='crimson';R.pile.push({id:900,color:'crimson',kind:'num',n:5});const pa=R.turn,A=R.players[pa];
 A.hand=[{id:901,color:'wild',kind:'wild4'},{id:903,color:'jade',kind:'num',n:1}];R.play(pa,A.hand[0],{color:'jade'});const ch=R.turn,h0=R.players[ch].hand.length;const ev=R.challenge(ch);
 ok(ev&&!ev[0].won&&R.players[ch].hand.length===h0+6&&R.turn!==ch,'honest +4 challenged: challenger draws 6 and loses the turn');}
// last card: forgetting gets you caught for 2
{const R=new Round(['A','B'],{rand:rng(9)});const p=R.players[0];p.hand=[{id:950,color:'jade',kind:'num',n:2}];p.said=false;const ev=R.catch(1,0);ok(ev&&p.hand.length===3,'caught without calling LAST CARD: +2');
 p.hand=[{id:951,color:'jade',kind:'num',n:4}];p.said=true;ok(!R.catch(1,0),'called LAST CARD: safe');}
// stacking
{const R=new Round(['A','B','C'],{rand:rng(11),rules:{stack:true}});R.color='amber';R.pile.push({id:960,color:'amber',kind:'num',n:5});const a=R.turn;R.players[a].hand.push({id:961,color:'amber',kind:'draw2'});R.play(a,R.players[a].hand.at(-1));
 const b=R.turn;R.players[b].hand.push({id:962,color:'jade',kind:'draw2'});ok(R.canPlay(R.players[b].hand.at(-1),b),'a +2 answers a +2');R.play(b,R.players[b].hand.at(-1));const c=R.turn,h=R.players[c].hand.length;R.players[c].hand=R.players[c].hand.filter(x=>x.kind!=='draw2');const h1=R.players[c].hand.length;R.draw(c);ok(R.players[c].hand.length===h1+4,'stack of two +2s makes the next player draw 4');}
console.log(bad?`SWITCHUP FAIL ${bad}`:'SWITCHUP PASS');process.exit(bad?1:0);
