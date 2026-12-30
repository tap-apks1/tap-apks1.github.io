import {buildPatch} from './patch.js'
import {prepareLand} from './land.js'
let land
onmessage=({data})=>{
  if(data.source){
    const {data:route,dem,canopy}=data.source
    land=prepareLand(route,dem,canopy)
    return
  }
  const {id,X,Z}=data
  const mesh=buildPatch(land,X,Z)
  postMessage({id,X,Z,mesh},Object.values(mesh).map(a=>a.buffer))
}
