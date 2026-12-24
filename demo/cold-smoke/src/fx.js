// Loose snow: tracks pressed into the surface, powder thrown by skis and track, crystals in the air, and the avalanche.
import * as THREE from '../vendor/three.module.min.js';
import { NOISE, LIGHT, GROUND } from './glsl.js';
import { SHADE } from './terrain.js';
import { fsMat, pass, GL3 } from './bake.js';
import { cxAt, hAt, wAt, clamp, ss } from './course.js';
const V3 = THREE.Vector3, PRE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

export class Trail {
  constructor(r, U) {
    const o = { type: THREE.UnsignedByteType, format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false }; this.r = r; this.U = U; this.S = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ? 1024 : 2048; this.size = 90; this.a = new THREE.WebGLRenderTarget(this.S, this.S, o); this.b = this.a.clone(); this.c = new THREE.Vector2(1e6, 0); this.last = null;
    this.max = 64; this.pos = new Float32Array(this.max * 6 * 3); this.uv = new Float32Array(this.max * 6 * 3); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('q', new THREE.BufferAttribute(this.uv, 3)); this.n = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: GL3, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uTrail: U.uTrail }, vertexShader: 'in vec3 q; out vec3 vQ; uniform vec4 uTrail; void main(){ vQ=q; gl_Position=vec4((position.xz-uTrail.xy)/uTrail.z*2.,0.,1.); }', fragmentShader: `precision highp float; in vec3 vQ; layout(location=0) out vec4 o; void main(){ float a=abs(vQ.x),h; if(vQ.z>.5){ float lug=.72+.28*smoothstep(-.2,.5,sin(vQ.y*41.+a*2.)); h=smoothstep(1.,.72,a)*lug*.85; } else h=smoothstep(1.,.35,a)*(.55+.45*smoothstep(.0,.25,a)); o=vec4(h,0.,0.,1.); }` })); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.cam = new THREE.Camera();
    this.mShift = fsMat('uniform sampler2D t; uniform vec2 off; void main(){ vec2 u=vUv+off; o=(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec4(0.):texture(t,u); }', { t: { value: null }, off: { value: new THREE.Vector2() } }); this.clear();
  }
  clear() { this.last = null; const c = this.r.getClearColor(new THREE.Color()), al = this.r.getClearAlpha(); this.r.setClearColor(0, 0); for (const t of [this.a, this.b]) { this.r.setRenderTarget(t); this.r.clear(); } this.r.setRenderTarget(null); this.r.setClearColor(c, al); this.U.tTrail.value = this.a.texture; }
  lift() { this.last = null; }
  add(cs) { // cs: [{l:V3, r:V3, w, wide}]
    if (this.last) cs.forEach((c, i) => { const p = this.last[i]; if (this.n >= this.max) return; const k = this.n++ * 18, v = [[p.l, -1, p.s], [p.r, 1, p.s], [c.l, -1, c.s], [c.l, -1, c.s], [p.r, 1, p.s], [c.r, 1, c.s]]; v.forEach(([q, a, s], j) => { this.pos.set([q.x, 0, q.z], k + j * 3); this.uv.set([a, s, c.wide ? 1 : 0], k + j * 3); }); }); this.last = cs;
  }
  update(x, z) {
    const u = this.U.uTrail.value, tx = this.size / this.S; if (Math.hypot(x - this.c.x, z - this.c.y) > 13) { const nx = Math.round(x / tx) * tx, nz = Math.round(z / tx) * tx; this.mShift.uniforms.t.value = this.a.texture; this.mShift.uniforms.off.value.set((nx - this.c.x) / this.size, (nz - this.c.y) / this.size); pass(this.r, this.mShift, this.b);[this.a, this.b] = [this.b, this.a]; this.c.set(nx, nz); u.set(nx, nz, this.size, 0); this.U.tTrail.value = this.a.texture; }
    if (this.n) { this.g.setDrawRange(0, this.n * 6); this.g.attributes.position.needsUpdate = this.g.attributes.q.needsUpdate = true; const a = this.r.autoClear; this.r.autoClear = false; this.r.setRenderTarget(this.a); this.r.render(this.scene, this.cam); this.r.autoClear = a; this.n = 0; }
  }
}

function puffTexture(r) {
  const t = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); // four puffs: density, light side, light top
  pass(r, fsMat(NOISE + `float den(vec2 p,float s){ float w=fbm(p*1.7+s,4); float d=length(p)+w*.62+.25*fbm(p*5.+s*3.,4); return smoothstep(.86,.12,d)*(.72+.5*fbm(p*3.3+s*2.,5)); }
    void main(){ vec2 g=vUv*2.; vec2 c=floor(g),p=(fract(g)*2.-1.)*1.06; float s=dot(c,vec2(17.3,9.1))+2.; float d=clamp(den(p,s),0.,1.)*smoothstep(1.,.8,length(p)); float lx=den(p+vec2(.10,0.),s)-den(p-vec2(.10,0.),s),ly=den(p+vec2(0.,.10),s)-den(p-vec2(0.,.10),s); o=vec4(d,.5-lx*.8,.5-ly*.8,1.); }`), t); return t.texture;
}
const quadGeo = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };

export class Spray {
  constructor(r, U, tCourse, B, max = 3000) {
    this.max = max; this.B = B; this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.a = new Float32Array(max * 4); this.life = new Float32Array(max); this.age = new Float32Array(max).fill(1e9); this.k = new Uint8Array(max); this.s0 = new Float32Array(max); this.s1 = new Float32Array(max); this.al = new Float32Array(max); this.i = 0; this.tex = puffTexture(r);
    const g = this.g = quadGeo(); this.ip = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage); this.ia = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); this.iv = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('ip', this.ip); g.setAttribute('ia', this.ia); g.setAttribute('iv', this.iv); g.instanceCount = 0; const crow = GROUND.split('float uOf')[0];
    this.mat = new THREE.ShaderMaterial({ glslVersion: GL3, ...PRE, uniforms: { ...U, tCourse: { value: tCourse }, tP: { value: this.tex }, uSunK: { value: 1 } },
      vertexShader: `in vec3 ip,iv; in vec4 ia; out vec2 vQ; out vec4 vA; out vec3 vW; out vec2 vR; void main(){ vQ=position.xy; vA=ia; vec4 c=viewMatrix*vec4(ip,1.); float sz=ia.x; float a=ia.z*6.2831; vR=vec2(cos(a),sin(a)); vec2 q=mat2(vR.x,vR.y,-vR.y,vR.x)*position.xy*sz; if(ia.w>.5){ vec3 vv=mat3(viewMatrix)*iv; vec2 d=vv.xy; float L=length(d); vec2 n=L>1e-3?d/L:vec2(1.,0.); q=n*position.x*(sz+min(L*.0065,.22))+vec2(-n.y,n.x)*position.y*sz; } c.xy+=q; vW=ip; gl_Position=projectionMatrix*c; if(-c.z<.12) gl_Position=vec4(2.,2.,2.,1.); vA.y*=ia.w>.5?smoothstep(.15,.9,-c.z):smoothstep(.5,4.2,-c.z); }`,
      fragmentShader: `precision highp float; precision highp int; in vec2 vQ,vR; in vec4 vA; in vec3 vW; layout(location=0) out vec4 o; uniform sampler2D tP; uniform float uSunK; ${NOISE}${crow}${SHADE}
        void main(){ float al; vec3 N=vec3(0.,1.,0.); vec3 V=normalize(cameraPosition-vW); float cave=caveAt(vW),lit=.5; if(vA.w>.5){ al=vA.y*smoothstep(1.,.3,length(vQ)); } else { vec2 c=vec2(step(.5,fract(vA.z*7.3)),step(.5,fract(vA.z*13.7))); vec4 t=texture(tP,(vQ*.49+.5+c)*.5); al=t.x*vA.y; vec2 l=t.yz*2.-1.; l=vec2(vR.x*l.x-vR.y*l.y,vR.y*l.x+vR.x*l.y); vec3 sv=mat3(viewMatrix)*uSun; lit=clamp(.5+.9*dot(l,normalize(sv.xy+1e-4)),0.,1.3); }
          if(al<.004) discard; float f=max(dot(-uSun,V),0.); float ph=.42+1.15*pow(f,3.)+3.0*pow(f,18.); float sm=sunMap(vW)*uSunK*(1.-cave); vec3 hl; float hp=headlight(vW,hl); float hf=.35+1.2*pow(max(dot(-hl,V),0.),6.)*.0+.55; vec3 amb=mix(mix(uSkyLo,uSkyUp,.6),caveLight(vW)*1.3,cave);
          vec3 col=vec3(.93,.95,.98)*(uSunCol*sm*ph*mix(.55,1.15,lit)*.62+amb*mix(.75,1.05,lit)+hp*hf*vec3(1.,.95,.88)*.8+lamps(vW,vec3(0.,1.,0.))*1.2); col=atmos(col,vW); o=vec4(col*al,al); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
  }
  emit(x, y, z, vx, vy, vz, life, s0, s1, al, kind) { const i = this.i; this.i = (i + 1) % this.max; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.life[i] = life; this.age[i] = 0; this.s0[i] = s0; this.s1[i] = s1; this.al[i] = al; this.k[i] = kind; this.a[i * 4 + 2] = Math.random(); }
  update(dt, wind) {
    let n = 0; const P = this.ip.array, A = this.ia.array, W = this.iv.array; for (let i = 0; i < this.max; i++) {
      const t = this.age[i] += dt, L = this.life[i]; if (t >= L) continue; const j = i * 3, grain = this.k[i] === 1, dr = Math.exp(-(grain ? .5 : 2.1) * dt); this.v[j] = wind.x + (this.v[j] - wind.x) * dr; this.v[j + 2] = wind.z + (this.v[j + 2] - wind.z) * dr; this.v[j + 1] = this.v[j + 1] * dr - (grain ? 9.4 : 1.5) * dt; this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt;
      if (this.v[j + 1] < 0 && (i + (t * 60 | 0)) % 4 === 0) { const h = this.B.height(this.p[j], this.p[j + 2]) + (grain ? 0 : .1); if (this.p[j + 1] < h) { if (grain) { this.age[i] = 1e9; continue; } this.p[j + 1] = h; this.v[j + 1] *= -.1; } }
      const k = t / L; P[n * 3] = this.p[j]; P[n * 3 + 1] = this.p[j + 1]; P[n * 3 + 2] = this.p[j + 2]; W[n * 3] = this.v[j]; W[n * 3 + 1] = this.v[j + 1]; W[n * 3 + 2] = this.v[j + 2]; A[n * 4] = this.s0[i] + (this.s1[i] - this.s0[i]) * Math.sqrt(k); A[n * 4 + 1] = this.al[i] * Math.min(1, t * 14) * (1 - k) * (grain ? 1 : 1 - k * .35); A[n * 4 + 2] = this.a[i * 4 + 2] + (grain ? 0 : k * .12); A[n * 4 + 3] = grain ? 1 : 0; n++;
    } this.g.instanceCount = n; for (const a of [this.ip, this.ia, this.iv]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
  clear() { this.age.fill(1e9); }
}

export class Flakes {
  constructor(U, tCourse, n = 1700) {
    const g = quadGeo(), a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('sd', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const crow = GROUND.split('float uOf')[0]; this.u = { uWind: { value: new V3() }, uVel: { value: new V3() }, uDrift: { value: new V3() }, uAmt: { value: 1 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: GL3, ...PRE, uniforms: { ...U, tCourse: { value: tCourse }, ...this.u }, vertexShader: `in vec4 sd; uniform vec3 uDrift,uVel; uniform float uTime,uAmt; out vec2 vQ; out vec3 vW; out float vA; void main(){ vQ=position.xy; const vec3 B=vec3(26.,13.,26.); vec3 p=sd.xyz*B+uDrift+vec3(sin(uTime*.8+sd.w*40.),cos(uTime*.6+sd.w*70.),sin(uTime*.7+sd.w*20.))*.35; p=mod(p-cameraPosition,B)-B*.5; vec4 c=viewMatrix*vec4(cameraPosition+p,1.); vec3 vv=mat3(viewMatrix)*uVel; vec3 c2=c.xyz-vv*.0105; vec2 a=c.xy/-c.z,b=c2.xy/-c2.z; vec2 d=b-a; float L=length(d); vec2 n=L>1e-5?d/L:vec2(1.,0.); float sz=.0065+.009*sd.w*sd.w; vec2 q=n*(position.x>0.?min(L,.5)*-c.z:0.)*1.+n*position.x*sz+vec2(-n.y,n.x)*position.y*sz; c.xy+=q; vW=cameraPosition+p; float D=length(p); vA=uAmt*smoothstep(13.,7.,D)*smoothstep(.35,1.4,-c.z)*mix(1.,.30,smoothstep(.0,.12,L)); gl_Position=c.z>-.2?vec4(2.,2.,2.,1.):projectionMatrix*c; }`,
      fragmentShader: `precision highp float; precision highp int; in vec2 vQ; in vec3 vW; in float vA; layout(location=0) out vec4 o; ${NOISE}${crow}${SHADE} void main(){ float a=vA*smoothstep(1.,.2,abs(vQ.y))*smoothstep(1.,.6,abs(vQ.x)); if(a<.01) discard; vec3 V=normalize(cameraPosition-vW); float f=max(dot(-uSun,V),0.),cave=caveAt(vW); vec3 hl; float hp=headlight(vW,hl); vec3 c=uSunCol*(.35+2.*pow(f,8.))*(1.-cave)+mix(uSkyUp,caveLight(vW),cave)+hp*1.3+lamps(vW,vec3(0.,1.,0.)); o=vec4(c*a,a*.8); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 21; this.off = new V3();
  }
  update(dt, vel, wind, amt) { this.off.addScaledVector(wind, dt); this.off.y -= dt * 1.1; for (const [a, B] of [['x', 26], ['y', 13], ['z', 26]]) this.off[a] = ((this.off[a] % B) + B) % B; this.u.uDrift.value.copy(this.off); this.u.uVel.value.copy(vel).multiplyScalar(-1).add(wind); this.u.uAmt.value = amt; }
}

// The avalanche: a wall of billowing powder that runs the gully behind the rider.
export class Avalanche {
  constructor(U, tCourse, tex, B) {
    this.n = 330; this.B = B; this.on = false; this.d = 0; const g = this.g = quadGeo(); this.ip = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.ia = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('ip', this.ip); g.setAttribute('ia', this.ia); g.instanceCount = 0; this.q = Array.from({ length: this.n }, () => ({ u: Math.random() * 2 - 1, b: Math.random(), h: Math.random(), s: Math.random(), r: Math.random(), t: Math.random() })); const crow = GROUND.split('float uOf')[0];
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: GL3, ...PRE, uniforms: { ...U, tCourse: { value: tCourse }, tP: { value: tex } }, vertexShader: `in vec3 ip; in vec4 ia; out vec2 vQ,vR; out vec4 vA; out vec3 vW; void main(){ vQ=position.xy; vA=ia; float a=ia.z*6.2831; vR=vec2(cos(a),sin(a)); vec4 c=viewMatrix*vec4(ip,1.); c.xy+=mat2(vR.x,vR.y,-vR.y,vR.x)*position.xy*ia.x; vW=ip+vec3(0.,position.y*ia.x*.5,0.); vA.y*=smoothstep(1.,9.,-c.z); gl_Position=projectionMatrix*c; }`,
      fragmentShader: `precision highp float; precision highp int; in vec2 vQ,vR; in vec4 vA; in vec3 vW; layout(location=0) out vec4 o; uniform sampler2D tP; ${NOISE}${crow}${SHADE} void main(){ vec2 c=vec2(step(.5,fract(vA.z*7.3)),step(.5,fract(vA.z*13.7))); vec4 t=texture(tP,(vQ*.49+.5+c)*.5); float al=smoothstep(.02,.55,t.x)*vA.y; if(al<.004) discard; vec2 l=t.yz*2.-1.; l=vec2(vR.x*l.x-vR.y*l.y,vR.y*l.x+vR.x*l.y); vec3 sv=mat3(viewMatrix)*uSun; float lit=clamp(.45+1.3*dot(l,normalize(sv.xy+1e-4))+.25*l.y,0.,1.4); vec3 V=normalize(cameraPosition-vW); float f=max(dot(-uSun,V),0.); vec3 col=vec3(.93,.95,.98)*(uSunCol*vA.w*lit*(.55+.8*pow(f,4.))+mix(uSkyLo,uSkyUp,.5)*(.45+.6*lit)); o=vec4(atmos(col,vW)*al,al); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 22; this.mesh.visible = false;
  }
  start(d) { this.on = true; this.d = d; this.t = 0; this.fade = 0; this.mesh.visible = true; }
  stop() { this.on = false; }
  update(dt, rd, v, cam) { // returns distance to the rider
    this.fade = clamp((this.fade ?? 0) + (this.on ? dt * .9 : -dt * .5), 0, 1); if (!this.fade) { this.mesh.visible = false; return 1e9; } this.t += dt; const gap = rd - this.d; if (this.on) this.d += dt * clamp(31.5 + (gap - 75) * .11, 24, 47); const o = [], cx = cam.position;
    let qi = 0; for (const p of this.q) { if (qi++ >= 230) { // sloughs: small slides that run down both walls ahead of the rider
      p.t += dt * (.30 + .22 * p.s); if (p.t > 1 || p.d0 === undefined || p.d0 < rd - 30) { p.t = p.d0 === undefined ? p.t % 1 : 0; const c = Math.floor(Math.random() * 3); p.d0 = rd + 14 + c * 34 + Math.random() * 9 + Math.random() * 14; p.sd = (c + (rd / 70 | 0)) % 2 ? 1 : -1; p.s = Math.random(); p.r = Math.random(); p.h = Math.random(); }
      if (p.d0 > 3010 || p.d0 < 2300) continue; const near = 1 - clamp((gap - 55) / 70, 0, 1), k = p.t * p.t * .6 + p.t * .4, u = p.sd * (wAt(p.d0) + 40 - 37 * k + p.h * 5), x = cxAt(p.d0) + u, z = -p.d0, s = (1.6 + 3.6 * p.s) * (.5 + 1.1 * p.t), y = this.B.height(x, z) + s * .30; o.push([x, y, z, s, Math.sin(Math.PI * p.t) * .85 * this.fade * (.35 + .65 * near), p.r + p.t * .15, .7 + .3 * p.h, (x - cx.x) ** 2 + (y - cx.y) ** 2 + (z - cx.z) ** 2]); continue; }
    p.t += dt * (.16 + .2 * p.s); if (p.t > 1) { p.t -= 1; p.u = Math.random() * 2 - 1; p.b = Math.random(); p.h = Math.random(); p.r = Math.random(); } const back = p.b * p.b * 95 - 4, d = this.d - back, W = wAt(d) + 34, u = p.u * W, x = cxAt(d) + u, z = -d, s = (5 + 11 * p.s) * (.55 + .8 * Math.sqrt(p.t)) * (1 + back * .006), y = this.B.height(x, z) + s * .35 + p.h * (3 + back * .22) * (1 + p.t); o.push([x, y, z, s, Math.sin(Math.PI * Math.min(1, p.t * 1.02)) * .9 * this.fade, p.r + p.t * .08, .55 + .45 * p.h, (x - cx.x) ** 2 + (y - cx.y) ** 2 + (z - cx.z) ** 2]); }
    o.sort((a, b) => b[7] - a[7]); o.forEach((q, i) => { this.ip.array.set([q[0], q[1], q[2]], i * 3); this.ia.array.set([q[3], q[4], q[5], q[6]], i * 4); }); this.ip.needsUpdate = this.ia.needsUpdate = true; this.g.instanceCount = o.length; return gap;
  }
}
