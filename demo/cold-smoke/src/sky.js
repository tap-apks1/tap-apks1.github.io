// Sky for two times of day (low evening sun, then blue night with aurora), baked to panoramas once and blended by uNight.
import * as THREE from '../vendor/three.module.min.js';
import { fsMat, pass, GL3, IS_MOBILE, hasFloatRT } from './bake.js';
import { NOISE } from './glsl.js';
export const SUN = new THREE.Vector3(.60, .262, -.80).normalize();
export const MOON = new THREE.Vector3(-.42, .5, -.62).normalize();
const PANO = `vec3 dirOf(vec2 uv){ float a=(uv.x-.5)*6.2831853,e=(uv.y-.5)*3.14159265; return vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e)); }`;
export function makeSky(r, U) {
  const floatOK = hasFloatRT(r), pack8 = floatOK ? 0 : 1, rtType = floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const maxTex = r.capabilities.maxTextureSize || 2048;
  const w = Math.min(IS_MOBILE ? 1536 : 3072, maxTex), h = Math.floor(w / 2);
  const rt = () => new THREE.WebGLRenderTarget(w, h, { type: rtType, wrapS: THREE.RepeatWrapping, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const day = rt(), night = rt();
  pass(r, fsMat(NOISE + PANO + `uniform vec3 S; uniform float uP8;
    void main(){ vec3 rd=dirOf(vUv); float y=max(rd.y,0.),c=max(dot(rd,S),0.); float hz=exp(-y*7.5),hz2=exp(-y*2.6);
      vec3 col=mix(vec3(.06,.19,.62),vec3(.30,.60,1.22),hz2); col=mix(col,vec3(1.05,1.12,1.32),hz*.85);
      col+=vec3(1.5,.72,.30)*pow(c,5.)*.30*hz2+vec3(1.9,1.15,.62)*pow(c,28.)*.55+vec3(2.6,1.9,1.2)*pow(c,260.)*1.3;
      col+=vec3(.62,.30,.20)*hz*pow(.5+.5*dot(normalize(rd.xz),normalize(S.xz)),2.)*.55;
      if(rd.y>.005){
        vec2 p=rd.xz/(rd.y+.10); vec2 q=mat2(.86,.5,-.5,.86)*p; vec2 w=vec2(fbm(q*.8+3.,4),fbm(q*.8+9.,4)); float a=fbm(vec2(q.x*.55,q.y*2.1)+w*1.5,7),b=fbm(q*1.7+w*2.2+5.,7);
        float m=smoothstep(-.05,.42,fbm(q*.33+1.7,4)+.10); float d=smoothstep(.0,.42,a*.9+b*.55+.05)*m; d*=smoothstep(.01,.14,rd.y);
        vec3 lit=mix(vec3(.72,.77,.90),vec3(2.4,1.65,1.12),pow(c,3.))+vec3(2.6,1.7,1.)*pow(c,22.); lit*=mix(1.05,.72,smoothstep(.1,.6,b+a)); col=mix(col,lit,d*.82);
        vec2 h=vec2(atan(rd.x,-rd.z)*3.2,rd.y*9.); float e=fbm(h*vec2(1.6,1.)+vec2(0.,2.),6)+.32-rd.y*4.6; float k=smoothstep(.05,.24,e)*smoothstep(-.01,.03,rd.y); vec3 cc=mix(vec3(.46,.53,.70),vec3(1.7,1.22,.92),clamp(smoothstep(.08,.45,e)*.45+pow(c,4.)*.8,0.,1.)); col=mix(col,cc,k*.72); }
      if(rd.y<0.) col=mix(col,vec3(.40,.47,.62),smoothstep(0.,-.2,rd.y)); o=vec4(uP8>.5?clamp(col*.25,0.,1.):col,1.); }`, { S: { value: SUN }, uP8: { value: pack8 } }), day);
  pass(r, fsMat(NOISE + PANO + `uniform vec3 M; uniform float uP8;
    void main(){ vec3 rd=dirOf(vUv); float y=max(rd.y,0.); vec3 col=mix(vec3(.012,.026,.075),vec3(.05,.10,.20),exp(-y*4.5)); float c=max(dot(rd,M),0.);
      if(rd.y>0.){ vec2 g=vec2(atan(rd.x,-rd.z)*220.,asin(rd.y)*220.); for(int k=0;k<2;k++){ vec2 q=g*(k==0?1.:2.3); ivec2 i=ivec2(floor(q)); vec2 j=h22(i+k*77); float s=h21(i+991); vec2 f=fract(q)-.15-.7*j; col+=smoothstep(.085,.0,length(f))*pow(s,k==0?70.:130.)*vec3(.9,1.,1.25)*2.*smoothstep(0.,.2,rd.y); }
        for(int k=0;k<3;k++){ float fk=float(k); vec2 p=rd.xz/(rd.y+.16)*.55; p=mat2(.9,.44,-.44,.9)*p; float w=fbm(p*vec2(.7,.5)+fk*7.3,5); float x=p.y+1.2+fk*.75+w*1.7; float band=exp(-pow(x*2.6,2.)); float ray=.55+.75*max(0.,gn(vec2(p.x*7.+w*9.,fk))+.25*gn(vec2(p.x*23.+w*20.,fk+4.)));
          col+=band*ray*mix(vec3(.05,.72,.42),vec3(.32,.20,.75),smoothstep(.25,.85,rd.y))*.52*smoothstep(.02,.22,rd.y)*(1.-.22*fk); } }
      col+=vec3(.55,.72,1.)*(pow(c,22.)*.045+pow(c,160.)*.16+smoothstep(.99955,.9997,c)*9.);
      if(rd.y<0.) col=vec3(.045,.075,.14); o=vec4(uP8>.5?clamp(col*.25,0.,1.):col,1.); }`, { M: { value: MOON }, uP8: { value: pack8 } }), night);
  r.setRenderTarget(null);
  U.tDay = { value: day.texture }; U.tNight = { value: night.texture };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ glslVersion: GL3, side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: U,
    vertexShader: 'out vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; }',
    fragmentShader: `precision highp float; in vec3 vD; layout(location=0) out vec4 o; uniform highp sampler2D tDay,tNight; uniform vec3 uSun; uniform float uNight,uCave,uPack8;
      void main(){ vec3 rd=normalize(vD); vec2 uv=vec2(atan(rd.x,-rd.z)/6.2831853+.5,asin(clamp(rd.y,-1.,1.))/3.14159265+.5); vec3 a=textureLod(tDay,uv,0.).rgb,b=textureLod(tNight,uv,0.).rgb; if(uPack8>.5){ a*=4.; b*=4.; } float c=dot(rd,uSun); a+=vec3(1.,.86,.66)*(smoothstep(.99978,.99992,c)*60.+pow(max(c,0.),1800.)*7.); o=vec4(mix(a,b,uNight),1.); }` }));
  dome.frustumCulled = false; dome.renderOrder = 5;
  return { dome };
}
