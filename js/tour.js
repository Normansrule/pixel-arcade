/* PIXEL ARCADE · Tournaments, as on chess sites: a host picks a game and a format, shares one invite link, and anyone
   who opens it joins the lobby. Pairing, live standings and the results table run by themselves.

   How it works without a game server: the HOST'S BROWSER runs the tournament. Every player links to the host only
   (js/online/link.js, PXLink.hub: the same free signaling server and direct WebRTC links as "Play a friend"); players
   never link to each other, so they only see the host's internet address. The host pairs players (js/online/
   tourney.js), sends each pair a match (game + shared random seed), and players send their scores back. Every match
   is a score duel: both play the same level with the same clock, the higher score wins.
   Limits, said plainly in the lobby: the host has to keep the page open until the end; up to 32 players; a player
   on a strict network may not be able to connect; a player who drops out loses the match they were playing.
   Security: every message goes through PXSafe.parse (strict schemas in js/online/safe.js), chat is rate limited per
   player and relayed as text, and this file builds its interface with createElement/textContent only. */
(function(){
'use strict';
const A=window.A,E=A&&A._e,S=window.PXSafe,CFG=window.PX_ONLINE,TR=window.PXTour,PL=window.PXLink;
if(!A||!E||!S||!CFG||!TR||!PL)return;
const FMTN={arena:'Arena',swiss:'Swiss',rr:'Round robin',ko:'Knockout'};
const FMTD={arena:'Play as many matches as you can before the clock runs out. You are paired again as soon as you finish. Two wins in a row light a streak: each further win is worth double.',
 swiss:'A set number of rounds. Each round pairs players on the same points; nobody meets the same rival twice.',
 rr:'Everyone plays everyone once. Best for 3 to 8 players.',
 ko:'A knockout bracket. Lose once and you are out; the last player standing wins. A tied match goes to the higher seed.'};
const gname=g=>E.tc?E.tc(g.name):g.name;
const gameById=id=>A.games.find(g=>g.id===id);
/* tournaments use the solo cabinets: every match is a score duel on the same seed and clock */
const eligible=g=>!!g&&!g.href&&!g.vs&&!g.typing;
const wall=()=>Date.now();
const clock=s=>{s=Math.max(0,s|0);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const place=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');

/* ---------- what this browser shows (host and players alike) ---------- */
const V={role:null,code:'',game:'',fmt:'arena',ph:'lobby',mins:0,rounds:0,rnd:0,start:-1,left:0,me:-1,max:32,names:[],pts:[],w:[],d:[],l:[],on:[],fire:[],
 match:null,last:null,log:[],note:''};
A.tour=V;
const resetView=()=>Object.assign(V,{role:null,code:'',game:'',ph:'lobby',rnd:0,start:-1,left:0,me:-1,names:[],pts:[],w:[],d:[],l:[],on:[],fire:[],match:null,last:null,note:''});

/* ---------- host: the tournament itself ---------- */
let T=null,HUB=null,rng=null,pumpT=null,stateT=0;
const myName=()=>PL.myName();
function deliver(i,m){const p=T&&T.P[i];if(!p||!p.on)return;if(p.id==='me'){recv(m);return;}const peer=HUB&&HUB.st.peers.get(p.id);if(peer)peer.send(m);}
function everyone(m){if(!T)return;T.P.forEach((p,i)=>deliver(i,m));if(T.P.findIndex(p=>p.id==='me')<0)recv(m);}// a host who only runs the event still sees it
function names(){everyone({t:'tn',names:T.P.map(p=>p.name)});}
function stateFor(i){const startIn=T.ph==='lobby'&&T.startAt?Math.max(0,Math.ceil((T.startAt-wall())/1000)):-1;
 return{t:'ts',code:T.code,game:T.game,fmt:T.fmt,ph:T.ph,mins:T.fmt==='arena'?T.mins:0,rounds:TR.roundsFor(T),rnd:T.rnd,start:Math.min(86400,startIn),left:TR.secsLeft(T,wall()),me:i,max:T.max,
  pts:T.P.map(p=>Math.min(9999,p.pts)),w:T.P.map(p=>Math.min(999,p.w)),d:T.P.map(p=>Math.min(999,p.d)),l:T.P.map(p=>Math.min(999,p.l)),
  on:T.P.map(p=>!p.on?0:T.fmt==='ko'&&p.out?3:p.busy!==null?2:1),fire:T.P.map(p=>p.fire?Math.min(99,p.streak):0)};}
function pushState(){if(!T)return;stateT=wall();T.P.forEach((p,i)=>deliver(i,stateFor(i)));if(T.P.findIndex(p=>p.id==='me')<0)recv(stateFor(-1));}
function sendMatches(ms){for(const m of ms){if(m.b<0){deliver(m.a,{t:'tx',n:m.n,r:'b',pts:TR.BYE});continue;}
  deliver(m.a,{t:'tm',n:m.n,game:T.game,seed:m.seed,opp:T.P[m.b].name,rnd:T.rnd});deliver(m.b,{t:'tm',n:m.n,game:T.game,seed:m.seed,opp:T.P[m.a].name,rnd:T.rnd});}}
function sendResults(ms){for(const m of ms){[m.a,m.b].forEach((i,k)=>{if(i<0)return;const o={t:'tx',n:m.n,r:TR.resultFor(T,m,i),pts:TR.ptsFor(T,m,i)};
  if(m.s[k]!==null)o.my=m.s[k];if(m.s[1-k]!==null)o.opp=m.s[1-k];deliver(i,o);});}}
function hostChat(name,text){everyone(name==='★'?{t:'tc',name:'Host',text,sys:true}:{t:'tc',name,text});}
function hostRecv(id,m){if(!T)return;const i=TR.find(T,id);
 switch(m.t){
  case'hi':{if(i>=0&&T.P[i].on)return;const peer=HUB.st.peers.get(id);const j=TR.addPlayer(T,id,uniqueName(m.name,id));
   if(j<0){if(peer){peer.send({t:'tq',k:T.ph==='lobby'?'full':'started'});setTimeout(()=>HUB.drop(peer,'refused'),800);}return;}
   if(peer)peer.chatB=new S.Bucket(.6,4);names();pushState();hostChat('★',T.P[j].name+' joined.');if(A.uiSfx)A.uiSfx('coin',.3);break;}
  case'tr':{if(i<0)return;const m0=T.M.find(x=>x.n===m.n);const done=TR.report(T,m.n,i,m.s,!!m.done,wall());
   if(m0&&m0.b>=0){const opp=m0.a===i?m0.b:m0.a;deliver(opp,{t:'to',n:m.n,s:m.s,done:!!m.done});}
   if(done){sendResults([done]);pushState();}break;}
  case'chat':{const peer=HUB&&HUB.st.peers.get(id);if(id!=='me'&&(!peer||!peer.chatB||!peer.chatB.take(performance.now())))return;if(i<0)return;hostChat(T.P[i].name,m.text);break;}}}
/* two players with the same name would be confusing (and a rejoin is matched by name), so add a number */
function uniqueName(n,id){const taken=new Set(T.P.filter(p=>p.on&&p.id!==id).map(p=>p.name));if(!taken.has(n))return n;for(let k=2;k<99;k++){const v=S.cleanName(n.slice(0,13)+' '+k);if(!taken.has(v))return v;}return n;}
function pump(){if(!T)return;const t=wall();
 if(T.ph==='lobby'){if(T.startAt&&t>=T.startAt){if(T.P.filter(p=>p.on).length>=2)begin();else{T.startAt=0;hostChat('★','Not enough players yet: the host will press START.');}}else if(t-stateT>2500)pushState();return;}
 if(T.ph!=='run')return;const r=TR.pump(T,rng,t);if(r.done.length)sendResults(r.done);if(r.matches.length){if(T.fmt!=='arena'&&r.matches.length)hostChat('★','Round '+T.rnd+' is starting.');sendMatches(r.matches);}
 if(r.over){hostChat('★','The tournament is over. Final standings are up.');HUB.lock(true);if(A.uiSfx)A.uiSfx('win',.5);}
 if(r.done.length||r.matches.length||r.over||t-stateT>(T.fmt==='arena'?1000:2500))pushState();}
function begin(){if(!T||T.ph!=='lobby')return false;const ms=TR.start(T,rng,wall());if(!ms){ui.flash('Two players are needed to start.');return false;}
 if(T.fmt==='rr'||T.fmt==='ko')HUB.lock(true);// fixed brackets take no late players
 names();hostChat('★',T.fmt==='arena'?'The arena is open for '+T.mins+' minutes. Go!':'Round 1 is starting.');sendMatches(ms);pushState();return true;}
function hostCreate(o){const g=gameById(o.game);if(!eligible(g))return;endAll();
 rng=S.mulberry(S.randomSeed());T=TR.create({fmt:o.fmt,game:g.id,low:!!g.low,limit:A.limitOf(g),mins:o.mins,rounds:o.rounds,max:o.max,startAt:o.startIn?wall()+o.startIn*60000:0});
 V.role='host';V.log=[];V.note='';if(o.play)TR.addPlayer(T,'me',myName());
 HUB=PL.hub({status:t=>{V.note=t;ui.refresh();},
  open:code=>{T.code=code;V.note='';if(!pumpT)pumpT=setInterval(pump,1000);names();pushState();ui.lobby();},
  peer:()=>{},message:(p,m)=>hostRecv(p.id,m),
  gone:(p)=>{const i=TR.find(T,p.id);if(i<0)return;const done=TR.setOffline(T,i,wall());if(done.length)sendResults(done);hostChat('★',T.P[i].name+' left.');if(T.ph==='lobby'&&!T.P[i].pts){T.P.splice(i,1);names();}pushState();},
  fail:t=>{endAll();ui.home(t);}});
 HUB.open(null,o.max);ui.status('Opening your tournament…');}
function endAll(){if(HUB){HUB.broadcast({t:'tq',k:'closed'});HUB.close();}HUB=null;T=null;clearInterval(pumpT);pumpT=null;if(G)G.leave();G=null;leaveMatch();resetView();ui.dock();}

/* ---------- player: link to the host ---------- */
let G=null;
function guestJoin(code){const c=S.cleanRoom(code);if(!c){ui.home('Tournament codes are 6 letters and numbers.');return;}endAll();V.role='guest';V.code=c;
 G=PL.make({status:t=>ui.status(t),linked:()=>{G.send({t:'hi',v:1,name:myName(),app:CFG.app});ui.lobby();},message:recv,
  fail:t=>{endAll();ui.home(t);},lost:t=>{const was=V.ph;leaveMatch(true);const keep=V.names.length;V.role=keep?'gone':null;V.note=was==='done'?'The host closed the tournament.':'Lost the link to the host. '+(t||'');ui.dock();ui.open();}});
 G.join(myName(),c,10000);ui.status('Looking for tournament '+c+'…');}
function toHost(m){if(V.role==='host')hostRecv('me',m);else if(G)G.send(m);}

/* ---------- messages to this browser (from the host, or from itself when hosting) ---------- */
function recv(m){switch(m.t){
 case'tn':V.names=m.names;ui.refresh();break;
 case'ts':{const first=!V.game||(V.ph!==m.ph&&m.ph==='done');Object.assign(V,{code:m.code,game:m.game,fmt:m.fmt,ph:m.ph,mins:m.mins,rounds:m.rounds,rnd:m.rnd,start:m.start,left:m.left,me:m.me,max:m.max,pts:m.pts,w:m.w,d:m.d,l:m.l,on:m.on,fire:m.fire});if(first&&box&&!box.hidden)ui.lobby();else ui.refresh();ui.dock();break;}
 case'tm':startMatch(m);break;
 case'to':{const M=V.match;if(M&&M.n===m.n&&!M.rival.done){M.rival.score=m.s;if(m.done)M.rival.done=true;}break;}
 case'tx':{const M=V.match;V.last={n:m.n,r:m.r,pts:m.pts,my:m.my,opp:m.opp,name:M&&M.n===m.n?M.opp:''};if(M&&M.n===m.n){M.res=m.r;M.rival.done=true;if(m.opp!==undefined)M.rival.score=m.opp;}
  const t={w:'YOU WON +'+m.pts,d:'DRAW +'+m.pts,l:'YOU LOST',b:'BYE +'+m.pts+' (NO RIVAL THIS ROUND)',x:'NO RESULT'}[m.r];if(A.toast&&t)A.toast(t);ui.refresh();break;}
 case'tc':logLine(m.sys?'★':m.name,m.text);break;
 case'tq':V.note={full:'This tournament is full.',started:'This tournament has already started and takes no new players.',closed:'The host closed the tournament.',kicked:'The host removed you.'}[m.k]||'';ui.refresh();if(m.k!=='closed')ui.status(V.note,true);break;}}
function logLine(who,text){V.log.push({who,text});if(V.log.length>60)V.log.shift();ui.chat();if(dockEl&&box&&box.hidden&&who!=='★')dockEl.classList.add('new');}

/* ---------- playing a match ---------- */
const withSim=fn=>{const M=V.match,r=Math.random;if(M)Math.random=M.rand;try{fn();}finally{Math.random=r;}};
function startMatch(m){const g=gameById(m.game);if(!eligible(g))return;leaveMatch();
 V.match={n:m.n,g,opp:m.opp,rnd:m.rnd,seed:m.seed,rand:S.mulberry(m.seed),rival:{score:null,done:false},res:null,meDone:false,started:false};V.last=null;
 if(A.toast)A.toast('MATCH VS '+m.opp.toUpperCase()+' · GET READY');if(A.uiSfx)A.uiSfx('coin',.4);ui.refresh();
 const M=V.match;setTimeout(()=>{if(V.match!==M)return;M.started=true;if(box)box.hidden=true;ui.dock();
  if(window.A.online&&A.online.match&&A._net)A.close();// a friendly match gives way to the tournament
  E.tourOn=1;if(E.state==='hub'||E.cur!==g)A.open(g);
  E.netTick=tick;E.netIn=null;E.onAgain=again;E.netInfo=info;E.netHud=hud;E.sel=0;withSim(()=>E.start());
  if(A.toast)A.toast('TOURNAMENT · VS '+M.opp.toUpperCase());},2600);}
function tick(step){const M=V.match;if(!M){step();return true;}withSim(step);
 if(!E.g)return true;const s=S.cleanScore(E.g.score);
 if(E.state==='play'&&A.t%30===0&&s!==null&&!M.meDone)toHost({t:'tr',n:M.n,s});
 if(E.state==='over'&&!M.meDone){M.meDone=true;toHost({t:'tr',n:M.n,s:s===null?0:s,done:true});}
 return true;}
function again(){const M=V.match;if(M&&!M.res){if(A.toast)A.toast('WAITING FOR '+M.opp.toUpperCase());return true;}A.close();return true;}
function info(){const M=V.match;if(!M||!E.g)return null;const out={label:'TOURNAMENT · VS '+M.opp.toUpperCase().slice(0,12),rival:M.opp,score:M.rival.score,done:M.rival.done};
 out.head=M.res?{w:'YOU WIN!',l:'RIVAL WINS!',d:'DRAW!',b:'BYE',x:'NO RESULT'}[M.res]:M.rival.done?E.g.over:E.g.over;return out;}
function hud(){const M=V.match;if(!M||E.state!=='play')return;const c=A.c;c.save();c.font='700 6.5px "JetBrains Mono",ui-monospace,monospace';c.textBaseline='middle';
 const nm=M.opp.toUpperCase().slice(0,12),sc=M.rival.score===null?'…':String(Math.round(M.rival.score)),t='🏆 '+nm+' '+sc+(M.rival.done?' ✓':''),w=c.measureText(t).width+14;
 c.fillStyle='rgba(8,8,8,.78)';c.fillRect(A.W-w-4,22,w,12);c.fillStyle='#ffc400';c.fillRect(A.W-w-4,22,2,12);c.fillStyle='#f4f2ec';c.textAlign='right';c.fillText(t,A.W-10,28.5);c.restore();}
function leaveMatch(silent){const M=V.match;if(M&&M.started&&!M.meDone&&!silent){M.meDone=true;const s=E.g?S.cleanScore(E.g.score):null;toHost({t:'tr',n:M.n,s:s===null?0:s,done:true});}
 if(E.netTick===tick){E.netTick=E.netIn=E.onAgain=E.netInfo=E.netHud=null;}E.tourOn=0;}
/* leaving the cabinet ends your part of the match: your score so far is sent as final, then the lobby opens */
const oc=A.close;A.close=(...a)=>{const M=V.match,mine=E.netTick===tick;if(mine){leaveMatch();}const r=oc(...a);if(mine&&V.role){V.match=M&&M.res?null:V.match;setTimeout(()=>ui.open(),60);}return r;};

/* ---------- interface (createElement + textContent only) ---------- */
function h(tag,attrs,...kids){const el=document.createElement(tag);if(attrs)for(const k of Object.keys(attrs)){const v=attrs[k];if(v===null||v===undefined||v===false)continue;
 if(k==='class')el.className=v;else if(k==='text')el.textContent=v;else if(k.slice(0,2)==='on')el.addEventListener(k.slice(2),v);else el.setAttribute(k,v===true?'':String(v));}
 for(const c of kids.flat()){if(c===null||c===undefined||c===false)continue;el.append(c instanceof Node?c:document.createTextNode(String(c)));}return el;}
const clear=n=>{while(n.firstChild)n.removeChild(n.firstChild);};
const ui={};let box=null,body=null,dockEl=null,R={};
function ensure(){if(box)return;box=h('div',{class:'board netbox tourbox',hidden:true,role:'dialog','aria-modal':'true','aria-labelledby':'tourTitle'},h('div',{class:'bpanel'},h('h3',{id:'tourTitle',text:'TOURNAMENTS'}),body=h('div',{class:'nb'}),
 h('button',{type:'button',class:'nclose',text:'Close',onclick:()=>ui.hide()})));document.body.appendChild(box);
 box.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')ui.hide();});}
ui.open=()=>{if(!window.RTCPeerConnection){alert('This browser cannot play online.');return;}ensure();box.hidden=false;if(V.role)ui.lobby();else ui.home();const f=box.querySelector('.nhot,input,button');if(f)f.focus();};
ui.hide=()=>{if(box)box.hidden=true;ui.dock();};
ui.status=(t,back)=>{ensure();box.hidden=false;R={};clear(body);body.append(h('p',{class:'nmsg',text:t}),h('div',{class:'nrow'},h('button',{type:'button',text:back?'Back':'Cancel',onclick:()=>{endAll();ui.home();}})));};
ui.flash=t=>{if(R.err)R.err.textContent=t;};
function nameRow(){const inp=h('input',{class:'ninp',type:'text',maxlength:S.NAME_MAX,autocomplete:'nickname',spellcheck:'false','aria-label':'Your name'});inp.value=myName();
 inp.addEventListener('change',()=>{inp.value=PL.setName(inp.value)||myName();});return h('label',{class:'nlab'},'Your name ',inp);}
const sel=(label,opts,val)=>{const s=h('select',{class:'ninp','aria-label':label});opts.forEach(([v,t])=>{const o=h('option',{value:v,text:t});if(String(v)===String(val))o.selected=true;s.append(o);});return h('label',{class:'tsel'},h('span',{text:label}),s);};
ui.home=msg=>{ensure();box.hidden=false;R={};clear(body);
 const code=h('input',{class:'ninp ncode',type:'text',maxlength:200,autocomplete:'off',autocapitalize:'characters',spellcheck:'false',placeholder:'K7QF2M or a link','aria-label':'Tournament code or invite link'});
 const join=()=>{const iv=A.readInvite?A.readInvite(code.value):{code:S.cleanRoom(code.value)};if(!iv.code){R.err.textContent='Paste the invite link, or type the 6-letter code.';return;}guestJoin(iv.code);};
 code.addEventListener('keydown',e=>{if(e.key==='Enter')join();});
 let pick=eligible(E.cur)?E.cur:A.games.find(g=>eligible(g)&&/snake|block|melon|helix/i.test(g.name))||A.games.find(eligible);
 const q=h('input',{class:'ninp',type:'search',maxlength:30,placeholder:'Search games',spellcheck:'false','aria-label':'Search games'}),list=h('div',{class:'ngames tgames',role:'listbox','aria-label':'Game'}),chosen=h('b',{class:'tpick'});
 const fill=()=>{clear(list);const t=S.cleanText(q.value,30).toLowerCase();let n=0;for(const g of A.games){if(!eligible(g)||t&&g.name.toLowerCase().indexOf(t)<0&&g.cat.toLowerCase().indexOf(t)<0)continue;
  list.append(h('button',{type:'button',role:'option',class:'ngame'+(g===pick?' on':''),'aria-selected':g===pick?'true':'false',onclick:()=>{pick=g;chosen.textContent=gname(g)+' · '+A.limitOf(g)/60+' min a match';fill();}},h('b',{text:gname(g)}),h('small',{text:g.cat.toUpperCase()+' · '+Math.round(A.limitOf(g)/60*10)/10+' MIN'})));if(++n>=48)break;}
  if(!n)list.append(h('p',{text:'No game matches that search.'}));};
 q.addEventListener('input',fill);chosen.textContent=gname(pick)+' · '+Math.round(A.limitOf(pick)/60*10)/10+' min a match';fill();
 let fmt='arena';const desc=h('p',{class:'nsmall tdesc',text:FMTD.arena}),chips=h('div',{class:'tchips',role:'radiogroup','aria-label':'Format'});
 const mins=sel('Arena length',[[5,'5 minutes'],[10,'10 minutes'],[15,'15 minutes'],[30,'30 minutes'],[60,'60 minutes']],10),rounds=sel('Rounds',[[3,'3 rounds'],[4,'4 rounds'],[5,'5 rounds'],[7,'7 rounds']],4);
 const drawChips=()=>{clear(chips);Object.keys(FMTN).forEach(k=>chips.append(h('button',{type:'button',role:'radio','aria-checked':k===fmt?'true':'false',class:k===fmt?'on':'',text:FMTN[k],onclick:()=>{fmt=k;desc.textContent=FMTD[k];mins.hidden=k!=='arena';rounds.hidden=k!=='swiss';drawChips();}})));};
 drawChips();rounds.hidden=true;
 const start=sel('Start',[[0,'When I press START'],[2,'In 2 minutes'],[5,'In 5 minutes'],[10,'In 10 minutes'],[30,'In 30 minutes'],[60,'In 1 hour']],0),max=sel('Players',[[4,'Up to 4'],[8,'Up to 8'],[16,'Up to 16'],[32,'Up to 32']],16);
 const play=h('input',{type:'checkbox',checked:true});
 R.err=h('p',{class:'nmsg nerr',role:'alert'});
 body.append(nameRow(),
  h('div',{class:'njoin'},h('b',{text:'Join a tournament'}),h('p',{text:'Open the invite link, or paste it (or the code) here.'}),h('div',{class:'nrow'},code,h('button',{type:'button',class:'nhot',text:'JOIN',onclick:join}))),
  h('details',{class:'tcreate',open:true},h('summary',null,h('b',{text:'Host a tournament'})),
   h('p',{class:'nsmall',text:'1 · Game'}),chosen,q,list,
   h('p',{class:'nsmall',text:'2 · Format'}),chips,desc,h('div',{class:'tgrid'},mins,rounds,start,max),
   h('label',{class:'tcheck'},play,' I play too (untick to only run it)'),
   h('button',{type:'button',class:'nhot nbig',onclick:()=>{const v=x=>+x.querySelector('select').value;hostCreate({game:pick.id,fmt,mins:v(mins),rounds:v(rounds),startIn:v(start),max:v(max),play:play.checked});}},h('b',{text:'CREATE TOURNAMENT'}),h('small',{text:'You get an invite link anyone can open to join'}))),
  R.err,h('p',{class:'bnote',text:'No accounts and no paid server: the host\'s browser runs the tournament and every player links to it directly. Keep the host page open until the end.'}));
 if(msg)R.err.textContent=msg;};

/* lobby: built once, then ui.refresh() updates the parts that change */
ui.lobby=()=>{ensure();if(box.hidden)return ui.dock();clear(body);R={};const host=V.role==='host';
 R.head=h('div',{class:'thead'});R.note=h('p',{class:'nmsg tnote'});
 const link=V.code&&A.inviteLink?A.inviteLink('tour',V.code):'';
 if(link&&V.ph!=='done'){const lk=h('input',{class:'ninp nlink',type:'text',readonly:true,'aria-label':'Invite link'});lk.value=link;lk.addEventListener('focus',()=>lk.select());
  R.share=h('div',{class:'tshare'},h('button',{type:'button',class:'nhot',onclick:async e=>{const b=e.currentTarget,r=A.shareLink?await A.shareLink(link,'Join my PIXEL ARCADE tournament'):'';if(r)b.textContent=r;setTimeout(()=>{b.textContent='SHARE INVITE LINK';},2500);},text:'SHARE INVITE LINK'}),lk,h('span',{class:'tcode',text:'Code '+V.code.slice(0,3)+' '+V.code.slice(3)}));}
 R.act=h('div',{class:'nrow tact'});R.mine=h('div',{class:'tmine','aria-live':'polite'});R.table=h('table',{class:'ttable'});R.podium=h('div',{class:'tpod'});R.err=h('p',{class:'nmsg nerr',role:'alert'});
 R.log=h('div',{class:'nlog','aria-live':'polite'});const inp=h('input',{class:'ninp',type:'text',maxlength:S.CHAT_MAX,autocomplete:'off','aria-label':'Chat message',placeholder:'Say something…'});
 let myB=new S.Bucket(.6,4);const say=()=>{const t=S.cleanChat(inp.value);if(!t)return;if(!myB.take(performance.now())){logLine('★','Slow down a little.');return;}toHost({t:'chat',text:t});inp.value='';};
 inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();say();}});inp.addEventListener('keyup',e=>e.stopPropagation());
 body.append(R.head,R.share||'',R.note,R.mine,R.podium,R.act,R.err,h('div',{class:'twrap'},R.table),h('div',{class:'nchat'},R.log,h('div',{class:'nrow'},inp,h('button',{type:'button',text:'Send',onclick:say}))),
  h('p',{class:'bnote',text:host?'Your browser runs this tournament: keep this page open until the results, or it ends for everyone. Players on some strict networks (some schools, offices, mobile data) may not be able to connect.':'The host\'s browser runs this tournament; if the host leaves, it ends. Each match is a score duel: you and your rival play the same level with the same clock, and the higher score wins.'}));
 ui.refresh();ui.chat();};
ui.refresh=()=>{ui.dock();if(!box||box.hidden||!R.head)return;const host=V.role==='host',g=gameById(V.game);
 clear(R.head);R.head.append(h('b',{class:'tgame',text:g?gname(g):'…'}),h('span',{class:'tfmt',text:FMTN[V.fmt]+(V.fmt==='arena'?' · '+V.mins+' min':V.rounds?' · '+V.rounds+' rounds':'')}),
  h('span',{class:'tph '+V.ph,text:V.ph==='lobby'?(V.start>0?'STARTS IN '+clock(V.start):'WAITING FOR PLAYERS'):V.ph==='run'?(V.fmt==='arena'?'LIVE · '+clock(V.left)+' LEFT':'LIVE · ROUND '+V.rnd+(V.rounds?' OF '+V.rounds:'')):'FINISHED'}));
 R.note.textContent=typeof V.note==='string'?V.note:'';
 // your match
 const M=V.match,L=V.last;
 swap(R.mine,[V.ph,V.me,M&&M.n,M&&M.res,M&&M.started,E.state==='hub',L&&L.n,V.on[V.me]].join('|'),()=>{
 if(V.ph==='run'&&V.me>=0){if(M&&!M.res)R.mine.append(h('p',null,h('b',{text:'Your match: '}),'vs '+M.opp+(M.started?' · playing':' · starting…')),M.started&&E.state==='hub'?h('button',{type:'button',class:'nhot',text:'BACK TO THE GAME',onclick:()=>{ui.hide();A.open(M.g);E.netTick=tick;E.netIn=null;E.onAgain=again;E.netInfo=info;E.netHud=hud;E.tourOn=1;E.sel=0;withSim(()=>E.start());}}):'');
  else if(L)R.mine.append(h('p',null,h('b',{text:{w:'You won',d:'Draw',l:'You lost',b:'Bye',x:'No result'}[L.r]+(L.pts?' · +'+L.pts+' points':'')}),L.name?' vs '+L.name+(L.my!==undefined&&L.opp!==undefined?' ('+Math.round(L.my)+' to '+Math.round(L.opp)+')':''):'',' · '+(V.fmt==='arena'?'next rival soon…':'next round when everyone finishes…')));
  else R.mine.append(h('p',{text:V.on[V.me]===3?'You are out of the bracket. Stay to watch the final!':'Waiting for your pairing…'}));}});
 // host controls
swap(R.act,V.role+V.ph,()=>{if(host&&V.ph==='lobby')R.act.append(h('button',{type:'button',class:'nhot',text:'START NOW',onclick:()=>{if(!begin())R.err.textContent='Two players are needed to start.';else R.err.textContent='';}}));
 if(V.ph==='done')R.act.append(h('button',{type:'button',text:'Copy results',onclick:async e=>{try{await navigator.clipboard.writeText(resultsText());e.target.textContent='Copied';}catch(_){e.target.textContent='Copy failed';}}}));
 R.act.append(h('button',{type:'button',text:host?(V.ph==='done'?'Close tournament':'End tournament'):'Leave',onclick:()=>{if(host&&V.ph!=='done'&&!confirmEnd())return;endAll();ui.home();}}));});
 // podium
 const order=rank();swap(R.podium,V.ph+order.join(',')+V.pts.join(','),()=>{if(V.ph==='done'&&order.length){R.podium.append(...order.slice(0,3).map((i,k)=>h('div',{class:'tp tp'+(k+1)},h('i',{text:['🥇','🥈','🥉'][k]}),h('b',{text:V.names[i]||'?'}),h('small',{text:V.pts[i]+' pts'}))));
  if(V.me>=0)R.podium.append(h('p',{class:'nmsg',text:'You finished '+place(order.indexOf(V.me)+1)+' of '+order.length+'.'}));}});
 // table
 clear(R.table);R.table.append(h('thead',null,h('tr',null,h('th',{text:'#'}),h('th',{text:'Player'}),h('th',{text:'Pts'}),h('th',{text:'W'}),h('th',{text:'D'}),h('th',{text:'L'}))));
 const tb=h('tbody');order.forEach((i,k)=>{const st=V.on[i];tb.append(h('tr',{class:(i===V.me?'me ':'')+(st===0?'off':st===3?'outk':'')},h('td',{text:String(k+1)}),
  h('td',null,h('span',{class:'tdot s'+st,title:['Offline','Ready','Playing','Knocked out'][st]||''}),V.names[i]||'…',V.fire[i]>=2?h('span',{class:'tfire',title:'Win streak',text:' 🔥'+V.fire[i]}):''),
  h('td',{text:String(V.pts[i])}),h('td',{text:String(V.w[i])}),h('td',{text:String(V.d[i])}),h('td',{text:String(V.l[i])})));});
 if(!order.length)tb.append(h('tr',null,h('td',{colspan:6,text:'Nobody yet. Share the invite link!'})));R.table.append(tb);
 R.table.parentNode&&(R.table.parentNode.dataset.n=order.length+' / '+V.max+' players');};
/* rebuild a part only when what it shows has changed, so buttons stay put under the pointer */
const swap=(el,key,build)=>{if(el.dataset.k===key)return;el.dataset.k=key;clear(el);build();};
function rank(){return V.pts.map((_,i)=>i).sort((x,y)=>V.pts[y]-V.pts[x]||V.w[y]-V.w[x]||x-y);}
function resultsText(){const g=gameById(V.game);return'PIXEL ARCADE tournament · '+(g?gname(g):V.game)+' · '+FMTN[V.fmt]+'\n'+rank().map((i,k)=>(k+1)+'. '+V.names[i]+' · '+V.pts[i]+' pts ('+V.w[i]+'W '+V.d[i]+'D '+V.l[i]+'L)').join('\n');}
const confirmEnd=()=>window.confirm('End the tournament for everyone?');
ui.chat=()=>{if(!R.log)return;clear(R.log);V.log.slice(-30).forEach(l=>R.log.append(h('p',{class:l.who==='★'?'sys':''},l.who==='★'?null:h('b',{text:l.who+': '}),l.text)));R.log.scrollTop=R.log.scrollHeight;};
/* a small dock while you are in a tournament and the panel is closed */
ui.dock=()=>{const on=!!V.role&&(!box||box.hidden);if(!dockEl){if(!on)return;dockEl=h('button',{type:'button',class:'ndock tdock',onclick:()=>{dockEl.classList.remove('new');ui.open();}});document.body.appendChild(dockEl);}
 dockEl.hidden=!on||E.state==='play';if(!on)return;const order=rank(),me=order.indexOf(V.me);
 dockEl.textContent='🏆 '+(V.ph==='lobby'?'TOURNAMENT LOBBY · '+V.names.length+' in':V.ph==='done'?'RESULTS':(me>=0?place(me+1)+' · '+V.pts[V.me]+' pts':'LIVE')+(V.fmt==='arena'&&V.ph==='run'?' · '+clock(V.left):''));};
A.tourOpen=()=>ui.open();
A.tourJoin=code=>{ensure();box.hidden=false;guestJoin(code);};
A._tour={get T(){return T;},V,begin,hostCreate,guestJoin,recv,endAll};// test hooks

/* invite links: #tour=CODE shows a JOIN card that presses itself after 5 seconds (Cancel stops it) */
function invite(code){ensure();box.hidden=false;R={};clear(body);let n=5;const btn=h('button',{type:'button',class:'nhot nbig',onclick:()=>{clearInterval(cd);guestJoin(code);}},h('b',{text:'JOIN THE TOURNAMENT'}),h('small',{text:'Joining in '+n+'…'}));
 const stop=()=>{clearInterval(cd);const s=btn.querySelector('small');if(s)s.textContent='Press to join';};
 body.append(h('p',{class:'nkick',text:'🏆 You are invited to a tournament!'}),h('div',{class:'nroom',text:code.slice(0,3)+' '+code.slice(3)}),nameRow(),btn,h('div',{class:'nrow'},h('button',{type:'button',text:'Cancel',onclick:()=>{stop();ui.home();}})));
 const nm=body.querySelector('.nlab input');if(nm)nm.addEventListener('focus',stop);
 const cd=setInterval(()=>{if(box.hidden){clearInterval(cd);return;}n--;const s=btn.querySelector('small');if(s)s.textContent='Joining in '+n+'…';if(n<=0){clearInterval(cd);guestJoin(code);}},1000);btn.focus();}
const fromHash=()=>{const m=location.hash.match(/^#tour=([A-Za-z0-9-]{6,9})$/);if(!m)return;try{history.replaceState(null,'',location.pathname+location.search);}catch(_){}
 const c=S.cleanRoom(m[1]);if(!c||V.role&&V.role!=='gone')return;if(!window.RTCPeerConnection){ui.open();return;}invite(c);};
addEventListener('beforeunload',e=>{if(V.role==='host'&&V.ph!=='done'&&T&&T.P.some(p=>p.id!=='me'&&p.on)){e.preventDefault();e.returnValue='';}});
const boot=()=>{const b=document.getElementById('tourBtn');if(b)b.onclick=e=>{e.preventDefault();ui.open();};fromHash();addEventListener('hashchange',fromHash);};
if(typeof document!=='undefined')document.readyState==='loading'?document.addEventListener('DOMContentLoaded',boot):boot();
})();
