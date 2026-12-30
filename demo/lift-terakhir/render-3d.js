import {BREAKER,BUCKLE,breakerView} from './breach.js';
import {breakerSuit,breakerActor,breakerSupport} from './breaker-3d.js';
import {breakingDoor} from './broken-door.js';
import {sidePath,hasSideRoom,roomDistance} from './side-room.js';
import {mimicMotion,personHeight} from './mimic-3d.js';
import {hunter} from './walk-3d.js';
import {hunterBones} from './hunter-motion.js';
import {hunterSuit} from './hunter-suits.js';
import {ceilingBreak} from './ceiling-3d.js';
import {giantActor,giantSuit,support} from './boilerman-3d.js';
import {AMBUSH,isGiant} from './ambush.js';
import {LiftRenderer,grade,drawPanel} from './render-v2.js';
import {strideCell} from './stride-sheet.js';
import {entityAttack,approachPhase} from './entity-motion.js';
import {castVariant,ENTITY_HEIGHT} from './cast.js';
import {approachFraction,encounterLighting,smooth} from './atmosphere.js';
import {corridorKey} from './corridor-space.js';
import {cabinCount} from './escape.js';
import {stage,surface,STOREY} from './stage-3d.js';
import {cabinMeshes,hallway,apartmentDoor} from './hall-3d.js';
import {wardrobeSource,poseSource} from './body-3d.js';
import {clamp,stepsFor,startDepth,entrance,skeleton,rigged} from './walk-3d.js';
const mix=(a,b,t)=>a+(b-a)*t;
// Face centre in the last pose, measured up from its floor contact.
const focus={hasshaku:.764,zombie:.75,'red-woman':.897,anomaly:.83,'sack-head':.787,
 'split-face':.789,'mirror-face':.823,'many-eyes':.76,'long-arms':.789,'back-bent':.475,
 'moth-host':.814,crawler:.32,runner:.792,neck:.863,brain:.86,mouth:.814,spiral:.899,veil:.857};
const fixed=new Float32Array(15*16);
for(let i=0;i<15;i++)for(let k=0;k<4;k++)fixed[16*i+5*k]=1;
function lookKey(v){
 if(v.breach)return BREAKER;
 if(isGiant(v))return AMBUSH;
 const look=castVariant(v);
 if(v.kind==='entity')return v.archetype;
 if(v.kind==='runner')return 'runner-0';
 if(v.kind==='mimic')return 'mimic-'+v.anomaly+'-'+look;
 return 'human-'+look;
}
function actor(s,v,floorY,rearIndex=-1){
 const back=rearIndex>=0,entity=v.kind==='entity',mimic=v.kind==='mimic',runner=v.kind==='runner';
 const age=back?s.phaseTime-v.delay:s.openTime-v.delay;
 if(v.breach)return breakerActor(age,floorY,encounterLighting(s).hall,s.attack===v?s.phaseTime:null);
 if(isGiant(v))return giantActor(age,floorY,encounterLighting(s).hall,s.attack===v?s.phaseTime:null);
 const entering=!back&&v.entered&&v.kind==='human';
 const elapsed=entering?s.clock-v.boardedAt:0;
 const attack=s.attack===v;
 if((back&&(age<0||v.progress>=1))||(!back&&age<(v.sideRoom?0:-.1))||elapsed>.92)return null;
 const look=castVariant(v);
 const id=back?'escape-'+look:lookKey(v);
 const q=back?v.progress:approachFraction(v);
 const n=stepsFor(v);
 const length=startDepth(v)-entrance,side=(rigged(id)&&v.pursuing?v.look:look)%2?1:-1;
 let beat=v.gaitPhase||0,step=length/n;
 let z=startDepth(v)-length*q;
 const origin=v.lane??(v.pursuing?side*.52:runner?-.15:side*.37);
 const entry=-.17+clamp(origin,-.175,.175);
 let x=mix(origin,entry,q),y=floorY,turn=0,force=0,sideTurn=0;
 const height=entity?1.70*ENTITY_HEIGHT[id]:runner?1.91:personHeight[look];
 // Use the same end point on both sides of the boarding frame.
 if(!back&&v.sideRoom){
  const path=sidePath(q);
  x=path.x;z=path.z;sideTurn=path.turn;step=roomDistance/n;
 }
 if(back){
  const lane=[-.245,.245,-.20,.20][rearIndex%4];
  x=mix(-.174+lane,lane,q);z=mix(.55,9.2,q);step=8.65/(v.duration*3.3);
  y=0;
 }else if(entering){
  // Walk through the threshold and out beside the camera after boarding.
  const t=clamp(elapsed/.90);
  beat+=elapsed*n/v.duration;z-=t*1.09;
  const dir=origin<0?-1:1;
  x+=dir*1.12*smooth((t-.25)/.71);turn=dir*.065*smooth(t);
 }else if(attack){
  force=entity?entityAttack(id,s.phaseTime).amount:smooth(s.phaseTime/.64);
 }
 const approach=mimic?mimicMotion(v,q,entry-origin,force):null;
 const name=approach?.name??id;
 let pose=null;
 const articulated=mimic||hunter(id)||rigged(id)&&!attack;
 if(!back&&!articulated&&(entity||runner)){
  // Keep the last stance when the doors stop a visitor. Attack poses
  // connect to that same contact frame without resetting the gait.
  const phase=entity?(attack?entityAttack(id,s.phaseTime).phase:approachPhase(id,v.progress,n,v.cycles)):
   (v.gaitPhase||0)*2%4;
  pose={kind:v.kind,id,phase,cycle:0};
 }
 const fade=back?smooth(age/.22)*smooth((1-q)/.068):smooth((age+.10)/.23)*(entering?1-smooth((elapsed-.68)/.20):1);
 const panic=v.kind==='human'&&s.visitors.some(p=>p.pursuing)?.34:0;
 const halt=v.blocked?smooth((s.clock-v.blockedAt)/.33):0;
 const strike=attack?(runner?clamp(s.phaseTime/.64):entity?(entityAttack(id,s.phaseTime).phase-8)/4:0):0;
 const bones=approach?approach.bones:hunter(id)?hunterBones(id,q,n,step/height,strike):pose?fixed:skeleton(back?{...v,kind:'escape'}:v,{height,beat,step,panic,turn,halt,travel:q});
 if(attack){
  const key=mimic?v.anomaly:runner?'runner':id;
  const center=focus[key];
  const wide=['back-bent','crawler','long-arms'].includes(id);
  const lens=wide?.83:id==='hasshaku'?.84:.71;
  x=mix(x,key==='neck'?.078:-.038,force);
  y=mix(y,1.49-height*center,force)+.048*Math.sin(force*Math.PI);
  z=mix(z,lens,force);
 }
 const hallLight=(!back&&v.sideRoom) ? .38+.62*smooth((x+2.36)/.95) : 1;
 const exposure=hallLight*(back?1.17:1.16-.57*smooth((z-3)/10)-.19*force)*(1-encounterLighting(s).hall);
 const barrier=(entering||attack||back) ? .28 : 1.27;
 return {name,pose,change:approach?.change,elapsed:approach?.elapsed,base:[x,y,z],height,bones,sideTurn,opacity:fade,exposure,barrier,perspective:hunter(id)?.26:approach?.perspective??0};
}
export class Lift3D {
 constructor(canvas,gl){
  this.gl=gl;this.canvas=canvas;canvas.width=640;canvas.height=360;
  this.hud=document.createElement('canvas');this.hud.width=640;this.hud.height=360;this.hc=this.hud.getContext('2d');
  this.eye=[0,0,0];this.target=[0,0];this.noMotion=matchMedia('(prefers-reduced-motion: reduce)');
  canvas.addEventListener('pointermove',e=>{
   if(e.pointerType==='touch'&&!e.buttons)return;
   const b=canvas.getBoundingClientRect();
   this.target=[clamp((e.clientX-b.left)/b.width-.5,-.5,.5)*.21,clamp(.5-(e.clientY-b.top)/b.height,-.5,.5)*.075];
  });
  const center=()=>{this.target=[0,0];};
  for(const key of ['pointerleave','pointercancel','pointerup'])canvas.addEventListener(key,center);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ready=false;});
  canvas.addEventListener('webglcontextrestored',()=>{if(this.art)this.setArt(this.art);});
 }
 resize(){}
 setArt(art){
  for(const item of this.motions?.values()||[])item.bitmap?.close();
  const gl=this.gl;this.art=new Map(art);this.stage=stage(gl);
  this.room=cabinMeshes(this.stage);this.breakage=ceilingBreak(this.stage,gl);this.rooms=new Map();this.tex={};
  for(const key of ['office','ward','service','apartment','archive','hotel','plant','exitLobby','cabin']){
   const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;
   const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(art.get(key),0,0,640,360);
   this.tex[key]=surface(gl,grade(canvas));
   if(key==='office'){
    this.cabinPlate=canvas;
    this.panel=document.createElement('canvas');this.panel.width=640;this.panel.height=360;
    this.panelFloor=null;this.panelTexture=surface(gl,null,640,360);
    for(const key of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST);
   }
   if(key!=='cabin')this.rooms.set(key,hallway(this.stage,key));
  }
  this.flat=hallway(this.stage,'apartment',true);
  this.brokenHall=hallway(this.stage,'apartment',false,true);
  this.splinters=breakingDoor(this.stage,gl);
  this.roomDoor=apartmentDoor(this.stage,gl);
  const wardrobe=wardrobeSource(art.get('wardrobe'),art.get('stride-long-arms'),art.get('uniforms'));
  this.makeSuit=id=>id===BREAKER?breakerSuit(this.art.get(id)):hunter(id)?hunterSuit(id,this.art.get('wardrobe')):id===AMBUSH?giantSuit(this.art.get(id)):wardrobe(id);this.suits=new Map();this.hudKey=null;
  this.makePose=poseSource();this.motions=new Map();this.streams=[];this.route=null;
  this.ready=true;
 }
 costume(key){
  if(!this.suits.has(key))this.suits.set(key,this.stage.dress(this.makeSuit(key)));
  return this.suits.get(key);
 }
 corridor(floor,deep=false){return this.rooms.get(corridorKey(floor,deep));}
 prepare(s){
  if(this.route===s.route&&this.prepared===s.floor)return;
  this.route=s.route;this.prepared=s.floor;
  let next=s.floor-1;
  while(next>1&&!s.route.has(next))next--;
  const needed=new Set();
  for(const v of [...s.visitors,...(s.route.get(next)||[])]){
   const id=lookKey(v);
   if(v.kind==='mimic'){
    this.costume(id+'-0');
    continue;
   }
   if(v.breach||isGiant(v)||hunter(id)){this.costume(id);continue;}
   if(v.kind==='human'||rigged(id))this.costume(id);
   if(v.kind!=='human')needed.add(id);
  }
  // Decode only this encounter and the following one. Stale bitmaps must
  // never replace the new set if the player starts another descent.
  for(const [id,item] of this.motions)if(!needed.has(id)){
   item.bitmap?.close();this.motions.delete(id);
  }
  for(const id of needed){
   if(this.motions.has(id))continue;
   const sheet=this.art.get('stride-'+id);
   const item={sheet};this.motions.set(id,item);
   if(sheet.compressed&&globalThis.createImageBitmap){
    createImageBitmap(sheet.compressed).then(bitmap=>{
     if(this.motions.get(id)===item)item.bitmap=bitmap;
     else bitmap.close();
    }).catch(()=>sheet.decode().catch(()=>{}));
   }
  }
  if(next<=1)for(const v of s.rescued)this.costume('escape-'+v.look);
 }
 movingSuit(a,index){
  const {id,phase,cycle}=a.pose;
  const frame=this.motions.get(id);
  const sheet=frame.bitmap||frame.sheet;
  const cell=strideCell(sheet,a.pose.kind,id,phase,cycle);
  const key=id+'/'+cell.x+'/'+cell.y;
  const stream=this.streams[index]??={};
  if(key!==stream.key){
   const skin=this.makePose(sheet,a,cell);
   stream.mesh=this.stage.dress(skin,stream.mesh);
   stream.key=key;
  }
  return stream.mesh;
 }
 draw(s){
  if(!this.ready)return;
  this.prepare(s);
  const st=this.stage,room=this.room,light=encounterLighting(s);
  const delta=clamp(s.clock-(this.last||0),0,.1);this.last=s.clock;
  const enable=!this.noMotion.matches&&s.state==='playing';
  const gain=1-Math.exp(-delta*6);
  const pressure=s.impact>0&&!(s.visitors[0]?.breach&&this.noMotion.matches)?Math.sin(s.impact*74)*.0045*s.impact/.18:0;
  const offset=enable?[this.target[0]-.034*s.door,this.target[1]-.018*s.door,.055*s.door]:[0,0,0];
  for(let j=0;j<3;j++)this.eye[j]=mix(this.eye[j],offset[j],s.state==='title'?1:gain);
  // A single damped jolt on impact. Leave reduced-motion views still.
  const lens=this.eye.slice();
  if(enable&&s.encounterStarted&&isGiant(s.visitors[0])){
   const dt=s.openTime-s.visitors[0].delay;
   if(dt>=0&&dt<.32)lens[1]+=.039*Math.sin(54*dt)*Math.exp(-dt*13);
  }
  const breaker=s.encounterStarted&&s.visitors[0]?.breach;
  const hit=breaker?s.openTime-s.visitors[0].delay:-Infinity;
  if(enable&&hit>=0&&hit<.29)lens[0]-=.047*Math.sin(62*hit)*Math.exp(-hit*14);
  const moving=s.phase==='travel',floorY=moving?(s.floor-s.position)*STOREY:0;
  const list=[];
  if(s.phase==='exit'){
   s.escapees.forEach((p,i)=>list.push(actor(s,p,0,i)));
  }else if(s.encounterStarted){
   for(const v of s.visitors)if(!v.entered||s.attack===v)list.push(actor(s,v,floorY));
   for(const v of s.rescued)if(s.clock-v.boardedAt<.93)list.push(actor(s,v,0));
  }
  const actors=list.filter(a=>a&&a.opacity>.01).sort((a,b)=>b.base[2]-a.base[2]);
  let stream=0;
  for(const a of actors)a.mesh=a.pose?this.movingSuit(a,stream++):this.costume(a.name);
  const key=corridorKey(s.floor,s.route.has(s.floor));
  const gloss=!actors.length||moving?0:key==='hotel'?0:key==='exitLobby'?.21:.13;
  const view=breakerView(s,this.noMotion.matches);
  if(gloss){
   st.begin(lens,true,view);for(const a of actors)st.character(a,a.mesh,-1);
  }
  st.begin(lens,false,view);
  const landing=(floor,y,gloss)=>{
   const key=corridorKey(floor,s.route.has(floor));
   const level=(1-light.hall)*(floor%4===0?.89:1)*(floor%5===0?.94:1);
   const sideRoom=hasSideRoom(s,floor);
   const broken=floor===s.floor&&hit>=-BUCKLE;
   st.scene(broken?this.brokenHall:sideRoom?this.flat:this.rooms.get(key),this.tex[key],[0,y,0],level,gloss);
   if(broken)this.splinters(hit,y,level);
   if(sideRoom)this.roomDoor(this.tex[key],s.openTime,y,level);
  };
  landing(s.floor,floorY,gloss);
  if(moving)landing(s.floor-1,floorY-STOREY,0);
  if(s.encounterStarted&&isGiant(s.visitors[0]))this.breakage(s.openTime-s.visitors[0].delay,floorY,light.hall);
  st.transparent(true);
  for(const a of actors){
   const [x,y,z]=a.base;
   if(z<1.24||a.opacity<.12)continue;
   if(a.ground!==undefined&&a.ground!==y)continue;
   st.scene(room.shade,this.tex[key],a.base);
   if(!a.pose)for(const [j,x0,y0] of a.name===BREAKER?breakerSupport:a.name===AMBUSH?support:a.name==='long-arms'?[[11,-.239,0],[14,.239,0],[5,-.093,.064],[8,.093,.064]]:[[5,-.045,.046],[8,.045,.046]]){
    const b=a.bones,h=a.height,i=j*16;
    const pos=n=>h*(b[i+n]*x0+b[i+n+4]*y0+b[i+n+12]);
    if(pos(1)<h*.099)st.scene(room.sole,this.tex[key],[x+pos(0),y,z+pos(2)]);
   }
  }
  st.transparent(false);
  for(const a of actors){
   glBlend(this.gl,a.opacity<1);
   st.character(a,a.mesh);
  }
  glBlend(this.gl,false);
  // Keep the floor display on the physical control panel, behind an arm
  // that reaches into the car. Only the passenger count is screen-space.
  if(this.panelFloor!==Math.ceil(s.position)){
   this.panelFloor=Math.ceil(s.position);
   const ctx=this.panel.getContext('2d'),gl=this.gl;
   ctx.drawImage(this.cabinPlate,0,0);drawPanel(ctx,s);
   gl.bindTexture(gl.TEXTURE_2D,this.panelTexture);
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,this.panel);
  }
  st.scene(room.room,this.panelTexture,[0,0,0],1-light.cabin);
  for(const [index,leaf] of room.leaves.entries()){
   const move=[(index===0?-1:1)*s.door*.614+pressure,0,0];
   st.scene(leaf.metal,this.tex.cabin,move,1-light.cabin);
   st.transparent(true);st.scene(leaf.window,this.tex.cabin,move);st.transparent(false);
  }
  const hudKey=[cabinCount(s),s.state==='title'].join('/');
  const dirty=this.hudKey!==hudKey;
  if(dirty){
   this.hudKey=hudKey;this.hc.clearRect(0,0,640,360);
   if(s.state!=='title')LiftRenderer.prototype.drawCount(this.hc,s);
  }
  st.ui(this.hud,dirty,s.state==='attacking'?smooth((s.phaseTime-.82)/.82):0);
  return view;
 }
}
function glBlend(gl,on){if(on)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);}
export function liftRenderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:true,premultipliedAlpha:false});
 const use3D=!!gl;
 canvas.dataset.renderer=use3D?'webgl':'canvas';
 return use3D?new Lift3D(canvas,gl):new LiftRenderer(canvas);
}
