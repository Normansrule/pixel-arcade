// KINDLEWILD — synthesized audio only: wind and surf beds, birdsong by day and crickets by night, a gentle pentatonic
// kalimba loop that turns tense when Gloomlings are about, chops, rock clinks, footsteps, swings and hits, element
// skills, the bond-stone throw, its wobbles and the befriend jingle, building thuds, crafting and level-up chimes.
import {boot,master,gain,noiseBuf,reverb,bed,tone,hiss} from '../js/kit3d/audio.js';
import {byId} from './data.js';
const N=n=>440*Math.pow(2,(n-69)/12),R=Math.random;
const PENTA=[0,2,4,7,9,12,14,16];
export class Sound{
 constructor(){this.ac=null;this.vol=.8;this.mus=.5;this.on=false;this.step=0;this.nextT=0;this.night=0;this.danger=0;}
 init(){boot(this,ac=>{this.master=master(ac,this.vol,-14,4);this.sfx=gain(ac,1,this.master);this.musG=gain(ac,this.mus*.4,this.master);this.noise=noiseBuf(ac);this.verb=reverb(ac,1.8,3,.22,this.master);
  this.wind=bed(ac,this.noise,'bandpass',500,.5,this.master,0);this.surf=bed(ac,this.noise,'lowpass',380,.6,this.master,0,.7);
  this.timer=setInterval(()=>this.tick(),40);});}
 setVol(v){this.vol=v;if(this.master)this.master.gain.value=v;}
 run(on){this.on=on;if(!this.ac)return;const t=this.ac.currentTime;this.wind.g.gain.setTargetAtTime(on?.05:0,t,.6);this.surf.g.gain.setTargetAtTime(0,t,.6);}
 /** sea: 0..1 how close the shore is; wind: 0..1 height */
 amb(sea,wind){if(!this.ac||!this.on)return;const t=this.ac.currentTime,sw=.6+.4*Math.sin(t*.6);this.surf.g.gain.setTargetAtTime(sea*.16*sw,t,.4);this.surf.f.frequency.setTargetAtTime(260+sw*500,t,.4);
  this.wind.g.gain.setTargetAtTime(.03+wind*.09,t,.6);this.wind.f.frequency.setTargetAtTime(380+wind*500+Math.sin(t*.3)*120,t,.6);}
 tick(){if(!this.ac||!this.on)return;const ac=this.ac,t=ac.currentTime;
  if(this.night<.5&&R()<.006)this.bird();if(this.night>.5&&R()<.05)tone(ac,this.sfx,t,'sine',4200+R()*300,4100,.03,.006);
  if(this.nextT<t)this.nextT=t+.05;const tense=this.danger>.5,spb=60/(tense?120:this.night>.5?70:88)/2;
  while(this.nextT<t+.15){const st=this.step++,bar=(st>>3)%4,q=this.nextT;
   const root=tense?[50,51,50,48][bar]:this.night>.5?[57,53,55,52][bar]:[62,59,57,60][bar];
   if(tense){if(st%2===0)tone(ac,this.musG,q,'triangle',N(root-12),N(root-12),.22,.09);if(st%4===1)hiss(ac,this.noise,this.musG,q,.05,4000,2500,1,.04,'highpass');if(st%8===6)this.kal(N(root+15),q,.05);}
   else{if(st%2===0&&R()<.75){const deg=PENTA[(st*5+bar*3+(st>>4))%8];this.kal(N(root+12+deg),q,this.night>.5?.04:.06);}
    if(st%8===0){this.kal(N(root-12),q,.1,true);}if(st%8===5&&R()<.5)this.kal(N(root+7),q,.035);}
   this.nextT+=spb;}}
 kal(f,t,v,low){const ac=this.ac;tone(ac,this.musG,t,'sine',f,f,low?.6:.45,v,.002);tone(ac,this.musG,t,'sine',f*3.01,f*3.01,.12,v*.3,.001);}
 bird(){const ac=this.ac,t=ac.currentTime,b=2400+R()*1400;for(let i=0;i<3+R()*4|0;i++)tone(ac,this.sfx,t+i*.09,'sine',b+R()*600,b*.8,.07,.018).connect(this.verb);}
 /** a Kindling's voice, pitched by size */
 cry(sp,k=1){if(!this.ac)return;const ac=this.ac,t=ac.currentTime,S=byId[sp]||{s:1},p=k/Math.max(.6,S.s),s=this.sfx;const f=360*p;
  tone(ac,s,t,'triangle',f,f*1.5,.12,.07).connect(this.verb);tone(ac,s,t+.1,'triangle',f*1.35,f*.85,.18,.06).connect(this.verb);if(S.s>1.3)tone(ac,s,t,'sawtooth',f*.4,f*.3,.45,.05);}
 play(k,a=1){if(!this.ac)return;const ac=this.ac,t=ac.currentTime,s=this.sfx;try{switch(k){
  case'step':hiss(ac,this.noise,s,t,.05,1600,600,1,.03*a,'bandpass');break;
  case'swing':hiss(ac,this.noise,s,t,.14,600,2600,2,.05,'bandpass',.03);break;
  case'chop':tone(ac,s,t,'square',180,90,.08,.08);hiss(ac,this.noise,s,t,.09,1400,500,1.5,.12,'bandpass');break;
  case'clink':tone(ac,s,t,'triangle',1800,1500,.12,.06);tone(ac,s,t,'square',300,160,.06,.05);hiss(ac,this.noise,s,t,.06,3000,1500,1,.06,'bandpass');break;
  case'rustle':hiss(ac,this.noise,s,t,.25,2500,1200,.8,.06,'bandpass',.02);break;
  case'fell':tone(ac,s,t,'sawtooth',90,40,.7,.08);hiss(ac,this.noise,s,t,.8,600,200,1,.12,'lowpass');break;
  case'pickup':tone(ac,s,t,'sine',880,1320,.08,.06);tone(ac,s,t+.06,'sine',1320,1760,.1,.05);break;
  case'hit':tone(ac,s,t,'square',220,80,.12,.1*a);hiss(ac,this.noise,s,t,.1,2000,500,1,.1*a,'lowpass');break;
  case'hurt':tone(ac,s,t,'sawtooth',300,120,.2,.08);break;
  case'throw':hiss(ac,this.noise,s,t,.3,800,3000,2,.06,'bandpass',.05);tone(ac,s,t,'sine',500,900,.25,.04);break;
  case'wobble':tone(ac,s,t,'triangle',300,260,.12,.07);tone(ac,s,t+.05,'sine',1200,1000,.06,.03);break;
  case'bond':[72,76,79,84,88].forEach((n,i)=>tone(ac,s,t+i*.09,'triangle',N(n),N(n),.3,.07).connect(this.verb));break;
  case'break':tone(ac,s,t,'square',400,120,.25,.07);hiss(ac,this.noise,s,t,.2,3000,800,1,.08,'highpass');break;
  case'build':tone(ac,s,t,'sine',120,60,.3,.14);hiss(ac,this.noise,s,t,.2,900,300,1,.12,'lowpass');[67,71,74].forEach((n,i)=>tone(ac,s,t+.15+i*.07,'triangle',N(n),N(n),.2,.04));break;
  case'craft':[76,79,83].forEach((n,i)=>tone(ac,s,t+i*.06,'sine',N(n),N(n),.18,.05).connect(this.verb));hiss(ac,this.noise,s,t,.12,2000,800,1,.05,'bandpass');break;
  case'eat':for(let i=0;i<3;i++)hiss(ac,this.noise,s,t+i*.12,.06,1500,700,1,.06,'bandpass');break;
  case'level':[60,64,67,72,76,79,84].forEach((n,i)=>tone(ac,s,t+i*.06,'triangle',N(n),N(n),.25,.05).connect(this.verb));break;
  case'goal':[67,72,76,79].forEach((n,i)=>tone(ac,s,t+i*.1,'sine',N(n),N(n),.4,.07).connect(this.verb));break;
  case'skill':tone(ac,s,t,'sawtooth',220*a,660*a,.25,.05);hiss(ac,this.noise,s,t,.3,1200,4000,1,.06,'bandpass');break;
  case'night':[57,53,50].forEach((n,i)=>tone(ac,s,t+i*.25,'sine',N(n),N(n),.8,.06).connect(this.verb));break;
  case'dawn':[62,66,69,74].forEach((n,i)=>tone(ac,s,t+i*.15,'sine',N(n),N(n),.7,.05).connect(this.verb));break;
  case'click':tone(ac,s,t,'square',900,700,.03,.03);break;
  case'deny':tone(ac,s,t,'square',200,150,.12,.05);break;
  case'win':[60,64,67,72,67,72,76,79,84].forEach((n,i)=>tone(ac,s,t+i*.12,'triangle',N(n),N(n),.4,.07).connect(this.verb));break;
  case'lose':[67,63,60,55].forEach((n,i)=>tone(ac,s,t+i*.22,'sine',N(n),N(n),.5,.07).connect(this.verb));break;
 }}catch(e){}}}
