// A few generated alpha edges contain saturated red/green matte residue.
// Keep actual skin, ivory cloth, dark crimson dress and ochre workwear intact.
export const matteArtifact=(r,g,b)=>(r>215&&g<80&&b<80)||(g>200&&r<135&&b<100)||(r>220&&g>190&&b<55);
export function coldPixelFrame(data,width,height){
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,r=data[i],g=data[i+1],b=data[i+2],l=.28*r+.54*g+.18*b;
  const red=r>g*1.5&&r>b*1.4&&r>65;
  // The painted assets already contain pixel clusters. A screen-space Bayer
  // grid flattened skin, metal and darkness into the same noisy material.
  const shadow=l<36?.72+.28*l/36:1;
  data[i]=(red?r*.95:r*.86+g*.025)*shadow;
  data[i+1]=(g*.91+b*.018)*shadow;
  data[i+2]=(b*.98+l*.045)*shadow;
 }
 return data;
}
