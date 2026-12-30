import {isGiant,RUSH} from './ambush.js';
import {BREAKER,STEPS,rushPath,stompNear} from './breach.js';
// Material recordings and a commissioned musical loop. PCM is decoded without
// creating an audible context before the player enables sound.
export function readPcmWav(bytes){
 const d=new DataView(bytes),tag=(at,n)=>String.fromCharCode(...new Uint8Array(bytes,at,n));if(tag(0,4)!=='RIFF'||tag(8,4)!=='WAVE')throw Error('Invalid PCM recording');
 let channels=0,rate=0,bits=0,format=0,offset=0,length=0;
 for(let at=12;at+8<=d.byteLength;){const id=tag(at,4),size=d.getUint32(at+4,true);if(id==='fmt '){format=d.getUint16(at+8,true);channels=d.getUint16(at+10,true);rate=d.getUint32(at+12,true);bits=d.getUint16(at+22,true);}if(id==='data'){offset=at+8;length=size;}at+=8+size+(size%2);}
 if(format!==1||bits!==16||!channels||!rate||!offset||offset+length>d.byteLength)throw Error('Unsupported PCM recording');
 const frames=Math.floor(length/2/channels),samples=Array.from({length:channels},()=>new Float32Array(frames));for(let i=0;i<frames;i++)for(let c=0;c<channels;c++)samples[c][i]=d.getInt16(offset+(i*channels+c)*2,true)/32768;return{rate,samples,duration:frames/rate};
}
export class LiftAudio{
 constructor(){this.enabled=false;this.active=false;this.recordings=new Map();this.buffers=new Map();this.stepIndex=0;this.musicOffset=0;this.eventsPlayed=0;this.played={};}
 load(id,bytes){this.recordings.set(id,readPcmWav(bytes));}
 buffer(id){if(this.buffers.has(id))return this.buffers.get(id);const pcm=this.recordings.get(id);if(!pcm||!this.ctx)return null;const b=this.ctx.createBuffer(pcm.samples.length,pcm.samples[0].length,pcm.rate);pcm.samples.forEach((x,i)=>b.copyToChannel(x,i));this.buffers.set(id,b);return b;}
 async unlock(){if(!this.enabled)return;try{if(!this.ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.ctx=new A();this.master=c.createGain();this.master.gain.value=0;this.compressor=c.createDynamicsCompressor();this.compressor.threshold.value=-15;this.compressor.knee.value=12;this.compressor.ratio.value=3;this.master.connect(this.compressor);this.compressor.connect(c.destination);this.music=c.createGain();this.music.gain.value=.42;this.music.connect(this.master);this.motor=c.createGain();this.motor.gain.value=0;this.motor.connect(this.master);const b=this.buffer('motor');if(b){this.motorSource=c.createBufferSource();this.motorSource.buffer=b;this.motorSource.loop=true;this.motorSource.connect(this.motor);this.motorSource.start();}}if(this.ctx.state==='suspended'||this.ctx.state==='interrupted')await this.ctx.resume();this.apply();}catch{}}
 setEnabled(value){this.enabled=value;if(value)this.unlock();else this.apply();}
 setActive(value){this.active=value;this.apply();}
 reset(){this.stopRev();this.stopMusic();this.musicOffset=0;this.stepIndex=0;}
 startMusic(){if(this.musicSource)return;const b=this.buffer('bgm');if(!b)return;const n=this.ctx.createBufferSource();n.buffer=b;n.loop=true;n.connect(this.music);this.musicStarted=this.ctx.currentTime;n.start(0,this.musicOffset%b.duration);this.musicSource=n;}
 stopMusic(){if(!this.musicSource||!this.ctx)return;const n=this.musicSource;this.musicOffset+=Math.max(0,this.ctx.currentTime-this.musicStarted);this.musicSource=null;try{n.stop(this.ctx.currentTime+.055);}catch{}n.onended=()=>n.disconnect();}
 apply(){if(!this.ctx)return;const on=this.enabled&&this.active;if(!on)this.stopRev();this.master.gain.setTargetAtTime(on?.72:0,this.ctx.currentTime,.025);if(on)this.startMusic();else this.stopMusic();}
 stopRev(){
  const sound=this.rev;if(!sound)return;
  this.rev=null;
  const now=this.ctx.currentTime;
  sound.gain.gain.setTargetAtTime(0,now,.018);
  try{sound.source.stop(now+.075);}catch{}
 }
 updateRev(sim){
  const v=sim.visitors?.[0];
  if(!isGiant(v)||!sim.encounterStarted||!this.enabled||!this.active)return this.stopRev();
  const elapsed=sim.attack===v?sim.phaseTime:v.blocked?sim.clock-v.blockedAt:0;
  const age=sim.attack===v||v.blocked?RUSH+elapsed:sim.openTime-v.delay;
  if(age<0||age>2.19)return this.stopRev();
  const open=sim.attack===v?1:sim.door;
  const level=(.19+.58*v.progress*v.progress)*(.31+.69*open);
  const cutoff=(1550+v.progress*5000)*(.15+.85*open);
  // Resume at the current point in the cue after a pause or unmute.
  if(!this.rev)this.rev=this.play('saw',level,1,.11,cutoff,null,age);
  if(!this.rev)return;
  this.rev.gain.gain.setTargetAtTime(level,this.ctx.currentTime,.031);
  this.rev.filter.frequency.setTargetAtTime(cutoff,this.ctx.currentTime,.042);
 }
 update(sim){if(!this.ctx)return;this.updateRev(sim);const t=this.ctx.currentTime,moving=sim.state==='playing'&&sim.phase==='travel';this.motor.gain.setTargetAtTime(moving?.4:0,t,moving?.3:.075);const tense=['arrive','opening','open','closing'].includes(sim.phase);this.music.gain.setTargetAtTime(sim.state==='attacking'?.035:sim.phase==='exit'?.28:tense?.12:.42,t,.18);}
 stopDoor(){if(!this.doorSound||!this.ctx)return;const sound=this.doorSound;this.doorSound=null;sound.gain.gain.setTargetAtTime(0,this.ctx.currentTime,.012);try{sound.source.stop(this.ctx.currentTime+.04);}catch{}}
 play(id,level=1,rate=1,pan=0,cutoff=10000,seconds=null,offset=0){if(!this.ctx||!this.enabled||!this.active)return;const b=this.buffer(id);if(!b)return;const c=this.ctx,n=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();n.buffer=b;n.playbackRate.value=rate;g.gain.value=level;f.type='lowpass';f.frequency.value=cutoff;n.connect(f);f.connect(g);let p;if(c.createStereoPanner){p=c.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(this.master);}else g.connect(this.master);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect();p?.disconnect();};n.start(0,offset);if(seconds!==null){const end=c.currentTime+Math.max(.04,seconds);g.gain.setValueAtTime(level,Math.max(c.currentTime,end-.035));g.gain.linearRampToValueAtTime(0,end);n.stop(end);}this.eventsPlayed++;this.played[id]=(this.played[id]||0)+1;return{source:n,gain:g,filter:f};}
 stomp({beat,door}){
  // Each strike covers the same distance, but not the same amount of time.
  // Use its contact point, independent of when the display catches up.
  const near=stompNear(beat),open=Math.sqrt(door);
  const {x}=rushPath((beat-.5)/STEPS);
  const pan=.32*x+(beat%2?.032:-.032);
  const level=.18*5.5**near*(.45+.55*open);
  const cutoff=310+near*260+open*(520+near*3100);
  const take=(beat-1)%4;
  this.play('stomp-'+take,level,beat>4?.96:1,pan,cutoff);
 }
 event(e){
  if(e.type==='step'&&e.kind===BREAKER)return this.stomp(e);
  if(e.type==='breach')this.play('breach',.87,1,.58,6100);
  if(e.type==='breakthrough')this.play('ceiling',.57,1,-.045,5300);
  if(e.type==='land')this.play('crash',.76,1,-.045,4200);
  if(e.type==='doorRelease'){this.stopDoor();this.doorSound=this.play('door-open',.65,1,0,10000,e.duration??null);}
  if(e.type==='close'){this.stopDoor();this.doorSound=this.play('door-close',.72,1,0,10000,e.duration??1.45);}
  if(e.type==='roomLatch')this.play('latch',.33,.74,-.59,1950);
  if(e.type==='latch')this.play('latch',.62);
  if(e.type==='sealed'){this.stopDoor();this.play('seal',.55);}
  if(e.type==='arrive')this.play('arrive',.55);
  if(e.type==='arrive')this.play('bell',.72);
  if(e.type==='button')this.play('button',.76,1,.16,7200);
  if(e.type==='step'){const near=1-e.distance;this.play('step-'+this.stepIndex++%4,(e.runner?.68:.36)*(.07+.93*near*near)*(e.weight??1),e.runner?.9:1,(e.side||0)*near*.18+(e.foot?1:-1)*near*.04,400+near*3700);}
  if(e.type==='blocked'){
   if(e.kind===BREAKER)this.play('door-slam',1.08,1,0,5200);
   else this.play('blocked',.85);
  }
  if(e.type==='board')this.play('board',.45);
  if(e.type==='attack'&&!isGiant(e))this.play('attack',.85);
 }
 get snapshot(){return{loaded:this.recordings.size,context:this.ctx?.state||'none',musicPlaying:!!this.musicSource,eventsPlayed:this.eventsPlayed,played:{...this.played},enabled:this.enabled,active:this.active};}
}
