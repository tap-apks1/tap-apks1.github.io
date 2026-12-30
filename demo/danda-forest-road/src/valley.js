// Local coordinates x east, z south. Bank profile, flow, tyre contact, shader
// and compass share the same channel geometry. The surveyed data is much coarser
// than the channel, so offsets, depth and bank roughness are procedural.
import {clamp,noise,smooth} from './land.js'
const dry={bed:0,d:1e5,water:0,level:-1e4,sound:0,width:0,dx:0,dz:0}
export function makeValley(data,sample){
  const key=(x,z)=>x*65536+z
  const buckets=new Map()
  const lines=[data.river||[],data.tributary||[]]
  const datum=data.originHeight
  const base=data.waterLevel
  for(const [id,line] of lines.entries()){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[a,b]=line[i]
      const vx=a-x,vz=b-z,r=Math.hypot(vx,vz)
      if(r<.001)continue
      const seg={x,z,dx:vx/r,dz:vz/r,r,id}
      for(let u=Math.floor((Math.min(a,x)-106)/32);u<=Math.floor((Math.max(a,x)+106)/32);u++){
        for(let v=Math.floor((Math.min(b,z)-106)/32);v<=Math.floor((Math.max(b,z)+106)/32);v++){
          const k=key(u,v)
          if(!buckets.has(k))buckets.set(k,[])
          buckets.get(k).push(seg)
        }
      }
    }
  }
  function river(x,z){
    const group=buckets.get(key(Math.floor(x/32),Math.floor(z/32)))
    if(!group)return dry
    let d2=105*105,near
    for(const a of group){
      const u=x-a.x,v=z-a.z,s=clamp(u*a.dx+v*a.dz,0,a.r)
      const dx=u-s*a.dx,dz=v-s*a.dz,k=dx*dx+dz*dz
      if(k<d2){near=a;d2=k}
    }
    if(!near)return dry
    const d=Math.sqrt(d2)
    const {dx,dz,id}=near
    // The shared surface flattens where the two channels meet.
    const level=base+Math.max(0,x-115)*.016+Math.max(0,-z-57)*.012+Math.min(0,x+36)*.012
    const above=sample(x,z)-datum-level
    const band=(id?42:56)+15*(noise(x*.021,z*.021)-.5)
    const bed=(1-smooth(band*.66,band*1.28,d))*(1-smooth(3,12,above)*smooth(10,30,d))
    const width=(id?6.4:9.6)+(noise(x*.036,z*.036)-.5)*5.3+(noise(x*.23,z*.23)-.5)*1.4
    const water=1-smooth(width-1.8,width+.4,d)
    return {bed,level,d,width,water,dx,dz,sound:1-smooth(width,89,d)}
  }
  return river
}

// Select depressions on gentler grades. Reserve the ford and tunnel mouths.
export function swales(data,at,length){
  const cuts=[]
  for(let start=24;start<length-27;start+=48){
    let grade=100,spot
    for(let j=start;j<Math.min(start+38,length-10);j+=2){
      if(j<(data.fordEnd||data.crossing+65))continue
      if(data.tunnels?.some(([a,b])=>j>a-10&&j<b+10))continue
      const h=at(j).y,lo=at(j-3).y,hi=at(j+3).y
      const cost=Math.abs(hi-lo)+Math.max(0,2*h-lo-hi)
      if(cost<grade){grade=cost;spot=j}
    }
    if(!spot)continue
    const k=noise(spot*.08,31)
    const a=grade<.15?2.6+k*1.2:1.25+k*.75
    const depth=grade<.39?.085+.032*k:0
    cuts.push([spot,.81*Math.sin(spot*.8),a,.71+k*.76,depth])
  }
  return cuts
}
