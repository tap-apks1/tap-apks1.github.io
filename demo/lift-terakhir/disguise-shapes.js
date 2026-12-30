// Small animated meshes in the same rest space as the walking figure.
// Distances are wardrobe texels, depth is positive towards the elevator.
// The material is sampled from the corresponding revealed costume.
import {smooth} from './atmosphere.js';

const tau=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.min(1,Math.max(0,t));
const ramp=(x,a,b)=>smooth((x-a)/(b-a));

export function disguiseFeature(type,look,{head,scale},skin){
 const points=new Float32Array(1800*12),triangles=[];
 let cursor=0,initial=true;
 function vertex(x,y,z,u,v,light=1,joint=2,spine=0,nx=0,nz=1){
  points[cursor++]=x/scale;
  points[cursor++]=1-(y-head)/scale;
  points[cursor++]=-z/scale;
  points[cursor++]=(128+u)/512;
  points[cursor++]=v/320;
  points[cursor++]=light;
  points[cursor++]=joint;
  points[cursor++]=1;
  points[cursor++]=spine;
  points[cursor++]=nx;
  points[cursor++]=nz;
  points[cursor++]=0;
 }
 function grid(cols,rows,draw){
  const first=cursor/12;
  for(let row=0;row<=rows;row++){
   for(let col=0;col<=cols;col++){
    draw(col/cols,row/rows,row,col);
    if(!initial||!row||!col)continue;
    const p=first+row*(cols+1)+col,q=p-cols-1;
    triangles.push(q-1,q,p,p,q-1,p-1);
   }
  }
 }

 // Sweep a tapered, textured section along a chain. Each station is
 // [x,y,z,radius,material x,material y,material radius,spine weight].
 function tube(path,sides,tone){
  let ax,ay,az,bx,by,bz,ux,uy,px,py,pz;
  grid(sides,path.length-1,(s,t,i,k)=>{
   if(!k){
    const l=path[Math.max(0,i-1)],r=path[Math.min(path.length-1,i+1)];
    const x=r[0]-l[0],y=r[1]-l[1],z=r[2]-l[2];
    // Transport the section around each bend, including strands pointing
    // straight at the viewer. A screen-space normal flips there.
    const length=Math.hypot(x,y,z)||1;
    const tx=x/length,ty=y/length,tz=z/length;
    if(!i){
     ax=ty;ay=-tx;az=0;
    }else{
     const dot=(ax*tx+ay*ty+az*tz)/Math.max(1e-6,1+px*tx+py*ty+pz*tz);
     ax-=dot*(tx+px);ay-=dot*(ty+py);az-=dot*(tz+pz);
    }
    px=tx;py=ty;pz=tz;
    const norm=Math.hypot(ax,ay,az)||1;
    ax/=norm;ay/=norm;az/=norm;
    bx=ay*tz-az*ty;by=az*tx-ax*tz;bz=ax*ty-ay*tx;
    const du=r[4]-l[4],dv=r[5]-l[5],span=Math.hypot(du,dv)||1;
    ux=dv/span;uy=-du/span;
   }
   const [x,y,z,r,u,v,w,back]=path[i];
   const a=Math.cos(tau*s),b=Math.sin(tau*s);
   const nx=ax*a+bx*b,ny=ay*a+by*b,nz=az*a+bz*b;
   const shade=.68+.32*Math.max(0,nz)-.13*ny;
   vertex(x+r*nx,y+r*ny,z+r*nz,u+w*ux*a,v+w*uy*a,tone*shade,2,back, nx,nz);
  });
 }
 const woman=look===1;
 function eyes(change){
  const whiten=ramp(change,.14,.72);
  const cx=woman?0:1;
  const y=woman?42.3:43.5;
  for(const side of [-1,1]){
   const x=cx+side*(woman?7.7:7.1);
   grid(10,3,(s,t)=>{
    const a=2*s-1,h=Math.sqrt(Math.max(0,1-a*a));
    // The iris rolls under the upper lid. Preserve both corners.
    vertex(x+a*2.45,y+h*(.9-t*whiten*2.14),25.3-.7*a*a,
     256+side*5.6+a*1.75,29.55+h*(1-t*1.9),.88+.15*h);
   });
  }
 }
 function vortex(change){
  const size=ramp(change,.1,.93),rot=-4.8*(1-size);
  const u=woman?.9:3.9,v=woman?47.4:51;
  const radius=woman?19:17;
  grid(44,16,(s,r)=>{
   const angle=tau*s,theta=angle+rot*(1-.52*r);
   const x=Math.cos(angle),y=Math.sin(angle);
   const crease=Math.sin(24*r-angle*2);
   const depth=26+size*(5*Math.sin(Math.PI*r)+1.3*crease-10*Math.pow(r,5));
   vertex((woman?.4:1)+x*radius*size*r,49+y*21*size*r,depth,
    u+Math.cos(theta)*r*(woman?17:15.4),v+Math.sin(theta)*r*18,
    .83+.08*crease+.16*(1-r),2,0,x*r*.63,1-.4*r);
  });
 }
 function crown(change){
  const swell=ramp(change,.04,.88),split=ramp(change,.17,.96);
  for(const side of [-1,1]){
   const rx=(woman?9.9:10.4)*Math.sqrt(swell);
   // Two lobes rise independently through the parted hair.
   grid(24,13,(s,t)=>{
    const a=s*tau,p=(t-.5)*Math.PI;
    const x=Math.cos(a)*Math.cos(p),y=Math.sin(p),z=Math.sin(a)*Math.cos(p);
    const wrinkle=Math.sin(a*6+3*Math.sin(p*5))*.54;
    vertex(side*rx*.83+x*rx,22-4*split+(10.5+wrinkle)*swell*y,
     13+3*swell+(12+wrinkle)*swell*z,side*9+x*8.6,(woman?27:29)+y*10,
     .88+.16*z-.13*y,2,0,x,z);
   });
  }
 }
 function jaws(change){
  const open=.53*change+.47*ramp(change,.04,.98),widen=ramp(change,0,.74);
  const lip=woman?57:59,top=lip-6*open,bottom=lip+30*open;
  // The upper teeth stay anchored. Extrude the throat behind two
  // rounded dental arches, tucking the cheek edges into the skull.
  const v=woman?[37,40,44,48,52,55,79,86,90,95,99,101]:
                [30,33,36,38,43,47,79,84,88,90,94,96];
  const teeth=Math.min(5,(bottom-top)*.23);
  const levels=[top-4*widen,top-2*widen,top,top+teeth*.27,top+teeth*.65,top+teeth,
    bottom-teeth,bottom-teeth*.65,bottom-teeth*.27,bottom,bottom+2.7*widen,bottom+4.7*widen];
  const widths=[.53,.73,.88,.96,1,1,.94,.90,.82,.71,.51,.26];
  const depth=[14,21,25,27,29,28,27,28,28,27,24,19];
  grid(26,levels.length-1,(s,t,row)=>{
   const f=Math.sin((s-.5)*Math.PI),rx=widths[row],round=Math.cos((s-.5)*Math.PI);
   const y=mix((top+bottom)*.5,levels[row],1-.22*f*f);
   vertex((woman?0:1)+(5.1+8.7*widen)*rx*f,y,depth[row]-f*f*12,
    (woman?-.1:2.1)+rx*f*(woman?13.8:13.1),v[row]+(row<6?1:-1)*f*f*3,
    .87+.18*round,2,0,f*.7,round);
  });
 }
 function veil(change,time){
  const spread=ramp(change,0,.67);
  grid(24,6,(s,r)=>{
   const x=Math.cos(s*tau)*r,y=Math.sin(s*tau)*r;
   vertex(-.4+spread*11*x,49-3*spread+spread*14*y,24+3*r-6*x*x,
    -1+11*x,47+14*y,.87+.11*r);
  });
  // The strands take turns spilling out, with delayed motion at the tips.
  for(let k=-4;k<=4;k++){
   const reach=ramp(change,.11+.041*Math.abs(k),.78+.048*Math.abs(k));
   const path=[];
   for(let i=0;i<=16;i++){
    const t=i/16,h=t*reach;
    const bend=Math.sin(k*2.6+h*6.4-time*3.1);
    const sway=Math.sin(k*1.4+h*8+time*2.8);
    const x=k*(.88+reach*.98+3.44*Math.sin(h*2.45))+h*(4*bend+3.4*sway);
    const y=47-reach*(10+3*Math.cos(k*4.6))+Math.abs(k)*.68+h*(68-6*Math.abs(k)+7*Math.sin(2*k))-h*4*Math.cos(h*5+k);
    const z=21+12*Math.sin(h*2.2)+4*ramp(h,0,.15)+3*h*bend+Math.cos(k*4);
    const radius=(3.15+.71*Math.cos(k))*(1-t**2.3)*reach;
    path.push([x,y,z,radius,k%2?-9:8,54+t*27+2*Math.sin(9*t+k),2.4,ramp(h,.25,.95)*.5]);
   }
   tube(path,9,1.39);
  }
 }
 function update(change,time){
  cursor=0;
  if(type!=='veil'&&type!=='spiral')eyes(change);
  switch(type){
   case 'neck':break;
   case 'spiral':vortex(change);break;
   case 'mouth':jaws(change);break;
   case 'brain':crown(change);break;
   case 'veil':veil(change,time);break;
  }
 }
 update(0,0);
 initial=false;
 return {vertices:points.subarray(0,cursor),indices:new Uint16Array(triangles),skin,update};
}

