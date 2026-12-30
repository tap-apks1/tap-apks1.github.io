import {light, limits} from './quality.js'
import * as T from 'three'

// A continuous, lower-resolution version of the same survey sits behind
// the streamed patches. On clear days this preserves multiple ridge lines.
export function ridges(scene,land){
  const {step,x0,z0,width,height}=land.data.dem
  const stride=light?5:3,nx=Math.floor((width-1)/stride)+1,nz=Math.floor((height-1)/stride)+1
  const vertices=new Float32Array(nx*nz*3),indices=[]
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const k=j*nx+i,x=x0+i*stride*step,z=z0+j*stride*step
    vertices.set([x,land.sample(x,z)-land.originHeight,z],k*3)
    if(i&&j)indices.push(k-nx-1,k-1,k-nx,k-1,k,k-nx)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(vertices,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const density={value:.002}
  const mat=new T.ShaderMaterial({
    uniforms:{air:{value:scene.fog.color},density},
    vertexShader:`
      varying vec3 n,offset;
      void main(){
        n=normal;
        vec3 p=position;
        float d=distance(p.xz,cameraPosition.xz);
        p.y-=(1.-smoothstep(400.,870.,d))*135.+13.;
        offset=p-cameraPosition;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform vec3 air;
      uniform float density;
      varying vec3 n,offset;
      void main(){
        float d=length(offset);
        if(d<550.)discard;
        float exposure=max(0.,dot(normalize(n),normalize(vec3(.49,.82,-.38))));
        float visibility=clamp(1.-(density-.002)*280.,0.,1.);
        float haze=mix(.072,.39,visibility)*exp(-d*.00047);
        vec3 rock=mix(vec3(.044,.073,.084),vec3(.151,.195,.155),exposure);
        vec3 c=mix(air,rock,haze);
        float nearHaze=1.-exp(-d*d*density*density);
        c=mix(mix(rock,air,nearHaze),c,smoothstep(800.,1560.,d));
        gl_FragColor=vec4(mix(c,air,smoothstep(4750.,5650.,d)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>

      }`
  })
  const mesh=new T.Mesh(geo,mat);mesh.name='遠山'
  scene.add(mesh)
  return ()=>{density.value=scene.fog.density}
}
