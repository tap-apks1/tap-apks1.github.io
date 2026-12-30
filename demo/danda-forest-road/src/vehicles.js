// Model space is metres. Ground is y=0, the front points down -Z.
// Each rigid moving part is batched by finish, including the tread blocks.
import * as T from 'three';
import {buildLC300,buildDefender} from './suv.js'
import {buildGS} from './gs.js'
import {buildRanger} from './ranger.js'
import { buildCrf } from './crf.js';
import { buildLandCruiser } from './landcruiser.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PI=Math.PI, H=PI/2, TAU=2*PI, sides=[-1,1];
const v=a=>new T.Vector3(...a);
const up=new T.Vector3(0,1,0);
const dir=(a,b)=>new T.Quaternion().setFromUnitVectors(up,v(b).sub(v(a)).normalize());
const black=0x111416, dark=0x242628, rubber=0x222224, trim=0x35383a, steel=0x858884,
  alloy=0xc3c4bf, white=0xeeeae0, orange=0xf3460e, red=0xd91c17, amber=0xff8111;
function node(parent,x=0,y=0,z=0){
  const g=new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
}
// Object-space splatter stays locked to the moving wheels and chassis. The
// threshold decreases up the sill while the wheel shoulders stay dusty.
function weather(mat){
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float exposureLevel; varying vec4 vTrail;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vTrail=vec4(position,exposureLevel);');
    shader.fragmentShader=`
      varying vec4 vTrail;
      float gritHash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float grit(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(gritHash(i),gritHash(i+vec2(1,0)),f.x),
                   mix(gritHash(i+vec2(0,1)),gritHash(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 pp=vec2(vTrail.z+vTrail.x*.83,vTrail.y+vTrail.x*.31);
      float spray=0.;
      if(vTrail.w>.5){
        if(vTrail.w>2.5){
          float nearArch=1.-smoothstep(.45,1.1,abs(abs(vTrail.z)-1.28));
          spray=(1.-smoothstep(.39, .99+.22*nearArch,vTrail.y))*.87;
        }else if(vTrail.w>1.5){
          spray=(1.-smoothstep(.19,.95,vTrail.y))*.74;
        }else{
          spray=.26+.37*smoothstep(.18,.41,length(vTrail.yz));
        }
        vec2 skew=vec2(pp.x,pp.y-.38*pp.x);
        float grain=grit(pp*198.);
        float splash=.25*grit(6.3*pp)+.18*grit(skew*vec2(19.,45.))+.27*grit(pp*75.)+.30*grain;
        float spatter=smoothstep(.61,.68,splash+.12*spray);
        float coating=clamp(spray*(splash*.68+spatter*.91)+.09*spatter,0.,.98);
        vec3 soil=mix(vec3(.049,.035,.021),vec3(.25,.188,.126),grain*.67+grit(pp*17.)*.33);
        diffuseColor.rgb=mix(diffuseColor.rgb*(.955+.09*grain),soil,coating);
        spray=coating;
      }
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.92,spray);
    `);
  };
  return mat;
}
function glazing(){
  const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.058,metalness:.71,envMapIntensity:1.6});
  glass.onBeforeCompile=shader=>{
    // Ambient sky seen higher in the curved windscreen, dark laminated borders.
    shader.vertexShader='varying vec3 vPane;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vPane=position;');
    shader.fragmentShader='varying vec3 vPane;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 bend=vec3(vPane.x*.025,(vPane.y-1.55)*.12,vPane.z*.015);
      normal=normalize(normal+mat3(viewMatrix)*bend);
    `).replace('#include <opaque_fragment>',`
      float paneHeight=smoothstep(1.25,1.825,vPane.y);
      float sheen=.078+.37*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
      outgoingLight+=vec3(.17,.221,.27)*sheen*(.21+paneHeight*1.5);
      #include <opaque_fragment>
    `);
  };
  return glass;
}
function finishes(){
  function mat(roughness,metalness,extras){
    return new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,...extras});
  }
  return {
    matte:weather(mat(.78,.035)), paint:weather(mat(.34,.16)), metal:weather(mat(.4,.56)), window:glazing(),
    glass:mat(.15,.35,{envMapIntensity:1.45}), head:mat(.2,.09,{emissive:0xffe3ba,emissiveIntensity:1.1}),
    tail:mat(.24,.08,{emissive:0xff1003,emissiveIntensity:.42}),
    lens:mat(.26,.14,{emissive:0xff5600,emissiveIntensity:.43}),
  };
}
// Accumulate transformed indexed geometry directly. Keep a small per-build cache
// of primitives and avoid building a scene graph for the hundreds of fasteners.
class Part {
  constructor(ctx,exposure=['crf','gs','bike'].includes(ctx.type)?2:3){this.ctx=ctx;this.batches={};this.exposure=exposure;}
  cached(key,make){return this.ctx.cache[key]??=make();}
  add(geo,color,xyz,orientation,scale,finish='matte'){
    // Some radial profiles use null to retain the default rubber finish.
    finish ??= 'matte';
    const out=this.batches[finish]??={p:[],n:[],c:[],i:[]};
    const {position:p,normal:n}=geo.attributes;
    const offset=out.p.length/3, c=new T.Color(color);
    const q=orientation?.isQuaternion?orientation:new T.Quaternion().setFromEuler(new T.Euler(...(orientation||[0,0,0])));
    const vec=new T.Vector3(), size=v(scale||[1,1,1]),at=v(xyz||[0,0,0]);
    for(let j=0;j<p.count;j++){
      vec.fromBufferAttribute(p,j).multiply(size).applyQuaternion(q).add(at);
      out.p.push(vec.x,vec.y,vec.z);
      vec.fromBufferAttribute(n,j).divide(size).applyQuaternion(q).normalize();
      out.n.push(vec.x,vec.y,vec.z);
      out.c.push(c.r,c.g,c.b);
    }
    const index=geo.index?.array;
    for(let j=0;j<(index?.length||p.count);j++)out.i.push(offset+(index?index[j]:j));
  }
  box(color,xyz,dims,r=0,rot,finish){
    const geo=r?this.cached('b'+dims+','+r,()=>new RoundedBoxGeometry(...dims,1,r)):
      this.cached('box',()=>new T.BoxGeometry());
    this.add(geo,color,xyz,rot,r?null:dims,finish);
  }
  oval(color,xyz,size,rot,finish){
    this.add(this.cached('oval',()=>new T.SphereGeometry(1,16,10)),color,xyz,rot,size,finish);
  }
  rod(color,a,b,r,finish,n=10,r2=r){
    const len=v(a).distanceTo(v(b));
    if(len<1e-6)return;
    const geo=this.cached('c'+n+','+r2/r,()=>new T.CylinderGeometry(r2/r,1,1,n));
    this.add(geo,color,v(a).lerp(v(b),.5).toArray(),dir(a,b),[r,len,r],finish);
  }
  beam(color,a,b,w,d,finish,round=0){
    this.box(color,v(a).lerp(v(b),.5).toArray(),[w,v(a).distanceTo(v(b)),d],round,dir(a,b),finish);
  }
  pipe(color,points,r,finish,steps=0){
    if(steps){
      const curve=new T.CatmullRomCurve3(points.map(v));
      this.add(new T.TubeGeometry(curve,steps,r,7,false),color,null,null,null,finish);
    }else for(let k=1;k<points.length;k++)this.rod(color,points[k-1],points[k],r,finish,7);
  }
  ring(color,xyz,r,t,rot=[0,H,0],finish,segments=32){
    this.add(this.cached('o'+[r,t,segments],()=>new T.TorusGeometry(r,t,7,segments)),color,xyz,rot,null,finish);
  }
  patch(color,p,i,finish){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));g.setIndex(i);
    g.computeVertexNormals();
    this.add(g,color,null,null,null,finish);
  }
  // Closed section lofts along Y. Rows [height, centre X, centre Z, half width, half depth].
  loft(color,rows,finish,power=.85,count=16){
    const p=[],i=[];
    const signed=x=>Math.sign(x)*Math.pow(Math.abs(x),power);
    for(let j=0;j<rows.length;j++){
      const [y,x,z,w,d]=rows[j];
      for(let k=0;k<count;k++){
        const a=k*TAU/count;
        p.push([x+w*signed(Math.cos(a)),y,z+d*signed(Math.sin(a))]);
        if(!j)continue;
        const a0=(j-1)*count+k,b0=(j-1)*count+(k+1)%count;
        i.push(a0,a0+count,b0,b0,a0+count,b0+count);
      }
    }
    const last=p.length-count;
    for(let k=1;k<count-1;k++)i.push(0,k,k+1,last,last+k+1,last+k);
    this.patch(color,p,i,finish);
  }
  // Extrude a bespoke silhouette whose coordinates are [z,y].
  side(color,x0,x1,profile,finish){
    const pts=profile.map(([z,y])=>new T.Vector2(-z,y));
    const g=new T.ExtrudeGeometry(new T.Shape(pts),{bevelEnabled:false,depth:Math.abs(x0-x1)});
    this.add(g,color,[Math.min(x0,x1),0,0],[0,H,0],null,finish);
  }
  finish(parent){
    for(const [name,{p,n,c,i}] of Object.entries(this.batches)){
      const g=new T.BufferGeometry();
      for(const [key,val] of [['position',p],['normal',n],['color',c]])
        g.setAttribute(key,new T.Float32BufferAttribute(val,3));
      g.setAttribute('exposureLevel',new T.BufferAttribute(new Float32Array(p.length/3).fill(this.exposure),1));
      g.setIndex(i);
      const m=new T.Mesh(g,this.ctx.mats[name]);
      m.castShadow=m.receiveShadow=true;
      parent.add(m);
    }
    this.batches={};
  }
}

// Lettering is drawn once at build time. A decal needs no external images or fonts.
function decal(parent,txt,pos,width,height,rot=0,fg='#eae7de',bg='',font='Arial'){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const c=canvas.getContext('2d');if(!c)return;
  if(bg){c.fillStyle=bg;c.fillRect(0,0,512,128);}
  c.font='900 104px '+font+', sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillStyle=fg;
  c.save();c.translate(256,70);c.scale(455/Math.max(c.measureText(txt).width,1),1);
  c.fillText(txt,0,0);c.restore();
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const plane=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({
    map:tex,transparent:!bg,roughness:.55,alphaTest:.1,polygonOffset:true,polygonOffsetFactor:-1,
  }));
  plane.position.set(...pos);plane.rotation.y=rot;plane.receiveShadow=true;
  parent.add(plane);
}
function tyre(part,R,W,rim,bike){
  const half=W/2,t=bike?.017:.023,shoulder=R-t;
  const profile=[[rim-.007,-.56],[rim+.008,-.80],[rim+.03,-.95],
    [rim+.036,-1],[shoulder-(bike?.014:.036),-.94],[shoulder-.009,-.77],[shoulder-.002,-.5],
    [shoulder,0],[shoulder-.002,.5],[shoulder-.009,.77],[shoulder-(bike?.014:.036),.94],
    [rim+.036,1],[rim+.03,.95],[rim+.008,.8],[rim-.007,.56]];
  part.add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h*half)),48),rubber,null,[0,0,-H]);
  const steps=bike?32:36, bands=bike?3:5;
  for(let k=0;k<steps;k++){
    for(let j=0;j<bands;j++){
      const flank=j===0||j===bands-1,sign=j<(bands-1)/2?-1:1;
      const a=TAU*(k+.17*(j%2)+.11*(k%2)*sign)/steps;
      const r=shoulder+(flank?-.003:.006),x=(j-(bands-1)/2)*W/bands;
      const q=new T.Quaternion().setFromEuler(new T.Euler(a,0,-sign*(flank?.54:.06)))
        .multiply(new T.Quaternion().setFromAxisAngle(up,sign*(k%2?.29:-.16)));
      part.box(k%3?0x282728:0x2d2c2a,[x,r*Math.cos(a),r*Math.sin(a)],
        [W/bands*(flank?1.16:.93),t*1.34,TAU*R/steps*(flank?.60:.69)],0,q);
    }
  }
  for(const s of sides){
    for(const [d,h,tube] of [[.01,.84,.004],[.041,.99,.003],[.053,1,.002]])
      part.ring(0x303030,[s*h*half,0,0],rim+d,tube);
  }
}
function truckWheel(ctx){
  const wheel=new T.Group(),p=new Part(ctx,1);
  tyre(p,.423,.294,.221,false);
  p.rod(black,[-.118,0,0],[.107,0,0],.224,null,40);
  p.rod(0x545352,[.097,0,0],[.114,0,0],.164,'metal',32);
  p.ring(0x797976,[.122,0,0],.211,.009,undefined,'metal',40);
  p.ring(0x35383c,[.126,0,0],.19,.016,undefined,'metal',40);
  for(let j=0;j<6;j++){
    const a=TAU*j/6,co=Math.cos(a),si=Math.sin(a);
    for(const d of sides){
      p.beam(0x48494a,[.145,co*.058,si*.058],[.125,co*.19-si*d*.036,si*.19+co*d*.036],
        .039,.028,'metal',.004);
    }
    p.rod(alloy,[.154,.055*co,.055*si],[.168,.055*co,.055*si],.011,'metal',6);
    for(let k=0;k<3;k++){
      const b=a+TAU*k/18;
      p.rod(steel,[.136,.192*Math.cos(b),.192*Math.sin(b)],[.144,.192*Math.cos(b),.192*Math.sin(b)],.006,'metal',6);
    }
  }
  p.rod(trim,[.107,0,0],[.156,0,0],.08,'metal',16);
  p.rod(black,[.151,0,0],[.18,0,0],.036,null,16);
  p.ring(orange,[.18,0,0],.026,.003,undefined,'metal');
  p.finish(wheel);return wheel;
}
function spring(p,a,b,r,n,wire,color){
  const points=[];
  for(let i=0;i<=n*10;i++){
    const angle=TAU*i/10,t=i/(n*10);
    points.push([a[0]+r*Math.sin(angle),a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+r*Math.cos(angle)]);
  }
  p.pipe(color,points,wire,'paint',n*10);
}

function buildTruck(root,ctx){
  const body=node(root),p=new Part(ctx),wheels=[];
  const sand=0xd8c4a0,light=0xe6d6b6,shade=0xaa9574,edge=0x645746;
  const wheel=truckWheel(ctx);
  // On both axles the complete upright can move vertically while the hub spins.
  for(const z of [-1.28,1.28])for(const s of sides){
    const knuckle=node(root,s*.805,.423,z),hub=node(knuckle);
    const tire=wheel.clone();if(s<0)tire.rotation.y=PI;hub.add(tire);
    wheels.push({knuckle,hub,z});
  }
  const spare=wheel;
  spare.position.set(.064,1.187,2.077);spare.rotation.y=-H;body.add(spare);
  // Open wheel wells and running gear under a separate steel ladder frame.
  p.box(black,[0,.581,0],[1.238,.428,3.85],.052);
  p.box(0x3e3e38,[0,.367,-1.57],[.882,.12,.68],.032,[.15,0,0],'metal');
  for(const z of [-1.28,1.28]){
    p.rod(black,[-.824,.41,z],[.824,.41,z],.064);
    p.oval(trim,[0,.403,z],[.173,.143,.157]);
    for(const s of sides){
      p.beam(trim,[s*.544,.41,z],[s*.47,.398,z*.38],.089,.053,'metal');
      p.rod(steel,[s*.599,.4,z],[s*.532,.883,z-.05],.024,'metal');
      spring(p,[s*.536,.431,z],[s*.536,.81,z],.065,7,.008,0xaa4b20);
      p.box(0x18191a,[s*.778,.457,z+.51],[.303,.334,.027],.012,[.097,0,0]);
    }
  }
  p.rod(steel,[-.45,.387,1.38],[-.51,.343,1.937],.049,'metal');
  p.rod(black,[-.509,.343,1.934],[-.513,.342,1.949],.042);

  const arch=[[-.528,.521],[-.52,.712],[-.355,.944],[-.243,.994],[.243,.994],[.355,.944],[.52,.712],[.528,.521]];
  const cut=z=>arch.map(([dz,y])=>[dz+z,y]);
  const profile=[[-1.948,.545],...cut(-1.28),...cut(1.28),[1.931,.537],[1.931,1.238],[-1.785,1.238],[-1.948,1.186]];
  p.side(sand,-.862,.862,profile,'paint');
  p.box(sand,[0,1.191,.002],[1.742,.136,3.82],.034,null,'paint');
  p.box(light,[0,1.251,-1.318],[1.703,.075,1.186],.032,[.027,0,0],'paint');
  p.box(sand,[0,1.288,-1.312],[1.189,.061,1.04],.03,[.028,0,0],'paint');

  for(const s of sides){
    const side=(color,x,d,pts,finish)=>p.side(color,s*x,s*(x+d),pts,finish);
    const seam=(pts,r=.005,c=edge,x=.868)=>p.pipe(c,pts.map(([z,y])=>[s*x,y,z]),r);
    for(const z of [-1.28,1.28]){
      const inner=cut(z);
      // A dark moulded wheel housing closes the back of the well.
      side(black,.595,.039,[...inner,[z+.528,.425],[z-.528,.425]]);
      const lining=inner.map(([zz,y])=>[z+(zz-z)*.974,y-.018]);
      side(0x242527,.618,.235,[...inner,...lining.reverse()]);
      const outer=arch.map(([dz,y])=>[dz*1.128+z,y+(y-.521)*.18]);
      side(0x17181a,.831,.131,[...inner,...outer.slice().reverse()]);
      seam(outer,.014,trim,.96);
      seam(inner,.011,black,.961);
      for(let k=1;k<7;k++){
        const y=(inner[k][1]+outer[k][1])/2,zz=(inner[k][0]+outer[k][0])/2;
        p.rod(steel,[s*.962,y,zz],[s*.971,y,zz],.01,'metal',6);
      }
    }
    // Door recesses, hinges, rock sliders and graphics on the aluminium skins.
    p.box(black,[s*.858,.526,.001],[.12,.093,1.489],.019);
    p.box(0x474949,[s*.897,.486,.001],[.227,.051,1.33],.02,null,'metal');
    for(let k=0;k<12;k++)p.box(dark,[s*.954,.514,k*.103-.557],[.095,.01,.027]);
    seam([[-.703,1.247],[-.703,.611],[-.662,.56],[.384,.56],[.43,.613],[.43,1.247]]);
    seam([[1.572,1.111],[1.572,1.23]]);
    for(const y of [.691,1.1]){
      p.box(shade,[s*.878,y,-.699],[.043,.059,.133],.01,null,'paint');
      p.rod(steel,[s*.898,y-.034,-.698],[s*.898,y+.034,-.698],.011,'metal');
    }
    p.box(trim,[s*.872,1.132,.276],[.034,.084,.184],.016);
    p.box(black,[s*.895,1.146,.276],[.047,.033,.175],.012);
    p.box(dark,[s*.876,1.222,.016],[.034,.021,3.77],.008);
    p.box(black,[s*.873,1.131,-1.374],[.034,.094,.36],.011);
    for(let k=0;k<8;k++)p.box(0x474744,[s*.894,1.131,-1.533+k*.045],[.021,.077,.013],.004,[.26,0,0]);
    p.box(amber,[s*.888,1.134,-1.072],[.035,.048,.114],.012,null,'lens');
    const tail=[[.495,.72],[.671,.72],[.766,1.086],[1.82,1.086],[1.82,1.188],[.744,1.188]];
    side(0x433e36,.863,.005,tail,'paint');
    side(0xb1522b,.869,.004,[[.595,.881],[.68,.881],[.783,1.103],[1.82,1.103],[1.82,1.153],[.746,1.153]],'paint');
    side(0x625545,.863,.004,[[-.609,.647],[.34,.647],[.34,.708],[-.129,.708],[-.258,.784],[-.393,.685],[-.53,.739]],'paint');
    decal(body,'D A N D A',[s*.869,.809,.119],.439,.085,s*H,'#3c3932');
    // Dark framed glazing. The windshield and A posts share a common rake.
    side(black,.762,.058,[[-.78,1.238],[-.456,1.855],[1.829,1.855],[1.89,1.238]]);
    side(0x253139,.82,.008,[[-.691,1.303],[-.433,1.801],[.358,1.801],[.358,1.303]],'window');
    side(0x243138,.82,.008,[[.502,1.303],[.502,1.801],[1.589,1.801],[1.609,1.303]],'window');
    side(sand,.829,.024,[[-.812,1.23],[-.488,1.86],[-.427,1.86],[-.732,1.23]],'paint');
    side(sand,.829,.024,[[1.636,1.23],[1.613,1.864],[1.877,1.864],[1.918,1.23]],'paint');
    p.box(sand,[s*.836,1.55,.426],[.038,.626,.068],.008,null,'paint');
    p.box(black,[s*.834,1.553,1.265],[.016,.538,.027]);
    p.box(dark,[s*.832,1.516,-.44],[.015,.456,.023]);
    p.box(sand,[s*.804,1.832,.708],[.106,.072,2.39],.014,null,'paint');
    // Fold-out mirrors and roof rain rails.
    p.rod(black,[s*.846,1.262,-.606],[s*.988,1.405,-.606],.022);
    p.box(dark,[s*1.002,1.434,-.596],[.176,.198,.095],.039);
    p.box(0x64757b,[s*1.002,1.434,-.543],[.151,.165,.012],.005,null,'glass');
    p.box(trim,[s*.875,1.874,.693],[.032,.036,2.51],.009);
    p.box(trim,[s*.588,1.307,-.841],[.228,.019,.051],.005);
    for(let j=0;j<5;j++)p.box(black,[s*.706,1.291,-.88-.044*j],[.208,.017,.021],.006);
  }
  p.box(black,[0,1.513,-.615],[1.642,.71,.043],.017,[.48,0,0]);
  p.box(0x26343c,[0,1.55,-.627],[1.534,.548,.024],.008,[.48,0,0],'window');
  for(const x of [-.316,.409]){
    p.rod(black,[x,1.306,-.816],[x-.179,1.39,-.752],.011);
    p.rod(dark,[x-.439,1.371,-.746],[x+.044,1.441,-.718],.014);
  }
  // Air intake follows the right-hand A-pillar.
  p.pipe(black,[[.876,1.032,-.979],[.91,1.285,-.957],[.887,1.404,-.788],[.879,1.896,-.553]],.055,'matte',16);
  p.box(trim,[.877,1.898,-.579],[.15,.119,.193],.036);
  p.box(black,[.877,1.905,-.673],[.114,.078,.015]);
  for(let i=-1;i<=1;i++)p.box(steel,[.877,1.905+.024*i,-.682],[.111,.005,.007]);
  p.box(sand,[0,1.546,1.84],[1.701,.63,.12],.024,null,'paint');
  p.box(black,[0,1.536,1.905],[1.271,.546,.048],.022);
  p.box(0x25343b,[0,1.539,1.926],[1.195,.481,.026],.01,null,'window');
  for(const s of sides){
    p.box(sand,[s*.767,1.552,1.91],[.145,.573,.04],.013,null,'paint');
    p.box(dark,[s*.744,.88,1.944],[.187,.467,.073],.032);
    for(let i=0;i<3;i++){
      const y=.73+.147*i;
      p.box([red,white,red][i],[s*.744,y,1.99],[.14,.112,.039],.015,null,i===1?'glass':'tail');
      for(const d of sides)p.box(i===1?steel:0xa20d09,[s*.744,y+d*.023,2.011],[.119,.005,.003]);
    }
    p.box(amber,[s*.744,.899,2.011],[.13,.041,.012],.005,null,'lens');
    p.box(black,[s*.628,1.727,1.949],[.111,.067,.069],.008);
  }
  // Split tailgate, hinges and rear wiper tucked above the spare.
  for(const s of sides){
    p.box(edge,[s*.634,1.174,1.933],[.009,1.167,.009]);
    p.box(edge,[s*.634,1.549,1.905],[.009,.532,.01]);
  }
  for(const y of [.82,1.177]){
    p.box(shade,[.625,y,1.947],[.112,.054,.036],.008,null,'paint');
    p.rod(steel,[.636,y-.031,1.961],[.636,y+.031,1.961],.01,'metal');
  }
  p.rod(black,[.386,1.771,1.961],[.134,1.667,1.973],.014);
  p.rod(dark,[-.207,1.644,1.973],[.366,1.677,1.973],.013);
  p.box(black,[0,1.835,1.922],[.471,.073,.056],.013);
  p.box(red,[0,1.837,1.955],[.422,.032,.016],.007,null,'tail');
  p.box(black,[.067,1.171,1.978],[.408,.527,.166],.021);
  p.box(trim,[-.415,.671,1.963],[.413,.129,.043],.009);
  decal(body,'DD - 042',[-.415,.671,1.987],.383,.111,0,'#1f2627','#eee9df');
  p.box(black,[-.536,1.11,1.962],[.08,.199,.063],.014);
  p.box(steel,[-.561,1.127,1.998],[.022,.16,.037],.009,null,'metal');
  p.box(0x535353,[.563,.691,1.945],[.115,.059,.035],.005);
  // Recessed grille with individual headlight optics and brushed hoops.
  p.box(black,[0,.929,-1.952],[1.668,.513,.076],.033);
  for(let k=0;k<7;k++)p.box(trim,[0,.754+.061*k,-1.999],[.943,.025,.031],.007,null,'metal');
  for(const s of sides){
    p.box(dark,[s*.654,.956,-1.993],[.339,.375,.046],.019);
    p.rod(steel,[s*.645,.986,-2.001],[s*.645,.986,-2.024],.143,'metal',32);
    p.rod(0x333735,[s*.645,.986,-2.025],[s*.645,.986,-2.041],.128,'glass',32);
    p.ring(white,[s*.645,.986,-2.047],.102,.011,[0,0,0],'head');
    p.rod(0xabaea7,[s*.645,.986,-2.045],[s*.645,.986,-2.056],.068,'glass',24);
    p.rod(white,[s*.645,.986,-2.059],[s*.645,.986,-2.063],.046,'head',24);
    p.box(amber,[s*.652,.788,-2.023],[.264,.046,.034],.01,null,'lens');
    p.box(black,[s*.778,1.23,-1.777],[.068,.055,.112],.016);
  }
  p.box(dark,[0,.963,-2.027],[.461,.115,.035],.012);
  decal(body,'D A N D A',[0,.963,-2.047],.437,.089,PI);
  for(const s of sides){
    const z=s>0?1.977:-2.001;
    p.box(0x202326,[0,.527,z],[1.864,.196,.196],.048);
    p.box(trim,[0,.59,z],[1.737,.065,.207],.021,null,'metal');
    for(const d of sides){
      p.box(black,[d*.54,.51,z+s*.096],[.133,.085,.062],.017);
      p.ring(0xcf3818,[d*.54,.466,z+s*.131],.046,.012,[0,0,0],'paint',16);
      p.box(black,[d*.775,.536,z+s*.084],[.192,.089,.052],.016);
      p.box(s>0?red:white,[d*.775,.539,z+s*.112],[.138,.047,.011],.005,null,s>0?'paint':'head');
    }
  }
  p.box(black,[0,.631,-2.069],[.743,.261,.156],.026);
  p.box(steel,[0,.605,-2.157],[.373,.093,.035],.015,null,'metal');
  p.box(black,[0,.605,-2.177],[.318,.045,.009],.004);
  p.pipe(trim,[[-.417,.537,-2.141],[-.373,.753,-2.137],[-.298,.797,-2.135],
    [.298,.797,-2.135],[.373,.753,-2.137],[.417,.537,-2.141]],.026,'metal');
  p.box(trim,[0,.372,2.014],[.117,.136,.257],.01);
  p.oval(steel,[0,.444,2.14],[.037,.038,.037],null,'metal');
  p.box(light,[0,1.905,.69],[1.755,.115,2.512],.054,null,'paint');
  // Rack with recovery boards and a strapped, weatherproof cargo case.
  for(const s of sides){
    for(const z of [-.253,.701,1.684]){
      p.box(trim,[s*.762,1.984,z],[.096,.112,.12],.013);
    }
    for(const y of [2.008,2.119]){
      p.rod(dark,[s*.762,y,-.422],[s*.762,y,1.795],.022,'metal');
      p.rod(dark,[-.769,y,s===1?1.795:-.422],[.769,y,s===1?1.795:-.422],.022,'metal');
    }
    for(let i=0;i<6;i++)p.rod(trim,[s*.762,2.008,-.411+i*.44],[s*.762,2.122,-.411+i*.44],.016,'metal');
  }
  for(let i=0;i<9;i++)p.box(black,[0,2.013,-.407+i*.271],[1.531,.038,.067],.009);
  p.box(dark,[0,2.055,-.454],[1.403,.111,.112],.018);
  for(let k=0;k<22;k++)p.box(0xa7afaf,[k*.061-.64,2.055,-.512],[.047,.048,.013],.005,null,'glass');
  p.box(0x474b3c,[-.247,2.126,1.079],[.862,.193,1.087],.048);
  p.box(0x636352,[-.247,2.198,1.079],[.866,.079,1.091],.028);
  for(let j=0;j<5;j++)p.box(0x565948,[-.563+j*.155,2.236,1.079],[.081,.026,1.017],.012);
  for(const z of [.74,1.44]){
    p.box(0x322d26,[-.247,2.242,z],[.874,.026,.051],.009);
    for(const d of sides)p.box(black,[-.247+d*.438,2.136,z],[.024,.219,.053],.009);
  }
  for(let k=0;k<2;k++){
    const y=2.068+k*.057;
    p.box(0xc34b1d,[.457,y,.968],[.332,.068,1.23],.032);
    for(let j=0;j<16;j++)for(const d of sides)
      p.box(0xe96929,[.457+d*.119,y+.038,.434+j*.071],[.047,.027,.039]);
  }
  for(const z of [.611,1.325])p.box(black,[.457,2.164,z],[.368,.039,.062],.014);
  p.box(0x292827,[0,1.336,-.734],[1.62,.016,.086],.006);
  p.finish(body);
  let roll=0,pitch=0,previous=0;
  return ({speed=0,steer=0,dt=0,brake=false,compressions=[]})=>{
    const acc=dt>.001?(speed-previous)/dt:0; previous=speed;
    const smooth=1-Math.exp(-8*dt);
    roll+=(T.MathUtils.clamp(speed*speed*steer*.0015,-.047,.047)-roll)*smooth;
    pitch+=(T.MathUtils.clamp(acc*.0026,-.035,.035)-pitch)*smooth;
    body.rotation.set(pitch,0,roll);
    wheels.forEach(({knuckle,hub,z},i)=>{
      knuckle.position.y=.423+T.MathUtils.clamp(compressions[i]||0,-.095,.095);
      knuckle.rotation.y=z<0?-steer:0;
      hub.rotation.x-=speed*dt/.423;
    });
    ctx.mats.tail.emissiveIntensity=brake?3.4:.42;
  };
}

export function createVehicle(type){
  const root=new T.Group(),ctx={type,mats:finishes(),cache:{}};
  root.name=({lc300:'2026 Toyota Land Cruiser 300 GR Sport',defender:'Land Rover Defender 110',gs:'BMW R 1300 GS Adventure',ranger:'Ford Ranger Raptor',bike:'Danda 450',truck:'Danda 4x4',crf:'Honda CRF300L',lc:'Toyota Land Cruiser 250'})[type];
  const build=({lc300:buildLC300,defender:buildDefender,ranger:buildRanger,gs:buildGS,bike:buildBike,truck:buildTruck,crf:buildCrf,lc:buildLandCruiser})[type];
  const update=build(root,ctx);
  ctx.cache={};
  return {root,update};
}

function motoWheel(parent,ctx,front){
  const radius=front?.347:.335,width=front?.109:.15, rim=front?.267:.235;
  const wheel=node(parent,0,radius,front?-.745:.745),p=new Part(ctx,1);
  tyre(p,radius,width,rim,true);
  p.rod(steel,[-.068,0,0],[.068,0,0],.039,'metal',20);
  const out=front?.033:.044;
  for(const s of sides){
    p.ring(dark,[s*out*.46,0,0],rim-.005,.02,undefined,'metal',40);
    p.ring(0xed5917,[s*out,0,0],rim-.004,.003,undefined,'paint',40);
    p.ring(black,[s*.037,0,0],.044,.01,undefined,'metal',18);
    for(let j=0;j<18;j++){
      const a=TAU*j/18+(s<0?0:PI/18),b=a+(j%2?.65:-.65);
      p.rod(alloy,[s*.033,.038*Math.cos(b),.038*Math.sin(b)],[s*out*.44,(rim-.017)*Math.cos(a),(rim-.017)*Math.sin(a)],.0022,'metal',5);
    }
  }
  // Floating brake discs, threaded rotors and rear sprocket.
  const r=front?.116:.095,x=front?-.061:.079;
  p.ring(0xadada5,[x,0,0],r,.013,undefined,'metal',40);
  for(let j=0;j<8;j++){
    const a=TAU*j/8,b=a+.32;
    p.beam(steel,[x,.035*Math.cos(a),.035*Math.sin(a)],[x,r*Math.cos(b),r*Math.sin(b)],.009,.019,'metal');
    p.rod(alloy,[x-.007,.089*Math.cos(b),.089*Math.sin(b)],[x+.007,.089*Math.cos(b),.089*Math.sin(b)],.005,'metal',6);
    for(let k=-1;k<=1;k++){
      const c=a+k*.25;
      p.rod(dark,[x-.013,r*Math.cos(c),r*Math.sin(c)],[x+.013,r*Math.cos(c),r*Math.sin(c)],.004);
    }
  }
  if(!front){
    p.ring(0xb48544,[-.089,0,0],.124,.012,undefined,'metal');
    for(let k=0;k<8;k++){
      const a=TAU*k/8;
      p.beam(0xa67d40,[-.089,0,0],[-.089,.121*Math.cos(a),.121*Math.sin(a)],.01,.016,'metal');
    }
  }
  p.finish(wheel);return wheel;
}

function engine(p){
  // Engine castings, cooling fins, lower cradle, exhaust header, hoses.
  p.box(0x5f5e56,[0,.462,.003],[.275,.245,.36],.067,[.12,0,0],'metal');
  p.box(0x3e4141,[0,.613,-.094],[.208,.222,.198],.024,[-.294,0,0],'metal');
  for(let j=0;j<9;j++)
    p.box(steel,[0,.556+.017*j,-.078-.005*j],[.247,.009,.218],.004,[-.294,0,0],'metal');
  p.box(alloy,[0,.715,-.126],[.221,.068,.192],.021,[-.294,0,0],'metal');
  p.box(0x555858,[0,.318,-.017],[.243,.057,.36],.018,null,'metal');
  p.box(steel,[0,.356,-.222],[.245,.129,.032],.012,[-.569,0,0],'metal');
  p.pipe(0x9a7a56,[[.047,.657,-.201],[.067,.614,-.311],[.083,.469,-.314],
    [.15,.432,-.252],[.165,.469,-.195],[.157,.614,.012],[.129,.689,.321],[.134,.779,.493]],.029,'metal',24);
  for(const s of sides){
    const z=s>0?.054:-.036;
    p.rod(steel,[s*.102,.465,z],[s*.157,.465,z],.11,'metal',24);
    p.rod(0x51524e,[s*.156,.465,z],[s*.168,.465,z],.089,'metal',24);
    p.rod(0x393b39,[s*.168,.465,z],[s*.175,.465,z],.038,'metal',16);
    for(let j=0;j<7;j++){
      const a=j*TAU/7,y=.465+.097*Math.sin(a),zz=z+.097*Math.cos(a);
      p.rod(alloy,[s*.158,y,zz],[s*.165,y,zz],.006,'metal',6);
    }
    p.pipe(0xd54711,[[s*.054,.966,-.394],[s*.11,.758,-.005],[s*.114,.497,.167],[s*.09,.362,.094],
      [s*.1,.35,-.175],[s*.067,.464,-.267],[s*.067,.673,-.315],[s*.053,.949,-.402]],.018,'paint',18);
    p.rod(0xcd4113,[s*.108,.507,.176],[s*.122,.92,.587],.017,'paint');
    p.box(black,[s*.117,.783,-.278],[.033,.253,.158],.013,[-.28,0,0]);
    for(let k=0;k<6;k++)
      p.box(steel,[s*.102,.663+k*.033,-.321-k*.009],[.081,.006,.087],0,[-.28,0,0],'metal');
    p.pipe(black,[[s*.145,.618,-.131],[s*.162,.731,-.208],[s*.155,.802,-.265]],.009,'matte',8);
    p.beam(steel,[s*.105,.48,.139],[s*.105,.335,.748],.05,.073,'metal',.014);
    p.rod(steel,[s*.064,.335,.745],[s*.136,.335,.745],.03,'metal',12);
    p.rod(dark,[s*.136,.335,.745],[s*.145,.335,.745],.019,'metal',6);
    p.rod(black,[s*.103,.346,.071],[s*.299,.346,.071],.014);
    p.box(steel,[s*.23,.352,.071],[.145,.023,.065],.007,null,'metal');
  }
  p.rod(steel,[0,.461,.184],[0,.87,.329],.039,'metal');
  spring(p,[0,.527,.215],[0,.841,.322],.054,9,.009,0xf6bc4d);
  p.rod(0xab864d,[-.109,.49,.094],[-.101,.465,.751],.009,'metal');
  p.rod(0xab864d,[-.109,.39,.094],[-.101,.205,.753],.009,'metal');
  p.box(0x514d44,[-.123,.481,.472],[.031,.023,.342],.007);
  p.box(0x8c5934,[.104,.411,.65],[.042,.092,.054],.012,null,'metal');
}
function bikeBody(body,ctx){
  const p=new Part(ctx);
  engine(p);
  p.loft(orange,[
    [.683,0,-.103,.099,.181],[.801,0,-.114,.149,.225],[.925,0,-.122,.163,.229],
    [.985,0,-.172,.146,.2],[1.015,0,-.222,.092,.116],[1.02,0,-.228,.073,.083]],
    'paint',.73);
  p.rod(dark,[0,1.017,-.23],[0,1.039,-.23],.052,'metal',12);
  // Raised saddle and tapered rear mudguard, with panel breaks on both sides.
  p.side(0x1e2123,-.106,.106,[[-.177,.978],[-.094,.889],[.113,.87],[.338,.904],[.647,.953],
    [.597,.995],[.413,.979],[.176,.938],[.043,.937]],'matte');
  p.side(orange,-.101,.101,[[.36,.926],[.487,.914],[.939,.992],[.986,1.03],[.811,1.032],[.431,.982]],'paint');
  for(const s of sides){
    const plate=(c,x,pts)=>p.side(c,x*s,(x+.009)*s,pts,'paint');
    plate(orange,.139,[[-.424,.937],[-.361,.708],[-.279,.624],[-.042,.824],[.084,.91],[-.164,.999]]);
    plate(white,.149,[[-.397,.915],[-.285,.763],[-.097,.865],[-.026,.93],[-.19,.982]]);
    plate(black,.16,[[-.362,.814],[-.293,.726],[-.173,.846],[-.274,.819],[-.132,.944]]);
    plate(0xf23d0b,.171,[[-.358,.793],[-.275,.76],[-.223,.86]]);
    plate(orange,.114,[[.095,.888],[.252,.669],[.464,.766],[.791,.977],[.595,.967]]);
    plate(white,.128,[[.201,.847],[.294,.721],[.637,.92],[.439,.92]]);
    plate(0x303032,.139,[[.397,.775],[.686,.926],[.595,.926]]);
    decal(body,'45',[s*.141,.849,.371],.124,.112,s*H,'#202021');
    plate(black,.153,[[-.28,.642],[-.325,.692],[-.266,.824],[-.294,.711]]);
    plate(0xca3108,.161,[[-.398,.919],[-.214,.945],[-.292,.913]]);
    p.box(0x37393b,[s*.096,.771,.3],[.036,.102,.147],.016);
    p.rod(steel,[s*.117,.802,.292],[s*.137,.802,.292],.008,'metal',6);
    plate(black,.16,[[-.329,.683],[-.308,.671],[-.178,.785]]);
    p.rod(steel,[s*.152,.746,-.313],[s*.167,.746,-.313],.009,'metal',6);
    p.box(black,[s*.13,.973,.847],[.109,.064,.031],.01);
    p.rod(black,[s*.09,.98,.857],[s*.213,.98,.857],.011);
    p.box(amber,[s*.21,.979,.87],[.061,.031,.041],.013,null,'lens');
  }
  // Heat shield and rolled lip of the muffler.
  const exhaust=(c,y,z,yy,zz,r,r2=r)=>p.rod(c,[.162,y,z],[.162,yy,zz],r,'metal',20,r2);
  exhaust(0x85827b,.73,.41,.803,.582,.039,.066);
  exhaust(0xa8a7a2,.803,.579,.905,.863,.066,.061);
  exhaust(trim,.905,.863,.925,.909,.062,.044);
  exhaust(steel,.922,.905,.939,.945,.042);
  exhaust(black,.939,.945,.94,.948,.033);
  for(const z of [.61,.813]){
    const y=.815+(z-.61)*.355;
    exhaust(0x50504e,y,z,y+.005,z+.017,.068);
  }
  p.box(black,[0,.98,.951],[.201,.056,.085],.015);
  p.box(red,[0,.984,.992],[.174,.049,.035],.011,null,'tail');
  p.box(black,[0,.868,.946],[.182,.178,.027],.009,[-.417,0,0]);
  p.box(white,[0,.847,.977],[.181,.096,.014],.006);
  decal(body,'DD 450',[0,.849,.986],.168,.073,0,'#242525');
  p.finish(body);
}
function bikeFront(front,ctx){
  const p=new Part(ctx);
  for(const s of sides){
    const x=s*.09;
    p.rod(alloy,[x,.33,-.75],[x,.785,-.575],.022,'metal',16);
    p.rod(0xd49339,[x,.665,-.62],[x,1.086,-.458],.029,'metal',16);
    p.rod(black,[x,.654,-.625],[x,.689,-.61],.033,'metal',12);
    p.rod(alloy,[x,.981,-.504],[x,1.069,-.465],.031,'metal',16);
    p.beam(white,[x,.353,-.773],[x,.649,-.661],.067,.053,'paint',.022);
    p.beam(orange,[x+s*.031,.447,-.747],[x+s*.031,.624,-.68],.009,.037,'paint');
    p.rod(steel,[0,.347,-.745],[s*.128,.347,-.745],.026,'metal',12);
    p.rod(black,[s*.128,.347,-.745],[s*.134,.347,-.745],.015,'metal',6);
    // Tapered handlebar with hand guards, clutch/brake levers and mirrors.
    p.pipe(0x686967,[[0,1.11,-.469],[s*.13,1.11,-.469],[s*.22,1.16,-.453],[s*.432,1.172,-.396]],.014,'metal',9);
    p.rod(black,[s*.286,1.165,-.437],[s*.423,1.171,-.398],.021);
    p.rod(steel,[s*.251,1.158,-.454],[s*.414,1.15,-.469],.008,'metal');
    p.box(orange,[s*.366,1.175,-.509],[.18,.079,.054],.023,[0,-s*.21,0],'paint');
    p.pipe(trim,[[s*.424,1.171,-.396],[s*.458,1.17,-.46],[s*.434,1.173,-.499],[s*.256,1.165,-.482]],.009,'matte',8);
    p.pipe(black,[[s*.25,1.165,-.45],[s*.271,1.268,-.46],[s*.339,1.31,-.449]],.007);
    p.oval(black,[s*.348,1.322,-.45],[.064,.046,.02],[0,-s*.38,s*.18]);
    p.oval(0x455760,[s*.341,1.322,-.44],[.057,.039,.014],[0,-s*.38,s*.18],'glass');
    p.rod(dark,[s*.061,1.01,-.52],[s*.169,1.023,-.537],.009);
    p.box(amber,[s*.159,1.023,-.542],[.059,.035,.037],.012,null,'lens');
    p.pipe(black,[[s*.264,1.16,-.441],[s*.136,1.225,-.497],[s*.069,1.025,-.455],[s*.085,.937,-.482]],.005,'matte',12);
  }
  p.box(0x75442b,[-.089,.426,-.678],[.048,.094,.058],.018,[-.412,0,0],'metal');
  p.pipe(black,[[-.087,.431,-.682],[-.119,.653,-.611],[-.132,.997,-.547],[-.103,1.186,-.515],[-.26,1.153,-.464]],.006,'matte',16);
  p.box(trim,[0,1.042,-.476],[.219,.055,.107],.018,null,'metal');
  p.box(black,[0,1.12,-.467],[.221,.066,.071],.024);
  p.side(orange,-.083,.083,[[-1.098,.796],[-1.036,.827],[-.789,.858],[-.57,.827],[-.419,.746],[-.478,.734],[-.747,.799]]);
  p.side(0xfb5210,-.052,.052,[[-1.042,.827],[-.777,.876],[-.637,.83]],'paint');
  p.loft(orange,[[.864,0,-.596,.084,.074],[.925,0,-.577,.125,.107],
    [1.072,0,-.545,.139,.097],[1.113,0,-.519,.111,.079]],'paint',.52);
  p.box(white,[0,.991,-.658],[.218,.196,.028],.013,[.247,0,0],'paint');
  p.box(black,[0,.977,-.677],[.166,.136,.026],.012,[.247,0,0]);
  p.box(0xbbb8a9,[0,.979,-.693],[.133,.113,.025],.011,[.247,0,0],'glass');
  for(let k=0;k<3;k++)p.box(white,[0,.948+k*.031,-.714+k*.008],[.107,.019,.016],.005,[.247,0,0],'head');
  p.box(0x273036,[0,1.162,-.568],[.191,.108,.029],.013,[-.59,0,0],'glass');
  p.box(black,[0,1.1,-.514],[.182,.108,.062],.02,[.622,0,0]);
  p.box(0x9da698,[0,1.112,-.484],[.139,.071,.027],.011,[.622,0,0],'glass');
  p.finish(front);
}

function riderLegs(p){
  for(const s of sides){
    // Sculpted trousers, articulated knee protection and moulded boots.
    p.loft(0x292c2d,[
      [.5,s*.205,.063,.057,.069],[.565,s*.209,.021,.071,.089],
      [.652,s*.211,-.057,.082,.098],[.722,s*.216,-.136,.078,.115],
      [.785,s*.213,-.163,.089,.115],[.84,s*.204,-.129,.083,.14],
      [.888,s*.18,-.061,.094,.197],[.964,s*.13,.088,.102,.156],
      [1.038,s*.088,.121,.096,.146],[1.089,s*.079,.123,.08,.115]]);
    p.loft(orange,[[.796,s*.289,-.164,.014,.061],[.87,s*.278,-.105,.017,.069],
      [.941,s*.237,.031,.02,.065],[.992,s*.215,.12,.013,.03]],'matte');
    p.oval(dark,[s*.215,.762,-.211],[.095,.107,.077],[-.18,0,0]);
    p.oval(0x43474a,[s*.238,.777,-.248],[.076,.08,.048],[-.18,-s*.22,0]);
    p.box(0xcf441f,[s*.29,.765,-.239],[.021,.03,.075],.009,[.5,s*.26,0]);
    p.loft(black,[
      [.365,s*.208,-.012,.059,.145],[.391,s*.208,-.011,.069,.163],
      [.424,s*.209,-.012,.069,.159],[.458,s*.21,.039,.062,.109],
      [.491,s*.21,.058,.061,.081],[.55,s*.21,.043,.064,.078],
      [.646,s*.212,-.029,.075,.094],[.669,s*.212,-.044,.075,.089]],'matte',.69);
    p.rod(steel,[s*.264,.488,.041],[s*.294,.488,.041],.021,'metal',8);
    p.rod(black,[s*.285,.488,.041],[s*.299,.488,.041],.011,'metal',6);
    p.box(0x141619,[s*.21,.373,-.011],[.139,.043,.324],.019);
    p.oval(0x333538,[s*.209,.419,-.096],[.07,.037,.085]);
    p.box(0x47484a,[s*.21,.406,.12],[.121,.074,.063],.017);
    p.oval(0xbdbcb3,[s*.215,.589,-.056],[.079,.101,.051],[-.66,0,0]);
    p.oval(0x54575b,[s*.268,.504,.061],[.022,.041,.044]);
    for(let j=0;j<3;j++){
      const y=.483+j*.069,z=.024-.034*j;
      p.box(trim,[s*.272,y,z],[.024,.034,.12],.009,[-.37,0,0]);
      p.box(j===2?orange:steel,[s*.287,y,z-.015],[.014,.029,.046],.005,[-.37,0,0],'metal');
    }
  }
  p.loft(dark,[[.936,0,.133,.149,.157],[.995,0,.136,.179,.173],
    [1.045,0,.131,.176,.166],[1.132,0,.082,.156,.146]]);
  p.loft(black,[[1.041,0,.127,.178,.163],[1.053,0,.123,.181,.164],[1.098,0,.113,.177,.158]],'matte',.75);
  p.box(0x373838,[0,1.079,.273],[.219,.088,.065],.022,[.25,0,0]);
}
function helmet(p){
  p.loft(black,[[1.426,0,-.102,.105,.096],[1.498,0,-.135,.123,.114],[1.568,0,-.175,.111,.119],[1.592,0,-.189,.091,.09]]);
  p.oval(0x383a3c,[0,1.5,-.129],[.139,.052,.127],[.21,0,0]);
  // Full-face shell; its front aperture is inset between the chin and brow bars.
  p.loft(white,[
    [1.528,0,-.207,.071,.11],[1.548,0,-.207,.116,.144],[1.591,0,-.206,.128,.153],
    [1.667,0,-.214,.143,.172],[1.732,0,-.219,.145,.166],[1.779,0,-.222,.131,.145],
    [1.827,0,-.227,.094,.107],[1.844,0,-.23,.054,.055],[1.849,0,-.232,.019,.018]],'paint',.91,24);
  p.loft(orange,[
    [1.718,0,-.217,.145,.17],[1.761,0,-.221,.14,.157],[1.799,0,-.222,.123,.14],
    [1.83,0,-.226,.089,.106],[1.848,0,-.229,.059,.072],[1.858,0,-.229,.017,.023]],'paint',.92,24);
  p.loft(black,[
    [1.617,0,-.217,.141,.176],[1.626,0,-.218,.15,.177],
    [1.686,0,-.218,.15,.178],[1.701,0,-.219,.144,.17]],'matte',.87,24);
  p.loft(0x1e2327,[
    [1.526,0,-.31,.08,.116],[1.548,0,-.328,.096,.111],[1.587,0,-.338,.097,.107],
    [1.625,0,-.33,.085,.084]],'paint',.68);
  p.box(black,[0,1.664,-.361],[.257,.121,.093],.045,[.137,0,0]);
  p.oval(0x333c46,[0,1.674,-.391],[.126,.061,.041],[.174,0,0],'glass');
  p.oval(0x635648,[0,1.682,-.4],[.121,.046,.037],[.154,0,0],'glass');
  p.oval(0x9e6d38,[0,1.697,-.415],[.098,.02,.024],[.119,0,0],'metal');
  p.box(orange,[0,1.588,-.432],[.105,.065,.035],.016,[-.134,0,0],'paint');
  for(let k=-1;k<=1;k++)p.box(black,[k*.023,1.588,-.449],[.011,.039,.009],.004,[-.134,0,0]);
  // Projecting peak and layered shell graphics visible from the chase camera.
  p.loft(0x171718,[[1.717,0,-.374,.124,.093],[1.734,0,-.38,.146,.11],
    [1.745,0,-.357,.141,.127],[1.758,0,-.32,.131,.103]],'paint',.69);
  p.box(orange,[0,1.741,-.46],[.216,.014,.062],.006,[-.057,0,0],'paint');
  p.oval(0x242528,[0,1.82,-.225],[.051,.042,.127],[.093,0,0],'paint');
  for(const s of sides){
    p.rod(dark,[s*.127,1.687,-.251],[s*.155,1.687,-.251],.04,'paint',20);
    p.rod(steel,[s*.155,1.687,-.251],[s*.157,1.687,-.251],.014,'metal',12);
    p.beam(white,[s*.128,1.655,-.237],[s*.081,1.564,-.388],.026,.055,'paint',.01);
    p.beam(black,[s*.1,1.542,-.346],[s*.127,1.565,-.181],.024,.027,'paint',.009);
    p.box(orange,[s*.147,1.655,-.176],[.01,.026,.084],.004,[.061,s*.27,0],'paint');
    p.box(black,[s*.075,1.788,-.106],[.043,.044,.032],.012,[.5,s*.411,0]);
    p.beam(black,[s*.047,1.566,-.069],[s*.117,1.596,-.116],.021,.023,'paint',.009);
    p.pipe(white,[[s*.045,1.709,-.052],[s*.088,1.754,-.095],[s*.112,1.785,-.158],
      [s*.111,1.788,-.263],[s*.108,1.759,-.342]],.009,'paint',13);
  }
  p.box(0xdddcd1,[0,1.654,-.037],[.092,.024,.01],.004);
}
function riderUpper(parent,ctx){
  const p=new Part(ctx);
  // Jacket fabric is broken into tailored volumes and reinforced at the shoulders.
  p.loft(0x282c30,[
    [1.042,0,.117,.152,.141],[1.085,0,.103,.175,.156],[1.121,0,.088,.169,.153],
    [1.145,0,.08,.168,.151],[1.159,0,.074,.172,.149],[1.193,0,.056,.159,.154],
    [1.27,0,.009,.178,.157],[1.387,0,-.061,.203,.16],[1.454,0,-.103,.205,.141],
    [1.502,0,-.124,.155,.116],[1.524,0,-.138,.094,.092]],'matte',.85);
  for(const s of sides){
    p.loft(0xdfdfd7,[
      [1.19,s*.34,-.063,.045,.039],[1.218,s*.338,-.065,.072,.059],
      [1.273,s*.318,-.075,.073,.084],[1.339,s*.286,-.089,.065,.081],
      [1.401,s*.245,-.104,.084,.087],[1.453,s*.216,-.107,.081,.091],
      [1.481,s*.207,-.105,.051,.05]]);
    p.oval(black,[s*.332,1.234,-.063],[.08,.071,.094],[.269,0,.18*s]);
    p.loft(0xf34b14,[
      [1.284,s*.319,-.075,.076,.087],[1.329,s*.294,-.085,.078,.092],
      [1.354,s*.283,-.09,.081,.094],[1.391,s*.254,-.101,.087,.098]],'matte',.79);
    p.oval(black,[s*.218,1.431,-.092],[.102,.079,.114],[.114,0,.463*s]);
    p.oval(0x43464a,[s*.251,1.45,-.092],[.084,.064,.097],[.254,0,.545*s]);
    p.beam(orange,[s*.292,1.431,-.019],[s*.208,1.494,-.037],.026,.036,'matte',.01);
    p.beam(0xcbd0ca,[s*.15,1.14,.091],[s*.165,1.328,-.029],.05,.079,'matte',.014);
    // Backpack straps wrap over both shoulders.
    p.pipe(0x191a1d,[[s*.105,1.178,.162],[s*.18,1.234,.06],[s*.158,1.286,-.089],
      [s*.121,1.419,-.222],[s*.14,1.493,-.159],[s*.142,1.498,-.039],[s*.104,1.392,.093]],.029,'matte',22);
    p.box(0x414446,[s*.128,1.396,-.209],[.072,.047,.036],.008,[.425,0,0]);
  }
  p.box(black,[0,1.399,-.225],[.229,.032,.025],.008);
  p.box(0x141618,[0,1.296,.141],[.293,.411,.144],.069,[-.534,0,0]);
  p.box(0x373a3e,[0,1.295,.186],[.245,.358,.113],.05,[-.534,0,0]);
  p.box(0x1f2327,[0,1.288,.227],[.196,.273,.066],.032,[-.534,0,0]);
  for(const s of sides){
    p.beam(orange,[s*.095,1.223,.289],[s*.098,1.423,.168],.014,.02,'matte',.006);
    p.box(black,[s*.12,1.296,.203],[.029,.231,.042],.012,[-.534,0,0]);
    for(let k=0;k<3;k++)p.box(0x575b58,[s*.12,1.249+k*.061,.253-k*.036],[.059,.022,.021],.008,[-.534,0,0]);
    p.beam(white,[s*.053,1.353,.237],[0,1.326,.251],.017,.017,'matte',.005);
    p.beam(orange,[s*.053,1.32,.254],[0,1.294,.272],.017,.017,'matte',.005);
  }
  p.box(black,[0,1.2,.285],[.176,.072,.051],.023,[-.534,0,0]);
  p.finish(parent);
}
// Live handlebar LCD. Its face tilts toward the rider and turns with the bars.
function speedo(front){
  if(typeof document==='undefined')return ()=>{}
  const panel=document.createElement('canvas')
  panel.width=448;panel.height=164
  const pen=panel.getContext('2d')
  if(!pen)return ()=>{}
  const map=new T.CanvasTexture(panel)
  map.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(.144,.054),new T.MeshBasicMaterial({map,toneMapped:false}))
  mesh.position.set(0,1.1715,-.553)
  mesh.rotation.x=-.59
  front.add(mesh)
  let last=-1
  return speed=>{
    const km=Math.round(Math.abs(speed)*3.6)
    if(last===km)return
    last=km
    pen.fillStyle='#172327';pen.fillRect(0,0,448,164)
    pen.fillStyle='#cccfc1';pen.fillRect(7,6,434,152)
    pen.fillStyle='#1b282a';pen.textAlign='right'
    pen.font='700 143px Cond, monospace';pen.fillText(String(km),274,139)
    pen.font='700 40px Cond, monospace';pen.fillText('km/h',377,136)
    pen.textAlign='left';pen.fillText('DD 450',28,132)
    for(let bar=0;bar<19;bar++){
      pen.fillStyle=bar<1+km/5?'#202c2b':'#b5bcad'
      pen.fillRect(26+21*bar,11,17,19)
    }
    map.needsUpdate=true
  }
}
function buildBike(root,ctx){
  const frame=node(root),steerJoint=node(frame,0,0,-.49),front=node(steerJoint,0,0,.49);
  const rearWheel=motoWheel(frame,ctx,false),frontWheel=motoWheel(front,ctx,true);
  bikeBody(frame,ctx);bikeFront(front,ctx);
  const display=speedo(front);
  const legs=new Part(ctx);riderLegs(legs);legs.finish(frame);
  const waist=node(frame,0,1.07,.108),jacket=node(waist,0,-1.07,-.108);
  riderUpper(jacket,ctx);
  root.userData.upper=waist;
  const neck=node(jacket,0,1.52,-.153),shell=node(neck,0,-1.52,.153);
  const head=new Part(ctx);helmet(head);head.finish(shell);
  const arms=sides.map(s=>{
    const a=new Part(ctx,0),arm=node(frame),elbow=v([s*.332,1.238,-.064]);
    a.loft(0x1e2325,[[0,0,0,.065,.065],[.12,0,0,.077,.075],[.22,0,0,.071,.068],
      [.4,0,0,.072,.062],[.79,0,0,.052,.045],[.99,0,0,.039,.039]],'matte',.89,12);
    a.loft(white,[[.211,0,0,.074,.069],[.41,0,0,.072,.066],[.63,0,0,.064,.054]],'matte',.89,12);
    a.loft(orange,[[.595,0,0,.066,.057],[.825,0,0,.054,.048]],'matte',.89,12);
    a.box(0x494b4e,[0,.936,0],[.092,.076,.09],.018);
    a.finish(arm);
    const h=new Part(ctx);
    h.oval(black,[s*.348,1.174,-.391],[.068,.046,.068],[0,-s*.213,0]);
    h.oval(trim,[s*.348,1.206,-.393],[.056,.023,.047]);
    for(let i=-1;i<=1;i++)h.box(0x656969,[s*.348+i*.024,1.222,-.409],[.018,.015,.026],.006);
    h.finish(front);
    return {arm,elbow,grip:v([s*.348,1.17,.124])};
  });
  const e=new T.Vector3(),w=new T.Vector3(),pivot=waist.position;
  function update({speed=0,steer=0,lean=0,dt=0,time=0,brake=false,compressions=[]}={}){
    display(speed);
    frame.rotation.z=-lean;
    waist.rotation.z=-lean*.12;
    waist.rotation.x=-.06-Math.min(.08,Math.abs(speed)*.004)-Math.sin(time*2.65)*.005-(brake?.033:0);
    neck.rotation.set(-.04-waist.rotation.x*.32,-steer*.43-lean*.19,lean*.33,'YXZ');
    steerJoint.rotation.y=-steer;
    frontWheel.rotation.x-=speed*dt/.347;
    rearWheel.rotation.x-=speed*dt/.335;
    frontWheel.position.y=.347+T.MathUtils.clamp(compressions[0]||0,-.04,.062);
    rearWheel.position.y=.335+T.MathUtils.clamp(compressions[1]||0,-.04,.062);
    ctx.mats.tail.emissiveIntensity=brake?3.5:.39;
    for(const {arm,elbow,grip} of arms){
      e.copy(elbow).sub(pivot).applyQuaternion(waist.quaternion).add(pivot);
      w.copy(grip).applyQuaternion(steerJoint.quaternion).add(steerJoint.position).sub(e);
      arm.position.copy(e);
      arm.scale.y=w.length();
      arm.quaternion.setFromUnitVectors(up,w.normalize());
    }
  }
  update(); return update;
}

// Shared geometric builders and paint finishes. Vehicle modules call these at build time.
export {
  PI,H,TAU,sides,v,up,dir,black,dark,rubber,trim,steel,alloy,white,orange,red,amber,
  node,weather,glazing,Part,decal,tyre,truckWheel,spring,motoWheel,engine,bikeBody,bikeFront,
  riderLegs,helmet,riderUpper,speedo
};
