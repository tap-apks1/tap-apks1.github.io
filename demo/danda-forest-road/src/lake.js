import * as T from 'three'
import {random,noise} from './land.js'

// Cut the plane just beyond the bank. The ground itself determines the precise
// waterline. Use lake-local coordinates so sub-centimetre ripples stay stable.
function surface(lake,cx,cz){
  const {x0,x1,z0,z1}=lake.bounds
  const p=[],d=[],idx=[],known=new Map()
  function vertex(x,z){
    const k=(x-x0)+(z-z0)*(x1-x0+1)
    if(known.has(k))return known.get(k)
    const n=d.length
    known.set(k,n)
    d.push(-lake(x,z).d)
    p.push(x-cx,0,z-cz)
    return n
  }
  for(let x=x0+40;x<x1-40;x+=2)for(let z=z0+40;z<z1-40;z+=2){
    if(lake(x+1,z+1).d>3)continue
    const a=vertex(x,z),b=vertex(x,z+2),c=vertex(x+2,z),e=vertex(x+2,z+2)
    idx.push(a,b,c,b,e,c)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('inland',new T.Float32BufferAttribute(d,1))
  geo.setIndex(idx)
  return geo
}

// Warm straw tips and water-darkened cobbles along the alpine meadow edge.
function sedges(scene,land){
  const {x0,x1,z0,z1}=land.lake.bounds
  const pos=[],col=[],rock=new T.DodecahedronGeometry(1).attributes.position
  function vertex(x,y,z,c,k){pos.push(x,y,z);col.push(c[0]*k,c[1]*k,c[2]*k)}
  for(let i=x0+43;i<x1-43;i++)for(let j=z0+43;j<z1-43;j++){
    if(Math.abs(land.lake(i,j).d)>6)continue
    const rand=k=>random(i,j,k)
    const x=i+rand(1),z=j+rand(2),d=land.lake(x,z).d
    if(d<-.38||d>4.4||(land.nearest(x,z)?.d??99)<3.3)continue
    const y=land.terrain(x,z),patch=noise(x*.19,z*.15)
    if(d<1.5&&rand(9)<.18+.39*patch){
      const r=.056+rand(12)**4*.43
      const a=.52+rand(10)*.44, c=[.18,.166,.14]
      for(let q=0;q<rock.count;q++){
        const u=rock.getX(q),v=rock.getY(q),w=rock.getZ(q)
        vertex(x+r*(u+.32*w),y+r*(v*.49+.1*w-.06),z+r*w*.86,c,a*(1+.4*v))
      }
    }
    if(d<.1||patch<.22||rand(3)<.24)continue
    const h=(.19+patch*.36)*(.56+.52*rand(4))
    const c=rand(7)>.48?[.39,.31,.11]:[.24,.22,.059]
    for(let k=0;k<17;k++){
      const angle=rand(k*3+30)*Math.PI*2,b=Math.sin(angle),a=Math.cos(angle)
      const r=.22*rand(k*3+31),w=.017+rand(k*3+32)*.014
      const tall=h*(1-.55*r/.22),u=x+a*r,v=z+b*r
      vertex(u-w*b,y-.1,v+w*a,c,.35)
      vertex(u+w*b,y-.1,v-w*a,c,.35)
      vertex(u+a*r+.057,y+tall,v+b*r,c,1.42)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.computeVertexNormals()
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.94}))
  m.receiveShadow=true
  m.name='七彩湖・草澤'
  scene.add(m)
}

export function lakeScene(scene,land,maps){
  const lake=land.lake
  if(!lake?.bounds)return ()=>{}
  const h=land.data.lakeLevel,{x0,x1,z0,z1}=lake.bounds
  const cx=.5*(x0+x1),cz=.5*(z0+z1)
  const target=new T.WebGLRenderTarget(896,512,{type:T.HalfFloatType})
  const uniforms={
    time:{value:0},rain:{value:0},wind:{value:new T.Vector2()},cloud:{value:0},
    sky:{value:scene.background},skyAngle:{value:0},exposure:{value:1},
    lakeMirror:{value:target.texture},reflecting:{value:false},reproj:{value:new T.Matrix4()},
    haze:{value:scene.fog.color},density:{value:0}
  }
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:true,
    vertexShader:`
      varying vec3 local;
      varying vec3 ray;
      varying float bank;
      attribute float inland;
      void main(){
        local=position;
        ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
        bank=inland;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 local;
      varying vec3 ray;
      varying float bank;
      uniform float time,rain,cloud,density,exposure,skyAngle;
      uniform vec2 wind;
      uniform vec3 haze;
      uniform mat4 reproj;
      uniform bool reflecting;
      uniform sampler2D sky,lakeMirror;
      float hash(vec2 x){
        vec3 p=fract(vec3(x.xyx)*vec3(.1031,.11369,.13787));
        p+=dot(p,p.yzx+19.19);
        return fract((p.x+p.y)*p.z);
      }
      float value(vec2 p){
        vec2 c=floor(p),a=fract(p);
        a=a*a*(3.-2.*a);
        return mix(mix(hash(c),hash(c+vec2(1,0)),a.x),mix(hash(c+vec2(0,1)),hash(c+1.),a.x),a.y);
      }
      vec2 ring(vec2 p){
        vec2 k=floor(p);
        float rand=hash(k),q=fract(time*1.65+rand*8.);
        vec2 r=fract(p)-.5+.21*(vec2(rand,hash(k+8.))-.5);
        float u=length(r),d=u-.377*q;
        return r/max(.001,u)*(1.-q)*step(rand,rain)*sin(d*147.)*exp(-abs(d)*33.);
      }
      void main(){
        vec2 p=local.xz;
        float dist=length(ray);
        vec2 breeze=wind*time*.062;
        float ripple=value(1.17*p-breeze);
        vec2 swells=vec2(value(p*.88+breeze*.7+32.),ripple)-.5;
        vec2 chop=vec2(value(p*vec2(2.7,5.3)-breeze),value(p*vec2(6.8,2.3)+breeze*1.2))-.5;
        vec2 drops=rain>.01?ring(p*2.7)+ring(p*2.1+34.):vec2(0.);
        float closeUp=1.-smoothstep(15.,88.,dist);
        vec2 slope=(swells+.78*chop*(.35+.65*closeUp))*(.012+.0038*length(wind));
        slope+=closeUp*(.07*drops+.0025*vec2(sin(p.x*27.+time),sin(p.y*31.-time+7.*ripple)));
        vec3 N=normalize(vec3(slope.x,1.,slope.y));
        vec3 V=normalize(-ray),R=reflect(-V,N);
        float facing=max(0.,dot(V,N));
        float fresnel=.135+.765*pow(1.-facing,4.);
        vec2 uv=vec2(.5+(atan(R.z,R.x)-skyAngle)*.15915494,.5+asin(clamp(R.y,-1.,1.))*.31831);
        vec3 reflected=min(texture2D(sky,vec2(fract(uv.x),uv.y)).rgb*exposure,vec3(1.5));
        reflected*=mix(.46,.94,smoothstep(.0,.22,R.y));
        if(reflecting){
          vec4 clip=reproj*vec4(local,1.);
          vec2 st=clip.xy/clip.w*.5+.5+slope*vec2(.67,1.28);
          vec2 edge=smoothstep(vec2(.477),vec2(.5),abs(st-.5));
          reflected=mix(texture2D(lakeMirror,clamp(st,.001,.999)).rgb,reflected,max(edge.x,edge.y));
        }
        float wash=bank+.42*(value(p*2.15)-.5);
        float depth=smoothstep(-.1,7.7,wash);
        vec3 shallows=mix(vec3(.18,.18,.086),vec3(.033,.157,.125),smoothstep(0.,2.1,wash));
        vec3 base=mix(shallows,vec3(.011,.065,.087),depth);
        base*=1.06-.36*cloud+.1*value(p*.14);
        vec3 result=mix(base,reflected*vec3(.76,.92,.98),fresnel);
        float sparkle=pow(max(0.,dot(R,normalize(vec3(27.,46.,-21.)))),920.);
        result+=vec3(1.,.87,.68)*sparkle*(1.-cloud)*4.7+.15*length(drops)*closeUp;
        float alpha=mix(.31,.998,smoothstep(-.36,2.9,wash));
        alpha*=smoothstep(-1.18,-.12,wash);
        if(alpha<.01)discard;
        result=mix(result,haze,1.-exp(-pow(density*dist,2.)));
        gl_FragColor=vec4(result,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>

      }
    `
  })
  const water=new T.Mesh(surface(lake,cx,cz),mat)
  water.name='七彩湖'
  water.position.set(cx,h,cz)
  water.renderOrder=1
  scene.add(water)
  sedges(scene,land)

  const mirror=new T.PerspectiveCamera(),up=new T.Vector3(0,1,0),look=new T.Vector3()
  const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4()
  const frustum=new T.Frustum(),vp=new T.Matrix4()
  const area=new T.Box3(new T.Vector3(x0+45,h-.1,z0+45),new T.Vector3(x1-45,h+.1,z1-45))
  return (t,w,camera,renderer)=>{
    uniforms.reflecting.value=false
    if(camera&&area.distanceToPoint(camera.position)>1050){water.visible=false;return}
    water.visible=true
    const angle=(w.dir||0)*Math.PI/180
    uniforms.time.value=t
    uniforms.cloud.value=w.cloud
    uniforms.rain.value=w.rain
    uniforms.wind.value.set(-Math.sin(angle),Math.cos(angle)).multiplyScalar(Math.min(w.wind,8))
    uniforms.sky.value=scene.background
    uniforms.skyAngle.value=scene.backgroundRotation.y
    uniforms.exposure.value=scene.backgroundIntensity
    uniforms.density.value=scene.fog.density
    if(!camera||!renderer||area.distanceToPoint(camera.position)>450||camera.position.y<=h+.08)return
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    if(!frustum.intersectsBox(area))return
    // Mirror the camera across the lake. Clip reflected terrain below the
    // water plane before drawing into the half-resolution linear HDR pass.
    return ()=>{
      mirror.copy(camera)
      mirror.position.y=2*h-camera.position.y
      camera.getWorldDirection(look)
      look.y*=-1
      mirror.up.copy(up).applyQuaternion(camera.quaternion)
      mirror.up.y*=-1
      mirror.lookAt(look.add(mirror.position))
      mirror.updateMatrixWorld()
      plane.set(up,-h+.013).applyMatrix4(mirror.matrixWorldInverse)
      clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
      const pm=mirror.projectionMatrix.elements
      q.set((Math.sign(clip.x)+pm[8])/pm[0],(Math.sign(clip.y)+pm[9])/pm[5],-1,(1+pm[10])/pm[14])
      clip.multiplyScalar(2/clip.dot(q))
      pm[2]=clip.x;pm[6]=clip.y;pm[10]=clip.z+1;pm[14]=clip.w
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
      water.updateMatrixWorld()
      uniforms.reproj.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse).multiply(water.matrixWorld)
      const auto=renderer.shadowMap.autoUpdate,original=renderer.getRenderTarget()
      water.visible=false
      try{
        renderer.shadowMap.autoUpdate=false
        renderer.setRenderTarget(target)
        renderer.render(scene,mirror)
        uniforms.reflecting.value=true
      }finally{
        renderer.setRenderTarget(original)
        renderer.shadowMap.autoUpdate=auto
        water.visible=true
      }
    }
  }
}
