// All LOD decisions use world coordinates. Adjacent tiles insert identical
// edge vertices, including when a worker builds them at a different time.
import * as T from '../public/vendor/three.core.js'
export function buildPatch(land,X,Z){
  const {terrain,nearest}=land
  const levels=new Map()
  function step(x,z){
    const id=x*16384+z
    if(levels.has(id))return levels.get(id)
    const r=nearest(x+6,z+6)
    const bank=land.river(x+6,z+6)
    const h=r&&r.d<13?.375:bank.d<bank.width+10?.75:Math.abs(land.lake(x+6,z+6).d)<16||bank.bed>.15||(r&&r.d<22)?1.5:r?3:6
    levels.set(id,h); return h
  }
    const p=[],valley=[],damp=[],info=[],idx=[],pool=new Map()
    function v(x,z){
      const id=x*65536+z
      const known=pool.get(id)
      if(known!==undefined)return known
      const n=p.length/3
      const r=nearest(x,z)
      const y=terrain(x,z,r),f=land.river(x,z)
      p.push(x,y,z)
      const a=land.lake(x,z)
      const surface=land.surface(x,z,r)
      valley.push(Math.max(f.bed,a.shore),Math.max(-5,(a.shore>0?a.level:f.level)-y),surface?.loose||0,surface?.bog||0)
      damp.push(surface?.mud||0)
      info.push(r?Math.min(Math.max(r.d,r.s-land.length-4),19):20,r?r.s:0,r?r.w:2,Math.min(1,land.cover(x,z)*.2))
      pool.set(id,n);return n
    }
    for(let x=X;x<X+96;x+=12)for(let z=Z;z<Z+96;z+=12){
      const h=step(x,z),u=step(x,z-12),b=step(x,z+12),l=step(x-12,z),r=step(x+12,z)
      for(let i=x;i<x+12;i+=h)for(let j=z;j<z+12;j+=h){
        if((i===x&&l<h)||(i+h===x+12&&r<h)||(j===z&&u<h)||(j+h===z+12&&b<h)){
          const m=v(i+h*.5,j+h*.5)
          function edge(a,c,dx,dz,k){
            const n=Math.max(1,h/k)
            let last=v(a,c)
            for(let q=1;q<=n;q++){
              const next=v(a+dx*q/n,c+dz*q/n)
              idx.push(m,last,next);last=next
            }
          }
          edge(i,j,0,h,i===x?l:h);edge(i,j+h,h,0,j+h===z+12?b:h)
          edge(i+h,j+h,0,-h,i+h===x+12?r:h);edge(i+h,j,-h,0,j===z?u:h)
        }else{
          const a=v(i,j),b=v(i,j+h),c=v(i+h,j+h),d=v(i+h,j)
          idx.push(a,b,d,b,c,d)
        }
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('damp',new T.Float32BufferAttribute(damp,1))
    geo.setAttribute('valley',new T.Float32BufferAttribute(valley,4))
    geo.setAttribute('lane',new T.Float32BufferAttribute(info,4))
    geo.setIndex(idx);geo.computeVertexNormals()

    return {p:geo.attributes.position.array,n:geo.attributes.normal.array,
      v:geo.attributes.valley.array,m:geo.attributes.damp.array,
      a:geo.attributes.lane.array,i:geo.index.array}
}
