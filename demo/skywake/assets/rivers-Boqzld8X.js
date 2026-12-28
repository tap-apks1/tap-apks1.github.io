import{L as e,_ as t,j as n}from"./core-BnValYRQ.js";import{d as r}from"./filmCache-BsxGelTR.js";import{Ft as i,It as a,M as o,Mt as s,U as c,Un as l,W as u,_ as d,_t as f,bt as p,gr as m,hr as h,l as g,lt as _,mr as v,u as y,yr as b,yt as x,zt as S}from"./three.core-C_RNi_yL.js";import{n as C}from"./act3-Bg0YNTOt.js";import{createSkyRingBand as w}from"./ring-DcEUO8ll.js";var T=7;function E(t,r){let o=new b(1,1,{type:u,depthBuffer:!0,samples:0});o.texture.generateMipmaps=!1,o.texture.minFilter=_,o.texture.userData.target=o,o.texture.magFilter=_;let c=new i;c.layers.set(T);let l=new x,f=new a(new h(0,1,0),0),p=new h,g=new h(0,1,0),y=!1,S={uMirror:{value:o.texture},uMirrorMatrix:{value:l},uMirrorOn:{value:0}},C=new h,w=new h,E=new h,D=new h,O=new x,k=new m,A=new m,j=new a,M=new v,N=new d,P=null,F=-1e9,I=r?5:16,L=e=>{let t=[];e.traverse(n=>{let r=n;if(!r.isMesh)return;r.layers.disable(T);let i=r.material;if(!(!i||Array.isArray(i)||i.transparent)){for(let t=n;t&&t!==e;t=t.parent)if(!t.visible)return;r.geometry.boundingSphere||r.geometry.computeBoundingSphere(),t.push({m:r,r:(r.geometry.boundingSphere?.radius??0)*r.matrixWorld.getMaxScaleOnAxis()})}}),t.sort((e,t)=>t.r-e.r);for(let e=0;e<Math.min(I,t.length);e++)t[e].m.layers.enable(T);P=e},R=()=>{S.uMirrorOn.value=0;let i=n.renderer,a=n.scene,s=n.camera,u=t();if(!y||!u||!u.visible||!(i instanceof e)||!s)return;let d=performance.now();if(P!==u||d-F>1500){L(u),F=d;for(let e of a.children)e.isLight&&e.layers.enable(T)}s.updateMatrixWorld(),u.updateMatrixWorld(!0),s.getWorldPosition(C);let m=g;if(w.subVectors(p,C),w.dot(m)>0)return;w.reflect(m).negate().add(p),O.extractRotation(s.matrixWorld),E.set(0,0,-1).applyMatrix4(O).add(C),D.subVectors(p,E).reflect(m).negate().add(p),c.position.copy(w),c.up.set(0,1,0).applyMatrix4(O).reflect(m),c.lookAt(D),c.updateMatrixWorld(),c.projectionMatrix.copy(s.projectionMatrix),l.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse),f.setFromNormalAndCoplanarPoint(m,p),j.copy(f).applyMatrix4(c.matrixWorldInverse),k.set(j.normal.x,j.normal.y,j.normal.z,j.constant);let h=c.projectionMatrix.elements;A.x=(Math.sign(k.x)+h[8])/h[0],A.y=(Math.sign(k.y)+h[9])/h[5],A.z=-1,A.w=(1+h[10])/h[14],k.multiplyScalar(2/k.dot(A)),h[2]=k.x,h[6]=k.y,h[10]=k.z+1-.003,h[14]=k.w,i.getDrawingBufferSize(M);let _=r?3:2,v=Math.max(64,Math.min(r?420:900,Math.round(M.x/_))),b=Math.max(64,Math.round(v*M.y/M.x));(o.width!==v||o.height!==b)&&o.setSize(v,b);let x=i.getRenderTarget(),I=a.background,R=i.shadowMap.autoUpdate,ee=a.matrixWorldAutoUpdate;i.getClearColor(N);let te=i.getClearAlpha();a.background=null,i.shadowMap.autoUpdate=!1,a.matrixWorldAutoUpdate=!1;try{i.setRenderTarget(o),i.setClearColor(0,0),i.clear(!0,!0,!1),i.render(a,c),S.uMirrorOn.value=1}finally{i.setRenderTarget(x),i.setClearColor(N,te),a.background=I,i.shadowMap.autoUpdate=R,a.matrixWorldAutoUpdate=ee}};return n.preRender.add(R),{texture:o.texture,matrix:l,uniforms:S,plane:f,setPlane(e,t){y=!!e,e&&(p.copy(e),g.copy(t??s.DEFAULT_UP).normalize())},dispose(){n.preRender.delete(R),o.dispose(),P&&P.traverse(e=>e.layers.disable(T))}}}var D=1.12,O=2.6,k=13,A=2.9,j=.95,M=.55,N=12,P=900/(Math.PI*2*900/4),F=0,I=1,L=2,R=3,ee=4,te=`
  attribute vec4 aRiver; // metres along, metres across / half width (-1..1 on the top), 0..1 fade at the ends, half width (m)
  attribute vec4 aFrame; // the stream's own heading (x, z) and the way across it (x, z), level
  attribute vec4 aFace;  // face kind, 0..1 across the face, its normal in the slab's section (across, up)
  varying vec4 vRiver;
  varying vec4 vFrame;
  varying vec4 vFace;
  varying vec3 vWorld;
  varying float vDist;
  void main() {
    vRiver = aRiver;
    vFrame = aFrame;
    vFace = aFace;
    vec4 w = modelMatrix * vec4( position, 1.0 );
    vWorld = w.xyz;
    vec4 mv = viewMatrix * w;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`,ne=`
  uniform float uTime;
  uniform float uSeed;
  uniform float uGain;
  uniform float uTone;
  uniform vec3 uSun;
  uniform sampler2D uSkyPlate;
  uniform float uSkyPlateV;
  uniform vec3 uSkyTint;
  uniform float uSkyOn;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform sampler2D uMirror;
  uniform mat4 uMirrorMatrix;
  uniform float uMirrorOn;
  uniform float uMirrorK;
  uniform vec2 uMirrorBlur;
  varying vec4 vRiver;
  varying vec4 vFrame;
  varying vec4 vFace;
  varying vec3 vWorld;
  varying float vDist;
  float rHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
  float rNoise( vec2 p ) {
    vec2 i = floor( p ), f = fract( p );
    f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( rHash( i ), rHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( rHash( i + vec2( 0.0, 1.0 ) ), rHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
  }
  vec3 spectrum( float t ) { return 0.5 + 0.5 * cos( 6.2832 * ( t + vec3( 0.0, 0.33, 0.67 ) ) ); }
  // the sky along a ray: Level 3's painted panorama, calmed (its horizon band is a strong cyan that turns the whole
  // mirror cyan), over a blue gradient of the glass's own, with soft high cloud; the sunlit cloud sea under the horizon
  vec3 env( vec3 R ) {
    float up = max( R.y, 0.0 );
    vec3 c = mix( uHorizon, uZenith, smoothstep( 0.0, 0.55, up ) );
    if ( uSkyOn > 0.5 ) {
      float horiz = max( length( R.xz ), 1e-4 );
      float a = atan( R.x, R.z ) * 0.15915494;
      float v = clamp( uSkyPlateV + 0.004 + ( up / horiz ) * ${P.toFixed(5)}, uSkyPlateV + 0.002, 0.84 );
      float aw = fract( a + 0.5 );
      vec2 dA = vec2( dFdx( a ), dFdy( a ) );
      vec2 dW = vec2( dFdx( aw ), dFdy( aw ) );
      vec2 dU = dot( dA, dA ) < dot( dW, dW ) ? dA : dW;
      vec2 dV = vec2( dFdx( v ), dFdy( v ) );
      vec3 p = textureGrad( uSkyPlate, vec2( 1.0 - fract( a ), v ), vec2( dU.x, dV.x ) * 3.0, vec2( dU.y, dV.y ) * 3.0 ).rgb * uSkyTint;
      float pl = dot( p, vec3( 0.3, 0.5, 0.2 ) );
      c = mix( c, mix( vec3( pl ), p, 0.45 ) * vec3( 0.92, 0.95, 1.0 ), 0.5 );
    }
    // soft cloud overhead, seen in the glass
    vec2 cp = R.xz / max( up, 0.06 ) * 0.9 + vec2( uTime * 0.01, 0.0 );
    float cl = rNoise( cp ) * 0.6 + rNoise( cp * 2.3 + 5.0 ) * 0.4;
    c = mix( c, vec3( 0.95, 0.96, 1.0 ), smoothstep( 0.55, 0.85, cl ) * smoothstep( 0.02, 0.12, up ) * ( 1.0 - smoothstep( 0.4, 0.8, up ) ) * 0.7 );
    return mix( c, vec3( 0.9, 0.92, 0.98 ), smoothstep( 0.0, -0.12, R.y ) );
  }
  // the light running inside the glass at one depth: long filaments sliding downstream and a slow caustic net
  float inner( vec2 q, float layer ) {
    float x = q.x - uTime * ( ${k.toFixed(1)} + layer * 5.0 );
    float fil = 0.0;
    for ( int k = 0; k < 3; k++ ) {
      float fk = float( k ) + layer * 3.0;
      float c = ( float( k ) - 1.0 ) * 0.52 + 0.3 * sin( x / ( 17.0 + fk * 3.0 ) + fk * 2.1 + uSeed ) + 0.1 * sin( x / ( 6.0 + fk ) + fk * 4.0 );
      float d = ( q.y - c ) / ( 0.03 + 0.025 * layer );
      fil += exp( -d * d ) * smoothstep( 0.3, 0.62, rNoise( vec2( x / 24.0, fk * 5.0 + uSeed ) ) );
    }
    vec2 cq = vec2( x / 9.0, q.y * 3.2 ) + layer * 11.0;
    cq += 0.6 * vec2( rNoise( cq * 0.7 + uTime * 0.15 ), rNoise( cq * 0.7 + 4.0 - uTime * 0.12 ) );
    float net = 1.0 - smoothstep( 0.0, 0.035, abs( sin( cq.x * 1.9 + sin( cq.y * 2.3 ) ) * sin( cq.y * 2.1 + sin( cq.x * 1.3 ) ) ) );
    return clamp( fil, 0.0, 1.0 ) + net * 0.05;
  }
  void main() {
    float kind = vFace.x;
    float fu = vFace.y;
    float u = vRiver.y;
    float au = abs( u );
    float wide = vRiver.w;
    float x = vRiver.x + uSeed * 97.0;
    vec3 T = normalize( vec3( vFrame.x, 0.0, vFrame.y ) );
    vec3 A = normalize( vec3( vFrame.z, 0.0, vFrame.w ) );
    vec3 V = normalize( cameraPosition - vWorld );
    vec3 N = normalize( A * vFace.z + vec3( 0.0, vFace.w, 0.0 ) );
    float isTop = step( 3.5, kind );
    // the polished top is very nearly flat: a long slow swell, so the sky slides across it and never stands still
    vec2 sw = vec2( x / 38.0, u * wide / 30.0 );
    N = normalize( N + ( T * ( rNoise( sw ) - 0.5 ) + A * ( rNoise( sw + 7.7 ) - 0.5 ) ) * 0.05 * isTop );
    float ndv = dot( N, V );
    float under = step( ndv, 0.0 );
    ndv = abs( ndv );
    vec3 Nv = under > 0.5 ? -N : N;
    float fres = 0.04 + 0.72 * pow( 1.0 - ndv, 5.0 );
    // (a little cooler and deeper than the sky itself: glass, not a chrome mirror)
    vec3 refl = env( reflect( -V, Nv ) ) * vec3( 0.84, 0.93, 1.0 );
    // --- inside: three layers looked up along the refracted ray (so they slide under the surface: real depth)
    vec3 vl = vec3( dot( V, T ), dot( V, A ), max( abs( V.y ), 0.22 ) );
    vec2 par = -vl.xy / ( vl.z * 1.5 );
    vec3 glow = vec3( 0.0 );
    float lit = 0.0;
    for ( int i = 0; i < LAYERS; i++ ) {
      float fl = float( i );
      float depth = 0.5 + fl * 0.9;
      vec2 q = vec2( x + par.x * depth * 4.0, u + par.y * depth * 4.0 / wide );
      float inside = 1.0 - smoothstep( 0.78, 0.98, abs( q.y ) );
      float l = inner( q, fl ) * inside;
      // warm gold near the surface, aqua in the middle, split into colour at the bottom as through a prism
      vec3 tint = mix( vec3( 1.0, 0.86, 0.55 ), vec3( 0.45, 0.95, 0.9 ), min( fl, 1.0 ) );
      tint = mix( tint, spectrum( q.y * 0.6 + x / 160.0 + uTime * 0.02 ), 0.55 * step( 1.5, fl ) );
      glow += tint * l * ( 1.0 - 0.25 * fl );
      lit += l;
    }
    vec3 col = vec3( 0.0 );
    float alpha = 0.0;
    vec3 add = vec3( 0.0 );
    // the sun on the glass: a sharp glint, and the sun's own fire split into colour round it
    vec3 H = normalize( V + uSun );
    float spec = pow( max( dot( Nv, H ), 0.0 ), 900.0 );
    float sheen = pow( max( dot( Nv, H ), 0.0 ), 90.0 );
    // (the far end of the bridge: a bright line of light across the cloud, the way to fly)
    float farGlow = smoothstep( 300.0, 1100.0, vDist );
    if ( kind > 3.5 ) {
      // ---------------- the polished top: a mirror at a glance, clear glass looked into
      float reflW = fres;
      vec3 mirrorCol = refl;
      float hk = 0.0;
      if ( uMirrorOn > 0.5 && uMirrorK > 0.002 ) {
        vec4 pr = uMirrorMatrix * vec4( vWorld, 1.0 );
        vec2 muv = pr.xy / pr.w + N.xz * 0.01;
        vec4 h = texture2D( uMirror, muv ) * 0.36;
        h += ( texture2D( uMirror, muv + vec2( uMirrorBlur.x, 0.0 ) ) + texture2D( uMirror, muv - vec2( uMirrorBlur.x, 0.0 ) )
             + texture2D( uMirror, muv + vec2( 0.0, uMirrorBlur.y ) ) + texture2D( uMirror, muv - vec2( 0.0, uMirrorBlur.y ) ) ) * 0.16;
        h = clamp( h, 0.0, 1.0 ) * step( 0.0, pr.w );
        hk = h.a * uMirrorK;
        // Mo and Kite in the glass: their own colours, darker and cooler than in the air
        mirrorCol = mix( mirrorCol, h.rgb / max( h.a, 0.001 ) * vec3( 0.55, 0.64, 0.7 ), hk );
        reflW = mix( reflW, max( reflW, 0.8 ), hk );
      }
      // the body of the glass: clear, a breath of aqua, deeper toward the middle where it is looked into
      // (it takes the cloud under it toward a deep clear teal: thick glass)
      vec3 body = vec3( 0.0, 0.24, 0.25 );
      float bodyA = 0.3 + 0.14 * ( 1.0 - ndv ) + 0.12 * smoothstep( 0.6, 1.0, au );
      alpha = reflW + bodyA * ( 1.0 - reflW );
      col = mirrorCol * reflW + body * bodyA * ( 1.0 - reflW );
      // the light inside, seen through the surface
      add += glow * ( 1.0 - reflW ) * 0.2 * ( 0.45 + 0.55 * smoothstep( 6.0, 40.0, vDist ) );
      // light gathers in the glass toward its edges (it runs along inside the slab and shows at the bevel)
      float edge = smoothstep( 0.8, 1.0, au );
      add += vec3( 0.55, 1.0, 0.95 ) * edge * edge * 0.12;
      // the blocks it was laid in: a fine joint every 36 m, a hairline of fire
      float jx = x / 36.0;
      float jw = fwidth( jx );
      float joint = ( 1.0 - smoothstep( 0.0, jw * 1.5 + 0.004, abs( fract( jx ) - 0.5 ) ) ) * ( 1.0 - smoothstep( 0.12, 0.5, jw ) );
      add += mix( vec3( 0.9, 1.0, 1.0 ), spectrum( u * 0.7 + jx * 0.13 + dot( V, T ) ), 0.5 ) * joint * ( 0.12 + 0.3 * fres );
      // sun glints on the swell, and fire round them
      add += vec3( 1.0, 0.97, 0.9 ) * spec * 1.4 + spectrum( dot( V, A ) * 2.0 + x / 90.0 ) * sheen * 0.12;
      // sparkles riding the light inside
      float sp = rHash( floor( vec2( ( x - uTime * 9.0 ) / 2.0, u * 26.0 ) ) );
      add += vec3( 1.0, 0.98, 0.9 ) * step( 0.992, sp ) * ( 0.5 + 0.5 * sin( uTime * 9.0 + sp * 80.0 ) ) * smoothstep( 0.1, 0.5, lit ) * ( 1.0 - reflW ) * 0.8;
      // (the mirrored hero keeps the light inside from washing over him)
      add *= 1.0 - hk * 0.85;
      // (seen from under the bridge its top is only a faint ceiling of light)
      col *= mix( 1.0, 0.3, under );
      alpha *= mix( 1.0, 0.35, under );
      add *= mix( 1.0, 0.5, under );
      col = mix( col, vec3( 0.25, 0.7, 0.82 ) * 0.8, farGlow * 0.3 );
      alpha = mix( alpha, max( alpha, 0.6 ), farGlow );
    } else if ( kind > 2.5 ) {
      // ---------------- the bevel: a crisp bright kerb of crystal, white with spectral fire as the eye moves
      float line = ( 1.0 - smoothstep( 0.0, 0.14, fu ) ) + ( 1.0 - smoothstep( 0.0, 0.1, 1.0 - fu ) ) * 0.6;
      vec3 fire = spectrum( ndv * 2.2 + fu * 0.6 + x / 70.0 + dot( V, T ) * 0.8 );
      col = mix( refl, vec3( 0.86, 1.0, 1.0 ), 0.55 ) * 0.8;
      alpha = 0.78;
      add += mix( vec3( 1.0 ), fire, 0.45 ) * ( 0.22 + 0.5 * line ) + fire * sheen * 0.5 + vec3( 1.0 ) * spec * 1.2;
    } else if ( kind > 1.5 ) {
      // ---------------- the side: thick glass seen edge-on glows aqua-green; the light inside runs along it
      float h = fu; // 0 at the top bevel, 1 at the chamfer
      vec3 deep = mix( vec3( 0.36, 0.95, 0.86 ), vec3( 0.05, 0.46, 0.55 ), smoothstep( 0.0, 1.0, h ) );
      float streak = 0.0;
      for ( int k = 0; k < 3; k++ ) {
        float fk = float( k );
        float c = 0.2 + 0.3 * fk + 0.08 * sin( ( x - uTime * ${k.toFixed(1)} ) / ( 21.0 + fk * 7.0 ) + fk * 2.0 + uSeed );
        float d = ( h - c ) / 0.05;
        streak += exp( -d * d ) * smoothstep( 0.35, 0.7, rNoise( vec2( ( x - uTime * ( ${k.toFixed(1)} + fk * 4.0 ) ) / 20.0, fk * 3.0 + uSeed ) ) );
      }
      col = mix( deep, refl, fres * 0.6 );
      alpha = 0.6 + 0.25 * fres;
      add += vec3( 0.8, 1.0, 0.92 ) * streak * 0.32 + vec3( 0.7, 1.0, 1.0 ) * ( 1.0 - smoothstep( 0.0, 0.08, h ) ) * 0.3;
      add += vec3( 1.0 ) * spec;
    } else if ( kind > 0.5 ) {
      // ---------------- the chamfer under the side: a thin dimmer line of light
      col = mix( vec3( 0.1, 0.55, 0.62 ), refl, fres * 0.5 );
      alpha = 0.6;
      add += vec3( 0.6, 1.0, 0.95 ) * ( 1.0 - smoothstep( 0.0, 0.3, abs( fu - 0.5 ) ) ) * 0.22;
    } else {
      // ---------------- the floor, seen from under it: faint, the cloud sea mirrored, the light inside above it
      // (from above, looked at through the top, it is only the glass's far face: a breath of depth)
      float below = 1.0 - under;
      col = mix( vec3( 0.04, 0.2, 0.24 ), refl * 0.5, fres ) * mix( 0.25, 1.0, below );
      alpha = mix( 0.05, 0.16 + 0.22 * fres, below );
      add += glow * 0.1 * ( 1.0 - fres ) * below;
    }
    col *= uTone;
    float nearK = smoothstep( 2.0, 10.0, vDist );
    float farK = 1.0 - smoothstep( 1900.0, 3200.0, vDist );
    float k = mix( 0.55, 1.0, nearK ) * farK * vRiver.z * uGain;
    alpha *= k;
    gl_FragColor = vec4( col * k + add * k, alpha );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`,re=`
  attribute vec3 aMote; // size, tint, twinkle phase
  uniform float uTime;
  uniform float uPx;
  varying float vTint;
  varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4( position, 1.0 );
    float d = -mv.z;
    vTint = aMote.y;
    vA = ( 0.55 + 0.45 * sin( uTime * 5.0 + aMote.z ) ) * smoothstep( 3.0, 14.0, d ) * ( 1.0 - smoothstep( 700.0, 1200.0, d ) );
    gl_PointSize = clamp( aMote.x * uPx / max( d, 1.0 ), 1.5, 9.0 );
    gl_Position = projectionMatrix * mv;
  }
`,ie=`
  varying float vTint;
  varying float vA;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float r = dot( p, p );
    if ( r > 1.0 ) discard;
    float a = ( 1.0 - r ) * ( 1.0 - r ) * vA;
    vec3 col = mix( vec3( 0.72, 1.0, 0.96 ), vec3( 1.0, 0.9, 0.62 ), vTint );
    gl_FragColor = vec4( col * a, 0.0 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;function ae(e,i){let a=new c;a.name=`Act3Rivers`;let s=i?9:5,u=i?4:8,m=e.getFrameAt(0),_=new h,b=[],x={uSkyPlate:{value:null},uSkyPlateV:{value:.5},uSkyTint:{value:new d(1,1,1)},uSkyOn:{value:0},uZenith:{value:new d(3105464)},uHorizon:{value:new d(11125471)}},T=()=>t.flight?.getHeroGroup(),k=E(T,i),P={value:0},ae={value:new v(.002,.002)};C.forEach((t,n)=>{let r=Math.max(2,Math.ceil((t.to-t.from)/s)+1),o=new Float32Array(r*3),c=new Float32Array(r*3),d=t.half*D,v=[{kind:F,u0:-(d-M),h0:A,u1:d-M,h1:A,quads:i?2:4},{kind:I,u0:-d,h0:2.3499999999999996,u1:-(d-M),h1:A,quads:1},{kind:I,u0:d-M,h0:A,u1:d,h1:2.3499999999999996,quads:1},{kind:L,u0:-d,h0:j,u1:-d,h1:2.3499999999999996,quads:1},{kind:L,u0:d,h0:j,u1:d,h1:2.3499999999999996,quads:1},{kind:R,u0:-(d-j),h0:0,u1:-d,h1:j,quads:1},{kind:R,u0:d-j,h0:0,u1:d,h1:j,quads:1},{kind:ee,u0:-(d-j),h0:0,u1:d-j,h1:0,quads:u}],S=0;for(let e of v)S+=e.quads+1;let C=new Float32Array(r*S*3),w=new Float32Array(r*S*4),T=new Float32Array(r*S*4),E=new Float32Array(r*S*4),N=new h;for(let n=0;n<r;n++){let r=Math.min(t.to,t.from+n*s);e.getFrameAt(Math.min(t.to,r+2),m),N.copy(m.position).addScaledVector(m.binormal,t.ox(r+2)).addScaledVector(m.normal,t.oy(r+2)-O),e.getFrameAt(r,m),_.copy(m.position).addScaledVector(m.binormal,t.ox(r)).addScaledVector(m.normal,t.oy(r)-O),o.set([_.x,_.y,_.z],n*3);let i=Math.hypot(m.binormal.x,m.binormal.z)||1,a=m.binormal.x/i,l=m.binormal.z/i;c.set([a,0,l],n*3);let u=N.x-_.x,p=N.z-_.z;Math.hypot(u,p)<.001&&(u=m.tangent.x,p=m.tangent.z);let h=Math.hypot(u,p)||1,g=f.smoothstep(Math.min(r-t.from,t.to-r),0,70),y=.15+.85*g,b=0;for(let e of v){let i=e.u1-e.u0,o=e.h1-e.h0,s=o,c=i,f=Math.hypot(s,c)||1;if(s/=f,c/=f,e.kind===F&&(c=-1),e.kind===ee&&(c=1),e.kind===L||e.kind===I||e.kind===R){let t=(e.u0+e.u1)*.5;Math.sign(s)!==Math.sign(t)&&(s=-s),c=e.kind===L?0:e.kind===R?Math.abs(c):-Math.abs(c)}for(let f=0;f<=e.quads;f++){let m=f/e.quads,v=e.u0+i*m,x=(e.h0+o*m)*y,D=(n*S+b)*3;C[D]=_.x+a*v,C[D+1]=_.y-x,C[D+2]=_.z+l*v;let O=(n*S+b)*4;w[O]=r-t.from,w[O+1]=v/d,w[O+2]=g,w[O+3]=d,T[O]=u/h,T[O+1]=p/h,T[O+2]=a,T[O+3]=l,E[O]=e.kind,E[O+1]=e.kind===I&&e.u0>0?1-m:m,E[O+2]=s,E[O+3]=c,b++}}}let re=[],ie=0;for(let e of v){for(let t=0;t<r-1;t++)for(let n=0;n<e.quads;n++){let e=t*S+ie+n,r=e+S;re.push(e,r,e+1,e+1,r,r+1)}ie+=e.quads+1}let z=new y;z.setAttribute(`position`,new g(C,3)),z.setAttribute(`aRiver`,new g(w,4)),z.setAttribute(`aFrame`,new g(T,4)),z.setAttribute(`aFace`,new g(E,4)),z.setIndex(re),z.computeBoundingSphere();let B=new l({defines:{LAYERS:i?2:3},uniforms:{uTime:{value:0},uSeed:{value:n*1.37+.4},uGain:{value:1},uTone:{value:i?.94:1},uSun:{value:new h(-.58,.64,.5).normalize()},...x,...k.uniforms,uMirrorK:P,uMirrorBlur:ae},vertexShader:te,fragmentShader:ne,transparent:!0,depthWrite:!1,side:2,fog:!1,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendEquationAlpha:100,blendSrcAlpha:200,blendDstAlpha:205});B.userData.keepsAlpha=!0,B.forceSinglePass=!0;let V=new p(z,B);V.name=`Act3River:${n}`,V.userData.noOutline=!0,V.userData.solid=!1,V.renderOrder=8,a.add(V),b.push({river:t,mesh:V,mat:B,step:s,n:r,centre:o,across:c,wide:d})});let z=i?.06:.14,B=[],V=9173,H=()=>(V=V*1664525+1013904223>>>0,V/4294967296);b.forEach((e,t)=>{let n=e.river.to-e.river.from,r=Math.round(n*z);for(let e=0;e<r;e++){let e=Math.floor(H()*(n/60));B.push({r:t,at:(e*60+H()*34)%n,speed:19+H()*10,u:(H()*2-1)*.85,lift:-.4-H()*2})}});let U=new Float32Array(B.length*3),oe=new Float32Array(B.length*3);B.forEach((e,t)=>oe.set([.3+H()*.45,H()<.42?1:H()*.3,H()*6.283],t*3));let W=new y,se=new g(U,3).setUsage(o);W.setAttribute(`position`,se),W.setAttribute(`aMote`,new g(oe,3));let G=new l({uniforms:{uTime:{value:0},uPx:{value:600}},vertexShader:re,fragmentShader:ie,transparent:!0,depthWrite:!1,fog:!1,blending:5,blendEquation:100,blendSrc:201,blendDst:201,blendEquationAlpha:100,blendSrcAlpha:200,blendDstAlpha:201});G.userData.keepsAlpha=!0;let K=new S(W,G);K.name=`Act3RiverMotes`,K.frustumCulled=!1,K.userData.noOutline=!0,K.renderOrder=9,a.add(K);let q=w(i);a.add(q.mesh);let J=new v,Y=new h,X=new h,Z=new h,ce=new h,Q=new h,$=new h;return{group:a,ready:Promise.resolve(),update(e,a){if(r.actId!==3){k.setPlane(null);return}let o=r.s,s=n.camera;n.renderer.getDrawingBufferSize(J),G.uniforms.uTime.value=a,q.update(a);let c=t.sky?.getReflectionPlate?.();c?(x.uSkyPlate.value=c.texture,x.uSkyPlateV.value=1-c.horizon,x.uSkyTint.value.copy(c.tint),x.uSkyOn.value=1):x.uSkyOn.value=0,G.uniforms.uPx.value=J.y/(2*Math.tan(f.degToRad(s.fov*.5)));for(let e of b){let t=o>e.river.from-(i?1200:2300)&&o<e.river.to+(i?300:500);e.mesh.visible=t,e.mat.uniforms.uTime.value=a}let l=!1,u=T();if(u&&u.visible){Y.copy(r.position);for(let e of b){if(!e.mesh.visible||o<e.river.from-4||o>e.river.to+4)continue;let t=f.clamp((o-e.river.from)/e.step,0,e.n-1.001),n=Math.floor(t),r=t-n;X.fromArray(e.centre,n*3).lerp(ce.fromArray(e.centre,n*3+3),r),Z.fromArray(e.across,n*3);let i=(Y.x-X.x)*Z.x+(Y.z-X.z)*Z.z,a=Math.min(o-e.river.from,e.river.to-o);if(Math.abs(i)>e.wide-1||a<30)continue;ce.fromArray(e.centre,n*3+3).sub(X.fromArray(e.centre,n*3)),Q.crossVectors(Z,ce).normalize(),Q.y<0&&Q.negate(),X.fromArray(e.centre,n*3).lerp(ce.fromArray(e.centre,n*3+3),r),$.copy(X).addScaledVector(Z,i);let s=(Y.x-$.x)*Q.x+(Y.y-$.y)*Q.y+(Y.z-$.z)*Q.z;if(s<-.3||s>14)continue;P.value=1-f.smoothstep(s,3.5,N);let c=8e-4+.0032*f.smoothstep(s,2,N);ae.value.set(c,c*J.x/Math.max(1,J.y)),k.setPlane($,Q),l=!0;break}}l||(k.setPlane(null),P.value=0);for(let e=0;e<B.length;e++){let t=B[e],n=b[t.r],r=e*3;if(!n.mesh.visible){U[r+1]=-9999;continue}let i=n.river.to-n.river.from,o=(t.at+a*t.speed)%i,s=Math.min(n.n-1.001,o/n.step),c=Math.floor(s),l=s-c,u=c*3,d=u+3,f=n.wide*.9*t.u,p=Math.min(o,i-o)<50?-9999:0;U[r]=n.centre[u]+(n.centre[d]-n.centre[u])*l+(n.across[u]+(n.across[d]-n.across[u])*l)*f,U[r+1]=n.centre[u+1]+(n.centre[d+1]-n.centre[u+1])*l+t.lift+p,U[r+2]=n.centre[u+2]+(n.centre[d+2]-n.centre[u+2])*l+(n.across[u+2]+(n.across[d+2]-n.across[u+2])*l)*f}se.needsUpdate=!0},setRingWhole(e){q.setWhole(e)},setRingDusk(e){q.setDusk(e)},dispose(){for(let e of b)e.mesh.geometry.dispose(),e.mat.dispose();k.dispose(),q.dispose(),W.dispose(),G.dispose(),a.removeFromParent()}}}export{ae as createAct3Rivers};