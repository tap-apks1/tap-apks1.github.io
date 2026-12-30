import {rightDoor,BUCKLE} from './breach.js';
import {doorLining} from './side-room.js';
import {surface,CX,CY,F,EYE} from './stage-3d.js';

const {x:wall,near,far,top}=rightDoor;
const unit=x=>Math.max(0,Math.min(x,1));
const rand=i=>.5+.5*Math.sin(i*135.78+1.745);
const span=(far-near)/7;
const timbers=[];
function wood(z,base,l,r,w,i,chip=false){
 const h=(l+r)/2;
 const dy=chip?1+rand(39+i)*3.4:rand(73+i)*2.7-.95;
 const y=base+h/2;
 const land=(dy+Math.sqrt(dy*dy+19.62*y))/9.81;
 timbers.push({z,y,h,l,r,w,land,dy,chip,
  dx:chip?2+rand(57+i)*6:1.5+rand(13+i)*2.7,
  dz:chip?-1.9+rand(9*i)*3.3:Math.sign(z-10.3)*(.9+rand(42+i)*1.75)-.76,
  yaw:rand(i+61)*4.6-2.3,spin:(i%2?1:-1)*(chip?1.25:.75),
  lag:chip?rand(i)*.086:Math.abs(z-10.31)*.065,
  tint:.63+rand(i*7+1)*.55});
}
// The ragged edges meet along the impact line until the leaf fails.
for(let i=0;i<7;i++){
 const z=near+(i+.5)*span;
 const a=1.03+.54*rand(i+1),b=1.03+.54*rand(i+2);
 wood(z,0,a,b,span,i*2);
 wood(z,(a+b)/2,top-a,top-b,span,i*2+1);
}
for(let i=14;i<41;i++){
 const h=.06+.30*rand(i+81);
 wood(near+span+(far-near-span*2)*rand(i),.75+.79*rand(i*5),h,h*.72,.022+.044*rand(i+22),i,true);
}

// Same solid fragments in the WebGL and canvas views. The broad pieces
// spin away from the blow, bounce once and stay on this landing.
function fragments(age,quad){
 const fold=.17*unit(1+age/BUCKLE)**2;
 for(const part of timbers){
  const {z,y,h,l,r,w,land,dx,dy,dz,spin,yaw,lag,chip,tint}=part;
  const t=Math.max(0,age-lag),flight=unit(t/land);
  const bounce=Math.max(0,t-land),skip=Math.min(.18,bounce);
  const drift=land*flight+skip*(1-skip/.36);
  const a=Math.PI*spin*2*flight,b=yaw*drift;
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  const x=wall-fold-dx*drift;
  const height=Math.max(.024+Math.abs(ca)*h*.49,y+dy*t-4.905*t*t)+Math.max(0,.85*bounce-4.905*bounce*bounce);
  const v=z+dz*drift;
  function point(side,up,thick=0){
   const u=up-h*.5,k=side*w*.5,s=sa*u+thick*ca;
   return [x+cb*s+sb*k,Math.max(.012,height+ca*u-sa*thick),v+cb*k-sb*s];
  }
  const bottom=!chip&&y>1,lo=bottom?h-l:0,ro=bottom?h-r:0;
  const A=point(-1,lo),B=point(1,ro),C=point(1,bottom?h:r),D=point(-1,bottom?h:l);
  const outside=chip?1.9:1;
  const visible=chip&&t===0?0:tint;
  if(!visible){for(let i=0;i<3;i++)quad(A,A,A,A,0);continue;}
  quad(A,B,C,D,visible*outside);
  quad(A,D,point(-1,bottom?h:l,.036),point(-1,lo,.036),visible*1.87);
  quad(C,D,point(-1,bottom?h:l,.036),point(1,bottom?h:r,.036),visible*2.26);
 }
}
export function breakingDoor(stage,gl){
 const wood=surface(gl,doorLining());
 const data=new Float32Array(timbers.length*3*4*8);
 const indices=[];
 for(let i=0;i<data.length/8;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3);
 let mesh,last;
 return (age,floor,level)=>{
  const t=Math.min(1.6,age);
  if(t!==last){
   let k=0;
   fragments(t,(a,b,c,d,shade)=>{
    for(const [i,p] of [a,b,c,d].entries()){
     data[k++]=p[0];data[k++]=p[1];data[k++]=p[2];
     data[k++]=(i===1||i===2)?.9:.13;data[k++]=i<2?.93:.08;
     data[k++]=1;data[k++]=2;data[k++]=shade;
    }
   });
   if(!mesh)mesh=stage.upload({vertices:data,indices});
   else{gl.bindBuffer(gl.ARRAY_BUFFER,mesh.v);gl.bufferSubData(gl.ARRAY_BUFFER,0,data);}
   last=t;
  }
  stage.scene(mesh,wood,[0,floor,0],level);
 };
}
export function drawBrokenDoor(c,age){
 const polygon=(a,b,d,e,k)=>{
  if(!k)return;
  c.fillStyle='rgb('+Math.round(58*k)+','+Math.round(41*k)+','+Math.round(28*k)+')';
  c.beginPath();
  for(const [x,y,z] of [a,b,d,e])c.lineTo(CX+F*x/z,CY+F*(EYE-y)/z);
  c.closePath();c.fill();
 };
 polygon([wall,0,near],[wall,0,far],[wall,top,far],[wall,top,near],.1);
 fragments(age,polygon);
}
