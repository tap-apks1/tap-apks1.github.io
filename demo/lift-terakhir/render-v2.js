import {BREAKER,BUCKLE,BREAK_RUSH,GRAB,rushPath,rushTravel,breakerView} from './breach.js';
import {drawBrokenDoor} from './broken-door.js';
import {drawSideRoom,hasSideRoom} from './side-room.js';
import {AMBUSH,ASSAULT,isGiant,FALL,RUSH,DEPTH,SIZE,charge} from './ambush.js';
import {rigged} from './walk-3d.js';
import {clamp,START_FLOOR,EXIT_FLOOR} from './simulation.js';
import {attackPose,landingVisitors,encounterLighting} from './atmosphere.js';
import {castVariant,ENTITY_HEIGHT} from './cast.js';
import {coldPixelFrame} from './film.js';
import {escapePose,cabinReadout} from './escape.js';
import {strideCell} from './stride-sheet.js';
import {corridorKey,corridorSpace} from './corridor-space.js';
const W=640,H=360,PORTAL=[[.211,-.01],[.668,-.01],[.646,1.01],[.235,1.01]];
const LEAVES=[[[.2,-.01],[.439,-.01],[.448,1.01],[.24,1.01]],[[.439,-.01],[.681,-.01],[.659,1.01],[.448,1.01]]];
const WINDOWS=[[[.235,-.01],[.374,-.01],[.382,.603],[.277,.606]],[[.498,-.01],[.638,-.01],[.619,.604],[.502,.605]]];
const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function path(c,points){c.moveTo(points[0][0]*W,points[0][1]*H);for(const[x,y]of points.slice(1))c.lineTo(x*W,y*H);c.closePath();}
function clipPortal(c){c.beginPath();path(c,PORTAL);c.clip();}
function bitmap(c,value,x,y,size,color,dotted=false){
 for(const ch of String(value)){
  if(ch==='／'){
   for(let row=0;row<5;row++)rect(c,color,x+(3-row*.5)*size,y+row*size,size,size);
   x+=size*5;
   continue;
  }
  const d=digits[Number(ch)];
  if(d)for(let row=0;row<5;row++)for(let col=0;col<3;col++)if(d[row*3+col]==='1')rect(c,color,x+col*size,y+row*size,size*(dotted?.7:1),size*(dotted?.7:1));
  x+=size*4;
 }
}
export function grade(canvas) {
 const c=canvas.getContext('2d');
 const pixels=c.getImageData(0,0,canvas.width,canvas.height);
 coldPixelFrame(pixels.data,canvas.width,canvas.height);
 c.putImageData(pixels,0,0);
 return canvas;
}
// Rasterize the soft, flat footprint once. Compiling a transformed radial
// gradient on first contact can stall both the fade-in and the first step.
function contactShadow(){
 const canvas=document.createElement('canvas');
 const radius=80;
 canvas.width=radius*2;canvas.height=radius/2;
 const c=canvas.getContext('2d');
 c.scale(1,.25);
 const shade=c.createRadialGradient(radius,radius,0,radius,radius,radius);
 shade.addColorStop(0,'#02050888');shade.addColorStop(1,'#02050800');
 c.fillStyle=shade;c.fillRect(0,0,radius*2,radius*2);
 return canvas;
}
function sheetId(v){
 if(v.breach)return BREAKER;
 if(isGiant(v))return AMBUSH;
 if(v.kind==='entity')return v.archetype;
 if(v.kind==='mimic')return 'mimic-'+v.anomaly+'-'+castVariant(v);
 return v.kind+'-'+castVariant(v);
}
export function drawPanel(c,s){
  const floor=s.phase==='travel'?Math.ceil(s.position):s.floor;
  bitmap(c,String(floor).padStart(2,'0'),W*.732,H*.177,3,'#c8a369',true);
  for(let row=0;row<3;row++)for(let col=0;col<2;col++){
   const label=String([[START_FLOOR,40],[30,20],[10,EXIT_FLOOR]][row][col]),x=W*(.728+col*.042-row*.002),y=H*(.386+row*.073),selected=row===2&&col===1;
   bitmap(c,label,Math.round(x-(label.length*4-1)/2),Math.round(y-2),1,selected?'#4b3019':'#242b2b');
  }
}
export class LiftRenderer{
 noMotion=matchMedia('(prefers-reduced-motion: reduce)');
 constructor(canvas){this.canvas=canvas;canvas.width=W;canvas.height=H;this.ctx=canvas.getContext('2d',{alpha:false});this.ctx.imageSmoothingEnabled=false;this.floors=new Map();this.art=new Map();this.plates=[];this.shadedPoses=new Map();this.ready=false;}
 resize(){}
 setArt(art){
  this.art=new Map(art);this.ready=true;this.floors.clear();this.shadedPoses.clear();
  this.prepared=new Map();this.preparedRoute=null;
  this.contact=contactShadow();
  for(const key of ['office','ward','service','apartment','archive','hotel','plant','exitLobby','cabin']){
   const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
   const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(art.get(key),0,0,W,H);
   this.art.set(key,grade(canvas));
  }
  const cabin=this.art.get('cabin');
  this.plates=LEAVES.map((points,i)=>{const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.beginPath();path(c,points);path(c,WINDOWS[i]);c.clip('evenodd');c.drawImage(cabin,0,0,W,H);return canvas;});
 }
 // Keep only the current and upcoming stop decoded. Start while travelling
 // so a large sprite sheet never needs to load at the first visible step.
 prepare(s){
  if(s.route===this.preparedRoute&&s.floor===this.preparedFloor)return;
  this.preparedRoute=s.route;this.preparedFloor=s.floor;
  const wanted=new Set(s.visitors.map(sheetId));
  let next=s.floor-1;
  while(next>EXIT_FLOOR&&!s.route.has(next))next--;
  if(next>EXIT_FLOOR){
   for(const v of s.route.get(next))wanted.add(sheetId(v));
  }else if(s.floor===EXIT_FLOOR||s.phase==='travel'||s.phase==='depart'){
   for(const v of s.rescued)wanted.add('escape-'+v.look);
  }
  for(const [id,item]of this.prepared){
   if(wanted.has(id))continue;
   item.bitmap?.close();this.prepared.delete(id);
  }
  for(const id of wanted){
   if(this.prepared.has(id))continue;
   const image=this.art.get('stride-'+id);
   if(!image)continue;
   const item={};this.prepared.set(id,item);
   if(!image.compressed||!globalThis.createImageBitmap){image.decode?.().catch(()=>{});continue;}
   createImageBitmap(image.compressed).then(bitmap=>{
    if(this.prepared.get(id)===item)item.bitmap=bitmap;
    else bitmap.close();
   }).catch(()=>image.decode().catch(()=>{}));
  }
 }
 corridor(floor,deep=false){
  const key=corridorKey(floor,deep),cacheKey=key+'-'+(floor%4===0)+'-'+(floor%5===0);
  if(!this.ready)return null;if(this.floors.has(cacheKey))return this.floors.get(cacheKey);
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
  c.drawImage(this.art.get(key),0,0,W,H);c.save();clipPortal(c);
  if(floor%4===0)rect(c,'#070b0d35',0,0,W,H);if(floor%5===0)rect(c,'#5b4c3115',0,0,W,H);
  c.restore();this.floors.set(cacheKey,canvas);return canvas;
 }
 drawBreaker(c,age,attack=null){
  if(age<0)return;
  const image=this.prepared.get(BREAKER)?.bitmap||this.art.get('stride-'+BREAKER);
  if(attack!==null){
   const n=Math.round(47*clamp(attack/GRAB));
   c.drawImage(image,n%12*320,8*360+Math.floor(n/12)*180,320,180,0,0,W,H);
  }else{
   const t=clamp(age/BREAK_RUSH),n=Math.round(95*t),p=rushPath(rushTravel(t));
   const x=328+310*p.x/p.z,y=134+310*1.57/p.z,w=310*.88/p.z;
   c.drawImage(this.contact,x-w*.5,y-w*.12,w,w*.24);
   c.drawImage(image,n%12*320,Math.floor(n/12)*360,320,360,124,0,320,360);
  }
 }
 drawAmbush(c,age,attackTime=null){
  if(age<-FALL)return;
  const image=this.prepared.get(AMBUSH)?.bitmap||this.art.get('stride-'+AMBUSH);
  if(attackTime!==null){
   const n=Math.round(47*clamp(attackTime/ASSAULT));
   c.drawImage(image,n%12*320,8*360+Math.floor(n/12)*180,320,180,0,0,W,H);
   return;
  }
  const n=Math.round(95*clamp((age+FALL)/(RUSH+FALL)));
  if(age>=0){
   const f=charge(age/RUSH),scale=310/(DEPTH-(DEPTH-1.57)*f);
   const x=328+(-.31+.112*f)*scale,y=134+1.57*scale,r=scale*SIZE*.32;
   c.drawImage(this.contact,x-r,y-r*.19,2*r,r*.38);
  }
  c.drawImage(image,n%12*320,Math.floor(n/12)*360,320,360,124,0,320,360);
 }
 drawPerson(c,v,x,foot,height,phase=0,shade=0,cycle=0){
  const walk=rigged(v.archetype)&&phase<8;
  const id=walk?(v.archetype==='red-woman'?'red-walk':v.archetype+'-walk'):sheetId(v);
  const sheet=walk?this.art.get(id):this.prepared.get(id)?.bitmap||this.art.get('stride-'+id);
  const cell=strideCell(sheet,v.kind,id,phase,cycle);
  // Articulated disguises have extra room for the forward shoe.
  // Keep the same body scale and floor anchor even in the padded cells.
  const span=v.kind==='mimic'?272:cell.height;
  const anchor=Math.max(1,Math.round(height));
  const h=anchor+Math.round(height*(cell.height-span)/span);
  const w=Math.max(1,Math.round(height*cell.width/span));
  const left=Math.round(x-w/2),top=Math.round(foot)-anchor;
  if(!shade){c.drawImage(sheet,cell.x,cell.y,cell.width,cell.height,left,top,w,h);return;}
  const key=id+'/'+cell.x+'/'+cell.y+'/'+shade;
  let tinted=this.shadedPoses.get(key);
  if(!tinted){
   tinted=document.createElement('canvas');tinted.width=cell.width;tinted.height=cell.height;
   const ctx=tinted.getContext('2d');ctx.drawImage(sheet,cell.x,cell.y,cell.width,cell.height,0,0,cell.width,cell.height);
   ctx.globalCompositeOperation='source-atop';ctx.fillStyle='rgba(3,6,8,'+(shade*.09)+')';ctx.fillRect(0,0,cell.width,cell.height);
   this.shadedPoses.set(key,tinted);
   if(this.shadedPoses.size>64)this.shadedPoses.delete(this.shadedPoses.keys().next().value);
  }
  c.drawImage(tinted,left,top,w,h);
 }
 landing(c,s){
  c.save();clipPortal(c);
  const traveling=s.phase==='travel',pitch=Math.round(H*1.3);
  const offset=traveling?-Math.round((s.floor-s.position)*pitch):0;
  if(traveling)rect(c,'#0b0d0e',0,0,W,H);
  this.drawFloor(c,s,s.floor,offset);
  if(traveling&&offset+pitch<H)this.drawFloor(c,s,s.floor-1,offset+pitch);
  c.restore();
 }
 drawFloor(c,s,floor,offset){
  if(offset<=-H)return;
  // Glass and steel stay on the cabin. The corridor, its lighting, shadows
  // and everyone left behind share one translation and one floor boundary.
  c.save();c.translate(0,offset);c.beginPath();c.rect(0,0,W,H);c.clip();
  const deep=s.route.has(floor),space=corridorSpace(floor,deep);
  const plate=this.corridor(floor,deep);
  c.drawImage(plate,0,0);
  if(hasSideRoom(s,floor))drawSideRoom(c,plate,s.openTime);
  if(floor===s.floor&&s.encounterStarted&&s.visitors[0]?.breach){
   const age=s.openTime-s.visitors[0].delay;
   if(age>=-BUCKLE)drawBrokenDoor(c,age);
  }
  const lighting=encounterLighting(s),shadow=c.createRadialGradient(W*space.horizonX,H*space.horizonY,3,W*space.horizonX,H*space.horizonY,W*.3);
  shadow.addColorStop(0,`rgba(2,5,8,${lighting.depth})`);shadow.addColorStop(.38,`rgba(2,5,8,${lighting.depth*.72})`);shadow.addColorStop(1,'rgba(2,5,8,0)');c.fillStyle=shadow;c.fillRect(0,0,W,H);
  if(floor===s.floor&&floor>EXIT_FLOOR)for(const {visitor:v,pose} of landingVisitors(s.visitors,s.openTime,s.encounterStarted,space)){
   if(v.breach){this.drawBreaker(c,s.openTime-v.delay);continue;}
   if(isGiant(v)){this.drawAmbush(c,s.openTime-v.delay);continue;}
   c.save();c.globalAlpha=pose.reveal;
   if(v.sideRoom){c.beginPath();c.rect(236,0,W-236,H);c.clip();}
   const scale=v.kind==='entity'?(ENTITY_HEIGHT[v.archetype]||1):1,height=H*pose.height*scale,foot=H*(pose.foot-pose.bob),x=W*pose.x;
   const radius=H*pose.height*.13;
   c.drawImage(this.contact,x-radius,H*pose.foot-radius*.25,2*radius,radius*.5);
   this.drawPerson(c,v,x,foot,height,pose.phase,pose.shade,pose.cycle);
   c.restore();
  }
  if(lighting.hall)rect(c,`rgba(2,5,8,${lighting.hall})`,0,0,W,H);c.restore();
 }
 drawEscapees(c,s){
  c.save();clipPortal(c);
  for(const item of s.escapees.map((v,i)=>({v,pose:escapePose(v,i,s.phaseTime)})).filter(item=>item.pose.visible).sort((a,b)=>a.pose.height-b.pose.height)){
   const {v,pose}=item,height=H*pose.height,foot=H*(pose.foot-pose.bob),x=W*pose.x;c.globalAlpha=pose.alpha;
   c.fillStyle='#070c144d';c.beginPath();c.ellipse(x,foot,height*.12,height*.025,0,0,Math.PI*2);c.fill();
   this.drawPerson(c,{...v,kind:'escape'},x,foot,height,pose.phase,0);
  }c.restore();
 }
 drawCount(c,s){
  const x=27,y=H-33;c.save();c.fillStyle='#070c15b3';c.fillRect(x-3,y-3,19,25);c.fillStyle='#d1d8db';
  c.fillRect(x+4,y,5,5);c.fillRect(x+2,y+7,9,6);c.fillRect(x,y+8,2,7);c.fillRect(x+11,y+8,2,7);c.fillRect(x+3,y+13,3,7);c.fillRect(x+8,y+13,3,7);
  bitmap(c,cabinReadout(s),x+20,y+3,3,'#d1d8db');c.restore();
 }
 draw(s){
  const c=this.ctx;if(!this.ready){rect(c,'#151513',0,0,W,H);return;}
  this.prepare(s);
  const view=breakerView(s,this.noMotion.matches);
  const dip=Math.round(view.y);
  if(view.scale>1){
   c.save();
   c.setTransform(view.scale,0,0,view.scale,view.x+(1-view.scale)*W/2,view.y+(1-view.scale)*H/2);
  }else if(dip){c.save();c.translate(0,dip);}
  c.drawImage(this.art.get('office'),0,0,W,H);this.landing(c,s);if(s.phase==='exit')this.drawEscapees(c,s);
  const impact=s.impact>0&&!(s.visitors[0]?.breach&&this.noMotion.matches)?Math.sin((.18-s.impact)*74)*1.4*s.impact/.18:0;
  c.save();clipPortal(c);for(let i=0;i<2;i++)c.drawImage(this.plates[i],Math.round((i===0?-1:1)*s.door*W*.255+impact),0);c.restore();
  // The glass moves with the steel leaves. Small dull reflections preserve
  // the hallway and faces behind it without a translucent UI overlay.
  c.save();clipPortal(c);for(let i=0;i<2;i++){
   c.save();c.translate(Math.round((i===0?-1:1)*s.door*W*.255+impact),0);c.beginPath();path(c,WINDOWS[i]);c.clip();
   rect(c,'rgba(123,142,140,.035)',0,0,W,H);
   c.strokeStyle='rgba(182,188,177,.08)';c.lineWidth=1;c.beginPath();const x=W*(i?.614:.265);c.moveTo(x,H*.05);c.lineTo(x+4,H*.55);c.stroke();
   c.restore();
  }c.restore();
  c.save();c.beginPath();c.rect(0,0,W,H);path(c,PORTAL);c.clip('evenodd');c.drawImage(this.art.get('office'),0,0,W,H);c.restore();
  const lighting=encounterLighting(s);if(lighting.cabin){c.save();c.beginPath();c.rect(0,0,W,H);path(c,PORTAL);c.clip('evenodd');rect(c,`rgba(3,5,7,${lighting.cabin})`,0,0,W,H);c.restore();}
  drawPanel(c,s);
  if(s.state==='attacking'){
   const space=corridorSpace(s.floor,s.route.has(s.floor)),pose=attackPose(s.attack,s.openTime,s.phaseTime,space);
   if(s.attack.breach)this.drawBreaker(c,BREAK_RUSH,s.phaseTime);
   else if(isGiant(s.attack))this.drawAmbush(c,RUSH,s.phaseTime);
   else this.drawPerson(c,s.attack,W*pose.x,H*pose.foot,H*pose.height,pose.phase,0,pose.cycle);
   rect(c,`rgba(4,5,6,${clamp((s.phaseTime-.82)/.85)})`,0,0,W,H);
  }
  if(view.scale>1)c.restore();
  else if(dip){
   c.restore();
   // Extend the outer scanline across the exposed edge before drawing the HUD.
   const top=dip>0;
   c.drawImage(this.canvas,0,top?dip:H+dip-1,W,1,0,top?0:H+dip,W,Math.abs(dip));
  }
  if(s.state!=='title')this.drawCount(c,s);
  return view;
 }
}
