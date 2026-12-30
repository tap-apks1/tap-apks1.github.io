import {light, limits} from './quality.js'
import * as T from 'three'
import {noise,random,smooth} from './land.js'
import {contactHeight} from './drive.js'

// Cache short strips in road coordinates. This keeps stones fixed when reversing
// or resetting and lets us place their foot on the actual mesh triangles.
export function gravel(scene,land){
  const geo=new T.IcosahedronGeometry(1,0)
  const p=geo.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const k=.82+noise(x*5+y,z*4)*.4
    p.setXYZ(i,(x+.23*y)*k,Math.min(.62,y*k),z*k)
    const ao=.58+.63*y
    colors.push(ao,ao,ao)
  }
  geo.computeVertexNormals()
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.92})
  const mesh=new T.InstancedMesh(geo,material,12200)
  mesh.receiveShadow=true
  mesh.frustumCulled=false
  scene.add(mesh)
  const t=new T.Object3D(),color=new T.Color()
  const sections=new Map()
  function strip(i){
    if(sections.has(i))return sections.get(i)
    let n=0
    const rnd=()=>random(i,322,n++),stones=[]
    for(let j=0;j<limits.pebbles;j++){
      const s=(i+rnd())*8,off=(rnd()-.5)*6.1
      const a=land.at(s),x=a.x+a.rx*off,z=a.z+a.rz*off
      const r=land.nearest(x,z)
      if(!r||r.s>land.length+4||r.d>r.w+.54)continue
      const cut=smooth(.06,.65,Math.abs(r.d-.83)),side=smooth(1.3,2.5,r.d)
      const surface=land.surface(x,z,r),mud=surface?.mud||0,loose=surface?.loose||0
      if(surface?.bog>.42)continue
      const patch=noise(x*1.6,z*1.6)
      if(rnd()>(.23+.45*loose+.49*cut+.22*side+(patch-.5)*1.22)*(1-.88*mud))continue
      const size=.007+.013*loose+Math.pow(rnd(),3)*(.021+.054*loose+.046*cut+.042*side)
      const h=size*(.24+.51*rnd())
      const y=contactHeight(land,x,z)
      t.position.set(x,y-.08*h,z)
      t.rotation.set((rnd()-.5)*.58,rnd()*6.28,(rnd()-.5)*.55)
      t.scale.set(size,h,size*(.32+.61*rnd()))
      t.updateMatrix()
      const f=(.028+.206*rnd()**1.55)*(.76+patch*.46)
      const warm=rnd()-.3-.4*loose
      color.setRGB(f*(1.1+.36*warm),f,f*(.96-.48*warm))
      stones.push([t.matrix.clone(),color.clone()])
    }
    sections.set(i,stones)
    return stones
  }
  let last=-100
  return (x,z)=>{
    const i=Math.floor((land.nearest(x,z,true).s+4)/8)
    if(i===last)return
    last=i
    let n=0
    for(let j=i-(light?3:5);j<=i+(light?2:4);j++)for(const [m,c] of strip(j)){
      mesh.setMatrixAt(n,m)
      mesh.setColorAt(n++,c)
    }
    for(const key of sections.keys())if(Math.abs(key-i)>9)sections.delete(key)
    mesh.count=n
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
}
