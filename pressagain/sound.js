// PRESS AGAIN - synthesized audio: the four-note Moment motif woven through six era scores, and every sound effect.
// Era instruments follow the design: drums and low brass (Cretaceous), pads and chimes (Ice Age), lyre over a drone
// (Pompeii), accordion and fiddle (pirate ship), silence and breathing (Moon), the full theme on piano (home).
// The Moon routes everything through a low-pass "no air" filter.
import {boot,master,gain,noiseBuf,reverb,tone,hiss} from '../js/kit3d/audio.js';
import {MOTIF} from './levels.js';

const midi=n=>440*Math.pow(2,(n-69)/12);
const SONGS={
 cretaceous:{bpm:84,root:45,scale:[0,3,5,7,10],prog:[0,0,-4,-2],inst:'brass',drums:'tribal'},
 iceage:{bpm:66,root:52,scale:[0,2,4,7,9],prog:[0,-3,-5,-1],inst:'chime',drums:null},
 pompeii:{bpm:96,root:50,scale:[0,1,4,5,7,8,10],prog:[0,0,1,0],inst:'lyre',drums:'tension'},
 pirates:{bpm:132,root:50,scale:[0,2,3,5,7,9,10],prog:[0,-2,-4,-5],inst:'squeeze',drums:'shanty'},
 moon:{bpm:50,root:38,scale:[0,7],prog:[0],inst:null,drums:null},
 home:{bpm:72,root:48,scale:[0,2,4,5,7,9,11],prog:[0,-3,-7,-5],inst:'piano',drums:null},
 title:{bpm:70,root:46,scale:[0,2,4,7,9],prog:[0,-3,-5,-1],inst:'piano',drums:null},
};

export class Sound{
 constructor(){this.ac=null;this.vol=.8;this.mus=.6;this.song=null;this.next=0;this.beat=0;this.air=false;}
 init(){boot(this,ac=>{this.noise=noiseBuf(ac,3);this.out=master(ac,this.vol,-14,4);
  this.lp=ac.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=20000;this.lp.connect(this.out);
  this.sfx=gain(ac,1,this.lp);this.music=gain(ac,this.mus,this.lp);this.rv=reverb(ac,2.4,2.6,.32,this.lp);this.music.connect(this.rv);
  this.amb=gain(ac,.0,this.lp);this.ambSrc=null;
  this.tick=setInterval(()=>this.schedule(),60);});}
 setVol(v){this.vol=v;if(this.out)this.out.gain.value=v;}
 setMusic(v){this.mus=v;if(this.music)this.music.gain.setTargetAtTime(v,this.ac.currentTime,.1);}
 noAir(on){this.air=on;if(!this.lp)return;this.lp.frequency.setTargetAtTime(on?900:20000,this.ac.currentTime,.4);}
 play(song){this.song=SONGS[song]?song:null;this.beat=0;if(this.ac)this.next=this.ac.currentTime+.1;this.ambience(song);}
 ambience(song){if(!this.ac)return;const ac=this.ac;if(this.ambSrc){try{this.ambSrc.stop();}catch(e){}this.ambSrc=null;}
  const k={cretaceous:[700,.5,.05],iceage:[420,.6,.09],pompeii:[160,.9,.1],pirates:[500,.4,.09],moon:[0,0,0],home:[220,.5,.02],title:[300,.5,.02]}[song]||[0,0,0];if(!k[0])return;
  const s=ac.createBufferSource();s.buffer=this.noise;s.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=k[0];f.Q.value=k[1];const g=ac.createGain();g.gain.value=k[2];
  // slow swell (wind, waves, rumble)
  const l=ac.createOscillator();l.frequency.value=song==='pirates'?.16:.07;const lg=ac.createGain();lg.gain.value=k[2]*.7;l.connect(lg);lg.connect(g.gain);l.start();
  s.connect(f);f.connect(g);g.connect(this.lp);s.start();this.ambSrc=s;}
 // ---- the sequencer: 16 steps a bar, four bars a phrase; the Moment motif comes back every fourth bar
 schedule(){if(!this.ac||!this.song||this.ac.state!=='running')return;const S=SONGS[this.song],ac=this.ac,spb=60/S.bpm/4;
  if(this.next<ac.currentTime-.5)this.next=ac.currentTime+.05;
  while(this.next<ac.currentTime+.25){this.stepAt(S,this.beat,this.next);this.next+=spb;this.beat++;}}
 stepAt(S,b,t){const st=b%16,bar=(b>>4)%4,deg=S.prog[bar],root=S.root+deg,ac=this.ac,M=this.music,sc=S.scale;
  const note=(i,o=0)=>root+12*o+sc[((i%sc.length)+sc.length)%sc.length]+12*Math.floor(i/sc.length);
  if(this.song==='moon'){// silence and breathing; a faint radio beep now and then
   if(st===0&&bar%2===0)this.breath(t);if(st===8&&bar===3)tone(ac,M,t,'sine',1250,1250,.08,.03);return;}
  // bass
  if(st%8===0)tone(ac,M,t,S.inst==='brass'?'sawtooth':'triangle',midi(root-12),midi(root-12),.5,S.inst==='brass'?.08:.11);
  // pads (ice, home, title)
  if(st===0&&(S.inst==='chime'||S.inst==='piano'))for(const i of[0,2,4])tone(ac,M,t,'sine',midi(note(i)),midi(note(i)),2.2,.035,.4);
  // the motif on the last bar of the phrase, otherwise a simple melody from the scale
  if(bar===3&&st%4===0&&st<16){const n=root+12+MOTIF[st/4];this.lead(S.inst,t,n,.28);}
  else if(st%(S.inst==='squeeze'?2:4)===0&&S.inst){const h=(b*7+bar*3)%11;if(h<6)this.lead(S.inst,t,note(h+3,0)+12,.14);}
  // drums
  if(S.drums==='tribal'){if(st===0||st===6||st===10)this.drum(t,70,.5);if(st===4||st===12)this.drum(t,110,.25);}
  if(S.drums==='tension'){if(st%4===0)this.drum(t,55,.35);if(st%2===1)hiss(ac,this.noise,M,t,.05,6000,6000,1,.02,'highpass');}
  if(S.drums==='shanty'){if(st%8===0)this.drum(t,60,.45);if(st%8===4)hiss(ac,this.noise,M,t,.08,2500,1200,1,.08,'bandpass');}
 }
 lead(inst,t,n,v){const ac=this.ac,M=this.music,f=midi(n);
  if(inst==='brass'){tone(ac,M,t,'sawtooth',f,f,.5,v*.35,.05);tone(ac,M,t,'square',f/2,f/2,.5,v*.12,.05);}
  else if(inst==='chime'){tone(ac,M,t,'sine',f*2,f*2,1.6,v*.4,.002);tone(ac,M,t,'sine',f*5.4,f*5.4,.6,v*.06,.002);}
  else if(inst==='lyre'){tone(ac,M,t,'triangle',f,f*.998,1.0,v*.5,.002);tone(ac,M,t,'sine',f*2,f*2,.5,v*.15,.002);}
  else if(inst==='squeeze'){tone(ac,M,t,'square',f,f,.22,v*.22,.02);tone(ac,M,t,'sawtooth',f*1.005,f*1.005,.22,v*.14,.02);}
  else if(inst==='piano'){tone(ac,M,t,'triangle',f,f,1.4,v*.55,.002);tone(ac,M,t,'sine',f*2,f*2,.7,v*.18,.002);}}
 drum(t,f,v){tone(this.ac,this.music,t,'sine',f*1.8,f*.6,.3,v,.002);hiss(this.ac,this.noise,this.music,t,.05,1800,600,1,v*.15,'lowpass');}
 breath(t){const ac=this.ac;hiss(ac,this.noise,this.music,t,1.1,700,500,.7,.05,'bandpass',.5);hiss(ac,this.noise,this.music,t+1.5,1.2,500,380,.7,.04,'bandpass',.4);}
 // ---- effects
 fx(kind,a=1){if(!this.ac)return;const ac=this.ac,t=ac.currentTime,D=this.sfx,N=this.noise;
  switch(kind){
  case'jump':tone(ac,D,t,'square',260,520,.12,.05);hiss(ac,N,D,t,.06,1800,900,1,.05,'bandpass');break;
  case'land':hiss(ac,N,D,t,.08,600,200,1,.12*a);break;
  case'step':hiss(ac,N,D,t,.04,this.air?300:900,300,1,.04);break;
  case'slide':hiss(ac,N,D,t,.22,5200,3000,3,.05,'bandpass');break;
  case'skid':hiss(ac,N,D,t,.14,1400,500,2,.09,'bandpass');break;
  case'stomp':tone(ac,D,t,'sine',70,35,.25,.22);hiss(ac,N,D,t,.12,400,150,1,.1);break;
  case'press':{const r=62;MOTIF.forEach((m,i)=>{tone(ac,D,t+i*.11,'triangle',midi(r+m),midi(r+m),.5,.16);tone(ac,D,t+i*.11,'sine',midi(r+m+12),midi(r+m+12),.4,.06);});hiss(ac,N,D,t+.4,1.2,200,8000,.5,.12,'bandpass',.5);break;}
  case'rewind':tone(ac,D,t,'sawtooth',900,120,.42,.08);hiss(ac,N,D,t,.42,4000,300,2,.12,'bandpass');tone(ac,D,t+.05,'square',600,80,.35,.04);break;
  case'roar':tone(ac,D,t,'sawtooth',110,60,1.4,.22,.08);tone(ac,D,t,'square',75,45,1.4,.12,.1);hiss(ac,N,D,t,1.3,500,200,1,.25,'lowpass',.1);break;
  case'snap':hiss(ac,N,D,t,.08,2200,800,2,.25);tone(ac,D,t,'square',200,90,.1,.1);break;
  case'growl':tone(ac,D,t,'sawtooth',90,70,.6,.08,.1);hiss(ac,N,D,t,.6,400,300,2,.06,'bandpass',.1);break;
  case'pounce':hiss(ac,N,D,t,.25,1500,500,1,.15);tone(ac,D,t,'sawtooth',220,140,.3,.08);break;
  case'crack':hiss(ac,N,D,t,.05,5000,3000,3,.25,'highpass');hiss(ac,N,D,t+.07,.04,4000,2500,3,.15,'highpass');break;
  case'splash':hiss(ac,N,D,t,.6,1200,300,1,.3);break;
  case'trumpet':tone(ac,D,t,'sawtooth',330,440,.7,.1,.1);tone(ac,D,t,'square',335,445,.7,.05,.1);break;
  case'whistle':tone(ac,D,t,'sine',1800,700,.5,.04);break;
  case'thud':tone(ac,D,t,'sine',90,40,.3,.3);hiss(ac,N,D,t,.25,800,200,1,.2*a);break;
  case'collapse':hiss(ac,N,D,t,.9,1200,150,1,.35);tone(ac,D,t,'sine',70,35,.8,.3);break;
  case'rumble':hiss(ac,N,D,t,2.5,180,60,1,.4,'lowpass',.6);tone(ac,D,t,'sine',45,30,2.5,.3,.6);break;
  case'cannon':tone(ac,D,t,'sine',80,30,.7,.5);hiss(ac,N,D,t,.9,1800,100,1,.5);break;
  case'flash':hiss(ac,N,D,t,.15,900,500,1,.1);break;
  case'creak':tone(ac,D,t,'sawtooth',140,95,.9,.05,.2);tone(ac,D,t+.2,'sawtooth',120,150,.7,.04,.2);break;
  case'roll':hiss(ac,N,D,t,.6,250,180,4,.12,'bandpass');break;
  case'rope':hiss(ac,N,D,t,.12,3000,1500,2,.06,'bandpass');break;
  case'page':[0,4,7].forEach((m,i)=>tone(ac,D,t+i*.06,'sine',midi(84+m),midi(84+m),.4,.08));break;
  case'liftoff':hiss(ac,N,D,t,2,300,80,1,.4,'lowpass',.3);break;
  case'medal':[0,7,12,16].forEach((m,i)=>tone(ac,D,t+i*.08,'triangle',midi(72+m),midi(72+m),.5,.1));break;
  case'tick':tone(ac,D,t,'square',1500,1500,.03,.04);break;
  case'click':tone(ac,D,t,'square',900,700,.04,.04);break;
  case'whoosh':hiss(ac,N,D,t,.5,300,3000,1,.12,'bandpass',.2);break;
  }}
}
