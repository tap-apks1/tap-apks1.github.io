import{J as e,M as t,Un as n,Y as r,_ as i,_t as a,bt as o,gr as s,hr as c,l,mr as u,u as d,xt as f}from"./three.core-C_RNi_yL.js";import{s as p}from"./index-CjgEwQlO.js";var m=44;function h(e,t,n){return a.smoothstep(e,t,n)}var g={1:[16251903,1714762,15005439],2:[14876662,727603,7533268],3:[15659775,1315880,13489919]},_=`
attribute vec4 aA; // angle, phase, rate, width (css px)
attribute vec4 aB; // kind (0 white, 1 ink, 2 mote), length, seed, 0
uniform float uFlow;
uniform vec2 uRes;
uniform vec2 uCentre;
uniform vec4 uStr;    // white, ink, mote, stretch
uniform vec2 uWhoosh; // amount, side (-1 left, 1 right)
uniform float uDpr;
varying vec2 vUv;
varying vec2 vNdc;
varying float vKind;
varying float vAlpha;
void main() {
  float kind = aB.x;
  float cyc = aA.y + uFlow * aA.z;
  float p = fract(cyc);
  float n = floor(cyc);
  // a new lane every pass (the golden angle), so no streak repeats its path
  float ang = aA.x + n * 2.39996 + sin(n * 12.9898 + aB.z) * 0.35;
  vec2 d = vec2(cos(ang), sin(ang));
  float sideK = clamp(d.x * uWhoosh.y, 0.0, 1.0) * uWhoosh.x;
  float str = kind < 0.5 ? uStr.x : (kind < 1.5 ? uStr.y : uStr.z);
  str += sideK * (kind < 1.5 ? 1.2 : 0.4);
  vAlpha = str * smoothstep(0.0, 0.22, p) * (1.0 - smoothstep(0.9, 1.0, p));
  vUv = position.xy;
  vKind = kind;
  if (vAlpha < 0.003) {
    vNdc = vec2(0.0);
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  // perspective-like travel out from the vanishing point: slow and small far off, fast at the edges
  float lenP = aB.y * (kind > 1.5 ? 0.045 : (0.08 + 0.17 * uStr.w + 0.16 * sideK));
  float rH = 0.28 / (1.0 - 0.78 * p);
  float rT = 0.28 / (1.0 - 0.78 * max(0.0, p - lenP));
  float R = 0.5 * max(uRes.x, uRes.y);
  vec2 cPx = (uCentre * 0.5 + 0.5) * uRes;
  vec2 head = cPx + d * rH * R;
  vec2 tail = cPx + d * rT * R;
  vec2 perp = vec2(-d.y, d.x);
  float w = aA.w * uDpr * (0.6 + 1.4 * p) * (1.0 + 1.0 * sideK);
  if (kind > 1.5) w *= 2.2;
  vec2 px = mix(tail, head, position.y) + perp * position.x * w * 0.5;
  vec2 ndc = px / uRes * 2.0 - 1.0;
  vNdc = ndc;
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`,v=`
uniform vec3 uWhite;
uniform vec3 uInk;
uniform vec3 uMote;
uniform vec4 uHero;   // riders' ellipse: NDC centre, radii
uniform float uBottom;
varying vec2 vUv;
varying vec2 vNdc;
varying float vKind;
varying float vAlpha;
void main() {
  float a;
  vec3 col;
  if (vKind > 1.5) {
    // a mote streaked by the speed: soft round head, bright core
    vec2 q = vec2(vUv.x, (vUv.y - 0.5) * 2.0);
    float r = length(q);
    a = 1.0 - smoothstep(0.4, 1.0, r);
    col = mix(uMote, vec3(1.0), (1.0 - smoothstep(0.0, 0.5, r)) * 0.45);
  } else {
    // a needle: a point at the inner end, widest at the outer, a cel-hard edge with one pixel of AA
    float hw = 0.1 + 0.9 * pow(vUv.y, 0.85);
    float x = abs(vUv.x);
    float aa = max(fwidth(vUv.x) * 1.2, 1e-3);
    a = 1.0 - smoothstep(hw - aa, hw, x);
    a *= smoothstep(0.0, 0.3, vUv.y) * (1.0 - smoothstep(0.93, 1.0, vUv.y));
    col = vKind < 0.5 ? uWhite : uInk;
  }
  vec2 e = (vNdc - uHero.xy) / uHero.zw;
  a *= smoothstep(1.0, 1.22, length(e));
  a *= smoothstep(uBottom, uBottom + 0.3, vNdc.y);
  a *= vAlpha;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
}
`,y=class{mesh;mat;flow=0;whoosh=0;whooshSide=0;white=0;ink=0;motes=0;stretch=0;act=-1;tmp=new c;tmpB=new c;res=new u;constructor(){let t=new r;t.setAttribute(`position`,new l(new Float32Array([-1,0,0,1,0,0,-1,1,0,1,1,0]),3)),t.setIndex([0,1,2,2,1,3]);let a=new Float32Array(296),c=new Float32Array(296),d=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};for(let e=0;e<74;e++){let t=e>=m;a[e*4]=e*2.39996+d(e,1)*.4,a[e*4+1]=d(e,2),a[e*4+2]=(t?.55:.75)+d(e,3)*.55,a[e*4+3]=t?2.2+d(e,4)*2.2:1.6+d(e,4)*2.2,c[e*4]=t?2:+(e%3==2),c[e*4+1]=t?.6+d(e,5)*.8:.55+d(e,5)*.6,c[e*4+2]=d(e,6)*10}t.setAttribute(`aA`,new e(a,4)),t.setAttribute(`aB`,new e(c,4)),t.instanceCount=74,this.mat=new n({vertexShader:_,fragmentShader:v,uniforms:{uFlow:{value:0},uRes:{value:new u(1,1)},uCentre:{value:new u},uStr:{value:new s},uWhoosh:{value:new u},uDpr:{value:1},uWhite:{value:new i},uInk:{value:new i},uMote:{value:new i},uHero:{value:new s(0,-.35,.3,.25)},uBottom:{value:-1}},transparent:!0,depthTest:!1,depthWrite:!1,side:2,forceSinglePass:!0,fog:!1}),this.mesh=new o(t,this.mat),this.mesh.name=`SpeedLines`,this.mesh.frustumCulled=!1,this.mesh.renderOrder=996,this.mesh.visible=!1,this.mesh.userData.noOutline=!0,this.mesh.userData.solid=!1}nearMiss(e,t=1){this.whoosh=Math.max(this.whoosh,t),this.whooshSide=e<0?-1:1}update(e,t,n,r,i,o,s,c){let l=t.speed/p(t.actId),u=h(l,.72,1),d=h(l,1.08,1.75),f=t.boost,m=t.actId===3?.85:1,_=((t.actId===1?.12:.28)*u+.4*d+.42*f)*m,v=.5*f+.18*d,y=t.actId===2?.6*u+.25*f:t.actId===1?(.08+.55*t.lowWater)*u+.25*f:.12*u+.2*f,b=t.reduced?.35:1;_*=b,v*=b,y*=b;let x=1-Math.exp(-6*e);this.white+=(_-this.white)*x,this.ink+=(v-this.ink)*x,this.motes+=(y-this.motes)*x,this.stretch+=(Math.max(f,d)-this.stretch)*x,this.whoosh=Math.max(0,this.whoosh-e*1.5);let S=this.whoosh*this.whoosh*(3-2*this.whoosh)*b,C=Math.max(this.white,this.ink,this.motes,S)>.012&&l>.3;if(this.mesh.visible=C,!C)return;this.flow+=e*Math.max(0,t.speed)*(t.reduced?.012:.022)*(1+.25*f+.6*S),this.flow>4096&&(this.flow-=4096);let w=this.mat.uniforms;if(this.act!==t.actId){this.act=t.actId;let e=g[t.actId]??g[3];w.uWhite.value.setHex(e[0]),w.uInk.value.setHex(e[1]),w.uMote.value.setHex(e[2])}w.uFlow.value=this.flow,w.uStr.value.set(this.white,this.ink,this.motes,this.stretch),w.uWhoosh.value.set(S,this.whooshSide),r&&(r.getDrawingBufferSize(this.res),w.uRes.value.copy(this.res),w.uDpr.value=r.getPixelRatio()),w.uBottom.value=t.touch?-.42:-.78,n.updateMatrixWorld(),this.tmp.copy(i).addScaledVector(c,260).project(n),w.uCentre.value.set(a.clamp(this.tmp.x,-.6,.6),a.clamp(this.tmp.y,-.6,.6)),this.tmp.copy(i).addScaledVector(s,.9).project(n);let T=this.tmp.x,E=this.tmp.y;this.tmpB.copy(i).addScaledVector(o,5.8).addScaledVector(s,.9).project(n);let D=Math.abs(this.tmpB.x-T);this.tmpB.copy(i).addScaledVector(s,3.2).project(n);let O=Math.abs(this.tmpB.y-E);w.uHero.value.set(T,E,Math.min(1.6,D+.05),Math.min(1.2,O*1.2+.05))}debug(){return{white:+this.white.toFixed(3),ink:+this.ink.toFixed(3),motes:+this.motes.toFixed(3),whoosh:+this.whoosh.toFixed(3),visible:this.mesh.visible}}},b=28,x=.42,S=class{mesh;pts=new Float32Array(168);age=new Float32Array(56);pos;col;posAttr;colAttr;str=[0,0];primed=!1;color=new i;a=new c;b=new c;c=new c;d=new c;constructor(){this.pos=new Float32Array(336),this.col=new Float32Array(448);let e=[];for(let t=0;t<2;t++)for(let n=0;n<27;n++){let r=(t*b+n)*2;e.push(r,r+1,r+2,r+2,r+1,r+3)}let n=new d;this.posAttr=new l(this.pos,3),this.posAttr.setUsage(t),this.colAttr=new l(this.col,4),this.colAttr.setUsage(t),n.setAttribute(`position`,this.posAttr),n.setAttribute(`color`,this.colAttr),n.setIndex(e);let r=new f({vertexColors:!0,transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0});this.mesh=new o(n,r),this.mesh.name=`MoWingtipContrails`,this.mesh.frustumCulled=!1,this.mesh.visible=!1,this.mesh.renderOrder=5,this.mesh.userData.noOutline=!0,this.mesh.userData.solid=!1}reset(){this.primed=!1,this.str[0]=this.str[1]=0,this.mesh.visible=!1}update(e,t,n,r,i,o,s){let c=1-Math.exp(-(i>this.str[0]?7:3.5)*e);this.str[0]+=(i-this.str[0])*c,this.str[1]+=(o-this.str[1])*(1-Math.exp(-(o>this.str[1]?7:3.5)*e));let l=this.pts,u=this.age,d=this.primed&&Math.hypot(l[0]-t.x,l[1]-t.y,l[2]-t.z)>30;if(!this.primed||d){for(let e=0;e<2;e++){let r=e===0?t:n;for(let t=0;t<b;t++){let n=(e*b+t)*3;l[n]=r.x,l[n+1]=r.y,l[n+2]=r.z,u[e*b+t]=x}}this.primed=!0}else for(let r=0;r<2;r++){let i=r*b;l.copyWithin((i+1)*3,i*3,(i+b-1)*3),u.copyWithin(i+1,i,i+b-1);let a=r===0?t:n;l[i*3]=a.x,l[i*3+1]=a.y,l[i*3+2]=a.z,u[i]=0;for(let t=1;t<b;t++)u[i+t]+=e}let f=this.str[0]>.03||this.str[1]>.03;if(this.mesh.visible=f,!f)return;this.color.setHex(s);let p=this.pos,m=this.col;for(let e=0;e<2;e++){let t=this.str[e],n=e*b;for(let e=0;e<b;e++){let i=(n+e)*3;this.a.set(l[i],l[i+1],l[i+2]);let o=(n+(e<27?e+1:e-1))*3;this.b.set(l[o],l[o+1],l[o+2]).sub(this.a),e===27&&this.b.negate(),this.c.copy(r).sub(this.a),this.d.crossVectors(this.b,this.c);let s=this.d.length();s>1e-5?this.d.multiplyScalar(1/s):this.d.set(0,1,0);let c=Math.min(1,u[n+e]/x),d=.05+.26*c,f=(n+e)*2;p[f*3]=this.a.x-this.d.x*d,p[f*3+1]=this.a.y-this.d.y*d,p[f*3+2]=this.a.z-this.d.z*d,p[f*3+3]=this.a.x+this.d.x*d,p[f*3+4]=this.a.y+this.d.y*d,p[f*3+5]=this.a.z+this.d.z*d;let g=a.smoothstep(Math.sqrt(this.c.lengthSq()),4,9),_=t*.6*h(e,0,2.5)*(1-c)**1.6*g;for(let e=0;e<2;e++){let t=(f+e)*4;m[t]=this.color.r,m[t+1]=this.color.g,m[t+2]=this.color.b,m[t+3]=_}}}this.posAttr.needsUpdate=!0,this.colAttr.needsUpdate=!0}debug(){return{left:+this.str[0].toFixed(3),right:+this.str[1].toFixed(3),visible:this.mesh.visible}}};export{y as SpeedLines,S as WingContrails,p as cruiseFor};