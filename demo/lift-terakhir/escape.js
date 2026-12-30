import {CORRIDOR_SPACE,projectOnFloor} from './corridor-space.js';
import {MAX_RESCUES} from './simulation.js';
const clamp=v=>Math.max(0,Math.min(1,v));
export function escapePose(visitor,index,time){
 const progress=clamp(visitor.progress),depth=1.1+7.9*progress,lane=[-.24,.22,-.10,.14][index%4];
 const projected=projectOnFloor(CORRIDOR_SPACE.exitLobby,depth,lane),{height}=projected;
 return {...projected,visible:time>=visitor.delay&&progress<1,
  frame:Math.floor(visitor.gaitPhase*2)%4,phase:visitor.gaitPhase*2%4,
  bob:Math.abs(Math.sin(visitor.gaitPhase*Math.PI))*height*.007,
  // They pass through the actual far doorway, rather than vanishing mid-floor.
  alpha:clamp((1-progress)/.09)};
}
export function cabinCount(sim){return sim.phase==='exit'?sim.escapees.filter(v=>v.progress<.13).length:sim.rescued.length;}
export function cabinReadout(sim){return cabinCount(sim)+'／'+MAX_RESCUES;}
