import {clamp,place,link,point,plantedStep,strideSample} from './walk-3d.js';

const ease=p=>(p=clamp(p),p*p*(3-2*p));
const between=(x,a,b)=>ease((x-a)/(b-a));
const handoff=(t,begin,end)=>Math.sin(Math.PI*between(t,begin,end));
const pi=Math.PI;

// The ankle sockets are shared by the two boots, the leg mesh and the
// floor shadows. At full speed a runner has a short airborne phase.
function feet(d,n,side,pace,run){
 if(!run)return plantedStep(d,n,pace,side);
 const runIn=Math.min(1,Math.max(0,(n-d-.5)/.55));
 const step=strideSample(d+.5,pace,side,2/9+7/9*runIn);
 if(d<.5&&side===1 || d>n-.5&&side===1-n%2){
  const first=d<.5,u=first?2*d:2*(d-n+.5),arc=Math.sin(u*pi);
  return {reach:pace*((first?0:.5)+.5*u-ease(u)),lift:arc*.089,roll:(first?.32*u**4:0)-.28*arc};
 }
 return step;
}

export function hunterBones(id,travel,n,pace,attack=0){
 const b=new Float32Array(240),glide=id==='mirror-face',run=id==='runner-0',moth=id==='moth-host';
 const sack=id==='sack-head',split=id==='split-face',hood=id==='many-eyes';
 const d=travel*n,weight=glide?0:ease(Math.min(d,n-d)/.50);
 const beat=pi*d,load=Math.cos(beat)*weight,swing=Math.sin(beat)*weight;
 const draw=handoff(attack,0,.55),strike=between(attack,.27,.89);
 const brace=draw*(hood?.069:run?.041:.033)+strike*(glide?.04:.065);
 // Shift onto the support leg. The head of the moth stays level as
 // its wings unfold; the hooded visitor puts more weight on one side.
 const sway=-load*(hood?.024:sack?.022:run?.014:split?.011:.008);
 const drop=weight*(run?.012+.039*Math.cos(beat-.15)**2:
  hood?.031+.012*(1+load):sack?.014+.032*swing*swing+.009*(1+load):
  .008+.034*swing*swing);
 const yaw=-swing*(run?.14:hood?.06:.09);
 const bank=load*(sack?.067:run?.053:hood?.042:.025);
 const lean=run?.139:hood?.15:sack?.082:moth?.071:split?.033:0;
 const neckBend=glide?between(travel,.41,.68)*(1-between(travel,.797,.981)):0;
 const listen=glide?between(travel,.5,.75)*(1-between(travel,.825,.983)):0;
 const hip=.518;
 place(b,0,[0,hip,0],[sway,hip-drop-brace,0],0,-yaw,-.019*load);
 place(b,1,[0,hip,0],point(b,0,0,hip),-lean-.155*draw-.25*strike,
  .91*yaw+.048*listen,bank+.041*listen-.05*strike);
 const neckY=hood?.798:sack?.786:split?.785:.829;
 const pivot=[0,neckY,0],neck=point(b,1,...pivot);
 neck[1]+=drop*(moth?.78:split?.52:hood?.18:.24);
 const tilt=glide?.339*neckBend:hood?-.108+load*.026:sack?.054-.051*swing:run?-bank*.48:0;
 const pitch=glide?-.089+.128*between(travel,.72,.96):-.027+.016*load;
 place(b,2,pivot,neck,pitch-.164*draw+.045*strike,glide?-.12*listen:hood?.086*load:-yaw*.23,tilt+.031*strike);

 for(let side=0;side<2;side++){
  const sign=side?1:-1,j=3+3*side,k=9+3*side;
  const foot=glide?{lift:0,reach:0,roll:0}:feet(d,n,side,pace,run);
  const lift=foot.lift*(run?.74:hood?.54:sack&&side?.72:moth?1.26:1);
  const spread=run?.073:sack?.069:hood?.064:moth?.048:split?.046:.045;
  const root=[sign*.045,hip,0],shin=[sign*.045,.276,0],boot=[sign*.045,.046,0];
  const start=point(b,0,...root);
  const end=[sign*(spread+lift*(run?.115:.042)),.046+lift,foot.reach];
  const dy=start[1]-end[1],dz=end[2]-start[2],len=Math.hypot(dy,dz);
  const bend=Math.sqrt(Math.max(0,.239**2-(len/2)**2));
  const knee=[sign*((.045+spread)/2+lift*(run?.115:.03))+sway*.55,
    start[1]-dy*.5-bend*dz/len,start[2]+dz*.5-bend*dy/len];
  link(b,j,root,shin,start,knee);link(b,j+1,shin,boot,knee,end);
  place(b,j+2,boot,end,foot.roll*(run?.78:hood?.26:.58),-sign*.059);
  // Opposite shoulder leads, then the forearm and the fingers follow.
  const arm=-sign*Math.sin(beat-.24)*weight;
  const fore=-sign*Math.sin(beat-.60)*weight;
  const liftArm=between(attack,side?.23:.13,side?.92:.81);
  const pull=run?.50:sack?.16:split?.17:moth?.108:hood?.095:0;
  const shoulder=[sign*(moth?.083:.119),hood?.749:.793,0];
  const elbow=[sign*(moth?.099:.141),sack?.647:.608,0];
  const extend=glide?1.24:hood?.79:sack?.69:1.06;
  const rotate=sign*((run?.079:moth?.04:.014)+.134*liftArm+draw*.094);
  const pitchA=arm*pull+extend*liftArm-.13*draw;
  const pitchB=fore*pull+(run?.43:moth?.12:.01)+liftArm*(glide?1.17:run?.62:.84);
  place(b,k,shoulder,point(b,1,...shoulder),pitchA,.34*yaw,rotate);
  place(b,k+1,elbow,point(b,k,...elbow),pitchB,0,rotate*.33);
  if(moth){
   // A slow upstroke followed by a shorter release, with the root
   // behind the scapula. Both wings open wide on the final rush.
   const hinge=[sign*.073,.813,.08];
   const lift=(.5-.5*Math.cos(beat-.47))*weight;
   const fan=.035+.289*lift+.659*draw+.38*strike;
   place(b,k+2,hinge,point(b,1,...hinge),-.10-.28*lift,sign*.16,sign*fan);
  }else if(split){
   // Each cheek opens from the same upper hinge as the gaze.
   const hinge=[.007,.963,-.052],open=.032*weight*(.5+.5*load)+.199*between(attack,.18,.8);
   place(b,k+2,hinge,point(b,2,...hinge),pitch-.164*draw+.045*strike,-yaw*.23,tilt+.031*strike+sign*open);
  }else b.copyWithin((k+2)*16,(k+1)*16,(k+2)*16);
 }
 return b;
}
