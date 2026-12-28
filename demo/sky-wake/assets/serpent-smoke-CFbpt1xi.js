import{j as e}from"./core-BnValYRQ.js";import{D as t,J as n,Lt as r,M as i,Un as a,Y as o,Yt as s,_ as c,_t as l,bt as u,hr as d,lt as f,ut as p}from"./three.core-C_RNi_yL.js";function m(e,t){let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)}function h(e,t){let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r,o=i*i*(3-2*i),s=a*a*(3-2*a),c=m(n,r),l=m(n+1,r),u=m(n,r+1),d=m(n+1,r+1);return c+(l-c)*o+(u-c)*s+(c-l-u+d)*o*s}function g(e,t){return h(e,t)*.55+h(e*2.1+7,t*2.1+3)*.3+h(e*4.3+1,t*4.3+9)*.15}function _(e){let t=t=>{let n=Math.sin(t*91.7+e*47.3)*43758.5453;return n-Math.floor(n)},n=[.6,.5,.68][e],r=[.3,.36,.24][e],i=[];for(let e=0;e<3;e++)i.push([.5+(e-1)*n*.27,.42+t(e)*.04,.16+t(e+3)*.04]);let a=10+Math.floor(t(9)*5);for(let e=0;e<a;e++){let o=e/(a-1),s=Math.sin(o*Math.PI);i.push([.5+(o-.5)*n,.44+s*r+(t(e+20)-.5)*.04,.065+s*.07+t(e+40)*.03])}for(let e=0;e<4;e++){let a=.12+t(e+60)*.76,o=Math.sin(a*Math.PI);i.push([.5+(a-.5)*n,.48+o*(r+.05)+t(e+70)*.03,.03+t(e+80)*.025])}for(let e=0;e<6;e++){let r=e/5;i.push([.5+(r-.5)*n*1.02,.34+t(e+90)*.02,.055+t(e+100)*.03])}return i}function v(e){let n=e*2,r=new Uint8Array(n*n*4),i=new d(.22,.72,.66).normalize();for(let t=0;t<4;t++){let a=t%2*e,o=Math.floor(t/2)*e,s=t<3?_(t):[];for(let c=0;c<e;c++)for(let u=0;u<e;u++){let d=(u+.5)/e,f=(c+.5)/e,p=l.smoothstep(d,.02,.12)*l.smoothstep(1-d,.02,.12)*l.smoothstep(f,.02,.12)*l.smoothstep(1-f,.02,.12),m=g(d*7+t*13,f*7+t*5),h=((o+c)*n+a+u)*4;if(t===3){let e=d+(g(d*3+11,f*3)-.5)*.28,t=f+(g(d*3,f*3+7)-.5)*.2,n=Math.hypot((e-.5)/.46,(t-.48)/.3),i=1-l.smoothstep(n,.2,1),a=g(d*9+3,f*9+5)*.6+g(d*21,f*21+2)*.4,o=l.clamp(i*(.35+a*.9)-.08,0,1);r[h]=Math.round(l.clamp(.32+l.smoothstep(f,.2,.8)*.42+(a-.5)*.3,0,1)*255),r[h+1]=0,r[h+2]=Math.round(l.clamp(i,0,1)*255),r[h+3]=Math.round(o**1.3*p*255);continue}let _=0,v=0,y=0;for(let[e,t,n]of s){let r=n*(.92+.16*m),a=(d-e)/r,o=(f-t)/r,s=a*a+o*o;if(s>=1)continue;let c=Math.sqrt(1-s),l=c*r;l>_?(v=_,_=l,y=Math.max(0,a*i.x+o*i.y+c*i.z)):l>v&&(v=l)}if(_<=0)continue;let b=_/.22,x=l.clamp(l.smoothstep(b+(m-.5)*.8,.02,.95),0,1)**1.4,S=v>0?1-l.smoothstep((_-v)/.035,0,1):0,C=l.smoothstep(f,.3,.75),w=(g(d*26+t,f*26)-.5)*.12;r[h]=Math.round(l.clamp(y*.62+C*.38+w,0,1)*255),r[h+1]=Math.round(S*255),r[h+2]=Math.round(l.clamp(b,0,1)*255),r[h+3]=Math.round(x*p*255)}}let a=new t(r,n,n,s);return a.generateMipmaps=!0,a.minFilter=p,a.magFilter=f,a.needsUpdate=!0,a}var y=`
  attribute vec3 aCentre;
  attribute vec3 aUp;
  attribute vec4 aData;  // size, light (0 belly .. 1 crown), variant, opacity
  attribute vec2 aMood;  // how far freed (0 pain .. 1 calm), the glow inside it
  varying vec2 vUv;
  varying float vLight;
  varying float vFade;
  varying float vCalm;
  varying float vGlow;
  varying float vDepth;
  void main() {
    vec3 c = ( modelMatrix * vec4( aCentre, 1.0 ) ).xyz;
    vec3 toCam = cameraPosition - c;
    float dist = length( toCam );
    vec3 viewDir = toCam / max( dist, 1e-3 );
    // the card faces the eye; its painted crown turns toward the body's back (aUp), as seen from here
    vec3 camUp = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );
    vec3 up = aUp - viewDir * dot( aUp, viewDir );
    float ul = length( up );
    up = ul > 0.3 ? up / ul : normalize( mix( camUp, up / max( ul, 1e-3 ), ul / 0.3 ) );
    vec3 right = normalize( cross( up, viewDir ) );
    float size = aData.x;
    vec3 w = c + ( right * position.x + up * position.y * 0.78 ) * size;
    float variant = aData.z;
    vUv = ( uv + vec2( mod( variant, 2.0 ), floor( variant * 0.5 ) ) ) * 0.5;
    vLight = aData.y;
    vCalm = aMood.x;
    vGlow = aMood.y;
    // a card melts away as the lens nears it, so smoke never lies across the screen as a sheet
    vFade = aData.w * smoothstep( 0.7, 2.1, dist / size );
    vec4 mv = viewMatrix * vec4( w, 1.0 );
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`,b=`
  uniform sampler2D uTex;
  uniform vec3 uDeepP; uniform vec3 uMidP; uniform vec3 uLitP; uniform vec3 uGlowP;
  uniform vec3 uDeepC; uniform vec3 uMidC; uniform vec3 uLitC; uniform vec3 uGlowC;
  uniform vec3 uSun; uniform vec3 uFill;
  uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;
  varying vec2 vUv;
  varying float vLight;
  varying float vFade;
  varying float vCalm;
  varying float vGlow;
  varying float vDepth;
  void main() {
    vec4 t = texture2D( uTex, vUv );
    float a = t.a * vFade;
    if ( a < 0.004 ) discard;
    // shaded bellies, lit crowns: the billow's own top light, the card's place round the body, the creases
    // (lit as one mass: the card's place on the body leads, the billow's own light only nudges it, so neighbouring
    // cards merge into one cloud instead of reading as separate puffs)
    float s = t.r * 0.34 + vLight * 0.66 - 0.02 - t.g * 0.07;
    vec3 deep = mix( uDeepP, uDeepC, vCalm );
    vec3 mid = mix( uMidP, uMidC, vCalm );
    vec3 lit = mix( uLitP, uLitC, vCalm );
    vec3 col = mix( deep, mid, smoothstep( 0.1, 0.45, s ) );
    col = mix( col, lit, smoothstep( 0.52, 0.86, s ) );
    // a thin bright rim where the light catches a billow's edge
    col += lit * ( 1.0 - t.b ) * 0.1 * smoothstep( 0.3, 0.75, vLight );
    // lit by the scene (half way: it is cloud, and keeps its own value): the sun on the crowns, the sky fill below
    col *= mix( vec3( 1.0 ), mix( uFill, uSun, smoothstep( 0.2, 0.8, s ) ), 0.55 - 0.3 * vCalm );
    // freed, the cloud is luminous: it gives light as much as it takes it
    col *= 1.0 + 0.14 * vCalm;
    // the light inside the storm: red in pain, cyan once freed, only in the creases between billows
    vec3 glow = mix( uGlowP, uGlowC, vCalm );
    col += glow * vGlow * t.g * t.g * 0.5 * ( 1.0 - smoothstep( 0.3, 0.6, s ) );
    gl_FragColor = vec4( col, a );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, smoothstep( fogNear, fogFar, vDepth ) * 0.92 );
  }
`,x=new Map;function S(t,s){let f=s?128:256,p=x.get(f);p||x.set(f,p={tex:v(f),users:0}),p.users++;let m=new a({transparent:!0,depthWrite:!1,uniforms:{uTex:{value:p.tex},uDeepP:{value:new c(2369082)},uMidP:{value:new c(5001584)},uLitP:{value:new c(10396351)},uGlowP:{value:new c(16730678)},uDeepC:{value:new c(9085885)},uMidC:{value:new c(13820652)},uLitC:{value:new c(16514556)},uGlowC:{value:new c(6549724)},uSun:{value:new c(1,1,1)},uFill:{value:new c(.8,.82,.9)},fogColor:{value:new c(16777215)},fogNear:{value:1e6},fogFar:{value:2e6}},vertexShader:y,fragmentShader:b});m.blending=5,m.blendEquation=100,m.blendSrc=204,m.blendDst=205,m.blendEquationAlpha=100,m.blendSrcAlpha=200,m.blendDstAlpha=205,m.userData.keepsAlpha=!0;let h=new r(1,1),g=new o;g.index=h.index,g.setAttribute(`position`,h.getAttribute(`position`)),g.setAttribute(`uv`,h.getAttribute(`uv`));let _=new Float32Array(t*3),S=new Float32Array(t*3),C=new Float32Array(t*4),w=new Float32Array(t*2),T=new n(_,3).setUsage(i),E=new n(S,3).setUsage(i),D=new n(C,4).setUsage(i),O=new n(w,2).setUsage(i);g.setAttribute(`aCentre`,T),g.setAttribute(`aUp`,E),g.setAttribute(`aData`,D),g.setAttribute(`aMood`,O),g.instanceCount=0;let k=new u(g,m);k.name=`DragonSmoke`,k.frustumCulled=!1,k.userData.noOutline=!0,k.userData.solid=!1,k.renderOrder=2;let A=new Float32Array(t*12),j=new Float32Array(t),M=new Uint16Array(t),N=0,P=new d,F=new d,I=new c,L=new c;return{mesh:k,capacity:t,begin(){N=0},add(e,n,r,i,a,o,s,c,l,u,d,f){if(N>=t||u<=.003||s<=0)return;let p=N*12;A[p]=e,A[p+1]=n,A[p+2]=r,A[p+3]=i,A[p+4]=a,A[p+5]=o,A[p+6]=s,A[p+7]=c,A[p+8]=l,A[p+9]=u,A[p+10]=d,A[p+11]=f,N++},end(){let t=e.camera;t&&(t.getWorldPosition(P),t.getWorldDirection(F));for(let e=0;e<N;e++){let t=e*12;j[e]=(A[t]-P.x)*F.x+(A[t+1]-P.y)*F.y+(A[t+2]-P.z)*F.z,M[e]=e}let n=M.subarray(0,N);n.sort((e,t)=>j[t]-j[e]);for(let e=0;e<N;e++){let t=n[e]*12;_[e*3]=A[t],_[e*3+1]=A[t+1],_[e*3+2]=A[t+2],S[e*3]=A[t+3],S[e*3+1]=A[t+4],S[e*3+2]=A[t+5],C[e*4]=A[t+6],C[e*4+1]=A[t+7],C[e*4+2]=A[t+8],C[e*4+3]=A[t+9],w[e*2]=A[t+10],w[e*2+1]=A[t+11]}g.instanceCount=N,T.needsUpdate=!0,E.needsUpdate=!0,D.needsUpdate=!0,O.needsUpdate=!0;let r=m.uniforms,i=e.sunLight,a=e.hemiLight;i?I.copy(i.color).multiplyScalar(l.clamp(i.intensity/2.3,.35,1.35)):I.setRGB(1,1,1),a?L.copy(a.color).lerp(a.groundColor,.35).multiplyScalar(l.clamp(a.intensity/1.08,.4,1.3)*.95):L.setRGB(.8,.82,.9),r.uSun.value.copy(I),r.uFill.value.copy(L);let o=e.scene?.fog;o&&o.isFog?(r.fogColor.value.copy(o.color),r.fogNear.value=o.near,r.fogFar.value=o.far):(r.fogNear.value=1e6,r.fogFar.value=2e6)},setColors(e,t){let n=m.uniforms;n.uDeepP.value.setHex(e.deep),n.uMidP.value.setHex(e.mid),n.uLitP.value.setHex(e.lit),n.uGlowP.value.setHex(e.glow),n.uDeepC.value.setHex(t.deep),n.uMidC.value.setHex(t.mid),n.uLitC.value.setHex(t.lit),n.uGlowC.value.setHex(t.glow)},dispose(){g.dispose(),h.dispose(),m.dispose();let e=x.get(f);e&&--e.users<=0&&(e.tex.dispose(),x.delete(f))}}}export{S as t};