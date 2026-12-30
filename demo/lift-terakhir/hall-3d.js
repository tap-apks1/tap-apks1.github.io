import {jamb,sideAngle,doorLining} from './side-room.js';
import {rightDoor} from './breach.js';
import {CX,CY,F,EYE,DOOR,STOREY,unproject,surface} from './stage-3d.js';
// The reference view of every surface is fixed to its own physical floor.
// Projective texture coordinates stay attached as the camera moves.
function batch(){
 const vertices=[],indices=[];
 function quad(points,kind=0,shade=1,custom=null){
  const start=vertices.length/8;
  points.forEach(([x,y,z],i)=>{
   const uv=custom?custom[i]:[(CX*z+x*F)/640,(CY*z+(EYE-y)*F)/360,z];
   vertices.push(x,y,z,...uv,kind,shade);
  });
  indices.push(start,start+1,start+2,start,start+2,start+3);
 }
 return {vertices,indices,quad};
}
function wall(m,x,y,w,h,z,end=z,kind=0,light=1){
 m.quad([[x,y,z],[x+w,y,end],[x+w,y+h,end],[x,y+h,z]],kind,light);
}
function flat(m,x,y,z,w,d,kind,light,uv){
 m.quad([[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]],kind,light,uv);
}
function face(m,points,depth,kind=2,light=1){
 m.quad(points.map(([x,y],i)=>unproject(x,y,Array.isArray(depth)?depth[i]:depth)),kind,light);
}
function panel(m,l,t,r,b,z,kind=2,light=1){
 face(m,[[l,t],[r,t],[r,b],[l,b]],z,kind,light);
}
export function cabinMeshes(stage){
 const room=batch(),glass=batch(),leaves=[];
 face(room,[[-20,-8],[89,-8],[121,370],[-20,370]],[.68,1.02,1.02,.68]);
 face(room,[[87,-8],[139,-8],[151,370],[118,370]],1.052);
 face(room,[[423,-8],[542,-8],[508,370],[411,370]],1.054);
 face(room,[[535,-8],[660,-8],[660,370],[501,370]],[1.02,.65,.65,1.02]);
 face(room,[[136,-6],[143,-6],[155,368],[148,368]],[1.04,1.15,1.15,1.04],2,.51);
 face(room,[[419,-5],[425,-5],[412,370],[406,370]],[1.15,1.04,1.04,1.15],2,.55);
 face(room,[[447,-8],[532,-8],[499,353],[429,353]],1.012);
 panel(room,453,47,517,105,1.006);
 panel(room,453,222,495,250,.997);
 for(const [i,left,lt,lb,rt,rb,right] of [[0,115,150,177,239,244,281],[1,281,318,321,408,396,445]]){
  const m=batch(),g=batch(),h=217,z=DOOR;
  const shift=i===0?4:0;
  face(m,[[left,-8],[lt,-8],[lb,h],[left,h]],z,3);
  face(m,[[rt,-8],[right,-8],[right+shift,h],[rb,h]],z,3);
  face(m,[[left,h],[right+shift,h],[right+5,369],[left+5,369]],z,3);
  for(const [a,b,dir] of [[lt,lb,1],[rt,rb,-1]]){
   face(m,[[a,-8],[a+dir*3,-8],[b+dir*3,h],[b,h]],[z,z+.034,z+.034,z],2,.44);
  }
  face(m,[[lb,h],[rb,h],[rb-2,h-3],[lb+2,h-3]],[z,z,z+.034,z+.034],2,.59);
  const seam=i===0?right:left;
  const edge=i===0?1:-1;
  const rtEdge=unproject(seam,-8,z),rbEdge=unproject(seam+5,369,z);
  m.quad([rtEdge,rbEdge,[rbEdge[0],rbEdge[1],z+.061],[rtEdge[0],rtEdge[1],z+.061]],2,.35);
  face(m,[[seam-1,-6],[seam+1,-6],[seam+6,369],[seam+4,369]],z-.001,2,edge>0?.9:.28);
  face(g,[[lt,-8],[rt,-8],[rb,h],[lb,h]],z+.026,4);
  leaves.push({metal:stage.upload(m),window:stage.upload(g)});
 }
 // Shadow cards lie on the floor, underneath the physical feet.
 const shade=batch(),sole=batch(),uv=[[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
 flat(shade,-.57,.004,-.48,1.14,1.49,5,.54,uv);
 flat(sole,-.147,.005,-.206,.294,.39,5,.81,uv);
 return {room:stage.upload(room),leaves,shade:stage.upload(shade),sole:stage.upload(sole)};
}
export function hallway(stage,key,openRoom=false,broken=false){
 const m=batch(),exit=key==='exitLobby',end=exit?8.04:key==='service'?9.75:26;
 const left=key==='ward'?-2.30:-2.11,right=1.92,front=1.27,ceiling=2.78;
 flat(m,left,0,front,right-left,end-front,1,1);
 flat(m,left,ceiling,front,right-left,end-front,0,1);
 if(broken){
  const {near,far,top}=rightDoor;
  wall(m,right,0,0,ceiling,front,near);
  wall(m,right,0,0,ceiling,far,end);
  wall(m,right,top,0,ceiling-top,near,far);
  wall(m,right+1.3,0,0,top,near,far,0,.07);
  wall(m,right,0,1.3,top,far,far,0,.11);
  wall(m,right,0,1.3,top,near,near,0,.11);
  flat(m,right,0,near,1.3,far-near,1,.29);
  for(const z of [near,far])wall(m,right-.06,0,.12,top,z,z,0,.48);
 }else wall(m,right,0,0,ceiling,front,end);
 if(openRoom){
  const {near,far,top}=jamb;
  wall(m,left,0,0,ceiling,front,near);wall(m,left,0,0,ceiling,far,end);
  wall(m,left,top,0,ceiling-top,near,far);
  wall(m,left-1.6,0,0,top,near,far,0,.115);
  wall(m,left-1.6,0,1.6,top,near,near,0,.21);
  wall(m,left-1.6,0,1.6,top,far,far,0,.16);
  flat(m,left-1.6,0,near,1.6,far-near,1,.37);
  for(const z of [near,far])wall(m,left-.04,0,.084,top,z,z,0,.63);
 }else wall(m,left,0,0,ceiling,front,end);
 if(exit){
  // Walk through the open street doors. The wet path beyond the threshold
  // stays visible between the two jambs, even from the edge of the car.
  wall(m,left,0,-1.28-left,ceiling,end);
  wall(m,1.04,0,right-1.04,ceiling,end);
  wall(m,-1.28,2.14,2.32,ceiling-2.14,end);
  flat(m,-3.2,0,end,6.4,6,1,1.04);
  wall(m,-3.2,0,6.4,4,14);
 }else wall(m,left,0,right-left,ceiling,end);
 // Extruded fixtures carry their own parallax under a change of viewpoint.
 const protrusion=(x,y,z,h,d,dx)=>{
  wall(m,x+dx,y,0,h,z,z+d);
  wall(m,x,y,dx,h,z,z,0,.83);wall(m,x,y,dx,h,z+d,z+d,0,.76);
  flat(m,x,y+h,z,dx,d,0,.96);flat(m,x,y,z,dx,d,0,.80);
 };
 if(key==='ward'){
  protrusion(left,.018,7.73,.968,1.1,1.12);
  protrusion(left,1.35,4.31,.59,1.17,.077);
 }else if(key==='service'){
  protrusion(left,0,5.48,.63,1.43,.68);protrusion(right,0,5.20,1.08,1.28,-.64);
 }else if(key==='plant'){
  protrusion(left,1.04,3.96,.52,.67,.18);protrusion(right,.96,5.17,.74,.82,-.19);
 }
 if(!exit){
  for(const z of [3.22,6.88,10.54,14.20,17.86]){
   flat(m,-.47,ceiling-.025,z,.94,.24,0,1.04);
   wall(m,-.47,ceiling-.025,.94,.025,z,z,0,.71);
  }
 }
 // Solid concrete slab between landings, including the lip in the shaft.
 wall(m,left,ceiling,right-left,STOREY-ceiling,front,front,0,.36);
 wall(m,left,-.078,right-left,.078,front-.008,front-.008,0,.5);
 flat(m,left,-.078,front-.008,right-left,.21,0,.3);
 return stage.upload(m);
}
// Map the original closed leaf onto the moving slab. Hinge on the
// far jamb so the person can turn past the near edge into the hall.
export function apartmentDoor(stage,gl){
 const {x,near,far,top}=jamb;
 const m=batch(),w=far-near;
 const uv=[[x,0,near],[x,0,far],[x,top,far],[x,top,near]].map(([x,y,z])=>[(CX*z+x*F)/640,(CY*z+(EYE-y)*F)/360,z]);
 const slab=[[0,0,-w],[0,0,0],[0,top,0],[0,top,-w]];
 m.quad(slab,0,.97,uv);
 const back=batch(),inside=surface(gl,doorLining());
 back.quad(slab.map(([u,v,z])=>[u-.048,v,z]),2,1,
   [[0,1,1],[1,1,1],[1,0,1],[0,0,1]]);
 m.quad([[0,0,-w],[-.048,0,-w],[-.048,top,-w],[0,top,-w]],0,.69,uv);
 const leaf=stage.upload(m),lining=stage.upload(back);
 // Contact shadow at the sill follows the actual moving edge.
 const mask=batch();
 flat(mask,-.25,.008,-w-.14,.46,w+.27,5,.74,[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]);
 const shade=stage.upload(mask);
 return (texture,seconds,y,level)=>{
  const angle=-sideAngle(seconds);
  stage.scene(leaf,texture,[x,y,far],level,0,angle);
  stage.scene(lining,inside,[x,y,far],level,0,angle);
  if(angle){
   stage.transparent(true);
   stage.scene(shade,inside,[x,y,far],level,0,angle);
   stage.transparent(false);
  }
 };
}
