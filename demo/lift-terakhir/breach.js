// Second door on the right, measured on the apartment plate.
export const rightDoor={x:1.92,near:9.47,far:11.24,top:2.42};
export const BREAKER='three-faces';
export const BREAK_RUSH=1.60,BUCKLE=.135,STEPS=7,GRAB=1.16;
export const rushStart={x:2.26,z:10.53};
const angle=1.20,exit=.09;
const dx=rushStart.x+.17,dz=rushStart.z-1.57;
const radius=(dx*Math.cos(exit)-dz*Math.sin(exit))/(1-Math.cos(angle-exit));
const arc=radius*(angle-exit);
export const rushLength=arc+dx*Math.sin(exit)+dz*Math.cos(exit)-radius*Math.sin(angle-exit);
// Carry the impact into a banked turn, accelerate along the tangent.
export const rushTravel=t=>t*(.85+.15*t*t);
export const stompNear=beat=>(beat-1)/(STEPS-1);

// Vertical displacement at the native 640 x 360 resolution. A quick dip
// and one weaker rebound settle before the next (even the fastest) step.
export function stompOffset(sim,reduced){
 const v=sim.visitors[0];
 if(reduced||!sim.encounterStarted||!v?.breach||v.stompAt==null)return 0;
 const age=sim.clock-v.stompAt;
 if(age<0||age>=.136)return 0;
 const amplitude=(.65+2.15*stompNear(v.gaitPhase)**1.35)*(.72+.28*Math.sqrt(sim.door));
 return amplitude*1.625*Math.sin(Math.PI*age/.068)*Math.exp(-16*age);
}

const still={x:0,y:0,scale:1};
export function breakerView(sim,reduced){
 const v=sim.visitors[0];
 if(reduced||!sim.encounterStarted||!v?.breach)return still;
 if(v.slamAt==null)return {x:0,y:stompOffset(sim,reduced),scale:1};
 const t=sim.clock-v.slamAt;
 if(t<0||t>=.44)return still;
 // One sharp diagonal kick, then the suspension settles. The extra crop
 // covers the moving edges of the cabin in both projections.
 const force=1.32*(1-Math.exp(-120*t))*Math.exp(-8.8*t)*Math.min(1,(.44-t)/.12)**2;
 return {x:-6.8*force*Math.sin(40*t+.27),y:-10.6*force*Math.cos(59*(t-.018)),scale:1+.064*force};
}
export function rushPath(q){
 const d=q*rushLength,curve=Math.min(arc,d),tail=d-curve;
 const turn=angle-curve/radius;
 return {
  x:rushStart.x-radius*(Math.cos(turn)-Math.cos(angle))-tail*Math.sin(exit),
  z:rushStart.z-radius*(Math.sin(angle)-Math.sin(turn))-tail*Math.cos(exit),
  turn
 };
}
export function breakLight(age){
 return age<0||age>.27?0:.42*Math.sin(Math.PI*age/.27)**2;
}
