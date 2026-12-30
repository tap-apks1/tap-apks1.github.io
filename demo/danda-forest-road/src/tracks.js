import {light, limits} from './quality.js'
import * as T from 'three'
import {models} from './specs.js'
import {clamp} from './land.js'

// A sliding, 3.125 cm tyre mask. Only the shaded terrain reads it. The stamps
// are in absolute road coordinates so that reversing retraces the same tracks.
export function trackLayer(){
  const scale=light?16:32,n=32*scale
  const bytes=new Uint8Array(n*n)
  const tex=new T.DataTexture(bytes,n,n,T.RedFormat)
  const bounds=new T.Vector3(-16,-16,32)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  let last=null,batch=[],carry=[]
  function stamp({x,z,dx,dz,width,value,step}){
    const u=(x-bounds.x)*scale,v=(z-bounds.y)*scale,r=width*scale
    const left=Math.max(0,Math.floor(u-r-1)),top=Math.max(0,Math.floor(v-r-1))
    const end=Math.min(n,u+r+1),bottom=Math.min(n,v+r+1)
    for(let j=top;j<bottom;j++)for(let i=left;i<end;i++){
      const ox=i+.5-u,oz=j+.5-v,across=(ox*dz-oz*dx)/r
      const falloff=clamp(1.23-(ox*ox+oz*oz)/(r*r))
      const block=Math.sin(2*Math.PI*(step/.14+.44*Math.abs(across)))>.05
      const shade=falloff*value*(block||Math.abs(across)<.31?255:135)
      if(bytes[j*n+i]<shade)bytes[j*n+i]=shade
    }
  }
  function reset(){
    last=null;batch=[];carry=[]
    bytes.fill(0);tex.needsUpdate=true
  }
  function update(w,x,z,heading,type){
    if(w.speed==null){if(last)reset();return}
    if(!last||last.type!==type||Math.hypot(last.x-x,last.z-z)>4){
      reset()
      last={x,z,heading,type,step:0}
      return
    }
    const length=Math.hypot(last.x-x,last.z-z)
    if(length<.023)return
    if(Math.abs(bounds.x+16-x)>6||Math.abs(bounds.y+16-z)>6){
      bounds.set(Math.round(x)-16,Math.round(z)-16,32)
      bytes.fill(0)
      batch=batch.filter(p=>Math.abs(p.x-x)<16.2&&Math.abs(p.z-z)<16.2)
      for(const point of batch)stamp(point)
      tex.needsUpdate=true
    }
    const {track,wb}=models[type],delta=heading-last.heading
    const count=Math.ceil(length/.029)
    const offsets=track?[-track/2,track/2]:[0]
    const rear=w.speed>0?-wb/2:wb/2
    for(let k=0;k<offsets.length;k++){
      const side=offsets[k]
      const wet=Math.max(carry[k]||0,w.mud*.67,w.bog||0,(w.snow||0)*.63,w.water||0)
      carry[k]=wet*Math.exp(-length*.21)
      const tone=clamp(.05+w.wet*.33+wet*.83)
      if(tone<.09)continue
      for(let j=1;j<=count;j++){
        const u=j/count,a=last.heading+delta*u
        const dx=Math.sin(a),dz=-Math.cos(a)
        const point={x:last.x+(x-last.x)*u+rear*dx-side*dz,z:last.z+(z-last.z)*u+rear*dz+side*dx,
          dx,dz,width:track?.158:.079,value:tone,step:last.step+length*u}
        stamp(point);batch.push(point)
      }
      tex.needsUpdate=true
    }
    if(batch.length>6200)batch.splice(0,500)
    last={x,z,heading,type,step:last.step+length}
  }
  return {tex,bounds,update}
}
