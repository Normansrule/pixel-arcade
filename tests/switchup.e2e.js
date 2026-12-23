/* SWITCHUP card table: a full match against three CPUs plays through hands, the hand tally, and the results screen
   with no errors; your moves (play, wild colour pick, draw and keep, LAST CARD, catch) work through the same calls the
   buttons use; cards on the table match the rules state. Run: node tests/switchup.e2e.js */
const { chromium } = require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'..');
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const PORT=8176;
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(PORT);
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errs.push('HTTP '+r.status()+' '+r.url());});
 const bad=[];const ok=(c,m)=>{if(!c){bad.push(m);console.log('  FAIL',m);}else console.log('  ok',m);};
 await p.goto(`http://127.0.0.1:${PORT}/deck/`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>window.SWITCHUP&&SWITCHUP.state==='menu',null,{timeout:90000});
 const d=await p.evaluate(()=>{SWITCHUP.start({cpus:3,diff:1,target:200,clock:600,stack:true,seven0:false,jumpIn:false,drawPlay:false});SWITCHUP.skipDeal();const R=SWITCHUP.R;
  return{state:SWITCHUP.state,hands:R.players.map(p=>p.hand.length),pile:R.pile.length,meshes:SWITCHUP.meshes.size,deck:R.deck.length};});
 ok(d.state==='play'&&d.hands.every(n=>n===7)&&d.pile===1&&d.meshes===29,'deal: 7 cards each, one face up, 29 cards on the table '+JSON.stringify(d));
 // your moves through the button calls
 const mv=await p.evaluate(()=>{const S=SWITCHUP,R=S.R,out={};let guard=0;while(R.turn!==0&&guard++<400)S.step(1/30,10);
  const me=R.players[0];me.hand.push({id:2000,color:'wild',kind:'wild',n:undefined});out.before=me.hand.length;S.tryPlay(me.hand.at(-1));out.picker=!!S.G.picker;S.pick('jade');out.color=R.color;out.after=me.hand.length;S.step(1/30,40);
  guard=0;while(R.turn!==0&&guard++<400)S.step(1/30,10);const h0=me.hand.length;S.myDraw();out.drew=me.hand.length-h0;if(R.drewThisTurn){S.myDraw();out.kept=R.turn!==0;}else out.kept=true;
  // LAST CARD and catching
  me.hand.splice(1);me.said=false;S.myLast();out.said=me.said;const cpu=R.players[1];const c1=cpu.hand.length;cpu.hand.splice(1);cpu.said=false;const n1=cpu.hand.length;S.myCatch();out.caught=cpu.hand.length-n1;return out;});
 ok(mv.picker&&mv.color==='jade'&&mv.after===mv.before-1,'PRISM opens the colour picker and sets the colour '+JSON.stringify(mv));ok(mv.drew>=1&&mv.kept,'draw, then keep the drawn card');ok(mv.said,'LAST CARD call registers');ok(mv.caught===2,'catching a rival who forgot costs them 2');
 // let a match play out with the computer making your moves too
 const m=await p.evaluate(async()=>{const AI=await import('./ai.js');const S=SWITCHUP;S.start({cpus:3,diff:2,target:200,clock:600});let hands=0,lastHand=0,ticks=0,bad108=0;
  while(S.state!=='over'&&ticks++<60000){const R=S.R;
   if(S.state==='play'&&R.turn===0&&!S.G.picker&&S.G.wait<=0){const me=R.players[0];if(me.hand.length===2)S.myLast();
    if(R.drewThisTurn&&R.drawnCard){if(!S.tryPlay(R.drawnCard))S.myDraw();}else{const a=AI.decide(R,0,1);if(a.action==='draw')S.myDraw();else if(a.action==='challenge')S.myChallenge();else S.tryPlay(a.card);}
    if(S.G.picker){S.pick(S.G.picker.kind==='color'?(a=>a)(['crimson','amber','jade','cobalt'][ticks%4]):1);}}
   S.step(1/20,1);if(S.G.hand!==lastHand){lastHand=S.G.hand;hands++;}
   if(S.state==='play'){const t=R.deck.length+R.pile.length+R.players.reduce((s,q)=>s+q.hand.length,0);if(t!==108)bad108++;}}
  return{state:S.state,hands,ticks,bad108,scores:S.G.scores,res:document.getElementById('o-res').textContent,rows:document.querySelectorAll('#o-stats tr').length};});
 ok(m.state==='over'&&m.rows>8,'match reaches the results screen: '+m.res+' after '+m.hands+' hands, scores '+m.scores.join('/'));ok(m.bad108===0,'108 cards accounted for every frame');ok(Math.max(...m.scores)>=200,'winner reached the target');
 // time limit ends the match after the current hand
 const t=await p.evaluate(()=>{const S=SWITCHUP;S.start({cpus:1,diff:0,target:500,clock:360});S.skipDeal();S.G.clock=0.05;S.step(1/30,3);const R=S.R;const w=R.players[1];w.hand.splice(1);w.said=true;let g=0;
  while(S.state==='play'&&g++<4000){if(R.turn===0){S.myDraw();if(R.drewThisTurn)S.myDraw();}S.step(1/20,1);}let k=0;while(S.state==='handover'&&k++<400)S.step(1/20,1);return{state:S.state,timeUp:S.G.timeUp};});
 ok(t.state==='over'&&t.timeUp,'clock running out ends the match at the end of the hand '+JSON.stringify(t));
 ok(!errs.length,'no page errors '+errs.slice(0,4).join(' | '));
 await b.close();srv.close();console.log(bad.length?'SWITCHUP E2E FAIL '+bad.length:'SWITCHUP E2E PASS');process.exit(bad.length?1:0);})();
