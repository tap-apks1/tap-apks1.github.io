import {channel} from './channel.js'
import * as T from 'three'
import {models} from './specs.js'
import {clamp} from './land.js'

// One mirrored pass for the pocket of water nearest to the camera. Other
// patches sample the same overcast or sunny sky as the distant mountains.
export function water(scene,camera,renderer,land){
  const mirror=new T.PerspectiveCamera()
  const target=new T.WebGLRenderTarget(704,416,{type:T.HalfFloatType})
  const projection=new T.Matrix4(),plane=new T.Plane(),q=new T.Vector4(),clip=new T.Vector4()
  const look=new T.Vector3(),up=new T.Vector3(0,1,0)
  const surfaces=new T.Group()
  scene.add(surfaces)
  const ripples=Array.from({length:12},()=>new T.Vector4(0,0,-10,0))
  let index=0,before=0
  const common={mistDensity:{value:0},mistColor:{value:scene.fog.color},ripples:{value:ripples},time:{value:0},rain:{value:0},sky:{value:scene.background},exposure:{value:1},
    mirror:{value:target.texture},reproj:{value:projection},eye:{value:new T.Vector3()}}
  const disk=new T.CircleGeometry(1,64)
  disk.rotateX(-Math.PI/2)
  function surfaceMaterial(river=false){
    const material=new T.ShaderMaterial({
      defines:river?{RIVER:1}:{},
      uniforms:{...common,localMirror:{value:false}},
      transparent:true,depthWrite:false,
      vertexShader:`
        varying vec3 world;
        varying vec2 radial;
        #ifdef RIVER
          attribute vec3 current;
          varying vec3 flow;
        #endif
        void main(){
          #ifdef RIVER
            flow=current;
          #endif
          vec4 w=modelMatrix*vec4(position,1.);
          radial=position.xz;
          world=w.xyz;
          gl_Position=projectionMatrix*viewMatrix*w;
        }
      `,
      fragmentShader:`
        uniform float time,rain,exposure,mistDensity;
        uniform vec3 mistColor;
        uniform vec4 ripples[12];
        uniform vec3 eye;
        uniform mat4 reproj;
        uniform sampler2D sky,mirror;
        uniform bool localMirror;
        varying vec3 world;
        varying vec2 radial;
        float hash(vec2 p){
          vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
          v+=dot(v,v.yzx+33.33);
          return fract((v.x+v.y)*v.z);
        }
        #ifdef RIVER
          varying vec3 flow;
          float waveNoise(vec2 p){
            vec2 id=floor(p),a=fract(p);
            a=a*a*(3.-2.*a);
            return mix(mix(hash(id),hash(id+vec2(1.,0.)),a.x),mix(hash(id+vec2(0.,1.)),hash(id+1.),a.x),a.y);
          }
        #endif
        vec2 ring(vec2 p){
          vec2 id=floor(p);
          float h=hash(id),age=fract(h*7.+time*1.55);
          vec2 dv=fract(p)-.5+.23*(vec2(h,hash(id+11.))-.5);
          float r=length(dv);
          float wave=r-.348*age;
          return dv/max(.001,r)*sin(137.*wave)*exp(-abs(wave)*33.)*(1.-age)*step(h,rain);
        }
        void main(){
          vec2 x=world.xz;
          vec2 drops=ring(x*2.7)+ring(2.3*x+7.241);
          float edge=length(radial);
          float foam=hash(floor(x*135.));
          vec2 n=vec2(sin(x.x*18.+x.y*12.+time*1.76),sin(x.y*33.+time*2.+sin(x.x*17.)));
          vec2 wiggle=(.0011+.0035*rain)*n+.103*drops+.0017*(foam-.5);
          #ifdef RIVER
            edge=flow.z;
            vec2 dir=flow.xy;
            vec2 u=x-dir*time*.69;
            float curl=waveNoise(u*1.4);
            vec2 q=u*vec2(3.1,5.5)+.51*curl;
            float eddy=waveNoise(q);
            float veil=waveNoise(q*2.9+dir*time*.6);
            float riffle=smoothstep(.57,.91,.46*curl+.34*eddy+.2*veil);
            wiggle+=.067*(vec2(eddy,veil)-.5)+.03*(curl-.5)+.017*n;
            wiggle+=.075*riffle*(vec2(veil,eddy)-.3);
          #endif
          float crest=0.;
          for(int i=0;i<12;i++){
            vec4 wake=ripples[i];
            float age=time-wake.z;
            if(age<1.35){
              vec2 off=x-wake.xy;
              float r=length(off)+.013*sin(x.x*54.+cos(x.y*21.));
              float phase=r-.91*age;
              float mag=wake.w*exp(-abs(phase)*8.1-age*1.47);
              wiggle+=off/max(.001,r)*mag*sin(phase*45.)*.19;
              crest+=mag*(.35+.65*foam);
            }
          }
          vec3 ray=normalize(world-eye);
          vec3 N=normalize(vec3(wiggle.x,1.,wiggle.y));
          vec3 R=reflect(ray,N);
          float alpha=1.-smoothstep(.79,.999,edge);
          float F=.078+.71*pow(1.-max(.0,dot(-ray,N)),4.5);
          vec2 uv=vec2(.5+atan(R.z,R.x)*.15915494,.5+asin(clamp(R.y,-1.,1.))*.31831);
          vec3 col=min(texture2D(sky,uv).rgb*exposure,vec3(1.24));
          float haze=smoothstep(.08,.48,R.y);
          col*=mix(.18,.64,haze)*(.84+.16*foam);
          if(localMirror){
            vec4 m=reproj*vec4(world,1.);
            vec2 st=.5+.5*m.xy/m.w+wiggle*.45;
            vec2 fade=smoothstep(vec2(.47),vec2(.5),abs(st-.5));
            vec3 direct=texture2D(mirror,clamp(st,.001,.999)).rgb;
            float softness=smoothstep(10.,32.,length(world-eye));
            #ifdef RIVER
              softness=smoothstep(30.,107.,length(world-eye));
            #endif
            col=mix(direct*mix(.9,.54,softness),col,max(softness,max(fade.x,fade.y)));
          }
          vec3 bed=vec3(.083,.052,.032)*(.76+.3*edge+.18*foam);
          vec3 result=mix(bed,col,min(.92,F+.058))+.19*length(drops)+.22*min(crest,1.);
          #ifdef RIVER
            alpha=1.-smoothstep(.84,1.08,edge);
            vec3 jade=mix(vec3(.052,.166,.156),vec3(.173,.249,.214),edge*.8+.2*curl);
            result=mix(jade,col,clamp(F+.26,.29,.91))+.16*length(drops)+.35*min(crest,1.);
            result+=vec3(.79,.9,.97)*(riffle*(.053+.33*veil)+.24*smoothstep(.82,.96,veil)*eddy);
          #endif
          float hazeDepth=mistDensity/max(gl_FragCoord.w,.0001);
          result=mix(result,mistColor,1.-exp(-hazeDepth*hazeDepth));
          #ifdef RIVER
            gl_FragColor=vec4(result,alpha*min(.97,.56+.48*F+.18*riffle+.34*crest));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>

          #else
            gl_FragColor=vec4(result,alpha*(.77+.22*F)*(1.-smoothstep(64.,98.,length(world-eye))));
          #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>

        }`
    })
    return material
  }
  const stream=new T.Mesh(channel(land),surfaceMaterial(true))
  stream.renderOrder=1
  surfaces.add(stream)
  const pools=land.basins.filter(p=>p.depth).map(b=>{
    const m=new T.Mesh(disk,surfaceMaterial())
    m.position.set(b.x,b.level,b.z)
    m.rotation.y=-Math.atan2(b.rz,b.rx)
    m.scale.set(1.19*b.b,1,1.19*b.a)
    m.renderOrder=1
    surfaces.add(m)
    return m
  })
  const frustum=new T.Frustum(),vp=new T.Matrix4()
  function update(t,w,x,z,heading,type){
    if(t-before>.095&&w.water>.04&&Math.abs(w.speed)>1){
      const {track,wb}=models[type]
      const f=Math.sin(heading),g=Math.cos(heading)
      for(const side of track?[-.5,.5]:[0])for(const a of [-.5,.5]){
        const u=x+f*wb*a+g*track*side,v=z-g*wb*a+f*track*side
        if(land.surface(u,v)?.water>.14)ripples[index++%12].set(u,v,t,Math.min(1,Math.abs(w.speed)*.15))
      }
      before=t
    }
    common.mistDensity.value=scene.fog.density
    common.time.value=t;common.rain.value=w.rain
    common.sky.value=scene.background
    common.exposure.value=scene.backgroundIntensity
    common.eye.value.copy(camera.position)
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    let nearest=null,best=34
    for(const m of pools){
      m.material.uniforms.localMirror.value=false
      const dist=m.position.distanceTo(camera.position)
      m.visible=dist<106&&camera.position.y>m.position.y
      if(m.visible&&dist<best&&frustum.intersectsObject(m)){nearest=m;best=dist}
    }
    stream.material.uniforms.localMirror.value=false
    const reach=land.river(camera.position.x,camera.position.z)
    if(reach.d<71&&camera.position.y>reach.level)nearest=stream
    if(!nearest)return
    return ()=>{
      const h=nearest===stream?reach.level:nearest.position.y
      mirror.copy(camera)
      mirror.position.y=2*h-camera.position.y
      camera.getWorldDirection(look);look.y*=-1
      mirror.up.copy(up).applyQuaternion(camera.quaternion)
      mirror.up.y*=-1
      mirror.lookAt(look.add(mirror.position))
      mirror.updateMatrixWorld()
      // Oblique near plane clips the underside of the terrain.
      plane.set(up,-h+.004).applyMatrix4(mirror.matrixWorldInverse)
      clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
      const pm=mirror.projectionMatrix.elements
      q.set((Math.sign(clip.x)+pm[8])/pm[0],(Math.sign(clip.y)+pm[9])/pm[5],-1,(1+pm[10])/pm[14])
      clip.multiplyScalar(2/clip.dot(q))
      pm[2]=clip.x;pm[6]=clip.y;pm[10]=clip.z+1;pm[14]=clip.w
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
      projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
      nearest.material.uniforms.localMirror.value=true
      surfaces.visible=false
      renderer.shadowMap.autoUpdate=false
      renderer.setRenderTarget(target)
      renderer.render(scene,mirror)
      renderer.shadowMap.autoUpdate=true
      surfaces.visible=true
    }
  }
  return update
}

// Short ballistic droplets leave each tyre independently. Patches are sampled
// at the contact points, including when crossing a puddle diagonally in reverse.
export function spray(scene,land){
  const n=1450,geo=new T.BufferGeometry(),pos=new Float32Array(n*3),attr=new Float32Array(n*3)
  const vel=new Float32Array(n*3),floor=new Float32Array(n)
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('drop',new T.BufferAttribute(attr,3))
  const cloud=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 drop;varying vec3 d;
    void main(){d=drop;vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;gl_PointSize=clamp(drop.y/max(.3,-p.z),1.,35.);}`,
    fragmentShader:`varying vec3 d;
    void main(){vec2 uv=gl_PointCoord-.5;float a=length(vec2((uv.x+uv.y*(d.z-.39))*1.62,uv.y));
      vec3 c=mix(vec3(.081,.043,.021),vec3(.46,.44,.41),d.z);
      gl_FragColor=vec4(c,(1.-smoothstep(.15,.5,a))*min(1.,d.x*5.)*.77);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
}`
  }))
  cloud.frustumCulled=false;cloud.renderOrder=2;scene.add(cloud)
  let next=0
  const rand=Math.random
  return (dt,w,x,z,heading,type)=>{
    const {wb,track}=models[type]
    const v=Math.abs(w.speed||0)+Math.min(7,w.spin||0)
    if(w.speed==null){attr.fill(0);cloud.visible=false;return}
    if(v>1.4&&(w.mud>.01||w.wet>.3||w.water>.01)){
      const f=Math.sin(heading),g=Math.cos(heading),dir=Math.sign(w.speed)||1
      for(const axle of [-.5,.5])for(const side of [-1,1]){
        const xx=x+axle*wb*f+side*g*.5*track,zz=z-axle*wb*g+side*f*.5*track
        const patch=land.surface(xx,zz),level=patch?.water||0
        const count=dt*v*(level*63+(patch?.mud||0)*3+(patch?.bog||0)*11+w.wet*.8)*(track?1:.6)
        const y=level>.24?patch.pool.level:land.terrain(xx,zz)
        for(let j=rand();j<count;j++){
          const i=next++%n,k=i*3
          const lateral=side*(.34+rand()*2.69)*(.4+.8*level),back=dir*(rand()-.14)*v*.55
          floor[i]=y-.035
          pos[k]=xx+side*g*.1;pos[k+2]=zz+side*f*.1;pos[k+1]=y+.058
          vel[k]=lateral*g-back*f;vel[k+2]=lateral*f+back*g
          vel[k+1]=(.38+rand()**1.55)*Math.min(4,v*.43)*(.32+.68*level+.54*(patch?.bog||0))
          attr[k]=.68;attr[k+1]=5+rand()**3*(level?34:14+15*(patch?.bog||0));attr[k+2]=level*(.16+.84*rand())
        }
      }
    }
    let any=false
    for(let i=0;i<n;i++){
      const k=3*i
      if(attr[k]<=0)continue
      vel[k+1]-=9.81*dt
      pos[k]+=vel[k]*dt;pos[k+1]+=vel[k+1]*dt;pos[k+2]+=vel[k+2]*dt
      attr[k]=pos[k+1]<floor[i]?0:clamp(attr[k]-dt)
      any=true
    }
    cloud.visible=any
    if(any)geo.attributes.position.needsUpdate=geo.attributes.drop.needsUpdate=true
  }
}
