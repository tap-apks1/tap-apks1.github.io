import{Lt as e,R as t,U as n,Un as r,Zn as i,_t as a,bt as o,hr as s,l as c,mr as l,u,yt as d,zt as f}from"./three.core-C_RNi_yL.js";var p=`
  float pHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
  vec3 spectrum( float t ) { return 0.5 + 0.5 * cos( 6.2832 * ( t + vec3( 0.0, 0.33, 0.67 ) ) ); }
`;function m(e){return e.transparent=!0,e.depthWrite=!1,e.fog=!1,e.side=2,e.blending=5,e.blendEquation=100,e.blendSrc=201,e.blendDst=205,e.blendEquationAlpha=100,e.blendSrcAlpha=200,e.blendDstAlpha=205,e.userData.keepsAlpha=!0,e}var h=[{z:0,r:3},{z:2.2,r:1.9},{z:4,r:1.1}],g=4.2,_=3,v=8,y=110,b=5,ee=40;function x(){let i=new n;i.name=`Act3PullFx`,i.visible=!1;let x=new n;i.add(x);let S=[],C=[],w=[],T=[];h.forEach((e,t)=>{let n=t*4;for(let[n,r]of[[-1,-1],[1,-1],[1,1],[-1,1]])S.push(n*e.r,r*e.r,e.z),C.push(n,r),w.push(t);T.push(n,n+1,n+2,n,n+2,n+3)});let E=new u;E.setAttribute(`position`,new t(S,3)),E.setAttribute(`uv`,new t(C,2)),E.setAttribute(`aLayer`,new t(w,1)),E.setIndex(T);let D=m(new r({uniforms:{uTime:{value:0},uOpen:{value:0},uK:{value:0},uHold:{value:0},uFade:{value:1}},vertexShader:`
        attribute float aLayer;
        uniform float uOpen;
        varying vec2 vUv;
        varying float vLayer;
        void main() {
          vUv = uv;
          vLayer = aLayer;
          // each ring opens in its turn, nearest first, a little past its size and back
          float t = clamp( uOpen * 1.6 - aLayer * 0.3, 0.0, 1.0 );
          float grow = t * t * ( 3.0 - 2.0 * t ) * ( 1.0 + 0.18 * sin( t * 3.14159 ) );
          vec3 p = vec3( position.xy * grow, position.z * ( 0.3 + 0.7 * grow ) );
          gl_Position = projectionMatrix * modelViewMatrix * vec4( p, 1.0 );
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uK;
        uniform float uHold;
        uniform float uFade;
        varying vec2 vUv;
        varying float vLayer;
        ${p}
        float ring( float r, float at, float w ) { return 1.0 - smoothstep( 0.0, w, abs( r - at ) ); }
        void main() {
          float r = length( vUv );
          if ( r > 1.0 ) discard;
          float dir = mod( vLayer, 2.0 ) < 0.5 ? 1.0 : -1.0;
          float spin = uTime * ( 0.5 + 0.35 * vLayer ) * dir * ( 0.6 + 1.6 * uHold );
          float ang = atan( vUv.y, vUv.x );
          float a = ang + spin;
          float a2 = ang - spin * 1.7;
          // two bright hoops, a band of runes between them, tick marks outside, a star of chords inside
          float hoops = ring( r, 0.94, 0.022 ) + ring( r, 0.72, 0.016 ) + ring( r, 0.4, 0.014 ) * 0.8;
          float n = 14.0 + vLayer * 4.0;
          float cell = floor( a / 6.2832 * n );
          vec2 g = vec2( fract( a / 6.2832 * n ) - 0.5, ( r - 0.83 ) / 0.085 );
          float h = pHash( vec2( cell, vLayer * 7.0 ) );
          // (a rune: an upright, a bar at one of three heights, sometimes a second upright or a dot)
          float rune = ( 1.0 - smoothstep( 0.03, 0.07, abs( g.x + ( h - 0.5 ) * 0.3 ) ) ) * step( abs( g.y ), 0.75 );
          rune = max( rune, ( 1.0 - smoothstep( 0.1, 0.18, abs( g.y - ( floor( h * 3.0 ) - 1.0 ) * 0.5 ) ) ) * step( abs( g.x ), 0.3 ) );
          rune = max( rune, step( 0.6, h ) * ( 1.0 - smoothstep( 0.03, 0.07, abs( g.x - 0.26 ) ) ) * step( abs( g.y + 0.2 ), 0.5 ) );
          rune *= step( abs( g.y ), 0.95 ) * step( 0.12, h );
          float ticks = ( 1.0 - smoothstep( 0.0, 0.1, abs( fract( a2 / 6.2832 * 48.0 ) - 0.5 ) ) ) * ring( r, 0.975, 0.02 );
          // the star: chords of a seven-pointed figure, turning the other way
          float star = 0.0;
          for ( int i = 0; i < 7; i++ ) {
            float t0 = a2 * 0.0 - spin * 1.3 + float( i ) * 6.2832 / 7.0;
            vec2 p0 = vec2( cos( t0 ), sin( t0 ) ) * 0.7;
            vec2 p1 = vec2( cos( t0 + 6.2832 * 3.0 / 7.0 ), sin( t0 + 6.2832 * 3.0 / 7.0 ) ) * 0.7;
            vec2 pa = vUv - p0, ba = p1 - p0;
            float hh = clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 );
            star = max( star, 1.0 - smoothstep( 0.0, 0.012, length( pa - ba * hh ) ) );
          }
          star *= step( vLayer, 0.5 );
          // the pane itself: nearly clear glass, brighter at its rim, with a slow sheen across it
          float pane = 0.015 + 0.05 * smoothstep( 0.6, 1.0, r ) + 0.012 * sin( ( vUv.x + vUv.y ) * 5.0 + uTime * 1.3 );
          pane *= 1.0 - smoothstep( 0.93, 0.95, r );
          float lines = clamp( hoops + rune * 0.9 + ticks * 0.7 + star * 0.6, 0.0, 1.4 );
          // a pulse runs round the hoops while the note is held, faster as the shard comes
          float pulse = pow( 0.5 + 0.5 * sin( a * 3.0 - uTime * ( 5.0 + 9.0 * uK ) ), 4.0 ) * uHold;
          vec3 gold = vec3( 1.0, 0.74, 0.3 );
          vec3 glass = vec3( 0.62, 0.95, 1.0 );
          vec3 fire = spectrum( r * 1.4 + ang / 6.2832 + uTime * 0.07 );
          vec3 col = mix( gold, vec3( 1.0, 0.95, 0.8 ), pulse * 0.6 ) * lines * ( 0.24 + 0.14 * uHold + 0.12 * uK );
          col += ( glass * 0.7 + fire * 0.5 ) * pane * ( 0.6 + 0.6 * uHold );
          col += fire * ring( r, 0.94, 0.05 ) * 0.12;
          float alpha = clamp( pane * 0.5 + lines * 0.35, 0.0, 0.8 );
          float k = uFade * ( 0.55 + 0.45 * uHold );
          gl_FragColor = vec4( col * k, alpha * k * 0.35 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `})),O=new o(E,D);O.name=`Act3PullSigil`,O.frustumCulled=!1,O.userData.noOutline=!0,O.renderOrder=12,x.add(O);let k=[],A=[],j=[],te=[],M=new s,N=new s,P=(e,t,n)=>{let r=k.length/3;for(let i=0;i<=y;i++){let a=i/y,o=Math.sin(Math.PI*Math.min(1,a*1.15))**.7,s=t+a*v*Math.PI*2,c=e===0?1+.35*Math.sin(a*v*Math.PI*3+t*2):0;M.set(Math.cos(s)*o*c,Math.sin(s)*o*c,a);for(let r=0;r<b;r++){let i=r/b*Math.PI*2;N.set(Math.cos(i),Math.sin(i),0),k.push(M.x+N.x*n,M.y+N.y*n,a),j.push(N.x,N.y,0),A.push(a,e,t)}if(i<y)for(let e=0;e<b;e++){let t=r+i*b+e,n=r+i*b+(e+1)%b;te.push(t,t+b,n,n,t+b,n+b)}}};for(let e=0;e<_;e++)P(0,e/_*Math.PI*2,.2);P(1,0,.3);let F=new u;F.setAttribute(`position`,new t(k,3)),F.setAttribute(`normal`,new t(j,3)),F.setAttribute(`aTether`,new t(A,3)),F.setIndex(te);let I=m(new r({uniforms:{uTime:{value:0},uK:{value:0},uHold:{value:0},uFade:{value:1},uLen:{value:40},uWide:{value:1}},vertexShader:`
        attribute vec3 aTether;
        uniform float uLen;
        uniform float uWide;
        uniform float uTime;
        uniform float uHold;
        varying vec3 vTether;
        varying float vRim;
        void main() {
          vTether = aTether;
          // let go, it slackens and sways; held, it is drawn taut
          vec3 p = vec3( position.xy * uWide, position.z * uLen );
          float slack = ( 1.0 - uHold ) * sin( aTether.x * 3.14159 );
          p.xy += slack * vec2( sin( uTime * 2.1 + aTether.x * 7.0 ), cos( uTime * 1.7 + aTether.x * 5.0 ) ) * 0.7;
          vec4 mv = modelViewMatrix * vec4( p, 1.0 );
          vec3 n = normalize( normalMatrix * normal );
          vRim = 1.0 - abs( dot( n, normalize( -mv.xyz ) ) );
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uK;
        uniform float uHold;
        uniform float uFade;
        varying vec3 vTether;
        varying float vRim;
        ${p}
        void main() {
          float t = vTether.x;
          float core = vTether.y;
          // light runs back down it from the shard to Kite, in beats that quicken as the shard comes
          float beat = pow( 0.5 + 0.5 * sin( t * 26.0 + uTime * ( 9.0 + 14.0 * uK ) + vTether.z ), 5.0 );
          float ends = smoothstep( 0.0, 0.04, t ) * smoothstep( 0.0, 0.03, 1.0 - t );
          vec3 gold = vec3( 1.0, 0.72, 0.28 );
          vec3 glass = vec3( 0.6, 0.95, 1.0 );
          vec3 fire = spectrum( t * 3.0 + vTether.z * 0.2 - uTime * 0.4 );
          // a strand is glass: clear in its middle, bright and coloured at its edge; the core is white gold
          vec3 strand = glass * ( 0.12 + 0.3 * vRim ) + fire * vRim * vRim * 0.5 + vec3( 1.0, 0.9, 0.7 ) * beat * 0.45;
          vec3 heart = mix( gold, vec3( 1.0, 0.95, 0.8 ), 0.2 + 0.5 * beat ) * ( 0.36 + 0.24 * uK );
          vec3 col = mix( strand, heart, core );
          float k = ends * uFade * ( 0.3 + 0.7 * uHold ) * ( 0.8 + 0.5 * uK );
          gl_FragColor = vec4( col * k, mix( 0.25, 0.6, core ) * k );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `})),L=new o(F,I);L.name=`Act3PullTether`,L.frustumCulled=!1,L.userData.noOutline=!0,L.renderOrder=12,L.position.z=h[2].z,x.add(L);let R=new Float32Array(120),z=new Float32Array(120),B=4421,V=()=>(B=B*1664525+1013904223>>>0,B/4294967296);for(let e=0;e<ee;e++)z.set([V()*6.283,V(),1.2+V()*2.2],e*3),R.set([.25+V()*.5,V(),V()*6.283],e*3);let H=new u;H.setAttribute(`position`,new c(z,3)),H.setAttribute(`aFrag`,new c(R,3));let U=m(new r({uniforms:{uTime:{value:0},uK:{value:0},uHold:{value:0},uFade:{value:1},uLen:{value:40},uPx:{value:600}},vertexShader:`
        attribute vec3 aFrag; // size, tint, spin phase
        uniform float uTime;
        uniform float uLen;
        uniform float uPx;
        uniform float uK;
        uniform float uHold;
        varying vec3 vFrag;
        varying float vA;
        void main() {
          // position: orbit phase, place along, orbit radius
          float t = fract( position.y - uTime * ( 0.05 + 0.1 * uHold ) );
          float ang = position.x + uTime * ( 0.9 + position.y ) * ( 1.0 + uK );
          float rad = position.z * ( 0.5 + 0.5 * sin( t * 3.14159 ) ) * mix( 1.5, 0.8, uK );
          vec3 p = vec3( cos( ang ) * rad, sin( ang ) * rad, t * uLen );
          vec4 mv = modelViewMatrix * vec4( p, 1.0 );
          vFrag = aFrag;
          vA = smoothstep( 0.0, 0.1, t ) * smoothstep( 0.0, 0.1, 1.0 - t );
          gl_PointSize = clamp( aFrag.x * uPx / max( -mv.z, 1.0 ), 2.0, 26.0 );
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uFade;
        uniform float uHold;
        varying vec3 vFrag;
        varying float vA;
        ${p}
        void main() {
          // a splinter: a thin kite shape, turning, that flashes as it turns to the light
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float c = cos( vFrag.z + uTime * 2.0 ), s = sin( vFrag.z + uTime * 2.0 );
          p = vec2( c * p.x - s * p.y, s * p.x + c * p.y );
          float d = abs( p.x ) * 2.6 + abs( p.y ) * ( p.y > 0.0 ? 1.0 : 1.7 );
          if ( d > 1.0 ) discard;
          float flash = pow( 0.5 + 0.5 * sin( uTime * 5.0 + vFrag.z * 3.0 ), 3.0 );
          vec3 col = mix( vec3( 0.65, 0.95, 1.0 ), vec3( 1.0, 0.8, 0.4 ), step( 0.6, vFrag.y ) ) * ( 0.2 + 0.5 * flash ) + spectrum( d + vFrag.y ) * 0.3 * smoothstep( 0.6, 1.0, d );
          float k = vA * uFade * ( 0.35 + 0.65 * uHold );
          gl_FragColor = vec4( col * k, 0.3 * k );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `})),W=new f(H,U);W.name=`Act3PullSplinters`,W.frustumCulled=!1,W.userData.noOutline=!0,W.renderOrder=13,W.position.z=h[2].z,x.add(W);let G=new e(2,2),K=m(new r({uniforms:{uTime:{value:0},uK:{value:0},uHold:{value:0},uFade:{value:1},uBurst:{value:-1}},vertexShader:`
        varying vec2 vUv;
        void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uK;
        uniform float uHold;
        uniform float uFade;
        uniform float uBurst;
        varying vec2 vUv;
        ${p}
        void main() {
          float r = length( vUv );
          if ( r > 1.0 ) discard;
          float ang = atan( vUv.y, vUv.x );
          // cracks: thin rays of unequal length that lengthen as the shard comes, each forked once
          float n = 22.0;
          float cell = floor( ang / 6.2832 * n + 0.5 );
          float h = pHash( vec2( cell, 3.0 ) );
          float off = ( ang / 6.2832 * n - cell ) / n * 6.2832;
          float reach = ( 0.12 + 0.5 * h ) * ( 0.25 + 0.75 * uK ) * ( 0.75 + 0.25 * uHold );
          float bend = off + ( h - 0.5 ) * 0.5 * smoothstep( reach * 0.5, reach, r ) * 0.2;
          float ray = ( 1.0 - smoothstep( 0.0, 0.012 + 0.02 * ( 1.0 - r / max( reach, 0.01 ) ), abs( bend ) * r ) ) * step( r, reach ) * step( 0.25, h );
          float flick = 0.7 + 0.3 * sin( uTime * 23.0 + h * 40.0 );
          float heart = exp( -r * r * ( 70.0 - 40.0 * uK ) );
          vec3 gold = vec3( 1.0, 0.76, 0.32 );
          vec3 col = ( mix( gold, vec3( 1.0 ), 0.4 ) * ray * flick * 0.6 + gold * heart * ( 0.18 + 0.3 * uK ) + spectrum( r * 3.0 + ang / 6.2832 ) * ray * 0.25 ) * uFade * ( 0.4 + 0.6 * uHold );
          // the burst: a flash, and a ring of glass that runs out and thins
          if ( uBurst >= 0.0 ) {
            float b = uBurst;
            float ringR = 0.15 + 0.8 * ( 1.0 - ( 1.0 - b ) * ( 1.0 - b ) );
            float ring = 1.0 - smoothstep( 0.0, 0.05, abs( r - ringR ) );
            float spokes = pow( 0.5 + 0.5 * sin( ang * 11.0 + h * 6.0 ), 8.0 ) * step( r, ringR ) * ( 1.0 - b );
            col += ( vec3( 1.0, 0.92, 0.75 ) * ( ring * 0.6 + exp( -r * r * 40.0 ) * ( 1.0 - b ) * 0.9 + spokes * 0.3 ) + spectrum( r * 2.0 + ang / 6.2832 ) * ring * 0.4 ) * ( 1.0 - b );
          }
          col *= 1.0 - smoothstep( 0.9, 1.0, r );
          gl_FragColor = vec4( col, 0.0 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `})),q=new o(G,K);q.name=`Act3PullCracks`,q.frustumCulled=!1,q.userData.noOutline=!0,q.renderOrder=13,i.add(q);let J=new s,Y=new d,ne=new s,re=new s(0,1,0),ie=new l(1280,720),X=0,Z=0,Q=1,$=-1,ae=!1,oe=[D,I,U,K];return{group:i,update(e,t,n,r,o,s,c){if(!i.visible)return;let l=a.clamp(o,0,1);if(X=Math.min(1,X+e/.55),Z+=(+!!s-Z)*Math.min(1,e*(s?9:4)),$>=0){if($+=e/.6,Q=Math.max(0,1-$*1.6),$>=1){$=-1,i.visible=!1;return}}else Q=Math.min(1,Q+e*4);J.subVectors(r,n);let u=Math.max(8,J.length());J.normalize(),x.position.copy(n).addScaledVector(J,g),Y.lookAt(ne,J.clone().negate(),re),x.quaternion.setFromRotationMatrix(Y);let d=Math.max(2,u-g-h[2].z),f=a.lerp(1.9,.75,l)*(1+.5*(1-Z))*Math.min(1,X*1.5),p=c,m=p.isPerspectiveCamera?ie.y/(2*Math.tan(a.degToRad(p.fov*.5))):600;for(let e of oe)e.uniforms.uTime.value=t,e.uniforms.uK.value=l,e.uniforms.uHold.value=Z,e.uniforms.uFade.value=Q*Math.min(1,X*2);D.uniforms.uOpen.value=X,I.uniforms.uLen.value=d,I.uniforms.uWide.value=f,U.uniforms.uLen.value=d,U.uniforms.uPx.value=m,K.uniforms.uBurst.value=$,K.uniforms.uFade.value=$>=0?1:Q*Math.min(1,X*2),q.position.copy(r),q.quaternion.copy(c.quaternion),q.scale.setScalar($>=0?34:13+6*l)},release(){!i.visible||$>=0||($=0)},setVisible(e){e!==ae&&(ae=e,e?(i.visible=!0,X=0,Z=0,Q=0,$=-1):$<0&&(i.visible=!1))},dispose(){E.dispose(),F.dispose(),H.dispose(),G.dispose();for(let e of oe)e.dispose();i.removeFromParent()}}}var S=6,C=.63;function w(){let e=new n;e.name=`Act3GuardFx`;let t=new i(S,40,14,0,Math.PI*2,0,C);t.rotateX(Math.PI/2);let c=m(new r({uniforms:{uTime:{value:0},uOpen:{value:0},uHit:{value:-1}},vertexShader:`
        uniform float uOpen;
        varying vec3 vLocal;
        varying float vRim;
        varying float vEdge;
        void main() {
          vLocal = position;
          vEdge = 1.0 - uv.y; // 0 at the pane's middle, 1 at its rim
          // it snaps open from its middle: a little past its size, and back
          float t = clamp( uOpen, 0.0, 1.0 );
          float grow = 1.0 - pow( 1.0 - t, 3.0 ) + 0.12 * sin( t * 3.14159 );
          vec3 p = vec3( position.xy * grow, ${S.toFixed(1)} + ( position.z - ${S.toFixed(1)} ) * grow );
          vec4 mv = modelViewMatrix * vec4( p, 1.0 );
          vRim = 1.0 - abs( dot( normalize( normalMatrix * normal ), normalize( -mv.xyz ) ) );
          gl_Position = projectionMatrix * mv;
        }
      `,fragmentShader:`
        uniform float uTime;
        uniform float uOpen;
        uniform float uHit;
        varying vec3 vLocal;
        varying float vRim;
        varying float vEdge;
        ${p}
        // distance to the nearest edge of a honeycomb, and the cell's own number
        vec3 hex( vec2 p ) {
          vec2 q = vec2( p.x * 1.1547, p.y + p.x * 0.57735 );
          vec2 pi = floor( q ), pf = fract( q );
          float v = mod( pi.x + pi.y, 3.0 );
          float ca = step( 1.0, v ), cb = step( 2.0, v );
          vec2 ma = step( pf.xy, pf.yx );
          float e = dot( ma, 1.0 - pf.yx + ca * ( pf.x + pf.y - 1.0 ) + cb * ( pf.yx - 2.0 * pf.xy ) );
          vec2 id = pi + ca - cb * ma;
          return vec3( e, id );
        }
        void main() {
          vec3 h = hex( vLocal.xy / 0.62 );
          float cellR = length( h.yz ) * 0.1;
          float seam = 1.0 - smoothstep( 0.0, 0.07, h.x );
          float ch = pHash( h.yz );
          // the cells light from the middle outward as it opens, then hold, each a shade of its own
          float lit = smoothstep( 0.0, 0.25, uOpen * 1.3 - vEdge * 0.9 );
          float rim = smoothstep( 0.82, 0.97, vEdge );
          float rimLine = 1.0 - smoothstep( 0.0, 0.03, abs( vEdge - 0.965 ) );
          float shimmer = 0.5 + 0.5 * sin( uTime * 3.0 + ch * 20.0 + vEdge * 6.0 );
          vec3 glass = vec3( 0.55, 0.93, 1.0 );
          vec3 fire = spectrum( vEdge * 1.3 + vRim * 0.8 + ch * 0.15 );
          vec3 col = glass * ( 0.02 + 0.05 * ch + 0.04 * shimmer * ch ) + glass * vRim * 0.14;
          col += vec3( 0.8, 1.0, 1.0 ) * seam * ( 0.16 + 0.14 * vRim );
          col += fire * ( rim * 0.3 + vRim * vRim * 0.15 ) + vec3( 1.0 ) * rimLine * 0.45;
          float alpha = 0.05 + 0.08 * vRim + seam * 0.1 + rim * 0.12;
          // a bolt turned: the whole pane flashes gold-white and a ring runs out across the cells
          if ( uHit >= 0.0 ) {
            float b = uHit;
            float ringAt = b * 1.25;
            float ring = 1.0 - smoothstep( 0.0, 0.12, abs( vEdge - ringAt ) );
            float cellFlash = step( abs( vEdge - ringAt ), 0.2 ) * ( 0.4 + 0.6 * ch );
            col += ( vec3( 1.0, 0.86, 0.5 ) * ( ( 1.0 - b ) * ( 1.0 - b ) * 0.22 * ( 0.4 + ch ) + ring * 0.5 + cellFlash * 0.2 ) + fire * ring * 0.3 ) * ( 1.0 - b * 0.6 );
            alpha += ring * 0.2;
          }
          float k = lit * ( 1.0 - smoothstep( 0.985, 1.0, vEdge ) ) * smoothstep( 0.0, 0.15, uOpen );
          gl_FragColor = vec4( col * k * 0.62, alpha * k * 0.5 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `})),l=new o(t,c);l.name=`Act3GuardPane`,l.frustumCulled=!1,l.userData.noOutline=!0,l.renderOrder=12,l.visible=!1,e.add(l);let u=new s(0,0,1),d=new s(0,0,-1),f=new s,h=0,g=-1,_=!1;return{group:e,update(e,t,n,r,i,o){let s=i||g>=0;h=a.clamp(h+(s?e/.16:-e/.28),0,1),g>=0&&(g+=e/.5,g>=1&&(g=-1)),h<=0?(l.visible=!1,_=!1):(l.visible=!0,f.copy(r),f.lengthSq()<1e-6&&f.set(0,0,-1),f.normalize(),_?d.lerp(f,Math.min(1,e*10)).normalize():(d.copy(f),_=!0),l.quaternion.setFromUnitVectors(u,d),l.position.copy(n).addScaledVector(d,-2.4),c.uniforms.uTime.value=t,c.uniforms.uOpen.value=h,c.uniforms.uHit.value=g)},hit(){g=0,h=Math.max(h,.6)},dispose(){t.dispose(),c.dispose(),e.removeFromParent()}}}export{w as createGuardFx,x as createPullFx};