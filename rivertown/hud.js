// RIVERTOWN — HUD: tool dock with flyouts, view overlays, demand and utility meters, goals, the advisor ticker,
// budget and inspector panels, toasts, banners and floating world markers.
import {$,toast} from '../js/kit3d/ui.js';
import {SERV,RES,COM,IND,BLD,ROAD,ZONES,POP_R,JOB_C,JOB_I,COST} from './defs.js';
import {W,H,idx} from './map.js';
import {fmt,money,clamp} from './util.js';

const I=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
export const ICON={
 road:I('<path d="M6 3v18M18 3v18M12 4v3M12 10.5v3M12 17v3"/>'),
 res:I('<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>'),
 com:I('<path d="M4 10h16v10H4z"/><path d="M3 10l2-5h14l2 5"/><path d="M8 20v-6h4v6M15 13h3"/>'),
 ind:I('<path d="M3 20V10l5 3v-3l5 3V6h3v14z"/><path d="M17 20V4h3v16M2 20h20"/>'),
 power:I('<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>'),
 water:I('<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/>'),
 serv:I('<path d="M3 9l9-5 9 5M5 9v10M9.5 9v10M14.5 9v10M19 9v10M3 20h18"/>'),
 park:I('<path d="M12 21v-6"/><path d="M12 3a6 6 0 016 6c0 3-3 5-6 5s-6-2-6-5a6 6 0 016-6z"/>'),
 lm:I('<circle cx="12" cy="10" r="6.5"/><path d="M12 3.5v13M5.5 10h13M8 15l-3 6h14l-3-6"/>'),
 doze:I('<path d="M4 4h16v16H4z"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>'),
 undo:I('<path d="M9 6L4 11l5 5"/><path d="M4 11h10a6 6 0 016 6v1"/>'),
 inspect:I('<path d="M5 3l14 7-6 2-2 6z"/>'),
 flame:'<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4 1-6 1-9z"/></svg>'};
export const TOOLS=[
 {id:'road',key:'1',code:'Digit1',name:'ROAD',drag:'line'},
 {id:'res',key:'2',code:'Digit2',name:'HOMES',zone:RES,drag:'rect'},
 {id:'com',key:'3',code:'Digit3',name:'SHOPS',zone:COM,drag:'rect'},
 {id:'ind',key:'4',code:'Digit4',name:'INDUSTRY',zone:IND,drag:'rect'},
 {sep:1},
 {id:'power',key:'5',code:'Digit5',name:'POWER',group:['wind','coal','solar']},
 {id:'water',key:'6',code:'Digit6',name:'WATER',group:['water','pump']},
 {id:'serv',key:'7',code:'Digit7',name:'SERVICES',group:['school','clinic','police','fire']},
 {id:'park',key:'8',code:'Digit8',name:'PARKS',group:['park','plaza','bigpark']},
 {id:'lm',key:'9',code:'Digit9',name:'LANDMARK',group:['wheel','stadium','uni','tower']},
 {sep:1},
 {id:'doze',key:'B',code:'KeyB',name:'BULLDOZE',drag:'rect'},
 {id:'undo',key:'^Z',code:'',name:'UNDO',act:1},
 {id:'inspect',key:'Esc',code:'Escape',name:'INSPECT'}];
export const VIEWS=[['','OFF','#ccc'],['lv','LAND VALUE','#3fb878'],['poll','POLLUTION','#c8a040'],['crime','CRIME','#d8402a'],['traffic','TRAFFIC','#e7702a'],['power','POWER','#f0c020'],['edu','SCHOOLS','#ff4d00'],['health','HEALTH','#ff4d00'],['police','POLICE','#ff4d00'],['fire','FIRE','#ff4d00'],['park','PARKS','#ff4d00']];

export const GOALS=[
 ['Drag a road out of the highway tunnel',(C,s,g)=>clamp((g.myRoads-5)/4,0,1),300],
 ['Zone 12 homes beside your road (2)',C=>C.counts[RES]/12,300],
 ['Power up: build a wind turbine (5)',C=>C.powCap>0?1:0,400],
 ['Zone 8 industry lots for jobs (4)',C=>C.counts[IND]/8,300],
 ['Zone 8 shop lots (3)',C=>C.counts[COM]/8,300],
 ['Reach 150 citizens',C=>C.pop/150,500],
 ['Build a water tower (6)',C=>C.watCap>0?1:0,400],
 ['Open a park (8)',(C,s,g)=>g.has('park','plaza','bigpark')?1:0,300],
 ['Reach 500 citizens',C=>C.pop/500,600],
 ['Build a school (7)',(C,s,g)=>g.has('school')?1:0,500],
 ['Build a fire station (7)',(C,s,g)=>g.has('fire')?1:0,400],
 ['Reach 1,000 citizens',C=>C.pop/1000,800],
 ['Build a landmark (9)',C=>C.lms.length?1:0,1500],
 ['Reach 2,500 citizens',C=>C.pop/2500,1500],
 ['Get happiness above 70%',C=>C.happy/70,1000],
 ['Reach 5,000 citizens',C=>C.pop/5000,2500],
 ['Reach 8,000 citizens',C=>C.pop/8000,3000],
 ['Build all four landmarks',C=>C.lms.length/4,5000],
 ['Reach 12,000 citizens',C=>C.pop/12000,4000]];

export class Hud{
 constructor(g){this.g=g;this.tool='inspect';this.sub={};this.view='';this.tipCD={};this.tickT=0;this.lastTip='';
  const dock=$('dock');dock.innerHTML='';for(const t of TOOLS){if(t.sep){const d=document.createElement('div');d.className='tool sep';dock.appendChild(d);continue;}
   const b=document.createElement('button');b.className='tool'+(t.id==='doze'?' dz':'');b.dataset.id=t.id;b.innerHTML=ICON[t.id]+`<span>${t.name}</span><kbd>${t.key}</kbd>`;b.title=t.name+' ('+t.key+')';
   b.onclick=()=>{g.snd.play('click');if(t.act)g.undo();else this.pick(t.id===this.tool&&t.group?t.id:t.id,t.group&&this.tool===t.id?'cycle':null);};dock.appendChild(b);}
  for(const t of TOOLS)if(t.group)this.sub[t.id]=t.group[0];
  const ov=$('ovl');ov.innerHTML='';const head=document.createElement('button');head.className='vh';head.onclick=()=>{g.snd.play('click');ov.classList.toggle('open');};ov.appendChild(head);this.vhead=head;
  const vl=document.createElement('div');vl.className='vl';ov.appendChild(vl);
  for(const[k,n,c]of VIEWS){const b=document.createElement('button');b.dataset.v=k;b.innerHTML=`<u style="background:${c}"></u>${n}`;b.onclick=()=>{g.snd.play('click');this.setView(k);ov.classList.remove('open');};vl.appendChild(b);}
  this.setView('');this.pick('road');}
 tdef(id=this.tool){return TOOLS.find(t=>t.id===id);}
 // current build definition (service id) for placement tools
 def(){const t=this.tdef();return t&&t.group?this.sub[t.id]:null;}
 pick(id,cycle){const g=this.g,t=this.tdef(id);if(!t)return;
  if(cycle==='cycle'&&t.group){const L=t.group,i=L.indexOf(this.sub[id]);this.sub[id]=L[(i+1)%L.length];}
  this.tool=id;document.querySelectorAll('.tool').forEach(b=>b.classList.toggle('on',b.dataset.id===id));document.body.classList.toggle('inspect',id==='inspect');
  this.flyout();g.onTool();if(t.group){const D=SERV[this.sub[id]];this.autoView(D.cov||'');}else if(id==='inspect'||id==='doze')this.autoView('');else this.autoView('');}
 autoView(k){this.setView(this.userView||k,true);}
 setView(k,auto){if(!auto)this.userView=k;this.view=k;document.querySelectorAll('#ovl .vl button').forEach(b=>b.classList.toggle('on',b.dataset.v===(k||'')));if(this.vhead){const V=VIEWS.find(v=>v[0]===(k||''));this.vhead.innerHTML=`<u style="background:${V[2]}"></u>VIEW · ${V[1]} ▾`;this.vhead.classList.toggle('on',!!k);}this.g.c3.setOverlay(k,0);}
 flyout(){const f=$('flyout'),t=this.tdef();document.body.classList.toggle('fly',!!(t&&t.group));if(!t||!t.group){f.hidden=true;return;}f.hidden=false;f.innerHTML='';const C=this.g.sim.cities[0];
  for(const id of t.group){const D=SERV[id],lock=D.unlock&&C.peakPop<D.unlock,built=D.lm&&C.lms.includes(id);const b=document.createElement('button');
   b.className='item'+(this.sub[t.id]===id?' on':'')+(lock||built?' lock':'')+(!lock&&C.funds<D.cost?' poor':'');b.dataset.id=id;
   b.innerHTML=`<b>${D.name}</b><span>${D.blurb}</span><i>${built?'BUILT ✓':lock?'🔒 '+fmt(D.unlock)+' CITIZENS':money(D.cost)+(D.up?' · '+money(D.up)+'/mo':'')}</i>`;
   b.onclick=()=>{this.g.snd.play('click');this.sub[t.id]=id;this.flyout();this.autoView(D.cov||'');this.g.onTool();};f.appendChild(b);}
  // locks read as text on platforms without emoji
  f.querySelectorAll('i').forEach(i=>i.textContent=i.textContent.replace('🔒','LOCKED ·'));}
 refreshFly(){if(!$('flyout').hidden){const t=this.tdef();if(t&&t.group){const C=this.g.sim.cities[0];const sig=t.group.map(id=>(SERV[id].unlock&&C.peakPop<SERV[id].unlock?1:0)+(C.funds<SERV[id].cost?2:0)+(C.lms.includes(id)?4:0)).join();if(sig!==this.flySig){this.flySig=sig;this.flyout();}}}}
 // ---------- per frame text ----------
 update(dt){const g=this.g,s=g.sim,C=s.cities[0],R=s.cities[1];
  $('h-pop').textContent=fmt(C.pop);$('h-cash').textContent=money(C.funds);$('st-cash').classList.toggle('neg',C.funds<0);
  const net=C.ledger?C.ledger.net:0,ne=$('h-net');ne.textContent=C.ledger?(net>=0?'+':'')+money(net)+'/MO':'';ne.className=net>=0?'up':'dn';
  $('h-happy').textContent=Math.round(C.happy)+'%';const mood=$('h-mood');mood.textContent=C.happy>75?'DELIGHTED':C.happy>60?'CONTENT':C.happy>45?'SO-SO':C.happy>30?'GRUMPY':'ANGRY';mood.className=C.happy>55?'up':C.happy<40?'dn':'';
  const pd=$('h-popd');const d=C.pop-(this.popPrev??C.pop);if(Math.abs(d)>0){pd.textContent=(d>0?'▲ ':'▼ ')+fmt(Math.abs(d));pd.className=d>0?'up':'dn';}this.popPrevT=(this.popPrevT||0)+dt;if(this.popPrevT>3){this.popPrev=C.pop;this.popPrevT=0;}
  const M=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];$('h-date').textContent=M[s.month%12]+' · YEAR '+(1+Math.floor(s.month/12));
  const h=g.tod*24,hh=Math.floor(h),mm=Math.floor((h-hh)*60/10)*10;$('h-tod').textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');$('h-dayi').textContent=g.world.night>.5?'NIGHT':h<10?'MORNING':h<16?'DAY':'EVENING';
  const left=Math.max(0,g.term-g.elapsed),m=Math.floor(left/60),sec=Math.floor(left%60);$('h-time').textContent=m+':'+String(sec).padStart(2,'0');
  $('h-ring').style.strokeDashoffset=String(119.4*(1-left/g.term));$('h-clock').classList.toggle('low',left<30);
  // race
  const a=g.liveScore[0],b=g.liveScore[1];$('r-me').textContent=fmt(a);$('r-foe').textContent=fmt(b);$('r-bar').style.width=(a+b>0?a/(a+b)*100:50)+'%';
  // demand bars
  for(const[k,z]of[['r',RES],['c',COM],['i',IND]]){const v=C.dem[z],e=$('d-'+k);if(v>=0){e.style.bottom='50%';e.style.top='auto';e.style.height=(v*48)+'%';}else{e.style.top='50%';e.style.bottom='auto';e.style.height=(-v*48)+'%';}}
  const meter=(id,use,cap,lab)=>{const e=$('m-'+id);const r=cap>0?use/cap:use>0?2:0;e.style.width=Math.min(100,cap>0?use/cap*100:use>0?100:0)+'%';e.className=r>1?'bad':r>.85?'warn':'';$('m-'+id+'t').textContent=fmt(use)+'/'+fmt(cap);};
  meter('pow',C.powUse,C.powCap);meter('wat',C.watUse,C.watCap);
  {const jobs=C.jobsC+C.jobsI,w=Math.round(C.workers);const e=$('m-job');e.style.width=Math.min(100,w>0?jobs/w*100:0)+'%';e.className=jobs<w*.8?'warn':'';$('m-jobt').textContent=fmt(jobs)+'/'+fmt(w);}
  this.refreshFly();this.goal();this.advisor(dt);}
 goal(){const g=this.g,C=g.sim.cities[0];const k=C.goal;if(k>=GOALS.length){$('g-t').textContent='All goals done. Grow, grow, grow!';$('g-n').textContent='';$('g-bar').style.width='100%';$('g-r').textContent='';return;}
  const[t,f,rw]=GOALS[k],p=clamp(f(C,g.sim,g),0,1);$('g-n').textContent=(k+1)+'/'+GOALS.length;$('g-t').textContent=t;$('g-bar').style.width=(p*100)+'%';$('g-r').textContent='REWARD '+money(rw);
  if(p>=1){C.goal++;C.goalsDone++;C.funds+=rw;g.snd.play('goal');this.toast('GOAL DONE · +'+money(rw),'good');const e=$('goal');e.classList.remove('done');void e.offsetWidth;e.classList.add('done');}}
 toast(t,cls=''){const d=toast($('toasts'),'',3200,4,false);d.textContent=t;if(cls)d.className=cls;return d;}
 banner(a,b,ms=2600){const e=$('banner');e.querySelector('b').textContent=a;e.querySelector('span').textContent=b;e.classList.add('on');clearTimeout(this.bT);this.bT=setTimeout(()=>e.classList.remove('on'),ms);}
 say(t,alert){if(t===this.lastTip&&!alert)return;this.lastTip=t;const p=$('tick-t'),e=$('ticker');p.textContent=t;e.classList.toggle('alert',!!alert);e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump');this.tickT=0;}
 advisor(dt){this.tickT+=dt;if(this.tickT<5)return;const g=this.g,s=g.sim,C=s.cities[0],R=s.cities[1],now=g.elapsed;
  const can=k=>(this.tipCD[k]||-99)+28<now;
  const tips=[
   ['start',g.myRoads<=5,'Welcome, Mayor! Pick ROAD (1) and drag out from the highway tunnel on the left.'],
   ['homes',g.myRoads>5&&C.counts[RES]<6,'Now paint HOMES (2) beside the road. Zones need a road within 3 tiles.'],
   ['power',C.counts[RES]>4&&C.powCap===0,'Homes stay tiny without power. Build a wind turbine (5) next to a road.'],
   ['blackout',C.blackout,'Blackout! Power use beats supply. Build more power (5).',1],
   ['jobs',C.pop>60&&C.unemp>.25,'People need jobs! Zone industry (4) a little away from the homes.'],
   ['shops',C.dem[COM]>.5&&C.pop>80,'Shoppers are waiting. Zone shops (3) along busy roads.'],
   ['water',C.built>14&&C.watCap===0,'Water lets buildings grow past level 2. Build a water tower (6).'],
   ['dry',C.dry,'Taps are running dry. Add water capacity (6).',1],
   ['broke',C.funds<300,'Funds are low. Raise taxes a notch (T) or let the town grow.',1],
   ['tax',C.tax>12,'Taxes over 12% make people unhappy and slow growth.'],
   ['happy',C.pop>300&&C.happy<45,'Folks are grumpy. Parks, schools and hospitals cheer them up.'],
   ['poll',C.pop>300&&g.smogHomes>.25,'Smog over homes lowers land value. Keep industry apart.'],
   ['traffic',g.jam>.3,'Traffic is jamming. Add parallel roads to spread the cars.'],
   ['lv',C.pop>400&&g.avgLv<.45,'Taller buildings need land value: parks, police and schools raise it.'],
   ['lmready',g.lmReady,'A landmark is unlocked and affordable! Open LANDMARK (9).'],
   ['rival',now>60&&g.liveScore[1]>g.liveScore[0]*1.15,g.rivalName+' is ahead. Landmarks and happy citizens score big!'],
   ['lead',now>60&&g.liveScore[0]>g.liveScore[1]*1.15,'You lead the race. Keep services ahead of growth.'],
   ['fire',C.pop>300&&!g.has('fire'),'No fire station yet. A fire without cover can burn a block down.'],
   ['tip1',true,'Tip: right-drag to rotate, wheel to zoom, V shows data views.'],
   ['tip2',true,'Tip: tap a burning building marker to send firefighters for $250.'],
   ['tip3',true,'Tip: waterfront and park-side homes grow into the tallest towers.']];
  for(const[k,c,t,al]of tips){if(c&&can(k)){this.tipCD[k]=now;this.say(t,al);if(al)g.snd.play('error');return;}}}
 // ---------- panels ----------
 budget(open){const p=$('budget');p.hidden=open===undefined?!p.hidden:!open;if(!p.hidden)this.ledger();$('b-budget').classList.toggle('on',!p.hidden);}
 ledger(){const C=this.g.sim.cities[0],L=C.ledger;$('tx').value=C.tax;$('tx-v').textContent=C.tax+'%';
  $('tx-h').textContent=C.tax<=6?'Very low: fast growth, thin income.':C.tax<=9?'Fair: steady growth.':C.tax<=12?'High: more cash, slower growth.':'Very high: people leave and get angry.';
  const row=(a,b,cls='')=>`<tr class="${cls}"><td>${a}</td><td>${b}</td></tr>`;let h='';
  if(!L)h=row('First report at the end of the month','');
  else{h+=row('INCOME · LAST MONTH','','h')+row('Residential tax','<span class="p">+'+money(L.inc.res)+'</span>')+row('Commercial tax','<span class="p">+'+money(L.inc.com)+'</span>')+row('Industrial tax','<span class="p">+'+money(L.inc.ind)+'</span>')+row('Tourism','<span class="p">+'+money(L.inc.tour)+'</span>');
   h+=row('EXPENSES','','h')+row('Roads ('+C.roads+' tiles)','<span class="n">-'+money(L.exp.roads)+'</span>')+row('Services','<span class="n">-'+money(L.exp.serv)+'</span>')+row('Utilities','<span class="n">-'+money(L.exp.util)+'</span>')+row('Parks','<span class="n">-'+money(L.exp.park)+'</span>');
   h+=row('NET PER MONTH','<span class="'+(L.net>=0?'p':'n')+'">'+(L.net>=0?'+':'')+money(L.net)+'</span>','t');}
  $('ledger').innerHTML=h;}
 inspect(i){const g=this.g,s=g.sim,p=$('info');if(i<0){p.hidden=true;return;}const t=s.type[i],o=s.map.own[i];let h='<button class="x" id="i-x">✕</button>';
  const kv=(a,b)=>`<div class="kv"><span>${a}</span><b>${b}</b></div>`,pc=v=>Math.round(v*100)+'%';
  if(t===BLD){const b=s.blds.get(s.bid[i]),D=SERV[b.def];h+=`<p class="eye">${o===0?'YOUR':'RIVAL'} ${D.lm?'LANDMARK':D.cat==='util'?'UTILITY':D.cat==='park'?'PARK':'SERVICE'}</p><h3>${D.name}</h3>`+kv('Status',b.active?'Working':'<span style="color:#d8402a">Needs a road</span>')+kv('Upkeep',money(D.up)+'/mo')+(D.power?kv('Power',fmt(D.power)):'')+(D.water?kv('Water',fmt(D.water)):'')+(D.radius?kv('Radius',D.radius+' tiles'):'')+`<p style="margin:8px 0 0;color:#6f6a62">${D.blurb}</p>`;}
  else if(t>=RES&&t<=IND){const l=s.lvl[i],Z=ZONES[t];h+=`<p class="eye">${o===0?'YOUR':'RIVAL'} ZONE</p><h3>${Z.name} · level ${l}</h3>`+(t===RES?kv('Residents',POP_R[l]):kv('Jobs',(t===COM?JOB_C:JOB_I)[l]))+kv('Land value',pc(s.lv[i]))+kv('Max level here',s.maxLvl(i))+kv('Road access',s.rd[i]<=3?'Yes':'<span style="color:#d8402a">No</span>')+kv('Power',s.pow[i]?'Yes':'<span style="color:#d8402a">No</span>')+kv('Water',s.wat[i]?'Yes':'No')+kv('Pollution',pc(s.poll[i]))+kv('Crime',pc(s.crime[i]))+(t===RES&&l?kv('Happiness',pc(s.happyT[i])):'');}
  else if(t===ROAD){h+=`<p class="eye">${s.map.terr[i]===1?'BRIDGE':'ROAD'}</p><h3>${s.rconn[i]?'Connected':'Not connected'}</h3>`+kv('Traffic',pc(Math.min(1,s.traffic[i])))+kv('Upkeep',s.map.terr[i]===1?'$3/mo':'$0.6/mo');}
  else{h+=`<p class="eye">LAND</p><h3>${s.map.terr[i]===1?'Water':s.map.terr[i]===2?'Hills':o===0?'Your land':o===1?'Rival land':'Open land'}</h3>`+kv('Land value',pc(s.lv[i]))+kv('Pollution',pc(s.poll[i]))+(s.tree[i]?kv('Trees','Cleared for free when zoned'):'');}
  p.innerHTML=h;p.hidden=false;$('i-x').onclick=()=>{p.hidden=true;};}
}
