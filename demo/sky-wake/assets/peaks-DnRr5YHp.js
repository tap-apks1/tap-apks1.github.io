import{C as e,D as t,I as n,c as r}from"./core-BnValYRQ.js";import{Ht as i,Kn as a,U as o,Un as s,_ as c,ar as l,bt as u,c as d,hr as f,l as p,mr as m,u as h,yt as g}from"./three.core-C_RNi_yL.js";import{g as _,h as v}from"./index-CjgEwQlO.js";import{c as y,f as b,h as x,o as S,r as C,s as w}from"./act3-Bg0YNTOt.js";import{t as T}from"./nests-data-DJN_fSq8.js";import{addAct3CloudCollars as E,clearAct3CloudCollars as D}from"./cloudSea-CbVAZpL5.js";import{n as O,t as k}from"./paint-jAqbDyih.js";var A=new f(0,1,0),j=7,M=(()=>{let e=[],t=[[.72,-.86],[.9,-.62],[.985,-.3],[1,0],[.985,.3],[.9,.62],[.72,.86]];t.forEach(([n,r],i)=>{let a=t[Math.max(0,i-1)],o=t[Math.min(t.length-1,i+1)],s=(o[0]-a[0])*1,c=(o[1]-a[1])*1.9,l=Math.hypot(c,s)||1;e.push([n,r,c/l,-s/l,0])});let n=(t,n,r,i,a)=>{let o=r-t,s=(i-n)*1.9,c=Math.hypot(s,o)||1;e.push([t,n,s/c,-o/c,a],[r,i,s/c,-o/c,a])};return n(.72,.86,.72,1,1),n(.72,1,-.78,1,1),n(-.78,1,-1,.88,2),n(-1,.88,-1,.44,2),n(-1,.44,-.6,.36,3),n(-.6,.36,-.6,-.36,4),n(-.6,-.36,-1,-.44,3),n(-1,-.44,-1,-.88,2),n(-1,-.88,-.78,-1,2),n(-.78,-1,.72,-1,1),n(.72,-1,.72,-.86,1),e.push(e[0]),e})(),N=M.length-1;function P(e,t,n=!1){let i=S(e),o=e.a1>=e.a0?1:-1,s=Math.abs(e.a1-e.a0),c=e.thick*.5,l=e.width*.5,u=t=>{let n=Math.abs(t-e.a0);return n*(e.r+(e.dr??0)*o*n/2)},d=u(e.a1),g=[],_=Math.max(6,Math.round(s*(e.detail??22)*(n?.6:1))),v=[];if(!e.plain){let t=Math.floor(d/56);for(let n=0;n<t;n++){let t=(n+.5)*56,r=t=>{let n=t/e.r;return n=t/(e.r+(e.dr??0)*o*n/2),e.a0+o*n};v.push([r(t-j/2),r(t+j/2)])}}let y=e=>v.some(([t,n])=>(e-t)*o>-1e-4&&(n-e)*o>-1e-4);for(let t=0;t<=_;t++){let n=e.a0+(e.a1-e.a0)*t/_;y(n)||g.push({a:n,grow:0,mode:0})}for(let[e,t]of v)g.push({a:e,grow:0,mode:0},{a:e,grow:0,mode:-1},{a:e,grow:1,mode:-1},{a:e,grow:1,mode:0}),g.push({a:t,grow:1,mode:0},{a:t,grow:1,mode:1},{a:t,grow:0,mode:1},{a:t,grow:0,mode:0});let b=g.map((e,t)=>({r:e,i:t})).sort((e,t)=>(e.r.a-t.r.a)*o||e.i-t.i).map(e=>e.r),x=b.length,C=x*(N+1),T=new Float32Array(C*3),E=new Float32Array(C*3),D=new Float32Array(C*4),O=new Float32Array(C*4),k=new Float32Array(C*4),A=new f,P=new f,F=new f,I=new f,L=Math.min(2.4,c*.08),R=Math.min(1.6,l*.04);for(let n=0;n<x;n++){let r=b[n];w(e,i,r.a,A,F),w(e,i,r.a+o*.002,P),I.subVectors(P,A).normalize();let a=u(r.a),s=Math.min(e.snap0?a:1e5,e.snap1?d-a:1e5);for(let o=0;o<=N;o++){let[u,d,f,p,m]=M[o],h=u*c+(r.grow?Math.sign(u)*L*(m===4||m===3?0:1):0),g=d*l+(r.grow?Math.sign(d)*R*(m===4||m===3?0:1):0),_=n*(N+1)+o;T[_*3]=A.x+F.x*h+i.N.x*g,T[_*3+1]=A.y+F.y*h+i.N.y*g,T[_*3+2]=A.z+F.z*h+i.N.z*g,r.mode===0?(E[_*3]=F.x*f+i.N.x*p,E[_*3+1]=F.y*f+i.N.y*p,E[_*3+2]=F.z*f+i.N.z*p):(E[_*3]=I.x*r.mode,E[_*3+1]=I.y*r.mode,E[_*3+2]=I.z*r.mode),D[_*4]=a,D[_*4+1]=s,D[_*4+2]=e.holes??0,D[_*4+3]=t,O[_*4]=h,O[_*4+1]=g,O[_*4+2]=r.mode===0?f:0,O[_*4+3]=r.mode===0?p:0,k[_*4]=e.width,k[_*4+1]=e.thick,k[_*4+2]=r.mode===0?m:5,k[_*4+3]=r.grow}}let z=[],B=e.a1<e.a0;for(let e=0;e<x-1;e++)for(let t=0;t<N;t++){let n=e*(N+1)+t,r=n+1,i=n+N+1,a=i+1;B?z.push(n,r,i,r,a,i):z.push(n,i,r,r,i,a)}let V=new h;V.setAttribute(`position`,new p(T,3)),V.setAttribute(`normal`,new p(E,3)),V.setAttribute(`aA`,new p(D,4)),V.setAttribute(`aB`,new p(O,4)),V.setAttribute(`aC`,new p(k,4)),V.setIndex(z);let H=[],U=(n,r)=>{let s=[];for(let e=0;e<N;e++){let[t,n]=M[e],r=new m(t*c,n*l);(s.length===0||s[s.length-1].distanceTo(r)>.001)&&s.push(r)}s[0].distanceTo(s[s.length-1])<.001&&s.pop();let d=a.triangulateShape(s,[]);w(e,i,n,A,F),w(e,i,n+o*.002,P),I.subVectors(P,A).normalize().multiplyScalar(r);let f=u(n),g=s.length,_=new Float32Array(g*3),v=new Float32Array(g*3),y=new Float32Array(g*4),b=new Float32Array(g*4),x=new Float32Array(g*4);s.forEach((n,r)=>{_[r*3]=A.x+F.x*n.x+i.N.x*n.y,_[r*3+1]=A.y+F.y*n.x+i.N.y*n.y,_[r*3+2]=A.z+F.z*n.x+i.N.z*n.y,v[r*3]=I.x,v[r*3+1]=I.y,v[r*3+2]=I.z,y.set([f,0,0,t],r*4),b.set([n.x,n.y,0,0],r*4),x.set([e.width,e.thick,7,0],r*4)});let S=[];for(let e of d)S.push(e[0],e[1],e[2]);let C=new h;C.setAttribute(`position`,new p(_,3)),C.setAttribute(`normal`,new p(v,3)),C.setAttribute(`aA`,new p(y,4)),C.setAttribute(`aB`,new p(b,4)),C.setAttribute(`aC`,new p(x,4)),C.setIndex(S),H.push(C)};if(e.snap0&&U(e.a0,-1),e.snap1&&U(e.a1,1),H.length===0)return V;let W=r([V,...H],!1);V.dispose();for(let e of H)e.dispose();return W}function F(e,t,n=!1){if(e.length===0)return null;let i=e.map((e,r)=>P(e,(t+r*7.31)%17/17,n)),a=r(i,!1);for(let e of i)e.dispose();return a}var I=null,L=0,R={value:0},z={value:1};function B(e){R.value=e,z.value=.94+.1*Math.sin(e*.45)}function V(){if(L+=1,I)return I;let e=new s({name:`Act3RingSpan`,fog:!0,side:2,uniforms:l.merge([n.fog,{}]),vertexShader:`
      attribute vec4 aA; attribute vec4 aB; attribute vec4 aC;
      varying vec4 vA; varying vec4 vB; varying vec4 vC; varying vec3 vN; varying vec3 vW;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vA = aA; vB = aB; vC = aC;
        vN = normalize( mat3( modelMatrix ) * normal );
        vec4 w = modelMatrix * vec4( position, 1.0 );
        vW = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,fragmentShader:`
      uniform vec3 uKeyDir; uniform vec3 uKeyCol; uniform vec3 uSkyCol; uniform vec3 uGroundCol;
      uniform float uTime; uniform float uGlow;
      varying vec4 vA; varying vec4 vB; varying vec4 vC; varying vec3 vN; varying vec3 vW;
      #include <common>
      #include <fog_pars_fragment>
      float h21( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
      // a crisp line of half-width w about d = 0, anti-aliased by aa (all in metres)
      float ln( float d, float w, float aa ) { return 1.0 - smoothstep( w, w + aa + 0.01, abs( d ) ); }
      void main() {
        float along = vA.x;
        float width = vC.x; float thick = vC.y;
        float zone = floor( vC.z + 0.5 );
        float hw = width * 0.5; float ht = thick * 0.5;
        // the Ring's beat: modules of 56 m, a rib at the middle of each, a seam between
        const float MOD = 56.0;
        float su = along / MOD;
        float cell = floor( su ) + floor( vA.w * 97.0 );
        float fu = fract( su );
        float dSeam = min( fu, 1.0 - fu ) * MOD;
        float dRib = abs( fu - 0.5 ) * MOD;
        float qn = vB.y; float qr = vB.x;
        float aaU = fwidth( along );
        float aaQ = fwidth( qn ) + fwidth( qr );
        float aa = max( aaU, aaQ );
        // how fine detail fades with distance (lines thinner than a pixel fade out, they never shimmer)
        float fine = 1.0 - smoothstep( 0.5, 2.2, aa );
        float mid = 1.0 - smoothstep( 2.0, 9.0, aa );

        float plate = floor( fu * 2.0 ) + 2.0 * floor( ( qn / width + 0.5 ) * 3.0 );
        // near a snapped end the hull warms with the light still inside it (the break itself is a clean face)
        float endGlow = exp( -vA.y / ( thick * 0.35 ) );

        vec3 n = normalize( vN );
        vec3 view = normalize( cameraPosition - vW );
        vec3 gold = vec3( 1.0, 0.70, 0.24 );
        float pulse = 0.62 + 0.38 * sin( along * 0.011 - uTime * 1.7 + vA.w * 40.0 );
        float run = smoothstep( 0.86, 1.0, sin( along * 0.0031 - uTime * 0.55 + vA.w * 20.0 ) );
        float beat = ( pulse + run * 0.8 ) * uGlow;
        vec3 col;
        if ( zone > 6.5 ) {
          // the fracture: the band's section, a tidy honeycomb of cells, ivory walls, the Ring's light warm in them
          if ( dot( n, view ) < 0.0 ) n = -n;
          vec2 q = vec2( qn, qr ) / 5.5;
          const vec2 R = vec2( 1.0, 1.7320508 );
          vec2 ha = mod( q, R ) - R * 0.5;
          vec2 hb = mod( q - R * 0.5, R ) - R * 0.5;
          vec2 g = dot( ha, ha ) < dot( hb, hb ) ? ha : hb;
          vec2 ag = abs( g );
          float hd = max( dot( ag, normalize( R ) ), ag.x );
          float aw = fwidth( hd ) + 0.004;
          float wall = smoothstep( 0.40 - aw, 0.40 + aw, hd );
          float ndl = dot( n, uKeyDir );
          float lit = 0.55 + 0.45 * smoothstep( -0.1, 0.4, ndl );
          vec3 amb = mix( uGroundCol, uSkyCol, n.y * 0.5 + 0.5 );
          vec3 ivoryW = vec3( 0.95, 0.90, 0.81 ) * RECIPROCAL_PI * ( uKeyCol * lit + amb * 1.4 );
          // (cells deeper toward the middle of the section glow a little more)
          float core = 1.0 - clamp( length( vec2( qn / hw, qr / ht ) ) * 0.8, 0.0, 1.0 );
          vec3 cellC = mix( vec3( 0.80, 0.55, 0.27 ), vec3( 1.0, 0.80, 0.42 ), core ) * ( 0.62 + 0.25 * beat );
          col = mix( cellC, ivoryW, wall );
          // (a crisp ivory rim where the face meets the hull)
          float rim = smoothstep( 0.86, 0.97, max( abs( qn ) / hw, abs( qr ) / ht ) );
          col = mix( col, ivoryW, rim );
        } else if ( !gl_FrontFacing ) {
          // inside the hollow band: its cells and struts, dim pearl, lit gold by the Ring's own light near a break
          n = -n;
          float up = n.y * 0.5 + 0.5;
          col = vec3( 0.42, 0.38, 0.46 ) * RECIPROCAL_PI * mix( uGroundCol, uSkyCol, up ) * 1.5;
          float cu = fract( along / 14.0 ); float cq = fract( ( qn + qr ) / 11.0 );
          float strut = max( ln( ( cu - 0.5 ) * 14.0, 0.9, aaU ), ln( ( cq - 0.5 ) * 11.0, 0.7, aaQ ) ) * mid;
          col *= 1.0 - 0.45 * strut;
          col += gold * ( 0.42 + 1.5 * endGlow ) * uGlow * 0.6 * ( 1.0 - 0.6 * strut );
        } else {
          float ndl = dot( n, uKeyDir );
          float lit = 0.72 * smoothstep( -0.08, 0.22, ndl ) + 0.28 * smoothstep( 0.5, 0.72, ndl );
          float up = n.y * 0.5 + 0.5;
          // ivory in the light, warm pearl in the shade; each plate a touch its own tone
          float tone = h21( vec2( cell, plate + 3.0 ) );
          vec3 ivory = mix( vec3( 0.93, 0.875, 0.79 ), vec3( 0.99, 0.95, 0.885 ), tone );
          float hue = h21( vec2( cell + 7.0, plate + 1.0 ) );
          ivory *= mix( vec3( 1.0, 0.95, 0.96 ), vec3( 0.95, 1.0, 0.98 ), hue );
          float isRib = max( step( 4.5, zone ), step( 0.5, vC.w ) );
          float isEdge = step( 0.5, zone ) * step( zone, 1.5 );
          float isRail = step( 1.5, zone ) * step( zone, 2.5 );
          float isWall = step( 2.5, zone ) * step( zone, 3.5 );
          float isFloor = step( 3.5, zone ) * step( zone, 4.5 );
          float isHull = 1.0 - step( 0.5, zone );
          // ribs and edge faces are a warmer, older stone than the hull's plates
          ivory = mix( ivory, vec3( 0.86, 0.79, 0.69 ), 0.55 * isRib + 0.3 * isEdge + 0.18 * isRail );
          vec3 amb = mix( uGroundCol, uSkyCol, up );
          float ambL = dot( amb, vec3( 0.3, 0.55, 0.15 ) );
          // the shade is a warm pearl, never the sky's cobalt
          vec3 shade = mix( amb, ambL * vec3( 1.20, 1.02, 1.10 ), 0.8 ) * 1.7;
          // painted occlusion: under a rib's shoulders, in the channel, along the ledges
          float ao = 1.0;
          ao *= 1.0 - 0.30 * ( 1.0 - isRib ) * ( 1.0 - smoothstep( 3.5, 9.0, dRib ) ) * mid;
          ao *= 1.0 - 0.38 * isWall;
          ao *= 1.0 - 0.22 * isHull * smoothstep( hw * 0.74, hw * 0.86, abs( qn ) );
          col = ivory * RECIPROCAL_PI * ( uKeyCol * lit * ao + shade * ao * mix( vec3( 0.98, 0.93, 1.02 ), vec3( 0.9 ), lit ) );
          col += gold * 0.07 * ( 1.0 - up ) * ( 1.0 - lit ) * uGlow;
          // a restrained pearl sheen
          float fres = pow( 1.0 - clamp( dot( n, view ), 0.0, 1.0 ), 2.6 );
          vec3 sheen = mix( vec3( 1.0, 0.84, 0.88 ), vec3( 0.78, 1.0, 0.93 ), 0.5 + 0.5 * sin( along * 0.004 + fres * 5.0 + vA.w * 9.0 ) );
          col += sheen * fres * 0.2 * ( 0.5 + 0.5 * lit ) * RECIPROCAL_PI * ( uSkyCol + uKeyCol * 0.3 );

          // --- drawn lines: ink-brown joints with a thread of gold in them
          float joint = 0.0;
          // the seam between modules, right round the section
          joint = max( joint, ln( dSeam, 0.38, aaU ) * ( 1.0 - isFloor ) );
          // the hull: two long joints, and a half-module joint on the middle plates (staggered, like masonry)
          float lj = min( abs( abs( qn ) - hw * 0.30 ), abs( abs( qn ) - hw * 0.62 ) );
          joint = max( joint, ln( lj, 0.3, aaQ ) * isHull );
          joint = max( joint, ln( ( fract( su * 2.0 + 0.5 ) - 0.5 ) * MOD * 0.5, 0.26, aaU ) * isHull * step( abs( qn ), hw * 0.30 ) * fine );
          // edge faces and rails: one long joint each
          joint = max( joint, ln( qr + ht * 0.45, 0.3, aaQ ) * isEdge * step( 0.9, abs( vB.w ) ) );
          joint *= mid;
          col = mix( col, mix( col * vec3( 0.62, 0.46, 0.36 ), vec3( 1.0, 0.76, 0.34 ), 0.3 * uGlow ), joint * 0.85 );
          // small work: a row of dark slots along each outer plate, and bolt studs beside every rib
          float sl = fract( along / 7.0 );
          float slot = step( 0.25, sl ) * step( sl, 0.75 ) * ln( abs( qn ) - hw * 0.46, 0.55, aaQ ) * isHull * fine * step( 9.0, dRib );
          col = mix( col, col * vec3( 0.42, 0.33, 0.30 ), slot * 0.8 );
          float studQ = fract( qn / 6.0 ) - 0.5;
          float stud = ( 1.0 - smoothstep( 0.5, 0.75, length( vec2( ( dRib - 6.2 ), studQ * 6.0 ) ) ) ) * isHull * fine;
          col = mix( col, col * vec3( 0.55, 0.44, 0.38 ), stud * 0.7 );
          // a rib's crown carries a band of gold inlay
          float inlay = ln( dRib, 0.55, aaU ) * step( 0.5, vC.w ) * ( 1.0 - isFloor ) * ( 1.0 - isWall ) * mid;
          col = mix( col, vec3( 0.93, 0.66, 0.24 ) * ( 0.75 + 0.35 * beat ), inlay * 0.9 );

          // --- the Ring's light
          // recessed gold lanes: two on the hull, one down each edge face
          float dl = mix( 1e3, abs( abs( qn ) - hw * 0.62 ), isHull );
          dl = mix( dl, abs( qr - ht * 0.02 ), isEdge * step( 0.9, abs( vB.w ) ) );
          float wL = max( 0.8, aaQ * 1.2 );
          float core = 1.0 - smoothstep( wL * 0.5, wL * 0.5 + aaQ + 0.01, dl );
          float halo = exp( -dl / max( width * 0.03, aaQ * 2.5 ) );
          col = mix( col, col * vec3( 1.0, 0.82, 0.54 ) + gold * 0.10, clamp( halo * 0.5 * beat, 0.0, 1.0 ) );
          col = mix( col, vec3( 1.0, 0.74, 0.26 ) * ( 0.9 + 0.5 * run ), clamp( core * beat * 1.1, 0.0, 1.0 ) );
          // the channel where the light ran: amber glass, lit from under, chevrons of light still running down it
          if ( isFloor > 0.5 ) {
            float cw = hw * 0.36;
            float x = qn / cw;
            float chev = fract( ( along - abs( qn ) * 1.4 ) / 28.0 - uTime * 0.35 );
            float ch = smoothstep( 0.0, 0.08, chev ) * ( 1.0 - smoothstep( 0.08, 0.5, chev ) );
            vec3 glass = mix( vec3( 0.50, 0.25, 0.06 ), vec3( 0.86, 0.54, 0.17 ), 1.0 - x * x );
            // (ribbed across, like reeded glass, and a bright thread down its middle)
            glass *= 0.86 + 0.14 * step( 0.5, fract( along / 3.5 ) ) * fine;
            glass += vec3( 1.0, 0.82, 0.45 ) * 0.5 * ln( qn, 0.9, aaQ ) * mid;
            glass *= 0.5 + 0.28 * pulse + 0.6 * ch * mid + 0.5 * run;
            // (bars across it at every rib)
            glass *= 1.0 - 0.5 * ( 1.0 - smoothstep( 2.5, 4.0, dRib ) ) * mid;
            col = mix( col * 0.6, glass, clamp( 0.85 * uGlow, 0.0, 1.0 ) );
          }
          // (its walls catch that light)
          col += gold * 0.16 * isWall * uGlow * ( 0.6 + 0.4 * pulse );
          // the break itself burns
          col = mix( col, col * vec3( 1.0, 0.86, 0.62 ) + gold * 0.25, clamp( endGlow * 0.55 * uGlow, 0.0, 1.0 ) );
        }
        gl_FragColor = vec4( col, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #ifdef USE_FOG
          float fogK = min( 0.9, smoothstep( fogNear * 0.5, fogFar, vFogDepth ) );
          // (and it is gone into the sky before the far plane, so no span ever ends in a straight cut)
          fogK = max( pow( fogK, 0.85 ), smoothstep( 2300.0, 3450.0, vFogDepth ) );
          gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogK );
        #endif
      }
    `});return e.uniforms.uKeyDir=k.uKeyDir,e.uniforms.uKeyCol=k.uKeyCol,e.uniforms.uSkyCol=k.uSkyCol,e.uniforms.uGroundCol=k.uGroundCol,e.uniforms.uTime=R,e.uniforms.uGlow=z,e.extensions={...e.extensions??{},derivatives:!0},e.onBeforeRender=e=>O(e.info.render.frame),I=e,e}function H(){L=Math.max(0,L-1),L===0&&I&&(I.dispose(),I=null)}function U(e,t,n,r,i){let a=S(e),o=new f,s=new f,c=Math.min(e.thick,e.width),l=Math.max(e.thick,e.width),u=c*.5*.94,d=u*1.1/Math.max(1,e.r),p=Math.max(1,Math.round(l/c)),m=e.width>=e.thick,h=Math.min(e.a0,e.a1),g=Math.max(e.a0,e.a1),_=n*n;for(let n=h;n<=g;n+=d){w(e,a,n,o,s);let d=!1;for(let e=0;e<t.length;e+=2){let n=t[e],r=n.x-o.x,i=n.y-o.y,a=n.z-o.z;if(r*r+i*i+a*a<_){d=!0;break}}if(d)for(let e=0;e<p;e++){let t=p===1?0:(e/(p-1)-.5)*(l-c),n=m?a.N:s;i.push({kind:`sphere`,label:r,x:o.x+n.x*t,y:o.y+n.y*t,z:o.z+n.z*t,radius:u})}}}function W(e,t,n){let r=0,i=0,a=``;for(let n of e)if(n.kind===`sphere`)for(let e of t){let t=e.x-n.x,o=e.y-n.y,s=e.z-n.z;if(t*t+o*o+s*s<n.radius*n.radius){r+=1,i=e.s,a=n.label??``;break}}r>0&&console.warn(`[SKYWAKE] Act 3 ${n}: ${r} collider(s) stand in the lane (${a} near s ${Math.round(i)})`)}function G(e,t){if(e.length===0)return null;let n=[],a=new c,o=new i,s=new g,l=(e,t)=>{a.setHex(t);let n=e.getAttribute(`position`).count,r=new Float32Array(n*3);for(let e=0;e<n;e++)r.set([a.r,a.g,a.b],e*3);e.setAttribute(`color`,new p(r,3)),e.deleteAttribute(`uv`)},m=(e,t,r,i,a,o,s,c)=>{let u=new d(a,o,s);u.translate(t,r,i).applyMatrix4(e),l(u,c),n.push(u)},h=(e,t,r,i,a)=>{let c=new d(i,t.distanceTo(r),i);o.setFromUnitVectors(A,r.clone().sub(t).normalize()),s.compose(t.clone().add(r).multiplyScalar(.5),o,new f(1,1,1)),c.applyMatrix4(s).applyMatrix4(e),l(c,a),n.push(c)},_=10831916,v=7222052,y=13133882,b=(e,t,n)=>new f(e,t,n);for(let t of e){let e=t.out.clone().setY(0).normalize(),n=new f().crossVectors(A,e).normalize(),r=new g().makeBasis(n,A,e).setPosition(t.pos);m(r,0,-1.4,-4.6,14,4.2,1.6,v),m(r,0,-.4,-.6,13,.8,9.6,_),m(r,0,.3,4,13,.6,.5,_),m(r,-6.25,.3,-.4,.5,.6,8.8,_),m(r,6.25,.3,-.4,.5,.6,8.8,_);for(let e of[-6.25,-3.1,0,3.1,6.25])m(r,e,1.1,4,.35,1.6,.35,v);for(let e of[-6.25,6.25])for(let t of[-3.5,.3])m(r,e,1.1,t,.35,1.6,.35,v);m(r,0,1.95,4,13.2,.3,.45,y),m(r,-6.25,1.95,-.4,.45,.3,8.8,y),m(r,6.25,1.95,-.4,.45,.3,8.8,y),h(r,b(-4.5,-.8,2.6),b(-4.5,-3.6,-5),.9,v),h(r,b(4.5,-.8,2.6),b(4.5,-3.6,-5),.9,v)}let x=r(n,!1);for(let e of n)e.dispose();let S=new u(x,t());return S.name=`Act3RustNests`,S}function K(e,t){let n=S(e),r=new f,i=[],a=0;for(let o=0;o<=90;o++){w(e,n,e.a0+(e.a1-e.a0)*o/90,r);let s=r.y>t?1:-1;o>0&&s!==a&&i.push({x:r.x,z:r.z}),a=s}return i}function q(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function J(e,t,n,r=10){return b(e,t,n,r)}function Y(n,r){let i=new o;i.name=`Act3OpenPeaks`;let a=q(70711),s=J(n,0,v+300),c=!1,l=x(n),d=l.length,p=y(a,700,-1500,(e,t,n)=>{if(Math.hypot(e-_.x,t-_.z)<1250)return!1;for(let r of s)if(r.s<2e3&&Math.hypot(r.x-e,r.z-t)<n+220)return!1;return!0},r);l.push(...p.near);let m=p.far,h=V(),g=[];((e,t)=>{if(!e)return;let n=new u(e,h);n.name=t,g.push(n),i.add(n)})(F([...l,...m.map(e=>({...e}))],3,r),`Act3RingSpansNear`);let b=C([...l,...m]),S=[];{let e=n.getFrameAt(0),r=G(T.filter(e=>e.from<1900).map(t=>{let r=new f(...t.pos);n.getFrameAt((t.from+t.to)*.5,e);let i=e.position.clone().sub(r).setY(0).normalize();return S.push({kind:`sphere`,label:`rust-nest-${t.id}`,x:r.x,y:r.y-1,z:r.z,radius:8}),{pos:r,out:i}}),()=>t({color:16777215,vertexColors:!0}));r&&i.add(r)}l.slice(0,d).forEach((e,t)=>U(e,s,330,`ring-span-${t}`,S)),W(S,s,`way in`);let w=[];for(let e of[...l,...m])for(let t of K(e,-16))w.push({x:t.x,z:t.z,radius:Math.max(e.width,e.thick)*.62});E(w);let O=()=>{!c&&S.length>0&&!e.colliders.includes(S[0])&&e.colliders.push(...S)};return O(),{group:i,ready:Promise.resolve(),update(e,t){B(t),O()},dispose(){b(),c=!0,D();let t=S.length>0?e.colliders.indexOf(S[0]):-1;t>=0&&e.colliders.splice(t,S.length);for(let e of g)e.geometry.dispose();i.traverse(e=>{let t=e;t.isMesh&&!g.includes(t)&&(t.geometry.dispose(),t.material.dispose())}),H(),i.removeFromParent()}}}export{G as a,B as c,Y as createStormPeaks,F as i,U as n,W as o,K as r,H as s,J as sampleAct3Route,V as t};