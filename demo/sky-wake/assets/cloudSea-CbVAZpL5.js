import{I as e,j as t}from"./core-BnValYRQ.js";import{D as n,J as r,Lt as i,M as a,Nn as o,R as s,U as c,Un as l,Xn as u,Y as d,Yt as f,_ as p,_t as m,ar as h,bt as g,hr as _,lt as v,u as y,ut as b}from"./three.core-C_RNi_yL.js";import{C as x,S,g as C,x as ee}from"./index-CjgEwQlO.js";var w={live:!1,x:C.x,z:C.z,radius:760,level:1},T=[],te=!1;function E(e){T.push(...e),te=!0}function ne(){T.length=0,te=!0}var re=new Map,ie=!1;function ae(e,t){let n=typeof e==`string`?e:`shared`,r=typeof e==`string`?t??[]:e,i=re.get(n)??[];i.push(...r),re.set(n,i),ie=!0}function oe(e=`shared`){re.delete(e)&&(ie=!0)}function D(e,t){let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)}function O(e,t){let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r,o=i*i*(3-2*i),s=a*a*(3-2*a),c=D(n,r),l=D(n+1,r),u=D(n,r+1),d=D(n+1,r+1);return c+(l-c)*o+(u-c)*s+(c-l-u+d)*o*s}function k(e,t){return O(e,t)*.55+O(e*2.1+7,t*2.1+3)*.3+O(e*4.3+1,t*4.3+9)*.15}function A(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function j(e){let t=t=>{let n=Math.sin(t*91.7+e*47.3)*43758.5453;return n-Math.floor(n)},n=[.62,.46,.7,.54][e],r=[.28,.34,.22,.3][e],i=[];for(let e=0;e<3;e++)i.push([.5+(e-1)*n*.28,.4+t(e)*.04,.15+t(e+3)*.04]);let a=11+Math.floor(t(9)*5);for(let e=0;e<a;e++){let o=e/(a-1),s=.5+(o-.5)*n,c=Math.sin(o*Math.PI),l=.42+c*r+(t(e+20)-.5)*.04;i.push([s,l,.06+c*.07+t(e+40)*.03])}for(let e=0;e<3;e++){let a=.15+t(e+60)*.7,o=Math.sin(a*Math.PI);i.push([.5+(a-.5)*n,.46+o*(r+.06)+t(e+70)*.03,.03+t(e+80)*.025])}for(let e=0;e<7;e++){let r=e/6;i.push([.5+(r-.5)*n*1.05,.33+t(e+90)*.02,.05+t(e+100)*.03])}return i}var M=new Map;function N(e,t){let n=M.get(e);return n||M.set(e,n={tex:t(),refs:0}),n.refs+=1,n.tex}function se(e){return N(`atlas:${e}`,()=>F(e))}function P(e){return N(`storm:${e}`,()=>F(e,!0))}function ce(e){return N(`smoke:${e}`,()=>I(e))}function le(e){return N(`tile:${e}`,()=>de(e))}function ue(e){for(let[t,n]of M)if(n.tex===e){--n.refs,n.refs<=0&&(n.tex.dispose(),M.delete(t));return}}function F(e,t=!1){let r=e*2,i=new Uint8Array(r*r*4),a=new _(.22,.72,.66).normalize();for(let n=0;n<4;n++){let o=n%2*e,s=Math.floor(n/2)*e;if(t&&n===3){for(let t=0;t<e;t++)for(let n=0;n<e;n++){let a=(n+.5)/e,c=(t+.5)/e,l=m.smoothstep(a,.02,.12)*m.smoothstep(1-a,.02,.12)*m.smoothstep(c,.02,.12)*m.smoothstep(1-c,.02,.12),u=a+(k(a*3+11,c*3)-.5)*.25,d=c+(k(a*3,c*3+7)-.5)*.18,f=Math.hypot((u-.5)/.46,(d-.46)/.3),p=1-m.smoothstep(f,.25,1),h=k(a*9+3,c*9+5)*.6+k(a*21,c*21+2)*.4,g=m.clamp(p*(.35+h*.9)-.08,0,1),_=((s+t)*r+o+n)*4;i[_]=Math.round(m.clamp(.3+m.smoothstep(c,.2,.8)*.45+(h-.5)*.3,0,1)*255),i[_+1]=0,i[_+2]=255,i[_+3]=Math.round(g**1.3*l*255)}continue}let c=j(n);for(let t=0;t<e;t++)for(let l=0;l<e;l++){let u=(l+.5)/e,d=(t+.5)/e,f=m.smoothstep(u,.02,.12)*m.smoothstep(1-u,.02,.12)*m.smoothstep(d,.02,.12)*m.smoothstep(1-d,.02,.12),p=k(u*7+n*13,d*7+n*5),h=0,g=0,_=0;for(let[e,t,n]of c){let r=n*(.92+.16*p),i=(u-e)/r,o=(d-t)/r,s=i*i+o*o;if(s>=1)continue;let c=Math.sqrt(1-s),l=c*r;l>h?(g=h,h=l,_=Math.max(0,i*a.x+o*a.y+c*a.z)):l>g&&(g=l)}let v=((s+t)*r+o+l)*4;if(h<=0)continue;let y=h/.22,b=m.clamp(m.smoothstep(y+(p-.5)*.8,.02,.95),0,1)**1.4,x=g>0?1-m.smoothstep((h-g)/.035,0,1):0,S=m.smoothstep(d,.3,.75),C=(k(u*26+n,d*26)-.5)*.12;i[v]=Math.round(m.clamp(_*.62+S*.38+C,0,1)*255),i[v+1]=Math.round(x*255),i[v+2]=Math.round(m.clamp(y,0,1)*255),i[v+3]=Math.round(b*f*255)}}let o=new n(i,r,r,f);return o.generateMipmaps=!0,o.minFilter=b,o.magFilter=v,o.needsUpdate=!0,o}function I(e){let t=e*2,r=new Uint8Array(t*t*4),i=[[.46,.17,.42,.9],[.44,.22,.44,1],[.47,.14,.4,.8],[.38,.26,.45,1.1]];for(let n=0;n<4;n++){let a=n%2*e,o=Math.floor(n/2)*e,[s,c,l,u]=i[n];for(let i=0;i<e;i++)for(let d=0;d<e;d++){let f=(d+.5)/e,p=(i+.5)/e,h=m.smoothstep(f,.02,.12)*m.smoothstep(1-f,.02,.12)*m.smoothstep(p,.02,.12)*m.smoothstep(1-p,.02,.12),g=f+(k(f*3+11+n*5,p*3)-.5)*.26,_=p+(k(f*3+n*3,p*3+7)-.5)*.14,v=Math.hypot((g-.5)/s,(_-l)/c),y=1-m.smoothstep(v,.2,1),b=k(f*9+3+n*7,p*9+5)*.6+k(f*21+n,p*21+2)*.4,x=m.clamp(y*(.3+b*.95*u)-.07,0,1),S=((o+i)*t+a+d)*4,C=m.clamp(.28+m.smoothstep(p,l-c,l+c)*.5+(b-.5)*.3,0,1);r[S]=Math.round(C*255),r[S+1]=0,r[S+2]=255,r[S+3]=Math.round(x**1.25*h*255)}}let a=new n(r,t,t,f);return a.generateMipmaps=!0,a.minFilter=b,a.magFilter=v,a.needsUpdate=!0,a}function de(e){let t=A(4177),r=[];for(let e=0;e<52;e++)r.push([t(),t(),.08+t()*.1]);for(let e=0;e<170;e++)r.push([t(),t(),.035+t()*.045]);let i=new Uint8Array(e*e*4),a=new _(.45,.55,.7).normalize();for(let t=0;t<e;t++)for(let n=0;n<e;n++){let o=(n+.5)/e,s=(t+.5)/e,c=0,l=.3,u=0,d=0;for(let[e,t,n]of r){let r=o-e,i=s-t;r-=Math.round(r),i-=Math.round(i);let f=(r*r+i*i)/(n*n);if(f>=1)continue;let p=Math.sqrt(1-f),m=(1-f)*(.4+.6*p)*n;m>c&&(c=m,l=Math.max(0,r/n*a.x+i/n*a.y+p*a.z)*(1-f*f),u=r/n*.92,d=i/n*.92)}let f=(t*e+n)*4;i[f]=Math.round(m.clamp(c/.13,0,1)*255),i[f+1]=Math.round(m.clamp(l,0,1)*255),i[f+2]=Math.round(m.clamp(u*.5+.5,0,1)*255),i[f+3]=Math.round(m.clamp(d*.5+.5,0,1)*255)}let s=new n(i,e,e,f);return s.wrapS=s.wrapT=o,s.generateMipmaps=!0,s.minFilter=b,s.magFilter=v,s.needsUpdate=!0,s}var L=`
  uniform vec3 uDeep;
  uniform vec3 uValley;
  uniform vec3 uMid;
  uniform vec3 uLit;
  uniform vec3 uStormDeep;
  uniform vec3 uStormValley;
  uniform vec3 uStormMid;
  uniform vec3 uStormLit;
  // s: 0 a cleft .. 1 a sunlit crown; storm: 0..1 how far under the storm's shadow
  vec3 cloudRamp( float s, float storm ) {
    vec3 deep = mix( uDeep, uStormDeep, storm );
    vec3 valley = mix( uValley, uStormValley, storm );
    vec3 mid = mix( uMid, uStormMid, storm );
    vec3 lit = mix( uLit, uStormLit, storm );
    vec3 col = mix( deep, valley, smoothstep( 0.02, 0.3, s ) );
    col = mix( col, mid, smoothstep( 0.28, 0.56, s ) );
    return mix( col, lit, smoothstep( 0.56, 0.86, s ) );
  }
`,fe=`
  attribute vec3 aCentre;
  attribute vec4 aData; // size, light, variant, opacity
  uniform float uSeaY;
  uniform vec3 uCrown; // x, z of Crown Mountain's axis; the storm's reach (m)
  uniform float uStorm;
  uniform vec3 uSunDir;
  uniform float uSmokeK;
  varying float vWorldY;
  varying vec2 vUv;
  varying float vLight;
  varying float vFade;
  varying float vStorm;
  varying float vFogDepth;
  void main() {
    vec3 c = ( modelMatrix * vec4( aCentre, 1.0 ) ).xyz;
    vec3 toCam = cameraPosition - c;
    float dist = length( toCam );
    vec3 viewDir = toCam / max( dist, 1e-3 );
    // upright card: its painted top stays toward the sky, unless we look straight down at it
    vec3 camUp = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );
    vec3 up = vec3( 0.0, 1.0, 0.0 ) - viewDir * viewDir.y;
    float ul = length( up );
    up = ul > 0.25 ? up / ul : normalize( mix( camUp, up / max( ul, 1e-3 ), ul / 0.25 ) );
    vec3 right = normalize( cross( up, viewDir ) );
    float size = aData.x;
    vec3 w = c + ( right * position.x + up * position.y * 0.72 ) * size;
    float variant = aData.z;
    // (the atlas's heaps are lit from their right: with the sun on the camera's left they are drawn mirrored)
    vec2 cardUv = vec2( dot( uSunDir, right ) < 0.0 ? 1.0 - uv.x : uv.x, uv.y );
    vUv = ( cardUv + vec2( mod( variant, 2.0 ), floor( variant * 0.5 ) ) ) * 0.5;
    // the sea is lit as one mass: by height above its valleys, with broad slow variation across it, so
    // neighbouring cards share their tone and merge (the card's own light only nudges it)
    float layer = smoothstep( uSeaY - 46.0, uSeaY + 30.0, c.y );
    vec2 q = c.xz * 0.0031;
    vec2 qi = floor( q ); vec2 qf = fract( q ); qf = qf * qf * ( 3.0 - 2.0 * qf );
    float h00 = fract( sin( dot( qi, vec2( 127.1, 311.7 ) ) ) * 43758.5 );
    float h10 = fract( sin( dot( qi + vec2( 1.0, 0.0 ), vec2( 127.1, 311.7 ) ) ) * 43758.5 );
    float h01 = fract( sin( dot( qi + vec2( 0.0, 1.0 ), vec2( 127.1, 311.7 ) ) ) * 43758.5 );
    float h11 = fract( sin( dot( qi + vec2( 1.0, 1.0 ), vec2( 127.1, 311.7 ) ) ) * 43758.5 );
    float broad = mix( mix( h00, h10, qf.x ), mix( h01, h11, qf.x ), qf.y );
    // (round five: a heap's own crowns keep more of their light, so the sea under Mo has sunlit tops, not one lavender)
    vLight = mix( aData.y, 0.12 + layer * 0.6 + broad * 0.3, 0.28 );
    // (a negative light is the card's own, whatever its height: mist lying in a gorge far above the sea)
    float own = step( aData.y, -0.0001 );
    if ( own > 0.5 ) vLight = -aData.y + ( broad - 0.5 ) * 0.1;
    vStorm = uStorm * ( 1.0 - smoothstep( uCrown.z * 0.25, uCrown.z, distance( c.xz, uCrown.xy ) ) );
    // a card melts away as the camera nears it (never a flat sheet across the lens)
    // (mist is flown close over, so it holds together nearer the eye than a heap of the sea does)
    // (round four: gone well before it fills the frame, or a big near heap reads as a blue smear on the sea)
    vFade = aData.w * mix( smoothstep( 0.55 + 0.5 * uSmokeK, 1.45 + 1.2 * uSmokeK, dist / size ), smoothstep( 0.1, 0.42, dist / size ), own );
    vWorldY = w.y;
    vec4 mv = viewMatrix * vec4( w, 1.0 );
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`,pe=`
  uniform sampler2D uTex;
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  ${L}
  uniform float uFloorY;
  uniform float uSeaY;
  uniform float uBaseFade;
  varying float vWorldY;
  varying vec2 vUv;
  varying float vLight;
  varying float vFade;
  varying float vStorm;
  varying float vFogDepth;
  void main() {
    vec4 t = texture2D( uTex, vUv );
    // a heap sinks softly into the floor of cloud under it (never a straight cut where they meet)
    float a = t.a * vFade * smoothstep( uFloorY + 0.5, uFloorY + 11.0, vWorldY );
    // (round five) a heap's flat painted base dissolves into the smoke under it: seen level with the crowns, a sea of
    // card bases lines up into plates
    a *= mix( 1.0, smoothstep( 0.26, 0.48, fract( vUv.y * 2.0 ) ), uBaseFade );
    if ( a < 0.004 ) discard;
    // shaded bellies, lit crowns: the billow's own top light, the card's place in its heap, creases
    // (round five, critic: soft and low in contrast, as Level 2's sea is: no crease lines and no bright rims, so it
    // never reads as a quilt or bubble wrap; the light varies broadly across it, not puff by puff)
    // (critic 5: the billows' own light from a blurred sample, so the steps between them never read as flat facets)
    float tr = texture2D( uTex, vUv, 2.2 ).r;
    // (round seven, the Broken Ring paintings: bright sunlit cumulus. White crowns, lavender-blue shade in the folds
    // and under the heaps, with real contrast between them: the sea is the brightest white in the frame, as painted)
    float ts = texture2D( uTex, vUv, 0.6 ).r;
    float s = mix( tr, ts, 0.5 ) * 0.98 + vLight * 0.56 - 0.3;
    vec3 col = cloudRamp( s, vStorm );
    // (round five, Level 2's gradation) the sea deepens the lower it lies: lit crowns above, deep shade below
    float low = 1.0 - smoothstep( uSeaY - 40.0, uSeaY + 6.0, vWorldY );
    col = mix( col, cloudRamp( 0.1 + s * 0.4, vStorm ), low * 0.4 );
    gl_FragColor = vec4( col, a );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // aerial perspective: (round five, after the paintings) the sea pales into the warm haze sooner than the rock does,
    // so the far sea reads as air and the ranges stand out of it in layers
    // (and it always lies a little in the haze, so it melts into the air rather than standing out of it)
    float fogK = max( 0.04, pow( smoothstep( fogNear * 0.4, fogFar, vFogDepth ), 0.78 ) );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogK );
    gl_FragColor.a *= 1.0 - smoothstep( fogFar * 1.02, fogFar * 1.16, vFogDepth );
  }
`,me=`
  attribute float aSkirt;
  uniform float uEyeY;
  varying vec3 vWorld;
  varying float vSkirt;
  varying float vFogDepth;
  void main() {
    vec4 w = modelMatrix * vec4( position, 1.0 );
    // the rim's skirt rises to eye level, so the sea always closes the view at the horizon
    w.y = mix( w.y, max( uEyeY + 4.0, w.y ), aSkirt );
    vWorld = w.xyz;
    vSkirt = aSkirt;
    vec4 mv = viewMatrix * w;
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`,he=`
  float heapH( vec2 p ) {
    #ifndef SEA_LITE
    // (a smooth warp from a blurred level of the tile: sampled sharp, a puff's edge tears the pattern into swirls)
    vec2 w = texture2D( uTile, p / 1900.0 + vec2( 0.71, 0.29 ), 5.0 ).rg - 0.5;
    p += w * 60.0;
    #endif
    float big = texture2D( uTile, p / 640.0 + vec2( 0.31, 0.17 ) ).r;
    vec2 q = vec2( p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8 );
    float mid = texture2D( uTile, q / 205.0 + vec2( 0.53, 0.11 ) ).r;
    return big * 0.54 + mid * 0.38 * ( 0.6 + 0.4 * big );
  }
  // The billows' height and their surface: each puff a dome with its own slope (the tile's B and A), small puffs
  // heaped on big ones (a cauliflower), and the creases between puffs. n is in world space, y up.
  float heapLight( vec2 p, out vec3 n, out float crease, out float puff ) {
    #ifndef SEA_LITE
    // (a smooth warp from a blurred level of the tile: sampled sharp, a puff's edge tears the pattern into swirls)
    vec2 w = texture2D( uTile, p / 1900.0 + vec2( 0.71, 0.29 ), 5.0 ).rg - 0.5;
    p += w * 60.0;
    #endif
    vec4 B = texture2D( uTile, p / 640.0 + vec2( 0.31, 0.17 ) );
    vec2 q = vec2( p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8 );
    vec4 M = texture2D( uTile, q / 205.0 + vec2( 0.53, 0.11 ) );
    vec2 nb = B.ba * 2.0 - 1.0;
    vec2 nm = M.ba * 2.0 - 1.0;
    nm = vec2( nm.x * 0.8 + nm.y * 0.6, -nm.x * 0.6 + nm.y * 0.8 );
    float covB = smoothstep( 0.0, 0.1, B.r );
    float covM = smoothstep( 0.0, 0.14, M.r );
    // (the big heaps give height; the light is each puff's own, so no wide smooth shade reads as water)
    vec2 slope = nb * 0.2 * covB + nm * 0.95 * covM;
    float h = B.r * 0.54 + M.r * 0.38 * ( 0.6 + 0.4 * B.r );
    crease = 1.0 - covM;
    // the puffs' own height, without the big heaps under them
    puff = M.r;
    #ifndef SEA_LITE
    vec2 q2 = vec2( p.x * 0.6 + p.y * 0.8, -p.x * 0.8 + p.y * 0.6 );
    vec4 F = texture2D( uTile, q2 / 68.0 + vec2( 0.17, 0.53 ) );
    vec2 nf = F.ba * 2.0 - 1.0;
    nf = vec2( nf.x * 0.6 - nf.y * 0.8, nf.x * 0.8 + nf.y * 0.6 );
    float onTop = 0.45 + 0.55 * smoothstep( 0.2, 0.7, h );
    float covF = smoothstep( 0.0, 0.14, F.r );
    slope += nf * 0.7 * covF * onTop;
    h += F.r * 0.15 * onTop;
    puff = M.r * 0.7 + F.r * 0.3;
    crease = max( crease * 0.7, ( 1.0 - covF ) * 0.3 * onTop );
    #endif
    n = normalize( vec3( slope.x, 1.0, slope.y ) );
    return h;
  }
`,ge=`
  uniform sampler2D uTile;
  uniform vec3 uCrown;
  uniform float uStorm;
  uniform float uRelief;
  uniform float uAloft;
  uniform float uSkim;
  uniform vec3 uSunDir;
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  ${L}
  ${he}
  varying vec3 vWorld;
  varying float vSkirt;
  varying float vFogDepth;
  // (round six: a calm sea of cloud, read as Level 1's still water is: one smooth pale plane with long, slow swells
  // and a few pale drifts lying on it, deeper in tone straight below the eye and lightest toward the horizon,
  // where it melts into the sky. No heaps, no puffs, no creases.)
  float calmHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
  float calmNoise( vec2 p ) {
    vec2 i = floor( p ), f = fract( p );
    f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
    return mix( mix( calmHash( i ), calmHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( calmHash( i + vec2( 0.0, 1.0 ) ), calmHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
  }
  void main() {
    vec3 toEye = cameraPosition - vWorld;
    float dist = length( toEye );
    // long swells (about 700 m and 260 m across), warped a little so nothing lines up
    vec2 q = vWorld.xz + 90.0 * vec2( calmNoise( vWorld.xz / 610.0 + 3.1 ), calmNoise( vWorld.xz / 610.0 + 17.7 ) );
    float swell = calmNoise( q / 720.0 ) * 0.62 + calmNoise( q / 260.0 + 9.3 ) * 0.38;
    // pale drifts: long soft ribbons lying on the sea, as the currents lie on Level 1's water
    float band = calmNoise( vec2( q.x / 1500.0 + 4.0, q.y / 330.0 ) + calmNoise( q / 900.0 ) * 1.4 );
    float drift = smoothstep( 0.56, 0.72, band ) * ( 1.0 - smoothstep( 0.72, 0.9, band ) );
    // (and a few long, thin, lighter lines, as the currents draw on Level 1's water)
    float lineN = calmNoise( vec2( q.x / 2100.0 + 11.0, q.y / 150.0 ) + calmNoise( q / 1300.0 + 5.0 ) * 2.2 );
    drift = max( drift, ( 1.0 - smoothstep( 0.0, 0.035, abs( lineN - 0.5 ) ) ) * 0.7 );
    drift *= 1.0 - smoothstep( 1200.0, 2400.0, dist );
    // straight below the eye the sea is deeper in tone; at a grazing view it lightens to the horizon
    float graze = 1.0 - clamp( toEye.y / max( dist, 1.0 ), 0.0, 1.0 );
    float g2 = graze * graze;
    // (round seven: under the heaps the floor is the sea's shade, soft lavender-blue, so the white heaps stand on it)
    float t = 0.2 + swell * 0.32 + drift * 0.14;
    float storm = uStorm * ( 1.0 - smoothstep( uCrown.z * 0.25, uCrown.z, distance( vWorld.xz, uCrown.xy ) ) );
    vec3 col = cloudRamp( clamp( t, 0.0, 1.0 ), storm );
    vec3 flat_ = mix( mix( uValley, uStormValley, storm ), mix( uMid, uStormMid, storm ), 0.7 );
    col = mix( col, flat_, max( vSkirt, smoothstep( 1100.0, 2800.0, dist ) ) );
    gl_FragColor = vec4( col, 1.0 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float fogK = max( pow( smoothstep( fogNear * 0.4, fogFar, vFogDepth ), 0.78 ), vSkirt );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogK );
  }
`,_e={day:[4874936,7637458,11649260,16775920],storm:[3821468,6058680,9412566,14542070],dusk:[4873382,7567293,10784708,16243919],night:[2898544,4609167,7237808,13220047]};function R(e,t,n){let r=[],i=[],a=new _;for(let o=t;o<=n&&(e.localToWorld(o,0,0,a),!(r.length&&a.z>=r[r.length-1]));o+=20)r.push(a.z),i.push(a.x);return e=>{if(e>=r[0])return i[0];if(e<=r[r.length-1])return i[i.length-1];let t=0,n=r.length-1;for(;n-t>1;){let i=t+n>>1;r[i]>e?t=i:n=i}let a=(r[t]-e)/Math.max(.001,r[t]-r[n]);return i[t]+(i[n]-i[t])*a}}var z=760,B=30;function V(e,t,n,r,i,a,o=0){let{rnd:s,perHeap:c,isLite:l}=t,u=m.smoothstep(k(n/430+3.1,r/430+7.7),.3,.7),d=i-(1-u)*Math.min(22,a*.2),f=o+(u-.62)*.9,p=(e,t)=>e-t*.2;e.push({x:n,y:p(d-a*.14,a*1.3),z:r,size:a*1.3,light:Math.max(.04,.22+f*.2),variant:2,opacity:1});for(let t=1;t<c;t++){let i=t>=c-(l?1:2),o=a*(i?.5+s()*.16:.82+s()*.3),u=a*(i?.24:.36);e.push({x:n+(s()-.5)*2*u,y:p(d-(i?0:a*(.03+s()*.07)),o),z:r+(s()-.5)*2*u,size:o,light:m.clamp((i?.78+s()*.14:.42+s()*.2)+f*.34,.05,1),variant:Math.floor(s()*3)%3,opacity:1})}}function ve(e,t){let n=[],r=A(90211),i={perHeap:t?3:6,isLite:t,rnd:r},a=R(e,0,1880),o=R(e,x,e.totalLength),s=e=>e>C.z+300?a(e):e<C.z?o(e):0,c=(e,t)=>Math.hypot(e-C.x,t-C.z),l=(e,t,r,a,o=0)=>V(n,i,e,t,r,a,o),u=(e,t,i,a,o,s)=>n.push({x:e,y:t,z:i,size:a,light:o,variant:Math.floor(r()*4)%4,opacity:s,smoke:!0}),d=t?1.5:1,f=t?76:48,p=t?100:64,m=-16-B;for(let e=1e3;e>-1440;e-=f){let t=a(e);for(let n=-1180;n<=1180;n+=p){if(r()<.06)continue;let i=t+n+(r()-.5)*p*.75,a=e+(r()-.5)*f*.85;if(c(i,a)<730)continue;let o=Math.abs(i-t);if(o<330&&r()<.2){u(i,-30+r()*6,a,170+r()*110,.38+r()*.3,.7+r()*.2);continue}let s=r()<.25?1.7+r()*.6:.7+r()*.5;o<70?l(i,a,-26+r()*8,(84+r()*50)*s,0):o<330?l(i,a,-23+r()*10+(o-70)/260*10,(100+r()*60)*s,r()*.3):o<640?l(i,a,-12+r()*28,120+r()*76,.2):l(i,a,-4+r()*46,170+r()*110,.3)}}for(let e=1020;e>-1460;e-=f*1.2){let t=a(e);for(let n=-1240;n<=1240;n+=p*1.3){let i=t+n+(r()-.5)*p,a=e+(r()-.5)*f;if(c(i,a)<690)continue;let o=190+r()*100;u(i,m+6+r()*6,a,o,.26+r()*.2,.92)}}for(let e=1e3;e>-1440;e-=t?124:86){let n=a(e);for(let i=-1060;i<=1060;i+=t?156:112){let t=n+i+(r()-.5)*84,a=e+(r()-.5)*74;if(c(t,a)<730)continue;let o=Math.abs(t-n),s=130+r()*110;u(t,o<330?-26+r()*6:-18+r()*24,a,s,.46+r()*.3,.42+r()*.3)}}{let n=new _,i=t?34:70,a=[];for(let t=0;t<=2400;t+=30)a.push(e.localToWorld(t,0,0));let o=(e,t)=>Math.sqrt(a.reduce((n,r)=>Math.min(n,(r.x-e)**2+(r.z-t)**2),0xe8d4a51000));for(let t=0;t<i;t++){let a=(t+r())/i*1850,s=t%2==0?-1:1;if(e.localToWorld(a,s*(380+r()*700),0,n),c(n.x,n.z)<z||o(n.x,n.z)<340)continue;let l=10+r()*64;for(let e=0;e<3;e++)u(n.x+(r()-.5)*90,l+(r()-.5)*14,n.z+(r()-.5)*90,110+r()*90,.56+r()*.3,.3+r()*.14)}}for(let[e,t,n,i]of[[100,16,66,50],[150,12,70,52],[205,8,76,54],[275,10,104,80],[345,12,112,86],[420,12,126,92],[510,16,160,130],[625,18,186,140],[740,20,210,150]]){let a=Math.round(2*Math.PI*e/i/d);for(let i=0;i<a;i++){let o=(i+r()*.6)/a*Math.PI*2,s=e+(r()-.5)*(e<250?30:60);l(C.x+Math.cos(o)*s,C.z+Math.sin(o)*s,-16+t*(.3+r()*.9),n+r()*n*.6,e<250?.4:.15)}let o=Math.round(2*Math.PI*e/(i*1.6)/d);for(let t=0;t<o;t++){let n=(t+r())/o*Math.PI*2,i=e+(r()-.5)*60,a=C.x+Math.cos(n)*i,s=C.z+Math.sin(n)*i;u(a,m+6+r()*6,s,200+r()*90,.24+r()*.2,.9),r()<.6&&u(a+(r()-.5)*60,-20+r()*20,s+(r()-.5)*60,130+r()*100,.44+r()*.3,.4+r()*.3)}}for(let e=-2060;e>-4e3;e-=130*d){let t=s(e);for(let n=0;n<5;n++){let n=t+(r()-.5)*2*1500;r()<.62&&c(n,e)>820&&l(n,e+r()*120,-16+r()*40,240+r()*190)}}for(let e=1500;e>-6400;e-=165*d){for(let t of[-1,1])r()<.5&&l(s(e)+t*(900+r()*1700),e+r()*160,24+r()*120,420+r()*360,.6);e<-4300&&r()<.8&&l(s(e)+(r()-.5)*1800,e+r()*160,14+r()*90,420+r()*300,.6)}return n}function ye(e,t){let n=[],r=A(55103),i={perHeap:e?1:3,isLite:e,rnd:r},a={perHeap:e?1:2,isLite:e,rnd:r},o=(e,n)=>{let r=1e9;for(let i of t)r=Math.min(r,(i.x-e)*(i.x-e)+(i.z-n)*(i.z-n));return Math.sqrt(r)},s=(e,t)=>{let i=r()*Math.PI*2,a=e.radius*(.3+r()*.5),o=m.clamp(e.radius*2.6,90,240)*(.85+r()*.3)*t;n.push({x:e.x+Math.cos(i)*a,y:-16+(e.top??10)*(.3+r()*.5),z:e.z+Math.sin(i)*a,size:o,light:.5+r()*.25,variant:Math.floor(r()*4)%4,opacity:.62+r()*.2,smoke:!0})},c=new Set;for(let l of T){let u=t.length?o(l.x,l.z):0,d=`${Math.round(l.x/45)}:${Math.round(l.z/45)}`,f=l.radius<50&&c.has(d);if(c.add(d),u>1100||f){(!f||!e&&r()<.5)&&s(l,u>1100?1.15:.9);continue}let p=u<=520,m=(p?58:92)*(e?1.45:1),h=l.radius<25?2:l.radius<50?3:p?4:3,g=l.radius<50?h:Math.max(h,Math.round(2*Math.PI*(l.radius+14)/m)),_=r()*Math.PI*2;for(let e=0;e<g;e++){let t=_+(e+r()*.6)/g*Math.PI*2,o=l.radius+6+r()*20;V(n,p?i:a,l.x+Math.cos(t)*o,l.z+Math.sin(t)*o,-16+(l.top??10)*(.55+r()*.65),(58+r()*44)*(p?1:1.2),.5)}let v=p&&!e?2:1;for(let e=0;e<v;e++)s(l,1)}return n}function be(e,t){let n=[],r=A(77041),i=(e,t,i,a,o,s)=>n.push({x:e,y:t-a*.2,z:i,size:a,light:-o,variant:Math.floor(r()*3)%3,opacity:s});for(let a of e){let e=a.points;if(e.length<2)continue;let o=a.width,s=m.clamp(a.density??1,.2,1),c=m.clamp(o*.24,10,28)*(t?1.5:1),l=0,u=0;for(let a=1;a<e.length;a++){let d=e[a-1],f=e[a],p=Math.hypot(f.x-d.x,f.y-d.y,f.z-d.z);if(p<.001)continue;let m=(f.z-d.z)/p,h=-(f.x-d.x)/p;for(let g=l;g<p;g+=c,u++){let c=g/p,l=d.x+(f.x-d.x)*c,_=d.y+(f.y-d.y)*c,v=d.z+(f.z-d.z)*c,y=s*(.45+.55*Math.min(1,(a-1+c)/1.5,(e.length-1-(a-1+c))/1.5)),b=()=>(r()-.5)*2;i(l+m*b()*o*.1,_-r()*2,v+h*b()*o*.1,o*(1+r()*.3),.62+r()*.12,y);for(let e of[-1,1]){if(t&&(u+ +(e>0))%2)continue;let n=e*o*(.3+r()*.12);i(l+m*n,_-3-r()*5,v+h*n,o*(.66+r()*.25),.5+r()*.12,y)}if(u%2==0){let e=b()*o*.26;i(l+m*e,_+1+r()*3,v+h*e,o*(.4+r()*.16),.8+r()*.12,y*.9)}u%(t?4:2)==1&&n.push({x:l+m*b()*o*.2,y:_+2+r()*4,z:v+h*b()*o*.2,size:o*(1.5+r()*.5),light:-(.6+r()*.16),variant:Math.floor(r()*4)%4,opacity:y*(.55+r()*.2),smoke:!0})}l=l+Math.ceil((p-l)/c)*c-p}}return n}function xe(e,t){let r=new Uint8Array(e*t*2*4);for(let n=0;n<2;n++)for(let i=0;i<t;i++)for(let a=0;a<e;a++){let o=(a+.5)/e,s=(i+.5)/t,c=.44+(k(o*2.3+n*9,n*3.1)-.5)*.36+(k(o*6.1+n*2,4.2)-.5)*.12,l=.16+.2*k(o*3.1+5+n*4,1.7+n),u=m.smoothstep(o,0,.22)*m.smoothstep(1-o,0,.22),d=(s-c)/l,f=.72+.28*k(o*11+n*3,s*26+n),p=m.smoothstep(s,0,.1)*m.smoothstep(1-s,0,.1),h=m.smoothstep(k(o*5.3+n*7,2.1+n)+(k(o*13+n,s*3+1.3)-.5)*.3,.38,.66),g=Math.exp(-d*d*2.4)*u*f*p*h,_=((n*t+i)*e+a)*4;r[_]=Math.round(m.clamp(.3+.7*m.smoothstep(d,-1.4,1.1),0,1)*255),r[_+1]=0,r[_+2]=0,r[_+3]=Math.round(m.clamp(g,0,1)*255)}let i=new n(r,e,t*2,f);return i.generateMipmaps=!0,i.minFilter=b,i.magFilter=v,i.needsUpdate=!0,i}var Se=`
  attribute vec3 aCentre;
  attribute vec4 aData; // width, height, light, opacity
  attribute float aVariant;
  uniform vec3 uCrown;
  uniform float uStorm;
  varying vec2 vUv;
  varying float vLight;
  varying float vFade;
  varying float vStorm;
  varying float vFogDepth;
  void main() {
    vec3 c = ( modelMatrix * vec4( aCentre, 1.0 ) ).xyz;
    vec3 toCam = cameraPosition - c;
    float dist = length( toCam );
    vec3 flat_ = vec3( toCam.x, 0.0, toCam.z );
    float fl = length( flat_ );
    vec3 viewDir = fl > 1e-3 ? flat_ / fl : vec3( 0.0, 0.0, 1.0 );
    vec3 right = normalize( cross( vec3( 0.0, 1.0, 0.0 ), viewDir ) );
    vec3 w = c + right * position.x * aData.x + vec3( 0.0, 1.0, 0.0 ) * position.y * aData.y;
    vUv = vec2( uv.x, ( uv.y + aVariant ) * 0.5 );
    vLight = aData.z;
    // never near the eye, and gone when looked down on (seen from above, mist lying low is only the sea)
    float down = clamp( -toCam.y / max( dist, 1e-3 ), -1.0, 1.0 );
    vFade = aData.w * smoothstep( 120.0, 330.0, dist ) * ( 1.0 - smoothstep( 0.62, 0.88, abs( down ) ) );
    vStorm = uStorm * ( 1.0 - smoothstep( uCrown.z * 0.25, uCrown.z, distance( c.xz, uCrown.xy ) ) );
    vec4 mv = viewMatrix * vec4( w, 1.0 );
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`,Ce=`
  uniform sampler2D uTex;
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  ${L}
  varying vec2 vUv;
  varying float vLight;
  varying float vFade;
  varying float vStorm;
  varying float vFogDepth;
  void main() {
    vec4 t = texture2D( uTex, vUv );
    float a = t.a * vFade;
    if ( a < 0.004 ) discard;
    // pale and cool, its top catching the light a little: mist, never a white sheet
    vec3 col = cloudRamp( 0.3 + t.r * 0.36 + vLight * 0.12, vStorm );
    gl_FragColor = vec4( col, a );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float fogK = smoothstep( fogNear, fogFar, vFogDepth );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogK * 0.85 );
    gl_FragColor.a *= 1.0 - smoothstep( fogFar * 0.95, fogFar * 1.1, vFogDepth );
  }
`;function we(e,t){let n=[],r=A(31337),i=R(e,0,1880),a=t?.5:1,o=(e,t,i,o,s,c,l)=>{r()>a||n.push({x:e,y:t,z:i,w:o,h:s,light:c,opacity:l,variant:r()<.5?0:1})};for(let e=760;e>-1380;e-=64){let t=i(e);for(let n of[-1,1])r()<.3&&o(t+n*(760+r()*900),2+r()*90,e+r()*60,320+r()*420,34+r()*34,r(),.3+r()*.25)}for(let e=0;e<26;e++){let e=r()*Math.PI*2,t=1300+r()*1300;o(C.x+Math.cos(e)*t,4+r()*80,C.z+600+Math.sin(e)*t,500+r()*600,34+r()*34,.5+r()*.5,.5+r()*.3)}return n}function Te(n,o){let f=new c;f.name=`Act3CloudSea`;let v={uDeep:{value:new p},uValley:{value:new p},uMid:{value:new p},uLit:{value:new p},uStormDeep:{value:new p},uStormValley:{value:new p},uStormMid:{value:new p},uStormLit:{value:new p}},b={value:1},x={value:new _(C.x,C.z,760)},E={value:new _(-.74,.58,.34).normalize()},ne=le(o?128:256),D=new y;{let e=[0,120,320,700,1400,2400,3350],t=[0,0,0],n=[0],r=[];for(let r=1;r<=e.length;r++){let i=e[Math.min(r,e.length-1)];for(let a=0;a<48;a++){let o=a/48*Math.PI*2;t.push(Math.cos(o)*i,0,Math.sin(o)*i),n.push(+(r===e.length))}}for(let e=0;e<48;e++)r.push(0,1+(e+1)%48,1+e);for(let t=1;t<e.length;t++){let e=1+(t-1)*48,n=1+t*48;for(let t=0;t<48;t++){let i=(t+1)%48;r.push(e+t,e+i,n+t,e+i,n+i,n+t)}}D.setAttribute(`position`,new s(t,3)),D.setAttribute(`aSkirt`,new s(n,1)),D.setIndex(r),D.boundingSphere=new u(new _,4150)}let O=new l({fog:!0,side:2,uniforms:h.merge([e.fog,{uTile:{value:null},uEyeY:{value:0},uRelief:{value:o?0:14},uAloft:{value:0},uSkim:{value:0}}]),defines:o?{SEA_LITE:``}:{},vertexShader:me,fragmentShader:ge});O.uniforms.uTile.value=ne,O.uniforms.uStorm=b,O.uniforms.uCrown=x,O.uniforms.uSunDir=E,Object.assign(O.uniforms,v);let k=new g(D,O);k.name=`Act3CloudSeaFloor`,k.position.y=-16-B,k.frustumCulled=!1,k.userData.noOutline=!0,k.userData.solid=!1,k.renderOrder=5,f.add(k);let A=se(o?128:256),j=new l({fog:!0,transparent:!0,depthWrite:!1,uniforms:h.merge([e.fog,{uTex:{value:null},uSeaY:{value:-16},uFloorY:{value:-16-B},uBaseFade:{value:0},uSmokeK:{value:0}}]),vertexShader:fe,fragmentShader:pe});j.uniforms.uTex.value=A,j.uniforms.uStorm=b,j.uniforms.uCrown=x,j.uniforms.uSunDir=E,Object.assign(j.uniforms,v),j.blending=5,j.blendEquation=100,j.blendSrc=204,j.blendDst=205,j.blendEquationAlpha=100,j.blendSrcAlpha=200,j.blendDstAlpha=205,j.userData.keepsAlpha=!0;let M=ce(o?128:256),N=new l({fog:!0,transparent:!0,depthWrite:!1,uniforms:h.merge([e.fog,{uTex:{value:null},uSeaY:{value:-16},uFloorY:{value:-16-B},uBaseFade:{value:0},uSmokeK:{value:1}}]),vertexShader:fe,fragmentShader:pe});N.uniforms.uTex.value=M,N.uniforms.uStorm=b,N.uniforms.uCrown=x,N.uniforms.uSunDir=E,Object.assign(N.uniforms,v),N.blending=j.blending,N.blendEquation=j.blendEquation,N.blendSrc=j.blendSrc,N.blendDst=j.blendDst,N.blendEquationAlpha=j.blendEquationAlpha,N.blendSrcAlpha=j.blendSrcAlpha,N.blendDstAlpha=j.blendDstAlpha,N.userData.keepsAlpha=!0;let P=new i(1,1),F=new Map;for(let e of ve(n,o)){let t=Math.abs(e.x)>1250,n=Math.hypot(e.x-C.x,e.z-C.z)<800,r=t?`far${e.x<0?0:1}`:n?`crown`:e.z<-1440?`below`:`z${Math.floor(e.z/(o?840:420))}${e.x<0?`w`:`e`}`,i=`${e.smoke?`smoke`:`heap`}:${r}`,a=F.get(i);a||F.set(i,a=[]),a.push(e)}let I=[],de=0,L=(e,t,n=j)=>{let i=t.length,o=new _;for(let e of t)o.x+=e.x/i,o.y+=e.y/i,o.z+=e.z/i;let s=0,c=new Float32Array(i*3),l=new Float32Array(i*4);t.forEach((e,t)=>{c[t*3]=e.x-o.x,c[t*3+1]=e.y-o.y,c[t*3+2]=e.z-o.z,l[t*4]=e.size,l[t*4+1]=e.light,l[t*4+2]=e.variant,l[t*4+3]=e.opacity,s=Math.max(s,Math.hypot(e.x-o.x,e.y-o.y,e.z-o.z)+e.size)});let p=new d;p.index=P.index,p.setAttribute(`position`,P.getAttribute(`position`)),p.setAttribute(`uv`,P.getAttribute(`uv`));let m=c.slice(),h=l.slice();p.setAttribute(`aCentre`,new r(m,3).setUsage(a)),p.setAttribute(`aData`,new r(h,4).setUsage(a)),p.instanceCount=i,p.boundingSphere=new u(new _,s);let v=new g(p,n);v.name=`Act3CloudSea:${e}`,v.position.copy(o),v.userData.noOutline=!0,v.userData.solid=!1,f.add(v);let y=new Uint16Array(i);for(let e=0;e<i;e++)y[e]=e;return{mesh:v,geo:p,centres:m,data:h,srcCentres:c,srcData:l,order:y,depth:new Float32Array(i),count:i,lastSort:-1}};for(let[e,t]of[...F.entries()].sort((e,t)=>e[0]<t[0]?-1:1))de+=t.length,I.push(L(e,t,e.startsWith(`smoke`)?N:j));f.userData.cards=de,f.userData.runs=I.length;let he=[];for(let e=0;e<=n.totalLength;e+=40)he.push(n.localToWorld(e,0,0));let R=null,z=null,V=null,Te=new l({transparent:!0,depthWrite:!1,fog:!0,uniforms:h.merge([e.fog,{uTone:{value:new p}}]),vertexShader:`
      attribute vec3 aSpot; // x, z, radius
      varying vec2 vP;
      varying float vFogDepth;
      varying float vNear;
      void main() {
        vec2 away = aSpot.xy - cameraPosition.xz;
        float d = length( away );
        vec2 along = away / max( d, 1.0 );
        vec2 across = vec2( -along.y, along.x );
        float r = aSpot.z;
        // across the view its own width; toward the eye, long
        vec2 xz = aSpot.xy + across * position.x * r * 1.5 - along * ( position.y * 0.5 + 0.42 ) * r * 5.0;
        vP = position.xy;
        vec4 mv = viewMatrix * vec4( xz.x, ${(-16-B+.6).toFixed(2)}, xz.y, 1.0 );
        vFogDepth = -mv.z;
        vNear = smoothstep( 20.0, 70.0, d ) * ( 1.0 - smoothstep( 1100.0, 1900.0, d ) );
        gl_Position = projectionMatrix * mv;
      }`,fragmentShader:`
      uniform vec3 uTone;
      uniform vec3 fogColor;
      uniform float fogNear;
      uniform float fogFar;
      varying vec2 vP;
      varying float vFogDepth;
      varying float vNear;
      void main() {
        float ax = 1.0 - smoothstep( 0.35, 1.0, abs( vP.x ) );
        float ay = ( 1.0 - smoothstep( -0.2, 1.0, vP.y ) ) * smoothstep( -1.0, -0.8, vP.y );
        float a = ax * ay * 0.34 * vNear;
        if ( a < 0.004 ) discard;
        gl_FragColor = vec4( uTone, a );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.a *= 1.0 - smoothstep( fogNear, fogFar, vFogDepth );
      }`}),Ee=()=>{V&&=(V.geometry.dispose(),V.removeFromParent(),null);let e=T.filter(e=>e.radius>3).slice(0,o?260:700);if(!e.length)return;let t=new d,n=new i(2,2);t.index=n.index,t.setAttribute(`position`,n.getAttribute(`position`));let a=new Float32Array(e.length*3);e.forEach((e,t)=>a.set([e.x,e.z,Math.min(e.radius,34)],t*3)),t.setAttribute(`aSpot`,new r(a,3)),t.instanceCount=e.length,V=new g(t,Te),V.name=`Act3SeaReflections`,V.frustumCulled=!1,V.renderOrder=6,V.userData.noOutline=!0,V.userData.solid=!1,f.add(V)},De=()=>{te=!1,Ee(),R&&=(I.splice(I.indexOf(R),1),R.geo.dispose(),R.mesh.removeFromParent(),null);let e=ye(o,he).slice(0,6e4),t=e.filter(e=>!e.smoke),n=e.filter(e=>e.smoke);z&&=(I.splice(I.indexOf(z),1),z.geo.dispose(),z.mesh.removeFromParent(),null),n.length&&(z=L(`collars:smoke`,n,N),I.push(z)),t.length&&(R=L(`collars`,t),I.push(R),f.userData.collarCards=e.length)};De();{let e=[];for(let t=ee-70;t<=S+70;t+=24)e.push(n.localToWorld(t,0,-24));oe(`sea:gorge`),ae(`sea:gorge`,[{points:e,width:78}])}let H=new Map,Oe=()=>{ie=!1;for(let e of H.values())I.splice(I.indexOf(e),1),e.geo.dispose(),e.mesh.removeFromParent();H.clear();let e=0;for(let[t,n]of re){let r=be(n,o).slice(0,6e4),i=r.filter(e=>!e.smoke),a=r.filter(e=>e.smoke);if(i.length){let e=L(`mist:${t}`,i);H.set(t,e),I.push(e)}if(a.length){let e=L(`mist:${t}:smoke`,a,N);H.set(`${t}:smoke`,e),I.push(e)}e+=r.length}f.userData.mistCards=e,f.userData.mistRuns=H.size};Oe();let ke=xe(o?128:256,o?32:64),Ae=we(n,o),U=new l({fog:!0,transparent:!0,depthWrite:!1,uniforms:h.merge([e.fog,{uTex:{value:null}}]),vertexShader:Se,fragmentShader:Ce});U.uniforms.uTex.value=ke,U.uniforms.uStorm=b,U.uniforms.uCrown=x,Object.assign(U.uniforms,v),U.blending=5,U.blendEquation=100,U.blendSrc=204,U.blendDst=205,U.blendEquationAlpha=100,U.blendSrcAlpha=200,U.blendDstAlpha=205,U.userData.keepsAlpha=!0;let W=Ae.length,G=new _;for(let e of Ae)G.x+=e.x/W,G.y+=e.y/W,G.z+=e.z/W;let K=new Float32Array(W*8),je=0;Ae.forEach((e,t)=>{K.set([e.x-G.x,e.y-G.y,e.z-G.z,e.w,e.h,e.light,e.opacity,e.variant],t*8),je=Math.max(je,Math.hypot(e.x-G.x,e.y-G.y,e.z-G.z)+e.w)});let q=new d;q.index=P.index,q.setAttribute(`position`,P.getAttribute(`position`)),q.setAttribute(`uv`,P.getAttribute(`uv`));let Me=new Float32Array(W*3),J=new Float32Array(W*4),Ne=new Float32Array(W);q.setAttribute(`aCentre`,new r(Me,3).setUsage(a)),q.setAttribute(`aData`,new r(J,4).setUsage(a)),q.setAttribute(`aVariant`,new r(Ne,1).setUsage(a)),q.instanceCount=W,q.boundingSphere=new u(new _,je);let Y=new g(q,U);Y.name=`Act3MistBands`,Y.position.copy(G),Y.userData.noOutline=!0,Y.userData.solid=!1,Y.visible=W>0,f.add(Y),f.userData.bands=W;let Pe=new Uint16Array(W).map((e,t)=>t),Fe=new Float32Array(W),Ie=-99,Le=t.inkCoverage;t.inkCoverage=!0;let Re=t.cinema,X=new _,Z=new _,ze=new _(1e9,0,0),Be=new _,Q=0,Ve=e=>{let{srcCentres:t,depth:n,order:r,mesh:i}=e,a=i.position.x-X.x,o=i.position.y-X.y,s=i.position.z-X.z;for(let r=0;r<e.count;r++)n[r]=(t[r*3]+a)*Z.x+(t[r*3+1]+o)*Z.y+(t[r*3+2]+s)*Z.z;r.sort((e,t)=>n[t]-n[e]);for(let n=0;n<e.count;n++){let i=r[n];e.centres[n*3]=t[i*3],e.centres[n*3+1]=t[i*3+1],e.centres[n*3+2]=t[i*3+2],e.data[n*4]=e.srcData[i*4],e.data[n*4+1]=e.srcData[i*4+1],e.data[n*4+2]=e.srcData[i*4+2],e.data[n*4+3]=e.srcData[i*4+3]}e.geo.getAttribute(`aCentre`).needsUpdate=!0,e.geo.getAttribute(`aData`).needsUpdate=!0,e.lastSort=Q},He=e=>{e.traverse(e=>{let t=e.material;if(t)for(let e of Array.isArray(t)?t:[t]){if(!e.transparent||e.userData.keepsAlpha||e.premultipliedAlpha||e.blending!==1&&e.blending!==2)continue;let t=e.blending===2;e.blending=5,e.blendEquation=100,e.blendSrc=204,e.blendDst=t?201:205,e.blendEquationAlpha=100,e.blendSrcAlpha=200,e.blendDstAlpha=201,e.userData.keepsAlpha=!0}})},$={storm:1,dusk:0,night:0},Ue=new p,We=new p,Ge=_e.day.map(e=>new p(e)),Ke=_e.storm.map(e=>new p(e)),qe=_e.dusk.map(e=>new p(e)),Je=_e.night.map(e=>new p(e)),Ye=[v.uDeep,v.uValley,v.uMid,v.uLit],Xe=[v.uStormDeep,v.uStormValley,v.uStormMid,v.uStormLit],Ze=(e,t,n)=>{let r=Math.max(e.r,e.g,e.b,.001);return n.setRGB(1+(e.r/r-1)*t,1+(e.g/r-1)*t,1+(e.b/r-1)*t)},Qe=()=>{let e=t.sunLight;e&&(E.value.subVectors(e.position,e.target.position),E.value.lengthSq()>1e-6&&E.value.normalize());for(let e=0;e<4;e++){Ue.copy(Ge[e]).lerp(qe[e],$.dusk).lerp(Je[e],$.night);let n=t.sunLight,r=t.hemiLight;n&&r&&Ue.multiply(e===3?Ze(n.color,.45,We):Ze(r.color,e===2?.12:.24,We)),Ye[e].value.copy(Ue),Ue.copy(Ke[e]).lerp(qe[e],$.dusk*.8).lerp(Je[e],$.night),Xe[e].value.copy(Ue)}w.live?(x.value.set(w.x,w.z,w.radius),b.value=w.level):(x.value.set(C.x,C.z,760),b.value=$.storm)};Qe(),Te.uniforms.uTone.value.copy(Ye[0].value).multiplyScalar(.8);let $e={group:f,ready:Promise.resolve(),update(){let e=t.camera;if(e&&(Q++,Q%30==1&&t.scene&&He(t.scene),te&&(De(),ze.set(1e9,0,0)),ie&&(Oe(),ze.set(1e9,0,0)),Qe(),e.getWorldPosition(X),e.getWorldDirection(Z),k.position.x=X.x,k.position.z=X.z,O.uniforms.uEyeY.value=X.y,O.uniforms.uAloft.value=m.smoothstep(X.y- -16,150,420),O.uniforms.uSkim.value=1-m.smoothstep(X.y- -16,70,300),X.distanceToSquared(ze)>4||Z.dot(Be)<.9995)){if(ze.copy(X),Be.copy(Z),W>0&&Q-Ie>=6){Ie=Q;let e=Y.position.x-X.x,t=Y.position.y-X.y,n=Y.position.z-X.z;for(let r=0;r<W;r++)Fe[r]=(K[r*8]+e)*Z.x+(K[r*8+1]+t)*Z.y+(K[r*8+2]+n)*Z.z;Pe.sort((e,t)=>Fe[t]-Fe[e]);for(let e=0;e<W;e++){let t=Pe[e]*8;Me[e*3]=K[t],Me[e*3+1]=K[t+1],Me[e*3+2]=K[t+2],J[e*4]=K[t+3],J[e*4+1]=K[t+4],J[e*4+2]=K[t+5],J[e*4+3]=K[t+6],Ne[e]=K[t+7]}q.getAttribute(`aCentre`).needsUpdate=!0,q.getAttribute(`aData`).needsUpdate=!0,q.getAttribute(`aVariant`).needsUpdate=!0}for(let e of I){let t=e.mesh.position.distanceTo(X),n=t<700?1:t<1500?4:12;Q-e.lastSort>=n&&Ve(e)}}},setMood(e,t,n){$.storm=m.clamp(e,0,1),$.dusk=m.clamp(t,0,1),$.night=m.clamp(n,0,1)},dispose(){t.inkCoverage=Le,t.cinema=Re,V?.geometry.dispose(),Te.dispose();for(let e of I)e.geo.dispose();P.dispose(),D.dispose(),O.dispose(),j.dispose(),N.dispose(),ue(M),R&&R.geo.dispose(),z&&z.geo.dispose(),q.dispose(),U.dispose(),ke.dispose(),oe(`sea:gorge`),ue(A),ue(ne),f.removeFromParent()}};return f.userData.api=$e,f.userData.collarSpots=T,$e}export{he as HEAP_GLSL,se as acquireCloudAtlas,le as acquireFloorTile,ce as acquireSmokeAtlas,P as acquireStormAtlas,w as act3StormShade,E as addAct3CloudCollars,ae as addAct3MistRivers,ne as clearAct3CloudCollars,oe as clearAct3MistRivers,Te as createCloudSea,A as mulberry,ue as releaseCloudTexture};