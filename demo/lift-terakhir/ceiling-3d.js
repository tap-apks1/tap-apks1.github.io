import {FALL,DEPTH} from './ambush.js';
import {surface} from './stage-3d.js';

// A dark opening with broken tile edges, clipped to the actual ceiling.
// The opening stays behind on the landing, even during the next descent.
export function ceilingBreak(stage,gl){
 const chipCount=19,vertices=[],indices=[];
 const palette=document.createElement('canvas');palette.width=32;palette.height=32;
 const c=palette.getContext('2d');
 const rnd=i=>Math.sin(i*62.323+8.18)*.5+.5;
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const v=115+65*rnd(36*y+x)+44*rnd(y>>2);
  c.fillStyle='rgb('+v+','+v*.95+','+v*.89+')';c.fillRect(x,y,1,1);
 }
 const texture=surface(gl,palette);
 function quad(a,b,c,d,light){
  const i=vertices.length/8;
  for(const [j,p] of [a,b,c,d].entries())vertices.push(...p,+(j===1||j===2),+(j>1),1,2,light);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 const h=2.731;
 function panel(x,y,z,w,d,level){
  quad([x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d],level);
 }
 panel(-1.36,h,5.58,2.51,1.75,.034);
 for(let i=0;i<28;i++){
  const x=-1.36+i*.09,u=rnd(i+38);
  const a=5.66-.31*u,b=5.66-.31*rnd(i+39);
  quad([x,h-.005,a],[x+.092,h-.005,b],[x+.092,h-.006,6],[x,h-.006,6],.06*u);
  quad([x,h-.01,a],[x+.092,h-.01,b],[x+.092,h-.019-.064*rnd(i+6),b+.03],[x,h-.019-.064*rnd(i+5),a+.03],.11+.28*rnd(i*11));
  panel(x,h-.026,7.01+.31*rnd(i*3),.10,.18,.055+.13*rnd(i));
 }
 for(const [x,y,z,dx,dz] of [[-1.34,.39,5.59,.31,.38],[.84,.32,5.58,.27,.27],[-1.15,.15,7.23,.35,-.16]]){
  quad([x,h,z],[x+dx,h,z],[x+dx*.50,h-y,z+dz],[x+.02,h-y*.37,z+dz*.42],.19);
  quad([x,h,z],[x+.025,h,z],[x+dx*.47,h-y,z+dz],[x+dx*.39,h-y*.97,z+dz],.43);
 }
 for(let i=0;i<11;i++){
  const x=-1.24+rnd(i*9)*2.3,z=5.8+.83*rnd(i*3);
  const len=.08+.34*rnd(i),end=x+.21*Math.sin(i*57);
  quad([x,h,z],[x+.024,h,z],[end+.02,h-len,z-.12],[end,h-len,z-.12],i%3?.105:.235);
 }
 const hole=stage.upload({vertices,indices});
 vertices.length=indices.length=0;
 let rubble;
 return (age,floor,light)=>{
  const time=age+FALL;
  if(time<0)return;
  stage.scene(hole,texture,[0,floor,0],1-light);
  // Give each chunk a launch velocity, a short bounce and a resting place.
  if(!rubble||time<1.25){
   vertices.length=indices.length=0;
   for(let i=0;i<chipCount;i++){
    const side=i%2?1:-1,t=Math.max(0,time-.19*rnd(i+5));
    const v=1+4*rnd(i+4);
    const hit=(Math.sqrt(v*v+19.62*2.7)-v)/9.81;
    const b=Math.max(0,t-hit),rebound=1.32*rnd(i+13);
    const x=-.1+side*(.39+rnd(i)*.62+Math.min(t,hit+.15)*.79);
    const z=DEPTH+.61-rnd(i+10)*1.35-Math.min(t,hit+.27)*(1.14+rnd(i+9));
    const w=.026+.095*rnd(i+6)**3;
    const y=w*.29+(t<hit?2.7-v*t-4.905*t*t:Math.max(0,rebound*b-4.905*b*b));
    const a=Math.min(t,hit+.11)*12+i,dx=w*Math.cos(a),dy=t>hit?w*.16:w*Math.sin(a);
    const l=[x-dx,y-dy,z+w*.5],r=[x+dx,y+dy,z-w*.5],p=[x,y+w*.42,z+w];
    quad(l,p,r,[x+w*.5,y-w*.24,z],.23+.48*rnd(i+3));
    quad(l,p,[x,y+.04,z-w],l,.11);
   }
   if(!rubble)rubble=stage.upload({vertices,indices});
   else{
    gl.bindBuffer(gl.ARRAY_BUFFER,rubble.v);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(vertices));
   }
  }
  stage.scene(rubble,texture,[0,floor,0],1-light);
 };
}
