import {light, limits} from './quality.js'
import {buildPatch} from './patch.js'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

export async function materials(scene) {
  const loader=new T.TextureLoader().setPath('./public/textures/'),hdr=new HDRLoader().setPath('./public/textures/')
  const maps={},blue=hdr.loadAsync('blue.hdr'),sky=hdr.loadAsync('sky.hdr'), light=hdr.loadAsync('ibl.hdr')
  await Promise.all(['gravel','clay','clay_n','mud','rock','needles','cover','rock_n','gravel_n','mud_n'].map(async name=>{
    const tex=await loader.loadAsync(name+'.jpg')
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=/gravel|clay|mud/.test(name)?limits.aniso:Math.min(limits.aniso,3)
    if(!name.endsWith('_n'))tex.colorSpace=T.SRGBColorSpace
    maps[name]=tex
  }))
  const env=await light
  env.mapping=T.EquirectangularReflectionMapping
  scene.environment=env
  scene.environmentIntensity=.48
  scene.background=await sky
  scene.background.mapping=T.EquirectangularReflectionMapping
  scene.backgroundIntensity=.52
  scene.backgroundRotation.y=1.7
  const skies=[scene.background,await blue]
  skies[1].mapping=T.EquirectangularReflectionMapping
  const wetness={value:0},snow={value:0}
  const contact=new T.Vector4(),shape=new T.Vector2()
  const ground=new T.MeshStandardMaterial({roughness:.92})
  ground.onBeforeCompile=shader=>{
    for(const [k,v] of Object.entries(maps))shader.uniforms['t_'+k]={value:v}
    const {shade,shadeCoords}=ground.userData.forest
    shader.uniforms.shade={value:shade}
    shader.uniforms.shadeCoords={value:shadeCoords}
    shader.uniforms.wake={value:ground.userData.tracks.tex}
    shader.uniforms.bounds={value:ground.userData.tracks.bounds}
    shader.uniforms.wetness=wetness
    shader.uniforms.snow=snow
    shader.uniforms.tunnelSpan={value:ground.userData.tunnel}
    shader.uniforms.contact={value:contact}
    shader.uniforms.shape={value:shape}
    shader.vertexShader='attribute vec4 lane; attribute vec4 valley; varying vec4 vBank; attribute float damp; varying float vMud; varying vec4 vLane; varying vec3 vWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vWorld=position;vBank=valley;vLane=lane;vMud=damp;`)
    shader.fragmentShader=`
      varying vec3 vWorld;
      varying vec4 vBank;
      uniform vec2 tunnelSpan;
      varying vec4 vLane;
      varying float vMud;
      uniform sampler2D wake;
      uniform vec3 bounds;
      uniform float wetness, snow;
      uniform sampler2D t_gravel,t_clay,t_clay_n,t_mud,t_cover,t_rock,t_needles,t_rock_n,t_gravel_n,t_mud_n;
      uniform sampler2D shade;
      uniform vec3 shadeCoords;
      uniform vec4 contact;
      uniform vec2 shape;
      float hashLand(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float nLand(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hashLand(i),hashLand(i+vec2(1,0)),f.x),mix(hashLand(i+vec2(0,1)),hashLand(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vWorld.xz;
      vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix);
      float slope=1.-max(wn.y,0.);
      float layer=nLand(p*.51), fine=nLand(p*3.4), broad=nLand(p*.116);
      float rd=vLane.x-vLane.z+.53*(layer-.5)+.27*(fine-.5)+.34*(broad-.5);
      float tracks=abs(vLane.x-.81+.08*sin(vLane.y*.59)+.11*(layer-.5));
      float gravel=1.-smoothstep(-.34,.48,rd);
      float ruts=1.-smoothstep(.105,.405,tracks+.125*(fine-.5));
      float soil=nLand(p*1.9+vec2(19.,62.));
      float packedBand=smoothstep(.15,.58,.54*broad+.46*layer);
      vec2 wc=(p-bounds.xy)/bounds.z;
      float stamp=texture2D(wake,clamp(wc,.001,.999)).r;
      stamp*=1.-smoothstep(.36,.49,max(abs(wc.x-.5),abs(wc.y-.5)));
      float humidity=smoothstep(.31,.87,layer*.33+fine*.18+broad*.49);
      float silt=smoothstep(.17,.87,vMud+.28*(soil-.5)+.25*(fine-.5));
      float wet=gravel*clamp(.72*silt+wetness*(.52+.36*humidity+.18*ruts),0.,1.);
      float dark=smoothstep(.25,.82,layer*.61+.33*broad+.17*fine-.085*ruts);
      vec2 tuv=p*.46,muv=mat2(.86,.51,-.51,.86)*p*.585;
      vec2 cuv=p*.31+vec2(.042*layer,.018*fine);
      vec3 dust=texture2D(t_gravel,tuv).rgb;
      vec3 dirt=vec3(dot(dust,vec3(.35,.5,.15)))*vec3(1.09,.89,.64);
      vec3 stones=texture2D(t_mud,muv).rgb;
      stones=mix(stones,vec3(dot(stones,vec3(.35,.5,.15))),.65)*vec3(1.07,1.,.86);
      vec3 clay=texture2D(t_clay,cuv).rgb*vec3(1.14,2.14,3.29);
      vec3 road=mix(dirt,stones,.4+.46*dark)*(.53+layer*.38+broad*.36);
      road=mix(road,clay,.86*silt);
      road*=1.-(.09+.15*silt)*ruts*(.42+.58*packedBand)-.36*wet;
      road*=1.-.47*stamp;
      wet=min(1.,wet+stamp*.27);
      // A patchy, colder grey shoulder and a warmer packed clay centre.
      float wash=smoothstep(.37,.83,broad*.42+soil*.24+layer*.34);
      road*=mix(vec3(.85,.89,.88),vec3(1.18,1.05,.86),wash);
      road*=mix(vec3(1.),vec3(.7,.68,.56),smoothstep(-.96,.22,rd)*.85);
      float sprout=smoothstep(.27,.68,broad*.4+layer*.36+fine*.14+.1*vLane.w);
      float cliff=smoothstep(.104,.415,slope+.15*(layer-.5)+.08*(fine-.5));
      vec3 pine=texture2D(t_needles,p*.236).rgb*vec3(.68,.71,.73);
      vec3 moss=texture2D(t_cover,p*.31).rgb*vec3(.83,1.48,1.7);
      vec3 base=mix(pine,moss,sprout)*(.31+.36*broad+.22*layer);
      vec2 ru=vWorld.zy*.234;
      vec2 rv=vWorld.xy*.234;
      float ax=smoothstep(.26,.67,abs(wn.x));
      vec3 rock=mix(texture2D(t_rock,rv).rgb,texture2D(t_rock,ru).rgb,ax)*vec3(.46,.60,.74);
      vec3 fracture=mix(texture2D(t_rock,rv*2.18).rgb,texture2D(t_rock,ru*2.18).rgb,ax);
      rock*=vec3(.54,.63,.69)+fracture*2.48;
      rock*=mix(vec3(.61,.74,.52),vec3(1.17,1.11,.94),smoothstep(.29,.71,layer*.49+fine*.13+broad*.38));
      float riverbed=smoothstep(.06,.94,vBank.x+.19*(fine-.5));
      float soak=riverbed*smoothstep(-.34,.13,vBank.y+.12*(layer-.5));
      vec3 shingle=mix(stones,dirt,.38+.45*broad)*vec3(.99,1.07,1.23)*(.64+.55*layer+.32*soil);
      float alpine=smoothstep(2020.,2410.,vWorld.y+126.*(broad-.5))*(1.-cliff);
      vec3 meadow=mix(vec3(.085,.105,.038),vec3(.32,.258,.112),.56*layer+.44*broad);
      base=mix(base,meadow*(.32+.60*fine+1.32*moss),.87*alpine);
      base=mix(base,shingle,riverbed);
      road=mix(road,road*vec3(.97,1.06,1.23),riverbed);
      vec3 land=mix(mix(base,rock,cliff),road,gravel);
      land*=1.-.46*soak;
      wet=max(wet,soak*.9);
      float loose=smoothstep(.08,.95,vBank.z+.14*(fine-.5));
      float bog=smoothstep(.08,.94,vBank.w+.16*(soil-.5));
      vec3 shale=texture2D(t_gravel,tuv*.51).rgb;
      land=mix(land,shale*vec3(.86,.97,1.08)*(.73+.67*fine)*(1.-.28*ruts-.4*wet-.33*stamp),loose);
      float grooves=ruts*(.6+.4*soil);
      vec3 sludge=vec3(.078,.033,.012)*(.34+.97*layer+.37*fine)*(1.-.46*grooves-.45*stamp);
      land=mix(land,sludge,bog);
      wet=max(wet,bog*(.81+.17*grooves));
      float roof=smoothstep(tunnelSpan.x-1.,tunnelSpan.x+7.,vLane.y)*(1.-smoothstep(tunnelSpan.y-7.,tunnelSpan.y+1.,vLane.y))*(1.-smoothstep(3.,4.,vLane.x));
      float blanket=snow*(1.-roof)*(1.-smoothstep(.16,.62,slope))*(1.-.68*riverbed)*(1.-.89*bog);
      blanket*=max(0.,1.-gravel*(.12+.47*grooves+.69*stamp));
      land=mix(land,vec3(.68,.76,.83)*(.72+.25*layer+.08*fine),blanket);
      wet*=1.-blanket;
      // Analytic tyre and chassis occlusion supplements overcast shadow maps.
      vec2 dp=p-contact.xy;
      vec2 local=abs(vec2(dot(dp,contact.zw),dot(dp,vec2(contact.w,-contact.z))))/max(shape,vec2(.001));
      vec2 tyre=(local-vec2(shape.x<.5?0.:.75,.653))*vec2(shape.x<.5?2.:3.9,5.4);
      float occlusion=1.-.82*exp(-dot(local*local,local*local)*.72);
      occlusion*=1.-.91*exp(-dot(tyre,tyre)*.52);
      vec2 sc=(p-shadeCoords.xy)/shadeCoords.z;
      land*=mix(texture2D(shade,sc).r,1.,smoothstep(.41,.5,max(abs(sc.x-.5),abs(sc.y-.5))));
      diffuseColor.rgb=land;
    `).replace('#include <opaque_fragment>',`
      float bore=smoothstep(tunnelSpan.x-1.,tunnelSpan.x+7.,vLane.y)*(1.-smoothstep(tunnelSpan.y-7.,tunnelSpan.y+1.,vLane.y))*(1.-smoothstep(3.,4.,vLane.x));
      float forward=dot(dp,vec2(contact.w,-contact.z));
      float beam=smoothstep(.4,4.,forward)*(1.-smoothstep(5.,23.,forward))*(1.-smoothstep(.67,1.57,abs(dot(dp,contact.zw))/(.87+.15*max(0.,forward))));
      outgoingLight=mix(outgoingLight,outgoingLight*.24+land*vec3(1.07,1.,.8)*beam,bore);
      outgoingLight*=occlusion*(1.-.39*stamp);
      #include <opaque_fragment>
    `).replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=mix(.96-gravel*(.08*humidity+.05*ruts),.245,wet);
    `).replace('#include <normal_fragment_maps>',`
      vec2 norm=mix(texture2D(t_gravel_n,tuv).xy,texture2D(t_mud_n,muv).xy,.4+.46*dark)*2.-1.;
      norm=mix(norm,texture2D(t_clay_n,cuv).xy*2.-1.,silt);
      vec2 rockN=mix(texture2D(t_rock_n,rv).xy,texture2D(t_rock_n,ru).xy,ax)*2.-1.;
      vec3 bump=mix(vec3(norm.x,0.,norm.y)*.88,vec3(rockN.x*(1.-ax),rockN.y,rockN.x*ax)*.89,cliff);
      normal=normalize(normal+(viewMatrix*vec4(bump*(1.-wet*.64)*(1.-blanket*.78),0.)).xyz);
    `)
  }
  return {maps,ground,contact,shape,skies,wetness,snow}
}

// The first ring is generated on entry, with prefetch extending far beyond
// the visible road. Each worker has only one outstanding task, so a jump to
// another pass immediately abandons the old queue. Release evicted GPU buffers.
export function buildGround(scene,land,mat){
  const live=new Map(),pending=new Set(),pool=[]
  let jobs=[],cx=Infinity,cz=Infinity
  const distance=(X,Z)=>(X+48-cx)**2+(Z+48-cz)**2
  function insert(id,X,Z,data){
    if(live.has(id)||distance(X,Z)>(light?530:980)**2)return
    const geo=new T.BufferGeometry()
    for(const [attr,arr,n] of [['position',data.p,3],['normal',data.n,3],
      ['valley',data.v,4],['lane',data.a,4],['damp',data.m,1]]){
      geo.setAttribute(attr,new T.BufferAttribute(arr,n))
    }
    geo.setIndex(new T.BufferAttribute(data.i,1))
    const mesh=new T.Mesh(geo,mat)
    mesh.receiveShadow=true
    mesh.visible=distance(X,Z)<(light?360:720)**2
    scene.add(mesh)
    live.set(id,{mesh,X,Z})
  }
  function dispatch(){
    for(const w of pool){
      if(w.busy!==null)continue
      while(jobs.length){
        const task=jobs.pop()
        if(live.has(task.id)||pending.has(task.id))continue
        pending.add(task.id)
        w.busy=task.id
        w.postMessage(task)
        break
      }
    }
  }
  for(let i=0;i<(light?1:2);i++){
    let w
    try{w=new Worker(new URL('./patch-worker.js',import.meta.url),{type:'module'})}catch{break}
    w.busy=null
    w.onmessage=({data:{id,X,Z,mesh}})=>{
      pending.delete(id)
      w.busy=null
      insert(id,X,Z,mesh)
      dispatch()
    }
    w.onerror=e=>{
      console.error('Terrain worker:',e.message)
      pending.delete(w.busy)
      pool.splice(pool.indexOf(w),1)
      w.terminate()
      cx=Infinity
    }
    w.postMessage({source:land.source})
    pool.push(w)
  }
  function stream(x,z){
    if((cx-x)**2+(cz-z)**2<25**2)return
    cx=x;cz=z
    for(const [id,{mesh,X,Z}] of live){
      const d=distance(X,Z)
      if(d>(light?530:980)**2){
        scene.remove(mesh);mesh.geometry.dispose();live.delete(id)
      }else mesh.visible=d<(light?360:720)**2
    }
    jobs=[]
    const a=96*Math.floor(x/96),b=96*Math.floor(z/96)
    for(let X=a-1056;X<=a+1056;X+=96)for(let Z=b-1056;Z<=b+1056;Z+=96){
      const d=distance(X,Z),id=X*65536+Z
      if(d>(light?465:860)**2||live.has(id))continue
      if(d<(light?155:234)**2||!pool.length)insert(id,X,Z,buildPatch(land,X,Z))
      else if(!pending.has(id))jobs.push({id,X,Z,d})
    }
    jobs.sort((a,b)=>b.d-a.d)
    dispatch()
  }
  stream.stats=()=>({tiles:live.size,pending:pending.size,queued:jobs.length,workers:pool.length})
  return stream
}
