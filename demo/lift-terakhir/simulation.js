import {BREAKER,BREAK_RUSH,rushStart} from './breach.js';
import {ambushFloor,isGiant,FALL,GAP,RUSH} from './ambush.js';
import {arrivalHold,OPEN_SECONDS,openingAmount,gaitPhase,approachFraction,CLOSE_SECONDS,OPEN_RELEASE_SECONDS,ENCOUNTER_GAP} from './atmosphere.js';
import {ENTITY_MOTIONS} from './entity-motion.js';
import {HUMAN_TYPES,PAINTED_MIMICS,OTHER_MIMICS,CORE_ENTITY_TYPES,NEW_ENTITY_TYPES,ENTITY_ART} from './cast.js';
import {entrance} from './walk-3d.js';
import {SIDE_OPEN,SIDE_EXIT,roomStart} from './side-room.js';
import {corridorKey} from './corridor-space.js';
export const VERSION='0.22.32';
export const MAX_RESCUES=15;
// Lone threats use the arrival bell as their time origin.
export const SOLO_ENTRY=4;
const SOLO_HOLD=.25,SOLO_OPEN=1.02,SOLO_REVEAL=.80,AMBUSH_REVEAL=.50;
export const START_FLOOR=50,EXIT_FLOOR=1;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export function random(seed){let n=seed>>>0;return()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}

export function makeRoute(seed,previousHall){
 const r=random(seed),route=new Map();
 const shuffle=items=>{const deck=[...items];for(let i=deck.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;};
 const civilian=()=>({kind:'human',look:0,rushed:true,delay:.08,duration:2.8});
 // Only the two tutorial landings have fixed roles. Draw the rest as
 // complete encounters so a pursuit never gets split across two floors.
 const disguises=shuffle(PAINTED_MIMICS);
 const mimic=(anomaly=disguises.pop())=>({kind:'mimic',anomaly,look:OTHER_MIMICS[anomaly]??Math.floor(r()*2),delay:.12,duration:3.35});
 route.set(48,[civilian()]);
 route.set(45,[mimic()]);

 // Reserve the two encounters that need a particular physical setting.
 const floors=shuffle(Array.from({length:43},(_,i)=>44-i));
 // The first apartment in the shuffled deck gives each entrance equal odds.
 const room=floors.find(f=>corridorKey(f,true)==='apartment');
 route.set(room,[{...civilian(),sideRoom:true}]);
 ambushFloor(route,floors,r,previousHall);

 // Spend exactly thirteen more seats. Every trip includes a pair and a
 // group of three, but their floors, pursuers and head starts vary.
 let seats=MAX_RESCUES-2;
 const encounters=[];
 // The right-hand door belongs to a separate landing and its own visitor.
 const breachFloor=floors.find(f=>!route.has(f)&&corridorKey(f,true)==='apartment');
 route.set(breachFloor,[{kind:BREAKER,breach:true,look:0,
  lane:rushStart.x,startDepth:rushStart.z}]);
 const entities=shuffle([...CORE_ENTITY_TYPES,...shuffle(NEW_ENTITY_TYPES).slice(0,5+Math.floor(r()*4))]);
 const monster=()=>{
  const archetype=entities.pop();
  const v={kind:'entity',archetype,look:6,startDepth:13};
  if(ENTITY_ART[archetype].wide)v.lane=0;
  return v;
 };
 const groups=shuffle([2,3,...Array(4+Math.floor(r()*3)).fill(1)]);
 for(const [i,count] of groups.entries()){
  const threat=i===0?{kind:'runner',look:6}:monster();
  const late=i===1||i>1&&r()<.35;
  encounters.push([...Array.from({length:count},civilian),{...threat,pursuing:true,delay:late?1.35:.4}]);
  seats-=count;
 }
 while(entities.length)encounters.push([monster()]);

 const impostors=1+Math.floor(r()*disguises.length);
 for(let i=0;i<impostors;i++){
  if(seats>1&&r()<.45){
   encounters.push([civilian(),{...mimic(),infiltrating:true,delay:.4}]);
   seats--;
  }else encounters.push([mimic()]);
 }
 while(seats>0){
  const count=seats>1&&r()<.5?2:1;
  encounters.push(Array.from({length:count},civilian));
  seats-=count;
 }
 for(let n=Math.floor(r()*3);n>0;n--)encounters.push([]);

 // Prefer a gap between stops without imposing a predictable rhythm.
 const available=floors.filter(f=>!route.has(f));
 for(const visitors of shuffle(encounters)){
  const spaced=r()<.75?available.findIndex(f=>!route.has(f+1)&&!route.has(f-1)):-1;
  const [floor]=available.splice(Math.max(0,spaced),1);
  route.set(floor,visitors);
 }
 // A shuffled deck avoids showing the same two ordinary faces over and over.
 const people=[0,...shuffle(HUMAN_TYPES.map((_,i)=>i).slice(1))];
 // A group of up to three can straddle the shuffle boundary.
 people.push(...shuffle(people.slice(0,-2)));
 let person=0;
 for(const [,visitors]of [...route.entries()].sort((a,b)=>b[0]-a[0])){
  const humans=visitors.filter(v=>v.kind==='human');if(!humans.length)continue;
  let finish=0;for(const [i,human]of humans.entries()){
   human.look=people[person++];human.delay=.08+i*.22;
   human.duration=([3,4].includes(human.look)?3.05:2.65)+r()*.16+i*.12;
   human.startDepth=4.8+i*1.25;
   if(human.sideRoom){
    human.startDepth=roomStart.z;human.duration=[3,4].includes(human.look)?4.95:4.12;
    human.lane=roomStart.x;human.delay=SIDE_EXIT;
   }
   if(humans.length>1)human.lane=i%2?.25:-.30;
   finish=Math.max(finish,human.delay+human.duration);
  }
  const pursuer=visitors.find(v=>v.pursuing||v.infiltrating);if(pursuer){pursuer.duration=finish+1.97-pursuer.delay;pursuer.look=humans.at(-1).look%2?0:1;}
 }
 // Give the guard one eligible landing, including the false rescue.
 // Keep the tutorial intact and never pair two identical uniforms.
 const slots=[...route].filter(([floor,group])=>floor!==45&&
  group.some(v=>v.kind==='mimic')&&group.every(v=>v.kind!=='human'||v.look!==OTHER_MIMICS.veil));
 const slot=slots[Math.floor(r()*(slots.length+1))];
 let decoy=mimic('veil');
 if(slot){
  const actor=slot[1].find(v=>v.kind==='mimic');
  // The painting replaced by the guard is available for the decoy.
  disguises.push(actor.anomaly);
  Object.assign(actor,{anomaly:decoy.anomaly,look:decoy.look});
  decoy=mimic(disguises[Math.floor(r()*disguises.length)]);
 }
 const singles=encounters.filter(vs=>vs.length===1&&vs[0].kind==='entity');
 const pair=singles[Math.floor(r()*singles.length)];
 const hunter=pair[0],side=decoy.look%2?1:-1;
 Object.assign(decoy,{delay:.60,duration:3.2,lane:side*.47});
 Object.assign(hunter,{pursuing:true,delay:.4,duration:4,look:side>0?0:1});
 if(!ENTITY_ART[hunter.archetype].wide)hunter.lane=-side*.64;
 pair.unshift(decoy);

 // Only lone threats use the four-second clock from the bell.
 for(const visitors of route.values()){
  if(visitors.length!==1||visitors[0].kind==='human')continue;
  const v=visitors[0];
  v.solo=true;
  if(v.breach){
   v.delay=SOLO_ENTRY-BREAK_RUSH-SOLO_REVEAL;
   v.duration=BREAK_RUSH;
  }else if(isGiant(v)){
   v.delay=SOLO_ENTRY-AMBUSH_REVEAL-RUSH;
  }else{
   v.delay=0;
   v.duration=SOLO_ENTRY-SOLO_REVEAL;
   // Let the chase cover more of the corridor at the same pace.
   // Mimics keep their six ordinary steps from the closer starting point.
   if(v.kind==='entity'){
    const speed=v.archetype==='many-eyes'?2.4:2.87;
    v.startDepth=entrance+speed*v.duration;
    const count=ENTITY_MOTIONS[v.archetype].cycles;
    v.cycles=Math.max(1,Math.round(count*v.duration/4));
   }
  }
 }
 return route;
}

export class LiftSimulation{
 constructor(seed=Date.now()){this.reset(seed);}
 reset(seed,previousHall){this.seed=seed;this.route=makeRoute(seed,previousHall);this.floor=START_FLOOR;this.position=START_FLOOR;this.state='title';this.phase='travel';this.door=0;this.clock=0;this.phaseTime=0;this.openTime=0;this.rescued=[];this.escapees=[];this.visitors=[];this.events=[];this.closedByPlayer=false;this.attack=null;this.feedback=0;this.arrivals=0;this.hold=0;this.solo=false;this.stops=0;this.arrivedAt=0;this.latched=false;this.released=false;this.impact=0;this.exitReleased=false;this.encounterStarted=false;}
 emit(type,data={}){this.events.push({type,...data});}
 drain(){return this.events.splice(0);}
 start(){if(this.state!=='title')return;this.state='playing';this.phase='depart';this.phaseTime=0;this.emit('start');}
 get canClose(){return this.state==='playing'&&this.phase==='open'&&this.door===1;}
 close(){
  if(this.state!=='playing')return false;
  // The physical switch clicks even while the doors are locked.
  this.emit('button');
  if(!this.canClose)return false;
  this.feedback=.22;
  this.phase='closing';this.phaseTime=0;this.closedByPlayer=true;this.emit('close',{duration:CLOSE_SECONDS});return true;
 }
 stop(floor){this.stops++;this.floor=floor;this.position=floor;this.phase='arrive';this.phaseTime=0;this.openTime=0;this.encounterStarted=false;this.closedByPlayer=false;this.arrivedAt=this.clock;this.solo=!!this.route.get(floor)?.[0]?.solo;this.hold=this.solo?SOLO_HOLD:arrivalHold(this.seed,floor);this.latched=false;this.released=false;this.impact=0;this.visitors=(this.route.get(floor)||[]).map((v,i)=>({...v,id:floor+'-'+i,progress:0,entered:false,rejected:false,gaitPhase:0}));this.emit('arrive');}
 update(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  // Substeps prevent a slow frame from skipping the doorway collision.
  const start=this.clock;
  while(dt>0){const h=Math.min(dt,1/60);this.step(h);dt-=h;}
  // Sound starts on the displayed frame. Sample a fresh impact at mid-frame,
  // capped at its peak so a slow display never skips the first movement.
  const v=this.visitors[0];
  if(v?.breach&&this.clock-start<=.101){
   const half=(this.clock-start)*.5;
   if(v.stompAt>start)v.stompAt=this.clock-Math.min(.026,half);
   if(v.slamAt>start)v.slamAt=this.clock-Math.min(.020,half);
  }
 }
 blockVisitor(v){
  v.rejected=true;v.blocked=true;v.blockedAt=this.clock;
  if(v.kind==='human'||this.phase==='travel')return;
  this.impact=.18;
  if(v.breach)v.slamAt=this.clock;
  this.emit('blocked',{kind:v.kind});
 }
 advanceVisitor(v){
  const contact=beat=>Math.floor(beat+(v.kind==='mimic'?.5:0));
  const before=contact(v.gaitPhase);
  v.progress=clamp((this.openTime-v.delay)/v.duration);
  v.gaitPhase=gaitPhase(v,this.openTime);
  const beat=contact(v.gaitPhase);
  if(beat<=before)return;
  // The intruder finishes its run outside the car even after an early seal.
  if(v.breach){
   v.stompAt=this.clock;
   this.emit('step',{kind:BREAKER,runner:true,beat,foot:beat%2,door:this.door,distance:1-approachFraction(v)});
  }else if(!v.rejected){
   this.emit('step',{runner:isGiant(v)||v.kind==='runner'||v.pursuing,distance:1-approachFraction(v),
    weight:isGiant(v)?1.32:v.kind==='entity'?(ENTITY_MOTIONS[v.archetype]?.stepGain??1):1,foot:beat%2,
    side:Number.isFinite(v.lane)?Math.sign(v.lane):v.kind==='runner'&&!v.pursuing?0:v.look%2?1:-1});
  }
 }
 step(dt){
  this.feedback=Math.max(0,this.feedback-dt);
  this.impact=Math.max(0,this.impact-dt);
  if(!['playing','attacking'].includes(this.state))return;
  this.clock+=dt;this.phaseTime+=dt;
  if(this.state==='attacking'){
   if(this.phaseTime>=1.85){this.state='result';this.emit('result',{won:false});}return;
  }
  // Also run the fall after an early close. The windows still show the
  // same landing and the rejected visitor advances until it hits the door.
  const lead=this.visitors[0];
  if(lead?.sideRoom&&this.openTime<SIDE_OPEN&&this.openTime+dt>=SIDE_OPEN)this.emit('roomLatch');
  if(lead?.breach&&this.encounterStarted&&this.openTime<lead.delay&&this.openTime+dt>=lead.delay){
   this.emit('breach');
  }
  if(this.encounterStarted&&isGiant(lead)){
   const age=this.openTime-lead.delay;
   if(age<-FALL&&age+dt>=-FALL){
    this.lastAmbushHall=corridorKey(this.floor,true);
    this.emit('breakthrough');
   }
   if(age<0&&age+dt>=0){this.emit('land');this.impact=.18;}
  }
  if(this.phase==='depart'||this.phase==='travel'){
   // Keep the departing floor alive until it has passed the windows.
   if(this.encounterStarted&&this.visitors.some(v=>v.rejected&&!v.entered&&!v.blocked)){
    this.openTime+=dt;
    for(const v of this.visitors)if(v.rejected&&!v.entered&&!v.blocked){
     this.advanceVisitor(v);
     if(v.progress>=1)this.blockVisitor(v);
    }
   }
  }
  if(this.phase==='depart'){
   if(this.phaseTime>=1.35){this.phase='travel';this.phaseTime=0;this.emit('motor');}return;
  }
  if(this.phase==='travel'){
   // Slow enough to see each skipped landing in the door windows.
   const target=Math.max(EXIT_FLOOR,Math.ceil(this.position-1e-6)-1);
   const near=this.route.has(target)||target===EXIT_FLOOR;
   const speed=near?1.05:1.42;
   this.position-=speed*dt;
   if(this.position<=target){
    this.visitors=[];this.encounterStarted=false;
    this.floor=target;this.position=target;this.emit('floor');
    if(target===EXIT_FLOOR){this.phase='exit';this.phaseTime=0;this.latched=false;this.visitors=[];this.escapees=this.rescued.map((v,i)=>({...v,delay:2.15+i*.36,duration:[3,4].includes(v.look)?4.35:3.65,progress:0,escaped:false,gaitPhase:0}));this.emit('arrive');}
    else if(this.route.has(target))this.stop(target);
   }return;
  }
  if(this.phase==='exit'){
   if(!this.latched&&this.phaseTime>.63){this.latched=true;this.emit('latch');}
   if(!this.exitReleased&&this.phaseTime>.8){this.exitReleased=true;this.emit('open');this.emit('doorRelease');}
   if(this.phaseTime>.8)this.door=openingAmount(this.phaseTime-.8);
   for(const v of this.escapees){const before=Math.floor(v.gaitPhase);v.progress=clamp((this.phaseTime-v.delay)/v.duration);v.gaitPhase=Math.max(0,this.phaseTime-v.delay)*3.3;if(v.progress>0&&v.progress<1&&Math.floor(v.gaitPhase)>before)this.emit('step',{runner:false,distance:v.progress,foot:Math.floor(v.gaitPhase)%2,escaping:true});if(v.progress>=1&&!v.escaped){v.escaped=true;this.emit('escape',{id:v.id});}}
   const end=Math.max(3.3,...this.escapees.map(v=>v.delay+v.duration));
   if(this.phaseTime>end+1){this.state='result';this.emit('result',{won:true});}return;
  }
  if(this.phase==='arrive'){
   if(!this.latched&&this.phaseTime>this.hold-.18){this.latched=true;this.emit('latch');}
   if(this.phaseTime>=this.hold){this.phase='opening';this.phaseTime=this.solo?this.phaseTime-this.hold:0;this.emit('open');}return;
  }
  if(this.phase==='opening'){
   const speed=this.solo?OPEN_SECONDS/SOLO_OPEN:1;
   const seconds=this.phaseTime*speed;
   this.door=openingAmount(seconds);
   if(!this.released&&seconds>=OPEN_RELEASE_SECONDS){
    this.released=true;this.emit('doorRelease',{duration:(OPEN_SECONDS-OPEN_RELEASE_SECONDS)/speed});
   }
   const reveal=isGiant(lead)?AMBUSH_REVEAL:SOLO_REVEAL;
   // Let the room, its latch and the passenger share the full-open clock.
   const gap=lead?.sideRoom?1:ENCOUNTER_GAP;
   const visible=this.solo?this.clock-this.arrivedAt>=reveal:this.door>=gap;
   if(!this.encounterStarted&&visible){
    this.encounterStarted=true;
    if(this.solo)this.openTime=this.clock-this.arrivedAt-reveal-dt;
    if(lead?.sideRoom)this.openTime=-dt; // The step below advances to exactly zero.
    this.emit('encounter');
   }
   if(this.door>=1){this.phase='open';this.phaseTime=0;}
  }
  if(this.encounterStarted&&(this.phase==='open'||this.phase==='opening'||this.phase==='closing')){
   this.openTime+=dt;
   for(const v of this.visitors){
    if(v.entered||v.rejected)continue;
    this.advanceVisitor(v);
    if(v.progress>=1){
     // Door panels leave a narrow gap; a body cannot pass that gap.
     const space=v.kind!=='human'||this.rescued.length<MAX_RESCUES;
     if(this.door>(isGiant(v)?GAP:.32)&&space){
      v.entered=true;
      if(v.kind==='human'){this.rescued.push({...v,boardedAt:this.clock});this.arrivals++;this.emit('board');}
      else if(globalThis.__nexoraMod&&globalThis.__nexoraMod.antiMonster){this.blockVisitor(v);}else{this.attack=v;this.state='attacking';this.phaseTime=0;this.emit('attack',{kind:v.kind});return;}
     }else this.blockVisitor(v);
    }
   }
  }
  if(this.phase==='closing'){
   // On a short stop the leaves take up the gap immediately, then
   // brake gently. The latch and closing sound still end together.
   const __fd=(globalThis.__nexoraMod&&globalThis.__nexoraMod.fastDoor)?3:1;this.door=this.solo?clamp(1-this.phaseTime*__fd/CLOSE_SECONDS)**2:clamp(this.door-dt*__fd/CLOSE_SECONDS);
   if(this.door<=0){for(const v of this.visitors)if(!v.entered)v.rejected=true;this.phase='depart';this.phaseTime=0;this.emit('sealed');}
  }
 }
}
