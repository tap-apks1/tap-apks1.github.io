// One physically based material for everything that is not terrain, lit by the same sun, sky, headlight, lanterns and cave light.
import * as THREE from '../vendor/three.module.min.js';
import { NOISE, GROUND } from './glsl.js';
import { SHADE } from './terrain.js';
import { GL3 } from './bake.js';
export function makeMat(U, tCourse) {
  const crow = GROUND.split('float uOf')[0], blank = (r, g, b, a = 255) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; }, white = blank(255, 255, 255), flat = blank(128, 128, 255);
  // mode: '' surface | 'card' foliage | 'rock' | 'ice' | 'cave' | 'crowd'
  return (o = {}) => {
    const d = { ...(o.map ? { MAP: 1 } : {}), ...(o.normalMap ? { NMAP: 1 } : {}), ...(o.ormMap ? { ORM: 1 } : {}), ...(o.color ? { VCOL: 1 } : {}), ...(o.inst ? { INST: 1 } : {}), ...(o.mask ? { MASK: 1 } : {}), ...(o.sled ? { SLED: 1 } : {}), ...(o.mode ? { ['M_' + o.mode.toUpperCase()]: 1 } : {}) };
    const m = new THREE.ShaderMaterial({ glslVersion: GL3, defines: d, side: o.side ?? THREE.FrontSide, alphaToCoverage: !!o.a2c, transparent: !!o.transparent, depthWrite: o.depthWrite ?? true,
      uniforms: { ...U, tCourse: { value: tCourse }, tMap: { value: o.map || white }, tNrm: { value: o.normalMap || flat }, tOrm: { value: o.ormMap || white }, tRockA: { value: o.rock || white }, uCol: { value: new THREE.Color(...(o.col || [1, 1, 1])) }, uRM: { value: new THREE.Vector2(o.rough ?? .6, o.metal ?? 0) }, uEm: { value: new THREE.Vector3(...(o.em || [0, 0, 0])) }, uGlow: { value: o.glow ?? 0 }, uSunK: { value: 1 }, uSteer: { value: 0 }, uOp: { value: o.opacity ?? 1 }, uSway: { value: o.sway ?? 0 }, ...(o.uniforms || {}) },
      vertexShader: `out vec3 vW,vN,vO; out vec2 vUv; out vec3 vC; out float vK; uniform float uTime,uSway,uSteer;
        #ifdef VCOL
        in vec4 acol; out vec2 vRE;
        #endif
        #include <skinning_pars_vertex>
        #include <common>
        void main(){ vUv=uv; vK=0.; vec3 transformed=position; vec3 objectNormal=normal; vC=vec3(1.);
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        #ifdef VCOL
          vC=acol.rgb; vRE=vec2(fract(acol.a),floor(acol.a)); // alpha packs roughness and a glow flag
        #endif
        #ifdef SLED
          { float bw=smoothstep(.170,.200,position.y)*smoothstep(-.31,-.27,position.x),sw=smoothstep(.225,.250,abs(position.z))*step(position.x,-.30)*max(smoothstep(-.235,-.255,position.y),step(position.x,-.62)); float an=uSteer*(bw+sw); vec2 pv=bw>sw?vec2(-.17,0.):vec2(-.52,sign(position.z)*.31); float cs=cos(an),sn=sin(an); vec2 q=transformed.xz-pv; transformed.xz=pv+vec2(cs*q.x+sn*q.y,-sn*q.x+cs*q.y); objectNormal.xz=vec2(cs*objectNormal.x+sn*objectNormal.z,-sn*objectNormal.x+cs*objectNormal.z); }
        #endif
        mat4 M=modelMatrix;
        #ifdef INST
          M=modelMatrix*instanceMatrix; vK=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);
        #endif
        vec4 w=M*vec4(transformed,1.); if(uSway>0.){ float k=transformed.y*transformed.y*uSway; w.x+=sin(uTime*1.3+vK*40.)*k; w.z+=cos(uTime*1.1+vK*31.)*k*.6; } vW=w.xyz; vO=transformed; vN=normalize(mat3(M)*(objectNormal/vec3(dot(M[0].xyz,M[0].xyz),dot(M[1].xyz,M[1].xyz),dot(M[2].xyz,M[2].xyz)))); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `precision highp float; precision highp int; in vec3 vW,vN,vO; in vec2 vUv; in vec3 vC; in float vK; layout(location=0) out vec4 o;
        uniform highp sampler2D tDay,tNight,tMap,tNrm,tOrm,tRockA; uniform float uPack8; uniform vec3 uCol,uEm; uniform vec2 uRM; uniform float uGlow,uSunK,uOp;
        #ifdef VCOL
        in vec2 vRE;
        #endif
        ${NOISE}${crow}${SHADE}
        vec3 envm(vec3 R,float lod){ vec2 uv=vec2(atan(R.x,-R.z)/6.2831853+.5,asin(clamp(R.y,-1.,1.))/3.14159265+.5); vec3 e=mix(textureLod(tDay,uv,lod).rgb,textureLod(tNight,uv,lod).rgb,uNight)*(uPack8>.5?4.:1.); vec3 g=mix(uSkyLo*.9+uSunCol*.22,uSkyLo*.8,uNight); return mix(g,e,smoothstep(-.12,.06,R.y)); }
        vec3 tri(vec3 p,vec3 N,float s){ vec3 w=pow(abs(N),vec3(4.)); w/=w.x+w.y+w.z; return texture(tRockA,p.zy*s).rgb*w.x+texture(tRockA,p.xz*s).rgb*w.y+texture(tRockA,p.xy*s).rgb*w.z; }
        void main(){ vec3 V=normalize(cameraPosition-vW); float D=length(cameraPosition-vW); vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 al=uCol*vC,em=uEm; float ro=uRM.x,me=uRM.y,ao=1.,alpha=1.,sss=0.; float cave=caveAt(vW);
        #ifdef VCOL
          ro=vRE.x; em+=al*vRE.y*uGlow;
        #endif
        #ifdef MAP
          vec4 tx=texture(tMap,vUv); al*=pow(tx.rgb,vec3(2.2)); alpha=tx.a;
        #endif
        #ifdef ORM
          vec3 orm=texture(tOrm,vUv).rgb; ro*=orm.g; me=orm.b*uRM.y; ao*=1.;
        #endif
        #ifdef NMAP
          { vec3 q0=dFdx(vW),q1=dFdy(vW); vec2 s0=dFdx(vUv),s1=dFdy(vUv); vec3 T=normalize(q0*s1.y-q1*s0.y+1e-9),B=normalize(-q0*s1.x+q1*s0.x+1e-9); vec3 n=texture(tNrm,vUv).xyz*2.-1.; N=normalize(T*n.x+B*n.y+N*n.z); }
        #endif
        #ifdef M_CARD
          alpha=(alpha-.42)/max(fwidth(alpha),.001)+.5; if(alpha<.05) discard; alpha=clamp(alpha,0.,1.); ro=.8; sss=.45; al=mix(al,al*vec3(1.,1.02,1.05),.5)*(.82+.3*vK); ao=mix(.55,1.,smoothstep(.0,.9,length(vO.xz)/(1.+.25*max(0.,8.-vO.y))));
        #endif
        #ifdef M_CROWD
          alpha=(alpha-.45)/max(fwidth(alpha),.001)+.5; if(alpha<.05) discard; alpha=clamp(alpha,0.,1.); N=normalize(vec3(0.,.25,1.)*.6+N*.4); al*=1.25;
        #endif
        #ifdef M_ROCK
          vec3 t1=tri(vW,N,1./3.4),t2=tri(vW,N,1./.9); al=pow(t1,vec3(2.2))*(.65+.7*t2.g)*.82; vec3 dx=dFdx(vW),dy=dFdy(vW); float hh=t1.g+.35*t2.g; vec3 gr=(cross(dy,N)*dFdx(hh)+cross(N,dx)*dFdy(hh))/max(dot(dx,cross(dy,N)),1e-6); N=normalize(N-gr*.16*smoothstep(90.,10.,D)); float cap=smoothstep(.40,.62,N.y+.22*(t2.g-.4)+.18*gn(vW.xz*.9)); al=mix(al,vec3(.90,.93,.97),cap); ro=mix(.85,.6,cap); sss=cap*.18;
        #endif
        #ifdef M_ICE
          vec3 t1=tri(vW*vec3(1.,.45,1.),N,1./9.),t2=tri(vW,N,1./2.6); float vn=t1.g+.5*t2.g-.62; vec3 dx=dFdx(vW),dy=dFdy(vW); float hh=t1.g*2.2+.5*t2.g; vec3 gr=(cross(dy,N)*dFdx(hh)+cross(N,dx)*dFdy(hh))/max(dot(dx,cross(dy,N)),1e-6); N=normalize(N-gr*.34*smoothstep(260.,20.,D)); float cap=smoothstep(.30,.58,N.y+.25*vn+.25*gn(vW.xz*.35)); float dust=smoothstep(-.1,.45,gn(vW.xy*.22+vW.z*.17)+.4*vn+.15); al=mix(vec3(.10,.27,.37),vec3(.42,.60,.68),clamp(.35+vn*1.3,0.,1.)); al=mix(al,vec3(.80,.87,.92),dust*.55); al=mix(al,vec3(.90,.93,.97),cap); ro=mix(.24,.62,max(cap,dust*.6)); sss=.5*(1.-cap)+.15; ao=clamp(.62+vn*.9,.35,1.);
        #endif
        #ifdef M_CAVE
          { vec2 cu=vec2(vUv.x*7.,-vW.z*.24); float sc=1e9; ivec2 ci=ivec2(floor(cu)); vec2 cf=fract(cu),cg=vec2(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec2 k=vec2(i,j)+h22(ci+ivec2(i,j))-cf; float q=dot(k,k); if(q<sc){ sc=q; cg=k; } }
            vec3 Tz=vec3(0.,0.,-1.),Tx=normalize(cross(N,Tz)); N=normalize(N+(Tx*cg.x+Tz*cg.y)*.62+.18*vec3(gn(vW.yz*3.),gn(vW.xz*3.),gn(vW.xy*3.))); float th=clamp(.45+.6*sqrt(sc)+.45*gn(vW.xz*.11)+.25*gn(vW.yz*.5),0.,1.4); vec3 cl=caveLight(vW); al=vec3(.16,.42,.55); ro=.13; em+=cl*mix(vec3(.10,.42,.62),vec3(.62,.95,1.),th*th*.8)*(1.05*th+.12)+cl*.35*smoothstep(.75,1.15,th); }
        #endif
        #ifdef MASK
          float mk=smoothstep(.45,.85,tx.r)*smoothstep(.10,.42,tx.r-tx.b)*smoothstep(.25,.5,tx.g); em+=vec3(1.,.55,.20)*mk*mix(.3,2.6,uNight);
        #endif
          float sm=sunMap(vW+N*.03),sun=sm*(1.-cave)*uSunK; vec3 L=uSun,H=normalize(L+V); float ndl=dot(N,L),nl=max(ndl,0.),nv=max(dot(N,V),.03),nh=max(dot(N,H),0.),a=max(ro*ro,.012); nl=mix(nl,clamp((ndl+.45)/1.45,0.,1.)*.85,sss);
          vec3 F0=mix(vec3(.04),al,me),df=al*(1.-me); float fr=pow(1.-nv,5.); vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*fr;
          vec3 up=uSkyUp,dn2=uSkyLo*.6+uSunCol*(.27*uSunK)*(1.-uNight*.4),amb=mix(dn2,up,N.y*.5+.5)*ao; vec3 ev=envm(reflect(-V,N),ro*7.); if(cave>0.){ vec3 cl=caveLight(vW); amb=mix(amb,cl*(1.1+.6*N.y),cave); ev=mix(ev,cl*1.6,cave); }
          float q=nh*nh*(a*a-1.)+1.,Ds=a*a/(3.14159*q*q),k=(ro+1.)*(ro+1.)*.125,Gs=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); vec3 Fh=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);
          vec3 hl; float hp=headlight(vW,hl); vec3 lam=lamps(vW,N);
          vec3 col=df*(uSunCol*sun*nl+amb+hp*vec3(1.,.95,.86)*max(dot(N,hl)*(1.-sss*.4)+sss*.4,0.)+lam)+uSunCol*sun*min(vec3(Ds*Gs),vec3(24.))*Fh*max(ndl,0.)*3.14159*.32+ev*F*mix(ao,1.,.3)+lam*F*.4+em;
          col+=al*uSunCol*sun*sss*pow(max(dot(-L,V),0.),3.)*.8;
          col=atmos(col,vW); o=vec4(col,${o.transparent ? 'uOp*alpha' : (o.near ? '0.' : (o.a2c ? 'alpha' : '1.'))}); }` });
    m.skinning = !!o.skin; return m;
  };
}
// geometry helper: paints a merged mesh with colour + roughness + glow per vertex
export class Paint {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  add(g, col, o = {}) {
    const m = o.m || new THREE.Matrix4(); g = g.index ? g : g; const nm = new THREE.Matrix3().getNormalMatrix(m), P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, v = new THREE.Vector3(), c = Array.isArray(col) ? col : new THREE.Color(col).toArray(), a = Math.min(.98, o.r ?? .6) + (o.glow || 0);
    for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(...c, a); }
    if (g.index) for (const k of g.index.array) this.i.push(k + b); else for (let k = 0; k < P.count; k++) this.i.push(k + b); return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(this.p.length / 3 * 2), 2)); g.setAttribute('acol', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
export const TRS = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
