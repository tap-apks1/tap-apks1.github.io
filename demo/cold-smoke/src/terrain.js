// The mountain: one instanced grid per level of detail, displaced by the baked heights. Snow, rock and ice share one shader.
import * as THREE from '../vendor/three.module.min.js';
import { NR, NC, HC, D0, D1, CAVE, FINISH, JUMPS, clamp } from './course.js';
import { NOISE, GROUND, LIGHT } from './glsl.js';
import { fsMat, pass, GL3, IS_MOBILE, hasFloatRT, bakeFloatRGBA8Sync, floatDataTex } from './bake.js';
const F = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };

export const SHADE = LIGHT + /* glsl */`
uniform highp sampler2D uShadowT; uniform mat4 uShadowM; uniform float uShadowOn;
float unpackD(vec4 v){ return dot(v,vec4(.99609375,.0038909912109375,.0000151991844177246,.00000005937181413173676)); }
float sunMap(vec3 wp){ if(uShadowOn<.5) return 1.; vec3 c=(uShadowM*vec4(wp,1.)).xyz; vec2 e=min(c.xy,1.-c.xy); float edge=smoothstep(0.,.06,min(e.x,e.y)); if(edge<=0.||c.z>1.) return 1.; float s=0.; vec2 px=1./vec2(max(textureSize(uShadowT,0),ivec2(1))); float a=6.283*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))); mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));
  for(int i=0;i<6;i++){ float f=float(i); vec2 o=R*vec2(cos(f*2.4),sin(f*2.4))*sqrt((f+.5)/6.)*1.9; s+=step(c.z-.0009,unpackD(texture(uShadowT,c.xy+o*px))); } return mix(1.,s/6.,edge); }
float caveAt(vec3 wp){ float d=-wp.z; return smoothstep(${F(CAVE[0] - 3)},${F(CAVE[0] + 22)},d)*(1.-smoothstep(${F(CAVE[1] - 16)},${F(CAVE[1] + 2)},d)); }
vec3 caveLight(vec3 wp){ float d=-wp.z; float s=0.; for(int i=0;i<4;i++){ float q=(d-(${F(CAVE[0] + 62)}+float(i)*82.))/15.; s+=exp(-q*q); } float ends=exp(-max(d-${F(CAVE[0])},-30.)/34.)*1.6+exp(-max(${F(CAVE[1])}-d,-30.)/26.)*.25; return (vec3(.030,.135,.24)+vec3(.13,.66,1.02)*s*.95+vec3(.7,.85,.95)*max(ends,0.)*.75)*mix(1.,.21,uNight); }
// trail lanterns: single file and dim through the forest, both sides and bright in the village. main.js hangs the real ones on the same spots.
vec3 lamps(vec3 wp,vec3 N){ float d=-wp.z; vec3 s=vec3(0.); if(uNight<.02||d<3440.||d>5480.) return s; bool vil=d>4975.; float sp=vil?24.:46.; float k0=floor(d/sp);
  for(int i=0;i<2;i++){ float k=k0+float(i),ld=k*sp; if(ld<3480.||(ld>4440.&&ld<4990.)||ld>${F(FINISH + 60)}) continue; vec4 c=crow(ld,0);
    for(int j=0;j<2;j++){ float sd=j==0?-1.:1.; if(!vil&&(mod(k,2.)*2.-1.)!=sd) continue; vec3 L=vec3(c.x+sd*(c.z+1.6)-wp.x,0.,-ld-wp.z); L.y=(vil?2.6:1.15)+crow(d,0).y+crow(d,3).y*sd*c.z+.011*c.z*c.z-wp.y; float D2=dot(L,L); s+=vec3(1.,.50,.17)*(vil?7.5:2.2)*max(0.,dot(N,L)/sqrt(D2)*.8+.2)/(1.2+D2)*smoothstep(sp*sp*.95,0.,D2); } }
  return s*uNight; }
`;

export function makeTerrain(r, B, U, tex) {
  const group = new THREE.Group(), CH = 64;
  const uni = { ...U, tCourse: { value: B.tCourse }, tHeight: { value: B.tHeight }, tSurf: { value: B.tSurf }, tSnow: { value: B.tSnow }, tRock: { value: B.tRock }, tRockA: { value: tex.rock } };
  const VERT = GROUND.split('float ridged')[0], common = NOISE + VERT;
  const vs = step => `precision highp float; precision highp int; uniform highp sampler2D tHeight; ${VERT}
    in vec3 position; in float aD; uniform mat4 viewMatrix,projectionMatrix; out vec3 vW; out vec3 vP; // vP: column, distance, offset from the line
    void main(){ float d=clamp(aD+position.y,${F(D0)},${F(D1)}); float n=position.x; vec4 c=texelFetch(tCourse,ivec2(int(d-(${F(D0)})),0),0); float u=uOf(n); float h=texelFetch(tHeight,ivec2(int(n)+${HC},int(d-(${F(D0)}))),0).x; vW=vec3(c.x+u,h-position.z*(1.5+abs(u)*.02),-d); vP=vec3(n,d,u); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`;
  const fs = `precision highp float; precision highp int; in vec3 vW; in vec3 vP; layout(location=0) out vec4 o; uniform vec3 cameraPosition; uniform highp sampler2D tSurf,tSnow,tRock,tTrail,tRockA; uniform vec4 uTrail; uniform float uPack8;
    ${common}${SHADE}
    vec3 gPx,gPy; vec4 tg(highp sampler2D t,vec2 u,vec2 dx,vec2 dy){ return textureGrad(t,u,dx,dy); }
    vec4 uRock(vec4 v){ if(uPack8>.5){ v.xy=(v.xy-.5)*8.; v.z*=1.5; } return v; }
    vec4 uSnow(vec4 v){ if(uPack8>.5){ v.xy=(v.xy-.5)*12.; v.z*=3.; } return v; }
    vec3 rockTex(vec3 p,vec3 N,float s,out vec3 g){ vec3 w=pow(abs(N),vec3(4.)); w/=w.x+w.y+w.z; vec3 X=gPx*s,Y=gPy*s; vec4 a=w.x>.03?uRock(tg(tRock,p.zy*s,X.zy,Y.zy)):vec4(0.),b=w.y>.03?uRock(tg(tRock,p.xz*s,X.xz,Y.xz)):vec4(0.),c=w.z>.03?uRock(tg(tRock,p.xy*s,X.xy,Y.xy)):vec4(0.); g=vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z; return a.xyz*0.+vec3(dot(vec3(a.z,b.z,c.z),w),dot(vec3(a.w,b.w,c.w),w),0.); }
    vec3 triA(vec3 p,vec3 N,float s){ vec3 w=pow(abs(N),vec3(4.)); w/=w.x+w.y+w.z; vec3 X=gPx*s,Y=gPy*s,q=vec3(0.); if(w.x>.03) q+=tg(tRockA,p.zy*s,X.zy,Y.zy).rgb*w.x; if(w.y>.03) q+=tg(tRockA,p.xz*s,X.xz,Y.xz).rgb*w.y; if(w.z>.03) q+=tg(tRockA,p.xy*s,X.xy,Y.xy).rgb*w.z; return q; }
    void main(){ gPx=dFdx(vW); gPy=dFdy(vW); float D=length(vW-cameraPosition); vec3 V=(cameraPosition-vW)/D; vec4 s=texture(tSurf,vec2((vP.x+${F(HC)}+.5)/${F(NC)},((vP.y-(${F(D0)}))*.5+.5)/${F(Math.ceil(NR/2))})); if(uPack8>.5) s.xy=s.xy*2.-1.;
      vec3 N=vec3(s.x,sqrt(max(.03,1.-dot(s.xy,s.xy))),s.y); float sun=s.z,ao=s.w; vec4 c=crow(vP.y,0),c3=crow(vP.y,3); float a=abs(vP.z)-c.z; vec2 p=vW.xz; float cave=caveAt(vW)*step(a,16.);
      vec4 d1=uSnow(texture(tSnow,p/8.3)),d3=D<60.?uSnow(textureGrad(tSnow,mat2(.28,.96,-.96,.28)*p/1.55,mat2(.28,.96,-.96,.28)*gPx.xz/1.55,mat2(.28,.96,-.96,.28)*gPy.xz/1.55)):vec4(0.),d2=uSnow(texture(tSnow,mat2(.8,.6,-.6,.8)*p/37.));float nearF=smoothstep(60.,4.,D),mid=smoothstep(420.,60.,D);
      // rock shows where it is too steep to hold snow
      float cor=smoothstep(3.,14.,a),fk=smoothstep(130.,600.,D),rock=0.; vec3 g=vec3(0.),g2=vec3(0.),rk=vec3(.45,.5,0.),rk2=vec3(.45,.5,0.);
      if(cor>0.&&N.y<.95){ vec3 gf; if(fk<1.) rk=rockTex(vW,N,1./23.,g); if(fk>0.){ vec3 rf=rockTex(vW,N,1./118.,gf); if(fk<1.){ rk=mix(rk,rf,fk); g=mix(g,gf*.3,fk); } else { rk=rf; g=gf*.3; } } if(mid>0.) rk2=mix(rk2,rockTex(vW,N,1./5.1,g2),mid);
        float steep=N.y+.15*(rk.x-.45)+.08*d2.z*mid-.05*(rk2.x-.45); rock=smoothstep(.83,.74,steep)*cor; }
      // ice: glacier walls, cave floor, lake
      float lake=0.; if(vP.y>4500.&&vP.y<4915.&&a<11.) lake=smoothstep(4500.,4530.,vP.y)*(1.-smoothstep(4880.,4915.,vP.y))*smoothstep(3.,-3.,a+4.*d2.z+3.*gn(p/19.)); float gl=c3.x*(1.-smoothstep(4490.,4500.,vP.y)); float ice=gl>0.?clamp(gl*smoothstep(.95,.70,N.y+d1.z*.05),0.,1.):0.; if(lake>0.) ice=max(ice,lake*smoothstep(-.42,.05,fbm(p/27.,4)+.10)); ice=max(ice,cave*.62*smoothstep(-.35,.25,d2.z+.2)); rock*=1.-ice*step(vP.y,4400.)*smoothstep(70.,30.,a);
      vec2 sl=d1.xy*(.088/8.3)*mix(.35,1.,mid)*mix(.7,1.35,smoothstep(0.,1.,c.w))+d2.xy*(.42/37.)+d3.xy*(.015/1.55)*nearF;
      // the packed line other riders left
      float w=vP.z-1.3*sin(vP.y*.021)-.8*sin(vP.y*.047+2.); float line=smoothstep(3.4,1.6,abs(w))*(1.-lake)*smoothstep(-20.,20.,vP.y); sl*=1.-.55*line; if(line>0.&&D<150.){ float q=.15*sin(vP.y*.09); float gx=pn(vec2(w*4.3+q,vP.y*.035),4096)*.6+pn(vec2(w*11.,vP.y*.06),4096)*.4; float gdx=(pn(vec2((w+.03)*4.3+q,vP.y*.035),4096)*.6+pn(vec2((w+.03)*11.,vP.y*.06),4096)*.4-gx)/.03; sl.x+=gdx*.055*line*smoothstep(150.,20.,D); }
      vec3 No=N; N=normalize(N-vec3(sl.x,0.,sl.y)*(1.-ice*.8));
      // our own track
      vec2 tuv=(p-uTrail.xy)/uTrail.z+.5; float press=0.; if(all(greaterThan(tuv,vec2(.004)))&&all(lessThan(tuv,vec2(.996)))){ float e=1./2048.; float t0=texture(tTrail,tuv).x; vec2 tg=vec2(texture(tTrail,tuv+vec2(e,0.)).x-texture(tTrail,tuv-vec2(e,0.)).x,texture(tTrail,tuv+vec2(0.,e)).x-texture(tTrail,tuv-vec2(0.,e)).x)/(2.*e*uTrail.z); press=t0; N=normalize(N-vec3(tg.x,0.,tg.y)*.27*(1.-ice*.75)); }
      if(rock>0.){ vec3 rN=normalize(No-(g*(1.5/23.)+g2*(.24/5.1)*mid)*.9); float cap=smoothstep(.42,.70,rN.y+(rk2.x-.5)*.22+.06*d1.z); rock*=1.-cap*.92; N=normalize(mix(N,rN,rock)); }
      sun=mix(sun,smoothstep(.2,.9,ao),uNight)*(1.-cave); float ndl=dot(N,uSun),sm=sun>.01&&ndl>-.2?sunMap(vW):0.; sun*=sm;
      vec3 H=normalize(uSun+V); float ndh=max(dot(N,H),0.),ndv=max(dot(N,V),.02),fr=pow(1.-ndv,5.);
      vec3 sky=mix(uSkyLo,uSkyUp,N.y*.5+.5)*ao*ao*mix(1.,.8+.2*sm,1.-uNight); sky=mix(sky,caveLight(vW),cave); vec3 hl; float hp=headlight(vW,hl); vec3 lam=lamps(vW,N);
      // snow: soft terminator, a blue floor in the shade, glitter that moves with the eye
      float occ=1.-.42*clamp(press,0.,1.)-.10*line; float wrap=clamp((ndl+.16)/1.16,0.,1.); wrap*=wrap*.35+.65;
      vec3 snow=vec3(.90,.93,.965)*(uSunCol*sun*wrap+sky*occ+hp*vec3(1.,.95,.86)*max(dot(N,hl)*.85+.15,0.)+lam);
      snow+=uSunCol*sun*vec3(.95,.75,.55)*pow(max(dot(-uSun,V),0.),5.)*.16*(1.-ndl*.6); // light carried through the crust
      snow+=uSunCol*sun*(pow(ndh,30.)*.16+pow(ndh,240.)*.35)*(.25+fr*2.);
      float gt=0.; if(D<110.&&(sun>.02||hp>.01)){ float lod=max(1.,D/7.); float sc=pow(2.,floor(log2(lod))); vec2 gp=p*86./sc; ivec2 gi=ivec2(floor(gp)); vec2 r2=h22(gi); vec3 fN=normalize(N+vec3(r2.x-.5,0.,r2.y-.5)*1.5); float sp=pow(max(dot(fN,H),0.),900.); vec2 fq=fract(gp)-.5; gt=sp*smoothstep(.5,.1,length(fq))*smoothstep(110.,30.,D); float hs=pow(max(dot(fN,normalize(hl+V)),0.),900.); snow+=(uSunCol*sun*gt*16.+hs*hp*10.*smoothstep(.5,.1,length(fq)))*(1.-.7*line); }
      float dye=0.; ${JUMPS.map(j => `if(abs(vP.y-${F(j.d - 1.2)})<4.) dye=max(dye,smoothstep(.34,.22,abs(vP.y-${F(j.d - 1.2)}+.12*gn(p*2.)))*(1.-smoothstep(${F(j.w - .3)},${F(j.w)},abs(vP.z-(${F(j.u)}))))*(.65+.5*gn(p*9.)));`).join(' ')} snow=mix(snow,snow*vec3(.08,.30,.95),clamp(dye,0.,1.)*.8);
      vec3 col=snow;
      if(ice>.01){ float cr=smoothstep(.055,.0,abs(gn(p/6.+gn(p/3.)*.5)))*.6+smoothstep(.04,.0,abs(gn(p/2.1+7.)))*.35; vec3 deep=mix(vec3(.05,.23,.33),vec3(.16,.48,.62),clamp(.5+d2.z*.7,0.,1.)); if(lake>.01) deep=mix(deep,vec3(.012,.035,.055),lake*.85); deep=mix(deep,vec3(.62,.80,.88),cr*mix(.55,.35,lake)); vec3 R=reflect(-V,normalize(mix(No,N,.35))); R.y=abs(R.y); vec2 ruv=vec2(atan(R.x,-R.z)/6.2831853+.5,asin(clamp(R.y,-1.,1.))/3.14159265+.5); vec3 env=mix(textureLod(tDay,ruv,3.).rgb,textureLod(tNight,ruv,2.).rgb,uNight)*(uPack8>.5?4.:1.)*mix(ao,1.,.4); env=mix(env,caveLight(vW)*1.5,cave);
        vec3 ic=deep*(uSunCol*sun*max(ndl*.8+.2,0.)+sky*1.25+hp*max(dot(N,hl),0.)*1.2+lam)+env*(.05+.95*fr)*.9+uSunCol*sun*pow(ndh,420.)*5.+hp*pow(max(dot(N,normalize(hl+V)),0.),160.)*1.5; col=mix(col,ic,ice); }
      if(rock>.005){ vec3 al=fk<1.?triA(vW,No,1./23.):vec3(0.); if(fk>0.) al=mix(al,triA(vW,No,1./118.),fk); if(mid>0.) al=mix(al,al*(triA(vW,No,1./5.1)*1.9),.65*mid); al=pow(al,vec3(2.2)); al=mix(vec3(dot(al,vec3(.3,.5,.2))),al,.46)*.92; al*=mix(vec3(1.),vec3(1.10,.96,.85),smoothstep(.45,.85,rk.y)); vec3 rc=al*(uSunCol*sun*max(ndl,0.)+sky*1.05*(.55+.45*clamp(rk.x+.3,0.,1.))+hp*max(dot(N,hl),0.)+lam); col=mix(col,rc,rock); }
      o=vec4(atmos(col,vW),1.); }`;
  uni.tTrail = U.tTrail; uni.uTrail = U.uTrail;
  const FS = fs.replace('uniform highp sampler2D tSurf', 'uniform highp sampler2D tDay,tNight; uniform highp sampler2D tSurf');
  const lods = [1, 2, 4, 8].map((st, l) => {
    const cols = []; for (let n = -HC; n <= HC; n += st) cols.push(n); const rowsN = CH / st + 1, nx = cols.length, pos = [], idx = [];
    for (let j = -1; j <= rowsN; j++) for (const n of cols) pos.push(n, clamp(j, 0, rowsN - 1) * st, j < 0 || j === rowsN ? st : 0);
    for (let j = 0; j < rowsN + 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, e = c + 1; (i + j) % 2 ? idx.push(a, b, c, b, e, c) : idx.push(a, b, e, a, e, c); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const at = new THREE.InstancedBufferAttribute(new Float32Array(96), 1); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aD', at); g.instanceCount = 0;
    const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: GL3, vertexShader: vs(st), fragmentShader: FS, uniforms: uni })); m.frustumCulled = false; m.renderOrder = l; group.add(m); return { g, at };
  });
  const update = (d, look = 1, far = 4200) => {
    const n = [0, 0, 0, 0], c0 = Math.floor((d - D0) / CH);
    for (let k = -8; k < far / CH; k++) { const c = c0 + (look >= 0 ? k : -k), a = D0 + c * CH; if (a < D0 || a >= D1) continue; const ak = Math.abs(k), l = k === 0 || k === 1 ? 0 : ak <= 5 ? 1 : ak <= 14 ? 2 : 3; lods[l].at.array[n[l]++] = a; }
    lods.forEach((q, i) => { q.g.instanceCount = n[i]; q.at.needsUpdate = true; });
  };

  // distant ranges on a single coarse sheet with a fine baked surface
  const BX = 11000, BZ0 = 4500, BZ1 = -17500, GN = 384, SN = IS_MOBILE ? 1024 : 2048, floatOK = hasFloatRT(r), pack8 = floatOK ? 0 : 1, rtType = floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType, aniso = Math.min(4, r.capabilities.getMaxAnisotropy?.() || 1);
  const far = NOISE + GROUND + `
    float hf(vec2 p,float sp){ float d=-p.y; vec4 c=crow(d,0); float a=abs(p.x-c.x),e=max(0.,d-5500.),b=max(0.,-d-100.); float env=max(smoothstep(1300.,4200.,a),max(smoothstep(200.,3400.,e),smoothstep(100.,2500.,b)));
      float base=mix(c.y,1900.,smoothstep(0.,4000.,a)*.9)-e*.05; float r=ridged(p/3300.+2.3,3300./(2.*sp))*1.25+.35*ridged(p/1150.+8.1,1150./(2.*sp)); float h=base-170.+env*(r*1750.-480.);
      vec2 q=p-vec2(-950.,-10300.); q+=260.*vec2(gn(p/900.),gn(p/900.+7.)); float an=atan(q.y,q.x),l=length(q*vec2(1.,.8)); float rib=abs(sin(an*2.5+.6+.4*gn(p/700.))); float k=max(0.,1.-l/2700.); h=max(h,base+env*(2250.*pow(k,1.55)*(1.-.30*rib*smoothstep(0.,700.,l))+150.*(r-.5)));
      q=p-vec2(2300.,-8700.)+200.*vec2(gn(p/700.+3.),gn(p/700.+9.)); an=atan(q.y,q.x); l=length(q); k=max(0.,1.-l/2000.); h=max(h,base+env*(1500.*pow(k,1.5)*(1.-.32*abs(sin(an*2.+1.2))*smoothstep(0.,500.,l))+140.*(r-.5)));
      float inside=(1.-smoothstep(1500.,1690.,a))*(1.-smoothstep(5440.,5590.,d))*smoothstep(-155.,-60.,d); return mix(h,c.y-900.,inside); }
    vec2 wp(vec2 uv){ return vec2((uv.x*2.-1.)*${F(BX)},mix(${F(BZ0)},${F(BZ1)},uv.y)); }`;
  const bhData = bakeFloatRGBA8Sync(r, GN, GN, far + `void main(){ o=_packF(hf(wp(floor(gl_FragCoord.xy)/${F(GN - 1)}),45.)); }`, { tCourse: uni.tCourse });
  const tBH = floatDataTex(bhData, GN, GN);
  const bs = new THREE.WebGLRenderTarget(SN, SN, { type: rtType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: aniso });
  pass(r, fsMat(far + `uniform highp sampler2D tH; uniform vec3 S; uniform float uP8; float H(vec2 p){ vec2 q=clamp(vec2(p.x/${F(BX)}*.5+.5,(p.y-${F(BZ0)})/(${F(BZ1 - BZ0)})),0.,1.)*${F(GN - 1)}; ivec2 i=ivec2(min(q,vec2(${F(GN - 2)}))); vec2 f=q-vec2(i); return mix(mix(texelFetch(tH,i,0).x,texelFetch(tH,i+ivec2(1,0),0).x,f.x),mix(texelFetch(tH,i+ivec2(0,1),0).x,texelFetch(tH,i+ivec2(1,1),0).x,f.x),f.y); }
    void main(){ vec2 p=wp((floor(gl_FragCoord.xy)+.5)/${F(SN)}); float e=9.; float h=hf(p,6.); vec3 N=normalize(vec3(hf(p-vec2(e,0.),6.)-hf(p+vec2(e,0.),6.),2.*e,hf(p-vec2(0.,e),6.)-hf(p+vec2(0.,e),6.))); float sh=1.; vec2 sd=normalize(S.xz); float tn=S.y/length(S.xz),h0=H(p); for(int i=1;i<60;i++){ float t=float(i)*float(i)*1.6+30.; sh=min(sh,.5+(h0+25.+t*tn-H(p+sd*t))/(20.+t*.05)); } sh=clamp(sh,0.,1.); o=uP8>.5?vec4(N.x*.5+.5,N.z*.5+.5,sh,1.):vec4(N.x,N.z,sh,h); }`, { tCourse: uni.tCourse, tH: { value: tBH }, S: { value: U.uSun.value.clone() }, uP8: { value: pack8 } }), bs);
  const bp = [], bi = []; for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) bp.push(i, j, 0); for (let j = 0; j < GN - 1; j++) for (let i = 0; i < GN - 1; i++) { const a = j * GN + i; bi.push(a, a + 1, a + GN, a + 1, a + GN + 1, a + GN); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(bi);
  const back = new THREE.Mesh(bg, new THREE.RawShaderMaterial({ glslVersion: GL3, side: THREE.DoubleSide, uniforms: { ...uni, tBH: { value: tBH }, tBS: { value: bs.texture } },
    vertexShader: `precision highp float; in vec3 position; uniform highp sampler2D tBH; uniform mat4 viewMatrix,projectionMatrix; out vec3 vW; out vec2 vUv; void main(){ vUv=position.xy/${F(GN - 1)}; float h=texelFetch(tBH,ivec2(position.xy),0).x; vW=vec3((vUv.x*2.-1.)*${F(BX)},h,mix(${F(BZ0)},${F(BZ1)},vUv.y)); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: `precision highp float; precision highp int; in vec3 vW; in vec2 vUv; layout(location=0) out vec4 o; uniform vec3 cameraPosition; uniform highp sampler2D tBS,tRock; uniform float uPack8; ${LIGHT}
      void main(){ vec4 s=texture(tBS,vUv); if(uPack8>.5) s.xy=s.xy*2.-1.; vec3 N=normalize(vec3(s.x,sqrt(max(.03,1.-dot(s.xy,s.xy))),s.y)); vec3 aw=abs(N); vec4 k=aw.x>aw.z?texture(tRock,vW.zy/260.):texture(tRock,vW.xy/260.),k2=texture(tRock,vW.xz/83.); if(uPack8>.5){ k.z*=1.5; k2.z*=1.5; } float rock=smoothstep(.74,.60,N.y+.17*(k.z-.45)+.08*(k2.z-.45)); float sun=mix(s.z,.7,uNight),ndl=dot(N,uSun); vec3 sky=mix(uSkyLo,uSkyUp,N.y*.5+.5)*.85; vec3 al=mix(vec3(.90,.93,.97),mix(vec3(.10,.095,.10),vec3(.30,.26,.22),clamp(k.z*1.1,0.,1.)),rock); o=vec4(atmos(al*(uSunCol*sun*clamp((ndl+.08)/1.08,0.,1.)+sky),vW),1.); }` }));
  back.frustumCulled = false; back.renderOrder = 4; group.add(back);
  return { group, update, uni };
}
