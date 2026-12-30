import {castVariant} from './cast.js';
import {clamp,leg,entrance,place,plantedStep,point} from './walk-3d.js';
import {transformationPose,smooth} from './atmosphere.js';

export const personHeight=[1.75,1.61,1.73,1.68,1.56,1.65,1.81,1.64,1.79,1.73];
// The same six contacts drive all body stages, including the end of the
// walk. The camera lunge starts in the last two-foot stance.
export function mimicMotion(v,q,lateral=0,attack=0){
 const type=v.anomaly,look=castVariant(v);
 const elapsed=q*3.2,change=transformationPose(type,elapsed)*.5;
 return {...approach(type,look,q*6,lateral,4.8-entrance,6,change,attack),
  name:'mimic-'+type+'-'+look+'-0',change,elapsed:elapsed+attack*.6};
}
function approach(type,look,distance,lateral,length,steps,change,attack){
 const height=personHeight[look],step=length/steps/height;
 const phi=Math.PI*(distance+.5),wave=Math.cos(phi),balance=Math.sin(phi);
 const moving=smooth(Math.min(distance,steps-distance)/.51);
 const broken=type==='neck',brain=type==='brain';
 const stiff=type==='spiral',mouth=type==='mouth';
 const weight=type==='brain'?.021:stiff?.011:.016;
 const sway=-balance*weight*moving;
 const yaw=-wave*.094*moving,drop=(.005+(.26*step*step-.005)*wave*wave)*moving;
 const b=new Float32Array((brain?17:mouth?16:15)*16);
 place(b,0,[0,.518,0],[sway,.518-drop,0],0,yaw,.028*balance*moving);
 const guard=type==='veil';
 // Follow the distortion with the shoulders, without moving the hips or
 // restarting a step. The two eye sockets ride a single rigid skull.
 const catchBreath=Math.sin(Math.PI*change);
 const bow=brain?.15:mouth?-.052:guard?.074:.022;
 const roll=broken?.056*change:0;
 const brace=guard?.064*catchBreath:0;
 place(b,1,[0,.51,0],point(b,0,0,.51),-.023-change*bow-.093*attack-brace,-yaw*.89,-sway*.76+roll);
 const neck=point(b,1,0,.846);
 const nod=.017*Math.sin(2*phi-.42)*moving*(stiff?1-change:1);
 let pitch=nod-bow*change*.61,tilt=0;
 if(broken){
  const drop=smooth((change-.22)/.65);
  tilt=.18*change+.91*drop+.10*Math.sin(Math.PI*drop);
  neck[0]-=.028*drop;
  neck[1]-=.009*drop;
  pitch-=.068*catchBreath;
 }else if(mouth){
  pitch+=.28*change;
  neck[1]+=.004*change;
 }else if(brain){
  pitch-=.17*catchBreath;
  neck[1]-=.033*change;
 }else if(guard){
  tilt=.045*change*Math.sin(phi*.59);
  pitch-=.085*catchBreath;
 }
 place(b,2,[0,.846,0],neck,pitch,yaw*.12,tilt);
 if(mouth){
  const pivot=[0,.894,-.014];
  const hinge=point(b,2,...pivot);
  hinge[1]-=.039*change;
  place(b,15,pivot,hinge,pitch-.40*change,yaw*.12,tilt);
 }
 if(brain)for(let side=0;side<2;side++){
  const sign=side?1:-1,hinge=[sign*.058,.913,0];
  const hingeAt=point(b,2,...hinge);
  hingeAt[0]+=sign*.011*change;
  place(b,15+side,hinge,hingeAt,pitch,yaw*.12,-sign*.20*change);
 }
 for(let side=0;side<2;side++){
  const sign=side?1:-1,foot=plantedStep(distance,steps,step,side);
  // Plant in the hall, cancelling the approach's diagonal component.
  foot.roll=-foot.lift*2.48;
  leg(b,side,foot,1,.006,-lateral*foot.reach/length);
  const j=9+side*3,x=sign*.125;
  const bag=look===0&&!side;
  const swing=Math.cos(phi-(bag?.22:.10))*sign*moving;
  const shoulder=swing*(bag?.135:guard?.18:.275)*(stiff?1-.52*change:1);
  const elbow=bag?.033:.093+.04*sign*balance*moving;
  const bend=attack*(bag?.15:.46);
  const spread=sign*(.026+attack*.044);
  place(b,j,[x,.806,0],point(b,1,x,.806),shoulder+bend,0,spread);
  place(b,j+1,[x,.624,0],point(b,j,x,.624),shoulder+elbow+bend,0,spread*.55);
  place(b,j+2,[x,.475,0],point(b,j+1,x,.475),bag?.061*Math.cos(phi-.61)*moving:shoulder*.3+bend,0,0);
 }
 return {height,bones:b,perspective:.065};
}
