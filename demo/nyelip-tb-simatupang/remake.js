// REMAKE 3D v1.3: pohon/bangunan/menara/halte/fasad billboard foto -> prosedural 3D
// Data posisi dari game (isiPapan), geometri merged per chunk 400m, 1 material fog sunset.
(function(){
var preset=window.__NYELIP_GRAFIK||localStorage.getItem('nyelip-grafik')||'sedang';
var D={rendah:{blob:2,seg:6,win:0,hedge:0},sedang:{blob:4,seg:6,win:1,hedge:1},tinggi:{blob:5,seg:7,win:2,hedge:2}}[preset]||{blob:4,seg:6,win:1,hedge:1};
function rng(seed){var a=seed>>>0||1;return function(){a=(a*1664525+1013904223)>>>0;return a/4294967296}}
var SUN=[-0.45,0.75,0.48];
function shade(c,n){var d=Math.max(0,n[0]*SUN[0]+n[1]*SUN[1]+n[2]*SUN[2]);var f=0.52+0.55*d;
 return [Math.min(1,c[0]*f+0.10*d),Math.min(1,c[1]*f+0.045*d),Math.min(1,c[2]*f)];}
function Builder(){this.p=[];this.c=[];this.i=[]}
Builder.prototype.v=function(x,y,z,col){this.p.push(x,y,z);this.c.push(col[0],col[1],col[2]);return this.p.length/3-1};
Builder.prototype.tri=function(a,b,c){this.i.push(a,b,c)};
Builder.prototype.quad=function(a,b,c,d,col){ // a-bl b-br c-tr d-tl
 var ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
 var n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=Math.hypot(n[0],n[1],n[2])||1;n=[n[0]/l,n[1]/l,n[2]/l];
 var s=shade(col,n),i0=this.v(a[0],a[1],a[2],s),i1=this.v(b[0],b[1],b[2],s),i2=this.v(c[0],c[1],c[2],s),i3=this.v(d[0],d[1],d[2],s);
 this.tri(i0,i1,i2);this.tri(i0,i2,i3);};
// oriented box: center, right/up/normal unit axes, half sizes, color (roof optional)
Builder.prototype.obox=function(ct,r,u,n,hw,hh,hd,col,roof){
 var P=function(sx,sy,sz){return[ct[0]+r[0]*hw*sx+u[0]*hh*sy+n[0]*hd*sz,
   ct[1]+r[1]*hw*sx+u[1]*hh*sy+n[1]*hd*sz,ct[2]+r[2]*hw*sx+u[2]*hh*sy+n[2]*hd*sz]};
 this.quad(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),col);            // front
 this.quad(P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),col);        // back
 this.quad(P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),col);            // right
 this.quad(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),col);        // left
 this.quad(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),roof||col);      // top
 this.quad(P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1),col);};     // bottom
Builder.prototype.box=function(cx,cy,cz,w,h,d,yaw,col,roof){
 var cs=Math.cos(yaw),sn=Math.sin(yaw);
 this.obox([cx,cy,cz],[cs,0,-sn],[0,1,0],[sn,0,cs],w/2,h/2,d/2,col,roof);};
Builder.prototype.cyl=function(cx,y0,cz,r0,r1,h,seg,col,leanx,leanz){
 leanx=leanx||0;leanz=leanz||0;var top=[],bot=[];
 for(var i=0;i<seg;i++){var a=i/seg*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
  bot.push([cx+ca*r0,y0,cz+sa*r0]);top.push([cx+leanx+ca*r1,y0+h,cz+leanz+sa*r1]);}
 for(var j=0;j<seg;j++){var k=(j+1)%seg;this.quad(bot[j],bot[k],top[k],top[j],col);}
 var cTop=[cx+leanx,y0+h,cz+leanz];
 for(var m=0;m<seg;m++){var q=(m+1)%seg,s=shade(col,[0,1,0]);
  this.tri(this.v(cTop[0],cTop[1],cTop[2],s),this.v(top[m][0],top[m][1],top[m][2],s),this.v(top[q][0],top[q][1],top[q][2],s));}};
Builder.prototype.blob=function(cx,cy,cz,rx,ry,rz,col,seg,rand){
 var rings=Math.max(3,seg-2),pts=[];
 for(var i=0;i<=rings;i++){var phi=i/rings*Math.PI,row=[];
  for(var j=0;j<seg;j++){var th=j/seg*Math.PI*2,wob=1+(rand()-0.5)*0.22;
   row.push([cx+Math.sin(phi)*Math.cos(th)*rx*wob,cy+Math.cos(phi)*ry,cz+Math.sin(phi)*Math.sin(th)*rz*wob]);}
  pts.push(row);}
 for(var a=0;a<rings;a++)for(var b=0;b<seg;b++){var c=(b+1)%seg;
  var cc=[col[0]*(0.9+rand()*0.25),col[1]*(0.9+rand()*0.25),col[2]*(0.9+rand()*0.2)];
  this.quad(pts[a+1][b],pts[a+1][c],pts[a][c],pts[a][b],cc);}};
Builder.prototype.cone=function(cx,y0,cz,r,h,seg,col,dirx,dirz){
 // cone pointing up, or tilted toward dir (frond/leaf): apex offset
 var apex=[cx+(dirx||0)*h,y0+h*(dirx||dirz?0.35:1),cz+(dirz||0)*h],base=[];
 for(var i=0;i<seg;i++){var a=i/seg*Math.PI*2;base.push([cx+Math.cos(a)*r,y0,cz+Math.sin(a)*r]);}
 for(var j=0;j<seg;j++){var k=(j+1)%seg;
  var n=[(base[j][0]-cx)/r,0.45,(base[j][2]-cz)/r],l=Math.hypot(n[0],n[1],n[2]);n=[n[0]/l,n[1]/l,n[2]/l];
  var s=shade(col,n);this.tri(this.v(base[j][0],base[j][1],base[j][2],s),
   this.v(base[k][0],base[k][1],base[k][2],s),this.v(apex[0],apex[1],apex[2],s));}};

var chunks={};
function B(x,z){var k=Math.floor(x/400)+','+Math.floor(z/400);return chunks[k]||(chunks[k]=new Builder())}
var GREENS=[[0.09,0.23,0.09],[0.11,0.27,0.10],[0.07,0.19,0.08],[0.13,0.3,0.11],[0.10,0.25,0.13]];
var TRUNK=[0.32,0.22,0.15];
function tree(name,x,y,z,sk,idx){
 var b=B(x,z),r=rng(idx*7919+13),g=GREENS[idx%GREENS.length];
 var bright=0.85+r()*0.3;g=[g[0]*bright,g[1]*bright,g[2]*bright];
 var H,W;
 if(name==='bugenvil'){H=1.9*sk;for(var i=0;i<D.blob;i++)
   b.blob(x+(r()-0.5)*1.4,y+0.8*sk+r()*0.7,z+(r()-0.5)*1.4,0.95*sk,0.7*sk,0.95*sk,g,D.seg,r);
  if(D.win>0)for(var f=0;f<6*D.win;f++){var a=r()*6.28;b.blob(x+Math.cos(a)*1.1*sk,y+0.7*sk+r()*1.1*sk,z+Math.sin(a)*1.1*sk,0.16,0.13,0.16,[0.85,0.25,0.55],5,r);}
  return;}
 if(name==='palem'){H=7.5*sk;var lx=(r()-0.5)*1.6,lz=(r()-0.5)*1.6;
  b.cyl(x,y,z,0.17*sk,0.11*sk,H*0.82,6,[0.45,0.36,0.26],lx,lz);
  var tx=x+lx,tz=z+lz,ty=y+H*0.82;
  for(var p=0;p<8;p++){var pa=p/8*6.28+r()*0.4;
   b.cone(tx,ty,tz,0.34*sk,2.6*sk,5,g,Math.cos(pa),Math.sin(pa));}
  b.blob(tx,ty+0.25,tz,0.4*sk,0.32*sk,0.4*sk,[0.35,0.28,0.12],6,r);return;}
 if(name==='bambu'){H=5*sk;for(var s2=0;s2<5;s2++){var ox=(r()-0.5)*1.5,oz=(r()-0.5)*1.5;
   b.cyl(x+ox,y,z+oz,0.055,0.04,H*(0.8+r()*0.3),5,[0.45,0.55,0.25],(r()-0.5)*0.8,(r()-0.5)*0.8);}
  for(var q=0;q<D.blob;q++)b.blob(x+(r()-0.5)*1.8,y+H*0.72+r()*H*0.3,z+(r()-0.5)*1.8,1.05*sk,0.75*sk,1.05*sk,g,D.seg,r);
  return;}
 if(name==='pisang'){H=3.2*sk;b.cyl(x,y,z,0.14*sk,0.1*sk,H*0.55,6,[0.4,0.5,0.25]);
  for(var l2=0;l2<7;l2++){var la=l2/7*6.28+r()*0.5;
   b.cone(x,y+H*0.55,z,0.42*sk,1.9*sk,5,[0.15,0.36,0.13],Math.cos(la),Math.sin(la));}
  return;}
 if(name==='glodokan'){H=8.1*sk;b.cyl(x,y,z,0.16*sk,0.1*sk,H*0.3,6,TRUNK);
  b.cone(x,y+H*0.22,z,1.15*sk,H*0.8,7,[0.08,0.22,0.09]);
  b.cone(x,y+H*0.5,z,0.8*sk,H*0.55,7,[0.10,0.26,0.11]);return;}
 // trembesi / mahoni / ketapang: canopy blobs
 var sp={trembesi:[11,12.7],mahoni:[9,8.2],ketapang:[8.6,8.7]}[name]||[9,8];
 H=sp[0]*sk;W=sp[1]*sk;
 b.cyl(x,y,z,0.34*sk,0.2*sk,H*0.52,7,TRUNK,(r()-0.5)*0.7,(r()-0.5)*0.7);
 for(var br=0;br<3;br++){var ba=r()*6.28;
  b.cyl(x,y+H*0.42,z,0.13*sk,0.06*sk,H*0.3,5,TRUNK,Math.cos(ba)*W*0.22,Math.sin(ba)*W*0.22);}
 for(var i2=0;i2<D.blob+2;i2++){var a2=r()*6.28,rad=(i2===0?0:W*0.24*(0.5+r()*0.7));
  b.blob(x+Math.cos(a2)*rad,y+H*(0.72+r()*0.22),z+Math.sin(a2)*rad,
   W*0.30*(0.8+r()*0.45),H*0.20*(0.8+r()*0.4),W*0.30*(0.8+r()*0.45),g,D.seg,r);}
}
function windows(b,cx,cy,cz,w,h,dep,yaw,seed,litRatio){
 if(D.win===0)return;var r=rng(seed);
 var cs=Math.cos(yaw),sn=Math.sin(yaw);
 var cols=Math.max(1,Math.floor(w/3.2)),rows=Math.max(1,Math.floor(h/3.4));
 var step=D.win===1?2:1;
 for(var side=0;side<2;side++){ // front + right
  for(var i=0;i<cols;i+=step)for(var j=0;j<rows;j+=step){
   if(r()<0.25)continue;
   var lx=-w/2+(i+0.5)*(w/cols),ly=-h/2+(j+0.5)*(h/rows)+cy;
   var lit=r()<litRatio,col=lit?[1.0,0.72,0.35]:[0.16,0.22,0.3];
   var ww=Math.min(1.5,w/cols*0.55),wh=1.5;
   var P;
   if(side===0){var d=dep/2+0.06;
     P=function(dx,dy){return[cx+(lx+dx)*cs+(d)*sn,ly+dy,cz-(lx+dx)*sn+(d)*cs]};}
   else{var d2=w/2+0.06;
     P=function(dx,dy){return[cx+d2*cs+(-dep/2+(i+0.5)*(dep/cols)+dx)*sn,ly+dy,cz-d2*sn+(-dep/2+(i+0.5)*(dep/cols)+dx)*cs]};}
   b.quad(P(-ww/2,-wh/2),P(ww/2,-wh/2),P(ww/2,wh/2),P(-ww/2,wh/2),col);}}
}
var TOWER_COL={hotel_putih:[0.82,0.8,0.76],apt_putih:[0.78,0.76,0.72],sq:[0.55,0.62,0.7],
 kaca_biru:[0.3,0.48,0.62],kantor_90an:[0.7,0.64,0.55],kantor_putih:[0.85,0.84,0.8],
 apt_marun:[0.5,0.28,0.26],proyek:[0.62,0.6,0.56],talavera:[0.6,0.55,0.5],
 menara_biru:[0.25,0.42,0.6],menara_165:[0.72,0.7,0.66],kaca_helipad:[0.35,0.5,0.6]};
function tower(name,x,y,z,sk,hadap,idx,sp){
 var b=B(x,z),w=sp.lebar*0.8*sk,h=sp.tinggi*sk,d=sp.lebar*0.56*sk,yaw=-(hadap||0);
 var col=TOWER_COL[name]||[0.7,0.68,0.64];
 b.box(x,y+h/2,z,w,h,d,yaw,col,[0.4,0.38,0.36]);
 b.box(x,y+h+0.5,z,w*0.7,1.1,d*0.7,yaw,col); // crown
 if(name==='kaca_helipad')b.cyl(x,y+h+1,z,w*0.28,w*0.28,0.5,10,[0.3,0.3,0.32]);
 if(name==='menara_165')b.cyl(x,y+h+1,z,0.3,0.05,14,5,[0.5,0.5,0.52]);
 if(name==='proyek'){b.box(x+w*0.3,y+h+4,z,0.5,9,0.5,yaw,[0.85,0.55,0.15]);
  b.box(x+w*0.05,y+h+8.2,z,w*0.55,0.45,0.45,yaw,[0.85,0.55,0.15]);}
 if(D.win===0){ // floor bands
  var r=rng(idx*31+7);
  for(var j=1;j<h/3.4;j+=2)b.box(x,y+j*3.4,z,w+0.15,0.35,d+0.15,yaw,[col[0]*0.75,col[1]*0.75,col[2]*0.75]);
 }else windows(b,x,y+h/2,z,w,h,d,yaw,idx*131+7,0.38);
}
function bangunan(name,x,y,z,hadap,idx){
 var b=B(x,z),yaw=-(hadap||0),cs=Math.cos(yaw),sn=Math.sin(yaw);
 var L=function(lx,ly,lz){return[x+lx*cs+lz*sn,y+ly,z-lx*sn+lz*cs]};
 if(name==='halte'){
  var green=[0.05,0.42,0.32],steel=[0.55,0.58,0.6];
  [[-1.9,-0.7],[1.9,-0.7],[-1.9,0.7],[1.9,0.7]].forEach(function(p){
   var q=L(p[0],0,p[1]);b.cyl(q[0],y,q[2],0.07,0.07,2.7,6,steel);});
  var roof=L(0,2.85,0);b.box(roof[0],roof[1],roof[2],4.6,0.22,2.1,yaw,green,[0.04,0.34,0.26]);
  var back=L(0,1.35,-0.72);b.box(back[0],back[1],back[2],4.1,2.3,0.08,yaw,[0.55,0.68,0.7]);
  var bench=L(0,0.55,-0.35);b.box(bench[0],bench[1],bench[2],3.6,0.12,0.55,yaw,[0.5,0.38,0.25]);
  var sign=L(0,2.45,0.78);b.box(sign[0],sign[1],sign[2],2.6,0.55,0.1,yaw,green);
  return;}
 if(name==='masjid'){
  b.box(x,y+4,z,17,8,13,yaw,[0.88,0.84,0.74],[0.6,0.55,0.45]);
  b.blob(x,y+8.2,z,5.2,4.6,5.2,[0.08,0.45,0.34],10,rng(idx));
  b.cyl(x,y+12.4,z,0.12,0.02,2.4,6,[0.9,0.75,0.3]);
  var m=L(10.5,0,-4);b.cyl(m[0],y,m[2],0.9,0.7,15,8,[0.88,0.84,0.74]);
  b.cone(m[0],y+15,m[2],1.25,3.4,8,[0.08,0.45,0.34]);
  windows(b,x,y+4,z,17,8,13,yaw,idx*17,0.5);return;}
 if(name==='gereja'){
  b.box(x,y+3.5,z,15,7,11,yaw,[0.86,0.82,0.74]);
  // steep roof prism via two quads + gables
  var a=L(-7.8,7,-5.8),bb=L(7.8,7,-5.8),c=L(7.8,7,5.8),d=L(-7.8,7,5.8);
  var a2=L(-7.8,11,0),b2=L(7.8,11,0);
  b.quad(d,c,b2,a2,[0.45,0.25,0.18]);b.quad(bb,a,a2,b2,[0.45,0.25,0.18]);
  b.quad(a,d,a2,a2,[0.86,0.82,0.74]);b.quad(c,bb,b2,b2,[0.86,0.82,0.74]);
  var t=L(-9.5,0,0);b.box(t[0],y+6,t[2],3.4,12,3.4,yaw,[0.88,0.84,0.76]);
  b.cone(t[0],y+12,t[2],2.6,4.5,4,[0.4,0.22,0.16]);
  var cr=L(-9.5,17.2,0);b.box(cr[0],cr[1],cr[2],0.18,1.8,0.18,yaw,[0.95,0.85,0.5]);
  b.box(cr[0],cr[1]+0.25,cr[2],1.1,0.18,0.18,yaw,[0.95,0.85,0.5]);return;}
 if(name==='spbu'){
  b.box(x,y+1.8,z,8,3.6,6,yaw,[0.85,0.85,0.83],[0.7,0.15,0.12]);
  var can=L(0,5.4,6.5);b.box(can[0],can[1],can[2],11,0.5,7,yaw,[0.9,0.9,0.88],[0.75,0.16,0.13]);
  [[-4.8,3.8],[4.8,3.8],[-4.8,9.2],[4.8,9.2]].forEach(function(p){
   var q=L(p[0],0,p[1]);b.cyl(q[0],y,q[2],0.16,0.16,5.2,6,[0.6,0.62,0.64]);});
  [-2.6,0,2.6].forEach(function(px){var q=L(px,0,6.5);
   b.box(q[0],y+0.75,q[2],0.7,1.5,0.55,yaw,[0.8,0.18,0.14]);});
  return;}
}
var FASAD_COL={ruko_a:[0.78,0.68,0.55],ruko_b:[0.7,0.62,0.58],ruko_c:[0.75,0.6,0.5],ruko_d:[0.68,0.66,0.6],
 kantor_a:[0.62,0.66,0.7],kantor_b:[0.7,0.68,0.62],lobi:[0.55,0.6,0.65],apartemen:[0.8,0.74,0.66],
 sekolah:[0.82,0.76,0.62],showroom:[0.5,0.58,0.66],mall_tb:[0.72,0.66,0.6],citos:[0.76,0.7,0.62],
 kampung_a:[0.72,0.58,0.44],kampung_b:[0.66,0.56,0.46],seng:[0.55,0.52,0.5],mural:[0.6,0.5,0.55],
 tembok_tol:[0.58,0.56,0.53],tembok_batu:[0.52,0.48,0.44],panel_tol:[0.6,0.62,0.6],girder:[0.5,0.52,0.55]};
var FASAD_BLD={ruko_a:1,ruko_b:1,ruko_c:1,ruko_d:1,kantor_a:1,kantor_b:1,lobi:1,apartemen:1,
 sekolah:1,showroom:1,mall_tb:1,citos:1,kampung_a:1,kampung_b:1};
function fasadQuads(R){
 var replaced=0,win=0;
 R.grup.children.slice().forEach(function(mesh){
  var nm=mesh.name||'',isF=nm.indexOf('fasad:')===0,isH=nm.indexOf('pagarhidup')===0,isI=nm.indexOf('iklan:')===0;
  if(!isF&&!isH&&!isI)return;
  var pos=mesh.geometry&&mesh.geometry.attributes&&mesh.geometry.attributes.position;
  if(!pos)return;
  var type=isF?nm.slice(6).split('|')[0]:isH?'pagarhidup':'iklan';
  var arr=pos.array,n=pos.count;
  for(var q=0;q+3<n;q+=4){
   var v=[];for(var k=0;k<4;k++)v.push([arr[(q+k)*3],arr[(q+k)*3+1],arr[(q+k)*3+2]]);
   var a=v[0],bb=v[1],c=v[2],d=v[3];
   var w=Math.hypot(bb[0]-a[0],bb[1]-a[1],bb[2]-a[2]);
   var h=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]);
   if(w<0.3||h<0.3)continue;
   var right=[(bb[0]-a[0])/w,(bb[1]-a[1])/w,(bb[2]-a[2])/w];
   var up=[(d[0]-a[0])/h,(d[1]-a[1])/h,(d[2]-a[2])/h];
   var nor=[right[1]*up[2]-right[2]*up[1],right[2]*up[0]-right[0]*up[2],right[0]*up[1]-right[1]*up[0]];
   var nl=Math.hypot(nor[0],nor[1],nor[2])||1;nor=[nor[0]/nl,nor[1]/nl,nor[2]/nl];
   var cx=(a[0]+c[0])/2,cy=(a[1]+c[1])/2,cz=(a[2]+c[2])/2,b=B(cx,cz);
   if(isI){ // billboard: back panel + pole, front ad kept
    var bc=[cx-nor[0]*0.18,cy-nor[1]*0.18,cz-nor[2]*0.18];
    b.obox(bc,right,up,nor,w/2+0.12,h/2+0.12,0.14,[0.32,0.34,0.37]);
    var gy=Math.min(a[1],bb[1]);
    if(gy>1)b.cyl(cx,0,cz,0.22,0.22,gy,7,[0.45,0.47,0.5]);
    replaced++;continue;}
   if(isH){var hc=[cx-nor[0]*0.35,cy,cz-nor[2]*0.35];
    b.obox(hc,right,[0,1,0],nor,w/2,h/2,0.38,[0.10,0.25,0.10],[0.12,0.3,0.12]);
    if(D.hedge>0){var r=rng(q*7+3),steps=Math.floor(w/2.2);
     for(var s2=0;s2<steps;s2++){var t2=(s2+0.5)/steps-0.5;
      b.blob(cx+right[0]*w*t2,cy+h/2+0.15,cz+right[2]*w*t2,0.85,0.5,0.6,GREENS[s2%GREENS.length],6,r);}}
    replaced++;continue;}
   var isBld=!!FASAD_BLD[type],depth=isBld?5.5:0.7;
   var col=FASAD_COL[type]||[0.68,0.64,0.58];
   var ctr=[cx-nor[0]*depth/2,cy,cz-nor[2]*depth/2];
   b.obox(ctr,right,[0,1,0],nor,w/2,h/2,depth/2,col,[0.42,0.36,0.32]);
   if(isBld){ // roof slab + windows on front
    var rc=[cx-nor[0]*(depth/2),cy+h/2+0.18,cz-nor[2]*(depth/2)];
    b.obox(rc,right,[0,1,0],nor,w/2+0.25,0.18,depth/2+0.25,[0.45,0.3,0.24]);
    if(D.win>0&&h>2.6&&w>2){var r2=rng(q*13+5);
     var cols=Math.max(1,Math.floor(w/2.4)),rows=Math.max(1,Math.floor(h/2.9));
     var st=D.win===1?2:1;
     for(var i=0;i<cols;i+=st)for(var j=0;j<rows;j+=st){
      if(r2()<0.3)continue;
      var lx=-w/2+(i+0.5)*(w/cols),ly=-h/2+(j+0.5)*(h/rows);
      var lit=r2()<0.42,wcol=lit?[1,0.72,0.36]:[0.18,0.24,0.32];
      var P=function(dx,dy){return[cx+right[0]*(lx+dx)+nor[0]*0.05,cy+ly+dy,cz+right[2]*(lx+dx)+nor[2]*0.05]};
      b.quad(P(-0.55,-0.7),P(0.55,-0.7),P(0.55,0.7),P(-0.55,0.7),wcol);win++;}}}
   replaced++;
  }
  if(!isI)mesh.visible=false;
 });
 return{replaced:replaced,windows:win};
}
function build(R){
 var counts={pohon:0,bangunan:0,menara:0,lampu:0};
 R.isi.pohon.forEach(function(e,i){var o=e[4]||{};
  tree(e[0],e[1],e[2],e[3],o.skala||1,i);counts.pohon++;});
 R.isi.bangunan.forEach(function(e,i){var o=e[4]||{};
  bangunan(e[0],e[1],e[2],e[3],o.hadap||0,i);counts.bangunan++;});
 R.isi.menara.forEach(function(e,i){var o=e[4]||{};
  tower(e[0],e[1],e[2],e[3],o.skala||1,o.hadap||0,i,R.sp.menara[e[0]]);counts.menara++;});
 // street lamp heads (poles already in world geometry)
 R.lampu.forEach(function(l){var b=B(l.p[0],l.p[2]);
  b.box(l.p[0],l.p[1],l.p[2],0.85,0.18,0.34,0,[1,0.82,0.5]);
  b.box(l.p[0],l.p[1]-0.16,l.p[2],0.6,0.1,0.26,0,[1,0.9,0.62]);counts.lampu++;});
 var fq=fasadQuads(R);counts.fasad=fq.replaced;counts.jendela=fq.windows;
 var T=R.THREE;
 var mat=T.bahan({vert:'in vec3 warna; out vec3 vW; out float vD;'+
   'void main(){vW=warna;vec4 p=modelMatrix*vec4(position,1.0);vec4 q=viewMatrix*p;vD=length(q.xyz);'+
   'gl_Position=projectionMatrix*q;}',
  frag:'in vec3 vW; in float vD; void main(){hasil=vec4(kabut(olah(vW),vD),1.0);}'});
 var tris=0,meshes=0;
 Object.keys(chunks).forEach(function(k){var b=chunks[k];if(!b.i.length)return;
  var g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(b.p),3));
  g.setAttribute('warna',new T.BufferAttribute(new Float32Array(b.c),3));
  g.setIndex(new T.BufferAttribute(new Uint32Array(b.i),1));
  g.computeBoundingSphere();
  var m=new T.Mesh(g,mat);m.name='remake3d';m.matrixAutoUpdate=false;m.updateMatrix();
  R.grup.add(m);tris+=b.i.length/3;meshes++;});
 counts.tris=Math.round(tris);counts.mesh=meshes;counts.preset=preset;
 window.__NYELIP_REMAKE_DONE=counts;
 console.log('[remake3d]',JSON.stringify(counts));
}
var tries=0;
var iv=setInterval(function(){tries++;
 if(window.__NYELIP_REMAKE){clearInterval(iv);
  try{build(window.__NYELIP_REMAKE)}catch(e){console.error('[remake3d] gagal',e)}}
 else if(tries>600)clearInterval(iv);
},100);
})();

// REMAKE KARAKTER 3D v1.4: pejalan/asongan/polisi/pekerja/gerobak billboard -> badan 3D bervolume
// WAJIB tekstur ASLI: kepala/badan/tangan/kaki/baki/gerobak ditempel crop foto asli atlas orang
// (assets/game/aset/orang.webp | orang-kopo.webp, varian s/ k/ sesuai preset), identitas tidak diganti generik.
(function(){
var preset=window.__NYELIP_GRAFIK||localStorage.getItem('nyelip-grafik')||'sedang';
var SEG={rendah:{sph:7,cyl:5},sedang:{sph:9,cyl:6},tinggi:{sph:12,cyl:8}}[preset]||{sph:9,cyl:6};
function PB(){this.p=[];this.uv=[];this.sh=[];this.i=[]}
PB.prototype.v=function(x,y,z,u,v,s){this.p.push(x,y,z);this.uv.push(u,v);this.sh.push(s);return this.p.length/3-1};
PB.prototype.quad=function(a,b,c,d,r,s){ // a-bl b-br c-tr d-tl, r=[u0,v0top,u1,v1bot]
 var i0=this.v(a[0],a[1],a[2],r[0],r[3],s),i1=this.v(b[0],b[1],b[2],r[2],r[3],s),
     i2=this.v(c[0],c[1],c[2],r[2],r[1],s),i3=this.v(d[0],d[1],d[2],r[0],r[1],s);
 this.i.push(i0,i1,i2,i0,i2,i3);};
function crop(sp,fx0,fx1,fy0,fy1){return[sp.u0+(sp.u1-sp.u0)*fx0,sp.v0+(sp.v1-sp.v0)*fy0,
 sp.u0+(sp.u1-sp.u0)*fx1,sp.v0+(sp.v1-sp.v0)*fy1]}
// oriented box, axes R(right) U(up) F(fwd) unit [x,y,z], half hw hh hd, uv rect, shade
PB.prototype.obox=function(ct,R,U,F,hw,hh,hd,r,s){
 var P=function(sx,sy,sz){return[ct[0]+R[0]*hw*sx+U[0]*hh*sy+F[0]*hd*sz,
  ct[1]+R[1]*hw*sx+U[1]*hh*sy+F[1]*hd*sz,ct[2]+R[2]*hw*sx+U[2]*hh*sy+F[2]*hd*sz]};
 var eL=[r[0],r[1],r[0]+(r[2]-r[0])*0.06,r[3]],eR=[r[2]-(r[2]-r[0])*0.06,r[1],r[2],r[3]];
 var eT=[r[0],r[1],r[2],r[1]+(r[3]-r[1])*0.06],eB=[r[0],r[3]-(r[3]-r[1])*0.06,r[2],r[3]];
 this.quad(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),r,s);                       // front asli
 this.quad(P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),r,s*0.74);              // back asli
 this.quad(P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),eR,s*0.88);                 // right strip
 this.quad(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),eL,s*0.8);              // left strip
 this.quad(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),eT,s*1.04);                 // top
 this.quad(P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1),eB,s*0.6);};            // bottom
PB.prototype.cyl=function(a,b,r0,r1,uv,s){
 var ax=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(ax[0],ax[1],ax[2])||1;
 ax=[ax[0]/l,ax[1]/l,ax[2]/l];
 var ref=Math.abs(ax[1])<0.9?[0,1,0]:[1,0,0];
 var u=[ax[1]*ref[2]-ax[2]*ref[1],ax[2]*ref[0]-ax[0]*ref[2],ax[0]*ref[1]-ax[1]*ref[0]];
 var ul=Math.hypot(u[0],u[1],u[2])||1;u=[u[0]/ul,u[1]/ul,u[2]/ul];
 var w=[ax[1]*u[2]-ax[2]*u[1],ax[2]*u[0]-ax[0]*u[2],ax[0]*u[1]-ax[1]*u[0]];
 var seg=SEG.cyl,bot=[],top=[];
 for(var i=0;i<=seg;i++){var t=i/seg*Math.PI*2,ca=Math.cos(t),sa=Math.sin(t);
  bot.push([a[0]+(u[0]*ca+w[0]*sa)*r0,a[1]+(u[1]*ca+w[1]*sa)*r0,a[2]+(u[2]*ca+w[2]*sa)*r0]);
  top.push([b[0]+(u[0]*ca+w[0]*sa)*r1,b[1]+(u[1]*ca+w[1]*sa)*r1,b[2]+(u[2]*ca+w[2]*sa)*r1]);}
 for(var j=0;j<seg;j++){
  var uu0=uv[0]+(uv[2]-uv[0])*j/seg,uu1=uv[0]+(uv[2]-uv[0])*(j+1)/seg;
  var sh=s*(0.78+0.3*Math.max(0,Math.cos((j+0.5)/seg*Math.PI*2)));
  this.quad(bot[j],bot[j+1],top[j+1],top[j],[uu0,uv[1],uu1,uv[3]],sh);}
 var cT=this.v(b[0],b[1],b[2],(uv[0]+uv[2])/2,uv[1],s*0.9),cB=this.v(a[0],a[1],a[2],(uv[0]+uv[2])/2,uv[3],s*0.6);
 for(var k=0;k<seg;k++){
  var t0=this.v(top[k][0],top[k][1],top[k][2],uv[0]+(uv[2]-uv[0])*k/seg,uv[1],s*0.9);
  var t1=this.v(top[k+1][0],top[k+1][1],top[k+1][2],uv[0]+(uv[2]-uv[0])*(k+1)/seg,uv[1],s*0.9);
  this.i.push(cT,t0,t1);
  var b0=this.v(bot[k][0],bot[k][1],bot[k][2],uv[0]+(uv[2]-uv[0])*k/seg,uv[3],s*0.6);
  var b1=this.v(bot[k+1][0],bot[k+1][1],bot[k+1][2],uv[0]+(uv[2]-uv[0])*(k+1)/seg,uv[3],s*0.6);
  this.i.push(cB,b1,b0);}};
PB.prototype.sphere=function(ct,R,U,F,rx,ry,rz,uv,s){
 var seg=SEG.sph,rings=Math.max(4,seg-3),grid=[];
 for(var i=0;i<=rings;i++){var phi=i/rings*Math.PI,row=[];
  for(var j=0;j<=seg;j++){var th=-Math.PI+j/seg*Math.PI*2;
   var dx=Math.sin(phi)*Math.sin(th),dy=Math.cos(phi),dz=Math.sin(phi)*Math.cos(th);
   var x=ct[0]+R[0]*dx*rx+U[0]*dy*ry+F[0]*dz*rz,
       y=ct[1]+R[1]*dx*rx+U[1]*dy*ry+F[1]*dz*rz,
       z=ct[2]+R[2]*dx*rx+U[2]*dy*ry+F[2]*dz*rz;
   var uu=uv[0]+(uv[2]-uv[0])*(0.5+th/(Math.PI*2));
   var vv=uv[1]+(uv[3]-uv[1])*(i/rings);
   var sh=s*(0.72+0.38*Math.max(0,dz)*Math.sin(phi)+0.12*Math.max(0,dy));
   row.push(this.v(x,y,z,uu,vv,sh));}
  grid.push(row);}
 for(var a=0;a<rings;a++)for(var b=0;b<seg;b++){
  this.i.push(grid[a][b],grid[a+1][b],grid[a+1][b+1],grid[a][b],grid[a+1][b+1],grid[a][b+1]);}};

var HIJAB=/hijab|kerudung|teteh|siswi|ibu|nenek|nini/;
var RAISED=/polisi|pak_ogah|pekerja_bendera|satpam|hansip/;
function person(pb,e,sp,facing,swing,shade){
 var H=sp.tinggi,W=sp.lebar,sc=H/1.7;
 var F=[facing[0],0,facing[1]],fl=Math.hypot(F[0],F[2])||1;F=[F[0]/fl,0,F[2]/fl];
 var R=[F[2],0,-F[0]],U=[0,1,0];
 var P=function(lx,ly,lz){return[e.x+R[0]*lx+F[0]*lz,e.y+ly,e.z+R[2]*lx+F[2]*lz]};
 var name=e.nama||'';
 if(name==='kucing'||name==='ayam'){ // hewan: siluet asli diekstrusi bervolume
  pb.obox(P(0,H/2,0),R,U,F,W/2,H/2,0.09*sc+0.03,crop(sp,0,1,0,1),shade);return;}
 var bodyW=Math.max(0.32,Math.min(0.58,W*0.66));
 var headR=H*0.088*(HIJAB.test(name)?1.14:1);
 var bob=Math.abs(Math.sin(swing))*0.03*sc*(e.moving?1:0.25);
 // kaki (crop celana asli kiri/kanan)
 var legSwing=e.moving?Math.sin(swing)*0.24*sc:0.02*sc;
 [-1,1].forEach(function(side,idx){
  var hip=P(side*0.11*sc,H*0.53+bob,0);
  var foot=P(side*0.12*sc,0.05*sc,(idx===0?legSwing:-legSwing));
  pb.cyl(hip,foot,0.082*sc,0.062*sc,crop(sp,idx===0?0.30:0.50,idx===0?0.50:0.70,0.54,0.99),shade);
  pb.obox(P(side*0.12*sc,0.035*sc,(idx===0?legSwing:-legSwing)+0.05*sc),R,U,F,
   0.07*sc,0.035*sc,0.13*sc,crop(sp,idx===0?0.30:0.50,idx===0?0.50:0.70,0.92,1),shade*0.85);});
 // badan (crop baju asli)
 pb.obox(P(0,H*0.665+bob,0),R,U,F,bodyW/2,H*0.155,0.135*sc,crop(sp,0.27,0.73,0.19,0.57),shade);
 // pinggul
 pb.obox(P(0,H*0.515+bob,0),R,U,F,bodyW*0.46,H*0.045,0.125*sc,crop(sp,0.30,0.70,0.52,0.64),shade*0.94);
 // kepala (crop wajah/hijab/peci/helm asli)
 pb.sphere(P(0,H*0.915+bob,0.01*sc),R,U,F,headR,headR*1.12,headR*0.96,
  crop(sp,0.30,0.70,0,0.215),shade);
 // tangan (crop lengan asli)
 var armSwing=e.moving?Math.sin(swing)*0.20*sc:0;
 [-1,1].forEach(function(side,idx){
  var sh=P(side*(bodyW/2+0.045*sc),H*0.79+bob,0),hand;
  if(e.kaget)hand=P(side*(bodyW/2+0.20*sc),H*0.98+bob,0.08*sc);
  else if(name==='asongan')hand=P(side*0.24*sc,H*0.60+bob,0.34*sc);
  else if(side===1&&RAISED.test(name))hand=P(side*(bodyW/2+0.24*sc),H*1.0+bob,0.06*sc);
  else if(name==='ibu_sapu'||name==='ppsu')hand=P(side*0.16*sc,H*0.55+bob,0.20*sc);
  else hand=P(side*(bodyW/2+0.09*sc),H*0.52+bob,(idx===0?-armSwing:armSwing));
  pb.cyl(sh,hand,0.062*sc,0.048*sc,crop(sp,idx===0?0.06:0.72,idx===0?0.28:0.94,0.22,0.60),shade);});
 // aksesoris asli per karakter
 if(name==='asongan'){ // baki dagangan asli di depan dada
  pb.obox(P(0,H*0.60+bob,0.36*sc),R,U,F,0.34*sc,0.075*sc,0.21*sc,crop(sp,0.04,0.96,0.40,0.70),shade);
  pb.cyl(P(-0.20*sc,H*0.82+bob,0.10*sc),P(0.20*sc,H*0.62+bob,0.30*sc),0.018*sc,0.018*sc,
   crop(sp,0.45,0.55,0.25,0.45),shade*0.8);}
 if(name==='bakso'){ // gerobak bakso asli bervolume + roda
  pb.obox(P(-0.08*sc,H*0.40,0.30*sc),R,U,F,W*0.46,H*0.30,0.36*sc,crop(sp,0.02,0.98,0.36,0.99),shade);
  [-1,1].forEach(function(side){
   var c=P(side*W*0.40,H*0.13,0.30*sc);
   pb.cyl([c[0]-R[0]*0.04,c[1],c[2]-R[2]*0.04],[c[0]+R[0]*0.04,c[1],c[2]+R[2]*0.04],
    0.16*sc,0.16*sc,crop(sp,0.10,0.30,0.78,0.99),shade*0.8);});}
 if(name==='ibu_keranjang')
  pb.obox(P(-0.40*sc,H*0.40+bob,0.10*sc),R,U,F,0.20*sc,0.14*sc,0.16*sc,crop(sp,0,0.36,0.46,0.74),shade);
 if(name==='ibu_sapu'||name==='ppsu'){
  pb.cyl(P(0.18*sc,H*0.58+bob,0.22*sc),P(-0.28*sc,0.10*sc,0.42*sc),0.022*sc,0.022*sc,
   crop(sp,0.05,0.20,0.55,0.85),shade*0.85);
  pb.obox(P(-0.32*sc,0.09*sc,0.46*sc),R,U,F,0.16*sc,0.09*sc,0.07*sc,crop(sp,0,0.28,0.78,1),shade);}
 if(name==='b_ransel')
  pb.obox(P(0,H*0.68+bob,-0.21*sc),R,U,F,0.19*sc,H*0.16,0.09*sc,crop(sp,0.30,0.70,0.22,0.55),shade*0.9);
 if(name==='b_belanja')
  pb.obox(P(0.38*sc,H*0.38+bob,0.05*sc),R,U,F,0.15*sc,0.20*sc,0.10*sc,crop(sp,0.68,0.98,0.52,0.88),shade);
 if(name==='gitaris'||name==='kakek'||name==='nenek') // panel gitar/bangku asli di depan
  pb.obox(P(0.05*sc,H*0.34,0.24*sc),R,U,F,W*0.40,H*0.24,0.10*sc,crop(sp,0.08,0.95,0.55,0.99),shade);
 if(name==='pekerja_bendera'){ // bendera asli di tangan
  pb.cyl(P(-0.34*sc,H*0.55+bob,0.10*sc),P(-0.38*sc,H*1.12+bob,0.10*sc),0.016*sc,0.016*sc,
   crop(sp,0.02,0.10,0.1,0.5),shade);
  pb.obox(P(-0.50*sc,H*1.04+bob,0.10*sc),R,U,F,0.16*sc,0.11*sc,0.015*sc,crop(sp,0,0.20,0,0.22),shade);}
}
function material(R,tex){
 // Sprite asli RGBA transparan (orang.webp alpha 0-255, ~60% transparan): kotak-kotak kemarin
 // karena papan datar billboard, bukan PNG-nya. Material cutout: transparent + alphaTest 0.5
 // (discard di frag), premultiplyAlpha=false (tidak ada fringe hitam), depthWrite=true khusus
 // cutout agar bagian badan tidak saling menimpa (sort per-mesh tidak cukup untuk badan 3D).
 if(tex){tex.premultiplyAlpha=false;}
 var m=R.THREE.bahan({dua:true,a2c:true,uniforms:{uT:{value:tex}},
  vert:'in vec2 uv; in float aShade; out vec2 vU; out float vS; out float vD;'+
   'void main(){vU=uv;vS=aShade;vec4 p=modelMatrix*vec4(position,1.0);vec4 q=viewMatrix*p;vD=length(q.xyz);'+
   'gl_Position=projectionMatrix*q;}',
  frag:'uniform sampler2D uT; in vec2 vU; in float vS; in float vD;'+
   'void main(){vec4 t=texture(uT,vU); if(t.a<0.5) discard;'+
   'hasil=vec4(kabut(olah(t.rgb*vS),vD),1.0);}'});
 m.transparent=true;m.alphaTest=0.5;m.depthWrite=true;m.depthTest=true;
 return m;
}
function meshFrom(R,pb,mat){
 var g=new R.THREE.BufferGeometry();
 g.setAttribute('position',new R.THREE.BufferAttribute(new Float32Array(pb.p),3));
 g.setAttribute('uv',new R.THREE.BufferAttribute(new Float32Array(pb.uv),2));
 g.setAttribute('aShade',new R.THREE.BufferAttribute(new Float32Array(pb.sh),1));
 g.setIndex(new R.THREE.BufferAttribute(new Uint32Array(pb.i),1));
 g.computeBoundingSphere();
 var m=new R.THREE.Mesh(g,mat);m.name='orang3d';m.renderOrder=4;
 m.matrixAutoUpdate=false;m.updateMatrix();return m;
}
var VENDOR={starling:1,kelapa_muda:1,es_teh:1,nasi_goreng:1,pecel_lele:1,kios_pulsa:1,pangkalan:1};
function buildStatic(R,X){
 var counts={statis:0,gerobak:0};
 // orang statis (gang/temuan): sembunyikan billboard, ganti badan 3D tekstur asli
 var texOrang=X.papan.orang.bahan.uniforms.uT.value;
 var matOrang=material(R,texOrang);
 var pb=new PB();
 R.isi.orang.forEach(function(en,i){
  var sp=R.sp.orang[en[0]];if(!sp)return;
  var o=en[4]||{},hadap=(o.hadap!==undefined?o.hadap:0.4);
  var facing=[-Math.sin(hadap),Math.cos(hadap)];
  person(pb,{nama:en[0],x:en[1],y:en[2],z:en[3],moving:false,kaget:false},
   sp,facing,i*1.7,(o.terang||0.85));
  counts.statis++;});
 if(pb.i.length)R.grup.add(meshFrom(R,pb,matOrang));
 R.grup.children.forEach(function(m){
  if(m.geometry&&m.geometry.attributes.iP&&m.geometry.instanceCount===R.isi.orang.length)
   m.visible=false;});
 // gerobak/warung pinggir: volume box tekstur asli pinggir.webp, instance billboard disembunyikan
 var pingMesh=null;
 R.grup.children.forEach(function(m){
  if(m.geometry&&m.geometry.attributes.iP&&m.geometry.instanceCount===R.isi.pinggir.length)
   pingMesh=m;});
 if(pingMesh&&pingMesh.material.uniforms&&pingMesh.material.uniforms.uT){
  var matPing=material(R,pingMesh.material.uniforms.uT.value);
  var pb2=new PB(),iP=pingMesh.geometry.attributes.iP;
  R.isi.pinggir.forEach(function(en,idx){
   if(!VENDOR[en[0]])return;
   var sp=R.sp.pinggir[en[0]];if(!sp)return;
   var o=en[4]||{},hadap=(o.hadap!==undefined?o.hadap:0.4);
   var F=[-Math.sin(hadap),0,Math.cos(hadap)],Rr=[F[2],0,-F[0]];
   var depth=Math.max(0.45,Math.min(1.1,sp.lebar*0.32));
   pb2.obox([en[1]-F[0]*depth/2,en[2]+sp.tinggi/2,en[3]-F[2]*depth/2],Rr,[0,1,0],F,
    sp.lebar/2,sp.tinggi/2,depth/2,crop(sp,0,1,0,1),(o.terang||0.85));
   if(iP&&iP.array)iP.array[idx*4+1]=-999;
   counts.gerobak++;});
  if(iP){iP.needsUpdate=true;}
  if(pb2.i.length)R.grup.add(meshFrom(R,pb2,matPing));
 }
 return counts;
}
function start(R,X){
 var counts=buildStatic(R,X);
 // dinamis: satu mesh merged, buffer dipakai ulang tiap frame
 var texOrang=X.papan.orang.bahan.uniforms.uT.value;
 var mat=material(R,texOrang);
 var MAXV=90000;
 var g=new R.THREE.BufferGeometry();
 var posA=new R.THREE.BufferAttribute(new Float32Array(MAXV*3),3);
 var uvA=new R.THREE.BufferAttribute(new Float32Array(MAXV*2),2);
 var shA=new R.THREE.BufferAttribute(new Float32Array(MAXV),1);
 [posA,uvA,shA].forEach(function(a){if(a.setUsage)a.setUsage(35048);});
 g.setAttribute('position',posA);g.setAttribute('uv',uvA);g.setAttribute('aShade',shA);
 var idxA=new R.THREE.BufferAttribute(new Uint32Array(MAXV*2),1);
 if(idxA.setUsage)idxA.setUsage(35048);
 g.setIndex(idxA);
 g.boundingSphere={center:{x:0,y:0,z:0},radius:1e9};
 var mesh=new R.THREE.Mesh(g,mat);mesh.name='orang3d-dinamis';mesh.renderOrder=4;
 mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.updateMatrix();
 X.grup.add(mesh);
 var seen={},frameCount=0,lastN=0;
 window.__NYELIP_ORANG3D=function(list){
  var pb=new PB(),now=performance.now()/1000;
  list.forEach(function(e){
   if(e.pudar>0.97)return;
   seen[e.nama]=1;
   var L=[Math.sin(e.h),-Math.cos(e.h)],Rt=[Math.cos(e.h),Math.sin(e.h)],facing;
   if(e.jenis==='jalan')facing=[L[0]*e.arah,L[1]*e.arah];
   else if(e.jenis==='zebra')facing=[Rt[0]*(e.vx>=0?1:-1),Rt[1]*(e.vx>=0?1:-1)];
   else if(e.jenis==='asongan')facing=[-L[0]*0.92+Rt[0]*0.25,-L[1]*0.92+Rt[1]*0.25];
   else facing=[-L[0]*0.75+Rt[0]*0.65,-L[1]*0.75+Rt[1]*0.65]; // tetap: hadap jalan/kamera
   var moving=(e.jenis==='jalan'||e.jenis==='zebra'||e.jenis==='asongan');
   person(pb,{nama:e.nama,x:e.x,y:e.y,z:e.z,moving:moving,kaget:e.kaget>0},
    e.sp,facing,moving?e.fase:now*1.6+e.no,(e.terang||0.9)*(1-(e.pudar||0)*0.45));
  });
  var nv=Math.min(pb.p.length/3,MAXV),ni=Math.min(pb.i.length,MAXV*2);
  posA.array.set(pb.p.slice(0,nv*3));uvA.array.set(pb.uv.slice(0,nv*2));
  shA.array.set(pb.sh.slice(0,nv));idxA.array.set(pb.i.slice(0,ni));
  posA.needsUpdate=uvA.needsUpdate=shA.needsUpdate=idxA.needsUpdate=true;
  g.setDrawRange(0,ni);mesh.visible=ni>0;
  frameCount++;lastN=list.length;
  if(frameCount%30===0)window.__NYELIP_ORANG3D_DONE=
   {statis:counts.statis,gerobak:counts.gerobak,dinamis:lastN,nama:Object.keys(seen),preset:preset};
 };
 window.__NYELIP_ORANG3D_DONE={statis:counts.statis,gerobak:counts.gerobak,dinamis:0,nama:[],preset:preset};
 console.log('[orang3d]',JSON.stringify(window.__NYELIP_ORANG3D_DONE));
}
var tries=0;
var iv=setInterval(function(){tries++;
 if(window.__NYELIP_REMAKE&&window.__NYELIP_X2&&window.__NYELIP_X2.papan&&window.__NYELIP_X2.papan.orang){
  clearInterval(iv);
  try{start(window.__NYELIP_REMAKE,window.__NYELIP_X2)}
  catch(e){console.error('[orang3d] gagal, billboard asli tetap dipakai',e);
   window.__NYELIP_ORANG3D=null;}}
 else if(tries>900)clearInterval(iv);
},100);
})();

// REMAKE PEMOTOR NPC 3D v1.5: motor NPC billboard -> motor+rider 3D bervolume
// WAJIB tekstur ASLI: badan motor/ban/stang/kepala/badan/tangan/kaki/kargo ditempel crop foto
// asli atlas npc.webp (24 tipe belakang: ojol, ponco biru, ransel, hijab, kurir, boncengan,
// sekeluarga, gas_melon, galon, menara_kardus, balon, dll) + npcdepan.webp (8 tipe depan lawan:
// d_ojol, d_hoodie, d_hijab, d_sport, d_nmax, d_kurir, d_putih, d_batik), varian s/ k/ per preset.
// Gerak/lajur/collision/lean tetap dari game (hook __NYELIP_MOTOR3D di game.js), cuma render diganti.
(function(){
var preset=window.__NYELIP_GRAFIK||localStorage.getItem('nyelip-grafik')||'sedang';
var SEG={rendah:{sph:7,cyl:6},sedang:{sph:9,cyl:7},tinggi:{sph:12,cyl:9}}[preset]||{sph:9,cyl:7};
function PB(){this.p=[];this.uv=[];this.sh=[];this.i=[]}
PB.prototype.v=function(x,y,z,u,v,s){this.p.push(x,y,z);this.uv.push(u,v);this.sh.push(s);return this.p.length/3-1};
PB.prototype.quad=function(a,b,c,d,r,s){
 var i0=this.v(a[0],a[1],a[2],r[0],r[3],s),i1=this.v(b[0],b[1],b[2],r[2],r[3],s),
     i2=this.v(c[0],c[1],c[2],r[2],r[1],s),i3=this.v(d[0],d[1],d[2],r[0],r[1],s);
 this.i.push(i0,i1,i2,i0,i2,i3);};
function crop(sp,fx0,fx1,fy0,fy1){return[sp.u0+(sp.u1-sp.u0)*fx0,sp.v0+(sp.v1-sp.v0)*fy0,
 sp.u0+(sp.u1-sp.u0)*fx1,sp.v0+(sp.v1-sp.v0)*fy1]}
PB.prototype.obox=function(ct,R,U,F,hw,hh,hd,r,s){
 var P=function(sx,sy,sz){return[ct[0]+R[0]*hw*sx+U[0]*hh*sy+F[0]*hd*sz,
  ct[1]+R[1]*hw*sx+U[1]*hh*sy+F[1]*hd*sz,ct[2]+R[2]*hw*sx+U[2]*hh*sy+F[2]*hd*sz]};
 var eL=[r[0],r[1],r[0]+(r[2]-r[0])*0.07,r[3]],eR=[r[2]-(r[2]-r[0])*0.07,r[1],r[2],r[3]];
 var eT=[r[0],r[1],r[2],r[1]+(r[3]-r[1])*0.07],eB=[r[0],r[3]-(r[3]-r[1])*0.07,r[2],r[3]];
 this.quad(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),r,s);
 this.quad(P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),r,s*0.78);
 this.quad(P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),eR,s*0.9);
 this.quad(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),eL,s*0.84);
 this.quad(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),eT,s*1.05);
 this.quad(P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1),eB,s*0.62);};
PB.prototype.cyl=function(a,b,r0,r1,uv,s){
 var ax=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(ax[0],ax[1],ax[2])||1;
 ax=[ax[0]/l,ax[1]/l,ax[2]/l];
 var ref=Math.abs(ax[1])<0.9?[0,1,0]:[1,0,0];
 var u=[ax[1]*ref[2]-ax[2]*ref[1],ax[2]*ref[0]-ax[0]*ref[2],ax[0]*ref[1]-ax[1]*ref[0]];
 var ul=Math.hypot(u[0],u[1],u[2])||1;u=[u[0]/ul,u[1]/ul,u[2]/ul];
 var w=[ax[1]*u[2]-ax[2]*u[1],ax[2]*u[0]-ax[0]*u[2],ax[0]*u[1]-ax[1]*u[0]];
 var seg=SEG.cyl,bot=[],top=[];
 for(var i=0;i<=seg;i++){var t=i/seg*Math.PI*2,ca=Math.cos(t),sa=Math.sin(t);
  bot.push([a[0]+(u[0]*ca+w[0]*sa)*r0,a[1]+(u[1]*ca+w[1]*sa)*r0,a[2]+(u[2]*ca+w[2]*sa)*r0]);
  top.push([b[0]+(u[0]*ca+w[0]*sa)*r1,b[1]+(u[1]*ca+w[1]*sa)*r1,b[2]+(u[2]*ca+w[2]*sa)*r1]);}
 for(var j=0;j<seg;j++){
  var uu0=uv[0]+(uv[2]-uv[0])*j/seg,uu1=uv[0]+(uv[2]-uv[0])*(j+1)/seg;
  var sh=s*(0.8+0.28*Math.max(0,Math.cos((j+0.5)/seg*Math.PI*2)));
  this.quad(bot[j],bot[j+1],top[j+1],top[j],[uu0,uv[1],uu1,uv[3]],sh);}
 var cT=this.v(b[0],b[1],b[2],(uv[0]+uv[2])/2,uv[1],s*0.92),cB=this.v(a[0],a[1],a[2],(uv[0]+uv[2])/2,uv[3],s*0.62);
 for(var k=0;k<seg;k++){
  var t0=this.v(top[k][0],top[k][1],top[k][2],uv[0]+(uv[2]-uv[0])*k/seg,uv[1],s*0.92);
  var t1=this.v(top[k+1][0],top[k+1][1],top[k+1][2],uv[0]+(uv[2]-uv[0])*(k+1)/seg,uv[1],s*0.92);
  this.i.push(cT,t0,t1);
  var b0=this.v(bot[k][0],bot[k][1],bot[k][2],uv[0]+(uv[2]-uv[0])*k/seg,uv[3],s*0.62);
  var b1=this.v(bot[k+1][0],bot[k+1][1],bot[k+1][2],uv[0]+(uv[2]-uv[0])*(k+1)/seg,uv[3],s*0.62);
  this.i.push(cB,b1,b0);}};
PB.prototype.sphere=function(ct,R,U,F,rx,ry,rz,uv,s){
 var seg=SEG.sph,rings=Math.max(4,seg-3),grid=[];
 for(var i=0;i<=rings;i++){var phi=i/rings*Math.PI,row=[];
  for(var j=0;j<=seg;j++){var th=-Math.PI+j/seg*Math.PI*2;
   var dx=Math.sin(phi)*Math.sin(th),dy=Math.cos(phi),dz=Math.sin(phi)*Math.cos(th);
   var x=ct[0]+R[0]*dx*rx+U[0]*dy*ry+F[0]*dz*rz,
       y=ct[1]+R[1]*dx*rx+U[1]*dy*ry+F[1]*dz*rz,
       z=ct[2]+R[2]*dx*rx+U[2]*dy*ry+F[2]*dz*rz;
   var uu=uv[0]+(uv[2]-uv[0])*(0.5+th/(Math.PI*2));
   var vv=uv[1]+(uv[3]-uv[1])*(i/rings);
   var sh=s*(0.74+0.36*Math.max(0,dz)*Math.sin(phi)+0.12*Math.max(0,dy));
   row.push(this.v(x,y,z,uu,vv,sh));}
  grid.push(row);}
 for(var a=0;a<rings;a++)for(var b=0;b<seg;b++){
  this.i.push(grid[a][b],grid[a+1][b],grid[a+1][b+1],grid[a][b],grid[a+1][b+1],grid[a][b+1]);}};

var BONCENG=/boncengan|sekeluarga|pasangan|anak_sekolah/;
function motor(pb,e,shade){
 var sp=e.sp,H=sp.tinggi||1.71,name=e.nama||'';
 // arah jalan: belakang searah jalan, depan (lawan) berlawanan arah jalan
 var L=[Math.sin(e.h),-Math.cos(e.h)];
 var F=e.depan?[-L[0],0,-L[1]]:[L[0],0,L[1]];
 var R=[F[2],0,-F[0]],U=[0,1,0];
 // lean/miring: putar R,U mengelilingi sumbu F
 var lean=Math.max(-0.5,Math.min(0.5,e.miring||0));
 var cl=Math.cos(lean),sl=Math.sin(lean);
 var Rl=[R[0]*cl,R[1]*cl+sl,R[2]*cl],Ul=[-R[0]*sl,R[1]*-sl+cl,-R[2]*sl];
 R=Rl;U=Ul;
 var bob=Math.sin(performance.now()/90+(e.no||0)*2.4)*0.008*Math.min(1,(e.v||0)/4);
 var P=function(lx,ly,lz){return[e.x+R[0]*lx+U[0]*ly+F[0]*lz,
  e.y+bob+R[1]*lx+U[1]*ly+F[1]*lz,e.z+R[2]*lx+U[2]*ly+F[2]*lz]};
 if(Math.abs(e.jarak||0)>72){ // jauh: siluet asli diekstrusi bervolume (hemat FPS)
  pb.obox(P(0,H/2,0),R,U,F,Math.min(0.55,(sp.lebar||0.85)/2),H/2,0.16,crop(sp,0,1,0,1),shade);
  return;}
 // ban depan/belakang (crop ban asli bawah-tengah) + velg
 var tire=crop(sp,0.36,0.64,0.66,1);
 [[0.62,0.30],[-0.58,0.32]].forEach(function(wz){
  var c=P(0,wz[1],wz[0]);
  pb.cyl([c[0]-R[0]*0.05,c[1]-R[1]*0.05,c[2]-R[2]*0.05],
         [c[0]+R[0]*0.05,c[1]+R[1]*0.05,c[2]+R[2]*0.05],wz[1],wz[1],tire,shade*0.92);});
 // badan motor + dek + jok/ekor (crop bodi asli tengah-bawah)
 pb.obox(P(0,0.56,0.02),R,U,F,0.17,0.21,0.72,crop(sp,0.26,0.74,0.50,0.84),shade);
 pb.obox(P(0,0.80,-0.30),R,U,F,0.21,0.12,0.42,crop(sp,0.28,0.72,0.42,0.68),shade);
 pb.obox(P(0,0.88,0.55),R,U,F,0.20,0.20,0.20,crop(sp,0.30,0.70,0.36,0.62),shade); // tameng depan
 // stang + spion
 pb.cyl(P(-0.31,1.03,0.47),P(0.31,1.03,0.47),0.024,0.024,crop(sp,0.05,0.30,0.30,0.45),shade*0.85);
 [-1,1].forEach(function(side){
  pb.cyl(P(side*0.27,1.03,0.47),P(side*0.34,1.16,0.44),0.014,0.014,crop(sp,0.05,0.2,0.3,0.45),shade*0.85);
  pb.obox(P(side*0.36,1.18,0.44),R,U,F,0.07,0.05,0.02,crop(sp,side<0?0.02:0.86,side<0?0.14:0.98,0.24,0.36),shade);});
 // rider: badan (jaket/ransel/ponco/box asli), kepala helm/hijab asli, tangan ke stang, kaki ke pijakan
 var wide=/ponco/.test(name)?0.46:0.27;
 pb.obox(P(0,1.10,-0.08),R,U,F,wide,0.30,0.17,crop(sp,0.20,0.80,0.10,0.52),shade);
 pb.sphere(P(0,1.52,-0.04),R,U,F,0.145,0.16,0.145,crop(sp,0.32,0.68,0,0.19),shade);
 [-1,1].forEach(function(side,idx){
  pb.cyl(P(side*0.25,1.30,-0.02),P(side*0.29,1.04,0.45),0.058,0.046,
   crop(sp,idx===0?0.04:0.72,idx===0?0.28:0.96,0.16,0.48),shade);
  pb.cyl(P(side*0.16,0.86,-0.18),P(side*0.24,0.42,0.10),0.075,0.058,
   crop(sp,idx===0?0.14:0.62,idx===0?0.38:0.86,0.44,0.78),shade);
  pb.obox(P(side*0.25,0.38,0.14),R,U,F,0.06,0.035,0.13,
   crop(sp,idx===0?0.14:0.62,idx===0?0.38:0.86,0.72,0.86),shade*0.85);});
 // boncenger asli (kepala+badan kedua di belakang)
 if(BONCENG.test(name)){
  pb.obox(P(0.05,1.16,-0.42),R,U,F,0.24,0.28,0.15,crop(sp,0.42,0.92,0.06,0.46),shade*0.96);
  pb.sphere(P(0.08,1.56,-0.44),R,U,F,0.13,0.145,0.13,crop(sp,0.55,0.88,0,0.17),shade*0.96);}
 // kargo khas asli per tipe
 if(/kurir|paket/.test(name)) // box kurir di punggung/belakang
  pb.obox(P(0,1.14,-0.40),R,U,F,0.27,0.27,0.20,crop(sp,0.08,0.92,0.14,0.52),shade);
 if(/gas_melon/.test(name))[-1,1].forEach(function(side){ // tabung gas samping
  pb.cyl(P(side*0.34,0.34,-0.42),P(side*0.34,0.78,-0.42),0.13,0.11,
   crop(sp,side<0?0.02:0.74,side<0?0.26:0.98,0.48,0.82),shade);});
 if(/galon/.test(name))[-0.16,0.16].forEach(function(lx){ // galon di belakang
  pb.cyl(P(lx,0.82,-0.52),P(lx,1.34,-0.52),0.14,0.10,crop(sp,0.18,0.82,0.02,0.42),shade);});
 if(/menara_kardus/.test(name)) // tumpukan kardus
  [[1.02,0.34],[1.36,0.30],[1.66,0.24]].forEach(function(bx){
   pb.obox(P(0,bx[0],-0.48),R,U,F,bx[1],0.17,0.26,crop(sp,0.06,0.72,0,0.44),shade);});
 if(/balon/.test(name)) // balon warna-warni tekstur asli
  [[-0.2,1.62],[0.05,1.78],[0.28,1.60],[-0.05,1.50]].forEach(function(bl,i){
   pb.sphere(P(bl[0],bl[1],-0.45),R,U,F,0.17,0.20,0.17,
    crop(sp,0.15+i*0.18,0.33+i*0.18,0,0.30),shade);});
 if(/ponco/.test(name)) // jas hujan ponco biru menjuntai
  pb.obox(P(0,0.82,-0.14),R,U,F,0.48,0.30,0.30,crop(sp,0.02,0.98,0.16,0.62),shade);
}
function material(R,tex){
 if(tex)tex.premultiplyAlpha=false;
 var m=R.THREE.bahan({dua:true,a2c:true,uniforms:{uT:{value:tex}},
  vert:'in vec2 uv; in float aShade; out vec2 vU; out float vS; out float vD;'+
   'void main(){vU=uv;vS=aShade;vec4 p=modelMatrix*vec4(position,1.0);vec4 q=viewMatrix*p;vD=length(q.xyz);'+
   'gl_Position=projectionMatrix*q;}',
  frag:'uniform sampler2D uT; in vec2 vU; in float vS; in float vD;'+
   'void main(){vec4 t=texture(uT,vU); if(t.a<0.5) discard;'+
   'hasil=vec4(kabut(olah(t.rgb*vS),vD),1.0);}'});
 m.transparent=true;m.alphaTest=0.5;m.depthWrite=true;m.depthTest=true;
 return m;
}
function dynMesh(R,tex){
 var MAXV=110000;
 var g=new R.THREE.BufferGeometry();
 var posA=new R.THREE.BufferAttribute(new Float32Array(MAXV*3),3);
 var uvA=new R.THREE.BufferAttribute(new Float32Array(MAXV*2),2);
 var shA=new R.THREE.BufferAttribute(new Float32Array(MAXV),1);
 [posA,uvA,shA].forEach(function(a){if(a.setUsage)a.setUsage(35048);});
 g.setAttribute('position',posA);g.setAttribute('uv',uvA);g.setAttribute('aShade',shA);
 var idxA=new R.THREE.BufferAttribute(new Uint32Array(MAXV*2),1);
 if(idxA.setUsage)idxA.setUsage(35048);
 g.setIndex(idxA);
 g.boundingSphere={center:{x:0,y:0,z:0},radius:1e9};
 var mesh=new R.THREE.Mesh(g,material(R,tex));
 mesh.name='motor3d';mesh.renderOrder=4;mesh.frustumCulled=false;
 mesh.matrixAutoUpdate=false;mesh.updateMatrix();
 return{mesh:mesh,g:g,posA:posA,uvA:uvA,shA:shA,idxA:idxA,MAXV:MAXV};
}
function fill(d,pb){
 var nv=Math.min(pb.p.length/3,d.MAXV),ni=Math.min(pb.i.length,d.MAXV*2);
 d.posA.array.set(pb.p.slice(0,nv*3));d.uvA.array.set(pb.uv.slice(0,nv*2));
 d.shA.array.set(pb.sh.slice(0,nv));d.idxA.array.set(pb.i.slice(0,ni));
 d.posA.needsUpdate=d.uvA.needsUpdate=d.shA.needsUpdate=d.idxA.needsUpdate=true;
 d.g.setDrawRange(0,ni);d.mesh.visible=ni>0;
}
function start(R,X){
 var belakang=dynMesh(R,X.papan.npc.bahan.uniforms.uT.value);
 var depan=dynMesh(R,X.papan.npcdepan.bahan.uniforms.uT.value);
 X.grup.add(belakang.mesh);X.grup.add(depan.mesh);
 var seen={},seenD={},frame=0,lastB=0,lastD=0;
 window.__NYELIP_MOTOR3D=function(list){
  var pbB=new PB(),pbD=new PB();lastB=0;lastD=0;
  list.forEach(function(e){
   if(e.pudar>0.97)return;
   var shade=(e.terang||0.9)*(1-(e.pudar||0)*0.5);
   if(e.depan){seenD[e.nama]=1;lastD++;motor(pbD,e,shade);}
   else{seen[e.nama]=1;lastB++;motor(pbB,e,shade);}
  });
  fill(belakang,pbB);fill(depan,pbD);
  frame++;
  if(frame%30===0)window.__NYELIP_MOTOR3D_DONE={belakang:lastB,depan:lastD,
   nama:Object.keys(seen),namaDepan:Object.keys(seenD),preset:preset};
 };
 window.__NYELIP_MOTOR3D_DONE={belakang:0,depan:0,nama:[],namaDepan:[],preset:preset};
 console.log('[motor3d] siap preset',preset);
}
var tries=0;
var iv=setInterval(function(){tries++;
 if(window.__NYELIP_REMAKE&&window.__NYELIP_X2&&window.__NYELIP_X2.papan&&
    window.__NYELIP_X2.papan.npc&&window.__NYELIP_X2.papan.npcdepan){
  clearInterval(iv);
  try{start(window.__NYELIP_REMAKE,window.__NYELIP_X2)}
  catch(e){console.error('[motor3d] gagal, billboard asli tetap dipakai',e);
   window.__NYELIP_MOTOR3D=null;}}
 else if(tries>900)clearInterval(iv);
},100);
})();
