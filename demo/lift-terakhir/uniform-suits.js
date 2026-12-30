// Only the disguised guard uses this atlas. All rescued passengers,
// including the nurse with the shoulder bag, use the civilian wardrobe.
export function uniformPattern(name){
 const match=/^mimic-veil-8-([012])$/.exec(name);
 if(!match)return null;
 const phase=Number(match[1]);
 // Below row 188, the guard's trouser seams must stay on his legs.
 return {key:'veil',look:8,column:0,hem:.487,sleeve:.600,cuff:[29,31,33][phase],phase};
}
export function uniformFit(pattern,x,t,clamp){
 const {phase,sleeve}=pattern;
 const collar=.134;
 if(t<collar+.076)return {a:2,b:1,blend:clamp((t-collar)/.076)};
 const j=x>0?12:9;
 const shoulder=clamp((t-.207)/.108);
 const outward=clamp((Math.abs(x)-(.078+phase*.005))/.045);
 if(t<sleeve+.01&&outward>0){
  const joint=t>.534?j+2:t>.39?j+1:j;
  return {a:t>.48?0:1,b:joint,blend:outward*shoulder*.74,z:.008*outward};
 }
 return {a:1,b:0,blend:clamp((t-.38)/.107)};
}
