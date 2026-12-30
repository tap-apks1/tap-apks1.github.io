import {corridorKey} from './corridor-space.js';
// Time zero is boot contact. The doors open onto an empty corridor
// before the ceiling gives way.
export const FALL=.43, RUSH=1.5, DEPTH=6.45, SIZE=2.18, GAP=.52;
export const ASSAULT=1.14;
export const AMBUSH='boilerman';
export const isGiant=v=>v?.kind===AMBUSH;
const clamp=t=>Math.max(0,Math.min(1,t));
export function ambushFloor(route,floors,random,previous){
 // Floors are already shuffled. Give each distinct hallway equal odds,
 // even when several floors use the same plate.
 const byHall=new Map();
 for(const f of floors){
  if(route.has(f))continue;
  const hall=corridorKey(f,true);
  if(hall!==previous&&!byHall.has(hall))byHall.set(hall,f);
 }
 const choices=[...byHall.values()];
 const floor=choices[Math.floor(random()*choices.length)];
 route.set(floor,[{kind:AMBUSH,look:0,lane:-.3,startDepth:DEPTH,delay:0,duration:RUSH}]);
}
// Drop length reflects the clearance between the ceiling and the floor.
// A little initial velocity carries the feet through the broken panel.
export function rise(age){return age<0?4.52*-age+4.905*age*age:0;}
export function strides(age){
 // Compress for 90ms then build up speed across the first half-stride.
 const t=clamp((age-.09)/(RUSH-.09))*6;
 return t<1?.5*t*t:t-.5;
}
export const charge=p=>strides(p*RUSH)/5.5;
export function impactLight(age){
 if(age<-FALL||age>.34)return 0;
 const cut=Math.max(0,1-Math.abs(age+FALL-.033)/.062);
 const sag=Math.max(0,1-Math.abs(age-.056)/.155);
 return .28*cut+.22*sag;
}
