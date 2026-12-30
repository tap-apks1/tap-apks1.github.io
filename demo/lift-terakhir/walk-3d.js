import {STEPS} from './breach.js';
import {sidePath,roomDistance} from './side-room.js';
// The cabin faces +Z. A unit of body space is a person's full standing
// height. Joint angles are in radians, distances in the building in metres.
const pi=Math.PI;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
export const entrance=1.57;
export function startDepth(v){
 return v.kind==='runner'||v.pursuing?13:v.startDepth||4.8;
}
const strides={'red-woman':.80,zombie:.72,anomaly:.95,'long-arms':.95,'sack-head':.73,'moth-host':.82,'split-face':.80,'many-eyes':.64};
export const hunters=['sack-head','moth-host','split-face','many-eyes','mirror-face','runner-0'];
export const hunter=id=>hunters.includes(id);
export const hasSteps=id=>Object.hasOwn(strides,id);
export function rigged(id){return hasSteps(id)&&!hunter(id);}
export function stepsFor(v){
 if(v.breach)return STEPS;
 const dist=v.sideRoom?roomDistance:startDepth(v)-entrance;
 if(hasSteps(v.archetype))return Math.max(4,2*Math.round(dist/(2*strides[v.archetype])));
 if(v.sideRoom)return [3,4].includes(v.look)?14:v.look===1?13:12;
 if(v.kind==='runner')return 15;
 if(v.kind==='mimic')return 6;
 return Math.round(dist/([3,4].includes(v.look)?.51:v.look===5?.62:.665));
}
// The planted foot's world Z is constant throughout stance. Swinging the
// other leg advances its heel by two strides between successive contacts.
export function strideSample(beat,step,side,run=0){
 const t=((beat+side)%2+2)%2;
 const toeOff=1.08-run*.36;
 const f=clamp((t-toeOff)/(2-toeOff));
 const lift=Math.sin(f*pi);
 const reach=step*(t-.5-2*smooth(f));
 const roll=.32*Math.pow(Math.max(0,1-t/.20),2)-(.38+.55*run)*lift*(1-f);
 return {reach,lift:lift*(.064+.104*run)*(1.32-.64*f),roll,stance:t<=toeOff};
}
// Column-major transformation from a rest joint to its posed location.
export function place(out,index,origin,p,pitch=0,yaw=0,roll=0){
 const ax=Math.cos(pitch),bx=Math.sin(pitch),ay=Math.cos(yaw),by=Math.sin(yaw),az=Math.cos(roll),bz=Math.sin(roll);
 const i=16*index;
 out[i]=ay*az;out[i+1]=ay*bz;out[i+2]=-by;out[i+3]=0;
 out[i+4]=az*by*bx-bz*ax;out[i+5]=bz*by*bx+az*ax;out[i+6]=ay*bx;out[i+7]=0;
 out[i+8]=az*by*ax+bz*bx;out[i+9]=bz*by*ax-az*bx;out[i+10]=ay*ax;out[i+11]=0;
 for(let j=0;j<3;j++)out[i+12+j]=p[j]-out[i+j]*origin[0]-out[i+j+4]*origin[1]-out[i+j+8]*origin[2];
 out[i+15]=1;
}
export function point(out,j,x,y,z=0){
 const i=j*16;
 return [0,1,2].map(k=>out[i+k]*x+out[i+k+4]*y+out[i+k+8]*z+out[i+k+12]);
}
const hip=.518,knee=.279,ankle=.046;
// Solve both links in the sagittal plane. Feet keep their own targets,
// including heel strike, even while the pelvis turns and shifts sideways.
export function leg(b,side,foot,dir,spread,lateral=0){
 const sign=side?1:-1,x=sign*.045,j=3+side*3;
 const root=point(b,0,x,hip);
 const target=[x+sign*spread+lateral,ankle+foot.lift,dir*foot.reach];
 const dz=target[2]-root[2],dy=root[1]-target[1],d=clamp(Math.hypot(dy,dz),.04,hip-ankle);
 const a=hip-knee,c=knee-ankle;
 const bend=Math.acos(clamp((a*a+d*d-c*c)/(2*a*d),-1,1));
 const angle=Math.atan2(-dz,dy)+dir*bend;
 const roll=Math.atan2(target[0]-root[0],dy);
 place(b,j,[x,hip,0],root,angle,0,roll);
 const joint=point(b,j,x,knee);
 place(b,j+1,[x,knee,0],joint,Math.atan2(joint[2]-target[2],joint[1]-target[1]),0,roll);
 place(b,j+2,[x,ankle,0],target,dir*foot.roll,(foot.yaw??0)-sign*.042);
}
// The first and last strides cover half a step. Both shoes rest together
// at the extremes. In between, the stance foot stays fixed in world space.
export function plantedStep(distance,steps,pace,side){
 const first=distance<.5,last=distance>steps-.5;
 if(side===1&&(first||last)){
  const f=clamp(first?2*distance:2*(distance-steps+.5));
  const arc=Math.sin(Math.PI*f);
  return {reach:pace*((first?0:.5)+.5*f-smooth(f)),lift:.053*arc,roll:(first?.208*f**4:0)-.14*arc};
 }
 const foot=strideSample(distance+.5,pace,side,2/9);
 foot.lift*=.78;
 foot.roll*=.65;
 return foot;
}
export function skeleton(v,{height,beat,step,panic=0,halt=0,turn=0,travel=0}){
 const b=new Float32Array(16*15);
 const rear=v.kind==='escape',dir=rear?-1:1;
 const path=v.sideRoom&&!rear?sidePath(travel):null;
 // The eyes find the open elevator first, then the shoulders and
 // finally the hips turn into the hall. Both angles are relative to
 // the pelvis, which receives its world rotation at the end.
 if(path)turn=-path.turn*.28;
 const headTurn=path?-path.turn*.62:turn*.38;
 const type=v.archetype,red=type==='red-woman',zombie=type==='zombie',pale=type==='anomaly';
 const creature=rigged(type),count=creature?stepsFor(v):0;
 const distance=travel*count;
 if(type==='long-arms')return crawl(b,distance,count,step/height);
 if(creature){
  beat=distance+.5;
  halt=1-smooth(Math.min(distance,count-distance)/.65);
 }
 const cane=!creature&&v.look===3,box=!creature&&v.look===2,senior=!creature&&(cane||v.look===4);
 const run=v.kind==='runner'?1:rear?.43:panic;
 const pace=step/height;
 const phi=pi*beat,wave=Math.cos(phi),shift=Math.sin(phi),speed=1-halt;
 const sway=shift*(red?.012:zombie?-.026:pale?-.010:senior?.022:.014)*speed;
 const low=Math.min(.047,pace*pace*.232);
 const limp=zombie?.024*(1+shift)*speed:0;
 const bob=-(.008+(low-.004)*wave*wave)*speed-limp;
 const twist=wave*(red?.044:.073)*speed*dir;
 place(b,0,[0,hip,0],[sway,hip+bob,0],0,twist,-shift*.027*speed);
 const bow=zombie?(.155+.05*wave)*speed:pale?0:red?.048*speed:dir*((senior?.07:.018)+run*.086);
 const lurch=zombie?(.044+.059*shift)*speed:-sway*.77;
 place(b,1,[0,.51,0],point(b,0,0,.51),-bow,-twist*.94+turn,lurch);
 const gaze=red?-.055*speed:zombie?(.13+.074*Math.sin(phi-.55))*speed:pale?0:-sway*.55;
 const neck=point(b,1,0,.846);
 if(pale)neck[1]-=bob*.65;
 place(b,2,[0,.846,0],neck,pale?0:-bow*.37+.023*Math.sin(2*phi),headTurn+twist*.21,gaze);
 for(let side=0;side<2;side++){
  const sign=side?1:-1,foot=creature?plantedStep(distance,count,pace,side):strideSample(beat,pace,side,run);
  if(zombie&&side===1){foot.lift*=.28;foot.roll*=.21;}
  if(pale){foot.lift*=.65;foot.roll*=.55;}
  if(!creature){foot.reach*=speed;foot.lift*=speed;foot.roll*=speed;}
  // On a curved path the heel belongs at its point of contact on the
  // arc, not on a parallel line through the current pelvis.
  if(path){
   if(v.look===1||v.look===4){
    foot.lift*=.56;
    foot.roll*=.68;
   }
   const p=sidePath(travel-foot.reach*height/roomDistance);
   foot.yaw=p.turn-path.turn;
   const x=(p.x-path.x)/height+sign*.049*Math.cos(p.turn);
   const z=(p.z-path.z)/height-sign*.049*Math.sin(p.turn);
   const c=Math.cos(path.turn),s=Math.sin(path.turn);
   foot.reach=s*x+c*z;
   leg(b,side,foot,dir,0,c*x-s*z-sign*.045);
  }else leg(b,side,foot,dir,zombie?.012:pale?.001:.004);
  const j=9+side*3,x=sign*.125;
  if(zombie||pale){
   // Heavy, late forearms on the limping side; the pale figure's long
   // fingers swing in a smaller arc and trail the shoulder rotation.
   const swing=Math.cos(phi-(zombie?.53:.16))*sign*speed;
   const pitch=zombie?(.066+swing*(side?.11:.235))*speed:.124*swing;
   const roll=sign*(zombie?.068:.043)*speed;
   const elbow=zombie?.089*speed:.043*swing;
   place(b,j,[x,.806,0],point(b,1,x,.806),pitch,turn,roll);
   place(b,j+1,[x,.606,0],point(b,j,x,.606),pitch+elbow,turn,roll*.47);
   place(b,j+2,[x,.431,0],point(b,j+1,x,.431),.11*swing,turn,roll*.28);
   continue;
  }
  const support=cane&&side===Number(rear);
  const bag=([0,7].includes(v.look)&&side===Number(rear))||v.look===4&&side!==Number(rear);
  const swing=red?.112*speed:(path?.86:1)*(bag?.57:1)*((senior?.135:.255)+run*.20)*speed;
  const shoulder=support?-dir*foot.reach*.88:box?0:sign*wave*swing*dir;
  const elbow=red?.045*speed:support||box?0:dir*(.11+run*.62+shift*sign*.05);
  const out=red?.037*speed:.024+run*.06;
  place(b,j,[x,.806,0],point(b,1,x,.806),shoulder,turn,sign*out);
  place(b,j+1,[x,.624,0],point(b,j,x,.624),shoulder+elbow,turn,sign*out*.6);
  place(b,j+2,[x,.475,0],point(b,j+1,x,.475),support?0:shoulder*.18,turn,0);
 }
 if(path)rotateBody(b,path.turn);
 return b;
}
export function rotateBody(b,turn){
 const c=Math.cos(turn),s=Math.sin(turn);
 for(let i=0;i<b.length;i+=4){
  const x=b[i],z=b[i+2];
  b[i]=c*x+s*z;b[i+2]=c*z-s*x;
 }
}
// Each forearm supports the opposite hind leg. The spine moves between
// the two planted palms; their world positions don't follow the shoulders.
function crawl(b,distance,count,pace){
 const beat=distance+.5,phi=pi*beat;
 const weight=smooth(Math.min(distance,count-distance)/.68);
 const load=Math.sin(phi)*weight,reach=Math.cos(phi)*weight;
 const drop=(.014+.037*load*load)*weight;
 place(b,0,[0,.54,0],[load*.016,.54-drop*.62,.16],.05*reach,.14*reach,-load*.035);
 place(b,1,[0,.74,0],[-.028*load,.74-drop,0],-.04*weight,.135*reach,load*.086);
 place(b,2,[0,.79,0],point(b,1,0,.79),-.035*weight,-.042*reach,-load*.047);
 for(let side=0;side<2;side++){
  const sign=side?1:-1;
  const palm=plantedStep(distance,count,pace,side);
  const foot=plantedStep(distance,count,pace,1-side);
  const a=9+3*side,j=3+3*side;
  const shoulder=point(b,1,sign*.15,.794);
  const wrist=[sign*(.239+palm.lift*.33),.146+palm.lift*1.28,palm.reach];
  // Bend the elbow outwards and back; the fingers finish their reach
  // before taking the load. The wrist does not roll on a planted hand.
  const bend=Math.sqrt(Math.max(0,.354**2-((shoulder[1]-wrist[1])**2+(shoulder[2]-wrist[2])**2)*.25));
  const elbow=[sign*(.234+.44*bend),.5*(shoulder[1]+wrist[1])+bend*(wrist[2]-shoulder[2]),
   .5*(shoulder[2]+wrist[2])+.66*bend];
  link(b,a,[sign*.15,.794,0],[sign*.27,.47,0],shoulder,elbow);
  link(b,a+1,[sign*.27,.47,0],[sign*.239,.146,0],elbow,wrist);
  place(b,a+2,[sign*.239,.146,0],wrist,-palm.lift*2.35,sign*.065,sign*palm.lift*.37);
  const hip=point(b,0,sign*.073,.58);
  const ankle=[sign*.095,.087+foot.lift,.234+foot.reach];
  const knee=[sign*(.091+foot.lift*.31),hip[1]-.085+foot.lift*.72,
   Math.min(hip[2],ankle[2])-.152];
  link(b,j,[sign*.076,.63,0],[sign*.081,.51,0],hip,knee);
  link(b,j+1,[sign*.081,.51,0],[sign*.093,.148,0],knee,ankle);
  place(b,j+2,[sign*.093,.148,0],ankle,foot.roll*.65,-.038*sign);
 }
 return b;
}

// Orthonormal frames with the local y-axis along a bone. A small length
// adjustment joins the foreshortened painted bind pose at both sockets.
export function link(b,j,start,end,from,to){
 function axes(p,q){
  const d=p.map((x,i)=>x-q[i]),len=Math.hypot(...d),y=d.map(x=>x/len);
  const k=Math.hypot(y[1],y[2]),x=[k,-y[0]*y[1]/k,-y[0]*y[2]/k],z=[0,-y[2]/k,y[1]/k];
  return {x,y,z,len};
 }
 const rest=axes(start,end),moved=axes(from,to),base=16*j;
 for(let r=0;r<3;r++){
  let offset=from[r];
  for(let c=0;c<3;c++){
   const v=moved.x[r]*rest.x[c]+moved.y[r]*rest.y[c]*moved.len/rest.len+moved.z[r]*rest.z[c];
   b[base+c*4+r]=v;offset-=v*start[c];
  }
  b[base+12+r]=offset;
 }
 b[base+15]=1;
}
