(function(){"use strict";var z=window.THREE,q=-42,H=-144,d=.5,f=160,h=328,w=12,$=1,D=f*h,O=f*w,cr=D*w,gr=1.25,Na=6,Ja={floor:.16,coverFloor:.25,vref:.5,gamma:.7,lateral:3.2,mouthSq:.5,bounce:.6,emit:.22,emitCap:.2,offset:.35,aoComp:.4,recess:.88,tintShade:.2,tintBounce:.5,tintRef:8},N=Ja;function Qa(o,u){u===void 0&&(u=N.floor);var v=o/N.vref;return v>1&&(v=1),v<0&&(v=0),u+(1-u)*Math.pow(v,N.gamma)}function $a(o){return o*(1-N.mouthSq)+o*o*N.mouthSq}function mt(o){var u=new Uint8Array(D),v=o.roads||[];return v.forEach(function(r){for(var t=r.width/2,a=Math.min(r.x1,r.x2)-t,l=Math.max(r.x1,r.x2)+t,e=Math.min(r.z1,r.z2)-t,i=Math.max(r.z1,r.z2)+t,n=Math.max(0,Math.floor((a-q)/d)),x=Math.min(f-1,Math.floor((l-q)/d)),S=Math.max(0,Math.floor((e-H)/d)),s=Math.min(h-1,Math.floor((i-H)/d)),M=S;M<=s;M++)for(var y=n;y<=x;y++){var G=q+(y+.5)*d,V=H+(M+.5)*d;G>=a&&G<=l&&V>=e&&V<=i&&(u[M*f+y]=1)}}),!v.length&&o.blocks&&(u.fill(1),o.blocks.forEach(function(r){for(var t=Math.max(0,Math.floor((r.z1-H)/d));t<Math.min(h,Math.ceil((r.z2-H)/d));t++)for(var a=Math.max(0,Math.floor((r.x1-q)/d));a<Math.min(f,Math.ceil((r.x2-q)/d));a++)u[t*f+a]=0})),u}function pt(o,u){for(var v=u.elements,r=!0,t=0;t<16;t++)if(v[t]!==(t%5===0?1:0)){r=!1;break}if(r&&!o.isInterleavedBufferAttribute&&o.array instanceof Float32Array&&!o.normalized)return o.array;for(var a=o.count,l=new Float32Array(a*3),e=new z.Vector3,i=0;i<a;i++)e.fromBufferAttribute(o,i),r||e.applyMatrix4(u),l[i*3]=e.x,l[i*3+1]=e.y,l[i*3+2]=e.z;return l}function dt(o,u,v,r,t,a,l,e,i){o.updateMatrixWorld(!0);var n=d/2,x=f*2,S=h*2;o.traverse(function(s){if(!(!s.isMesh||s.isInstancedMesh||s.isSkinnedMesh||!s.geometry)){var M=Array.isArray(s.material)?s.material[0]:s.material,y=s.geometry,G=y.attributes.position,V=s.name||"";if(!(!G||G.itemSize!==3||!G.count)){var tr=/glow/i.test(V);if(!(!tr&&(!M||M.transparent&&!M.alphaTest||/wire|contact/i.test(V)))){var R=pt(G,s.matrixWorld),E=G.count,m;if(i.meshes++,i.verts+=E,tr){var C=y.attributes.color,A=Math.max(1,Math.ceil(E/2e4)),vr=M&&M.color?M.color:null;for(m=0;m<E;m+=A){var er=C?.2126*C.getX(m)+.7152*C.getY(m)+.0722*C.getZ(m):1;vr&&(er*=.2126*vr.r+.7152*vr.g+.0722*vr.b),er>.05&&l.push(R[m*3],R[m*3+1],R[m*3+2],er*.05*A)}return}var L=M.vertexColors&&y.attributes.color&&y.attributes.color.itemSize>=3?y.attributes.color:null,Mr=M.color?M.color.r:1,ur=M.color?M.color.g:1,X=M.color?M.color.b:1;for(m=0;m<E;m++){var Y=R[m*3+1],k=R[m*3],b=R[m*3+2];if(Y>.3&&Y<4.5){var J=Math.floor((k-q)/d),Z=Math.floor((b-H)/d);if(J>=0&&Z>=0&&J<f&&Z<h){var P=Z*f+J;e.r[P]+=(L?L.getX(m):1)*Mr,e.g[P]+=(L?L.getY(m):1)*ur,e.b[P]+=(L?L.getZ(m):1)*X,e.n[P]++}}if(!(Y<1))for(var U=-.12;U<.2;U+=.24){var _=Math.floor((b+U-H)/d);if(!(_<0||_>=h))for(var j=-.12;j<.2;j+=.24){var Q=Math.floor((k+j-q)/d);if(!(Q<0||Q>=f)){var Br=_*f+Q;!u[Br]&&Y>v[Br]&&(v[Br]=Y)}}}}var rr=y.index?y.index.array:null,mr=Math.floor(rr?y.index.count/3:E/3);i.tris+=mr;for(var K=0;K<mr;K++){var wr=rr?rr[K*3]:K*3,yr=rr?rr[K*3+1]:K*3+1,Vr=rr?rr[K*3+2]:K*3+2,pr=R[wr*3+1],Ar=R[yr*3+1],Fr=R[Vr*3+1];if(!(pr<2||Ar<2||Fr<2||pr>12||Ar>12||Fr>12)){var p=R[wr*3],dr=R[wr*3+2],Sr=R[yr*3],Cr=R[yr*3+2],ar=R[Vr*3],T=R[Vr*3+2],F=Math.min(p,Sr,ar),_r=Math.max(p,Sr,ar),Wr=Math.min(dr,Cr,T),Qr=Math.max(dr,Cr,T);if(!(_r-F<.12||Qr-Wr<.12)){var Dr=Sr-p,Hr=Ar-pr,Kr=Cr-dr,Er=ar-p,Tr=Fr-pr,Lr=T-dr,$r=Hr*Lr-Kr*Tr,Or=Kr*Er-Dr*Lr,kr=Dr*Tr-Hr*Er;if(!(Or*Or<.36*($r*$r+Or*Or+kr*kr))){var Nr=(Cr-T)*(p-ar)+(ar-Sr)*(dr-T);if(!(Math.abs(Nr)<1e-8))for(var Rr=1/Nr,Pr=Math.min(pr,Ar,Fr),br=Math.max(pr,Ar,Fr),jr=Math.max(0,Math.ceil((F-q)/n-.5)),va=Math.min(x-1,Math.floor((_r-q)/n-.5)),zr=Math.max(0,Math.ceil((Wr-H)/n-.5)),qr=Math.min(S-1,Math.floor((Qr-H)/n-.5)),or=zr;or<=qr;or++)for(var fr=H+(or+.5)*n,hr=jr;hr<=va;hr++){var Ur=q+(hr+.5)*n,I=((Cr-T)*(Ur-ar)+(ar-Sr)*(fr-T))*Rr;if(!(I<-1e-5)){var B=((T-dr)*(Ur-ar)+(p-ar)*(fr-T))*Rr;if(!(B<-1e-5||I+B>1+1e-5)){var W=(or>>1)*f+(hr>>1);u[W]&&(a[W]|=1<<((or&1)<<1|hr&1),Pr<r[W]&&(r[W]=Pr),br>t[W]&&(t[W]=br))}}}}}}}}}}})}var la=new Float32Array(Math.max(f,w,h));function Xr(o,u,v,r,t){var a,l=0;for(a=0;a<r;a++)la[a]=o[u+a*v];for(a=0;a<=t&&a<r;a++)l+=la[a];for(a=0;a<r;a++)o[u+a*v]=l,a+t+1<r&&(l+=la[a+t+1]),a-t>=0&&(l-=la[a-t])}function ir(o,u,v){var r,t,a;if(!(v<=0))if(u===0)for(t=0;t<h;t++)for(a=0;a<w;a++)Xr(o,a*f+t*O,1,f,v);else if(u===1)for(t=0;t<h;t++)for(r=0;r<f;r++)Xr(o,r+t*O,f,w,v);else for(a=0;a<w;a++)for(r=0;r<f;r++)Xr(o,r+a*f,O,h,v)}var xr=8,Jr=2;function gt(o,u){for(var v=o.lightGrid,r=o.bounds,t=(r.x2-r.x1)/f,a=(r.z2-r.z1)/h,l=f*(w+xr),e=new Uint8Array(l*h*4),i=new Float32Array(D),n=[],x=new Float32Array(xr),S=0;S<8;S++)n.push([Math.cos(S*Math.PI/4),Math.sin(S*Math.PI/4)]);function s(b,J){var Z=Math.floor((b-r.x1)/v.pitch),P=Math.floor((J-r.z1)/v.pitch);return Z<0||Z>=v.width||P<0||P>=v.depth?0:v.height[P*v.width+Z]}v.lamps.forEach(function(b){for(var J=(b[0]-r.x1)/t-.5,Z=(b[1]-r.z1)/a-.5,P=Math.max(0,Math.floor(Z)-4);P<=Math.min(h-1,Z+4);P++)for(var U=Math.max(0,Math.floor(J)-2);U<=Math.min(f-1,J+2);U++){var _=(U-J)*t,j=(P-Z)*a;i[P*f+U]+=Math.max(0,1-(_*_+j*j)/10)}});for(var M=0;M<h;M++){e.set(u.subarray(M*O*4,(M+1)*O*4),M*l*4);for(var y=0;y<f;y++){var G=r.x1+(y+.5)*t,V=r.z1+(M+.5)*a,tr=s(G,V),R=Math.min(1.3,i[M*f+y]);x.fill(0);for(var E=0;E<n.length;E++)for(var m=n[E],C=0,A=1.2;A<26&&C<xr;A*=1.65)for(var vr=s(G+m[0]*A,V+m[1]*A);C<xr&&vr>(C+.5)*Jr;){var er=vr-(C+.5)*Jr;x[C++]+=er*er/(A*A+er*er)}for(var L=0;L<xr;L++){var Mr=(L+.5)*Jr,ur=x[L]/n.length,X=1-.67*ur,Y=R*(L===0?.19:L===1?.26:L===2?.045:0);tr>Mr&&(X*=.83);var k=(M*l+(w+L)*f+y)*4;e[k]=Math.min(255,204*(X+Y)),e[k+1]=Math.min(255,204*(X*(1+.035*ur)+Y*.72)),e[k+2]=Math.min(255,204*(X*(1+.11*ur)+Y*.42)),e[k+3]=Math.round(255*Math.pow(X,1.15))}}}return e}function xt(o){var u=performance.now(),v={meshes:0,verts:0,tris:0,glow:0,covered:0},r,t,a,l,e,i,n,x,S=mt(o),s=new Float32Array(D),M=new Float32Array(D).fill(99),y=new Float32Array(D),G=new Uint8Array(D),V=[];for(r=0;r<D;r++)s[r]=S[r]?0:-1;var tr={r:new Float32Array(D),g:new Float32Array(D),b:new Float32Array(D),n:new Float32Array(D)};o.group&&dt(o.group,S,s,M,y,G,V,tr,v);var R=performance.now(),E=tr.r,m=tr.g,C=tr.b,A=tr.n;for(r=0;r<D;r++)if(A[r]){var vr=E[r]/A[r],er=m[r]/A[r],L=C[r]/A[r],Mr=.2126*vr+.7152*er+.0722*L;if(!(Mr>.03)){E[r]=m[r]=C[r]=A[r]=0;continue}var ur=Math.min(1,Mr);E[r]=Math.min(1.8,Math.max(.4,vr/Mr))*ur,m[r]=Math.min(1.8,Math.max(.4,er/Mr))*ur,C[r]=Math.min(1.8,Math.max(.4,L/Mr))*ur,A[r]=ur}for([E,m,C,A].forEach(function(nr){for(a=0;a<h;a++)Xr(nr,a*f,1,f,4);for(t=0;t<f;t++)Xr(nr,t,f,h,4)}),v.tinted=0,r=0;r<D;r++){var X=A[r]>.001?Math.min(1,A[r]/N.tintRef):0;if(X>0){var Y=E[r]/A[r],k=m[r]/A[r],b=C[r]/A[r],J=.2126*Y+.7152*k+.0722*b;Y/=J,k/=J,b/=J,E[r]=1+(Y-1)*X,m[r]=1+(k-1)*X,C[r]=1+(b-1)*X,Math.abs(Y-1)+Math.abs(k-1)+Math.abs(b-1)>.15&&X>.5&&v.tinted++}else E[r]=m[r]=C[r]=1}for(var Z=0,P=1;P&&Z<80;Z++)for(P=0,a=0;a<h;a++)for(t=0;t<f;t++)if(r=a*f+t,!(S[r]||s[r]>=0)){var U=-1;t>0&&!S[r-1]&&s[r-1]>U&&(U=s[r-1]),t<f-1&&!S[r+1]&&s[r+1]>U&&(U=s[r+1]),a>0&&!S[r-f]&&s[r-f]>U&&(U=s[r-f]),a<h-1&&!S[r+f]&&s[r+f]>U&&(U=s[r+f]),U>=0&&(s[r]=U,P=1)}var _=new Uint8Array(D),j=new Float32Array(D),Q=new Float32Array(D),Br=Na;for(r=0;r<D;r++){!S[r]&&s[r]<0&&(s[r]=7.5);var rr=G[r];n=(rr&1)+(rr>>1&1)+(rr>>2&1)+(rr>>3&1),_[r]=n,Q[r]=n?(M[r]+y[r])/2:-1,j[r]=S[r]?n>=2?y[r]:0:s[r],j[r]>Br&&(Br=j[r])}for(var mr=8,K=12,wr=mr*K,yr=new Int32Array(wr*2),Vr=new Float32Array(wr),pr=new Float32Array(wr),Ar=new Float32Array(wr),Fr=new Uint8Array(mr),p=0;p<mr;p++)for(n=0;n<K;n++){var dr=p*Math.PI/4,Sr=.5*Math.pow(1.4,n),Cr=Math.round(Math.cos(dr)*Sr/d),ar=Math.round(Math.sin(dr)*Sr/d);i=p*K+n,yr[i*2]=Cr,yr[i*2+1]=ar,Vr[i]=1/(Math.hypot(Cr,ar)*d)}var T=new Float32Array(cr),F=new Uint8Array(cr);for(a=0;a<h;a++)for(t=0;t<f;t++){if(r=a*f+t,!S[r]){for(l=0;l<w;l++)(l+.5)*$>=s[r]&&(e=t+l*f+a*O,F[e]=2,T[e]=1);continue}var _r=0;for(p=0;p<mr;p++){var Wr=p*K,Qr=0,Dr=0;for(n=0;n<K;n++){i=Wr+n;var Hr=t+yr[i*2],Kr=a+yr[i*2+1],Er=Hr<0||Kr<0||Hr>=f||Kr>=h?Na:j[Kr*f+Hr];Er>_r&&(_r=Er),Er>Qr&&(pr[Wr+Dr]=Er,Ar[Wr+Dr]=Vr[i],Qr=Er,Dr++)}Fr[p]=Dr}for(l=0;l<w;l++){x=(l+.5)*$,e=t+l*f+a*O,F[e]=_[r]>=2&&x>=Q[r]?3:1;var Tr=1;if(x<_r){for(Tr=0,p=0;p<mr;p++){var Lr=0,$r=p*K;for(n=0;n<Fr[p];n++){var Or=pr[$r+n]-x;if(Or>0){var kr=Or*Ar[$r+n];kr>Lr&&(Lr=kr)}}Tr+=1/(1+Lr*Lr)}Tr/=mr}_[r]&&x<Q[r]&&(Tr*=1-.25*_[r]),T[e]=Tr}}var Nr=16,Rr=32,Pr=new Int32Array(Nr*Rr*2);for(p=0;p<Nr;p++)for(n=1;n<=Rr;n++){var br=p*Math.PI*2/Nr;i=(p*Rr+n-1)*2,Pr[i]=Math.round(Math.cos(br)*n),Pr[i+1]=Math.round(Math.sin(br)*n)}for(a=0;a<h;a++)for(t=0;t<f;t++)if(r=a*f+t,!(!S[r]||_[r]<2)){for(l=0;l<w&&(x=(l+.5)*$,!(x>=Q[r]));l++){v.covered++;var jr=0;for(p=0;p<Nr;p++){var va=M[r];for(n=1;n<=Rr;n++){i=(p*Rr+n-1)*2;var zr=t+Pr[i],qr=a+Pr[i+1];if(zr<0||qr<0||zr>=f||qr>=h)break;var or=qr*f+zr,fr=va-x,hr=n*d-.25;if(!S[or]){x>=s[or]&&fr>0&&(jr+=$a(fr/Math.sqrt(fr*fr+hr*hr)));break}if(_[or]>=2&&x<Q[or]){va=M[or];continue}fr>0&&(jr+=$a(fr/Math.sqrt(fr*fr+hr*hr))*T[zr+l*f+qr*O]);break}}e=t+l*f+a*O,T[e]+=N.lateral*jr/Nr}var Ur=Math.ceil(Q[r]/$-.5);Ur>0&&Ur<w&&(Ur+.5)*$-Q[r]<.75&&(T[t+Ur*f+a*O]=T[t+(Ur-1)*f+a*O])}var I=new Float32Array(cr),B=new Float32Array(cr);for(e=0;e<cr;e++)F[e]&&(I[e]=T[e],B[e]=1);for(ir(I,0,1),ir(B,0,1),ir(I,2,1),ir(B,2,1),e=0;e<cr;e++)F[e]&&B[e]>0&&(T[e]=I[e]/B[e]);var W=new z.Vector3(.56,.9,.38);o.sun&&o.sun.target&&W.copy(o.sun.position).sub(o.sun.target.position),W.normalize();var ua=Math.hypot(W.x,W.z),Ct=ua>.001?W.y/ua:1e3,Da=40,ha=new Int32Array(Da*2);for(n=1;n<=Da;n++)ha[(n-1)*2]=Math.round(W.x/Math.max(ua,.001)*n),ha[(n-1)*2+1]=Math.round(W.z/Math.max(ua,.001)*n);for(I.fill(0),B.fill(0),a=0;a<h;a++)for(t=0;t<f;t++)for(r=a*f+t,l=0;l<w;l++){e=t+l*f+a*O;var La=F[e];if(!(!La||La===3)){if(B[e]=1,La===2){I[e]=W.y>.05?1:0;continue}x=(l+.5)*$;var Gr=W.y>.05?1:0;if(Gr&&_[r]&&x<Q[r]&&(Gr=1-.25*_[r]),Gr>0)for(n=1;n<=Da;n++){var Oa=x+Ct*n*d;if(Oa>Br)break;var Pa=t+ha[(n-1)*2],Ia=a+ha[(n-1)*2+1];if(Pa<0||Ia<0||Pa>=f||Ia>=h){Oa<Na&&(Gr=0);break}if(j[Ia*f+Pa]>Oa){Gr=0;break}}I[e]=Gr}}for(ir(I,0,4),ir(B,0,4),ir(I,2,4),ir(B,2,4),ir(I,1,4),ir(B,1,4),e=0;e<cr;e++)I[e]=B[e]>0?I[e]/B[e]:0;B.fill(0);var sa=2.5,ca=Math.ceil(sa/d),ja=Math.ceil(sa/$);for(v.glow=V.length/4,i=0;i<V.length;i+=4)for(var rt=V[i],at=V[i+1],tt=V[i+2],Et=V[i+3],Tt=Math.floor((rt-q)/d),Nt=Math.floor((tt-H)/d),Rt=Math.floor(at/$),Va=-ca;Va<=ca;Va++){var Ma=Nt+Va;if(!(Ma<0||Ma>=h))for(var _a=-ja;_a<=ja;_a++){var ma=Rt+_a;if(!(ma<0||ma>=w))for(var Wa=-ca;Wa<=ca;Wa++){var pa=Tt+Wa;if(!(pa<0||pa>=f)&&(e=pa+ma*f+Ma*O,F[e]===1)){var et=q+(pa+.5)*d-rt,ot=(ma+.5)*$-at,ft=H+(Ma+.5)*d-tt,nt=Math.sqrt(et*et+ot*ot+ft*ft);if(nt<sa){var it=1-nt/sa;B[e]+=Et*it*it}}}}}var c=new Uint8Array(cr*4);function Yr(nr,Aa){return nr=Math.round(nr/Aa*255),nr<0?0:nr>255?255:nr}for(a=0;a<h;a++)for(l=0;l<w;l++)for(t=0;t<f;t++)if(e=t+l*f+a*O,!!F[e]){r=a*f+t;var Ut=F[e]===1&&_[r]>=2&&(l+.5)*$<Q[r],ra=F[e]===2?1:Qa(T[e],Ut?N.coverFloor:N.floor),aa=1-ra,Ha=N.bounce*I[e]*aa,Ka=Math.min(N.emitCap,N.emit*B[e])*aa,da=e*4,za=N.tintShade*aa,qa=N.tintBounce;c[da]=Yr(ra*(1+.04*aa)*(1+(E[r]-1)*za)+Ha*1.08*(1+(E[r]-1)*qa)+Ka,gr),c[da+1]=Yr(ra*(1+(m[r]-1)*za)+Ha*.92*(1+(m[r]-1)*qa)+Ka*.97,gr),c[da+2]=Yr(ra*(1-.08*aa)*(1+(C[r]-1)*za)+Ha*.7*(1+(C[r]-1)*qa)+Ka*.9,gr),c[da+3]=Yr(Math.pow(ra,1.25),1)}E=m=C=A=tr=null,I=B=T=null;for(var ga=0;ga<6;ga++){var ta=10+ga,Bt=ga?N.recess:1;for(a=0;a<h;a++)for(l=0;l<w;l++)for(t=0;t<f;t++)if(e=t+l*f+a*O,!F[e]){var ea=0,oa=0,fa=0,na=0,Zr=0,g;if(g=e-1,t>0&&F[g]&&F[g]!==ta&&(ea+=c[g*4],oa+=c[g*4+1],fa+=c[g*4+2],na+=c[g*4+3],Zr++),g=e+1,t<f-1&&F[g]&&F[g]!==ta&&(ea+=c[g*4],oa+=c[g*4+1],fa+=c[g*4+2],na+=c[g*4+3],Zr++),g=e-O,a>0&&F[g]&&F[g]!==ta&&(ea+=c[g*4],oa+=c[g*4+1],fa+=c[g*4+2],na+=c[g*4+3],Zr++),g=e+O,a<h-1&&F[g]&&F[g]!==ta&&(ea+=c[g*4],oa+=c[g*4+1],fa+=c[g*4+2],na+=c[g*4+3],Zr++),!!Zr){var xa=e*4,wa=Bt/Zr;c[xa]=Math.round(ea*wa),c[xa+1]=Math.round(oa*wa),c[xa+2]=Math.round(fa*wa),c[xa+3]=Math.round(na*wa),F[e]=ta}}}var lt=Qa(N.vref*.5);for(e=0;e<cr;e++)F[e]||(c[e*4]=c[e*4+1]=c[e*4+2]=Yr(lt,gr),c[e*4+3]=Yr(Math.pow(lt,1.25),1));var sr=o.city&&o.city.lightGrid&&o.city.bounds,ya=sr?w+xr:w;sr&&(c=gt(o.city,c));function Dt(nr,Aa,Ga){var Fa=sr&&Ga<H,Sa=Fa?(nr-sr.x1)*f/(sr.x2-sr.x1):(nr-q)/d,Ca=Fa?(Ga-sr.z1)*h/(sr.z2-sr.z1):(Ga-H)/d,Ea=Fa?w+Math.max(0,Aa/Jr-.5):Aa/$-.5;Sa=Math.min(f-1,Math.max(0,Sa-.5)),Ca=Math.min(h-1,Math.max(0,Ca-.5)),Ea=Math.min((Fa?ya:w)-1,Math.max(0,Ea));var Ya=Math.floor(Sa),Za=Math.floor(Ea),Xa=Math.floor(Ca),Lt=Math.min(f-1,Ya+1),Ot=Math.min(ya-1,Za+1),Pt=Math.min(h-1,Xa+1),vt=Sa-Ya,ut=Ea-Za,ht=Ca-Xa,ia=[0,0,0,0];return[[Ya,1-vt],[Lt,vt]].forEach(function(st){[[Za,1-ut],[Ot,ut]].forEach(function(ct){[[Xa,1-ht],[Pt,ht]].forEach(function(Mt){for(var It=st[1]*ct[1]*Mt[1],Vt=(st[0]+(ct[0]+Mt[0]*ya)*f)*4,Ta=0;Ta<4;Ta++)ia[Ta]+=c[Vt+Ta]*It})})}),{r:ia[0]/255*gr,g:ia[1]/255*gr,b:ia[2]/255*gr,spec:ia[3]/255}}return v.scanMs=Math.round(R-u),v.ms=Math.round(performance.now()-u),v.bytes=c.length,{data:c,sample:Dt,stats:v,bounds:sr,layers:ya}}var lr=null,ka=new WeakMap,wt="|streetLF2",Ir="#include <common>",Ra="#include <project_vertex>",Ua="#include <lights_fragment_end>",yt=`
varying vec3 vLfW;
uniform highp sampler3D lfTex;
uniform vec3 lfBox;
uniform vec3 lfInv;
uniform vec4 lfCtl;`;function At(o){var u=w.toFixed(1),v=(w+xr).toFixed(1);return["","{","  vec3 lfNw = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );","  vec3 lfP = vLfW + lfNw * lfCtl.z;","  vec3 lfUV = (lfP - lfBox) * lfInv;","  if (lfNorth.z > 0.0) {","    lfUV.y = clamp(lfUV.y * "+u+", 0.5, "+(w-.5)+") / "+v+";","    if (lfP.z < lfBox.z) {","      lfUV.xz = (lfP.xz - lfNorth.xy) * lfNorth.zw;","      lfUV.y = ("+u+" + clamp(lfP.y / "+Jr.toFixed(1)+", 0.5, "+(xr-.5)+")) / "+v+";","    }","  }","  vec4 lfS = texture(lfTex, lfUV);","  vec3 lfD = mix( vec3( 1.0 ), lfS.rgb * "+gr.toFixed(2)+", lfCtl.x );",o?"  lfD *= mix( 1.0, inversesqrt( max( vAO, 0.25 ) ), lfCtl.y * lfCtl.x );":"","  float lfR = mix( 1.0, lfS.a, lfCtl.w );","  reflectedLight.indirectDiffuse *= lfD;","  reflectedLight.indirectSpecular *= lfR;","  #ifdef USE_CLEARCOAT","  clearcoatSpecularIndirect *= lfR;","  #endif","  #ifdef USE_SHEEN","  sheenSpecularIndirect *= lfR;","  #endif","}"].join(`
`)}function Ft(o){var u=o.vertexShader,v=o.fragmentShader;if(v.indexOf("lfTex")>=0)return!0;if(u.indexOf(Ir)<0||u.indexOf(Ra)<0||v.indexOf(Ir)<0||v.indexOf(Ua)<0)return!1;var r=v.indexOf("reflectedLight.indirectDiffuse *= vAO")>=0;return o.vertexShader=u.replace(Ir,Ir+`
varying vec3 vLfW;`).replace(Ra,Ra+`
vLfW = ( mvPosition.xyz - viewMatrix[ 3 ].xyz ) * mat3( viewMatrix );`),o.fragmentShader=v.replace(Ir,Ir+yt+`
uniform vec4 lfNorth;`).replace(Ua,Ua+At(r)),o.uniforms.lfNorth=lr.lfNorth,o.uniforms.lfTex=lr.lfTex,o.uniforms.lfBox=lr.lfBox,o.uniforms.lfInv=lr.lfInv,o.uniforms.lfCtl=lr.lfCtl,!0}function St(o){return!!o&&!o.isShaderMaterial&&!(o.userData&&o.userData.noStreetLight)&&!!(o.isMeshStandardMaterial||o.isMeshLambertMaterial||o.isMeshPhongMaterial||o.isMeshToonMaterial)}function Ba(o){if(!St(o))return!1;var u=o.onBeforeCompile;if(ka.get(o)===u)return!1;var v=Object.prototype.hasOwnProperty.call(o,"customProgramCacheKey")?o.customProgramCacheKey:null,r=v&&v._lfBase!==void 0?v._lfBase:v,t=function(l,e){var i=this||o;typeof u=="function"&&u.call(i,l,e);var n=Ft(l);i.userData&&(i.userData.streetLit=n)},a=function(){return(r?r.call(this):String(u))+wt};return a._lfBase=r,o.onBeforeCompile=t,o.customProgramCacheKey=a,ka.set(o,t),o.needsUpdate=!0,!0}function ba(o){if(!o||!lr)return 0;if(o.isMaterial)return Ba(o)?1:0;var u=0;return typeof o.traverse!="function"?0:(o.traverse(function(v){var r=v.material;if(r)if(Array.isArray(r))for(var t=0;t<r.length;t++)Ba(r[t])&&u++;else Ba(r)&&u++}),u)}window.installStreetLightField=function(o,u,v){var r={ok:!1,patch:function(){return 0},setStrength:function(){},sample:null,texture:null,uniforms:null,stats:{}};try{if(!z||!z.Data3DTexture)throw new Error("THREE.Data3DTexture unavailable");if(!u)throw new Error("no world");N=Object.assign({},Ja,v||{});var t=xt(u),a=new z.Data3DTexture(t.data,f,t.layers,h),l=t.bounds;a.format=z.RGBAFormat,a.type=z.UnsignedByteType,a.magFilter=a.minFilter=z.LinearFilter,a.generateMipmaps=!1,a.wrapS=a.wrapT=a.wrapR=z.ClampToEdgeWrapping,a.unpackAlignment=1,a.name="streetLightField",a.needsUpdate=!0,lr={lfTex:{value:a},lfNorth:{value:l?new z.Vector4(l.x1,l.z1,1/(l.x2-l.x1),1/(l.z2-l.z1)):new z.Vector4(0,0,0,0)},lfBox:{value:new z.Vector3(q,0,H)},lfInv:{value:new z.Vector3(1/(f*d),1/(w*$),1/(h*d))},lfCtl:{value:new z.Vector4(1,N.aoComp,N.offset,1)}},r.ok=!0,r.texture=a,r.uniforms=lr,r.sample=t.sample,r.stats=t.stats,r.patch=ba,r.setStrength=function(i){lr.lfCtl.value.x=i,lr.lfCtl.value.w=i};var e=[["forecourt",0,4,.8,1.25],["covered passage",0,-15,0,.42],["blue shutter lane",-18,-32,.45,.9],["open ground",8,-127,.85,1.25]];r.stats.check=e.map(function(i){var n=t.sample(i[1],1,i[2]),x=.2126*n.r+.7152*n.g+.0722*n.b;return{name:i[0],lum:+x.toFixed(3),ok:x>=i[3]&&x<=i[4]}}),r.stats.landmarks=(u.landmarks||[]).map(function(i){var n=t.sample(i.x,1,i.z);return{name:i.name,rgb:[+n.r.toFixed(2),+n.g.toFixed(2),+n.b.toFixed(2)],spec:+n.spec.toFixed(2)}}),r.stats.patched=ba(o),console.log("lightfield.js: baked in "+r.stats.ms+" ms (scan "+r.stats.scanMs+" ms, "+r.stats.tris+" tris, "+r.stats.covered+" covered voxels, "+r.stats.glow+" emitter pts, "+r.stats.tinted+" wall-tinted cells), patched "+r.stats.patched+" materials")}catch(i){console.warn("lightfield.js: field disabled ("+(i&&i.message||i)+")"),r.ok=!1,r.patch=function(){return 0},r.error=String(i&&i.message||i)}return window.streetLightField=r,r}})();

;
(function(){"use strict";var u=window.THREE;if(!u)return;var z=1983,W=793,Z=1170,oe=1580,se=991.5,le=396.5,ge=.5515,Le=991.5,j=330,ce=.82,xe=Math.cos(ge),K=Math.sin(ge);function L(e,t,o){return e<t?t:e>o?o:e}function r(e,t,o){var a=L((o-e)/(t-e),0,1);return a*a*(3-2*a)}function A(e,t){return e=+e,isFinite(e)?e:t}function ee(e,t,o,a){return e+(t-e)*(1-Math.exp(-o*a))}var C=u.Vector3,a0=-.48,Ze=-.6,je=.14,Ke=.35,te=-1.02;function we(e,t){var o=(e-se)/800,a=.82-.06*o*o-.3*r(430,1e3,t),n=((e-200)*(e-200)+(t-430)*(t-430))/25600,c=((e-1790)*(e-1790)+(t-440)*(t-440))/25600;a-=.035*(Math.exp(-n)+Math.exp(-c));var s=Math.hypot(e-Le,t-j),v=1-r(240,300,s);return Math.max(.4,a+(ce-a)*v)}function Q(e,t,o,a){var n=(e-se)/Z*o,c=-(t-le)/oe*o,s=-o;return a.set(n,c*xe+s*K,-c*K+s*xe),a}function Qe(e,t){var o=e.y*K+e.z*xe,a=e.y*xe-e.z*K,n=-o;return n<.02?(t[0]=-1e4,t[1]=-1e4,t[2]=n,t):(t[0]=se+e.x/n*Z,t[1]=le-a/n*oe,t[2]=n,t)}function Te(e){var t=(e-991)/560;return 596+18*t*t}function _e(e,t){return e>=370&&e<=1610&&t>=Te(e)-4}function Be(e,t){return 1-r(400,440,e)*(1-r(1545,1585,e))*r(Te(e)-14,Te(e)+14,t)}function Ie(e,t){return r(1600,1660,e)*(1-r(520,600,t))}function J(e){return 1-.65*r(.04,.34,e)-.35*r(.34,.8,e)}function ke(e,t){return Ze+je*Math.min(0,t-a0)+Ke*e*e}function f(e,t){var o=te/e.y,a=.05,n,c;if(o*e.z-ke(o*e.x,te)>0)return t.set(o*e.x,te,o*e.z);for(c=0;c<32;c++)n=.5*(a+o),n*e.z-ke(n*e.x,n*e.y)>0?a=n:o=n;return t.set(o*e.x,o*e.y,o*e.z)}function Je(e,t,o,a){var n=e.dot(e),c=e.dot(o),s=-t.dot(o),v=-t.dot(e),S=Math.max(n-c*c,1e-6);return a[0]=(c*s-v)/S,a[1]=(n*s-c*v)/S,a}function Ve(e){var t=Q(e<0?75:1880,e<0?640:610,.68,new C),o=Q(e<0?55:1925,W,.64,new C);return{side:e,A:t,u:o.sub(t).normalize()}}function ze(e){var t=110,o=[],a,n,c=0;for(a=0;a<=60;a++)o.push(W*a/60);for(a=1;a<=40;a++)o.push(W+1907*Math.pow(a/40,1.5));var s=(t+1)*o.length,v=new Float32Array(s*3),S=new Float32Array(s*2),w=new Float32Array(s),T=new Float32Array(s),M=new Float32Array(s),h=new C,m=new C,x=[0,0];for(a=0;a<o.length;a++){var y=o[a];for(n=0;n<=t;n++,c++){var k=z*n/t,_,Y=0,I=0;if(y>W+.01||_e(k,y))f(Q(k,y,1,m),h),I=1,_=y>W+.01?0:Be(k,y);else{var X=we(k,y);_=Be(k,y),Y=Ie(k,y);var N=k<260&&y>540?e[0]:k>1720&&y>520?e[1]:null;if(N){Je(Q(k,y,1,m),N.A,N.u,x);var D=r(N.side<0?540:520,640,y);X+=(L(x[0],.35,1)-X)*D,_+=(J(Math.max(0,x[1])+.02)-_)*D}Q(k,y,X,h)}v[c*3]=h.x,v[c*3+1]=h.y,v[c*3+2]=h.z,S[c*2]=k,S[c*2+1]=y,w[c]=_,T[c]=Y,M[c]=I}}var G=[];for(a=0;a<o.length-1;a++)for(n=0;n<t;n++){var fe=a*(t+1)+n,De=fe+1,Se=fe+t+1,ye=Se+1;G.push(fe,Se,De,De,Se,ye)}var P=new u.BufferGeometry;return P.setAttribute("position",new u.BufferAttribute(v,3)),P.setAttribute("aPix",new u.BufferAttribute(S,2)),P.setAttribute("aw",new u.BufferAttribute(w,1)),P.setAttribute("ag",new u.BufferAttribute(T,1)),P.setAttribute("aReg",new u.BufferAttribute(M,1)),P.setIndex(G),P}function $(e,t,o,a,n,c,s,v,S){for(var w=t.distanceTo(o),T=S?1:0;T<=c;T++){var M=T/c,h=s+w*M,m=a+(n-a)*M;e.push({c:t.clone().lerp(o,M),rx:m,ry:m,w:v(h),ct:0,arc:h})}return s+w}function ae(e,t,o,a,n,c,s,v,S){for(var w=t.clone(),T=v,M=1;M<=s;M++){var h=M/s,m=1-h,x=n+(c-n)*h,y=t.clone().multiplyScalar(m*m).addScaledVector(o,2*h*m).addScaledVector(a,h*h);T+=y.distanceTo(w),w=y,e.push({c:y,rx:x,ry:x,w:S(T),ct:0,arc:T})}return T}function Fe(e,t,o,a){var n=Math.sin(o),c=Math.cos(o),s=.5*(e.rx+e.ry);return{c:e.c.clone().addScaledVector(t,s*n),rx:Math.max(e.rx*c,1e-4),ry:Math.max(e.ry*c,1e-4),w:e.w,ct:a*n,arc:e.arc}}function ve(e,t,o,a){var n=[],c,s,v;if(o)for(c=e[0],s=c.c.clone().sub(e[1].c).normalize(),v=t;v>=1;v--)n.push(Fe(c,s,v/t*Math.PI/2,-1));if(n=n.concat(e),a)for(c=e[e.length-1],s=c.c.clone().sub(e[e.length-2].c).normalize(),v=1;v<=t;v++)n.push(Fe(c,s,v/t*Math.PI/2,1));return n}function ue(e,t,o,a,n){var c=e.pos.length/3,s=new C,v=new C,S=new C,w=new C,T=new C,M=[0,0,0],h,m;for(h=0;h<t.length;h++){var x=t[h];s.subVectors(t[Math.min(t.length-1,h+1)].c,t[Math.max(0,h-1)].c).normalize(),h===0?(v.copy(n).addScaledVector(s,-s.dot(n)),v.lengthSq()<1e-6&&v.set(1,0,0).addScaledVector(s,-s.x)):v.addScaledVector(s,-s.dot(v)),v.normalize(),S.crossVectors(s,v);var y=Math.sqrt(Math.max(0,1-x.ct*x.ct)),k=Math.PI*(x.rx+x.ry);for(m=0;m<=a;m++){var _=m/a*Math.PI*2,Y=Math.cos(_),I=Math.sin(_);w.copy(x.c).addScaledVector(v,Y*x.rx).addScaledVector(S,I*x.ry),T.copy(v).multiplyScalar(Y/x.rx).addScaledVector(S,I/x.ry).normalize().multiplyScalar(y).addScaledVector(s,x.ct).normalize(),e.pos.push(w.x,w.y,w.z),e.nor.push(T.x,T.y,T.z),Qe(w,M),e.pix.push(M[0],M[1]),e.mat.push(o),e.w.push(x.w),e.tc.push(m/a*k,x.arc)}}var X=a+1;for(h=0;h<t.length-1;h++)for(m=0;m<a;m++){var N=c+h*X+m,D=N+X;e.idx.push(N,N+1,D,D,N+1,D+1)}}function $e(e){var t={pos:[],nor:[],pix:[],mat:[],w:[],tc:[],idx:[]},o=new C(0,1,0),a,n;function c(){return 0}e.forEach(function(v){var S=v.A,w=v.u,T=v.side,M=S.clone().addScaledVector(w,-.02),h=S.clone().addScaledVector(w,.2),m=S.clone().addScaledVector(w,.3),x=new C(T*.27,-.3,.03),y=x.clone().sub(m).normalize(),k=m.clone().addScaledVector(w,-.045),_=m.clone().addScaledVector(y,.06);a=[],n=$(a,M,S,.054,.054,2,0,J,!1),$(a,S,h.clone().addScaledVector(w,.015),.054,.059,8,n,J,!0),ue(t,ve(a,4,!0,!1),T<0?0:1,22,o),a=[];var Y=h.clone().addScaledVector(w,-.005),I=h.clone().addScaledVector(w,.03);n=$(a,Y,I,.066,.069,3,.215,J,!1),n=$(a,I,k,.069,.062,4,n,J,!0),n=ae(a,k,m,_,.062,.066,6,n,J),$(a,_,x,.066,.075,8,n,J,!0),ue(t,ve(a,4,!1,!0),2,22,o)}),[-1,1].forEach(function(v){var S=new C(v*.15,-.74,.12),w=new C(v*.22,-.62,-.3),T=new C(v*.2,-.95,-.4);a=[],$(a,S,w,.088,.076,8,0,c,!1),ue(t,ve(a,5,!0,!0),3,22,o),a=[],$(a,w,T,.07,.06,6,0,c,!1),ue(t,ve(a,4,!0,!0),3,20,o),a=[];for(var M=new C(v*.2,-.983,-.36),h=new C(v*.2,-.983,-.6),m=0;m<=6;m++){var x=m/6;a.push({c:M.clone().lerp(h,x),rx:.042-.012*x*x,ry:.052-.008*x,w:0,ct:0,arc:.24*x})}ue(t,ve(a,4,!0,!0),4,20,o)});var s=new u.BufferGeometry;return s.setAttribute("position",new u.Float32BufferAttribute(t.pos,3)),s.setAttribute("normal",new u.Float32BufferAttribute(t.nor,3)),s.setAttribute("aPix",new u.Float32BufferAttribute(t.pix,2)),s.setAttribute("aMat",new u.Float32BufferAttribute(t.mat,1)),s.setAttribute("aw",new u.Float32BufferAttribute(t.w,1)),s.setAttribute("aT",new u.Float32BufferAttribute(t.tc,2)),s.setIndex(t.idx),s}var be=["float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }","float vnoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);","  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }","float cover(float d){ return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }","vec3 ambient(float shade){ return mix(vec3(1.03, 1.0, 0.96), vec3(0.56, 0.61, 0.70), shade); }"].join(`
`),Re=["attribute vec2 aPix; attribute float aw; attribute float ag; attribute float aReg;","uniform mat4 uSteer; uniform mat4 uThrottle;","varying vec2 vPix; varying vec3 vPos; varying float vReg;","void main(){","  vec4 p = vec4(position, 1.0);","  p = mix(p, uThrottle * p, ag);","  p = mix(p, uSteer * p, aw);","  vPix = aPix; vPos = position; vReg = aReg;","  gl_Position = projectionMatrix * modelViewMatrix * p;","}"].join(`
`),Ee=["uniform sampler2D map; uniform float uShade, uSun, uEnc, uPhase; uniform vec4 uWall;","varying vec2 vPix; varying vec3 vPos; varying float vReg;",be,"vec3 paint(vec3 p, vec3 amb, float open, out float a){","  float y0 = uWall.z;","  float f = clamp((y0 - p.y) / (y0 + 1.02), 0.0, 1.0);","  float fs = f * f * (3.0 - 2.0 * f);","  float dw = max(mix(uWall.x, -0.46, fs) - p.x, p.x - mix(uWall.y, 0.46, fs));","  vec3 b0 = textureLod(map, vec2(clamp(vPix.x, 440.0, 1530.0) / 1983.0, 1.0 - 772.0 / 793.0), 5.0).rgb;","  vec3 b1 = textureLod(map, vec2(0.5, 1.0 - 765.0 / 793.0), 6.0).rgb;","  vec3 wc = mix(b0, b1, smoothstep(0.0, 0.35, f));","  wc *= 0.9 + 0.14 * vnoise(p.xy * 60.0) + 0.05 * vnoise(p.xy * 9.0);","  vec2 gq = abs(p.xy - vec2(-0.04, y0 - 0.17)) - vec2(0.15, 0.06);","  float gd = length(max(gq, 0.0)) + min(max(gq.x, gq.y), 0.0) - 0.03;","  wc *= 1.0 - 0.6 * (1.0 - smoothstep(0.0012, 0.0035, abs(gd)));","  wc *= 1.0 + 0.04 * (1.0 - smoothstep(-0.003, 0.0, gd));","  float nd = length((p.xy - vec2(-0.04, y0 - 0.075)) / vec2(0.03, 0.012));","  wc *= 0.55 + 0.45 * smoothstep(0.8, 1.0, nd);","  vec2 kc = vec2(0.26, y0 - 0.10);","  float kd = length(p.xy - kc);","  float ring = smoothstep(0.010, 0.012, kd) * (1.0 - smoothstep(0.019, 0.021, kd));","  float hole = 1.0 - smoothstep(0.010, 0.012, kd);","  vec2 kq = abs(p.xy - kc);","  float slot = (1.0 - step(0.0018, kq.x)) * (1.0 - step(0.0065, kq.y));","  vec3 chrome = vec3(0.42, 0.42, 0.40) * (0.75 + 0.45 * smoothstep(-0.02, 0.02, p.y - kc.y + p.x - kc.x));","  wc = mix(wc, chrome, ring);","  wc = mix(wc, mix(vec3(0.09), vec3(0.01), slot), hole);","  wc *= 1.0 - 0.45 * smoothstep(0.45, 1.0, f);","  wc *= 1.0 - 0.3 * smoothstep(-0.05, 0.0, dw);","  float dfl = abs(p.x) - 0.24;","  float rib = smoothstep(0.32, 0.46, abs(fract(p.x / 0.026) - 0.5));","  vec3 fc = mix(vec3(0.030, 0.029, 0.027), vec3(0.014), rib);","  fc *= 0.85 + 0.3 * vnoise(p.xz * 30.0);","  fc = mix(fc, vec3(0.20, 0.20, 0.19), smoothstep(-0.022, -0.012, dfl));","  vec2 fq = vec2(abs(p.x) - 0.20, p.z - clamp(p.z, -0.61, -0.37));","  float fd = max(length(fq) - 0.045, 0.0);","  fc *= 1.0 - 0.6 * exp(-fd * fd / 0.0012);","  float isF = 1.0 - step(-1.016, p.y);","  a = mix(cover(dw), cover(dfl), isF);","  return mix(wc * (0.78 + 0.1 * open), fc * (0.55 + 0.45 * open), isF) * amb;","}","void main(){","  vec2 uv = vec2(vPix.x / 1983.0, 1.0 - vPix.y / 793.0);","  vec4 t = texture2D(map, uv);","  float open = 1.0 - uShade;","  vec3 amb = ambient(uShade);","  vec3 c = t.rgb;","  float side = 1.0 + uSun * (clamp(uv.x, 0.0, 1.0) - 0.5) * 0.4 * open;","  vec3 col = c * amb * side;","  float face = 1.0 - smoothstep(0.92, 1.0, length((vPix - vec2(995.0, 332.0)) / vec2(285.0, 138.0)));","  float dialEdge = length((vPix - vec2(995.0, 332.0)) / vec2(285.0, 138.0));","  col *= mix(1.0, 0.8, face) * (1.0 - 0.19 * face * smoothstep(0.66, 0.99, dialEdge));","  col = mix(col, col * vec3(0.94, 0.87, 0.74), face * 0.78);","  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));","  float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));","  float chrome = (1.0 - smoothstep(0.04, 0.16, sat)) * smoothstep(0.3, 0.7, lum) * (1.0 - face);","  float bx = (uv.x - 0.5 + 0.6 * sin(uPhase)) * 5.0;","  col += vec3(1.0, 0.97, 0.9) * chrome * exp(-bx * bx) * 0.3 * open * (1.0 - 0.6 * uEnc);","  float glow = 0.08 + 0.34 * uShade;","  float blue = t.b - max(t.r, t.g);","  col += t.rgb * smoothstep(0.08, 0.3, blue) * smoothstep(0.15, 0.5, t.b) * glow;","  vec3 h = textureLod(map, clamp(uv, 0.0, 1.0), 4.5).rgb;","  col += vec3(0.12, 0.42, 1.0) * max(0.0, h.b - max(h.r, h.g)) * glow * 0.16;","  float blueMask = smoothstep(0.06, 0.3, blue) * smoothstep(0.2, 0.52, t.b);","  col *= 1.0 - 0.27 * blueMask;","  float armZ = max(1.0 - smoothstep(250.0, 270.0, vPix.x), smoothstep(1710.0, 1730.0, vPix.x));","  float pa = t.a * (1.0 - armZ * smoothstep(660.0, 760.0, vPix.y));","  float qa;","  vec3 qc = paint(vPos, amb, open, qa);","  qa *= step(0.5, vReg);","  float pw = 1.0 - smoothstep(745.0, 793.0, vPix.y);","  float a = mix(qa, pa, pw);","  if (a < 0.004) discard;","  gl_FragColor = vec4((qc * qa * (1.0 - pw) + col * pa * pw) / a, a);","  #include <colorspace_fragment>","}"].join(`
`),Me=["attribute vec2 aPix; attribute float aMat; attribute float aw; attribute vec2 aT;","uniform mat4 uSteer;","varying vec2 vPix; varying float vMat; varying vec3 vPos; varying vec3 vN; varying vec2 vT;","void main(){","  vec4 p = vec4(position, 1.0);","  vN = normalize(mix(normal, mat3(uSteer) * normal, aw));","  vPix = aPix; vMat = aMat; vPos = position; vT = aT;","  gl_Position = projectionMatrix * modelViewMatrix * mix(p, uSteer * p, aw);","}"].join(`
`),We=["uniform sampler2D map; uniform float uShade, uSun;","varying vec2 vPix; varying float vMat; varying vec3 vPos; varying vec3 vN; varying vec2 vT;",be,"void main(){","  vec3 n = normalize(vN);","  if (!gl_FrontFacing) n = -n;","  float open = 1.0 - uShade;","  vec3 L = normalize(vec3(0.5 * uSun, 1.0, -0.25));","  vec3 V = normalize(-vPos);","  float dif = max(dot(n, L), 0.0), sky = 0.5 + 0.5 * n.y;","  float lo = mix(0.45 + 0.45 * sky, 0.10 + 0.25 * sky + 0.70 * dif, open);","  vec3 c;","  if (vMat < 1.5) {","    vec2 ref = vMat < 0.5 ? vec2(70.0, 715.0) : vec2(1915.0, 715.0);","    vec3 skin = textureLod(map, vec2(ref.x / 1983.0, 1.0 - ref.y / 793.0), 5.0).rgb;","    skin *= 0.93 + 0.1 * vnoise(vT * 90.0) + 0.04 * vnoise(vT * 17.0);","    vec4 t = texture2D(map, vec2(vPix.x / 1983.0, 1.0 - vPix.y / 793.0));","    float inside = smoothstep(0.0, 40.0, vPix.x) * (1.0 - smoothstep(1943.0, 1983.0, vPix.x))","      * (1.0 - smoothstep(745.0, 793.0, vPix.y)) * step(1.0, vPix.y);","    float pw = t.a * inside * smoothstep(0.2, 0.5, dot(n, V));","    c = mix(skin * lo, t.rgb, pw);","  } else if (vMat < 2.5) {","    vec2 g = abs(fract(vT / 0.032) - 0.5);","    float check = max(1.0 - smoothstep(0.03, 0.07, g.x), 1.0 - smoothstep(0.03, 0.07, g.y));","    c = vec3(0.055, 0.085, 0.15) * (1.0 + 0.45 * check) * (0.9 + 0.15 * vnoise(vT * 140.0));","    c *= 0.9 + 0.1 * sin(vT.y * 55.0 + 6.0 * vnoise(vT * 8.0));","    c *= 1.0 - 0.4 * (1.0 - smoothstep(0.0, 0.006, abs(vT.y - 0.245)));","    c *= lo;","  } else if (vMat < 3.5) {","    c = vec3(0.075, 0.068, 0.06) * (0.88 + 0.2 * vnoise(vT * 120.0)) * lo;","  } else {","    float sp = max(dot(reflect(-L, n), V), 0.0);","    c = vec3(0.035, 0.022, 0.015) * lo + vec3(0.07) * sp * sp * sp * sp * sp * sp * sp * sp * open;","  }","  gl_FragColor = vec4(c * ambient(uShade), 1.0);","  #include <colorspace_fragment>","}"].join(`
`),Ye=["varying vec2 vP;","void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"].join(`
`),Ce=["uniform float uShade, uEnc, uPhase;","varying vec2 vP;","void main(){","  float r = length(vP);","  if (r > 1.0) discard;","  float e = max(0.0, 0.5 + 0.5 * sin((vP.x * 1.3 + vP.y * 0.5) * 3.0 + uPhase));","  float env = e * e * e; env *= env;","  float arc = (1.0 - smoothstep(0.0, 0.05, abs(r - 0.88))) * smoothstep(0.0, 0.6, vP.y);","  float offsetY = (vP.y - 0.43 + 0.08 * vP.x) * 9.0;","  float crown = exp(-offsetY * offsetY) * (1.0 - smoothstep(0.48, 0.88, abs(vP.x)));","  float k = (env * 0.045 + arc * 0.085 + crown * 0.012 + 0.006) * (1.0 - 0.65 * uShade) * (1.0 - 0.5 * uEnc);","  gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * k * (1.0 - smoothstep(0.9, 1.0, r)), 1.0);","  #include <colorspace_fragment>","}"].join(`
`);function He(){for(var e=new u.CircleGeometry(1,48),t=e.attributes.position,o=0;o<t.count;o++){var a=t.getX(o),n=t.getY(o),c=a*a+n*n;t.setZ(o,12+16*(1-c))}return e}window.createRiderBars=function(e){return new Promise(function(t,o){var a=new u.TextureLoader(u.DefaultLoadingManager);a.load(window.MEDIA+"media/bars.webp",function(n){try{t(Ne(e,n))}catch(c){o(c)}},void 0,function(){o(new Error("bars texture failed to load"))})})};function Ne(e,t){if(typeof window.makeScooterGauges!="function")throw new Error("makeScooterGauges is missing");t.colorSpace=u.SRGBColorSpace,t.anisotropy=Math.min(8,e.capabilities.getMaxAnisotropy()),t.needsUpdate=!0;var o=new u.Scene;o.name="rider-bars";var a=new u.PerspectiveCamera(72,16/9,.03,20);a.rotation.order="YXZ";var n=new u.Group;n.name="handlebars",o.add(n);var c=[Ve(-1),Ve(1)],s=new C;function v(b,V){return f(Q(b,V,1,s),new C)}var S=new u.Vector4(v(412,W).x,v(1558,W).x,v(se,W).y,0),w=new u.Matrix4,T=new u.Matrix4,M={map:{value:t},uSteer:{value:w},uThrottle:{value:T},uShade:{value:0},uSun:{value:0},uEnc:{value:0},uPhase:{value:0},uWall:{value:S}},h=new u.ShaderMaterial({uniforms:M,vertexShader:Re,fragmentShader:Ee,transparent:!0,depthWrite:!0,toneMapped:!1,polygonOffset:!0,polygonOffsetFactor:1,polygonOffsetUnits:1}),m=new u.Mesh(ze(c),h);m.frustumCulled=!1,m.renderOrder=0,n.add(m);var x=new u.Mesh($e(c),new u.ShaderMaterial({uniforms:{map:M.map,uSteer:M.uSteer,uShade:M.uShade,uSun:M.uSun},vertexShader:Me,fragmentShader:We,side:u.DoubleSide,toneMapped:!1}));x.name="rider-body",x.frustumCulled=!1,n.add(x);var y=new u.Object3D;y.matrixAutoUpdate=!1,n.add(y);var k=new u.Object3D;Q(Le,j,ce,k.position),k.rotation.x=-ge,k.scale.set(ce/Z,ce/oe,ce/Z),y.add(k);var _={uShade:M.uShade,uEnc:M.uEnc,uPhase:{value:0}},Y=new u.Mesh(He(),new u.ShaderMaterial({uniforms:_,vertexShader:Ye,fragmentShader:Ce,transparent:!0,depthWrite:!1,toneMapped:!1,blending:u.AdditiveBlending}));Y.scale.set(280,136,1),Y.renderOrder=10,k.add(Y);var I=window.makeScooterGauges(u);I.group.position.z=1,k.add(I.group);var X=new u.Vector3(0,-.45,-.62),N=new u.Vector3(0,Math.cos(.45),Math.sin(.45)).normalize(),D=Q(1640,462,we(1640,462),new u.Vector3),G=Q(1975,470,we(1975,470),new u.Vector3),fe=G.clone().sub(D).normalize(),De=new u.Matrix4,Se=new u.Matrix4;function ye(b,V,q,de){return b.makeTranslation(-V.x,-V.y,-V.z),b.premultiply(Se.makeRotationAxis(q,de)),b.premultiply(De.makeTranslation(V.x,V.y,V.z)),b}var P={d:0,g:0,b:0,a:0};function Ge(){P.d=0,P.g=0,P.b=0,P.a=0,I.reset()}function re(b){if(!b)return!1;var V=L(A(b.dt,1/60),0,.1),q=A(b.time,0),de=A(b.speed,0),pe=Math.abs(de),e0=Math.max(1,A(b.width,1)),Oe=Math.max(1,A(b.height,1)),Pe=e0/Oe,Ue=L(A(b.focus,0),0,1),he=L(A(b.shade,0),0,1),r0=L(A(b.enclosure,0),0,1),o0=L(A(b.sunX,0),-1,1),Xe=A(b.lookYaw,0)+A(b.headYaw,0),qe=A(b.lookPitch,0);P.d=ee(P.d,L(A(b.steer,0),-1,1)*.3/(1+pe*.35),12,V),P.g=ee(P.g,L(A(b.gas,0),0,1),10,V),P.b=ee(P.b,L(A(b.brake,0),0,1),8,V),P.a=ee(P.a,L(A(b.accel,0)/3,-1,1),6,V),ye(w,X,N,-P.d),ye(T,D,fe,.14*P.g),y.matrix.copy(w),y.matrixWorldNeedsUpdate=!0;var n0=Math.sin(q*90)*6e-4*Math.min(pe/4,1);n.position.set(0,A(b.bump,0)*.3+n0,0);var i=-Xe+A(b.pan,0);a.rotation.set(-.06+qe+Ue*.5,i,0);var l=Math.max(0,-qe);a.position.set(-.09*Math.sin(i),-.03*l,.09-.09*Math.cos(i)-.05*l-.035*P.b+.015*P.a);var d=72+5*Math.min(pe/16,1),p=1+.16*L((Pe-.8)/.6,0,1)*(1-Ue),g=L((1.4-Pe)/.8375,0,1.12),F=1-.55*g,B=F-1+.12*Math.min(g,1);if(a.fov!==d||a.aspect!==Pe||a.zoom!==p||a.userData.pk!==F){a.fov=d,a.aspect=Pe,a.zoom=p,a.userData.pk=F,a.updateProjectionMatrix();for(var U=a.projectionMatrix.elements,O=0;O<4;O++)U[O*4]*=F,U[O*4+1]=F*U[O*4+1]+B*U[O*4+3];a.projectionMatrixInverse.copy(a.projectionMatrix).invert()}M.uShade.value=he,M.uEnc.value=r0,M.uSun.value=o0,M.uPhase.value=A(b.yaw,0)*.8+Xe*.6,_.uPhase.value=A(b.yaw,0)*1.4+A(b.distance,0)*.05+Xe*.8,I.update(b);var me=e.autoClear,R=e.getRenderTarget();try{e.setRenderTarget(null),e.autoClear=!1,e.clearDepth(),e.render(o,a)}finally{e.autoClear=me,e.setRenderTarget(R)}return!0}return{draw:re,reset:Ge}}})(),(function(){"use strict";var u=0;window.makeScooterGauges=function(z){var W=0,Z=-20,oe=113,se=80,le=195*Math.PI/180,ge=210*Math.PI/180,Le='"DIN Condensed","DIN Alternate","Arial Narrow","Roboto Condensed","Helvetica Neue",Arial,sans-serif',j=1024,ce=-140,xe=115,K=768/210,L=document.createElement("canvas");L.width=L.height=j;var r=L.getContext("2d");function A(){r.setTransform(K,0,0,-K,-ce*K,xe*K)}function ee(i,l,d,p,g,F,B){r.save(),r.setTransform(1,0,0,1,0,0),r.font=(F||600)+" "+(p*K).toFixed(1)+"px "+Le,r.textAlign=g||"center",r.textBaseline="middle",r.fillStyle=B,r.fillText(i,(l-ce)*K,(xe-d)*K),r.restore()}function C(i,l,d,p,g){r.beginPath(),r.moveTo(i+g,l),r.lineTo(d-g,l),r.arcTo(d,l,d,l+g,g),r.lineTo(d,p-g),r.arcTo(d,p,d-g,p,g),r.lineTo(i+g,p),r.arcTo(i,p,i,p-g,g),r.lineTo(i,l+g),r.arcTo(i,l,i+g,l,g),r.closePath()}var a0=["abcdef","bc","abdeg","abcdg","bcfg","acdfg","acdefg","abc","abcdefg","abcdfg"];function Ze(i){var l=6,d=54,p=8,g=64,F=120,B=5,U=2;function O(E,ie,H){return E+=U,ie-=U,[E,H,E+B,H-B,ie-B,H-B,ie,H,ie-B,H+B,E+B,H+B]}function me(E,ie,H){return ie+=U,H-=U,[E,ie,E+B,ie+B,E+B,H-B,E,H,E-B,H-B,E-B,ie+B]}var R={a:O(l,d,p),g:O(l,d,g),d:O(l,d,F),f:me(l,p,g),b:me(d,p,g),e:me(l,g,F),c:me(d,g,F)};r.beginPath();for(var Ae=0;Ae<i.length;Ae++){var ne=R[i[Ae]];r.moveTo(ne[0],ne[1]);for(var t0=2;t0<ne.length;t0+=2)r.lineTo(ne[t0],ne[t0+1]);r.closePath()}r.fill()}function je(){r.transform(1,0,-.1,1,12.8,0)}var Ke="rgba(36,35,31,0.92)";A(),r.strokeStyle=Ke,r.lineCap="butt",r.lineWidth=.7,r.beginPath(),r.arc(W,Z,oe+.4,le-ge-.004,le+.004,!1),r.stroke();for(var te=0;te<=se;te++){var we=te%10===0,Q=te%5===0,Qe=we?11:Q?7:4,Te=le-te/se*ge,_e=Math.cos(Te),Be=Math.sin(Te);r.lineWidth=we?2.5:Q?1.7:1.05,r.beginPath(),r.moveTo(W+_e*(oe-Qe),Z+Be*(oe-Qe)),r.lineTo(W+_e*oe,Z+Be*oe),r.stroke(),we&&ee(String(te),W+_e*91,Z+Be*91+.4,11.5,"center",600,Ke)}ee("km/h",0,30,5.6,"center",500,"rgba(36,35,31,0.8)"),A(),r.fillStyle="#1c1e1b",C(-58,-92,58,-56,4),r.fill(),r.fillStyle="#9da592",C(-56,-90,56,-58,2.5),r.fill();var Ie=r.createLinearGradient(0,-58,0,-63);Ie.addColorStop(0,"rgba(0,0,0,0.32)"),Ie.addColorStop(1,"rgba(0,0,0,0)"),r.fillStyle=Ie,C(-56,-90,56,-58,2.5),r.fill();var J=[],ke=[12,18.2,24.4,32.2],f;for(f=0;f<6;f++)J.push(-39.5+f*7.8);function Je(i,l,d,p){A(),r.translate(i-d/2,l+p/2),r.scale(d/72,-p/128),je(),r.fillStyle="rgba(29,34,25,0.07)",Ze("abcdefg")}for(f=0;f<6;f++)Je(J[f],-76,7.2,12.8);for(f=0;f<4;f++)Je(ke[f],-77.6,5.4,9.6);A(),r.fillStyle="rgba(29,34,25,0.85)",r.fillRect(28.3,-82.4,1.1,1.1),ee("ODO",-44,-62.6,3.4,"left",600,"rgba(29,34,25,0.8)"),ee("TRIP",9,-62.6,3.4,"left",600,"rgba(29,34,25,0.8)"),ee("km",46,-80.4,4.2,"center",600,"rgba(29,34,25,0.85)");var Ve=7;function ze(){return Ve=Ve*16807%2147483647,Ve/2147483647}for(A(),r.globalCompositeOperation="destination-out",f=0;f<2600;f++){var V=-140+ze()*280,$=-95+ze()*210;V>-59&&V<59&&$>-93&&$<-55||(r.fillStyle="rgba(0,0,0,"+(.2+ze()*.5).toFixed(2)+")",r.beginPath(),r.arc(V,$,.08+ze()*.32,0,6.2832),r.fill())}for(r.globalCompositeOperation="source-over",r.fillStyle="#1a1f17",f=0;f<10;f++)r.setTransform(1,0,0,1,f*80+4,768),je(),Ze(a0[f]);for(r.setTransform(1,0,0,1,0,0),r.font="700 96px "+Le,r.textAlign="center",r.textBaseline="middle",r.fillText("R",920,836),r.strokeStyle="rgba(255,255,255,0.075)",r.lineCap="round",f=0;f<20;f++)r.lineWidth=4+f*4,r.beginPath(),r.moveTo(70,960),r.lineTo(954,960),r.stroke();var ae=new z.CanvasTexture(L);ae.colorSpace=z.SRGBColorSpace,ae.anisotropy=4,ae.minFilter=z.LinearMipmapLinearFilter,ae.generateMipmaps=!0;var Fe=12,ve=new Float32Array(Fe*12),ue=new Float32Array(Fe*8),$e=[];function be(i,l,d,p,g,F){ve.set([l,d,F,p,d,F,p,g,F,l,g,F],i*12),$e.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)}function Re(i,l,d,p,g){ue.set([l,d,p,d,p,g,l,g],i*8)}function Ee(i,l){var d=(l*80+4)/j;Re(i,d,1-896/j,d+72/j,1-768/j)}for(be(0,-140,-95,140,115,.05),Re(0,0,.25,1,1),be(1,-52,-80.5,-46,-71.5,.1),f=0;f<6;f++)be(2+f,J[f]-3.6,-82.4,J[f]+3.6,-69.6,.1);for(f=0;f<4;f++)be(8+f,ke[f]-2.7,-82.4,ke[f]+2.7,-72.8,.1);for(f=1;f<Fe;f++)Ee(f,10);var Me=new z.BufferGeometry;Me.setAttribute("position",new z.BufferAttribute(ve,3));var We=new z.BufferAttribute(ue,2);We.setUsage(z.DynamicDrawUsage),Me.setAttribute("uv",We),Me.setIndex($e);var Ye=new z.MeshBasicMaterial({map:ae,transparent:!0,depthWrite:!1,toneMapped:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),Ce=new z.Mesh(Me,Ye);Ce.name="gauge-print",Ce.renderOrder=1;function He(i,l){var d=new z.PlaneGeometry(132,i*2);d.translate(48,0,l);for(var p=d.attributes.uv,g=16/j,F=1008/j,B=1-1020/j,U=1-900/j,O=0;O<p.count;O++)p.setXY(O,p.getX(O)?F:g,p.getY(O)?U:B);return d}var Ne=new z.MeshBasicMaterial({map:ae,color:0,transparent:!0,opacity:.34,depthWrite:!1,toneMapped:!1}),e=new z.MeshBasicMaterial({map:ae,color:16734752,transparent:!0,opacity:.04,depthWrite:!1,toneMapped:!1,blending:z.AdditiveBlending}),t=new z.Mesh(He(6,.3),Ne);t.name="speed-needle-shadow",t.renderOrder=2,t.position.set(W+1.4,Z-2,0);var o=new z.Mesh(He(8.5,2),e);o.name="speed-needle-glow",o.renderOrder=3,o.position.set(W,Z,0);var a=[],n=[],c=new z.Color;function s(i,l,d,p,g,F){a.push(i[0],i[1],i[2],l[0],l[1],l[2],d[0],d[1],d[2]),[p,g||p,F||p].forEach(function(B){c.setHex(B),n.push(c.r,c.g,c.b)})}var v=16742972,S=16730650,w=13119502,T=[4,1.9,3.2],M=[106,.45,3.2],h=[4,0,4],m=[109,0,3.5],x=[4,-1.9,3.2],y=[106,-.45,3.2];s(T,M,m,S,v,v),s(T,m,h,S,v,S),s(x,m,y,w,S,w),s(x,h,m,w,w,S),s([-14,2.4,3],[-14,-2.4,3],[4,-2,3],1841945),s([-14,2.4,3],[4,-2,3],[4,2,3],1841945);for(var k=[[6,4.2,855308],[5.2,5.6,5591887],[3,7,3157804],[0,7.6,2368287]],_=24,Y=0;Y<3;Y++)for(var I=0;I<_;I++){var X=I/_*6.2832,N=(I+1)/_*6.2832,D=k[Y],G=k[Y+1],fe=[D[0]*Math.cos(X),D[0]*Math.sin(X),D[1]],De=[D[0]*Math.cos(N),D[0]*Math.sin(N),D[1]],Se=[G[0]*Math.cos(X),G[0]*Math.sin(X),G[1]],ye=[G[0]*Math.cos(N),G[0]*Math.sin(N),G[1]];s(fe,De,ye,D[2],D[2],G[2]),G[0]>0&&s(fe,ye,Se,D[2],G[2],G[2])}var P=new z.BufferGeometry;P.setAttribute("position",new z.Float32BufferAttribute(a,3)),P.setAttribute("color",new z.Float32BufferAttribute(n,3));var Ge=new z.MeshBasicMaterial({vertexColors:!0,toneMapped:!1,side:z.DoubleSide}),re=new z.Mesh(P,Ge);re.name="speed-needle",re.renderOrder=4,re.position.set(W,Z,0);var b=new z.Group;b.name="scooter-gauges",b.add(Ce,t,o,re),[Ce,t,o,re].forEach(function(i){i.frustumCulled=!1});var V=0,q=0,de=0,pe=null,e0=[],Oe=null,Pe=-1,Ue=-1;function he(i,l){e0[i]!==l&&(e0[i]=l,Ee(i,l),We.needsUpdate=!0)}function r0(i){for(var l=5;l>=0;l--)he(2+l,i%10),i=Math.floor(i/10)}function o0(i){var l=Math.floor(i/10);he(11,i%10),he(10,l%10),he(9,l>=10?Math.floor(l/10)%10:10),he(8,l>=100?Math.floor(l/100)%10:10)}function Xe(i){var l=+i.dt;l>0||(l=0),l>.1&&(l=.1);var d=Math.abs(+i.speed||0)*3.6,p=Math.min(1,Math.max(0,+i.shade||0));de+=(Math.min(1.06,d/se)-de)*(1-Math.exp(-l/.08));var g=+i.bump||0;pe!==null&&(q+=Math.max(-.05,Math.min(.05,(g-pe)*2))),pe=g;for(var F=Math.min(8,Math.ceil(l/.008)),B=F?l/F:0,U=0;U<F;U++)q+=(110*(de-V)-13*q)*B,V+=q*B,V<0&&(V=0,q<0&&(q*=-.25)),V>1.06&&(V=1.06,q>0&&(q*=-.25));var O=+i.time||0,me=(Math.sin(O*37)+Math.sin(O*23.7))*.002*Math.min(1,d/15);re.rotation.z=t.rotation.z=o.rotation.z=le-V*ge+me,Ye.color.setScalar(1-.42*p),Ge.color.setScalar(1-.15*p),Ne.opacity=.34*(1-.65*p),e.opacity=.04+.4*p;var R=+i.distance;R>=0||(R=0),Oe!==null&&(u+=R>=Oe?R-Oe:R),Oe=R;var Ae=Math.floor(u/1e3)%1e6,ne=Math.floor(R/100)%1e4;Ae!==Pe&&(Pe=Ae,r0(Ae)),ne!==Ue&&(Ue=ne,o0(ne)),he(1,(+i.speed||0)<-.05?11:10)}function qe(){V=q=de=0,pe=null,re.rotation.z=t.rotation.z=o.rotation.z=le}function n0(){Me.dispose(),P.dispose(),t.geometry.dispose(),o.geometry.dispose(),ae.dispose(),Ye.dispose(),Ne.dispose(),e.dispose(),Ge.dispose()}return qe(),{group:b,needle:re,update:Xe,reset:qe,dispose:n0}}})();

;
/* cart.js — procedural Indian fruit thela (wooden pushcart) for the bazaar lanes. Classic browser IIFE, window.THREE (r186).
   Exposes window.makeFruitCart(index) -> THREE.Group. Three variants rotate by index:
     0  teal cart, kinnow orange pyramid + banana hands, no roof
     1  red cart, mango + guava heaps, blue tarp canopy on bamboo poles
     2  green cart, apple pyramid + banana hands, red-check cloth, no roof
   Every cart: length along Z exactly 1.70 m (handles at -Z), width <= 1.19 m, wheels touch y = 0, no people baked in.
   Each variant is one cached prototype of two meshes ('cart:body', 'fruit:<kind>') sharing one 2048 canvas atlas,
   so a visible cart costs 2 draws (+ shadow pass). Groups returned are new objects sharing geometry and materials.
   All texture is painted procedurally on a canvas (no external assets); ambient occlusion is baked into vertex colours. */
(function () {
  'use strict';
  var THREE = window.THREE;
  if (!THREE) return;
  var PI = Math.PI, AT = 2048, CELL = 512, INS = 3 / AT;
  var LEN = 1.70, MAXW = 1.19, DY = 0.78, Z0 = -0.55, Z1 = 0.85, WY = 0.263, WX = 0.43, AXLES = [-0.30, 0.57];
  var PAINT = { 2: [30, 112, 138], 3: [168, 46, 30], 4: [46, 118, 56] };
  var FR = {
    orange: { cell: 11, r: 0.040, s: [1, 0.94, 1], tilt: 2.4 },
    mango:  { cell: 13, r: 0.043, s: [0.92, 0.86, 1.3], tilt: 0.3 },
    guava:  { cell: 14, r: 0.037, s: [1, 1.04, 1], tilt: 1.6 },
    apple:  { cell: 15, r: 0.039, s: [1, 0.9, 1], tilt: 0.8 }
  };
  var VARS = [
    { paint: 2, apron: 0, a: 'orange', b: 'banana', canopy: false, cloth: 8, tagA: 0, tagB: 3, rim: [0.95, 0.95, 1.0] },
    { paint: 3, apron: 1, a: 'mango', b: 'guava', canopy: true, cloth: 8, tagA: 2, tagB: 1, rim: [0.8, 0.3, 0.25] },
    { paint: 4, apron: 2, a: 'apple', b: 'banana', canopy: false, cloth: 9, tagA: 2, tagB: 3, rim: [0.6, 0.75, 0.55] }
  ];
  var shared = null, protos = [], atlasPromise = null, atlasReady = false;
  var atlasWorker = null, atlasWorkerUrl = null, atlasWatchdog = null, atlasResolve = null;

  // ---------------------------------------------------------------- math + noise
  function rng(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sst(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function mix(a, b, t) { return a + (b - a) * t; }
  var NZ = null;
  function noiseTile() { // 256x256 periodic fbm value noise, built once
    if (NZ) return;
    NZ = new Float32Array(65536);
    var r = rng(9157), amp = 1, tot = 0, o, x, y, i;
    for (o = 0; o < 5; o++) {
      var g = 4 << o, L = new Float32Array(g * g);
      for (i = 0; i < g * g; i++) L[i] = r();
      for (y = 0; y < 256; y++) {
        var fy = y * g / 256, iy = fy | 0, ty = fy - iy, iy1 = (iy + 1) % g; ty = ty * ty * (3 - 2 * ty);
        for (x = 0; x < 256; x++) {
          var fx = x * g / 256, ix = fx | 0, tx = fx - ix, ix1 = (ix + 1) % g; tx = tx * tx * (3 - 2 * tx);
          var a = L[iy * g + ix], b = L[iy * g + ix1], c = L[iy1 * g + ix], d = L[iy1 * g + ix1];
          NZ[y * 256 + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
        }
      }
      tot += amp; amp *= 0.5;
    }
    for (i = 0; i < 65536; i++) NZ[i] /= tot;
  }
  function N(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, jx = (ix + 1) & 255, jy = (iy + 1) & 255;
    ix &= 255; iy &= 255;
    var a = NZ[iy * 256 + ix], b = NZ[iy * 256 + jx], c = NZ[jy * 256 + ix], d = NZ[jy * 256 + jx];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function Nc(x, y) { return clamp((N(x, y) - 0.5) * 2.6 + 0.5, 0, 1); } // contrast-stretched, roughly uniform 0..1

  // ---------------------------------------------------------------- atlas painters (cell space: x right, y down, 0..511)
  function set(o, r, g, b, m) { o[0] = r * m; o[1] = g * m; o[2] = b * m; }
  function woodPx(x, y, o, b, s) { // grain runs along x
    var ox = s * 97, oy = s * 53;
    var g = Nc(x * 0.01 + ox, y * 0.45 + oy), f = N(x * 0.08 + ox, y * 1.3 + oy);
    var ring = 0.5 + 0.5 * Math.sin(y * 0.16 + N(x * 0.004 + ox, y * 0.015 + oy) * 40);
    var t = 0.5 * g + 0.3 * f + 0.2 * ring;
    var bl = 0.55 * sst(0.35, 0.9, Nc(x * 0.006 + ox + 20, y * 0.006 + oy + 20));
    var dk = Nc(x * 0.012 + ox + 50, y * 0.012 + oy + 70);
    var m = (0.62 + 0.62 * t) * (Nc(x * 0.006 + ox, y * 2.2 + oy) > 0.93 ? 0.45 : 1) * (1 - 0.3 * sst(0.6, 1, dk));
    o[0] = mix(b[0] * m, 150 * m + 20, bl); o[1] = mix(b[1] * m, 143 * m + 18, bl); o[2] = mix(b[2] * m, 132 * m + 16, bl);
  }
  function paintPx(x, y, o, col, s) { // weathered paint, chipped to bare wood
    var w = Nc(x * 0.009 + s * 31, y * 0.009 + s * 17), c = Nc(x * 0.05 + s * 11, y * 0.05 + s * 23), e = c * 0.55 + w * 0.6;
    if (e > 0.88) { woodPx(x, y, o, [120, 95, 68], s + 3); o[0] *= 0.85; o[1] *= 0.85; o[2] *= 0.85; return; }
    var rim = e > 0.82 ? 0.72 : 1, br = 0.88 + 0.2 * N(x * 0.003 + s, y * 0.35 + s * 5);
    var fade = 0.35 * sst(0.4, 1, Nc(x * 0.005 + s * 7, y * 0.005 + s * 9 + 300));
    var m = (1 - 0.32 * sst(0.55, 1, Nc(x * 0.014 + s * 3 + 400, y * 0.014 + s))) * rim * (Nc(x * 0.6 + s, y * 0.6 + s * 2) > 0.9 ? 0.82 : 1);
    o[0] = mix(col[0] * br, 205, fade) * m; o[1] = mix(col[1] * br, 200, fade) * m; o[2] = mix(col[2] * br, 188, fade) * m;
  }
  function rustPx(x, y, o) {
    var t = sst(0.45, 0.8, Nc(x * 0.03 + 500, y * 0.03 + 500)), p = 0.75 + 0.5 * N(x * 0.4 + 9, y * 0.4 + 3);
    var m = p * (1 - 0.3 * Nc(x * 0.01, y * 0.01 + 800));
    set(o, mix(78, 140, t), mix(72, 72, t), mix(66, 34, t), m);
  }
  function rubberPx(x, y, o) { // u around the wheel, v around the tube; tread at both v ends
    var v = 34 * (0.8 + 0.5 * N(x * 0.3 + 40, y * 0.3 + 40)), tr = (y < 100 || y > 412) && ((x >> 3) & 1) ? 0.66 : 1;
    var dust = 0.45 * sst(0.5, 1, Nc(x * 0.02 + 600, y * 0.05));
    o[0] = mix(v * tr, 112, dust); o[1] = mix(v * tr, 104, dust); o[2] = mix(v * tr, 92, dust);
  }
  function steelPx(x, y, o) {
    var g = 150 * (0.78 + 0.3 * N(x * 0.02 + 100, y * 0.5)), r = sst(0.62, 0.9, Nc(x * 0.06 + 200, y * 0.06 + 200));
    var m = 1 - 0.35 * sst(0.5, 1, Nc(x * 0.015 + 900, y * 0.015));
    set(o, mix(g, 128, r), mix(g, 70, r), mix(g * 1.02, 36, r), m);
  }
  function jutePx(x, y, o) {
    var wv = 0.5 + 0.25 * (Math.sin(x * 1.9) + Math.sin(y * 1.9)), th = 0.4 * N(x * 0.6, y * 0.05 + 700) + 0.4 * N(x * 0.05 + 700, y * 0.6);
    var m = (0.7 + 0.35 * wv + 0.3 * (th - 0.4)) * (1 - 0.35 * sst(0.6, 1, Nc(x * 0.015 + 900, y * 0.015 + 100)));
    set(o, 172, 138, 92, m);
  }
  function clothPx(x, y, o) { // top half faded blue tarp, bottom half red/white gamcha check
    var dirt = 1 - 0.25 * sst(0.6, 1, Nc(x * 0.02 + 11, y * 0.02 + 1200)), f;
    if (y < 256) {
      f = 0.6 * sst(0.2, 1, Nc(x * 0.008 + 1000, y * 0.012 + 30));
      var cr = Math.abs(Math.sin(N(x * 0.01 + 77, y * 0.03 + 5) * 25)), m = (0.85 + 0.15 * cr) * dirt;
      // The outer tenth on each side turns down over the poles. A pale
      // block print and a folded saffron hem follow both hanging edges.
      var edge = Math.min(x, 511 - x);
      if (edge < 54) {
        var u = Math.abs(edge - 28), v = Math.abs(y % 32 - 15.5);
        var petals = (u - 7) * (u - 7) + v * v < 20 || u * u + (v - 7) * (v - 7) < 20;
        var ink = m * (0.92 + 0.15 * N(x * 0.53, y * 0.43));
        if (edge < 8 || (edge > 44 && edge < 49) || petals) return set(o, 254, 172, 53, ink);
        if (edge === 11 || edge === 12 || u * u + v * v < 12 ||
            Math.abs(u + v - 14) < 1.4 || (edge === 51 && y % 6 < 4)) return set(o, 255, 237, 191, ink);
        return set(o, 22 + f * 28, 62 + f * 50, 114 + f * 55, m);
      }
      o[0] = mix(34, 120, f) * m; o[1] = mix(86, 150, f) * m; o[2] = mix(168, 180, f) * m; return;
    }
    var a = x % 64, b = (y - 256) % 64, bx = a < 22, by = b < 22, th = (a >= 40 && a < 44) || (b >= 40 && b < 44);
    var c = bx && by ? [120, 18, 24] : (bx || by) ? [170, 30, 36] : th ? [40, 60, 120] : [222, 212, 190];
    var wv = (0.9 + 0.1 * Math.sin(x * 2.2) * Math.sin(y * 2.2)) * dirt; f = 0.3 * Nc(x * 0.01 + 50, y * 0.01 + 1300);
    o[0] = mix(c[0], 215, f) * wv; o[1] = mix(c[1], 200, f) * wv; o[2] = mix(c[2], 185, f) * wv;
  }
  function cardPx(x, y, o) { set(o, 196, 158, 108, (0.85 + 0.3 * N(x * 0.2 + 33, y * 0.2)) * (0.96 + 0.04 * Math.sin(y * 0.9))); }
  // fruit skins: sphere u around, v pole to pole (y = 0 is the stem pole)
  function orangePx(x, y, o) {
    var h = 0.3 * Nc(x * 0.02 + 1300, y * 0.02), m = 0.86 + 0.28 * N(x * 0.9 + 3, y * 0.9 + 8);
    if (y < 14) { set(o, 95, 100, 40, m); return; }
    if (Nc(x * 0.08 + 1350, y * 0.08) > 0.94) m *= 0.6;
    m *= y < 40 ? mix(0.85, 1, y / 40) : y > 495 ? 0.8 : 1;
    set(o, mix(236, 222, h), mix(128, 152, h) * (y < 40 ? 1.08 : 1), mix(22, 34, h), m);
  }
  function bananaPx(x, y, o) { // length along y, five ridges around x
    var t = sst(0.02, 0.2, Math.min(y, 511 - y) / 511), m = 0.86 + 0.14 * Math.abs(Math.sin(x / 512 * 5 * PI));
    if (y < 10 || y > 500) { set(o, 60, 45, 30, 1); return; }
    if (Nc(x * 0.5, y * 0.5 + 1400) > 0.86) { set(o, 120, 80, 30, m); return; }
    set(o, mix(110, 238, t), mix(130, 198, t), mix(35, 52, t), m * (0.92 + 0.12 * N(x * 0.05, y * 0.3 + 1450)));
  }
  function mangoPx(x, y, o) {
    var t = y / 511, g = sst(0.1, 0.8, t), bl = 0.85 * sst(0.45, 1, 0.5 + 0.5 * Math.sin(x / 512 * 2 * PI + 1)) * (0.9 - 0.5 * t);
    if (y < 10) { set(o, 70, 60, 30, 1); return; }
    var m = Nc(x * 1.1, y * 1.1 + 1500) > 0.9 ? 1.15 : 0.92 + 0.12 * N(x * 0.1 + 1500, y * 0.1);
    set(o, mix(mix(120, 238, g), 205, bl), mix(mix(150, 180, g), 70, bl), mix(mix(40, 38, g), 40, bl), m);
  }
  function guavaPx(x, y, o) {
    var t = Nc(x * 0.02 + 1600, y * 0.02), m = 0.88 + 0.24 * N(x * 0.5, y * 0.5);
    if (y > 495) { set(o, 70, 60, 35, 1); return; }
    if (y < 10) { set(o, 80, 90, 40, 1); return; }
    if (Nc(x * 0.15 + 1700, y * 0.15) > 0.88) m *= 0.62;
    set(o, mix(168, 205, t), mix(196, 210, t), mix(82, 110, t), m);
  }
  function applePx(x, y, o) {
    var s = sst(0.25, 0.7, Nc(x * 0.5 + 1800, y * 0.025)), c = [mix(210, 165, s), mix(120, 22, s), mix(40, 30, s)];
    if (y < 8) { set(o, 60, 50, 30, 1); return; }
    if (y < 60) { var k = (1 - y / 60) * 0.6; c[0] = mix(c[0], 190, k); c[1] = mix(c[1], 160, k); c[2] = mix(c[2], 60, k); }
    set(o, c[0], c[1], c[2], Nc(x * 1.3, y * 1.3 + 1900) > 0.9 ? 1.25 : 0.92 + 0.12 * N(x * 0.08, y * 0.08 + 1900));
  }
  function paint(ctx, ci, fn) {
    var img = ctx.createImageData(CELL, CELL), d = img.data, o = [0, 0, 0], k = 0;
    for (var y = 0; y < CELL; y++) for (var x = 0; x < CELL; x++, k += 4) { fn(x, y, o); d[k] = o[0]; d[k + 1] = o[1]; d[k + 2] = o[2]; d[k + 3] = 255; }
    ctx.putImageData(img, (ci % 4) * CELL, (ci >> 2) * CELL);
  }
  function letters(ctx) { // hand-painted cart names (cell 10 rows 0-2) and cardboard price tags (row 3)
    var ox = 2 * CELL, oy = 2 * CELL, R = rng(77), a, i;
    var AP = [['SHREE BALAJI FRUIT CO.', '#f3e6b4', '#5b140c'], ['JAI MATA DI  FRESH FRUITS', '#ffd640', '#3b1408'], ['RAJU PHAL BHANDAR', '#fffaf0', '#6a2408']];
    var TG = [['₹60', '/kg'], ['₹40', '/kg'], ['₹120', '/kg'], ['₹50', 'dozen']];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (a = 0; a < 3; a++) {
      var y0 = oy + a * 128, t = AP[a][0], pc = PAINT[2 + a];
      ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = AP[a][1]; ctx.fillRect(ox + 10, y0 + 10, 492, 5); ctx.fillRect(ox + 10, y0 + 113, 492, 5); ctx.restore();
      ctx.save(); ctx.translate(ox + 256, y0 + 64);
      ctx.font = 'bold 40px "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
      var w = ctx.measureText(t).width || 400;
      ctx.scale(Math.min(1, 460 / w), 2.1); // fascia is ~2x wider per texel than tall; pre-stretch letters vertically
      ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = AP[a][2]; ctx.strokeText(t, 1.5, 1.5);
      ctx.fillStyle = AP[a][1]; ctx.fillText(t, 0, 0); ctx.restore();
      ctx.fillStyle = 'rgb(' + Math.round(pc[0] * 0.9) + ',' + Math.round(pc[1] * 0.9) + ',' + Math.round(pc[2] * 0.9) + ')';
      for (i = 0; i < 500; i++) ctx.fillRect(ox + R() * 512, y0 + 14 + R() * 100, 1 + R() * 3, 1 + R() * 2); // worn paint
    }
    for (i = 0; i < 4; i++) {
      var x0 = ox + i * 128, ty = oy + 384;
      ctx.save(); ctx.strokeStyle = 'rgba(60,40,20,0.6)'; ctx.lineWidth = 3; ctx.strokeRect(x0 + 5, ty + 5, 118, 118);
      ctx.translate(x0 + 64, ty + 64); ctx.rotate((R() - 0.5) * 0.16); ctx.fillStyle = '#16110c';
      ctx.font = 'bold 44px "Marker Felt", "Chalkboard SE", "Comic Sans MS", "Segoe Print", cursive';
      var w2 = ctx.measureText(TG[i][0]).width || 90;
      ctx.save(); ctx.scale(Math.min(1, 112 / w2), 1); ctx.fillText(TG[i][0], 0, -16); ctx.restore();
      ctx.font = 'bold 30px "Marker Felt", "Chalkboard SE", "Comic Sans MS", cursive'; ctx.fillText(TG[i][1], 0, 30);
      ctx.restore();
    }
  }
  function atlasPainters() {
    return [
      function (x, y, o) { woodPx(x, y, o, [150, 112, 72], 0); },
      function (x, y, o) { woodPx(x, y, o, [92, 62, 40], 1); },
      function (x, y, o) { paintPx(x, y, o, PAINT[2], 2); },
      function (x, y, o) { paintPx(x, y, o, PAINT[3], 3); },
      function (x, y, o) { paintPx(x, y, o, PAINT[4], 4); },
      rustPx, rubberPx, steelPx, jutePx, clothPx,
      function (x, y, o) { if (y < 384) paintPx(x, y, o, PAINT[2 + (y >> 7)], 2 + (y >> 7)); else cardPx(x, y, o); },
      orangePx, bananaPx, mangoPx, guavaPx, applePx
    ];
  }
  function paintAtlas(ctx) {
    noiseTile();
    var painters = atlasPainters();
    for (var i = 0; i < painters.length; i++) paint(ctx, i, painters[i]);
    letters(ctx);
  }
  function atlasCanvas() {
    var cv = document.createElement('canvas'); cv.width = cv.height = AT;
    var ctx = cv.getContext('2d');
    if (!ctx || !ctx.createImageData) return null;
    return { canvas: cv, context: ctx };
  }
  function atlasTexture(canvas) {
    var tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
    return tex;
  }
  function makeAtlas() {
    var surface = atlasCanvas();
    if (!surface) return null;
    paintAtlas(surface.context);
    return atlasTexture(surface.canvas);
  }
  // uv rect [u0, v0(bottom), u1, v1(top)] of an atlas cell, optional sub-window in cell fractions (y down)
  function cellR(ci, sub) {
    var c = ci % 4, r = ci >> 2; sub = sub || [0, 0, 1, 1];
    return [(c + sub[0]) / 4 + INS, 1 - (r + sub[3]) / 4 + INS, (c + sub[2]) / 4 - INS, 1 - (r + sub[1]) / 4 - INS];
  }

  // ---------------------------------------------------------------- geometry builder (one merged buffer per mesh)
  function Bld(ao) { this.p = []; this.n = []; this.t = []; this.c = []; this.i = []; this.ao = ao; this.k = 1; }
  var _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
  Bld.prototype.vert = function (v, n, u, w, rgb) {
    var a = this.ao(v, n, this.k);
    this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.t.push(u, w); this.c.push(rgb[0] * a, rgb[1] * a, rgb[2] * a);
  };
  Bld.prototype.add = function (geo, m, rect, rgb, swap) {
    var P = geo.attributes.position, Nn = geo.attributes.normal, U = geo.attributes.uv, ix = geo.index, base = this.p.length / 3, k;
    _nm.getNormalMatrix(m);
    for (k = 0; k < P.count; k++) {
      _v.fromBufferAttribute(P, k).applyMatrix4(m); _n.fromBufferAttribute(Nn, k).applyMatrix3(_nm).normalize();
      var u = U.getX(k), w = U.getY(k);
      if (swap) { var tmp = u; u = w; w = tmp; }
      this.vert(_v, _n, rect[0] + (rect[2] - rect[0]) * u, rect[1] + (rect[3] - rect[1]) * w, rgb);
    }
    if (ix) for (k = 0; k < ix.count; k++) this.i.push(base + ix.getX(k)); else for (k = 0; k < P.count; k++) this.i.push(base + k);
    geo.dispose();
  };
  // quad a,b,c,d counter-clockwise seen from the front (a bottom-left, b bottom-right, c top-right, d top-left)
  Bld.prototype.quad = function (a, b, c, d, r, rgb) {
    var base = this.p.length / 3, e1 = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    var nn = e1.cross(new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize();
    var uv = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
    [a, b, c, d].forEach(function (p, j) { this.vert(_v.set(p[0], p[1], p[2]), nn, uv[j][0], uv[j][1], rgb); }, this);
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  // (nu x nv) cloth sheet; sides [1] front, [-1] back, [1,-1] both
  Bld.prototype.grid = function (nu, nv, fn, r, rgb, sides) {
    var P = [], i, j, W = nu + 1, self = this;
    for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) P.push(fn(i, j));
    function sub(a, b) { return new THREE.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
    sides.forEach(function (s) {
      var base = self.p.length / 3;
      for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) {
        var du = sub(P[j * W + Math.min(i + 1, nu)], P[j * W + Math.max(i - 1, 0)]);
        var dv = sub(P[Math.min(j + 1, nv) * W + i], P[Math.max(j - 1, 0) * W + i]);
        var nn = du.cross(dv).normalize().multiplyScalar(s), p = P[j * W + i];
        self.vert(_v.set(p[0], p[1], p[2]), nn, mix(r[0], r[2], i / nu), mix(r[1], r[3], j / nv), rgb);
      }
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
        var a = base + j * W + i, b = a + 1, c = a + W + 1, d = a + W;
        if (s > 0) self.i.push(a, b, c, a, c, d); else self.i.push(a, c, b, a, d, c);
      }
    });
  };
  function T(x, y, z, rx, ry, rz, sx, sy, sz) {
    return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
      new THREE.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz));
  }
  // box with its length (and wood grain) along local x, turned by ry about Y and rz about Z
  function box(B, x, y, z, lx, ly, lz, ry, rz, r, rgb) { B.add(new THREE.BoxGeometry(1, 1, 1), T(x, y, z, 0, ry, rz, lx, ly, lz), r, rgb || [1, 1, 1]); }
  var _Y = new THREE.Vector3(0, 1, 0);
  function rod(B, a, b, rad, seg, r, rgb, open, swap) {
    var d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(); d.divideScalar(len);
    var m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2),
      new THREE.Quaternion().setFromUnitVectors(_Y, d), new THREE.Vector3(rad, len, rad));
    B.add(new THREE.CylinderGeometry(1, 1, 1, seg, 1, !!open), m, r, rgb || [1, 1, 1], swap);
  }
  // baked ambient occlusion: darker near the ground, under the deck and on downward faces
  function aoBody(v, n, k) {
    var a = 0.5 + 0.5 * sst(0, 0.72, v.y);
    if (v.y < 0.748 && v.x > -0.47 && v.x < 0.47 && v.z > -0.54 && v.z < 0.84) a *= 0.7;
    if (n.y < -0.6) a *= 0.82; else if (n.y > 0.6) a *= 1.06;
    return a * k;
  }
  function aoFruit(v, n, k) { return k * (0.6 + 0.4 * (n.y * 0.5 + 0.5)); }
  function wood(R) { var y0 = R() * 0.82, x0 = R() * 0.15; return cellR(0, [x0, y0, x0 + 0.85, y0 + 0.16]); }

  // ---------------------------------------------------------------- cart body
  function chassis(B, V, R) {
    var rust = cellR(5), steel = cellR(7), s, k;
    for (s = -1; s <= 1; s += 2) box(B, s * 0.34, 0.69, 0.15, 1.46, 0.045, 0.04, PI / 2, 0, rust);
    [-0.47, -0.30, 0.15, 0.57, 0.78].forEach(function (z) { box(B, 0, 0.69, z, 0.72, 0.035, 0.035, 0, 0, rust, [0.95, 0.95, 0.95]); });
    [-0.48, -0.1, 0.3, 0.78].forEach(function (z) { box(B, 0, 0.7325, z, 0.96, 0.035, 0.05, 0, 0, cellR(1, [0, R() * 0.8, 1, 0.2 + R() * 0.8])); });
    AXLES.forEach(function (za) {
      rod(B, [-0.47, WY, za], [0.47, WY, za], 0.016, 6, rust);
      for (s = -1; s <= 1; s += 2) {
        box(B, s * 0.36, 0.4665, za, 0.014, 0.447, 0.05, 0, 0, rust);
        rod(B, [s * 0.36, WY + 0.05, za], [s * 0.34, 0.67, za + (za < 0 ? -0.22 : 0.22)], 0.008, 4, rust);
        rod(B, [s * 0.455, WY, za], [s * 0.475, WY, za], 0.024, 6, rust, [0.8, 0.8, 0.8]);
        // spoked wheel: rubber tyre, painted steel rim, hub, 12 laced spokes
        var cx = s * WX;
        B.add(new THREE.TorusGeometry(0.236, 0.027, 5, 20), T(cx, WY, za, 0, PI / 2, 0), cellR(6), [1, 1, 1]);
        B.add(new THREE.TorusGeometry(0.205, 0.011, 3, 20), T(cx, WY, za, 0, PI / 2, 0), steel, V.rim);
        rod(B, [cx - 0.042, WY, za], [cx + 0.042, WY, za], 0.03, 8, steel, [0.8, 0.8, 0.8]);
        for (k = 0; k < 12; k++) {
          var a = k / 12 * 2 * PI, t = (k & 1) ? 0.18 : -0.18;
          rod(B, [cx + ((k & 1) ? 0.026 : -0.026), WY + 0.03 * Math.sin(a), za + 0.03 * Math.cos(a)],
            [cx, WY + 0.196 * Math.sin(a + t), za + 0.196 * Math.cos(a + t)], 0.0028, 3, steel, [0.9, 0.9, 0.9], true);
        }
      }
    });
  }
  function deck(B, V, R) {
    var pr = cellR(V.paint), k, s;
    for (k = 0; k < 8; k++) { // eight long planks, each its own slice of the grain, a few darker replacements
      var m = 0.82 + 0.3 * R(), dark = R() < 0.2;
      box(B, -0.42 + 0.12 * k + (R() - 0.5) * 0.004, DY - 0.015 + (R() - 0.5) * 0.004, 0.15 + (R() - 0.5) * 0.01,
        1.40 - R() * 0.02, 0.03, 0.113, PI / 2, 0, dark ? cellR(1, [0, R() * 0.8, 1, 0.2 + R() * 0.8]) : wood(R), [m, m * 0.98, m * 0.95]);
    }
    var ap = cellR(10, [0, V.apron * 0.25, 1, V.apron * 0.25 + 0.25]);
    for (s = -1; s <= 1; s += 2) {
      box(B, s * 0.49, 0.70, 0.15, 1.40, 0.16, 0.02, PI / 2, 0, pr);
      box(B, s * 0.485, 0.805, 0.15, 1.42, 0.05, 0.03, PI / 2, 0, pr, [0.8, 0.8, 0.8]);
      var x = s * 0.5008, za = s > 0 ? Z1 - 0.02 : Z0 + 0.02, zb = s > 0 ? Z0 + 0.02 : Z1 - 0.02; // name reads left-to-right from either side
      B.quad([x, 0.625, za], [x, 0.625, zb], [x, 0.775, zb], [x, 0.775, za], ap, [1, 1, 1]);
      [Z0 + 0.03, Z1 - 0.03].forEach(function (z) { box(B, s * 0.503, 0.70, z, 0.006, 0.17, 0.05, 0, 0, cellR(5)); });
    }
    box(B, 0, 0.70, Z1 + 0.01, 1.0, 0.16, 0.02, 0, 0, pr);
    box(B, 0, 0.70, Z0 - 0.01, 1.0, 0.16, 0.02, 0, 0, pr);
    box(B, 0, 0.805, Z1 - 0.005, 1.0, 0.05, 0.03, 0, 0, pr, [0.8, 0.8, 0.8]);
    box(B, 0, 0.805, Z0 + 0.005, 1.0, 0.05, 0.03, 0, 0, pr, [0.8, 0.8, 0.8]);
    // cloth laid on the planks
    B.grid(12, 8, function (i, j) {
      return [-0.455 + 0.91 * j / 8, DY + 0.008 + 0.01 * (N(i * 13.7 + V.paint * 40, j * 11.3) - 0.5), mix(Z0 + 0.035, Z1 - 0.035, i / 12)];
    }, V.cloth === 9 ? cellR(9, [0, 0.5, 1, 1]) : cellR(8), [1, 1, 1], [1]);
  }
  function handles(B, V) {
    var dw = cellR(1), grip = cellR(9, [0, 0.55, 0.5, 0.9]), s;
    for (s = -1; s <= 1; s += 2) {
      var a = [s * 0.35, 0.715, -0.50], b = [s * 0.40, 0.88, -0.84];
      rod(B, a, b, 0.019, 7, dw, [1, 1, 1], false, true);
      rod(B, [mix(a[0], b[0], 0.68), mix(a[1], b[1], 0.68), mix(a[2], b[2], 0.68)], [mix(a[0], b[0], 0.94), mix(a[1], b[1], 0.94), mix(a[2], b[2], 0.94)], 0.023, 7, grip, [0.9, 0.9, 0.9], true);
    }
    rod(B, [-0.42, 0.88, -0.84], [0.42, 0.88, -0.84], 0.017, 7, dw, [0.9, 0.9, 0.9], false, true);
    // gamcha towel hung over the left handle
    B.grid(5, 6, function (i, j) {
      var t = 0.2 + 0.5 * i / 5, v = j / 6;
      return [-(0.35 + 0.05 * t) - 0.024 - 0.012 * Math.sin(v * 7 + i * 1.3) * v, 0.715 + 0.165 * t - 0.01 - v * 0.30, -0.50 - 0.34 * t];
    }, cellR(9, [0.1, 0.55, 0.6, 0.95]), [0.95, 0.95, 0.95], [1, -1]);
  }
  function shelf(B, F, V, R) {
    var k, s;
    for (k = -1; k <= 1; k++) box(B, k * 0.20, 0.3575, 0.15, 1.2, 0.025, 0.19, PI / 2, 0, wood(R), [0.8, 0.8, 0.8]);
    [-0.43, 0.73].forEach(function (z) {
      box(B, 0, 0.335, z, 0.62, 0.02, 0.04, 0, 0, cellR(5));
      for (s = -1; s <= 1; s += 2) rod(B, [s * 0.30, 0.345, z], [s * 0.33, 0.69, z], 0.007, 4, cellR(5));
    });
    // jute sack of spare stock
    var sg = new THREE.SphereGeometry(1, 10, 7), P = sg.attributes.position;
    for (k = 0; k < P.count; k++) {
      var x = P.getX(k), y = P.getY(k), z = P.getZ(k), d = 1 + 0.24 * (N(x * 40 + 300, z * 40 + y * 30) - 0.5);
      P.setXYZ(k, x * d, Math.max(y, -0.8), z * d);
    }
    sg.computeVertexNormals();
    B.add(sg, T(-0.10, 0.37 + 0.084, -0.22, 0, 0.4, 0, 0.17, 0.105, 0.15), cellR(8), [0.95, 0.9, 0.85]);
    // slatted wooden crate with fruit
    var y0 = 0.37, h = 0.22, cz = 0.48;
    box(B, 0, y0 + 0.006, cz, 0.44, 0.012, 0.36, 0, 0, wood(R));
    for (s = -1; s <= 1; s += 2) for (k = -1; k <= 1; k += 2) box(B, s * 0.2075, y0 + h / 2, cz + k * 0.1675, 0.025, h, 0.025, 0, 0, wood(R), [0.85, 0.85, 0.85]);
    [y0 + 0.05, y0 + 0.17].forEach(function (yy) {
      box(B, 0, yy, cz - 0.174, 0.44, 0.06, 0.012, 0, 0, wood(R)); box(B, 0, yy, cz + 0.174, 0.44, 0.06, 0.012, 0, 0, wood(R));
      box(B, -0.214, yy, cz, 0.36, 0.06, 0.012, PI / 2, 0, wood(R)); box(B, 0.214, yy, cz, 0.36, 0.06, 0.012, PI / 2, 0, wood(R));
    });
    box(B, 0, y0 + 0.15, cz, 0.40, 0.01, 0.32, 0, 0, cellR(8), [0.35, 0.33, 0.3]);
    for (k = 0; k < 12; k++) fruit(F, V.a, -0.15 + (k % 4) * 0.1, y0 + 0.155 + FR[V.a].r * 0.8, cz - 0.1 + Math.floor(k / 4) * 0.1, R, 0.6);
  }
  function weighScale(B) {
    var st = cellR(7), ru = cellR(5);
    box(B, 0.31, DY + 0.035, -0.42, 0.16, 0.07, 0.15, 0, 0, cellR(3), [0.55, 0.5, 0.5]);
    rod(B, [0.31, DY + 0.07, -0.42], [0.31, DY + 0.085, -0.42], 0.085, 14, st, [1.05, 1.0, 0.9]);
    rod(B, [0.39, DY + 0.035, -0.42], [0.40, DY + 0.035, -0.42], 0.026, 10, st, [1.3, 1.3, 1.25]);
    rod(B, [0.425, DY, -0.48], [0.425, DY + 0.03, -0.48], 0.022, 8, ru);
    rod(B, [0.425, DY + 0.03, -0.48], [0.425, DY + 0.052, -0.48], 0.017, 8, ru);
    rod(B, [0.425, DY, -0.40], [0.425, DY + 0.022, -0.40], 0.018, 8, ru);
  }
  function canopy(B) {
    var s, za = -0.56, zb = 0.84;
    [-0.50, 0.80].forEach(function (z) {
      for (s = -1; s <= 1; s += 2) {
        rod(B, [s * 0.505, 0.60, z], [s * 0.505, 1.955, z], 0.017, 6, cellR(0), [1.15, 1.0, 0.65], false, true);
        rod(B, [s * 0.505, 0.69, z], [s * 0.505, 0.73, z], 0.021, 6, cellR(8), [0.8, 0.75, 0.7]); // rope lashing
      }
    });
    function top(x, z) {
      var ax = Math.abs(x), y = 1.965 - 0.04 * Math.sin(PI * (z - za) / (zb - za));
      y -= ax < 0.505 ? 0.03 * (1 - (x / 0.505) * (x / 0.505)) : (ax - 0.505) * 0.45;
      return y + 0.012 * (N(x * 9 + 40, z * 9) - 0.5);
    }
    B.grid(10, 10, function (i, j) { // drop flap, roof, drop flap
      var z = mix(za, zb, j / 10), sd = i === 0 ? 0 : i === 10 ? 1.46 : 0.15 + (i - 1) * 1.16 / 8, x, y;
      if (sd <= 0.15) { x = -0.58 - 0.008 * Math.sin(z * 30); y = top(-0.58, z) - (0.15 - sd); }
      else if (sd >= 1.31) { x = 0.58 + 0.008 * Math.sin(z * 30); y = top(0.58, z) - (sd - 1.31); }
      else { x = -0.58 + (sd - 0.15); y = top(x, z); }
      return [x, y, z];
    }, cellR(9, [0, 0, 1, 0.5]), [1, 1, 1], [1, -1]);
  }

  // ---------------------------------------------------------------- produce
  function fruit(F, kind, x, y, z, R, k) {
    var f = FR[kind], r = f.r * (0.94 + 0.12 * R());
    F.k = k * (0.88 + 0.24 * R());
    F.add(new THREE.SphereGeometry(1, 6, 4), T(x, y, z, (R() - 0.5) * f.tilt, R() * 2 * PI, (R() - 0.5) * f.tilt, r * f.s[0], r * f.s[1], r * f.s[2]),
      cellR(f.cell), [1 + 0.14 * (R() - 0.5), 1 + 0.16 * (R() - 0.5), 1 + 0.12 * (R() - 0.5)]);
  }
  function squircle(g) { // round hemisphere -> rounded-rectangle footprint, matching hc() below
    var P = g.attributes.position;
    for (var i = 0; i < P.count; i++) {
      var x = P.getX(i), z = P.getZ(i), rho = Math.hypot(x, z);
      if (rho > 1e-6) { var cx = x / rho, cz = z / rho, k = 1 / Math.pow(cx * cx * cx * cx + cz * cz * cz * cz, 0.25); P.setXYZ(i, x * k, P.getY(i), z * k); }
    }
    g.computeVertexNormals();
  }
  // a mound: dark fruit-skinned core so gaps read as deeper fruit, one packed layer of fruit on its surface, a few on top
  function heap(F, kind, x0, x1, z0, z1, H, R) {
    var f = FR[kind], r = f.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ex = (x1 - x0) / 2 - 1.1 * r, ez = (z1 - z0) / 2 - 1.1 * r;
    var Hc = H - 0.9 * r, base = DY + 0.008, cg = new THREE.SphereGeometry(1, 12, 4, 0, 2 * PI, 0, PI / 2);
    squircle(cg);
    F.k = 0.42; F.add(cg, T(cx, base, cz, 0, 0, 0, ex, Hc, ez), cellR(f.cell), [0.9, 0.85, 0.8]);
    function hc(x, z) { var u = (x - cx) / ex, w = (z - cz) / ez, q = Math.pow(u * u * u * u + w * w * w * w, 0.25); return q >= 1 ? 0 : Hc * Math.sqrt(1 - q * q); }
    var s = 2.04 * r, row = 0, n = 0, x, z;
    for (z = z0 + r; z <= z1 - r + 1e-4; z += s * 0.866, row++) {
      for (x = x0 + r + (row & 1 ? s * 0.5 : 0); x <= x1 - r + 1e-4; x += s) {
        var jx = x + (R() - 0.5) * 0.24 * r, jz = z + (R() - 0.5) * 0.24 * r, h = hc(jx, jz);
        fruit(F, kind, jx, base + Math.max(r * f.s[1], h + 0.55 * r), jz, R, 0.7 + 0.4 * h / Math.max(Hc, 0.01));
        n++;
      }
    }
    for (var e = Math.round(n * 0.1); e > 0; e--) {
      var ux = cx + (R() - 0.5) * 1.3 * ex, uz = cz + (R() - 0.5) * 1.3 * ez;
      fruit(F, kind, ux, base + hc(ux, uz) + 1.3 * r, uz, R, 1.1);
    }
  }
  function finger(L, rad) { // curved, five-sided banana finger along +x bending up
    var g = new THREE.CylinderGeometry(1, 1, 1, 5, 5, true), P = g.attributes.position, Rc = 0.21;
    for (var i = 0; i < P.count; i++) {
      var t = P.getY(i) + 0.5, a = t * L / Rc, rr = t < 0.001 || t > 0.999 ? 0.002 : rad * Math.pow(Math.sin(PI * t), 0.4);
      var ax = P.getX(i), az = P.getZ(i);
      P.setXYZ(i, Rc * Math.sin(a) - rr * ax * Math.sin(a), Rc * (1 - Math.cos(a)) + rr * ax * Math.cos(a), -rr * az);
    }
    g.computeVertexNormals();
    return g;
  }
  function bananas(F, R) {
    [[-0.42, -0.44, 0.06, 0], [-0.42, -0.27, -0.04, 0], [-0.42, -0.10, 0.05, 0], [-0.17, -0.44, -0.03, 0], [-0.17, -0.27, 0.07, 0],
      [-0.17, -0.10, -0.02, 0], [0.40, -0.16, PI + 0.05, 0], [-0.31, -0.35, 0.25, 1]].forEach(function (h) {
      var y = DY + 0.008 + 0.016 + h[3] * 0.032, M = T(h[0], y, h[1], 0, h[2], 0), L = 0.16 + 0.03 * R();
      var tint = [[1, 1, 1], [0.8, 1.0, 0.6], [0.95, 0.85, 0.7]][Math.floor(R() * 3)];
      F.k = h[3] ? 1.05 : 0.85;
      for (var i = 0; i < 4; i++) {
        F.add(finger(L * (0.92 + 0.12 * R()), 0.0165), M.clone().multiply(T(0.01, 0, (i - 1.5) * 0.03, 0, (i - 1.5) * 0.06, 0)), cellR(12), tint);
      }
      F.add(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6, 1), M.clone().multiply(T(0, 0.004, 0, PI / 2, 0, 0)), cellR(12, [0.3, 0, 0.7, 0.04]), [0.6, 0.5, 0.4]);
      F.add(new THREE.CylinderGeometry(0.009, 0.012, 0.04, 6, 1), M.clone().multiply(T(-0.025, 0.006, 0, 0, 0, PI / 2)), cellR(12, [0.3, 0, 0.7, 0.04]), [0.5, 0.42, 0.32]);
    });
  }
  function tag(F, k, x, y, z) { // hand-lettered cardboard price tag on a stick, readable from both sides
    F.k = 1; rod(F, [x, y - 0.05, z], [x, y + 0.16, z], 0.004, 3, cellR(1), [1, 1, 1], true, true);
    var r = cellR(10, [k * 0.25, 0.75, k * 0.25 + 0.25, 1]), a = y + 0.06, b = y + 0.17, w = 0.055;
    F.k = 1.25;
    F.quad([x + 0.006, a, z + w], [x + 0.006, a, z - w], [x + 0.006, b, z - w], [x + 0.006, b, z + w], r, [1, 1, 1]);
    F.quad([x - 0.006, a, z - w], [x - 0.006, a, z + w], [x - 0.006, b, z + w], [x - 0.006, b, z - w], r, [1, 1, 1]);
  }
  function produce(F, V, R) {
    var top = DY + 0.008;
    if (V.b === 'banana') {
      heap(F, V.a, -0.44, 0.44, 0.0, 0.81, 0.20, R);
      bananas(F, R);
      tag(F, V.tagA, 0.08, top + 0.20, 0.40);
      tag(F, V.tagB, 0.12, top + 0.04, -0.19);
    } else {
      heap(F, V.a, -0.44, 0.44, 0.18, 0.81, 0.17, R);
      heap(F, V.b, -0.44, 0.44, -0.26, 0.14, 0.13, R);
      heap(F, V.b, -0.44, 0.16, -0.52, -0.29, 0.06, R);
      tag(F, V.tagA, 0.06, top + 0.17, 0.50);
      tag(F, V.tagB, -0.08, top + 0.13, -0.06);
    }
  }

  // ---------------------------------------------------------------- prototypes
  function geom(B) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(B.t, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
    g.setIndex(B.i); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
  // exact footprint: Z length LEN centred on 0, width capped at MAXW, lowest point (tyres) on y = 0
  function normalize(Bs) {
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], i, a;
    Bs.forEach(function (B) { for (i = 0; i < B.p.length; i += 3) for (a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], B.p[i + a]); mx[a] = Math.max(mx[a], B.p[i + a]); } });
    var w = mx[0] - mn[0], sx = w > MAXW ? MAXW / w : 1, cx = (mx[0] + mn[0]) / 2, sz = LEN / (mx[2] - mn[2]), cz = (mx[2] + mn[2]) / 2;
    Bs.forEach(function (B) { for (i = 0; i < B.p.length; i += 3) { B.p[i] = (B.p[i] - cx) * sx; B.p[i + 1] -= mn[1]; B.p[i + 2] = (B.p[i + 2] - cz) * sz; } });
    return w * sx;
  }
  function ensureShared(deferAtlas) {
    if (shared) return;
    var tex = null, canvas = null;
    try {
      if (typeof document !== 'undefined') {
        if (deferAtlas) {
          var surface = atlasCanvas();
          if (surface) { canvas = surface.canvas; tex = atlasTexture(canvas); }
        } else {
          tex = makeAtlas(); canvas = tex && tex.image;
        }
      }
    } catch (e) { tex = null; canvas = null; } // no canvas: vertex colours only
    shared = {
      body: new THREE.MeshStandardMaterial({ name: 'cartBody', map: tex, vertexColors: true, roughness: 0.86, metalness: 0 }),
      fruit: new THREE.MeshStandardMaterial({ name: 'cartFruit', map: tex, vertexColors: true, roughness: 0.5, metalness: 0 }),
      canvas: canvas
    };
    atlasReady = !deferAtlas || !tex;
  }
  function clearAtlasWatchdog() {
    if (atlasWatchdog === null) return;
    try { clearTimeout(atlasWatchdog); } catch (_) {}
    atlasWatchdog = null;
  }
  function disposeAtlasWorker() {
    var worker = atlasWorker, url = atlasWorkerUrl;
    atlasWorker = null; atlasWorkerUrl = null;
    clearAtlasWatchdog();
    if (worker) {
      worker.onmessage = worker.onerror = worker.onmessageerror = null;
      try { worker.terminate(); } catch (_) {}
    }
    if (url) try {
      if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
    } catch (_) {}
  }
  function settleAtlas() {
    atlasReady = true;
    disposeAtlasWorker();
    var resolve = atlasResolve; atlasResolve = null;
    if (resolve) resolve(shared && shared.body.map);
  }
  function fallbackAtlas() {
    if (atlasReady) return;
    disposeAtlasWorker();
    try {
      if (!shared || !shared.canvas) throw new Error('cart atlas canvas unavailable');
      var ctx = shared.canvas.getContext('2d');
      if (!ctx || !ctx.createImageData) throw new Error('cart atlas context unavailable');
      paintAtlas(ctx);
      shared.body.map.needsUpdate = true;
    } catch (_) {
      if (shared) {
        shared.body.map = null; shared.fruit.map = null;
        shared.body.needsUpdate = true; shared.fruit.needsUpdate = true;
      }
    }
    settleAtlas();
  }
  function armAtlasWatchdog(initial) {
    clearAtlasWatchdog();
    if (!atlasWorker || atlasReady) return;
    try {
      if (typeof setTimeout !== 'function') { fallbackAtlas(); return; }
      if (initial) {
        atlasWatchdog = setTimeout(function () {
          atlasWatchdog = null;
          if (atlasWorker && !atlasReady) armAtlasWatchdog(false);
        }, 0);
      } else {
        atlasWatchdog = setTimeout(function () {
          atlasWatchdog = null;
          if (atlasWorker && !atlasReady) fallbackAtlas();
        }, 1200);
      }
    } catch (_) { fallbackAtlas(); }
  }
  function atlasWorkerMessage(e) {
    var m = e && e.data;
    if (!m || m.type !== 'paint') { self.postMessage({ type: 'error' }); return; }
    try {
      noiseTile();
      var tiles = new Array(16), ctx = {
        createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
        putImageData: function (img, x, y) { tiles[(y / CELL | 0) * 4 + (x / CELL | 0)] = img.data; }
      };
      for (var i = 0; i < painters.length; i++) paint(ctx, i, painters[i]);
      for (var j = 0; j < tiles.length; j++) {
        if (!(tiles[j] instanceof Uint8ClampedArray) || tiles[j].length !== CELL * CELL * 4)
          throw new Error('invalid cart atlas tile');
      }
      self.postMessage({ type: 'atlas', tiles: tiles }, tiles.map(function (tile) { return tile.buffer; }));
    } catch (_) {
      try { self.postMessage({ type: 'error' }); } catch (_) {}
    }
  }
  function atlasWorkerSource() {
    var helpers = [rng, clamp, sst, mix, noiseTile, N, Nc, set, woodPx, paintPx, rustPx,
      rubberPx, steelPx, jutePx, clothPx, cardPx, orangePx, bananaPx, mangoPx, guavaPx, applePx, paint];
    var painters = atlasPainters();
    var src = 'var PI=Math.PI,CELL=' + CELL + ',PAINT=' + JSON.stringify(PAINT) + ',NZ=null;\n';
    for (var i = 0; i < helpers.length; i++) src += helpers[i].toString() + '\n';
    src += 'var painters=[' + painters.map(function (fn) { return fn.toString(); }).join(',') + '];\n';
    src += atlasWorkerMessage.toString() + '\nself.onmessage=atlasWorkerMessage;';
    return src;
  }
  function installAtlasTiles(tiles) {
    if (!shared || !shared.canvas || !Array.isArray(tiles) || tiles.length !== 16) return false;
    for (var i = 0; i < tiles.length; i++)
      if (!(tiles[i] instanceof Uint8ClampedArray) || tiles[i].length !== CELL * CELL * 4) return false;
    var ctx = shared.canvas.getContext('2d');
    if (!ctx || !ctx.createImageData) return false;
    for (i = 0; i < tiles.length; i++) {
      var image = null;
      if (typeof ImageData === 'function') {
        try { image = new ImageData(tiles[i], CELL, CELL); } catch (_) {}
      }
      if (!image) { image = ctx.createImageData(CELL, CELL); image.data.set(tiles[i]); }
      ctx.putImageData(image, (i % 4) * CELL, (i >> 2) * CELL);
    }
    letters(ctx);
    shared.body.map.needsUpdate = true;
    return true;
  }
  function startAtlasWorker() {
    try {
      if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' ||
          typeof URL.createObjectURL !== 'function' || !shared || !shared.canvas) {
        fallbackAtlas(); return;
      }
      atlasWorkerUrl = URL.createObjectURL(new Blob([atlasWorkerSource()], { type: 'text/javascript' }));
      atlasWorker = new Worker(atlasWorkerUrl);
      var worker = atlasWorker;
      worker.onmessage = function (event) {
        if (atlasWorker !== worker || atlasReady) return;
        try {
          var data = event && event.data;
          if (!data || data.type !== 'atlas' || !installAtlasTiles(data.tiles)) { fallbackAtlas(); return; }
          settleAtlas();
        } catch (_) { fallbackAtlas(); }
      };
      worker.onerror = function (event) {
        if (event && event.preventDefault) event.preventDefault();
        if (atlasWorker === worker) fallbackAtlas();
      };
      worker.onmessageerror = function () { if (atlasWorker === worker) fallbackAtlas(); };
      worker.postMessage({ type: 'paint' });
      armAtlasWatchdog(true);
    } catch (_) { fallbackAtlas(); }
  }
  function prepareAtlas() {
    if (atlasPromise) return atlasPromise;
    ensureShared(true);
    atlasPromise = new Promise(function (resolve) { atlasResolve = resolve; });
    if (atlasReady) settleAtlas();
    else startAtlasWorker();
    return atlasPromise;
  }
  function proto(vi) {
    if (protos[vi]) return protos[vi];
    ensureShared(); noiseTile();
    var V = VARS[vi], R = rng(1013 + vi * 7919), B = new Bld(aoBody), F = new Bld(aoFruit);
    chassis(B, V, R); deck(B, V, R); handles(B, V); shelf(B, F, V, R); weighScale(B);
    if (V.canopy) canopy(B);
    produce(F, V, R);
    var width = normalize([B, F]);
    protos[vi] = { body: geom(B), fruit: geom(F), width: width, tris: (B.i.length + F.i.length) / 3 };
    return protos[vi];
  }

  window.makeFruitCart = function (index) {
    var vi = (((index | 0) % VARS.length) + VARS.length) % VARS.length, P = proto(vi), V = VARS[vi], g = new THREE.Group();
    var mb = new THREE.Mesh(P.body, shared.body), mf = new THREE.Mesh(P.fruit, shared.fruit);
    mb.name = 'cart:body'; mf.name = 'fruit:' + V.a + '+' + V.b;
    [mb, mf].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; g.add(m); });
    g.name = 'fruitCart' + vi;
    g.userData = { kind: 'fruitCart', variant: vi, length: LEN, width: P.width, canopy: V.canopy, fruits: [V.a, V.b], triangles: P.tris };
    return g;
  };
  window.makeFruitCart.variants = VARS.length;
  window.makeFruitCart.prepareAtlas = prepareAtlas;
})();

;
/* city.js — seeded districts north of the market quarter (Free Roam). Classic browser IIFE on window.THREE (r186).

   window.extendCity(scene, world)
     roam.js calls it once, after the lanes are dressed and before visibility, collision, props, people and the light
     field. It lays a street grid north of the quarter's back wall (z < -144), joined to the open ground through the
     gate world.js cuts into the back shops at x ~ 8 (world.gate). Old roads stay first: city roads are appended to
     world.roads, and the city's walls, occluder blocks, landmarks and parked scooters (props, type 'bike') and a few
     carts go into the same arrays. Sets world.city = { seed, roads, streets, districts, gate, eastGate, cols, rows,
     bounds, length, alleys } — alleys lists the narrow gali cuts through inner blocks as {x1, z1, x2, z2, width, name,
     alley} with endpoints on the original block edges at the passage mouths; roads and traffic are unchanged.
     URL ?seed=<integer> picks another layout; without it the city is always the same.

   Layout: a 10 by 14 connected street grid with Gate Road third, more than 8 km of new road and 117 inner blocks,
   ringed by a solid band of buildings, so the only ways in or out are the north gate and the driveable east gate
   (world.city.eastGate) where Well Road meets the right edge. Seven districts differ in wall colours,
   brick share, height, shops, awnings, balconies, roof tanks, street clutter and northern architecture. Every block
   edge on a street is split into narrow houses with real
   openings (recessed shops with goods and a tube light, shutters, doors, windows with sills and grilles), signs,
   tarp awnings, parapets and roof tanks; a plain core fills each block behind them.

   Geometry is merged per world.js material and district (~30 meshes) with the same 'ao' vertex attribute world.js
   bakes. A height map gives each vertex sky occlusion. Roam refits the sun shadow camera as the rider travels north.
   The light field (lightfield.js) clamps to its north row outside its grid; that row is set to open-air light so the
   city and the people in it are not dimmed (installStreetLightField is wrapped; the bake itself is unchanged). */
(function () {
  'use strict';
  var THREE = window.THREE;
  if (!THREE) return;
  var PI = Math.PI, DEFAULT_SEED = 20261212;

  // ---------------------------------------------------------------- seeded random
  var S = 1;
  function rnd() { S = (Math.imul(S, 1664525) + 1013904223) >>> 0; return S / 4294967296; }
  function rr(a, b) { return a + (b - a) * rnd(); }
  function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  var PHONE = false;
  try { PHONE = navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches; } catch (e) {}
  function pick2(a, h) { return a[Math.floor(h * a.length) % a.length]; }
  // run fn on a throwaway random stream so extra dressing never shifts the layout sequence
  function withSeed(fn) { var keep = S; S = (Math.imul(Math.floor(hash2(keep * 1e-6, 7.7) * 4294967295) | 1, 2654435761) >>> 0) || 1; fn(); S = keep; }
  function urlSeed() {
    try { var m = /[?&]seed=(-?\d+)/.exec(window.location.search || ''); if (m) return parseInt(m[1], 10) >>> 0; } catch (e) {}
    return DEFAULT_SEED;
  }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function C(h) { return new THREE.Color(h); }
  function sc(c, f) { return c.clone().multiplyScalar(f); }
  function jc(h, j) { return C(h).multiplyScalar(1 + rr(-j, j)); }
  function hash2(x, z) { var s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
  // Most of the plaster and paving shares these integer noise corners.
  // Preserve double precision and use hash2 directly outside this 576 KiB window.
  var NOISE_LATTICE = null;
  function noiseHash2(x, z) {
    if (!(NOISE_LATTICE && x >= -88 && x <= 167 && z >= -320 && z <= -33)) return hash2(x, z);
    var at = (z + 320) * 256 + x + 88, value = NOISE_LATTICE[at];
    if (Number.isNaN(value)) NOISE_LATTICE[at] = value = hash2(x, z);
    return value;
  }
  function vnoise(x, z) {
    var i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
    fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    var a = noiseHash2(i, j), b = noiseHash2(i + 1, j), c = noiseHash2(i, j + 1), d = noiseHash2(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }

  // ---------------------------------------------------------------- districts and names
  var DIST = [
    { name: 'Tarpaulin Bazaar', walls: ['#d9c7a8', '#e3cf9c', '#cdb89a', '#c9d3c4', '#e0b89a', '#d6c2b0'], brick: 0.15, floors: [1, 3],
      shop: 0.85, shutter: 0.2, awning: 0.8, balcony: 0.15, tank: 0.3, clutter: 'crates', ground: '#bfae92',
      tarp: ['#2a6fc0', '#1d5fae', '#3a8acb', '#c8442a', '#e0a020', '#3a9a4a'] },
    { name: 'Dyers Quarter', walls: ['#c85a7a', '#5a86b0', '#e2a43a', '#8a62a8', '#d8b8c8', '#5a9a8a', '#e6c890'], brick: 0.05, floors: [2, 3],
      shop: 0.6, shutter: 0.3, awning: 0.45, balcony: 0.3, tank: 0.4, clutter: 'drums', ground: '#b9ab96', cloth: true,
      tarp: ['#d23a6a', '#e8b820', '#2a6fc0', '#7a3aa8', '#e86a1e'] },
    { name: 'Kiln Lanes', walls: ['#b8a890', '#c4b49a', '#a89880'], brick: 0.75, floors: [2, 4],
      shop: 0.55, shutter: 0.6, awning: 0.25, balcony: 0.2, tank: 0.5, clutter: 'bricks', ground: '#a99f92',
      tarp: ['#5a6a7a', '#3a5a8a', '#8a5a3a'] },
    { name: 'New Colony', walls: ['#e8dcc4', '#d4e0dc', '#f0d8c0', '#dcd0e4', '#e4e0b8', '#cfe0c8'], brick: 0.1, floors: [3, 5],
      shop: 0.35, shutter: 0.35, awning: 0.3, balcony: 0.6, tank: 0.7, clutter: 'plants', ground: '#b4ab9e',
      tarp: ['#2a8a7a', '#c8442a', '#3a8acb'] },
    { name: 'Haveli Ward', walls: ['#c9a77e', '#d6ba91', '#b99168', '#e0c7a4'], brick: 0.28, floors: [2, 4],
      shop: 0.34, shutter: 0.22, awning: 0.2, balcony: 0.68, tank: 0.42, clutter: 'plants', ground: '#ad9880',
      haveli: true, tarp: ['#7a4934', '#9a6d3f', '#476b61'] },
    { name: 'Cinema Quarter', walls: ['#d1c0a0', '#c8a29a', '#b4bec0', '#e0d1b7'], brick: 0.18, floors: [2, 4],
      shop: 0.68, shutter: 0.3, awning: 0.26, balcony: 0.22, tank: 0.38, clutter: 'drums', ground: '#a79b8d',
      cinema: true, tarp: ['#9b3b31', '#315f65', '#d18b31'] },
    { name: 'Flower Market', walls: ['#fad9b0','#b2ccb8','#eba082','#ebc1ac','#f2e2b4'], brick: 0.08, floors: [1, 2],
      shop: 0.78, shutter: 0.18, awning: 0.76, balcony: 0.42, tank: 0.21, clutter: 'plants', ground: '#b6a793',
      tarp: ['#b83561','#ef8d20','#27857a','#bb4941','#edb92c'] }
  ];
  var V_NAMES = ['Kumhar Street', 'Lantern Lane', 'Canal Road', 'Gate Road', 'Tin Bazaar Road', 'Mill Road', 'Indigo Street', 'Ridge Road', 'Sarrafa Street', 'Grain Market Road'];
  var H_NAMES = ['First Cross', 'Saffron Street', 'Well Road', 'Brass Lane', 'Kiln Road', 'Cinema Road', 'Tank Lane', 'North Mill Road', 'Nursery Road', 'Timber Lane', 'Jalebi Row', 'Sandal Street', 'Bangle Bazaar', 'Marigold Row'];
  var SIGNS = ['#c8281e', '#1d5fae', '#e8b820', '#2f6a4a', '#e8e4d8', '#7a2a6a', '#e86a1e'];
  var GOODS = ['#c83a2a', '#e0a020', '#2a6ac8', '#3a8a3a', '#e8e4d8', '#d86a9a', '#8a5a3a', '#f0c860'];
  var DOORS = ['#3f6e8c', '#2f6a4a', '#7a3a2a', '#5a4632', '#6a7a3a'];
  var TEXS = { plaster: 2.4, paint: 1.6, brick: 1.5, concrete: 2.0, ground: 2.6, metal: 1.1 };
  var GRIME = { plaster: 1, brick: 1, concrete: 1, paint: 1, metal: 1 };

  // ---------------------------------------------------------------- geometry buckets (merged per material + district)
  var BK = {}, AOF = -1, GEO = null, BLOBS = [];
  function bucket(name) {
    var capacity = 32;
    return { name: name, pos: new Float32Array(capacity * 3), nor: new Float32Array(capacity * 3),
      uv: [], col: new Float32Array(capacity * 3), aof: new Float32Array(capacity), idx: [], n: 0 };
  }
  function reserveVertices(b, need) {
    if (need <= b.aof.length) return;
    var capacity = b.aof.length || 32;
    while (capacity < need) capacity *= 2;
    var pos = new Float32Array(capacity * 3), nor = new Float32Array(capacity * 3);
    var col = new Float32Array(capacity * 3), aof = new Float32Array(capacity);
    pos.set(b.pos.subarray(0, b.n * 3)); nor.set(b.nor.subarray(0, b.n * 3));
    col.set(b.col.subarray(0, b.n * 3)); aof.set(b.aof.subarray(0, b.n));
    b.pos = pos; b.nor = nor; b.col = col; b.aof = aof;
  }
  function B(name, d) { var k = name + '|' + d; return BK[k] || (BK[k] = bucket(name)); }
  function pushV(b, x, y, z, nx, ny, nz, u, v, c) {
    reserveVertices(b, b.n + 1);
    var i = b.n, p = i * 3;
    b.pos[p] = x; b.pos[p + 1] = y; b.pos[p + 2] = z;
    b.nor[p] = nx; b.nor[p + 1] = ny; b.nor[p + 2] = nz;
    var f = 1;
    if (GRIME[b.name]) {
      f = 0.82 + 0.26 * vnoise(b.pos[p] * 0.45 + b.pos[p + 1] * 0.3, b.pos[p + 2] * 0.45 - b.pos[p + 1] * 0.55);
      if (Math.abs(b.nor[p + 1]) < 0.5) f *= 0.76 + 0.24 * smooth(0, 1.2, b.pos[p + 1]);
    }
    // Legacy finalize rounded the source color to Float32 before applying grime.
    b.col[p] = Math.fround(c.r) * f; b.col[p + 1] = Math.fround(c.g) * f;
    b.col[p + 2] = Math.fround(c.b) * (f * (GRIME[b.name] ? 0.97 : 1));
    b.uv.push(u, v); b.aof[i] = AOF;
    return b.n++;
  }
  var SEG1 = [0, 1];
  function segs(s) { if (Array.isArray(s)) return s; var n = s || 1; if (n === 1) return SEG1; var a = []; for (var i = 0; i <= n; i++) a.push(i / n); return a; }
  function planar(x, y, z, nx, ny, nz, S0) {
    var ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    if (ay >= ax && ay >= az) return [x / S0, z / S0];
    if (ax >= az) return [z / S0, y / S0];
    return [x / S0, y / S0];
  }
  // quad o + U*us[i] + V*vs[j] facing nr (winding fixed); uv: number = planar world scale, else 0..1
  function quad(b, o, U, V, nr, col, uv, us, vs) {
    us = segs(us); vs = segs(vs);
    var base = b.n, nu = us.length, nv = vs.length, i, j, p = -1;
    if (typeof uv === 'number') {
      var ax = Math.abs(nr[0]), ay = Math.abs(nr[1]), az = Math.abs(nr[2]);
      p = ay >= ax && ay >= az ? 0 : ax >= az ? 1 : 2;
    }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      var x = o[0] + U[0] * us[i] + V[0] * vs[j], y = o[1] + U[1] * us[i] + V[1] * vs[j], z = o[2] + U[2] * us[i] + V[2] * vs[j];
      var tu = us[i], tv = vs[j];
      if (p === 0) { tu = x / uv; tv = z / uv; }
      else if (p === 1) { tu = z / uv; tv = y / uv; }
      else if (p === 2) { tu = x / uv; tv = y / uv; }
      pushV(b, x, y, z, nr[0], nr[1], nr[2], tu, tv, col);
    }
    var cx = U[1] * V[2] - U[2] * V[1], cy = U[2] * V[0] - U[0] * V[2], cz = U[0] * V[1] - U[1] * V[0];
    var flip = (cx * nr[0] + cy * nr[1] + cz * nr[2]) < 0;
    for (j = 0; j < nv - 1; j++) for (i = 0; i < nu - 1; i++) {
      var a = base + j * nu + i, b1 = a + 1, c = a + nu, d = c + 1;
      if (!flip) b.idx.push(a, b1, d, a, d, c); else b.idx.push(a, d, b1, a, c, d);
    }
  }
  // axis-aligned box; skip: faces to omit, X x Y y Z z (upper case = + side); default omits the bottom on the ground
  function box(b, x0, y0, z0, x1, y1, z1, col, uv, skip) {
    var t;
    if (x1 < x0) { t = x0; x0 = x1; x1 = t; } if (z1 < z0) { t = z0; z0 = z1; z1 = t; }
    skip = skip === undefined ? (y0 <= 0.001 ? 'y' : '') : skip;
    var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    if (skip.indexOf('X') < 0) quad(b, [x1, y0, z0], [0, 0, dz], [0, dy, 0], [1, 0, 0], col, uv);
    if (skip.indexOf('x') < 0) quad(b, [x0, y0, z0], [0, 0, dz], [0, dy, 0], [-1, 0, 0], col, uv);
    if (skip.indexOf('Y') < 0) quad(b, [x0, y1, z0], [dx, 0, 0], [0, 0, dz], [0, 1, 0], col, uv);
    if (skip.indexOf('y') < 0) quad(b, [x0, y0, z0], [dx, 0, 0], [0, 0, dz], [0, -1, 0], col, uv);
    if (skip.indexOf('Z') < 0) quad(b, [x0, y0, z1], [dx, 0, 0], [0, dy, 0], [0, 0, 1], col, uv);
    if (skip.indexOf('z') < 0) quad(b, [x0, y0, z0], [dx, 0, 0], [0, dy, 0], [0, 0, -1], col, uv);
  }
  var _v = new THREE.Vector3(), _w = new THREE.Vector3(), _nm = new THREE.Matrix3(), _m4 = new THREE.Matrix4();
  var _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  function mat(x, y, z, ry, sx, sy, sz) {
    _e.set(0, ry || 0, 0); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx || 1, sy || 1, sz || 1);
    return _m4.compose(_p, _q, _s);
  }
  function addGeo(b, g, m, col, uvS) {
    var p = g.attributes.position, nn = g.attributes.normal, base = b.n, k;
    _nm.getNormalMatrix(m);
    for (var i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(m);
      _w.fromBufferAttribute(nn, i).applyMatrix3(_nm).normalize();
      var t = planar(_v.x, _v.y, _v.z, _w.x, _w.y, _w.z, uvS || 1);
      pushV(b, _v.x, _v.y, _v.z, _w.x, _w.y, _w.z, t[0], t[1], col);
    }
    if (g.index) { var ix = g.index.array; for (k = 0; k < ix.length; k++) b.idx.push(base + ix[k]); }
    else for (k = 0; k < p.count; k++) b.idx.push(base + k);
  }
  function blob(x, z, hx, hz) { BLOBS.push(x, z, hx, hz); }

  // ---------------------------------------------------------------- height map (sky AO bake)
  // hAt also returns the fixed 8 m market gate, so every live map starts with
  // that conservative ceiling. stamp() raises it as the Float32 map grows.
  var HM = null, HM_MAX = 8, HX0 = 0, HZ0 = 0, HW = 0, HD = 0, HC = 0.5, GAP = null, EG = null, CLEAR = [];
  // A lot's kerbside strip (where props and clutter would sit) against the keep-clear aprons.
  function lotInClear(L) {
    if (!CLEAR.length || typeof L.F !== 'function') return false;
    var a = L.F(-0.14, -0.04), b = L.F(L.w + 0.14, 1.16);
    var x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
    for (var q = 0; q < CLEAR.length; q++) { var R = CLEAR[q]; if (x1 > R.x0 && x0 < R.x1 && z1 > R.z0 && z0 < R.z1) return true; }
    return false;
  }
  function hAt(x, z) {
    if (z > -144) { // the old quarter's north edge: back shops ~8 m except the gate, open ground past z = -136
      if (z > -136 || x < -42 || x > 38 || (x > GAP.x0 && x < GAP.x1)) return 0;
      return 8;
    }
    var i = Math.floor((x - HX0) / HC), j = Math.floor((z - HZ0) / HC);
    return (i < 0 || j < 0 || i >= HW || j >= HD) ? 0 : HM[j * HW + i];
  }
  function stamp(x0, z0, x1, z1, h) {
    var i0 = Math.max(0, Math.ceil((x0 - HX0) / HC - 0.5)), i1 = Math.min(HW - 1, Math.floor((x1 - HX0) / HC - 0.5));
    var j0 = Math.max(0, Math.ceil((z0 - HZ0) / HC - 0.5)), j1 = Math.min(HD - 1, Math.floor((z1 - HZ0) / HC - 0.5));
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
      var at = j * HW + i;
      if (HM[at] < h) {
        HM[at] = h;
        if (HM[at] > HM_MAX) HM_MAX = HM[at];
      }
    }
  }
  var DIRS = []; for (var dk = 0; dk < 8; dk++) DIRS.push([Math.cos(dk * PI / 4), Math.sin(dk * PI / 4)]);
  function skyV(x, y, z, nx, ny, nz) {
    if (ny < -0.5) return 0.42;
    if (HM_MAX <= y) return 1;
    var vert = ny < 0.5, ox = x + (vert ? nx * 0.3 : 0), oz = z + (vert ? nz * 0.3 : 0), sum = 0, cnt = 0;
    var possibleRise = HM_MAX - y;
    for (var k = 0; k < 8; k++) {
      var dx = DIRS[k][0], dz = DIRS[k][1];
      if (vert && dx * nx + dz * nz < -0.1) continue;
      var mt = 0;
      for (var s = 0.4; s < 18; s *= 1.4) {
        var h = hAt(ox + dx * s, oz + dz * s);
        if (h > y) { var tt = (h - y) / s; if (tt > mt) mt = tt; }
        // Every later tap is farther away and has height <= HM_MAX. Once
        // that best possible slope cannot beat mt, the ray is complete.
        if (mt > 0 && possibleRise / (s * 1.4) <= mt) break;
      }
      sum += 1 / (1 + mt * mt); cnt++;
    }
    return cnt ? sum / cnt : 1;
  }

  // ---------------------------------------------------------------- one narrow house on a street edge
  // L: d (district), F(u, s) -> [x, z] (u along the street, s outward), tx tz nx nz, w width, D depth, H, gH, floors,
  // upName/upCol (body), gName/gCol (ground floor band), kind 'shop' | 'shutter' | 'door' | 'wall'
  function lq(b, L, u0, u1, y0, y1, s, col, uv, nu, nv) {
    var p = L.F(u0, s);
    quad(b, [p[0], y0, p[1]], [L.tx * (u1 - u0), 0, L.tz * (u1 - u0)], [0, y1 - y0, 0], [L.nx, 0, L.nz], col, uv, nu, nv);
  }
  function lbox(b, L, u0, u1, s0, s1, y0, y1, col, uv, skip) {
    var p = L.F(u0, s0), q = L.F(u1, s1);
    box(b, p[0], y0, p[1], q[0], y1, q[1], col, uv, skip);
  }
  function reveal(b, L, o, r, col, uv, withFloor) {
    var p0 = L.F(o.u0, 0), p1 = L.F(o.u1, 0), dn = [-L.nx * r, 0, -L.nz * r], du = [L.tx * (o.u1 - o.u0), 0, L.tz * (o.u1 - o.u0)];
    quad(b, [p0[0], o.y0, p0[1]], dn, [0, o.y1 - o.y0, 0], [L.tx, 0, L.tz], col, uv);
    quad(b, [p1[0], o.y0, p1[1]], dn, [0, o.y1 - o.y0, 0], [-L.tx, 0, -L.tz], col, uv);
    quad(b, [p0[0], o.y1, p0[1]], du, dn, [0, -1, 0], sc(col, 0.85), uv);
    if (withFloor) quad(b, [p0[0], o.y0, p0[1]], du, dn, [0, 1, 0], col, uv);
  }
  // facade plane with holes: rows split at every opening edge and floor line, runs of wall merged per row
  function facade(L, ops) {
    var vs = [0, L.gH, L.H], us = [0, L.w], i, k;
    for (k = 1; k < L.floors; k++) vs.push(L.gH + 3 * k);
    ops.forEach(function (o) { us.push(o.u0, o.u1); vs.push(o.y0, o.y1); });
    function uniq(a) { a.sort(function (p, q) { return p - q; }); return a.filter(function (v, n) { return n === 0 || v - a[n - 1] > 0.01; }); }
    us = uniq(us); vs = uniq(vs);
    for (var j = 0; j < vs.length - 1; j++) {
      var y0 = vs[j], y1 = vs[j + 1], ym = (y0 + y1) / 2, low = ym < L.gH;
      var nm = low ? L.gName : L.upName, col = low ? L.gCol : L.upCol, start = -1;
      for (i = 0; i <= us.length - 1; i++) {
        var hole = true;
        if (i < us.length - 1) {
          var um = (us[i] + us[i + 1]) / 2; hole = false;
          for (k = 0; k < ops.length; k++) { var o = ops[k]; if (um > o.u0 && um < o.u1 && ym > o.y0 && ym < o.y1) { hole = true; break; } }
        }
        if (!hole && start < 0) start = i;
        if (hole && start >= 0) {
          var len = us[i] - us[start];
          lq(B(nm, L.d), L, us[start], us[i], y0, y1, 0, col, TEXS[nm], Math.max(1, Math.round(len / 1.6)), 1);
          start = -1;
        }
      }
    }
  }

  function buildLot(L, out) {
    var d = L.d, w = L.w, D = L.D, H = L.H, gH = L.gH, dist = DIST[d], k;
    var r0 = L.F(0, 0), r1 = L.F(w, -D);
    var bx0 = Math.min(r0[0], r1[0]), bx1 = Math.max(r0[0], r1[0]), bz0 = Math.min(r0[1], r1[1]), bz1 = Math.max(r0[1], r1[1]);
    var fc = L.nx > 0 ? 'X' : L.nx < 0 ? 'x' : L.nz > 0 ? 'Z' : 'z';
    box(B(L.upName, d), bx0, 0, bz0, bx1, H, bz1, L.upCol, TEXS[L.upName], 'yY' + fc);
    quad(B('concrete', d), [bx0, H, bz0], [bx1 - bx0, 0, 0], [0, 0, bz1 - bz0], [0, 1, 0], jc('#a8a196', 0.05), TEXS.concrete);
    stamp(bx0, bz0, bx1, bz1, H + 0.3);

    // ---- openings
    var ops = [], gf = [], kind = L.kind, oh = gH - rr(0.55, 0.8), u0;
    if (kind === 'shop' || kind === 'shutter') {
      var pw = rr(0.25, 0.4);
      if (w - 2 * pw > 4.4) { var hm = w / 2; gf.push({ u0: pw, u1: hm - 0.18 }, { u0: hm + 0.18, u1: w - pw }); }
      else gf.push({ u0: pw, u1: w - pw });
      gf.forEach(function (o, i) {
        o.y0 = 0; o.y1 = oh; o.kind = kind;
        // stock.jpg quadrants: textiles, groceries, footwear, metalware.
        o.trade = [0, 1, 0, 3, 1, 2, 0, 1][(out.lots * 3 + i + d) % 8];
        ops.push(o);
      });
    } else if (kind === 'door' && w > 1.5) {
      var dw = Math.min(rr(0.95, 1.25), w - 0.5); u0 = w < 2.4 ? (w - dw) / 2 : rr(0.35, w - dw - 0.35);
      ops.push({ u0: u0, u1: u0 + dw, y0: 0, y1: 2.15, kind: 'door' });
      var wu = -1; // a window beside the door where there is room (0.35 m clear each side)
      if (w - (u0 + dw) - 0.7 >= 0.9) wu = rr(u0 + dw + 0.35, w - 1.25);
      else if (u0 - 0.7 >= 0.9) wu = rr(0.35, u0 - 1.25);
      if (wu >= 0) ops.push({ u0: wu, u1: wu + 0.9, y0: 0.95, y1: 2.1, kind: 'win' });
    }
    var bal = -1;
    if (w >= 1.8) {
      var nw = Math.max(1, Math.floor((w - 0.4) / 2.1)), ww = rr(0.8, 1.15), sp = w / nw;
      if (L.floors >= 1 && w >= 3 && rnd() < dist.balcony) bal = ri(0, L.floors - 1);
      for (var f = 0; f < L.floors; f++) {
        var yb = gH + 3 * f;
        for (k = 0; k < nw; k++) {
          var cu = (k + 0.5) * sp;
          if (f === bal) ops.push({ u0: cu - 0.5, u1: cu + 0.5, y0: yb + 0.05, y1: yb + 2.3, kind: 'bdoor' });
          else ops.push({ u0: cu - ww / 2, u1: cu + ww / 2, y0: yb + 0.85, y1: yb + 2.2, kind: 'win' });
        }
      }
    }
    facade(L, ops);

    // ---- what sits in each opening
    var grille = rnd() < 0.5, chajja = rnd() < 0.55, frameC = jc(pick(DOORS), 0.08), glass = C('#1c2226');
    var shopIn = jc('#d8cbb4', 0.06), tarp = C(pick(dist.tarp)), sign = C(pick(SIGNS));
    ops.forEach(function (o) {
      var cw = o.u1 - o.u0, cm = (o.u0 + o.u1) / 2;
      if (o.kind === 'shop') {
        var r = Math.min(1.7, D - 0.4);
        AOF = 0.5; reveal(B('paint', d), L, o, r, shopIn, TEXS.paint, true);
        AOF = 0.36; lq(B('paint', d), L, o.u0, o.u1, 0, o.y1, -r, sc(shopIn, 0.7), TEXS.paint, 2, 2);
        AOF = 0.42;
        for (var g = o.u0 + 0.12; g < o.u1 - 0.4; g += rr(0.45, 0.75)) { // goods stacked against the back and the sides
          var gw = rr(0.3, 0.55), gd = rr(0.35, 0.6), y = 0, gn = ri(2, 4);
          for (var gs = 0; gs < gn; gs++) { // stacked cartons and bundles, each a little offset and shaded
            var gh = rr(0.22, 0.42), j0 = rr(-0.03, 0.03);
            var front = -r + gd - rr(0, 0.08), shade = jc(pick(GOODS), 0.1);
            var end = Math.min(o.u1 - 0.08, g + gw + j0);
            lbox(B('cotton', d), L, g + j0, end, -r + 0.05, front, y, y + gh - 0.01, shade, 1, y > 0 ? '' : 'y');
            stockFace(L, g + j0, end, y, y + gh - 0.01, front, o.trade, gs + Math.floor(g * 5));
            y += gh;
          }
        }
        var counter = rr(0.7, 0.9), tint = jc(pick(GOODS), 0.1);
        lbox(B('cotton', d), L, o.u0 + 0.05, o.u0 + 0.45, -r + 0.5, -0.3, 0, counter, tint, 1);
        stockFace(L, o.u0 + 0.05, o.u0 + 0.45, 0, counter, -0.3, o.trade, d);
        AOF = -1;
        lbox(B('glow', d), L, cm - 0.55, cm + 0.55, -r * 0.55 - 0.03, -r * 0.55 + 0.03, o.y1 - 0.08, o.y1 - 0.04, C('#fff6e0'), 1, '');
        lbox(B('metal', d), L, o.u0, o.u1, -0.14, -0.02, o.y1 - 0.32, o.y1, C('#8a8d8c'), TEXS.metal, '');   // rolled shutter
      } else if (o.kind === 'shutter') {
        AOF = 0.55; reveal(B('plaster', d), L, o, 0.14, sc(L.gCol, 0.85), TEXS.plaster, false);
        lq(B('metal', d), L, o.u0, o.u1, 0, o.y1, -0.14, jc('#7d8082', 0.08), TEXS.metal, 2, Math.max(2, Math.round(o.y1 / 0.5)));
        AOF = -1;
        lbox(B('metal', d), L, cm - 0.05, cm + 0.05, -0.14, -0.08, 0.35, 0.5, C('#4a4440'), 1, '');   // lock plate
      } else if (o.kind === 'door' || o.kind === 'bdoor') {
        AOF = 0.5; reveal(B('plaster', d), L, o, 0.22, sc(o.y0 < gH ? L.gCol : L.upCol, 0.85), TEXS.plaster, false);
        AOF = 0.4; lq(B('paint', d), L, o.u0, o.u1, o.y0, o.y1, -0.22, frameC, TEXS.paint);
        AOF = -1;
      } else { // window
        AOF = 0.5; reveal(B('plaster', d), L, o, 0.16, sc(o.y0 < gH ? L.gCol : L.upCol, 0.84), TEXS.plaster, true);
        AOF = 0.35; lq(B('metal', d), L, o.u0, o.u1, o.y0, o.y1, -0.15, glass, TEXS.metal);
        lbox(B('paint', d), L, cm - 0.025, cm + 0.025, -0.15, -0.1, o.y0, o.y1, frameC, 1, '');
        AOF = -1;
        if (grille) for (var gb = 1; gb < 4; gb++) { var gu = o.u0 + cw * gb / 4; lbox(B('metal', d), L, gu - 0.01, gu + 0.01, -0.06, -0.04, o.y0, o.y1, C('#2c2926'), 1, ''); }
        lbox(B('concrete', d), L, o.u0 - 0.07, o.u1 + 0.07, 0, 0.1, o.y0 - 0.07, o.y0, C('#a39d90'), TEXS.concrete, '');
        if (chajja && o.y0 > gH) lbox(B('concrete', d), L, o.u0 - 0.18, o.u1 + 0.18, 0, 0.42, o.y1 + 0.12, o.y1 + 0.19, C('#a8a296'), TEXS.concrete, '');
      }
    });

    // ---- shop signs and tarp awnings
    gf.forEach(function (o) {
      o.sign = o.kind === 'shop' || rnd() < 0.4;
      if (o.sign) lbox(B('paint', d), L, o.u0 + 0.05, o.u1 - 0.05, 0, 0.07, oh + 0.2, Math.min(gH - 0.12, oh + 0.75), sign, 1, '');
      if (o.kind !== 'shop' || rnd() > dist.awning) return;
      var a = rr(1.1, 1.7), yt = oh + 0.1, yd = yt - 0.42;
      o.awning = { depth: a, top: yt, bottom: yd };
      var dv = [L.nx * a, yd - yt, L.nz * a], nrm = new THREE.Vector3(L.nx * (yt - yd), a, L.nz * (yt - yd)).normalize();
      var bt = B('cotton', d), span = o.u1 - o.u0 + 0.24, panels = Math.ceil(span / 0.27);
      var striped = hash2(r0[0], r0[1]) > 0.52;
      for (var j = 0; j < panels; j++) {
        var u = o.u0 - 0.12 + span * j / panels, step = span / panels, p = L.F(u, 0);
        var fabric = striped && j % 2 ? C('#d6c8ac') : sc(tarp, 0.66 + 0.18 * hash2(u, gH));
        var hem = 0.17 + 0.045 * Math.sin(PI * (j + 0.5) / panels);
        // Double-sided weave, faded stitching and a rolled bar below the lip.
        var start = bt.n;
        quad(bt, [p[0], yt, p[1]], [L.tx * step, 0, L.tz * step], dv, nrm.toArray(), fabric);
        lq(bt, L, u, u + step, yd - hem, yd, a, fabric);
        for (var v = start; v < bt.n; v++) {
          bt.uv[v * 2] = 100 + (u + step * bt.uv[v * 2]) * 0.8;
          bt.uv[v * 2 + 1] *= v < start + 4 ? a : hem;
        }
      }
      lbox(B('metal', d), L, o.u0 - 0.16, o.u1 + 0.16, a - 0.055, a, yd - 0.045, yd, C('#756d5c'), 1, '');
      [o.u0, o.u1].forEach(function (u) {
        var p = L.F(u, 0), q = L.F(u, a);
        rope(B('wire', d), [p[0], gH, p[1]], [q[0], yd, q[1]], 0.02, C('#393933'));
      });
    });

    // Rain pipes, masonry clamps and bundled service runs break up the
    // long party walls. Hashing local positions preserves the street layout.
    var kit = hash2(r0[0] * 1.8, r0[1] * 1.8), metal = B('metal', d);
    if (kit > 0.34 && w > 1) {
      var px = L.F(0.12, 0.095), pipe = kit > 0.69 ? C('#797064') : C('#ada392');
      addGeo(metal, GEO.cyl, mat(px[0], 0.12, px[1], 0, 0.054, H - 0.1, 0.054), pipe, 0.8);
      for (var yc = 0.44; yc < H; yc += 2.14)
        lbox(metal, L, 0.044, 0.196, 0, 0.164, yc, yc + 0.048, C('#4c4238'), 0.6, '');
    }
    if (L.floors > 0 && bal !== 0) {
      var p0 = L.F(0, 0.18), p1 = L.F(w, 0.18), cable = B('wire', d);
      for (var line = 0; line < 2; line++) {
        var cy = gH + 0.51 + line * 0.09;
        rope(cable, [p0[0], cy, p0[1]], [p1[0], cy, p1[1]], 0.14 + kit * 0.18 + line * 0.07, C('#272219'));
      }
      lbox(metal, L, 0.02, 0.23, 0, 0.21, gH + 0.32, gH + 0.68, C('#5e6460'), 1, '');
    }

    // Northern Haveli Ward houses use carved lintels, deep jambs and narrow facade pilasters.
    if (dist.haveli) {
      var carved = C('#b28b61');
      ops.forEach(function (o) {
        if (o.y0 < gH || (o.kind !== 'win' && o.kind !== 'bdoor')) return;
        var jamb = Math.min(0.09, (o.u1 - o.u0) * 0.12);
        lbox(B('concrete', d), L, o.u0 - 0.08, o.u1 + 0.08, 0.02, 0.18, o.y1 + 0.03, o.y1 + 0.12, carved, TEXS.concrete, '');
        lbox(B('concrete', d), L, o.u0 - 0.08, o.u0 - 0.08 + jamb, 0.02, 0.14, o.y0, o.y1 + 0.03, sc(carved, 0.9), TEXS.concrete, '');
        lbox(B('concrete', d), L, o.u1 + 0.08 - jamb, o.u1 + 0.08, 0.02, 0.14, o.y0, o.y1 + 0.03, sc(carved, 0.9), TEXS.concrete, '');
      });
      for (var pil = 1.4; pil < w - 1.0; pil += 3.2) {
        lbox(B('paint', d), L, pil - 0.035, pil + 0.035, 0.015, 0.055, gH + 0.18, H - 0.82, sc(L.gCol, 0.76), 1, '');
        lbox(B('concrete', d), L, pil - 0.12, pil + 0.12, 0, 0.16, H - 0.9, H - 0.76, carved, TEXS.concrete, '');
      }
    }

    // ---- floor band, balcony, parapet, roof tank
    var conc = jc('#c9c3b8', 0.04);
    lbox(B('concrete', d), L, 0, w, 0, 0.08, gH - 0.08, gH + 0.1, conc, TEXS.concrete, '');
    if (bal >= 0) {
      var yb2 = gH + 3 * bal, bu0 = Math.max(0.1, w * 0.12), bu1 = Math.min(w - 0.1, w * 0.88);
      lbox(B('concrete', d), L, bu0, bu1, 0, 0.9, yb2 - 0.12, yb2, conc, TEXS.concrete, '');
      lbox(B(L.upName, d), L, bu0, bu1, 0.8, 0.9, yb2, yb2 + 0.95, L.upCol, TEXS[L.upName], '');
      lbox(B(L.upName, d), L, bu0, bu0 + 0.1, 0, 0.8, yb2, yb2 + 0.95, L.upCol, TEXS[L.upName], '');
      lbox(B(L.upName, d), L, bu1 - 0.1, bu1, 0, 0.8, yb2, yb2 + 0.95, L.upCol, TEXS[L.upName], '');
      lbox(B('concrete', d), L, bu0 - 0.02, bu1 + 0.02, -0.02, 0.92, yb2 + 0.95, yb2 + 1.01, conc, TEXS.concrete, '');
    }
    var ph = rr(0.7, 1.0);
    lbox(B(L.upName, d), L, 0, w, -0.22, 0, H, H + ph, L.upCol, TEXS[L.upName], '');
    lbox(B('concrete', d), L, -0.02, w + 0.02, -0.26, 0.04, H + ph, H + ph + 0.07, conc, TEXS.concrete, '');
    if (rnd() < dist.tank && w > 2.2 && D > 3) {
      var tp = L.F(rr(0.9, w - 0.9), -rr(1.3, D - 1.3));
      box(B('concrete', d), tp[0] - 0.55, H, tp[1] - 0.55, tp[0] + 0.55, H + 0.3, tp[1] + 0.55, conc, TEXS.concrete, 'y');
      addGeo(B('plastic', d), GEO.cyl, mat(tp[0], H + 0.3, tp[1], 0, 0.52, 1.05, 0.52), C('#262626'), 1);
    }
    // ---- drain strip along the foot of the wall
    var dp = L.F(0, 0);
    quad(B('paint', d), [dp[0], 0.006, dp[1]], [L.tx * w, 0, L.tz * w], [L.nx * 0.3, 0, L.nz * 0.3], [0, 1, 0], C('#3a342c'), 1);

    // ---- in front: a parked scooter, a cart, or the district's clutter
    // The east gate corridor keeps its full width clear: nothing kerbside there.
    var used = false, kerb = EG && L.F(w / 2, 0.7);
    var onGate = kerb && kerb[0] > EG.x0 - 0.05 && kerb[0] < EG.x1 + 0.05 && kerb[1] > EG.z0 - 0.05 && kerb[1] < EG.z1 + 0.05;
    // gali lanes keep their whole route and mouths free of parked props and kerbside clutter
    if (!onGate && !L.alley && !lotInClear(L)) {
      if (w >= 2.8 && kind !== 'shutter' && out.bikes < 44 && rnd() < 0.13) {
        var bp = L.F(rr(1.2, w - 1.2), 0.62), along = Math.abs(L.tx) > 0.5;
        out.props.push({ x: bp[0], z: bp[1], yaw: (along ? PI / 2 : 0) + (rnd() < 0.5 ? PI : 0), type: 'bike' });
        out.bikes++; used = true;
      } else if (d === 0 && kind === 'shop' && w >= 3 && out.carts < 4 && rnd() < 0.08) {
        var cp = L.F(rr(1.1, w - 1.1), 0.95);
        out.props.push({ x: cp[0], z: cp[1], yaw: Math.abs(L.tx) > 0.5 ? PI / 2 : 0, type: 'cart' });
        out.carts++; used = true;
      }
      if (!used && w >= 2 && rnd() < 0.32) clutter(L, dist.clutter, out);
    }

    // ---- lived-in dressing: lane clutter, wall-mounted fittings, hanging signs, door tarps
    // Placement draws from a position hash (hr) and clutter() runs on a throwaway seed, so the layout's rnd() sequence
    // is untouched. Floor props stay within 0.62 m of the wall: a lane (3.1 m+) keeps >= 1.8 m of riding channel.
    var lane = !!L.alley, hk = 0, dn = (lane ? 1 : 0.4) * (PHONE ? 0.5 : 1);
    function hr() { hk++; return hash2(r0[0] * 1.37 + hk * 17.3, r0[1] * 0.91 + hk * 5.1); }
    function jh(h, j) { return C(h).multiplyScalar(1 + (hr() - 0.5) * 2 * j); } // not jc(): that draws from rnd()
    function opFree(a, b, y0, y1) {
      return ops.every(function (o) { return a >= o.u1 + 0.1 || b <= o.u0 - 0.1 || y0 >= o.y1 + 0.1 || y1 <= o.y0 - 0.1; });
    }
    var fit = w >= 2;
    // window AC units on a bracket beside upper windows, with a drip stain running down the wall
    if (fit) ops.forEach(function (o) {
      if (o.kind !== 'win' || o.y0 < gH || hr() > 0.3 * dn) return;
      var au = hr() < 0.5 ? o.u1 + 0.14 : o.u0 - 0.76, ay = o.y0 + 0.25;
      if (au < 0.05 || au + 0.62 > w - 0.05 || !opFree(au, au + 0.62, ay - 0.9, ay + 0.45)) return;
      var pb = B('paint', d);
      lbox(pb, L, au, au + 0.62, 0, 0.36, ay, ay + 0.42, jh('#d9d6cf', 0.05), 1, '');
      lq(pb, L, au + 0.05, au + 0.57, ay + 0.06, ay + 0.34, 0.362, C('#3b3d3e'), 1);
      for (var gl = 0; gl < 4; gl++) lq(pb, L, au + 0.05, au + 0.57, ay + 0.1 + gl * 0.06, ay + 0.125 + gl * 0.06, 0.366, C('#6a6c6c'), 1);
      lbox(B('metal', d), L, au + 0.08, au + 0.12, 0, 0.3, ay - 0.1, ay, C('#4c4640'), 1, '');
      lbox(B('metal', d), L, au + 0.5, au + 0.54, 0, 0.3, ay - 0.1, ay, C('#4c4640'), 1, '');
      AOF = 0.6; lq(pb, L, au + 0.2, au + 0.32, ay - 0.9, ay - 0.1, 0.014, C('#5a5046'), 1); AOF = -1;
    });
    // electricity meter box with a short conduit run
    if (fit && hr() < 0.45 * dn) for (var mt = 0; mt < 3; mt++) {
      var mu = 0.15 + hr() * (w - 0.7), my = 1.45 + hr() * 0.4;
      if (!opFree(mu, mu + 0.34, my - 0.05, my + 0.5)) continue;
      lbox(B('metal', d), L, mu, mu + 0.34, 0, 0.13, my, my + 0.44, jh('#8d918c', 0.06), 1, '');
      lq(B('metal', d), L, mu + 0.05, mu + 0.29, my + 0.1, my + 0.34, 0.132, C('#2a2f33'), 1);
      lbox(B('metal', d), L, mu + 0.15, mu + 0.19, 0, 0.05, my + 0.44, H - 0.3 > my + 1.4 ? my + 1.4 : my + 0.7, C('#4b4a45'), 1, '');
      break;
    }
    // small hanging blade sign on an iron bracket, above head height
    if (fit && hr() < 0.34 * dn) for (var hs = 0; hs < 3; hs++) {
      var su = 0.3 + hr() * (w - 0.7), sy = gH - 0.7;
      if (!opFree(su - 0.05, su + 0.1, sy, sy + 0.5)) continue;
      var sg = C(pick2(SIGNS, hr())), sb = B('paint', d);
      lbox(sb, L, su, su + 0.04, 0.02, 0.5, sy, sy + 0.4, sg, 1, '');
      lbox(sb, L, su - 0.003, su + 0.043, 0.07, 0.45, sy + 0.05, sy + 0.35, sc(sg, 1.35), 1, '');
      lbox(B('metal', d), L, su + 0.01, su + 0.03, 0, 0.5, sy + 0.4, sy + 0.43, C('#2a2724'), 1, '');
      break;
    }
    // sloped tarpaulin over a plain doorway (lanes mostly)
    if (hr() < 0.5 * dn) ops.forEach(function (o) {
      if (o.kind !== 'door' || o.y0 > 0.01 || o.tarp) return;
      o.tarp = true;
      var ta = 0.72, tu0 = Math.max(0, o.u0 - 0.2), tu1 = Math.min(w, o.u1 + 0.2), yt = o.y1 + 0.3, yd = yt - 0.34;
      var tc = sc(C(pick2(DIST[d].tarp, hr())), 0.8), bt = B('cotton', d), tp = L.F(tu0, 0), st = bt.n;
      quad(bt, [tp[0], yt, tp[1]], [L.tx * (tu1 - tu0), 0, L.tz * (tu1 - tu0)], [L.nx * ta, yd - yt, L.nz * ta],
        new THREE.Vector3(L.nx * (yt - yd), ta, L.nz * (yt - yd)).normalize().toArray(), tc);
      lq(bt, L, tu0, tu1, yd - 0.14, yd, ta, tc);
      for (var tv = st; tv < bt.n; tv++) { bt.uv[tv * 2] = 100 + (tu0 + (tu1 - tu0) * bt.uv[tv * 2]) * 0.8; bt.uv[tv * 2 + 1] *= tv < st + 4 ? ta : 0.14; }
      [tu0, tu1].forEach(function (u) { var q0 = L.F(u, 0), q1 = L.F(u, ta); rope(B('wire', d), [q0[0], yt, q0[1]], [q1[0], yd, q1[1]], 0.02, C('#393933')); });
    });
    // floor props against the wall: crates, plants, sacks, water pots and cans, gas cylinders, an occasional scooter
    function wallBox(u0, u1, s1) {
      var a = L.F(u0, 0.1), b = L.F(u1, s1);
      out.walls.push({ x1: Math.min(a[0], b[0]), z1: Math.min(a[1], b[1]), x2: Math.max(a[0], b[0]), z2: Math.max(a[1], b[1]), name: 'city clutter' });
      blob((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]) / 2 + 0.1, Math.abs(a[1] - b[1]) / 2 + 0.1);
    }
    var pb2 = B('plastic', d), yawW = Math.abs(L.tx) > 0.5 ? 0 : PI / 2;
    function floorProp() {
      var t = hr(), u = 0.5 + hr() * Math.max(0, w - 1.6), p, q, k2;
      if (t < 0.22) { withSeed(function () { clutter(L, 'crates', out); }); return; }
      if (t < 0.38) { withSeed(function () { clutter(L, 'plants', out); }); return; }
      if (t < 0.58) {                                   // sacks stacked two high
        for (k2 = 0; k2 < 3; k2++) {
          p = L.F(u + k2 * 0.42 - (k2 > 1 ? 0.42 : 0), 0.3);
          addGeo(pb2, GEO.ball, mat(p[0], 0.13 + (k2 > 1 ? 0.24 : 0), p[1], yawW + (hr() - 0.5) * 0.3, 0.27, 0.15, 0.2), jh('#c9b78f', 0.1), 1);
        }
        wallBox(u - 0.3, u + 0.95, 0.5);
      } else if (t < 0.8) {                             // terracotta water pot and a blue jerrycan
        p = L.F(u, 0.3); q = L.F(u + 0.55, 0.28);
        addGeo(pb2, GEO.ball, mat(p[0], 0.3, p[1], 0, 0.27, 0.27, 0.27), jh('#a8582e', 0.1), 1);
        addGeo(pb2, GEO.cyl, mat(p[0], 0.5, p[1], 0, 0.14, 0.12, 0.14), jh('#a8582e', 0.1), 1);
        lbox(pb2, L, u + 0.43, u + 0.67, 0.16, 0.4, 0, 0.36, jh('#2f5aa0', 0.1), 1, '');
        wallBox(u - 0.3, u + 0.7, 0.58);
      } else {                                          // gas cylinders, one or two
        for (k2 = 0; k2 < 1 + (hr() < 0.5 ? 1 : 0); k2++) {
          p = L.F(u + k2 * 0.4, 0.26);
          addGeo(pb2, GEO.cyl, mat(p[0], 0, p[1], 0, 0.17, 0.5, 0.17), jh('#b3261e', 0.1), 1);
          addGeo(pb2, GEO.ball, mat(p[0], 0.47, p[1], 0, 0.17, 0.09, 0.17), jh('#b3261e', 0.1), 1);
          addGeo(pb2, GEO.cyl, mat(p[0], 0.54, p[1], 0, 0.06, 0.1, 0.06), C('#3a3a3a'), 1);
        }
        wallBox(u - 0.2, u + 0.4 + 0.4, 0.46);
      }
    }
    if (!onGate && fit && !lotInClear(L)) {
      if (lane && w >= 2.8 && kind !== 'shutter' && (out.laneBikes || 0) < (PHONE ? 5 : 10) && hr() < 0.12) {
        var lb = L.F(1.2 + hr() * (w - 2.4), 0.5);
        out.props.push({ x: lb[0], z: lb[1], yaw: (Math.abs(L.tx) > 0.5 ? PI / 2 : 0) + (hr() < 0.5 ? PI : 0), type: 'bike' });
        out.laneBikes = (out.laneBikes || 0) + 1;
      } else if (hr() < (lane ? 0.62 : 0.2) * (PHONE ? 0.5 : 1)) floorProp();
      if (lane && hr() < 0.3 * (PHONE ? 0.5 : 1)) floorProp();
    }

    // ---- record the parcel for the optional dressing modules
    // L.F closes over the loop's shared `ou`, which has moved on by the time the dressers run: rebind it to the
    // origin captured while it still points at this lot.
    var origin = L.F(0, 0), parcel = Object.assign({}, L);
    parcel.F = function (u, s) { return [origin[0] + L.tx * u + L.nx * s, origin[1] + L.tz * u + L.nz * s]; };
    parcel.balcony = bal;
    parcel.openings = ops.slice();
    out.parcels.push(parcel);
  }

  // weathered produce crate: open top showing the fruit, a darker rim, hand slot on the street face
  var CRATES = ['#9a3f2c', '#2f5a8e', '#4f7a3a', '#8a6a44', '#7a7a70'];
  var PRODUCE = ['#d8a020', '#e07020', '#a82a2a', '#6a8a2a', '#c8b070'];
  function crate(L, d, cu, y0, col, filled) {
    var y1 = y0 + 0.34, b = B('plastic', d), dk = sc(col, 0.62);
    lbox(b, L, cu, cu + 0.5, 0.2, 0.62, y0, y1 - 0.04, col, 1, y0 > 0 ? 'Y' : 'yY');
    lbox(b, L, cu - 0.01, cu + 0.51, 0.19, 0.63, y1 - 0.04, y1, dk, 1, 'yY');                    // rim band
    lq(B('paint', d), L, cu + 0.16, cu + 0.34, y1 - 0.13, y1 - 0.08, 0.623, C('#141210'), 1);   // hand slot
    var p = L.F(cu, 0.2), q = L.F(cu + 0.5, 0.62);                                                  // fruit (or the dark inside)
    AOF = 0.55;
    quad(b, [Math.min(p[0], q[0]), y1 - 0.06, Math.min(p[1], q[1])], [Math.abs(q[0] - p[0]), 0, 0], [0, 0, Math.abs(q[1] - p[1])], [0, 1, 0],
      filled ? jc(pick(PRODUCE), 0.12) : C('#2a2622'), 1, 2, 2);
    AOF = -1;
  }
  // Cross section of the rolled rims, moulded hoops and shoulder, UVs matched
  // to the three printed strips on the same skin sheet as the market drums.
  var DRUM = [[0, .25], [.036, .28], [.07, .276], [.225, .278], [.24, .292], [.267, .292],
    [.28, .278], [.603, .278], [.616, .292], [.641, .292], [.654, .278], [.806, .277],
    [.856, .259], [.868, .267], [.896, .267], [.9, .242], [.885, .236]];
  function streetDrum(x, z, district, row, tint) {
    var b = B('drum' + (row + 1), district), base = b.n, n = 16, turn = hash2(x, z) * 2 * PI;
    for (var j = 0; j < DRUM.length; j++) {
      var ring = DRUM[j], lo = DRUM[Math.max(j - 1, 0)], hi = DRUM[Math.min(j + 1, DRUM.length - 1)];
      var dr = hi[1] - lo[1], dy = hi[0] - lo[0], len = Math.hypot(dr, dy);
      for (var i = 0; i <= n; i++) {
        var a = turn + i * PI * 2 / n, sx = Math.sin(a), sz = Math.cos(a);
        pushV(b, x + sx * ring[1], ring[0], z + sz * ring[1], sx * dy / len, -dr / len, sz * dy / len,
          i / n, (2 - row) / 3 + 0.015 + (ring[0] / 0.9) * (1 / 3 - 0.03), tint);
        if (i && j) {
          var q = base + j * (n + 1) + i;
          b.idx.push(q-n-2, q-n-1, q, q-n-2, q, q-1);
        }
      }
    }
    var lid = B('plastic', district), cap = C(['#315d92', '#306643', '#45698a'][row]);
    addGeo(lid, GEO.cyl, mat(x, 0.858, z, turn, 0.244, 0.027, 0.244), cap);
    addGeo(lid, GEO.cyl, mat(x + Math.sin(turn) * 0.16, 0.885, z + Math.cos(turn) * 0.16, turn, 0.044, 0.017, 0.044), sc(cap, 0.48));
  }
  function clutter(L, type, out) {
    var d = L.d, u0 = rr(0.3, L.w - 1.5), u1 = u0, k, p, room = L.w - u0 - 0.1;
    if (type === 'crates') {
      var nc = Math.min(ri(2, 3), Math.floor((room + 0.08) / 0.58));
      for (k = 0; k < nc; k++) {
        var cu = u0 + k * 0.58, col = jc(pick(CRATES), 0.08), two = rnd() < 0.5;
        crate(L, d, cu, 0, col, !two);
        if (two) crate(L, d, cu + 0.03, 0.36, sc(col, 1.05), true);
        u1 = cu + 0.5;
      }
    } else if (type === 'drums') {
      var nd = Math.min(ri(2, 4), Math.floor((L.w - u0 - 0.05) / 0.62));
      for (k = 0; k < nd; k++) {
        p = L.F(u0 + 0.3 + k * 0.62, 0.5);
        streetDrum(p[0], p[1], d, pick([0, 1, 2]), jc('#ddd8cc', 0.1));
        u1 = u0 + 0.6 + k * 0.62;
      }
    } else if (type === 'bricks') {
      var bl = rr(0.9, 1.4); lbox(B('brick', d), L, u0, u0 + bl, 0.2, 0.8, 0, rr(0.5, 0.8), jc('#d8c4b4', 0.05), TEXS.brick); u1 = u0 + bl;
    } else {
      var np = Math.min(ri(2, 3), Math.floor((room + 0.05) / 0.5));
      for (k = 0; k < np; k++) {
        p = L.F(u0 + 0.25 + k * 0.5, 0.42);
        addGeo(B('plastic', d), GEO.cyl, mat(p[0], 0, p[1], 0, 0.19, 0.34, 0.19), jc('#a8582e', 0.08), 1);
        addGeo(B('plastic', d), GEO.ball, mat(p[0], 0.55, p[1], rr(0, 3), 0.26, rr(0.22, 0.34), 0.26), jc('#3f6e2e', 0.12), 1);
        u1 = u0 + 0.45 + k * 0.5;
      }
    }
    if (u1 - u0 < 0.2) return; // nothing fitted: no wall either
    var a = L.F(u0 - 0.05, 0.15), b = L.F(u1 + 0.05, 0.85);
    out.walls.push({ x1: Math.min(a[0], b[0]), z1: Math.min(a[1], b[1]), x2: Math.max(a[0], b[0]), z2: Math.max(a[1], b[1]), name: 'city clutter' });
    blob((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]) / 2 + 0.1, Math.abs(a[1] - b[1]) / 2 + 0.1);
  }

  // ---------------------------------------------------------------- blocks
  function districtAt(x, z, P) {
    if (z < P.flowerEdge) return 6;
    var col = x < P.xCut1 ? 0 : x < P.xCut2 ? 1 : 2;
    return col + (z > P.zMid ? 0 : 3);
  }
  function cell(c, streets, P, out) {
    var E = [
      { s: 'N', ax: c.x0, az: c.z0, tx: 1, tz: 0, nx: 0, nz: -1, len: c.x1 - c.x0, perp: c.z1 - c.z0 },
      { s: 'S', ax: c.x0, az: c.z1, tx: 1, tz: 0, nx: 0, nz: 1, len: c.x1 - c.x0, perp: c.z1 - c.z0 },
      { s: 'W', ax: c.x0, az: c.z0, tx: 0, tz: 1, nx: -1, nz: 0, len: c.z1 - c.z0, perp: c.x1 - c.x0 },
      { s: 'E', ax: c.x1, az: c.z0, tx: 0, tz: 1, nx: 1, nz: 0, len: c.z1 - c.z0, perp: c.x1 - c.x0 }
    ];
    var rects = [], inset = { N: 0, S: 0, W: 0, E: 0 };
    E.forEach(function (e) {
      var iv = [];
      streets.forEach(function (r) { // street rectangles that share this edge
        var touch = e.s === 'N' ? Math.abs(r.z1 - c.z0) < 0.01 : e.s === 'S' ? Math.abs(r.z0 - c.z1) < 0.01 : e.s === 'W' ? Math.abs(r.x1 - c.x0) < 0.01 : Math.abs(r.x0 - c.x1) < 0.01;
        if (!touch) return;
        var a = e.tx ? Math.max(r.x0, c.x0) - c.x0 : Math.max(r.z0, c.z0) - c.z0, b = e.tx ? Math.min(r.x1, c.x1) - c.x0 : Math.min(r.z1, c.z1) - c.z0;
        if (b - a > 0.3) iv.push([a, b, r.alley ? 1 : 0]);
      });
      if (!iv.length) return;
      iv.sort(function (p, q) { return p[0] - q[0]; }); // T-ends and crossings touch the same edge: merge
      iv = iv.reduce(function (m, I) { var l = m[m.length - 1]; if (l && I[0] <= l[1] + 0.01) { l[1] = Math.max(l[1], I[1]); l[2] = l[2] || I[2]; } else m.push(I.slice()); return m; }, []);
      var D = Math.min(rr(6.5, 9), e.perp / 2 - 0.3);
      if (D < 2.5) return;
      inset[e.s] = D;
      function F0(u, s) { return [e.ax + e.tx * u + e.nx * s, e.az + e.tz * u + e.nz * s]; }
      // corners already built by the rows along the other axis
      rects.forEach(function (R) {
        var p = F0(0, 0), q = F0(e.len, -D);
        if (R.x1 <= Math.min(p[0], q[0]) + 0.01 || R.x0 >= Math.max(p[0], q[0]) - 0.01 || R.z1 <= Math.min(p[1], q[1]) + 0.01 || R.z0 >= Math.max(p[1], q[1]) - 0.01) return;
        var ra = e.tx ? R.x0 - c.x0 : R.z0 - c.z0, rb = e.tx ? R.x1 - c.x0 : R.z1 - c.z0, nx = [];
        iv.forEach(function (I) {
          if (rb <= I[0] || ra >= I[1]) { nx.push(I); return; }
          if (ra > I[0]) nx.push([I[0], ra, I[2]]);
          if (rb < I[1]) nx.push([rb, I[1], I[2]]);
        });
        iv = nx;
      });
      iv.forEach(function (I) {
        var u = I[0];
        while (u < I[1] - 0.05) {
          var w = rr(3.0, 6.4);
          if (I[1] - u - w < 2.4) w = I[1] - u;
          var ou = u;
          var F = function (uu, s) { return F0(ou + uu, s); };
          var m = F(w / 2, -D / 2), dd = districtAt(m[0], m[1], P), dist = DIST[dd];
          var floors = ri(dist.floors[0], dist.floors[1]), gH = rr(3.1, 3.45);
          var brick = rnd() < dist.brick, upCol = brick ? jc('#e2d6cc', 0.06) : jc(pick(dist.walls), 0.05);
          var paintG = rnd() < 0.5, kind;
          if (w < 1.6) kind = 'wall';
          else if (rnd() < dist.shop) kind = rnd() < dist.shutter ? 'shutter' : 'shop';
          else kind = rnd() < 0.6 ? 'door' : 'wall';
          var L = { d: dd, F: F, tx: e.tx, tz: e.tz, nx: e.nx, nz: e.nz, w: w, D: D, floors: floors, gH: gH,
            H: gH + floors * 3 + rr(0.1, 0.35), upName: brick ? 'brick' : 'plaster', upCol: upCol,
            gName: paintG ? 'paint' : (brick ? 'brick' : 'plaster'), gCol: paintG ? jc(pick(dist.walls), 0.06) : upCol, kind: kind, alley: I[2] };
          buildLot(L, out);
          var p0 = F(0, 0), p1 = F(w, -D);
          rects.push({ x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]), z0: Math.min(p0[1], p1[1]), z1: Math.max(p0[1], p1[1]) });
          out.lots++;
          u += w;
        }
      });
    });
    // the rest of the block behind the street rows: plain back buildings
    var cx0 = c.x0 + inset.W, cx1 = c.x1 - inset.E, cz0 = c.z0 + inset.N, cz1 = c.z1 - inset.S;
    if (cx1 - cx0 > 0.5 && cz1 - cz0 > 0.5) {
      var dd2 = districtAt((cx0 + cx1) / 2, (cz0 + cz1) / 2, P), ch = rr(5.5, 9.5);
      box(B('plaster', dd2), cx0 + 0.05, 0, cz0 + 0.05, cx1 - 0.05, ch, cz1 - 0.05, jc(pick(DIST[dd2].walls), 0.05).multiplyScalar(0.92), TEXS.plaster, 'y');
      stamp(cx0, cz0, cx1, cz1, ch);
    }
    out.walls.push({ x1: c.x0, z1: c.z0, x2: c.x1, z2: c.z1, name: 'city block' });
    out.blocks.push({ x1: c.x0, z1: c.z0, x2: c.x1, z2: c.z1 });
  }

  // ---------------------------------------------------------------- street furniture
  // The market's stock atlas has folded fabric in cells 0–3 and cut-out garments in 6–12.
  function stockFace(L, left, right, bottom, top, depth, trade, variation) {
    var b = B(trade === 0 ? 'stock' : 'retail', L.d), n = b.n;
    var flip = L.tx * L.nz - L.tz * L.nx < 0;
    lq(b, L, left, right, bottom, top, depth + 0.005, C('#dfd9d2'), null);
    for (var i = n; i < b.n; i++) {
      var u = b.uv[i * 2], v = b.uv[i * 2 + 1];
      if (flip) u = 1 - u;
      if (!trade) {
        b.uv[i * 2] = (variation % 4 + 0.02 + u * 0.96) / 4;
        b.uv[i * 2 + 1] = 0.755 + v * 0.24;
      } else {
        b.uv[i * 2] = (trade % 2) * 0.5 + 0.012 + (variation % 3 + u) * 0.158;
        b.uv[i * 2 + 1] = (trade < 2 ? 0.5 : 0) + 0.012 + (variation % 4 + v) * 0.119;
      }
    }
  }
  function laundry(b, vert, x, z, top, w, h, tint, s, span) {
    var base = b.n, phase = x * 13 + z * 5, cell = 6 + Math.floor(vnoise(x * 6, z * 6) * 6.999);
    var hem = tint.clone().lerp(C('#fff4df'), 0.32);
    tint.lerp(C('#fff4df'), 0.72);
    // A pinned shoulder and a looser hem. Derive normals from the fold slope
    // so ridges pick up sunlight even on the plain backs of the garments.
    // Given s and span (top = anchor height of a clothesline), each column pins
    // to the 8-segment 0.25-sag cable rope() actually draws at (s + w * u) / span.
    for (var j = 0; j <= 4; j++) for (var i = 0; i <= 10; i++) {
      var u = i / 10, v = j / 4, a = u * PI * 4 + phase + v * 0.48, amp = (0.009 + 0.035 * v) * (span === undefined ? 1 : v);
      var pin = top;
      if (span !== undefined) {
        var tt = (s + w * u) / span, k8 = Math.min(7, Math.floor(tt * 8)), ft = tt * 8 - k8;
        var t0 = k8 / 8, t1 = t0 + 0.125;
        pin = top - 0.25 * 4 * (t0 * (1 - t0) + (t1 * (1 - t1) - t0 * (1 - t0)) * ft);
      }
      var dz = amp * Math.sin(a) + 0.06 * v * v, slope = amp * 4 * PI * Math.cos(a) / w;
      var inv = 1 / Math.sqrt(1 + slope * slope), side = -slope * inv;
      var y = pin - h * v + 0.027 * v * v * Math.sin(1.5 * a);
      var k = pushV(b, x + (vert ? w * u : dz), y, z + (vert ? dz : w * u),
        vert ? side : inv, 0, vert ? inv : side, (cell % 4 + 0.01 + 0.98 * u) / 4,
        1 - (Math.floor(cell / 4) + 0.01 + 0.98 * v) / 4, sc(j === 4 ? hem : tint, 0.88 + 0.12 * Math.sin(a)));
      if (!i || !j) continue;
      if (vert) b.idx.push(k - 12, k - 1, k, k - 12, k, k - 11);
      else b.idx.push(k - 12, k, k - 1, k - 12, k - 11, k);
    }
    if (window.streetCloth) {
      window.streetCloth.tag(b, base, top, h, phase, vert ? [0, 1] : [1, 0], true);
      // tag() broadcasts one scalar pinY; on a line each column pins to its own
      // rope height, which the top row's positions already carry.
      if (span !== undefined) {
        var cl = b.cl;
        for (var ci = 0; ci <= 10; ci++) for (var cj = 0; cj <= 4; cj++)
          cl[(base + cj * 11 + ci) * 4] = b.pos[(base + ci) * 3 + 1];
      }
    }
  }
  function rope(b, a, c, sag, col, radius) { // 8 sagging segments, sharing the six vertices in each cable section
    var N = 8, dx = c[0] - a[0], dz = c[2] - a[2], L = Math.hypot(dx, dz) || 1;
    radius = radius === undefined ? 0.012 : radius;
    var px = -dz / L * radius, pz = dx / L * radius;
    function vertex(x, y, z, nx, ny, nz) {
      var uv = planar(x, y, z, nx, ny, nz, 1);
      return pushV(b, x, y, z, nx, ny, nz, uv[0], uv[1], col);
    }
    for (var k = 0; k <= N; k++) {
      var t = k / N, p = [a[0] + dx * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + dz * t];
      var base = b.n;
      vertex(p[0] - px, p[1], p[2] - pz, 0, -1, 0);
      vertex(p[0] - px + 2 * px, p[1], p[2] - pz + 2 * pz, 0, -1, 0);
      vertex(p[0], p[1] - radius, p[2], px, 0, pz);
      vertex(p[0], p[1] - radius + 2 * radius, p[2], px, 0, pz);
      vertex(p[0], p[1] - radius, p[2], -px, 0, -pz);
      vertex(p[0], p[1] - radius + 2 * radius, p[2], -px, 0, -pz);
      if (k) {
        var from = base - 6;
        // The underside and positive side keep quad()'s forward winding.
        b.idx.push(from, from + 6, from + 7, from, from + 7, from + 1);
        b.idx.push(from + 2, from + 8, from + 9, from + 2, from + 9, from + 3);
        // The opposite side uses quad()'s reversed winding.
        b.idx.push(from + 4, from + 11, from + 10, from + 4, from + 5, from + 11);
      }
    }
  }
  function streetLife(r, streets, P) {
    var vert = r.z1 - r.z0 > r.x1 - r.x0, len = vert ? r.z1 - r.z0 : r.x1 - r.x0, t = rr(5, 10), CAB = C('#1e1c1a');
    function inCross(x, z) { return streets.some(function (o) { return o !== r && x > o.x0 - 1.5 && x < o.x1 + 1.5 && z > o.z0 - 1.5 && z < o.z1 + 1.5; }); }
    for (; t < len - 4; t += rr(9, 16)) {
      var x = vert ? (r.x0 + r.x1) / 2 : r.x0 + t, z = vert ? r.z0 + t : (r.z0 + r.z1) / 2;
      if (inCross(x, z)) continue;
      var d = districtAt(x, z, P), y = rr(5.2, 6.6), y2 = y + rr(-0.4, 0.4);
      var a = vert ? [r.x0, y, z] : [x, y, r.z0], c = vert ? [r.x1, y2, z + rr(-1.5, 1.5)] : [x + rr(-1.5, 1.5), y2, r.z1];
      rope(B('wire', d), a, c, rr(0.35, 0.7), CAB, 0.022);
      // Service wires share one attachment but carry different loads.
      var offset = vert ? [0, 0.16, 0.32] : [0.32, 0.16, 0];
      rope(B('wire', d), a, c.map(function (v, j) { return v + offset[j]; }), 0.23, CAB, 0.018);
      if (Math.sin(t * 5) > 0) rope(B('wire', d), a.map(function (v, j) { return v - offset[j] * 2; }), c, 0.98, CAB, 0.018);
      if (DIST[d].cloth && rnd() < 0.7) { // dyed cloth drying on a lower line across the street
        var yl = rr(4.2, 4.6), a2 = vert ? [r.x0, yl, z + 2] : [x + 2, yl, r.z0], c2 = vert ? [r.x1, yl, z + 2] : [x + 2, yl, r.z1];
        rope(B('wire', d), a2, c2, 0.25, CAB);
        var span = vert ? r.x1 - r.x0 : r.z1 - r.z0, bt = B('stock', d);
        for (var s = 0.9; s < span - 1.2; s += rr(0.95, 1.4)) {
          var hgt = rr(0.9, 1.3), wd = rr(0.6, 0.9), col = jc(pick(DIST[d].tarp), 0.1);
          laundry(bt, vert, vert ? r.x0 + s : x + 2, vert ? z + 2 : r.z0 + s, yl, wd, hgt, col, s, span);
        }
      }
    }
  }
  function clockChowk(x, z, out, district) {
    var d = district === undefined ? 3 : district;
    var b = B('concrete', d), pl = B('plaster', d), cream = C('#e8dcc0'), stone = C('#b4ac9e');
    box(b, x - 1.2, 0, z - 1.2, x + 1.2, 0.35, z + 1.2, stone, TEXS.concrete);
    box(b, x - 0.9, 0.35, z - 0.9, x + 0.9, 0.6, z + 0.9, stone, TEXS.concrete, '');
    box(pl, x - 0.55, 0.6, z - 0.55, x + 0.55, 6.2, z + 0.55, cream, TEXS.plaster, '');
    box(pl, x - 0.75, 6.2, z - 0.75, x + 0.75, 7.7, z + 0.75, cream, TEXS.plaster, '');
    box(b, x - 0.85, 7.7, z - 0.85, x + 0.85, 7.85, z + 0.85, stone, TEXS.concrete, '');
    addGeo(b, GEO.cone, mat(x, 7.85, z, PI / 4, 0.9, 1.1, 0.9), stone, TEXS.concrete);
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (n) {
      var fx = x + n[0] * 0.76, fz = z + n[1] * 0.76, ry = Math.atan2(n[0], n[1]);
      addGeo(B('paint', d), GEO.disc, mat(fx, 6.95, fz, ry, 0.55, 0.55, 1), C('#f2eee2'), 1);
      var hb = B('metal', d), ox = n[0] * 0.012, oz = n[1] * 0.012;
      box(hb, fx + ox - (n[1] ? 0.02 : 0.004), 6.93, fz + oz - (n[0] ? 0.02 : 0.004), fx + ox + (n[1] ? 0.02 : 0.004), 7.32, fz + oz + (n[0] ? 0.02 : 0.004), C('#1e1c1a'), 1, '');
      box(hb, fx + ox - (n[1] ? 0.26 : 0.004), 6.93, fz + oz - (n[0] ? 0.26 : 0.004), fx + ox + (n[1] ? 0.02 : 0.004), 6.97, fz + oz + (n[0] ? 0.02 : 0.004), C('#1e1c1a'), 1, '');
    });
    stamp(x - 1.2, z - 1.2, x + 1.2, z + 1.2, 7.7);
    out.walls.push({ x1: x - 1.25, z1: z - 1.25, x2: x + 1.25, z2: z + 1.25, name: 'clock tower' });
    blob(x, z, 1.5, 1.5);
  }
  // Theatre gateway over Indigo Street in Cinema Quarter. The columns sit near the road margins and leave a 5.7 m
  // clear passage; only those columns are colliders, while the marquee beam is high above traffic.
  function natrajTalkies(x, z, out) {
    var b = B('landmark:natraj', 5), stone = C('#c4ad82'), deep = C('#542f32'), red = C('#8b312b'), cream = C('#eee0bf');
    [-3.25, 2.85].forEach(function (dx) {
      box(b, x + dx, 0, z - 0.48, x + dx + 0.4, 5.45, z + 0.48, stone, TEXS.concrete, 'y');
      box(b, x + dx - 0.06, 4.95, z - 0.57, x + dx + 0.46, 5.2, z + 0.57, sc(stone, 0.84), TEXS.concrete, '');
      out.walls.push({ x1: x + dx - 0.03, z1: z - 0.5, x2: x + dx + 0.43, z2: z + 0.5, name: 'Natraj Talkies column' });
    });
    box(b, x - 3.45, 5.35, z - 0.48, x + 3.45, 6.05, z + 0.48, deep, TEXS.concrete, '');
    box(b, x - 3.58, 6.05, z - 0.58, x + 3.58, 6.2, z + 0.58, red, TEXS.concrete, '');
    box(b, x - 3.55, 4.59, z - 0.66, x + 3.55, 5.36, z + 0.66, red, 1, '');
    box(b, x - 3.63, 4.48, z - 0.74, x + 3.63, 4.6, z + 0.74, deep, 1, '');
    [-1, 1].forEach(function (side) {
      var px = x + side * 3.05;
      box(b, px - 0.24, 0, z - 0.5, px + 0.24, 1.25, z + 0.5, deep, 1, '');
      box(b, px - 0.11, 1.25, z - 0.5, px + 0.11, 4.48, z + 0.5, red, 1, '');
      for (var i = 0; i < 3; i++) {
        var bx = px - side * i * 0.22;
        box(b, bx - 0.08, 6.2, z - 0.34, bx + 0.08, 7.36 - i * 0.32, z + 0.34, i === 1 ? red : cream, 1, '');
      }
    });
    blob(x, z, 3.7, 0.8);
  }
  // Two wooden stalls flank a clear central aisle at the end of Gate Road.
  // The light garlands and baskets share one mesh with the stalls.
  function flowerMarket(x, z, out) {
    var b = B('landmark:flowers', 6), wood = C('#84452c'), bamboo = C('#ce9955'), gold = C('#eda827');
    var foliage = C('#38632b'), shade = C('#253f38'), teal = C('#117368'), cream = C('#ffe3a4');
    var petals = ['#ff8510','#ffcc21','#dc2953','#f9eee1','#f46886'].map(C);
    var bud = new THREE.IcosahedronGeometry(1, 0);
    function bunch(X, Y, Z, size, color) {
      addGeo(b, bud, mat(X, Y, Z, hash2(X, Z + Y) * PI, size, size * .88, size), color);
    }
    [-1,1].forEach(function (side) {
      var cx = x + side * 4.48, cloth = side < 0 ? C('#a72746') : teal;
      var a = cx - 1.42, d = cx + 1.42;
      box(b, a, .09, z - .52, d, .86, z + .6, wood);
      for (var slat = 0; slat < 14; slat++)
        box(b, a + .202 * slat, .13, z + .59, a + .202 * slat + .19, .84, z + .63, sc(wood, .65 + .6 * hash2(slat, side)));
      box(b, a - .09, .84, z - .61, d + .09, .93, z + .69, bamboo);
      blob(cx, z, 1.93, 1.01);
      out.walls.push({x1: a - .09, x2: d + .09, z1: z - .61, z2: z + .69, name: 'flower stall'});
      [a, d].forEach(function (xx) {
        addGeo(b, GEO.cyl, mat(xx, 0, z, 0, .066, 4.4, .066), bamboo);
        for (var h = 1; h < 4.4; h += .43)
          addGeo(b, GEO.cyl, mat(xx, h, z, 0, .074, .058, .074), wood);
      });
      // Sloping striped textile, with a scalloped lower edge.
      for (var i = 0; i < 12; i++) {
        var u = a - .2 + .27 * i, color = i % 3 === 0 ? cream : cloth;
        [-1,1].forEach(function (face) {
          quad(b, [u, 3.36, z - .92], [.27, 0, 0], [0, -.62, 2.05], [0, .956 * face, .29 * face], color);
        });
        box(b, u, 2.62, z + 1.11, u + .27, 2.75, z + 1.13, color);
        addGeo(b, GEO.ball, mat(u + .135, 2.625, z + 1.12, 0, .139, .115, .019), color);
        for (var j = 0; j < 6 + 5 * Math.sin(PI * (i % 4) / 4); j++)
          bunch(u + .14, 2.57 - .076 * j, z + .87, .062, petals[(i + Math.floor(j / 4)) % 4]);
      }
      for (var k = 0; k < 5; k++) {
        var X = cx + (k - 2) * .556;
        addGeo(b, GEO.cyl, mat(X,.93,z+.2,0,.25,.17,.25), wood);
        for (var band = 0; band < 3; band++)
          addGeo(b, GEO.cyl, mat(X,.94 + .064 * band,z+.2,0,.263,.023,.263), bamboo);
        bunch(X, 1.1, z+.2, .252, foliage);
        for (var n = 0; n < 34; n++) {
          var r = .24 * Math.sqrt(n / 34), angle = n * 2.4;
          bunch(X + r * Math.cos(angle), 1.28 - 2.7 * r * r, z + .2 + r * Math.sin(angle), .075, sc(petals[side < 0 ? k : 4 - k], .66 + hash2(n,k) * .69));
        }
      }
    });
    box(b, x - 6.02, 4.22, z - .09, x + 6.02, 4.37, z + .09, wood);
    box(b, x - 2.47, 4.09, z - .12, x + 2.47, 5.31, z + .12, gold);
    box(b, x - 2.41, 4.15, z - .13, x + 2.41, 5.25, z + .13, shade);
    for (var strand = 0; strand < 4; strand++) {
      for (var t = 0; t <= 36; t++) {
        var f = t / 36, drop = Math.sin(f * PI);
        var px = x - 5.9 + (strand + f) * 2.95;
        bunch(px, 4.25 - .9 * drop, z + .18, .091, petals[Math.floor(t / 5) % 2]);
        bunch(px, 4.09 - .59 * drop, z + .23, .063, t % 7 ? petals[3] : foliage);
      }
    }
    bud.dispose();
  }
  function flowerSign(group, site) {
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 224;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#11473b'; ctx.fillRect(0,0,1024,224);
    ctx.strokeStyle = '#efbd62'; ctx.lineWidth = 4; ctx.strokeRect(8,8,1008,208);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd36a'; ctx.font = 'bold 66px sans-serif';
    ctx.fillText('फूल मंडी',512,82);
    ctx.fillStyle = '#fff6cf'; ctx.font = '900 99px Georgia, serif'; ctx.fillText('PHOOL MANDI',512,187,890);
    var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    var panel = new THREE.Mesh(new THREE.PlaneGeometry(4.78,1.08), new THREE.MeshBasicMaterial({map:tex}));
    panel.name = 'city:flowers:sign'; panel.position.set(site.x,4.7,site.z+.14);
    group.add(panel);
  }

  function cinemaSigns(group, site) {
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#521621'; ctx.fillRect(0, 0, 1024, 192);
    ctx.strokeStyle = '#fa9856'; ctx.lineWidth = 3; ctx.strokeRect(7, 7, 1010, 178);
    ctx.shadowColor = '#ff4f0d'; ctx.shadowBlur = 13;
    ctx.fillStyle = '#fff4af'; ctx.textAlign = 'center';
    ctx.font = '900 108px Arial, sans-serif'; ctx.fillText('NATRAJ  TALKIES', 512, 133, 865);
    for (var i = 0; i < 34; i++) {
      ctx.beginPath(); ctx.arc(22 + i * 29.7, 23, 5, 0, 2 * PI); ctx.fill();
      ctx.beginPath(); ctx.arc(22 + i * 29.7, 169, 5, 0, 2 * PI); ctx.fill();
    }
    var map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    var sign = new THREE.MeshBasicMaterial({ map: map }), face = new THREE.PlaneGeometry(6.94, 1.39);
    [-1, 1].forEach(function (side) {
      var panel = new THREE.Mesh(face, sign); panel.name = 'city:cinema:marquee';
      panel.position.set(site.x, 5.32, site.z + side * 0.68); panel.rotation.y = side === 1 ? 0 : PI;
      group.add(panel);
    });
  }
  // Open, stepped stone chhatri at a wide northern junction. The 2.3 m plinth leaves more than
  // 5 m clear across an 8 m cross street for riders and delivery traffic.
  function raniBaoliPavilion(x, z, out) {
    var b = B('landmark:baoli', 4), sandstone = C('#c5a77e'), pale = C('#dfc69b'), shade = C('#765743'), water = C('#39787a');
    box(b, x - 1.15, 0, z - 1.15, x + 1.15, 0.22, z + 1.15, shade, TEXS.concrete, 'y');
    box(b, x - 0.98, 0.22, z - 0.98, x + 0.98, 0.42, z + 0.98, sandstone, TEXS.concrete, '');
    box(b, x - 0.78, 0.42, z - 0.78, x + 0.78, 0.58, z + 0.78, pale, TEXS.concrete, '');
    box(b, x - 0.57, 0.58, z - 0.57, x + 0.57, 0.73, z + 0.57, water, TEXS.concrete, '');
    [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]].forEach(function (p) {
      box(b, x + p[0] - 0.075, 0.73, z + p[1] - 0.075, x + p[0] + 0.075, 2.75, z + p[1] + 0.075, sandstone, TEXS.concrete, 'y');
      box(b, x + p[0] - 0.12, 0.73, z + p[1] - 0.12, x + p[0] + 0.12, 0.88, z + p[1] + 0.12, pale, TEXS.concrete, '');
    });
    box(b, x - 0.72, 2.72, z - 0.72, x + 0.72, 2.9, z + 0.72, pale, TEXS.concrete, '');
    box(b, x - 0.9, 2.9, z - 0.9, x + 0.9, 3.08, z + 0.9, sandstone, TEXS.concrete, '');
    var green = C('#28685e'), gold = C('#cd9135');
    addGeo(b, GEO.cyl, mat(x, 3.08, z, 0, 0.8, 0.2, 0.8), shade);
    var dome = new THREE.SphereGeometry(1, 28, 12, 0, 2 * PI, 0, PI / 2);
    addGeo(b, dome, mat(x, 3.28, z, 0, 0.74, 0.86, 0.74), green);
    dome.dispose();
    for (var j = 0; j < 16; j++) {
      var a = j * PI / 8;
      addGeo(b, GEO.ball, mat(x + 0.72 * Math.cos(a), 3.3, z + 0.72 * Math.sin(a), -a, 0.115, 0.23, 0.135), pale);
    }
    addGeo(b, GEO.cyl, mat(x, 4.05, z, 0, 0.045, 0.65, 0.045), gold);
    addGeo(b, GEO.ball, mat(x, 4.17, z, 0, 0.21, 0.13, 0.21), gold);
    addGeo(b, GEO.ball, mat(x, 4.42, z, 0, 0.095, 0.145, 0.095), gold);
    out.walls.push({ x1: x - 1.17, z1: z - 1.17, x2: x + 1.17, z2: z + 1.17, name: 'Rani Baoli Pavilion' });
    blob(x, z, 1.4, 1.4);
  }
  function gateArch(g, out) {
    var b = B('concrete', 0), stone = C('#c4bba8'), x0 = g.x0, x1 = g.x1, cx = (x0 + x1) / 2;
    box(b, x0, 0, -144.45, x0 + 0.5, 5.4, -143.55, stone, TEXS.concrete);
    box(b, x1 - 0.5, 0, -144.45, x1, 5.4, -143.55, stone, TEXS.concrete);
    box(b, x0, 4.6, -144.5, x1, 5.45, -143.5, stone, TEXS.concrete, '');
    box(b, x0 - 0.1, 5.45, -144.6, x1 + 0.1, 5.6, -143.4, sc(stone, 0.9), TEXS.concrete, '');
    var sw = Math.min(3.6, (x1 - x0) - 1.6);
    box(B('paint', 0), cx - sw / 2, 4.68, -143.5, cx + sw / 2, 5.36, -143.44, C('#2f6a4a'), 1, '');
    box(B('paint', 0), cx - sw / 2 + 0.12, 4.98, -143.44, cx + sw / 2 - 0.12, 5.06, -143.42, C('#e8dcb0'), 1, '');
    out.walls.push({ x1: x0, z1: -144.45, x2: x0 + 0.5, z2: -143.55, name: 'gate pillar' });
    out.walls.push({ x1: x1 - 0.5, z1: -144.45, x2: x1, z2: -143.55, name: 'gate pillar' });
  }

  // ---------------------------------------------------------------- ground
  function ground(P) {
    var b = B('ground', 'g'), st = 2, nx = Math.ceil((P.XB - P.XA) / st), nz = Math.ceil((P.Z1 - P.ZN) / st), base = b.n;
    for (var j = 0; j <= nz; j++) for (var i = 0; i <= nx; i++) {
      var x = Math.min(P.XB, P.XA + i * st), z = Math.min(P.Z1, P.ZN + j * st);
      // a touch darker than the old quarter's open ground: wide city streets read as pale slabs otherwise
      var c = C(DIST[districtAt(x, z, P)].ground).multiplyScalar(2.45);
      var n1 = vnoise(x * 0.3, z * 0.3), n2 = vnoise(x * 1.1 + 5, z * 1.1), n3 = vnoise(x * 0.07 + 9, z * 0.07), n4 = vnoise(x * 0.16 + 3, z * 0.16 + 7);
      c.multiplyScalar(0.74 + 0.26 * n1 + 0.1 * n2 + 0.12 * n4);
      // damp, dusty band along the wall feet (the old quarter's ground does the same at its walls)
      if (hAt(x + 1.2, z) > 0.5 || hAt(x - 1.2, z) > 0.5 || hAt(x, z + 1.2) > 0.5 || hAt(x, z - 1.2) > 0.5) { c.r *= 0.84; c.g *= 0.83; c.b *= 0.8; }
      if (n3 > 0.62) { var wet = smooth(0.62, 0.8, n3); c.r *= 1 - 0.3 * wet; c.g *= 1 - 0.3 * wet; c.b *= 1 - 0.26 * wet; }
      pushV(b, x, 0, z, 0, 1, 0, x / TEXS.ground, z / TEXS.ground, c);
    }
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
      var a = base + j * (nx + 1) + i, a1 = a + 1, c2 = a + nx + 1, d = c2 + 1;
      b.idx.push(a, c2, d, a, d, a1);
    }
  }

  // ---------------------------------------------------------------- meshes
  var FALLBACK = {};
  function material(M, name) {
    if (M && M[name]) return M[name];
    return FALLBACK[name] || (FALLBACK[name] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0,
      emissive: name === 'glow' ? 0xfff2d0 : 0x000000, emissiveIntensity: name === 'glow' ? 1 : 0 }));
  }
  // Pack a finished vec3 attribute into a normalized 16-bit buffer, halving
  // the upload, but only when every component is finite and inside [lo, hi].
  // One stray value (HDR colour, wild normal, NaN) keeps the whole bucket on
  // the original floats — no clamping, the raw array is reused as-is.
  function pack16(src, lo, hi, scale, Type) {
    var out = new Type(src.length);
    for (var i = 0; i < src.length; i++) {
      var v = src[i];
      if (!(v >= lo && v <= hi)) return null;
      out[i] = Math.round(v * scale);
    }
    return new THREE.BufferAttribute(out, 3, true);
  }
  function compactDetails(group) {
    if (!group || typeof group.traverse !== 'function') return group;
    var seen = new Set();
    function compactAttribute(geometry, name, lo, scale, Type) {
      var attribute = geometry.attributes[name];
      if (!attribute || attribute.isInterleavedBufferAttribute ||
          attribute.isInstancedBufferAttribute || attribute.itemSize !== 3 ||
          attribute.normalized || attribute.usage !== THREE.StaticDrawUsage ||
          !(attribute.array instanceof Float32Array)) return;
      var packed = pack16(attribute.array, lo, 1, scale, Type);
      if (packed) geometry.setAttribute(name, packed);
    }
    // Instanced geometry can be shared with regular meshes; pre-mark it so compaction skips those buffers.
    group.traverse(function (object) {
      if (object.isInstancedMesh && object.geometry) seen.add(object.geometry);
    });
    group.traverse(function (object) {
      if (!(object.isMesh || object.isLine || object.isPoints) || object.isInstancedMesh || !object.geometry || seen.has(object.geometry)) return;
      var geometry = object.geometry; seen.add(geometry);
      compactAttribute(geometry, 'normal', -1, 32767, Int16Array);
      compactAttribute(geometry, 'color', 0, 65535, Uint16Array);
    });
    return group;
  }
  function finalize(group, M, gate, deferLighting) {
    var pending = deferLighting === true ? [] : null;
    var nextBatch = 0;
    var lightingWorker = null, lightingWorkerUrl = null, lightingFailed = false;
    var lightingJobId = 0, lightingChunkSize = 96000;
    var lightingWindow = 4;
    var lightingJobs = [], lightingQueueBatch = 0;
    var lightingWatchdog = null, lightingReadySettled = false, lightingReadyResolve, lightingReady = null;
    if (pending) lightingReady = new Promise(function (resolve) { lightingReadyResolve = resolve; });
    var bakeState = pending ? { HM: HM, HM_MAX: HM_MAX, HX0: HX0, HZ0: HZ0, HW: HW, HD: HD,
      HC: HC, GAP: GAP ? { x0: GAP.x0, x1: GAP.x1 } : null } : null;
    Object.keys(BK).forEach(function (key) {
      var b = BK[key];
      if (!b.n || !b.idx.length) return;
      var n = b.n, pos = b.pos.slice(0, n * 3); b.pos = null;
      var nor = b.nor.slice(0, n * 3); b.nor = null;
      var col = b.col.slice(0, n * 3); b.col = null;
      var aof = b.aof; b.aof = null;
      var ao = new Float32Array(n);
      var noAO = b.name === 'wire' || b.name === 'glow';
      var pendingMask = pending && !noAO ? new Uint8Array(n) : null, pendingCount = 0;
      for (var i = 0; i < n; i++) {
        var x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
        if (noAO) ao[i] = 0.7;
        else if (aof[i] >= 0) ao[i] = aof[i];
        else if (pendingMask) { ao[i] = 0.7; pendingMask[i] = 1; pendingCount++; }
        else ao[i] = 0.32 + 0.68 * skyV(x, y, z, nx, ny, nz);
      }
      aof = null;
      var g = new THREE.BufferGeometry(), m = material(M, b.name);
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', pack16(nor, -1, 1, 32767, Int16Array) || new THREE.BufferAttribute(nor, 3));
      var uv = new Float32Array(b.uv); b.uv = null;
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('color', pack16(col, 0, 1, 65535, Uint16Array) || new THREE.BufferAttribute(col, 3));
      g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
      if (m.userData && m.userData.cloth) g.setAttribute('cloth', window.streetCloth.attribute(b));
      var index = n > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx); b.idx = null;
      g.setIndex(new THREE.BufferAttribute(index, 1));
      b.cl = null;
      // This bucket owns a plain Float32Array with no morph targets. Match the
      // r186 Box3/Sphere math without rescanning it through BufferAttribute.
      var minX = Infinity, minY = Infinity, minZ = Infinity;
      var maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (var p = 0; p < pos.length; p += 3) {
        var px = pos[p], py = pos[p + 1], pz = pos[p + 2];
        minX = Math.min(minX, px); minY = Math.min(minY, py); minZ = Math.min(minZ, pz);
        maxX = Math.max(maxX, px); maxY = Math.max(maxY, py); maxZ = Math.max(maxZ, pz);
      }
      var centerX = (minX + maxX) * 0.5, centerY = (minY + maxY) * 0.5, centerZ = (minZ + maxZ) * 0.5;
      var radiusSq = 0;
      for (var r = 0; r < pos.length; r += 3) {
        var dx = centerX - pos[r], dy = centerY - pos[r + 1], dz = centerZ - pos[r + 2];
        radiusSq = Math.max(radiusSq, dx * dx + dy * dy + dz * dz);
      }
      g.boundingBox = new THREE.Box3(new THREE.Vector3(minX, minY, minZ), new THREE.Vector3(maxX, maxY, maxZ));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(centerX, centerY, centerZ), Math.sqrt(radiusSq));
      var mesh = new THREE.Mesh(g, m);
      mesh.name = 'city:' + key;
      mesh.castShadow = !(b.name === 'ground' || b.name === 'glow' || b.name === 'wire');
      mesh.receiveShadow = b.name !== 'glow';
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      if (b.name === 'ground' && typeof gate === 'function') mesh.onBeforeRender = gate;
      group.add(mesh);
      if (pendingMask && pendingCount) pending.push({ ao: g.attributes.ao, pos: pos, nor: nor,
        mask: pendingMask, cursor: 0, queued: 0 });
      BK[key] = null;
    });
    if (BLOBS.length && M && M.blob) {
      var nb = BLOBS.length / 4, bp = new Float32Array(nb * 12), bu = new Float32Array(nb * 8), bi = new Uint32Array(nb * 6);
      for (var q = 0; q < nb; q++) {
        var bx = BLOBS[q * 4], bz = BLOBS[q * 4 + 1], hx = BLOBS[q * 4 + 2], hz = BLOBS[q * 4 + 3];
        bp.set([bx - hx, 0.012, bz - hz, bx + hx, 0.012, bz - hz, bx - hx, 0.012, bz + hz, bx + hx, 0.012, bz + hz], q * 12);
        bu.set([0, 0, 1, 0, 0, 1, 1, 1], q * 8);
        bi.set([q * 4, q * 4 + 2, q * 4 + 1, q * 4 + 1, q * 4 + 2, q * 4 + 3], q * 6);
      }
      var bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(bu, 2));
      bg.setIndex(new THREE.BufferAttribute(bi, 1)); bg.computeBoundingSphere();
      var bm = new THREE.Mesh(bg, M.blob); bm.name = 'city:contact-shadows'; bm.renderOrder = 1;
      bm.matrixAutoUpdate = false; bm.updateMatrix(); group.add(bm);
    }
    if (!pending || !pending.length) return null;

    function settleLightingReady() {
      if (lightingReadySettled) return;
      lightingReadySettled = true;
      lightingReadyResolve();
    }
    function clearLightingWatchdog() {
      if (lightingWatchdog === null) return;
      try { clearTimeout(lightingWatchdog); } catch (_) {}
      lightingWatchdog = null;
    }
    function armLightingWatchdog(initial) {
      clearLightingWatchdog();
      if (!lightingWorker || lightingFailed || lightingReadySettled) return;
      try {
        if (typeof setTimeout !== 'function') { workerFailedOver(); return; }
        if (initial) {
          // Defer watchdog start until the current synchronous city build has yielded.
          lightingWatchdog = setTimeout(function () {
            lightingWatchdog = null;
            if (lightingWorker && !lightingFailed && !lightingReadySettled) armLightingWatchdog(false);
          }, 0);
        } else {
          lightingWatchdog = setTimeout(function () {
            lightingWatchdog = null;
            if (lightingWorker && !lightingFailed && !lightingReadySettled) workerFailedOver();
          }, 1500);
        }
      } catch (_) { workerFailedOver(); }
    }
    function disposeLightingWorker() {
      var worker = lightingWorker, url = lightingWorkerUrl;
      lightingWorker = null; lightingWorkerUrl = null;
      clearLightingWatchdog();
      lightingJobs.length = 0; lightingQueueBatch = 0;
      if (worker) {
        worker.onmessage = worker.onerror = worker.onmessageerror = null;
        try { worker.terminate(); } catch (_) {}
      }
      if (url) try {
        if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
      } catch (_) {}
    }
    function workerFailedOver() {
      if (lightingFailed) return;
      lightingFailed = true;
      disposeLightingWorker();
      settleLightingReady();
    }
    function workerSource() {
      return 'var HM=null,HM_MAX=8,HX0=0,HZ0=0,HW=0,HD=0,HC=0.5,GAP=null,DIRS=[];\n' +
        hAt.toString() + '\n' + skyV.toString() + '\n' +
        'function fail(id,start){try{self.postMessage({type:"error",id:id||0,start:start||0});}catch(_){}}' +
        'self.onmessage=function(e){var m=e&&e.data;if(!m||typeof m!=="object"){fail(0,0);return;}' +
        'if(m.type==="init"){var s=m.state;if(!s||!(s.HM instanceof Float32Array)||!Number.isSafeInteger(s.HW)||' +
        '!Number.isSafeInteger(s.HD)||!Array.isArray(s.DIRS)||s.DIRS.length!==8){fail(0,0);return;}' +
        'HM=s.HM;HM_MAX=s.HM_MAX;HX0=s.HX0;HZ0=s.HZ0;HW=s.HW;HD=s.HD;HC=s.HC;GAP=s.GAP;DIRS=s.DIRS;return;}' +
        'if(m.type!=="chunk"||!HM){fail(m.id,m.start);return;}var p=m.pos,n=m.nor,a=m.mask;' +
        'if(!(p instanceof Float32Array)||!(n instanceof Float32Array)||!(a instanceof Uint8Array)||' +
        'p.length!==a.length*3||n.length!==p.length||!Number.isSafeInteger(m.id)||' +
        '!Number.isSafeInteger(m.start)){fail(m.id,m.start);return;}' +
        'var out=new Float32Array(a.length);for(var i=0;i<a.length;i++){if(a[i]){var j=i*3;' +
        'out[i]=0.32+0.68*skyV(p[j],p[j+1],p[j+2],n[j],n[j+1],n[j+2]);}}' +
        'try{self.postMessage({type:"ao",id:m.id,start:m.start,values:out},[out.buffer]);}' +
        'catch(_){fail(m.id,m.start);}};';
    }
    function dispatchLightingChunks() {
      if (!lightingWorker || lightingFailed) return;
      while (lightingJobs.length < lightingWindow && lightingQueueBatch < pending.length) {
        var batch = lightingQueueBatch, work = pending[batch];
        if (!work) { lightingQueueBatch++; continue; }
        var start = work.queued, count = Math.min(lightingChunkSize, work.mask.length - start);
        if (count <= 0) { lightingQueueBatch++; continue; }
        var pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), mask = new Uint8Array(count);
        pos.set(work.pos.subarray(start * 3, (start + count) * 3));
        nor.set(work.nor.subarray(start * 3, (start + count) * 3));
        mask.set(work.mask.subarray(start, start + count));
        var id = ++lightingJobId;
        var job = { id: id, batch: batch, work: work, start: start, count: count };
        work.queued = start + count;
        lightingJobs.push(job);
        if (work.queued >= work.mask.length) lightingQueueBatch++;
        try {
          lightingWorker.postMessage({ type: 'chunk', id: id, start: start, pos: pos, nor: nor, mask: mask },
            [pos.buffer, nor.buffer, mask.buffer]);
        } catch (_) { workerFailedOver(); return; }
      }
    }
    function startLightingWorker() {
      try {
        if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' ||
            typeof URL.createObjectURL !== 'function' || !bakeState || !(bakeState.HM instanceof Float32Array)) {
          workerFailedOver(); return;
        }
        var blob = new Blob([workerSource()], { type: 'text/javascript' });
        lightingWorkerUrl = URL.createObjectURL(blob);
        lightingWorker = new Worker(lightingWorkerUrl);
        var worker = lightingWorker;
        worker.onmessage = function (event) {
          if (lightingWorker !== worker || lightingFailed) return;
          var data = event && event.data;
          if (data && data.type === 'error') { workerFailedOver(); return; }
          var job = lightingJobs[0];
          if (!job || !data || data.type !== 'ao' || data.id !== job.id || data.start !== job.start ||
              !(data.values instanceof Float32Array) || data.values.length !== job.count) {
            workerFailedOver(); return;
          }
          for (var i = 0; i < job.count; i++) {
            if (!Number.isFinite(data.values[i]) || data.values[i] < 0 || data.values[i] > 1) {
              workerFailedOver(); return;
            }
          }
          var work = job.work;
          if (pending[job.batch] !== work || work.cursor !== job.start) { workerFailedOver(); return; }
          for (var k = 0; k < job.count; k++) if (work.mask[job.start + k])
            work.ao.array[job.start + k] = data.values[k];
          work.cursor = job.start + job.count;
          lightingJobs.shift();
          if (work.cursor >= work.mask.length) {
            work.ao.needsUpdate = true; pending[job.batch] = null; nextBatch = job.batch + 1;
            while (nextBatch < pending.length && !pending[nextBatch]) nextBatch++;
          }
          if (nextBatch >= pending.length) {
            disposeLightingWorker(); pending.length = 0; bakeState = null; settleLightingReady();
          } else {
            dispatchLightingChunks();
            armLightingWatchdog();
          }
        };
        worker.onerror = function (event) {
          if (event && event.preventDefault) event.preventDefault();
          if (lightingWorker === worker) workerFailedOver();
        };
        worker.onmessageerror = function () { if (lightingWorker === worker) workerFailedOver(); };
        var state = { HM: new Float32Array(bakeState.HM), HM_MAX: bakeState.HM_MAX,
          HX0: bakeState.HX0, HZ0: bakeState.HZ0, HW: bakeState.HW, HD: bakeState.HD,
          HC: bakeState.HC, GAP: bakeState.GAP, DIRS: DIRS.map(function (d) { return [d[0], d[1]]; }) };
        worker.postMessage({ type: 'init', state: state }, [state.HM.buffer]);
        dispatchLightingChunks();
        armLightingWatchdog(true);
      } catch (_) { workerFailedOver(); }
    }
    startLightingWorker();

    function prepareLighting(budgetMs) {
      if (nextBatch >= pending.length) { settleLightingReady(); return true; }
      var flush = budgetMs === Infinity;
      if (!flush && (!Number.isFinite(budgetMs) || budgetMs <= 0)) return false;
      if (flush) { disposeLightingWorker(); settleLightingReady(); }
      else if (lightingWorker && !lightingFailed) return false;
      var saved = { HM: HM, HM_MAX: HM_MAX, HX0: HX0, HZ0: HZ0, HW: HW, HD: HD, HC: HC, GAP: GAP };
      var start = flush ? 0 : performance.now(), finished = false, checked = 0, exhausted = false;
      HM = bakeState.HM; HM_MAX = bakeState.HM_MAX; HX0 = bakeState.HX0; HZ0 = bakeState.HZ0;
      HW = bakeState.HW; HD = bakeState.HD; HC = bakeState.HC; GAP = bakeState.GAP;
      try {
        while (nextBatch < pending.length) {
          var work = pending[nextBatch];
          while (work.cursor < work.mask.length) {
            var i = work.cursor, p = i * 3;
            if (work.mask[i]) work.ao.array[i] = 0.32 + 0.68 * skyV(work.pos[p], work.pos[p + 1], work.pos[p + 2],
              work.nor[p], work.nor[p + 1], work.nor[p + 2]);
            work.cursor++;
            if (!flush && ++checked === 64) {
              checked = 0;
              if (performance.now() - start >= budgetMs) { exhausted = true; break; }
            }
          }
          if (work.cursor >= work.mask.length) {
            work.ao.needsUpdate = true;
            pending[nextBatch++] = null;
          }
          if (exhausted) break;
        }
        finished = nextBatch >= pending.length;
      } finally {
        HM = saved.HM; HM_MAX = saved.HM_MAX; HX0 = saved.HX0; HZ0 = saved.HZ0;
        HW = saved.HW; HD = saved.HD; HC = saved.HC; GAP = saved.GAP;
      }
      if (finished) { disposeLightingWorker(); pending.length = 0; bakeState = null; settleLightingReady(); }
      return finished;
    }
    Object.defineProperty(prepareLighting, 'workerFailed', { get: function () { return lightingFailed; } });
    Object.defineProperty(prepareLighting, 'ready', { value: lightingReady });
    Object.defineProperty(prepareLighting, 'abandon', { value: function () {
      if (lightingReadySettled) return;
      lightingFailed = true;
      disposeLightingWorker();
      pending.length = 0; bakeState = null;
      settleLightingReady();
    } });
    return prepareLighting;
  }

  // The city batches thousands of props into a few draws. Keep those draws,
  // but copy only nearby index ranges into the active buffer. Each range
  // follows construction order and carries the bounds of all its triangles.
  // Vertices, material groups, roof shadows and physics stay intact.
  function detailRanges(roots) {
    var batches = [], lastX, lastZ, full = true;
    roots.forEach(function (root) {
      root.traverse(function (o) {
        if (!o.isMesh || o.isInstancedMesh || !/^city:(wire\||drum[123]\||plastic\||rooftops:|roadworks:|blade-signs:|utilities:overhead-wires)/.test(o.name)) return;
        var g = o.geometry, idx = g.index, pos = g.attributes.position;
        if (!idx || !pos || idx.count < 600 || g.groups.length) return;
        // All selected batches are authored in world coordinates.
        var src = idx.array.slice(), parts = [], x0, x1, z0, z1, first = 0;
        var a = pos.array;
        function finish(i) {
          parts.push({x0:x0, x1:x1, z0:z0, z1:z1, indices:src.subarray(first,i), active:true});
          first = i;
        }
        for (var i = 0; i < src.length; i += 3) {
          var j = src[i] * 3, x = a[j], z = a[j+2];
          if (i > first && (x < x1 - 24 || x > x0 + 24 || z < z1 - 24 || z > z0 + 24)) finish(i);
          if (i === first) { x0 = x1 = x; z0 = z1 = z; }
          for (var v = 0; v < 3; v++) {
            var k = src[i+v] * 3;
            x0 = Math.min(x0,a[k]); x1 = Math.max(x1,a[k]);
            z0 = Math.min(z0,a[k+2]); z1 = Math.max(z1,a[k+2]);
          }
        }
        finish(src.length);
        idx.setUsage(THREE.DynamicDrawUsage);
        var reach = o.name.indexOf('roadworks:') >= 0 ? 65 : o.name.indexOf('rooftops:') >= 0 ? 115 : 88;
        batches.push({g:g, parts:parts, maxD:reach*reach});
      });
    });
    return function (x,z,bake) {
      if (bake && full) return;
      if (!bake && !full && Math.abs(x-lastX) < 6 && Math.abs(z-lastZ) < 6) return;
      full = bake; lastX = x; lastZ = z;
      for (var i = 0; i < batches.length; i++) {
        var b = batches[i], changed = false, p, j;
        for (j = 0; j < b.parts.length; j++) {
          p = b.parts[j];
          var dx = Math.max(0,p.x0-x,x-p.x1), dz = Math.max(0,p.z0-z,z-p.z1);
          var active = bake || dx*dx + dz*dz < b.maxD;
          if (active !== p.active) { changed = true; p.active = active; }
        }
        if (!changed) continue;
        var attr = b.g.index, n = 0;
        for (j = 0; j < b.parts.length; j++) {
          p = b.parts[j];
          if (p.active) { attr.array.set(p.indices,n); n += p.indices.length; }
        }
        b.g.setDrawRange(0,n);
        if (n) {
          attr.clearUpdateRanges(); attr.addUpdateRange(0,n); attr.needsUpdate = true;
        }
      }
    };
  }

  // Park along the kerb rather than the building line. The pedestrian routes,
  // player collision and the model all share the same parking space.
  function parkAutos(scene, world) {
    var city = world.city, autos = city.rickshaws = [], roads = city.roads;
    var garden = scene.getObjectByName('city:gardens');
    var trees = garden && garden.userData.treeRoots || [];
    var shadow = new THREE.PlaneGeometry(1.76, 3.25).rotateX(-PI / 2);
    function park(road, along, side) {
      var vertical = road.x1 === road.x2, offset = (road.width / 2 - 1.57) * side;
      var x = road.x1 + (vertical ? offset : along), z = road.z1 + (vertical ? -along : offset);
      var hx = vertical ? 0.72 : 1.39, hz = vertical ? 1.39 : 0.72;
      if (Math.abs(offset) < 2.05 || z > -151) return false;
      if (EG && !vertical && x > EG.x0 + 0.5) return false; // the east gate corridor stays open
      // Leave crossings, street furniture, destinations and trees clear.
      if (roads.some(function (r) {
        if ((r.x1 === r.x2) === vertical) return false;
        return Math.abs(vertical ? r.z1 - z : r.x1 - x) < r.width / 2 + 3.7;
      })) return false;
      if (world.walls.some(function (w) {
        return x + hx + 0.28 > w.x1 && x - hx - 0.28 < w.x2 && z + hz + 0.28 > w.z1 && z - hz - 0.28 < w.z2;
      })) return false;
      // gali mouths and the street spans between aligned cuts stay free of parked autos
      if (CLEAR.some(function (R) {
        return x + hx + 0.28 > R.x0 && x - hx - 0.28 < R.x1 && z + hz + 0.28 > R.z0 && z - hz - 0.28 < R.z1;
      })) return false;
      if (trees.some(function (p) { return Math.hypot(p[0] - x, p[1] - z) < 2.1; }) ||
          world.props.some(function (p) { return Math.hypot(p.x - x, p.z - z) < 3; }) ||
          city.landmarks.some(function (p) { return Math.hypot(p.x - x, p.z - z) < 4; }) ||
          autos.some(function (p) { return Math.hypot(p.x - x, p.z - z) < 21; })) return false;
      var group = window.buildRickshaw(autos.length % 3);
      if (!group) return false;
      if (window.decorateAuto) window.decorateAuto(group, autos.length % 6);
      var yaw = vertical ? (side > 0 ? PI : 0) : (side > 0 ? PI / 2 : -PI / 2);
      group.position.set(x, 0, z); group.rotation.y = yaw;
      if (world.materials.blob) {
        var contact = new THREE.Mesh(shadow, world.materials.blob);
        contact.name = 'rickshaw:contact'; contact.position.y = 0.031; contact.renderOrder = 1;
        group.add(contact);
      }
      var entry = { x: x, z: z, yaw: yaw, road: road, group: group };
      scene.add(group);
      autos.push(entry);
      world.walls.push({ x1: x - hx, x2: x + hx, z1: z - hz, z2: z + hz, name: 'parked auto', rickshaw: entry });
      return true;
    }
    // Keep the first stand visible through the gate on every layout where
    // there's space. The remainder use an independent stream per road.
    var main = roads.find(function (r) { return r.name === 'Gate Road'; });
    if (main) {
      for (var d = 15.5; d <= 24; d++) if (park(main, d, 1) || park(main, d, -1)) break;
    }
    roads.forEach(function (road, i) {
      var length = Math.hypot(road.x2 - road.x1, road.z2 - road.z1);
      var limit = road.width > 9 ? 4 : 2, n = 0;
      for (var j = 0; n < limit && j < 26; j++) {
        var along = 10 + (length - 20) * hash2(i + city.seed, j * 13 + 11);
        if (park(road, along, j % 2 ? 1 : -1)) n++;
      }
    });
  }

  // ---------------------------------------------------------------- entry point
  // Build one detached, locally oriented shop for district instancing. Keep
  // the city builder's mutable caches and random stream private to this call.
  window.makeDelhiShop = function (world, index) {
    if (!world || !world.materials) return null;
    var saved = { S: S, BK: BK, AOF: AOF, GEO: GEO, BLOBS: BLOBS, HM: HM, HM_MAX: HM_MAX,
      HX0: HX0, HZ0: HZ0, HW: HW, HD: HD, HC: HC, GAP: GAP, EG: EG, CLEAR: CLEAR };
    EG = null; CLEAR = [];
    var geo = {
      cyl: new THREE.CylinderGeometry(1, 1, 1, 14, 1, false).translate(0, 0.5, 0),
      ball: new THREE.IcosahedronGeometry(1, 1),
      cone: new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0),
      disc: new THREE.CircleGeometry(1, 20)
    };
    var group = new THREE.Group();
    group.name = 'delhi-shop-' + (Number.isFinite(index) ? index : 0);
    try {
      BK = {}; BLOBS = []; AOF = -1; GEO = geo;
      // buildLot's AO sampler treats z > -144 as the old market. Keep its
      // private shop in the city range while baking, then translate vertices.
      HX0 = -12; HZ0 = -180; HW = 48; HD = 80; HC = 0.5;
      HM = new Float32Array(HW * HD); HM_MAX = 8; GAP = { x0: 99, x1: 100 };
      S = ((world.city && world.city.seed) || DEFAULT_SEED) ^
        (Math.trunc(Number.isFinite(index) ? index : 0) * 0x9e3779b9);
      S >>>= 0; for (var warm = 0; warm < 8; warm++) rnd();
      var d = Math.abs(Math.trunc(Number.isFinite(index) ? index : 0)) % DIST.length;
      var gH = rr(3.1, 3.45), floors = 1 + (Math.abs(Math.trunc(Number.isFinite(index) ? index : 0)) % 3);
      var baseZ = -161.7, depth = 3.8;
      var L = { d: d, F: function (u, s) { return [u - 3, baseZ + s]; },
        tx: 1, tz: 0, nx: 0, nz: 1, w: 6, D: depth, floors: floors, gH: gH,
        H: gH + floors * 3 + rr(0.1, 0.35), upName: d === 2 ? 'brick' : 'plaster',
        upCol: jc(d === 2 ? '#e2d6cc' : pick(DIST[d].walls), 0.05),
        gName: 'paint', gCol: jc(pick(DIST[d].walls), 0.06),
        kind: Math.abs(Math.trunc(Number.isFinite(index) ? index : 0)) % 4 === 3 ? 'shutter' : 'shop' };
      var out = { walls: [], blocks: [], props: [], bikes: 0, carts: 0, lots: 0, parcels: [] };
      buildLot(L, out);
      // The core lot includes recessed goods, awnings, windows and roof detail.
      finalize(group, world.materials, null);
      if (window.makeShopfronts) group.add(window.makeShopfronts(world, out.parcels, index));
      group.traverse(function (obj) {
        if (!obj.isMesh || !obj.geometry || !obj.geometry.attributes.position) return;
        var p = obj.geometry.attributes.position;
        for (var i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 160);
        p.needsUpdate = true; obj.geometry.computeBoundingBox(); obj.geometry.computeBoundingSphere();
      });
      return group;
    } catch (e) {
      group.traverse(function (obj) { if (obj.geometry) obj.geometry.dispose(); });
      throw e;
    } finally {
      Object.keys(geo).forEach(function (key) { geo[key].dispose(); });
      S = saved.S; BK = saved.BK; AOF = saved.AOF; GEO = saved.GEO; BLOBS = saved.BLOBS;
      HM = saved.HM; HM_MAX = saved.HM_MAX; HX0 = saved.HX0; HZ0 = saved.HZ0; HW = saved.HW; HD = saved.HD;
      HC = saved.HC; GAP = saved.GAP; EG = saved.EG; CLEAR = saved.CLEAR;
    }
  };

  window.extendCity = function (scene, world, options) {
    if (!world || !scene) return null;
    if (world.city) return world.city;
    var previousLattice = NOISE_LATTICE;
    try {
      NOISE_LATTICE = new Float64Array(256 * 288);
      NOISE_LATTICE.fill(NaN);
      return buildCity(scene, world, options);
    }
    catch (e) { // world.js already opened the gate: close it again so a failed city never leaves a hole into nothing
      var gg = world.gate;
      if (gg && world.walls) world.walls.push({ x1: gg.x0 - 0.3, z1: -144.6, x2: gg.x1 + 0.3, z2: -143.6, name: 'gate (city failed)' });
      throw e;
    } finally { NOISE_LATTICE = previousLattice; }
  };
  function buildCity(scene, world, options) {
    var t0 = performance.now();
    var seed = urlSeed();
    S = seed; for (var w0 = 0; w0 < 8; w0++) rnd();
    BK = {}; BLOBS = []; AOF = -1;
    GEO = {
      cyl: new THREE.CylinderGeometry(1, 1, 1, 14, 1, false).translate(0, 0.5, 0),
      ball: new THREE.IcosahedronGeometry(1, 1),
      cone: new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0),
      disc: new THREE.CircleGeometry(1, 20)
    };
    var g = world.gate;
    if (!g) console.warn('city.js: world.gate missing; the city is built but has no way in');
    g = g || { x0: 4.5, x1: 11.5 };
    GAP = { x0: g.x0, x1: g.x1 };
    var GX = (g.x0 + g.x1) / 2, GW = g.x1 - g.x0;

    // ---- street grid: 10 north-south (index 3 remains Gate Road), 14 east-west
    var NVs = V_NAMES.length, NHs = H_NAMES.length, GI = 3, xs = [], wv = [], zs = [], wh = [], k;
    var VW = [8, 8, 8, GW, 12, 8, 8, 9, 8, 10], HWs = [9, 8, 12, 8, 9, 8, 9, 8, 10, 8, 9, 8, 10, 13];
    xs[GI] = GX; wv[GI] = GW;
    for (k = GI - 1; k >= 0; k--) { wv[k] = VW[k] + rr(-0.8, 0.8); xs[k] = xs[k + 1] - rr(30, 36); }
    for (k = GI + 1; k < NVs; k++) { wv[k] = VW[k] + rr(-0.8, 0.8); xs[k] = xs[k - 1] + rr(30, 36); }
    wv[GI + 1] = 12; // Tin Bazaar Road is the wide one, with Clock Chowk.
    for (k = 0; k < NHs; k++) { wh[k] = HWs[k] + (k === 2 || k === NHs - 1 ? 0 : rr(-0.8, 0.8)); zs[k] = k ? zs[k - 1] - rr(30, 36) : -144 - rr(16, 19) - wh[0] / 2; }
    var PB = 15, XA = xs[0] - wv[0] / 2 - PB, XB = xs[NVs - 1] + wv[NVs - 1] / 2 + PB, ZN = zs[NHs - 1] - wh[NHs - 1] / 2 - PB;
    var xCut1 = (xs[1] + xs[2]) / 2, xCut2 = (xs[6] + xs[7]) / 2;
    var zMid = (zs[3] + zs[4]) / 2, flowerEdge = (zs[9] + zs[10]) / 2;
    var P = { gx: GX, flowerEdge: flowerEdge, xCut1: xCut1, xCut2: xCut2, zMid: zMid, XA: XA, XB: XB, ZN: ZN, Z1: -144 };

    HX0 = XA; HZ0 = ZN; HW = Math.ceil((XB - XA) / HC); HD = Math.ceil((-144 - ZN) / HC);
    HM = new Float32Array(HW * HD); HM_MAX = 8;

    var streets = [], roads = [], named = [];
    for (k = 0; k < NVs; k++) {
      var rz0 = zs[NHs - 1] - wh[NHs - 1] / 2, rz1 = k === GI ? -144 : zs[0] + wh[0] / 2;
      streets.push({ x0: xs[k] - wv[k] / 2, x1: xs[k] + wv[k] / 2, z0: rz0, z1: rz1, name: V_NAMES[k] });
      roads.push({ x1: xs[k], z1: k === GI ? -137 : zs[0], x2: xs[k], z2: zs[NHs - 1], width: wv[k], name: V_NAMES[k] });
    }
    for (k = 0; k < NHs; k++) {
      streets.push({ x0: xs[0] - wv[0] / 2, x1: k === 2 ? XB : xs[NVs - 1] + wv[NVs - 1] / 2, z0: zs[k] - wh[k] / 2, z1: zs[k] + wh[k] / 2, name: H_NAMES[k] });
      roads.push({ x1: xs[0], z1: zs[k], x2: k === 2 ? XB : xs[NVs - 1], z2: zs[k], width: wh[k], name: H_NAMES[k] });
    }

    // ---- blocks: 117 inner blocks and the surrounding band
    // The east band is split either side of Well Road: the gap between the two
    // cells is the east gate corridor, driveable for the full road width.
    var cells = [], i, j;
    for (i = 0; i < NVs - 1; i++) for (j = 0; j < NHs - 1; j++)
      cells.push({ x0: xs[i] + wv[i] / 2, x1: xs[i + 1] - wv[i + 1] / 2, z0: zs[j + 1] + wh[j + 1] / 2, z1: zs[j] - wh[j] / 2 });
    var zT = zs[0] + wh[0] / 2, zB = zs[NHs - 1] - wh[NHs - 1] / 2;
    cells.push({ x0: XA, x1: g.x0, z0: zT, z1: -144 }, { x0: g.x1, x1: XB, z0: zT, z1: -144 });
    cells.push({ x0: XA, x1: XB, z0: ZN, z1: zB });
    var ex0 = xs[NVs - 1] + wv[NVs - 1] / 2;
    EG = { x0: ex0, x1: XB, z0: zs[2] - wh[2] / 2, z1: zs[2] + wh[2] / 2 };
    cells.push({ x0: XA, x1: xs[0] - wv[0] / 2, z0: zB, z1: zT },
      { x0: ex0, x1: XB, z0: zB, z1: EG.z0 }, { x0: ex0, x1: XB, z0: EG.z1, z1: zT });

    var out = { walls: [], blocks: [], props: [], bikes: 0, carts: 0, lots: 0, parcels: [] };
    // two scooters just inside the gate, so a rider who lost theirs near the gate finds one quickly
    out.props.push({ x: g.x0 + 0.62, z: zT + 4.5, yaw: 0, type: 'bike' }, { x: g.x1 - 0.62, z: zT + 3.5, yaw: PI, type: 'bike' });
    out.bikes = 2;

    // ---- gali lanes: an independent stream picks ~30 inner blocks to split in two with a
    // 3.1-3.55 m through-passage at each parent's midline. Aligned cuts in consecutive blocks
    // share one lane and one name across the street between their mouths; every cut is
    // bidirectional street-to-street, so nothing dead-ends and the boundary band stays intact.
    var S2 = (seed ^ 0x51a7e5) >>> 0;
    function rnd2() { S2 = (Math.imul(S2, 1664525) + 1013904223) >>> 0; return S2 / 4294967296; }
    function rr2(a, b) { return a + (b - a) * rnd2(); }
    function ri2(a, b) { return a + Math.floor(rnd2() * (b - a + 1)); }
    var GALI = [
      ['Tonga Gali', 'Katra Chatai', 'Gali Bori Wali', 'Neel Kamra Lane'],
      ['Rangrez Gali', 'Katara Nili Jhar', 'Gali Chhapra', 'Sufaid Katra'],
      ['Kumhar Gali', 'Bhatthi Katra', 'Gali Matka Wali', 'Parikrama Lane'],
      ['Naya Katra', 'Gali Bartan', 'Chhoti Sadak', 'Paudha Gali'],
      ['Katara Haveli', 'Gali Zarif', 'Moti Katra', 'Chowkhat Gali'],
      ['Talkies Gali', 'Poster Katra', 'Chhaya Gali', 'Parde Wali Lane'],
      ['Phool Gali', 'Gajra Katra', 'Basant Gali', 'Katara Motia']
    ];
    var NC = NHs - 1, cuts = {}, cutList = [];
    function innerAt(i, j) { return i >= 0 && j >= 0 && i < NVs - 1 && j < NHs - 1 ? cells[i * NC + j] : null; }
    function fits(c, ew) { return ((ew ? c.z1 - c.z0 : c.x1 - c.x0) - 3.55) / 2 >= 6.2; }
    function dOf(c) { return districtAt((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, P); }
    function galiName(i, j) { var l = GALI[dOf(innerAt(i, j))]; return l[ri2(0, l.length - 1)]; }
    function tryCut(i, j, ew, name) {
      var k2 = i + ':' + j, c = innerAt(i, j);
      if (cuts[k2] || !c || !fits(c, ew)) return false;
      // an in-line neighbour already cut to the same midline belongs to the same lane
      var nb = ew ? cuts[(i - 1) + ':' + j] || cuts[(i + 1) + ':' + j]
                  : cuts[i + ':' + (j - 1)] || cuts[i + ':' + (j + 1)];
      if (nb && nb.ew !== ew) nb = null;
      cuts[k2] = { i: i, j: j, ew: ew, w: rr2(3.1, 3.55), name: nb ? nb.name : name };
      cutList.push(cuts[k2]);
      return true;
    }
    function addRun(i, j, di, dj, n, ew) {
      for (var k3 = 0; k3 < n; k3++) {
        var c2 = innerAt(i + di * k3, j + dj * k3);
        if (!c2 || cuts[(i + di * k3) + ':' + (j + dj * k3)] || !fits(c2, ew)) return false;
      }
      var nm = galiName(i + di * (n >> 1), j + dj * (n >> 1));
      for (k3 = 0; k3 < n; k3++) tryCut(i + di * k3, j + dj * k3, ew, nm);
      return true;
    }
    // an east-west lane through both blocks of the first row flanking Gate Road
    addRun(GI - 1, 0, 1, 0, 2, true);
    // a north-south run crossing Well Road just inside the eastern entrance
    addRun(NVs - 2, 1, 0, 1, 3, false);
    // every district keeps at least one lane before the scatter fills in
    for (var dd = 0; dd < DIST.length; dd++) {
      var covered = cutList.some(function (cu) { return dOf(innerAt(cu.i, cu.j)) === dd; });
      if (covered) continue;
      var placed = false;
      for (var ii = 0; ii < NVs - 1 && !placed; ii++) for (var jj = 0; jj < NHs - 1 && !placed; jj++) {
        var cc = innerAt(ii, jj);
        if (cc && dOf(cc) === dd) {
          var ewC = fits(cc, true), nsC = fits(cc, false);
          if (ewC || nsC) placed = tryCut(ii, jj, ewC && (nsC ? rnd2() < 0.5 : true), GALI[dd][ri2(0, GALI[dd].length - 1)]);
        }
      }
    }
    var want = ri2(30, 36), guard = 0;
    while (cutList.length < want - 4 && guard++ < 240) {
      var ew2 = rnd2() < 0.5, n2 = ri2(2, 3);
      addRun(ri2(0, NVs - 2 - (ew2 ? n2 - 1 : 0)), ri2(0, NHs - 2 - (ew2 ? 0 : n2 - 1)), ew2 ? 1 : 0, ew2 ? 0 : 1, n2, ew2);
    }
    guard = 0;
    while (cutList.length < want && guard++ < 700) {
      var i1 = ri2(0, NVs - 2), j1 = ri2(0, NHs - 2), c1 = innerAt(i1, j1), ew3 = rnd2() < 0.5;
      if (c1 && fits(c1, ew3)) tryCut(i1, j1, ew3, galiName(i1, j1));
    }
    if (cutList.length < 24) for (ii = 0; ii < NVs - 1 && cutList.length < 24; ii++)
      for (jj = 0; jj < NHs - 1 && cutList.length < 24; jj++) {
        var cc2 = innerAt(ii, jj), ew4 = rnd2() < 0.5;
        if (cc2 && fits(cc2, ew4)) tryCut(ii, jj, ew4, galiName(ii, jj));
      }

    // keep-clear aprons: each cut plus a metre around both mouths, and the whole street span
    // wherever two aligned cuts continue across a main road
    CLEAR = [];
    cutList.forEach(function (cu) {
      var c3 = innerAt(cu.i, cu.j), h2 = cu.w / 2 + 1, zc2, xc2;
      if (cu.ew) { zc2 = (c3.z0 + c3.z1) / 2; CLEAR.push({ x0: c3.x0 - 1, x1: c3.x1 + 1, z0: zc2 - h2, z1: zc2 + h2 }); }
      else { xc2 = (c3.x0 + c3.x1) / 2; CLEAR.push({ x0: xc2 - h2, x1: xc2 + h2, z0: c3.z0 - 1, z1: c3.z1 + 1 }); }
      var nb2 = cu.ew ? cuts[(cu.i + 1) + ':' + cu.j] : cuts[cu.i + ':' + (cu.j + 1)];
      if (!nb2 || nb2.ew !== cu.ew) return;
      var cn = innerAt(nb2.i, nb2.j), h3 = Math.max(cu.w, nb2.w) / 2 + 1;
      if (cu.ew) CLEAR.push({ x0: c3.x1, x1: cn.x0, z0: zc2 - h3, z1: zc2 + h3 });
      else CLEAR.push({ x0: xc2 - h3, x1: xc2 + h3, z0: cn.z1, z1: c3.z0 });
    });

    // each cut block becomes two sub-blocks built as real streets facing the new lane
    var alleys = [], alleyRects = [];
    cells.forEach(function (c, idx) {
      var cut = idx < (NVs - 1) * NC ? cuts[Math.floor(idx / NC) + ':' + idx % NC] : null;
      if (!cut) { cell(c, streets, P, out); return; }
      var ar;
      if (cut.ew) {
        var zc = (c.z0 + c.z1) / 2;
        ar = { x0: c.x0, x1: c.x1, z0: zc - cut.w / 2, z1: zc + cut.w / 2, name: cut.name, alley: true };
        cell({ x0: c.x0, x1: c.x1, z0: c.z0, z1: ar.z0 }, streets.concat([ar]), P, out);
        cell({ x0: c.x0, x1: c.x1, z0: ar.z1, z1: c.z1 }, streets.concat([ar]), P, out);
        alleys.push({ x1: c.x0, z1: zc, x2: c.x1, z2: zc, width: cut.w, name: cut.name, alley: true });
      } else {
        var xc = (c.x0 + c.x1) / 2;
        ar = { x0: xc - cut.w / 2, x1: xc + cut.w / 2, z0: c.z0, z1: c.z1, name: cut.name, alley: true };
        cell({ x0: c.x0, x1: ar.x0, z0: c.z0, z1: c.z1 }, streets.concat([ar]), P, out);
        cell({ x0: ar.x1, x1: c.x1, z0: c.z0, z1: c.z1 }, streets.concat([ar]), P, out);
        alleys.push({ x1: xc, z1: c.z1, x2: xc, z2: c.z0, width: cut.w, name: cut.name, alley: true });
      }
      alleyRects.push(ar);
    });
    streets.forEach(function (r) { streetLife(r, streets, P); });
    alleyRects.forEach(function (r) { streetLife(r, streets.concat(alleyRects), P); });
    clockChowk(xs[GI + 1], zs[3], out, districtAt(xs[GI + 1], zs[3], P));
    var natraj = { x: xs[6], z: zs[6], name: 'Natraj Talkies' }; // stays over Indigo Street
    var baoli = { x: xs[GI + 1], z: zs[5], name: 'Rani Baoli Pavilion' };
    var market = { x: GX, z: zs[NHs - 1], name: 'Phool Mandi' };
    flowerMarket(market.x, market.z, out);
    natrajTalkies(natraj.x, natraj.z, out);
    raniBaoliPavilion(baoli.x, baoli.z, out);
    if (world.gate) gateArch(world.gate, out);
    ground(P);

    var group = new THREE.Group(); group.name = 'city';
    var firstRoot = scene.children.length;
    var prepareLighting = finalize(group, world.materials, world.groundGate,
      !!(options && options.deferLighting === true));
    try {
    cinemaSigns(group, natraj);
    flowerSign(group, market);
    scene.add(group);
    // Keep the half-metre roof survey for the light bake. Each recessed shop contributes
    // one lamp near its mouth. Lamp positions use the original seeded lot coordinates.
    var survey = { height: HM, pitch: HC, width: HW, depth: HD, lamps: [] };
    out.parcels.forEach(function (lot) {
      lot.openings.forEach(function (o) {
        if (o.kind === 'shop') survey.lamps.push(lot.F((o.u0 + o.u1) / 2, -0.55));
      });
    });
    HM = null; HM_MAX = 8;

    // ---- publish into the shared world arrays (old entries stay first)
    // one landmark per name (delivery addresses and HUD discoveries key on it): each street at its midpoint, moved
    // half a block along the street when the midpoint is the clock tower's crossing; names never repeat old ones
    var landmarks = [
      { x: xs[GI + 1], z: zs[3] + 8, name: 'Clock Chowk' },
      { x: GX, z: -141, name: 'North Gate' }, natraj, baoli, market
    ];
    var taken = {};
    (world.landmarks || []).forEach(function (l) { taken[l.name] = 1; });
    streets.forEach(function (r) {
      var vert = r.z1 - r.z0 > r.x1 - r.x0, mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2;
      if (Math.hypot(mx - xs[GI + 1], mz - zs[3]) < 20) { if (vert) mz = (zs[2] + zs[3]) / 2; else mx = (xs[GI + 1] + xs[GI + 2]) / 2; }
      landmarks.push({ x: mx, z: mz, name: r.name });
    });
    landmarks = landmarks.filter(function (l) { if (taken[l.name]) return false; taken[l.name] = 1; return true; });
    var length = 0;
    roads.forEach(function (r) { length += Math.hypot(r.x2 - r.x1, r.z2 - r.z1); });
    world.roads = world.roads || []; world.walls = world.walls || []; world.blocks = world.blocks || [];
    world.landmarks = world.landmarks || []; world.props = world.props || [];
    Array.prototype.push.apply(world.roads, roads);
    Array.prototype.push.apply(world.walls, out.walls);
    Array.prototype.push.apply(world.blocks, out.blocks);
    Array.prototype.push.apply(world.landmarks, landmarks);
    Array.prototype.push.apply(world.props, out.props);
    var districtX = [XA, xCut1, xCut2, XB];
    var districts = DIST.map(function (D0, n) {
      if (n === 6) return { name: D0.name, x0: XA, x1: XB, z0: ZN, z1: flowerEdge };
      var col = n % 3, north = n >= 3;
      return { name: D0.name, x0: districtX[col], x1: districtX[col + 1], z0: north ? flowerEdge : zMid, z1: north ? zMid : -144 };
    });
    world.city = {
      seed: seed, roads: roads, length: Math.round(length), lightGrid: survey,
      streets: streets.map(function (r) { return { name: r.name, x1: r.x0, z1: r.z0, x2: r.x1, z2: r.z1 }; }),
      districts: districts, gate: { x0: g.x0, x1: g.x1, z0: -144, z1: -136, x: GX, width: GW },
      eastGate: { x: XB, z: zs[2], width: wh[2] }, cols: NVs, rows: NHs, alleys: alleys,
      bounds: { x1: XA, z1: ZN, x2: XB, z2: -144 }, group: group, lots: out.lots, landmarks: landmarks
    };
    if (prepareLighting) world.city.prepareLighting = prepareLighting;
    // ---- optional dressing modules (loaded alongside city.js; each may be absent or fail)
    try { if (typeof window.dressShopfronts === 'function') compactDetails(window.dressShopfronts(scene, world, out.parcels)); }
    catch (e) { console.warn('city.js: optional shopfront dressing failed', e); }
    try { if (window.buildStreetWear) window.buildStreetWear(world); }
    catch (e) { console.warn('city.js: surface detail unavailable', e); }
    try { if (window.dressRooms) window.dressRooms(scene, world, out.parcels); }
    catch (e) { console.warn('city.js: window details unavailable', e); }
    try { if (window.dressRooftops) window.dressRooftops(scene, world, out.parcels); }
    catch (e) { console.warn('city.js: rooftop details unavailable', e); }
    try { if (typeof window.dressRoads === 'function') compactDetails(window.dressRoads(scene, world, out.parcels)); }
    catch (e) { console.warn('city.js: optional road dressing failed', e); }
    // street trees stay out of the gali lanes and their mouths; the rest of the dressing is unaffected
    var gardenLots = CLEAR.length ? out.parcels.filter(function (L) { return !L.alley && !lotInClear(L); }) : out.parcels;
    try { if (typeof window.dressGardens === 'function') window.dressGardens(scene, world, gardenLots); }
    catch (e) { console.warn('city.js: optional garden dressing failed', e); }
    try { if (typeof window.dressUtilities === 'function') compactDetails(window.dressUtilities(scene, world, out.parcels)); }
    catch (e) { console.warn('city.js: optional utilities unavailable', e); }
    try { if (typeof window.dressPosters === 'function') window.dressPosters(world, out.parcels); }
    catch (e) { console.warn('city.js: optional posters unavailable', e); }
    try { if (typeof window.dressBladeSigns === 'function') window.dressBladeSigns(scene, world, out.parcels); }
    catch (e) { console.warn('city.js: optional hanging signs unavailable', e); }
    // Keep the district roots together for visibility. The autos that follow
    // already have individual distance and occlusion checks.
    world.city.staticRoots = scene.children.slice(firstRoot);
    world.city.updateRanges = detailRanges(world.city.staticRoots);
    try { if (typeof window.buildRickshaw === 'function') parkAutos(scene, world); }
    catch (e) { console.warn('city.js: optional parked autos unavailable', e); }
    for (var gk in GEO) GEO[gk].dispose();
    console.log('city.js: seed ' + seed + ', ' + roads.length + ' roads (' + world.city.length + ' m), ' + alleys.length + ' galis, ' + out.lots + ' houses, ' +
      group.children.length + ' meshes, ' + out.walls.length + ' walls, ' + out.props.length + ' props in ' + Math.round(performance.now() - t0) + ' ms');
    return world.city;
    } catch (e) {
      if (prepareLighting && typeof prepareLighting.abandon === 'function') prepareLighting.abandon();
      throw e;
    }
  };
})();

;
(function(){"use strict";var E=window.THREE;if(!E)return;var i0=[["\u0917\u0932\u0940 \u0915\u093F\u0930\u093E\u0928\u093E","GALI KIRANA","#c94c2e","GRAINS \xB7 SPICES","provision"],["\u0928\u0908 \u0938\u0941\u092C\u0939 \u091A\u093E\u092F","NAYI SUBAH CHAI","#285a45","CHAI \xB7 NASHTA","chai"],["\u092E\u093F\u0932\u0928 \u0935\u0938\u094D\u0924\u094D\u0930","MILAN VASTRA","#972c50","COTTON \xB7 HANDLOOM","cloth"],["\u0936\u093F\u0935\u092E \u092C\u0930\u094D\u0924\u0928","SHIVAM BARTAN","#31587b","BRASS \xB7 STEEL","vessel"],["\u0932\u093E\u0932 \u092E\u093F\u0930\u094D\u091A \u092D\u0902\u0921\u093E\u0930","LAL MIRCH BHANDAR","#b83225","DRIED CHILLIES \xB7 MASALE","spice"],["\u0938\u093E\u091C\u0928 \u092B\u0941\u091F\u0935\u093F\u092F\u0930","SAJAN FOOTWEAR","#75512d","JUTTI \xB7 SANDALS","shoe"],["\u092E\u0938\u093E\u0932\u093E \u0918\u0930","MASALA GHAR","#b67420","WHOLE SPICES \xB7 BLENDS","spice"],["\u0930\u0902\u0917\u0930\u0947\u091C\u093C \u0915\u092A\u0921\u093C\u093E","RANGREZ KAPDA","#58417b","BLOCK PRINT \xB7 COTTON","cloth"],["\u0905\u092A\u0928\u093E \u092C\u093E\u091C\u093C\u093E\u0930","APNA BAZAAR","#337062","DAILY NEEDS \xB7 PRODUCE","provision"],["\u092A\u0941\u0930\u093E\u0928\u0940 \u0917\u0932\u0940 \u0928\u093E\u0936\u094D\u0924\u093E","PURANI GALI NASHTA","#bc5725","BREAKFAST \xB7 NASHTA","chai"],["\u0915\u092E\u0932 \u0938\u094D\u091F\u094B\u0930","KAMAL STORES","#3c5985","HOUSEHOLD GOODS","provision"],["\u0938\u0941\u0930\u092D\u093F \u0938\u093F\u0932\u094D\u0915","SURBHI SILKS","#8c2853","SILK \xB7 ZARI","cloth"],["\u091C\u0928\u0924\u093E \u091C\u0928\u0930\u0932 \u0938\u094D\u091F\u094B\u0930","JANTA GENERAL STORE","#377047","DAILY HOUSEHOLD GOODS","provision"],["\u092E\u093E\u0901 \u0905\u0928\u094D\u0928\u092A\u0942\u0930\u094D\u0923\u093E","MAA ANNAPURNA","#a4422b","ATTA \xB7 DAL \xB7 CHAWAL","provision"],["\u0930\u0939\u0940\u092E \u092E\u0938\u093E\u0932\u0947","RAHEEM MASALE","#4e6840","WHOLE SPICES \xB7 FRESH GRIND","spice"],["\u0917\u0932\u0940 \u0928\u0902\u092C\u0930 \u0938\u093E\u0924","GALI NO. 7","#9a762b","UTENSILS \xB7 HOMEWARE","vessel"]],h0=[[2,7,11,15],[0,1,4,6,8,9,12,14],[5],[3,10,13]],X;function l0(){if(X)return X;var t=document.createElement("canvas");t.width=2048,t.height=512;var e=t.getContext("2d");i0.forEach(function(i,r){var n=r%4*512,l=Math.floor(r/4)*128;e.save(),e.translate(n,l);var o=e.createLinearGradient(0,0,0,128);o.addColorStop(0,i[2]),o.addColorStop(1,"#29221c"),e.fillStyle=o,e.fillRect(3,3,506,122),e.fillStyle="rgba(245,220,165,.92)",e.fillRect(8,8,496,4),e.fillRect(8,116,496,4),e.fillStyle="rgba(24,19,15,.65)",e.fillRect(8,14,3,97),e.fillRect(501,14,3,97),e.textAlign="center",e.textBaseline="middle",o0(e,i[4],42,47),e.font='bold 35px "Noto Sans Devanagari", "Nirmala UI", sans-serif',e.fillStyle="#fff0cf",e.shadowColor="#130f0c",e.shadowBlur=3,e.fillText(i[0],278,39,420),e.font='bold 21px "Arial Narrow", Arial, sans-serif',e.letterSpacing="1px",e.fillStyle="#f4c96b",e.fillText(i[1],278,77,420),e.font='bold 10px "Arial Narrow", Arial, sans-serif',e.letterSpacing="0.6px",e.fillStyle="rgba(255,239,207,.9)",e.fillText(i[3],278,103,420),e.shadowBlur=0;for(var f=0;f<24;f++){var s=13+(f*83+r*29)%486,c=15+(f*47+r*13)%95;e.fillStyle=f%3?"rgba(255,232,182,.13)":"rgba(26,20,16,.18)",e.fillRect(s,c,2+f%4,1+f%2)}e.restore()});var h=new E.CanvasTexture(t);return h.colorSpace=E.SRGBColorSpace,h.anisotropy=8,h.generateMipmaps=!0,h.minFilter=E.LinearMipmapLinearFilter,h.magFilter=E.LinearFilter,h.name="city:shop-sign-atlas",X=h,h}function o0(t,e,h,i){t.save(),t.translate(h,i),t.lineWidth=1.5,t.lineJoin="round",t.strokeStyle="rgba(245,220,165,.92)",t.fillStyle="rgba(245,220,165,.20)",t.beginPath(),t.arc(0,0,22,0,Math.PI*2),t.fill(),t.stroke(),t.strokeStyle="#f5dca5",t.fillStyle="#f5dca5",t.lineCap="round",e==="cloth"?(t.fillRect(-12,-11,23,5),t.fillStyle="#d9a85a",t.fillRect(-10,-3,21,5),t.fillStyle="#f5dca5",t.fillRect(-12,5,23,5),t.beginPath(),t.moveTo(8,-11),t.quadraticCurveTo(15,-4,8,2),t.stroke()):e==="shoe"?(t.beginPath(),t.moveTo(-12,6),t.quadraticCurveTo(-7,4,-4,-10),t.quadraticCurveTo(2,-7,7,4),t.quadraticCurveTo(13,7,12,10),t.quadraticCurveTo(2,13,-11,10),t.closePath(),t.fill(),t.strokeStyle="#7a452e",t.beginPath(),t.moveTo(-4,6),t.lineTo(7,6),t.stroke()):e==="vessel"?(t.beginPath(),t.moveTo(-12,-7),t.quadraticCurveTo(0,-11,12,-7),t.lineTo(9,8),t.quadraticCurveTo(0,13,-9,8),t.closePath(),t.stroke(),t.beginPath(),t.ellipse(0,-7,12,3,0,0,Math.PI*2),t.stroke(),t.beginPath(),t.moveTo(-8,2),t.quadraticCurveTo(0,6,8,2),t.stroke()):e==="chai"?(t.beginPath(),t.moveTo(-9,-7),t.lineTo(8,-7),t.lineTo(6,7),t.quadraticCurveTo(0,11,-6,7),t.closePath(),t.stroke(),t.beginPath(),t.moveTo(8,-3),t.quadraticCurveTo(15,-4,12,2),t.quadraticCurveTo(10,5,7,3),t.stroke(),t.beginPath(),t.moveTo(-4,-11),t.quadraticCurveTo(-7,-15,-3,-17),t.moveTo(3,-11),t.quadraticCurveTo(0,-15,4,-18),t.stroke()):(t.beginPath(),t.moveTo(-10,-11),t.lineTo(10,-11),t.lineTo(8,10),t.lineTo(-8,10),t.closePath(),t.stroke(),t.beginPath(),t.moveTo(-11,-11),t.quadraticCurveTo(0,-16,11,-11),t.stroke(),t.beginPath(),t.moveTo(0,5),t.bezierCurveTo(-7,0,-6,-6,0,-3),t.bezierCurveTo(6,-9,8,-2,0,5),t.stroke()),t.restore()}function f0(t,e,h){if(!t||!e||!Array.isArray(h)||t.getObjectByName("city:shopfronts"))return null;var i=g(e,h);return e.city.detailTiles=i.getObjectByName("city:shopfronts:displays").children,t.add(i),i}function g(t,e,h){var i=new E.Group;i.name="city:shopfronts";var r=W(),n=W(),l=W(),o=W(),f={},s=l0(),c=new E.MeshStandardMaterial({map:s,vertexColors:!0,roughness:.78,metalness:.02,side:E.DoubleSide}),u=t.materials.retail,m=t.materials.shutter,M=new E.MeshStandardMaterial({vertexColors:!0,roughness:.8,side:E.DoubleSide}),S=new E.MeshStandardMaterial({vertexColors:!0,roughness:.76,color:12032121});e.forEach(function(v,A){if(A+=h||0,!(!v||typeof v.F!="function"||!v.openings)){var x=v.D||v.depth||6.5;v.openings.forEach(function(a,d){var R=a.u1-a.u0,N=a.y1-a.y0;if(!(R<.45||N<.45)){if(a.kind==="shop"){var H=Math.min(1.7,x-.4),C=a.trade;F(n,v,a.u0+.035,a.u1-.035,a.y0+.04,a.y1-.04,-H+.025,_(C),[.92,.9,.84]);var O=v.F((a.u0+a.u1)*.5,0),B=Math.floor(O[0]/36)+","+Math.floor(O[1]/36);f[B]||(f[B]=W()),v0(v,a,H,A,d,n,f[B]),z(o,v,a.u0,a.u1,a.y1-.08,a.y1-.035,-.035,[.34,.29,.23]),z(o,v,a.u0,a.u0+.055,a.y0,a.y1,-.035,[.45,.36,.25]),z(o,v,a.u1-.055,a.u1,a.y0,a.y1,-.035,[.45,.36,.25])}if(a.awning&&a.kind==="shop"){for(var p=a.awning,I=.28,D=Math.ceil((R+.24)/I),y=a.u0-.12,J=a.u1+.12,G=0;G<D;G++)if((G+A+d)%2===0){var $=y+(J-y)*G/D,A0=y+(J-y)*(G+1)/D;F(o,v,$,A0,p.bottom-.19,p.bottom-.145,p.depth+.018,[0,0,1,1],[.83,.76,.61])}}if(a.sign||a.kind==="shop"){var q=a.u0+Math.min(.09,R*.06),U=a.u1-Math.min(.09,R*.06),b=Math.min(v.gH-.09,a.y1+.77),V=Math.max(a.y1+.14,b-Math.min(.55,Math.max(.38,R*.14)));if(U>q+.5){var e0=h0[a.trade],s0=e0[(A+d)%e0.length];z(o,v,q-.055,U+.055,V-.055,b+.055,.105,[.17,.13,.1]),z(o,v,q-.025,U+.025,V-.025,b+.025,.13,[.73,.57,.32]),F(r,v,q,U,V,b,.151,c0(s0),[1,1,1]),[[q-.015,V+.025],[U+.015,V+.025],[q-.015,b-.025],[U+.015,b-.025]].forEach(function(Q){z(o,v,Q[0]-.018,Q[0]+.018,Q[1]-.018,Q[1]+.018,.157,[.17,.15,.13])})}}if(a.kind==="shutter"){var M0=(A+d)%4;F(l,v,a.u0+.025,a.u1-.025,a.y0,a.y1,-.132,_(M0),[.88,.86,.82]);for(var D=Math.max(7,Math.min(18,Math.round(N/.17))),j=0;j<D;j++){var a0=a.y0+N*(j+.5)/D,r0=Math.min(.018,N/D*.14);z(o,v,a.u0+.035,a.u1-.035,a0-r0*.45,a0+r0*.45,-.105,[.18,.17,.16])}z(o,v,a.u0-.035,a.u1+.035,a.y1+.04,a.y1+.12,-.15,[.29,.28,.26]),z(o,v,a.u0-.025,a.u0+.015,a.y0,a.y1,-.12,[.37,.35,.31]),z(o,v,a.u1-.015,a.u1+.025,a.y0,a.y1,-.12,[.37,.35,.31]);var n0=(a.u0+a.u1)*.5;z(o,v,n0-.07,n0+.07,a.y0+.32,a.y0+.52,-.12,[.16,.15,.13])}}})}}),K(i,r,c,"city:shopfronts:signs",!0),K(i,n,u,"city:shopfronts:stock",!1),K(i,l,m,"city:shopfronts:shutters",!0),K(i,o,M,"city:shopfronts:trim",!0);var T=new E.Group;return T.name="city:shopfronts:displays",Object.keys(f).forEach(function(v){K(T,f[v],S,"display:"+v,!0)}),i.add(T),i}function v0(t,e,h,i,r,n,l){var o=e.u1-e.u0,f=e.trade||0,s=-Math.min(1.32,h-.18),c=-.42,u=Math.min(.34,Math.max(.26,o*.16)),m=o>=2.25?[[e.u0+.055,e.u0+.055+u],[e.u1-.055-u,e.u1-.055]]:(i+r)%2?[[e.u0+.055,e.u0+.055+u]]:[[e.u1-.055-u,e.u1-.055]],M=[.38,.26,.17],S=[.52,.37,.23],T=[.67,.49,.29],v=[.52,1.12,1.72];e.y1>2.72&&v.push(2.28),m.forEach(function(N,H){var C=N[0],O=N[1],B=(C+O)*.5;if(k(l,t,C,C+.045,.42,Math.min(e.y1-.14,v[v.length-1]+.5),s,c,M),k(l,t,O-.045,O,.42,Math.min(e.y1-.14,v[v.length-1]+.5),s,c,M),t.alley&&c-s>.1)for(const p of[-1,1]){const I=p<0?C:O,D={F:(G,$)=>t.F(I+$*p,G),tx:t.nx,tz:t.nz,nx:p*t.tx,nz:p*t.tz},y=_(f),J=y[0]+(p<0?.02:.24);F(n,D,s+.025,c-.025,.47,Math.min(e.y1-.17,v[v.length-1]+.45),.005,[J,y[1],J+.2,y[3]],[.89,.83,.75])}v.forEach(function(p,I){if(!(p+.06>=e.y1)){k(l,t,C,O,p,p+.055,s,c,I%2?S:T);var D=Math.max(.14,O-C-.1),y=B-D*.5;F(n,t,y,y+D,p+.09,Math.min(p+.42,e.y1-.08),c-.25,_(f),[.9,.86,.78]),I===(i+r)%v.length&&L(l,t,f,B,c-.1,p+.06,Math.min(.3,D*.85),I+i+r)}})});var A=e.u0+.47,x=Math.min(e.u1-.18,A+Math.min(.72,o*.34));if(x-A>.28){var a=(A+x)*.5,d=-.79,R=-.28;k(l,t,A,x,.08,.67,d,R,[.32,.23,.16]),k(l,t,A-.035,x+.035,.67,.75,d-.025,R+.035,T),F(l,t,A+.07,x-.07,.23,.57,R+.009,[0,0,1,1],[.48,.31,.19]),F(l,t,A-.035,x+.035,.7,.735,R+.04,[0,0,1,1],[.78,.59,.32]),L(l,t,f,a,(d+R)*.5,.76,Math.min(.5,x-A-.06),i+r+3)}z(l,t,e.u0+.08,e.u1-.08,e.y1-.18,e.y1-.13,-.13,[.42,.29,.17])}function L(t,e,h,i,r,n,l,o){var f=["#b84b32","#d6a83f","#3f7770","#7d4565","#d8d0b5","#42628a","#815333"];if(h===0)for(var s=Math.max(2,Math.min(4,Math.floor(l/.085))),c=l/s,u=0;u<s;u++)for(var m=i-l*.5+u*c+.006,M=i-l*.5+(u+1)*c-.006,S=f[(o+u*2)%f.length],T=0;T<2;T++){var v=n+T*.065;k(t,e,m+T*.008,M,v,v+.058,r-.1,r+.02,Y(S)),F(t,e,m+.015,M-.015,v+.016,v+.022,r+.023,[0,0,1,1],[.91,.72,.42])}else if(h===1)for(var A=Math.max(2,Math.min(4,Math.floor(l/.1))),x=Math.min(.042,l/(A*2.5)),a=0;a<A;a++){var d=i+(a-(A-1)*.5)*(l/A),R=Y(f[(o+a*2)%f.length]);Z(t,e,d,r,n,x,.19,R,8),Z(t,e,d,r,n+.19,x*.88,.025,[.78,.55,.22],8),F(t,e,d-x*.58,d+x*.58,n+.08,n+.135,r+x*.72,[0,0,1,1],[.91,.84,.67])}else if(h===2)for(var N=Math.max(1,Math.min(2,Math.floor(l/.2))),H=0;H<N;H++){var C=i+(H-(N-1)*.5)*l*.48,O=Y(f[(o+H+4)%f.length]);k(t,e,C-.085,C+.085,n,n+.1,r-.1,r+.02,[.57,.42,.27]),k(t,e,C-.09,C+.09,n+.1,n+.13,r-.105,r+.025,[.78,.66,.47]),t0(t,e,C-.045,r,n+.17,.042,.115,.045,O),t0(t,e,C+.045,r,n+.17,.042,.115,.045,Y(f[(o+H+1)%f.length]))}else for(var B=Math.max(2,Math.min(3,Math.floor(l/.13))),p=Math.min(.075,l/(B*2.3)),I=0;I<B;I++){var D=i+(I-(B-1)*.5)*(l/B),y=I===1&&o%3===0?[.68,.48,.22]:[.69,.73,.74];Z(t,e,D,r,n,p,.13+I%2*.05,y,10),Z(t,e,D,r,n+.13+I%2*.05,p*.88,.018,[.83,.84,.8],10)}}function W(){return{p:[],n:[],uv:[],c:[],ix:[]}}function z(t,e,h,i,r,n,l,o){F(t,e,h,i,r,n,l,[0,0,1,1],o)}function F(t,e,h,i,r,n,l,o,f){var s=e.F(h,l),c=e.F(i,l),u=t.p.length/3;t.p.push(s[0],r,s[1],c[0],r,c[1],c[0],n,c[1],s[0],n,s[1]);for(var m=0;m<4;m++)t.n.push(e.nx,0,e.nz),t.c.push(f[0],f[1],f[2]);t.uv.push(o[0],o[1],o[2],o[1],o[2],o[3],o[0],o[3]);var M=e.tx*e.nz-e.tz*e.nx;M>=0?t.ix.push(u,u+1,u+2,u,u+2,u+3):t.ix.push(u,u+2,u+1,u,u+3,u+2),M<0&&(t.uv[t.uv.length-8]=o[2],t.uv[t.uv.length-6]=o[0],t.uv[t.uv.length-4]=o[0],t.uv[t.uv.length-2]=o[2])}function Y(t){var e=new E.Color(t);return[e.r,e.g,e.b]}function P(t,e,h,i){var r=t.F(e,i);return[r[0],h,r[1]]}function u0(t,e,h,i){for(var r=t.p.length/3,n=0;n<3;n++)t.p.push(e[n][0],e[n][1],e[n][2]),t.n.push(h[0],h[1],h[2]),t.c.push(i[0],i[1],i[2]);t.uv.push(0,0,1,0,.5,1);var l=e[0],o=e[1],f=e[2],s=o[0]-l[0],c=o[1]-l[1],u=o[2]-l[2],m=f[0]-l[0],M=f[1]-l[1],S=f[2]-l[2],T=(c*S-u*M)*h[0]+(u*m-s*S)*h[1]+(s*M-c*m)*h[2];T>=0?t.ix.push(r,r+1,r+2):t.ix.push(r,r+2,r+1)}function w(t,e,h,i){for(var r=t.p.length/3,n=e[0],l=e[1],o=e[3],f=0;f<4;f++)t.p.push(e[f][0],e[f][1],e[f][2]),t.n.push(h[0],h[1],h[2]),t.c.push(i[0],i[1],i[2]);t.uv.push(0,0,1,0,1,1,0,1);var s=l[0]-n[0],c=l[1]-n[1],u=l[2]-n[2],m=o[0]-n[0],M=o[1]-n[1],S=o[2]-n[2],T=(c*S-u*M)*h[0]+(u*m-s*S)*h[1]+(s*M-c*m)*h[2];T>=0?t.ix.push(r,r+1,r+2,r,r+2,r+3):t.ix.push(r,r+2,r+1,r,r+3,r+2)}function k(t,e,h,i,r,n,l,o,f){var s=e.tx,c=e.tz,u=e.nx,m=e.nz,M=P(e,h,r,l),S=P(e,i,r,l),T=P(e,i,r,o),v=P(e,h,r,o),A=P(e,h,n,l),x=P(e,i,n,l),a=P(e,i,n,o),d=P(e,h,n,o);w(t,[v,T,a,d],[u,0,m],f),w(t,[S,M,A,x],[-u,0,-m],f),w(t,[S,T,a,x],[s,0,c],f),w(t,[v,M,A,d],[-s,0,-c],f),w(t,[d,a,x,A],[0,1,0],f),w(t,[M,S,T,v],[0,-1,0],f)}function Z(t,e,h,i,r,n,l,o,f){f=f||8;for(var s=P(e,h,r+l,i),c=0;c<f;c++){var u=c*Math.PI*2/f,m=(c+1)*Math.PI*2/f,M=Math.cos(u),S=Math.sin(u),T=Math.cos(m),v=Math.sin(m),A=[e.tx*(M+T)+e.nx*(S+v),0,e.tz*(M+T)+e.nz*(S+v)],x=Math.hypot(A[0],A[2])||1;A[0]/=x,A[2]/=x,w(t,[P(e,h+n*M,r,i+n*S),P(e,h+n*T,r,i+n*v),P(e,h+n*T,r+l,i+n*v),P(e,h+n*M,r+l,i+n*S)],A,o),u0(t,[s,P(e,h+n*M,r+l,i+n*S),P(e,h+n*T,r+l,i+n*v)],[0,1,0],o)}}function t0(t,e,h,i,r,n,l,o,f){for(var s=4,c=8,u=[],m=0;m<=s;m++){for(var M=-Math.PI*.5+Math.PI*m/s,S=Math.cos(M),T=Math.sin(M),v=[],A=0;A<=c;A++){var x=Math.PI*2*A/c,a=Math.cos(x),d=Math.sin(x);v.push({p:P(e,h+n*S*a,r+o*T,i+l*S*d),n:[e.tx*a*S/n+e.nx*d*S/l,T/o,e.tz*a*S/n+e.nz*d*S/l]})}u.push(v)}for(var R=0;R<s;R++)for(var N=0;N<c;N++){var H=u[R][N],C=u[R][N+1],O=u[R+1][N+1],B=u[R+1][N],p=[H.n[0]+C.n[0]+O.n[0]+B.n[0],H.n[1]+C.n[1]+O.n[1]+B.n[1],H.n[2]+C.n[2]+O.n[2]+B.n[2]],I=Math.hypot(p[0],p[1],p[2])||1;w(t,[H.p,C.p,O.p,B.p],[p[0]/I,p[1]/I,p[2]/I],f)}}function K(t,e,h,i,r){if(e.ix.length){var n=new E.BufferGeometry;n.setAttribute("position",new E.Float32BufferAttribute(e.p,3)),n.setAttribute("normal",new E.Float32BufferAttribute(e.n,3)),n.setAttribute("uv",new E.Float32BufferAttribute(e.uv,2)),n.setAttribute("color",new E.Float32BufferAttribute(e.c,3)),n.setAttribute("ao",new E.BufferAttribute(new Float32Array(e.p.length/3).fill(r?.86:.52),1)),n.setIndex(e.ix),n.computeBoundingSphere();var l=new E.Mesh(n,h);l.name=i,l.castShadow=r,l.receiveShadow=!0,t.add(l)}}function c0(t){var e=.004,h=t%4,i=Math.floor(t/4);return[(h+e)/4,1-(i+1-e)/4,(h+1-e)/4,1-(i+e)/4]}function _(t){var e=.012,h=t%2,i=t<2?1:0;return[h*.5+e,i*.5+e,(h+1)*.5-e,(i+1)*.5-e]}window.dressShopfronts=f0,window.makeShopfronts=g})();

;
(function(){"use strict";var t=window.THREE;if(!t)return;var A=Math.PI;function h(r,e,s){var n=Math.sin(r*127.1+e*311.7+s*74.7)*43758.5453;return n-Math.floor(n)}function ae(r){var e=r>>>0;return function(){return e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296}}function ce(){var r=document.createElement("canvas");r.width=r.height=128;var e=r.getContext("2d");e.clearRect(0,0,128,128);var s=[[62,62,-38,20,8],[46,50,-145,21,8],[43,70,155,19,7],[73,48,-28,19,7],[77,67,35,21,8],[56,83,145,18,7],[87,82,42,17,7],[34,37,-138,16,6],[94,39,-42,15,6]];s.forEach(function(o,d){e.save(),e.translate(o[0],o[1]),e.rotate(o[2]*A/180);var v=e.createLinearGradient(0,-o[4],0,o[4]);v.addColorStop(0,d%3===0?"#8ea95e":"#698b43"),v.addColorStop(.48,d%2?"#557936":"#78964b"),v.addColorStop(1,"#345b2d"),e.fillStyle=v,e.beginPath(),e.moveTo(-o[3]/2,0),e.quadraticCurveTo(-o[3]*.19,-o[4]*1.12,o[3]/2,0),e.quadraticCurveTo(o[3]*.12,o[4]*1.1,-o[3]/2,0),e.fill(),e.strokeStyle="rgba(206,211,135,.48)",e.lineWidth=.65,e.beginPath(),e.moveTo(-o[3]*.42,0),e.lineTo(o[3]*.38,0),e.stroke(),e.restore()});var n=new t.CanvasTexture(r);return n.colorSpace=t.SRGBColorSpace,n.generateMipmaps=!0,n.minFilter=t.LinearMipmapLinearFilter,n.magFilter=t.LinearFilter,n}function se(){for(var r=new t.BufferGeometry,e=[],s=[],n=[],o=0;o<2;o++){var d=o*A/2,v=Math.cos(d)*.5,i=Math.sin(d)*.5,u=e.length/3;e.push(-v,-.5,-i,v,-.5,i,v,.5,i,-v,.5,-i),s.push(0,1,1,1,1,0,0,0),n.push(u,u+1,u+2,u,u+2,u+3)}return r.setAttribute("position",new t.Float32BufferAttribute(e,3)),r.setAttribute("uv",new t.Float32BufferAttribute(s,2)),r.setIndex(n),r.computeVertexNormals(),r}function he(){var r=document.createElement("canvas");r.width=256,r.height=512;var e=r.getContext("2d"),s=ae(69077);e.fillStyle="#c7c2ba",e.fillRect(0,0,r.width,r.height),e.lineCap="round";for(var n=0;n<3400;n++){var o=s()*256,d=s()*512,v=6+s()*75;e.strokeStyle=n%3?"rgba(33,26,19,0.20)":"rgba(255,249,225,0.35)",e.lineWidth=.6+s()*(n<400?6:1.9);for(var i=(s()-.5)*9,u=0;u>=-512;u-=512)e.beginPath(),e.moveTo(o,d+u),e.quadraticCurveTo(o+i,d+v*.53+u,o+i*.5,d+v+u),e.stroke()}var p=new t.CanvasTexture(r);return p.wrapS=p.wrapT=t.RepeatWrapping,p.colorSpace=t.SRGBColorSpace,p.name="city:bark",p}function ne(r,e,s,n){for(var o=0;o<e.length-1;o++){var d=e[o],v=e[o+1],i=v.clone().sub(d),u=i.length();if(!(u<.001)){i.normalize();for(var p=Math.abs(i.y)<.88?new t.Vector3(0,1,0):new t.Vector3(1,0,0),B=new t.Vector3().crossVectors(i,p).normalize(),P=new t.Vector3().crossVectors(i,B).normalize(),H=r.p.length/3,O=s[o],N=s[o+1],c=0;c<2;c++)for(var F=c?v:d,I=c?N:O,T=0;T<=n;T++){var J=T/n*A*2,g=B.clone().multiplyScalar(Math.cos(J)).addScaledVector(P,Math.sin(J));r.p.push(F.x+g.x*I,F.y+g.y*I,F.z+g.z*I),r.n.push(g.x,g.y,g.z),r.uv.push(T/n,F.y*.55)}for(var S=0;S<n;S++){var x=H+S,R=x+n+1;r.i.push(x,x+1,R+1,x,R+1,R)}}}}function ve(r){var e=new t.BufferGeometry;return e.setAttribute("position",new t.Float32BufferAttribute(r.p,3)),e.setAttribute("uv",new t.Float32BufferAttribute(r.uv,2)),e.setAttribute("normal",new t.Float32BufferAttribute(r.n,3)),e.setIndex(r.i),e}window.dressGardens=function(r,e,s){if(!r||!e||!e.city||!Array.isArray(s))return null;var n=new t.Group;n.name="city:gardens";var o=se(),d=ce(),v=new t.MeshStandardMaterial({color:16777215,map:d,alphaTest:.38,side:t.DoubleSide,roughness:.88,metalness:0,vertexColors:!1}),i=new t.InstancedMesh(o,v,Math.max(1,s.length*200));i.name="city:gardens:foliage",i.castShadow=!0,i.receiveShadow=!0,i.frustumCulled=!1;var u=new t.Object3D,p=0,B=[5864251,7179331,8492881,4812086,9544538];function P(a,f,l,E,D,U,W){p>=i.count||(u.position.set(a,f,l),u.rotation.set((h(a,l,2)-.5)*.48,U,(h(l,f,5)-.5)*.5),u.scale.set(E,D,1),u.updateMatrix(),i.setMatrixAt(p,u.matrix),i.setColorAt(p,new t.Color(W||B[Math.floor(h(a,l,8)*B.length)])),p++)}var H={p:[],n:[],i:[],uv:[]},O=[7956316,8876642,9664874],N=[],c,F=0;s.forEach(function(a,f){if(!(!a||typeof a.F!="function"||!a.w||!a.D)){var l=a.F(a.w*.5,0),E=h(Math.round(l[0]),Math.round(l[1]),e.city.seed||1),D=e.city.gate,U=D&&Math.abs(l[0]-D.x)<19&&l[1]<-144&&l[1]>-190;if(!(E>(U?.4:.085))){var W=h(Math.round(l[0]),Math.round(l[1]),(e.city.seed||1)+29)<.5?.14:.86,G=a.w*W,m=a.F(G,.72),z=(a.openings||[]).some(function(w){return G>w.u0-.42&&G<w.u1+.42&&(w.kind==="door"||w.kind==="bdoor"||w.awning&&w.awning.depth>.75)});if(!(z||N.some(function(w){return Math.hypot(m[0]-w[0],m[1]-w[1])<5.2}))){var _=e.props||[];if(!_.some(function(w){return(w.type==="bike"||w.type==="cart")&&Math.hypot(m[0]-w.x,m[1]-w.z)<1.8})){c=ae((Math.round(m[0]*137)^Math.round(m[1]*271)^f*991)>>>0);var C=m[0],y=m[1],M=5.5+c()*1.45,K=c()*A*2,Q=new t.Vector3(C,.04,y),b=new t.Vector3(C+(c()-.5)*.9,M*.67,y+(c()-.5)*.9),k=new t.Vector3(b.x+(c()-.5)*.5,M,b.z+(c()-.5)*.5);ne(H,[Q,new t.Vector3(C+.03,.45,y-.02),new t.Vector3(C+.12,M*.29,y-.08),b,k],[.32,.23,.188,.13,.055],10);for(var $=[],Y=0;Y<7;Y++){var oe=K+Y*A*2/7+(c()-.5)*.4,ue=1.45+c()*1,q=new t.Vector3(C+(b.x-C)*.55,M*(.51+c()*.17),y+(b.z-y)*.55),j=q.clone().add(new t.Vector3(Math.cos(oe)*ue,.85+c()*1.2,Math.sin(oe)*ue)),ie=q.clone().lerp(j,.58);ie.y+=.12,ne(H,[q,ie,j],[.12,.075,.025],6),$.push(j)}N.push(m);for(var X=0;X<176;X++){var L=$[X%$.length],ee=L.x+(c()-.5)*1.35,te=L.y+(c()-.5)*1,re=L.z+(c()-.5)*1.35;X%3===0&&(ee=t.MathUtils.lerp(C,ee,.72),re=t.MathUtils.lerp(y,re,.72),te=t.MathUtils.lerp(M*.65,te,.72)),P(ee,te,re,.62+c()*.38,.7+c()*.5,c()*A,B[Math.floor(c()*B.length)])}F++}}}}});var I=he(),T=ve(H),J=new t.MeshStandardMaterial({map:I,bumpMap:I,bumpScale:.018,vertexColors:!0,roughness:.96}),g=new t.Mesh(T,J);g.name="city:gardens:branches",g.castShadow=!0,g.receiveShadow=!0;for(var S=new Float32Array(T.attributes.position.count*3),x=0;x<S.length;x+=3){var R=new t.Color(O[Math.floor(h(x,F,14)*O.length)]);S[x]=R.r,S[x+1]=R.g,S[x+2]=R.b}T.setAttribute("color",new t.BufferAttribute(S,3)),n.add(g);var le=new t.BoxGeometry(.72,.28,.24),fe=new t.MeshStandardMaterial({color:8938570,roughness:.9}),V=new t.InstancedMesh(le,fe,Math.max(1,s.length*2));V.name="city:gardens:planters",V.castShadow=!0,V.receiveShadow=!0;var Z=0;return s.forEach(function(a,f){if(!(!a||typeof a.F!="function")){var l=a.F(a.w*.5,0),E=a.H||0,D=h(Math.round(l[0]),Math.round(l[1]),26);if(a.balcony>=0&&D<.82){var U=(a.gH||3.2)+3*a.balcony,W=U+.14,G=a.F(a.w*.5,.62),m=a.tx||0,z=a.tz||0,_=a.nx||-z,C=a.nz||m,y=Math.atan2(-z,m);u.position.set(G[0],W,G[1]),u.rotation.set(0,y,0),u.scale.set(Math.min(1,a.w/4),1,1),u.updateMatrix(),V.setMatrixAt(Z++,u.matrix);for(var M=0;M<7;M++){var K=(M/6-.5)*Math.min(.58,a.w*.18),Q=(h(f,M,10)-.5)*.12;P(G[0]+m*K+_*Q,U+.31+h(f,M,9)*.32,G[1]+z*K+C*Q,.18+h(f,M,11)*.12,.28+h(f,M,12)*.18,y+h(f,M,13)*A)}}if(E>5&&h(Math.round(l[0]),Math.round(l[1]),44)<.12){var b=a.F(a.w*(.35+h(f,2,45)*.3),-Math.max(.9,a.D*.62));u.position.set(b[0],E+.25,b[1]),u.rotation.set(0,0,0),u.scale.set(.78,1,.9),u.updateMatrix(),V.setMatrixAt(Z++,u.matrix);for(var k=0;k<5;k++)P(b[0]+(h(f,k,46)-.5)*.52,E+.48+h(f,k,47)*.3,b[1]+(h(f,k,48)-.5)*.45,.2,.34,h(f,k,49)*A)}}}),V.count=Z,V.instanceMatrix.needsUpdate=!0,n.add(V),i.count=p,i.instanceMatrix.needsUpdate=!0,i.instanceColor&&(i.instanceColor.needsUpdate=!0),n.add(i),n.userData.cityGardenTrees=F,n.userData.treeRoots=N,r.add(n),n}})();

;
(function(){"use strict";var M=window.THREE;function q(){var r=768,f=r*r,t=1031,a=new Float32Array(f),s=new Float32Array(f),i=new Uint8Array(f*4);function e(){return t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296}function D(o){return Math.max(0,Math.min(255,Math.round(o)))}function z(o,b){for(var d=new Float32Array(o*o),l=o/r,G=0;G<d.length;G++)d[G]=(e()-.5)*b;for(var p=0;p<r;p++){var T=Math.floor(p*l),h=T*o,U=(T+1)%o*o,g=p*l-T;g*=g*(3-2*g);for(var w=0;w<r;w++){var m=Math.floor(w*l),E=(m+1)%o,F=w*l-m;F*=F*(3-2*F),a[p*r+w]+=(1-g)*(d[h+m]+F*(d[h+E]-d[h+m]))+g*(d[U+m]+F*(d[U+E]-d[U+m]))}}}z(5,74),z(14,52),z(45,40),z(116,27),z(288,59);function A(o,b,d,l,G,p){for(var T=d,h=0;h<l;h++){h%6===0&&(T=d+(e()-.5)*1.9);var U=T+(e()-.5)*1.4;o+=Math.cos(U)*.82,b+=Math.sin(U)*.82;for(var g=G*(1-h/l)*(.7+.6*e()),w=-3;w<=3;w++)for(var m=-3;m<=3;m++){var E=Math.floor(o)+m,F=Math.floor(b)+w,B=(F%r+r)%r*r+(E%r+r)%r,S=Math.sqrt((E-o)*(E-o)+(F-b)*(F-b));s[B]=Math.max(s[B],Math.min(1,g/(S*S+.55)))}p&&h>6&&h<l*.75&&e()<.022&&A(o,b,T+(e()>.5?1:-1),l*.31,g*.6,p-1)}}for(var W=0;W<10;W++)A(e()*r,e()*r,e()*6.28,100+e()*360,.75+e()*1.2,2);for(var u=0;u<f;u++){var L=(e()-.5)*88+(e()<.05?68:0);a[u]+=L-s[u]*110,i[4*u+2]=D(125+a[u]),i[4*u+3]=D(s[u]*255)}for(var v=0;v<r;v++)for(var n=0;n<r;n++){var R=v*r+n;i[R*4]=D(128+(a[v*r+(n+r-1)%r]-a[v*r+(n+1)%r])*.93),i[R*4+1]=D(128+(a[(v+r-1)%r*r+n]-a[(v+1)%r*r+n])*.93)}var c=new M.DataTexture(i,r,r,M.RGBAFormat);return c.wrapS=c.wrapT=M.RepeatWrapping,c.anisotropy=4,c.generateMipmaps=!0,c.minFilter=M.LinearMipmapLinearFilter,c.magFilter=M.LinearFilter,c.name="street:aggregate",c.needsUpdate=!0,c}function H(r){var f=r.bounds,t=2048,a=new Uint8Array(t*8);[0,1].forEach(function(i){for(var e=i?f.z1:f.x1,D=i?f.z2:f.x2,z=r.roads.filter(function(n){return i?n.z1===n.z2:n.x1===n.x2}),A=0;A<t;A++){var W=e+(D-e)*(A+.5)/t,u=1/0,L=0;z.forEach(function(n){var R=W-(i?n.z1:n.x1);Math.abs(R)<Math.abs(u)&&(u=R,L=n.width*.5)});var v=(t*i+A)*4;a[v]=Math.min(255,Math.round(Math.abs(u)*24)),a[v+1]=Math.round(24*L),a[v+2]=L>=5?255:0,a[v+3]=255}});var s=new M.DataTexture(a,t,2,M.RGBAFormat);return s.magFilter=s.minFilter=M.LinearFilter,s.name="street:lanes",s.needsUpdate=!0,s}window.buildStreetWear=function(r){var f=r.city,t=f.bounds,a=r.materials.ground,s=q(),i=H(f);a.userData.streetWear=s,a.userData.laneGrid=i,a.userData.gridTransform=new M.Vector4(t.x1,t.z1,1/(t.x2-t.x1),1/(t.z2-t.z1)),a.needsUpdate=!0}})();

;
(function(){"use strict";var i=window.THREE;if(!i)return;function z(n,r,p){if(!n||!r||!Array.isArray(p)||n.getObjectByName("city:rooms"))return null;var d=[],x=[],g=[],w=[],h=[],b=[],D=[],T=[],S=[],v=[],u=["#777267","#71685f","#77776b","#736c67","#74766f","#7c7065","#6c7171","#82776c"],l=0;if(p.forEach(function(t,F){!t||typeof t.F!="function"||!Array.isArray(t.openings)||t.openings.forEach(function(o,E){if(!(o.kind!=="win"||o.y0<t.gH||o.u1-o.u0<.35||o.y1-o.y0<.55)){var V=o.u1-o.u0,P=o.y1-o.y0,A=t.F((o.u0+o.u1)*.5,0),c=B(Math.round(A[0]*7.1+A[1]*11.7+F*23+E*41)),C=1.45+c*1.4,R=new i.Color(u[Math.floor(c*u.length)%u.length]),H=c>.84?1:0,M=c>.2&&c<.89?1:0,O=-.122,a=l*4,j=[[o.u0,o.y0,0,0],[o.u1,o.y0,1,0],[o.u1,o.y1,1,1],[o.u0,o.y1,0,1]];j.forEach(function(s){var U=t.F(s[0],O);d.push(U[0],s[1],U[1]),x.push(t.nx,0,t.nz),g.push(s[2],s[3]),w.push(t.tx,0,t.tz),h.push(t.nx,0,t.nz),b.push(0,1,0),D.push(V,P,C),T.push(R.r,R.g,R.b),S.push(H,M)});var k=t.tx*t.nz-t.tz*t.nx;k>=0?v.push(a,a+1,a+2,a,a+2,a+3):v.push(a,a+2,a+1,a,a+3,a+2),l++}})}),!l)return null;var e=new i.BufferGeometry;e.setAttribute("position",new i.Float32BufferAttribute(d,3)),e.setAttribute("normal",new i.Float32BufferAttribute(x,3)),e.setAttribute("roomUv",new i.Float32BufferAttribute(g,2)),e.setAttribute("roomTangent",new i.Float32BufferAttribute(w,3)),e.setAttribute("roomOutward",new i.Float32BufferAttribute(h,3)),e.setAttribute("roomUp",new i.Float32BufferAttribute(b,3)),e.setAttribute("roomDimensions",new i.Float32BufferAttribute(D,3)),e.setAttribute("roomStyle",new i.Float32BufferAttribute(T,3)),e.setAttribute("roomDetails",new i.Float32BufferAttribute(S,2)),e.setIndex(v),e.computeBoundingBox(),e.computeBoundingSphere();var f=new i.MeshStandardMaterial({color:16777215,roughness:.32,metalness:0,side:i.DoubleSide,fog:!0});f.onBeforeCompile=function(t){t.vertexShader=t.vertexShader.replace("#include <common>",["#include <common>","attribute vec2 roomUv;","attribute vec3 roomTangent;","attribute vec3 roomOutward;","attribute vec3 roomUp;","attribute vec3 roomDimensions;","attribute vec3 roomStyle;","attribute vec2 roomDetails;","varying vec2 vRoomUv;","varying vec3 vRoomTangentView;","varying vec3 vRoomOutwardView;","varying vec3 vRoomUpView;","varying vec3 vRoomDimensions;","varying vec3 vRoomStyle;","varying vec2 vRoomDetails;"].join(`
`)),t.vertexShader=t.vertexShader.replace("#include <begin_vertex>",["#include <begin_vertex>","vRoomTangentView = normalize(mat3(viewMatrix) * roomTangent);","vRoomOutwardView = normalize(mat3(viewMatrix) * roomOutward);","vRoomUpView = normalize(mat3(viewMatrix) * roomUp);","vRoomUv = roomUv;","vRoomDimensions = roomDimensions;","vRoomStyle = roomStyle;","vRoomDetails = roomDetails;"].join(`
`)),t.fragmentShader=t.fragmentShader.replace("#include <common>",["#include <common>","varying vec2 vRoomUv;","varying vec3 vRoomTangentView;","varying vec3 vRoomOutwardView;","varying vec3 vRoomUpView;","varying vec3 vRoomDimensions;","varying vec3 vRoomStyle;","varying vec2 vRoomDetails;"].join(`
`)),t.fragmentShader=t.fragmentShader.replace("#include <color_fragment>",["#include <color_fragment>","vec3 cityEye = normalize(vViewPosition);","float cityFacing = max(dot(cityEye, normalize(vRoomOutwardView)), 0.035);","vec3 cityRay = vec3(-dot(cityEye, normalize(vRoomTangentView)), -dot(cityEye, normalize(vRoomUpView)), dot(cityEye, normalize(vRoomOutwardView)));","vec3 cityPos = vec3(vRoomUv * vRoomDimensions.xy, 0.0);","float cityTx = cityRay.x > 0.0001 ? (vRoomDimensions.x - cityPos.x) / cityRay.x : (cityRay.x < -0.0001 ? -cityPos.x / cityRay.x : 1e5);","float cityTy = cityRay.y > 0.0001 ? (vRoomDimensions.y - cityPos.y) / cityRay.y : (cityRay.y < -0.0001 ? -cityPos.y / cityRay.y : 1e5);","float cityTb = vRoomDimensions.z / max(cityRay.z, 0.035);","float cityT = max(0.0, min(cityTb, min(cityTx, cityTy)));","vec3 cityHit = cityPos + cityRay * cityT;","bool cityBack = cityTb <= cityTx && cityTb <= cityTy;","float cityDado = smoothstep(vRoomDimensions.y * 0.19, vRoomDimensions.y * 0.25, cityHit.y);","float citySide = cityTx < cityTb && cityTx <= cityTy ? 0.62 : (cityTy < cityTb && cityTy < cityTx ? 0.72 : 1.0);","float cityNoise = fract(sin(dot(floor(cityHit.xy * 19.0) + vec2(vRoomDimensions.z * 7.0), vec2(127.1, 311.7))) * 43758.5453);","float cityCurtainFold = 0.5 + 0.5 * sin((vRoomUv.x * 38.0 + cityNoise * 0.2) * 3.14159);","float cityCurtain = vRoomDetails.y * (1.0 - smoothstep(0.075, 0.18, min(vRoomUv.x, 1.0 - vRoomUv.x))) * (0.72 + cityCurtainFold * 0.24);","float cityPictureX = abs(cityHit.x / max(vRoomDimensions.x, 0.01) - 0.49);","float cityPictureY = abs(cityHit.y / max(vRoomDimensions.y, 0.01) - 0.57);","float cityPanel = (1.0 - smoothstep(0.15, 0.18, cityPictureX)) * (1.0 - smoothstep(0.075, 0.09, cityPictureY)) * float(cityBack);","vec3 cityRoom = vRoomStyle * (0.26 + cityDado * 0.12) * citySide;","float cityBlind = smoothstep(1.95,2.05,vRoomDimensions.z) * (1.0 - smoothstep(2.17,2.24,vRoomDimensions.z));","float slat = sin(vRoomUv.y * 110.0) * clamp(1.0 - 22.0 * fwidth(vRoomUv.y),0.,1.);","cityRoom = mix(cityRoom, vec3(.15,.114,.084) * (1.0 + .55 * slat), cityBlind);","cityRoom = mix(cityRoom, vec3(.36,.225,.135)*(.45+.48*cityCurtainFold), cityCurtain);","cityRoom *= mix(1.0, 0.88, cityPanel * (cityNoise > 0.48 ? 1.0 : 0.0));","float cityLampX = abs(cityHit.x / max(vRoomDimensions.x, 0.01) - 0.77);","float cityLampY = abs(cityHit.y / max(vRoomDimensions.y, 0.01) - 0.78);","float cityLampShape = (1.0 - smoothstep(0.025, 0.052, cityLampX)) * (1.0 - smoothstep(0.035, 0.065, cityLampY));","float cityLamp = vRoomDetails.x * float(cityBack) * cityLampShape;","cityRoom = mix(cityRoom, vec3(0.63, 0.43, 0.24), cityLamp * 0.58);","float cityGrazing = pow(1.0 - clamp(cityFacing, 0.0, 1.0), 4.0);","float citySkyline = smoothstep(0.76, 0.92, vRoomUv.y) * (0.5 + 0.5 * cityNoise);","vec3 cityReflection = mix(vec3(0.39, 0.47, 0.48), vec3(0.66, 0.71, 0.70), smoothstep(0.66, 1.0, vRoomUv.y));","cityReflection *= mix(1.0, 0.72, citySkyline);","float cityDust = fract(sin(dot(floor(vRoomUv * vRoomDimensions.xy * 31.0), vec2(12.9898, 78.233))) * 43758.5453);","cityRoom = mix(cityRoom, cityReflection, cityGrazing * 0.31);","cityRoom = mix(cityRoom, vec3(0.47, 0.50, 0.49), cityDust * 0.012);","diffuseColor.rgb = cityRoom * (0.61 + 0.52 * fract(vRoomDimensions.z*6.1));","float cityLampEmission = cityLamp * 1.2 + vRoomDetails.x * (1. - cityCurtain)*.082;"].join(`
`)),t.fragmentShader=t.fragmentShader.replace("#include <emissivemap_fragment>",["#include <emissivemap_fragment>","totalEmissiveRadiance += vec3(1.0, 0.49, 0.19) * cityLampEmission;"].join(`
`))},f.customProgramCacheKey=function(){return"city-rooms-interior-map-r1"};var m=new i.Mesh(e,f);m.name="city:rooms",m.castShadow=!1,m.receiveShadow=!0;var y=new i.Group;return y.name="city:rooms:root",y.add(m),n.add(y),y}function B(n){var r=Math.sin(n*12.9898+78.233)*43758.5453;return r-Math.floor(r)}window.dressRooms=z})();

;
(function(){"use strict";var P=window.THREE;if(!P)return;var O=Math.PI;function q(M,h,l){var s=Math.sin(M*127.1+h*311.7+l*74.7)*43758.5453;return s-Math.floor(s)}function d(M,h){return new P.Color(M).multiplyScalar(h??1)}function M0(){return{p:[],n:[],c:[],ix:[]}}function m0(M,h,l,s){return M.p.push(h[0],h[1],h[2]),M.n.push(l[0],l[1],l[2]),M.c.push(s.r,s.g,s.b),M.p.length/3-1}function e0(M,h,l,s){M.ix.push(h,l,s)}function e(M,h,l,s){var o=M.F(h,l);return[o[0],s,o[1]]}function T(M,h,l,s,o,m){m=m||7;var H=new P.Vector3(l[0]-h[0],l[1]-h[1],l[2]-h[2]);if(!(H.lengthSq()<1e-7)){H.normalize();for(var u=Math.abs(H.y)<.88?new P.Vector3(0,1,0):new P.Vector3(1,0,0),z=new P.Vector3().crossVectors(H,u).normalize(),E=new P.Vector3().crossVectors(H,z).normalize(),p=M.p.length/3,w=0;w<2;w++)for(var C=w?l:h,A=0;A<=m;A++){var B=A/m*O*2,g=z.x*Math.cos(B)+E.x*Math.sin(B),G=z.y*Math.cos(B)+E.y*Math.sin(B),I=z.z*Math.cos(B)+E.z*Math.sin(B);m0(M,[C[0]+g*s,C[1]+G*s,C[2]+I*s],[g,G,I],o)}for(var k=0;k<m;k++){var K=p+k,y=K+1,Q=p+m+1+k,_=Q+1;e0(M,K,y,_),e0(M,K,_,Q)}}}function o0(M,h,l,s,o){for(var m=0;m<h.length-1;m++)T(M,h[m],h[m+1],l,s,o)}function A0(M,h,l,s,o,m){for(var H=M.p.length/3,u=0;u<=l;u++)for(var z=0;z<=h;z++){var E=s(z/h,u/l),p=m?m(z/h,u/l):[0,1,0];m0(M,E,p,typeof o=="function"?o(z/h,u/l):o)}for(u=0;u<l;u++)for(z=0;z<h;z++){var w=H+u*(h+1)+z,C=w+h+1,A=C+1,B=w+1;e0(M,w,B,A),e0(M,w,A,C)}}function G0(M,h,l,s,o,m,H,u){o0(M,[e(h,l,m,o),e(h,s,m,o)],H,u,6)}function b(M,h,l,s){var o=h[0],m=h[1],H=h[2],u=m[0]-o[0],z=m[1]-o[1],E=m[2]-o[2],p=H[0]-o[0],w=H[1]-o[1],C=H[2]-o[2],A=z*C-E*w,B=E*p-u*C,g=u*w-z*p,G=Math.hypot(A,B,g)||1;A/=G,B/=G,g/=G;var I=0,k=0,K=0;h.forEach(function(_){I+=_[0],k+=_[1],K+=_[2]}),I/=h.length,k/=h.length,K/=h.length,(I-s[0])*A+(k-s[1])*B+(K-s[2])*g<0&&(h=h.slice().reverse(),A=-A,B=-B,g=-g);var y=M.p.length/3;h.forEach(function(_){m0(M,_,[A,B,g],l)});for(var Q=1;Q<h.length-1;Q++)e0(M,y,y+Q,y+Q+1)}function j(M,h,l,s,o,m,H,u,z,E){var p=function(A,B,g){return e(h,A,B,g)},w=[p(l,o,H),p(s,o,H),p(s,m,H),p(l,m,H),p(l,o,u),p(s,o,u),p(s,m,u),p(l,m,u)],C=p((l+s)/2,(o+m)/2,(H+u)/2);b(M,[w[4],w[5],w[6],w[7]],d(z,1.08),C),b(M,[w[0],w[1],w[5],w[4]],d(z,.96),C),b(M,[w[1],w[2],w[6],w[5]],d(z,.88),C),b(M,[w[2],w[3],w[7],w[6]],d(z,.8),C),b(M,[w[3],w[0],w[4],w[7]],d(z,.88),C),E||b(M,[w[0],w[1],w[2],w[3]],d(z,.6),C)}function L(M,h,l,s,o,m,H,u,z,E){for(var p=[h,(m+H)/2,l],w=[h,H,l],C=0;C<z;C++){var A=C/z*O*2,B=(C+1)/z*O*2,g=.92+.14*Math.cos((A+B)/2-.9);b(M,[[h+Math.cos(A)*s,m,l+Math.sin(A)*s],[h+Math.cos(B)*s,m,l+Math.sin(B)*s],[h+Math.cos(B)*o,H,l+Math.sin(B)*o],[h+Math.cos(A)*o,H,l+Math.sin(A)*o]],d(u,g),p),E&&b(M,[w,[h+Math.cos(A)*o,H,l+Math.sin(A)*o],[h+Math.cos(B)*o,H,l+Math.sin(B)*o]],d(u,1.1),p)}}function B0(M,h,l,s,o,m){for(var H=[h,l,s],u=6,z=4,E=0;E<z;E++)for(var p=0;p<u;p++){var w=E/z*O,C=(E+1)/z*O,A=p/u*O*2,B=(p+1)/u*O*2,g=function(I,k){return[h+Math.sin(I)*Math.cos(k)*o,l+Math.cos(I)*o*.8,s+Math.sin(I)*Math.sin(k)*o]},G=E===0?[g(w,A),g(C,B),g(C,A)]:E===z-1?[g(w,A),g(w,B),g(C,A)]:[g(w,A),g(w,B),g(C,B),g(C,A)];b(M,G,d(m,.78+.3*(1-E/z)*(.6+.4*Math.cos(A))),H)}}function s0(M,h,l,s){if(l.ix.length){var o=new P.BufferGeometry;o.setAttribute("position",new P.Float32BufferAttribute(l.p,3)),o.setAttribute("normal",new P.Float32BufferAttribute(l.n,3)),o.setAttribute("color",new P.Float32BufferAttribute(l.c,3)),o.setAttribute("ao",new P.BufferAttribute(new Float32Array(l.p.length/3).fill(.86),1)),o.setIndex(l.ix),o.computeBoundingBox(),o.computeBoundingSphere();var m=new P.Mesh(o,s);m.name=h,m.castShadow=!0,m.receiveShadow=!0,M.add(m)}}window.dressRooftops=function(M,h,l){if(!M||!h||!h.city||!Array.isArray(l)||M.getObjectByName("city:rooftops"))return null;var s=new P.Group;s.name="city:rooftops";var o=M0(),m=M0(),H=M0(),u=M0(),z=!!(window.navigator&&navigator.maxTouchPoints>0&&window.matchMedia&&window.matchMedia("(pointer: coarse)").matches),E=z?.5:1,p=d("#393b38"),w=d("#85857c"),C=d("#655f53"),A=d("#aaa38e"),B=[d("#9a604c"),d("#7c5150"),d("#68716b"),d("#a07f4b"),d("#687480")],g={dishes:0,antennas:0,dryingLines:0,tanks:0,mumties:0,coops:0,rails:0,pots:0,cables:0,backBlocks:0},G={dishes:68,antennas:44,dryingLines:34},I=(h.city.seed||20261212)>>>0,k=d("#1b1c1e"),K=d("#2b2d30"),y=d("#8d5c47"),Q=d("#a9a396"),_=d("#a8553a"),N0=[d("#4b6b34"),d("#5f7d3a"),d("#3f5e3a"),d("#6c8a40")],J0=[d("#4d5b4a"),d("#6b3b32"),d("#5a5f66"),d("#3d4a5c")],K0=[d("#8a6a4a"),d("#6f8a8c"),d("#9a5d45")],p0=d("#7d7a70");function D0(t,r,v,n,F){var a=t.F(r,v),f=F?.58:.5,i=F?1.15:.95;L(u,a[0],a[1],f,f,n,n+i,k,10,!1),L(u,a[0],a[1],f+.025,f+.025,n+i*.3,n+i*.3+.05,K,10,!1),L(u,a[0],a[1],f+.025,f+.025,n+i*.65,n+i*.65+.05,K,10,!1),L(u,a[0],a[1],f,f*.55,n+i,n+i+.14,k,10,!1),L(u,a[0],a[1],f*.28,f*.28,n+i+.14,n+i+.2,K,8,!0),T(o,[a[0]+f*.9,n+i*.8,a[1]],[a[0]+f*.9,n-.1,a[1]],.025,w,5)}function V0(t,r,v,n,F,a){var f=.7+q(r,v,I)*.4;F?[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]].forEach(function(i){j(u,t,r+i[0]-.09,r+i[0]+.09,v+i[1]-.09,v+i[1]+.09,n,n+f,y,!0)}):([[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]].forEach(function(i){T(o,e(t,r+i[0],v+i[1],n),e(t,r+i[0],v+i[1],n+f),.035,C,5)}),T(o,e(t,r-.5,v-.5,n+f*.45),e(t,r+.5,v+.5,n+f*.6),.02,C,4)),j(u,t,r-.68,r+.68,v-.68,v+.68,n+f,n+f+.12,Q),D0(t,r,v,n+f+.12,!a),g.tanks++}function Q0(t,r,v,n,F){var a=1.9,f=2.3,i=2.45,c=(t.upCol&&t.upCol.isColor?t.upCol.clone():d("#c6b8a3")).multiplyScalar(.94);j(u,t,r,r+a,v-f,v,n,n+i,c,!0),j(u,t,r-.14,r+a+.14,v-f-.14,v+.14,n+i,n+i+.14,Q);var x=r+a*.25,D=r+a*.7,V=v+.015;b(u,[e(t,x,V,n),e(t,D,V,n),e(t,D,V,n+1.95),e(t,x,V,n+1.95)],d("#2a2522"),e(t,x,v-1,n+1)),j(u,t,x-.06,D+.06,v,v+.04,n+1.95,n+2.03,Q),F&&T(o,e(t,r+a+.3,v-.6,n+i+.14),e(t,r+a+.3,v-.6,n+i+1.5),.03,C,5),g.mumties++}function X0(t,r,v,n){var F=1.5,a=.9,f=K0[Math.floor(q(r,v,I+5)*3)];[[0,0],[F,0],[0,-a],[F,-a]].forEach(function(D){T(o,e(t,r+D[0],v+D[1],n),e(t,r+D[0],v+D[1],n+.7),.03,p,5)}),j(u,t,r-.05,r+F+.05,v-a-.05,v+.05,n+.7,n+.78,f),j(u,t,r,r+F,v-a,v,n+.78,n+1.7,d("#3b3a33"),!0),j(u,t,r+.05,r+F-.05,v-a+.05,v+.02,n+.86,n+1.62,f,!0),b(u,[e(t,r+.12,v+.03,n+.92),e(t,r+F-.12,v+.03,n+.92),e(t,r+F-.12,v+.03,n+1.5),e(t,r+.12,v+.03,n+1.5)],d("#25281f"),e(t,r,v-1,n+1));var i=n+2,c=n+1.72,x=.15;b(u,[e(t,r-x,v+x,c),e(t,r+F+x,v+x,c),e(t,r+F+x,v-a-x,i),e(t,r-x,v-a-x,i)],p0,e(t,r+F/2,v-a/2,n+1)),b(u,[e(t,r-x,v+x,c),e(t,r-x,v-a-x,i),e(t,r-x,v-a-x,c)],d(p0,.8),e(t,r+F/2,v-a/2,n+1)),b(u,[e(t,r+F+x,v+x,c),e(t,r+F+x,v-a-x,i),e(t,r+F+x,v-a-x,c)],d(p0,.8),e(t,r+F/2,v-a/2,n+1)),g.coops++}function Z0(t,r,v,n,F){for(var a=Math.max(2,Math.round((v-r)/.9)),f=-.11,i=0;i<=a;i++){var c=r+(v-r)*i/a;T(o,e(t,c,f,n),e(t,c,f,n+1.2),.022,F,5)}[.55,1.2].forEach(function(x){T(o,e(t,r,f,n+x),e(t,v,f,n+x),.02,F,5)}),g.rails++}function _0(t,r,v,n,F,a){for(var f=0;f<F;f++){var i=t.F(r+f*.52,v),c=N0[(a+f)%4];L(u,i[0],i[1],.11,.17,n,n+.27,_,7,!1),B0(H,i[0],n+.5,i[1],.2+.05*((a+f)%3),c),(a+f)%4===1&&B0(H,i[0]+.05,n+.72,i[1],.07,d("#d7863a")),g.pots++}}function P0(t,r,v){if(!(t.w<3.2)){var n=t.floors>2,F=n?.55:1,a=t.H,f=t.w,i=t.D,c=function(w0){return q(r*7+w0,f*3.1,I+w0*17)},x=Math.min(i-1.2,v?i-1.2:6.5),D=1.1+c(1)*Math.max(.1,f-2.4),V=-(1.6+c(2)*Math.max(.1,x-1.8)),R=c(3)<.5?.4:Math.max(.4,f-2.5),f0=-(x*.55+1),r0=!1;if(f>4.2&&i>5.2&&c(4)<(v?.5:.17)*F*E*1.4&&g.mumties<90*E&&(Q0(t,R,Math.max(f0,-i+.3),a,c(5)<.3),r0=!0,c(5)<.3&&D0(t,R+.95,Math.max(f0,-i+.3)-1.15,a+2.59,!1)),c(6)<(v?.55:.3)*F*E*1.3&&g.tanks<130*E&&i>3.6&&!(r0&&Math.abs(D-(R+.95))<2&&V<f0+1.5)&&(V0(t,D,V,a,c(7)<.5,!1),c(8)<.3&&f>4.4&&V0(t,D>f/2?D-1.5:D+1.5,V,a,c(7)<.5,!0)),!v&&c(9)<.2*F*E&&g.rails<70*E){var a0=Math.min(f-1,2.5+c(10)*2.5),t0=.5+c(11)*Math.max(0,f-a0-1);Z0(t,t0,t0+a0,a+.55,J0[Math.floor(c(12)*4)])}if(c(13)<.065*E&&g.coops<18&&i>4.2&&!r0&&f>3.8&&X0(t,.8+c(14)*(f-3.2),-(1.3+c(15)*1.2),a),!n&&c(16)<.3*E&&g.pots<70*E*3&&f>3.4&&_0(t,1.2+c(17)*(f-3.6),-(.65+c(18)*.25),a,2+Math.floor(c(19)*3),Math.floor(c(20)*4)),!v&&c(21)<.16*E&&g.cables<70*E){var X=.3+c(22)*(f-.6),i0=.4+c(23)*.8;o0(o,[e(t,X,.03,a+.5),e(t,X,.03,a-.5),e(t,X+.05,.03,a-1.6),e(t,X+i0*.5,.03,a-2.5),e(t,X+i0,.03,a-2.8)],.011,p,4),g.cables++}}}function $0(){var t=h.blocks||[],r=t.map(function(){return{N:0,S:0,W:0,E:0}});l.forEach(function(a){if(!(!a||typeof a.F!="function"))for(var f=a.F(a.w/2,-a.D/2),i=0;i<t.length;i++){var c=t[i];if(f[0]>c.x1&&f[0]<c.x2&&f[1]>c.z1&&f[1]<c.z2){var x=a.nx>0?"E":a.nx<0?"W":a.nz>0?"S":"N";r[i][x]=Math.max(r[i][x],a.D);break}}});var v={},n=[];if(t.forEach(function(a,f){var i=a.x1+r[f].W,c=a.x2-r[f].E,x=a.z1+r[f].N,D=a.z2-r[f].S;if(!(c-i<5||D-x<5)){var V={x0:i+.05,x1:c-.05,z0:x+.05,z1:D-.05,h:0,k:f};n.push(V),[[V.x0,V.z0],[V.x1,V.z0],[V.x0,V.z1],[V.x1,V.z1]].forEach(function(R){v[Math.round(R[0]*20)+","+Math.round(R[1]*20)]=V})}}),!!n.length){var F=h.city.group||M;F.traverse(function(a){if(!(!a.isMesh||a.isInstancedMesh||a.name.indexOf("city:rooftops")===0||!a.geometry.attributes.position))for(var f=a.geometry.attributes.position.array,i=0;i<f.length;i+=3){var c=f[i+1];if(!(c<5.4||c>9.6)){var x=v[Math.round(f[i]*20)+","+Math.round(f[i+2]*20)];x&&c>x.h&&(x.h=c)}}}),n.forEach(function(a){if(a.h){var f={F:function(i,c){return[a.x0+i,a.z0-c]},tx:1,tz:0,nx:0,nz:-1,w:a.x1-a.x0,D:a.z1-a.z0,H:a.h,floors:3,upCol:null};P0(f,900+a.k,!0),g.backBlocks++}})}}var T0=l.map(function(t,r){return r});T0.sort(function(t,r){return q(t,73,I)-q(r,73,I)}),T0.forEach(function(t){var r=l[t];if(!(!r||typeof r.F!="function"||r.w<2.6||r.D<3.4||!isFinite(r.H))){var v=r.F(r.w*.5,0),n=q(Math.round(v[0]*2),Math.round(v[1]*2),I+t*13),F=q(v[0],v[1],I+t*29)<.5?1:-1,a=F>0?.58:r.w-.58,f=-.34,i=r.H+1.12;if(!(r.w<3.2)){var c=!(r.floors>2&&q(t,39,I)<.68);if(c&&n<.125&&g.dishes<G.dishes*E){var x=.42+n*.75,D=a,V=f,R=i+.45,f0=n<.06?w:C;T(o,e(r,D,V,r.H),e(r,D,V,R+.02),.035,p,7),G0(o,r,D-.17,D+.17,i+.1,V,.025,C),A0(m,24,10,function(W,$){var J=W*O*2,S=$*x,l0=Math.cos(J)*S,u0=Math.sin(J)*S,k0=S*S*.18;return e(r,D+l0,V-u0*.38+k0,R+u0*.92+k0*.3)},function(W,$){var J=.9+.16*Math.sin(W*O*10)*(.3+$);return d(f0,J)},function(W,$){var J=W*O*2,S=$*x,l0=new P.Vector3(r.nx*(.92-Math.sin(J)*S*.12),.38+S*.22,r.nz*(.92-Math.sin(J)*S*.12));return l0.normalize().toArray()});for(var r0=[],a0=0;a0<=28;a0++){var t0=a0/28*O*2,X=x,i0=X*X*.18;r0.push(e(r,D+Math.cos(t0)*X,V-Math.sin(t0)*X*.38+i0,R+Math.sin(t0)*X*.92+i0*.3))}o0(m,r0,.018,A,5);var w0=e(r,D,V-.02,R+.02),z0=e(r,D,V+.1,R+.28);T(o,w0,z0,.014,C,5),T(o,e(r,D-.08,V-.03,R-.02),z0,.012,p,5),T(o,e(r,D+.08,V-.03,R-.02),z0,.012,p,5),T(o,e(r,D-.045,V+.1,R+.28),e(r,D+.045,V+.1,R+.28),.028,w,7);var v0=D+.1;o0(o,[e(r,v0,.03,r.H+.55),e(r,v0,.03,r.H-.2),e(r,v0+.06,.03,r.H-1.4),e(r,v0+.3,.03,r.H-2.3),e(r,v0+.9,.03,r.H-2.6)],.011,p,4),g.cables++,g.dishes++}else if(c&&n<.205&&g.antennas<G.antennas*E){var Z=a,N=f-.02,Y=i;T(o,e(r,Z,N,r.H),e(r,Z,N,Y+2.45),.031,C,7),T(o,e(r,Z-.22,N,Y+.12),e(r,Z+.22,N,Y+.12),.035,p,7);var g0=Y+1.75,U0=Z-.78,y0=Z+.78;T(o,e(r,U0,N,g0),e(r,y0,N,g0),.019,w,6);for(var x0=-3;x0<=3;x0++){var I0=Z+x0*.21,O0=.31+(x0+3)%3*.035;T(o,e(r,I0,N,g0-O0),e(r,I0,N,g0+O0),.012,A,5)}T(o,e(r,Z-.18,N-.02,Y+.08),e(r,Z,N-.03,Y+2.32),.009,p,4),T(o,e(r,Z+.18,N-.02,Y+.08),e(r,Z,N-.03,Y+2.32),.009,p,4),g.antennas++}else if(c&&r.floors<=2&&n<.33&&g.dryingLines<G.dryingLines*E){var h0=Math.min(r.w-1,2.45),c0=Math.max(.45,Math.min(r.w-h0-.3,a-h0/2)),R0=c0+h0,n0=f-.08,C0=i+1.52;[c0,R0].forEach(function(W){T(o,e(r,W,n0,r.H),e(r,W,n0,C0+.08),.027,C,6),T(o,e(r,W-.22,n0,i+.1),e(r,W+.22,n0,i+.1),.025,p,5)});for(var E0=0;E0<2;E0++){for(var L0=C0-E0*.13,W0=[],F0=0;F0<=8;F0++){var H0=F0/8;W0.push(e(r,c0+h0*H0,n0-Math.sin(H0*O)*.14,L0-Math.sin(H0*O)*.12))}o0(o,W0,.009,p,4)}for(var U=0;U<3;U++){var d0=c0+.22+U*.69,b0=Math.min(R0-.12,d0+.48),rr=C0-U%2*.13;if(!(b0<=d0+.12)){var ar=B[(Math.floor(n*100)+U+t)%B.length];A0(H,6,8,function(W,$){var J=d0+(b0-d0)*W,S=$*(.64+.06*Math.sin(W*O*2+U)),l0=Math.sin(W*O*8+U)*.035*$,u0=Math.sin(O*(J-c0)/h0);return e(r,J,n0-u0*.14+l0,rr-u0*.12-S)},function(W,$){var J=.84+.16*Math.sin((W*6+$*3+U)*O)**2;return d(ar,J)},function(){return[r.nx,0,r.nz]})}}g.dryingLines++}P0(r,t,!1)}}}),$0();var S0=new P.MeshStandardMaterial({name:"city:rooftops:aged-metal",vertexColors:!0,roughness:.76,metalness:.38}),q0=new P.MeshStandardMaterial({name:"city:rooftops:pressed-steel",vertexColors:!0,roughness:.7,metalness:.5,side:P.DoubleSide}),j0=new P.MeshStandardMaterial({name:"city:rooftops:washed-cloth",vertexColors:!0,roughness:.94,side:P.DoubleSide});s0(s,"city:rooftops:hardware",o,S0),s0(s,"city:rooftops:dishes",m,q0);var Y0=new P.MeshStandardMaterial({name:"city:rooftops:solid",vertexColors:!0,roughness:.82,metalness:.05});return s0(s,"city:rooftops:laundry",H,j0),s0(s,"city:rooftops:solid",u,Y0),s.userData={counts:g,triangles:(o.ix.length+m.ix.length+H.ix.length+u.ix.length)/3},M.add(s),s}})();

;
(function(){"use strict";var T=window.THREE;if(!T)return;var L=Math.PI,w0=1380925764;function l(){return w0=Math.imul(w0,1664525)+1013904223>>>0,w0/4294967296}function c(E,w){return E+(w-E)*l()}function Z0(E){return E[Math.floor(l()*E.length)]}function A0(E,w,I){return Math.max(w,Math.min(I,E))}function b0(E,w,I){var k=A0((I-E)/(w-E),0,1);return k*k*(3-2*k)}function H0(E,w){var I=Math.sin(E*127.1+w*311.7)*43758.5453;return I-Math.floor(I)}function H(E,w){return new T.Color(E).multiplyScalar(w)}function y(E,w,I){return new T.Color().setRGB(E,w,I)}window.dressRoads=function(E,w,I){if(!E||!w||!w.city||w.city.roadworks)return null;var k=new T.Group;k.name="city:roadworks";var v0=w.materials||{},q=v0.ground,y0=v0.concrete||q,Y0=v0.metal||y0,tt=v0.paint||y0;if(!q)return null;var i0=null;if(w.city.group.traverse(function(t){!i0&&t.isMesh&&t.name.indexOf("city:ground|")===0&&(i0=t)}),i0){for(var E0=i0.geometry.attributes.position,o0=i0.geometry.attributes.color,b=0;b<E0.count;b++){for(var F0=E0.getX(b),l0=E0.getZ(b),B0=1e9,x0=0;x0<w.city.roads.length;x0++){var z=w.city.roads[x0],h0=z.x2-z.x1,c0=z.z2-z.z1,O0=A0(((F0-z.x1)*h0+(l0-z.z1)*c0)/(h0*h0+c0*c0||1),0,1);B0=Math.min(B0,Math.hypot(F0-z.x1-h0*O0,l0-z.z1-c0*O0)-z.width*.5)}var r0=1-b0(-.3,1.35,B0);if(!(r0<=0)){var R0=.72+.12*H0(Math.floor(F0*.5),Math.floor(l0*.5)),rt=1.18*R0,at=1.12*R0,et=1.02*R0;o0.setXYZ(b,o0.getX(b)*(1-r0)+rt*r0,o0.getY(b)*(1-r0)+at*r0,o0.getZ(b)*(1-r0)+et*r0)}}o0.needsUpdate=!0}var P0={};function J(t){return P0[t]||(P0[t]={p:[],n:[],uv:[],c:[],ix:[]})}function d(t,a,n,o,f,e,r,u){return t.p.push(a,n,o),t.n.push(u?u[0]:0,u?u[1]:1,u?u[2]:0),t.uv.push(e===void 0?a/2.6:e,r===void 0?o/2.6:r),t.c.push(f.r,f.g,f.b),t.p.length/3-1}function m(t,a,n,o){t.ix.push(a,n,o)}function nt(t,a,n,o,f,e,r){var u=d(t,a,e,n,r),v=d(t,a,e,f,r),h=d(t,o,e,n,r),M=d(t,o,e,f,r);m(t,u,v,h),m(t,h,v,M)}function V0(t,a,n,o,f,e,r,u){var v=o-a,h=f-n,M=Math.hypot(v,h)||1,i=-h/M*e/2,p=v/M*e/2,s=d(t,a-i,r,n-p,u),R=d(t,a+i,r,n+p,u),A=d(t,o-i,r,f-p,u),S=d(t,o+i,r,f+p,u);m(t,s,R,A),m(t,A,R,S)}function W0(t,a,n,o){var f=[0,0];a.forEach(function(v){f[0]+=v[0]/a.length,f[1]+=v[1]/a.length});for(var e=d(t,f[0],n,f[1],o),r=a.map(function(v){return d(t,v[0],n,v[1],o)}),u=0;u<r.length;u++)m(t,e,r[(u+1)%r.length],r[u])}function ut(t,a,n,o,f){var e=[0,0];a.forEach(function(i){e[0]+=i[0]/a.length,e[1]+=i[1]/a.length});for(var r=a.map(function(i){return d(t,i[0],n,i[1],o)}),u=a.map(function(i){return d(t,e[0]+(i[0]-e[0])*.86,n,e[1]+(i[1]-e[1])*.86,f)}),v=d(t,e[0],n,e[1],f),h=0;h<a.length;h++){var M=(h+1)%a.length;m(t,r[h],u[h],r[M]),m(t,r[M],u[h],u[M]),m(t,v,u[M],u[h])}}function S0(t,a,n,o,f,e){var r=[0,0];a.forEach(function(s){r[0]+=s[0]/a.length,r[1]+=s[1]/a.length});for(var u=a.map(function(s){return d(t,s[0],n,s[1],o)}),v=a.map(function(s){return d(t,r[0]+(s[0]-r[0])*.78,n,r[1]+(s[1]-r[1])*.78,f)}),h=a.map(function(s){return d(t,r[0]+(s[0]-r[0])*.47,n,r[1]+(s[1]-r[1])*.47,e)}),M=d(t,r[0],n,r[1],e),i=0;i<a.length;i++){var p=(i+1)%a.length;m(t,u[i],v[i],u[p]),m(t,u[p],v[i],v[p]),m(t,v[i],h[i],v[p]),m(t,v[p],h[i],h[p]),m(t,M,h[p],h[i])}}function a0(t,a,n,o,f,e,r,u){V0(t,a,n,o,f,e,r,u)}function ft(t,a,n,o,f,e,r){var u=n[0]-a[0],v=n[1]-a[1],h=Math.hypot(u,v)||1,M=u/h,i=v/h,p=.006,s=.082,R=o*.04,A=f*.04,S=o*e,Y=f*e,U=[a[0]+R,a[1]+A],G=[n[0]+R,n[1]+A],B=[a[0]+S,a[1]+Y],g=[n[0]+S,n[1]+Y],F=d(t,U[0],s,U[1],r),N=d(t,G[0],s,G[1],r),x=d(t,B[0],s,B[1],r),O=d(t,g[0],s,g[1],r);i*o-M*f>=0?(m(t,F,N,x),m(t,N,O,x)):(m(t,F,x,N),m(t,N,x,O));var P=d(t,B[0],p,B[1],r,void 0,void 0,[o,0,f]),D=d(t,B[0],s,B[1],r,void 0,void 0,[o,0,f]),V=d(t,g[0],p,g[1],r,void 0,void 0,[o,0,f]),W=d(t,g[0],s,g[1],r,void 0,void 0,[o,0,f]);i*o-M*f>=0?(m(t,P,D,V),m(t,V,D,W)):(m(t,P,V,D),m(t,V,W,D));var n0=d(t,U[0],p,U[1],r,void 0,void 0,[-M,0,-i]),Q=d(t,U[0],s,U[1],r,void 0,void 0,[-M,0,-i]),_=d(t,B[0],p,B[1],r,void 0,void 0,[-M,0,-i]),j=d(t,B[0],s,B[1],r,void 0,void 0,[-M,0,-i]),C=d(t,G[0],p,G[1],r,void 0,void 0,[M,0,i]),Z=d(t,G[0],s,G[1],r,void 0,void 0,[M,0,i]),X=d(t,g[0],p,g[1],r,void 0,void 0,[M,0,i]),t0=d(t,g[0],s,g[1],r,void 0,void 0,[M,0,i]);i*o-M*f>=0?(m(t,n0,Q,_),m(t,_,Q,j),m(t,C,X,Z),m(t,X,t0,Z)):(m(t,n0,_,Q),m(t,_,j,Q),m(t,C,Z,X),m(t,X,Z,t0))}function K(t,a,n,o){if(n!==D0&&n!==e0)for(var f=1;f<n.p.length;f+=3)n.p[f]*=.24;if(!(!n||!n.ix.length||!a)){var e=new T.BufferGeometry;e.setAttribute("position",new T.Float32BufferAttribute(n.p,3)),e.setAttribute("normal",new T.Float32BufferAttribute(n.n,3)),e.setAttribute("uv",new T.Float32BufferAttribute(n.uv,2)),e.setAttribute("color",new T.Float32BufferAttribute(n.c,3)),e.setAttribute("ao",new T.Float32BufferAttribute(new Float32Array(n.p.length/3).fill(.9),1)),e.setIndex(n.ix),a.userData&&a.userData.roadworkAutoNormals&&e.computeVertexNormals(),e.computeBoundingSphere();var r=new T.Mesh(e,a);r.name="city:roadworks:"+t,r.receiveShadow=o!==!1,r.castShadow=!1,r.matrixAutoUpdate=!1,r.updateMatrix(),a===q&&typeof w.groundGate=="function"&&(r.onBeforeRender=w.groundGate),k.add(r)}}function it(){for(var t=64,a=new Uint8Array(t*t*4),n=0;n<t;n++)for(var o=0;o<t;o++){var f=(n*t+o)*4,e=H0(o,n);a[f]=a[f+1]=a[f+2]=Math.round(92+e*100),a[f+3]=255}var r=new T.DataTexture(a,t,t,T.RGBAFormat);r.wrapS=r.wrapT=T.RepeatWrapping,r.repeat.set(4,4),r.needsUpdate=!0;var u=new T.MeshStandardMaterial({vertexColors:!0,roughness:.94,metalness:0,bumpMap:r,bumpScale:.025});return u.name="city:roadworks:procedural-grit",u.userData.roadworkAutoNormals=!0,u}var C0=J("patches"),G0=J("tracks"),I0=J("cracks"),D0=J("kerbs"),d0=J("grit"),e0=J("scatter"),M0=w.city.roads||[];M0.forEach(function(t,a){for(var n=t.x2-t.x1,o=t.z2-t.z1,f=Math.hypot(n,o),e=n/f,r=o/f,u=-r,v=e,h=7+a%4*3;h<f-5;h+=c(21,38)){var M=t.x1+e*h,i=t.z1+r*h;if(l()<.47){for(var p=c(.45,1.45),s=c(.5,1.8),R=c(-.35,.35),A=Math.cos(R),S=Math.sin(R),Y=[],U=0;U<9;U++){var G=U/9*L*2,B=.76+l()*.32,g=Math.cos(G)*p*B,F=Math.sin(G)*s*B;Y.push([M+e*(g*A-F*S)+u*(g*S+F*A),i+r*(g*A-F*S)+v*(g*S+F*A)])}if(S0(C0,Y,.018,y(.82,.8,.75),y(.72,.7,.65),y(.64,.62,.57)),l()<.48)for(var N=M+e*c(-.35,.35),x=i+r*c(-.35,.35),O=0;O<2+Math.floor(l()*3);O++){var P=N+c(-.7,.7),D=x+c(-.7,.7);a0(I0,N,x,P,D,.018,.021,H("#373735",.8)),N=P,x=D}}t.width>=6&&l()<.34&&[-.62,.62].forEach(function(q0){var f0=[M+u*q0,i+v*q0],p0=[f0[0]+e*c(2.4,4.8),f0[1]+r*c(2.4,4.8)];a0(G0,f0[0],f0[1],p0[0],p0[1],.27,.016,H("#e0ddd4",1.18)),a0(G0,f0[0],f0[1],p0[0],p0[1],c(.075,.12),.018,H("#d8d5cc",1.16))})}for(var V=2+a%5;V<f-2;V+=c(3.4,6.8)){for(var W=l()<.5?-1:1,P=t.x1+e*V+u*(t.width*.5-c(.08,.3))*W,D=t.z1+r*V+v*(t.width*.5-c(.08,.3))*W,n0=c(.3,1.5),Q=c(.04,.18),_=[],j=0;j<9;j++){var C=j/9*L*2,Z=.72+l()*.5;_.push([P+e*Math.cos(C)*n0*Z+u*Math.sin(C)*Q*Z,D+r*Math.cos(C)*n0*Z+v*Math.sin(C)*Q*Z])}if(S0(d0,_,.023,y(.8,.78,.73),y(.68,.66,.61),y(.57,.55,.5)),l()<.64)for(var X=P+e*c(-.4,.4),t0=D+r*c(-.4,.4),u0=0;u0<1+(l()<.5?1:0);u0++){var $=X+e*c(-.8,.8)+u*c(-.24,.24),_0=t0+r*c(-.8,.8)+v*c(-.24,.24);a0(d0,X,t0,$,_0,c(.012,.024),.025,y(.39,.37,.33)),X=$,t0=_0}}for(var s0=4+a%3*2;s0<f-3;s0+=c(5.5,10.5))if(!(l()>.72)){for(var $0=c(-.29,.29)*t.width,N=t.x1+e*s0+u*$0,x=t.z1+r*s0+v*$0,vt=c(.28,.82),ht=c(.25,.72),k0=c(0,L),g0=Math.cos(k0),m0=Math.sin(k0),z0=[],X0=0;X0<10;X0++){var j0=X0/10*L*2,L0=.75+l()*.45,g=Math.cos(j0)*vt*L0,F=Math.sin(j0)*ht*L0;z0.push([N+e*(g*g0-F*m0)+u*(g*m0+F*g0),x+r*(g*g0-F*m0)+v*(g*m0+F*g0)])}S0(d0,z0,.024,y(.83,.81,.76),y(.76,.74,.69),y(.7,.68,.63))}}),(I||[]).forEach(function(t){if(!(!t||!t.F||t.w<1)){for(var a=t.F(0,0),n=t.F(t.w,0),o=(a[0]+n[0])/2,f=(a[1]+n[1])/2,e=!1,r=0;r<M0.length;r++){var u=M0[r],v=u.x2-u.x1,h=u.z2-u.z1,M=v*v+h*h,i=A0(((o-u.x1)*v+(f-u.z1)*h)/M,0,1);if(Math.hypot(o-u.x1-v*i,f-u.z1-h*i)<=u.width/2+2.4){e=!0;break}}if(e){for(var p=(n[0]-a[0])/t.w,s=(n[1]-a[1])/t.w,R=.06;R<t.w-.05;R+=1.08){if(l()<.035){R+=.22;continue}var A=Math.min(1.08,t.w-R),S=[a[0]+p*R,a[1]+s*R],Y=[S[0]+p*A,S[1]+s*A];ft(D0,S,Y,t.nx,t.nz,.31,H("#d0cbbf",1.08))}for(var U=Math.max(1,Math.round(t.w/2.7)),G=0;G<U;G++)if(!(l()<.3)){var B=c(.2,Math.max(.25,t.w-.2)),g=t.F(B,c(.42,1.35)),F=l();if(F<.46){var N=c(0,L*2),x=c(.085,.19),O=x*c(.28,.52),P=Math.cos(N),D=Math.sin(N),V=[[-x/2,0],[-x*.2,-O*.4],[0,-O/2],[x*.23,-O*.34],[x/2,0],[x*.2,O*.42],[-x*.12,O/2]],W=V.map(function($){return[g[0]+$[0]*P-$[1]*D,g[1]+$[0]*D+$[1]*P]});W0(e0,W,.031,Z0([y(.24,.16,.07),y(.38,.27,.08),y(.2,.19,.08),y(.34,.12,.045)])),a0(e0,W[0][0],W[0][1],W[4][0],W[4][1],.006,.032,y(.48,.38,.19))}else{for(var n0=c(.025,.07),Q=[],_=5+Math.floor(l()*3),j=Z0([y(.39,.37,.32),y(.48,.43,.35),y(.3,.28,.25),y(.52,.48,.39)]),C=0;C<_;C++){var D=C/_*L*2,Z=n0*(.72+l()*.42);Q.push([g[0]+Math.cos(D)*Z,g[1]+Math.sin(D)*Z])}for(var X=Q.map(function($){return d(e0,$[0],.025,$[1],j)}),t0=d(e0,g[0]+c(-.014,.014),.025+c(.018,.05),g[1]+c(-.014,.014),j),u0=0;u0<X.length;u0++)m(e0,t0,X[u0],X[(u0+1)%X.length])}}}}});var J0=J("gate"),ot=[[4.3,-153.8],[6.1,-154],[8.6,-153.6],[10.5,-153.9],[11.7,-152.4],[11.3,-150.1],[11.6,-147.8],[11.2,-145.5],[11.5,-143.9],[9.8,-143.6],[7.7,-143.9],[5.6,-143.6],[4.1,-144.4],[4.5,-146.6],[4,-149.1],[4.6,-151.2]];ut(J0,ot,.027,H("#d4d0c6",.98),H("#d2d0c9",1.04));for(var K0=J("paint"),T0=0;T0<5;T0++){var Q0=4.7+T0*1.35;nt(K0,Q0,-144.42+c(-.025,.025),Q0+.58,-144.3+c(-.025,.025),.041,H("#dbd6c8",.82))}var U0=J("drains"),N0=J("covers");return M0.forEach(function(t,a){if(!(t.width<4.5||a%3!==1))for(var n=t.x2-t.x1,o=t.z2-t.z1,f=Math.hypot(n,o),e=n/f,r=o/f,u=-r,v=e,h=16;h<f-10;h+=46+a%4*7){var M=h%2?1:-1,i=t.x1+e*h+u*(t.width*.5-.22)*M,p=t.z1+r*h+v*(t.width*.5-.22)*M,s=.62,R=.24;V0(U0,i-e*s/2,p-r*s/2,i+e*s/2,p+r*s/2,R,.032,H("#575853",1.1));for(var A=-2;A<=2;A++)a0(U0,i+e*A*.09-u*.105,p+r*A*.09-v*.105,i+e*A*.09+u*.105,p+r*A*.09+v*.105,.024,.038,H("#8a8983",.72));if(h%3===1){for(var S=t.x1+e*(h+5)+u*(t.width*.5-.62)*M,Y=t.z1+r*(h+5)+v*(t.width*.5-.62)*M,U=[],G=0;G<12;G++){var B=G/12*L*2;U.push([S+Math.cos(B)*.28,Y+Math.sin(B)*.28])}W0(N0,U,.035,H("#535450",.95));for(var g=0;g<8;g++){var F=g/8*L*2;a0(N0,S+Math.cos(F)*.08,Y+Math.sin(F)*.08,S+Math.cos(F)*.22,Y+Math.sin(F)*.22,.012,.04,H("#aaa79d",.58))}}}}),K("kerbs",y0,D0),K("gate-asphalt",q,J0),K("repairs",q,C0),K("tyre-wear",q,G0),K("cracks",q,I0),K("worn-markings",tt,K0),K("drain-slots",Y0,U0),K("access-covers",Y0,N0),K("grit",q,d0),K("scattered-debris",it(),e0),E.add(k),w.city.roadworks=k,k}})();

;
(function(){"use strict";var M=window.THREE;if(!M)return;var x0=Math.PI;function n0(n,t,a){var o=Math.sin(n*127.1+t*311.7+a*74.7)*43758.5453;return o-Math.floor(o)}function e0(n,t){return new M.Color(n).multiplyScalar(t??1)}function E0(){return{p:[],n:[],c:[],ix:[]}}function g0(n,t,a,o){return n.p.push(t[0],t[1],t[2]),n.n.push(a[0],a[1],a[2]),n.c.push(o.r,o.g,o.b),n.p.length/3-1}function m0(n,t,a,o){n.ix.push(t,a,o)}var j0=new M.Vector3,C0=new M.Vector3,N0=new M.Vector3,T0=new M.Vector3,F0={};function U0(n){if(F0[n])return F0[n];for(var t=new Float64Array((n+1)*2),a=0;a<=n;a++){var o=a/n*x0*2;t[a*2]=Math.cos(o),t[a*2+1]=Math.sin(o)}return F0[n]=t,t}function D(n,t,a,o,h,i){var u=j0.set(a[0]-t[0],a[1]-t[1],a[2]-t[2]);if(!(u.lengthSq()<1e-6)){u.normalize();for(var E=Math.abs(u.y)<.9,A=C0.set(E?0:1,E?1:0,0),R=N0.crossVectors(u,A).normalize(),S=T0.crossVectors(u,R).normalize(),H=n.p.length/3,F=U0(h),X=i.r,a0=i.g,h0=i.b,$=0;$<2;$++)for(var U=$?a:t,o0=0;o0<=h;o0++){var c0=F[o0*2],i0=F[o0*2+1],L=R.x*c0+S.x*i0,r=R.y*c0+S.y*i0,_=R.z*c0+S.z*i0;n.p.push(U[0]+L*o,U[1]+r*o,U[2]+_*o),n.n.push(L,r,_),n.c.push(X,a0,h0)}for(var f=0;f<h;f++){var s=H+f,g=H+f+1,e=H+h+1+f,v=e+1;m0(n,s,g,v),m0(n,s,v,e)}}}function A0(n,t,a,o,h){for(var i=0;i<t.length-1;i++)D(n,t[i],t[i+1],a,o,h)}function w(n,t,a,o){var h=n.F(t,a);return[h[0],o,h[1]]}function b(n,t,a,o,h,i,u,E,A){var R=[[a,o,h],[i,o,h],[i,u,h],[a,u,h],[a,o,E],[i,o,E],[i,u,E],[a,u,E]],S=R.map(function(F){return w(t,F[0],F[1],F[2])}),H=[[0,3,2,1,[0,-1,0]],[4,5,6,7,[0,1,0]],[0,1,5,4,[t.nx,0,t.nz]],[3,7,6,2,[-t.nx,0,-t.nz]],[0,3,7,4,[-t.tx,0,-t.tz]],[1,5,6,2,[t.tx,0,t.tz]]];H.forEach(function(F){var X=F[4],a0=g0(n,S[F[0]],X,A),h0=g0(n,S[F[1]],X,A),$=g0(n,S[F[2]],X,A),U=g0(n,S[F[3]],X,A);m0(n,a0,h0,$),m0(n,a0,$,U)})}function S0(n,t,a,o,h){if(!t.ix.length)return null;var i=new M.BufferGeometry;i.setAttribute("position",new M.Float32BufferAttribute(t.p,3)),i.setAttribute("normal",new M.Float32BufferAttribute(t.n,3)),i.setAttribute("color",new M.Float32BufferAttribute(t.c,3)),i.setAttribute("ao",new M.BufferAttribute(new Float32Array(t.p.length/3).fill(.83),1)),i.setIndex(t.ix),i.computeBoundingSphere();var u=new M.Mesh(i,o);return u.name=a,u.castShadow=!!h,u.receiveShadow=!0,n.add(u),u}function R0(n,t,a,o,h,i){return i=i||0,!(n.openings||[]).some(function(u){return a>u.u0-i&&t<u.u1+i&&h>u.y0-i&&o<u.y1+i})}function H0(n,t,a,o){for(var h=[],i=Math.max(.42,Math.min(1.05,n.w/5)),u=t/2+.18;u<n.w-t/2-.16;u+=i){var E=o;R0(n,u-t/2,u+t/2,E-a/2,E+a/2,.13)&&h.push({u,y:E})}return h}window.dressUtilities=function(n,t,a){if(!n||!t||!t.city||!Array.isArray(a)||n.getObjectByName("city:utilities"))return null;var o=new M.Group;o.name="city:utilities";var h={metal:new M.MeshStandardMaterial({vertexColors:!0,roughness:.79,metalness:.36}),cable:new M.MeshStandardMaterial({vertexColors:!0,roughness:.94,metalness:.04}),plaster:new M.MeshStandardMaterial({vertexColors:!0,roughness:.88,metalness:.08})},i={},u=E0(),E=E0(),A=e0("#494843"),R=e0("#77736a"),S=e0("#b3aa95"),H=e0("#69503c"),F=e0("#282925");a.forEach(function(r,_){if(!(!r||typeof r.F!="function"||!r.w||!r.H)){var f=r.F(r.w*.5,0),s=n0(Math.round(f[0]*2),Math.round(f[1]*2),t.city.seed||31),g=Math.floor(f[0]/36)+","+Math.floor(f[1]/36),e=i[g]||(i[g]=E0()),v=s<.5?.2:r.w-.2;if(r.w>1.3&&R0(r,v-.07,v+.07,.18,r.H-.25,.06)){var p=w(r,v,.105,.1),m=w(r,v,.105,r.H-.18);D(e,p,m,.045,6,s>.78?H:R);for(var y=.65;y<r.H-.4;y+=2.8+s*.5)b(e,r,v-.09,.07,y,v+.09,.18,y+.055,A)}var d=.42+s*.16,I=.5+s*.12,j=r.gH+.32;if(j+I<r.H-.2){var u0=H0(r,d+.1,I+.12,j+I/2);if(u0.length){var G=u0[Math.floor(n0(f[0],f[1],12)*u0.length)];b(e,r,G.u-d/2,.075,j,G.u+d/2,.2,j+I,s>.58?R:S),b(e,r,G.u-d*.35,.203,j+.11,G.u+d*.35,.215,j+.15,A),D(e,w(r,G.u,.22,j+I*.72),w(r,G.u+.24,.22,j+I*.72),.018,5,H)}}if(r.floors>=2&&s>.2){var l0=r.gH+3+(s>.66?3:0),J=.82,x=.56,B=H0(r,J+.24,x+.22,l0);if(B.length){var w0=B[Math.floor(n0(f[0],f[1],26)*B.length)],C=w0.u,N=w0.y;b(e,r,C-J/2,.08,N-x/2,C+J/2,.48,N+x/2,R),b(e,r,C-J/2+.055,.485,N-x/2+.055,C+J/2-.055,.5,N+x/2-.055,A);for(var k=.19,G0=C,p0=N,c=[],O=0;O<=16;O++){var T=O/16*x0*2;c.push(w(r,G0+Math.cos(T)*k,.525,p0+Math.sin(T)*k))}A0(e,c,.014,5,S);for(var V=0;V<3;V++){var r0=V*x0*2/3+.24,s0=r0+.67,B0=[w(r,C,.535,N),w(r,C+Math.cos(r0)*k*.82,.535,N+Math.sin(r0)*k*.82),w(r,C+Math.cos(s0)*k,.535,N+Math.sin(s0)*k)];A0(e,B0,.025,5,S)}D(e,w(r,C-.19,.02,N-x*.72),w(r,C-.19,.02,N-x/2),.018,5,H)}}if([r.gH+2.82,r.gH+5.82,r.H-.42].forEach(function(z,M0){if(!(z<=r.gH+.45||z>=r.H-.12)){var v0=[],Z=0;(r.openings||[]).filter(function(l){return z>l.y0-.05&&z<l.y1+.05}).sort(function(l,t0){return l.u0-t0.u0}).forEach(function(l){l.u0-Z>.72&&v0.push([Z+.18,l.u0-.18]),Z=Math.max(Z,l.u1)}),r.w-Z>.72&&v0.push([Z+.18,r.w-.18]),v0.forEach(function(l){if(!(l[1]-l[0]<.52)){var t0=w(r,l[0],.115,z),V0=w(r,l[1],.115,z);D(e,t0,V0,M0===2?.028:.022,6,M0===2?A:R),[l[0]+.35,l[1]-.35].forEach(function(z0){z0>l[0]&&z0<l[1]&&b(e,r,z0-.035,.07,z-.07,z0+.035,.17,z+.07,H)})}})}}),s>.73&&r.floors>=3){var f0=r.gH+2.48,P=.72,q=.38,K=H0(r,P+.12,q+.12,f0+q/2);if(K.length){var W=K[Math.floor(n0(f[0],f[1],52)*K.length)];b(e,r,W.u-P/2,.07,f0,W.u+P/2,.13,f0+q,H);for(var Y=0;Y<5;Y++){var Q=f0+.055+Y*.065;D(e,w(r,W.u-P*.41,.145,Q),w(r,W.u+P*.41,.145,Q),.012,4,S)}}}}});var X=n.getObjectByName("city:gardens"),a0=X&&X.userData.treeRoots||[],h0=t.props||[],$=t.city.landmarks||[],U=t.city.gate;function o0(r,_){return a.some(function(f){if(!f||typeof f.F!="function")return!1;var s=f.F(0,0),g=r-s[0],e=_-s[1],v=g*f.tx+e*f.tz,p=g*f.nx+e*f.nz;return v<-.15||v>f.w+.15||Math.abs(p)>1.55?!1:(f.openings||[]).some(function(m){return(m.kind==="door"||m.kind==="bdoor")&&m.y0<.4&&m.y1>1.8&&v>m.u0-.75&&v<m.u1+.75})})}function c0(r,_,f,s,g){return i0.some(function(e){if(e===f)return!1;var v=e.x2-e.x1,p=e.z2-e.z1,m=Math.hypot(v,p)||1,y=Math.abs(v/m*s+p/m*g);if(y>.82)return!1;var d=Math.max(0,Math.min(1,((r-e.x1)*v+(_-e.z1)*p)/(v*v+p*p||1))),I=Math.hypot(r-e.x1-v*d,_-e.z1-p*d);return I<(e.width||8)*.5+1.3})}var i0=t.city.roads||[];i0.forEach(function(r,_){var f=r.x2-r.x1,s=r.z2-r.z1,g=Math.hypot(f,s);if(!(g<42))for(var e=f/g,v=s/g,p=-v,m=e,y=Math.max(.65,(r.width||8)*.5-.47),d=52+_%4*5,I=Math.floor(g/d),j=0;j<2;j++){for(var u0=j?-1:1,G=[],l0=0;l0<=I;l0++){var J=Math.min(g-4,4+l0*(g-8)/Math.max(1,I)),x=r.x1+e*J+p*y*u0,B=r.z1+v*J+m*y*u0,w0=U&&x>U.x0-2&&x<U.x1+2&&B>U.z0-1&&B<U.z1+3,C=$.some(function(c){return c&&isFinite(c.x)&&isFinite(c.z)&&Math.hypot(x-c.x,B-c.z)<11}),N=a0.some(function(c){return Math.hypot(x-c[0],B-c[1])<3.8}),k=h0.some(function(c){return c&&isFinite(c.x)&&isFinite(c.z)&&Math.hypot(x-c.x,B-c.z)<2.6});if(!(w0||C||N||k||o0(x,B)||c0(x,B,r,e,v))){var G0=8.6+n0(x,B,6)*1.1;G.push({x,z:B,top:G0,along:J})}}if(!(G.length<2)){var p0=G.filter(function(c,O){return O>0&&c.along-G[O-1].along<=76||O+1<G.length&&G[O+1].along-c.along<=76});p0.forEach(function(c,O){var T=c.x,V=c.z,r0=c.top,s0=c.along,B0=[T,.08,V],f0=[T+e*.08,r0,V+v*.08];D(u,B0,f0,.105+n0(T,V,9)*.025,7,e0("#6c6559",.96));for(var P=0;P<3;P++){var q=r0-.52-P*.22,K=.52-P*.08;D(u,[T-e*K,q,V-v*K],[T+e*K,q,V+v*K],.038,5,P===0?R:H);for(var W=-1;W<=1;W++){var Y=W*K*.68;D(u,[T+e*Y,q-.04,V+v*Y],[T+e*Y,q+.04,V+v*Y],.025,5,A)}}D(u,[T-p*.16,.28,V-m*.16],[T+p*.16,.28,V+m*.16],.032,5,H);var Q=O>0?p0[O-1]:null;if(Q&&s0-Q.along<=76)for(var z=0;z<3;z++){for(var M0=(z-1)*.22,v0=[],Z=s0-Q.along,l=0;l<=9;l++){var t0=l/9,V0=Math.sin(t0*x0)*(.72+.16*(_%3));v0.push([Q.x+e*Z*t0+p*M0,Math.min(Q.top,r0)-.58-z*.23-V0,Q.z+v*Z*t0+m*M0])}A0(E,v0,z===0?.032:.023,5,z===0?F:A)}})}}}),S0(o,u,"city:utilities:poles",h.metal,!0),S0(o,E,"city:utilities:overhead-wires",h.cable,!1);var L=new M.Group;return L.name="city:utilities:facade-hardware",Object.keys(i).forEach(function(r){S0(L,i[r],"hardware:"+r,h.plaster,!0)}),o.add(L),t.city.detailTiles=(t.city.detailTiles||[]).concat(L.children),n.add(o),o}})();

;
(function(){"use strict";var m=window.THREE;function J(){var h=document.createElement("canvas");h.width=2048,h.height=1024;var t=h.getContext("2d"),T=4889,a="#ffe4a2",x="#ac321f",M="#152e38";if(!t)return null;function L(){return T=Math.imul(T,1664525)+1013904223>>>0,T/4294967296}function n(s,l,u,B,e,f){t.fillStyle=e,t.beginPath(),t.ellipse(s,l,u,B,f||0,0,Math.PI*2),t.fill()}function d(s,l,u){t.strokeStyle=l,t.lineWidth=u,t.stroke(new Path2D(s))}function g(s,l){t.fillStyle=l,t.fill(new Path2D(s))}var A=[["\u0938\u0935\u0947\u0930\u093E \u091A\u093E\u092F","SAVERA TEA",x,"#e49323"],["\u092E\u094B\u0930 \u091B\u093E\u092A","MOR TEXTILES","#1b5959","#db742c"],["\u0917\u0941\u0932\u093E\u092C \u091C\u0932","GULAB JAL","#823240","#426446"],["\u0909\u0921\u093C\u093E\u0928 \u0938\u093E\u0907\u0915\u093F\u0932","UDAAN CYCLES","#224773",x]];A.forEach(function(s,l){if(t.save(),t.translate(l%2*1024,Math.floor(l/2)*512),t.fillStyle=s[2],t.fillRect(12,22,1e3,468),t.strokeStyle=a,t.lineWidth=8,t.strokeRect(27,37,970,438),t.fillStyle=a,t.fillRect(358,323,632,128),t.textAlign="center",t.font="900 155px sans-serif",t.fillStyle=M,t.fillText(s[0],674,264,595),t.fillStyle=a,t.fillText(s[0],667,255,595),t.fillStyle=s[2],t.font="bold 76px Georgia, serif",t.fillText(s[1],679,416,588),t.translate(214,255),n(0,0,174,174,a),n(0,0,161,161,s[3]),l)if(l===1){for(var B=-6;B<=6;B++)t.save(),t.rotate(B*.23),n(0,-85,25,71,"#254f35"),n(0,-122,18,27,"#dca535"),n(0,-123,13,18,"#186677"),n(0,-124,8,10,M),t.restore();g("M-95 80 Q20 30 20 -28 C20 -87 85 -80 91 -48 L118 -32 L80 -32 Q50 -6 62 76 Q40 140 -95 80Z",M),n(-7,63,61,29,"#308484",-.46),n(68,-53,7,7,a),d("M50 -66 L34 -96 M61 -69 L61 -102",a,5)}else if(l===2){n(-74,74,75,39,"#152e38",.76),n(70,65,76,34,"#c7b645",-.78);for(var e=0;e<19;e++){var f=2.4*e,c=94-4.7*e;n(c*Math.cos(f),c*Math.sin(f)-22,54-e*1.9,39-e*1.32,e%3===0?"#f79885":e%3===1?"#c13849":"#852033",f+1.57)}}else[-78,78].forEach(function(o){n(o,44,71,71,M),n(o,44,59,59,a),n(o,44,52,52,s[3]);for(var i=0;i<18;i++)t.save(),t.translate(o,44),t.rotate(i*.35),t.fillStyle=a,t.fillRect(-1,0,2,54),t.restore()}),d("M-78 44 L-24 -32 L0 44 L-78 44 M0 44 L46 -32 L-24 -32 L-32 -54 M78 44 L37 -69 L61 -78 M-52 -55 L-20 -55",M,15),d("M-78 44 L-24 -32 L0 44 L-78 44 M0 44 L46 -32 L-24 -32 M78 44 L37 -69",a,6),d("M-112 -25 L-55 -25 M-89 -87 L7 -87 M-69 -107 L-11 -107",a,6);else{for(var u=-5;u<=5;u++)t.save(),t.rotate(u*.26),g("M-8 -141 L0 -65 L8 -141Z",a),t.restore();n(0,-16,79,80,"#ed5621"),n(0,91,120,19,M),n(0,85,115,16,a),d("M50 -8 C160 -60 140 58 54 47",M,32),d("M52 -8 C159 -60 141 58 54 47",a,17),g("M-107 -31 Q-104 88 -18 86 Q68 85 75 -31Z",a),n(-16,-30,92,22,M),n(-16,-25,84,14,"#743328"),d("M-46 -56 Q-73 -74 -45 -118 M1 -53 Q39 -75 16 -123",a,10)}t.restore()}),t.globalCompositeOperation="destination-out";for(var E=0;E<24500;E++){var p=L()*2048,z=L()*1024,r=.4+Math.pow(L(),5)*7;t.globalAlpha=.14+.86*L(),t.fillRect(p,z,r*(1+L()*2),r*.7),E%8===0&&(t.globalAlpha=.14,t.fillRect(p,z,r*.5,12+L()*110))}var y=new m.CanvasTexture(h);return y.colorSpace=m.SRGBColorSpace,y.anisotropy=4,y}function X(h,t,T){var a=[],x=[],M=[],L=[],n=h.city.gate;if(t.forEach(function(p,z){p.D<4.8||p.H<5.8||[-1,1].forEach(function(r){var y=p.F(r<0?0:p.w,-p.D/2),s=r*p.tx,l=r*p.tz;if(T(y[0],y[1],s,l)){var u=Math.abs(y[0]-n.x)<7&&y[1]>-170;if(!(!u&&((z*73+h.city.seed)%11>4||L.some(function(i){return Math.hypot(y[0]-i[0],y[1]-i[1])<35})))){var B=u?s>0?0:1:(z+p.d+(r+1))%4,e=Math.min(5.85,p.D*.8),f=e*.5,c=Math.min(p.H-f-.36,2.54+.32*(z%4)),o=a.length/3;[[0,0],[1,0],[1,1],[0,1]].forEach(function(i){var b=i[0],S=i[1],P=(b-.5)*e;a.push(y[0]+l*P+s*.009,c+f*S,y[1]-s*P+l*.009),x.push((B%2+b)*.5,(1-Math.floor(B/2)+S)*.5)}),M.push(o,o+1,o+2,o,o+2,o+3),L.push(y)}}})}),!!M.length){var d=J();if(d){var g=new m.BufferGeometry;g.setAttribute("position",new m.Float32BufferAttribute(a,3)),g.setAttribute("uv",new m.Float32BufferAttribute(x,2)),g.setIndex(M),g.computeVertexNormals(),g.computeBoundingSphere();var A=new m.MeshStandardMaterial({map:d,roughness:.97,transparent:!0,opacity:.71,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),E=new m.Mesh(g,A);E.name="city:wall-paint",E.receiveShadow=!0,h.city.group.add(E)}}}window.dressPosters=function(h,t){if(!h.city||h.city.posters)return;var T=h.city.posters=[],a=h.city.bounds,x=h.city,M=[],L=[],n=[],d=[],g=null,A=x.gate,E=0,p=0;(x.landmarks||[]).forEach(function(e){e&&e.name==="Natraj Talkies"&&(g=e)});var z=h.city.seed^500109;function r(){return z=Math.imul(z,1664525)+1013904223>>>0,z/4294967296}function y(e,f,c,o){var i=e+c*.44,b=f+o*.44;return i<a.x1||i>a.x2||b<a.z1||b>a.z2?!1:!h.blocks.some(function(S){return i>=S.x1&&i<=S.x2&&b>=S.z1&&b<=S.z2})}function s(e,f,c,o,i,b,S,P){for(var F=M.length/3,D=b*4/3,G=(r()-.5)*.08,N=.56+r()*.39,k=r()<.35?.047:.005,I=S%4,U=1-(S>>2),v=0;v<=3;v++)for(var w=0;w<=4;w++){var C=w/4,R=v/3;w===0&&(C+=.018*r()),w===4&&(C-=.022*r()),v===0&&(R+=.01+Math.pow(r(),5)*.103),v===3&&(R-=r()*.024);var Q=(C-.5)*b,V=(R-.5)*D,W=Q-G*V,Z=.017+P*.009+r()*.0015;v===0&&(Z+=k*C*C),M.push(e+o*W+c*Z,i+V+G*Q,f-c*W+o*Z),L.push((I+.017+.966*C)*.25,(U+.014+.972*R)*.5);var H=N*(.8+R*.2)*(.95+r()*.07);if(n.push(H,H*.97,H*.91),w&&v){var O=F+v*5+w;d.push(O-6,O-5,O,O-6,O,O-1)}}}function l(e,f,c,o,i){if(!(o<2.1||!y(e[0],e[1],f,c))){var b=!!(g&&Math.hypot(e[0]-g.x,e[1]-g.z)<28),S=A?Number.isFinite(A.z)?A.z:(A.z0+A.z1)*.5:0,P=!!(A&&Math.hypot(e[0]-A.x,e[1]-S)<22),F=b?"natraj":P?"repair":i||r()<.22?"film":"trade";if(!(r()>(F==="natraj"||F==="repair"?1:i?.84:.48))){var D=Math.min(1+Math.floor(r()*(i?5:3)),Math.floor((o-.45)/.84)),G=Math.min((o-.56)/D,(i?.95:.65)+r()*.35),N=(o-D*G-.5)*(r()-.5),k=1.25+r()*.58,I=e[0]+c*N,U=e[1]-f*N,v,w;F==="natraj"?(v=[0,1,2,3],w=E<2?0:E%4,E++):F==="repair"?(v=[5,1,4,7],w=p<2?0:p%4,p++):F==="film"?(v=[0,1,2,3],w=Math.floor(r()*v.length)):(v=[4,5,6,7],w=Math.floor(r()*v.length));var C=v[w];T.push({x:I,y:k,z:U,nx:f,nz:c,tile:C,family:F,count:D});for(var R=0;R<D;R++){var Q=(R-(D-1)*.5)*G*.982;C=v[(w+R)%v.length],s(I+c*Q,U-f*Q,f,c,k+.13*(r()-.5),G,C,R)}}}}t.forEach(function(e){e.kind==="wall"&&l(e.F(e.w/2,0),e.nx,e.nz,e.w,e.d===5),l(e.F(0,-e.D/2),-e.tx,-e.tz,e.D,e.d===5),l(e.F(e.w,-e.D/2),e.tx,e.tz,e.D,e.d===5)});try{X(h,t,y)}catch(e){console.warn("city.js: painted walls unavailable",e)}if(d.length){var u=new m.BufferGeometry;u.setAttribute("position",new m.Float32BufferAttribute(M,3)),u.setAttribute("uv",new m.Float32BufferAttribute(L,2)),u.setAttribute("color",new m.Float32BufferAttribute(n,3)),u.setIndex(d),u.computeVertexNormals(),u.computeBoundingSphere();var B=window.offlineAssets?"textures/billposters.jpg":window.GALI_ART?.["market-posters.webp"]||"market-posters.webp";new m.TextureLoader().load(B,function(e){e.colorSpace=m.SRGBColorSpace,e.anisotropy=8,e.name="city:prints";var f=new m.MeshStandardMaterial({map:e,vertexColors:!0,roughness:.87,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),c=new m.Mesh(u,f);c.name="city:posters",c.receiveShadow=!0,h.city.group.add(c),!window.offlineAssets&&e.image&&(x.posterSheet=e.image,x.onPosterSheet?.(e.image),x.onPosterSheet=null)},void 0,function(){u.dispose(),console.warn("city.js: poster sheet unavailable")})}}})();

;
(function(){"use strict";var t=window.THREE;if(!t)return;var E=Math.PI,f0=[[],[]],B=null;function k(y,i,e){var p=i.clone();e&&p.applyMatrix4(e),y.push(p)}function q(y){var i=t.mergeGeometries(y,!1);return y.forEach(function(e){e.dispose()}),i&&(i.computeBoundingBox(),i.computeBoundingSphere()),i}function A(y,i,e,p,f,u,M,d,l){return new t.Matrix4().compose(new t.Vector3(y,i,e),new t.Quaternion().setFromEuler(new t.Euler(p||0,f||0,u||0)),new t.Vector3(M??1,d??1,l??1))}function _(y,i,e,p,f,u,M,d,l,c,m){k(y[d],new t.BoxGeometry(f,u,M),A(i,e,p,l,c,m))}function o(y,i,e,p,f,u){var M=new t.Vector3(i[0],i[1],i[2]),d=new t.Vector3(e[0],e[1],e[2]),l=d.clone().sub(M),c=l.length();c<1e-4||(l.normalize(),k(y[f],new t.CylinderGeometry(p*.94,p,c,u||9,1),new t.Matrix4().compose(M.add(d).multiplyScalar(.5),new t.Quaternion().setFromUnitVectors(new t.Vector3(0,1,0),l),new t.Vector3(1,1,1))))}function z(y,i,e,p){for(var f=[],u=[],M=[],d=0;d<=e;d++)for(var l=0;l<=i;l++){var c=y(l/i,d/e);f.push(c[0],c[1],c[2]),u.push(l/i,d/e)}for(var m=0;m<e;m++)for(var v=0;v<i;v++){var T=m*(i+1)+v,S=T+1,g=T+i+2,b=T+i+1;p?M.push(T,g,S,T,b,g):M.push(T,S,g,T,g,b)}var D=new t.BufferGeometry;return D.setAttribute("position",new t.Float32BufferAttribute(f,3)),D.setAttribute("uv",new t.Float32BufferAttribute(u,2)),D.setIndex(M),D.computeVertexNormals(),D}function y0(y,i,e,p){for(var f=[0,0,i],u=[.5,.5],M=[],d=1;d<=p;d++)for(var l=y*d/p,c=0;c<e;c++){var m=c*E*2/e,v=l/y,T=l*Math.cos(m),S=l*Math.sin(m);f.push(T,S,i*(1-v*v)),u.push(.5+T/(2*y),.5+S/(2*y))}for(c=0;c<e;c++)M.push(0,1+(c+1)%e,1+c);for(d=1;d<p;d++){var g=1+(d-1)*e,b=g+e;for(c=0;c<e;c++){var D=(c+1)%e,W=g+c,V=g+D,O=b+c,Q=b+D;M.push(W,V,Q,W,Q,O)}}var Z=new t.BufferGeometry;return Z.setAttribute("position",new t.Float32BufferAttribute(f,3)),Z.setAttribute("uv",new t.Float32BufferAttribute(u,2)),Z.setIndex(M),Z.computeVertexNormals(),Z}function b0(y,i,e){var p=[],f=[0,0,1,0,1,1,0,1];i.forEach(function(M){p.push(M[0],M[1],M[2])});var u=new t.BufferGeometry;u.setAttribute("position",new t.Float32BufferAttribute(p,3)),u.setAttribute("uv",new t.Float32BufferAttribute(f,2)),u.setIndex([0,1,2,0,2,3]),u.computeVertexNormals(),k(y[e],u)}function u0(y){if(typeof document>"u")return null;var i=document.createElement("canvas"),e=i.getContext("2d");if(!e)return null;if(y==="canopy"){i.width=512,i.height=512;var p=e.createLinearGradient(0,0,512,512);p.addColorStop(0,"#f4c438"),p.addColorStop(.55,"#e8b32b"),p.addColorStop(1,"#b77c1e"),e.fillStyle=p,e.fillRect(0,0,512,512);for(var f=0;f<900;f++){var u=(f*173+31)%512,M=(f*251+71)%512;e.fillStyle=f%4?"rgba(85,58,23,.07)":"rgba(255,247,196,.14)",e.fillRect(u,M,2+f%6,1+f%3)}e.strokeStyle="rgba(105,70,26,.36)",e.lineWidth=2;for(var d=24;d<512;d+=64)e.beginPath(),e.moveTo(d,0),e.lineTo(d+6,512),e.stroke();e.strokeStyle="rgba(255,232,155,.64)",e.lineWidth=3;for(var l=16;l<512;l+=96)e.beginPath(),e.moveTo(0,l),e.lineTo(512,l+2),e.stroke();e.fillStyle="rgba(89,55,24,.18)";for(var c=0;c<16;c++)e.fillRect((c*97+13)%500,(c*137+29)%500,8+c%12,4+c%8)}else if(y==="paint"){i.width=i.height=256,e.fillStyle="#186945",e.fillRect(0,0,256,256);for(var m=0;m<1800;m++){var v=(m*73+11)%256,T=(m*151+37)%256;e.fillStyle=m%5?"rgba(5,22,14,.055)":"rgba(211,202,163,.075)",e.fillRect(v,T,1+m%4,1+m%2)}for(var S=0;S<26;S++)e.fillStyle="rgba(177,146,99,.24)",e.fillRect((S*83+19)%250,(S*127+5)%250,1+S%3,1+S%2);e.strokeStyle="rgba(218,201,157,.17)",e.lineWidth=1,[[18,46,46,42],[201,91,226,95],[63,191,82,187],[147,33,166,36],[224,211,239,207]].forEach(function(b){e.beginPath(),e.moveTo(b[0],b[1]),e.quadraticCurveTo((b[0]+b[2])/2,b[1]-2,b[2],b[3]),e.stroke()})}else i.width=512,i.height=256,e.fillStyle="#f3e7c7",e.fillRect(0,0,512,256),e.fillStyle="#176442",e.fillRect(8,8,496,240),e.strokeStyle="#d9b54f",e.lineWidth=8,e.strokeRect(18,18,476,220),e.textAlign="center",e.textBaseline="middle",e.fillStyle="#f7eaca",e.font="bold 48px Arial, sans-serif",e.fillText("DELHI  \u2022  AUTO",256,86),e.font="bold 64px Arial, sans-serif",e.fillText("DL 1R 2042",256,167),e.font="bold 22px sans-serif",e.fillText("\u0938\u0947\u0935\u093E \u2022 \u0906\u0930\u093E\u092E \u2022 \u092D\u0930\u094B\u0938\u093E",256,213);var g=new t.CanvasTexture(i);return g.colorSpace=t.SRGBColorSpace,g.anisotropy=8,g.wrapS=g.wrapT=t.RepeatWrapping,g.generateMipmaps=!0,g}function S0(){var y=u0("paint"),i=u0("canopy"),e=u0("plate");return{paint:[16777215,14084820,9880232].map(function(p,f){return new t.MeshStandardMaterial({name:"rickshaw:paint:"+f,map:y,color:p,roughness:.76,metalness:.08,side:t.DoubleSide})}),canopy:new t.MeshStandardMaterial({name:"rickshaw:canopy-cloth",map:i,color:16777215,roughness:.91,side:t.DoubleSide}),glass:new t.MeshPhysicalMaterial({name:"rickshaw:windscreen-glass",color:10994110,roughness:.4,metalness:0,transparent:!0,opacity:.15,depthWrite:!1,side:t.DoubleSide,clearcoat:.08,clearcoatRoughness:.45}),trim:new t.MeshStandardMaterial({name:"rickshaw:trim",color:9603447,roughness:.42,metalness:.72}),black:new t.MeshStandardMaterial({name:"rickshaw:rubber-and-frame",color:2566695,roughness:.9,metalness:.04}),seat:new t.MeshStandardMaterial({name:"rickshaw:upholstery",color:4470830,roughness:.93}),lamp:new t.MeshStandardMaterial({name:"rickshaw:headlamps",color:16183779,emissive:16765313,emissiveIntensity:.11,roughness:.16,metalness:.02,transparent:!0,opacity:.78,depthWrite:!1}),brake:new t.MeshStandardMaterial({name:"rickshaw:brakes",color:12918296,emissive:10358796,emissiveIntensity:.5,roughness:.3,metalness:.05}),indicator:new t.MeshStandardMaterial({name:"rickshaw:indicators",color:15049004,emissive:16749852,emissiveIntensity:.08,roughness:.28,metalness:.04}),decal:new t.MeshStandardMaterial({name:"rickshaw:registration",map:e,color:16777215,roughness:.7,side:t.DoubleSide})}}function g0(y,i){var e={paint:[],canopy:[],glass:[],trim:[],black:[],seat:[],lamp:[],brake:[],indicatorL:[],indicatorR:[],decal:[]},p=[0,.88,-.75],f=[],u={black:[],trim:[],paint:[]},M=[[-1.18,.4,.33,.95],[-1.02,.57,.31,1.12],[-.78,.62,.3,1.06],[-.35,.65,.29,.99],[.12,.66,.29,.97],[.62,.66,.31,.96],[.96,.61,.34,.91],[1.16,.52,.38,.82]];function d(r){for(var a=0;a<M.length-2&&r>M[a+1][0];)a++;var n=M[a],s=M[a+1],h=Math.max(0,Math.min(1,(r-n[0])/(s[0]-n[0])));return[r,n[1]+(s[1]-n[1])*h,n[2]+(s[2]-n[2])*h,n[3]+(s[3]-n[3])*h]}function l(r){var a=Math.max(0,Math.min(1,(r-.33)/.75)),n=-1.18+.195*a,s=d(n),h=Math.max(0,Math.min(1,(r-s[2])/(s[3]-s[2]))),w=Math.min(.585,s[1]+.035*Math.sin(h*E));return[a,n,w]}function c(r,a,n){var s=l(a),h=s[0],w=s[1],C=s[2],G=Math.max(-1,Math.min(1,r/C));return[r,a,w-.06*(1-G*G)*(1-h)+(n||0)]}function m(r,a,n,s,h,w,C,G,R){var J=[],x=[],N=[],L=[],P=[[h*.5-G,w*.5-G,0],[-h*.5+G,w*.5-G,E*.5],[-h*.5+G,-w*.5+G,E],[h*.5-G,-w*.5+G,E*1.5]];P.forEach(function(e0){for(var $=0;$<3;$++){var r0=e0[2]+$*E*.25;J.push([e0[0]+G*Math.cos(r0),e0[1]+G*Math.sin(r0)])}});var F=[-.5,-.32,.32,.5],K=[.88,1,1,.88],I=J.length;F.forEach(function(e0,$){J.forEach(function(r0,C0){x.push(r0[0]*K[$],r0[1]*K[$],e0*C),N.push(C0/I,$/(F.length-1))})});for(var H=0;H<F.length-1;H++)for(var U=0;U<I;U++){var s0=(U+1)%I,l0=H*I+U,d0=H*I+s0,X=(H+1)*I+s0,c0=(H+1)*I+U;L.push(l0,d0,X,l0,X,c0)}var A0=x.length/3;x.push(0,0,-C*.5),N.push(.5,.5);var D0=x.length/3;x.push(0,0,C*.5),N.push(.5,.5);for(var j=0;j<I;j++){var M0=(j+1)%I;L.push(A0,M0,j),L.push(D0,(F.length-1)*I+j,(F.length-1)*I+M0)}var Y=new t.BufferGeometry;Y.setAttribute("position",new t.Float32BufferAttribute(x,3)),Y.setAttribute("uv",new t.Float32BufferAttribute(N,2)),Y.setIndex(L),Y.computeVertexNormals(),k(r,Y,A(a,n,s,R||0)),Y.dispose()}function v(r,a){var n=(a+.73)/1.93;return 1.78+.055*(1-Math.pow(r/.65,2))-.018*Math.sin(n*E)}function T(r,a,n,s){k(e.paint,z(function(h,w){if(a<-1){for(var C=.33+.75*w,G,R,J=0;J<4;J++)G=l(C),R=d(G[1]),C=R[2]+(R[3]-R[2])*w;G=l(C);var L=G[1]+(n-G[1])*h,P=d(L),U=P[2]+(P[3]-P[2])*w,x=P[1]+.035*Math.sin(w*E),N=Math.max(0,Math.min(1,(L-G[1])/.2));N=N*N*(3-2*N);var F=G[2]+(x-G[2])*N;return[r*F,U,L]}var L=a+(n-a)*h,P=d(L),F=P[1],K=P[2],I=P[3],H=Math.abs(L-.68)<.39?.31*Math.sqrt(Math.max(0,1-Math.pow((L-.68)/.39,2))):0;K=Math.max(K,.3+H);var U=K+(I-K)*w;return[r*(F+.035*Math.sin(w*E)),U,L]},s,8,r>0))}[-1,1].forEach(function(r){T(r,-1.18,-.18,16),T(r,.38,1.16,13)});var S=[[.372,.33],[.371,.409],[.364,.49],[.356,.55],[.351,.593],[.338,.611],[.314,.629],[.268,.645],[.192,.655],[.1,.661],[0,.664]];[-1,1].forEach(function(r){k(e.paint,z(function(a,n){var s=S[Math.round(n*(S.length-1))],h=s[1];return c(r*(s[0]+(l(h)[2]-s[0])*a),h,0)},12,S.length-1,r>0)),k(e.black,z(function(a,n){var s=S[Math.round(n*(S.length-1))],h=c(r*s[0],s[1],0);return h[2]+=(-.65-h[2])*a,h},1,S.length-1,r>0))}),k(e.paint,z(function(r,a){var n=.664+.41600000000000004*a;return c((r*2-1)*l(n)[2],n,0)},24,10,!0)),k(u.paint,z(function(r,a){var n=(a-.58)*2.45,s=2*r-1,h=.34-.045*s*s;return b([s*.142,.3+h*Math.cos(n),-1.053+h*Math.sin(n)])},10,18,!0)),[-1,1].forEach(function(r){for(var a,n=0;n<=18;n++){var s=(n/18-.58)*2.45,h=[r*.142,.3+.295*Math.cos(s),-1.053+.295*Math.sin(s)];a&&o(u,b(a),b(h),.008,"trim",5),a=h}}),[-.53,.53].forEach(function(r){o(e,[r,.36,-.93],[r,.37,.98],.035,"black",8),o(e,[r,.42,-.63],[r,.35,.69],.028,"trim",8),o(e,[r,.31,.1],[r,.31,.92],.045,"black",8)}),[-1,1].forEach(function(r){var a=c(r*.38,.36,-.012),n=c(r*.405,.42,-.012),s=c(r*.425,.48,-.012);o(e,a,n,.019,"black",7),o(e,n,s,.019,"black",7),o(e,a,c(r*.4,.4,-.012),.01,"trim",6)}),o(e,[-.48,.38,.76],[.48,.38,.76],.035,"black",8),_(e,0,.39,.23,1.04,.1,1.56,"black"),_(e,0,.62,.235,1,.08,1.57,"black"),k(e.black,z(function(r,a){var n=(r*2-1)*.46,s=.79+a*.31,h=Math.sin(a*E)*(1-.2*Math.pow(n/.46,2));return[n,.66+h*.085,s]},14,8,!0)),[-1,1].forEach(function(r){o(e,[r*.4,.7,.84],[r*.4,.7,1.05],.008,"trim",5)});var g=[[0,.3,-1.053,.3],[-.56,.31,.7,.31],[.56,.31,.7,.31]];g.forEach(function(r,a){var n=r[0],s=r[1],h=r[2],w=r[3],C={black:[],trim:[]};k(C.black,new t.TorusGeometry(w*.78,w*.22,8,28),A(0,0,0,0,E/2,0));for(var G=-1;G<=1;G+=2)if(!(a&&G*n<0)){var R=G*(a?.04:.036);k(C.trim,new t.TorusGeometry(w*.63,.018,6,24),A(R,0,0,0,E/2,0)),k(C.trim,new t.CylinderGeometry(w*.58,w*.58,.024,16),A(R,0,0,0,0,E/2)),k(C.black,new t.CylinderGeometry(w*.25,w*.25,.026,12),A(R+G*.008,0,0,0,0,E/2));for(var J=0;J<10;J++){var x=J*2*E/10,N=[R+G*.03,Math.sin(x)*w*.18,Math.cos(x)*w*.18],L=[R+G*.028,Math.sin(x+.13)*w*.57,Math.cos(x+.13)*w*.57];o(C,N,L,.008,"trim",5)}k(C.trim,new t.CylinderGeometry(.055,.055,.018,10),A(R+G*.012,0,0,0,0,E/2))}var P={black:q(C.black),trim:q(C.trim),radius:w,x:n,y:s,z:h};if(i?f.push(P):(k(e.black,P.black,A(n,s,h)),k(e.trim,P.trim,A(n,s,h)),P.black.dispose(),P.trim.dispose()),a){k(e.black,z(function(l0,d0){var X=E*(.08+.84*l0),c0=w+.006+.045*d0;return[Math.sign(n)*.632,s+Math.sin(X)*c0,h+Math.cos(X)*c0]},16,2,n>0));for(var F=0;F<13;F++){var K=E*.08+F*E*.84/12,I=E*.08+(F+1)*E*.84/12,H=Math.sign(n)*.665,U=[H,s+Math.sin(K)*(w+.006),h+Math.cos(K)*(w+.006)],s0=[H,s+Math.sin(I)*(w+.006),h+Math.cos(I)*(w+.006)];o(e,U,s0,.018,"trim",6)}}});function b(r){return[r[0]-p[0],r[1]-p[1],r[2]-p[2]]}o(u,b([-.12,.3,-1.053]),b([0,.96,-.78]),.035,"trim",9),o(u,b([.12,.3,-1.053]),b([0,.96,-.78]),.035,"trim",9),o(u,b([0,.88,-.75]),b([0,1.133,-.67]),.027,"black",10),o(u,b([-.158,1.12,-.67]),b([.158,1.12,-.67]),.015,"trim",10),[-1,1].forEach(function(r){function a(n,s,h){return b([r*n,1.12+s,-.67+h])}o(u,a(.145,0,-.004),a(.097,.018,-.033),.004,"black",5),o(u,a(.097,.018,-.033),a(.058,.015,-.048),.004,"black",5),o(u,a(.058,.015,-.048),a(.014,-.035,-.031),.004,"black",5),o(u,a(.02,0,0),a(.038,0,0),.023,"black",9),o(u,a(.029,.006,.018),a(.029,.008,.025),.006,"trim",6),o(u,a(.143,0,0),a(.277,0,.016),.022,"black",10),o(u,a(.133,0,0),a(.155,0,.003),.031,"black",10),o(u,a(.152,0,.002),a(.159,0,.003),.026,"trim",10),o(u,a(.273,0,.016),a(.282,0,.017),.023,"trim",10),o(u,a(.137,0,-.006),a(.163,.006,-.07),.01,"black",6),o(u,a(.157,.006,-.058),a(.198,.004,-.081),.007,"trim",6),o(u,a(.193,.004,-.081),a(.272,-.007,-.068),.006,"trim",6)}),m(e.paint,0,.913,-.896,1.14,.26,.214,.043),o(e,[-.504,1.023,-.796],[.504,1.023,-.796],.014,"black",8),o(e,[-.487,1.011,-.787],[.487,1.011,-.787],.004,"trim",6),i||(Object.keys(u).forEach(function(r){k(e[r],q(u[r]),A(p[0],p[1],p[2]))}),u=null);var D=[[-.585,1.08,-.985],[.585,1.08,-.985],[.51,1.7,-.7],[-.51,1.7,-.7]];b0(e,D,"glass");for(var W=0;W<4;W++){var V=D[W],O=D[(W+1)%4];o(e,V,O,W<2?.032:.024,"black",9),o(e,[V[0],V[1],V[2]-.018],[O[0],O[1],O[2]-.018],.012,"trim",7)}o(e,[-.31,1.67,-.709],[.31,1.67,-.709],.008,"trim",6);function Q(r,a,n){return[r,a,-.985+(a-1.08)/.62*.285+(n||0)]}var Z=Q(-.36,1.08,-.014);o(e,Z,Q(.075,1.14,-.024),.005,"black",6),o(e,Q(-.165,1.114,-.014),Q(.316,1.166,-.014),.006,"black",6),o(e,Q(-.039,1.128,-.022),Q(.192,1.153,-.022),.004,"trim",5),k(e.trim,new t.CylinderGeometry(.014,.014,.012,8),A(Z[0],Z[1],Z[2]-.002,E/2)),[-.37,.37].forEach(function(r){var a=c(r,.91,0)[2];k(e.black,new t.CylinderGeometry(.068,.064,.012,8),A(r,.91,a-.005,E/2));var n=y0(.058,.016,10,2);k(e.trim,n,A(r,.91,a-.031)),n.dispose(),k(e.trim,new t.TorusGeometry(.095,.016,6,16),A(r,.91,a-.021,0,E,0)),k(e.trim,new t.TorusGeometry(.052,.005,4,10),A(r,.91,a-.018,0,E,0)),k(e.lamp,new t.SphereGeometry(.021,8,6),A(r,.91,a-.028,0,0,0,1,1,.48)),k(e.lamp,new t.SphereGeometry(.081,12,7),A(r,.91,a-.032,0,0,0,1,.95,.42));var s=c(r*1.4,.8,-.012);k(r<0?e.indicatorL:e.indicatorR,new t.SphereGeometry(.034,12,8),A(s[0],s[1],s[2],0,0,0,1,.75,.45))});for(var h0=0;h0<4;h0++){var w0=.808+h0*.032;o(e,c(-.11,w0,-.008),c(.11,w0,-.008),.008,"black",5)}k(e.trim,z(function(r,a){return c((r-.5)*.28,.731+(a-.5)*.11,-.013)},4,2,!0)),k(e.decal,z(function(r,a){return c((.5-r)*.264,.731+(a-.5)*.096,-.016)},4,2,!1)),[-1,1].forEach(function(r){o(e,[r*.558,1.3,-.884],[r*.64,1.4,-.72],.012,"trim",6),k(e.trim,new t.SphereGeometry(.058,12,8),A(r*.65,1.41,-.72,0,0,r*-.22,1.2,.8,.32)),k(e.lamp,new t.SphereGeometry(.034,10,8),A(r*.59,.89,-.78,0,0,0,1.2,.65,.45)),o(e,[r*.64,.46,-.36],[r*.67,.46,.3],.014,"trim",6)}),_(e,0,.74,.36,.76,.16,.38,"black"),_(e,0,.695,-.4,.4,.15,.32,"black"),m(e.seat,0,.88,.36,.88,.12,.48,.04),m(e.seat,0,1.07,.58,.82,.39,.13,.055,-.11),m(e.seat,0,.8,-.4,.45,.13,.38,.04),m(e.seat,0,1.01,-.16,.43,.35,.11,.05,-.16),o(e,[-.34,.943,.57],[.34,.943,.57],.005,"trim",5),o(e,[-.34,.943,.17],[-.34,.943,.57],.005,"trim",5),o(e,[.34,.943,.17],[.34,.943,.57],.005,"trim",5),m(e.paint,0,1,.78,1.12,.52,.06,.045);for(var a0=-3;a0<=3;a0++)o(e,[a0*.11,.946,.12],[a0*.11,.946,.57],.003,"trim",4);[-1,1].forEach(function(r){var a=r*.675,n=r*.65,s=v(n,-.18)-.14,h=v(n,.38)-.14;o(e,[a,.52,-.18],[a,s,-.18],.028,"black",8),o(e,[a,.52,.38],[a,h,.38],.028,"black",8),o(e,[a,.89,l(.89)[1]+.025],[a,.89,-.18],.024,"black",8),o(e,[a,.89,.38],[a,.89,.99],.024,"black",8),o(e,[a,.91,l(.91)[1]+.025],[a,.91,-.18],.012,"trim",6),o(e,[a,.91,.38],[a,.91,.99],.012,"trim",6),o(e,[a,s,-.18],[n,v(n,-.18),-.18],.021,"black",7),o(e,[a,.91,.99],[a,v(n,.99)-.14,.99],.024,"black",8),o(e,[a,1.63,.99],[a,1.71,1.08],.018,"trim",8),o(e,[a,h,.38],[n,v(n,.38),.38],.021,"black",7),_(e,r*.575,.485,.1,.17,.075,.56,"black"),_(e,r*.575,.528,.1,.12,.01,.44,"black")}),k(e.canopy,z(function(r,a){var n=(r-.5)*1.3,s=-.73+1.93*a,h=v(n,s);return[n,h,s]},16,18,!0)),[-1,1].forEach(function(r){k(e.canopy,z(function(a,n){var s=-.73+1.93*a,h=r*(.65+.008*Math.sin(a*E*10)),w=1.78-.17*n-.025*n*(.5+.5*Math.cos(a*E*10));return[h,w,s]},20,3,r<0))}),[-.65,.65].forEach(function(r){var a=.235,n=v(r,a);o(e,[r,v(r,-.73),-.73],[r,n,a],.025,"trim",8),o(e,[r,n,a],[r,v(r,1.2),1.2],.025,"trim",8);for(var s=[],h=0;h<=12;h++){var w=h/12,C=-.73+1.93*w,G=.1+.025*(.5+.5*Math.cos(w*E*10));s.push([r,1.77-G,C])}for(var R=0;R<s.length-1;R++)o(e,s[R],s[R+1],.012,"canopy",6)});for(var p0=-1;p0<=1;p0++){var t0=p0*.32,v0=t0*.96,n0=.22,o0=(t0+v0)*.5;o(e,[t0,v(t0,-.7),-.7],[o0,v(o0,n0),n0],.004,"canopy",4),o(e,[o0,v(o0,n0),n0],[v0,v(v0,1.14),1.14],.004,"canopy",4)}o(e,[-.58,1.75,1.08],[.58,1.75,1.08],.027,"canopy",8),[-.48,.48].forEach(function(r){o(e,[r,1.7,1.08],[r,1.25,1.08],.011,"canopy",5)}),_(e,0,.59,1.13,.94,.34,.1,"paint");for(var i0=0;i0<8;i0++)o(e,[-.3,.5+i0*.035,1.19],[.3,.5+i0*.035,1.19],.009,"black",5);[-.39,.39].forEach(function(r){k(e.brake,new t.SphereGeometry(.065,12,8),A(r,.62,1.19,0,0,0,1,1,.42)),k(e.brake,new t.SphereGeometry(.035,10,8),A(r,.48,1.19,0,0,0,1,1,.4)),k(r<0?e.indicatorL:e.indicatorR,new t.SphereGeometry(.033,10,8),A(r,.72,1.19,0,0,0,1,1,.42)),_(e,r,.24,.93,.2,.31,.04,"black")}),o(e,[.35,.2,.46],[.4,.19,.72],.023,"black",7),o(e,[.4,.19,.72],[.4,.19,1.04],.023,"black",7),o(e,[.4,.19,1.04],[.4,.21,1.1],.021,"black",7),k(e.black,new t.SphereGeometry(.021,8,6),A(.4,.21,1.1,0,0,0,1,1,.72)),_(e,0,.35,1.205,.34,.08,.025,"trim"),b0(e,[[-.15,.315,1.22],[.15,.315,1.22],[.15,.385,1.22],[-.15,.385,1.22]],"decal");var k0={};Object.keys(e).forEach(function(r){k0[r]=q(e[r])});var m0=null;return u&&(m0={},Object.keys(u).forEach(function(r){m0[r]=q(u[r])})),{geometry:k0,wheels:f,steering:m0}}function G0(y){if(typeof document>"u")return null;if(!B.dial){let V=function(O,Q){e.beginPath(),e.arc(0,0,O,0,E*2),e.fillStyle=Q,e.fill()};var i=document.createElement("canvas");i.width=i.height=256;var e=i.getContext("2d");if(!e)return null;e.translate(128,128),e.fillStyle="#0d342f",e.fillRect(-128,-128,256,256),V(118,"#d6aa57"),V(114,"#fdf0c9"),e.lineCap="round",e.textAlign="center",e.textBaseline="middle";for(var p=0;p<=25;p++){var f=(p/25-.5)*1.4*E,u=Math.sin(f),M=-Math.cos(f),d=p>=20?"#b1321e":"#123c36",l=p%5?99:91;e.strokeStyle=d,e.lineWidth=p%5?2:5,e.beginPath(),e.moveTo(l*u,l*M),e.lineTo(107*u,107*M),e.stroke(),p%5||(e.font="bold 26px sans-serif",e.fillStyle=d,e.fillText(String(p*2),73*u,73*M))}e.fillStyle="#113b33",e.font="bold 18px sans-serif",e.fillText("km/h",0,72),V(36,"#d6aa57"),V(32,"#163933");var c=e.createLinearGradient(-80,-109,35,90);c.addColorStop(0,"rgba(255,255,255,.23)"),c.addColorStop(.43,"rgba(255,255,255,.04)"),c.addColorStop(1,"rgba(139,71,18,.10)"),V(115,c);var m=new t.CanvasTexture(i);m.colorSpace=t.SRGBColorSpace,m.anisotropy=4;var v=new t.BufferGeometry;v.setAttribute("position",new t.Float32BufferAttribute([-.003,-.011,0,.003,-.011,0,.001,.06,0,-.001,.06,0],3)),v.setIndex([0,1,2,0,2,3]);var T=[new t.CylinderGeometry(.078,.067,.048,32,1,!1).rotateX(E/2).translate(0,0,-.024)];o({black:T},[0,-.038,-.028],[0,-.098,-.028],.017,"black",9),o({black:T},[0,-.09,-.028],[0,-.128,.029],.017,"black",9),B.dial={casework:q(T),edge:new t.TorusGeometry(.075,.0055,8,36),face:new t.CircleGeometry(.072,36),paper:new t.MeshBasicMaterial({map:m,toneMapped:!1}),pointer:v,pin:new t.CircleGeometry(.008,16),red:new t.MeshBasicMaterial({color:15024674,toneMapped:!1})}}var S=B.dial,g=new t.Group;g.name="rickshaw:speedometer",g.scale.setScalar(.625),g.position.set(0,.307,.032),g.rotation.x=-.4,y.add(g),g.add(new t.Mesh(S.casework,B.black),new t.Mesh(S.edge,B.trim));var b=new t.Mesh(S.face,S.paper);b.name="rickshaw:dial",b.position.z=.001;var D=new t.Mesh(S.pointer,S.red);D.name="rickshaw:needle",D.position.z=.002;var W=new t.Mesh(S.pin,B.trim);return W.position.z=.003,g.add(b,D,W),D}function E0(){B||(B=S0())}function B0(y){return this.visible?t.Group.prototype.updateMatrixWorld.call(this,y):this.updateWorldMatrix(!1,!1,y)}function T0(y,i){var e=this.userData.steering;return e?i.set(y*.216,.24,.088).applyQuaternion(e.quaternion).add(e.position):i.set(y*.216,1.12,-.662)}window.buildRickshaw=function(y,i){var e=((y|0)%3+3)%3;i=i===!0,f0[i?1:0][e]||(f0[i?1:0][e]=g0(e,i));var p=f0[i?1:0][e];E0();var f=new t.Group;f.name="rickshaw:vehicle";var u=[["paint","rickshaw:body",B.paint[e]],["canopy","rickshaw:canopy",B.canopy],["glass","rickshaw:windscreen",B.glass],["trim","rickshaw:brightwork",B.trim],["black","rickshaw:rubber-frame",B.black],["seat","rickshaw:seats",B.seat],["lamp","rickshaw:lamps",B.lamp],["brake","rickshaw:brakes",B.brake],["indicatorL","rickshaw:indicator:left",B.indicator],["indicatorR","rickshaw:indicator:right",B.indicator],["decal","rickshaw:plates",B.decal]];if(u.forEach(function(l){var c=p.geometry[l[0]];if(c){var m=i&&l[0]==="brake"?B.brake.clone():i&&(l[0]==="indicatorL"||l[0]==="indicatorR")?B.indicator.clone():l[2],v=new t.Mesh(c,m);v.name=l[1],v.castShadow=!i&&l[0]!=="glass",v.receiveShadow=l[0]!=="glass",f.add(v),i&&l[0]==="brake"&&(f.userData.brakes=v),i&&l[0]==="indicatorL"&&(f.userData.indicatorL=v),i&&l[0]==="indicatorR"&&(f.userData.indicatorR=v)}}),i){var M=[];p.wheels.forEach(function(l,c){var m=new t.Group;if(m.name="rickshaw:wheel:"+c,c===0){var v=new t.Group;v.name="rickshaw:steering",v.position.set(0,.88,-.75),f.add(v),f.userData.steering=v;var T=p.steering;["black","trim","paint"].forEach(function(b){if(T[b]){var D=new t.Mesh(T[b],b==="black"?B.black:b==="paint"?B.paint[e]:B.trim);D.name="rickshaw:steering:"+b,D.castShadow=!1,v.add(D)}}),m.position.set(l.x,l.y,l.z).sub(v.position),v.add(m)}else m.position.set(l.x,l.y,l.z),f.add(m);var S=new t.Mesh(l.black,B.black);S.name="rickshaw:wheel:tire",S.castShadow=!1,S.receiveShadow=!0,m.add(S);var g=new t.Mesh(l.trim,B.trim);g.name="rickshaw:wheel:spokes",g.castShadow=!1,g.receiveShadow=!0,m.add(g),M.push(m)}),f.userData.wheels=M;var d;f.drive=function(l,c,m,v,T,S){Number.isFinite(S)&&(d===void 0&&(d=G0(f.userData.steering)),d&&(d.rotation.z=(.5-Math.min(1,Math.abs(S)/50))*1.4*E));var g=Number.isFinite(l)?l:0,b=Number.isFinite(c)?c:0,D=!!m,W=v===-1?-1:v===1?1:0,V=Number.isFinite(T)?T:0;f.userData.steering.rotation.y=b,M[0].rotation.x=-g/p.wheels[0].radius,M[1].rotation.x=-g/p.wheels[1].radius,M[2].rotation.x=-g/p.wheels[2].radius,f.userData.brakes.material.emissiveIntensity=D?1.25:.38;var O=W&&Math.floor(V*2)%2===0?1.65:.07;f.userData.indicatorL.material.emissiveIntensity=W>0?O:.07,f.userData.indicatorR.material.emissiveIntensity=W<0?O:.07},f.traverse(function(l){l.isMesh&&(l.castShadow=!1)}),f.updateMatrixWorld=B0}return f.userData.variant=e,f.userData.length=2.7,f.userData.width=1.46,f.userData.height=1.85,f.userData.front="-Z",f.userData.moving=i,f.handgrip=T0,f}})();

;
(function(){"use strict";var m=window.THREE;if(!m)return;var y=Math.PI,D=null,L=null,P=[],k=null,V=[[-1.18,.4,.33,.95],[-1.02,.57,.31,1.12],[-.78,.62,.3,1.06],[-.35,.65,.29,.99],[.12,.66,.29,.97],[.62,.66,.31,.96],[.96,.61,.34,.91],[1.16,.52,.38,.82]],X=[{name:"\u0926\u093F\u0932\u094D\u0932\u0940 \u0926\u0930\u094D\u0936\u0928",route:"\u091A\u093E\u0901\u0926\u0928\u0940 \u091A\u094C\u0915 \u2022 \u092A\u0939\u093E\u0921\u093C\u0917\u0902\u091C",en:"DILLI DARSHAN",colors:["#205744","#e0bd62","#e8d9b3","#bd5743"]},{name:"\u092F\u092E\u0941\u0928\u093E \u0938\u0947\u0935\u093E",route:"\u0926\u0930\u093F\u092F\u093E\u0917\u0902\u091C \u2022 \u0915\u0936\u094D\u092E\u0940\u0930\u0940 \u0917\u0947\u091F",en:"YAMUNA SEVA",colors:["#25594e","#d5a851","#f0dfba","#4d9994"]},{name:"\u0936\u0939\u0930 \u0915\u0940 \u0938\u0935\u093E\u0930\u0940",route:"\u0915\u0930\u094B\u0932 \u092C\u093E\u0917 \u2022 \u0938\u0926\u0930 \u092C\u093E\u091C\u093C\u093E\u0930",en:"SHEHER KI SAWARI",colors:["#2a5547","#bb7c50","#efdfbd","#c55743"]},{name:"\u0928\u092E\u0938\u094D\u0924\u0947 \u0926\u093F\u0932\u094D\u0932\u0940",route:"\u092A\u0941\u0930\u093E\u0928\u0940 \u0926\u093F\u0932\u094D\u0932\u0940 \u2022 \u0928\u0908 \u0926\u093F\u0932\u094D\u0932\u0940",en:"NAMASTE DILLI",colors:["#335b4c","#c79c45","#f3e6c8","#478f8c"]},{name:"\u0926\u093F\u0932 \u0938\u0947 \u0926\u093F\u0932\u094D\u0932\u0940",route:"\u091C\u093E\u092E\u093E \u092E\u0938\u094D\u091C\u093F\u0926 \u2022 \u0926\u0930\u093F\u092F\u093E\u0917\u0902\u091C",en:"DIL SE DILLI",colors:["#285748","#b57857","#f1dfb8","#c25340"]},{name:"\u0905\u092A\u0928\u0940 \u0926\u093F\u0932\u094D\u0932\u0940",route:"\u0932\u093E\u0932 \u0915\u093C\u093F\u0932\u093E \u2022 \u091A\u093E\u0901\u0926\u0928\u0940 \u091A\u094C\u0915",en:"APNI DILLI",colors:["#365b47","#d0aa56","#f1e1bb","#55a09a"]}];function Z(e){var a=X[e],r=document.createElement("canvas");r.width=1024,r.height=512;var t=r.getContext("2d");if(!t)return null;function c(w,B,l,h,x,I,A,p){t.save(),t.translate(w,B),t.fillStyle=a.colors[0],t.fillRect(0,0,l,h),t.strokeStyle=a.colors[1],t.lineWidth=Math.max(2,l*.012),t.strokeRect(l*.035,h*.065,l*.93,h*.87),t.strokeStyle="rgba(240,220,176,.52)",t.lineWidth=Math.max(1,l*.003),t.strokeRect(l*.055,h*.095,l*.89,h*.81);for(var S=0;S<160;S++){var b=(S*97+p*31)%l,n=(S*61+p*47)%h;t.fillStyle=S%3?"rgba(235,218,174,.045)":"rgba(10,20,13,.12)",t.fillRect(b,n,1+S%4,1+S%2)}function f(u,v,o){t.save(),t.translate(u,v);for(var s=0;s<8;s++)t.save(),t.rotate(s*y/4),t.beginPath(),t.ellipse(0,-o*.62,o*.2,o*.46,0,0,y*2),t.fillStyle=s%2?a.colors[1]:a.colors[3],t.fill(),t.strokeStyle="rgba(244,226,190,.58)",t.lineWidth=Math.max(1,o*.025),t.stroke(),t.restore();t.strokeStyle=a.colors[1],t.lineWidth=Math.max(1,o*.045),t.beginPath(),t.arc(0,0,o*.27,0,y*2),t.stroke(),t.fillStyle=a.colors[2],t.beginPath(),t.arc(0,0,o*.19,0,y*2),t.fill(),t.fillStyle=a.colors[3],t.beginPath(),t.arc(0,0,o*.075,0,y*2),t.fill(),t.restore()}f(l*.09,h*.5,Math.min(l,h)*.03),f(l*.91,h*.5,Math.min(l,h)*.03),t.textAlign="center",t.textBaseline="middle",t.fillStyle=a.colors[2],t.shadowColor="rgba(0,0,0,.42)",t.shadowBlur=2,t.shadowOffsetY=1,t.font="600 "+Math.floor(h*.21)+'px "Noto Sans Devanagari", "Arial Unicode MS", sans-serif',t.fillText(x,l*.5,h*.33,l*.7),t.shadowBlur=0,t.shadowOffsetY=0,t.fillStyle=a.colors[1],t.font="600 "+Math.floor(h*.105)+"px Georgia,serif",t.fillText(A,l*.5,h*.59,l*.72),t.fillStyle=a.colors[2],t.font="500 "+Math.floor(h*.1)+'px "Noto Sans Devanagari",sans-serif',t.fillText(I,l*.5,h*.78,l*.78),t.globalCompositeOperation="source-atop";for(var i=0;i<24;i++)t.fillStyle=i%2?"rgba(210,190,145,.10)":"rgba(12,19,13,.18)",t.fillRect((i*71+p*13)%l,(i*43+p*7)%h,2+i%7,1+i%3);t.restore()}c(0,0,512,512,a.name,a.route,a.en,e+3),c(512,0,256,256,a.name,"\u0926\u093F\u0932\u094D\u0932\u0940",a.en,e+11),c(768,0,256,256,a.name,"\u0938\u0947\u0935\u093E \u2022 \u0906\u0930\u093E\u092E",a.en,e+17);var M=new m.CanvasTexture(r);return M.colorSpace=m.SRGBColorSpace,M.anisotropy=8,M.generateMipmaps=!0,M}function N(e){for(var a=0;a<V.length-2&&e>V[a+1][0];)a++;var r=V[a],t=V[a+1],c=Math.max(0,Math.min(1,(e-r[0])/(t[0]-r[0])));return[r[1]+(t[1]-r[1])*c,r[2]+(t[2]-r[2])*c,r[3]+(t[3]-r[3])*c]}function O(e,a,r,t){var c=N(a),M=c[0],w=c[1],B=c[2],l=Math.abs(a+1.053)<.34?.3*Math.sqrt(Math.max(0,1-Math.pow((a+1.053)/.34,2))):0,h=Math.abs(a-.68)<.39?.31*Math.sqrt(Math.max(0,1-Math.pow((a-.68)/.39,2))):0;w=Math.max(w,.3+l,.3+h);var x=Math.max(0,Math.min(1,(r-w)/(B-w)));return e*(M+.035*Math.sin(x*y)+(t||0))}function q(){for(var e={p:[],n:[],uv:[],ix:[]},a=[],r=0;r<=8;r++)for(var t=0;t<=12;t++){var c=t/12,M=r/8,w=(c-.5)*.84,B=1.205+M*.445+.018*Math.sin(c*y*2)*(.35+M);a.push([w,B,1.116+.012*Math.cos(c*y*2)])}for(r=0;r<8;r++)for(t=0;t<12;t++){var l=r*13+t,h=l+13,x=h+1,I=l+1;e.ix.push(l,I,x,l,x,h)}for(a.forEach(function(p){e.p.push(p[0],p[1],p[2]),e.n.push(0,0,1)}),r=0;r<=8;r++)for(t=0;t<=12;t++)e.uv.push(.02+t/12*.46,.02+r/8*.96);[-1,1].forEach(function(p,S){for(var b=e.p.length/3,n=0;n<=3;n++)for(var f=0;f<=6;f++){var i=f/6,u=n/3,v=-.7+.48*i,o=.57+.27*u;if(e.p.push(O(p,v,o,.009),o,v),e.n.push(p,0,0),e.uv.push(.516+S*.25+(p<0?i:1-i)*.226,.52+u*.46),n&&f){var s=b+n*7+f;p>0?e.ix.push(s-8,s,s-7,s-8,s-1,s):e.ix.push(s-8,s-7,s,s-8,s,s-1)}}});var A=new m.BufferGeometry;return A.setAttribute("position",new m.Float32BufferAttribute(e.p,3)),A.setAttribute("normal",new m.Float32BufferAttribute(e.n,3)),A.setAttribute("uv",new m.Float32BufferAttribute(e.uv,2)),A.setIndex(e.ix),A.computeBoundingBox(),A.computeBoundingSphere(),A}function E(e,a,r,t,c){var M=new m.Vector3(a[0],a[1],a[2]),w=new m.Vector3(r[0],r[1],r[2]),B=w.clone().sub(M),l=B.length();if(!(l<1e-5)){B.normalize();for(var h=Math.abs(B.y)<.9?new m.Vector3(0,1,0):new m.Vector3(1,0,0),x=new m.Vector3().crossVectors(B,h).normalize(),I=new m.Vector3().crossVectors(B,x).normalize(),A=e.p.length/3,p=5,S=0;S<2;S++)for(var b=0;b<=p;b++){var n=b/p*y*2,f=x.x*Math.cos(n)+I.x*Math.sin(n),i=x.y*Math.cos(n)+I.y*Math.sin(n),u=x.z*Math.cos(n)+I.z*Math.sin(n),v=S?w:M;e.p.push(v.x+f*t,v.y+i*t,v.z+u*t),e.n.push(f,i,u),e.c.push(c[0],c[1],c[2])}for(b=0;b<p;b++){var o=A+b,s=o+1,g=A+p+1+b,d=g+1;e.ix.push(o,s,d,o,d,g)}}}function U(){var e={p:[],n:[],c:[],ix:[]},a=[.72,.48,.18],r=[.12,.13,.11],t=[.9,.42,.07],c=[.92,.82,.65];function M(n,f,i,u,v){for(var o=n.attributes.position,s=n.attributes.normal,g=e.p.length/3,d=0;d<o.count;d++)e.p.push(f+o.getX(d),i+o.getY(d),u+o.getZ(d)),e.n.push(s.getX(d),s.getY(d),s.getZ(d)),e.c.push(v[0],v[1],v[2]);var R=n.index;if(R)for(d=0;d<R.count;d++)e.ix.push(g+R.getX(d));else for(d=0;d<o.count;d++)e.ix.push(g+d);n.dispose()}function w(n,f,i,u,v){for(var o=0;o<8;o++){var s=o*y/4,g=new m.OctahedronGeometry(u*.38,0);g.scale(.8,1.55,.6),g.rotateZ(s-y/2),g.translate(Math.cos(s)*u*.34,Math.sin(s)*u*.34,0),M(g,n,f,i,o%2?v:[.97,.63,.15])}M(new m.OctahedronGeometry(u*.24,0),n,f,i,c)}function B(){var n=12,f=4,i=[[.1,.22,.19],[.66,.49,.26],[.16,.31,.28],[.79,.7,.52]];function u(G,Y){return[(G-.5)*.84,1.205+Y*.445+.018*Math.sin(G*y*2)*(.35+Y),1.108+.012*Math.cos(G*y*2)]}for(var v=0;v<f;v++)for(var o=0;o<n;o++){for(var s=e.p.length/3,g=i[o%i.length],d=v%2?.94:1,R=o/n,T=(o+1)/n,H=v/f,W=(v+1)/f,F=[u(R,H),u(T,H),u(T,W),u(R,W)],C=0;C<4;C++)e.p.push(F[C][0],F[C][1],F[C][2]),e.n.push(0,0,-1),e.c.push(g[0]*d,g[1]*d,g[2]*d);e.ix.push(s,s+2,s+1,s,s+3,s+2)}}E(e,[-.46,1.735,1.105],[.46,1.735,1.105],.027,a),E(e,[-.46,1.19,1.105],[-.46,1.72,1.105],.014,r),E(e,[.46,1.19,1.105],[.46,1.72,1.105],.014,r),E(e,[-.44,1.19,1.124],[.44,1.19,1.124],.012,a),B(),[-.31,.31].forEach(function(n){E(e,[n,1.69,1.11],[n,1.58,1.12],.008,t),E(e,[n,1.58,1.12],[n,1.47,1.12],.006,a),E(e,[n-.018,1.46,1.12],[n+.018,1.46,1.12],.012,t)});function l(n,f){var i=Math.max(0,Math.min(1,(f-.33)/.75)),u=-1.18+.195*i,v=Math.min(.56,N(u)[0]),o=Math.max(-1,Math.min(1,n/v));return[n,f,u-.06*(1-o*o)*(1-i)-.002]}[-1,1].forEach(function(n){[[.74,.008,a],[.71,.0045,c]].forEach(function(f){for(var i=null,u=0;u<=4;u++){var v=l(n*(.17+u*.0625),f[0]);i&&E(e,i,v,f[1],f[2]),i=v}})}),[-1,1].forEach(function(n){[[.69,.004,a],[.714,.0028,c]].forEach(function(f){for(var i=null,u=0;u<=6;u++){var v=u/6,o=.38+.72*v,s=f[0]+.026*Math.sin(v*y),g=[O(n,o,s,.008),s,o];i&&E(e,i,g,f[1],f[2]),i=g}})});for(var h=[],x=0;x<5;x++){var I=x/4,A=(I-.5)*.28,p=1.657-.022*(1-Math.pow(2*I-1,2)),S=[A,p,-.742];h.length&&E(e,h[h.length-1],S,.0025,a,4),w(A,p,-.742,.034,x%2?[.98,.48,.055]:[.88,.36,.045]),h.push(S)}E(e,[-.14,1.657,-.742],[-.14,1.7,-.709],.0025,a,4),E(e,[.14,1.657,-.742],[.14,1.7,-.709],.0025,a,4);var b=new m.BufferGeometry;return b.setAttribute("position",new m.Float32BufferAttribute(e.p,3)),b.setAttribute("normal",new m.Float32BufferAttribute(e.n,3)),b.setAttribute("color",new m.Float32BufferAttribute(e.c,3)),b.setIndex(e.ix),b.computeBoundingBox(),b.computeBoundingSphere(),b}function K(){D||(D=q()),L||(L=U())}window.decorateAuto=function(e,a){if(!e||!e.isObject3D||e.getObjectByName("auto-art:paint"))return e;K();var r=((a|0)%6+6)%6;if(!P[r]){var t=typeof document<"u"?Z(r):null;P[r]=new m.MeshStandardMaterial({name:"auto-art:paint-material:"+r,map:t,color:16777215,roughness:.84,metalness:.05,side:m.DoubleSide})}var c=new m.Mesh(D,P[r]);c.name="auto-art:paint",c.castShadow=!1,c.receiveShadow=!1,e.add(c),k||(k=new m.MeshStandardMaterial({name:"auto-art:gold-and-ties",vertexColors:!0,roughness:.7,metalness:.35}));var M=new m.Mesh(L,k);return M.name="auto-art:hardware",M.castShadow=!1,M.receiveShadow=!1,e.add(M),e.userData.autoArt={variant:r,drawCalls:2,triangles:(D.index.count+L.index.count)/3},e}})();

;
(function(){"use strict";var L=[[[3,0],[3,8],[2,8],[2,6],[1,6],[1,4],[2,4],[2,0]],[[3,8],[3,0],[4,0],[4,2],[5,2],[5,7],[4,7],[4,8]],[[6,0],[7,0],[7,9],[5,9],[5,8],[6,8]],[[0,0],[1,0],[1,3],[0,3]],[[0,7],[1,7],[1,9],[0,9]],[[9,0],[9,12],[8,12],[8,0]],[[0,10],[0,13],[2,13],[2,11],[1,11],[1,10]]],Z=3.9;function Q(a,n,r){var u=n.map(function(e,f){var o=n[(f+1)%n.length],h=a[e[0]],s=a[r+e[1]],l=Math.sign(o[0]-e[0]),E=Math.sign(e[1]-o[1]),w=Math.min(1.45,Math.max(.12,(l?s:h).width/2-3.47));return{dx:l,dz:E,x:h.x1,z:s.z1,sx:E*w,sz:-l*w}});return u.forEach(function(e,f){var o=u[(f+u.length-1)%u.length];e.x+=o.sx+e.sx,e.z+=o.sz+e.sz,e.inX=o.dx,e.inZ=o.dz,e.turn=o.dz*e.dx-o.dx*e.dz}),O(u,Z)}function O(a,n){var r=0,u=n*Math.PI/2;return a.forEach(function(e,f){var o=a[(f+1)%a.length];e.start=r,r+=u+Math.hypot(o.x-e.x,o.z-e.z)-2*n,e.end=r,e.nextTurn=o.turn}),{legs:a,length:r,radius:n}}function U(a){var n=1/Math.hypot(1,.056),r=.056*n,u=-r,e=n,f=[{dx:u,dz:e},{x:a.x+179,z:a.z+179*.056-9.83,dx:-n,dz:-r},{x:a.x-115,z:a.z-115*.056-9.83,dx:-u,dz:-e},{dx:n,dz:r}];return f[0].x=f[1].x-3.1*u,f[0].z=f[1].z-3.1*e,f[3].x=f[2].x+3.1*f[2].dx,f[3].z=f[2].z+3.1*f[2].dz,f.forEach(function(o,h){var s=f[(h+f.length-1)%f.length];o.inX=s.dx,o.inZ=s.dz,o.turn=Math.sign(s.dz*o.dx-s.dx*o.dz)}),O(f,1.55)}function H(a,n,r){for(var u=0,e=a.radius||Z,f=e*Math.PI/2;n>=a.legs[u].end;)u++;var o=a.legs[u],h=n-o.start;if(h<f){var s=Math.cos(h/e),l=Math.sin(h/e);r.x=o.x+e*(o.inX*(l-1)+o.dx*(1-s)),r.z=o.z+e*(o.inZ*(l-1)+o.dz*(1-s)),r.dx=o.inX*s+o.dx*l,r.dz=o.inZ*s+o.dz*l,r.turn=o.turn,r.steer=o.turn*.41}else r.x=o.x+o.dx*(h-f+e),r.z=o.z+o.dz*(h-f+e),r.dx=o.dx,r.dz=o.dz,r.turn=o.end-n<8?o.nextTurn:0,r.steer=0}var A={};function I(a,n,r,u){if(!n||n.passenger)return 1/0;var e=n.x-a.x,f=n.z-a.z;if(e*e+f*f>144||e*a.dx+f*a.dz<0)return 1/0;if(!a.turn)return Math.abs(e*a.dz-f*a.dx)<r?e*a.dx+f*a.dz-u:1/0;for(var o=0;o<12;o+=.6)if(H(a.path,(a.at+o)%a.path.length,A),e=n.x-A.x,f=n.z-A.z,e*e+f*f<r*r)return o-u+r-.35;return 1/0}function S(a,n){if(!Number.isFinite(n))return 1.9;var r=Math.sin(n),u=Math.cos(n);return .71+.45+1.39*Math.abs(r*a.dz+u*a.dx)+.74*Math.abs(u*a.dz-r*a.dx)}var P=null,C={};function X(){var a=[];return a.box=function(n,r,u,e,f,o,h,s,l){var E=new THREE.BoxGeometry(e,f,o);s&&E.rotateX(s),l&&E.rotateZ(l),E.translate(n,r,u);for(var w=new THREE.Color(h),T=E.attributes.position.count,y=new Float32Array(T*3),p=0;p<T;p++)y[p*3]=w.r,y[p*3+1]=w.g,y[p*3+2]=w.b;return E.setAttribute("color",new THREE.BufferAttribute(y,3)),a.push(E),a},a}function B(a,n,r,u,e,f,o){a.box(n-.09,r+.4,u,.13,.8,.15,15131092).box(n+.09,r+.4,u,.13,.8,.15,15131092).box(n,r+1.1,u-o*.5,.38,.6,.22,e,o).box(n,r+1.55,u-o,.2,.24,.2,9067068).box(n,r+1.7,u-o,.24,.12,.24,f)}function V(a,n){var r=X(),u=new THREE.CylinderGeometry(a,a,.06,14).rotateZ(Math.PI/2),e=u.attributes.position.count,f=new Float32Array(e*3).fill(.12);return u.setAttribute("color",new THREE.BufferAttribute(f,3)),r.push(u),r.box(0,0,0,.05,a*1.9,.04,12170664).box(0,0,0,.05,.04,a*1.9,12170664),r}function D(a,n){var r=THREE.mergeGeometries(V(a)),u=r.clone();return n?THREE.mergeGeometries([r.translate(-n,0,0),u.translate(n,0,0)]):r}var Y=[12857375,2060212,14721564],F=[4025228,11552559,7175487],q=[15790056,13601310,10957866];function _(a){var n=X(),r=Y[a%3];return n.box(0,.46,-.2,.07,.07,2,2369066).box(0,.9,-1.1,.06,.85,.06,2369066,0).box(0,1.28,-1.1,.62,.05,.05,2369066).box(0,.5,.55,1,.06,.08,2369066).box(0,.58,.3,.98,.06,.95,7031340).box(0,.84,.5,.9,.4,.14,4861730).box(0,.74,.2,.9,.12,.5,5913130).box(0,1.38,.3,1,.05,1,r).box(0,1.2,.78,1,.5,.05,r,-.3).box(-.5,.96,.3,.04,.5,.9,r).box(.5,.96,.3,.04,.5,.9,r).box(0,.96,-.55,.24,.08,.3,1579032),B(n,0,.28,-.6,F[a%3],q[a%3],.1),n.box(-.12,.55,-.75,.1,.09,.22,1579032).box(.12,.45,-.75,.1,.09,.22,1579032),THREE.mergeGeometries(n)}function $(a){var n=X();if(n.box(0,.78,-.35,1.05,.09,1.7,8411450).box(-.5,.74,.85,.06,.06,1.15,6176552,0,0).box(.5,.74,.85,.06,.06,1.15,6176552).box(0,.45,-.1,1.15,.06,.06,2369066),a%3===0)for(var r=0;r<6;r++)n.box(-.28+r%2*.56,.98+(r>3?.3:0),-.85+(r>>1)*.5,.5,.3,.42,r%3?14141862:12100218);else if(a%3===1)for(r=0;r<4;r++)n.box(-.27+r%2*.54,.97,-.85+(r>>1)*.7,.5,.22,.6,10185533).box(-.27+r%2*.54,1.14,-.85+(r>>1)*.7,.44,.14,.54,r%2?15249440:14243359);else for(r=0;r<4;r++)n.box(-.25+r%2*.5,.98+(r>1?.3:0),-.7+r%3*.06,.48,.3,1,[12729178,2981766,14721564,5914506][r]);return B(n,0,0,1.4,F[(a+1)%3],q[(a+2)%3],.2),n.box(-.25,1.15,1.2,.08,.08,.45,9067068,0).box(.25,1.15,1.2,.08,.08,.45,9067068),THREE.mergeGeometries(n)}function j(a,n){P||(P=new THREE.MeshStandardMaterial({name:"traffic:slow",vertexColors:!0,roughness:.85,metalness:.05}));var r=a+n%3,u=C[r],e=new THREE.Group,f=[],o=a==="rick"?.33:.42,h;u||(u=C[r]={body:a==="rick"?_(n):$(n)},u.rear=D(o,a==="rick"?.5:.62),a==="rick"&&(u.front=D(o)));var s=function(l,E,w,T,y){var p=new THREE.Mesh(l,P);return p.castShadow=!1,p.receiveShadow=!0,p.position.set(E,w,T),(y||e).add(p),p};return s(u.body,0,0,0),f.push(a==="rick"?s(u.rear,0,o,.55):s(u.rear,0,o,-.1)),a==="rick"&&(h=new THREE.Group,h.position.set(0,o,-1.15),e.add(h),f.push(s(u.front,0,0,0,h))),e.updateMatrixWorld=function(l){return this.visible?THREE.Group.prototype.updateMatrixWorld.call(this,l):this.updateWorldMatrix(!1,!1,l)},e.drive=function(l,E){for(var w=0;w<f.length;w++)f[w].rotation.x=-l/o;h&&(h.rotation.y=E*.6)},e.userData.moving=!0,e}var k=typeof navigator<"u"&&navigator.maxTouchPoints>0&&window.matchMedia&&matchMedia("(pointer: coarse)").matches;window.createTraffic=function(a,n,r,u){var e=[],f=0,o=THREE.mergeGeometries([[2.45,3.85,0,0],[.55,.74,0,-1.053],[.59,.8,-.56,.7],[.59,.8,.56,.7]].map(function(t){return new THREE.PlaneGeometry(t[0],t[1]).rotateX(-Math.PI/2).translate(t[2],0,t[3])}));function h(t,x,d,c){var g=e.length,m=c==="rick"||c==="cart",M;if(m?(M=j(c,g),M.name="traffic:"+c):(M=window.buildRickshaw(g%3,!0),M.name="traffic:auto",window.decorateAuto&&window.decorateAuto(M,g%6)),n.materials.blob){var i=new THREE.Mesh(o,n.materials.blob);i.name="traffic:contact",i.position.y=.031,i.renderOrder=1,m&&i.scale.set(c==="rick"?.55:.65,1,c==="rick"?.75:.8),M.add(i)}var b={group:M,path:t,at:x,distance:0,speed:d,cruise:d};m&&(b.half=c==="rick"?[.6,1.25]:[.75,1.4]),H(t,x,b),b.wheel=b.steer,b.turn&&(b.speed=Math.min(3,d)),s(b,0,!1),e.push(b),!m&&r.makeDriver(M,g).then(function(z){b.driver=z}).catch(function(z){console.warn("Traffic driver unavailable",z)})}function s(t,x,d){t.yaw=Math.atan2(-t.dx,-t.dz),t.group.position.set(t.x,0,t.z),t.group.rotation.y=t.yaw,t.wheel+=(t.steer-t.wheel)*Math.min(1,10*x),t.group.drive(t.distance,t.wheel,d,t.turn,f),t.driver&&t.driver.root.visible&&t.driver.pose(f,t.wheel)}var l=[["auto",4.9],["rick",3.7],["auto",4.9],["rick",3.7],["cart",2.6]];function E(t,x,d,c,g){for(var m=Math.round(t.length/((g?46:56)*(k?1.5:1))),M=e.length,i=0;i<m;i++){var b=(i+(x===1?.54:.06))*t.length/m,z=g?l[(i+x)%5]:["auto",d];h(t,b,d+x%3*.38+(c?i%3*.3:0),z[0])}for(i=0;i<m;i++)e[M+i].leader=e[M+(i+1)%m]}if(u)E(U(u),0,4.9,!0,!0);else{var w=n.city.roads,T=n.city.cols||w.filter(function(t){return t.x1===t.x2}).length,y=n.city.rows||w.filter(function(t){return t.z1===t.z2}).length;L.forEach(function(t,x){t.some(function(d){return d[0]>=T||d[1]>=y})||E(Q(w,t,T),x,5.15,!1,x%2===0)})}e.forEach(function(t){a.add(t.group)});const p=e.map(t=>({v:t,at:t.at,leader:t.leader}));function rr(t){const x=e.indexOf(t);if(!(x<0)){for(const d of e)d.leader===t&&(d.leader=t.leader);e.splice(x,1)}}function tr(){if(e.length!==p.length){e.length=0;for(const{v:t,at:x,leader:d}of p)e.push(t),t.at=x,t.leader=d,t.distance=0,H(t.path,x,t),t.speed=t.turn?Math.min(3,t.cruise):t.cruise,t.wheel=t.steer,s(t,0,!1),t.onMove&&t.onMove()}}function er(t,x,d,c,g){var m=Array.isArray(c)?c:c?[c]:[];f+=t;for(var M=0;M<e.length;M++){var i=e[M],b=i.path.length,z=i.leader===i?b:(i.leader.at-i.at+b)%b-3.9;z=Math.min(z,I(i,x,g?S(i,x?.yaw):1.42,g?3.4:2.85));for(var R=0;R<m.length;R++){var v=m[R],N=v.kind==="rickshaw";z=Math.min(z,I(i,v,N?S(i,v.yaw):1.5,N?3.4:2.75))}for(var W=0;W<d.length;W++){var J=d[W];Math.abs(J.z-i.z)<12&&(z=Math.min(z,I(i,J,1.23,2.4)))}var K=Math.min(i.turn?Math.min(3,i.cruise):i.cruise,Math.sqrt(6*Math.max(0,z))),nr=i.speed>K+.05||z<.4;i.speed=Math.max(i.speed-4.5*t,Math.min(K,i.speed+1.85*t));var G=Math.min(Math.max(0,z),i.speed*t);G<i.speed*t&&(i.speed=0),i.distance+=G,i.at=(i.at+G)%b,H(i.path,i.at,i),s(i,t,nr),G&&i.onMove&&i.onMove(i)}}function ar(t,x){for(var d=0;d<e.length;d++){var c=e[d],g=t.x-c.x,m=t.z-c.z;if(!(g*g+m*m>49)){var M=g*c.dx+m*c.dz,i=g*c.dz-m*c.dx;if(!(M<-1.85||Math.abs(i)>1.7)){var b=x[0]*c.dz-x[1]*c.dx,z=i>=0?1:-1;if(!(M>1.8&&Math.abs(b)>.65)){var R=Math.max(0,(1.65-Math.abs(i))*1.35-b*z);x[0]+=z*R*c.dz,x[1]-=z*R*c.dx}}}}}return{vehicles:e,update:er,steerWalker:ar,take:rr,reset:tr}}})();

;
(function(){"use strict";var g=window.THREE;if(!g)return;var H=[["\u0930\u0902\u0917 \u0918\u0930","RANG GHAR"],["\u0928\u0908 \u092C\u0941\u0928\u093E\u0908","NAI BUNAI"],["\u0915\u092A\u093E\u0938 \u0915\u094B\u0920\u0940","KAPAS KOTHI"],["\u092E\u093F\u091F\u094D\u091F\u0940 \u092E\u0938\u093E\u0932\u093E","MITTI MASALA"],["\u0905\u0928\u093E\u091C \u092E\u0902\u0921\u0940","ANAAJ MANDI"],["\u091A\u093E\u092F \u092A\u0924\u094D\u0924\u0940","CHAI PATTI"],["\u0928\u092F\u093E \u091C\u0942\u0924\u093E \u0918\u0930","NAYA JUTA GHAR"],["\u092E\u094B\u091A\u0940 \u0926\u0941\u0915\u093E\u0928","MOCHI DUKAN"],["\u092A\u0917\u0921\u0902\u0921\u0940 \u091A\u092A\u094D\u092A\u0932","PAGDANDI CHAPPAL"],["\u092A\u0940\u0924\u0932 \u092C\u0930\u094D\u0924\u0928","PITAL BARTAN"],["\u0924\u093E\u0902\u092C\u093E \u0918\u0930","TAMBA GHAR"],["\u0932\u094B\u091F\u093E \u092D\u0902\u0921\u093E\u0930","LOTA BHANDAR"]],G=[["#285f57","#f3d28e","#d95b42"],["#783b4c","#f0d5a0","#e2aa45"],["#274d73","#f0d39a","#c55b40"],["#9b4d2f","#f1d18b","#45725c"],["#485f3c","#f3d79a","#d36b40"],["#573d70","#f2d18d","#d89a38"],["#6a4930","#f3d9a0","#bb6245"],["#315c66","#f0d39a","#d6a143"],["#81434a","#f2d58f","#638258"],["#315c73","#f0d18b","#d08b3d"],["#806039","#f4d99a","#5a7868"],["#6e4140","#f0d598","#d49f39"]];function O(){var e=document.createElement("canvas");e.width=2048,e.height=768;var a=e.getContext("2d");H.forEach(function(l,n){var o=n%4*512,t=Math.floor(n/4)*256,f=G[n];a.save(),a.translate(o,t);var u=a.createLinearGradient(0,0,0,256);u.addColorStop(0,f[0]),u.addColorStop(.52,f[0]),u.addColorStop(1,D(f[0],-24)),a.fillStyle=u,a.fillRect(4,4,504,248),a.strokeStyle=f[1],a.lineWidth=7,a.strokeRect(17,16,478,224),a.strokeStyle=f[2],a.lineWidth=2,a.strokeRect(28,27,456,202),a.lineWidth=4,[[34,34,1,1],[478,34,-1,1],[34,222,1,-1],[478,222,-1,-1]].forEach(function(i){a.beginPath(),a.moveTo(i[0],i[1]+i[3]*24),a.lineTo(i[0],i[1]),a.lineTo(i[0]+i[2]*24,i[1]),a.stroke()}),U(a,Math.floor(n/3),f[1],f[2]),a.textAlign="center",a.textBaseline="middle",a.shadowColor="rgba(15,10,8,.75)",a.shadowBlur=5,a.shadowOffsetY=2,a.fillStyle=f[1],a.font='bold 48px "Noto Sans Devanagari", "Nirmala UI", sans-serif',a.fillText(l[0],306,103,328),a.shadowBlur=0,a.shadowOffsetY=0,a.fillStyle="#fff0cf",a.font='bold 23px "Arial Narrow", Arial, sans-serif',a.letterSpacing="2px",a.fillText(l[1],306,160,330),a.fillStyle=f[2],a.fillRect(193,193,226,4),a.fillStyle=f[1],a.fillRect(255,190,102,10);for(var d=0;d<42;d++){var M=20+(d*71+n*43)%472,c=19+(d*97+n*31)%216;a.fillStyle=d%4?"rgba(255,232,186,.17)":"rgba(25,18,14,.24)",a.fillRect(M,c,2+d%8,1+d%3)}a.restore()});var r=new g.CanvasTexture(e);return r.colorSpace=g.SRGBColorSpace,r.generateMipmaps=!0,r.minFilter=g.LinearMipmapLinearFilter,r.magFilter=g.LinearFilter,r.anisotropy=8,r.name="city:blade-signs:atlas",r}function D(e,a){var r=new g.Color(e);return r.offsetHSL(0,0,a/255),"#"+r.getHexString()}function U(e,a,r,l){e.save(),e.translate(101,128),e.strokeStyle=r,e.fillStyle=l,e.lineWidth=9,e.lineCap="round",e.lineJoin="round",a===0?(e.fillRect(-53,-43,92,26),e.fillStyle=r,e.fillRect(-44,-12,84,23),e.fillStyle=l,e.fillRect(-54,17,92,26),e.strokeStyle=r,e.beginPath(),e.moveTo(38,-42),e.bezierCurveTo(63,-8,8,18,40,49),e.stroke()):a===1?(e.beginPath(),e.moveTo(-30,-33),e.lineTo(30,-33),e.lineTo(39,-17),e.lineTo(32,43),e.lineTo(-32,43),e.lineTo(-39,-17),e.closePath(),e.fill(),e.stroke(),e.fillStyle=r,e.fillRect(-33,-48,66,14),e.fillRect(-12,-58,24,11),e.beginPath(),e.moveTo(0,-11),e.quadraticCurveTo(-33,-34,-29,-4),e.quadraticCurveTo(-9,5,0,-11),e.quadraticCurveTo(26,-44,30,-10),e.quadraticCurveTo(14,4,0,-11),e.fill()):a===2?(e.beginPath(),e.moveTo(-54,15),e.quadraticCurveTo(-18,3,-9,-29),e.quadraticCurveTo(0,-39,8,-17),e.quadraticCurveTo(20,4,53,12),e.quadraticCurveTo(61,18,42,28),e.lineTo(-42,28),e.quadraticCurveTo(-60,26,-54,15),e.closePath(),e.fill(),e.stroke(),e.strokeStyle=r,e.beginPath(),e.moveTo(-22,19),e.quadraticCurveTo(0,-1,19,15),e.stroke()):(e.beginPath(),e.moveTo(-24,-42),e.lineTo(24,-42),e.lineTo(19,-24),e.quadraticCurveTo(51,-4,34,33),e.quadraticCurveTo(0,56,-34,33),e.quadraticCurveTo(-51,-4,-19,-24),e.closePath(),e.fill(),e.stroke(),e.strokeStyle=r,e.lineWidth=6,e.beginPath(),e.ellipse(0,-39,27,8,0,0,Math.PI*2),e.stroke(),e.beginPath(),e.moveTo(-48,48),e.quadraticCurveTo(0,67,48,48),e.stroke()),e.restore()}function W(e,a,r){if(!e||!a||!Array.isArray(r)||e.getObjectByName("city:blade-signs"))return null;var l=[],n=Object.create(null);r.forEach(function(i,h){!i||typeof i.F!="function"||!Array.isArray(i.openings)||i.openings.forEach(function(T,w){if(!(T.kind!=="shop"||T.u1-T.u0<1.45||!i.gH)){var v=(T.u0+T.u1)*.5,p=i.F(v,0),A=Math.round(i.tx),S=Math.round(i.tz),C=Math.round(i.nx),E=Math.round(i.nz),b=p[0]*A+p[1]*S,P=p[0]*C+p[1]*E,m=A+","+S+","+C+","+E+","+Math.round(P*2),B=Math.floor(b/25),I=Math.abs(q(h*37+w*101+Math.round(b*13)+Math.round(P*17))),V={L:i,o:T,li:h,oi:w,uc:v,along:b,score:I,key:m,bin:B},k=m+":"+B;(!n[k]||I<n[k].score)&&(n[k]=V)}})}),Object.keys(n).forEach(function(i){l.push(n[i])}),l.sort(function(i,h){return i.key.localeCompare(h.key)||i.along-h.along});var o=new g.Group;o.name="city:blade-signs";var t=N(),f=N(),u=O(),d=new g.MeshStandardMaterial({vertexColors:!0,roughness:.76,metalness:.48}),M=new g.MeshStandardMaterial({map:u,emissiveMap:u,emissive:16764811,emissiveIntensity:.11,vertexColors:!0,roughness:.66,metalness:.06,side:g.DoubleSide}),c=[];return l.forEach(function(i){var h=i.L,T=i.o,w=T.trade*3+j(i.li*43+i.oi*71+i.bin*19,3),v=.25,p=1.34,A=2.84,S=3.57,C=i.uc;z(t,h,C-.035,C+.035,3.66,3.72,.02,.31,R("#514234")),z(t,h,C-.025,C+.025,3.49,3.69,.255,.31,R("#574333")),z(t,h,C-.048,C+.048,A-.02,S+.02,v-.02,p+.02,R("#332a22")),[-1,1].forEach(function(b){var P=C+b*.05,m=C+b*.07,B=R("#a17a42"),I=R("#46372a");z(t,h,P,m,A-.018,A+.025,v-.01,p+.01,B),z(t,h,P,m,S-.025,S+.018,v-.01,p+.01,B),z(t,h,P,m,A,S,v-.012,v+.028,I),z(t,h,P,m,A,S,p-.028,p+.012,I),J(f,h,C+b*.072,b,v+.035,p-.035,A+.045,S-.045,Y(w),[1,1,1])}),[v+.055,p-.055].forEach(function(b){[A+.06,S-.06].forEach(function(P){[-1,1].forEach(function(m){K(t,h,C+m*.076,P,b,m,R("#c4a067"))})})});var E=h.F(C,(v+p)*.5);c.push({x:E[0],y:(A+S)*.5,z:E[1],nx:h.tx,nz:h.tz})}),F(o,t,d,"city:blade-signs:mounts",!0),F(o,f,M,"city:blade-signs:faces",!0),e.add(o),a.city&&(a.city.bladeSigns=c),o}function q(e){var a=Math.sin(e*12.9898+78.233)*43758.5453;return a-Math.floor(a)}function j(e,a){return Math.floor(q(e)*a)}function R(e){var a=new g.Color(e);return[a.r,a.g,a.b]}function N(){return{p:[],n:[],uv:[],c:[],ix:[]}}function s(e,a,r,l){var n=e.F(a,l);return[n[0],r,n[1]]}function z(e,a,r,l,n,o,t,f,u){var d=a.tx,M=a.tz,c=a.nx,i=a.nz;y(e,[s(a,r,n,f),s(a,l,n,f),s(a,l,o,f),s(a,r,o,f)],[c,0,i],u),y(e,[s(a,l,n,t),s(a,r,n,t),s(a,r,o,t),s(a,l,o,t)],[-c,0,-i],u),y(e,[s(a,l,n,t),s(a,l,n,f),s(a,l,o,f),s(a,l,o,t)],[d,0,M],u),y(e,[s(a,r,n,f),s(a,r,n,t),s(a,r,o,t),s(a,r,o,f)],[-d,0,-M],u),y(e,[s(a,r,o,f),s(a,l,o,f),s(a,l,o,t),s(a,r,o,t)],[0,1,0],u),y(e,[s(a,r,n,t),s(a,l,n,t),s(a,l,n,f),s(a,r,n,f)],[0,-1,0],u)}function y(e,a,r,l){for(var n=e.p.length/3,o=0;o<4;o++)e.p.push(a[o][0],a[o][1],a[o][2]),e.n.push(r[0],r[1],r[2]),e.c.push(l[0],l[1],l[2]),e.uv.push(o===1||o===2?1:0,o>=2?1:0);var t=a[0],f=a[1],u=a[3],d=f[0]-t[0],M=f[1]-t[1],c=f[2]-t[2],i=u[0]-t[0],h=u[1]-t[1],T=u[2]-t[2],w=(M*T-c*h)*r[0]+(c*i-d*T)*r[1]+(d*h-M*i)*r[2];w>=0?e.ix.push(n,n+1,n+2,n,n+2,n+3):e.ix.push(n,n+2,n+1,n,n+3,n+2)}function J(e,a,r,l,n,o,t,f,u,d){var M=s(a,r,t,n),c=s(a,r,t,o),i=s(a,r,f,o),h=s(a,r,f,n),T=a.tx*a.nz-a.tz*a.nx,w=-l*T,v=e.p.length/3,p=[l*a.tx,0,l*a.tz],A=w>0?u:[u[2],u[1],u[0],u[3]];[M,c,i,h].forEach(function(S){e.p.push(S[0],S[1],S[2]),e.n.push(p[0],p[1],p[2]),e.c.push(d[0],d[1],d[2])}),e.uv.push(A[0],A[1],A[2],A[1],A[2],A[3],A[0],A[3]),w>=0?e.ix.push(v,v+1,v+2,v,v+2,v+3):e.ix.push(v,v+2,v+1,v,v+3,v+2)}function K(e,a,r,l,n,o,t){var f=s(a,r,l,n),u=e.p.length/3,d=[o*a.tx,0,o*a.tz],M=.022,c=8;f[0]+=d[0]*.002,f[2]+=d[2]*.002,e.p.push(f[0],f[1],f[2]),e.n.push(d[0],d[1],d[2]),e.c.push(t[0],t[1],t[2]),e.uv.push(.5,.5);for(var i=0;i<=c;i++){var h=i*Math.PI*2/c,T=s(a,r,l+Math.sin(h)*M,n+Math.cos(h)*M);T[0]+=d[0]*.002,T[2]+=d[2]*.002,e.p.push(T[0],T[1],T[2]),e.n.push(d[0],d[1],d[2]),e.c.push(t[0],t[1],t[2]),e.uv.push(.5+Math.cos(h)*.5,.5+Math.sin(h)*.5)}for(var w=a.tx*a.nz-a.tz*a.nx,v=o*-w,p=0;p<c;p++)v>=0?e.ix.push(u,u+p+1,u+p+2):e.ix.push(u,u+p+2,u+p+1)}function Y(e){var a=.003,r=e%4,l=Math.floor(e/4);return[(r+a)/4,1-(l+1-a)/3,(r+1-a)/4,1-(l+a)/3]}function F(e,a,r,l,n){if(a.ix.length){var o=new g.BufferGeometry;o.setAttribute("position",new g.Float32BufferAttribute(a.p,3)),o.setAttribute("normal",new g.Float32BufferAttribute(a.n,3)),o.setAttribute("uv",new g.Float32BufferAttribute(a.uv,2)),o.setAttribute("color",new g.Float32BufferAttribute(a.c,3)),o.setIndex(a.ix),o.computeBoundingSphere();var t=new g.Mesh(o,r);t.name=l,t.castShadow=n,t.receiveShadow=!0,e.add(t)}}window.dressBladeSigns=W})();

;
(function(){"use strict";var c=window.THREE,S=Math.PI;if(!c)return;function O(){var h=[];function l(f,d,M,y,w,b,Y,D,B,C){var z=new c.SphereGeometry(1,10,7);z.scale(y,w,b).rotateX(D||0).rotateY(B||0).translate(f,d,M);for(var p=new c.Color(Y),v=C==null?null:new c.Color(C),G=z.attributes.position,U=new Float32Array(G.count*3),g=0;g<U.length;g+=3){var R=0;if(v){var m=Math.max(0,Math.min(1,(G.getY(g/3)-(d-w*.38))/(w*.76)));R=m*m*(3-2*m)}U[g]=p.r+(v?v.r-p.r:0)*R,U[g+1]=p.g+(v?v.g-p.g:0)*R,U[g+2]=p.b+(v?v.b-p.b:0)*R}z.setAttribute("color",new c.BufferAttribute(U,3)),h.push(z)}function o(){var f=c.mergeGeometries(h,!1);return h.forEach(function(d){d.dispose()}),f}return{add:l,finish:o}}function K(){var h=O(),l=O(),o=O();h.add(0,0,0,.068,.074,.136,8752278,.32),h.add(0,.049,-.063,.056,.079,.062,3955799,-.24,0,5592173),h.add(0,.087,-.079,.046,.039,.048,5328741),h.add(0,-.026,.135,.056,.012,.094,3883340,.14),l.add(0,.026,-.012,.042,.042,.049,4937314),l.add(0,.018,-.068,.012,.01,.036,3158848,-.18),l.add(0,.029,-.058,.013,.009,.019,14076608),[-1,1].forEach(function(M){l.add(.039*M,.036,-.025,.005,.008,.008,15964980),l.add(.043*M,.036,-.025,.003,.005,.005,1380636),h.add(.022*M,-.076,0,.005,.035,.005,7752258,-.15),h.add(.022*M,-.108,-.013,.009,.003,.027,8409159)}),o.add(.084,0,0,.108,.019,.069,8094864);for(var f=0;f<7;f++){var d=f/6;o.add(.19-.066*d,-.01,-.035+.114*d,.113-.053*d,.005,.017,f<3?4344148:5331816,0,-.1-.25*d)}return o.add(.1,0,.003,.009,.024,.062,3751496,0,-.25),o.add(.14,0,.006,.008,.02,.054,3488066,0,-.18),[h.finish(),l.finish(),o.finish()]}window.createPigeons=function(h,l){var o=new c.Group;o.name="market:pigeons";var f=[],d=0,M=1527;function y(){return M=Math.imul(M,1664525)+1013904223>>>0,M/4294967296}function w(t,e,r,s,n){for(var k=[],P=0;P<r;P++){var A=2*S*P/r,a=.36+y()*.65;k.push({x:t+Math.cos(A)*a,z:e+Math.sin(A)*a,phase:y()*6.28,yaw:A+y()*3,spread:(P/r-.5)*.96,size:.84+y()*.28,delay:y()*.23,speed:4.5+y()*1.7})}f.push({x:t,z:e,birds:k,heading:s,reach:n||2.1,start:null,flush:!1}),d+=r}w(-.12,1.45,4,S),w(7.4,-126,7,0);var b=l.city;b&&(w(b.gate.x,-158.8,5,0),b.roads.forEach(function(t,e){if(!(t.x1!==t.x2||t.width<8)){var r=b.roads.filter(function(n){return n.z1===n.z2}),s=r[(e*3+1)%r.length].z1;b.landmarks.some(function(n){return Math.hypot(t.x1-n.x,s-n.z)<5})||w(t.x1,s,5,0)}}));var Y=[[10.5,.6,6,0],[55,-.7,5,0],[115,.7,5,0],[174,-.6,6,0],[235,.5,5,0],[46,-11.4,5,1],[222,-11.4,5,1]],D=Y.reduce(function(t,e){return t+e[2]},0),B=!1;function C(){if(!B){var t=l.delhi&&l.delhi.spawn;if(t){B=!0;for(var e=0;e<Y.length;e++){var r=Y[e];w(t.x+r[0],t.z+.056*r[0]+r[1],r[2],r[3]?S/2-.056:-S/2-.056,4.5)}}}}var z=K(),p=new c.MeshStandardMaterial({vertexColors:!0,roughness:.85});function v(t,e,r,s){var n=new c.InstancedMesh(e,r,s);return n.name="pigeons:"+t,n.instanceMatrix.setUsage(c.DynamicDrawUsage),n.frustumCulled=!1,n.receiveShadow=r===p,n.count=0,n.visible=!1,o.add(n),n}var G=v("body",z[0],p,d+D),U=v("head",z[1],p,d+D),g=v("wings",z[2],p,(d+D)*2),R=v("contact",new c.PlaneGeometry(.34,.45).rotateX(-S/2),l.materials.blob,d+D),m=new c.Object3D,u=new c.Object3D,T=new c.Matrix4;function N(t){var e=t.instanceMatrix,r=t.count;t.visible=r>0;var s=typeof e.clearUpdateRanges=="function"&&typeof e.addUpdateRange=="function";typeof e.clearUpdateRanges=="function"&&e.clearUpdateRanges(),r&&(s&&e.addUpdateRange(0,r*e.itemSize),e.needsUpdate=!0)}function Z(t,e){u.updateMatrix(),T.multiplyMatrices(m.matrix,u.matrix),t.setMatrixAt(e,T)}function V(t,e,r){C();var s=0,n=0,k=0;function P(a,E){var x=E.start===null?0:Math.max(0,t-E.start-a.delay);if(!(x>=6.5)){var i=Math.min(1,x*4.8),j=a.speed*x*Math.min(1,x*1.6),X=a.yaw+Math.atan2(Math.sin(E.heading-a.yaw),Math.cos(E.heading-a.yaw))*i;X+=a.spread*i*Math.min(1,x*.48);var F=1-i;X+=F*.45*Math.sin(a.phase*3.1+t*.29);var q=a.x-Math.sin(X)*j+Math.sin(a.phase*2.1+t*.5)*.36*F,J=a.z-Math.cos(X)*j+Math.cos(a.phase*1.7+t*.42)*.36*F,H=.11*a.size+x*(4.7+Math.sin(a.phase)*.8),L=Math.sin(a.phase+x*36)*i,I=Math.pow(Math.max(0,Math.sin(a.phase+t*3.2)),5)*(1-i);x>0&&k++,m.position.set(q,H+.02*L,J),m.rotation.set(.45*i-.58*I,X,a.spread*i*.4,"YXZ"),m.scale.setScalar(a.size*(1-Math.max(0,x-5)/1.5)),m.updateMatrix(),G.setMatrixAt(s,m.matrix),u.scale.setScalar(1),u.position.set(0,.085-.052*I,-.078-.042*I),u.rotation.set(-.55*I,.42*Math.sin(t*1.65+a.phase)*(1-i),0),Z(U,s),u.position.set(.049+.014*(1-i),.022,-.049),u.scale.set(.76+.24*i,1,.58+.42*i),u.rotation.set(1.25*(1-i),-1.5*(1-i),-.24+1.22*L,"YXZ"),Z(g,s*2),u.position.x*=-1,u.rotation.set(1.25*(1-i),1.5*(1-i),S+.24-1.22*L,"YXZ"),Z(g,s*2+1),H<1.2&&(u.position.set(q,.038,J),u.scale.setScalar(1-H/1.2),u.rotation.set(0,X,0),u.updateMatrix(),R.setMatrixAt(n++,u.matrix)),s++}}f.forEach(function(a){var E=Math.hypot(a.x-e.x,a.z-e.z);if(E>42||a.start!==null&&t<a.start){a.start=null,a.flush=!1;return}var x=a.flush;if(a.flush=!1,a.start===null&&(x||E<a.reach+.65*Math.abs(e.speed))&&(a.start=r?t-7:t),!(a.start!==null&&t-a.start>6.7))for(var i=0;i<a.birds.length;i++)P(a.birds[i],a)}),G.count=U.count=s,g.count=2*s,R.count=n,o.visible=s>0,o.userData.airborne=k;for(var A=0;A<o.children.length;A++)N(o.children[A])}return V.horn=function(t){C();for(var e=0;e<f.length;e++){var r=f[e],s=r.x-t.x,n=r.z-t.z;r.start===null&&s*s+n*n<144&&(r.flush=!0)}},h.add(o),V}})();

;
(function(){"use strict";var g=window.THREE;if(!g)return;var pa=new WeakSet;function Aa(t){return function(){t|=0,t=t+1831565813|0;var a=Math.imul(t^t>>>15,1|t);return a=a+Math.imul(a^a>>>7,61|a)^a,((a^a>>>14)>>>0)/4294967296}}var Ca=6,ca=3.2;function Ga(){var t=document.createElement("canvas");t.width=256,t.height=128;var a=t.getContext("2d");if(!a)return null;a.fillStyle="#f2e9d8",a.fillRect(0,0,256,128),a.fillStyle="#d8ccb4",a.fillRect(0,112,256,16),a.fillStyle="#b9ab90",a.fillRect(0,110,256,3),[[36,0],[164,1]].forEach(function(i){var f=i[0],e=26,n=56,o=70;if(a.fillStyle="#c4b697",a.fillRect(f-5,e-5,n+10,o+10),i[1]){a.fillStyle="#3f6a52",a.fillRect(f,e,n,o),a.fillStyle="#2d4f3b";for(var d=1;d<9;d++)a.fillRect(f,e+d*7.5,n,2);a.fillRect(f+n/2-1,e,3,o)}else{var u=a.createLinearGradient(0,e,0,e+o);u.addColorStop(0,"#42596c"),u.addColorStop(1,"#1d2a37"),a.fillStyle=u,a.fillRect(f,e,n,o),a.fillStyle="rgba(222,196,150,.55)",a.fillRect(f+4,e,22,o*.55),a.fillStyle="#c4b697",a.fillRect(f+n/2-1,e,3,o)}a.fillStyle="#a99b80",a.fillRect(f-8,e+o+5,n+16,5)});var r=new g.CanvasTexture(t);return r.wrapS=r.wrapT=g.RepeatWrapping,r.colorSpace=g.SRGBColorSpace,r.anisotropy=4,r}function Ba(){return{p:[],n:[],u:[],c:[],i:[]}}var p=[.02,.97];function $(t,a,r,i,f){var e=t.p.length/3,n;for(n=0;n<a.length;n++)t.p.push(a[n][0],a[n][1],a[n][2]),t.n.push(r[n][0],r[n][1],r[n][2]),t.u.push(i[n][0],i[n][1]),t.c.push(f[0],f[1],f[2]);for(n=1;n<a.length-1;n++)t.i.push(e,e+n,e+n+1)}function M(t,a,r){var i=new g.Color(t),f=new g.Color(a);return i.lerp(f,r),[i.r,i.g,i.b]}function C(t,a,r,i,f,e,n,o,u,d,A){var E=Math.cos(o),b=Math.sin(o),l=i/2,x=f/2;function v(R,_,P){return[a+R*E-P*b,_,r+R*b+P*E]}function B(R,_){return[R*E-_*b,0,R*b+_*E]}var S=n-e,F=Math.max(1,Math.round(S/ca));function h(R,_,P,X,k,j,na){var T=d?Math.max(1,Math.round(na/Ca)):0,I=B(k,j),q=d?[[0,0],[T,0],[T,F],[0,F]]:[p,p,p,p];$(t,[R,_,P,X],[I,I,I,I],q,u)}h(v(-l,e,x),v(l,e,x),v(l,n,x),v(-l,n,x),0,1,i),h(v(l,e,-x),v(-l,e,-x),v(-l,n,-x),v(l,n,-x),0,-1,i),h(v(l,e,x),v(l,e,-x),v(l,n,-x),v(l,n,x),1,0,f),h(v(-l,e,-x),v(-l,e,x),v(-l,n,x),v(-l,n,-x),-1,0,f);var W=[0,1,0];$(t,[v(-l,n,x),v(l,n,x),v(l,n,-x),v(-l,n,-x)],[W,W,W,W],[p,p,p,p],A||u)}function G(t,a,r,i,f,e,n,o,u){var d,A=(f-e)/Math.max(n,.001);for(d=0;d<o;d++){var E=d/o*6.2832,b=(d+1)/o*6.2832,l=Math.cos(E),x=Math.sin(E),v=Math.cos(b),B=Math.sin(b),S=[l,A,x],F=[v,A,B];if($(t,[[a+v*f,r,i+B*f],[a+l*f,r,i+x*f],[a+l*e,r+n,i+x*e],[a+v*e,r+n,i+B*e]],[F,S,S,F],[p,p,p,p],u),e>0&&e>f*.05){var h=[0,1,0];$(t,[[a,r+n,i],[a+l*e,r+n,i+x*e],[a+v*e,r+n,i+B*e]].reverse(),[h,h,h],[p,p,p],u)}}}function ha(t,a,r,i,f,e,n,o,u,d,A){A=A||1;function E(_,P){var X=Math.cos(_),k=[X*Math.cos(P),Math.sin(_),X*Math.sin(P)];return[[a+k[0]*f,r+k[1]*f*A,i+k[2]*f],k]}for(var b=0;b<o;b++)for(var l=e+(n-e)*b/o,x=e+(n-e)*(b+1)/o,v=0;v<u;v++){var B=v/u*6.2832,S=(v+1)/u*6.2832,F=E(l,B),h=E(l,S),W=E(x,S),R=E(x,B);$(t,[F[0],R[0],W[0],h[0]],[F[1],R[1],W[1],h[1]],[p,p,p,p],d)}}function K(t,a,r,i,f,e,n){ha(t,a,r,i,f,0,1.2,3,e,n,1.05)}function Da(t,a,r,i,f,e){var n=M(10111541,e,.2),o=M(15260866,e,.2),u=M(8206890,e,.2);C(t,a,r,7,i,-2,f,0,n,!1,u);for(var d=-i/2+2;d<i/2;d+=3.4)C(t,a-3.2,r+d,1.1,1.6,f,f+1.5,0,n,!1);var A=[-i/2+6,-i/4,i/4,i/2-6];A.forEach(function(b,l){G(t,a-3,-2,r+b,4.2,3.9,f+5,8,n),G(t,a-3,f+3,r+b,4.3,4.3,1.2,8,u),K(t,a-3,f+4.2,r+b,2.8,8,o)}),C(t,a-3,r,6,26,-2,f+8,0,n,!1,u),C(t,a-6.2,r,1.5,12,0,f+3,0,M(2759188,e,.3),!1),[-9,0,9].forEach(function(b){K(t,a-3,f+8,r+b,2.4,8,o)});for(var E=-1;E<=1;E+=2)K(t,a+8,4,r+E*28,7.5,12,o)}function Ra(t,a,r,i){var f=M(11030586,i,.2),e=M(15525590,i,.2),n=M(4868688,i,.2);C(t,a,r,92,58,-2,4,0,f,!1),C(t,a,r+22,66,12,4,19,0,f,!1,e),C(t,a,r+17.5,15,4,4,26,0,f,!1),C(t,a,r+16,10,1.4,4,23,0,n,!1),[[0,7.2],[-19,5.6],[19,5.6]].forEach(function(o){G(t,a+o[0],19,r+22,o[1]*.9,o[1]*.9,2.2,12,e),K(t,a+o[0],21.2,r+22,o[1],14,e),G(t,a+o[0],21.2+o[1]*1.05,r+22,.35,0,3.5,5,M(13939802,i,.2))}),[-1,1].forEach(function(o){var u=a+o*41;G(t,u,4,r+16,2.4,1.9,38,10,f),G(t,u,28,r+16,2.5,2.5,1,10,e),G(t,u,42,r+16,1.5,1.5,3,8,e),K(t,u,45,r+16,1.9,8,e),G(t,u,46.8,r+16,.25,0,3,4,M(13939802,i,.2)),C(t,a+o*34,r-24,24,1.4,4,10,0,f,!1),K(t,a+o*44,8,r-24,2.6,8,e)})}function Ma(t,a,r){if(!t||!a||pa.has(t))return null;pa.add(t);var i=navigator.maxTouchPoints>0&&window.matchMedia&&matchMedia("(pointer: coarse)").matches,f=i?1.8:1,e=11451595,n=a.city&&a.city.bounds,o=[];n&&o.push({x1:n.x1,z1:n.z1,x2:n.x2,z2:22,seed:7101,key:"city"}),r=r||a.delhi;var u=null;if(r&&r.roads&&r.roads.length){var d=1e9,A=1e9,E=-1e9,b=-1e9;r.roads.forEach(function(s){d=Math.min(d,s.x1,s.x2),E=Math.max(E,s.x1,s.x2),A=Math.min(A,s.z1,s.z2),b=Math.max(b,s.z1,s.z2)}),r.westGate&&(d=Math.min(d,r.westGate.x)),u={x1:d,z1:A,x2:E,z2:b,seed:7202,key:"delhi"},o.push(u)}if(!o.length)return null;var l=o.map(function(s){return{x1:s.x1-34,z1:s.z1-34,x2:s.x2+34,z2:s.z2+34,r:s}});if(u&&n&&a.city.eastGate&&r.westGate){var x=a.city.eastGate,v=r.westGate;l.push({x1:Math.min(x.x,v.x)-30,x2:Math.max(x.x,v.x)+30,z1:Math.min(x.z,v.z)-60,z2:Math.max(x.z,v.z)+60,r:null})}var B=230,S,F;u&&(S={x:u.x2+120,z:(u.z1+u.z2)/2+40},F={x:u.x1+(u.x2-u.x1)*.8,z:u.z2+120},l.push({x1:S.x-20,x2:S.x+30,z1:S.z-B/2-12,z2:S.z+B/2+12,r:null}),l.push({x1:F.x-62,x2:F.x+62,z1:F.z-40,z2:F.z+52,r:null}));var h=Ba(),W=M(10193516,e,.25),R=[{off:42,w:[7,13],dep:[8,13],st:[3,6],gap:[0,1.5],mix:0,roof:1},{off:100,w:[11,20],dep:[12,20],st:[5,8],gap:[0,4],mix:.34,roof:.5},{off:190,w:[16,30],dep:[18,28],st:[7,12],gap:[0,6],mix:.56,roof:.15}],_=[14925962,14264719,15259312,13213818,14141874,12898244,13869984,15060896,12092778],P=1e9,X=1e9,k=-1e9,j=-1e9;o.forEach(function(s){P=Math.min(P,s.x1),X=Math.min(X,s.z1),k=Math.max(k,s.x2),j=Math.max(j,s.z2)});function na(s,c,aa,U){for(var Y=0;Y<l.length;Y++){var y=l[Y];if(y.r!==aa&&s>y.x1-U&&s<y.x2+U&&c>y.z1-U&&c<y.z2+U)return!0}return!1}o.forEach(function(s){var c=Aa(s.seed),aa=14,U=s.x1-aa,Y=s.x2+aa,y=s.z1-aa,ta=s.z2+aa,ba=[{x:U,z:y,dx:1,dz:0,nx:0,nz:-1,len:Y-U},{x:Y,z:y,dx:0,dz:1,nx:1,nz:0,len:ta-y},{x:Y,z:ta,dx:-1,dz:0,nx:0,nz:1,len:Y-U},{x:U,z:ta,dx:0,dz:-1,nx:-1,nz:0,len:ta-y}];R.forEach(function(m,w){var wa=w?f:1;if(ba.forEach(function(Z){for(var oa=-m.off*.4*(w>0);oa<Z.len+m.off*.4*(w>0);){var z=m.w[0]+c()*(m.w[1]-m.w[0]),ma=m.dep[0]+c()*(m.dep[1]-m.dep[0]),ka=Math.round(m.st[0]+c()*(m.st[1]-m.st[0])),Ta=m.gap[0]+c()*(m.gap[1]-m.gap[0])+(wa>1&&c()<.5?z:0),ga=m.off+c()*(w?16:10)+ma/2,O=Z.x+Z.dx*(oa+z/2)+Z.nx*ga,N=Z.z+Z.dz*(oa+z/2)+Z.nz*ga;if(oa+=z+Ta,!na(O,N,s,8+z*.5)){var ua=Z.nx?ma:z,la=Z.nx?z:ma,va=w?(c()-.5)*.18:(c()-.5)*.05,da=M(_[c()*_.length|0],e,m.mix),ya=M(9274742,e,m.mix+.1),D=ka*ca-1;C(h,O,N,ua,la,-1,D,va,da,!0,ya),C(h,O,N,ua+.5,la+.5,D,D+.9,va,M(13616045,e,m.mix),!1),w===0&&C(h,O,N,ua-.4,la-.4,D+.9,D+1.7,va,M(3815994,e,0),!1);var xa=c();if(c()<m.roof){var J=(c()-.5)*ua*.4,Q=(c()-.5)*la*.4;xa<.4?(G(h,O+J,D+.9,N+Q,.7+w*.5,.7+w*.5,1.5+w*.6,8,M(3092275,e,m.mix)),c()<.5&&G(h,O-J,D+.9,N-Q,.6+w*.4,.6+w*.4,1.4+w*.5,8,M(11876651,e,m.mix))):xa<.7?C(h,O+J,N+Q,2.6+w,2.6+w,D+.9,D+3.4+w,va,da,!1):xa<.8?(G(h,O+J,D+.9,N+Q,1.2+w*.6,1.2+w*.6,1.8,8,da),K(h,O+J,D+2.7,N+Q,1.5+w*.7,8,M(15327951,e,m.mix))):xa<.86&&(G(h,O+J,D+.9,N+Q,.6,.45,9+w*3,8,M(14735296,e,m.mix)),K(h,O+J,D+9.9+w*3,N+Q,.7,6,M(14735296,e,m.mix)))}}}}),w===0)for(var Pa=Math.round((Y-U+ta-y)/(26*wa)),Ea=0;Ea<Pa;Ea++){var V=ba[c()*4|0],Fa=c()*V.len,Sa=m.off-14+c()*30,fa=V.x+V.dx*Fa+V.nx*Sa,ia=V.z+V.dz*Fa+V.nz*Sa;if(!na(fa,ia,s,12)){var sa=9+c()*7,ea=3+c()*2.2;G(h,fa,-1,ia,.45,.3,sa,5,M(5917238,e,.15)),ha(h,fa,sa-1+ea*.5,ia,ea,-1.2,1.35,3,7,M(5665596,e,.22),1.15),c()<.5&&ha(h,fa+ea*.5,sa-2+ea*.3,ia+ea*.3,ea*.7,-1.2,1.35,3,7,M(6455359,e,.22),1.1)}}})}),u&&(Da(h,S.x,S.z,B,16,e),Ra(h,F.x,F.z,e));var T=460,I=[0,1,0],q=-.6;$(h,[[P-T,q,j+T],[k+T,q,j+T],[k+T,q,X-T],[P-T,q,X-T]],[I,I,I,I],[p,p,p,p],W);var H=new g.BufferGeometry;H.setAttribute("position",new g.Float32BufferAttribute(h.p,3)),H.setAttribute("normal",new g.Float32BufferAttribute(h.n,3)),H.setAttribute("uv",new g.Float32BufferAttribute(h.u,2)),H.setAttribute("color",new g.Float32BufferAttribute(h.c,3)),H.setIndex(new g.Uint32BufferAttribute(h.i,1));var ra=new g.MeshLambertMaterial({map:Ga(),vertexColors:!0});ra.userData.noStreetLight=!0,ra.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace("#include <fog_fragment>",`#ifdef USE_FOG
#ifdef FOG_EXP2
 float fd = vFogDepth; fd = fd < 70.0 ? fd : 70.0 + ( fd - 70.0 ) * 0.3;
 float fogF = 1.0 - exp( - fogDensity * fogDensity * fd * fd );
#else
 float fogF = smoothstep( fogNear, fogFar, vFogDepth );
#endif
 gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogF );
#endif`)},ra.customProgramCacheKey=function(){return"skyline-fog"};var L=new g.Mesh(H,ra);return L.name="skyline",L.frustumCulled=!1,L.matrixAutoUpdate=!1,L.updateMatrix(),t.add(L),L}window.Skyline={build:Ma};function _a(t,a){function r(e){if(typeof e!="function"||e.__skyline)return e;var n=function(){var o=e.apply(this,arguments);try{a(arguments,o)}catch(u){console.warn("Skyline: unavailable",u)}return o};return n.__skyline=!0,n}var i=window[t];if(typeof i=="function"){window[t]=r(i);return}var f=i;Object.defineProperty(window,t,{configurable:!0,enumerable:!0,get:function(){return f},set:function(e){f=r(e)}})}_a("createDelhi",function(t,a){Ma(t[0],t[1],a&&a.map&&a.map.delhi)})})();

;
(function(){"use strict";function nt(n){function i(l){var e=n.getObjectByName(l);return{o:e,y:e.position.y,z:e.position.z}}var t=i("Body"),o=i("Head"),c=i("Tail"),x=Math.PI;function z(l,e,v,h){var M=i(l),u=i(l+"Shin"),g=M.y-u.y,s=M.z-u.z;return{upper:M,shin:u,offset:e,bend:h,a:Math.hypot(g,s),b:Math.hypot(u.y-.003,v),thigh:Math.atan2(s,g),calf:Math.atan2(v,u.y-.003),rest:s+v}}var T=[z("FL",0,.069,-1),z("FR",x,.095,-1),z("HL",x+.18,-.034,1),z("HR",.18,-.064,1)];return function(e,v,h,M,u){for(var g=1-h,s=Math.cos(2*v),r=-h*(.026+.009*s),d=0;d<4;d++){var a=T[d],y=(v+a.offset)/x;y-=2*Math.floor(y/2);var f=Math.max(0,y-1),w=Math.sin(x*f),p=y<1?.5-y:f*f*(3-2*f)-.5,P=a.rest*g+h*(.28*p+a.rest*.34),E=a.upper.y+r,b=E-.003-h*(.067*w*w+.008*Math.abs(p)),I=Math.hypot(b,P),L=Math.atan2(P,b)+a.bend*Math.acos(Math.min(1,(a.a*a.a+I*I-a.b*a.b)/(2*a.a*I))),D=a.a*Math.cos(L),H=a.a*Math.sin(L);a.upper.o.position.y=E,a.upper.o.rotation.x=L-a.thigh,a.shin.o.position.y=E-D,a.shin.o.position.z=a.upper.z-H,a.shin.o.rotation.x=Math.atan2(P-H,b-D)-a.calf}var S=Math.sin(e*(1.9+2.2*M))*g;t.o.scale.set(1+.013*S,1+.006*S,1),t.o.position.y=t.y+r,o.o.position.y=o.y+r+.003*S,o.o.rotation.set(.1*M+h*.045*Math.sin(2*v+1.1)+g*(1-M)*.03*Math.sin(e*.47),Math.max(-.9,Math.min(.9,u))+g*(1-M)*.08*Math.sin(e*.23+1.3),M*.21*Math.sin(e*1.45)),c.o.position.y=c.y+r,c.o.rotation.set(-M*.06+h*.04*Math.sin(2*v+2.2),M*.55*Math.sin(e*10.2)+(1-M)*.09*Math.sin(e*1.7)+h*.12*Math.sin(v-.6),0)}}var N=Math.PI,O=[[8.55,.52,6],[14.5,.72,0],[20,.58,1.6],[25.5,.7,0],[30.2,.4,0],[30.8,-.3,0],[27,-.7,0],[21,-.62,1.6],[15,-.7,0],[10.2,-.55,0]],V=1.7,et=3,ht=.9,k=.91,K=8.3,W=31.3,st=14,ft=3.4,vt=12,Mt=9,ut=5.5,ct=1.9,dt=1.45,j=.9;function A(n,i,t){return n<i?i:n>t?t:n}function _(n,i,t,o){return i+(n-i)*Math.exp(-t*o)}function F(n){return n=(n+N)%(2*N),n<0&&(n+=2*N),n-N}function m(n,i){return Math.atan2(-n,-.056*n-i)}window.createDogPatrol=function(n){var i={x:0,z:0,yaw:0,step:0,run:0,attention:0,look:0},t=O[0][0],o=O[0][1],c=m(-1,0),x=1,z=O[0][2],T=0,l=-1,e=-1,v,h=[];function M(s){if(v!==s&&(v=s,h.length=0,!!s))for(var r=0;r<s.length;r++){var d=s[r],a=d.box,y=d.x-n.x,f=d.z-n.z-.056*y,w=Math.abs(a.c)*a.hx+Math.abs(a.s)*a.hz+.55,p=Math.abs(a.s-.056*a.c)*a.hx+Math.abs(a.c+.056*a.s)*a.hz+.38;y+w<K||y-w>W||Math.abs(f)>k+p||h.push({n:y,length:w,low:f-p,high:f+p})}}function u(s,r,d,a){M(a);var y=+s||0,f=l<0?0:A(y-l,0,.1);l=y;var w=r?r.x-n.x:1e9,p=r?r.z-n.z-.056*w:1e9,P=Math.hypot(w-t,p-o),E=y<e,b=(d?1.6:et)*f,I=0;if(E)r&&(c+=A(F(m(w-t,p-o)-c),-b,b));else if(z>0)z-=f;else{var L=O[x],D=L[0]-t,H=L[1]-o;Math.hypot(D,.056*D+H)<ht?(z=L[2],x=(x+1)%O.length):(I=d?.95:V,c+=A(F(m(D,H)-c),-b,b))}T=_(T,I,6,f),I===0&&T<.02&&(T=0);var S=t,B=o;if(T>0){var q=T*f,J=-Math.sin(c),gt=-Math.cos(c);t+=J*q,o+=(gt-.056*J)*q}if(r&&P<ut){var Q=(r.speed||0)<0?-1:1,Y=Math.sin(r.yaw)*Q,yt=-Math.cos(r.yaw)*Q-.056*Y,lt=Math.abs(r.speed||0)>.6&&(Y*(t-w)+yt*(o-p))/Math.max(P,.01)>.45;if(lt||P<ct){var Z=o-p;Math.abs(Z)<dt&&(o=A(o+(Z>=0?1:-1)*(d?.5:j)*f,-k,k))}}t=A(t,K,W),o=A(o,-k,k);for(var G=0;G<h.length;G++){var R=h[G],$=Math.abs(t-R.n)-R.length;if(!($>1.7||o<=R.low||o>=R.high)){var tt=R.low>=-k,at=R.high<=k;if(tt||at){var xt=tt&&(!at||o-R.low<R.high-o)?R.low:R.high,ot=(d?.65:j)*f;o=B+A(xt-B,-ot,ot)}$<0&&o>R.low&&o<R.high&&(t=S)}}var rt=t-S,zt=o-B,U=Math.hypot(rt,.056*rt+zt),it=A((f>0?U/f:T)/V,0,1);i.run=_(i.run,it,5,f),U>0&&(i.step+=N*U/(.28*Math.max(i.run,it)));var C=E?1:P<vt?.55:0;d&&(C=Math.min(C,.8)),i.attention=_(i.attention,C,C>i.attention?4:1.4,f);var X=0;return r&&(E||P<Mt)?X=A(F(m(w-t,p-o)-c),-.9,.9):z>0&&!d&&(X=.3*Math.sin(y*1.9)),i.look=_(i.look,X,5,f),i.x=n.x+t,i.z=n.z+.056*t+o,i.yaw=c,i}function g(s){if(!s)return!1;var r=s.x-n.x,d=s.z-n.z-.056*r;return Math.hypot(r-t,d-o)>st?!1:(e=l+ft,!0)}return{tick:u,horn:g}},window.createStreetDog=function(n,i){if(window.offlineAssets&&!window.offlineAssets["models/gali-dog.glb"])return null;var t,o,c,x=!1,z=0;function T(e){var v=window.THREE;o=nt(e);var h=e,M=e.getObjectByName("Ladoo");M&&(M.name="LadooRig"),h.traverse(function(g){g.isSkinnedMesh&&(g.receiveShadow=!0)}),h.name="Ladoo",h.userData.rayIgnore=!0,h.visible=!1;var u=new v.Mesh(new v.PlaneGeometry(.72,1.23).rotateX(-N/2),i.materials.blob);u.position.y=.014,h.add(u),n.add(h),t=h}function l(e,v,h,M){var u=i.delhi?.spawn;if(u){var g=v.x-u.x-20,s=v.z-u.z-1;if(g*g+s*s>2304){t&&(t.visible=!1),z=0;return}if(!t){if(x||++z!==3||!window.loadModel)return;x=!0,c=window.createDogPatrol(u),Promise.resolve(window.galiFirstStreet).then(function(){return window.loadModel("gali-dog")}).then(T).catch(function(){x=!1});return}var r=c.tick(e,v,h,M);t.visible=!0,t.position.set(r.x,0,r.z),t.rotation.y=r.yaw,o(h?e*.45:e,r.step,r.run,r.attention,r.look)}}return l.horn=function(e){t?.visible&&c.horn(e)},l}})();

;
(function(){"use strict";var a=window.THREE;if(!a)return;var z=new a.MeshStandardMaterial({color:12161104,metalness:.52,roughness:.42}),F=new WeakMap,Q=new a.Vector3(0,0,1);function P(n){var o=[],t=[];n.forEach(function(c){var s=c.geometry.clone();s.applyMatrix4(c.matrix),s.attributes.normal||s.computeVertexNormals();for(var r=s.index?s.toNonIndexed():s,i=r.attributes.position.array,v=r.attributes.normal.array,f=0;f<i.length;f++)o.push(i[f]);for(var u=0;u<v.length;u++)t.push(v[u]);r!==s&&r.dispose(),s.dispose()});var e=new a.BufferGeometry;return e.setAttribute("position",new a.Float32BufferAttribute(o,3)),e.setAttribute("normal",new a.Float32BufferAttribute(t,3)),e.computeBoundingSphere(),e}function M(n,o,t,e,c,s,r,i,v,f){var u=new a.Euler(c||0,s||0,r||0),h=new a.Quaternion().setFromEuler(u),l=new a.Matrix4().compose(new a.Vector3(o||0,t||0,e||0),h,new a.Vector3(i===void 0?1:i,v===void 0?1:v,f===void 0?1:f));return{geometry:n,matrix:l}}function B(n){var o=0,t=!1;return(n.geos||[]).forEach(function(e){var c=e.g&&e.g.attributes.position?e.g.attributes.position.count:0;o+=c;var s=Array.isArray(e.src)?e.src:[e.src];s.forEach(function(r){r&&(r.map||r.normalMap||r.roughnessMap)&&(t=!0)})}),t&&o>1e3}function W(n){for(var o=n.H,t=n.bones[5].pos,e=[],c=0;c<2;c++){var s=c===0?1:-1,r=1/0,i=null;if(n.geos.forEach(function(v){for(var f=v.g.attributes.position.array,u=0;u<f.length;u+=3){var h=f[u],l=f[u+1],p=f[u+2],d=Math.hypot(h-s*.049*o,l-t.y-.006*o,p-t.z-.016*o);d<r&&(r=d,i={x:h,y:l,z:p,span:Math.abs(h)})}}),!i||r>.018*o)return null;e.push(i)}return e}function _(n,o,t){var e=[],c=o.el+(o.len-o.el)*.72,s=.03*n.H;return n.geos.forEach(function(r){var i=r.g,v=i.attributes.position.array,f=i.attributes.skinIndex,u=i.attributes.skinWeight;if(!(!f||!u))for(var h=0;h<v.length;h+=3){for(var l=h/3,p=0,d=0;d<4;d++)f.array[l*4+d]===t&&(p+=u.array[l*4+d]);if(!(p<.5)){var y=v[h]-o.S.x,x=v[h+1]-o.S.y,S=v[h+2]-o.S.z,b=y*o.d.x+x*o.d.y+S*o.d.z;if(!(Math.abs(b-c)>s)){var g=y*y+x*x+S*S-b*b;g>0&&e.push({r:Math.sqrt(g),d:Math.abs(b-c)})}}}}),e.length<8?0:(e.sort(function(r,i){return r.d-i.d}),e=e.slice(0,Math.min(160,e.length)).map(function(r){return r.r}).sort(function(r,i){return r-i}),e[Math.floor(e.length*.68)])}function q(n){if(![1,2,4].includes(n.idx)||!B(n)||!n.bones||n.bones.length<10)return null;var o=W(n);if(!o)return null;for(var t=n.H,e=n.bones[5].pos,c=n.idx===2?[]:o.map(function(g){var m=[],N=new a.Vector3(g.x,g.y,g.z).sub(e),E=Math.min(.008*t,Math.max(.0045*t,g.span*.085)),w=88e-5*t,G=(n.idx===1?.024:.018)*t;m.push(M(new a.SphereGeometry(w*2.4,8,6))),m.push(M(new a.TorusGeometry(E,w,6,18),0,-E,0,0,Math.PI/2,0)),m.push(M(new a.CylinderGeometry(w*.62,w*.48,G,6),0,-2*E-G/2)),m.push(M(new a.SphereGeometry(w*1.8,8,6),0,-2*E-G*.45));var V=-2*E-G,A=w*(n.idx===4?3.5:5.4);m.push(M(new a.SphereGeometry(A,12,5,0,Math.PI*2,0,Math.PI/2),0,V)),m.push(M(new a.TorusGeometry(A,w*.6,5,12),0,V,0,Math.PI/2));for(var H=0;H<7;H++){var U=H*Math.PI*2/7;m.push(M(new a.SphereGeometry(w,6,4),Math.cos(U)*A,V-w*1.4,Math.sin(U)*A))}var R=P(m);return m.forEach(function(X){X.geometry.dispose()}),{pivot:N,geo:R}}),s=[null,null],r=0;r<2;r++){var i=n.arms[r],v=r===0?7:9,f=_(n,i,v);if(!(!f||!isFinite(f))){for(var u=[],h=new a.Quaternion().setFromUnitVectors(Q,i.d),l=Math.max(.026,(i.len-i.el)*.72),p=a.MathUtils.clamp(f*1.035,.026,.048),d=Math.min(p*.055,.00145*t),y=0;y<4;y++){var x=new a.TorusGeometry(p,d,4,12),S=i.d.clone().multiplyScalar(l+(y-1.5)*.0045*t),b=new a.Matrix4().compose(S,h,new a.Vector3(1,1,1));u.push({geometry:x,matrix:b})}s[r]=P(u),u.forEach(function(g){g.geometry.dispose()})}}return{earrings:c,bangles:s}}var I=new a.Vector3,T=new a.Quaternion;function D(n,o){var t=new Float32Array(4);return function(e,c,s){if(!(e<=0)){n.getWorldQuaternion(T).invert(),I.set(-c*Math.sin(s),-9.81,c*Math.cos(s)).normalize().applyQuaternion(T);for(var r=a.MathUtils.clamp(-I.z,-.48,.48),i=a.MathUtils.clamp(I.x,-.38,.38),v=Math.ceil(e/.012),f=e/v,u=0;u<2;u++){var h=o.children[u].rotation,l=u*2;if(e>.2){t[l]=t[l+1]=0,h.set(r,0,i);continue}for(var p=u?162:177,d=0;d<v;d++)t[l]+=f*(p*(r-h.x)-10*t[l]),t[l+1]+=f*(p*(i-h.z)-10*t[l+1]),h.x=a.MathUtils.clamp(h.x+f*t[l],-.62,.62),h.z=a.MathUtils.clamp(h.z+f*t[l+1],-.45,.45)}}}}window.dressResident=function(n,o){if(!n||!o||!n.bones||n._fineryApplied)return null;var t=F.get(o);if(t===void 0&&(t=q(o),F.set(o,t||null)),!t)return null;var e=new a.Group;e.name="resident:earrings",t.earrings.forEach(function(s){var r=new a.Mesh(s.geo,z);r.name="resident:pendant",r.receiveShadow=!0,r.position.copy(s.pivot),e.add(r)}),e.children.length&&(n.bones[5].add(e),n.updatePendants=D(n.bones[5],e),n.earrings=e);var c=[];return t.bangles.forEach(function(s,r){if(s){var i=new a.Mesh(s,z);i.name="resident:bangles",i.castShadow=!1,i.receiveShadow=!0,n.bones[r===0?7:9].add(i),c.push(i)}}),n._fineryApplied=!0,{earrings:e,bangles:c}}})();

;
(function(){"use strict";var x=window.THREE,K=new WeakMap;if(!x)return;var k=[[0,69,-.29,57,.23],[-15,78,.19,77,.46],[1,67,.01,67,.38],[-29,83,-.58,47,.35],[-7,72,.26,72,.47],null,[-7,76,.62,47,.3],[-80,82,.54,48,.32]];function j(l,n){var u=161,M=40,z=80,h=new Float32Array(u*u),r=1600/l.H;l.geos.forEach(function(b){for(var w=b.g,m=w.attributes.position,e=w.index&&w.index.array,d=new Array(m.count),a=0;a<m.count;a++){var s=m.getY(a)*r-1483;if(!(s<-95)){var f=m.getX(a)*r,o=m.getZ(a)*r-n,A=Math.hypot(f,o),g=M*Math.atan2(A,s)/Math.max(A,1e-4);d[a]={x:z+g*f,z:z+g*o,r:Math.hypot(A,s)}}}for(a=0;a<(e?e.length:m.count);a+=3){var t=d[e?e[a]:a],c=d[e?e[a+1]:a+1],v=d[e?e[a+2]:a+2];if(!(!t||!c||!v)){var P=c.x-t.x,C=c.z-t.z,R=v.x-t.x,T=v.z-t.z,H=P*T-C*R;if(!(Math.abs(H)<1e-6))for(var N=Math.max(0,Math.ceil(Math.min(t.x,c.x,v.x))),D=Math.min(u-1,Math.max(t.x,c.x,v.x)),W=Math.max(0,Math.ceil(Math.min(t.z,c.z,v.z))),X=Math.min(u-1,Math.max(t.z,c.z,v.z)),S=W;S<=X;S++)for(var V=N;V<=D;V++){var I=((V-t.x)*T-(S-t.z)*R)/H,E=(P*(S-t.z)-C*(V-t.x))/H;if(!(I<-1e-5||E<-1e-5||I+E>1.00001)){var i=V+u*S;h[i]=Math.max(h[i],t.r+I*(c.r-t.r)+E*(v.r-t.r))}}}}});var F=new x.Vector3(0,1483,n).multiplyScalar(1/r).sub(l.bones[5].pos);return function(b,w,m){var e=z+b*M,d=z+w*M,a=Math.floor(e),s=Math.floor(d),f=a+u*s,o=e-a,A=d-s,g=Math.hypot(b,w),t=(h[f]*(1-o)+h[f+1]*o)*(1-A)+(h[f+u]*(1-o)+h[f+u+1]*o)*A;if(!(t>55&&t<175))return null;var c=Math.sin(g)/Math.max(1e-7,g),v=new x.Vector3(b*c,Math.cos(g),w*c);return{p:F.clone().addScaledVector(v,(t+m)/r),n:v}}}function rr(l,n){var u=j(l,n[0]),M=l.idx,z=l.H/1600,h=7191+M*997;function r(){return h=Math.imul(h,1664525)+1013904223>>>0,h/4294967296}for(var F=[],b=[],w=[],m=[],e=M===1||M===2||M===4,d=0;d<320;d++){for(var a=d%10===0,s=18,f=[],o=((d+r())/160-1)*(e?1.34:1.18),A=o<n[2]?-1:1,g=Math.min(1,Math.abs(o)/1.28),t=n[1]+n[3]*Math.pow(g,e?2.25:3.45),c=t+1.6*Math.sin(9*o+M)+3*r()-(e?6:10),v=Math.atan2(96,133-c),P=Math.sin(o)*v,C=Math.cos(o)*v,R=Math.min(1,.08+Math.abs(o-n[2])*3.5),T=n[4]*A*(.68+.31*r())*R-n[2]*.55,H=-.93-r()*.72,N=a?.22+.51*r():.7+.3*r(),D=12*o+r()*.67,W=a?2.1+r()*3.8:1.05+r()*1.9,X=(a?.22+r()*.29:.38+r()*.76)*z,S=M===6&&r()<.23,V=S?.045+.06*r():(.009+.021*r())*(M===7?.72:1),I=.22+r()*.56,E=.08+r()*.07,i=0;i<=s;i++){var Y=i/s,y=Y*N,O=Math.sin(y*Math.PI),tr=P*(1-.66*y*y)+O*((1-.46*g*g)*T+.042*Math.sin(D+5*y)),nr=C*(1-y)+H*y+.028*Math.sin(D+7*y)*O,Q=Math.sin(Y*Math.PI),U=u(tr,nr,W*Math.pow(Q,.65)+.68-1.5*Math.pow(1-Q,16));if(!U)break;f.push(U)}if(f.length===s+1)for(i=0;i<=s;i++){for(var Z=f[i],er=f[Math.min(s,i+1)].p.clone().sub(f[Math.max(0,i-1)].p),_=new x.Vector3().crossVectors(Z.n,er).normalize(),$=.1+.9*Math.pow(Math.sin(i*Math.PI/s),.35),B=F.length/3,G=-1;G<=1;G+=2){var q=Z.p.clone().addScaledVector(_,G*X*$),J=Z.n.clone().addScaledVector(_,G*.56).normalize();F.push(q.x,q.y,q.z),b.push(J.x,J.y,J.z);var or=Math.exp(-Math.pow((Y-I)/E,2))*.18,L=V*(.7+.3*$+or);w.push(L*1.12,L*.94,L*.78)}i&&m.push(B-2,B,B-1,B-1,B,B+1)}}if(!m.length)return null;var p=new x.BufferGeometry;return p.setAttribute("position",new x.Float32BufferAttribute(F,3)),p.setAttribute("normal",new x.Float32BufferAttribute(b,3)),p.setAttribute("color",new x.Float32BufferAttribute(w,3)),p.setIndex(m),p.computeBoundingSphere(),p}var ar=new x.MeshStandardMaterial({vertexColors:!0,roughness:.76,side:x.DoubleSide});window.groomResident=function(l,n){var u=k[n.idx];if(u){if(!K.has(n)){var M=n.geos.some(function(r){return r.g.attributes.position.count>1e3});K.set(n,M?rr(n,u):null)}var z=K.get(n);if(z){var h=l.groom=new x.Mesh(z,ar);h.name="crown",h.receiveShadow=!0,l.bones[5].add(h)}}}})();

;
(function(){"use strict";var s=window.THREE;if(!s)return;var P=new WeakMap,D=new s.Vector3(0,1,0),O=[new s.MeshStandardMaterial({color:9268798,metalness:.72,roughness:.29}),new s.MeshStandardMaterial({color:2170652,metalness:.04,roughness:.42}),new s.MeshStandardMaterial({color:5847847,metalness:.08,roughness:.35})],J=[new s.MeshStandardMaterial({color:8557982,roughness:.2,transparent:!0,opacity:.12,depthWrite:!1}),new s.MeshStandardMaterial({color:9476764,roughness:.26,transparent:!0,opacity:.14,depthWrite:!1}),new s.MeshStandardMaterial({color:4795935,roughness:.24,transparent:!0,opacity:.58,depthWrite:!1})],K=new s.MeshBasicMaterial({color:15918798,transparent:!0,opacity:.16,depthWrite:!1,side:s.DoubleSide});function $(a,t,o){if(!a||!t||!Array.isArray(t.geos)||!t.bones||!a.bones||!a.U||!a.U.fu||!a.U.fu.A||!a.U.fu.B||o<=1)return null;var r=Y((t.idx||0)*8191+o*127);if(o!==2&&r>.28)return null;var n=Y((t.idx||0)*1291+o*4099+991),e=o===2?(t.idx||0)%3:Math.floor(n*3),u=P.get(t);if(u||(u=Object.create(null),P.set(t,u)),u[e]||(u[e]=j(t,a.U.fu,e)),!u[e])return null;var f=new s.Group;f.name="spectacles";var c=new s.Mesh(u[e].frames,O[e]),d=new s.Mesh(u[e].lenses,J[e]),m=new s.Mesh(u[e].glints,K);return[c,d,m].forEach(function(i){i.castShadow=!1,i.receiveShadow=!0,f.add(i)}),a.bones[5].add(f),a.spectacles=f,f}function j(a,t,o){for(var r=a.H,n=a.bones[5].pos,e=t.A.value,u=t.B.value,f=(1616-e.x)*r/1600,c=[(e.y-160)*r/1600,(e.z-160)*r/1600],d=u.z*r/1600,m=u.w*r/1600,i=[],h=0;h<2;h++){var z=c[h],y=X(a,z,f,r);if(!y)return null;i.push({x:z-n.x,y:f-n.y,z:y.z-n.z})}var v=[-1,1].map(function(M){return H(a,M,f,n,r)});if(!v[0]||!v[1])return null;var l=d*(o===0?1.4:1.67),g=m*(o===1?2.66:3.01),w=(o===1?.00142:.00105)*r,p=[],q=[],C=[],_=X(a,0,f,r),A=Math.max(i[0].z,i[1].z)+.008*r,re=Math.max(A+.003*r,_?_.z-n.z+.002*r:A);i.forEach(function(M,G){var S=A,b=M.x,T=M.y,x;if(o===0){var N=new s.TorusGeometry(l,w,6,32);p.push(E(N,b,T,S+.001*r,0,0,0,1,g/l,1)),x=new s.CircleGeometry(l,32),x.scale(1,g/l,1)}else{var Z=g*(o===1?.55:.89),ue=ee(l,g,Z,o===1?.865:.902),ie=new s.ExtrudeGeometry(ue,{depth:w,bevelEnabled:!1,curveSegments:6});p.push(E(ie,b,T,S+2e-4*r));var k=new s.Shape;B(k,-l,-g,l,g,Z),x=new s.ShapeGeometry(k,6)}q.push(E(x,b,T,S));var fe=new s.PlaneGeometry(l*.22,g*.11);C.push(E(fe,b-l*.22,T+g*.25,S+.003*r,0,0,-.62))});for(var F=A+8e-4*r,ae=(i[0].x+i[1].x)*.5,ne=(i[1].x-i[0].x)/2-l*.965,I,U=-3;U<=3;U++){var R=U/3,L=1-R*R,Q={x:ae+ne*R,y:i[0].y+g*(.08+.19*L),z:F+(re-F)*L};I&&V(p,I,Q,w,o),I=Q}[0,1].forEach(function(M){var G=i[M],S=M===0?-1:1,b=v[M],T={x:G.x+S*l*.96,y:G.y+g*.22,z:F},x={x:G.x+S*l*1.26,y:G.y+g*.22,z:A-.003*r};V(p,T,x,w*(o===1?1:.9),o),V(p,x,{x:b.x-n.x,y:b.y-n.y,z:b.z-n.z},w*.76,o);var N=new s.SphereGeometry(w*1.65,8,6);p.push(E(N,x.x,x.y,x.z))});var te=W(p),oe=W(q),se=W(C);return p.concat(q,C).forEach(function(M){M.geometry.dispose()}),{frames:te,lenses:oe,glints:se}}function X(a,t,o,r){var n=[];if(a.geos.forEach(function(u){var f=u.g,c=f.attributes.position.array,d=f.attributes.skinIndex,m=f.attributes.skinWeight;if(!(!d||!m))for(var i=0;i<c.length;i+=3){for(var h=i/3,z=0,y=0;y<4;y++)d.array[h*4+y]===5&&(z+=m.array[h*4+y]);var v=(c[i]-t)/r,l=(c[i+1]-o)/r;z<.35||Math.abs(v)>.018||Math.abs(l)>.016||n.push({x:c[i],y:c[i+1],z:c[i+2],score:v*v/.018/.018+l*l/.016/.016})}}),!n.length)return null;n.sort(function(u,f){return u.score-f.score||f.z-u.z});var e=n.filter(function(u){return u.score<n[0].score+.18});return e.sort(function(u,f){return f.z-u.z}),e[0]}function H(a,t,o,r,n){var e=1/0,u=null,f=t*.049*n,c=o-.006*n,d=r.z+.016*n;return a.geos.forEach(function(m){var i=m.g,h=i.attributes.position.array,z=i.attributes.skinIndex,y=i.attributes.skinWeight;if(!(!z||!y))for(var v=0;v<h.length;v+=3){for(var l=v/3,g=0,w=0;w<4;w++)z.array[l*4+w]===5&&(g+=y.array[l*4+w]);if(!(g<.35||h[v]*t<.032*n)){var p=Math.hypot((h[v]-f)/n,(h[v+1]-c)/n,(h[v+2]-d)/n);p<e&&(e=p,u={x:h[v],y:h[v+1],z:h[v+2]})}}}),e<.032?u:null}function ee(a,t,o,r){var n=new s.Shape;B(n,-a,-t,a,t,o);var e=new s.Path;return B(e,-a*r,-t*r,a*r,t*r,o*.7),n.holes.push(e),n}function B(a,t,o,r,n,e){a.moveTo(t+e,o),a.lineTo(r-e,o),a.quadraticCurveTo(r,o,r,o+e),a.lineTo(r,n-e),a.quadraticCurveTo(r,n,r-e,n),a.lineTo(t+e,n),a.quadraticCurveTo(t,n,t,n-e),a.lineTo(t,o+e),a.quadraticCurveTo(t,o,t+e,o),a.closePath()}function V(a,t,o,r,n){var e=new s.Vector3(t.x,t.y,t.z),u=new s.Vector3(o.x,o.y,o.z),f=u.clone().sub(e),c=f.length();if(!(c<1e-5)){var d=new s.CylinderGeometry(r*(n===1?1.15:.92),r,c,n===1?8:6,1,!1),m=new s.Quaternion().setFromUnitVectors(D,f.normalize()),i=new s.Matrix4().compose(e.add(u).multiplyScalar(.5),m,new s.Vector3(1,1,1));a.push({geometry:d,matrix:i})}}function E(a,t,o,r,n,e,u,f,c,d){var m=new s.Euler(n||0,e||0,u||0),i=new s.Quaternion().setFromEuler(m),h=new s.Matrix4().compose(new s.Vector3(t||0,o||0,r||0),i,new s.Vector3(f===void 0?1:f,c===void 0?1:c,d===void 0?1:d));return{geometry:a,matrix:h}}function W(a){var t=[],o=[];a.forEach(function(n){var e=n.geometry.clone();e.applyMatrix4(n.matrix),e.attributes.normal||e.computeVertexNormals();for(var u=e.index?e.toNonIndexed():e,f=u.attributes.position.array,c=u.attributes.normal.array,d=0;d<f.length;d++)t.push(f[d]);for(var m=0;m<c.length;m++)o.push(c[m]);u!==e&&u.dispose(),e.dispose()});var r=new s.BufferGeometry;return r.setAttribute("position",new s.Float32BufferAttribute(t,3)),r.setAttribute("normal",new s.Float32BufferAttribute(o,3)),r.computeBoundingSphere(),r}function Y(a){var t=Math.sin(a*12.9898+78.233)*43758.5453;return t-Math.floor(t)}window.fitSpectacles=$})();

;
(function(){"use strict";window.createStreetReactions=function(g,L,E,C){var i=window.THREE;if(!i||!g||!E)return null;L=L||{},C=C||{x:0,y:0,z:0};var d=48,v=[],T=0,U=0,y=0,m=new i.Raycaster,P=new i.Vector2(0,0),b=[],O=new i.Vector3,V=new i.Vector3(0,1,0),M=window.matchMedia?window.matchMedia("(prefers-reduced-motion: reduce)"):null,x=new i.Group;x.name="street-reactions:effects",g.add(x);for(var z=[14918468,15259048,7383450,13659479,12109003],f=new i.BufferGeometry,l=new Float32Array(d*3),k=new Float32Array(d*3),S=0;S<d;S++)l[S*3+1]=-1e4;f.setAttribute("position",new i.BufferAttribute(l,3)),f.setAttribute("color",new i.BufferAttribute(k,3));var B=new i.Points(f,new i.PointsMaterial({size:.075,vertexColors:!0,transparent:!0,opacity:.9,depthWrite:!1,sizeAttenuation:!0}));B.name="street-reactions:flecks",B.frustumCulled=!1,x.add(B);for(var p=[],q=new i.CircleGeometry(1,12),j=0;j<8;j++){var N=new i.MeshBasicMaterial({color:j%2?5326909:9728843,transparent:!0,opacity:0,depthWrite:!1,side:i.DoubleSide}),w=new i.Mesh(q,N);w.name="street-reactions:mark",w.visible=!1,w.renderOrder=3,x.add(w),p.push({mesh:w,life:0,max:0})}var c=new i.PointLight(16761197,0,4,2);c.name="street-reactions:glow",x.add(c);var h=0,s=null,A=null;function K(e){for(var t=e;t;t=t.parent)if(t.visible===!1)return!0;return!1}function X(e){if(e.isPoints||e.isLine||e.isSprite)return!0;for(var t=e;t&&t!==g;t=t.parent){var r=String(t.name||"").toLowerCase(),a=t.userData||{};if(/street-reactions|combat:|resident:|person:|people:|shadow|sky|bird|sun|headlight|cockpit|weapon|bullet|rocket|projectile/.test(r)||r==="people"||r.startsWith("horde:")||t===x||t===C||a.person||a.combatEffect||a.isPlayer||a.rayIgnore||t.material&&t.material.transparent&&/shadow|blob/i.test(r))return!0}return!1}function J(){var e=[];return g.traverse(function(t){t&&t.isMesh&&!X(t)&&!K(t)&&t.geometry&&t.geometry.attributes&&t.geometry.attributes.position&&e.push(t)}),e}function F(e,t){var r=J();return m.setFromCamera(P.set(0,0),E),m.near=.08,m.far=Math.max(.1,Math.min(120,+e||4)),b.length=0,m.intersectObjects(r,!1,b),t&&!b.length&&(m.setFromCamera(P.set(0,-.32),E),m.intersectObjects(r,!1,b)),b.length?b[0]:null}function Q(e){return e.point||O.setFromMatrixPosition(e.object.matrixWorld)}function I(e,t,r,a){if(!(M&&M.matches)){for(var o=Math.min(t,d-v.length),n=0;n<o;n++){var u=T++%d,D=new i.Color(a?a[n%a.length]:z[(y+n)%z.length]);l[u*3]=e.x,l[u*3+1]=e.y,l[u*3+2]=e.z,k[u*3]=D.r,k[u*3+1]=D.g,k[u*3+2]=D.b,v.push({i:u,life:.32+n%4*.08,max:.56,vx:(Math.random()-.5)*r,vy:.3+Math.random()*r*.7,vz:(Math.random()-.5)*r})}f.attributes.position.needsUpdate=!0,f.attributes.color.needsUpdate=!0,f.setDrawRange(0,d)}}function W(e,t,r,a){if(!(M&&M.matches)){var o=p[U++%p.length];o.life=o.max=a||3.5,o.mesh.visible=!0,o.mesh.position.copy(e).addScaledVector(t,.008),o.mesh.quaternion.setFromUnitVectors(new i.Vector3(0,0,1),t),o.mesh.scale.setScalar(r||.11),o.mesh.material.opacity=.22}}function Y(e){for(var t=[],r=e;r&&r!==g;r=r.parent)r.name&&t.push(String(r.name).toLowerCase());var a=t.join(" ");return/rickshaw|auto|scooter|bike|vehicle|cart/.test(a)?"vehicle":/poster|blade-sign|sign|shop|stall|cloth|garment|market/.test(a)?"stall":/drum|barrel|crate|prop|roadworks|debris|ground|road|world:ground/.test(a)?"street":/landmark|building|facade|wall|room|roof/.test(a)?"building":"street"}function Z(e){return e==="vehicle"?"a parked ride":e==="stall"?"a market stall":e==="building"?"the old facade":"the street"}function _(e,t,r){var a=Z(e),o=r||(e==="vehicle"?"The loose lamp housing gives a soft rattle.":e==="stall"?"A few scraps flutter in the lane.":e==="building"?"Dust shakes free from the masonry.":"The surface answers with a dry scuff.");if(typeof window.streetEvent=="function")try{window.streetEvent("interact",a,o)}catch{}}function G(e,t){if(!e||!e.object)return null;var r=Q(e).clone(),a=e.face?e.face.normal.clone().transformDirection(e.object.matrixWorld):V.clone();if(e.face&&e.instanceId!=null){var o=new i.Matrix4;e.object.getMatrixAt(e.instanceId,o),a.copy(e.face.normal).transformDirection(o.premultiply(e.object.matrixWorld))}var n=Y(e.object),u=n==="stall"?[13659479,14918468,7383450]:n==="vehicle"?[12109003,14918468]:z;return I(r,n==="stall"?9:t==="pulse"?6:4,n==="vehicle"?2.2:1.5,u),W(r,a,t==="pulse"?.16:.1,t==="pulse"?2.8:4.2),c.position.copy(r).addScaledVector(a,.12),c.color.setHex(n==="vehicle"?16765306:n==="stall"?16750702:14333821),c.intensity=n==="vehicle"?2.8:1.7,h=.2,t==="use"&&_(n,r),y++,{x:r.x,y:r.y,z:r.z}}function H(){var e=document.getElementById("fr");if(e&&(A||(A=document.createElement("style"),A.textContent="#fr-interact{display:none;position:absolute;z-index:18;right:calc(var(--sr) + var(--pad));bottom:calc(var(--sb) + var(--pad) + 96px);align-items:center;gap:6px;height:32px;padding:0 10px 0 5px;border:1px solid rgba(245,238,224,.24);border-radius:16px;background:rgba(9,11,14,.72);color:#f5eee0;font:inherit;cursor:pointer;touch-action:none}#fr-interact .k{min-width:24px;height:24px;display:grid;place-items:center;border-radius:12px;background:rgba(245,238,224,.15);font-size:11px}body[data-mode=free][data-screen=play]:not(.fr-lane) #fr-interact{display:flex}body.touch #fr-interact{right:calc(var(--sr) + var(--pad));bottom:calc(var(--sb) + var(--pad) + clamp(68px,13vmin,92px) + 62px);height:46px;width:74px;justify-content:center;border-radius:23px;background:rgba(9,11,14,.76)}@media(prefers-reduced-motion:reduce){#fr-interact{transition:none}}",document.head.appendChild(A)),s=e.querySelector("#fr-interact"),!s)){let t=function(){document.body.getAttribute("data-screen")==="play"&&(window.input?window.input("interact"):R())};s=document.createElement("button"),s.id="fr-interact",s.type="button",s.setAttribute("aria-keyshortcuts","B"),s.setAttribute("aria-label","Interact"),s.title="Interact (B)",s.innerHTML='<span class="k">B</span><span>Interact</span>',e.appendChild(s),s.addEventListener("pointerdown",function(r){r.preventDefault(),r.stopPropagation(),t()}),s.addEventListener("click",function(r){r.preventDefault(),r.detail||t()})}}function R(){H();var e=F(4.2,!0);return e?G(e,"use"):(typeof window.streetEvent=="function"&&window.streetEvent("interact","Nearby","Nothing within arm\u2019s reach."),null)}function $(e){var t=F(e);return t?G(t,"pulse"):null}function ee(e,t,r){var a=new i.Vector3(+e||0,+t||0,+r||0);I(a,12,2.8,[14918468,15259048,13659479]),W(a,V,.22,2.4),c.position.copy(a),c.color.setHex(16756053),c.intensity=3,h=.24,y++}function te(e){e=Math.max(0,Math.min(.1,+e||0));for(var t=v.length-1;t>=0;t--){var r=v[t],a=r.i*3;if(r.life-=e,r.life<=0){l[a+1]=-1e4,v.splice(t,1);continue}r.vy-=3.8*e,l[a]+=r.vx*e,l[a+1]+=r.vy*e,l[a+2]+=r.vz*e}f.attributes.position.needsUpdate=!0;for(var o=0;o<p.length;o++)if(p[o].life>0){var n=p[o];n.life-=e,n.mesh.material.opacity=Math.max(0,.22*n.life/n.max),n.life<=0&&(n.mesh.visible=!1)}h=Math.max(0,h-e),c.intensity=h?3*h/.24:0}function re(){v.length=0,h=0,c.intensity=0,p.forEach(function(t){t.life=0,t.mesh.visible=!1,t.mesh.material.opacity=0});for(var e=0;e<d;e++)l[e*3+1]=-1e4;f.attributes.position.needsUpdate=!0}return H(),{use:R,pulse:$,burst:ee,update:te,reset:re,get count(){return y}}}})();

;
(function(){"use strict";var I=window.THREE;if(!I)return;var b=null,m=1824,p=1024,y=384,H=[{hi:"\u092C\u0928\u093E\u0930\u0938\u0940 \u0938\u093E\u0921\u093C\u0940 \u0918\u0930",en:"BANARASI SARI GHAR",sub:"BENARAS WEAVES \xB7 SINCE 1978",kind:"sari",p:["#27483f","#d9b96d","#a94d3b","#e9dbb6"]},{hi:"\u0928\u0942\u0930 \u091A\u093E\u092F \u0918\u0930",en:"NOOR CHAI GHAR",sub:"KADAK CHAI \xB7 FRESH EVERY DAY",kind:"chai",p:["#6b382d","#e1bf70","#27493d","#f1dfb9"]},{hi:"\u0915\u093F\u0936\u0928 \u092E\u093F\u0937\u094D\u0920\u093E\u0928 \u092D\u0902\u0921\u093E\u0930",en:"KISHAN MITHAI BHANDAR",sub:"DESI GHEE \xB7 PURANI DILLI",kind:"mithai",p:["#873e47","#e8c878","#355341","#f3e5c2"]},{hi:"\u0909\u0930\u094D\u0926\u0942 \u0915\u093F\u0924\u093E\u092C \u092E\u0939\u0932",en:"URDU KITAB MAHAL",sub:"HINDI \xB7 URDU \xB7 HINDUSTANI",kind:"books",p:["#27465d","#d8bb77","#a55340","#efe1c1"]},{hi:"\u092E\u094B\u0930 \u091B\u093E\u092A \u0935\u0938\u094D\u0924\u094D\u0930\u093E\u0932\u092F",en:"MOR CHHAP VASTRALAYA",sub:"COTTON \xB7 BLOCK PRINT \xB7 HANDLOOM",kind:"textile",p:["#53643a","#e1c171","#8b4940","#f2e1bd"]},{hi:"\u0936\u0917\u0941\u0928 \u0938\u093F\u0932\u094D\u0915\u094D\u0938",en:"SHAGUN WEDDING SILKS",sub:"RESHAM \xB7 ZARI \xB7 SHAADI COLLECTION",kind:"wedding",p:["#73334c","#e4bd65","#29705e","#f4e1bc"]},{hi:"\u092A\u0941\u0930\u093E\u0928\u0940 \u0926\u093F\u0932\u094D\u0932\u0940 \u092E\u0938\u093E\u0932\u093E",en:"PURANI DILLI MASALA",sub:"KHUSHBOO HAR DIBBE MEIN",kind:"spice",p:["#87462d","#e5bd67","#3c5b3d","#f3dfb4"]},{hi:"\u0907\u092E\u0930\u0924\u0940 \u0935\u093E\u0932\u0940 \u0917\u0932\u0940",en:"IMARTI WALI GALI",sub:"JALEBI \xB7 IMARTI \xB7 GARMA GARAM",kind:"sweet",p:["#6e3d69","#edc76d","#b34e32","#f4e4c4"]}];function M(e,o){var r=new I.Color(e);return r.offsetHSL(0,0,o),"#"+r.getHexString()}function E(e,o,r,h,n,f,d){e.save(),e.translate(o,r),e.rotate(d||0),e.lineJoin="round",e.strokeStyle=n,e.fillStyle=f,e.lineWidth=5;for(var v=0;v<8;v++)e.save(),e.rotate(v*Math.PI/4),e.beginPath(),e.ellipse(0,-h*.58,h*.18,h*.43,0,0,Math.PI*2),e.fill(),e.stroke(),e.restore();e.beginPath(),e.arc(0,0,h*.21,0,Math.PI*2),e.fillStyle=n,e.fill(),e.beginPath(),e.arc(0,0,h*.09,0,Math.PI*2),e.fillStyle=f,e.fill(),e.restore()}function L(e,o,r,h,n,f){if(e.save(),e.translate(r,h),e.lineWidth=10,e.lineCap="round",e.lineJoin="round",e.strokeStyle=n,e.fillStyle=f,o==="sari")e.fillRect(-100,-66,146,37),e.fillStyle=n,e.fillRect(-79,-20,155,35),e.fillStyle=f,e.fillRect(-99,25,147,37),e.strokeStyle=n,e.beginPath(),e.moveTo(46,-64),e.bezierCurveTo(104,-14,5,17,58,67),e.stroke(),e.setLineDash([7,9]),e.lineWidth=4,e.beginPath(),e.moveTo(-97,69),e.lineTo(52,69),e.stroke(),e.setLineDash([]);else if(o==="wedding"){e.beginPath(),e.moveTo(-45,-28),e.quadraticCurveTo(-93,8,-62,53),e.quadraticCurveTo(0,82,62,53),e.quadraticCurveTo(93,8,45,-28),e.closePath(),e.fill(),e.stroke(),e.beginPath(),e.ellipse(0,-29,47,11,0,0,Math.PI*2),e.stroke(),e.fillStyle=n,e.fillRect(-35,-45,70,8),e.beginPath(),e.moveTo(-126,-61),e.quadraticCurveTo(0,-5,126,-61),e.stroke();for(var d=-5;d<=5;d++){var v=d*22,l=-48+Math.abs(d)*7;e.beginPath(),e.ellipse(v,l,10,21,d*.15,0,Math.PI*2),e.fill(),e.stroke()}e.beginPath(),e.arc(0,-72,13,0,Math.PI*2),e.fillStyle=f,e.fill(),e.stroke()}else if(o==="textile"){e.strokeRect(-94,-70,188,144),e.lineWidth=5;for(var a=-3;a<=3;a++)e.beginPath(),e.moveTo(a*22,-61),e.lineTo(a*22,63),e.stroke();for(var i=-2;i<=2;i++)e.beginPath(),e.moveTo(-82,i*22),e.lineTo(82,i*22),e.stroke();e.fillStyle=f,e.beginPath(),e.moveTo(-53,9),e.lineTo(48,-14),e.lineTo(61,-3),e.lineTo(-40,19),e.closePath(),e.fill(),e.stroke()}else if(o==="chai"){e.beginPath(),e.moveTo(-80,-49),e.lineTo(61,-49),e.lineTo(48,48),e.quadraticCurveTo(-10,68,-67,48),e.closePath(),e.fill(),e.stroke(),e.beginPath(),e.moveTo(58,-22),e.quadraticCurveTo(112,-23,99,17),e.quadraticCurveTo(91,37,52,24),e.stroke(),e.beginPath(),e.moveTo(-70,-60),e.quadraticCurveTo(-10,-80,52,-60),e.stroke();for(var T=0;T<3;T++)e.beginPath(),e.moveTo(-36+T*32,-76),e.bezierCurveTo(-51+T*30,-102,-12+T*34,-111,-26+T*31,-133),e.stroke()}else if(o==="mithai"){e.beginPath(),e.moveTo(-94,-39),e.lineTo(85,-39),e.lineTo(70,54),e.lineTo(-78,54),e.closePath(),e.fill(),e.stroke(),e.strokeStyle=n,e.lineWidth=6,e.beginPath(),e.moveTo(-101,-39),e.quadraticCurveTo(-4,-73,91,-39),e.stroke();for(var s=0;s<3;s++)e.beginPath(),e.arc(-50+s*50,2,20,0,Math.PI*2),e.fillStyle=n,e.fill(),e.beginPath(),e.arc(-50+s*50,2,8,0,Math.PI*2),e.fillStyle=f,e.fill();E(e,0,-5,12,f,n,0)}else o==="sweet"?(e.beginPath(),e.ellipse(0,42,104,28,0,0,Math.PI*2),e.fill(),e.stroke(),e.beginPath(),e.ellipse(0,35,83,19,0,0,Math.PI*2),e.stroke(),e.beginPath(),e.moveTo(-5,14),e.bezierCurveTo(-67,20,-62,-55,0,-49),e.bezierCurveTo(57,-44,50,10,-2,7),e.bezierCurveTo(-35,5,-32,-28,-4,-29),e.bezierCurveTo(19,-29,17,-6,0,-7),e.stroke(),e.beginPath(),e.arc(0,-68,12,0,Math.PI*2),e.fillStyle=n,e.fill(),e.stroke()):o==="books"?(e.beginPath(),e.moveTo(0,-63),e.quadraticCurveTo(-58,-88,-101,-55),e.lineTo(-94,53),e.quadraticCurveTo(-48,28,0,62),e.quadraticCurveTo(48,28,94,53),e.lineTo(101,-55),e.quadraticCurveTo(58,-88,0,-63),e.closePath(),e.fill(),e.stroke(),e.beginPath(),e.moveTo(0,-57),e.lineTo(0,56),e.stroke(),[-1,1].forEach(function(g){for(var S=0;S<3;S++)e.beginPath(),e.moveTo(g*15,-33+S*28),e.quadraticCurveTo(g*49,-42+S*28,g*77,-32+S*28),e.stroke()})):o==="spice"&&(e.beginPath(),e.moveTo(-58,-40),e.lineTo(58,-40),e.lineTo(47,-19),e.lineTo(41,55),e.lineTo(-41,55),e.lineTo(-47,-19),e.closePath(),e.fill(),e.stroke(),e.fillStyle=n,e.fillRect(-62,-58,124,13),e.fillRect(-34,-76,68,14),e.beginPath(),e.moveTo(-8,27),e.bezierCurveTo(-73,8,-54,-35,-5,-12),e.bezierCurveTo(43,-61,71,-17,9,30),e.stroke(),e.beginPath(),e.moveTo(-2,22),e.lineTo(18,-5),e.stroke());e.restore()}function N(e,o,r){var h=Math.floor(r/2),n=r%2,f=n*p,d=h*y,v=p/m;e.save(),e.setTransform(v,0,0,1,f,d);var l=o.p,a=m,i=y,T=e.createLinearGradient(0,20,0,i-18);T.addColorStop(0,M(l[0],.12)),T.addColorStop(.48,l[0]),T.addColorStop(1,M(l[0],-.13)),e.fillStyle=T,e.fillRect(0,0,a,i);for(var s=0;s<72;s++){var g=(s*137+r*83)%a,S=(s*71+r*29)%i;e.fillStyle=s%5?"rgba(241,224,184,.035)":"rgba(20,18,14,.12)",e.fillRect(g,S,3+s%18,1+s%4)}e.save(),e.beginPath(),e.rect(15,15,a-30,i-30),e.clip(),e.strokeStyle="rgba(20,15,12,.36)",e.lineWidth=18,e.strokeRect(28,28,a-56,i-56),e.strokeStyle=l[1],e.lineWidth=9,e.strokeRect(32,31,a-64,i-62),e.strokeStyle=l[2],e.lineWidth=3,e.strokeRect(49,48,a-98,i-96),e.lineWidth=5,e.lineCap="square",[[61,61,1,1],[a-61,61,-1,1],[61,i-61,1,-1],[a-61,i-61,-1,-1]].forEach(function(u){e.beginPath(),e.moveTo(u[0],u[1]+u[3]*29),e.lineTo(u[0],u[1]),e.lineTo(u[0]+u[2]*29,u[1]),e.stroke()});var k=213,A=i/2;e.beginPath(),e.arc(k,A,132,0,Math.PI*2),e.fillStyle="rgba(12,10,9,.26)",e.fill(),e.lineWidth=12,e.strokeStyle=l[1],e.stroke(),e.beginPath(),e.arc(k,A,113,0,Math.PI*2),e.lineWidth=3,e.strokeStyle=l[2],e.stroke(),L(e,o.kind,k,A,l[1],l[2]),E(e,a-112,A,24,l[1],l[2],Math.PI/8),e.textAlign="center",e.textBaseline="middle",e.font='700 81px "Noto Sans Devanagari", "Nirmala UI", "Mangal", sans-serif',e.lineJoin="round",e.lineWidth=10,e.strokeStyle="rgba(13,12,10,.58)",e.strokeText(o.hi,1055,126,1470),e.fillStyle=l[3],e.shadowColor="rgba(12,10,7,.72)",e.shadowBlur=4,e.shadowOffsetX=2,e.shadowOffsetY=3,e.fillText(o.hi,1050,121,1470),e.shadowColor="transparent",e.shadowBlur=0,e.shadowOffsetX=0,e.shadowOffsetY=0,e.font='700 48px "Arial Narrow", Arial, sans-serif',e.letterSpacing="3px",e.fillStyle=l[1],e.fillText(o.en,1050,222,1480),e.strokeStyle="rgba(245,229,191,.44)",e.lineWidth=2,e.beginPath(),e.moveTo(553,268),e.lineTo(1546,268),e.stroke(),e.fillStyle="rgba(249,235,203,.87)",e.font="600 30px Arial, sans-serif",e.letterSpacing="4px",e.fillText(o.sub,1050,309,1470),e.strokeStyle=l[2],e.lineWidth=5,e.beginPath(),e.moveTo(700,350),e.quadraticCurveTo(1050,365,1400,350),e.stroke(),e.fillStyle=l[1],[-1,1].forEach(function(u){e.beginPath(),e.arc(680+(u<0?0:740),350,6,0,Math.PI*2),e.fill()});for(var P=0;P<48;P++){var C=(P*193+r*57)%a,R=(P*97+r*41)%i;C>520&&C<1580&&R>82&&R<256||(e.fillStyle=P%3?"rgba(255,236,196,.22)":"rgba(22,16,13,.28)",e.fillRect(C,R,2+P%9,1+P%3))}e.restore(),e.restore()}window.chowkSigns=function(){if(b)return b;if(typeof document>"u")return null;var e=document.createElement("canvas");e.width=2048,e.height=1536;var o=e.getContext("2d");return o?(H.forEach(function(r,h){N(o,r,h)}),b=new I.CanvasTexture(e),b.colorSpace=I.SRGBColorSpace,b.anisotropy=4,b.generateMipmaps=!0,b.name="chowk:shop-signs:atlas",b.userData={columns:2,rows:4,cellWidth:1024,cellHeight:384,designAspect:4.75},b):null}})();

