/* PIXEL ARCADE · Tournament rules: pairing, scoring and standings. Pure functions with no DOM or network, so
   tests/tourney.test.js runs them in Node. The host's browser (js/tour.js) owns one tournament object T and calls
   these as players join, report scores and leave.

   Every match is a SCORE DUEL: both players play the same game from the same random seed and the same round clock,
   and the higher score wins (lower for games marked low). Points: win 2, draw 1, loss 0, bye 2.

   Formats
   - arena  : runs for a set number of minutes. Free players are paired again as soon as they finish, so you play
              as many matches as you can. Two wins in a row light your streak: from then on each win is worth 4
              until you lose or draw. Matches that started before the end still count.
   - swiss  : a set number of rounds. Each round pairs players on the same points, never the same pair twice when
              that can be avoided. An odd player out gets a bye.
   - rr     : round robin. Everyone plays everyone once (circle method).
   - ko     : knockout bracket. Seeds are the join order; the top seeds get the byes. A drawn match goes to the higher
              seed. The last player standing wins.
   Ranking: points, then wins, then total score (or the lowest for low games), then join order. */
(function(root){
'use strict';
const FMT=['arena','swiss','rr','ko'];
const WIN=2,DRAW=1,BYE=2,FIRE_WIN=4,REST=6000;// REST: an arena player gets a few seconds between matches

function create(o){o=o||{};const fmt=FMT.indexOf(o.fmt)>=0?o.fmt:'arena';
 return{code:o.code||'',game:o.game||'',low:!!o.low,fmt,mins:Math.max(1,Math.min(240,o.mins|0||10)),rounds:Math.max(1,Math.min(64,o.rounds|0||3)),
  limit:Math.max(20,o.limit|0||180),max:Math.max(2,Math.min(32,o.max|0||32)),startAt:o.startAt||0,
  ph:'lobby',rnd:0,P:[],M:[],n:0,endAt:0,sched:null};}

/* players: index = seed = join order. A player who comes back with the same name takes their old place. */
function addPlayer(T,id,name){const old=T.P.findIndex(p=>!p.on&&p.name===name);
 if(old>=0){T.P[old].id=id;T.P[old].on=true;return old;}
 if(T.ph!=='lobby'&&T.fmt!=='arena'&&T.fmt!=='swiss')return -1;// round robin and knockout are fixed once they start
 if(T.P.length>=T.max)return -1;
 T.P.push({id,name,pts:0,w:0,d:0,l:0,sum:0,opps:[],streak:0,fire:false,on:true,busy:null,out:false,ready:0,koRound:0});return T.P.length-1;}
function find(T,id){return T.P.findIndex(p=>p.id===id);}
function setOffline(T,i,now){const p=T.P[i];if(!p)return[];p.on=false;const done=[];
 for(const m of T.M)if(!m.res&&(m.a===i||m.b===i)){const side=m.a===i?0:1;m.done[side]=true;m.gone[side]=true;const r=settle(T,m,now);if(r)done.push(r);}
 return done;}

/* ---------- matches ---------- */
function newMatch(T,a,b,rng,now){const m={n:++T.n,a,b,rnd:T.rnd,seed:Math.floor(rng()*2147483647),s:[null,null],done:[false,false],gone:[false,false],res:null,t0:now||0};
 T.M.push(m);if(b<0){byeWin(T,m);}else{T.P[a].busy=m.n;T.P[b].busy=m.n;}return m;}
function byeWin(T,m){const p=T.P[m.a];m.res='bye';p.pts+=BYE;p.w++;p.koRound=T.rnd;}
const beats=(T,x,y)=>T.low?x<y:x>y;
/* report(T, matchNo, playerIndex, score, done): live and final scores from a player */
function report(T,n,i,score,done,now){const m=T.M.find(x=>x.n===n);if(!m||m.res)return null;const side=m.a===i?0:m.b===i?1:-1;if(side<0)return null;
 if(typeof score==='number'&&Number.isFinite(score))m.s[side]=score;if(done)m.done[side]=true;return settle(T,m,now);}
/* a match ends when both players are done; someone who left or never finished loses */
function settle(T,m,now){if(m.res||!m.done[0]||!m.done[1])return null;
 const ok=[!m.gone[0]&&m.s[0]!==null,!m.gone[1]&&m.s[1]!==null];let win=-1;
 if(ok[0]&&ok[1]){if(beats(T,m.s[0],m.s[1]))win=0;else if(beats(T,m.s[1],m.s[0]))win=1;else win=T.fmt==='ko'?(m.a<m.b?0:1):-2;}
 else if(ok[0])win=0;else if(ok[1])win=1;else win=-3;// nobody finished: both lose
 const pa=T.P[m.a],pb=T.P[m.b];[pa,pb].forEach((p,k)=>{p.busy=null;p.ready=(now||0)+REST;p.opps.push(k?m.a:m.b);const sc=m.s[k];if(sc!==null&&ok[k])p.sum+=sc;});
 if(win>=0){const W=win?pb:pa,Lp=win?pa:pb;W.w++;Lp.l++;W.streak++;Lp.streak=0;
  const fire=T.fmt==='arena'&&W.streak>=3;W.pts+=fire?FIRE_WIN:WIN;W.fire=T.fmt==='arena'&&W.streak>=2;Lp.fire=false;
  if(T.fmt==='ko'){Lp.out=true;W.koRound=T.rnd;Lp.koRound=T.rnd-1;}
  m.res=win?'b':'a';m.tie=T.fmt==='ko'&&ok[0]&&ok[1]&&m.s[0]===m.s[1];}
 else if(win===-2){pa.d++;pb.d++;pa.pts+=DRAW;pb.pts+=DRAW;pa.streak=pb.streak=0;pa.fire=pb.fire=false;m.res='d';}
 else{pa.l++;pb.l++;pa.streak=pb.streak=0;pa.fire=pb.fire=false;m.res='x';if(T.fmt==='ko'){pa.out=pb.out=true;}}
 return m;}
/* the result as player i sees it: w win, d draw, l loss, b bye, x nobody finished */
function resultFor(T,m,i){if(m.res==='bye')return'b';if(m.res==='d')return'd';if(m.res==='x')return'l';const mine=m.a===i?'a':'b';return m.res===mine?'w':'l';}
function ptsFor(T,m,i){const r=resultFor(T,m,i);if(r==='b')return BYE;if(r==='d')return DRAW;if(r!=='w')return 0;const p=T.P[i];return T.fmt==='arena'&&p.streak>=3?FIRE_WIN:WIN;}

/* ---------- pairing ---------- */
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
/* pair a list already sorted best first: each takes the next player they have not met, when there is one */
function pairGreedy(T,list){const left=list.slice(),pairs=[];while(left.length>1){const a=left.shift();let k=left.findIndex(b=>T.P[a].opps.indexOf(b)<0);if(k<0)k=0;pairs.push([a,left.splice(k,1)[0]]);}return{pairs,odd:left[0]};}
const byPoints=(T,rng)=>(x,y)=>T.P[y].pts-T.P[x].pts||(rng?rng()-.5:x-y);
function swissRound(T,rng,now){const live=T.P.map((p,i)=>i).filter(i=>T.P[i].on);
 // the bye goes to the lowest-ranked player who has not had one
 let bye=-1;if(live.length%2){const order=live.slice().sort(byPoints(T)).reverse();bye=order.find(i=>!T.M.some(m=>m.res==='bye'&&m.a===i));if(bye===undefined)bye=order[0];}
 const rest=shuffle(live.filter(i=>i!==bye),rng).sort(byPoints(T));const{pairs}=pairGreedy(T,rest);const out=pairs.map(([a,b])=>newMatch(T,a,b,rng,now));
 if(bye>=0)out.push(newMatch(T,bye,-1,rng,now));return out;}
/* circle method: player list padded to even with -1 (a bye); round r rotates everyone but the first */
function rrSchedule(n){const ids=[...Array(n).keys()];if(n%2)ids.push(-1);const N=ids.length,rounds=[];
 for(let r=0;r<N-1;r++){const pr=[];for(let k=0;k<N/2;k++){const a=ids[k],b=ids[N-1-k];pr.push(a<0?[b,a]:[a,b]);}rounds.push(pr);ids.splice(1,0,ids.pop());}return rounds;}
function rrRound(T,rng,now){const pr=T.sched[T.rnd-1]||[];const out=[];
 for(const[a,b]of pr){if(b<0||!T.P[b].on){if(T.P[a].on)out.push(newMatch(T,a,-1,rng,now));}else if(!T.P[a].on)out.push(newMatch(T,b,-1,rng,now));else out.push(newMatch(T,a,b,rng,now));}return out;}
/* knockout: survivors in seed order, top half meets bottom half (1 v last, 2 v second-last); odd top seed sits out */
function koRound(T,rng,now){let alive=T.P.map((p,i)=>i).filter(i=>!T.P[i].out&&T.P[i].on);
 T.P.forEach(p=>{if(!p.on&&!p.out){p.out=true;p.koRound=T.rnd-1;}});
 const out=[];if(T.rnd===1){// first round: enough byes to make the rest a power of two
  let size=1;while(size<alive.length)size*=2;const byes=size-alive.length;alive.slice(0,byes).forEach(i=>out.push(newMatch(T,i,-1,rng,now)));alive=alive.slice(byes);}
 else if(alive.length%2)out.push(newMatch(T,alive.shift(),-1,rng,now));
 while(alive.length>1){const a=alive.shift(),b=alive.pop();out.push(newMatch(T,a,b,rng,now));}return out;}
function arenaPairs(T,rng,now){if(now>T.endAt-20000)return[];// no new matches in the last 20 seconds
 const free=T.P.map((p,i)=>i).filter(i=>{const p=T.P[i];return p.on&&p.busy===null&&now>=p.ready;});if(free.length<2)return[];
 const order=shuffle(free,rng).sort(byPoints(T));const out=[];
 while(order.length>1){const a=order.shift();const last=T.P[a].opps[T.P[a].opps.length-1];let k=order.findIndex(b=>b!==last);if(k<0){if(order.length===1&&free.length===2&&T.P.filter(p=>p.on).length>2)break;k=0;}// wait for someone new when possible
  out.push(newMatch(T,a,order.splice(k,1)[0],rng,now));}
 return out;}

const roundsFor=T=>T.fmt==='rr'?(T.sched?T.sched.length:0):T.fmt==='ko'?Math.ceil(Math.log2(Math.max(2,T.P.length))):T.fmt==='swiss'?T.rounds:0;
/* start(T): returns the first matches (or null if fewer than two players are here) */
function start(T,rng,now){const on=T.P.filter(p=>p.on).length;if(on<2||T.ph!=='lobby')return null;
 // players who left before the start are dropped, so they do not get byes
 T.P=T.P.filter(p=>p.on);T.ph='run';T.rnd=0;
 if(T.fmt==='arena'){T.endAt=now+T.mins*60000;return arenaPairs(T,rng,now);}
 if(T.fmt==='rr')T.sched=rrSchedule(T.P.length);
 return nextRound(T,rng,now);}
function nextRound(T,rng,now){T.rnd++;if(T.fmt==='swiss')return swissRound(T,rng,now);if(T.fmt==='rr')return rrRound(T,rng,now);return koRound(T,rng,now);}
/* pump(T): call about once a second. Times out stuck matches, starts new pairings or rounds, ends the event.
   Returns {matches:[new matches], done:[settled matches], over:bool} */
function pump(T,rng,now){const res={matches:[],done:[],over:false};if(T.ph!=='run')return res;
 for(const m of T.M){if(m.res)continue;if(now-m.t0>(T.limit+90)*1000){m.done=[true,true];const r=settle(T,m,now);if(r)res.done.push(r);}}
 const open=T.M.some(m=>!m.res);
 if(T.fmt==='arena'){if(now>=T.endAt){if(!open){T.ph='done';res.over=true;}}else res.matches=arenaPairs(T,rng,now);return res;}
 if(open)return res;
 const alive=T.P.filter(p=>p.on&&(T.fmt!=='ko'||!p.out)).length;
 if(T.fmt==='ko'?alive<=1:T.rnd>=roundsFor(T)||alive<2){T.ph='done';res.over=true;return res;}
 res.matches=nextRound(T,rng,now);return res;}

/* standings, best first */
function standings(T){const idx=T.P.map((p,i)=>i);
 return idx.sort((x,y)=>{const a=T.P[x],b=T.P[y];
  if(T.fmt==='ko'&&T.ph==='done'){const ra=a.out?a.koRound:99,rb=b.out?b.koRound:99;if(ra!==rb)return rb-ra;}
  return b.pts-a.pts||b.w-a.w||(T.low?a.sum-b.sum:b.sum-a.sum)||x-y;});}
const secsLeft=(T,now)=>T.fmt==='arena'&&T.ph==='run'?Math.max(0,Math.ceil((T.endAt-now)/1000)):0;

const api={FMT,WIN,DRAW,BYE,FIRE_WIN,create,addPlayer,find,setOffline,report,settle,resultFor,ptsFor,start,pump,standings,rrSchedule,roundsFor,secsLeft};
root.PXTour=Object.freeze(api);
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
