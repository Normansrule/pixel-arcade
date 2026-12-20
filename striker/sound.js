// STRIKER 11 — synthesized audio (no files): crowd bed + roars, referee whistle, ball strikes, post, net, chants.
import {boot,master,gain,tone,hiss} from '../js/kit3d/audio.js';
export class Sound{
 constructor(){this.ac=null;this.on=true;this.hypeV=0;}
 init(){if(this.ac)return;boot(this,ac=>{this.out=master(ac,.75,-24,12);
  const n=ac.sampleRate*3,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let p=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;p=p*.97+w*.03;d[i]=w*.6+p*3;}this.noise=b;
  // crowd bed: two band-passed noise layers with slow swells
  const bed=(f,q,g)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=.7+Math.random()*.2;const bf=ac.createBiquadFilter();bf.type='bandpass';bf.frequency.value=f;bf.Q.value=q;const gg=gain(ac,g,this.out);s.connect(bf);bf.connect(gg);s.start();return{gg,bf};};
  this.bedA=bed(520,.7,.05);this.bedB=bed(1400,.9,.025);
  const lfo=ac.createOscillator();lfo.frequency.value=.13;const lg=gain(ac,.018,this.bedA.gg.gain);lfo.connect(lg);lfo.start();});}
 // rain on the stands: a soft high hiss plus a lower patter, faded in and out
 rain(on){if(!this.ac)return;const ac=this.ac,t=ac.currentTime;if(!this.rn){const src=ac.createBufferSource();src.buffer=this.noise;src.loop=true;src.playbackRate.value=1.3;const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=2400;
   const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=9000;const g=gain(ac,0,this.out);src.connect(hp);hp.connect(lp);lp.connect(g);src.start();this.rn=g;}
  this.rn.gain.setTargetAtTime(on?.05:0,t,.8);}
 hype(v){if(!this.ac)return;const t=this.ac.currentTime;this.bedA.gg.gain.setTargetAtTime(.05+v*.3,t,.3);this.bedB.gg.gain.setTargetAtTime(.025+v*.16,t,.3);this.bedA.bf.frequency.setTargetAtTime(520+v*260,t,.4);}
 _n(dur,f0,f1,q,vol,type='bandpass',delay=0,att=.01){hiss(this.ac,this.noise,this.out,this.ac.currentTime+delay,dur,f0,f1,q,vol,type,att,20);}
 _o(type,f0,f1,dur,vol,delay=0,att=.008){tone(this.ac,this.out,this.ac.currentTime+delay,type,f0,f1,dur,vol,att);}
 whistle(len=.35,delay=0){const ac=this.ac,t=ac.currentTime+delay;const o=ac.createOscillator(),o2=ac.createOscillator(),lfo=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain();o.frequency.value=2850;o2.frequency.value=2930;lfo.frequency.value=38;lg.gain.value=180;
  lfo.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.02);g.gain.setValueAtTime(.07,t+len);g.gain.exponentialRampToValueAtTime(.001,t+len+.08);
  o.connect(g);o2.connect(g);g.connect(this.out);[o,o2,lfo].forEach(x=>{x.start(t);x.stop(t+len+.1);});}
 // terrace chants: four original call-and-response tunes. A "choir" of detuned saws + breath noise through a vowel formant,
 // claps on the off-beats and a bass drum from the home end. Everything is scheduled ahead on the audio clock.
 chant(n){const ac=this.ac;if(!ac||!this.on)return;const t0=ac.currentTime+.05,bus=ac.createGain();bus.gain.value=.9;const f1=ac.createBiquadFilter();f1.type='bandpass';f1.frequency.value=720;f1.Q.value=1.1;const f2=ac.createBiquadFilter();f2.type='bandpass';f2.frequency.value=1150;f2.Q.value=1.6;
  const mix=ac.createGain();mix.gain.value=1;f1.connect(mix);f2.connect(mix);mix.connect(this.out);bus.connect(f1);bus.connect(f2);
  const T=[{b:.34,s:[[0,2],[0,1],[3,1],[5,2],[3,2],[0,2],[0,1],[3,1],[5,2],[7,2]],clap:[2,3,6,7]},{b:.3,s:[[7,1],[7,1],[5,2],[3,1],[3,1],[0,2],[7,1],[7,1],[5,2],[3,2],[0,2]],clap:[3,7,11,15]},
   {b:.42,s:[[0,3],[5,1],[7,2],[5,2],[0,3],[5,1],[3,4]],clap:[4,5,6,12,13,14]},{b:.26,s:[[0,1],[0,1],[0,2],[3,1],[3,1],[3,2],[5,1],[5,1],[7,2],[5,2],[3,2]],clap:[2,3,6,7,10,11,14,15]}][n%4];
  const root=[147,165,131,156][n%4];let t=t0,beats=0;for(let rep=0;rep<2;rep++)for(const[st,len]of T.s){const f=root*Math.pow(2,st/12),d=len*T.b;
   for(let v=0;v<5;v++){const o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';const det=(Math.random()-.5)*.045,lag=Math.random()*.06;o.frequency.setValueAtTime(f*(1+det)*(v===4?2:1)*.97,t+lag);o.frequency.linearRampToValueAtTime(f*(1+det)*(v===4?2:1),t+lag+.07);
    g.gain.setValueAtTime(0,t+lag);g.gain.linearRampToValueAtTime(.036*(rep?1.15:.85),t+lag+.06);g.gain.setValueAtTime(.032,t+lag+d*.7);g.gain.linearRampToValueAtTime(0,t+lag+d*.98);o.connect(g);g.connect(bus);o.start(t+lag);o.stop(t+lag+d+.02);}
   hiss(ac,this.noise,bus,t,d*.9,900,700,.8,.12,'bandpass',.05,20);t+=d;beats+=len;}
  for(let rep=0;rep<2;rep++)for(const c of T.clap){const tc=t0+(c+rep*beats/2)*T.b;for(let k=0;k<3;k++)hiss(ac,this.noise,this.out,tc+k*.012,.07,2400,1500,.9,.06,'bandpass',.002,20);}
  for(let i=0;i<beats;i+=2){tone(ac,this.out,t0+i*T.b,'sine',92,44,.22,.16,.004);}}
 play(k,a=1){if(!this.ac||!this.on)return;try{switch(k){
  case'kick':this._o('sine',150+a*2,55,.12,Math.min(.45,.12+a*.012));this._n(.05,3000,900,1.2,Math.min(.25,a*.01),'bandpass');break;
  case'touch':this._o('sine',120,60,.07,.08);break;
  case'bounce':this._o('sine',95,45,.1,Math.min(.18,a*.025));break;
  case'post':[880,1320,1990,2650].forEach((f,i)=>this._o('sine',f,f*.98,.9-i*.15,.07/(i+1)));this._o('sine',220,180,.3,.12);break;
  case'net':this._n(.35,5200,1800,.6,Math.min(.22,.05+a*.01),'highpass');break;
  case'tackle':this._n(.12,700,200,1,.18,'lowpass');this._o('sine',110,50,.12,.12);break;
  case'whistle':this.whistle(a===2?.85:a===3?.18:.32);if(a===3){this.whistle(.18,.28);this.whistle(.8,.56);}break;
  case'roar':this._n(3.2,700,500,.5,.38,'bandpass',0,.25);this._n(3,1900,1200,.7,.16,'bandpass',.05,.3);break;
  case'ooh':this._n(1.5,500,900,1.6,.2,'bandpass',0,.25);this._n(1.4,1100,700,2,.08,'bandpass',.1,.3);break;
  case'groan':this._n(1.3,600,300,1.2,.16,'bandpass',0,.15);break;
  case'clap':for(let i=0;i<3;i++)this._n(.09,2200,1500,.8,.12,'bandpass',i*.33);break;
  case'card':this._o('square',520,520,.12,.04);break;
  case'board':this._n(.09,1400,500,1.5,Math.min(.2,a*.02),'bandpass');this._o('triangle',240,150,.1,Math.min(.14,a*.015));break;
  case'whoosh':this._n(.32,900,3800,.9,Math.min(.2,.06+a*.14),'bandpass',0,.03);this._o('sine',95,42,.22,Math.min(.4,.15+a*.2));break;
  case'boo':this._n(1.8,260,210,2.2,.2,'bandpass',0,.3);this._n(1.6,330,250,3,.12,'bandpass',.1,.35);for(let i=0;i<4;i++)this._o('sine',2500+Math.random()*900,2300+Math.random()*700,.35+Math.random()*.3,.012,.2+Math.random()*1.1,.05);break;
  case'applause':{const t=this.ac.currentTime;for(let i=0;i<46;i++)hiss(this.ac,this.noise,this.out,t+Math.random()*1.9*(.3+i/46),.05,1500+Math.random()*1800,1200,1.2,.05*(1-i/60),'bandpass',.002,20);break;}
  case'horn':[233,277,349].forEach((f,i)=>{this._o('sawtooth',f,f*.985,1.5,.035,.05+i*.02,.06);this._o('square',f/2,f/2*.985,1.5,.02,.05,.08);});break;
  case'heart':this._o('sine',62,38,.16,.28);this._o('sine',58,36,.16,.2,.21);break;
  case'chant':this.chant(a|0);break;
  case'ui':this._o('sine',a?990:660,a?990:660,.08,.06);break;}}catch(e){}}}
