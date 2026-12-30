import {light, limits} from './quality.js'
import {ridges} from './ridges.js'
import {landmarks} from './landmarks.js'
import {lakeScene} from './lake.js'
import {bridge} from './bridge.js'
import {markers} from './markers.js'
import {tunnel} from './tunnel.js'
import {trackLayer} from './tracks.js'
import {water,spray} from './water.js'
import {atmosphere} from './air.js'
import {optics} from './optics.js'
import {presets} from './weather.js'
import {gravel} from './gravel.js'
import {isBike} from './specs.js'
import * as T from 'three'
import {pose} from './drive.js'
import {materials, buildGround} from './ground.js'
import {loadLand,smooth} from './land.js'
import {createFlora} from './flora.js'
import {scenery,roadside} from './country.js'
import {createVehicle} from './vehicles.js'
export async function stage(canvas,progress){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})
  if(!gl)throw new Error('此裝置無法啟用 WebGL 2。請開啟瀏覽器硬體加速，或換用新版瀏覽器。')
  const gpu=gl.getExtension('WEBGL_debug_renderer_info')
  if(gpu&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL))){
    throw new Error('請先開啟瀏覽器硬體加速，再重新載入遊戲。')
  }
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false})
  const hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'))
  const useEffects=!light&&hdr
  const samples=useEffects&&gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES).includes(4)?4:0
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.02
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.095,5800)
  const sun=new T.DirectionalLight(0xffedcc,2.84)
  sun.castShadow=true
  const shadow=sun.shadow
  shadow.mapSize.set(limits.shadow,limits.shadow)
  shadow.radius=2.8
  Object.assign(shadow.camera,{left:-25,right:25,bottom:-25,top:25,near:1,far:125})
  shadow.camera.updateProjectionMatrix()
  shadow.normalBias=.016;shadow.bias=-.00015
  const hemi=new T.HemisphereLight(0xd6e3f0,0x9f8465,.86)
  scene.add(hemi,sun,sun.target)
  scene.fog=new T.FogExp2(0xaabcc5,.0075)
  function resize(w,h){
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    const ratio=Math.min(devicePixelRatio,Math.sqrt(limits.pixels/(w*h)),limits.dpr)
    renderer.setDrawingBufferSize(w,h,ratio)
  }
  resize(canvas.clientWidth||innerWidth,canvas.clientHeight||innerHeight)
  const [land,mat,forest]=await Promise.all([loadLand(),materials(scene),createFlora(scene,samples>0),document.fonts.ready])
  const tracks=trackLayer()
  mat.ground.userData.tunnel=new T.Vector2(-200,-100)
  mat.ground.userData.tracks=tracks
  mat.ground.userData.forest=forest
  if(!hdr)scene.environment=null
  progress(52)
  await new Promise(requestAnimationFrame)
  const atmosphereDepth=ridges(scene,land)
  const ground=buildGround(scene,land,mat.ground)
  roadside(scene,land)
  const plantings=scenery(scene,land,mat.maps,forest)
  const piers=bridge(scene,land,mat.maps).concat(landmarks(scene,land,mat.maps))
  const updateLake=lakeScene(scene,land,mat.maps)
  if(land.crossing>=0)markers(scene,land)
  for(const span of land.tunnels)tunnel(scene,land,mat.maps,span)
  let last
  const woods={colliders:[],update(x,z){
    plantings.update(x,z)
    if(last!==plantings.colliders){
      last=plantings.colliders
      this.colliders=last.concat(piers)
    }
  }}
  const pebbles=gravel(scene,land)
  const reflect=water(scene,camera,renderer,land),splashes=spray(scene,land)
  const air=atmosphere(scene,renderer,sun,hemi,mat,forest),compose=useEffects?optics(renderer,camera,scene,samples):null
  const vehicles={}
  let state=presets.cloud,location,t=0,previous=0
  function draw(){
    const now=performance.now()
    const dt=state.dt??Math.min(.11,(now-previous)*.001)
    t+=dt;previous=now
    const here=land.nearest(location[0],location[1])
    const span=here&&land.bore(here.s,270)
    if(span)mat.ground.userData.tunnel.set(...span)
    else mat.ground.userData.tunnel.set(-200,-100)
    const shelter=span&&here&&here.d<3.25?smooth(span[0],span[0]+5,here.s)*(1-smooth(span[1]-5,span[1],here.s)):0
    air(state,t,shelter)
    atmosphereDepth()
    hemi.intensity*=1-.51*shelter
    scene.environmentIntensity*=1-.61*shelter
    tracks.update(state,...location)
    splashes(dt,state,...location)
    const reflection=updateLake(t,state,camera,renderer)||reflect(t,state,...location)
    if(!hdr)scene.background=scene.fog.color
    if(compose)compose(reflection)
    else renderer.render(scene,camera)
  }
  function vehicle(type){
    if(!vehicles[type]){
      // Each car owns its geometry, paint and decals. Bound GPU memory when browsing.
      const ids=Object.keys(vehicles)
      if(light&&ids.length>=2){
        const old=ids.find(k=>!vehicles[k].root.visible)||ids[0]
        const model=vehicles[old].root
        scene.remove(model)
        const dispose=new Set()
        model.traverse(o=>{
          if(o.geometry)dispose.add(o.geometry)
          for(const material of [o.material].flat())if(material){
            if(material.map)dispose.add(material.map)
            dispose.add(material)
          }
        })
        for(const item of dispose)item.dispose()
        delete vehicles[old]
      }
      vehicles[type]=createVehicle(type)
      scene.add(vehicles[type].root)
    }
    for(const [t,v] of Object.entries(vehicles))v.root.visible=t===type
    if(vehicles[type].root.userData.upper)vehicles[type].root.userData.upper.visible=true
    return vehicles[type]
  }
  function sync(x,y,z,heading,type){
    location=[x,z,heading,type]
    woods.update(x,z)
    ground(x,z)
    pebbles(x,z)
    mat.contact.set(x,z,Math.cos(heading),Math.sin(heading))
    if(type==='ranger')mat.shape.set(1.12,2.52)
    else if(!isBike(type)&&type!=='truck')mat.shape.set(1.11,2.24)
    else if(type==='truck')mat.shape.set(1.08,1.95)
    else mat.shape.set(.24,1.07)
    const i=Math.floor(x*3)/3,j=Math.floor(z*3)/3
    sun.position.set(i+27,y+46,j-21)
    sun.target.position.set(i,y,j)
  }
  function menuView(type,angle=0,width=innerWidth,height=innerHeight,station=0){
    const bike=isBike(type),v=vehicle(type),p=land.at(station||1)
    const heading=p.heading-(station>0?2.23:1.94)
    const {y,pitch,roll}=pose(land,type,p.x,p.z,heading)
    sync(p.x,y,p.z,heading,type)
    v.root.position.set(p.x,y,p.z)
    v.root.rotation.set(pitch,-heading,roll,'YXZ')
    v.update({speed:0,steer:-.07,lean:0,brake:false,dt:.033,time:0})
    const narrow=camera.aspect<1.04
    const a=heading-(bike?.99:.87)+angle
    const size=type==='ranger'?1.105:type==='gs'?1.14:type==='truck'?.905:1
    const dist=size*(bike?4.36:7.7)*(narrow?1.03:1)
    const targetY=y+(bike?.92:1.04)
    camera.position.set(p.x+Math.sin(a)*dist,y+(bike?1.08:1.45),p.z-Math.cos(a)*dist)
    camera.position.y=Math.max(land.terrain(camera.position.x,camera.position.z)+.46,camera.position.y)
    camera.lookAt(p.x,targetY,p.z)
    camera.fov=2*Math.atan(Math.max((bike?1.72*size:2.94*size)/(narrow?dist*.68:dist),(bike?2.82*size:5.19*size)*(narrow?.62:1)/(dist*camera.aspect)))*180/Math.PI
    camera.setViewOffset(width,height,narrow?0:-width*.196,narrow?height*.048:-height*.034,width,height)
    camera.updateProjectionMatrix()
  }
  progress(81)
  await new Promise(requestAnimationFrame)
  return {resize,ground,conditions(w){state=w},scene,renderer,camera,land,woods,sync,menuView,vehicle,sun,hemi,mat,draw}
}
