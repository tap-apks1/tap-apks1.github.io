import {uniformPattern,uniformFit} from './uniform-suits.js';
import {disguiseFeature} from './disguise-shapes.js';
import {costumes} from './materials.js';
import {clamp,rigged} from './walk-3d.js';
import {strideCell} from './stride-sheet.js';

// The camera sees the front of an approaching costume and the reverse of
// a departing one. Construct a closed volume from that view, with a rounded
// cross section at every contour (including the gaps between fingers).
export function drawing(w,h){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 return canvas.getContext('2d',{willReadFrequently:true});
}

function radii(ctx,w,h,samples){
 const mask=ctx.getImageData(0,0,w,h).data;
 const d=new Float32Array(w*h);
 for(let i=0;i<d.length;i++)if(mask[4*i+3]>28)d[i]=100;
 for(let y=1;y<h-1;y++)for(let i=y*w+1;i<(y+1)*w-1;i++){
  if(d[i])d[i]=Math.min(d[i-1]+1,d[i-w]+1,d[i-w-1]+1.414,d[i-w+1]+1.414);
 }
 for(let y=h-2;y>0;y--)for(let i=(y+1)*w-2;i>y*w;i--){
  if(d[i])d[i]=Math.min(d[i],d[i+1]+1,d[i+w]+1,d[i+w-1]+1.414,d[i+w+1]+1.414);
 }
 // Smooth the medial ridge without losing the fingers and walking stick.
 const r=new Float32Array(w*h);
 for(let i=w;i<d.length-w;i++)if(d[i]){
  const f=(4*d[i]+d[i-1]+d[i+1]+d[i-w]+d[i+w])/(8*samples);
  r[i]=.096*Math.sqrt(1-Math.exp(-f*17));
 }
 return r;
}

export function shell(ctx,w,h,box,fit,skin,storage){
 const {left,top,width,height,scale}=box;
 const u=width/(w-2),v=height/(h-2);
 ctx.clearRect(0,0,w,h);
 ctx.drawImage(skin,left,top,width,height,1,1,w-2,h-2);
 const depth=radii(ctx,w,h,scale/v);
 const vertices=storage?.vertices||new Float32Array(w*h*24);
 const indices=storage?.indices||new Uint16Array((w-1)*(h-1)*12);
 let count=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=j*w+i,r=depth[k];
  const tx=(i-.5)*u,ty=(j-.5)*v;
  const x=(tx-box.cx)/scale,t=(ty-box.head)/scale;
  const dx=(depth[k-1]-depth[k+1])*scale/(2*u)||0;
  const dy=(depth[k+w]-depth[k-w])*scale/(2*v)||0;
  const nz=1/Math.sqrt(1+dx*dx+dy*dy);
  const zone=fit?.(x,t,r);
  const center=zone?.z||0;
  const light=.874+.16*nz;
  for(let side=0;side<2;side++){
   const offset=(2*k+side)*12;
   vertices[offset]=x;vertices[offset+1]=1-t;
   vertices[offset+2]=center+(side?r:-r);
   vertices[offset+3]=(left+clamp(tx,.51,width-.51))/skin.width;
   vertices[offset+4]=(top+clamp(ty,.51,height-.51))/skin.height;
   vertices[offset+5]=side?.49:light;
   vertices[offset+6]=zone?.a||0;vertices[offset+7]=zone?.b||0;
   vertices[offset+8]=zone?.blend||0;
   vertices[offset+9]=dx*nz;
   vertices[offset+10]=side?-nz:nz;
   vertices[offset+11]=zone?.cloth||0;
  }
  if(!j||!i||!(r||depth[k-1]||depth[k-w]||depth[k-w-1]))continue;
  const a=2*k,b=a-2,c=a-2*w,d=c-2;
  // Both sides share the same rim where the distance goes to zero.
  indices[count++]=a;indices[count++]=b;indices[count++]=c;
  indices[count++]=b;indices[count++]=d;indices[count++]=c;
  indices[count++]=a+1;indices[count++]=c+1;indices[count++]=b+1;
  indices[count++]=b+1;indices[count++]=c+1;indices[count++]=d+1;
 }
 return {vertices,indices:indices.subarray(0,count),skin};
}

// Hem, cuff and accessories are specific to the front and back costume.
// The hand, handle and bag always occupy a single continuous piece of skin.
const cut=[
 [.535,.59,.57,.091,.775], [.86,.59], [.488,.48], [.697,.61,.68,.134,1],
 [.843,.62,.80,.122,.80], [.63,.614], [.523,.614], [.52,.646], [.511,.64], [.518,.645],
 [.582,.632,.606,.116,.827], [.88,.61], [.54,.498], [.706,.64,.65,.153,1],
 [.874,.628,.845,.143,.863], [.721,.67], [.549,.682], [.615,.67], [.535,.682], [.544,.673]
];

function tailor(index,id,disguise=false){
 const creature=rigged(id),pale=id==='anomaly',zombie=id==='zombie';
 const rear=!creature&&index>=10,look=creature?-1:index%10,skirt=id==='red-woman'||look===1||look===4;
 const [hem,sleeve,carry,edge,end]=zombie?[.548,.662]:pale?[.485,.773]:creature?[.848,.625]:disguise?(look===1?[.849,.654]:[.56,.661,.59,.104,.86]):cut[index];
 const side=(look===4?1:-1)*(rear?-1:1);
 const inseam=look===2?.09:look===0?.096:rear?.121:.108;
 const cuff=disguise?(look===1?0:31):pale?17:zombie?26:creature?0:[24,0,0,0,0,0,25,25,26,25,26,0,0,0,0,0,31,27,29,27][index];
 const fit=(x,t,r)=>{
  if(pale&&t>.155&&t<sleeve+.015){
   const gate=.068;
   const arm=clamp((Math.abs(x)-gate+.01)/.034)*clamp((t-.155)/.096);
   const j=x<0?9:12;
   if(arm>0){
    const blend=t>.45&&pale?1:arm;
    if(blend>=.98&&t>.3)return t<.49?{a:j,b:j+1,blend:clamp((t-.337)/.102)}:
      {a:j+1,b:j+2,blend:clamp((t-.529)/.075)};
    return {a:t>.47?0:1,b:t>.398?j+1:j,blend:arm};
   }
  }
  const hand=carry&&x*side>0;
  const guide=hand&&t>=carry?edge:inseam;
  const arm=clamp((Math.abs(x)-guide+.016)/.042)*clamp((t-.17)/.083);
  const j=9+(x>0?3:0);
  const coat=hem>.57&&t>.48&&t<hem+.02;
  const cloth=coat?clamp((t-.48)/.18)*(hand&&t>carry?0:1-arm*clamp((sleeve-t)*40)):0;
  // The courier's forearms hold one box. Keep the left and right edges
  // together, even during the run out of the elevator.
  if(!zombie&&look!==2&&t>.18&&t<(hand?end:sleeve)+.012&&arm>0){
   const joint=hand&&t>.512?j+2:t>.366?j+1:j;
   const grip=clamp((t-.458)*12);
   const carried=hand&&t>carry;
   const swing=carried?.72:arm*(.68-.14*grip);
   return {a:t>.478?0:1,b:joint,blend:swing,cloth,z:arm*.012};
  }
  if(t<.238)return {a:2,b:1,blend:clamp((t-.127)/.074),z:-.008*clamp(r/.04)};
  return {a:1,b:0,blend:clamp((t-.349)/.139),cloth};
 };
 return {fit,hem,skirt,rear,side,sleeve,carry,edge,end,cuff,pale,zombie};
}

// Paired, solid trouser legs. Sample a continuous inset interval of fabric
// per row, so that a painted gap or a cane cannot become a hole in a knee.
function legs(body,box,pattern,rgba){
 const {scale,cx,head}=box;
 const {hem,skirt,rear,pale,zombie}=pattern;
 const sides=16,rings=46;
 const values=new Float32Array(body.vertices.length+2*(rings+1)*sides*12);
 values.set(body.vertices);
 let cursor=body.vertices.length;
 const indices=Array.from(body.indices);
 for(let side=0;side<2;side++){
  const base=cursor/12,sign=side?1:-1,j=3+side*3;
  let previous;
  for(let k=0;k<=rings;k++){
   const start=pale?.407:skirt?hem-.105:Math.max(.462,hem-.134);
   const t=start+(1-start)*k/rings;
   const y=Math.floor(head+Math.min(.993,t)*scale);
   const spans=[];
   const underBag=pattern.passenger&&pattern.carry&&sign===pattern.side&&t>=pattern.carry&&t<pattern.end;
   const limit=pale?.067:zombie?.096:skirt?.084:underBag?Math.min(.121,pattern.edge):.121;
   let l=-1;
   for(let m=0;m<=Math.ceil(limit*scale);m++){
    const on=rgba[4*(256*y+cx+sign*m)+3]>=128;
    if(l<0&&on)l=m;
    if(l>=0&&(!on||m===Math.ceil(limit*scale))){spans.push([l,m-1]);l=-1;}
   }
   const range=spans.find(([a,b])=>b-a>4)||previous;
   const [inner,outer]=range||[2,12];previous=range;
   const u0=cx+sign*(inner+outer)*.5;
   const half=Math.max(1,(outer-inner)*.5-.8);
   const shoe=clamp((t-.936)/.036);
   const width=pale?(.019+.016*clamp((.716-t)/.204)+.006*Math.sin(Math.PI*clamp((t-.72)/.19))+.013*shoe):skirt?.023+shoe*.009:clamp((half+1)/scale,.032,.048);
   const end=k===0?.23:k===rings?.82:pale?.67+.33*clamp(k/3):1;
   const x=sign*(pale?.033:skirt?.036:.045);
   const depth=width*1.18+.034*shoe;
   const z=(rear?1:-1)*.028*shoe;
   const pair=t<.61?[0,j,clamp((t-.475)/.095)]:t<.875?[j,j+1,clamp((t-.687)/.082)]:[j+1,j+2,clamp((t-.921)/.043)];
   for(let i=0;i<sides;i++){
    const phi=i*2*Math.PI/sides,s=Math.sin(phi),c=Math.cos(phi);
    values.set([x+s*width*end,1-t,z-c*depth*end,(256+u0+.5+s*half)/body.skin.width,(y+.5)/320,
      .71+.31*c,...pair,s,c,0],cursor);
    cursor+=12;
    if(!k)continue;
    const a=base+(k-1)*sides+i,b=base+(k-1)*sides+(i+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
   }
  }
  for(const cap of [base,base+rings*sides])for(let i=1;i<sides-1;i++)indices.push(cap,cap+i,cap+i+1);
 }
 return {...body,vertices:values,indices:new Uint16Array(indices)};
}

// Join the two sides just inside the alpha cut. At a grazing angle the
// transparent outer pixels otherwise open a slit along a bent skirt or
// separate the two visible edges of a walking stick.
function closePassengerSeams(upper,pixels,w,h,below){
 const v=upper.vertices,points=[],indices=[];
 const base=v.length/12;
 let previous=[];
 for(let row=1;row<h-1;row++){
  if(v[24*row*w+1]>below)continue;
  const edges=[];
  let start=-1;
  for(let col=1;col<w;col++){
   const k=24*(row*w+col);
   const x=Math.floor(v[k+3]*upper.skin.width),y=Math.floor(v[k+4]*upper.skin.height);
   const inside=col<w-1&&pixels[4*(y*256+x)+3]>160;
   if(inside&&start<0)start=col;
   if(inside||start<0)continue;
   for(const [side,u] of [start,col-1].entries()){
    const src=24*(row*w+u);
    const id=base+points.length/12;
    // Carry a strip of the actual material around the side.
    const inset=(side?-1:1)*Math.min(5,Math.floor((col-start)*.4))*24;
    for(let face=0;face<2;face++){
     const p=src+face*12;
     points.push(v[p],v[p+1],v[p+2],v[src+3+face*inset],v[src+4],face?.54:.77,
      v[p+6],v[p+7],v[p+8],side?1:-1,v[p+10],v[p+11]);
    }
    const last=previous.find(e=>e.side===side&&Math.abs(e.u-u)<=2);
    if(last)indices.push(last.id,id,id+1,last.id,id+1,last.id+1);
    edges.push({id,u,side});
   }
   start=-1;
  }
  previous=edges;
 }
 const verts=new Float32Array(v.length+points.length);
 verts.set(v);verts.set(points,v.length);
 const joined=new Uint16Array(upper.indices.length+indices.length);
 joined.set(upper.indices);joined.set(indices,upper.indices.length);
 upper.vertices=verts;upper.indices=joined;
}

// A passenger turning out of a room exposes the far surface of the
// head. Register the matching escape painting to the front silhouette.
// The right-hand tile is already used below the hips for leg samples.
// Its upper area can hold the rear of the head and coat without adding
// another texture or changing any of the original coverage.
function dressPassengerBack(ctx,atlas,look,box,front,upper){
 const n=costumes.indexOf('escape-'+look);
 const back=drawing(256,320);
 back.drawImage(atlas,n%8*256,Math.floor(n/8)*320,256,320,0,0,256,320);
 const source=back.getImageData(0,0,256,320).data;
 const {head,scale}=box;
 const rows=[];
 let top=320,bottom=0;
 for(let y=0;y<320;y++){
  let l=256,r=-1;
  for(let x=0;x<256;x++)if(source[4*(256*y+x)+3]>120){l=Math.min(l,x);r=x;}
  if(r<l)continue;
  rows[y]=[l,r];top=Math.min(top,y);bottom=y;
 }
 // Reverse the horizontal axis: the bag stays on the same arm.
 const h=Math.ceil(head+.43*scale);
 const patch=ctx.getImageData(256,0,256,h);
 for(let y=head;y<h;y++){
  const v=top+Math.floor((y-head)*(bottom+1-top)/scale);
  if(!rows[v])continue;
  const [a,b]=rows[v];
  let l=0,r=255;
  const start=256*y;
  while(l<r&&front[4*(start+l)+3]<90)l++;
  while(r>l&&front[4*(start+r)+3]<90)r--;
  for(let x=l;x<=r;x++){
   const u=b-Math.round((b-a)*(x-l)/Math.max(1,r-l));
   const i=4*(start+x),j=4*(256*v+u);
   if(source[j+3]<84)continue;
   patch.data[i]=source[j];patch.data[i+1]=source[j+1];patch.data[i+2]=source[j+2];
  }
 }
 ctx.putImageData(patch,256,0);
 // shell() interleaves front and back vertices in each pair.
 const vertices=upper.vertices;
 for(let i=12;i<vertices.length;i+=24)vertices[i+3]+=256/ctx.canvas.width;
}

export function wardrobeSource(image,palm,uniforms){
 const grid=drawing(100,128);
 return name=>{
  const n=costumes.indexOf(name),disguise=name.startsWith('mimic-');
  const uniform=uniformPattern(name);
  const look=disguise?(n-20)%6<3?0:1:n;
  if(n<0&&!uniform)throw Error('Unknown costume '+name);
  const ctx=drawing(name==='zombie'?768:512,320);
  if(uniform)ctx.drawImage(uniforms,uniform.column*256,uniform.phase*320,256,320,0,0,256,320);
  else ctx.drawImage(image,n%8*256,Math.floor(n/8)*320,256,320,0,0,256,320);
  // Register every full-body stage to the same jacket waist and bind
  // stance. Never let the painted leading knee dictate the support foot.
  if(disguise&&!uniform){
   const source=look?24:21;
   ctx.save();
   const fade=ctx.createLinearGradient(0,109,0,146);
   fade.addColorStop(0,'#fff0');fade.addColorStop(1,'#fff');
   ctx.globalCompositeOperation='destination-out';ctx.fillStyle=fade;ctx.fillRect(0,109,256,211);
   ctx.globalCompositeOperation='destination-over';
   ctx.drawImage(image,source%8*256,Math.floor(source/8)*320+109,256,211,0,109,256,211);
   ctx.restore();
  }
  const pixels=ctx.getImageData(0,0,256,320),data=pixels.data;
  let head=320,toe=0;
  for(let k=3;k<data.length;k+=4)if(data[k]>120){
   const y=k>>10;head=Math.min(head,y);toe=Math.max(toe,y);
  }
  if(uniform){head=9;toe=308;}
  else if(disguise){head=13;toe=309;}
  const scale=toe+1-head;
  const box={left:0,top:0,width:256,height:320,scale,cx:128,head};
  if(name==='long-arms')return knuckleSuit(ctx.canvas,palm,grid,box);
  if(!disguise&&n>=20&&!rigged(name))return shell(grid,100,128,box,null,ctx.canvas);
  const pattern=uniform?{...uniform,fit:(x,t)=>uniformFit(uniform,x,t,clamp)}:tailor(look,name,disguise);
  if(disguise&&!uniform){
   const fit=pattern.fit,type=name.split('-')[1];
   pattern.fit=(x,t,r)=>{
    const y=t*scale+head,d=Math.abs(x)*scale;
    if(type==='neck'&&y<79){
     const collar=clamp((y-59)/18)+clamp((d-15)/10)*clamp((y-48)/15);
     return {a:2,b:1,blend:clamp(collar)};
    }
    if(type==='mouth'&&y<71&&d<16){
     const jaw=clamp((y-55)/7)*clamp((71-y)/6)*clamp((16-d)/6);
     if(jaw>0)return {a:2,b:15,blend:jaw};
    }
    if(type==='brain'&&y<40){
     return {a:2,b:x<0?15:16,blend:clamp((40-y)/14)};
    }
    return fit(x,t,r);
   };
  }
  pattern.passenger=name.startsWith('human-');
  const {hem,sleeve,carry,edge,side,end,cuff}=pattern;
  ctx.putImageData(pixels,256,0);
  // Keep the hanging cuffs independent of the jacket and trousers.
  // The outside and inside seams overlap only up at the shoulder.
  const sleeves=new Path2D('M91 82 L102 80 L107 104 L102 149 L101 166 L110 198 L105 204 H77 V82 Z M162 78 L152 81 L150 109 L153 157 L156 168 L149 196 L149 205 L175 206 V78 Z');
  if(pattern.zombie){
   ctx.save();ctx.translate(512,0);ctx.clip(sleeves);
   ctx.drawImage(ctx.canvas,256,0,256,320,0,0,256,320);ctx.restore();
  }
  for(let y=head;y<=toe;y++){
   const t=(y-head)/scale;
   if(t<(pattern.pale?.411:hem))continue;
   for(let col=0;col<256;col++){
    const x=(col-128)/scale;
    if(carry&&t<end&&x*side>(t>=carry?edge:cuff/scale))continue;
    const edgeX=pattern.pale?(t<.586?23:t<.635?20:17):cuff;
    if(!pattern.zombie&&t<sleeve&&Math.abs(col-128)>=edgeX)continue;
    if(pattern.pale&&t<hem-15*x*x)continue;
    data[(256*y+col)*4+3]=0;
   }
  }
  ctx.putImageData(pixels,0,0);
  // The barely translucent outline below a shoe belongs to the leg only.
  ctx.clearRect(0,toe+1,256,319-toe);
  if(pattern.zombie){
   ctx.save();ctx.clip(new Path2D('M70 92 L103 96 L101 143 L102 165 L111 177 H68 Z M180 92 L154 94 L155 163 L148 177 H180 Z'));
   ctx.clearRect(0,0,256,320);ctx.restore();
  }
  const upper=shell(grid,100,128,box,pattern.fit,ctx.canvas);
  upper.continuous=disguise;
  if(disguise&&name.endsWith('-0')){
   const [,type,variant]=name.split('-');
   // Material samples for the moving surfaces. Only the neutral body is
   // ever worn. The other painting supplies skin, bone and fabric colours.
   const detail=drawing(512,320);
   if(uniform)detail.drawImage(uniforms,uniform.column*256,640,256,320,0,0,256,320);
   else detail.drawImage(image,(n+2)%8*256,Math.floor((n+2)/8)*320,256,320,0,0,256,320);
   detail.drawImage(uniforms,256,640,256,320,256,0,256,320);
   upper.feature=disguiseFeature(type,Number(variant),box,detail.canvas);
  }
  if(pattern.passenger){
   dressPassengerBack(ctx,image,n,box,data,upper);
   if(pattern.skirt||look===3)closePassengerSeams(upper,data,grid.canvas.width,grid.canvas.height,1-sleeve+.015);
  }
  if(disguise&&pattern.skirt){
   // Lift the draping hem just above the back ankle on the downswing.
   for(let i=0;i<upper.vertices.length;i+=12){
    const t=upper.vertices[i+1];
    upper.vertices[i+1]+=.047*clamp((.47-t)/.32);
   }
  }
  const body=legs(upper,box,pattern,
                  ctx.getImageData(256,0,256,320).data);
  if(pattern.zombie){
   const fit=(x,t)=>{
    const j=x<0?9:12;
    if(t<.29)return {a:1,b:j,blend:clamp((t-.194)/.082)};
    if(t<.49)return {a:j,b:j+1,blend:clamp((t-.347)/.106)};
    return {a:j+1,b:j+2,blend:clamp((t-.51)/.068)};
   };
   const arms=shell(grid,56,72,{...box,left:582,top:72,cx:58,head:head-72,width:110,height:138},fit,ctx.canvas);
   const start=body.vertices.length/12;
   body.vertices=new Float32Array([...body.vertices,...arms.vertices]);
   body.indices=new Uint16Array([...body.indices,...arms.indices.map(i=>i+start)]);
  }
  return body;
 };
}

// Unlike a humanoid, an inverted or crawling body can put either pair of
// hands on the floor, cross its legs or open its wings. Each sampled pose
// supplies its own volume, topology and UVs. Reuse the buffers for the next
// pose, and keep the current one for reflections and blocked travellers.
export function poseSource(){
 const w=86,h=88;
 const grid=drawing(w,h),texture=drawing(320,320);
 const storage={vertices:new Float32Array(w*h*24),indices:new Uint16Array(w*h*12)};
 return (sheet,actor,frame)=>{
  const {kind,id,phase,cycle}=actor.pose;
  const cell=frame||strideCell(sheet,kind,id,phase,cycle);
  const {x,y,width,height}=cell;
  texture.clearRect(0,0,320,320);
  texture.drawImage(sheet,x,y,width,height,0,0,width,height);
  const scale=height-(kind==='mimic'?6:id==='crawler'?32:kind==='runner'?3:5);
  const box={left:0,top:0,width,height,scale,cx:width/2,head:height-scale-2};
  const low=id==='crawler'||id==='back-bent'||id==='long-arms';
  const reach=clamp((phase-8)*.25);
  const fit=low||reach?(x,t,r)=>{
   const outer=clamp((Math.abs(x)-.072)*5);
   const hand=outer*clamp((t-.17)*3.2);
   const fore=low?clamp((t-.26)*1.7)*(.115*outer-.05*(1-outer)):0;
   return {z:-(fore+.121*reach*hand)*clamp(r/.03)};
  }:null;
  return shell(grid,w,h,box,fit,texture.canvas,storage);
 };
}
// The bent figure needs a different bind pose. Its original drawing hides
// one shin behind the other and one hand is raised. Trace the unobscured
// limbs once, mirror their meshes and give each its own elbow, wrist,
// knee and ankle. The tattered shoulder overlaps the jacket at every angle.
function knuckleSuit(source,palm,grid,box){
 const skin=drawing(768,320);
 function panel(left,outline){
  skin.save();skin.translate(left,0);
  skin.clip(new Path2D(outline));
  skin.drawImage(source,0,0,256,320,0,0,256,320);
  skin.restore();
 }
 panel(0,'M76 38 H174 L189 83 L182 112 L169 114 L183 178 L164 166 Q159 154 145 150 L131 168 L117 150 L89 157 L76 111 Z');
 panel(256,'M77 67 L97 80 L102 107 L84 141 L75 171 L81 234 L85 284 L84 302 L18 303 L20 94 Z');
 panel(512,'M86 142 Q104 119 120 139 L128 172 L125 209 L123 236 L128 261 L128 281 L94 283 L94 271 L85 244 L81 181 Z');
 if(palm){
  skin.save();skin.translate(256,0);
  skin.clearRect(24,248,64,60);
  skin.clip(new Path2D('M32 240 L82 240 L98 277 L104 297 H26 Z'));
  skin.drawImage(palm,25,215,76,57,31,240,76,57);
  skin.restore();
 }
 const ramp=(v,a,b)=>clamp((v-a)/(b-a));
 const torso=(x,t)=>({a:2,b:1,blend:Math.max(ramp(t,.228,.334),ramp(Math.abs(x),.078,.14))});
 const arm=(x,t)=>t<.37?{a:1,b:9,blend:ramp(t,.146,.315)}:
  t<.68?{a:9,b:10,blend:ramp(t,.387,.565)}:{a:10,b:11,blend:ramp(t,.759,.871)};
 const shin=(x,t)=>t<.705?{a:3,b:4,blend:ramp(t,.41,.57)}:{a:4,b:5,blend:ramp(t,.778,.919)};
 const values=[],indices=[];
 function part(left,top,width,height,w,h,fit,paired){
  const rect={...box,left:left+256*(fit===torso?0:fit===arm?1:2),top,width,height,
   cx:box.cx-left,head:box.head-top};
  const data=shell(grid,w,h,rect,fit,skin.canvas);
  for(let side=0;side<(paired?2:1);side++){
   const start=values.length/12;
   for(let i=0;i<data.vertices.length;i+=12){
    const row=data.vertices.subarray(i,i+12);
    if(side){
     row[0]*=-1;row[9]*=-1;
     if(row[6]>=3)row[6]+=3;
     if(row[7]>=3)row[7]+=3;
    }
    values.push(...row);
   }
   for(const k of data.indices)indices.push(start+k);
  }
 }
 part(68,35,136,165,61,74,torso,false);
 part(19,60,90,245,42,111,arm,true);
 part(76,117,58,171,30,83,shin,true);
 return {vertices:new Float32Array(values),indices:new Uint16Array(indices),skin:skin.canvas};
}
