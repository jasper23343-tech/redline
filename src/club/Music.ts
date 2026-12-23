// Original 116 BPM loop. Schedule against the audio clock, independent of frame rate.
export class Music {
  private ctx?:AudioContext;
  private master?:GainNode;
  private beat=0;
  private next=0;
  private loop=0;
  set(enabled:boolean,volume:number){
    if(!enabled){clearInterval(this.loop);void this.ctx?.suspend();return}
    const a=this.ctx??=new AudioContext();
    void a.resume();
    if(!this.master){
      const filter=a.createBiquadFilter();filter.frequency.value=3500;
      this.master=a.createGain();this.master.connect(filter);filter.connect(a.destination);
    }
    const out=this.master;out.gain.value=.28*volume;
    const tone=(t:number,f:number,len:number,gain:number,wave:OscillatorType='sine',kick=false)=>{
      const o=a.createOscillator(),v=a.createGain();o.type=wave;
      o.frequency.setValueAtTime(f,t);if(kick)o.frequency.exponentialRampToValueAtTime(45,t+.093);
      v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(gain,t+(kick?.003:.026));
      v.gain.exponentialRampToValueAtTime(.0001,t+len);
      o.connect(v);v.connect(out);o.start(t);o.stop(t+len);
    };
    const noise=a.createBuffer(1,Math.floor(a.sampleRate*.15),a.sampleRate);
    const samples=noise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    const hat=(t:number)=>{
      const src=a.createBufferSource(),v=a.createGain(),hp=a.createBiquadFilter();
      hp.type='highpass';hp.frequency.value=3000;src.buffer=noise;
      v.gain.setValueAtTime(.18,t);v.gain.exponentialRampToValueAtTime(.0001,t+.12);
      src.connect(hp);hp.connect(v);v.connect(out);src.start(t);
    };
    clearInterval(this.loop);this.next=a.currentTime+.04;
    this.loop=window.setInterval(()=>{
      if(this.next<a.currentTime)this.next=a.currentTime+.02;
      while(this.next<a.currentTime+.34){
        const t=this.next,i=this.beat++%64;
        const chord=[[38,53,57,60,64],[34,53,57,62,65],[41,52,57,60,67],[36,52,55,59,62]][i>>4];
        const hz=(n:number)=>440*2**((n-69)/12);
        if(i%4===0)tone(t,148,.35,.86,'sine',true);
        if(i%4===2){hat(t);tone(t,hz(chord[0]),.46,.46,'triangle')}
        if([2,7,12].includes(i%16))for(const n of chord.slice(1))tone(t,hz(n),1.32,.11,'triangle');
        if([1,6,9,14].includes(i%16))tone(t,hz(chord[1+i%4]+12),.72,.068);
        this.next+=15/116;
      }
    },60);
  }
}
