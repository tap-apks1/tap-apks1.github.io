import{G as e,j as t}from"./core-BnValYRQ.js";import{d as n}from"./filmCache-BsxGelTR.js";import{Fn as r,Mt as i,U as a,Un as o,X as s,_ as c,_t as l,bt as u,hr as d}from"./three.core-C_RNi_yL.js";import{M as f,N as p,P as m,j as h}from"./index-CjgEwQlO.js";function g(e=7.3){let t=[[0,4.6,0,13.5,11.8,11],[-11.8,1.8,1,11.2,8.8,9.4],[12.2,2.2,-.8,11.6,9.2,9.4],[-21,-.5,.4,9.2,6.2,7.6],[21.4,-.3,-.3,9.6,6.4,7.6],[-5.2,3.2,5.4,8.8,7.4,7.8],[6,2.8,5.2,9,7.2,7.6],[.5,2.4,-5.8,9.8,7.4,7.4]];return h((e,n,r)=>{let i=1e6;for(let a=0;a<t.length;a++){let[o,s,c,l,u,d]=t[a],p=f(e,n,r,o,s,c,l,u,d);i=a===0?p:m(i,p,2.2)}let a=-3.6-n;return p(i,a,1.35)},{boundsMin:[-33,-5.2,-15],boundsMax:[33,17.5,15],resolution:n.isLite?[30,16,16]:[38,20,20],newtonSteps:3,smoothPasses:2})}function _(){let e=[[0,3.8,0,15,9.6,14],[-13.5,1.6,-4.5,12,7.6,11.2],[13.8,2,-3.8,12.4,8,11.4],[-11.2,1.2,8.5,11,7,10.2],[11.6,1.4,8.2,11.4,7.2,10.4],[0,2.2,11,11.8,7.4,9.8],[0,2.6,-11.2,12.2,7.8,10]];return h((t,n,r)=>{let i=1e6;for(let a=0;a<e.length;a++){let[o,s,c,l,u,d]=e[a],p=f(t,n,r,o,s,c,l,u,d);i=a===0?p:m(i,p,2.4)}return p(i,-3.8-n,1.4)},{boundsMin:[-28,-5.2,-23],boundsMax:[28,14.5,23],resolution:n.isLite?[26,14,22]:[32,16,26],newtonSteps:3,smoothPasses:2})}function v(){return new o({uniforms:{uTopColor:{value:new c(16774894)},uMidColor:{value:new c(13812968)},uBottomColor:{value:new c(11706572)},uRimColor:{value:new c(16773842)},uContourColor:{value:new c(7234708)},uFogColor:{value:new c(16114396)},uSunDir:{value:new d(.55,.55,-.62).normalize()},uPlayerPos:{value:new d(0,18,0)},uFlatBottomY:{value:-3.6},uFogBlend:{value:.18}},vertexShader:`
      uniform float uFlatBottomY;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vLocalY;

      void main() {
        vec4 localPos = vec4(position, 1.0);
        vec3 localNorm = normal;
        #ifdef USE_INSTANCING
          mat4 instMat = modelMatrix * instanceMatrix;
          vec4 wp = instMat * localPos;
          vWorldNormal = normalize(mat3(instMat) * localNorm);
        #else
          vec4 wp = modelMatrix * localPos;
          vWorldNormal = normalize(mat3(modelMatrix) * localNorm);
        #endif
        vWorldPos = wp.xyz;
        vLocalY = position.y - uFlatBottomY;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      uniform vec3 uRimColor;
      uniform vec3 uContourColor;
      uniform vec3 uFogColor;
      uniform vec3 uSunDir;
      uniform vec3 uPlayerPos;
      uniform float uFogBlend;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vLocalY;

      void main() {
        vec3 toCam = cameraPosition - vWorldPos;
        float distToCam = length(toCam);
        vec3 V = toCam / max(0.001, distToCam);

        // Safety clearance: never allow any cloud to block the camera or Mo's central flight lane
        float camClearance = smoothstep(26.0, 58.0, distToCam);
        float horizToHero = length(vWorldPos.xz - uPlayerPos.xz);
        float laneClearance = vWorldPos.y > (uPlayerPos.y - 10.0)
          ? smoothstep(28.0, 62.0, horizToHero)
          : 1.0;
        float alpha = camClearance * laneClearance;
        if (alpha <= 0.02) discard;

        vec3 N = normalize(vWorldNormal);
        float hNorm = clamp(vLocalY / 18.0, 0.0, 1.0);
        float sunDot = dot(N, uSunDir) * 0.5 + 0.5;
        float upFactor = N.y * 0.5 + 0.5;

        // Flat underside & lower belly strongly take the signature cool lavender underside color
        float isUnderside = (1.0 - smoothstep(-0.28, 0.08, N.y)) * (1.0 - smoothstep(0.0, 0.35, hNorm));
        float lightMetric = upFactor * 0.48 + sunDot * 0.32 + hNorm * 0.28 - isUnderside * 0.55;

        // Two crisp cel steps: Bottom Lavender -> Mid Periwinkle Lavender -> Warm Cream Top
        float stepMid = smoothstep(0.36, 0.46, lightMetric);
        float stepTop = smoothstep(0.56, 0.66, lightMetric);

        vec3 col = mix(uBottomColor, uMidColor, stepMid);
        col = mix(col, uTopColor, stepTop);

        // Warm sun rim on upper crowns
        float rim = smoothstep(0.72, 0.90, sunDot * upFactor) * stepTop * 0.32;
        col = mix(col, uRimColor, rim);

        // Subtle comic-book silhouette contour on upper cloud domes
        float grazing = 1.0 - abs(dot(N, V));
        float contour = smoothstep(0.76, 0.88, grazing) * smoothstep(0.15, 0.55, hNorm) * 0.28;
        col = mix(col, uContourColor, contour);

        // Gentle aerial perspective toward horizon without washing out the lavender underside
        float farFade = smoothstep(260.0, 880.0, distToCam) * uFogBlend;
        col = mix(col, uFogColor, farFade);

        gl_FragColor = vec4(col, alpha);
      }
    `,transparent:!0,depthWrite:!0})}function y(e,t,n=36,i=72){let a=new r(e,t,i,n);a.rotateX(-Math.PI*.5);let o=a.getAttribute(`position`);for(let n=0;n<o.count;n++){let r=o.getX(n),i=o.getZ(n),a=Math.hypot(r,i),s=l.clamp((a-e)/Math.max(1,t-e),0,1),c=Math.sin(r*.024+1.1)*Math.cos(i*.024-.7),u=Math.sin((r+i)*.038+2.3)*.45,d=c*.7+u*.3,f=Math.sqrt(d*d+.06)*5.8-2.2,p=1-l.smoothstep(s,.78,1);o.setXYZ(n,r,f*p,i)}return o.needsUpdate=!0,a.computeVertexNormals(),a}function b(e,t){let n=t*.5;return((e+n)%t+t)%t-n}var x=class{group=new a;cumulusGeo;billowGeo;cloudMat;seaCarpetMat;flankCumulusMesh;horizonCumulusMesh;seaBillowsMesh;fullSeaCarpetMesh;horizonSeaCarpetMesh;flankSeeds=[];horizonSeeds=[];seaBillowSeeds=[];currentActId=0;dummy=new i;init(){this.group.name=`CloudSeaAndParallaxCumulus`,this.cumulusGeo=g(7.3),this.billowGeo=_(),this.cloudMat=v(),this.seaCarpetMat=v();let t=n.isLite,r=t?16:28;this.flankCumulusMesh=new s(this.cumulusGeo,this.cloudMat,r),this.flankCumulusMesh.name=`SkyCumulusFlanks`,this.flankCumulusMesh.userData.noOutline=!0,this.flankCumulusMesh.frustumCulled=!1,this.group.add(this.flankCumulusMesh);for(let e=0;e<r;e++){let t=e%2==0?-1:1,n=Math.floor(e/2),i=Math.sin(e*37.1+1.4)*.5+.5,a=Math.cos(e*53.7+2.9)*.5+.5,o=t*(165+i*240),s=44+a*56,c=-480+n/(r*.5)*960,l=1.15+i*.85;this.flankSeeds.push({wx:o,wy:s,wz:c,rotY:t*-Math.PI*.42+(a-.5)*.4,sx:l*(1+a*.25),sy:l*(.85+i*.22),sz:l*.95})}let i=t?16:26;this.horizonCumulusMesh=new s(this.cumulusGeo,this.cloudMat,i),this.horizonCumulusMesh.name=`SkyCumulusHorizon`,this.horizonCumulusMesh.userData.noOutline=!0,this.horizonCumulusMesh.frustumCulled=!1,this.group.add(this.horizonCumulusMesh);for(let e=0;e<i;e++){let t=e/i*Math.PI*2,n=Math.sin(e*19.3+4.1)*.5+.5,r=Math.cos(e*29.7+1.8)*.5+.5,a=460+n*290,o=Math.cos(t)*a,s=Math.sin(t)*a-180;s<-200&&Math.abs(o)<110&&(o=(o>=0?1:-1)*(120+r*60));let c=1.85+r*1.35,l={wx:o,wy:16+n*56,wz:s,rotY:t+Math.PI*.5,sx:c*1.15,sy:c*.9,sz:c};this.horizonSeeds.push(l),this.dummy.position.set(l.wx,l.wy,l.wz),this.dummy.rotation.set(0,l.rotY,0),this.dummy.scale.set(l.sx,l.sy,l.sz),this.dummy.updateMatrix(),this.horizonCumulusMesh.setMatrixAt(e,this.dummy.matrix)}this.horizonCumulusMesh.instanceMatrix.needsUpdate=!0;let a=t?36:64;this.seaBillowsMesh=new s(this.billowGeo,this.cloudMat,a),this.seaBillowsMesh.name=`SculptedCloudSeaBillows`,this.seaBillowsMesh.userData.noOutline=!0,this.seaBillowsMesh.frustumCulled=!1,this.group.add(this.seaBillowsMesh);let o=t?6:8,c=Math.ceil(a/o);for(let e=0;e<a;e++){let t=e%o,n=Math.floor(e/o),r=Math.sin(e*43.7+.9)*.5+.5,i=Math.cos(e*61.3+3.2)*.5+.5,a=(t+.5)/o-.5,s=(n+.5)/c-.5,l=a*680+(r-.5)*55,u=s*760+(i-.5)*55,d=1.35+r*1.15;this.seaBillowSeeds.push({wx:l,wy:-23.5+i*4,wz:u,rotY:r*Math.PI*2,sx:d*(1.05+i*.25),sy:d*(.65+r*.22),sz:d*(1.05+r*.2)})}let l=y(.5,920,t?24:36,t?48:72);this.fullSeaCarpetMesh=new u(l,this.seaCarpetMat),this.fullSeaCarpetMesh.name=`CloudSeaFullDeck`,this.fullSeaCarpetMesh.userData.noOutline=!0,this.fullSeaCarpetMesh.position.set(0,-14.5,-180),this.group.add(this.fullSeaCarpetMesh);let d=y(360,920,t?16:24,t?48:72);this.horizonSeaCarpetMesh=new u(d,this.seaCarpetMat),this.horizonSeaCarpetMesh.name=`CloudSeaHorizonRing`,this.horizonSeaCarpetMesh.userData.noOutline=!0,this.horizonSeaCarpetMesh.position.set(0,-6.5,-180),this.group.add(this.horizonSeaCarpetMesh),this.applyActPalette(0,e[0])}applyActPalette(e,t){this.currentActId=e;let n=this.cloudMat.uniforms,r=this.seaCarpetMat.uniforms;n.uSunDir.value.set(t.sunDirection[0],t.sunDirection[1],t.sunDirection[2]).normalize(),n.uFogColor.value.setHex(t.fogColor),n.uRimColor.value.setHex(t.sunColor),e===0||e===1?(n.uTopColor.value.setHex(16774894),n.uMidColor.value.setHex(13944042),n.uBottomColor.value.setHex(11706574),n.uContourColor.value.setHex(8155300),n.uFogBlend.value=.15):e===2?(n.uTopColor.value.setHex(15137791),n.uMidColor.value.setHex(10147048),n.uBottomColor.value.setHex(6068412),n.uContourColor.value.setHex(2775160),n.uFogBlend.value=.22):e===3?(n.uTopColor.value.setHex(16514303),n.uMidColor.value.setHex(14410996),n.uBottomColor.value.setHex(11187930),n.uContourColor.value.setHex(8228024),n.uFogBlend.value=.14):(n.uTopColor.value.setHex(16772082),n.uMidColor.value.setHex(12884692),n.uBottomColor.value.setHex(7493800),n.uContourColor.value.setHex(4930680),n.uFogBlend.value=.14),r.uTopColor.value.copy(n.uTopColor.value),r.uMidColor.value.copy(n.uMidColor.value),r.uBottomColor.value.copy(n.uBottomColor.value),r.uRimColor.value.copy(n.uRimColor.value),r.uContourColor.value.copy(n.uContourColor.value),r.uFogColor.value.copy(n.uFogColor.value),r.uSunDir.value.copy(n.uSunDir.value),r.uFogBlend.value=n.uFogBlend.value;let i=e===0||e===1,a=e===2;this.fullSeaCarpetMesh.visible=!i&&!a,this.horizonSeaCarpetMesh.visible=!1,this.flankCumulusMesh.visible=!1,this.horizonCumulusMesh.visible=!1,this.seaBillowsMesh.visible=!i&&!a}update(e){if(this.cloudMat.uniforms.uPlayerPos.value.copy(e),this.seaCarpetMat.uniforms.uPlayerPos.value.copy(e),this.fullSeaCarpetMesh.position.set(0,-14.5,-180),this.horizonSeaCarpetMesh.position.set(0,-6.5,-180),this.currentActId===3||this.currentActId===4){let e=t.scene,n=e?.getObjectByName(`EnvAct3_StormPeaksAndRing`)??e?.getObjectByName(`EnvAct4_StormPeaksAndRing`);if(n&&!n.userData.flatSeaHidden){n.userData.flatSeaHidden=!0;for(let e of n.children){let t=e;t.isMesh&&t.geometry?.type===`PlaneGeometry`&&t.position.y<=-14?t.visible=!1:e.isInstancedMesh&&e.userData.noOutline&&e.count>=40&&(e.visible=!1)}}}if(this.flankCumulusMesh.visible){for(let t=0;t<this.flankSeeds.length;t++){let n=this.flankSeeds[t],r=b(n.wz-e.z*.16,960)-220,i=this.currentActId===3&&e.y>65?n.wy+(e.y-65)*.45:n.wy;this.dummy.position.set(n.wx,i,r),this.dummy.rotation.set(0,n.rotY,0),this.dummy.scale.set(n.sx,n.sy,n.sz),this.dummy.updateMatrix(),this.flankCumulusMesh.setMatrixAt(t,this.dummy.matrix)}this.flankCumulusMesh.instanceMatrix.needsUpdate=!0}let r=this.seaBillowSeeds.length;for(let t=0;t<r;t++){let i=this.seaBillowSeeds[t];if(this.currentActId===0||this.currentActId===1){let e=t/r*Math.PI*2,n=390+t%4*85,a=Math.cos(e)*n,o=Math.sin(e)*n-180;Math.abs(a)<95&&o<0&&(a=(a>=0?1:-1)*105),this.dummy.position.set(a,-3.5+t%3*2.5,o),this.dummy.rotation.set(0,e+Math.PI*.5,0),this.dummy.scale.set(i.sx*1.2,i.sy*.85,i.sz)}else if(this.currentActId===2){let r=b(i.wx-e.x*.4,680),a=b(i.wz-e.z*.4,760)-200,o=Math.max(58,e.y+38+t%6*7.5),s=n.s>3480&&Math.hypot(r,a)<120?.001:1;this.dummy.position.set(r,o,a),this.dummy.rotation.set(Math.PI,i.rotY,0),this.dummy.scale.set(i.sx*1.3*s,i.sy*1.05*s,i.sz*1.3*s)}else{let t=b(i.wx-e.x,680),n=b(i.wz-e.z,760)-240;this.dummy.position.set(t,i.wy,n),this.dummy.rotation.set(0,i.rotY,0),this.dummy.scale.set(i.sx,i.sy,i.sz)}this.dummy.updateMatrix(),this.seaBillowsMesh.setMatrixAt(t,this.dummy.matrix)}this.seaBillowsMesh.instanceMatrix.needsUpdate=!0}dispose(){this.cumulusGeo?.dispose(),this.billowGeo?.dispose(),this.fullSeaCarpetMesh?.geometry.dispose(),this.horizonSeaCarpetMesh?.geometry.dispose(),this.cloudMat?.dispose(),this.seaCarpetMat?.dispose()}};export{x as CloudSystem};