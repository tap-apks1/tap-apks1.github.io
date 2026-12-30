import * as T from 'three'

// Occlusion from the actual depth of branches, tyres and road gravel. Work
// in linear light, then send the combined image through the display transform.
export function optics(renderer,camera,scene,samples){
  const size=new T.Vector2()
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  const pass=new T.Scene(),clip=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const mist={value:0}
  const material=new T.ShaderMaterial({
    uniforms:{fogColor:{value:scene.fog.color},mist,basis:{value:camera.matrixWorld},frame:{value:target.texture},depthBuffer:{value:target.depthTexture},
      invProj:{value:camera.projectionMatrixInverse},size:{value:size}},
    vertexShader:`
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D frame,depthBuffer;
      uniform mat4 invProj;
      uniform vec2 size;
      uniform float mist;
      uniform vec3 fogColor;
      uniform mat4 basis;
      vec3 viewPoint(vec2 uv){
        vec4 v=invProj*vec4(uv*2.-1.,textureLod(depthBuffer,uv,0.).r*2.-1.,1.);
        return v.xyz/v.w;
      }
      vec3 derivative(vec3 p,vec2 stepUV){
        vec3 pos=viewPoint(vUv+stepUV)-p,neg=p-viewPoint(vUv-stepUV);
        return abs(pos.z)<abs(neg.z)?pos:neg;
      }
      float obscurance(vec3 p){
        float depth=-p.z;
        if(depth>74.)return 0.;
        vec3 dx=derivative(p,vec2(1./size.x,0.));
        vec3 dy=derivative(p,vec2(0.,1./size.y));
        vec3 n=normalize(cross(dx,dy));
        float phi=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec2 dir=vec2(cos(phi),sin(phi));
        float radius=min(84.,.54*size.y/max(depth,.1));
        float bias=.0009*depth+.001;
        float sum=0.;
        for(int i=0;i<18;i++){
          float t=(float(i)+.5)/18.;
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
          vec3 v=viewPoint(vUv+dir*(1.9+radius*t*t)/size)-p;
          float d2=dot(v,v);
          sum+=max(0.,(dot(v,n)-bias)*inversesqrt(d2+.00001)-.052)*max(0.,1.-1.56*d2);
        }
        return min(.55,sum*.111)*(1.-smoothstep(29.,74.,depth));
      }
      void main(){
        vec3 p=viewPoint(vUv);
        vec3 c=texture2D(frame,vUv).rgb;
        c*=1.-obscurance(p);
        if(-p.z>800.){
          vec3 ray=normalize(mat3(basis)*p);
          // Join the far ridge to the atmosphere without whitening overhead cloud.
          float horizon=1.-smoothstep(.035,.36,ray.y);
          c=mix(c,fogColor,clamp((.71+.23*mist)*horizon+.30*mist,0.,.96));
        }
        c=mix(c,c*vec3(.958,1.,1.04),.52);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  pass.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
  renderer.info.autoReset=false
  return (reflection)=>{
    mist.value=T.MathUtils.clamp((scene.fog.density-.007)*36,0,1)
    renderer.info.reset()
    renderer.getDrawingBufferSize(size)
    if(target.width!==size.x||target.height!==size.y)target.setSize(size.x,size.y)
    renderer.setRenderTarget(target)
    // Draw reflections first, with the previous shadow atlas. This avoids
    // a second shadow-map pass on distant stretches and under the tree canopy.
    if(reflection)reflection()
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(pass,clip)
  }
}
