import {light, limits} from './quality.js'
import * as T from 'three'
import {mix,clamp,random} from './land.js'

// Rain lives in a rolling 30 m volume. Translating the viewer doesn't translate
// nearby streaks. Wind is a meteorological bearing measured clockwise from N.
function precipitation(scene){
  const seeds=[],parts=[]
  for(let i=0;i<9200;i++){
    for(const j of [0,1]){
      seeds.push(random(i,31),random(i,18),random(i,64))
      parts.push(j,random(i,15))
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
  geo.setAttribute('part',new T.Float32BufferAttribute(parts,2))
  const uniforms={time:{value:0},rain:{value:0},draft:{value:new T.Vector2()}}
  const lines=new T.LineSegments(geo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`attribute vec2 part;uniform float time,rain;uniform vec2 draft;varying float alpha;
    void main(){
      vec3 volume=vec3(31.,14.,31.);
      vec3 velocity=vec3(draft.x,-8.-part.y*3.6,draft.y);
      vec3 p=(fract(position+(velocity*time-cameraPosition)/volume)-.5)*volume;
      p+=velocity*part.x*(.008+.012*rain);
      vec4 mv=viewMatrix*vec4(p+cameraPosition,1.);
      alpha=(.085+.26*rain)*(.24+.76*part.x)*smoothstep(.55,2.5,-mv.z)*(1.-smoothstep(8.,16.,length(p)));
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.64,.75,.82,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
}`
  }))
  lines.renderOrder=3;lines.frustumCulled=false;scene.add(lines)
  return (w,t)=>{
    lines.visible=w.rain>0
    if(!lines.visible)return
    geo.setDrawRange(0,Math.floor(9200*w.rain)*2)
    uniforms.rain.value=w.rain
    uniforms.time.value=t
    const direction=w.dir*Math.PI/180
    uniforms.draft.value.set(-Math.sin(direction),Math.cos(direction)).multiplyScalar(Math.min(7,w.wind)*.63)
  }
}

// A toroidal cloud keeps the flakes fixed in world space as the camera moves.
// Only the seeds are stored. Flakes drift and tumble independently on the GPU.
function snowfall(scene,renderer){
  const count=15700,seed=new Float32Array(3*count)
  for(let i=0;i<seed.length;i++)seed[i]=random(i,714)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(seed,3))
  const uniforms={clock:{value:0},drift:{value:new T.Vector2()},pixels:{value:720},strength:{value:0}}
  const snow=new T.Points(geo,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`uniform float clock,pixels,strength;uniform vec2 drift;
    varying float alpha,aspect;
    void main(){
      vec3 box=vec3(33.,22.,33.);
      float size=fract(position.x*77.+position.z*35.);
      float phase=clock*(1.3+.85*size)+position.y*151.;
      vec3 wind=vec3(drift.x,-.75-size*.96,drift.y);
      vec3 pos=position*box+clock*wind;
      pos.xz+=vec2(sin(phase),cos(phase*.71))*(.11+.13*size);
      vec3 local=mod(pos-mod(cameraPosition,box)+box*.5,box)-box*.5;
      vec3 eye=mat3(viewMatrix)*local;
      float d=length(local);
      float flicker=.5+.5*sin(phase*2.3);
      aspect=1.+.57*flicker;
      float scale=pixels*projectionMatrix[1][1]*(.007+.018*size*size);
      gl_PointSize=clamp(scale/max(-eye.z,.45),1.5,13.);
      float fade=1.-smoothstep(.69,1.,max(max(abs(local.x),abs(local.z))/16.5,abs(local.y)/11.));
      alpha=fade*smoothstep(.65,2.4,d)*(.43+.32*size+.19*flicker)*(.66+.34*strength);
      gl_Position=projectionMatrix*vec4(eye,1.);
    }`,
    fragmentShader:`varying float alpha,aspect;
    void main(){
      vec2 uv=(gl_PointCoord-.5)*2.;
      uv.x*=aspect;
      float r=dot(uv,uv);
      if(r>1.)discard;
      gl_FragColor=vec4(1.13,1.24,1.34,alpha*(1.-smoothstep(.04,1.,r)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>

    }`
  }))
  snow.name='Snowfall'
  snow.frustumCulled=false;snow.visible=false;snow.renderOrder=4
  scene.add(snow)
  return (w,t,amount)=>{
    snow.visible=amount>.001
    if(!snow.visible)return
    geo.setDrawRange(0,Math.floor(count*amount))
    uniforms.clock.value=t
    uniforms.pixels.value=renderer.domElement?.height||720
    uniforms.strength.value=amount
    const bearing=w.dir*Math.PI/180
    uniforms.drift.value.set(-Math.sin(bearing),Math.cos(bearing)).multiplyScalar(Math.min(6,w.wind)*.36)
  }
}

export function atmosphere(scene,renderer,sun,hemi,mat,forest){
  const rain=precipitation(scene),flakes=snowfall(scene,renderer)
  const wintry=new T.Color(0xd5e1eb)
  const clear=new T.Color(0xffedce),day=new T.Color(0xfff8f3),overcast=new T.Color(0xe1edff)
  const blue=new T.Color(0xb8d4f6),fog=new T.Color(0xb2c1ca),haze=new T.Color(0x95a7b4)
  return (w,t,shelter=0)=>{
    const snow=clamp(w.snow||0)
    const shade=clamp(w.cloud*.91+w.rain*.37+w.fog*.24+snow*.24)
    sun.color.lerpColors(clear,day,shade)
    sun.intensity=mix(3.36,.94,shade)
    sun.shadow.radius=1.35+4.1*shade
    sun.shadow.intensity=mix(.98,.7,shade)
    hemi.color.lerpColors(blue,overcast,shade)
    hemi.intensity=mix(.83,1.34,shade)
    scene.environmentIntensity=.46+.15*shade
    scene.background=mat.skies[shade<.53?1:0]
    scene.backgroundIntensity=shade<.53?.57:.72-.28*w.rain
    scene.backgroundRotation.y=1.7+t*Math.min(8,w.wind)*.00046
    scene.fog.color.lerpColors(fog,haze,w.rain).lerp(wintry,snow)
    scene.fog.density=(light?.0038:.0021)+shade*.00145+.0034*w.rain+.031*w.fog*w.fog+.0038*snow
    renderer.toneMappingExposure=1.055+.099*shade-.18*w.rain-.052*snow
    mat.wetness.value=w.wet
    if(mat.snow)mat.snow.value=snow
    forest.wind?.(t,w.wind,w.dir)
    rain(shelter?{...w,rain:w.rain*(1-shelter)}:w,t)
    flakes(w,t,snow*(1-shelter))
  }
}
