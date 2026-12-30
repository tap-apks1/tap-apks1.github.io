import {shell,drawing} from './body-3d.js';
import {clamp,place,point,link,entrance,plantedStep} from './walk-3d.js';
import {DEPTH,SIZE,FALL,RUSH,rise,strides,ASSAULT} from './ambush.js';

const ramp=(n,a,b)=>clamp((n-a)/(b-a));
const ease=n=>n*n*(3-2*n);
const spread=.162,hip=.474,knee=.267,boot=.073;
const step=(DEPTH-entrance)/(5.5*SIZE);
export const support=[[5,-spread,boot],[8,spread,boot]];
// Four closed surfaces share a texture and a draw call. The reference
// drawing is 1254px square. All pivots below use that same coordinate frame.
const scale=1242,center=562;
const joint=(x,y,z=0)=>[(x-center)/scale,1-(y-6)/scale,z];
const arms=[
 {shoulder:joint(343,237),elbow:joint(276,454,-.049),cuff:joint(333,550,-.15)},
 {shoulder:joint(785,219),elbow:joint(839,374,-.049),cuff:joint(731,408,-.15)}
];
export const contacts=arms.map(arm=>arm.cuff);
const carry=joint(547,526,-.15);

export function giantSuit(image){
 const skin=drawing(1024,1024),grid=drawing(152,178);
 const parts=[];
 function part(slot,bounds,outline,fit,under){
  const ox=slot%2*512,oy=Math.floor(slot/2)*512;
  skin.save();skin.translate(ox,oy);skin.scale(512/1254,512/1254);
  skin.clip(new Path2D(outline));
  skin.drawImage(image,0,0,1254,1254);
  if(under)under(skin);
  skin.restore();
  const [x,y,width,height,w,h]=bounds,k=512/1254;
  parts.push(shell(grid,w,h,{left:ox+x*k,top:oy+y*k,width:width*k,height:height*k,
   cx:(center-x)*k,head:(6-y)*k,scale:scale*k},fit,skin.canvas));
 }

 // Complete the dark folds obscured by the forearms so that there is
 // fabric behind the moving silhouette from every permitted eye position.
 part(0,[236,-4,661,1260,94,174],
  'M248 0H880V283L800 406L798 526L862 704V1254H248V645L337 518L351 406L248 275Z',
  (x,t)=>{
   if(t<.24){
    const collar=Math.max(ramp(t,.133,.205),ramp(Math.abs(x),.057,.096));
    return {a:2,b:1,blend:collar,z:-.046*(1-collar)};
   }
   if(t<.48)return {a:1,b:0,blend:ramp(t,.333,.474)};
   const j=x<0?3:6;
   if(t<.675)return {a:0,b:j,blend:ramp(t,.49,.617)*ramp(Math.abs(x),.002,.072)};
   if(t<.846)return {a:j,b:j+1,blend:ramp(t,.666,.797)};
   return {a:j+1,b:j+2,blend:ramp(t,.852,.942)};
  },c=>{
   const patch=(sx,sy,sw,sh,x,y,w,h)=>{
    c.drawImage(image,sx*512/1254,sy*512/1254,sw*512/1254,sh*512/1254,x,y,w,h);
    c.fillStyle='rgba(3,5,8,.38)';c.fillRect(x,y,w,h);
   };
   c.save();
   c.clip(new Path2D('M560 519Q598 387 686 365L793 306L812 482L710 531Z'));
   patch(403,366,169,124,559,301,260,231);
   c.restore();
   patch(389,714,143,123,312,515,251,198);
   patch(629,708,185,121,562,515,276,191);
   patch(387,481,111,40,516,480,289,42);
  });

 // The sleeve caps overlap the coat. Each cuff ends underneath a glove.
 const sleeve=(side,t)=>{
  const j=9+3*side;
  const upper=side?ramp(t,.159,.219):ramp(t,.178,.245);
  if(upper<1)return {a:1,b:j,blend:upper};
  const bend=side?ramp(t,.236,.327):ramp(t,.302,.396);
  const forward=side?ramp(t,.249,.336):ramp(t,.331,.443);
  return {a:j,b:j+1,blend:bend,z:-.044*bend-.106*forward};
 };
 part(1,[175,155,255,465,41,65],
  'M178 156L339 167L379 254L373 364L360 449L378 510L395 531L315 607H188Z',
  (x,t)=>sleeve(0,t));
 part(2,[643,142,299,363,46,55],
  'M776 144H924V427L786 489L734 475L672 387L731 350L761 346L744 288Z',
  (x,t)=>sleeve(1,t));

 // Both hands and the entire carried object use a single rigid transform.
 part(3,[274,314,911,417,145,68],
  'M299 572L340 528L368 518L398 547L433 569L450 585L486 569L500 528L520 518L521 504L566 493L570 507L582 503L596 447L615 421L631 398L696 369L725 369L752 400L760 432L727 461L758 524L848 469L1092 326L1180 338L1173 417L754 630L737 669L568 707L490 705L340 716L336 660L349 641L312 608Z M614 464L615 497L707 499L723 519L715 487L686 480L644 472Z',
  ()=>({a:11,b:11,z:-.15}));

 const vertices=new Float32Array(parts.reduce((n,p)=>n+p.vertices.length,0));
 const indices=new Uint16Array(parts.reduce((n,p)=>n+p.indices.length,0));
 if(vertices.length/12>65535)throw Error('Giant costume exceeds WebGL index range');
 let vi=0,ii=0;
 for(const p of parts){
  vertices.set(p.vertices,vi);
  for(const i of p.indices)indices[ii++]=i+vi/12;
  vi+=p.vertices.length;
 }
 return {vertices,indices,skin:skin.canvas};
}

// Measured from the threshold, after the player's opportunity to close.
// A braced shoulder checks the run, then the head follows the chest
// through the doorway. The second movement continues into the blackout.
export function assault(t){
 const key=(a,b)=>ease(ramp(t,a,b));
 const brace=key(0,.19)*(1-key(.21,.435)),lunge=key(.24,.535);
 const press=key(.66,ASSAULT),recoil=key(.505,.644)*(1-key(.644,.855));
 const stop=key(0,.225);
 return {brace,lunge,press,recoil,stop};
}
export function giantBones(age,time=0){
 const {brace,lunge:attack,press,recoil,stop}=assault(time);
 const b=new Float32Array(15*16);
 const d=strides(age),beat=d+.5,wave=Math.cos(Math.PI*beat),shift=Math.sin(Math.PI*beat);
 const air=ramp(-age,0,FALL);
 const push=ease(ramp(age,.083,.33));
 const load=ease(ramp(age,-.035,.121))*(1-ease(ramp(age,.121,.367)));
 const run=push*(1-stop);
 const low=.024+.14*load+.051*air+.035*wave*wave*run+.091*attack+.065*brace+.018*press;
 const sway=-.025*shift*run-.025*brace+.017*recoil;
 place(b,0,[0,hip,0],[sway,hip-low,.034*load],0,.092*wave*run,.025*shift*run);
 const lean=.04+.27*load+.19*push+.19*attack-.109*brace-.071*recoil+.058*press;
 place(b,1,[0,hip,0],point(b,0,0,hip),-lean,-.118*wave*run+.153*brace-.118*attack+.085*press,.052*shift*run-.058*air-.068*brace+.058*attack);
 place(b,2,[0,.863,0],point(b,1,0,.863),-.13*load+.05*run-.249*brace+.13*attack-.172*press,.023*wave-.092*brace+.072*recoil,.023*shift*run-.208*brace+.142*attack-.244*press);
 // The upper body pitches forward on the landing. The load follows
 // slightly later, staying clear of the rising knees.
 const weight=point(b,1,...carry);
 const lag=Math.sin(Math.PI*beat-.62)*run;
 weight[1]+=.032*load+.016*air+.009*lag+.053*attack;
 weight[2]-=.044*load+.011*run;
 place(b,11,carry,weight,-.036*push,-.068*wave*run,.038*lag-.091*load+.064*air);
 b.copyWithin(14*16,11*16,12*16);
 for(let side=0;side<2;side++){
  const sign=side?1:-1,j=3+3*side,k=9+3*side;
  const top=[sign*.106,hip,0],joint=[sign*.134,knee,0],heel=[sign*spread,boot,0];
  const from=point(b,0,...top);
  const foot=plantedStep(d,6,step,side);
  // The trailing boot clears the outside of the calf. Let the toe leave
  // the floor first and carry the knee through before lifting the boot.
  const trailing=ramp(foot.reach,-.09,.17);
  const to=[sign*(spread+foot.lift*.58),boot+foot.lift*(1.16-.72*trailing)+air*(side?.086:.032),foot.reach+sign*air*.079];
  // Solve the knee from the planted boot, then bow out slightly under load.
  const dy=from[1]-to[1],dz=to[2]-from[2],len=Math.max(.01,Math.hypot(dy,dz));
  const bend=Math.sqrt(Math.max(0,.204**2-(len*.5)**2))*(1-.29*trailing*run);
  const mid=[sign*(.136+.032*load-.176*foot.lift)+sway*.48,
   from[1]-dy*.5-bend*dz/len,from[2]+dz*.5-bend*dy/len];
  link(b,j,top,joint,from,mid);link(b,j+1,joint,heel,mid,to);
  place(b,j+2,heel,to,-foot.lift*3,-sign*.055);
  const {shoulder,elbow,cuff}=arms[side];
  const start=point(b,1,...shoulder),end=point(b,11,...cuff);
  const elbowPos=point(b,1,...elbow);
  // Distribute the relative motion of the carried weight into both
  // elbows. Their endpoints track the same rigid object on every frame.
  const rest=point(b,1,...cuff);
  for(let i=0;i<3;i++)elbowPos[i]+=.46*(end[i]-rest[i]);
  elbowPos[0]+=sign*(.027*load+.012*air);
  elbowPos[2]+=.022*load;
  link(b,k,shoulder,elbow,start,elbowPos);
  link(b,k+1,elbow,cuff,elbowPos,end);
 }
 return b;
}

export function giantActor(age,floorY,light,attackTime=null){
 if(age<-FALL)return null;
 const attacking=attackTime!==null;
 const time=attackTime??0;
 const {brace,lunge:attack,recoil,press,stop}=assault(time);
 const fraction=strides(age)/5.5;
 const x=-.31+.112*fraction+.107*stop+.079*attack+.022*brace-.038*press;
 const z=DEPTH-(DEPTH-entrance)*fraction-.172*stop-.794*attack+.105*recoil-.089*press;
 const y=floorY+rise(age)-.153*attack-.042*brace+.036*recoil;
 return {name:'boilerman',base:[x,y,z],ground:floorY,height:SIZE,bones:giantBones(age,time),
  // The gloves pass the near plane before the shoulders. Blend to the
  // clipped depth correction as they enter the cabin.
  perspective:ease(ramp(time,0,.35)),
  exposure:(1.17-.125*attack-.19*press)*(1-light),opacity:1,barrier:attacking?.28:1.27};
}
