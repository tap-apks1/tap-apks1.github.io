// One-off GPU bakes: ground heights (read back for the physics), normals + sun shadow + sky visibility, snow and rock detail tiles.
import * as THREE from '../vendor/three.module.min.js';
import { NR, NC, HC, D0, TROWS, courseTable, uOf, nOf, cxAt, clamp } from './course.js';
import { NOISE, GROUND } from './glsl.js';
export const GL3 = THREE.GLSL3;
export const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const VS = 'out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
export const fsMat = (frag, uniforms = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: GL3, vertexShader: VS, fragmentShader: 'precision highp float; precision highp int; in vec2 vUv; layout(location=0) out vec4 o;\n' + frag, uniforms, depthTest: false, depthWrite: false, ...o });
export function pass(r, mat, target) { quad.material = mat; r.setRenderTarget(target); r.render(scene, cam); }
const idle = () => new Promise(res => setTimeout(res, 0));

const floatCache = new WeakMap();
export function hasFloatRT(r) {
  if (floatCache.has(r)) return floatCache.get(r);
  const gl = r.getContext();
  let ok = false;
  try {
    if (gl && gl.getExtension('EXT_color_buffer_float')) {
      const tex = gl.createTexture(), fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 4, 4, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb);
      gl.deleteTexture(tex);
    }
  } catch (_) { ok = false; }
  floatCache.set(r, ok);
  return ok;
}

const IS_LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
export function floatDataTex(data, w, h) {
  const t = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.FloatType);
  t.internalFormat = 'R32F';
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

export async function bakeFloatRGBA8(r, w, h, frag, uniforms, stripsN = 1, progress = null, label = '') {
  const gl = r.getContext();
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
  const pack = `vec4 _packF(float v){ uint b=floatBitsToUint(v); return vec4(float(b&255u)/255.,float((b>>8u)&255u)/255.,float((b>>16u)&255u)/255.,float((b>>24u)&255u)/255.); }\n`;
  const mat = fsMat(pack + frag, uniforms);
  if (stripsN > 1) {
    const auto = r.autoClear; r.autoClear = false; rt.scissorTest = true;
    for (let k = 0; k < stripsN; k++) {
      const a = Math.floor(h * k / stripsN), b = Math.floor(h * (k + 1) / stripsN);
      rt.scissor.set(0, a, w, b - a);
      pass(r, mat, rt); gl.flush(); progress?.(label, (k + 1) / stripsN); await idle();
    }
    rt.scissorTest = false; r.autoClear = auto;
  } else {
    pass(r, mat, rt); gl.flush();
  }
  const u8 = new Uint8Array(w * h * 4), rows = Math.min(256, h);
  r.setRenderTarget(rt);
  for (let y = 0; y < h; y += rows) {
    const k = Math.min(rows, h - y);
    gl.readPixels(0, y, w, k, gl.RGBA, gl.UNSIGNED_BYTE, u8.subarray(y * w * 4, (y + k) * w * 4));
    if (stripsN > 1) { progress?.('Reading the mountain', y / h); await idle(); }
  }
  r.setRenderTarget(null);
  rt.dispose(); mat.dispose();
  if (IS_LE) return new Float32Array(u8.buffer);
  const out = new Float32Array(w * h), dv = new DataView(u8.buffer);
  for (let i = 0; i < out.length; i++) out[i] = dv.getFloat32(i * 4, true);
  return out;
}

export function bakeFloatRGBA8Sync(r, w, h, frag, uniforms) {
  const gl = r.getContext();
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
  const pack = `vec4 _packF(float v){ uint b=floatBitsToUint(v); return vec4(float(b&255u)/255.,float((b>>8u)&255u)/255.,float((b>>16u)&255u)/255.,float((b>>24u)&255u)/255.); }\n`;
  const mat = fsMat(pack + frag, uniforms);
  pass(r, mat, rt); gl.flush();
  const u8 = new Uint8Array(w * h * 4);
  r.setRenderTarget(rt);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, u8);
  r.setRenderTarget(null);
  rt.dispose(); mat.dispose();
  if (IS_LE) return new Float32Array(u8.buffer);
  const out = new Float32Array(w * h), dv = new DataView(u8.buffer);
  for (let i = 0; i < out.length; i++) out[i] = dv.getFloat32(i * 4, true);
  return out;
}

export async function bake(r, sunDir, progress, rockPhoto) {
  const tCourse = new THREE.DataTexture(courseTable(), NR, TROWS, THREE.RGBAFormat, THREE.FloatType);
  tCourse.internalFormat = 'RGBA32F';
  tCourse.minFilter = THREE.NearestFilter;
  tCourse.magFilter = THREE.NearestFilter;
  tCourse.generateMipmaps = false;
  tCourse.needsUpdate = true;
  const floatOK = hasFloatRT(r), pack8 = floatOK ? 0 : 1;
  const rtType = floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const aniso = Math.min(4, r.capabilities.getMaxAnisotropy?.() || 1);
  const out = { tCourse, floatOK, pack8 };

  const strips = async (mat, rt, n, label) => {
    const gl = r.getContext(), auto = r.autoClear; r.autoClear = false; rt.scissorTest = true;
    for (let k = 0; k < n; k++) {
      const a = Math.floor(rt.height * k / n), b = Math.floor(rt.height * (k + 1) / n); rt.scissor.set(0, a, rt.width, b - a);
      pass(r, mat, rt); gl.flush(); progress?.(label, (k + 1) / n); await idle();
    }
    rt.scissorTest = false; r.autoClear = auto;
  };

  // heights: packed IEEE-754 float into RGBA8 so readPixels works on 100% of WebGL2 devices without R32F FBOs
  const heights = await bakeFloatRGBA8(
    r, NC, NR,
    NOISE + GROUND + `void main(){ float n=floor(gl_FragCoord.x)-${HC}.,d=floor(gl_FragCoord.y)+(${D0}.); float u=uOf(n); float sp=max(1.,abs(uOf(abs(n)+1.)-abs(u))); o=_packF(ground(vec2(crow(d,0).x+u,-d),sp)); }`,
    { tCourse: { value: tCourse } },
    48, progress, 'Raising the mountain'
  );
  const tHeight = floatDataTex(heights, NC, NR);
  out.tHeight = tHeight; out.heights = heights;

  // surface: normal xz, sun visibility, sky visibility
  const nRT = new THREE.WebGLRenderTarget(NC, Math.ceil(NR / 2), { type: rtType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: aniso });
  await strips(fsMat(NOISE + GROUND + `uniform highp sampler2D tH; uniform vec3 S; uniform float uP8;
    float H(vec2 p){ float d=-p.y,r=clamp(d-(${D0}.),0.,${NR - 1}.-.001),n=clamp(nOf(p.x-crow(d,0).x)+${HC}.,0.,${NC - 1}.-.001); ivec2 i=ivec2(int(n),int(r)); vec2 f=fract(vec2(n,r));
      return mix(mix(texelFetch(tH,i,0).x,texelFetch(tH,i+ivec2(1,0),0).x,f.x),mix(texelFetch(tH,i+ivec2(0,1),0).x,texelFetch(tH,i+ivec2(1,1),0).x,f.x),f.y); }
    void main(){ float n=floor(gl_FragCoord.x)-${HC}.,d=floor(gl_FragCoord.y)*2.+(${D0}.); float u=uOf(n),sp=max(.5,abs(uOf(abs(n)+.5)-abs(u))); vec2 p=vec2(crow(d,0).x+u,-d);
      float e=max(.6,sp*.7); float hx=ground(p+vec2(e,0),sp)-ground(p-vec2(e,0),sp),hz=ground(p+vec2(0,e),sp)-ground(p-vec2(0,e),sp); vec3 N=normalize(vec3(-hx,2.*e,-hz));
      float h=H(p),sh=1.; float jt=h21(ivec2(gl_FragCoord.xy)); float t=1.5+jt; vec2 sd=normalize(S.xz); float tn=S.y/length(S.xz);
      for(int i=0;i<28;i++){ float y=h+.25+t*tn; float q=H(p+sd*t); sh=min(sh,.5+(y-q)/(.8+t*.030)); if(sh<0.||t>2600.) break; t+=2.5+t*.11; }
      sh=clamp(sh,0.,1.); sh=sh*sh*(3.-2.*sh);
      float ao=0.; for(int k=0;k<6;k++){ float a=(float(k)+jt)*1.0471975; vec2 D=vec2(cos(a),sin(a)); float m=0.,s=2.; for(int i=0;i<6;i++){ m=max(m,(H(p+D*s)-h-.1)/s); s*=2.4; } ao+=1.-m/sqrt(1.+m*m); } ao/=6.;
      o=uP8>.5?vec4(N.x*.5+.5,N.z*.5+.5,sh,ao):vec4(N.x,N.z,sh,ao); }`, { tCourse: { value: tCourse }, tH: { value: tHeight }, S: { value: sunDir }, uP8: { value: pack8 } }), nRT, 48, 'Setting the evening sun');
  out.tSurf = nRT.texture;

  // tiling snow detail: slope xy, height, crust
  const tile = (size, frag, u = {}) => { const t = new THREE.WebGLRenderTarget(size, size, { type: rtType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, depthBuffer: false, anisotropy: aniso }); pass(r, fsMat(NOISE + frag, { ...u, uP8: { value: pack8 } }), t); return t.texture; };
  out.tSnow = tile(512, `uniform float uP8;
    float hs(vec2 p){ float w=pn(p*4.,4)*.5+pn(p*9.+3.,9)*.25; float s=0.,a=.5; vec2 q=vec2(p.x+w*.10,p.y);
      s+=.55*pow(1.-abs(pn(vec2(q.x*6.,q.y*22.+w*3.),22*3)),3.)*0.; float r=pn(vec2(q.x*5.,q.y*5.),5); s+=r*.8; s+=.42*pn(q*13.,13); s+=.25*pn(q*31.,31)+.16*pn(q*67.,67)+.10*pn(q*131.,131)+.075*pn(q*257.,257); return s; }
    void main(){ float e=1./512.; float h=hs(vUv),dx=(hs(vUv+vec2(e,0.))-hs(vUv-vec2(e,0.)))/(2.*e),dy=(hs(vUv+vec2(0.,e))-hs(vUv-vec2(0.,e)))/(2.*e),cr=.5+.5*pn(vUv*17.+4.,17); o=uP8>.5?vec4(clamp(dx/12.+.5,0.,1.),clamp(dy/12.+.5,0.,1.),clamp(h/3.,0.,1.),cr):vec4(dx,dy,h,cr); }`);
  out.tRock = tile(512, `uniform float uP8;
    uniform sampler2D tP; float rs(vec2 p){ float s=0.,w=0.; for(int i=0;i<5;i++){ float l=dot(textureLod(tP,p,float(i)).rgb,vec3(.33,.45,.22)),k=float(i)*.55+.5; s+=l*k; w+=k; } return clamp((s/w-.12)*1.5,0.,1.2); }
    void main(){ vec2 q=vUv; float e=1./512.; float h=rs(q),dx=(rs(q+vec2(e,0.))-rs(q-vec2(e,0.)))/(2.*e)*.5,dy=(rs(q+vec2(0.,e))-rs(q-vec2(0.,e)))/(2.*e)*.5,n=.5+.5*pn(q*9.,9); o=uP8>.5?vec4(clamp(dx/8.+.5,0.,1.),clamp(dy/8.+.5,0.,1.),clamp(h/1.5,0.,1.),n):vec4(dx,dy,h,n); }`, { tP: { value: rockPhoto } });
  r.setRenderTarget(null);

  // CPU-side ground lookups, matching the drawn mesh
  const hAtRow = (row, n) => { const i = n | 0, q = row * NC + i; return heights[q] + (heights[q + 1] - heights[q]) * (n - i); };
  out.height = (x, z) => { const f = clamp(-z - D0, 0, NR - 1.001), i = f | 0, k = f - i, n = clamp(nOf(x - cxAt(-z)) + HC, 0, NC - 1.001); return hAtRow(i, n) * (1 - k) + hAtRow(i + 1, n) * k; };
  out.normal = (x, z, v = new THREE.Vector3(), e = .7) => v.set(out.height(x - e, z) - out.height(x + e, z), 2 * e, out.height(x, z - e) - out.height(x, z + e)).normalize();
  const sl = Math.hypot(sunDir.x, sunDir.z), sx = sunDir.x / sl, sz = sunDir.z / sl, tn = sunDir.y / sl;
  out.sunAt = (x, y, z) => { let s = 1; for (let t = 2; t < 2200; t += 1 + t * .1) { s = Math.min(s, .5 + (y + t * tn - out.height(x + sx * t, z + sz * t)) / (.8 + t * .03)); if (s < 0) return 0; } return clamp(s, 0, 1); };
  return out;
}
