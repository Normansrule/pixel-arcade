// SKATE CITY — synthesized audio (no files): urethane roll with pavement seams, rail and ledge grinds, pops, landings,
// pickups, a park ambience per level (hall hum, harbor, crickets, night traffic), a crowd that reacts, and a lo-fi beat.
import {boot,master,gain,bed,tone,hiss,reverb} from '../js/kit3d/audio.js';
export class Sound{
 constructor(){this.ac=null;this.on=true;this.music=true;this.nextBeat=0;this.step=0;this.env='indoor';this.dist=0;this.ambT=1;this.wasMode='';this.cheerV=0;}
 setEnv(e){this.env=e;this.ambT=1.5;}
 init(){if(this.ac)return;boot(this,ac=>{this.out=master(ac,.75,-24,12);this.mus=gain(ac,.22,this.out);
  const n=ac.sampleRate*2,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let last=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=w*.6+last*3;}this.noise=b;
  const loop=(type,f,q)=>bed(ac,b,type,f,q,this.out);
  this.roll=loop('bandpass',500,.7);this.rumble=loop('lowpass',120,.5);this.grind=loop('bandpass',3200,5);
  const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=1900;const og=gain(ac,0,this.out);const of=ac.createBiquadFilter();of.type='highpass';of.frequency.value=1500;o.connect(of);of.connect(og);o.start();this.squeal={o,g:og};
  this.wind=loop('bandpass',900,.4);this.stone=loop('bandpass',1050,1.3);this.whirr=loop('bandpass',2600,6);
  // ambience bus: a room/outdoor bed, a crowd murmur and one-shot details, with a little shared reverb
  this.amb=gain(ac,.5,this.out);this.rev=reverb(ac,1.6,2.6,.5,this.out);this.sfxRev=gain(ac,.0,this.rev);
  this.bedLo=bed(ac,b,'lowpass',160,.4,this.amb);this.bedMid=bed(ac,b,'bandpass',700,.5,this.amb);this.crowd=bed(ac,b,'bandpass',620,.9,this.amb);this.crowd2=bed(ac,b,'bandpass',1500,1.2,this.amb);
  const hum=ac.createOscillator();hum.type='sawtooth';hum.frequency.value=100;const hf=ac.createBiquadFilter();hf.type='lowpass';hf.frequency.value=420;this.humG=gain(ac,0,this.amb);hum.connect(hf);hf.connect(this.humG);hum.start();});}
 update(dt,sk,L){if(!this.ac)return;this.ambience(dt,sk);const t=this.ac.currentTime,sp=sk?Math.min(1,sk.speed/15):0,mode=sk?sk.mode:'';const gr=mode==='ground',gd=mode==='grind';
  const T=(p,v,k=.06)=>p.setTargetAtTime(this.on?v:0,t,k);
  const man=gr&&sk.man,rough=L&&(L.floor==='asphalt'||L.floor==='pavers')?1.25:1;
  T(this.roll.g.gain,gr?(.05+sp*.16)*rough*(man?.7:1):0);this.roll.f.frequency.setTargetAtTime((300+sp*900)*(man?1.35:1),t,.08);T(this.rumble.g.gain,gr?(.08+sp*.25)*rough:0);
  // seams and cracks tick under the wheels: front truck, then back truck
  if(gr&&sk.speed>1.5){this.dist+=sk.speed*dt;const gap=L&&L.floor==='pavers'?1.3:L&&L.floor==='asphalt'?5.5:3.2;if(this.dist>gap){this.dist=0;const v=.05+sp*.1,d=Math.min(.12,.5/Math.max(2,sk.speed));this._n(.025,2400,1200,2,v,'bandpass',t);if(!man)this._n(.025,2000,1000,2,v*.8,'bandpass',t+d);}}
  const stone=gd&&sk.grind&&!!sk.grind.rail.kind,metal=gd&&!stone;
  T(this.grind.g.gain,metal?.12+sp*.1:stone?.03:0,.03);this.grind.f.frequency.setTargetAtTime(2600+Math.random()*900,t,.02);T(this.squeal.g.gain,metal?.012:0,.03);
  T(this.stone.g.gain,stone?.2+sp*.16:0,.03);this.stone.f.frequency.setTargetAtTime(850+Math.random()*500,t,.03);T(this.whirr.g.gain,mode==='air'?.012+sp*.02:0,.1);
  if(mode!==this.wasMode){if(this.wasMode==='air'&&gr&&this.on){this._n(.02,3200,1800,2,.16,'bandpass',t);this._n(.02,2800,1500,2,.13,'bandpass',t+.035);}this.wasMode=mode;}this.squeal.o.frequency.setTargetAtTime(1700+Math.random()*500,t,.02);
  T(this.wind.g.gain,mode==='air'?.02+sp*.08:0,.15);
  this.beat();}
 // lo-fi boom-bap loop scheduled ahead of time
 beat(){const ac=this.ac,bpm=88,st=60/bpm/4;if(!this.music||!this.on){this.nextBeat=0;return;}if(!this.nextBeat||this.nextBeat<ac.currentTime-.2)this.nextBeat=ac.currentTime+.05;
  const bass=[38,0,0,38,0,0,41,0,43,0,0,43,0,41,0,36];const ch=[[50,53,57],[48,52,55],[46,50,53],[45,48,52]];
  while(this.nextBeat<ac.currentTime+.15){const s=this.step%16,bar=(this.step>>4)%4,t=this.nextBeat;
   if(s===0||s===10||(s===7&&bar%2))this.kick(t);if(s===4||s===12)this.snare(t);if(s%2===0)this.hat(t,s%4===2?.05:.025);
   const b=bass[s];if(b)this.tone(t,'triangle',440*Math.pow(2,(b-69-12+(bar===2?-2:bar===3?-4:0))/12),st*2.6,.14,this.mus);
   if(s===0)ch[bar].forEach(m=>this.tone(t,'sine',440*Math.pow(2,(m-69)/12),st*14,.035,this.mus,.4));
   this.step++;this.nextBeat+=st;}}
 kick(t){const ac=this.ac,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(40,t+.18);g.gain.setValueAtTime(.55,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(this.mus);o.start(t);o.stop(t+.32);}
 snare(t){this._n(.18,2200,900,.8,.3,'bandpass',t,this.mus);this.tone(t,'triangle',190,.1,.12,this.mus);}
 hat(t,v){this._n(.04,9000,7000,1,v,'highpass',t,this.mus);}
 tone(t,type,f,dur,vol,dest,att=.005){const ac=this.ac,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(dest||this.out);o.start(t);o.stop(t+dur+.05);}
 _n(dur,f0,f1,q,vol,type='lowpass',t,dest){hiss(this.ac,this.noise,dest||this.out,t??this.ac.currentTime,dur,f0,f1,q,vol,type,0,20);}
 _o(type,f0,f1,dur,vol,delay=0){tone(this.ac,this.out,this.ac.currentTime+delay,type,f0,f1,dur,vol,.008);}
 play(k,a=1){if(!this.ac||!this.on)return;try{const ac=this.ac;switch(k){
  case'pop':this._n(.05,3500,1500,1.2,.35,'bandpass');this._o('sine',140,60,.12,.25);break;
  case'land':this._o('sine',110,45,.18,Math.min(.5,.15+a*.03));this._n(.12,1200,200,.8,Math.min(.4,.1+a*.03));break;
  case'bump':this._o('square',90,40,.15,.12);this._n(.15,800,120,1,.25);break;
  case'bail':this._o('sine',90,30,.5,.55);this._n(.45,1600,80,.7,.5);this._n(.3,600,100,.6,.3,'lowpass');this.play('oof');this.cheerV=Math.min(1.2,this.cheerV+.35);break;
  case'splash':this._n(.9,2500,200,.4,.5,'bandpass');this._n(.6,600,100,.5,.4);break;
  case'grind':if(a)this._n(.08,5000,2500,2,.25,'bandpass');else this._n(.1,1500,700,1.5,.3,'bandpass');this._o('square',a?1400:500,a?900:300,.08,.05);break;
  case'trick':this._n(.2,600,2600,1.2,.08,'bandpass');break;
  case'letter':[0,4,7,12].forEach((s,i)=>this._o('triangle',660*Math.pow(2,s/12),660*Math.pow(2,s/12),.25,.12,i*.06));break;
  case'tape':[0,7,12,16,19,24].forEach((s,i)=>this._o('square',523*Math.pow(2,s/12),523*Math.pow(2,s/12),.3,.07,i*.07));break;
  case'gap':this._o('triangle',880,880,.16,.12);this._o('triangle',1320,1320,.22,.12,.09);break;
  case'bank':this._o('sine',1568,1568,.35,.12);this._o('sine',2093,2093,.45,.1,.07);this._n(.08,8000,6000,1,.06,'highpass');break;
  case'special':this._o('sawtooth',220,880,.6,.08);this._o('sawtooth',330,1320,.6,.06,.05);break;
  case'goal':[0,4,7,12,7,12,16].forEach((s,i)=>this._o('square',523*Math.pow(2,s/12),523*Math.pow(2,s/12),.22,.07,i*.09));break;
  case'beep':this._o('square',a?990:660,a?990:660,a?.45:.15,.07);break;
  case'horn':[196,247,294].forEach(f=>this._o('sawtooth',f,f,1.2,.06));break;
  case'click':this._o('square',1200,1200,.04,.04);break;
  case'perfect':this._o('sine',1318,1318,.3,.11);this._o('sine',1976,1976,.42,.1,.07);this._o('triangle',2637,2637,.5,.05,.14);this._n(.06,9000,7000,1,.05,'highpass');break;
  case'sketchy':this._n(.3,1800,500,1.5,.3,'bandpass');this._o('sawtooth',180,90,.2,.06);break;
  case'plant':this._o('sine',160,70,.14,.4);this._n(.06,2600,900,1.4,.35,'bandpass');this._n(.04,3400,1700,2,.2,'bandpass',ac.currentTime+.05);break;
  case'can':for(let i=0;i<5;i++)this._n(.02,4200,2600,3,.14,'bandpass',ac.currentTime+i*.045);this._n(.35,7000,9000,.8,.12,'highpass',ac.currentTime+.24);this._o('triangle',880,1320,.2,.08,.24);break;
  case'oof':{const o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(85,t+.25);f.type='bandpass';f.frequency.setValueAtTime(900,t);f.frequency.exponentialRampToValueAtTime(420,t+.25);f.Q.value=3;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(f);f.connect(g);g.connect(this.out);o.start(t);o.stop(t+.32);
   for(let i=0;i<4;i++)this._n(.03,2600,1200,2,.16-i*.03,'bandpass',t+.12+i*.11+Math.random()*.04);break;}}}catch(e){}}
 // the crowd: a murmur that swells into a cheer (band noise shaped like voices, whistles, scattered claps)
 cheer(k=1){if(!this.ac||!this.on)return;const ac=this.ac,t=ac.currentTime;this.cheerV=Math.min(1.6,this.cheerV+k*.6);
  for(let i=0;i<Math.round(6+k*8);i++)this._n(.018,2600+Math.random()*1500,1400,2.5,.05+Math.random()*.05,'bandpass',t+.15+Math.random()*(.8+k*.5),this.amb);
  for(let i=0;i<Math.round(k);i++){const f=1700+Math.random()*900,d=t+.2+Math.random()*.7;tone(ac,this.amb,d,'sine',f,f*1.5,.28,.035,.03);}
  for(let i=0;i<2+k;i++){const f=280+Math.random()*260,d=t+.05+Math.random()*.35;const g=tone(ac,this.amb,d,'sawtooth',f,f*1.25,.5+Math.random()*.4,.018,.12);}}
 ambience(dt,sk){const ac=this.ac,t=ac.currentTime,e=this.env,on=this.on?1:0,T=(p,v,k=.4)=>p.setTargetAtTime(v*on,t,k);this.cheerV=Math.max(0,this.cheerV-dt*.55);
  const P={indoor:[.05,.012,.03,80,300],day:[.06,.03,.022,140,600],dusk:[.035,.016,.014,120,500],night:[.075,.02,.012,110,380]}[e]||[.04,.02,.02,120,500];
  T(this.bedLo.g.gain,P[0]*(1+.35*Math.sin(t*.23)));T(this.bedMid.g.gain,P[1]*(1+.4*Math.sin(t*.31+1)));this.bedLo.f.frequency.setTargetAtTime(P[3],t,.5);this.bedMid.f.frequency.setTargetAtTime(P[4]*(1+.25*Math.sin(t*.17)),t,.5);
  const mur=P[2]*(1+.3*Math.sin(t*1.7)+.2*Math.sin(t*4.3))+this.cheerV*.11;T(this.crowd.g.gain,mur,.12);T(this.crowd2.g.gain,this.cheerV*.07,.1);this.crowd.f.frequency.setTargetAtTime(620+this.cheerV*500+90*Math.sin(t*2.9),t,.1);
  T(this.humG.gain,e==='indoor'?.012:e==='night'?.006:0);this.sfxRev.gain.setTargetAtTime(e==='indoor'?.5:e==='night'?.3:.12,t,.5);
  this.ambT-=dt;if(this.ambT>0||!this.on)return;const r=Math.random,A=this.amb;
  if(e==='day'){this.ambT=2.5+r()*6;if(r()<.6){const n=2+(r()*3|0),f=1500+r()*500;for(let i=0;i<n;i++)tone(ac,A,t+i*.22,'sine',f*(1+.25*(i%2)),f*.72,.2,.018+r()*.012,.04);}else hiss(ac,this.noise,A,t,2.2,300,700,.7,.03,'bandpass',.9);}
  else if(e==='dusk'){this.ambT=.9+r()*2.4;const f=4100+r()*500,n=4+(r()*5|0);for(let i=0;i<n;i++)tone(ac,A,t+i*.058,'sine',f,f,.035,.008,.006);if(r()<.12)for(let i=0;i<2;i++)tone(ac,A,t+.5+i*.28,'triangle',420,260,.14,.02,.01);}
  else if(e==='night'){this.ambT=3+r()*6;const k=r();if(k<.6)hiss(ac,this.noise,A,t,3.2,180,r()<.5?520:90,.8,.06,'bandpass',1.4);else if(k<.8){for(let i=0;i<6;i++)tone(ac,A,t+i*.45,'sine',i%2?620:780,i%2?620:780,.42,.008,.08);}else tone(ac,A,t,'sine',2200,900,.09,.02,.004);}
  else{this.ambT=4+r()*7;if(r()<.5)this._n(.5,500,200,1,.035,'bandpass',t,A);else tone(ac,A,t,'triangle',300+r()*80,240,.3,.012,.05);}}
 setOn(v){this.on=v;}
}
