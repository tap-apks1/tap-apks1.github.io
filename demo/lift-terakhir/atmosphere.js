import {rushTravel,rushPath,breakLight} from './breach.js';
import {sidePath,sideTravel} from './side-room.js';
import {isGiant,charge,strides,FALL,impactLight} from './ambush.js';
import {ENTITY_ART,ENTITY_HEIGHT} from './cast.js';
import {stepsFor} from './walk-3d.js';
import {CORRIDOR_SPACE,projectOnFloor} from './corridor-space.js';
import {entityTravel,entityFrame,stepPhase,approachPhase,entityFootPhase,entityAttack} from './entity-motion.js';
const unit=v=>Math.max(0,Math.min(1,v));
export const smooth=v=>{v=unit(v);return v*v*(3-2*v);};
export const OPEN_SECONDS=1.95,CLOSE_SECONDS=1.45,OPEN_RELEASE_SECONDS=.27,ENCOUNTER_GAP=.46;
export const CORRIDOR_HORIZON=.37;
export function arrivalHold(seed,floor){return .54+(((seed^floor*719)>>>0)%90)/1000;}
// A first narrow crack, a mechanical hesitation, then the full opening.
export function openingAmount(seconds){
 if(seconds<.16)return .06*unit(seconds/.16);
 if(seconds<OPEN_RELEASE_SECONDS)return .06;
 return .06+.94*smooth((seconds-OPEN_RELEASE_SECONDS)/(OPEN_SECONDS-OPEN_RELEASE_SECONDS));
}
export function gaitPhase(visitor,openTime){
 const elapsed=Math.max(0,Math.min(visitor.duration,openTime-visitor.delay));
 if(isGiant(visitor))return Math.floor(strides(elapsed)+.500001);
 if(visitor.breach)return Math.floor(stepsFor(visitor)*rushTravel(elapsed/visitor.duration)+.5);
 if(visitor.kind==='entity')return entityFootPhase(visitor.archetype,elapsed/visitor.duration,stepsFor(visitor),visitor.cycles);
 const progress=elapsed/visitor.duration;
 const n=stepsFor(visitor);
 if(visitor.sideRoom)return n*sideTravel(progress);
 if(visitor.kind==='runner'&&elapsed>0)return Math.min(n,n*progress**1.15+.5);
 return n*progress;
}
export function approachFraction(visitor){return visitor.breach?rushTravel(unit(visitor.progress)):visitor.sideRoom?sideTravel(unit(visitor.progress)):isGiant(visitor)?charge(visitor.progress):visitor.kind==='entity'?entityTravel(visitor.archetype,unit(visitor.progress),visitor.cycles):visitor.kind==='runner'||visitor.pursuing?Math.pow(unit(visitor.progress),1.15):unit(visitor.progress);}
export function visitorPose(visitor,openTime,space=CORRIDOR_SPACE.ward){
 const runner=visitor.kind==='runner'||visitor.pursuing,p=unit(visitor.progress),q=approachFraction(visitor);
 // These are world distances: the feet stay on the floor and the head stays
 // near the camera horizon instead of a tiny sprite floating towards us.
 const start=runner?13:visitor.startDepth||4.8;
 const sideDoor=visitor.breach?rushPath(q):visitor.sideRoom?sidePath(q):null;
 const depth=sideDoor?sideDoor.z-.27*q:start-(start-1.3)*q;
 const side=visitor.look%2?1:-1,baseLane=visitor.lane??(visitor.kind==='entity'&&ENTITY_ART[visitor.archetype]?.wide?0:visitor.pursuing?side*.46:runner?0:side*.38);
 // One straight path in the hallway towards the elevator entrance. Closing
 // the door never changes the path, distance, or apparent body size. The
 // steel leaves can naturally obscure a visitor who reaches the doorway.
 const entryLane=Math.max(-.14,Math.min(.14,baseLane));
 const lane=sideDoor?sideDoor.x:baseLane+(entryLane-baseLane)*q;
 const projected=projectOnFloor(space,depth,lane),{height,foot}=projected;
 const reveal=sideDoor?visitor.delay:isGiant(visitor)?visitor.delay-FALL:visitor.pursuing?Math.max(0,visitor.delay-.12):visitor.kind!=='human'&&visitor.delay>2?visitor.delay-.85:0;
 const stride=visitor.gaitPhase??gaitPhase(visitor,openTime),moving=openTime>visitor.delay&&!visitor.blocked;
 const bob=visitor.kind==='mimic'||visitor.kind==='entity'||visitor.kind==='runner'?0:runner?.012:.005;
 return {...projected,visible:openTime>=reveal,reveal:smooth(openTime/.18),height,foot,
  x:sideDoor?(328+310*lane/depth)/640:projected.x+(visitor.kind==='entity'?0:Math.sin(stride*Math.PI)*height*(runner?.002:.001)),
  bob:moving?Math.abs(Math.sin(stride*Math.PI))*height*bob:0,
  frame:visitor.kind==='entity'?entityFrame(visitor.archetype,p,stepsFor(visitor),visitor.cycles):Math.floor(stride*2)%4,shade:visitor.breach?Math.round(4*(1-smooth((2.16-sideDoor.x)/.85))):sideDoor?Math.round(5*(1-smooth((sideDoor.x+2.32)/.94))):runner?Math.round((1-q)*(visitor.pursuing?2:4)):Math.round((1-p)*1.5),
  phase:visitor.breach?stepPhase(q*stepsFor(visitor),stepsFor(visitor)):visitor.kind==='entity'?approachPhase(visitor.archetype,p,stepsFor(visitor),visitor.cycles):visitor.kind==='runner'?stepPhase(q*stepsFor(visitor),stepsFor(visitor)):visitor.kind==='mimic'&&stride>=6?4-1/24:stride*2%4,
  cycle:visitor.kind==='mimic'?Math.min(2,Math.floor(stride/2)):0,distance:1-q};
}
// Offsets from the support plane to the eyes in the final baked poses.
// Bring the face into the portrait opening as the shoulders pass the door.
const closeLift={'sack-head':.095,'moth-host':.051,'split-face':.108,'many-eyes':.164,'mirror-face':.042,runner:.15,
 zombie:.172,hasshaku:-.09,anomaly:-.046};
export function attackPose(visitor,openTime,elapsed,space=CORRIDOR_SPACE.ward){
 const start=visitorPose(visitor,openTime,space),action=visitor.kind==='entity'?entityAttack(visitor.archetype,elapsed):null,amount=action?.amount??smooth(elapsed/.72),zoom=1+2.2*amount,baseHeight=start.height*zoom;
 const scale=visitor.kind==='entity'?(ENTITY_HEIGHT[visitor.archetype]||1):1;
 const focus=closeLift[visitor.kind==='entity'?visitor.archetype:visitor.kind];
 const lift=focus??(ENTITY_ART[visitor.archetype]?.attackLift||0);
 const x=focus?start.x+(.45-start.x)*amount:start.x;
 // Low bodies leap at the player after crossing the entrance. This starts
 // at their actual floor position, without repositioning them at a window.
 return {x,height:baseHeight*scale,foot:space.horizonY+baseHeight*(.95-lift*smooth(elapsed/.45)),frame:action?.frame??(start.frame+Math.floor(elapsed*5))%4,phase:action?.phase??(visitor.kind==='mimic'?start.phase:visitor.kind==='runner'?8+4*unit(elapsed/.64):(start.phase+elapsed*5)%4),cycle:start.cycle};
}
// Draw distant bodies first, using floor depth rather than creature height.
// A queued intruder must not sit on top of the person being rescued.
export function landingVisitors(visitors,openTime,encounterStarted=true,space=CORRIDOR_SPACE.ward){return encounterStarted?visitors.filter(v=>!v.entered).map(v=>({visitor:v,pose:visitorPose(v,openTime,space)})).filter(item=>item.pose.visible).sort((a,b)=>a.pose.height-b.pose.height):[];}
// Timing of the first visible movement, its accent and the completed
// gesture. Preserve velocity across the accent, with rest at both ends.
const transformation={
 spiral:[.44,.86,1.55],brain:[.51,.93,1.43],neck:[.57,.87,1.24],
 mouth:[.46,.94,1.73],veil:[.54,1.01,1.83]
};
export function transformationPose(type,elapsed){
 const [start,mid,end]=transformation[type];
 const distance=elapsed<mid?(elapsed-start)/(mid-start):(elapsed-mid)/(end-mid);
 const t=unit(distance),rate=2*(elapsed<mid?mid-start:end-mid)/(end-start);
 return elapsed<mid?smooth(t)-rate*t*t*(1-t):1+smooth(t)+rate*t*(1-t)*(1-t);
}
export function mimicStage(visitor,openTime){
 if(visitor.kind!=='mimic')return 0;
 return Math.round(transformationPose(visitor.anomaly,openTime-visitor.delay));
}
export function encounterLighting(sim){
 const active=['arrive','opening','open','closing'].includes(sim.phase)&&sim.state==='playing';
 // A single tired fluorescent dip as the gap first becomes wide. No strobe.
 const dip=sim.phase==='opening'&&sim.phaseTime>=.58&&sim.phaseTime<.71?.13:0;
 const v=sim.visitors?.[0];
 const crush=!sim.encounterStarted?0:v?.breach?breakLight(sim.openTime-v.delay):isGiant(v)?impactLight(sim.openTime-v.delay):0;
 return {depth:active?.38:.24,hall:active?.025+dip+crush:0,cabin:active?.10+crush*.27:0};
}
