import"./core-BnValYRQ.js";import{d as e}from"./filmCache-BsxGelTR.js";import{Ht as t,J as n,M as r,Un as i,X as a,_ as o,_t as s,hr as c,l,tr as u,u as d,yt as f,zt as p}from"./three.core-C_RNi_yL.js";var m=()=>Math.min(2,typeof window<`u`?window.devicePixelRatio:1);function h(s=10){let l=new u(1,.035,6,48),d=new Float32Array(s*4),p=new n(d,4);p.setUsage(r),l.setAttribute(`aTint`,p);let m=new i({transparent:!0,depthWrite:!1,blending:2,vertexShader:`
      attribute vec4 aTint; varying vec4 vTint;
      void main() {
        vTint = aTint;
        mat4 im = mat4( 1.0 );
        #ifdef USE_INSTANCING
          im = instanceMatrix;
        #endif
        vec4 mv = modelViewMatrix * im * vec4( position, 1.0 );
        // never let a ring sweep across the camera: fade the parts close to it
        vTint.a *= smoothstep( 7.0, 16.0, -mv.z );
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      varying vec4 vTint;
      void main() { gl_FragColor = vec4( vTint.rgb * vTint.a, 1.0 ); }
    `}),h=new a(l,m,s);h.name=`Act2BurstRings`,h.frustumCulled=!1,h.userData.noOutline=!0,h.userData.solid=!1;let g=new f().makeScale(0,0,0);for(let e=0;e<s;e++)h.setMatrixAt(e,g);let _=Array.from({length:s},()=>new c),v=new Float32Array(s),y=new Float32Array(s).fill(1),b=new Float32Array(s),x=Array.from({length:s},()=>new o),S=0,C=new f,w=new t,T=new c,E=new c(0,0,1),D=0;return{mesh:h,spawn(e,t,n,r=.7){let i=S;S=(S+1)%s,_[i].copy(e),v[i]=r,y[i]=r,b[i]=n,x[i].setHex(t),D=s},update(t){if(D<=0)return;let n=0;w.setFromUnitVectors(E,e.forward);for(let e=0;e<s;e++){if(v[e]<=0){d[e*4+3]=0,h.setMatrixAt(e,g);continue}n++,v[e]=Math.max(0,v[e]-t);let r=1-v[e]/y[e],i=b[e]*(.25+.95*(1-(1-r)*(1-r)));T.set(i,i,i*1.5),C.compose(_[e],w,T),h.setMatrixAt(e,C),d[e*4+0]=x[e].r,d[e*4+1]=x[e].g,d[e*4+2]=x[e].b,d[e*4+3]=(1-r)*1.4}if(h.instanceMatrix.needsUpdate=!0,p.needsUpdate=!0,D=n,n===0){for(let e=0;e<s;e++)h.setMatrixAt(e,g);h.instanceMatrix.needsUpdate=!0}},clear(){v.fill(0),D=s},dispose(){l.dispose(),m.dispose(),h.dispose()}}}function g(e=160){let t=new Float32Array(e*3),n=new Float32Array(e*3),a=new Float32Array(e),s=new Float32Array(e*3),c=new Float32Array(e),u=new Float32Array(e).fill(1),f=new d,h=new l(t,3).setUsage(r),g=new l(n,3).setUsage(r),_=new l(a,1).setUsage(r);f.setAttribute(`position`,h),f.setAttribute(`aColor`,g),f.setAttribute(`aAlpha`,_);let v=new i({uniforms:{uPixel:{value:m()}},transparent:!0,depthWrite:!1,blending:2,vertexShader:`
      attribute vec3 aColor; attribute float aAlpha; uniform float uPixel;
      varying vec3 vC; varying float vA;
      void main() {
        vC = aColor; vA = aAlpha;
        vec4 mv = modelViewMatrix * vec4( position, 1.0 );
        gl_PointSize = clamp( 260.0 / max( -mv.z, 1.0 ), 2.0, 7.0 ) * uPixel * step( 0.001, aAlpha );
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      varying vec3 vC; varying float vA;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        // four-point glint: a soft diamond with a bright centre
        float d = abs( c.x ) + abs( c.y );
        float a = ( 1.0 - smoothstep( 0.18, 0.5, d ) ) * vA;
        gl_FragColor = vec4( vC * a, 1.0 );
      }
    `}),y=new p(f,v);y.name=`Act2Sparks`,y.frustumCulled=!1,y.userData.noOutline=!0,y.userData.solid=!1;let b=new o,x=0,S=!1;return{points:y,emit(r,i,a,o,l=.8){b.setHex(i);for(let i=0;i<a;i++){let i=x;x=(x+1)%e,t[i*3]=r.x,t[i*3+1]=r.y,t[i*3+2]=r.z;let a=Math.random()*Math.PI*2,d=Math.acos(2*Math.random()-1),f=o*(.55+Math.random()*.45);s[i*3]=Math.sin(d)*Math.cos(a)*f,s[i*3+1]=Math.cos(d)*f,s[i*3+2]=Math.sin(d)*Math.sin(a)*f,c[i]=l*(.7+Math.random()*.3),u[i]=c[i],b.toArray(n,i*3)}S=!0},update(n){if(!S)return;let r=!1,i=Math.exp(-n*2.8);for(let o=0;o<e;o++)c[o]<=0?a[o]=0:(r=!0,c[o]=Math.max(0,c[o]-n),s[o*3]*=i,s[o*3+1]*=i,s[o*3+2]*=i,t[o*3]+=s[o*3]*n,t[o*3+1]+=s[o*3+1]*n,t[o*3+2]+=s[o*3+2]*n,a[o]=c[o]/u[o]);h.needsUpdate=!0,g.needsUpdate=!0,_.needsUpdate=!0,S=r},clear(){c.fill(0),a.fill(0),_.needsUpdate=!0},dispose(){f.dispose(),v.dispose()}}}function _(t,n=90){let a=new Float32Array(n*3),u=new Float32Array(n),f=new d,h=new l(a,3).setUsage(r),g=new l(u,1).setUsage(r);f.setAttribute(`position`,h),f.setAttribute(`aFade`,g);let _={uPixel:{value:m()},uColor:{value:new o(9435106)},uTime:{value:0}},v=new i({uniforms:_,transparent:!0,depthWrite:!1,blending:2,vertexShader:`
      attribute float aFade; uniform float uPixel; varying float vA;
      void main() {
        vA = aFade;
        vec4 mv = modelViewMatrix * vec4( position, 1.0 );
        float d = -mv.z;
        gl_PointSize = clamp( 520.0 / max( d, 1.0 ), 2.0, 9.0 ) * uPixel;
        vA *= smoothstep( 6.0, 16.0, d );
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      uniform vec3 uColor; varying float vA;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length( c );
        float core = 1.0 - smoothstep( 0.08, 0.22, r );
        float halo = ( 1.0 - smoothstep( 0.15, 0.5, r ) ) * 0.45;
        gl_FragColor = vec4( mix( uColor, vec3( 1.0 ), core * 0.5 ) * ( core + halo ) * vA, 1.0 );
      }
    `}),y=new p(f,v);y.name=`Act2ChirpTrail`,y.frustumCulled=!1,y.visible=!1,y.userData.noOutline=!0,y.userData.solid=!1;let b=0,x=0,S=1.2,C=new c;return{points:y,setTarget(e,t,n=0,r=1.2){b=e,x=n,S=r,_.uColor.value.setHex(t?16765562:9435106),y.visible=!0},hide(){y.visible=!1},update(r,i){if(!y.visible)return;_.uTime.value=i;let o=e.s+14,c=Math.max(0,Math.min(260,b-o));if(c<=1){g.array.fill(0),g.needsUpdate=!0;return}let l=i*9%(c/n);for(let r=0;r<n;r++){let i=r/n,d=o+i*c+l,f=s.smoothstep((d-o)/Math.max(1,b-o),.35,1),p=Math.sin(d*.045)*2.5*(1-f),m=s.lerp(e.offsetX,x,f)+p,h=s.lerp(e.offsetY+1.2,S,f)+Math.sin(d*.07+1.3)*1.2*(1-f);t.localToWorld(d,m,h,C),r%5==0&&(C.y+=.6),C.toArray(a,r*3),u[r]=Math.sin(Math.min(1,i*1.15)*Math.PI)*(r%5==0?1:.7)}h.needsUpdate=!0,g.needsUpdate=!0},dispose(){f.dispose(),v.dispose()}}}export{_ as n,g as r,h as t};