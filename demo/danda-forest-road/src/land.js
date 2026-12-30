import {softGround} from './softground.js'
import {makeLake} from './basin.js'
import {makeValley,swales} from './valley.js'
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const mix=(a,b,k)=>a+(b-a)*k
export const ease=t=>t*t*(3-2*t)
export const smooth=(a,b,t)=>ease(clamp((t-a)/(b-a)))
export const approach=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt))
export function random(ix,iz,n=0){
  let h=Math.imul(ix,0x738df29d)^Math.imul(iz,0x51d8da2b)^Math.imul(n,0x29dca51)
  h=Math.imul(h^(h>>>16),0x21f0aaad)
  h=Math.imul(h^(h>>>15),0x735a2d97)
  return ((h^(h>>>15))>>>0)/4294967296
}
export function noise(x,z){
  const i=Math.floor(x), j=Math.floor(z), u=ease(x-i),v=ease(z-j)
  return mix(mix(random(i,j),random(i+1,j),u),mix(random(i,j+1),random(i+1,j+1),u),v)
}
const key=(x,z)=>x+z*32768
export async function loadLand(){
  const [data,dem,canopy]=await Promise.all(['route.json','dem.bin','canopy.bin'].map(async (file,i)=>{
    const r=await fetch('./public/data/'+file)
    if(!r.ok)throw new Error(file+' 尚未載入')
    return i===0?r.json():i===1?new Float32Array(await r.arrayBuffer()):new Uint8Array(await r.arrayBuffer())
  }))
  return prepareLand(data,dem,canopy)
}
export function prepareLand(data,dem,canopy){
  const {x0,z0,step,width,height}=data.dem
  function sample(x,z,field=dem){
    const i=clamp((x-x0)/step,0,width-1.001), j=clamp((z-z0)/step,0,height-1.001)
    const k=(j|0)*width+(i|0), u=i-(i|0), v=j-(j|0)
    return mix(mix(field[k],field[k+1],u),mix(field[k+width],field[k+width+1],u),v)
  }
  const {originHeight,crossing}=data
  const lake=makeLake(data)
  const tunnels=data.tunnels||(data.tunnel?[data.tunnel]:[])
  function bore(s,margin=0){
    for(let i=0;i<tunnels.length;i++){
      const a=tunnels[i]
      if(s>=a[0]-margin&&s<=a[1]+margin)return a
    }
  }
  const river=makeValley(data,sample)
  const points=data.points.map(([x,y,z])=>({x,y:y-originHeight,z}))
  const length=(points.length-1)*2
  const lookup=new Map(),all=[]
  function at(s){
    const i=clamp(Math.floor(s*.5),0,points.length-2), p=points[i], q=points[i+1]
    const t=s*.5-i, dx=q.x-p.x, dz=q.z-p.z, m=1/Math.hypot(dx,dz)
    return {x:mix(p.x,q.x,t),y:mix(p.y,q.y,t),z:mix(p.z,q.z,t),rx:-dz*m,rz:dx*m,heading:Math.atan2(dx,-dz),s}
  }
  for(let j=-20;j<points.length+19;j++){
    const a=at(j*2),b=at(j*2+2),vx=b.x-a.x,vz=b.z-a.z
    const seg={x:a.x,z:a.z,y:a.y,s:j*2,vx,vz,vy:b.y-a.y,mag:1/(vx*vx+vz*vz)}
    all.push(seg)
    const ix=Math.floor(a.x/8),iz=Math.floor(a.z/8)
    for(let i=ix-3;i<=ix+3;i++)for(let k=iz-3;k<=iz+3;k++){
      const id=key(i,k)
      if(!lookup.has(id))lookup.set(id,[])
      lookup.get(id).push(seg)
    }
  }
  function nearest(x,z,full=false){
    const cell=lookup.get(key(Math.floor(x/8),Math.floor(z/8)))
    if(!cell&&!full)return null
    let md=Infinity,best,tBest=0
    const list=cell||all
    for(let i=0;i<list.length;i++){
      const a=list[i],rx=x-a.x,rz=z-a.z
      const t=clamp((rx*a.vx+rz*a.vz)*a.mag)
      const dx=rx-a.vx*t,dz=rz-a.vz*t,d2=dx*dx+dz*dz
      if(d2<md){best=a;md=d2;tBest=t}
    }
    const a=best, s=a.s+2*tBest, d=Math.sqrt(md)
    const side=(z-a.z)*a.vx-(x-a.x)*a.vz>0?1:-1
    const inside=bore(s,6)
    const w=inside?2.54:2.26+.21*Math.sin(.038*s)+.17*Math.cos(s*.126)+1.7*(1-smooth(3,15,Math.abs(s)))+
      1.47*(1-smooth(6,21,Math.abs(s-length)))+.7*(1-smooth(12,100,Math.abs(s-crossing)))
    const y=a.y+a.vy*tBest
    return {d,s,w,y,offset:d*side,heading:Math.atan2(a.vx,-a.vz)}
  }
  const {patches,mixAt}=softGround({at,length,bore,data})
  const basins=swales(data,at,length).map(([s,offset,a,b,depth])=>{
    const p=at(s)
    return {s,offset,a,b,depth,x:p.x+p.rx*offset,z:p.z+p.rz*offset,rx:p.rx,rz:p.rz,
      level:p.y-.072-.036*Math.abs(offset)-.46*Math.abs(at(s+a).y-at(s-a).y)}
  })
  const byStation=new Map()
  for(const b of basins)for(let k=Math.floor((b.s-2.65*b.a-2)/5);k<=Math.floor((b.s+2.65*b.a+2)/5);k++){
    if(!byStation.has(k))byStation.set(k,[])
    byStation.get(k).push(b)
  }
  function surface(x,z,r=nearest(x,z)){
    const f=river(x,z)
    if(f.bed>.3&&f.d<f.width+2.3&&(!r||r.y<f.level+2.5||r.d>11)){
      return {water:f.water,mud:.14+.39*f.water,pool:f,stream:true}
    }
    const a=lake(x,z)
    if(a.water>0)return {water:a.water,mud:.55,pool:a,shore:true}
    const spot=swale(x,z,r)
    const ground=mixAt(x,z,r)
    if(!ground.bog&&!ground.loose)return spot
    return {...spot,...ground,water:spot?.water||0,mud:Math.max(spot?.mud||0,ground.bog*.96)}
  }
  function swale(x,z,r){
    if(!r||r.d>4.6)return null
    const candidates=byStation.get(Math.floor(r.s/5))
    if(!candidates)return null
    let rr=6.25,pool=null
    for(const m of candidates){
      const dx=x-m.x,dz=z-m.z
      const u=(dx*m.rz-dz*m.rx)/m.a, v=(dx*m.rx+dz*m.rz)/m.b
      const ds=u*u+v*v
      if(ds<rr){rr=ds;pool=m}
    }
    if(!pool)return null
    const n=noise(x*1.42,z*1.42)-.5, n2=noise(x*3.8,z*3.8)-.5
    const f=Math.sqrt(rr)*(1+n*.43+n2*.17)
    const mud=1-smooth(.78,2.16,f)
    const water=pool.depth?1-smooth(.7,1,f):0
    return {pool,mud,water,f,n}
  }
  function terrain(x,z,r=nearest(x,z)){
    const fine=noise(x*.72,z*.72)-.5
    let h=sample(x,z)-originHeight+(noise(x*.047,z*.047)-.5)*2.75+
      (noise(x*.22,z*.22)-.5)*.94+fine*.29+(noise(x*1.8,z*1.8)-.5)*.096
    const flood=river(x,z)
    const {bed,level,width,d:dist}=flood
    if(bed>.001){
      const bars=.14+(noise(x*.183,z*.183)-.5)*.57+fine*.25+Math.max(0,dist-width)*.032
      const floor=level+mix(-.72+fine*.34,bars,smooth(-width*.7,2,dist-width))
      h=mix(h,floor,bed)
    }
    h=lake.terrain(x,z,h)
    if(!r||r.d>21)return h
    const {d,s,w,offset,y}=r
    const tunnel=bore(s,5)
    const inside=tunnel?smooth(tunnel[0]-5,tunnel[0],s)*(1-smooth(tunnel[1],tunnel[1]+5,s)):0
    const rd=d-w
    const wheel=Math.abs(d-.82)
    const cuts=.5+.5*Math.sin(.118*s)
    const rut=-.058*(1-smooth(.07,.41,wheel))*(.47+.53*cuts)
    const roughness=.046+.075*cuts+.04*(1-smooth(0,.44,d))
    let road=y+rut-.038*d+.021*Math.sin(s*.65)+roughness*(fine+.45*(noise(x*1.94,z*1.94)-.5))+
      .015*offset*Math.sin(s*.075)+(noise(x*.238,z*.238)-.5)*.063
    if(bed>.03&&y<level+2.5){
      // The navigable part of the ford has a gently banked 20–33 cm bed.
      const shelf=level+.21+.022*Math.max(0,dist-width)+.053*fine
      const flooded=level-.27+.066*fine+.025*Math.sin(s*.88)
      const crossingRoad=mix(flooded,shelf,smooth(-2.7,1.75,dist-width))
      road=mix(road,crossingRoad,bed*(1-smooth(.72,2.38,y-level)))
    }
    if(inside>0)road=mix(road,y+.021*fine-.012*d,inside)
    const {loose,bog}=mixAt(x,z,r)
    road+=loose*(fine*.08+.054*(noise(x*1.46,z*1.46)-.5))
    road+=bog*(fine*.047-.045-.08*(1-smooth(.07,.44,wheel)))
    const patch=swale(x,z,r)
    if(patch){
      const {pool,mud,f,n}=patch
      if(pool.depth){
        const bed=pool.level+pool.depth*(f*f-1)+.025*n
        // A gently raised rim closes the depression on downhill edges.
        road=mix(road,Math.min(bed,pool.level+.048+.02*n),1-smooth(1.09,1.59,f))
      }else road+=mud*(fine*.07+rut*.7-.04)
    }
    const ramp=mix(h>y?3.6+noise(x*.2,z*.2)*2:6.5,3.85,inside)
    if(inside>0)h=mix(h,Math.max(h,y+7.6+noise(x*.25,z*.25)*1.55),inside)
    return mix(road,h,Math.max(smooth(-.18+inside*1.19,ramp,rd),1-smooth(-39,-24,s),smooth(length+5,length+13,s)))
  }
  const cover=(x,z)=>sample(x,z,canopy)
  return {patches,mixAt,points,data,source:{data,dem,canopy},lake,tunnels,bore,at,river,length,originHeight,crossing,nearest,terrain,cover,sample,surface,basins}
}
