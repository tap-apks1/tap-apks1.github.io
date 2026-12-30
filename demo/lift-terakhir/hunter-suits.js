import {drawing,shell} from './body-3d.js';
import {costumes} from './materials.js';
import {clamp} from './walk-3d.js';

// Coordinates are local to each 256 x 320 wardrobe tile. Where the
// original portrait hides a leg, trace the exposed boot and calf once.
// The two instances have separate, closed volumes and joint weights.
const cut={
 'runner-0':{
  body:'M93 40H163V93L148 113L156 158L138 145L130 148L118 155L101 154L107 113L95 98Z',
  arms:'M99 82L111 89L108 114L94 146L90 174L105 193L104 213H75V92Z M155 80L145 94L153 124L161 153L166 179L155 191L155 216H180V93Z',
  leg:'M130 143L148 148L151 161L143 197L142 243L139 251L144 273H120L123 237L124 200Z',
  seam:[[143,139],[192,136],[239,132],[272,131]]
 },
 'mirror-face':{
  body:'M94 20H160V88L152 123L157 178L142 175L128 140L114 175L99 177L104 119L94 90Z',
  arms:'M93 76L100 84L101 144L103 201H70V74Z M162 74L154 93L154 200H178V77Z',
  leg:'M131 137L154 146L157 277L164 295H128L129 243Z',
  seam:[[137,142],[204,142],[262,141],[295,142]]
 },
 'sack-head':{
  body:'M90 20H161L163 93L155 119L178 238L154 230L140 208L133 225L127 157L115 211L108 197L83 238L70 200L99 116L86 96Z',
  arms:'M93 73L99 100L98 117L73 149H42V78Z M159 75L152 112L140 135L178 167L190 115Z',
  leg:'M99 148L122 150L127 297H89L97 242L101 205Z',
  seam:[[148,112],[204,111],[260,109],[295,108]],left:true,cloth:.46
 },
 'moth-host':{
  body:'M91 36H163V77L153 93L157 148L141 191L122 191L106 224L101 156L110 112L100 78Z',
  arms:'M107 79L114 96L108 163L117 185L113 205L105 214L98 206L99 183L96 144L102 101Z M148 79L145 97L160 165L156 185L154 212L165 205L171 184L166 145L158 96Z',
  leg:'M131 141L150 141L154 161L148 200L149 254L160 296H123L126 243L123 201Z',
  seam:[[141,141],[196,136],[248,137],[296,138]],cloth:.45,
  wing:'M119 69L111 93L113 168L104 208L95 230L96 247L40 239L40 66Z'
 },
 'split-face':{
  body:'M93 25H164L160 107L152 129L167 179L160 265L142 244L140 216L115 251L86 250L97 143L102 119L90 99Z',
  arms:'M95 91L107 94L105 133L94 166L103 205H77V104Z M157 91L152 104L155 134L164 164L160 205H180V104Z',
  leg:'M132 153L153 155L154 215L145 263L151 295H117L128 258L127 216Z',
  seam:[[153,143],[216,140],[269,134],[295,134]],cloth:.59
 },
 'many-eyes':{
  body:'M87 25H168L156 116L150 144L154 169L147 184L174 209L176 276L150 237L120 262L105 243L82 268L73 208L100 181L108 169L99 143L90 105Z',
  arms:'M88 84L103 102L104 146L115 177L92 205L70 197L60 141Z M165 84L154 102L153 146L142 177L166 205L181 197L194 141Z',
  leg:'M129 192L155 190L168 295H127Z',
  seam:[[190,141],[250,144],[295,146]],cloth:.52
 }
};

const ramp=(n,a,b)=>clamp((n-a)/(b-a));
function axis(seam,y){
 for(let i=1;i<seam.length;i++){
  const [a,p]=seam[i-1],[b,q]=seam[i];
  if(y<=b)return p+(q-p)*ramp(y,a,b);
 }
 return seam.at(-1)[1];
}

export function hunterSuit(id,image){
 const opt=cut[id],n=costumes.indexOf(id==='runner-0'?'runner':id);
 const sx=n%8*256,sy=Math.floor(n/8)*320;
 const skin=drawing(1024,320),grid=drawing(112,175),pieces=[];
 const run=id==='runner-0',split=id==='split-face',hood=id==='many-eyes',moth=id==='moth-host';
 const head=run?49:moth?37:split?31:27;
 const scale=(run?272:295)-head;
 function part(slot,path,bounds,fit,adjust){
  const offset=256*slot;
  skin.save();skin.translate(offset,0);skin.clip(new Path2D(path));
  if(slot===3&&moth){
   const tile=costumes.length,wx=tile%8*256,wy=Math.floor(tile/8)*320;
   skin.drawImage(image,wx,wy,256,320,0,0,256,320);
   skin.clip(new Path2D('M104 93L122 75V168L93 216L66 196L66 164L81 127Z'));
   skin.drawImage(image,wx+55,wy+128,12,52,64,72,60,145);
  }else skin.drawImage(image,sx,sy,256,320,0,0,256,320);
  skin.restore();
  const [x,y,width,height,w,h]=bounds;
  const box={left:offset+x,top:y,width,height,cx:128-x,head:head-y,scale};
  const mesh=shell(grid,w,h,box,fit,skin.canvas);
  if(adjust)for(let i=0;i<mesh.vertices.length;i+=12)adjust(mesh.vertices.subarray(i,i+12));
  pieces.push(mesh);
  return mesh;
 }
 part(0,opt.body,[62,16,128,261,68,132],(x,t)=>{
  if(t<.321){
   const collar=Math.max(ramp(t,run?.149:.165,run?.23:.292),ramp(Math.abs(x),.071,.128));
   if(split&&t<.25&&Math.abs(x)<.077)return {a:2,b:1,blend:collar,z:.003};
   return {a:2,b:1,blend:collar,z:-.025*(1-collar)};
  }
  const cloth=opt.cloth?ramp(t,opt.cloth,opt.cloth+.24):0;
  return {a:1,b:0,blend:ramp(t,.33,.482),cloth,z:-(.054*cloth+.025*ramp(t,.36,.5))};
 });
 if(split){
  // Open two lip surfaces over a recessed throat. No face pixels bridge
  // the parting edges. The roots of both jaws meet under the hair.
  part(3,'M104 27H155V81L132 99L107 81Z',[101,25,56,78,58,76],
   (x,t)=>{
    const edge=ramp(.087-Math.abs(x),0,.042)*ramp(.248-t,0,.086);
    return {a:2,b:x<.007?11:14,blend:edge,z:-.058};
   },v=>{
    const px=v[0]*scale+128,py=(1-v[1])*scale+head;
    if(Math.abs(px-130)<1.1&&py>36&&py<95){
     v[3]=(768+130)/1024;v[4]=62/320;
     v[5]*=.24;
    }
   });
 }
 part(1,opt.arms,[39,67,160,156,88,82],(x,t)=>{
  const j=x<0?9:12;
  const shoulder=ramp(t,hood?.231:.192,hood?.347:.306);
  const elbow=ramp(t,.309,.432);
  return shoulder<1?{a:1,b:j,blend:shoulder,z:-.02*shoulder}:
   {a:j,b:j+1,blend:elbow,z:-.02-.059*elbow};
 });
 // Skin the legs to a common straight centreline, before applying IK.
 // The boot stays rigid and the two knees bend independently.
 for(let side=0;side<2;side++){
  const sign=side?1:-1,j=3+side*3;
  const fit=(_,t)=>t<.602?{a:0,b:j,blend:ramp(t,.467,.561)}:
    t<.855?{a:j,b:j+1,blend:ramp(t,.665,.771)}:{a:j+1,b:j+2,blend:ramp(t,.909,.951)};
  part(2,opt.leg,[opt.left?86:115,133,56,166,32,92],fit,v=>{
   const y=head+(1-v[1])*scale;
   const x=v[0]-(axis(opt.seam,y)-128)/scale;
   v[0]=sign*(.045+x*(opt.left?-1:1)*(run?.96:hood?.90:1));
   v[2]*=run?.64:.78;
   if(opt.cloth)v[2]+=.054*ramp(v[1],.08,.24);
   if(run&&v[1]<.16)v[5]*=1.15;
   v[5]*=run?1.23:1.03;
   v[9]*=sign*(opt.left?-1:1);
  });
 }
 if(moth)for(let side=0;side<2;side++){
  part(3,opt.wing,[37,56,87,196,38,103],()=>({a:11+side*3,z:.079}),v=>{
   v[0]+=.038+.057*ramp(.804-v[1],0,.42);
   v[1]+=.063;
   if(side){v[0]*=-1;v[9]*=-1;}
   v[2]=.08+.4*(v[2]-.08);
  });
 }
 const vertices=new Float32Array(pieces.reduce((s,p)=>s+p.vertices.length,0));
 if(vertices.length/12>65535)throw Error('Too many vertices for '+id);
 const indices=new Uint16Array(pieces.reduce((s,p)=>s+p.indices.length,0));
 let offset=0,k=0;
 for(const mesh of pieces){
  vertices.set(mesh.vertices,offset);
  for(const i of mesh.indices)indices[k++]=i+offset/12;
  offset+=mesh.vertices.length;
 }
 return {vertices,indices,skin:skin.canvas};
}
