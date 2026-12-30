// Signed distance to the surveyed shoreline (negative in the water). Bake once
// for terrain workers and physics, avoiding polygon tests in the hot path.
const mix=(a,b,t)=>a+(b-a)*t
const sat=t=>Math.min(1,Math.max(0,t))
const fade=t=>t*t*(3-2*t)
export function makeLake({lake:points,lakeLevel:level}){
  const dry={d:Infinity,water:0,shore:0,level:level??-1e6}
  if(!points?.length||!Number.isFinite(level)){
    const empty=()=>dry
    empty.terrain=(x,z,h)=>h
    return empty
  }
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
  const x0=Math.floor(Math.min(...xs))-50,z0=Math.floor(Math.min(...zs))-50
  const x1=Math.ceil(Math.max(...xs))+50,z1=Math.ceil(Math.max(...zs))+50
  const width=x1-x0+1,height=z1-z0+1
  const field=new Float32Array(width*height)
  const edges=[]
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i],[xx,zz]=points[(i+1)%points.length]
    const dx=xx-x,dz=zz-z
    if(dx||dz)edges.push({x,z,zz,dx,dz,inv:1/(dx*dx+dz*dz)})
  }
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
    let best=Infinity,inside=false
    for(let j=0;j<edges.length;j++){
      const e=edges[j],u=x-e.x,v=z-e.z
      const t=sat((u*e.dx+v*e.dz)*e.inv)
      const a=u-e.dx*t,b=v-e.dz*t
      best=Math.min(best,a*a+b*b)
      if((e.z>z)!==(e.zz>z)&&u<v*e.dx/e.dz)inside=!inside
    }
    field[(z-z0)*width+x-x0]=(inside?-1:1)*Math.sqrt(best)
  }
  function distance(x,z){
    if(x<x0||z<z0||x>=x1||z>=z1)return Infinity
    const u=x-x0,v=z-z0,i=u|0,j=v|0,k=j*width+i
    return mix(mix(field[k],field[k+1],u-i),mix(field[k+width],field[k+width+1],u-i),v-j)
  }
  function lake(x,z){
    const d=distance(x,z)
    if(d===Infinity)return dry
    return {d,water:fade(sat(.5-d*1.65)),shore:1-fade(sat((Math.abs(d)-.36)/3.2)),level}
  }
  lake.terrain=(x,z,h)=>{
    const d=distance(x,z)
    if(d>=48)return h
    // An eight-metre bowl, shallow beach and a continuous meadow ramp onto
    // the DEM. Use local relief once above the wash zone.
    if(d<0)return level+8*Math.tanh(d*.021)
    const beach=level+d*(.149+.023*Math.sin(x*.27+z*.4)+.018*Math.sin(z*.71-x*.17))
    const rim=mix(beach,Math.max(beach,h),fade(sat((d-2)/26)))
    return mix(rim,h,fade(sat((d-26)/22)))
  }
  lake.bounds={x0,z0,x1,z1}
  return lake
}
