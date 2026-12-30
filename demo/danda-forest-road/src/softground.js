// Alternate stretches of loose aggregate and saturated clay. Pick gentler,
// relatively straight sections so a driver has room to choose a firmer line.
import {noise,smooth} from './land.js'
export function softGround(land){
  const {at,length,bore}=land,patches=[],lookup=new Map()
  let start=330
  for(let i=0;start<length-230;i++){
    const mud=i%2===1
    const span=i===0?164:i===1?335:450
    const half=mud?10+5*noise(i,7):21+15*noise(i,14)
    let best=Infinity,s=null
    for(let a=start;a<Math.min(start+span,length-230);a+=4){
      if(bore(a,half+24)||land.data.stops?.some(o=>Math.abs(o.s-a)<half+38))continue
      const p=at(a),q=at(a-9),r=at(a+9)
      const grade=Math.abs(q.y-r.y)/18
      const curve=Math.hypot(q.rx-r.rx,q.rz-r.rz)
      const rank=curve+grade*(mud?4.5:1.5)+.07*noise(a,5)
      if(rank<best){best=rank;s=a}
    }
    if(s!==null){
      const patch={s,half,kind:mud?'bog':'gravel',bias:noise(s,4)>.5?1:-1}
      patches.push(patch)
      for(let key=Math.floor((s-half-4)/8);key<=Math.floor((s+half+4)/8);key++)lookup.set(key,patch)
    }
    start=i===0?680:start+Math.round(630+noise(i,108)*545)
  }
  const dry={bog:0,loose:0}
  function mixAt(x,z,r){
    if(!r||r.d>r.w+.8)return dry
    const a=lookup.get(Math.floor(r.s/8))
    if(!a)return dry
    const fleck=noise(x*1.53,z*1.53)-.5
    const lump=noise(x*.45,z*.45)-.5
    const dist=Math.abs(r.s-a.s)+fleck*.83+lump*2.75
    const strength=1-smooth(a.half*.58,a.half+.6,dist)
    if(!strength)return dry
    if(a.kind==='gravel')return {bog:0,loose:strength*(1-smooth(r.w-.23,r.w+.68,r.d))}
    const center=.28*a.bias+.13*Math.sin(r.s*.37)
    const edge=Math.abs(r.offset-center)+lump*.36+fleck*.14
    const bog=strength*(1-smooth(1.18,r.w+.08,edge))
    return {bog,loose:0}
  }
  return {patches,mixAt}
}
