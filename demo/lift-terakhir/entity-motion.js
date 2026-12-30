import {hasSteps} from './walk-3d.js';
const unit=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=unit(v);return v*v*(3-2*v);};
// Each local cycle describes a different transfer of weight. Flat sections
// are deliberate holds; all profiles still meet the same arrival deadline.
export const ENTITY_MOTIONS={
 hasshaku:{cycles:2,travel:[[0,0],[1,1]],linear:true,contacts:[],attackTime:.95,attack:[[0,0],[.3,.1],[1,1]]},
 zombie:{cycles:8,travel:[[0,0],[.25,.29],[.55,.62],[.78,.79],[1,1]],contacts:[.25,.75],attackTime:.58,attack:[[0,0],[.18,.03],[.72,.92],[1,1]]},
 'red-woman':{cycles:1,travel:[[0,0],[.07,0],[.18,.081],[.55,.49],[.87,.862],[1,1]],contacts:[.5],attackTime:.58,attack:[[0,0],[.205,.018],[.86,.97],[1,1]]},
 anomaly:{cycles:6,travel:[[0,0],[.22,.206],[.50,.50],[.72,.706],[1,1]],contacts:[.25,.75],attackTime:.68,attack:[[0,0],[.2,.24],[.32,.24],[.6,.70],[.73,.70],[1,1]]},
 'sack-head':{cycles:8,travel:[[0,0],[.22,.184],[.43,.438],[.67,.63],[.89,.914],[1,1]],contacts:[.25,.75],stepGain:1.08,attackTime:.8,attack:[[0,0],[.34,.15],[.60,.45],[1,1]]},
 'split-face':{cycles:7,travel:[[0,0],[.25,.222],[.5,.5],[.75,.722],[1,1]],contacts:[.25,.75],attackTime:.72,attack:[[0,0],[.28,.2],[.68,.55],[1,1]]},
 'mirror-face':{cycles:1,travel:[[0,0],[1,1]],linear:true,contacts:[],attackTime:.84,attack:[[0,0],[.5,.15],[.8,.5],[1,1]]},
 'many-eyes':{cycles:9,travel:[[0,0],[.23,.198],[.49,.57],[.76,.799],[1,1]],contacts:[.25,.75],stepGain:.8,attackTime:.63,attack:[[0,0],[.2,.2],[.34,.2],[.65,.6],[1,1]]},
 'long-arms':{cycles:6,travel:[[0,0],[.16,.18],[.34,.33],[.5,.5],[.66,.68],[.84,.83],[1,1]],contacts:[.25,.75],stepGain:1.05,attackTime:.64,attack:[[0,0],[.25,.12],[.70,.85],[1,1]]},
 'back-bent':{cycles:5,travel:[[0,0],[.13,.10],[.27,.36],[.5,.5],[.63,.60],[.77,.86],[1,1]],contacts:[.125,.375,.625,.875],stepGain:.75,attackTime:.58,attack:[[0,0],[.25,.08],[.65,.88],[1,1]]},
 'moth-host':{cycles:7,travel:[[0,0],[.23,.255],[.64,.642],[.89,.864],[1,1]],contacts:[.25,.75],stepGain:.4,attackTime:.5,attack:[[0,0],[.18,.02],[.6,.72],[1,1]]},
 crawler:{cycles:8,travel:[[0,0],[.12,.08],[.26,.48],[.47,.5],[.63,.60],[.76,.98],[1,1]],contacts:[.125,.375,.625,.875],stepGain:.7,attackTime:.4,attack:[[0,0],[.15,.02],[.65,.92],[1,1]]}
};
export function motionTrack(points,t,linear=false){
 t=unit(t);
 const slope=(i,j)=>(points[j][1]-points[i][1])/(points[j][0]-points[i][0]);
 const tangent=i=>{
  const last=points.length-1;
  // Repeat at the cycle seam if the stride continues across it. Flat
  // intervals get horizontal tangents on both sides of a deliberate hold.
  const left=i===0?slope(last-1,last):slope(i-1,i);
  const right=i===last?slope(0,1):slope(i,i+1);
  return left*right>0?2*left*right/(left+right):0;
 };
 for(let i=1;i<points.length;i++){
  const [a,x]=points[i-1],[b,y]=points[i];
  if(t>b)continue;
  const p=(t-a)/(b-a);
  if(linear||x===y)return x+(y-x)*p;
  return x+(y-x)*smooth(p)+(b-a)*p*(1-p)*((1-p)*tangent(i-1)-p*tangent(i));
 }
 return 1;
}
function cycle(type,progress,cycles){
 const profile=ENTITY_MOTIONS[type];if(!profile)return null;
 cycles??=profile.cycles;
 const total=unit(progress)*cycles,index=Math.min(cycles-1,Math.floor(total));
 return {profile,cycles,index,local:total-index};
}
export function entityTravel(type,progress,cycles){
 const c=cycle(type,progress,cycles);
 return c?(c.index+motionTrack(c.profile.travel,c.local,c.profile.linear))/c.cycles:unit(progress);
}
export function entityFrame(type,progress,steps,cycles){return Math.min(7,Math.floor(approachPhase(type,progress,steps,cycles)));}
// Start, a repeatable stride pair, then settle on both feet. Leave the final
// pair on the sheet too so the run can brake before its last contact.
export function stepPhase(distance,steps){
 const end=steps%2?2.5:1.5;
 if(distance<.5)return distance*2;
 if(distance>=steps-end)return 5+(distance-steps+end)*2/end;
 return 1+2*((distance-.5)%2);
}
export function approachPhase(type,progress,steps,cycles){
 const c=cycle(type,progress,cycles);
 if(!c)return 0;
 // Half-step out of rest, a repeating left/right pair and a full stop.
 if(hasSteps(type)){
  steps??=type==='red-woman'?14:2*c.profile.cycles;
  return stepPhase(steps*entityTravel(type,progress,cycles),steps);
 }
 if(type==='mirror-face')return unit(progress)*7;
 const t=c.local;
 const final=c.index===c.cycles-1;
 return final?8*t-t**8:Math.min(7.99999,8*t);
}
export function entityFootPhase(type,progress,steps,cycles){
 if(hasSteps(type)){
  steps??=type==='red-woman'?14:2*ENTITY_MOTIONS[type].cycles;
  return Math.floor(entityTravel(type,progress,cycles)*steps+.5);
 }
 const c=cycle(type,progress,cycles);if(!c)return 0;return c.index*c.profile.contacts.length+c.profile.contacts.filter(p=>p<=c.local).length;}
export function entityAttack(type,elapsed){
 const profile=ENTITY_MOTIONS[type],t=unit(elapsed/(profile?.attackTime||.72)),amount=motionTrack(profile?.attack||[[0,0],[1,1]],t);
 return {amount,frame:elapsed<=.035?7:8+Math.min(3,Math.floor(t*4)),phase:8+4*t};
}
