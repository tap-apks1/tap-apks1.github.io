import * as T from 'three'

// Flexible route stakes, deliberately absent from the obstacle list. The paired
// posts tighten around the stream crossing to keep the submerged lane legible.
export function markers(scene,land){
  const stations=[90,102,114,126,135,141,147,153,159,165,171,177,183,189,198,210,222,234,246,258]
  const stakes=[]
  for(const ref of stations){
    const s=ref-162+land.crossing
    if(s<0)continue
    if(s>land.length)break
    const p=land.at(s)
    const edge=land.nearest(p.x,p.z).w+.6
    for(const side of [-1,1]){
      const x=p.x+p.rx*edge*side,z=p.z+p.rz*edge*side
      stakes.push({x,z,y:land.terrain(x,z)})
    }
  }
  if(!stakes.length)return
  const pose=new T.Matrix4()
  function bands(name,material,radius,intervals){
    const mesh=new T.InstancedMesh(new T.CylinderGeometry(radius,radius,1,10),material,
      stakes.length*intervals.length)
    mesh.name=name
    let i=0
    for(const {x,y,z} of stakes)for(const [a,b] of intervals){
      pose.makeScale(1,b-a,1).setPosition(x,y+(a+b)*.5,z)
      mesh.setMatrixAt(i++,pose)
    }
    mesh.receiveShadow=true
    mesh.castShadow=intervals.length===1
    scene.add(mesh)
  }
  bands('Ford stakes',new T.MeshStandardMaterial({
    color:0xff6610,emissive:0x601802,emissiveIntensity:.42,roughness:.47
  }),.049,[[-.23,1.31]])
  bands('Reflective sleeves',new T.MeshStandardMaterial({
    color:0xfffef4,emissive:0xfff5d7,emissiveIntensity:.25,roughness:.24
  }),.051,[[.61,.76],[1.03,1.19]])
}
