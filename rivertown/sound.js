// RIVERTOWN — synthesized sound: a town ambience (traffic hum that follows the population, river, breeze, birds by
// day, crickets by night), a soft marimba-and-pad tune, and the interface and event sounds.
import {boot,master,gain,noiseBuf,reverb,bed,tone,hiss} from '../js/kit3d/audio.js';

const PENT=[0,2,4,7,9],ROOT=57;// A minor-ish pentatonic around A3
const f=m=>440*Math.pow(2,(m-69)/12);
export class Sound{
 constructor(){this.ac=null;this.vol=.75;this.mus=.45;this.on=true;this.beat=0;this.nextBeat=0;this.bar=0;this.last={};}
 init(){boot(this,ac=>{this.master=master(ac,this.vol,-16,4);this.sfx=gain(ac,1,this.master);this.musG=gain(ac,this.mus*.4,this.master);this.ambG=gain(ac,.9,this.master);
  this.noise=noiseBuf(ac,3);this.verb=reverb(ac,2.4,3,.25,this.master);
  this.hum=bed(ac,this.noise,'lowpass',380,.6,this.ambG,0);this.river=bed(ac,this.noise,'bandpass',900,.5,this.ambG,0,1.1);this.breeze=bed(ac,this.noise,'lowpass',220,null,this.ambG,0,2);
  this.nextBeat=ac.currentTime+.2;});}
 setVol(v){this.vol=v;if(this.master)this.master.gain.value=v;}
 setMusic(v){this.mus=v;if(this.musG)this.musG.gain.value=v*.4;}
 // rate limit for frequent sounds
 ok(k,gap){const t=this.ac?this.ac.currentTime:0;if((this.last[k]||0)+gap>t)return false;this.last[k]=t;return true;}
 play(k,a=1){const ac=this.ac;if(!ac||!this.on)return;const t=ac.currentTime,d=this.sfx,n=this.noise;
  switch(k){
   case'click':tone(ac,d,t,'triangle',900,700,.06,.12);break;
   case'tool':tone(ac,d,t,'sine',520,780,.09,.14);tone(ac,d,t+.04,'sine',780,780,.08,.08);break;
   case'road':if(!this.ok(k,.05))return;hiss(ac,n,d,t,.18,1800,500,.8,.22);tone(ac,d,t,'sine',140,70,.16,.3);break;
   case'zone':if(!this.ok(k,.05))return;tone(ac,d,t,'sine',420,620,.12,.16);tone(ac,d,t+.05,'sine',620,820,.1,.1);hiss(ac,n,d,t,.12,3000,1200,1,.05,'highpass');break;
   case'place':tone(ac,d,t,'sine',110,55,.35,.45);hiss(ac,n,d,t,.3,900,200,.8,.25);[0,4,7].forEach((m,i)=>tone(ac,this.verb,t+.12+i*.07,'triangle',f(ROOT+12+m),f(ROOT+12+m),.4,.12));break;
   case'grow':if(!this.ok(k,.09))return;tone(ac,d,t,'sine',700+Math.random()*500,1200,.07,.05*a);break;
   case'doze':hiss(ac,n,d,t,.4,1200,150,.7,.35);tone(ac,d,t,'square',90,40,.25,.12);break;
   case'error':tone(ac,d,t,'square',180,150,.14,.12);tone(ac,d,t+.12,'square',150,120,.16,.1);break;
   case'cash':[0,7,12].forEach((m,i)=>tone(ac,d,t+i*.06,'triangle',f(ROOT+24+m),f(ROOT+24+m),.25,.1));hiss(ac,n,d,t,.08,8000,6000,2,.04,'highpass');break;
   case'fire':for(let i=0;i<3;i++){tone(ac,d,t+i*.5,'sawtooth',620,880,.25,.07);tone(ac,d,t+i*.5+.25,'sawtooth',880,620,.25,.07);}break;
   case'out':hiss(ac,n,d,t,.6,3000,400,.6,.2);break;
   case'goal':[0,4,7,12].forEach((m,i)=>tone(ac,this.verb,t+i*.08,'triangle',f(ROOT+12+m),f(ROOT+12+m),.5,.14));break;
   case'milestone':[0,4,7,12,16,19].forEach((m,i)=>{tone(ac,this.verb,t+i*.09,'triangle',f(ROOT+12+m),f(ROOT+12+m),.6,.15);tone(ac,d,t+i*.09,'sine',f(ROOT+m),f(ROOT+m),.4,.06);});break;
   case'festival':[0,4,7,4,7,12,16].forEach((m,i)=>tone(ac,this.verb,t+i*.11,'square',f(ROOT+12+m),f(ROOT+12+m),.18,.06));break;
   case'pop':tone(ac,d,t,'sine',300,900,.08,.12);break;
   case'firework':hiss(ac,n,d,t,.5,2500,300,.5,.18*a);tone(ac,d,t,'sine',90,40,.3,.15*a);break;
   case'tick':tone(ac,d,t,'triangle',1400,1400,.03,.06);break;
   case'grade':[0,7,12,19,24].forEach((m,i)=>tone(ac,this.verb,t+i*.1,'triangle',f(ROOT+m+12),f(ROOT+m+12),.8,.16));tone(ac,d,t,'sine',f(ROOT-12),f(ROOT-12),1.4,.2);break;
   case'lose':[7,4,0,-5].forEach((m,i)=>tone(ac,this.verb,t+i*.16,'triangle',f(ROOT+12+m),f(ROOT+12+m),.5,.13));break;
   case'whoosh':hiss(ac,n,d,t,.35,400,2400,1.2,.12,'bandpass',.1);break;
  }}
 // per frame: ambience follows the town and the clock; the tune plays on a gentle beat
 update(dt,o){const ac=this.ac;if(!ac||!this.on)return;const t=ac.currentTime;
  const city=Math.min(1,(o.pop||0)/4000),zoom=o.zoom??.5;
  this.hum.g.gain.setTargetAtTime(.05+city*.22*(1-o.night*.4)*(1-zoom*.4),t,.6);this.hum.f.frequency.setTargetAtTime(250+city*350,t,.8);
  this.river.g.gain.setTargetAtTime(.035+.03*(1-zoom),t,.8);this.breeze.g.gain.setTargetAtTime(.05+zoom*.06,t,.8);
  if(o.night<.5&&Math.random()<dt*.6*(1-o.night*2)){const b=2400+Math.random()*1800;for(let i=0;i<2+(Math.random()*3|0);i++)tone(ac,this.ambG,t+i*.09,'sine',b,b*(1.2+Math.random()*.3),.07,.025);}
  if(o.night>.5&&Math.random()<dt*3){tone(ac,this.ambG,t,'sine',4200,4300,.05,.012);tone(ac,this.ambG,t+.07,'sine',4200,4300,.05,.012);}
  if(!o.music||this.mus<=0)return;
  while(this.nextBeat<t+.15){const bt=this.nextBeat;this.beat++;const chord=[[0,4,7],[5,9,12],[3,7,10],[-2,2,5]][(this.bar>>1)%4];
   if(this.beat%8===0){this.bar++;for(const m of chord){const g=tone(ac,this.musG,bt,'sine',f(ROOT+m-12),f(ROOT+m-12),3.2,.05,.8);}}
   if(Math.random()<(this.beat%2?.35:.7)){const m=PENT[(Math.random()*5)|0]+(Math.random()<.3?12:0);tone(ac,this.musG,bt,'triangle',f(ROOT+12+m),f(ROOT+12+m),.5,.09,.005);tone(ac,this.verb,bt,'sine',f(ROOT+24+m),f(ROOT+24+m),.3,.02);}
   this.nextBeat+=.36;}}
}
