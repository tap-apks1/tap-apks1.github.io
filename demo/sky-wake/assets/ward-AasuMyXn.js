import{J as e,Mt as t,U as n,Un as r,Y as i,_ as a,_t as o,bt as s,gr as c,h as l,hr as u,l as d,u as ee}from"./three.core-C_RNi_yL.js";import"./index-CjgEwQlO.js";var f={x:0,y:120,z:-1720,radius:300},p=4,m=1.8,te=`
  attribute vec3 aBary;
  attribute vec3 aC0;
  attribute vec3 aC1;
  attribute vec3 aC2;
  varying vec3 vBary;
  varying vec3 vC0;
  varying vec3 vC1;
  varying vec3 vC2;
  varying vec3 vWorld;
  varying vec3 vDir;
  void main() {
    vBary = aBary;
    vC0 = aC0;
    vC1 = aC1;
    vC2 = aC2;
    vDir = normalize( position );
    vec4 w = modelMatrix * vec4( position, 1.0 );
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`,h=`
  uniform float uTime;
  uniform float uR;
  uniform float uSeaY;
  uniform float uCracks;
  uniform float uFlash;
  uniform vec4 uHit[${p}];   // where (unit direction from the centre), age (s; < 0 unused)
  uniform vec4 uShatter;        // where it broke from (unit direction), progress 0..1 (< 0 standing)
  uniform vec3 uRim;
  uniform vec3 uHot;
  varying vec3 vBary;
  varying vec3 vC0;
  varying vec3 vC1;
  varying vec3 vC2;
  varying vec3 vWorld;
  varying vec3 vDir;
  float wHash( vec3 p ) { return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }
  void main() {
    // ---- the cell: nearest corner; its neighbour across the nearest wall; how far from that wall
    vec3 b = vBary;
    vec3 cell, nbr;
    float b1, b2;
    if ( b.x >= b.y && b.x >= b.z ) { cell = vC0; b1 = b.x; if ( b.y > b.z ) { nbr = vC1; b2 = b.y; } else { nbr = vC2; b2 = b.z; } }
    else if ( b.y >= b.z ) { cell = vC1; b1 = b.y; if ( b.x > b.z ) { nbr = vC0; b2 = b.x; } else { nbr = vC2; b2 = b.z; } }
    else { cell = vC2; b1 = b.z; if ( b.x > b.y ) { nbr = vC0; b2 = b.x; } else { nbr = vC1; b2 = b.y; } }
    float gap = b1 - b2;
    float fw = fwidth( gap );
    float wall = 1.0 - smoothstep( 0.0, fw * 1.4 + 0.02, gap );
    float wallSoft = 1.0 - smoothstep( 0.0, fw * 2.0 + 0.16, gap );
    // (cells too small to draw cleanly fade out instead of filling in)
    float lineFade = 1.0 - smoothstep( 0.08, 0.3, fw );
    wall *= lineFade;
    wallSoft *= lineFade;
    float ch = wHash( cell * 37.0 );
    float pair = wHash( ( cell + nbr ) * 53.0 );
    vec3 V = normalize( cameraPosition - vWorld );
    float ndv = abs( dot( vDir, V ) );
    float rim = pow( 1.0 - ndv, 4.0 );
    float edgeOn = pow( 1.0 - ndv, 9.0 );
    // ---- strikes: a flare at the point, a ring of cells spreading out, and cracks along the cell walls round it
    float ring = 0.0, flare = 0.0, near = 1e5;
    for ( int i = 0; i < ${p}; i++ ) {
      vec4 h = uHit[ i ];
      if ( h.w < 0.0 ) continue;
      float dm = acos( clamp( dot( cell, h.xyz ), -1.0, 1.0 ) ) * uR;
      float df = acos( clamp( dot( vDir, h.xyz ), -1.0, 1.0 ) ) * uR;
      near = min( near, dm );
      float front = h.w * 150.0;
      ring += exp( -pow( ( dm - front ) / 16.0, 2.0 ) ) * exp( -h.w * 0.9 ) * ( 0.6 + 0.4 * ch );
      flare += exp( -df / 12.0 ) * exp( -h.w * 3.5 ) + exp( -df / 45.0 ) * exp( -h.w * 2.2 ) * 0.3;
    }
    // cracks run from the strikes: thick round them, thinning out with distance, reaching further as it weakens
    float reach = 40.0 + 200.0 * uCracks;
    float crackOdds = uCracks * ( 0.42 * ( 1.0 - smoothstep( 0.0, reach, near ) ) + 0.03 );
    float cracked = step( pair, crackOdds ) * step( 0.001, uCracks );
    float crack = cracked * ( 1.0 - smoothstep( 0.0, fw * 1.2 + 0.012, gap ) );
    float crackGlow = cracked * wallSoft;
    // ---- at rest: a faint rim, cells that shimmer only at a glance
    float shimmer = 0.5 + 0.5 * sin( uTime * 0.35 + ch * 6.283 );
    float glint = pow( 0.5 + 0.5 * sin( uTime * 0.5 + ch * 40.0 ), 24.0 );
    float cover = edgeOn * 0.16 + rim * 0.02 + wall * rim * ( 0.04 + 0.14 * shimmer ) + glint * rim * 0.08 * ( 1.0 - gap ) * lineFade;
    vec3 col = uRim;
    // the whole dome shows itself for a moment when struck
    cover += uFlash * ( wall * 0.2 + 0.01 + rim * 0.08 );
    // the ripple: whole cells lit, brightest at their walls
    cover += ring * ( 0.03 + 0.42 * wallSoft );
    float hot = clamp( flare + crack * 0.9 + ring * 0.3, 0.0, 1.0 );
    // damaged, it flickers
    float flick = uCracks * step( 0.82, wHash( cell * 11.0 + floor( uTime * 7.0 ) ) ) * 0.12;
    cover += flick * ( 0.3 + wall );
    cover += crack * 0.85 + crackGlow * 0.08 + flare * 0.35;
    col = mix( col, uHot, hot );
    // ---- the seam on the cloud sea: a soft bright band, and nothing under it
    float seam = exp( -pow( ( vWorld.y - uSeaY - 5.0 ) / 7.0, 2.0 ) );
    cover += seam * 0.22;
    col = mix( col, vec3( 1.0, 0.93, 0.8 ), seam * 0.6 );
    cover *= smoothstep( uSeaY - 6.0, uSeaY + 4.0, vWorld.y );
    // ---- shattering: from where it broke, its cells go out behind a bright edge
    if ( uShatter.w >= 0.0 ) {
      float dm = acos( clamp( dot( cell, uShatter.xyz ), -1.0, 1.0 ) ) * uR;
      float front = uShatter.w * uR * 3.4 - ch * 30.0;
      float gone = step( dm, front );
      float edge = exp( -pow( ( dm - front ) / 18.0, 2.0 ) );
      cover = ( cover + edge * ( 0.04 + 0.6 * wallSoft ) ) * ( 1.0 - gone );
      col = mix( col, uHot, edge );
      cover *= 1.0 - smoothstep( 0.75, 1.0, uShatter.w );
    }
    cover = clamp( cover, 0.0, 1.0 );
    if ( cover < 0.003 ) discard;
    // (premultiplied: dim strokes tint what is behind, bright ones glow)
    float a = cover * 0.75;
    gl_FragColor = vec4( col * cover * ( 1.0 + hot * 0.8 ), a );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`,g=`
  attribute vec3 aStart;
  attribute vec3 aVel;
  attribute vec4 aSpin; // axis, turns per second
  attribute vec2 aShard; // size (m), delay (s)
  uniform float uT;
  varying vec2 vLocal;
  varying float vFade;
  varying float vFace;
  vec3 turn( vec3 v, vec3 k, float a ) { return v * cos( a ) + cross( k, v ) * sin( a ) + k * dot( k, v ) * ( 1.0 - cos( a ) ); }
  void main() {
    float t = max( uT - aShard.y, 0.0 );
    vLocal = position.xy;
    vec3 k = normalize( aSpin.xyz );
    vec3 p = turn( position * aShard.x, k, aSpin.w * t );
    // (a shard lies in the dome's surface when it breaks: its own face starts facing out from the centre)
    vec3 n = normalize( aStart );
    vec3 tx = normalize( cross( abs( n.y ) < 0.95 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ), n ) );
    vec3 ty = cross( n, tx );
    vec3 base = tx * p.x + ty * p.y + n * p.z;
    vec3 at = aStart * \${R} + aVel * t + vec3( 0.0, -16.0, 0.0 ) * t * t;
    vec4 w = modelMatrix * vec4( at + base, 1.0 );
    vec3 fn = turn( vec3( 0.0, 0.0, 1.0 ), k, aSpin.w * t );
    fn = tx * fn.x + ty * fn.y + n * fn.z;
    vFace = abs( dot( normalize( fn ), normalize( cameraPosition - w.xyz ) ) );
    float life = ${m.toFixed(2)} - aShard.y;
    vFade = step( aShard.y, uT ) * ( 1.0 - smoothstep( life * 0.45, life, t ) ) * ( uT < 0.0 ? 0.0 : 1.0 );
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`,ne=`
  uniform vec3 uRim;
  uniform vec3 uHot;
  varying vec2 vLocal;
  varying float vFade;
  varying float vFace;
  void main() {
    if ( vFade < 0.003 ) discard;
    // a hexagon's distance to its edge
    vec2 q = abs( vLocal );
    float hex = max( q.x * 0.866 + q.y * 0.5, q.y );
    float edge = smoothstep( 0.62, 0.9, hex );
    // glass: a bright rim of light, a faint face that flashes as it turns to the eye
    float edge2 = smoothstep( 0.78, 0.9, hex ) * ( 1.0 - smoothstep( 0.93, 1.0, hex ) );
    float face = 0.03 + 0.22 * pow( vFace, 10.0 );
    vec3 col = mix( uHot, vec3( 1.0, 0.95, 0.85 ), 0.55 ) * ( edge2 * 0.85 + face ) + uRim * edge * 0.08;
    float a = ( edge2 * 0.5 + face * 0.3 ) * vFade;
    gl_FragColor = vec4( col * vFade, a * 0.6 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;function re(e,t){let n=(1+Math.sqrt(5))/2,r=[[-1,n,0],[1,n,0],[-1,-n,0],[1,-n,0],[0,-1,n],[0,1,n],[0,-1,-n],[0,1,-n],[n,0,-1],[n,0,1],[-n,0,-1],[-n,0,1]].map(e=>new u(e[0],e[1],e[2]).normalize()),i=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]],a=[],o=(t,n,r,i,a)=>new u().addScaledVector(t,(e-i-a)/e).addScaledVector(n,i/e).addScaledVector(r,a/e).normalize();for(let[n,s,c]of i){let i=r[n],l=r[s],u=r[c];for(let n=0;n<e;n++)for(let r=0;r<e-n;r++){let s=[o(i,l,u,n,r),o(i,l,u,n+1,r),o(i,l,u,n,r+1)];if(Math.max(s[0].y,s[1].y,s[2].y)>=t&&a.push(s),r<e-n-1){let e=[o(i,l,u,n+1,r),o(i,l,u,n+1,r+1),o(i,l,u,n,r+1)];Math.max(e[0].y,e[1].y,e[2].y)>=t&&a.push(e)}}}return a}function _(_){let v=f.radius,y=new n;y.name=`Act3Ward`,y.position.set(f.x,f.y,f.z);let b=(-28-f.y)/v,x=re(_?18:24,b),S=x.length*3,C=new Float32Array(S*3),w=new Float32Array(S*3),T=new Float32Array(S*3),E=new Float32Array(S*3),D=new Float32Array(S*3);x.forEach((e,t)=>{for(let n=0;n<3;n++){let r=(t*3+n)*3;C[r]=e[n].x*v,C[r+1]=e[n].y*v,C[r+2]=e[n].z*v,w[r+n]=1,T.set([e[0].x,e[0].y,e[0].z],r),E.set([e[1].x,e[1].y,e[1].z],r),D.set([e[2].x,e[2].y,e[2].z],r)}});let O=new ee;O.setAttribute(`position`,new d(C,3)),O.setAttribute(`aBary`,new d(w,3)),O.setAttribute(`aC0`,new d(T,3)),O.setAttribute(`aC1`,new d(E,3)),O.setAttribute(`aC2`,new d(D,3)),O.computeBoundingSphere();let k=Array.from({length:p},()=>new c(0,1,0,-1)),ie=new a(16769712),ae=new a(16751176),A={uTime:{value:0},uR:{value:v},uSeaY:{value:-16},uCracks:{value:0},uFlash:{value:0},uHit:{value:k},uShatter:{value:new c(0,1,0,-1)},uRim:{value:ie},uHot:{value:ae}},j=new r({uniforms:A,vertexShader:te,fragmentShader:h,transparent:!0,depthWrite:!1,side:2,fog:!1,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendEquationAlpha:100,blendSrcAlpha:200,blendDstAlpha:201});j.userData.keepsAlpha=!0,j.forceSinglePass=!0;let M=new s(O,j);M.name=`Act3WardShell`,M.frustumCulled=!1,M.userData.noOutline=!0,M.userData.solid=!1,M.userData.noWaterReflection=!0,M.renderOrder=7,y.add(M);let N=_?260:640,P=new l(1,6),F=new i;F.index=P.index,F.setAttribute(`position`,P.getAttribute(`position`));let I=new Float32Array(N*3),L=new Float32Array(N*3),R=new Float32Array(N*4),z=new Float32Array(N*2),B=new e(I,3),V=new e(L,3);F.setAttribute(`aStart`,B),F.setAttribute(`aVel`,V),F.setAttribute(`aSpin`,new e(R,4)),F.setAttribute(`aShard`,new e(z,2)),F.instanceCount=N;let H=7121,U=()=>(H=H*1664525+1013904223>>>0,H/4294967296);for(let e=0;e<N;e++)R.set([U()-.5,U()-.5,U()-.5,(U()<.5?-1:1)*(1.5+U()*4)],e*4),z.set([1.2+U()**2.5*3.6,0],e*2);let W={uT:{value:-1},uRim:A.uRim,uHot:A.uHot},G=new r({uniforms:W,vertexShader:g.replace("${R}",v.toFixed(1)),fragmentShader:ne,transparent:!0,depthWrite:!1,side:2,fog:!1,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendEquationAlpha:100,blendSrcAlpha:200,blendDstAlpha:201});G.userData.keepsAlpha=!0,G.forceSinglePass=!0;let K=new s(F,G);K.name=`Act3WardShards`,K.frustumCulled=!1,K.userData.noOutline=!0,K.userData.solid=!1,K.renderOrder=7,K.visible=!1,y.add(K);let q=new u,J=new u,Y=new u,oe=e=>{q.crossVectors(Math.abs(e.y)<.95?t.DEFAULT_UP:new u(1,0,0),e).normalize(),J.crossVectors(e,q);for(let t=0;t<N;t++){let n=t<N*.68;if(n){let t=Math.sqrt(U())*(130/v)*(.3+.7*U()),n=U()*Math.PI*2;Y.copy(e).addScaledVector(q,Math.cos(n)*t).addScaledVector(J,Math.sin(n)*t).normalize()}else{do Y.set(U()*2-1,U()*2-1,U()*2-1);while(Y.lengthSq()>1||Y.lengthSq()<.01||Y.clone().normalize().y<b+.06);Y.normalize()}I.set([Y.x,Y.y,Y.z],t*3);let r=Y.clone().sub(e),i=r.length()*v,a=(n?6+U()*14:2+U()*5)*(U()<.55?-1:1),o=Y.clone().multiplyScalar(a).addScaledVector(r.normalize(),n?4+U()*14:U()*4);o.y-=2+U()*6,L.set([o.x,o.y,o.z],t*3),z[t*2+1]=Math.min(m*.7,i/(v*3.4)*m*.8+U()*.12)}B.needsUpdate=!0,V.needsUpdate=!0,F.getAttribute(`aShard`).needsUpdate=!0},X=0,Z=0,Q=-1,$=new u(0,0,1),se=new u(f.x,f.y,f.z);return{group:y,update(e,t){A.uTime.value=t;for(let t of k)t.w>=0&&(t.w=t.w>4?-1:t.w+e);if(Z=Math.max(0,Z-e/.9),A.uFlash.value=Z*Z,Q>=0){Q+=e;let t=Q/m;A.uShatter.value.w=Math.min(1,t),W.uT.value=Q,M.visible=t<1,K.visible=t<1}},hit(e,t){if(Q>=0)return;let n=k[X];X=(X+1)%p,$.copy(e).sub(se).normalize(),n.set($.x,$.y,$.z,0),A.uCracks.value=Math.max(A.uCracks.value,o.clamp(t,0,1)),Z=1},shatter(){Q>=0||(Q=0,Z=.6,A.uShatter.value.set($.x,$.y,$.z,0),oe($),W.uT.value=0,K.visible=!0)},reset:()=>{for(let e of k)e.w=-1;X=0,Z=0,Q=-1,A.uCracks.value=0,A.uFlash.value=0,A.uShatter.value.w=-1,W.uT.value=-1,M.visible=!0,K.visible=!1},dispose(){O.dispose(),j.dispose(),P.dispose(),F.dispose(),G.dispose(),y.removeFromParent()}}}export{f as ACT3_WARD,_ as createAct3Ward};