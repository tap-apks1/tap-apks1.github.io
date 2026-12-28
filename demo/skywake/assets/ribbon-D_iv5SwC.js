import{M as e,U as t,Un as n,_t as r,bt as i,hr as a,l as o,u as s}from"./three.core-C_RNi_yL.js";var c=72,l=1/60,u=2,d=1.5;function f(){let f=new t;f.name=`Act3MoRibbon`;let p=new Float32Array(216),m=new Float32Array(c),h=new Float32Array(432),g=new Float32Array(432),_=[];for(let e=0;e<c;e++){for(let t=0;t<2;t++)g[(e*2+t)*3]=e/71,g[(e*2+t)*3+1]=t*2-1;e<71&&_.push(e*2,e*2+1,e*2+2,e*2+1,e*2+3,e*2+2)}let v=new s,y=new o(h,3).setUsage(e),b=new o(g,3).setUsage(e);v.setAttribute(`position`,y),v.setAttribute(`aRibbon`,b),v.setIndex(_);let x=new n({uniforms:{uTime:{value:0}},vertexShader:`
      attribute vec3 aRibbon;
      varying vec3 vRibbon;
      varying float vDist;
      void main() {
        vRibbon = aRibbon;
        vec4 mv = modelViewMatrix * vec4( position, 1.0 );
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      uniform float uTime;
      varying vec3 vRibbon;
      varying float vDist;
      float mHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
      float mNoise( vec2 p ) {
        vec2 i = floor( p ), f = fract( p );
        f = f * f * ( 3.0 - 2.0 * f );
        return mix( mix( mHash( i ), mHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( mHash( i + vec2( 0.0, 1.0 ) ), mHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
      }
      void main() {
        float t = vRibbon.x;
        float u = vRibbon.y;
        // soft across, with a brighter spine; it grows out of Kite and thins to nothing at the tail
        float across = 1.0 - smoothstep( 0.0, 1.0, abs( u ) );
        float spine = 1.0 - smoothstep( 0.0, 0.3, abs( u ) );
        float along = smoothstep( 0.0, 0.07, t ) * ( 1.0 - smoothstep( 0.45, 1.0, t ) );
        // the current in it, sliding back along its length
        float flow = mNoise( vec2( t * 16.0 - uTime * 2.6, u * 2.4 ) );
        float fine = mNoise( vec2( t * 44.0 - uTime * 5.0, u * 6.0 + 3.0 ) );
        float body = across * across * ( 0.45 + 0.55 * flow ) + spine * 0.3 * ( 0.5 + 0.5 * fine );
        // glass, as the rivers are: clear in its middle, a bright hairline along each edge, spectral fire just inside it
        float au = abs( u );
        float edge = 1.0 - smoothstep( 0.0, 0.1, abs( au - 0.86 ) );
        float fringe = smoothstep( 0.45, 0.8, au ) * ( 1.0 - smoothstep( 0.86, 1.0, au ) );
        vec3 glass = vec3( 0.62, 0.95, 1.0 );
        vec3 fire = 0.5 + 0.5 * cos( 6.2832 * ( au * 1.6 + t * 1.2 - uTime * 0.15 + vec3( 0.0, 0.33, 0.67 ) ) );
        vec3 col = glass * ( 0.06 + 0.1 * flow ) * across + fire * fringe * ( 0.22 + 0.2 * flow ) + vec3( 1.0, 0.98, 0.92 ) * ( edge * 0.26 + spine * fine * 0.12 );
        // (where it leaves Kite it is warm, the oar's own gold)
        col = mix( col, col * vec3( 1.0, 0.82, 0.5 ) * 1.2, 1.0 - smoothstep( 0.0, 0.18, t ) );
        // never a slab across the lens
        // (round thirteen: right under the chase camera it read as a white blade; it now gathers in further off)
        float nearK = smoothstep( 6.0, 18.0, vDist );
        float a = along * vRibbon.z * nearK * ( 1.0 - smoothstep( 0.97, 1.0, au ) );
        gl_FragColor = vec4( col * a, ( 0.1 + 0.15 * fringe ) * a * across );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,transparent:!0,depthWrite:!1,side:2,fog:!1,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendEquationAlpha:100,blendSrcAlpha:200,blendDstAlpha:205});x.userData.keepsAlpha=!0;let S=new i(v,x);S.name=`Act3MoRibbonStrip`,S.frustumCulled=!1,S.userData.noOutline=!0,S.renderOrder=10,S.visible=!1,f.add(S);let C=new a,w=new a,T=new a,E=new a,D=new a,O=new a,k=new a,A=new a,j=!1,M=0,N=0,P=0,F=0;return{group:f,update(e,t,n,i){P+=e,x.uniforms.uTime.value=P;let a=r.clamp(i,0,1);if(F+=(a-F)*Math.min(1,e*(a>F?3.2:1.6)),t.updateWorldMatrix(!0,!1),T.set(0,-.35,1.6).applyMatrix4(t.matrixWorld),C.copy(T),!j){for(let e=0;e<c;e++)p.set([C.x,C.y,C.z],e*3);j=!0}for(M+=Math.min(e,.1);M>=l;)M-=l,N++,N%u===0&&(p.copyWithin(3,0,213),m.copyWithin(1,0,71));p[0]=C.x,p[1]=C.y,p[2]=C.z,m[0]=F;let o=F>.004;n.getWorldPosition(w);for(let e=0;e<c;e++){let t=e*3;E.set(p[t],p[t+1],p[t+2]);let n=Math.min(71,e+1)*3,r=Math.max(0,e-1)*3;O.set(p[r]-p[n],p[r+1]-p[n+1],p[r+2]-p[n+2]),k.copy(E).sub(w),A.crossVectors(O,k),A.lengthSq()<1e-6&&A.set(1,0,0),A.normalize();let i=e/71,a=Math.sin(P*2.2-i*9)*.9*i,s=d*(.35+.65*Math.sin(Math.min(1,i*2.2)*Math.PI*.5));D.copy(E).addScaledVector(A,a*.5),D.y+=a*.6;for(let t=0;t<2;t++){let n=(e*2+t)*3,r=(t*2-1)*s;h[n]=D.x+A.x*r,h[n+1]=D.y+A.y*r,h[n+2]=D.z+A.z*r,g[n+2]=m[e]}m[e]>.004&&(o=!0)}S.visible=o,o&&(y.needsUpdate=!0,b.needsUpdate=!0)},dispose(){v.dispose(),x.dispose(),f.removeFromParent()}}}export{f as createMoRibbon};