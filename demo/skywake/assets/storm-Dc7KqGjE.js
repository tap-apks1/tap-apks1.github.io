import{I as e,j as t}from"./core-BnValYRQ.js";import{J as n,Lt as r,M as i,U as a,Un as o,Xn as s,Y as c,_ as l,_t as u,ar as d,bt as f,gr as p,h as m,hr as h,l as g,mr as _,u as v}from"./three.core-C_RNi_yL.js";import{g as y,k as ee}from"./index-CjgEwQlO.js";import{acquireFloorTile as te,acquireStormAtlas as ne,act3StormShade as b,mulberry as re,releaseCloudTexture as ie}from"./cloudSea-CbVAZpL5.js";var x=y.x,S=y.z,C=480,w=415,ae=250,oe=1180,T=-.688,E=.726,D=3,se=.22,ce=`
  attribute vec3 aCentre;
  attribute vec4 aData; // size, light, variant, the calm at which it parts (above 1.2 it stays)
  attribute vec4 aSeed; // flicker phase; the reach at which it has grown (below 0: always there); how far it faces the sun; 1 = a crown
  uniform float uCalm;
  uniform float uReach;
  uniform float uTime;
  uniform float uWall;
  uniform vec4 uFlash[ ${D} ];
  varying vec2 vUv;
  varying float vLight;
  varying float vFade;
  varying float vRed;
  varying float vGold;
  varying float vFlash;
  varying float vBlur;
  varying float vFogDepth;
  varying float vRim;
  varying vec2 vErode;
  void main() {
    vec3 c = ( modelMatrix * vec4( aCentre, 1.0 ) ).xyz;
    // (where the torn-noise erosion samples, per card; and whether it is a heap, which is eroded, or smoke)
    vErode = vec2( aSeed.x, step( aData.z, 2.5 ) );
    vec3 toCam = cameraPosition - c;
    float dist = length( toCam );
    vec3 viewDir = toCam / max( dist, 1e-3 );
    // seen from the side on the way in and from underneath at the mountain: each card faces the eye
    // squarely, its painted top kept as near the sky as the view allows
    vec3 up = vec3( 0.0, 1.0, 0.0 ) - viewDir * viewDir.y;
    float ul = length( up );
    vec3 camUp = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );
    up = normalize( mix( camUp, up / max( ul, 1e-3 ), smoothstep( 0.05, 0.3, ul ) ) );
    vec3 right = normalize( cross( up, viewDir ) );
    up = cross( viewDir, right );
    // the shelf grows outward: a card swells out of nothing as the reach passes its ring
    float gate = aSeed.y;
    float grown = gate < 0.0 ? 1.0 : smoothstep( gate - 0.03, gate + 0.11, uReach );
    float size = aData.x * ( 0.55 + 0.45 * grown );
    vec3 w = c + ( right * position.x + up * position.y * 0.72 ) * size;
    float variant = aData.z;
    vUv = ( uv + vec2( mod( variant, 2.0 ), floor( variant * 0.5 ) ) ) * 0.5;
    // it parts when the calm reaches its own gate, and melts as the eye nears it
    // (round five, critic: it opens as one beat over the whole calm, each card thinning over a long stretch of it)
    float parted = 1.0 - smoothstep( aData.w, aData.w + 0.36, uCalm * 1.05 );
    // (the eye's wall is climbed past 80 m off: it holds together nearer the eye than the rest)
    float wallK = step( 1.5, aSeed.w );
    vFade = parted * grown * mix( smoothstep( 0.35, 1.1, dist / size ), smoothstep( 0.16, 0.5, dist / size ), wallK ) * mix( 1.0, uWall, wallK );
    // a card that fills the frame is painted soft (its billows' creases never read as cracks close to)
    float across = size / max( dist, 1.0 ) * projectionMatrix[ 1 ][ 1 ] * 360.0;
    vBlur = clamp( log2( max( across, 1.0 ) / 256.0 ) + 1.3, 0.5, 2.4 );
    // the newest cloud is the leading edge: thin enough to take the sun, where it faces it
    float edge = gate < 0.0 ? 0.0 : 1.0 - smoothstep( 0.02, 0.34, uReach - gate );
    // (aSeed.w above 1.5 marks the eye's wall: 2 + how far it is a crown)
    float wall = wallK;
    float crownK = aSeed.w - 2.0 * wall;
    vGold = clamp( aSeed.z * 0.3 * crownK + edge * ( 0.3 + 0.7 * aSeed.z ), 0.0, 1.0 ) * ( 1.0 - uCalm * 0.6 );
    vLight = aData.y + edge * ( 0.26 + 0.42 * aSeed.z ) + uCalm * 0.22 * ( 1.0 - 0.75 * wall );
    // the eye's wall: lit from above by the sky in its mouth, and gold on the side the sun reaches once it is calm
    float calmK = smoothstep( 0.2, 0.9, uCalm );
    vGold = max( vGold, wall * calmK * ( 0.4 + 0.6 * aSeed.z ) );
    // (round five, critic: as it opens the wall keeps its dark body; the light comes as gold on its sunward edges)
    vLight += wall * ( calmK * ( 0.02 + 0.08 * aSeed.z ) + ( 1.0 - calmK ) * 0.05 * crownK );
    // (the walls that stay keep their gold rims after the storm has gone: the eye stands round the fly-off)
    vRim = smoothstep( 0.04, 0.32, uCalm ) * mix( 1.0 - smoothstep( 0.92, 1.0, uCalm ), 0.75, step( 1.9, aData.w ) ) * ( 0.25 + 0.75 * clamp( aSeed.z, 0.0, 1.0 ) );
    // (and it keeps its billows' edges: it is never so near that they read as cracks)
    vBlur = mix( vBlur, min( vBlur, 1.1 ), wall );
    // lightning inside: a slow swell that wanders from one part of the storm to another
    float beat = sin( uTime * 0.7 + aSeed.x * 6.283 ) * sin( uTime * 0.23 + aSeed.x * 17.0 + c.x * 0.004 );
    vRed = smoothstep( 0.62, 0.97, beat ) * ( 1.0 - uCalm ) * ( 1.0 - 0.6 * crownK ) * ( 1.0 - 0.8 * edge ) * ( 1.0 + 0.6 * wall );
    // and a bolt's flash, strongest in the cloud round where it left
    float fl = 0.0;
    for ( int i = 0; i < ${D}; i++ ) {
      vec3 d = c - uFlash[ i ].xyz;
      fl += uFlash[ i ].w * ( 0.12 + exp( -dot( d, d ) / 96000.0 ) );
    }
    vFlash = fl;
    vec4 mv = viewMatrix * vec4( w, 1.0 );
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`,le=`
  uniform sampler2D uTex;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uLit;
  uniform vec3 uCrown;
  uniform vec3 uGold;
  uniform vec3 uRed;
  uniform vec3 uFlashCol;
  uniform float uHaze;
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  varying vec2 vUv;
  varying float vLight;
  varying float vFade;
  varying float vRed;
  varying float vGold;
  varying float vFlash;
  varying float vBlur;
  varying float vFogDepth;
  varying float vRim;
  varying vec2 vErode;
  void main() {
    vec4 t = texture2D( uTex, vUv, vBlur );
    float a = t.a * vFade;
    // (critic 5: a heap's silhouette is torn by the smoke cell's noise, so no pad shape repeats)
    vec2 cuv = fract( vUv * 2.0 );
    vec2 euv = ( cuv * 0.62 + 0.19 + ( vErode.x - 0.5 ) * vec2( 0.12, 0.08 ) ) * 0.5 + 0.5;
    float tear = smoothstep( 0.04, 0.42, texture2D( uTex, euv, 1.0 ).a );
    a *= mix( 1.0, tear, 0.7 * vErode.y );
    if ( a < 0.004 ) discard;
    // bellies, bodies, lilac shoulders and pale crowns: the card's place in the cloud plus each billow's own top light
    float s = t.r * ( 0.34 + 0.16 * vGold ) + vLight * 0.74 - 0.08 - t.g * 0.03;
    vec3 col = mix( uDeep, uMid, smoothstep( 0.08, 0.42, s ) );
    col = mix( col, uLit, smoothstep( 0.42, 0.7, s ) );
    // the sun on whatever faces it: the crowns go from pale lilac to cream gold, most on the leading edge
    // (only the light end of the ramp takes it, so the shade stays slate and lilac, never brown)
    col = mix( col, mix( uCrown, uGold, vGold ), smoothstep( 0.62, 0.94, s ) );
    // the red is deepest in the bellies and creases, where the light is inside the cloud
    col += uRed * vRed * pow( 1.0 - t.r, 1.5 ) * 0.34;
    col += uFlashCol * vFlash * ( 0.3 + 0.7 * ( 1.0 - t.r ) );
    // the sun breaking through: each billow's edge lit gold, strongest on the faces toward it
    col = mix( col, uGold * 1.2, pow( 1.0 - t.b, 1.6 ) * vRim * 0.85 );
    gl_FragColor = vec4( col, a );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // the same aerial perspective as the mountain it sits on (so far off it never looks nearer than the rock)
    float fogK = smoothstep( fogNear, fogFar, vFogDepth ) * uHaze;
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogK );
  }
`,ue=`
  varying vec3 vWorld;
  varying float vFogDepth;
  void main() {
    vec4 w = modelMatrix * vec4( position, 1.0 );
    vWorld = w.xyz;
    vec4 mv = viewMatrix * w;
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`,de=`
  uniform sampler2D uTile;
  uniform vec2 uAxis;
  uniform float uReach;
  uniform float uCalm;
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uLit;
  uniform vec3 uGold;
  uniform vec3 uRed;
  uniform vec3 uFlashCol;
  uniform vec4 uFlash[ ${D} ];
  uniform float uHaze;
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  varying vec3 vWorld;
  varying float vFogDepth;
  void main() {
    vec2 p = vWorld.xz;
    vec3 toEye = cameraPosition - vWorld;
    float dist = length( toEye );
    // the bellies hang toward the eye (one parallax step), and the whole sheet drifts very slowly
    vec2 drift = vec2( uTime * 0.0012, -uTime * 0.0007 );
    vec2 lean = toEye.xz / max( abs( toEye.y ), dist * 0.25 );
    float h0 = texture2D( uTile, p / 1250.0 + drift ).r;
    p += lean * ( h0 - 0.5 ) * 34.0;
    // (round five, critic: never a dome of identical tufts. The sheet is warped at a large scale, so its lumps differ
    // in size and form, and the small billows are sampled soft, so no cell shows a hard facet)
    p += ( texture2D( uTile, p / 2700.0 + vec2( 0.21, 0.63 ), 3.0 ).rg - 0.5 ) * 300.0;
    vec2 big = texture2D( uTile, p / 1250.0 + drift ).rg;
    vec2 q = vec2( p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8 );
    vec2 small = texture2D( uTile, q / ( 300.0 + 260.0 * h0 ) - drift * 2.3, 1.6 ).rg;
    float mid = texture2D( uTile, p / 720.0 + vec2( 0.43, 0.77 ) + drift * 0.6, 1.0 ).r;
    float wide = texture2D( uTile, vWorld.xz / 3100.0 + vec2( 0.37, 0.11 ) ).r;
    // (round five, critic 4: no tiled stamp. Large dark masses from two warped, rotated scales, so no two regions of
    // the sheet repeat; the small billows only a faint soft texture on them)
    vec2 r1 = vec2( p.x * 0.6 - p.y * 0.8, p.x * 0.8 + p.y * 0.6 );
    float massA = texture2D( uTile, p / 2300.0 + vec2( 0.17, 0.59 ), 1.5 ).r;
    float massB = texture2D( uTile, r1 / 1550.0 + vec2( 0.71, 0.33 ) + drift * 0.4, 1.0 ).r;
    float mass = smoothstep( 0.18, 0.82, massA * 0.55 + massB * 0.45 );
    float h = mass * 0.72 + big.x * 0.12 + small.x * 0.1 + mid * 0.06;
    float r = distance( vWorld.xz, uAxis );
    // the shelf's edge: ragged, in great lobes with smaller scallops on them
    float edgeR = mix( ${ae.toFixed(1)}, ${oe.toFixed(1)}, uReach ) * ( 0.9 + 0.16 * wide );
    float rr = r + ( small.x - 0.5 ) * 40.0;
    float a = 1.0 - smoothstep( edgeR - 60.0, edgeR + 10.0, rr );
    // tears in it, wider toward the edge, where the sky (and the Ring) show through
    float tear = smoothstep( 0.5 - uCalm * 0.25, 0.74, big.x * 0.55 + small.x * 0.6 ) * smoothstep( ${(ae*.7).toFixed(1)}, edgeR, r );
    // (round six: one whole cloud until it is freed; the tears come only as it parts)
    a *= 1.0 - tear * ( 0.08 + 0.92 * uCalm );
    // the eye: a round opening over the mountain from the start (the shaft the route climbs), which widens
    // outward as the storm calms until the rest has thinned away
    // (round six: no standing eye: the hole opens from the middle as it is freed)
    float eyeR = -200.0 + pow( uCalm, 1.1 ) * 700.0;
    float eyeRag = mix( 110.0, 300.0, uCalm );
    float eyeEdge = r + ( big.x - 0.5 ) * eyeRag;
    // (from the way in the base is seen from below and far off: its opening shows only once Mo is near or it calms,
    // or it reads as a pale disc in the anvil's dark underside)
    float eyeShows = max( smoothstep( 0.45, 0.85, uReach ), smoothstep( 0.0, 0.05, uCalm ) );
    a *= mix( 1.0, smoothstep( eyeR + mix( 30.0, -20.0, uCalm ), eyeR + mix( 150.0, 200.0, uCalm ), eyeEdge ), eyeShows );
    // (round five, critic: it does not fade to milk; the hole opens it, and only the last of it thins away)
    a *= 1.0 - smoothstep( 0.8, 1.0, uCalm );
    if ( a < 0.004 ) discard;
    // slate bellies with lilac undersides; the creases between them are the darkest
    // (round five, critic: depth and light under it, not a flat mat: deep troughs, lit bellies, broad swathes of light
    // and dark across the whole sheet)
    // dark bellies with lit edges round each lump, and broad swathes of light and dark across the sheet
    // dark bellies in the heart of each mass, lit rims round it, deep troughs between
    float edgeLit = smoothstep( 0.3, 0.46, h ) * ( 1.0 - smoothstep( 0.5, 0.7, h ) );
    float s = 0.02 + smoothstep( 0.55, 0.95, h ) * 0.12 + edgeLit * 0.42 + ( big.y * 0.5 + small.y * 0.5 ) * 0.05 + ( wide - 0.42 ) * 0.45;
    // where the sheet thins toward its edge the light comes through
    float thin = 1.0 - smoothstep( 0.0, 260.0, edgeR - rr );
    s += thin * 0.4;
    // and round the eye's mouth, where the sky looks in
    s += ( 1.0 - smoothstep( 0.0, 170.0, eyeEdge - eyeR ) ) * 0.26;
    vec3 col = mix( uDeep, uMid, smoothstep( 0.06, 0.4, s ) );
    col = mix( col, uLit, smoothstep( 0.4, 0.82, s ) );
    col = mix( col, uGold, thin * thin * 0.55 * ( 1.0 - uCalm ) );
    // the hole tearing open: its ragged edge lit gold by the sun pouring in, and the underside round it warmed
    float tearRim = ( 1.0 - smoothstep( 0.0, 280.0, eyeEdge - eyeR ) ) * smoothstep( 0.02, 0.18, uCalm );
    col = mix( col, uGold * 1.15 + uLit * 0.15, tearRim * 0.85 );
    col += uGold * 0.1 * smoothstep( 0.1, 0.8, uCalm ) * ( 0.5 + 0.5 * edgeLit );
    // red walking along the underside: slow patches that swell and die
    float glowPatch = texture2D( uTile, vWorld.xz / 430.0 + vec2( uTime * 0.021, uTime * 0.013 ) ).r * texture2D( uTile, vWorld.xz / 1700.0 - vec2( uTime * 0.008, 0.0 ) ).r;
    float beat = 0.5 + 0.5 * sin( uTime * 1.3 + glowPatch * 9.0 );
    col += uRed * smoothstep( 0.6, 0.8, glowPatch ) * beat * ( 1.0 - h ) * 0.12 * ( 1.0 - uCalm );
    float fl = 0.0;
    for ( int i = 0; i < ${D}; i++ ) {
      vec3 d = vWorld - uFlash[ i ].xyz;
      fl += uFlash[ i ].w * ( 0.08 + exp( -dot( d, d ) / 70000.0 ) );
    }
    col += uFlashCol * fl * ( 0.35 + 0.65 * ( 1.0 - h ) );
    gl_FragColor = vec4( col, a * 0.97 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float fogK = smoothstep( fogNear, fogFar, vFogDepth ) * uHaze;
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogK );
  }
`,fe=`
  attribute vec4 aVeil; // x, z, width, the reach at which it falls (below 0: always)
  attribute vec4 aVeil2; // seed, top y, bottom y, kind (0 rain, 1 a sun shaft)
  uniform float uReach;
  uniform float uCalm;
  uniform vec2 uWind; // how far the rain is carried sideways per metre it falls
  uniform vec2 uSunLean; // how far a shaft runs sideways per metre it falls
  varying vec2 vUv;
  varying float vKind;
  varying float vA;
  varying float vSeed;
  varying float vFogDepth;
  void main() {
    float kind = aVeil2.w;
    float fall = ( 1.0 - position.y ) * ( aVeil2.y - aVeil2.z );
    // (round five: a shaft slants with the sun but only so far, and spreads toward its foot; at the sun's full lean its
    // foot landed a kilometre off and the sheet twisted to a sliver no one saw)
    vec2 lean = mix( uWind, clamp( uSunLean, vec2( -0.32 ), vec2( 0.32 ) ), kind ) * fall;
    vec3 base = vec3( aVeil.x + lean.x, mix( aVeil2.z, aVeil2.y, position.y ), aVeil.y + lean.y );
    base = ( modelMatrix * vec4( base, 1.0 ) ).xyz;
    vec3 toCam = cameraPosition - base;
    float d = length( toCam.xz );
    vec3 side = vec3( toCam.z, 0.0, -toCam.x ) / max( d, 1e-3 );
    vec3 w = base + side * position.x * aVeil.z * ( 1.0 + kind * ( 1.0 - position.y ) * 0.5 );
    vUv = vec2( position.x + 0.5, position.y );
    vKind = kind;
    vSeed = aVeil2.x;
    float gate = aVeil.w;
    float falls = gate < 0.0 ? 1.0 : smoothstep( gate, gate + 0.16, uReach );
    // rain stops as the storm calms; the shafts come with the eye. Either melts as the eye nears it
    // (the shafts pour in as soon as it starts to part, and go with the last of the cloud)
    float life = mix( falls * ( 1.0 - smoothstep( 0.08, 0.6, uCalm ) ), smoothstep( 0.03, 0.25, uCalm ) * ( 1.0 - smoothstep( 0.93, 1.0, uCalm ) ), kind );
    // (a shaft melts away well before the lens reaches it, so it is never a sheet across the frame)
    vA = life * smoothstep( mix( 160.0, 60.0, kind ), mix( 620.0, 260.0, kind ), d );
    vec4 mv = viewMatrix * vec4( w, 1.0 );
    vFogDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`,pe=`
  uniform float uTime;
  uniform vec3 uRainCol;
  uniform vec3 uShaftCol;
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  varying vec2 vUv;
  varying float vKind;
  varying float vA;
  varying float vSeed;
  varying float vFogDepth;
  float h1( float n ) { return fract( sin( n * 127.1 ) * 43758.5453 ); }
  float n1( float x ) { float i = floor( x ); float f = fract( x ); f = f * f * ( 3.0 - 2.0 * f ); return mix( h1( i ), h1( i + 1.0 ), f ); }
  void main() {
    float across = sin( vUv.x * 3.14159 );
    // rain: fine streaks combed straight down, in thicker and thinner sheets, heaviest under the cloud
    // (round five, critic: never a fence of full-height bars. Fine, sparse streaks broken into short falling dashes, in
    // soft sheets, so the veil reads as rain haze with the rock seen through it)
    float u = vUv.x * 120.0 + vSeed * 91.0;
    float streak = smoothstep( 0.55, 0.92, n1( u * 2.3 + n1( vUv.y * 3.0 - uTime * 0.9 + vSeed * 7.0 ) * 0.7 ) );
    float dash = smoothstep( 0.45, 0.85, n1( vUv.y * 46.0 + floor( u * 2.3 ) * 7.31 - uTime * 7.0 ) );
    float sheet = 0.45 + 0.55 * n1( vUv.x * 4.0 + vSeed * 13.0 ) * n1( vUv.y * 2.2 + vSeed * 5.0 + 3.0 );
    float haze = 0.12 * sheet;
    float rain = pow( across, 0.9 ) * ( streak * dash * 0.7 + haze ) * sheet * smoothstep( 0.0, 0.12, vUv.y ) * mix( 0.3, 1.0, vUv.y ) * ( 1.0 - smoothstep( 0.9, 1.0, vUv.y ) ) * 0.72;
    // a shaft: soft-edged, brightest where it leaves the eye
    // (soft streaks within a soft-edged band, never a plane: thin rays of light, faint near the foot)
    float rays = smoothstep( 0.35, 0.95, n1( vUv.x * 11.0 + vSeed * 31.0 ) ) * ( 0.6 + 0.4 * n1( vUv.x * 27.0 + vSeed * 7.0 ) );
    float shaft = pow( across, 3.0 ) * rays * mix( 0.1, 1.0, vUv.y * vUv.y ) * ( 1.0 - smoothstep( 0.86, 1.0, vUv.y ) ) * 0.42;
    float fogK = smoothstep( fogNear, fogFar, vFogDepth );
    float a = mix( rain, shaft, vKind ) * vA * ( 1.0 - 0.45 * fogK );
    if ( a < 0.003 ) discard;
    gl_FragColor = vec4( mix( uRainCol, uShaftCol, vKind ), 1.0 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // premultiplied (after the colour is in display space): the rain lies over what is behind it, the shafts add to it
    gl_FragColor = vec4( gl_FragColor.rgb * a, a * ( 1.0 - vKind ) );
  }
`,me=`
  attribute vec4 aDrop; // where in the box (0..1), and its rank (lighter rain shows the first ranks only)
  uniform vec3 uCam;
  uniform vec3 uFall; // how far the rain has fallen so far (m, wrapped)
  uniform vec3 uRel; // the rain's velocity as the eye meets it (m/s)
  uniform float uRain;
  varying float vA;
  varying float vAcross;
  const vec3 BOX = vec3( 96.0, 64.0, 96.0 );
  void main() {
    vec3 p = aDrop.xyz * BOX + uFall;
    vec3 rel = mod( p - uCam, BOX ) - 0.5 * BOX;
    vec3 c = uCam + rel;
    float speed = length( uRel );
    vec3 dir = uRel / max( speed, 1e-3 );
    float d = length( rel );
    float len = ( 1.8 + 2.4 * fract( aDrop.w * 7.31 ) ) * clamp( speed / 42.0, 0.7, 1.8 );
    vec3 side = normalize( cross( dir, cameraPosition - c ) );
    vec3 w = c + dir * position.y * len + side * position.x * max( 0.05, d * 0.0021 );
    vAcross = position.x * 2.0;
    vA = step( aDrop.w, uRain ) * smoothstep( 2.5, 8.0, d ) * ( 1.0 - smoothstep( 36.0, 47.0, d ) );
    gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
  }
`,he=`
  uniform vec3 uRainCol;
  varying float vA;
  varying float vAcross;
  void main() {
    float a = vA * ( 1.0 - abs( vAcross ) ) * 0.28;
    if ( a < 0.004 ) discard;
    gl_FragColor = vec4( uRainCol, a );
    #include <colorspace_fragment>
  }
`,ge=`
  attribute vec3 aDir;
  attribute vec3 aInfo; // side, half width (m), which bolt
  uniform vec3 uLife;
  varying float vAcross;
  varying float vLife;
  void main() {
    vec3 w = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
    vec3 toCam = cameraPosition - w;
    float d = length( toCam );
    vec3 side = normalize( cross( aDir, toCam ) );
    // never thinner than a few pixels, however far off it strikes
    float half_ = max( aInfo.y, d * 0.0058 * ( aInfo.y / 5.0 ) );
    w += side * aInfo.x * half_;
    vAcross = aInfo.x;
    vLife = aInfo.z < 0.5 ? uLife.x : aInfo.z < 1.5 ? uLife.y : uLife.z;
    gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
  }
`,_e=`
  uniform vec3 uCore;
  uniform vec3 uGlow;
  varying float vAcross;
  varying float vLife;
  void main() {
    if ( vLife < 0.004 ) discard;
    float x = abs( vAcross );
    float core = 1.0 - smoothstep( 0.0, 0.2, x );
    float glow = pow( 1.0 - x, 2.4 );
    float k = max( core * 1.3, glow * 0.75 );
    gl_FragColor = vec4( mix( uGlow, uCore, smoothstep( 0.0, 1.0, core ) ), 1.0 );
    #include <colorspace_fragment>
    gl_FragColor.rgb *= k * vLife;
  }
`;function O(e,t){let n=e-x,r=t-S,i=Math.hypot(n,r);return i<1?.5:.5+.5*(n/i*T+r/i*E)*Math.min(1,i/160)}function ve(e){let t=[],n=[],r=[],i=re(7733),a=e?.62:1,o=()=>Math.floor(i()*3)%3,s=(e,t)=>[x+Math.cos(t)*e,S+Math.sin(t)*e];{for(let e=0;e<Math.round(9*a);e++){let[e,t]=s(Math.sqrt(i())*140,i()*Math.PI*2);n.push({x:e,y:C+6+i()*10,z:t,size:250+i()*60,light:.1+i()*.08,variant:o(),part:.1+i()*.3,seed:i(),gate:-1,sun:O(e,t),crown:0})}for(let[e,n,r,c,l]of[[180,46,12,.22,.2],[130,104,9,.42,.5],[65,158,6,.66,1]]){let u=Math.round(r*a),d=i()*Math.PI*2;for(let r=0;r<u;r++){let[a,f]=s(e*(.35+.65*Math.sqrt(i())),d+(r+i()*.5)/u*Math.PI*2),p=O(a,f);t.push({x:a,y:C+n+(i()-.5)*22,z:f,size:230+i()*70,light:c+p*.2+i()*.08,variant:o(),part:.15+l*.3+i()*.2,seed:i(),gate:-1,sun:p,crown:l})}}let c=e?6:9;for(let e=0;e<c;e++){let[t,n]=s(70+i()*120,(e+.2+i()*.6)/c*Math.PI*2);r.push({x:t,z:n,width:110+i()*90,gate:-1,seed:i(),top:C+10,bottom:-30,kind:0})}let l=e?4:7;for(let e=0;e<l;e++){let[t,n]=s(30+i()*260,(e+i()*.7)/l*Math.PI*2);r.push({x:t,z:n,width:90+i()*140,gate:-1,seed:i(),top:C+150,bottom:-26,kind:1})}return{upper:t,lower:n,veils:r}}}function ye(e,t,r,a){let o=e.length,l=new h(x,C,S),u=new Float32Array(o*3),d=new Float32Array(o*4),p=new Float32Array(o*4);e.forEach((e,t)=>{u.set([e.x-l.x,e.y-l.y,e.z-l.z],t*3),d.set([e.size,e.light,e.variant,e.part],t*4),p.set([e.seed,e.gate,e.sun,e.crown],t*4)});let m=new c;m.index=r.index,m.setAttribute(`position`,r.getAttribute(`position`)),m.setAttribute(`uv`,r.getAttribute(`uv`));let g=u.slice(),_=d.slice(),v=p.slice();m.setAttribute(`aCentre`,new n(g,3).setUsage(i)),m.setAttribute(`aData`,new n(_,4).setUsage(i)),m.setAttribute(`aSeed`,new n(v,4).setUsage(i)),m.instanceCount=o,m.boundingSphere=new s(new h,1780);let y=new f(m,t);y.name=a,y.position.copy(l),y.userData.noOutline=!0,y.userData.solid=!1;let ee=new Uint16Array(o);for(let e=0;e<o;e++)ee[e]=e;let te=new Float32Array(o);return{mesh:y,geo:m,sort:(e,t)=>{let n=l.x-e.x,r=l.y-e.y,i=l.z-e.z;for(let e=0;e<o;e++)te[e]=(u[e*3]+n)*t.x+(u[e*3+1]+r)*t.y+(u[e*3+2]+i)*t.z;ee.sort((e,t)=>te[t]-te[e]);for(let e=0;e<o;e++){let t=ee[e];g[e*3]=u[t*3],g[e*3+1]=u[t*3+1],g[e*3+2]=u[t*3+2],_[e*4]=d[t*4],_[e*4+1]=d[t*4+1],_[e*4+2]=d[t*4+2],_[e*4+3]=d[t*4+3],v[e*4]=p[t*4],v[e*4+1]=p[t*4+1],v[e*4+2]=p[t*4+2],v[e*4+3]=p[t*4+3]}m.getAttribute(`aCentre`).needsUpdate=!0,m.getAttribute(`aData`).needsUpdate=!0,m.getAttribute(`aSeed`).needsUpdate=!0},count:o}}function be(e){e.blending=5,e.blendEquation=100,e.blendSrc=204,e.blendDst=205,e.blendEquationAlpha=100,e.blendSrcAlpha=200,e.blendDstAlpha=205,e.userData.keepsAlpha=!0}function xe(y){let T=new a;T.name=`Act3StormWall`;let E=ve(y),O=new r(1,1),xe=ne(y?128:256),Se=te(y?128:256),Ce=[new p,new p,new p],k={uCalm:{value:0},uReach:{value:0},uTime:{value:0},uWall:{value:0},uDeep:{value:new l},uMid:{value:new l},uLit:{value:new l},uCrown:{value:new l},uGold:{value:new l},uRed:{value:new l(16726588)},uFlashCol:{value:new l(1,.72,.66)},uFlash:{value:Ce},uHaze:{value:.85}},A=new o({fog:!0,transparent:!0,depthWrite:!1,uniforms:d.merge([e.fog,{uTex:{value:null}}]),vertexShader:ce,fragmentShader:le});A.uniforms.uTex.value=xe,Object.assign(A.uniforms,k),be(A);let j=ye(E.upper,A,O,`Act3StormCrowns`),M=ye(E.lower,A,O,`Act3StormBellies`);j.mesh.renderOrder=-4,M.mesh.renderOrder=-1,T.add(j.mesh,M.mesh);let we=new m(oe*1.3,40);we.rotateX(-Math.PI/2);let N=new o({fog:!0,transparent:!0,depthWrite:!1,side:2,uniforms:d.merge([e.fog,{uTile:{value:null},uAxis:{value:new _(x,S)}}]),vertexShader:ue,fragmentShader:de});N.uniforms.uTile.value=Se,Object.assign(N.uniforms,k),be(N);let P=new f(we,N);P.name=`Act3StormCeiling`,P.position.set(x,C+6,S),P.renderOrder=-3,P.userData.noOutline=!0,P.userData.solid=!1,T.add(P);let Te=new r(1,1,1,1);Te.translate(0,.5,0);let F=new c;F.index=Te.index,F.setAttribute(`position`,Te.getAttribute(`position`));let Ee=E.veils.length,De=new Float32Array(Ee*4),Oe=new Float32Array(Ee*4);E.veils.forEach((e,t)=>{De.set([e.x,e.z,e.width,e.gate],t*4),Oe.set([e.seed,e.top,e.bottom,e.kind],t*4)}),F.setAttribute(`aVeil`,new n(De,4)),F.setAttribute(`aVeil2`,new n(Oe,4)),F.instanceCount=Ee,F.boundingSphere=new s(new h(x,200,S),2080);let I=new o({fog:!0,transparent:!0,depthWrite:!1,side:2,uniforms:d.merge([e.fog,{uWind:{value:new _(.1,-.05)},uSunLean:{value:new _(.9,-.95)},uRainCol:{value:new l},uShaftCol:{value:new l}}]),vertexShader:fe,fragmentShader:pe});I.uniforms.uReach=k.uReach,I.uniforms.uCalm=k.uCalm,I.uniforms.uTime=k.uTime,I.blending=5,I.blendEquation=100,I.blendSrc=201,I.blendDst=205,I.blendEquationAlpha=100,I.blendSrcAlpha=200,I.blendDstAlpha=201,I.userData.keepsAlpha=!0;let L=new f(F,I);L.name=`Act3StormRainVeils`,L.renderOrder=4,L.userData.noOutline=!0,L.userData.solid=!1,T.add(L);let ke=y?220:460,Ae=new r(1,1),R=new c;R.index=Ae.index,R.setAttribute(`position`,Ae.getAttribute(`position`));let je=new Float32Array(ke*4);{let e=re(3301);for(let t=0;t<ke;t++)je.set([e(),e(),e(),(t+.5)/ke],t*4)}R.setAttribute(`aDrop`,new n(je,4)),R.instanceCount=ke;let z=new o({transparent:!0,depthWrite:!1,uniforms:{uCam:{value:new h},uFall:{value:new h},uRel:{value:new h(0,-40,0)},uRain:{value:0},uRainCol:{value:new l}},vertexShader:me,fragmentShader:he});z.blending=5,z.blendEquation=100,z.blendSrc=204,z.blendDst=205,z.blendEquationAlpha=100,z.blendSrcAlpha=200,z.blendDstAlpha=201,z.userData.keepsAlpha=!0;let B=new f(R,z);B.name=`Act3StormRain`,B.frustumCulled=!1,B.renderOrder=3,B.visible=!1,B.userData.noOutline=!0,B.userData.solid=!1,T.add(B);let Me=new Float32Array(900),Ne=new Float32Array(900),Pe=new Float32Array(900),Fe=[];for(let e=0;e<75;e++)Fe.push(e*4,e*4+1,e*4+2,e*4+1,e*4+3,e*4+2);let V=new v;V.setAttribute(`position`,new g(Me,3).setUsage(i)),V.setAttribute(`aDir`,new g(Ne,3).setUsage(i)),V.setAttribute(`aInfo`,new g(Pe,3).setUsage(i)),V.setIndex(Fe);let Ie=new h,H=new o({transparent:!0,depthWrite:!1,side:2,uniforms:{uLife:{value:Ie},uCore:{value:new l(1,.2,.2)},uGlow:{value:new l(.9,.02,.05)}},vertexShader:ge,fragmentShader:_e});H.blending=5,H.blendEquation=100,H.blendSrc=201,H.blendDst=201,H.blendEquationAlpha=100,H.blendSrcAlpha=200,H.blendDstAlpha=201,H.userData.keepsAlpha=!0;let U=new f(V,H);U.name=`Act3StormLightning`,U.frustumCulled=!1,U.renderOrder=2,U.visible=!1,U.userData.noOutline=!0,U.userData.solid=!1,T.add(U);let Le=[9,9,9],Re=[0,0,0],W=0,G=re(1907),ze=new h,K=new h,Be=new h,Ve=new h,He=(e,t,n,r,i)=>{Be.subVectors(n,t).normalize();for(let a=0;a<4;a++){let o=a<2?t:n,s=(e*4+a)*3;Me[s]=o.x,Me[s+1]=o.y,Me[s+2]=o.z,Ne[s]=Be.x,Ne[s+1]=Be.y,Ne[s+2]=Be.z,Pe[s]=a%2==0?-1:1,Pe[s+1]=r,Pe[s+2]=i}},Ue=(e,t,n,r,i,a,o,s)=>{let c=t.distanceTo(n);ze.copy(t);for(let l=1;l<=r;l++){let u=l/r;K.lerpVectors(t,n,u),l<r&&(Ve.set(G()-.5,(G()-.5)*.5,G()-.5).multiplyScalar(c*i*(.5+Math.sin(u*Math.PI))),K.add(Ve)),He(e+l-1,ze,K,a*(1-.35*u),o),s?.push(K.clone()),ze.copy(K)}},We=new h,Ge=[],Ke=(e,t,n,r)=>{let i=e*25;Ge.length=0;let a=3.2+2.6*r;Ue(i,t,n,13,.07,a,e,Ge);for(let t=0;t<2;t++){let r=Ge[2+t*4+Math.floor(G()*2)],o=n.distanceTo(r);We.copy(n).sub(r).multiplyScalar(.3+G()*.25),Ve.set(G()-.5,-.15-G()*.2,G()-.5).normalize().multiplyScalar(o*(.22+G()*.16)),We.add(Ve).add(r),Ue(i+13+t*6,r,We,6,.09,a*.55,e)}V.getAttribute(`position`).needsUpdate=!0,V.getAttribute(`aDir`).needsUpdate=!0,V.getAttribute(`aInfo`).needsUpdate=!0},qe=e=>e<0?0:e<.05?1:e<.1?.25:e<.2?.95:Math.max(0,Math.exp(-(e-.2)*6.5)*.8-.02),Je=new l(2895952),Ye=new l(4935798),Xe=new l(8620461),Ze=new l(14475248),Qe=new l(8362656),$e=new l(11651014),et=new l(15002854),tt=new l(16773848),nt=new l(16769712),rt=new l(10466494),it=new l(16773327),at=new l(14411498),ot=new l,q=(e,t)=>{let n=Math.max(e.r,e.g,e.b,.001);return ot.setRGB(1+(e.r/n-1)*t,1+(e.g/n-1)*t,1+(e.b/n-1)*t)},J=new h,Y=new h,st=new h(1e9,0,0),ct=new h,lt=new h(1e9,0,0),ut=new h,X=new h,dt=new h(5,-44,-3),Z=new h(-.55,.6,.58).normalize(),ft=new h,Q=new h,pt=0,mt=0,ht=-10,$=-1,gt=0,_t=2.5,vt=()=>ae+930*Math.max(0,$);function yt(e,t=1){let n=W;W=(W+1)%D;let r=e.x-x,i=e.z-S,a=Math.hypot(r,i)||1,o=Math.min(a,vt()*.86)*(.72+G()*.24),s=(G()-.5)*.5,c=Math.cos(s),l=Math.sin(s);Q.set(x+(r*c-i*l)/a*o,C+4,S+(r*l+i*c)/a*o),Ke(n,Q,e,t),Le[n]=0,Re[n]=t,Ce[n].set(Q.x,Q.y,Q.z,0),U.visible=!0}let bt=new h,xt=new h,St=1.2;function Ct(e){let t=Math.atan2(S-e.z,x-e.x)+(G()-.5)*2.2,n=(G()<.5?-1:1)*(.45+G()*.5),r=Math.min(w+150,e.y+70+G()*110);bt.set(x+Math.cos(t)*279,r,S+Math.sin(t)*279),xt.set(x+Math.cos(t+n)*273,Math.max(w-80,r-90-G()*110),S+Math.sin(t+n)*273);let i=W;W=(W+1)%D;let a=.45+G()*.3;Ke(i,bt,xt,a),Le[i]=0,Re[i]=a,Ce[i].set(bt.x,bt.y,bt.z,0),U.visible=!0}let wt={group:T,ready:Promise.resolve(),update(e,n){gt=n;let r=t.camera;if(!r)return;r.getWorldPosition(J),r.getWorldDirection(Y);let i=Math.hypot(J.x-x,J.z-S),a=T.userData.force,o=n-ht<.5?mt:1-u.smoothstep(i,430,ee),s=pt;o*=se,a?.reach!==void 0&&(o=a.reach),a?.calm!==void 0&&(s=a.calm),$=$<0||a?.reach!==void 0?o:$+(o-$)*Math.min(1,e*2.5),k.uTime.value=n,k.uCalm.value=s,k.uWall.value=0,k.uReach.value=$;let c=u.smoothstep(s,.5,1),l=t.sunLight,d=t.hemiLight;k.uDeep.value.copy(Je).lerp(Qe,c),k.uMid.value.copy(Ye).lerp($e,c),k.uLit.value.copy(Xe).lerp(et,c),k.uCrown.value.copy(Ze).lerp(tt,c),k.uGold.value.copy(nt);let f=l?1-c*(1-u.clamp(l.intensity/2.2,.35,1)):1;k.uLit.value.multiplyScalar(f),k.uCrown.value.multiplyScalar(f),I.uniforms.uRainCol.value.copy(rt),I.uniforms.uShaftCol.value.copy(it),l&&d&&(k.uCrown.value.multiply(q(l.color,.5)),k.uGold.value.multiply(q(l.color,.5)),k.uLit.value.multiply(q(d.color,.25)),k.uMid.value.multiply(q(d.color,.2)),k.uDeep.value.multiply(q(d.color,.3)),I.uniforms.uRainCol.value.multiply(q(d.color,.3)),I.uniforms.uShaftCol.value.multiply(q(l.color,.6)),Z.copy(l.position).sub(l.target.position).normalize(),Z.y>.2&&I.uniforms.uSunLean.value.set(-Z.x/Z.y,-Z.z/Z.y)),z.uniforms.uRainCol.value.copy(at),d&&z.uniforms.uRainCol.value.multiply(q(d.color,.3));let p=vt();b.live=!0,b.radius=p*.95,b.x=x-Z.x*p*.16,b.z=S-Z.z*p*.16,b.level=1-u.smoothstep(s,.1,.75);let m=!1;for(let t=0;t<D;t++){Le[t]+=e;let n=qe(Le[t])*(.55+.45*Re[t]);Ie.setComponent(t,n),Ce[t].w=n*Re[t],n>.004&&(m=!0)}if(U.visible=m,_t-=e*(1-s),_t<=0&&s<.2){_t=3.2+G()*5.5;let e=G()*Math.PI*2,t=40+G()*p*.7,n=t<130;ft.set(x+Math.cos(e)*t,n?C-60-G()*150:-12,S+Math.sin(e)*t),ft.distanceTo(J)>280&&yt(ft,.4+G()*.3)}i<305&&J.y>w-190&&s<.2&&(St-=e,St<=0&&(St=1.3+G()*1.9,Ct(J))),lt.x>1e8&&lt.copy(J),e>1e-4&&(ut.lerp(ze.subVectors(J,lt).divideScalar(e).clampLength(0,90),Math.min(1,e*6)),X.addScaledVector(dt,e),X.set(X.x%96,X.y%64,X.z%96)),lt.copy(J);let h=i<295?1-u.smoothstep(J.y,w+20,w+110):+(J.y<C),g=u.smoothstep(p-i,-60,240)*(1-u.smoothstep(s,.05,.5))*h;B.visible=g>.02,B.visible&&(z.uniforms.uRain.value=g,z.uniforms.uCam.value.copy(J),z.uniforms.uFall.value.copy(X),z.uniforms.uRel.value.copy(dt).sub(ut));let _=s>.98&&i>2600;j.mesh.visible=M.mesh.visible=L.visible=!_;let v=J.y>C+6;j.mesh.renderOrder=v?-1:-4,M.mesh.renderOrder=v?-4:-1,P.visible=!_&&s<.995,_||J.distanceToSquared(st)<9&&Y.dot(ct)>.9995||(st.copy(J),ct.copy(Y),j.sort(J,Y),M.sort(J,Y))},setCalm(e){pt=u.clamp(e,0,1)},setReach(e){mt=u.clamp(e,0,1),ht=gt},strike:yt,dispose(){b.live=!1,j.geo.dispose(),M.geo.dispose(),O.dispose(),we.dispose(),F.dispose(),Te.dispose(),R.dispose(),Ae.dispose(),V.dispose(),A.dispose(),N.dispose(),I.dispose(),z.dispose(),H.dispose(),ie(xe),ie(Se),T.removeFromParent()}};return T.userData.cards=j.count+M.count,T.userData.veils=Ee,T.userData.api=wt,wt}export{xe as createStormWall};