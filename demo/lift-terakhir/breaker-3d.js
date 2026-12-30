import {drawing,shell} from './body-3d.js';
import {clamp,point,place,link,rotateBody} from './walk-3d.js';
import {BREAKER,BREAK_RUSH,STEPS,rushPath,rushTravel} from './breach.js';

const height=1.99,scale=1524;
const joint=(x,y,z=0)=>[(x-505)/scale,(1530-y)/scale,z];
const ease=t=>(t=clamp(t),t*t*(3-2*t));
const ramp=(x,a,b)=>ease((x-a)/(b-a));
const legs=[
 [joint(387,749),joint(354,1058),joint(311,1431)],
 [joint(625,749),joint(655,1058),joint(684,1431)]
];
const sleeves=[
 [joint(215,273),joint(119,604),joint(85,851)],
 [joint(812,273),joint(900,604),joint(940,851)]
];
export const breakerSupport=legs.map((leg,i)=>[5+3*i,...leg[2].slice(0,2)]);
// A separate volume for each sleeve keeps the knuckles clear of the coat.
// The faces move with the cloth around them, with no detached neck pieces.
export function breakerSuit(image){
 const skin=drawing(1536,768),grid=drawing(104,200),parts=[];
 function part(i,outline,left,width,w,h,fit){
  const dx=i*512;
  skin.save();skin.translate(dx,0);skin.scale(.5,.5);
  skin.clip(new Path2D(outline));skin.drawImage(image,0,0,1024,1536);skin.restore();
  parts.push(shell(grid,w,h,{left:dx+left/2,top:0,width:width/2,height:i?604:768,
   cx:(505-left)/2,head:3,scale:scale/2},fit,skin.canvas));
 }
 part(0,'M80 0H942L879 206L799 312L782 455L797 556L790 1536H211V1175L228 581L223 435L197 324Z',72,880,104,200,(x,t)=>{
  const abs=Math.abs(x);
  if(t<.32){
   const middle=1-ramp(abs,.045,.092),mask=middle*ramp(t,.083,.14)*(1-ramp(t,.256,.31));
   if(mask>0)return {a:1,b:2,blend:mask,z:-.061*mask};
   const side=ramp(abs,.064,.106)*(1-ramp(t,.124,.25));
   return {a:1,b:x<0?11:14,blend:side,z:-.027*side};
  }
  if(t<.50)return {a:1,b:0,blend:ramp(t,.33,.48)};
  const j=x<0?3:6;
  if(t<.61)return {a:0,b:j,blend:ramp(t,.50,.59)};
  if(t<.85)return {a:j,b:j+1,blend:ramp(t,.64,.745)};
  return {a:j+1,b:j+2,blend:ramp(t,.869,.933)};
 });
 const arms=[
  'M0 152H213L266 303L230 469L216 567L187 762L224 1055V1205H0Z',
  'M1024 152H811L754 289L775 440L817 566L839 759L790 1055V1205H1024Z'
 ];
 for(let i=0;i<2;i++)part(1+i,arms[i],i?740:0,284,42,139,(x,t)=>{
  const j=9+i*3;
  if(t>.50)return {a:j+1,b:15+i,blend:ramp(t,.512,.588)};
  return t<.31?{a:1,b:j,blend:ramp(t,.13,.219)}:{a:j,b:j+1,blend:ramp(t,.346,.443)};
 });
 const vertices=new Float32Array(parts.reduce((n,p)=>n+p.vertices.length,0));
 const indices=new Uint16Array(parts.reduce((n,p)=>n+p.indices.length,0));
 if(vertices.length/12>65535)throw Error('Door intruder mesh too large');
 let vi=0,ii=0;
 for(const part of parts){
  vertices.set(part.vertices,vi);
  for(const k of part.indices)indices[ii++]=k+vi/12;
  vi+=part.vertices.length;
 }
 return {vertices,indices,skin:skin.canvas};
}

// One beat is the distance between successive footfalls. The stance
// boot stays at one world point even while the hips bank around the jamb.
function runLeg(b,side,beat,path){
 const j=3+side*3,sign=side?1:-1;
 const [thigh,shin,boot]=legs[side],root=point(b,0,...thigh);
 const phase=(beat+.5+side)%2;
 const flight=clamp((phase-.54)/1.46);
 const plant=beat-phase+.255+2*ease(flight);
 const contact=rushPath(plant/STEPS);
 const across=sign*.079;
 const dx=(contact.x-path.x)/height+across*Math.cos(contact.turn);
 const dz=(contact.z-path.z)/height-across*Math.sin(contact.turn);
 const c=Math.cos(path.turn),s=Math.sin(path.turn);
 // Recover heel first, then unfold the shin under the leading knee.
 const arc=Math.sin(Math.PI*flight);
 const lift=arc**1.35*(.21-.107*flight);
 const end=[c*dx-s*dz,boot[1]+lift,s*dx+c*dz];
 const dy=root[1]-end[1],z=end[2]-root[2],d=Math.hypot(dy,z);
 const bend=Math.sqrt(Math.max(.002,.225**2-d*d*.25));
 const knee=[(root[0]+end[0])*.5+sign*.014,root[1]-.5*dy-bend*z/d,root[2]+.5*z-bend*dy/d];
 link(b,j,thigh,shin,root,knee);link(b,j+1,shin,boot,knee,end);
 place(b,j+2,boot,end,-arc*(1.13-1.07*flight),contact.turn-path.turn);
}

export function breakerActor(age,floorY,light,attack=null){
 if(age<0)return null;
 const t=attack??0,travel=rushTravel(clamp(age/BREAK_RUSH)),path=rushPath(travel);
 // Continue the take-off directly into the grab. The final push covers
 // the first part of the attack at the incoming speed, with no idle pose.
 const surge=1-(1-clamp(t/.235))**3,drag=ramp(t,.18,1.14);
 const beat=STEPS*travel+.42*surge;
 const stridePath=surge?rushPath(beat/STEPS):path;
 const phase=Math.PI*(beat+.21);
 const load=Math.cos(phase),swing=Math.sin(phase);
 const smash=1-ramp(travel,.04,.29),reach=ramp(travel,.80,1);
 const b=new Float32Array(17*16),hip=joint(505,749);
 const drop=.035+.034*load*load+.033*smash+.029*reach;
 const twist=.17*swing-.26*smash;
 place(b,0,hip,[-.016*load,hip[1]-drop,0],0,twist,-.034*load);
 place(b,1,hip,point(b,0,...hip),-.34-.14*smash-.09*reach+.13*surge,
  -.98*twist,.047*load+.21*smash-.075*drag);
 const face=joint(507,321,-.061);
 place(b,2,face,point(b,1,...face),-.06+.11*surge,-.69*path.turn,.018*load-.17*drag);
 for(let side=0;side<2;side++){
  runLeg(b,side,beat,stridePath);
  const sign=side?1:-1,k=9+side*3;
  const [shoulder,elbow,wrist]=sleeves[side];
  // Drive the opposite shoulder forward. The bent forearm follows the
  // elbow a fraction later, then opens out as the hands reach the car.
  const grab=side?ramp(travel,.82,1):.47*reach+.53*ramp(t,0,.15);
  const drive=-sign*swing,follow=-sign*Math.sin(phase-.48);
  const brace=smash*(side?.12:.95);
  const upper=(.10+.83*drive+brace)*(1-grab)+grab*(1.02-.035*surge-.19*drag);
  const lower=(.96+.83*follow+brace*.48)*(1-grab)+grab*(1.30-.04*surge-.18*drag);
  place(b,k,shoulder,point(b,1,...shoulder),upper,-.42*twist*(1-surge)-sign*.025*surge,sign*(.15+.105*grab));
  const inward=sign*((.20+.26*drive)*(1-grab)-.085*surge);
  place(b,k+1,elbow,point(b,k,...elbow),lower,inward,sign*(.08+.09*grab));
  const claw=.28+.60*ramp(lower,.25,1.6)+.12*follow-.19*drag;
  place(b,15+side,wrist,point(b,k+1,...wrist),lower-claw,inward,sign*(.05+.17*grab));
  const cheek=joint(side?735:280,170,-.027);
  const flinch=ramp(t,side?.15:.04,side?.49:.39);
  place(b,k+2,cheek,point(b,1,...cheek),-.14-.13*smash+.12*flinch,
   -.33*path.turn+sign*.23*flinch,sign*(.10*smash+.045*load-.17*flinch));
 }
 const turn=path.turn*(1-surge);
 rotateBody(b,turn);
 return {name:BREAKER,height,bones:b,sideTurn:turn,
  base:[path.x+.16*surge+.047*drag,floorY+.119*surge-.06*drag,path.z-.635*surge-.146*drag],
  exposure:(.42+.74*ramp(2.23-path.x,0,.85)-.24*surge)*(1-light),
  barrier:1.27-.99*surge,perspective:.10+.57*ramp(travel,.68,1)-.30*surge,opacity:1};
}
