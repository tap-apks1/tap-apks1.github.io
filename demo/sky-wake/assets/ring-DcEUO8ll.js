import{j as e}from"./core-BnValYRQ.js";import{R as t,U as n,Un as r,Xn as i,_ as a,_t as o,bt as s,hr as c,l,mr as u,u as d,zt as f}from"./three.core-C_RNi_yL.js";import{w as p}from"./index-CjgEwQlO.js";var m=1800,h=4*Math.PI/180,g=85/2,_=Math.PI*m,v=0,y=1,b=2,x=3,S=4,ee=5;function te(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}var C=(e,t,n)=>o.smoothstep(e,t,n),ne=`
  attribute float aAcross;
  attribute float aAlong;
  attribute vec4 aInfo; // kind, seed, t along the element, extra
  attribute vec3 aSway; // ribbons and filaments: slow drift. Ropes: their run, scaled by half their width
  attribute vec3 aOff;  // where the strand lies from the bundle's middle
  uniform float uTime;
  varying float vAcross;
  varying float vAlong;
  varying vec4 vInfo;
  varying float vDist;
  varying float vFront;
  void main() {
    vec3 p = position;
    vec3 toEye = cameraPosition - p;
    if ( aInfo.x > 2.5 && aInfo.x < 4.5 ) {
      // a rope: the strip turns to face the eye, so it is round from every side
      float hw = length( aSway );
      p += normalize( cross( aSway, toEye ) ) * aAcross * hw;
    } else {
      // loose light drifts a little (the band itself holds still)
      p += aSway * sin( uTime * 0.55 + aInfo.y * 17.0 + aInfo.z * 2.6 );
    }
    // 1 on the eye's side of the bundle, -1 behind it
    float off = length( aOff );
    vFront = off > 0.01 ? dot( aOff / off, normalize( toEye + aOff ) ) : 0.0;
    vec4 w = modelMatrix * vec4( p, 1.0 );
    vDist = distance( w.xyz, cameraPosition );
    vAcross = aAcross;
    vAlong = aAlong;
    vInfo = aInfo;
    gl_Position = projectionMatrix * viewMatrix * w;
    // the hoop's far side lies beyond the camera's far plane: keep it on the plane instead of clipping it
    gl_Position.z = min( gl_Position.z, gl_Position.w * 0.9995 );
  }
`,re=`
  uniform float uTime;
  uniform float uReveal;
  uniform float uNight;
  uniform float uFill;   // 0..1 the band knitting across the gap, from the ends in
  uniform float uBraid;  // 0..1 the braid spreading from the middle of the gap
  uniform float uFray;   // 1 frayed .. 0 knitted
  uniform float uRun;    // how far round the hoop (arc metres from the break) the mending light has run
  uniform float uBlaze;  // 0..1 the mended band's extra light
  uniform vec2 uStitch;  // each stitch, 0..1 grown
  uniform vec3 uPulse;   // flare 0..1, crest (arc metres from the break's middle), 0 short / 1 long
  uniform vec3 uCream;
  uniform vec3 uGold;
  uniform vec3 uRose;
  uniform vec3 uDusk;
  uniform vec3 uMint;
  uniform vec3 uCool;
  varying float vAcross;
  varying float vAlong;
  varying vec4 vInfo;
  varying float vDist;
  varying float vFront;
  // a ribbon is many fine strands of light lying side by side, drifting slowly along it
  float strands( float seed ) {
    float wander = sin( vAlong * 0.031 + seed * 9.0 ) * 1.5;
    float broad = 0.4 + 0.6 * ( 0.5 + 0.5 * sin( vAcross * 6.5 + seed * 50.0 + wander ) );
    float fine = 0.62 + 0.38 * sin( vAcross * 19.0 + vAlong * 0.07 + seed * 13.0 + wander * 0.6 );
    float flow = 0.86 + 0.14 * sin( vAlong * 0.043 - uTime * 0.9 + seed * 40.0 );
    return broad * fine * flow;
  }
  // rose at a ribbon's edge, gold within, cream at its core
  vec3 ribbonColour( float light ) {
    vec3 c = mix( uDusk, uRose, smoothstep( 0.0, 0.22, light ) );
    c = mix( c, uGold, smoothstep( 0.2, 0.55, light ) );
    return mix( c, uCream, smoothstep( 0.7, 1.05, light ) );
  }
  void main() {
    float kind = vInfo.x;
    float seed = vInfo.y;
    float t = vInfo.z;
    float a = abs( vAlong );
    float prof = pow( max( 0.0, 1.0 - vAcross * vAcross ), kind < 1.5 ? 1.9 : 1.25 );
    vec3 col = uCream;
    float glow = 0.0; // how much light: up to 1 it covers, beyond 1 it burns toward white
    vec3 pulseTint = mix( uCool, vec3( 1.0, 0.8, 0.4 ), uPulse.z );
    // the mending light: everything it has passed blazes, and its front is a bright crest
    float passed = uBlaze * ( 1.0 - smoothstep( uRun - 80.0, uRun + 1.0, a ) );
    // strands on the eye's side of the bundle are the bright ones: it has a near side and a far side
    float near = mix( 0.5, 1.12, smoothstep( -0.7, 0.7, vFront ) );
    float crest = uBlaze * exp( -pow( ( a - uRun ) / 110.0, 2.0 ) ) * step( 1.0, uRun ) * ( 1.0 - smoothstep( 5400.0, 5650.0, uRun ) );
    if ( kind < 0.5 ) {
      // a ribbon of the band; at the break it frays out to nothing instead of ending square
      float torn = mix( smoothstep( -1.0, 16.0, a - vInfo.w ), 1.0, uFill );
      float fibre = prof * strands( seed );
      glow = fibre * 1.05 * torn * near;
      col = ribbonColour( fibre * near );
      // the torn end burns hottest
      float tip = ( 1.0 - smoothstep( 4.0, 36.0, a - vInfo.w ) ) * uFray;
      glow *= 1.0 + 0.45 * tip;
      col = mix( col, uCream, tip * 0.35 );
      // the Ring's call: a crest running in along the band, and the ends flaring for the note
      float run = exp( -pow( ( a - uPulse.y ) / 18.0, 2.0 ) ) * uPulse.x;
      float flare = uPulse.x * ( 1.0 - smoothstep( 0.0, 80.0, a - vInfo.w ) );
      glow *= 1.0 + 1.3 * run + 1.3 * flare;
      col = mix( col, pulseTint, clamp( run + flare * 0.85, 0.0, 1.0 ) * 0.85 );
      glow *= 1.0 + 0.22 * passed + 1.1 * crest;
      col = mix( col, vec3( 1.0, 0.96, 0.82 ), clamp( passed * 0.45 + crest, 0.0, 1.0 ) );
      // far round the hoop the air thins it
      glow *= mix( 1.0, 0.42, smoothstep( 400.0, 3000.0, vDist ) );
    } else if ( kind < 1.5 ) {
      // the band knitting across the gap: t is 0 at a torn end, 1 at the gap's middle
      // (a soft front: each ribbon grows in from its torn end like the filaments it follows)
      float from = max( t, 0.0 );
      float on = smoothstep( from, from + 0.3, uFill * 1.32 );
      float edge = on * ( 1.0 - smoothstep( from + 0.3, from + 0.5, uFill * 1.32 ) );
      float fibre = prof * strands( seed );
      glow = fibre * 1.05 * near * on * ( 1.0 + 0.5 * edge + 0.22 * passed + 1.1 * crest );
      col = ribbonColour( fibre * near );
      col = mix( col, vec3( 1.0, 0.96, 0.82 ), clamp( edge * 0.5 + passed * 0.45 + crest, 0.0, 1.0 ) );
    } else if ( kind < 2.5 ) {
      // a frayed filament reaching into the gap, thinning to nothing; it draws in as the band knits
      float body = prof * smoothstep( 0.0, 0.16, t ) * pow( 1.0 - t, 0.6 ) * ( 0.8 + 0.2 * sin( t * 9.0 - uTime * 1.6 + seed * 30.0 ) );
      float keep = clamp( ( uFray * 1.25 - t ) * 5.0, 0.0, 1.0 );
      glow = body * keep * vInfo.w * ( 1.0 + 1.1 * uPulse.x );
      col = mix( mix( uGold, uCream, prof ), uRose, smoothstep( 0.3, 1.0, t ) * 0.7 );
      col = mix( col, pulseTint, uPulse.x * 0.7 );
    } else if ( kind < 3.5 ) {
      // a stitch: twisted gold, grown in from both ends to meet in the middle
      float grown = vInfo.w < 0.5 ? uStitch.x : uStitch.y;
      float reach = abs( t - 0.5 ) * 2.0;
      float on = smoothstep( 1.0 - grown - 0.04, 1.0 - grown + 0.02, reach ) * step( 0.001, grown );
      float lead = on * ( 1.0 - smoothstep( 1.0 - grown + 0.02, 1.0 - grown + 0.2, reach ) ) * ( 1.0 - step( 0.999, grown ) );
      glow = prof * on * near * ( 1.1 + 1.2 * lead + 0.2 * sin( t * 40.0 - uTime * 2.2 ) );
      col = mix( vec3( 1.0, 0.78, 0.36 ), vec3( 1.0, 0.95, 0.78 ), prof * 0.6 );
    } else if ( kind < 4.5 ) {
      // the braid across the gap: one gold strand and two mint, spreading from the middle
      float reach = abs( t - 0.5 ) * 2.0;
      float on = ( 1.0 - smoothstep( uBraid * 1.08 - 0.08, uBraid * 1.08, reach ) ) * step( 0.001, uBraid );
      // (a rope: bright down its middle, and brighter where it passes on the eye's side of the others)
      glow = prof * on * near * ( 1.3 + 0.25 * sin( t * 30.0 - uTime * 3.0 + seed * 20.0 ) ) * mix( 1.0, 0.85, uBlaze );
      vec3 strand = vInfo.w < 0.5 ? vec3( 1.0, 0.8, 0.4 ) : uMint;
      col = mix( strand, vec3( 1.0, 0.98, 0.9 ), smoothstep( 0.6, 1.0, prof ) * 0.45 );
    } else {
      // the light the ribbons lie in: a wide rose-gold halo (seed under 0.5) and a cream core, each two
      // soft sheets crossed through the band's middle. Across the gap they come only as the band knits.
      float on = vInfo.w < 0.5 ? mix( smoothstep( 30.0, 110.0, a ), 1.0, uFill ) : smoothstep( 0.2, 0.9, uFill );
      float soft = exp( -vAcross * vAcross * 3.6 );
      bool core = seed > 0.5;
      float lift = 1.0 + 1.3 * passed + 0.9 * crest + 0.8 * uPulse.x * ( 1.0 - smoothstep( 40.0, 220.0, a ) );
      glow = soft * on * min( lift, 2.0 ) * ( core ? 0.1 : 0.075 );
      col = core ? mix( uGold, uCream, 0.6 ) : mix( uRose, uGold, 0.45 );
      glow *= 1.0 - smoothstep( 800.0, 1500.0, a ) * 0.75;
      // a glow seen from a distance: close to, only the ribbons themselves are left
      glow *= smoothstep( 25.0, 110.0, vDist );
    }
    // never a sheet of light across the lens as Mo passes under it
    glow *= uReveal * mix( 0.9, 1.12, uNight ) * smoothstep( 5.0, 22.0, vDist );
    float lit = clamp( glow, 0.0, 1.3 );
    if ( lit < 0.004 ) discard;
    // light past full burns toward white-gold
    col = mix( col, vec3( 1.0, 0.98, 0.9 ), clamp( glow - 1.15, 0.0, 1.0 ) * 0.7 );
    // each strand covers only part of what is behind it, so however many cross, the bundle builds up to
    // its own colour and never to a white bar; ropes are denser, the halo is as faint as it is lit
    float dense = kind > 4.5 ? 1.0 : kind > 2.5 ? 0.9 : 0.64;
    float cover = min( lit, 1.0 ) * dense;
    gl_FragColor = vec4( col * cover * ( 1.0 + 0.3 * max( lit - 1.0, 0.0 ) ), cover );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`,ie=`
  attribute vec2 aStar; // size, twinkle phase
  uniform float uTime;
  uniform float uPixel;
  varying float vTwinkle;
  varying float vHigh;
  void main() {
    vTwinkle = 0.72 + 0.28 * sin( uTime * ( 0.6 + aStar.y * 1.7 ) + aStar.y * 40.0 );
    // (the stars ride with the eye: only the camera's rotation moves them)
    vec4 mv = vec4( mat3( viewMatrix ) * position, 1.0 );
    vHigh = smoothstep( -0.03, 0.1, normalize( position ).y );
    gl_PointSize = aStar.x * uPixel;
    gl_Position = projectionMatrix * mv;
    gl_Position.z = gl_Position.w * 0.9998;
  }
`,ae=`
  uniform float uNight;
  uniform vec3 uStar;
  varying float vTwinkle;
  varying float vHigh;
  void main() {
    float r = length( gl_PointCoord - 0.5 ) * 2.0;
    float g = pow( max( 0.0, 1.0 - r ), 1.8 );
    float k = g * vTwinkle * vHigh * uNight;
    if ( k < 0.01 ) discard;
    gl_FragColor = vec4( uStar * k, 1.0 );
  }
`,oe=class{pos=[];across=[];along=[];info=[];sway=[];off=[];idx=[];rowStart=-1;begin(){this.rowStart=-1}row(e,t,n,r,i,a,o,s,c){let l=this.pos.length/3;this.pos.push(e.x,e.y,e.z,t.x,t.y,t.z);let u=c?.x??0,d=c?.y??0,f=c?.z??0;this.off.push(u,d,f,u,d,f),this.across.push(-1,1),this.along.push(n,n),this.info.push(r,i,a,o,r,i,a,o);let p=s?.x??0,m=s?.y??0,h=s?.z??0;this.sway.push(p,m,h,p,m,h),this.rowStart>=0&&this.idx.push(this.rowStart,this.rowStart+1,l,this.rowStart+1,l+1,l),this.rowStart=l}build(){let e=new d;return e.setAttribute(`position`,new t(this.pos,3)),e.setAttribute(`aAcross`,new t(this.across,1)),e.setAttribute(`aAlong`,new t(this.along,1)),e.setAttribute(`aInfo`,new t(this.info,4)),e.setAttribute(`aSway`,new t(this.sway,3)),e.setAttribute(`aOff`,new t(this.off,3)),e.setIndex(this.idx),e}};function w(t,w){let T=new n;T.name=`Act3GreatRing`;let E=new c(p.x,p.y,p.z),D=te(5521),O=new c(1,0,0),k=new c(0,Math.sin(h),-Math.cos(h)),se=new c(0,Math.cos(h),Math.sin(h)),A=new c,ce=new c,j=new c,M=new c,le=new c,N=e=>24+32*C(Math.abs(e),320,3600),ue=e=>o.degToRad(54+22*C(Math.abs(e),70,560)),P=e=>{let t=e/m,n=Math.cos(t),r=Math.sin(t);A.copy(E).addScaledVector(k,m*(1-n)).addScaledVector(O,m*r),ce.copy(k).multiplyScalar(r).addScaledVector(O,n),le.copy(k).multiplyScalar(n).addScaledVector(O,-r);let i=ue(e);j.copy(le).multiplyScalar(Math.cos(i)).addScaledVector(se,Math.sin(i)),M.crossVectors(ce,j).normalize()},F=new oe,I=new c,L=new c,R=new c,de=new c,fe=w?6:8,z=[];for(let e=0;e<fe;e++)z.push({phase:(e+D()*.5)/fe*Math.PI*2,wind:300+D()*220,rho:.66+D()*.34,hw:(w?.085:.062)+D()*.04,end:g+D()*15,seed:D(),wA:.03+D()*.04,wL:70+D()*80,wP:D()*6.28});let B=new c,V=new c,H=(e,t)=>{P(t);let n=N(t),r=n*.5,i=n*.2,a=e.phase+o.clamp(t,-760,760)/e.wind*Math.PI*2,s=Math.cos(a),c=Math.sin(a),l=1+.3*(1-C(Math.abs(t),e.end,e.end+50)),u=1-C(Math.abs(t),480,900),d=Math.sin(t/e.wL+e.wP)*e.wA*n*u;return V.copy(j).multiplyScalar(r*e.rho*s*l+d).addScaledVector(M,i*e.rho*c),R.copy(A).add(V),B.copy(j).multiplyScalar(-r*c).addScaledVector(M,i*s).normalize(),n},pe=e=>e<260?w?5:3:e<700?9:e<2e3?32:95;for(let e of z){for(let t of[-1,1]){F.begin();for(let n=e.end;;n+=pe(n)){let r=Math.min(n,_),i=H(e,t*r),a=.12+.88*C(r-e.end,0,14),o=e.hw*i*a*(1+1.2*C(r,400,2400));if(I.copy(R).addScaledVector(B,-o),L.copy(R).addScaledVector(B,o),F.row(I,L,t*r,v,e.seed,0,e.end,void 0,V),r>=_)break}}F.begin();let t=e.end+16;for(let n=-t;n<=t+.01;n+=w?5:3){let r=H(e,n),i=e.hw*r*(.1+.9*C(t-Math.abs(n),0,14));I.copy(R).addScaledVector(B,-i),L.copy(R).addScaledVector(B,i),F.row(I,L,n,y,e.seed,1-Math.abs(n)/e.end,0,void 0,V)}}let me=new c,he=(e,t,n,r,i,a,o,s,c)=>{me.copy(t).normalize().multiplyScalar(Math.max(.01,n)),F.row(e,e,r,i,a,o,s,me,c)};for(let[e,t]of[[.25,.8],[.75,.34]])for(let n of[!0,!1]){let r=(r,i,a)=>{P(r);let o=N(r)*t*i*(n?1:.6),s=n?j:M;I.copy(A).addScaledVector(s,-o),L.copy(A).addScaledVector(s,o),F.row(I,L,r,ee,e,0,a)};for(let e of[-1,1]){F.begin();for(let t=g-6;t<1500;t+=t<300?8:40)r(e*t,.3+.7*C(t-g,0,60),0)}F.begin();for(let e=-g-46;e<=g+46.01;e+=8)r(e,.2+.8*(1-C(Math.abs(e),g-8,g+46)),1)}let ge=w?11:20,_e=(e,t,n,r,i,a,o,s,l,u)=>{F.begin();let d=D()*6.28,f=D()*6.28,p=new c;for(let c=0;c<=ge;c++){let m=c/ge,h=Math.max(12,n-m*i);t?(H(t,e*n),p.copy(V),P(e*h)):(P(e*h),p.copy(j).multiplyScalar(r*N(h)));let g=m*m;V.copy(p).addScaledVector(j,a*g*Math.sin(m*1.5*Math.PI+d)).addScaledVector(M,o*g*Math.sin(m*1.2*Math.PI+f)),R.copy(A).add(V);let _=s*(.05+2.1*m**.55*(1-m)**1.3);I.copy(R).addScaledVector(j,-_),L.copy(R).addScaledVector(j,_),de.copy(j).multiplyScalar(.5).addScaledVector(M,.8).multiplyScalar(m*m*1.3),F.row(I,L,e*h,b,l,m,u,de)}};for(let e of[-1,1]){for(let t of z){let n=w?1:2;for(let r=0;r<n;r++){let n=r===0;_e(e,t,t.end+13,0,n?12+D()*14:18+D()*18,2+D()*4,1.5+D()*3.5,n?1.3+D()*1.1:.35+D()*.35,D(),n?1:.85)}}for(let t=0;t<(w?2:4);t++){let n=t%2==0?1:-1;_e(e,null,g+22+D()*30,n*(.5+D()*.1),26+D()*20,n*(5+D()*6),3+D()*5,.5+D()*.5,D(),.75)}}let U=new c,ve=new c,ye=(e,t,n,r,i,a,o,s)=>{F.begin();for(let c=0;c<=e;c++){let l=c/e;P(t+(n-t)*Math.min(1,l+.5/e)),o(Math.min(1,l+.5/e),V),ve.copy(A).add(V),P(t+(n-t)*l),o(l,V),U.copy(A).add(V),he(U,ve.sub(U),s(l),t+(n-t)*l,r,i,l,a,V)}};for(let e=0;e<2;e++){let t=e===0?-.2:.22,n=e===0?-2.6:3.2;for(let r=0;r<2;r++)ye(w?30:48,-(g+3),g+3,x,.3+r*.4,e,(i,a)=>{let o=i*Math.PI*9+r*Math.PI+e*1.3;a.copy(j).multiplyScalar(t*24+Math.sin(o)*1.3).addScaledVector(M,n*Math.sin(Math.PI*i)+Math.cos(o)*1.3)},e=>.75+.3*Math.sin(Math.PI*e))}for(let e=0;e<3;e++)ye(w?40:66,-(g+8),g+8,S,e/3,e===0?0:1,(t,n)=>{let r=t*Math.PI*7+e*Math.PI*2/3,i=.35+.65*Math.sin(Math.PI*t);n.copy(j).multiplyScalar(Math.sin(r)*5.6*i).addScaledVector(M,Math.cos(r)*4.6*i)},e=>1.35*(.55+.45*Math.sin(Math.PI*e)));let W=F.build();W.boundingSphere=new i(E.clone().addScaledVector(k,m),2200);let G={uTime:{value:0},uReveal:{value:0},uNight:{value:0},uFill:{value:0},uBraid:{value:0},uFray:{value:1},uRun:{value:0},uBlaze:{value:0},uStitch:{value:new u(0,0)},uPulse:{value:new c(0,0,0)},uCream:{value:new a(16773832)},uGold:{value:new a(16570792)},uRose:{value:new a(15313318)},uDusk:{value:new a(11567007)},uMint:{value:new a(6285768)},uCool:{value:new a(12577279)}},K=new r({uniforms:G,vertexShader:ne,fragmentShader:re,transparent:!0,depthWrite:!1,side:2});K.blending=5,K.blendEquation=100,K.blendSrc=201,K.blendDst=205,K.blendEquationAlpha=100,K.blendSrcAlpha=200,K.blendDstAlpha=201,K.userData.keepsAlpha=!0;let q=new s(W,K);q.name=`Act3GreatRingBand`,q.frustumCulled=!1,q.userData.noOutline=!0,q.userData.solid=!1,q.renderOrder=6,T.add(q);let be=w?420:900,xe=new Float32Array(be*3),Se=new Float32Array(be*2);for(let e=0;e<be;e++){let t,n,r;if(e%3==0){let e=(D()-.5)*1.5,i=.02+D()*.5;t=Math.sin(e)*Math.cos(i),n=Math.sin(i),r=-Math.cos(e)*Math.cos(i)}else{let e=D()*Math.PI*2;n=-.02+D()*1;let i=Math.sqrt(Math.max(0,1-n*n));t=Math.cos(e)*i,r=Math.sin(e)*i}xe.set([t*3e3,n*3e3,r*3e3],e*3),Se[e*2]=1.3+D()**3*3.4,Se[e*2+1]=D()}let J=new d;J.setAttribute(`position`,new l(xe,3)),J.setAttribute(`aStar`,new l(Se,2));let Ce={uTime:G.uTime,uNight:G.uNight,uPixel:{value:1},uStar:{value:new a(16051455)}},Y=new r({uniforms:Ce,vertexShader:ie,fragmentShader:ae,transparent:!0,depthWrite:!1});Y.blending=5,Y.blendEquation=100,Y.blendSrc=201,Y.blendDst=201,Y.blendEquationAlpha=100,Y.blendSrcAlpha=200,Y.blendDstAlpha=201,Y.userData.keepsAlpha=!0;let X=new f(J,Y);X.name=`Act3RingStars`,X.frustumCulled=!1,X.userData.noOutline=!0,X.userData.solid=!1,X.renderOrder=-90,X.visible=!1,T.add(X);let we=0,Z=[0,0],Q=0,Te=0,$={active:!1,t:0,len:.3,long:0},Ee=new c;return{group:T,ready:Promise.resolve(),breakCenter:E,update(t,n){G.uTime.value=n;let r=e.camera;r&&(r.getWorldPosition(Ee),G.uReveal.value=1-C(Ee.distanceTo(E),1500,2500)),q.visible=G.uReveal.value>.002,Ce.uPixel.value=Math.min(2,e.renderer?.getPixelRatio?.()??1),X.visible=Te>.01;for(let e=0;e<2;e++)Z[e]=+(we>e)>Z[e]?Math.min(1,Z[e]+t/.85):Math.max(0,Z[e]-t/.4);if(G.uStitch.value.set(Z[0],Z[1]),G.uBraid.value=C(Q,.02,.4),G.uFill.value=C(Q,.28,.7),G.uFray.value=1-C(Q,.3,.72),G.uBlaze.value=C(Q,.42,.6),G.uRun.value=C(Q,.45,.97)*(_+300),$.active){$.t+=t;let e=$.t/$.len,n=C(e,0,.18)*(1-C(e,.8,1.35));G.uPulse.value.set(n,o.lerp(210,g,Math.min(1,e)),$.long),e>1.4&&($.active=!1,G.uPulse.value.x=0)}},pulse(e){$.active=!0,$.t=0,$.len=e===`l`?.6:.3,$.long=+(e===`l`)},setStitches(e){we=Math.max(0,Math.min(2,Math.round(e)))},setMend(e){Q=o.clamp(e,0,1)},setNight(e){Te=o.clamp(e,0,1),G.uNight.value=Te},dispose(){W.dispose(),K.dispose(),J.dispose(),Y.dispose(),T.removeFromParent()}}}var T=o.degToRad(40),E=-.12,D=.6,O=.05;function k(){let e=new c(Math.sin(E),0,-Math.cos(E)),t=new c(0,1,0),n=new c().crossVectors(t,e).normalize(),r=new c().copy(e).multiplyScalar(Math.cos(T)).addScaledVector(t,Math.sin(T));return{side:n,top:r,nrm:new c().crossVectors(n,r).normalize()}}var se=(()=>{let{side:e,top:t}=k(),n=D*Math.PI,r=e.multiplyScalar(Math.cos(n)).addScaledVector(t,Math.sin(n)).normalize();return[r.x,r.y,r.z]})();function A(t){let n=3300,i=t?160:320,a=o.degToRad(2.3),{side:u,top:f,nrm:p}=k(),m=new Float32Array((i+1)*2*3),h=new Float32Array((i+1)*2*2),g=[],_=new c;for(let e=0;e<=i;e++){let t=e/i*Math.PI;_.copy(u).multiplyScalar(Math.cos(t)).addScaledVector(f,Math.sin(t));for(let t=0;t<2;t++){let r=t*2-1,o=(e*2+t)*3;m[o]=(_.x+p.x*Math.tan(a)*r)*n,m[o+1]=(_.y+p.y*Math.tan(a)*r)*n,m[o+2]=(_.z+p.z*Math.tan(a)*r)*n,h[(e*2+t)*2]=e/i,h[(e*2+t)*2+1]=r}e<i&&g.push(e*2,e*2+1,e*2+2,e*2+1,e*2+3,e*2+2)}let v=new d;v.setAttribute(`position`,new l(m,3)),v.setAttribute(`uv`,new l(h,2)),v.setIndex(g);let y={uTime:{value:0},uWhole:{value:0},uDusk:{value:0},uBlaze:{value:0}},b=new r({uniforms:y,vertexShader:`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }
    `,fragmentShader:`
      uniform float uTime;
      uniform float uWhole;
      uniform float uDusk;
      uniform float uBlaze;
      varying vec2 vUv;
      float bHash( float n ) { return fract( sin( n * 91.7 ) * 43758.5453 ); }
      float bHash2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
      float bNoise( vec2 p ) {
        vec2 i = floor( p ), f = fract( p );
        f = f * f * ( 3.0 - 2.0 * f );
        return mix( mix( bHash2( i ), bHash2( i + vec2( 1.0, 0.0 ) ), f.x ), mix( bHash2( i + vec2( 0.0, 1.0 ) ), bHash2( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
      }
      // distance from p to the segment a..b
      float seg( vec2 p, vec2 a, vec2 b ) {
        vec2 pa = p - a, ba = b - a;
        return length( pa - ba * clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 ) );
      }
      // one rune: three or four strokes of a small alphabet chosen by the cell's hash (cell space -0.5..0.5)
      float rune( vec2 c, float h ) {
        float d = 9.0;
        if ( fract( h * 7.0 ) > 0.3 ) d = min( d, seg( c, vec2( 0.0, -0.36 ), vec2( 0.0, 0.36 ) ) );
        if ( fract( h * 13.0 ) > 0.5 ) d = min( d, seg( c, vec2( -0.22, 0.36 ), vec2( 0.22, 0.36 ) ) );
        if ( fract( h * 17.0 ) > 0.55 ) d = min( d, seg( c, vec2( -0.22, -0.36 ), vec2( 0.22, -0.36 ) ) );
        if ( fract( h * 23.0 ) > 0.5 ) d = min( d, seg( c, vec2( -0.22, 0.3 ), vec2( 0.22, -0.05 ) ) );
        if ( fract( h * 29.0 ) > 0.6 ) d = min( d, seg( c, vec2( 0.22, 0.3 ), vec2( -0.22, -0.05 ) ) );
        if ( fract( h * 31.0 ) > 0.55 ) d = min( d, seg( c, vec2( -0.22, -0.05 ), vec2( 0.0, -0.36 ) ) );
        if ( d > 8.0 ) d = seg( c, vec2( 0.0, -0.36 ), vec2( 0.0, 0.36 ) );
        return d;
      }
      void main() {
        float a = vUv.x;
        float v = vUv.y;
        float av = abs( v );
        // ---- the break: each torn end is ragged, ribbon by ribbon, and the light fills in from both ends
        float d = ( a - ${D.toFixed(3)} ) / ${O.toFixed(3)};
        float ad = abs( d );
        float rag = 0.9 + 0.12 * bNoise( vec2( v * 5.0, sign( d ) * 3.0 ) ) + 0.05 * bNoise( vec2( v * 19.0, sign( d ) * 7.0 + 2.0 ) );
        float present = smoothstep( rag - 0.03, rag + 0.03, ad );
        // the mending front: from each end (ad = 1) in to the middle (ad = 0)
        float front = 1.0 - uWhole * 1.08;
        float filled = smoothstep( front - 0.06, front + 0.02, ad ) * step( 0.001, uWhole );
        float leading = filled * ( 1.0 - smoothstep( front + 0.02, front + 0.25, ad ) ) * ( 1.0 - step( 1.0, ad ) ) * ( 1.0 - smoothstep( 0.9, 1.0, uWhole ) );
        float body = max( present, filled );
        // ---- the band: a gold thread down its middle, aurora curtains either side, violet at its soft edges
        float prof = exp( -av * av * 3.2 ) * ( 1.0 - smoothstep( 0.8, 1.0, av ) );
        // curtains: soft rays across the band that shimmer slowly, folded by a slow wave along it
        float fold = sin( a * 60.0 + uTime * 0.05 ) * 0.6 + sin( a * 19.0 - uTime * 0.03 ) * 0.8;
        float rays = 0.6 + 0.4 * bNoise( vec2( a * 260.0 + fold * 3.0 + v * 0.8, uTime * 0.1 ) );
        rays *= 0.8 + 0.2 * bNoise( vec2( a * 70.0 - uTime * 0.03, v * 1.2 ) );
        float thread = exp( -pow( v / 0.05, 2.0 ) );
        float threadHalo = exp( -pow( v / 0.26, 2.0 ) );
        // crests of light travelling along it toward the break, from both sides
        float toward = ( a - ${D.toFixed(3)} ) * sign( d );
        float crest = pow( 0.5 + 0.5 * sin( toward * 70.0 + uTime * 0.8 ), 10.0 );
        // runes riding the thread: one per cell along the band, drifting slowly toward the break
        float cells = 300.0;
        float ca = a * cells + uTime * 0.2 * -sign( d );
        vec2 rc = vec2( fract( ca ) - 0.5, v * 1.25 );
        float rh = bHash( floor( ca ) + 5.0 );
        float rd = rune( rc, rh );
        float rpx = fwidth( ca ) * 0.9 + 0.015;
        float runeLine = ( 1.0 - smoothstep( 0.035, 0.035 + rpx, rd ) ) * step( av, 0.42 ) * step( 0.3, bHash( floor( ca ) * 1.7 ) );
        float wake = 0.3 + 0.7 * pow( 0.5 + 0.5 * sin( toward * 70.0 + uTime * 0.8 - 0.5 ), 3.0 );
        // ---- colour: deep violet at the edges, magenta-rose in the curtains, gold at the thread
        // (deep enough that the day sky behind does not lift it to white through the film's tone curve)
        vec3 violet = mix( vec3( 0.16, 0.03, 0.36 ), vec3( 0.32, 0.05, 0.24 ), uDusk );
        vec3 rose = mix( vec3( 0.55, 0.08, 0.36 ), vec3( 0.8, 0.2, 0.18 ), uDusk );
        vec3 gold = mix( vec3( 0.95, 0.52, 0.12 ), vec3( 1.0, 0.5, 0.1 ), uDusk );
        float x = clamp( 1.0 - av, 0.0, 1.0 );
        vec3 col = mix( violet, rose, smoothstep( 0.15, 0.6, x ) );
        col = mix( col, gold, exp( -pow( v / 0.2, 2.0 ) ) * 0.8 );
        float cover = prof * rays * ( 0.8 + 0.12 * crest ) + thread * 0.2;
        vec3 add = gold * thread * ( 0.08 + 0.2 * crest ) + vec3( 1.0, 0.55, 0.15 ) * runeLine * wake * 0.16;
        // ---- the torn ends burn hot gold and fray into sparks drifting into the gap
        float endHeat = exp( -pow( ( ad - rag ) * 7.0, 2.0 ) ) * ( 1.0 - uWhole ) * prof;
        add += vec3( 1.0, 0.5, 0.15 ) * endHeat * ( 0.6 + 0.4 * sin( uTime * 1.3 + v * 4.0 ) ) * 0.2;
        vec2 sc = vec2( a * 1500.0 - uTime * 0.5 * sign( d ), v * 5.0 + sin( a * 600.0 ) );
        float sh = bHash2( floor( sc ) );
        float spark = ( 1.0 - smoothstep( 0.1, 0.24, length( fract( sc ) - 0.5 ) ) ) * step( 0.82, sh ) * ( 1.0 - smoothstep( 0.45, 1.0, ad ) ) * step( ad, rag ) * ( 1.0 - uWhole );
        float sparkA = spark * ( 0.5 + 0.5 * sin( uTime * 3.0 + sh * 40.0 ) ) * exp( -av * av * 1.5 );
        // the mending's leading edge: a gold front of light
        float lead = leading * prof;
        // ---- whole: it blazes; at dusk it glows warmer and brighter
        cover *= 1.0 + 0.35 * uBlaze + 0.3 * uDusk;
        add *= 1.0 + 0.6 * uBlaze + 0.5 * uDusk;
        add += gold * threadHalo * uBlaze * ( 0.3 + 0.2 * sin( a * 40.0 - uTime * 1.5 ) ) + gold * lead * 0.45;
        // it sinks into the horizon's haze at both ends
        float rise = smoothstep( 0.02, 0.16, sin( a * 3.14159 ) );
        cover = clamp( cover, 0.0, 0.92 ) * body * rise;
        add = add * body * rise + vec3( 1.0, 0.7, 0.35 ) * sparkA * rise * 0.45;
        gl_FragColor = vec4( col * cover + add, cover );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,fog:!1,side:2,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendEquationAlpha:100,blendSrcAlpha:200,blendDstAlpha:201});b.userData.keepsAlpha=!0,b.forceSinglePass=!0;let x=new s(v,b);x.name=`Act3SkyRingBand`,x.frustumCulled=!1,x.userData.noOutline=!0,x.renderOrder=-92;let S=0;return{mesh:x,update(t){y.uTime.value=t,y.uBlaze.value=o.smoothstep(S,.9,1);let n=e.camera;n&&n.getWorldPosition(x.position)},setWhole(e){S=o.clamp(e,0,1),y.uWhole.value=S},setDusk(e){y.uDusk.value=o.clamp(e,0,1)},dispose(){v.dispose(),b.dispose()}}}export{se as ACT3_RING_BREAK_DIR,w as createGreatRing,A as createSkyRingBand};