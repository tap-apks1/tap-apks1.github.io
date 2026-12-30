import {attackPose} from './atmosphere.js';
import {corridorSpace} from './corridor-space.js';

// Vertical centre of the expression in the saved 640 x 322 view. Keep it
// above the text when the viewport switches between portrait and landscape.
const focus={brain:58,spiral:53,neck:43,mouth:36,veil:48,
 'three-faces':42,boilerman:38,hasshaku:32,'red-woman':51,'back-bent':52};

// Copy a single frame while the WebGL drawing buffer is still valid. The
// attack fades to black and the lobby empties before the result event.
export function lastScene(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});
 let exposed=false;
 return {
  reset(){exposed=false;},
  capture(sim,view){
   if(exposed)return;
   const lost=sim.state==='attacking';
   // On Canvas the baked impostor lunges down its original lane instead
   // of tracking the lens. Frame it before the face leaves the screen.
   const flat=view.dataset.renderer==='canvas';
   const side=lost&&flat&&sim.attack.kind==='mimic';
   const subject=lost&&(sim.attack.anomaly||sim.attack.archetype||sim.attack.kind);
   if(lost){
    const shutter=side?.21:flat&&subject==='back-bent'?.36:.66;
    if(sim.phaseTime<shutter)return;
   }else{
    if(sim.phase!=='exit')return;
    const last=sim.escapees.at(-1);
    if(last?last.progress<.45:sim.phaseTime<3)return;
   }
   exposed=true;
   const centre=focus[subject]??45;
   canvas.style.setProperty('--focus',centre+'%');
   // Keep the cabin readout out of the photograph, including on wide screens.
   if(side){
    const pose=attackPose(sim.attack,sim.openTime,sim.phaseTime,corridorSpace(sim.floor,true));
    const left=Math.min(144,Math.max(0,Math.round(pose.x*view.width)-248));
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(view,left,72,496,250,0,0,canvas.width,canvas.height);
   }else ctx.drawImage(view,0,0);
   const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
   tonePrint(frame.data,lost);
   ctx.putImageData(frame,0,0);
  }
 };
}

// Cold daylight in the exit, rust in the shadows of the last sighting.
// Process only the saved still. No textures or extra scene draws per tick.
function tonePrint(data,lost){
 let grain=17;
 for(let i=0;i<data.length;i+=4){
  grain=(Math.imul(1664525,grain)+1013904223)>>>0;
  const light=data[i]*.28+data[i+1]*.59+data[i+2]*.13;
  const ink=Math.max(0,(light-16)*1.36+(grain/4294967296-.5)*13);
  const warm=lost?Math.min(ink*.53,49):Math.max(0,ink-115)*.12;
  data[i]=5+ink*.92+warm;
  data[i+1]=6+ink*(lost?.72:.98);
  data[i+2]=7+ink*(lost?.57:1.06);
 }
}

// The same pixel proportions as the passenger indicator in the lift.
// Lit places keep the coat, cap, bag or parcel of each actual passenger.
const head='M5 0h5v5H5z';
const coat='M4 7h7v7H4zM2 8h2v7H2zM11 8h2v7h-2z';
const legs='M4 14h3v7H4zM8 14h3v7H8z';
const skirt='M4 13h7v2h1v2H3v-2h1zM5 17h2v4H5zM8 17h2v4H8z';
const bob='M5 0h5v1h1v5H4V1h1z';
const cap='M4 0h7v2h1v1H3V2h1zM5 3h5v2H5z';
const passenger=[
 head+coat+legs+'M0 14h4v5H0z',
 bob+coat+skirt,
 cap+'M4 7h7v2H4zM2 9h11v6H2z'+legs,
 'M5 1h5v5H5z'+coat+legs+'M13 14h1v7h-1z',
 bob+coat+skirt+'M11 14h3v4h-3z',
 head+coat+skirt+'M10 1h2v2h1v4h-2V4h-1z',
 cap+coat+legs+'M3 13h9v2H3z',
 'M4 0h7v2H4zM5 2h5v3H5z'+coat+legs+'M10 12h4v5h-4z',
 cap+coat+legs,
 head+coat+legs
];
export function showPassengers(row,people,capacity){
 const ns='http://www.w3.org/2000/svg';
 row.replaceChildren();
 for(let i=0;i<capacity;i++){
  const lamp=document.createElementNS(ns,'svg'),shape=document.createElementNS(ns,'path');
  lamp.setAttribute('viewBox','0 0 15 21');
  shape.setAttribute('d',passenger[people[i]?.look]??passenger[9]);
  if(people[i]){
   lamp.classList.add('lit');
   lamp.style.animationDelay=(.3+i*.045)+'s';
  }
  lamp.append(shape);
  row.append(lamp);
 }
}
