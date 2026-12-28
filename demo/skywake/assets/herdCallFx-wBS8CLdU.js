import{Lt as e,M as t,U as n,Un as r,_t as i,bt as a,hr as o,l as s,mr as c,u as l,zt as u}from"./three.core-C_RNi_yL.js";var d=2.4,f=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`,p=`
uniform vec2 uCenter;
uniform float uAspect;
uniform float uClear;
uniform float uT;
uniform float uFade;
uniform float uSeed;
uniform float uGreet;
varying vec2 vUv;
const vec3 GOLD = vec3( 1.0, 0.8, 0.4 );
const vec3 CREAM = vec3( 1.0, 0.95, 0.84 );
const vec3 MINT = vec3( 0.55, 0.96, 0.86 );
const vec3 PEACH = vec3( 1.0, 0.86, 0.66 );
void main() {
  vec2 p = ( vUv - uCenter ) * vec2( uAspect, 1.0 );
  float r = length( p );
  float ang = atan( p.y, p.x );
  vec3 col = vec3( 0.0 );
  for ( int k = 0; k < 3; k++ ) {
    float fk = float( k );
    // the greeting rolls out slower and wider, like a ripple on still water
    float tk = ( uT - fk * mix( 0.36, 0.5, uGreet ) ) / mix( 1.75, 2.05, uGreet );
    if ( tk <= 0.0 || tk >= 1.0 ) continue;
    float e = 1.0 - pow( 1.0 - tk, 2.3 );
    // born just outside the riders, running out past the frame's corners
    float R = uClear * 1.15 + e * ( 1.3 + 0.18 * fk );
    float w = ( 0.014 + 0.055 * e ) * mix( 1.0, 1.9, uGreet );
    float d = ( r - R ) / w;
    float band = exp( -d * d );
    // a faint lit wake behind the front
    float wake = r < R ? exp( ( r - R ) / ( 0.05 + 0.08 * e ) ) * 0.07 : 0.0;
    float life = smoothstep( 0.0, 0.07, tk ) * pow( 1.0 - tk, 1.5 );
    // broken into soft rays, turning slowly: the song, not a hard circle
    float rays = 0.68 + 0.32 * sin( ang * 7.0 + uSeed + fk * 1.7 ) * sin( ang * 3.0 - uT * 1.4 + fk );
    vec3 c = mix( CREAM, mix( GOLD, PEACH, uGreet * 0.6 ), smoothstep( -0.8, 0.5, d ) );
    c = mix( c, MINT, smoothstep( 0.3, 1.6, d ) );
    col += c * ( band * rays + wake ) * life * ( k == 0 ? 0.95 : 0.6 ) * mix( 1.0, 0.72, uGreet );
  }
  // a soft halo round the riders, swelling with the call and settling as it ends
  float hT = smoothstep( 0.0, 0.22, uT ) * ( 1.0 - smoothstep( 1.2, 2.4, uT ) );
  float hd = ( r - uClear * 1.15 ) / ( uClear * 0.45 );
  col += mix( GOLD, MINT, 0.4 ) * exp( -hd * hd ) * 0.2 * hT;
  // never over the riders
  col *= smoothstep( uClear * 0.82, uClear * 1.18, r ) * uFade;
  float a = clamp( dot( col, vec3( 0.3, 0.5, 0.2 ) ) * 0.55, 0.0, 0.7 );
  gl_FragColor = vec4( col, a );
}`,m=`
attribute vec2 aData;
uniform float uScale;
varying float vA;
varying float vMix;
void main() {
  vec4 mv = modelViewMatrix * vec4( position, 1.0 );
  vA = aData.x;
  vMix = aData.y;
  gl_PointSize = clamp( uScale / max( 0.5, -mv.z ), 1.5, 22.0 );
  gl_Position = projectionMatrix * mv;
}`,h=`
varying float vA;
varying float vMix;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = dot( q, q );
  if ( d > 1.0 || vA < 0.004 ) discard;
  float core = exp( -d * 5.0 );
  vec3 c = mix( vec3( 1.0, 0.86, 0.46 ), vec3( 0.6, 0.98, 0.88 ), vMix );
  gl_FragColor = vec4( mix( c, vec3( 1.0, 0.98, 0.92 ), core * 0.6 ) * ( core * 0.9 + 0.1 * ( 1.0 - d ) ) * vA, 1.0 );
}`,g=2.399963,_=new o,v=new o,y=new o;function b(e){let t=Math.sin(e*127.1+311.7)*43758.5453;return t-Math.floor(t)}var x=class{group=new n;overlay;overlayMat;motes;moteMat;motePos;moteData;moteCount=0;hero=null;t=-1;seed=0;greet=!1;reducedMotion=!1;ready=!1;init(n,i,o){if(this.ready)return;this.ready=!0,this.hero=i,this.group.name=`HerdCallSongLight`,this.group.userData.noOutline=!0,this.overlayMat=new r({uniforms:{uCenter:{value:new c(.5,.4)},uAspect:{value:1.78},uClear:{value:.12},uT:{value:0},uFade:{value:1},uSeed:{value:0},uGreet:{value:0}},vertexShader:f,fragmentShader:p,transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendEquation:100,blendSrc:201,blendDst:205,fog:!1,lights:!1,toneMapped:!1}),this.overlay=new a(new e(2,2),this.overlayMat),this.overlay.name=`HerdCallRings`,this.overlay.frustumCulled=!1,this.overlay.renderOrder=999,this.overlay.userData.noOutline=!0,this.overlay.visible=!1,this.moteCount=o?22:36,this.motePos=new Float32Array(this.moteCount*3),this.moteData=new Float32Array(this.moteCount*2);let d=new l;if(d.setAttribute(`position`,new s(this.motePos,3).setUsage(t)),d.setAttribute(`aData`,new s(this.moteData,2).setUsage(t)),this.moteMat=new r({uniforms:{uScale:{value:300}},vertexShader:m,fragmentShader:h,transparent:!0,depthTest:!0,depthWrite:!1,blending:2,fog:!1,lights:!1,toneMapped:!1}),this.motes=new u(d,this.moteMat),this.motes.name=`HerdCallMotes`,this.motes.frustumCulled=!1,this.motes.renderOrder=7,this.motes.userData.noOutline=!0,this.motes.visible=!1,this.group.add(this.overlay,this.motes),n.add(this.group),typeof window<`u`&&typeof window.matchMedia==`function`){let e=window.matchMedia(`(prefers-reduced-motion: reduce)`);this.reducedMotion=e.matches,e.addEventListener?.(`change`,e=>this.reducedMotion=e.matches)}}get active(){return this.t>=0}trigger(e=!1){this.ready&&(this.t=0,this.greet=e,this.seed=(this.seed+2.71)%6.283,this.overlay.visible=!0,this.motes.visible=!0)}stop(){this.t=-1,this.ready&&(this.overlay.visible=!1,this.motes.visible=!1)}update(e){this.t<0||(this.t+=e,this.t>=2.4&&this.stop())}preRender(e,t){if(this.t<0||!this.hero)return;let n=e,r=this.hero;r.updateWorldMatrix(!0,!1),_.set(0,.9,0).applyMatrix4(r.matrixWorld),v.copy(_).applyMatrix4(n.matrixWorldInverse);let a=Math.max(.5,-v.z),o=Math.tan(i.degToRad((n.fov??60)*.5)),s=this.overlayMat.uniforms;y.copy(_).project(n),y.z>1?s.uCenter.value.set(.5,.45):s.uCenter.value.set(y.x*.5+.5,y.y*.5+.5),s.uClear.value=i.clamp(1.9/(2*a*o),.07,.32),s.uAspect.value=n.aspect??1.78,s.uT.value=this.t,s.uSeed.value=this.seed,s.uFade.value=this.reducedMotion?.5:1,s.uGreet.value=+!!this.greet;let c=this.greet,l=this.moteCount,u=this.t;for(let e=0;e<l;e++){let t=b(e*3.17+1),n=e/l*(c?1:.7),r=(c?1.5:1.25)+.5*t,i=(u-n)/r,a=0,o=0,s=0,d=0;if(i>0&&i<1){let n=1-(1-i)*(1-i),r=e*g+u*(c?.5:.9+.6*t)*(e%2==0?1:-1),l=1.6+n*(c?9+10*t:5+6*t);o=Math.cos(r)*l,d=Math.sin(r)*l,s=.3+n*(c?4+5*b(e*7.3):2.5+3.5*b(e*7.3))-.6*t,a=Math.min(1,i/.12)*(1-i)*(.75+.25*Math.sin(u*17+e*2.3))}this.motePos[e*3]=_.x+o,this.motePos[e*3+1]=_.y+s,this.motePos[e*3+2]=_.z+d,this.moteData[e*2]=Math.max(0,a)*(this.reducedMotion?.6:1),this.moteData[e*2+1]=e%3==0?1:.15*t}let d=this.motes.geometry;d.getAttribute(`position`).needsUpdate=!0,d.getAttribute(`aData`).needsUpdate=!0,this.moteMat.uniforms.uScale.value=.32*t/(2*o)}warm(e,t,n){if(!this.ready)return;let r=[this.overlay.visible,this.motes.visible];this.overlay.visible=!0,this.motes.visible=!0;try{e.compile(this.group,t,n)}catch{}this.overlay.visible=r[0],this.motes.visible=r[1]}},S=new x;export{d as HERD_FX_DURATION,x as HerdCallFx,S as herdCallFx};