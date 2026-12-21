// HARBOR PALS — synthesized audio only: waves and gulls, a marimba town loop that turns into a brisk battle tune, footsteps,
// grass rustles, pal cries (one voice per species), move sounds per element, Shellcap throws, wobbles and the catch jingle,
// level-up, evolution and badge fanfares. Nothing plays before the first click (boot() runs from a user gesture).
import {boot,master,gain,noiseBuf,reverb,bed,tone,hiss} from '../js/kit3d/audio.js';
import {SPECIES} from './data.js';
const N=n=>440*Math.pow(2,(n-69)/12),R=Math.random;
const SCALE=[0,2,4,7,9,12,14,16,19,21];
export class Sound{
 constructor(){this.ac=null;this.vol=.8;this.mus=.5;this.on=false;this.step=0;this.nextT=0;this.mode='town';this.night=0;}
 init(){boot(this,ac=>{this.master=master(ac,this.vol,-14,4);this.sfx=gain(ac,1,this.master);this.musG=gain(ac,this.mus*.4,this.master);this.noise=noiseBuf(ac);this.verb=reverb(ac,1.6,3,.22,this.master);
  this.waves=bed(ac,this.noise,'lowpass',420,.6,this.master,0);this.wash=bed(ac,this.noise,'bandpass',900,.4,this.master,0,.7);
  this.timer=setInterval(()=>this.tick(),40);});}
 setVol(v){this.vol=v;if(this.master)this.master.gain.value=v;}
 setMusic(v){this.mus=v;if(this.musG)this.musG.gain.value=v*.4;}
 run(on){this.on=on;if(!this.ac)return;const t=this.ac.currentTime;this.waves.g.gain.setTargetAtTime(on?.14:0,t,.6);this.wash.g.gain.setTargetAtTime(on?.03:0,t,.6);}
 setMode(m){if(this.mode!==m){this.mode=m;this.step=0;}}
 tick(){if(!this.ac||!this.on)return;const ac=this.ac,t=ac.currentTime;
  const sw=.1+.07*Math.sin(t*.7)+.04*Math.sin(t*1.9);this.waves.g.gain.setTargetAtTime(this.mode==='battle'?sw*.4:sw,t,.3);this.waves.f.frequency.setTargetAtTime(300+sw*900,t,.3);
  if(R()<.003&&this.night<.5&&this.mode!=='battle')this.gull();
  if(this.nextT<t)this.nextT=t+.05;
  if(this.mode==='battle'){const spb=60/148/2;
   while(this.nextT<t+.15){const st=this.step++,bar=(st>>3)%4,root=[57,53,55,52][bar],q=this.nextT;
    if(st%2===0)this.mar(N(root-12),q,.11,true);
    if(st%8===0||st%8===3||st%8===6)hiss(ac,this.noise,this.musG,q,.05,5000,3000,1,.05,'highpass');
    if(st%4===2)tone(ac,this.musG,q,'square',N(root+12+[0,3,7,10][(st>>2)%4]),N(root+12+[0,3,7,10][(st>>2)%4]),.12,.025);
    if(st%16<12&&(st%3===0))this.mar(N(root+24+[0,3,7,3,10,7][(st/3|0)%6]),q,.06);
    this.nextT+=spb;}return;}
  const spb=60/(this.night>.5?78:96)/2;
  while(this.nextT<t+.15){const st=this.step++,bar=(st>>3)%4,root=(this.night>.5?[57,53,55,52]:[60,57,53,55])[bar];const q=this.nextT;
   if(st%2===0||R()<.3){const deg=SCALE[(st*3+bar*2+(st>>4))%7];this.mar(N(root+12+deg),q,this.night>.5?.045:.065);}
   if(st%8===0){this.mar(N(root-12),q,.11,true);this.mar(N(root),q,.045);}
   if(st%8===4)this.mar(N(root-5),q,.07,true);
   this.nextT+=spb;}}
 mar(f,t,v,low){const ac=this.ac;tone(ac,this.musG,t,'sine',f,f,low?.5:.32,v,.003);tone(ac,this.musG,t,'sine',f*4,f*4,.08,v*.25,.002);}
 gull(){const ac=this.ac,t=ac.currentTime;for(let i=0;i<2+R()*2|0;i++){const f=1400+R()*500;tone(ac,this.sfx,t+i*.18,'triangle',f,f*.7,.16,.025).connect(this.verb);}}
 /** a pal's voice: a little chirp shaped by its species pitch */
 cry(sp,k=1){if(!this.ac)return;const ac=this.ac,t=ac.currentTime,p=(SPECIES[sp]?.cry||1)*k,s=this.sfx;
  const f=320*p;tone(ac,s,t,'triangle',f,f*1.5,.12,.08).connect(this.verb);tone(ac,s,t+.1,'triangle',f*1.4,f*.9,.18,.07).connect(this.verb);if(p<1)tone(ac,s,t,'sawtooth',f*.5,f*.4,.3,.03);else tone(ac,s,t+.22,'sine',f*2,f*2.4,.1,.04);}
 play(k,a=1){if(!this.ac)return;const ac=this.ac,t=ac.currentTime,s=this.sfx;try{switch(k){
  case'step':hiss(ac,this.noise,s,t,.06,1800,700,1,.04*a,'bandpass');break;
  case'stepg':hiss(ac,this.noise,s,t,.12,3800,1400,.7,.05*a,'bandpass');break;
  case'rustle':for(let i=0;i<4;i++)hiss(ac,this.noise,s,t+i*.05,.09,4200+R()*1500,1800,.8,.05*a,'bandpass');break;
  case'click':tone(ac,s,t,'triangle',900,700,.06,.06);break;
  case'blip':tone(ac,s,t,'square',1200,1200,.04,.025);break;
  case'encounter':[0,3,6,9,12].forEach((n,i)=>tone(ac,s,t+i*.05,'square',N(64+n),N(64+n),.07,.05));hiss(ac,this.noise,s,t,.4,6000,800,1,.06,'bandpass');break;
  case'spot':tone(ac,s,t,'square',N(76),N(76),.08,.07);tone(ac,s,t+.09,'square',N(83),N(83),.2,.07);break;
  case'throw':hiss(ac,this.noise,s,t,.3,800,3000,2,.07,'bandpass');tone(ac,s,t,'sine',400,900,.25,.04);break;
  case'pop':tone(ac,s,t,'sine',500,1500,.12,.09);hiss(ac,this.noise,s,t,.15,5000,1500,1,.06,'bandpass');break;
  case'absorb':for(let i=0;i<6;i++)tone(ac,s,t+i*.06,'sine',N(84-i*2),N(84-i*2)*.98,.12,.04).connect(this.verb);break;
  case'shut':tone(ac,s,t,'square',220,180,.06,.08);hiss(ac,this.noise,s,t,.06,3000,1500,2,.06,'bandpass');break;
  case'wobble':tone(ac,s,t,'triangle',300,260,.12,.08);tone(ac,s,t+.22,'triangle',280,240,.1,.06);break;
  case'caught':[72,76,79,84,88].forEach((n,i)=>tone(ac,s,t+i*.09,'triangle',N(n),N(n),.4,.09).connect(this.verb));break;
  case'hit':hiss(ac,this.noise,s,t,.16,2400,500,1,.14,'lowpass');tone(ac,s,t,'sine',180,60,.18,.14);break;
  case'super':hiss(ac,this.noise,s,t,.25,4000,500,1,.18,'lowpass');tone(ac,s,t,'square',300,80,.25,.09);tone(ac,s,t+.05,'sine',120,40,.3,.16);break;
  case'weak':hiss(ac,this.noise,s,t,.1,1200,600,1,.08,'lowpass');tone(ac,s,t,'sine',140,90,.1,.08);break;
  case'miss':hiss(ac,this.noise,s,t,.25,1500,4000,3,.06,'bandpass');break;
  case'm_tide':hiss(ac,this.noise,s,t,.6,700,2600,1.4,.12,'bandpass',.08);break;
  case'm_ember':hiss(ac,this.noise,s,t,.6,1600,400,.8,.14,'lowpass',.05);tone(ac,s,t,'sawtooth',90,60,.5,.04);break;
  case'm_leaf':for(let i=0;i<6;i++)hiss(ac,this.noise,s,t+i*.06,.1,5000,2500,1,.05,'bandpass');break;
  case'm_spark':for(let i=0;i<6;i++){tone(ac,s,t+i*.05,'sawtooth',2000+R()*2000,300,.06,.045);hiss(ac,this.noise,s,t+i*.05,.05,6000,3000,1,.05,'highpass');}break;
  case'm_stone':for(let i=0;i<4;i++)tone(ac,s,t+i*.09,'triangle',120+R()*40,60,.14,.1);hiss(ac,this.noise,s,t,.4,900,200,1,.1,'lowpass');break;
  case'm_gale':hiss(ac,this.noise,s,t,.7,500,3000,3,.1,'bandpass',.15);break;
  case'm_plain':hiss(ac,this.noise,s,t,.15,1500,600,1,.08,'bandpass');break;
  case'heal':[72,79,84].forEach((n,i)=>tone(ac,s,t+i*.1,'sine',N(n),N(n),.4,.06).connect(this.verb));break;
  case'buff':[60,64,67,72].forEach((n,i)=>tone(ac,s,t+i*.06,'triangle',N(n),N(n)*1.01,.2,.06));break;
  case'level':[67,71,74,79].forEach((n,i)=>tone(ac,s,t+i*.08,'square',N(n),N(n),.2,.05));break;
  case'learn':[72,76].forEach((n,i)=>tone(ac,s,t+i*.12,'triangle',N(n),N(n),.3,.07));break;
  case'victory':[60,64,67,72,67,72,76,79].forEach((n,i)=>{tone(ac,s,t+i*.11,'triangle',N(n),N(n),.4,.09).connect(this.verb);tone(ac,s,t+i*.11,'sine',N(n-12),N(n-12),.3,.05);});break;
  case'lose':[67,63,60,55].forEach((n,i)=>tone(ac,s,t+i*.22,'triangle',N(n),N(n)*.98,.5,.1).connect(this.verb));break;
  case'coin':tone(ac,s,t,'square',N(83),N(83),.08,.06);tone(ac,s,t+.08,'square',N(88),N(88),.25,.06);break;
  case'buy':tone(ac,s,t,'triangle',N(76),N(76),.1,.07);tone(ac,s,t+.07,'triangle',N(84),N(84),.2,.07);break;
  case'no':tone(ac,s,t,'triangle',330,220,.18,.08);tone(ac,s,t+.16,'triangle',260,180,.2,.07);break;
  case'run':for(let i=0;i<4;i++)hiss(ac,this.noise,s,t+i*.08,.07,2000,900,1,.07,'bandpass');break;
  case'door':tone(ac,s,t,'triangle',N(79),N(79),.2,.06);tone(ac,s,t+.12,'triangle',N(84),N(84),.3,.06);break;
  case'pickup':tone(ac,s,t,'triangle',660,990,.12,.08);tone(ac,s,t+.08,'triangle',990,1320,.15,.07);break;
  case'evolve':for(let i=0;i<16;i++)tone(ac,s,t+i*.12,'sine',N(60+i*2),N(60+i*2),.3,.05).connect(this.verb);break;
  case'evolved':[60,64,67,72,76,79,84].forEach((n,i)=>{tone(ac,s,t+i*.1,'triangle',N(n),N(n),.5,.1).connect(this.verb);tone(ac,s,t+i*.1,'sine',N(n+12),N(n+12),.3,.04);});break;
  case'badge':[72,72,72,76,79,84,79,84,88].forEach((n,i)=>tone(ac,s,t+i*.12,'square',N(n),N(n),.3,.06).connect(this.verb));break;
  case'warn':tone(ac,s,t,'triangle',880,880,.15,.08);tone(ac,s,t+.2,'triangle',660,660,.2,.08);break;
  case'win':[60,64,67,72,76,79,84].forEach((n,i)=>{tone(ac,s,t+i*.1,'triangle',N(n),N(n),.5,.1).connect(this.verb);tone(ac,s,t+i*.1,'sine',N(n+12),N(n+12),.3,.04);});break;
  case'horn':tone(ac,s,t,'sawtooth',146,146,1.1,.06,.08).connect(this.verb);tone(ac,s,t,'sawtooth',220,220,1.1,.04,.08);break;
 }}catch(e){}}}
