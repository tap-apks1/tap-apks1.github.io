// The second flat on the left. The room clock starts when the lift is fully open.
export const SIDE_OPEN=2,SIDE_EXIT=SIDE_OPEN+.41;
export const jamb={x:-2.11,near:7.10,far:8.32,top:2.19};
const unit=x=>Math.max(0,Math.min(1,x));
export function sideAngle(elapsed){
 const t=unit((elapsed-SIDE_OPEN)/.69);
 const settle=unit((elapsed-SIDE_OPEN-.69)/.98);
 return 1.39*t*t*(3-2*t)-.18*settle*settle*(3-2*settle);
}
// Cross the jamb diagonally on a circular arc, then follow its tangent
// to the lift. Travel is measured along the path, including the turn.
export const roomStart={x:-2.56,z:7.82};
const from=1.08,to=.14,dx=-.17-roomStart.x,dz=roomStart.z-1.57;
const radius=(dx*Math.cos(to)-dz*Math.sin(to))/(1-Math.cos(from-to));
const bend=radius*(from-to);
export const roomDistance=bend+dx*Math.sin(to)+dz*Math.cos(to)-radius*Math.sin(from-to);
export function sidePath(q){
 const distance=q*roomDistance,arc=Math.min(bend,distance),tail=distance-arc;
 const angle=from-arc/radius;
 return {
  x:roomStart.x+radius*(Math.cos(angle)-Math.cos(from))+tail*Math.sin(to),
  z:roomStart.z-radius*(Math.sin(from)-Math.sin(angle))-tail*Math.cos(to),
  turn:-angle
 };
}
// Ease out of the room over the first two steps. Pose and sound must
// sample the same distance so a planted foot never slides during takeoff.
export function sideTravel(t){
 const ramp=.18,gain=.5;
 return (t<ramp?t*(1-gain+gain*t/(2*ramp)):t-gain*ramp/2)/(1-gain*ramp/2);
}
export function hasSideRoom(s,floor){
 return floor===s.floor&&!!s.visitors[0]?.sideRoom;
}
// The inside face is invisible in the corridor plate. Its worn veneer
// is seen broadside once the door has swung past the camera axis.
let lining;
export function doorLining(){
 if(lining)return lining;
 const c=document.createElement('canvas');c.width=74;c.height=144;
 const ctx=c.getContext('2d');
 const pattern=ctx.createImageData(74,144);
 let state=32174;
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 for(let x=0;x<74;x++){
  const board=rand()*4;
  for(let y=0;y<144;y++){
   const grain=Math.cos(x*4.61+Math.sin(y*.11+x*.25)*.67);
   const shade=board+grain*2.5+rand()*8-6+.09*(64-y)-Math.min(11,Math.max(0,42-y)*.28)
    -14*(x/74)**2-9*(y/144)**5;
   pattern.data.set([35+shade,27+shade,24+shade,255],4*(y*74+x));
  }
 }
 ctx.putImageData(pattern,0,0);
 for(const [x,y,w,h]of [[1,0,72,144],[6,7,61,54],[6,72,61,65]]){
  ctx.strokeStyle='#130e0dc2';ctx.strokeRect(x+.5,y+.5,w,h);
  ctx.strokeStyle='#72615647';ctx.strokeRect(x+1.5,y+1.5,w-2,h-2);
 }
 for(let i=0;i<180;i++){
  ctx.fillStyle=rand()<.48?'#ac95702e':'#05040760';
  ctx.fillRect(1+71*rand(),(1-rand()**4)*142,1,1+rand()*4);
 }
 ctx.fillStyle='#110c0c';ctx.fillRect(7,74,5,12);
 const knob=ctx.createRadialGradient(8,75,.4,10,77,4);
 knob.addColorStop(0,'#ba9d70');knob.addColorStop(.27,'#5a4835');knob.addColorStop(1,'#0b0808');
 ctx.fillStyle=knob;ctx.beginPath();ctx.arc(9,77,3.7,0,Math.PI*2);ctx.fill();
 lining=c;return c;
}
// Canvas fallback uses the same hinge and wall as the perspective view.
export function drawSideRoom(c,plate,seconds){
 const angle=sideAngle(seconds);
 if(!angle)return;
 const {x,near,far,top}=jamb;
 const project=(x,z)=>[328+310*x/z,134+310*(1.57-top)/z,310*top/z];
 const strip=(a,b,src=null)=>{
  const n=Math.ceil(Math.abs(a[0]-b[0]));
  for(let i=0;i<n;i++){
   const u=i/n,l=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,h=a[2]+(b[2]-a[2])*u;
   if(src===2)c.drawImage(doorLining(),72*(1-u),0,2,144,l,y,1.4,h);
   else if(src)c.drawImage(plate,236+u*13,107+u*4,1.2,95-u*13,l,y,1.4,h);
   else c.fillRect(l,y,1.4,h);
  }
 };
 const a=project(x,near),b=project(x,far);
 const edge=project(x+Math.sin(angle)*(far-near),far-Math.cos(angle)*(far-near));
 c.save();c.fillStyle='#080709';strip(a,b);
 if(edge[0]<b[0])strip(edge,b,true);else strip(b,edge,2);
 c.fillStyle='#211b16';c.fillRect(edge[0]-1,edge[1],1.5,edge[2]);c.restore();
}
