// A mimic uses a single six-step take, ending on two planted feet.
export function strideCell(sheet,kind,variant,phase,cycle=0){
 let columns,rows,index;
 if(kind==='mimic'){
  columns=12;rows=12;
  index=Math.min(143,cycle*48+Math.floor(phase*12));
 }else if(kind==='entity'||kind==='runner'){
  columns=variant==='hasshaku'||variant==='mirror-face'?16:12;rows=variant.endsWith('-walk')?8:13;
  index=Math.floor(Math.min(12,Math.max(0,phase))*columns);
  // Lower the head from the standing bind pose, then lunge.
  if((variant==='anomaly'||variant==='zombie')&&phase>=8&&phase<9){
   index=index<102?95-(index-96)*2:97+(index-102)*2;
  }
  // Uncover her face once as the attack starts. Join the hanging hair
  // to the matching forward stance before she reaches into the car.
  if(variant==='red-woman'&&phase>=8&&phase<9){
   index=[95,94,93,92,91,90,102,103,104,105,106,107][index-96];
  }
 }else{
  columns=kind==='escape'?8:10;rows=4;
  index=Math.floor((phase%4)*columns);
 }
 const width=(sheet.naturalWidth||sheet.width)/columns;
 const height=(sheet.naturalHeight||sheet.height)/rows;
 return {x:index%columns*width,y:Math.floor(index/columns)*height,width,height};
}
