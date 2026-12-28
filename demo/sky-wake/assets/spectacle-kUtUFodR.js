import{t as e}from"./songFx-DOH59ygT.js";import{L as t,_ as n,j as r}from"./core-BnValYRQ.js";import{d as i,g as a}from"./filmCache-BsxGelTR.js";import{J as o,M as s,U as c,Un as l,Y as u,_ as d,_t as f,bt as p,gr as m,hr as h,l as g,mr as _,u as ee}from"./three.core-C_RNi_yL.js";var v=72,y=40,te=40,ne=`
attribute vec4 aA; // angle, phase, rate, width (css px)
attribute vec4 aB; // kind (0 streak, 1 ring segment), length, seed, inner radius
uniform float uFlow;
uniform vec2 uRes;
uniform vec2 uCentre;
uniform vec4 uStr;   // streaks, boost, ring age 0..1, ring strength
uniform vec4 uHero;  // riders' ellipse: NDC centre, radii
uniform float uDpr;
varying vec2 vUv;
varying vec2 vNdc;
varying float vAlpha;
varying float vKind;
void main() {
  vKind = aB.x;
  vUv = position.xy;
  float R = 0.5 * max(uRes.x, uRes.y);
  vec2 px;
  if (aB.x < 0.5) {
    float cyc = aA.y + uFlow * aA.z;
    float p = fract(cyc);
    float n = floor(cyc);
    float ang = aA.x + n * 2.39996 + sin(n * 12.9898 + aB.z) * 0.3;
    vec2 d = vec2(cos(ang), sin(ang));
    vAlpha = uStr.x * smoothstep(0.0, 0.25, p) * (1.0 - smoothstep(0.82, 1.0, p));
    if (vAlpha < 0.003) { vNdc = vec2(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    // out from the vanishing point, slow far off and fast at the edges; boost draws them long
    float lenP = aB.y * (0.1 + 0.22 * uStr.y);
    float r0 = aB.w;
    float rH = r0 / (1.0 - 0.8 * p);
    float rT = r0 / (1.0 - 0.8 * max(0.0, p - lenP));
    vec2 c = (uCentre * 0.5 + 0.5) * uRes;
    vec2 head = c + d * rH * R;
    vec2 tail = c + d * rT * R;
    vec2 perp = vec2(-d.y, d.x);
    float w = aA.w * uDpr * (0.5 + 1.6 * p) * (1.0 + 0.7 * uStr.y);
    // tapered: a point at the inner end, its full width just short of the outer
    w *= 0.15 + 0.85 * smoothstep(0.0, 0.75, position.y);
    px = mix(tail, head, position.y) + perp * position.x * w * 0.5;
  } else {
    // a segment of the boost's shock ring, round the riders
    float t = uStr.z;
    vAlpha = uStr.w * pow(1.0 - t, 1.6) * smoothstep(0.0, 0.08, t);
    if (vAlpha < 0.003) { vNdc = vec2(0.0); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec2 c = (uHero.xy * 0.5 + 0.5) * uRes;
    float ease = 1.0 - pow(1.0 - t, 2.4);
    float rr = (0.22 + 1.25 * ease) * R;
    float a0 = aA.x;
    float span = 6.2832 / ${te.toFixed(1)} * 0.62;
    float ang = a0 + (position.y - 0.5) * span * 2.0;
    vec2 d = vec2(cos(ang), sin(ang));
    float thick = (26.0 * (1.0 - 0.7 * t) + 6.0) * uDpr;
    // (squashed a little: a disc of air seen from behind, not a hoop round the lens)
    px = c + vec2(d.x, d.y * 0.62) * rr + d * position.x * thick * 0.5;
  }
  vec2 ndc = px / uRes * 2.0 - 1.0;
  vNdc = ndc;
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`,re=`
uniform vec3 uTint;
uniform vec4 uHero;
uniform float uBottom;
varying vec2 vUv;
varying vec2 vNdc;
varying float vAlpha;
varying float vKind;
void main() {
  float x = vUv.x;
  float y = vUv.y;
  float a;
  vec3 col;
  if (vKind < 0.5) {
    // soft across (no hard edge), brightest just short of its outer end, gone at both ends
    float across = exp(-x * x * 3.2);
    float along = smoothstep(0.0, 0.7, y) * (1.0 - smoothstep(0.86, 1.0, y));
    a = across * along;
    col = mix(uTint, vec3(1.0), exp(-x * x * 14.0) * 0.55 * along);
  } else {
    float across = exp(-x * x * 2.6);
    float along = smoothstep(0.0, 0.25, y) * (1.0 - smoothstep(0.75, 1.0, y));
    a = across * mix(1.0, along, 0.35);
    col = mix(uTint, vec3(1.0), 0.5);
  }
  vec2 e = (vNdc - uHero.xy) / uHero.zw;
  a *= smoothstep(1.0, 1.35, length(e));
  a *= smoothstep(uBottom, uBottom + 0.35, vNdc.y);
  a *= vAlpha;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col * a, a * 0.85);
}
`,ie=`
attribute vec2 aUv;
attribute vec4 aInfo; // kind (0 ring, 1 flash, 2 beam), alpha, age 0..1, seed
attribute vec3 aCol;
varying vec2 vUv;
varying vec4 vInfo;
varying vec3 vCol;
void main() {
  vUv = aUv;
  vInfo = aInfo;
  vCol = aCol;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,ae=`
uniform float uTime;
varying vec2 vUv;
varying vec4 vInfo;
varying vec3 vCol;
void main() {
  float kind = vInfo.x;
  float t = vInfo.z;
  float a;
  vec3 col;
  if (kind < 0.5) {
    float d = length(vUv);
    float band = (d - 0.8) / (0.05 + 0.1 * t);
    a = exp(-band * band) * 0.85 + 0.05 * (1.0 - smoothstep(0.0, 0.8, d)) * (1.0 - t);
    a *= 1.0 - smoothstep(0.96, 1.0, d);
    col = mix(vCol, vec3(1.0), exp(-band * band) * 0.35 * (1.0 - t));
  } else if (kind < 1.5) {
    float d = length(vUv);
    a = exp(-d * d * 7.0) * 0.75;
    col = mix(vCol, vec3(1.0), exp(-d * d * 18.0));
  } else {
    float x = vUv.x;
    float y = vUv.y;
    float ripple = 0.85 + 0.15 * sin(y * 60.0 - uTime * 70.0 + vInfo.w);
    float body = exp(-x * x * 3.0) * 0.55 * ripple;
    float core = exp(-x * x * 45.0);
    float ends = smoothstep(0.0, 0.04, y) * (1.0 - smoothstep(0.97, 1.0, y));
    // it fires from the oar: the near end lets go first
    ends *= smoothstep(t * 1.1 - 0.1, t * 1.1 + 0.05, y);
    a = (body + core) * ends;
    col = mix(vCol, vec3(1.0), core / max(1e-3, body + core));
  }
  a *= vInfo.y;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col * a, a * 0.6);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,b=10;function oe(e){e.blending=5,e.blendEquation=100,e.blendSrc=201,e.blendDst=205,e.blendEquationAlpha=100,e.blendSrcAlpha=200,e.blendDstAlpha=201,e.userData.keepsAlpha=!0}function x(){let x=new c;x.name=`Act3Spectacle`;let S=i.isLite,se=S?y:v,C=se+te,w=new u;w.setAttribute(`position`,new g(new Float32Array([-1,0,0,1,0,0,-1,1,0,1,1,0]),3)),w.setIndex([0,1,2,2,1,3]);let T=new Float32Array(C*4),E=new Float32Array(C*4),D=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)};for(let e=0;e<C;e++)if(e>=se){let t=e-se;T[e*4]=t/te*Math.PI*2,E[e*4]=1}else T[e*4]=e*2.39996+D(e,1)*.5,T[e*4+1]=D(e,2),T[e*4+2]=.7+D(e,3)*.6,T[e*4+3]=(S?3.2:2.6)+D(e,4)*3.4,E[e*4+1]=.5+D(e,5)*.7,E[e*4+2]=D(e,6)*10,E[e*4+3]=D(e,7)<.2?.16+D(e,8)*.1:.32+D(e,8)*.22;w.setAttribute(`aA`,new o(T,4)),w.setAttribute(`aB`,new o(E,4)),w.instanceCount=C;let O=new l({vertexShader:ne,fragmentShader:re,uniforms:{uFlow:{value:0},uRes:{value:new _(1,1)},uCentre:{value:new _},uStr:{value:new m},uHero:{value:new m(0,-.35,.3,.25)},uDpr:{value:1},uTint:{value:new d(14478591)},uBottom:{value:-1}},transparent:!0,depthTest:!1,depthWrite:!1,side:2,forceSinglePass:!0,fog:!1});oe(O);let k=new p(w,O);k.name=`Act3SpeedStreaks`,k.frustumCulled=!1,k.renderOrder=996,k.visible=!1,k.userData.noOutline=!0,k.userData.solid=!1,x.add(k);let A=Array.from({length:b},()=>({kind:0,age:1,life:0,size:1,a:new h,b:new h,col:new d,seed:0,vel:new h,fixed:-1})),j=new Float32Array(120),M=new Float32Array(80),N=new Float32Array(160),ce=new Float32Array(120),le=[];for(let e=0;e<b;e++)le.push(e*4,e*4+1,e*4+2,e*4+2,e*4+1,e*4+3);let P=new ee,ue=new g(j,3).setUsage(s),de=new g(M,2).setUsage(s),fe=new g(N,4).setUsage(s),pe=new g(ce,3).setUsage(s);P.setAttribute(`position`,ue),P.setAttribute(`aUv`,de),P.setAttribute(`aInfo`,fe),P.setAttribute(`aCol`,pe),P.setIndex(le);let F=new l({vertexShader:ie,fragmentShader:ae,uniforms:{uTime:{value:0}},transparent:!0,depthWrite:!1,side:2,forceSinglePass:!0,fog:!1});oe(F);let I=new p(P,F);I.name=`Act3ImpactLight`,I.frustumCulled=!1,I.renderOrder=12,I.visible=!1,I.userData.noOutline=!0,I.userData.solid=!1,x.add(I);let L=(e,t,n,i,a,o)=>{let s=A[2];for(let e=2;e<b;e++){let t=A[e];t.age/Math.max(.001,t.life)>s.age/Math.max(.001,s.life)&&(s=t)}s.kind=e,s.age=0,s.life=t;let c=r.camera;return s.size=e===2||!c?n:Math.min(n,Math.max(1.5,c.position.distanceTo(i)*.22)),s.a.copy(i),a&&s.b.copy(a),s.col.setHex(o),s.seed=Math.random()*100,s.vel.set(0,0,0),s},me=t=>{if(e.castPos.lengthSq()>1)return t.copy(e.castPos),!0;let r=n.flight?.getHeroGroup();return r?(r.updateWorldMatrix(!0,!1),t.set(0,1.9,-.4).applyMatrix4(r.matrixWorld),!0):!1},R=new h,z=new h,B=new h,V=new h,H=new h,U=new h,W=new h,he=new _,ge=new d(1,1,1),_e=a.on(`fx:impact`,({position:e,strength:t,kind:n})=>{if(n===`note`||n===`hurt`)return;let r=n===`defeat`||n===`blast`,i=f.clamp(t,.4,1);r?(me(z)&&z.distanceTo(e)<260&&L(2,.4,(S?1.4:1.8)*i,z,e,16762976),L(0,.55,9*i,e,null,16769184),L(0,.6,11*i,e,null,10479871),L(1,.2,6*i,e,null,16769696)):(L(0,.5,8*i,e,null,16761466),L(1,.18,4.5*i,e,null,16767136))}),ve=a.on(`duet:beat`,({phase:e,grade:t})=>{if(e!==`answer`||!t||t===`miss`||!me(B))return;let n=t===`perfect`?3:2;B.addScaledVector(i.up,1.2);for(let e=0;e<n;e++)L(1,1.6+Math.random()*.6,.45+Math.random()*.3,B,null,t===`perfect`?16767370:10483164).vel.set((Math.random()-.5)*3,3.5+Math.random()*2.5,(Math.random()-.5)*3).addScaledVector(i.forward,i.speed*.97)}),G=[],ye=0,be=0,xe=()=>{let e=r.scene;e&&e.traverse(e=>{if(e.name!==`SpeedLines`&&e.name!==`AnnulusWindLines150`)return;let t=e.material;t&&t.visible&&!G.includes(t)&&(t.visible=!1,G.push(t))})},K=0,q=0,J=0,Se=!1,Y=1,X=0,Z=0,Q=0,$=0,Ce=()=>!!n.cameraRig?.cinematicOverride?.active;return{group:x,update(e,a){Z=a,G.length<2&&ye<30&&(be+=e,(ye===0||be>=.5)&&(be=0,ye++,xe()));let o=r.camera,s=r.renderer;if(!o)return;let c=Ce(),l=i.paused||c||i.waitingForPlayer,u=Math.max(1,i.baseSpeed),d=i.speed/u,p=f.smoothstep(d,.7,1),m=i.isBoosting&&!l;J+=(+!!m-J)*(1-Math.exp(-(m?7:3)*e));let h=l?0:.4*p+.55*J;q+=(h-q)*(1-Math.exp(-5*e)),m&&!Se&&(Y=0,X=1,n.cameraRig?.punch?.(2.6,0,0,.06)),Se=m,Y<1&&(Y=Math.min(1,Y+e/.55)),l&&(X=0);let g=q>.012&&d>.3||Y<1&&X>0;if(k.visible=g,g){K+=e*Math.max(0,i.speed)*.02*(1+.5*J),K>4096&&(K-=4096);let n=O.uniforms;n.uFlow.value=K,n.uStr.value.set(q,J,Y,X*(S?.5:.65)),s instanceof t&&(s.getDrawingBufferSize(he),n.uRes.value.copy(he),n.uDpr.value=s.getPixelRatio()),n.uBottom.value=i.hasTouch?-.42:-.85;let a=r.scene?.fog,c=n.uTint.value;a?c.copy(a.color).lerp(ge,.62):c.setHex(14478591),o.updateMatrixWorld(),R.copy(i.position),z.copy(R).addScaledVector(i.forward,260).project(o),n.uCentre.value.set(f.clamp(z.x,-.6,.6),f.clamp(z.y,-.6,.6)),z.copy(R).addScaledVector(i.up,.9).project(o);let l=z.x,u=z.y;B.copy(R).addScaledVector(i.right,6.2).addScaledVector(i.up,.9).project(o);let d=Math.abs(B.x-l);B.copy(R).addScaledVector(i.up,3.4).project(o);let p=Math.abs(B.y-u);n.uHero.value.set(l,u,Math.min(1.6,d+.06),Math.min(1.2,p*1.25+.06))}F.uniforms.uTime.value=Z,Q=0;let _=l?0:i.beamHoldTime,ee=f.clamp((_-.12)/.7,0,1);$+=(ee-$)*(1-Math.exp(-(ee>$?10:14)*e));let v=A[0],y=A[1];if($>.01&&me(B)){let e=.85+.15*Math.sin(Z*(8+10*$));v.kind=1,v.a.copy(B),v.size=(.45+.8*$)*e,v.col.setHex(i.beamChargeRings>=3?16773312:16762976),v.fixed=.2+.4*$,v.life=1;let t=Z*1.6%1;y.kind=0,y.a.copy(B),y.size=(2.4-1.7*t)*(.6+.4*$),y.col.setHex(16769184),y.fixed=$*.5*Math.sin(t*Math.PI),y.life=1}else v.fixed=-1,y.fixed=-1;o.getWorldPosition(V),H.setFromMatrixColumn(o.matrixWorld,0),U.setFromMatrixColumn(o.matrixWorld,1);for(let t=0;t<b;t++){let n=A[t],r=t<2;!r&&n.age<n.life&&(n.age+=e,n.vel.lengthSq()>0&&(n.a.addScaledVector(n.vel,e),n.vel.multiplyScalar(Math.exp(-1.2*e))));let i=r?.35:Math.min(1,n.age/Math.max(.001,n.life)),a=r?n.fixed>.003:i<1,o=0,s=t*4;if(a){if(Q++,n.kind===2){o=1-i*i,z.subVectors(n.b,n.a),B.copy(n.a).addScaledVector(z,.5).sub(V),W.crossVectors(z,B),W.lengthSq()<1e-8&&W.copy(H),W.normalize().multiplyScalar(n.size*(1-.5*i));for(let e=0;e<4;e++){let t=e>>1?n.b:n.a,r=e&1?1:-1;j[(s+e)*3]=t.x+W.x*r,j[(s+e)*3+1]=t.y+W.y*r,j[(s+e)*3+2]=t.z+W.z*r,M[(s+e)*2]=r,M[(s+e)*2+1]=e>>1}}else{let e=n.kind===0?.25+.9*(1-(1-i)**2.2):.7+.5*i;o=n.kind===0?(1-i)**1.4:(1-i)*(1-i),r?(e=1,o=n.fixed):n.vel.lengthSq()>0&&(e=.6+.4*Math.sin(Math.min(1,i*3)*Math.PI*.5),o=Math.min(1,i*4)*(1-i));let t=n.size*e;z.subVectors(V,n.a);let a=z.length();o*=f.smoothstep(a,t*1.5+2,t*3+6),z.multiplyScalar((r?0:Math.min(4,a*.3))/Math.max(.001,a)).add(n.a);for(let e=0;e<4;e++){let n=e&1?1:-1,r=e>>1?1:-1;j[(s+e)*3]=z.x+(H.x*n+U.x*r)*t,j[(s+e)*3+1]=z.y+(H.y*n+U.y*r)*t,j[(s+e)*3+2]=z.z+(H.z*n+U.z*r)*t,M[(s+e)*2]=n,M[(s+e)*2+1]=r}}}for(let e=0;e<4;e++)N[(s+e)*4]=n.kind,N[(s+e)*4+1]=a?o:0,N[(s+e)*4+2]=i,N[(s+e)*4+3]=n.seed,ce[(s+e)*3]=n.col.r,ce[(s+e)*3+1]=n.col.g,ce[(s+e)*3+2]=n.col.b,a||(j[(s+e)*3]=V.x,j[(s+e)*3+1]=V.y-1e4,j[(s+e)*3+2]=V.z)}I.visible=Q>0,Q>0&&(ue.needsUpdate=!0,de.needsUpdate=!0,fe.needsUpdate=!0,pe.needsUpdate=!0)},debug(){return{streaks:+q.toFixed(3),boost:+J.toFixed(3),ring:+Y.toFixed(2),cards:Q}},dispose(){_e(),ve();for(let e of G)e.visible=!0;G.length=0,w.dispose(),O.dispose(),P.dispose(),F.dispose(),x.removeFromParent()}}}export{x as createAct3Spectacle};