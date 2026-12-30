import * as T from 'three'

// One continuous surface across both arms of the confluence. Matching the
// terrain's river sampler avoids seams and doubled opacity at the junction.
export function channel(land){
  const pos=[],flow=[],triangles=[],vertices=new Map(),step=1.5
  function vertex(x,z){
    const k=x*65536+z
    if(vertices.has(k))return vertices.get(k)
    const f=land.river(x,z),i=pos.length/3
    pos.push(x,f.level,z)
    flow.push(f.dx,f.dz,f.d/f.width)
    vertices.set(k,i)
    return i
  }
  const path=[...(land.data.river||[]),...(land.data.tributary||[])]
  const xs=path.map(p=>p[0]),zs=path.map(p=>p[1])
  const roadX=land.points.map(p=>p.x),roadZ=land.points.map(p=>p.z)
  const xmax=Math.min(Math.max(...roadX)+820,Math.max(...xs)+20)
  const zmax=Math.min(Math.max(...roadZ)+820,Math.max(...zs)+20)
  const xmin=Math.floor(Math.max(Math.min(...roadX)-820,Math.min(...xs)-20))
  const zmin=Math.floor(Math.max(Math.min(...roadZ)-820,Math.min(...zs)-20))
  for(let x=xmin;x<xmax;x+=step)
    for(let z=zmin;z<zmax;z+=step){
      const f=land.river(x+step*.5,z+step*.5)
      if(f.d>f.width+3.3)continue
      const a=vertex(x,z),b=vertex(x,z+step),c=vertex(x+step,z+step),d=vertex(x+step,z)
      triangles.push(a,b,d,b,c,d)
    }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  mesh.setAttribute('current',new T.Float32BufferAttribute(flow,3))
  mesh.setIndex(triangles)
  return mesh
}
