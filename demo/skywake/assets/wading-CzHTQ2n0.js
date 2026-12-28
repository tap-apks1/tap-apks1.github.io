import{_ as e,g as t,j as n,w as r}from"./core-BnValYRQ.js";import{d as i,g as a}from"./filmCache-BsxGelTR.js";import{B as o,Ht as s,J as c,Lt as l,M as u,N as d,R as f,U as p,Un as m,Y as h,_ as g,_t as _,bt as v,hr as y,rr as b,u as x,w as S,yt as C}from"./three.core-C_RNi_yL.js";var w=-4.5,T=5.8,E=.63,ee=6.2,te=.035,ne=1.8,D=[`fore_a`,`fore_b`,`hind_c`,`hind_d`],O=[[-.075,-.225],[.076,-.13],[.09,.19],[-.079,.215]],re=(O[0][0]+O[1][0]+O[2][0]+O[3][0])/4,ie=(O[0][1]+O[1][1]+O[2][1]+O[3][1])/4,ae=[.25,.75,.5,0],oe=0,se=-1.4,k=new y,A=new y,j=new y,M=new y,N=new y,P=new y,F=new y,I=new y,ce=new y,le=new y,L=new y,ue=new y,R=new s,de=new s,fe=new s,z=new s,pe=new d,me=new y(0,1,0),B=2654435769;function V(){B=B+1831565813|0;let e=B;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function H(e,t){return e.matrixWorld.decompose(M,t,ue),t}function he(e,t){H(e,de),H(e.parent,fe),e.quaternion.copy(fe.invert().multiply(t).multiply(de))}function U(e,t,n){Math.abs(n)<1e-4||(R.setFromAxisAngle(t,n),he(e,R))}function ge(e){return e.dip-(e.planted?0:.55*Math.sin(Math.PI*e.u))}var W=new Map;function G(e,t){let n=e.getIndex(),r=e.getAttribute(`position`),i=e.getAttribute(`normal`),a=e.getAttribute(`uv`),o=e.getAttribute(`skinIndex`),s=e.getAttribute(`skinWeight`);if(!n||!r||!i||!o||!s)return e;let c=r.count,l=[],u=[],d=[],p=[],m=[];for(let e=0;e<c;e++)l.push(r.getX(e),r.getY(e),r.getZ(e)),u.push(i.getX(e),i.getY(e),i.getZ(e)),d.push(a?a.getX(e):0,a?a.getY(e):0),p.push(o.getX(e),o.getY(e),o.getZ(e),o.getW(e)),m.push(s.getX(e),s.getY(e),s.getZ(e),s.getW(e));let h=new Int32Array(c),g=new Map;for(let e=0;e<c;e++){let t=`${Math.round(l[e*3]*1e4)},${Math.round(l[e*3+1]*1e4)},${Math.round(l[e*3+2]*1e4)}`,n=g.get(t);n===void 0&&(n=g.size,g.set(t,n)),h[e]=n}let _=e=>{let n=0,r=-1;for(let t=0;t<4;t++)m[e*4+t]>n&&(n=m[e*4+t],r=p[e*4+t]);return t.has(r)},v=n.count/3,y=(e,t)=>h[e]<h[t]?h[e]*1048576+h[t]:h[t]*1048576+h[e],S=new Set;for(let e=0;e<v;e++){let t=n.getX(e*3),r=n.getX(e*3+1),i=n.getX(e*3+2);Number(_(t))+Number(_(r))+Number(_(i))<2||(S.add(y(t,r)),S.add(y(r,i)),S.add(y(i,t)))}let C=new Map,w=(e,t)=>{let n=e<t?e*1048576+t:t*1048576+e,r=C.get(n);if(r!==void 0)return r;let i=l.length/3,a=[0,1,2].map(n=>(l[e*3+n]+l[t*3+n])*.5),o=(a[0]-l[e*3])*u[e*3]+(a[1]-l[e*3+1])*u[e*3+1]+(a[2]-l[e*3+2])*u[e*3+2],s=(a[0]-l[t*3])*u[t*3]+(a[1]-l[t*3+1])*u[t*3+1]+(a[2]-l[t*3+2])*u[t*3+2];for(let n=0;n<3;n++)l.push(a[n]-.375*(o*u[e*3+n]+s*u[t*3+n]));let c=u[e*3]+u[t*3],f=u[e*3+1]+u[t*3+1],h=u[e*3+2]+u[t*3+2],g=Math.hypot(c,f,h)||1;c/=g,f/=g,h/=g,u.push(c,f,h),d.push((d[e*2]+d[t*2])*.5,(d[e*2+1]+d[t*2+1])*.5);let _=new Map;for(let n of[e,t])for(let e=0;e<4;e++){let t=m[n*4+e]*.5;t>0&&_.set(p[n*4+e],(_.get(p[n*4+e])??0)+t)}let v=[..._.entries()].sort((e,t)=>t[1]-e[1]).slice(0,4),y=v.reduce((e,t)=>e+t[1],0)||1;for(let e=0;e<4;e++)p.push(v[e]?.[0]??0),m.push((v[e]?.[1]??0)/y);return C.set(n,i),i},T=[];for(let e=0;e<v;e++){let t=n.getX(e*3),r=n.getX(e*3+1),i=n.getX(e*3+2),a=S.has(y(t,r)),o=S.has(y(r,i)),s=S.has(y(i,t)),c=Number(a)+Number(o)+Number(s);if(c===0){T.push(t,r,i);continue}if(c===3){let e=w(t,r),n=w(r,i),a=w(i,t);T.push(t,e,a,e,r,n,a,n,i,e,n,a);continue}let[l,u,d]=[t,r,i],[f,p]=[a,o];if(c===1){o?[l,u,d]=[r,i,t]:s&&([l,u,d]=[i,t,r]);let e=w(l,u);T.push(l,e,d,e,u,d)}else{a?o||([l,u,d]=[i,t,r]):[l,u,d]=[r,i,t];let e=w(l,u),n=w(u,d);T.push(l,e,n,l,n,d,e,u,n)}}let E=new x;return E.setAttribute(`position`,new f(l,3)),E.setAttribute(`normal`,new f(u,3)),E.setAttribute(`uv`,new f(d,2)),E.setAttribute(`skinIndex`,new b(p,4)),E.setAttribute(`skinWeight`,new f(m,4)),E.setIndex(T),E.boundingSphere=e.boundingSphere?.clone()??null,E.boundingBox=e.boundingBox?.clone()??null,E.userData.softened=!0,E}var _e=`
#include <skinning_vertex>
vec3 twW = (modelMatrix * vec4(transformed, 1.0)).xyz;
vec3 twD = twW - cameraPosition;
float twL = length(twD);
if (twL < 11.0) {
mat3 twM = mat3(modelMatrix);
transformed += transpose(twM) * (twD * ((5.5 + twL * twL * 0.0454545) / max(twL, 0.001) - 1.0)) / dot(twM[0], twM[0]);
}
vTwPos = position;`,K=`
#if NUM_DIR_LIGHTS > 0
float twLit = smoothstep(-0.06, 0.1, dot(normal, directionalLights[0].direction));
#else
float twLit = 1.0;
#endif
vec3 twAlb = diffuseColor.rgb;
float twRib = smoothstep(0.55, 0.72, min(twAlb.r, min(twAlb.g, twAlb.b)));
float twSkin = (1.0 - twRib) * step(twAlb.g + 0.04, twAlb.r) * (1.0 - smoothstep(2.4, 3.2, twAlb.r / (twAlb.g + 0.01)));
vec3 twQ = vTwPos * vec3(30.0, 9.0, 30.0);
float twBrush = sin(twQ.x + sin(twQ.y * 1.7) * 1.9) * sin(twQ.y * 1.3 + sin(twQ.z * 0.9) * 1.6) * sin(twQ.z + twQ.x * 0.5);
float twRim = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
vec3 twSkinCol = mix(vec3(0.66, 0.62, 0.86), vec3(1.04, 1.0, 0.97), twLit) * (1.0 + twBrush * 0.12);
twSkinCol += vec3(0.32, 0.2, 0.1) * twRim * twLit + vec3(0.06, 0.12, 0.16) * twRim * (1.0 - twLit);
outgoingLight *= mix(vec3(1.0), twSkinCol, twSkin);
outgoingLight = mix(outgoingLight, mix(vec3(0.16, 0.47, 0.46), vec3(0.93, 0.9, 0.83), twLit), twRib * 0.85);
#include <opaque_fragment>`,q=new WeakSet;function J(e,t){e.traverse(e=>{let n=e;if(!n.isSkinnedMesh)return;if(t>0){let e=new Set;n.skeleton.bones.forEach((t,n)=>{/_(thigh|shin|hoof)$/.test(t.name)&&e.add(n)});let r=`${n.geometry.uuid}:${t}`,i=W.get(r);i||(i=G(n.geometry,e),t>1&&(i=G(i,e)),W.set(r,i)),n.geometry=i}let r=n.material;Array.isArray(r)||q.has(r)||(q.add(r),r.onBeforeCompile=e=>{e.vertexShader=`varying vec3 vTwPos;
`+e.vertexShader.replace(`#include <skinning_vertex>`,_e),e.fragmentShader=`varying vec3 vTwPos;
`+e.fragmentShader.replace(`#include <opaque_fragment>`,K)},r.customProgramCacheKey=()=>`tallwalker-wade`,r.needsUpdate=!0)})}function Y(e){let{group:t,body:r,head:o,model:c}=e,l=c.children[0];if(!l)return null;let u=l.scale.x,d=new Map;c.traverse(e=>d.set(e.name,e));let f=d.get(`neck`),p=d.get(`head`);if(!f||!p||D.some(e=>!d.get(`${e}_thigh`)||!d.get(`${e}_shin`)||!d.get(`${e}_hoof`)))return null;let m=f,h=p;J(c,e.far?0:t.scale.x>1.3?2:+!i.isLite),l.position.x=-re*u,l.position.z=-ie*u,r.position.set(0,0,0),r.quaternion.identity();let g=m.quaternion.clone(),v=h.quaternion.clone();t.updateMatrixWorld(!0);let b=new C().copy(t.matrixWorld).invert(),x=H(t,new s).invert(),S=0,M=D.map((e,n)=>{let r=d.get(`${e}_thigh`),i=d.get(`${e}_shin`),a=d.get(`${e}_hoof`),o=r.getWorldPosition(new y).applyMatrix4(b);S+=o.y/4;let c=a.getWorldPosition(new y).clone().applyMatrix4(b),l=k.set(c.x,0,c.z).applyMatrix4(t.matrixWorld),f=a.worldToLocal(l.clone()),p=x.clone().multiply(H(a,new s)),[m,h]=O[n];return{thigh:r,shin:i,hoof:a,rest:[r.quaternion.clone(),i.quaternion.clone(),a.quaternion.clone()],hoofRel:p,soleLocal:f,neutral:new y((m-re)*u,c.y,(h-ie)*u),front:n<2,side:m<0?-1:1,phase:ae[n],planted:!0,u:0,cur:new y,from:new y,plantQ:new s,dip:0,dipV:0,sole:new y,water:new y,waterPrev:new y,waterVel:new y,immersion:1,pour:0,wasUnder:!0,waded:!1}}),ue=M.map(e=>e.sole),de=M.map(()=>!0),B=new y,V=new y,W={leg:0,x:0,y:0,z:0,weight:0},G=e.seed*.137%1,_e=!1,K=0,q=0,Y=0,X=0,Z=0,Q=T*(.94+e.seed*.618%1*.12),ve={update:$,feet:ue,planted:de,onPlant:null,onLift:null};function ye(){t.updateMatrixWorld(),H(t,z);for(let n=0;n<4;n++){let r=M[n];r.planted=!0,r.u=0;let i=(G+r.phase)%1,a=i<E?.5-i/E:0;r.cur.copy(r.neutral),r.cur.z-=a*e.speed*E*Q,r.cur.y-=ne,t.localToWorld(r.cur),r.plantQ.copy(z),r.dip=r.dipV=0}B.setFromMatrixPosition(t.matrixWorld),V.set(0,0,0),_e=!0}function $(i,a,s){_e||ye(),t.updateWorldMatrix(!1,!1),k.setFromMatrixPosition(t.matrixWorld),k.distanceToSquared(B)>400*t.scale.x*t.scale.x&&ye(),k.setFromMatrixPosition(t.matrixWorld);let c=t.scale.x,l=n.camera,d=l?l.position.distanceTo(k):0;if(i>0){let e=l&&A.copy(k).sub(l.position).dot(j.set(0,0,-1).applyQuaternion(l.quaternion))<-80*c?6:d>650?4:d>380?2:1;if(Z+=i,++X<e)return;X=0,i=Math.min(Z,.12),Z=0,V.lerp(A.copy(k).sub(B).divideScalar(i),1-Math.exp(-5*i))}B.copy(k),H(t,z),le.set(0,0,-1).applyQuaternion(z),L.set(1,0,0).applyQuaternion(z);let f=e.speed*c,p=s?_.clamp(V.length()/Math.max(.1,f),0,2.2):0;for(let e=0;e<4;e++)M[e].planted||(p=Math.max(p,.6));G=(G+i*p/Q)%1;let y=k.y-ne*c,b=0,x=0;for(let n=0;n<4;n++){let r=M[n],a=(G+r.phase)%1,o=a<E;if(o&&!r.planted){r.planted=!0,r.cur.y=y+r.neutral.y*c,r.plantQ.copy(z);let t=Math.min(1.2,c)*(e.far?.7:1);r.dipV-=3.4*c,r.front&&(q+=1.1),W.leg=n,W.x=r.cur.x,W.y=w,W.z=r.cur.z,W.weight=t,Te.plant(r.cur.x,r.cur.z,c,t,d,e.far),ve.onPlant?.(W)}else!o&&r.planted&&(r.planted=!1,r.from.copy(r.cur),r.waded=!1,r.pour=0);if(de[n]=r.planted,!r.planted){let e=(a-E)/.37;r.u=e,I.copy(r.neutral),t.localToWorld(I);let n=((1-e)*.37+E*.5)*Q/Math.max(p,.3);I.addScaledVector(V,n),I.y=y+r.neutral.y*c;let i=_.smoothstep(e,.16,.96);r.cur.lerpVectors(r.from,I,i);let o=e<.42?_.smoothstep(e,0,.42):1-((e-.42)/.58)**1.7;r.cur.y+=ee*c*o,r.cur.addScaledVector(L,r.side*.9*c*Math.sin(Math.PI*e)),b-=r.side*Math.sin(Math.PI*e),x+=Math.sin(Math.PI*e)}r.dipV+=(-28*r.dip-4.2*r.dipV)*i,r.dip+=r.dipV*i}q+=(-22*K-5*q)*i,K+=q*i;let C=ge(M[0]),T=ge(M[1]),D=ge(M[2]),O=ge(M[3]),re=.4*u,ie=.16*u,ae=(C+T-(D+O))*.5/re,oe=(C+O-(T+D))*.5/ie*.5,se=(C+T+D+O)*.45-x*.18,ue=o.rotation.y;pe.set(ae,ue*.12+Math.sin(G*Math.PI*2)*.012,-oe*.6),r.quaternion.setFromEuler(pe),j.set(0,S,0).applyQuaternion(r.quaternion),r.position.set(b*.55-j.x,S-j.y+se-te*u-ne-Y,-j.z),r.updateMatrixWorld(!0);let J=0;for(let e=0;e<4;e++){let t=M[e];t.thigh.quaternion.copy(t.rest[0]),t.shin.quaternion.copy(t.rest[1]),t.hoof.quaternion.copy(t.rest[2]),t.thigh.updateMatrixWorld(!0),N.setFromMatrixPosition(t.thigh.matrixWorld),P.setFromMatrixPosition(t.shin.matrixWorld),F.setFromMatrixPosition(t.hoof.matrixWorld);let n=P.distanceTo(N),r=F.distanceTo(P);I.copy(t.cur).sub(N);let a=I.length(),o=(n+r)*.998;t.planted&&(J=Math.max(J,a/(n+r)-.965)),a=_.clamp(a,Math.abs(n-r)+.01,o),I.normalize(),ce.copy(le).multiplyScalar(t.front?1:-1).addScaledVector(L,t.side*.14),ce.addScaledVector(I,-ce.dot(I)).normalize();let s=_.clamp((n*n+a*a-r*r)/(2*n*a),-1,1),l=Math.sqrt(1-s*s);k.copy(N).addScaledVector(I,n*s).addScaledVector(ce,n*l),R.setFromUnitVectors(A.copy(P).sub(N).normalize(),j.copy(k).sub(N).normalize()),he(t.thigh,R),t.thigh.updateMatrixWorld(!0),P.setFromMatrixPosition(t.shin.matrixWorld),F.setFromMatrixPosition(t.hoof.matrixWorld),k.copy(N).addScaledVector(I,a),R.setFromUnitVectors(A.copy(F).sub(P).normalize(),j.copy(k).sub(P).normalize()),he(t.shin,R),t.shin.updateMatrixWorld(!0);let u=t.planted?0:.75*Math.sin(Math.PI*Math.min(1,t.u/.82));R.setFromAxisAngle(L,-u).multiply(t.planted?t.plantQ:z).multiply(t.hoofRel),H(t.shin,fe),t.hoof.quaternion.copy(fe.invert().multiply(R)),t.hoof.updateMatrixWorld(),t.sole.copy(t.soleLocal).applyMatrix4(t.hoof.matrixWorld),be(t,e,i,c,d)}Y=Math.max(0,Y+(J>0?J*40*c:-.6*c)*i),Y=Math.min(Y,3*c),m.quaternion.copy(g),h.quaternion.copy(v),m.updateMatrixWorld(!0),U(m,L,-ae*.7-K*.05),m.updateMatrixWorld(!0),U(h,L,K*.03);let $=o.rotation.y,xe=o.rotation.x;Math.abs($)+Math.abs(xe)>.001&&(m.updateMatrixWorld(!0),U(m,me,$*.55),U(m,L,xe*.5),m.updateMatrixWorld(!0),U(h,me,$*.45),U(h,L,xe*.5))}function be(t,n,r,o,s){let c=t.sole.y,l=c<w;if(t.immersion=_.clamp((w-c)/(1.4*o),0,1),F.setFromMatrixPosition(t.hoof.matrixWorld),F.y<w?(P.setFromMatrixPosition(t.shin.matrixWorld),k.copy(F).lerp(P,(w-F.y)/Math.max(.01,P.y-F.y))):k.copy(t.sole).lerp(F,l?(w-c)/Math.max(.01,F.y-c):0),t.waterPrev.copy(t.water),t.water.copy(k),r>0&&t.waterVel.lerp(A.copy(t.water).sub(t.waterPrev).divideScalar(r),1-Math.exp(-8*r)),t.immersion>.02){let r=oe-(t.planted?V.x*.35:t.waterVel.x),i=se-(t.planted?V.z*.35:t.waterVel.z);Te.offerLeg(t.water.x,t.water.z,r,i,(F.y<w?1:1.35)*o,t.immersion,n+e.seed*4,s)}if(!t.planted){if(t.wasUnder&&!l&&t.u<.5&&(Te.pullOut(t.sole.x,t.sole.z,t.waterVel,o,s),!t.waded)){t.waded=!0;let r=i.position.distanceTo(t.sole),s=Math.min(1,o)*_.clamp(1-r/260,0,1)**1.4;s>.05&&!e.far&&a.emit(`sfx:play`,{name:`tallwalker_wade`,intensity:s}),W.leg=n,W.x=t.sole.x,W.y=w,W.z=t.sole.z,W.weight=Math.min(1.2,o)*(e.far?.7:1),ve.onLift?.(W)}!l&&t.u>.12&&t.u<.9&&(t.pour+=r*(t.u<.55?1:.25),Te.pour(t,o,s))}t.wasUnder=l}return ve}var X=i.isLite,Z=X?360:1100,Q=40,ve=16,ye=X?6:8,$=`
attribute vec4 a0;
attribute vec4 a1;
attribute vec4 a2;
attribute vec4 a3;
uniform float uTime;
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vUv;
varying vec4 vInfo;
varying float vFog;
void main() {
float age = uTime - a0.w;
float t = age / a1.w;
vUv = uv;
vInfo = vec4(t, a2.z, a2.w, a3.w);
vFog = 0.0;
#ifdef SOLID
bool mine = a2.z < 0.5;
#else
bool mine = a2.z > 0.5;
#endif
if (!mine || age < 0.0 || t >= 1.0) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); return; }
float k = a3.x;
float ek = exp(-k * age);
float e = (1.0 - ek) / k;
vec3 g = vec3(0.0, -9.8 * a3.y, 0.0);
vec3 pos = a0.xyz + a1.xyz * e + g * (age - e) / k;
vec3 vel = a1.xyz * ek + g * e;
float size = mix(a2.x, a2.y, 1.0 - (1.0 - t) * (1.0 - t));
vec4 mv = viewMatrix * vec4(pos, 1.0);
float nearCam = smoothstep(3.0, 14.0, -mv.z);
#ifdef SOLID
size *= nearCam;
#else
vInfo.w *= nearCam;
#endif
vec2 sv = (viewMatrix * vec4(vel, 0.0)).xy;
float sl = length(sv);
vec2 dir = sl > 0.001 ? sv / sl : vec2(0.0, 1.0);
mv.xy += dir * position.y * size * (1.0 + a3.z * sl) + vec2(dir.y, -dir.x) * position.x * size;
gl_Position = projectionMatrix * mv;
vFog = smoothstep(uFogNear, uFogFar, -mv.z);
if (a2.z > 0.5 && a2.z < 2.5) vInfo.w *= smoothstep(${(-4.9).toFixed(1)}, ${(-3.9).toFixed(1)}, pos.y);
}`,be=`
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uSunV;
uniform vec3 uFogColor;
varying vec2 vUv;
varying vec4 vInfo;
varying float vFog;
void main() {
float t = vInfo.x;
float kind = vInfo.y;
float seed = vInfo.z;
vec2 c = vUv * 2.0 - 1.0;
float r = length(c);
float a;
float lit;
if (kind < 0.5 || kind > 2.5) {
float ang = atan(c.y, c.x);
float edge = 0.84 + 0.08 * sin(ang * 5.0 + seed * 31.0) + 0.04 * sin(ang * 11.0 - seed * 17.0);
float holes = 0.5 + 0.5 * sin(c.x * 4.0 + seed * 13.0) * sin(c.y * 3.5 - seed * 7.0);
edge -= smoothstep(0.55, 1.0, t) * (0.35 + 0.45 * holes);
a = 1.0 - smoothstep(edge - 0.04, edge + 0.02, r);
vec3 n = vec3(c, sqrt(max(0.0, 1.0 - r * r)));
lit = smoothstep(-0.45, -0.05, dot(n, normalize(uSunV + vec3(0.0, 0.7, 0.4))));
if (kind > 2.5) { a = (1.0 - smoothstep(0.05, 1.0, r)) * (1.0 - smoothstep(0.5, 1.0, t)); lit = 0.7 + 0.3 * lit; }
} else if (kind < 1.5) {
a = 1.0 - smoothstep(0.45, 0.95, r);
lit = 0.8 + 0.2 * c.x;
} else {
float ax = abs(c.x);
float tear = 0.62 + 0.22 * sin(c.y * 5.0 + seed * 9.0) - smoothstep(0.5, 1.0, t) * 0.4;
a = (1.0 - smoothstep(tear - 0.18, tear, ax)) * smoothstep(-1.0, -0.55, c.y) * (1.0 - smoothstep(0.55, 1.0, c.y));
lit = 0.65 + 0.35 * (1.0 - ax);
}
a *= vInfo.w;
vec3 col = mix(uShade, uLit, lit);
col = mix(col, uFogColor, vFog);
#ifdef SOLID
if (a < 0.5) discard;
gl_FragColor = vec4(col, 1.0);
#else
a *= (1.0 - smoothstep(0.7, 1.0, t)) * smoothstep(0.0, 0.04, t);
if (a < 0.01) discard;
gl_FragColor = vec4(col, a);
#endif
}`,xe=`
attribute vec4 c0;
attribute vec4 c1;
attribute vec4 c2;
uniform float uTime;
uniform vec3 uSunW;
uniform float uFogNear;
uniform float uFogFar;
varying vec4 vC;
varying float vLit;
varying float vFog;
void main() {
float ang = atan(position.z, position.x);
vec2 dirXZ = vec2(cos(ang), sin(ang));
float y = position.y;
float t = 0.0;
float rad;
float h;
float base = 0.4;
float up;
if (c2.y > 0.5) {
t = (uTime - c2.x) / c2.z;
if (t < 0.0 || t >= 1.0) { gl_Position = vec4(0.0, 0.0, -2.0, 1.0); return; }
up = pow(sin(3.14159 * min(1.0, t * 1.15)), 0.7) * smoothstep(c0.w * 2.6 + 4.0, c0.w * 2.6 + 16.0, length(c0.xz - cameraPosition.xz));
h = c1.z * up * (0.75 + 0.25 * sin(ang * 3.0 + c1.w * 5.0));
rad = c0.w * (1.0 + 1.6 * sqrt(t)) * (1.0 + y * y * (0.7 + 0.5 * t) * up);
base = 1.0;
} else {
float spd = length(c1.xy);
vec2 fw = spd > 0.01 ? c1.xy / spd : vec2(0.0, -1.0);
float upst = max(0.0, -dot(dirXZ, fw));
float lob = 0.5 + 0.5 * sin(ang * 7.0 + uTime * 3.0 + c1.w * 5.0) * sin(ang * 3.0 - uTime * 2.1 + c1.w);
h = c1.z * (0.4 + 0.6 * lob) * (1.0 + upst * min(spd, 4.0) * 0.45);
up = smoothstep(c0.w * 1.5 + 3.0, c0.w * 1.5 + 12.0, length(c0.xz - cameraPosition.xz));
h *= up;
rad = c0.w * (1.0 + (y * y * 0.8 + upst * 0.5 * y) * up);
}
vec3 wp = vec3(c0.x + dirXZ.x * rad, c0.y - base - (1.0 - min(up, 1.0)) * 3.0 + y * (h + base), c0.z + dirXZ.y * rad);
vC = vec4(y, ang, c1.w, c2.y > 0.5 ? t : -1.0);
vLit = dot(normalize(vec3(dirXZ.x, 0.6, dirXZ.y)), uSunW);
vec4 mv = viewMatrix * vec4(wp, 1.0);
gl_Position = projectionMatrix * mv;
vFog = smoothstep(uFogNear, uFogFar, -mv.z);
}`,Se=`
uniform float uTime;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uFogColor;
varying vec4 vC;
varying float vLit;
varying float vFog;
void main() {
float y = vC.x;
float ang = vC.y;
float seed = vC.z;
float t = vC.w;
float top;
if (t >= 0.0) {
float fingers = pow(abs(sin(ang * 6.5 + seed * 3.0)), 3.0) * 0.45 + pow(abs(sin(ang * 15.0 - seed)), 6.0) * 0.2;
top = 1.0 - fingers * (0.4 + t) - smoothstep(0.55, 1.0, t) * 0.5;
float tears = pow(abs(sin(ang * 9.0 + seed * 7.0)), 8.0);
if (y > 0.3 && tears > 1.0 - smoothstep(0.35, 0.9, t) * (y - 0.3) * 1.6) discard;
} else {
top = 0.78 + 0.16 * sin(ang * 9.0 + uTime * 4.0 + seed * 3.0) * sin(ang * 4.0 - uTime * 2.6);
}
if (y > top) discard;
float streak = step(0.6, fract(ang * 2.1 + y * 0.8 - uTime * 0.9 + seed));
float lit = smoothstep(-0.25, 0.05, vLit) * (gl_FrontFacing ? 1.0 : 0.0);
vec3 col = mix(uShade, uLit, max(lit, streak * 0.3));
col = mix(col, uFogColor, vFog);
gl_FragColor = vec4(col, 1.0);
}`,Ce=`
uniform vec4 uTwRip[16];
uniform vec4 uTwLeg[8];
uniform vec4 uTwLegB[8];
uniform int uTwLegN;
uniform vec4 uTwBox;
float twLine(float g, float fw, float hw, float fp) {
float px = abs(g - floor(g + 0.5)) / max(fw, 1e-5);
float hwPx = min(hw / fp, 1.7);
return (1.0 - smoothstep(hwPx - 0.7, hwPx + 0.7, px)) * clamp(hwPx * 1.4, 0.0, 1.0);
}`,we=`
if (p.x > uTwBox.x && p.y > uTwBox.y && p.x < uTwBox.z && p.y < uTwBox.w) {
for (int i = 0; i < TW_RIP; i++) {
vec4 r = uTwRip[i];
if (r.w <= 0.0) continue;
vec2 d = p - r.xy;
float rr = length(d);
float a = r.z;
float sc = r.w;
float lead = sc * (2.5 + 5.4 * a / (1.0 + 0.07 * a));
if (rr > lead + 3.0 * sc) continue;
float lam = sc * (3.8 + 0.55 * a);
float g = (lead - rr) / lam + (noise2D(d * 0.08 + r.xy * 0.013) - 0.5) * 0.35;
float amp = exp(-0.28 * a) * smoothstep(-0.35, 0.1, g) * exp(-0.45 * max(g, 0.0));
float lit = min(1.0, amp * 1.8);
float fw = footprint / lam;
twCrest = max(twCrest, twLine(g, fw, 0.65 * sc, footprint) * lit);
twTrough = max(twTrough, twLine(g + 0.5, fw, 0.45 * sc, footprint) * lit);
twFoam = max(twFoam, (1.0 - smoothstep(0.1 - fw, 0.1 + fw, abs(g))) * exp(-0.75 * a) * 0.85);
twN.xz -= d / max(rr, 0.5) * sin(6.2831853 * g) * amp * 0.5;
float cr = sc * (2.2 + 1.6 * a);
float churn = (1.0 - smoothstep(cr * 0.45, cr, rr)) * exp(-0.5 * a);
float nz = noise2D(d * (0.45 / sc) + vec2(a * 0.7, 3.0 - a * 0.5));
float lace = 1.0 - smoothstep(0.025, 0.06, abs(nz - 0.52));
float core = (1.0 - smoothstep(0.0, 0.8, a)) * (1.0 - smoothstep(cr * 0.2, cr * 0.4, rr));
twFoam = max(twFoam, churn * max(max(lace * 0.85, smoothstep(0.7, 0.84, nz) * 0.7), core));
}
for (int i = 0; i < TW_LEG; i++) {
if (i >= uTwLegN) break;
vec4 L = uTwLeg[i];
vec4 B = uTwLegB[i];
vec2 d = p - L.xy;
float rad = B.x;
float rr = length(d);
if (rr > rad * 40.0) continue;
float spd = length(L.zw);
vec2 fd = spd > 0.01 ? L.zw / spd : vec2(0.0, -1.0);
vec2 fr = vec2(-fd.y, fd.x);
float along = dot(d, fd);
float across = dot(d, fr);
float imm = B.y;
float flow = clamp(spd / 3.0, 0.35, 1.5) * imm;
float upst = clamp(-along / max(rr, 0.01), 0.0, 1.0);
float ang = atan(across, along);
float lob = sin(ang * 5.0 + uTime * 2.2 + B.w * 6.0) * sin(ang * 3.0 - uTime * 1.6 + B.w);
float cR = rad * (1.35 + 0.9 * upst * flow + 0.25 * lob);
twFoam = max(twFoam, (1.0 - smoothstep(cR - footprint - 0.25, cR + footprint + 0.25, rr)) * imm);
float gb = (rr - cR) / (1.7 * rad);
twCrest = max(twCrest, twLine(gb, footprint / (1.7 * rad), 0.35 * rad, footprint) * upst * flow * step(0.4, gb) * step(gb, 2.6));
if (along > 0.0) {
float fade = exp(-along / (rad * 20.0 * flow + 2.0)) * flow;
float edgeD = abs(across) - (along * 0.36 + rad * 1.3);
float edge = 1.0 - smoothstep(0.32 * rad, 0.32 * rad + footprint * 1.5, abs(edgeD));
float run = (along - uTime * (spd * 0.9 + 0.6)) / (5.0 * rad) + B.w;
float dash = smoothstep(0.2, 0.4, fract(run)) * (1.0 - smoothstep(0.75, 0.95, fract(run)));
twCrest = max(twCrest, edge * dash * fade);
twTrough = max(twTrough, (1.0 - smoothstep(0.22 * rad, 0.22 * rad + footprint * 1.5, abs(edgeD - 0.9 * rad))) * dash * fade * 0.7);
float band = (1.0 - smoothstep(0.0, 3.5 * rad, abs(edgeD + 1.8 * rad))) * smoothstep(rad * 2.0, rad * 8.0, along);
float gf = (along * 0.55 + abs(across) * 0.83 - uTime * (spd * 0.7 + 0.5)) / (3.2 * rad);
float feather = twLine(gf, footprint / (3.2 * rad), 0.28 * rad, footprint) * band * fade
* smoothstep(0.5, 0.72, noise2D(vec2(gf * 0.7, B.w * 13.0 + sign(across))));
twCrest = max(twCrest, feather);
float tw = rad * (1.0 + along * 0.06);
float trail = (1.0 - smoothstep(tw * 0.6, tw * 1.25, abs(across))) * exp(-along / (rad * 12.0 * flow + 1.0)) * imm;
float streak = noise2D(vec2((along - uTime * (spd + 0.5)) * 0.22 / rad, across * 1.1 / rad + B.w * 9.0));
twFoam = max(twFoam, trail * smoothstep(0.45, 0.7, streak + trail * 0.2));
}
}
}`,Te=new class{root=new p;time=0;particles;solid;pMat;attrs;data;head=0;dirtyLo=Z;dirtyHi=-1;aliveUntil=0;collars;cMat;cAttrs;cGeo;offers=new Float32Array(320);offerCount=0;order=new Int32Array(Q);crowns=new Float32Array(112);crownHead=0;lastRumble=0;constructor(){this.root.name=`TallwalkerWading`;let e=new g(16644334),n=new g(11853012),r={uFogColor:{value:new g(15917014)},uFogNear:{value:280},uFogFar:{value:1180}},i=new l(1,1),o=new h;o.index=i.index,o.setAttribute(`position`,i.getAttribute(`position`)),o.setAttribute(`uv`,i.getAttribute(`uv`)),this.data=[0,1,2,3].map(()=>new Float32Array(Z*4)),this.attrs=this.data.map((e,t)=>{let n=new c(e,4).setUsage(u);return o.setAttribute(`a${t}`,n),n});for(let e=0;e<Z;e++)this.data[0][e*4+3]=-1e4,this.data[1][e*4+3]=1;o.instanceCount=Z,this.pMat=new m({vertexShader:$,fragmentShader:be,uniforms:{uTime:{value:0},uLit:{value:e},uShade:{value:n},uSunV:{value:new y(0,1,0)},...r},transparent:!0,depthWrite:!1});let s=new m({vertexShader:$,fragmentShader:be,uniforms:this.pMat.uniforms,defines:{SOLID:``}});this.particles=new v(o,this.pMat),this.solid=new v(o,s);for(let e of[this.particles,this.solid])e.frustumCulled=!1,e.visible=!1,e.userData.noOutline=!0,e.userData.noWaterReflection=!0;this.particles.renderOrder=3;let d=new S(1,1,1,X?20:32,5,!0).translate(0,.5,0);this.cGeo=new h,this.cGeo.index=d.index,this.cGeo.setAttribute(`position`,d.getAttribute(`position`)),this.cAttrs=[0,1,2].map(e=>{let t=new c(new Float32Array(224),4).setUsage(u);return this.cGeo.setAttribute(`c${e}`,t),t}),this.cGeo.instanceCount=0,this.cMat=new m({vertexShader:xe,fragmentShader:Se,uniforms:{uTime:{value:0},uLit:{value:e},uShade:{value:n},uSunW:{value:new y(0,1,0)},...r},side:2}),this.cMat.uniforms.uFogColor=this.pMat.uniforms.uFogColor,this.cMat.uniforms.uFogNear=this.pMat.uniforms.uFogNear,this.cMat.uniforms.uFogFar=this.pMat.uniforms.uFogFar,this.collars=new v(this.cGeo,this.cMat),this.collars.frustumCulled=!1,this.collars.visible=!1,this.collars.userData.noOutline=!0,this.collars.userData.noWaterReflection=!0,this.root.add(this.collars,this.solid,this.particles),t.decl=Ce,t.main=we,t.refresh?.(),a.on(`act:change`,()=>this.reset())}reset(){for(let e=0;e<Z;e++)this.data[0][e*4+3]=-1e4;this.dirtyLo=0,this.dirtyHi=Z-1,this.aliveUntil=0,this.offerCount=0,this.crowns.fill(0),this.collars.visible=!1,this.particles.visible=this.solid.visible=!1}ensure(){let e=n.scene;e&&this.root.parent!==e&&e.add(this.root),t.flush||(t.flush=e=>this.flush(e))}spawn(e,t,n,r,i,a,o,s,c,l,u,d,f,p){let m=this.head;this.head=(this.head+1)%Z;let h=m*4,g=this.data[0],_=this.data[1],v=this.data[2],y=this.data[3];g[h]=t,g[h+1]=n,g[h+2]=r,g[h+3]=this.time,_[h]=i,_[h+1]=a,_[h+2]=o,_[h+3]=s,v[h]=c,v[h+1]=l,v[h+2]=e,v[h+3]=V()*10,y[h]=Math.max(.05,u),y[h+1]=d,y[h+2]=f,y[h+3]=p,m<this.dirtyLo&&(this.dirtyLo=m),m>this.dirtyHi&&(this.dirtyHi=m),this.aliveUntil=Math.max(this.aliveUntil,this.time+s)}plant(n,o,s,c,l,u){this.ensure();let d=c,f=0,p=-1,m=X?32:64;for(let e=0;e<m;e+=4){let n=t.rip[e+3]>0?t.rip[e+2]:1e9;n>p&&(p=n,f=e)}t.rip[f]=n,t.rip[f+1]=o,t.rip[f+2]=0,t.rip[f+3]=s*(.75+.25*d),i.position.distanceToSquared(k.set(n,w,o))<22500&&r.disturb(n,o,2.2*s,2.6*s);let h=l>900?0:l>480||u?.45:1;if(h>0){let e=e=>Math.max(1,Math.round(e*h*(X?.45:1))),t=Math.sqrt(s),r=this.crownHead*7;this.crownHead=(this.crownHead+1)%ve;let i=this.crowns;i[r]=n,i[r+1]=o,i[r+2]=this.time,i[r+3]=1.9*t,i[r+4]=2.4*s,i[r+5]=(11+V()*4)*s*d,i[r+6]=V()*10;for(let r=0,i=X?0:e(2);r<i;r++){let e=V()*6.283,r=(1+V()*1.5)*s,i=2+V()*3,a=(11+V()*5)*t*d;this.spawn(0,n+Math.cos(e)*r,w+2*s,o+Math.sin(e)*r,Math.cos(e)*i,a,Math.sin(e)*i,2+V()*.4,(1.3+V()*.6)*s,(2.2+V()*.8)*s,.25,1,.09,.97)}for(let r=0,i=e(30);r<i;r++){let e=V()*6.283,r=(3+V()*12)*t;this.spawn(1,n+Math.cos(e)*2*s,-3,o+Math.sin(e)*2*s,Math.cos(e)*r,(10+V()*18)*t*d,Math.sin(e)*r,2+V()*1.4,(.6+V()*.8)*s,(.45+V()*.4)*s,.18,1,.1,.95)}for(let t=0,r=X?1:e(4);t<r;t++){let e=V()*6.283;this.spawn(3,n+Math.cos(e)*4*s,w+2.5*s,o+Math.sin(e)*4*s,Math.cos(e)*3+0,.5,Math.sin(e)*3+se*.8,5.5+V()*2,10*s,30*s,.45,-.02,0,.38)}}let g=i.position.distanceTo(k.set(n,w,o)),v=Math.min(1,s)*d*_.clamp(1-g/300,0,1)**1.3;v>.04&&!u&&a.emit(`sfx:play`,{name:`tallwalker_step`,intensity:Math.min(1,v*1.25)});let y=d*_.clamp(1-g/170,0,1)**2;if(y>.03&&!u&&this.time-this.lastRumble>.25){this.lastRumble=this.time;let t=e.cameraRig;t?.punch?t.punch(-.35*y,0,-.45*y,.32*y):t?.triggerShake(.25*y)}}pullOut(e,n,r,i,a){this.ensure();let o=0,s=-1;for(let e=0;e<(X?32:64);e+=4){let n=t.rip[e+3]>0?t.rip[e+2]:1e9;n>s&&(s=n,o=e)}if(t.rip[o]=e,t.rip[o+1]=n,t.rip[o+2]=0,t.rip[o+3]=i*.45,!(a>600)){for(let t=0,a=X?3:6;t<a;t++){let t=V()*6.283;this.spawn(2,e+Math.cos(t)*i,-4.2,n+Math.sin(t)*i,r.x*.6+Math.cos(t)*1.5,4+Math.max(0,r.y)*.7+V()*3,r.z*.6+Math.sin(t)*1.5,1.2+V()*.5,1.6*i,3*i,.3,1,.3,.85)}for(let t=0,a=X?1:3;t<a;t++)this.spawn(0,e+(V()-.5)*2*i,-4,n+(V()-.5)*2*i,r.x*.3,3+V()*3,r.z*.3,1.5+V()*.5,1.8*i,4*i,.5,1,0,.9)}}pour(e,t,n){if(n>520){e.pour=0;return}let r=X?14:38;for(;e.pour*r>=1;){e.pour-=1/r,A.setFromMatrixPosition(e.hoof.matrixWorld);let n=V();if(j.copy(e.sole).lerp(A,Math.min(1,n*1.6)),n>.62&&(M.setFromMatrixPosition(e.shin.matrixWorld),j.lerp(M,(n-.62)*.7)),j.y<-4)continue;let i=e.waterVel,a=V()<(e.u<.45?.55:.15);this.spawn(a?2:1,j.x+(V()-.5)*1.8*t,j.y,j.z+(V()-.5)*1.8*t,i.x*.55+(V()-.5)*1.4,-.5-V()*1.5,i.z*.55+(V()-.5)*1.4,1.8,a?(1.2+V()*.6)*t:(.3+V()*.4)*t,a?2*t:.3*t,.1,1,a?.55:.16,.92)}}offerLeg(e,t,n,r,i,a,o,s){if(this.ensure(),this.offerCount>=Q||s>1100)return;let c=this.offerCount++*8,l=this.offers;l[c]=e,l[c+1]=t,l[c+2]=n,l[c+3]=r,l[c+4]=i,l[c+5]=a,l[c+6]=o,l[c+7]=s}flush(e){this.time+=e;let r=n.camera,a=n.sunLight,s=n.scene;if(a&&r){let e=this.cMat.uniforms.uSunW.value;e.copy(a.position).normalize(),this.pMat.uniforms.uSunV.value.copy(e).transformDirection(r.matrixWorldInverse)}if(s?.fog instanceof o&&(this.pMat.uniforms.uFogColor.value.copy(s.fog.color),this.pMat.uniforms.uFogNear.value=s.fog.near,this.pMat.uniforms.uFogFar.value=s.fog.far),this.pMat.uniforms.uTime.value=this.time,this.cMat.uniforms.uTime.value=this.time,this.dirtyHi>=this.dirtyLo){for(let e=0;e<4;e++){let t=this.attrs[e];t.clearUpdateRanges(),t.addUpdateRange(this.dirtyLo*4,(this.dirtyHi-this.dirtyLo+1)*4),t.needsUpdate=!0}this.dirtyLo=Z,this.dirtyHi=-1}this.particles.visible=this.time<this.aliveUntil,this.solid.visible=!X&&this.particles.visible;let c=this.offerCount;this.offerCount=0;let l=this.order;for(let e=0;e<c;e++)l[e]=e;for(let e=1;e<c;e++){let t=l[e],n=e-1;for(;n>=0&&this.offers[l[n]*8+7]>this.offers[t*8+7];)l[n+1]=l[n],n--;l[n+1]=t}let u=this.cAttrs[0],d=this.cAttrs[1],f=this.cAttrs[2],p=u.array,m=d.array,h=f.array,g=t,_=0;for(let e=0;e<c;e++){let t=l[e]*8,n=this.offers,r=n[t+5];if(p[e*4]=n[t],p[e*4+1]=w,p[e*4+2]=n[t+1],p[e*4+3]=n[t+4]*(.9+.25*r),m[e*4]=n[t+2],m[e*4+1]=n[t+3],m[e*4+2]=n[t+4]*1.1*r,m[e*4+3]=n[t+6],h[e*4+1]=0,_<ye){let e=_*4;g.leg[e]=n[t],g.leg[e+1]=n[t+1],g.leg[e+2]=n[t+2],g.leg[e+3]=n[t+3],g.legB[e]=n[t+4],g.legB[e+1]=r,g.legB[e+2]=0,g.legB[e+3]=n[t+6]*.37,_++}}g.legs=_,g.legStamp=i.totalElapsed;let v=1e9,y=1e9,b=-1e9,x=-1e9;for(let e=0;e<64;e+=4){if(g.rip[e+3]<=0)continue;let t=g.rip[e+3]*46;v=Math.min(v,g.rip[e]-t),b=Math.max(b,g.rip[e]+t),y=Math.min(y,g.rip[e+1]-t),x=Math.max(x,g.rip[e+1]+t)}for(let e=0;e<_*4;e+=4){let t=g.legB[e]*40;v=Math.min(v,g.leg[e]-t),b=Math.max(b,g.leg[e]+t),y=Math.min(y,g.leg[e+1]-t),x=Math.max(x,g.leg[e+1]+t)}g.box[0]=v,g.box[1]=y,g.box[2]=b,g.box[3]=x;let S=c,C=this.crowns;for(let e=0;e<ve;e++){let t=e*7;if(this.time-C[t+2]>=C[t+3])continue;let n=S*4;p[n]=C[t],p[n+1]=w,p[n+2]=C[t+1],p[n+3]=C[t+4],m[n]=0,m[n+1]=0,m[n+2]=C[t+5],m[n+3]=C[t+6],h[n]=C[t+2],h[n+1]=1,h[n+2]=C[t+3],h[n+3]=0,S++}if(S>0)for(let e=0;e<3;e++){let t=this.cAttrs[e];t.clearUpdateRanges(),t.addUpdateRange(0,S*4),t.needsUpdate=!0}this.cGeo.instanceCount=S,this.collars.visible=S>0}};export{Y as createGait};