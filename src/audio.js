// Short synthesized cues and an original minor-key shift pulse.
export class CabinetAudio {
  constructor(){this.muted=false;this.step=0;this.next=0;this.lastShot=0;this.lastHit=0;this.lastHurt=-1;}
  unlock(){
    try {
      if(!this.ctx){this.ctx=new AudioContext();this.master=this.ctx.createGain();this.master.gain.value=this.muted?0:.45;this.master.connect(this.ctx.destination);}
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
    }catch{/* Play remains available without Web Audio. */}
  }
  mute(v){this.muted=v;if(this.master)this.master.gain.setTargetAtTime(v?0:.45,this.ctx.currentTime,.02);}
  tone(freq,dur,type='triangle',amp=.09,delay=0,end=freq){
    if(!this.ctx||this.muted||this.ctx.state!=='running')return;
    const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g);g.connect(this.master);o.start(t);o.stop(t+dur+.01);
  }
  play(name){
    if(!this.ctx||this.muted)return;const t=this.ctx.currentTime;
    if(name==='shot'){if(t-this.lastShot>.11){this.tone(460,.065,'triangle',.045,0,160);this.lastShot=t;}}
    else if(name==='hit'){if(t-this.lastHit>.09){this.tone(150,.065,'square',.025,0,55);this.lastHit=t;}}
    else if(name==='reward'||name==='win'){(name==='win'?[262,330,392,523,659,784]:[392,494,587,784]).forEach((f,i)=>this.tone(f,.15,'triangle',.17,i*.065));}
    else if(name==='boom'){this.tone(130,.32,'sawtooth',.13,0,24);this.tone(280,.16,'triangle',.09,.06,55);}
    else if(name==='hurt'||name==='lose'){if(t-this.lastHurt>.16){this.tone(200,.23,'sawtooth',.08,0,52);this.lastHurt=t;}}
    else if(name==='warn'){this.tone(233,.13,'square',.05);this.tone(233,.13,'square',.05,.23);}
    else this.tone(570,.12,'triangle',.1,0,800);
  }
  music(dt,chapter,boss){
    this.next-=dt;if(this.next>0)return;this.next=boss?.215:.29;
    const phrase=[0,7,12,7,3,10,7,3,0,7,12,14,10,7,3,7],i=this.step++%16;
    const root=[98,110,123.47][chapter];
    this.tone(root*2**(phrase[i]/12),.16,'triangle',.048);
    if(i%4===0)this.tone(root/2,.24,'sine',.12);
  }
}
