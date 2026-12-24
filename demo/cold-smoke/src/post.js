// HDR frame: optional MSAA (desktop) -> speed blur from depth (the bike and rider are masked out) -> bloom -> sun glare -> grade.
import * as THREE from '../vendor/three.module.min.js';
import { fsMat, pass, IS_MOBILE, hasFloatRT } from './bake.js';
const v = value => ({ value });
export class Post {
  constructor(r) {
    this.r = r; this.amount = 1; this.prev = new THREE.Matrix4(); this.first = true;
    this.floatOK = hasFloatRT(r);
    const ldr = this.floatOK ? 0 : 1;
    this.mBlur = fsMat(`uniform highp sampler2D t,tD; uniform mat4 Pi,Vi,PV0; uniform float k,radial; uniform vec2 px;
      float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){ vec4 c0=texture(t,vUv); float d=texture(tD,vUv).x; vec4 p=Pi*vec4(vec3(vUv,d)*2.-1.,1.); p=Vi*vec4(p.xyz/p.w,1.); vec4 q=PV0*p; vec2 vel=(vUv-(q.xy/q.w*.5+.5))*k; vel+=(vUv-.5)*dot(vUv-.5,vUv-.5)*radial; float L=length(vel/px); vel*=min(1.,46./max(L,1e-3)); L=min(L,46.); float mask=c0.a; vel*=mask;
        if(L*mask<1.){ o=c0; return; } vec4 s=vec4(c0.rgb,1.); float j=ign(gl_FragCoord.xy)-.5; int n=int(clamp(L*.4,4.,13.)); for(int i=0;i<n;i++){ vec2 u=vUv+vel*((float(i)+.5+j)/float(n)-.5); vec4 q=texture(t,u); float w=step(.5,q.a); s+=vec4(min(q.rgb,vec3(30.))*w,w); } o=vec4(s.rgb/s.a,c0.a); }`,
      { t: v(null), tD: v(null), Pi: v(new THREE.Matrix4()), Vi: v(new THREE.Matrix4()), PV0: v(new THREE.Matrix4()), k: v(1), radial: v(0), px: v(new THREE.Vector2()) });
    this.mDown = fsMat(`uniform highp sampler2D t; uniform vec2 px; uniform float first,uLDR; vec3 g(vec2 q){ vec3 c=min(texture(t,vUv+q*px).rgb,vec3(60.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=uLDR>.5?smoothstep(.75,1.4,l):smoothstep(1.2,3.4,l)/(1.+l*.06); } return c; } void main(){ o=vec4((g(vec2(0.))*4.+(g(vec2(-1.))+g(vec2(1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.)))*2.+g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))/16.,1.); }`, { t: v(null), px: v(new THREE.Vector2()), first: v(0), uLDR: v(ldr) });
    this.mUp = fsMat(`uniform highp sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) c+=texture(t,vUv+vec2(float(i),float(j))*px).rgb*(2.-abs(float(i)))*(2.-abs(float(j))); o=vec4(c/16.,1.); }`, { t: v(null), px: v(new THREE.Vector2()) }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mOut = fsMat(`uniform highp sampler2D t,tB; uniform vec2 px,sunUv; uniform float ex,bl,seed,sunV,night,fade,frost,hurt,asp,uLDR;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
      vec3 tone(vec3 x){ x=max(x,0.); vec3 a=x*(x*2.35+.045),b=x*(x*2.30+.62)+.155; return a/b; }
      void main(){ vec2 q=vUv-.5; float r2=dot(q*vec2(asp,1.),q*vec2(asp,1.)); vec2 ca=q*r2*.0042; vec3 c=texture(t,vUv).rgb; c.r=texture(t,vUv+ca).r; c.b=texture(t,vUv-ca).b;
        vec3 n=texture(t,vUv+vec2(px.x,0.)).rgb+texture(t,vUv-vec2(px.x,0.)).rgb+texture(t,vUv+vec2(0.,px.y)).rgb+texture(t,vUv-vec2(0.,px.y)).rgb; vec3 sh=c+(c-n*.25)*.28; c=clamp(sh,min(c,n*.25)*.8,max(c,n*.25)*1.2);
        c+=texture(tB,vUv).rgb*bl;
        if(sunV>.01){ vec2 s=(vUv-sunUv)*vec2(asp,1.); float D=length(s); c+=vec3(1.,.72,.42)*sunV*(.16/(1.+D*D*26.)+.05*exp(-D*2.2)); vec2 g=(vUv-(1.-sunUv))*vec2(asp,1.); c+=vec3(.25,.45,.7)*sunV*.035*smoothstep(.12,.10,length(g)); c+=vec3(.9,.45,.2)*sunV*.03*smoothstep(.05,.04,length(g+q*.7)); }
        c*=uLDR>.5?mix(1.3,1.5,night):ex; c*=1.-r2*.30; c=tone(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,mix(1.12,1.18,night)); c=mix(c*vec3(.965,.99,1.06),c*vec3(1.03,1.,.965),smoothstep(.1,.75,l)); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.22);
        float fr=smoothstep(.30,.95,r2*1.5+.35*frost-.25+.18*h(floor(vUv*vec2(asp,1.)*340.)))*frost; c=mix(c,vec3(.86,.92,.98),fr*.75); c=mix(c,vec3(.93,.96,1.),hurt);
        c+=(h(gl_FragCoord.xy)-.5)*.016; o=vec4(c*fade,1.); }`,
      { t: v(null), tB: v(null), px: v(new THREE.Vector2()), sunUv: v(new THREE.Vector2()), ex: v(1), bl: v(.10), seed: v(0), sunV: v(0), night: v(0), fade: v(1), frost: v(0), hurt: v(0), asp: v(1.6), uLDR: v(ldr) });
  }
  resize(w, h, samples = 4) {
    w = Math.max(2, w | 0); h = Math.max(2, h | 0); if (this.w === w && this.h === h) return; this.w = w; this.h = h; [this.rt, this.b, ...(this.m || [])].forEach(t => t?.dispose());
    const rtType = this.floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const useSamples = (IS_MOBILE || !this.floatOK) ? 0 : samples;
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: rtType, samples: useSamples }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const o = { type: rtType, depthBuffer: false }; this.b = new THREE.WebGLRenderTarget(w, h, o); this.m = []; for (let i = 1; i < 7; i++) this.m.push(new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), o));
  }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.rt); r.render(scene, cam); let src = this.rt.texture;
    const u = this.mBlur.uniforms, PV = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (this.first) { this.prev.copy(PV); this.first = false; }
    if (this.amount > 0) { u.t.value = src; u.tD.value = this.rt.depthTexture; u.Pi.value.copy(cam.projectionMatrixInverse); u.Vi.value.copy(cam.matrixWorld); u.PV0.value.copy(this.prev); u.k.value = this.amount; u.px.value.set(1 / this.w, 1 / this.h); pass(r, this.mBlur, this.b); src = this.b.texture; }
    this.prev.copy(PV);
    let s = src, sw = this.w, sh = this.h; this.m.forEach((t, i) => { const d = this.mDown.uniforms; d.t.value = s; d.px.value.set(1 / sw, 1 / sh); d.first.value = i ? 0 : 1; pass(r, this.mDown, t); s = t.texture; sw = t.width; sh = t.height; });
    const auto = r.autoClear; r.autoClear = false; for (let i = this.m.length - 1; i > 0; i--) { const d = this.mUp.uniforms; d.t.value = this.m[i].texture; d.px.value.set(1 / this.m[i].width, 1 / this.m[i].height); pass(r, this.mUp, this.m[i - 1]); } r.autoClear = auto;
    const q = this.mOut.uniforms; q.t.value = src; q.tB.value = this.m[0].texture; q.px.value.set(1 / this.w, 1 / this.h); q.asp.value = this.w / this.h; q.seed.value = (q.seed.value + .37) % 10; pass(r, this.mOut, null);
  }
}
