import { D0, NR, HC, CS, CN, CK, JUMPS } from './course.js';
const f = v => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.'; };
export const NOISE = /* glsl */`
uint uh(uvec2 q){ q*=uvec2(1597334677u,3812015801u); uint n=(q.x^q.y)*1597334677u; n^=n>>15; n*=2246822519u; return n^(n>>13); }
float h21(ivec2 p){ return float(uh(uvec2(p)))/4294967295.; }
vec2 h22(ivec2 p){ uint n=uh(uvec2(p)); return vec2(n&0xffffu,n>>16)/65535.; }
vec3 gnoised(vec2 x){ ivec2 i=ivec2(floor(x)); vec2 f=fract(x); vec2 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.);
  vec2 ga=h22(i)*2.-1.,gb=h22(i+ivec2(1,0))*2.-1.,gc=h22(i+ivec2(0,1))*2.-1.,gd=h22(i+ivec2(1,1))*2.-1.;
  float a=dot(ga,f),b=dot(gb,f-vec2(1,0)),c=dot(gc,f-vec2(0,1)),d=dot(gd,f-vec2(1,1));
  return vec3(a+u.x*(b-a)+u.y*(c-a)+u.x*u.y*(a-b-c+d), ga+u.x*(gb-ga)+u.y*(gc-ga)+u.x*u.y*(ga-gb-gc+gd)+du*(u.yx*(a-b-c+d)+vec2(b,c)-a)); }
float gn(vec2 x){ return gnoised(x).x; }
float fbm(vec2 p,int o){ float a=.5,s=0.; for(int i=0;i<o;i++){ s+=a*gn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+17.3; a*=.5; } return s; }
float pn(vec2 x,int per){ ivec2 i=ivec2(floor(x)); vec2 f=fract(x); vec2 u=f*f*f*(f*(f*6.-15.)+10.);
  #define PW(o) (h22(ivec2(((i+o)%per+per)%per)+per*31)*2.-1.)
  float a=dot(PW(ivec2(0)),f),b=dot(PW(ivec2(1,0)),f-vec2(1,0)),c=dot(PW(ivec2(0,1)),f-vec2(0,1)),d=dot(PW(ivec2(1,1)),f-vec2(1,1));
  return a+u.x*(b-a)+u.y*(c-a)+u.x*u.y*(a-b-c+d); }
`;
// ground height, evaluated once on the GPU at load and shared by the picture and the physics
export const GROUND = /* glsl */`
uniform highp sampler2D tCourse;
vec4 crow(float d,int row){ float q=clamp(d-(${f(D0)}),0.,${f(NR - 1.001)}); int i=int(q); return mix(texelFetch(tCourse,ivec2(i,row),0),texelFetch(tCourse,ivec2(i+1,row),0),q-float(i)); }
float uOf(float n){ float a=abs(n); return sign(n)*(a<=${f(CN)}?a*${f(CS)}:${f(CN * CS)}+${f(CS / CK)}*(exp((a-${f(CN)})*${f(CK)})-1.)); }
float nOf(float u){ float a=abs(u); return sign(u)*(a<=${f(CN * CS)}?a/${f(CS)}:${f(CN)}+log(1.+(a-${f(CN * CS)})*${f(CK / CS)})/${f(CK)}); }
float ridged(vec2 p,float cut){ float a=.5,s=0.,w=1.,fr=1.; vec2 q=p; for(int i=0;i<11;i++){ if(fr>cut) break; vec3 n=gnoised(q); float r=1.-min(1.,abs(n.x)*1.75); r*=r; s+=a*r*w; w=clamp(r*1.9,0.,1.); q=mat2(1.6,1.2,-1.2,1.6)*q+31.7; fr*=2.; a*=.5; } return s; }
float herm(float a,vec4 h){ // smooth rise through control heights at 40,160,500,1400
  float x0,x1,y0,y1,m0,m1; float s0=h.x/40.,s1=(h.y-h.x)/120.,s2=(h.z-h.y)/340.,s3=(h.w-h.z)/900.;
  if(a<40.){ x0=0.;x1=40.;y0=0.;y1=h.x;m0=s0*.35;m1=(s0+s1)*.5; } else if(a<160.){ x0=40.;x1=160.;y0=h.x;y1=h.y;m0=(s0+s1)*.5;m1=(s1+s2)*.5; }
  else if(a<500.){ x0=160.;x1=500.;y0=h.y;y1=h.z;m0=(s1+s2)*.5;m1=(s2+s3)*.5; } else { x0=500.;x1=1400.;y0=h.z;y1=h.w;m0=(s2+s3)*.5;m1=s3*.4; }
  float L=x1-x0,t=min((a-x0)/L,1.25),t2=t*t,t3=t2*t; return (2.*t3-3.*t2+1.)*y0+(t3-2.*t2+t)*L*m0+(3.*t2-2.*t3)*y1+(t3-t2)*L*m1; }
float jumps(float d,float u,inout float calm){ float h=0.;
  ${JUMPS.map(j => `if(abs(d-${f(j.d)})<90.){ float m=1.-smoothstep(${f(j.w)},${f(j.w + 5)},abs(u-(${f(j.u)}))); float k=clamp((d-${f(j.d - j.len)})/${f(j.len)},0.,1.); float up=k*k*(1.6-.6*k)*${f(j.h)};
    calm=min(calm,1.-smoothstep(-46.,-24.,d-${f(j.d)})*(1.-smoothstep(${f(j.gap + 34)},${f(j.gap + 64)},d-${f(j.d)}))*(1.-smoothstep(${f(j.w + 2)},${f(j.w + 14)},abs(u-(${f(j.u)})))));
    ${j.gap ? `float e=2.2*gn(vec2(u*.11,${f(j.d)}))+.8*gn(vec2(u*.43,${f(j.d)})); float inG=smoothstep(.0,1.6,d-${f(j.d)}-max(0.,abs(u)-${f(j.w)})*.12)*(1.-smoothstep(${f(j.gap - 1.8)},${f(j.gap)},d-${f(j.d)}+e)); h-=inG*${f(j.dep)}*(1.-smoothstep(${f(j.w + 14)},${f(j.w + 34)},abs(u))); up*=1.-smoothstep(0.,1.,d-${f(j.d)});` : `up*=1.-smoothstep(0.,2.6,d-${f(j.d)});`}
    h+=up*m; }`).join('\n  ')}
  return h; }
float ground(vec2 xz,float sp){ // sp = sample spacing, used to drop detail that cannot be shown
  float d=-xz.y; vec4 c=crow(d,0),q=crow(d,3); float u=xz.x-c.x,a=max(0.,abs(u)-c.z); vec4 S=crow(d,u<0.?1:2);
  float uc=clamp(u,-c.z,c.z),h=c.y+q.y*uc+.011*uc*uc*(1.-q.x*.6);
  float wall=herm(a,S); float ste=smoothstep(12.,34.,S.x)*smoothstep(3.,16.,a)*(1.-smoothstep(300.,900.,a));
  ste*=smoothstep(-.30,.28,gn(xz/118.+2.7)+.35*gn(xz/41.+6.))*(1.-smoothstep(2.6,6.5,sp));
  if(ste>0.){ float b=wall+19.*gn(xz/97.+4.)+3.2*gn(xz/43.+8.),k=b+5.5*sin(b*.071+3.*gn(xz/210.))+3.*sin(b*.163+1.7),q=k/27.,fl=floor(q),fr=q-fl,wd=.40+.22*gn(vec2(fl*7.3,d/64.)); float t=smoothstep(.08,.08+wd,fr); wall+=ste*.70*((fl+mix(fr*.30,1.,t*(.70+.30*fr)))*27.-q*27.+3.); }
  h+=wall;
  float drop=step(S.x,0.); float soft=smoothstep(0.,5.,a);
  h+=soft*(1.-smoothstep(5.,13.,a))*mix(.55,1.5,drop)*(1.-q.x*.8);                       // wind lip that guards the edge
  float calm=1.; h+=jumps(d,u,calm);
  float R=c.w*calm;
  h+=R*(1.15*gn(xz/21.+3.1)+.32*gn(xz/7.3+9.7)+.05*gn(xz/2.1));
  float A=smoothstep(4.,60.,a),B=smoothstep(30.,420.,a),C=smoothstep(160.,1100.,a); float far=mix(1.,.62,drop);
  h+=A*12.*(ridged(xz/46.+5.3,46./(2.*sp))-.42)*far+A*2.2*gn(xz/17.);
  h+=B*104.*(ridged(xz/260.+1.7,260./(2.*sp))-.40)*far;
  h+=C*430.*(ridged(xz/930.+7.9,930./(2.*sp))-.36);
  h-=smoothstep(1320.,1720.,abs(u))*150.;
  return h; }
`;
export const LIGHT = /* glsl */`
uniform vec3 uSun,uSunCol,uSkyUp,uSkyLo,uFogCol,uFogSun,uHeadPos,uHeadDir; uniform float uNight,uFogBase,uFogB,uHaze,uHead,uCave,uTime;
vec3 atmos(vec3 col,vec3 wp){ vec3 v=wp-cameraPosition; float D=length(v); vec3 rd=v/D; const float k=1./95.; float fy=rd.y*D*k;
  float od=uFogB*exp(-max(cameraPosition.y-uFogBase,-60.)*k)*D*(abs(fy)>1e-3?(1.-exp(-fy))/fy:1.)+uHaze*D; float f=1.-exp(-od*(1.-uCave*.85));
  float m=pow(max(dot(rd,uSun),0.),7.); return mix(col,(uFogCol+uFogSun*m)*(1.-uCave*.8),f); }
float headlight(vec3 wp,out vec3 L){ vec3 v=wp-uHeadPos; float D=length(v); L=-v/D; float c=dot(v/D,uHeadDir); float beam=pow(smoothstep(.72,1.,c),3.)*1.5+smoothstep(.2,.95,c)*.05; return uHead*beam*105./(58.+D*D*.075)*smoothstep(210.,60.,D); }
`;
