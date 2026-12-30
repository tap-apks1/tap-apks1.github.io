import * as T from 'three'
import {random,mix} from './land.js'

const up=new T.Vector3(0,1,0)
const box=new T.BoxGeometry()
const timber=0x664637,oak=0x93694a,iron=0x475051,stone=0x878076

// One instanced batch per site. Local +Z looks out from the veranda.
function structure(scene,name,x,y,z,fx,fz,material){
  const root=new T.Group()
  root.position.set(x,y,z)
  root.rotation.y=Math.atan2(fx,fz)
  root.name=name
  scene.add(root)
  const parts=[],o=new T.Object3D()
  function part(a,b,c,w,h,d,tint,roll=0,pitch=0){
    o.position.set(a,b,c)
    o.scale.set(w,h,d)
    o.rotation.set(pitch,0,roll)
    save(tint)
  }
  function save(tint){
    o.updateMatrix()
    const color=new T.Color(tint).multiplyScalar(.79+.29*random(parts.length,name.length))
    parts.push({matrix:o.matrix.clone(),color})
  }
  function beam(a,b,r,col){
    const v=new T.Vector3().fromArray(a),w=new T.Vector3().fromArray(b)
    o.scale.set(r,v.distanceTo(w)+r*.32,r)
    o.position.lerpVectors(v,w,.5)
    o.quaternion.setFromUnitVectors(up,w.sub(v).normalize())
    save(col)
  }
  function finish(){
    const mesh=new T.InstancedMesh(box,material,parts.length)
    for(let i=0;i<parts.length;i++){
      mesh.setMatrixAt(i,parts[i].matrix)
      mesh.setColorAt(i,parts[i].color)
    }
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
  return {part,beam,finish}
}

function location(x,z,fx,fz){
  return (u,v)=>({x:x+fz*u+fx*v,z:z-fx*u+fz*v})
}

// Score the clearings on both sides with the final terrain, including the
// outside of hairpins. Keep footings and eaves out of the drivable strip.
function site(land,stop,width,depth,view){
  let best
  const bounds=land.lake.bounds
  for(const offset of [0,2,-2,4,-4]){
    const s=stop.s+offset
    if(s>land.length)continue
    const p=land.at(s)
    for(const side of [1,-1])for(const distance of [7.55,8.3,6.95]){
      const fx=-p.rx*side,fz=-p.rz*side
      const x=p.x-fx*distance,z=p.z-fz*distance
      const at=location(x,z,fx,fz)
      let hi=-Infinity,lo=Infinity,clear=true
      for(const u of [-width*.5,0,width*.5])for(const v of [-depth*.5,0,depth*.5]){
        const {x,z}=at(u,v)
        const r=land.nearest(x,z),h=land.terrain(x,z,r)
        if((r&&r.d<r.w+.82)||land.lake(x,z).d<.6)clear=false
        hi=Math.max(hi,h)
        lo=Math.min(lo,h)
      }
      if(!clear)continue
      let score=hi-lo+Math.abs(hi-p.y)*1.8+Math.abs(offset)*(view?1.2:.12)
      if(view&&bounds){
        const toward=(bounds.x0+bounds.x1-2*x)*fx+(bounds.z0+bounds.z1-2*z)*fz
        if(toward>0)score+=36
      }
      if(!best||score<best.score)best={x,y:(view?Math.max(hi,p.y):hi)+.22,z,fx,fz,at,score}
    }
  }
  return best
}

function building(scene,land,material,colliders,stop){
  const name=stop.name
  const view=name.includes('七彩湖')
  const lodge=/六分所|招待所/.test(name)
  const shelter=/三分所/.test(name)
  const w=view?5.4:lodge?8.6:shelter?4.9:5.8,d=view?2.35:lodge?4.45:3.85
  const place=site(land,stop,w,d,view)
  if(!place)return
  const {x,y,z,fx,fz,at}=place
  const {part,beam,finish}=structure(scene,name,x,y,z,fx,fz,material)
  const a=w/2,b=d/2
  const steel=0x5c6660
  // A stone footing at each end of each bearer follows the ground slope.
  const count=Math.ceil(w/2.4)
  for(let i=0;i<=count;i++){
    const u=mix(.22-a,a-.22,i/count)
    for(const v of [b-.24,.24-b]){
      const q=at(u,v),height=Math.max(.01,y-land.terrain(q.x,q.z))
      part(u,-height*.5-.2,v,.32,height+.35,.32,stone)
      part(u,-height+.07,v,.5,.4,.5,0x66635e)
    }
    part(u,-.16,0,.18,.21,d,timber)
  }
  for(let i=0;i<Math.ceil(d/.162);i++){
    const n=Math.ceil(d/.162)
    part(0,-.048,-b+d*(i+.5)/n,w,.093,d/n-.005,view?0x967858:oak)
  }
  const pitchX=Math.ceil(w/1.55),pitchZ=Math.ceil(d/1.65)
  for(let i=0;i<pitchX;i++)for(let j=0;j<pitchZ;j++){
    const q=at(-a+(i+.5)*w/pitchX,-b+(j+.5)*d/pitchZ)
    colliders.push({...q,r:Math.min(.96,.55*Math.max(w/pitchX,d/pitchZ))})
  }
  function bench(u,v,length){
    for(let i=0;i<3;i++)part(u,.45,v+(i-1)*.143,length,.078,.134,0xa98257)
    for(const side of [-1,1]){
      const x=u+side*(length*.5-.19)
      part(x,.39,v,.105,.098,.44,timber)
      for(const offset of [-.134,.134])part(x,.204,v+offset,.091,.398,.091,timber)
    }
  }
  if(view){
    // Leave the horizon open. Only a low rail, two weathered benches and a
    // pair of stepped plank returns break up the meadow at the end.
    for(let i=0;i<=4;i++){
      const u=(a-.1)*(i*.5-1)
      part(u,.44,.1-b,.12,.91,.12,timber)
      part(u,.86,.1-b,.147,.09,.147,iron)
      part(u,.66,.1-b,.124,.065,.125,0xe3c080)
    }
    for(const h of [.31,.82])part(0,h,.1-b,w,.092,.095,oak)
    for(const side of [-1,1]){
      bench(side*1.35,.13,2.04)
      part(side*(a-.1),.44,b-.1,.12,.91,.12,timber)
      part(side*(a-.1),.82,0,.11,.095,d,oak)
    }
    for(let i=0;i<3;i++)part(0,-.149-i*.142,b+.11+i*.22,1.53,.12,.225,oak)
    finish()
    return
  }

  const ridge=lodge?4.2:3.69,eave=lodge?3.04:2.56
  const roof=/六分所/.test(name)?0x874b38:/招待所/.test(name)?0x495a53:shelter?0x626c6e:0x425e61
  const siding=lodge?0x926949:0xb39976
  const front=b-(lodge?1.24:.84)
  // Closed forestry cabin or open rest shelter under a corrugated gable.
  for(const side of [-1,1])part(0,-.185,side*(b-.07),w,.211,.153,timber)
  if(!shelter){
    const wallH=eave-.1
    part(0,wallH*.5,(front-b)*.5,w-.17,wallH,front+b-.12,timber)
    for(let i=0;i<Math.floor(w/.17);i++){
      const n=Math.floor(w/.17)
      for(const v of [front-.04,.04-b])
        part((w-.19)*((i+.5)/n-.5),wallH*.5,v,(w-.19)/n-.006,wallH-.01,.061,siding)
    }
    for(let k=0;k<8;k++)for(const side of [-1,1]){
      const h=(ridge-eave)/8
      part(side*(a-.1),eave-.12+(k+.5)*h,0,.061,h-.006,d*(1-k/8),siding)
    }
    for(let i=0;i<4;i++){
      part(0,.36+.58*i,front+.013,w-.11,.043,.067,timber)
      for(const side of [-1,1])part(side*(a-.071),.36+.58*i,(front-b)*.5,.072,.044,front+b,timber)
    }
    for(const side of [-1,1]){
      const u=side*(a*.578),v=front+.081,W=lodge?1.94:1.28
      part(u,1.48,v,W+.17,1.33,.103,0x463329)
      part(u,1.49,v+.06,W,1.165,.073,0x254049)
      for(let i=0;i<5;i++)part(u+W*(i*.25-.5),1.49,v+.115,.037,1.16,.061,0xc1bc9f)
      for(const y of [.9,1.68,2.075])part(u,y,v+.11,W+.068,.055,.062,0xc1bc9f)
      part(u,.827,v+.13,W+.24,.088,.25,timber)
      part(side*(a-.01),1.6,-.36,.083,1.06,1.37,0x273633)
      for(let i=0;i<6;i++)part(side*(a+.04),1.6,-1.04+i*.27,.071,1.09,.039,0xa69d82)
      for(const y of [1.05,1.67,2.14])part(side*(a+.04),y,-.36,.071,.069,1.45,timber)
      beam([side*(a-.12),eave-.12,-b],[side*(a-.12),ridge-.08,0],.147,timber)
      beam([side*(a-.12),eave-.12,b],[side*(a-.12),ridge-.08,0],.147,timber)
      part(side*(a-.12),eave+.14,0,.16,.12,d,timber)
    }
    part(0,1.09,front+.08,1.1,2.18,.11,0x352b23)
    for(let k=0;k<6;k++)part(-.38+.152*k,1.03,front+.15,.145,2.04,.085,0x5a4132)
    for(const y of [.25,1.81])part(0,y,front+.21,.94,.106,.066,timber)
    part(.36,1.05,front+.241,.052,.186,.073,0xc1a866)
    if(lodge)bench(-a+.34+1.12,b-.5,2.24)
  }else{
    bench(0,.37-b,w-.66)
    for(const x of [.21-a,a-.21])bench(x*.78,.26,1.07)
    for(let k=0;k<4;k++)part(0,.62+.16*k,.16-b,w-.18,.143,.045,oak)
  }
  for(const side of [-1,1]){
    for(const u of [.16-a,a-.16,...(lodge?[-a*.37,a*.37]:[])]){
      const v=side*(b-.16)
      part(u,eave*.5,v,.155,eave,.155,timber)
      part(u,.17,v,.183,.34,.183,steel)
      beam([u,eave-.71,v],[u-Math.sign(u)*.5,eave-.15,v],.107,oak)
    }
    part(0,eave-.092,side*(b-.16),w+.14,.178,.155,timber)
    const slope=(ridge-eave)/b
    const span=b+.41,len=span*Math.hypot(1,slope),pitch=side*Math.atan(slope)
    const h=ridge-span*.5*slope
    part(0,h,side*span*.5,w+.74,.077,len,roof,0,pitch)
    const n=Math.ceil((w+.66)/.158)
    for(let j=0;j<=n;j++)part((j/n-.5)*(w+.66),h+.046,side*span*.5,.035,.035,len,roof,0,pitch)
    part(0,ridge-span*slope-.047,side*span,w+.81,.13,.085,steel)
    for(const x of [a+.35,-a-.35])part(x,h-.036,side*span*.5,.088,.17,len,timber,0,pitch)
  }
  part(0,ridge+.085,0,w+.86,.13,.22,roof)
  if(lodge){
    const u=a*.625
    part(u,ridge-.34,-.91,.35,2.32,.39,steel)
    part(u,ridge+.83,-.91,.51,.12,.53,iron)
  }
  for(let i=0;i<3;i++)part(0,-.135-i*.167,b+.126+i*.25,1.52,.13,.264,timber)
  finish()
}

// The longitudinal axis follows the actual alignment. Each pair of phase
// conductors hangs from its own insulator, independently of the lattice legs.
function transmission(scene,land,material,colliders){
  const line=land.data.towers||[],points=land.data.points
  const cable=new T.LineBasicMaterial({color:0x393c3c,transparent:true,opacity:.64})
  const steel=0x929795
  let prev
  for(let i=0;i<line.length;i++){
    const [x,y0,z]=line[i]
    let dist=Infinity
    for(let j=0;j<points.length;j+=16){
      const [u,,v]=points[j]
      dist=Math.min(dist,(x-u)**2+(z-v)**2)
    }
    if(dist>880**2||(land.nearest(x,z)?.d??100)<9||land.lake(x,z).d<7){prev=null;continue}
    const [u,,v]=line[Math.max(0,i-1)], [w,,q]=line[Math.min(i+1,line.length-1)]
    const len=Math.hypot(w-u,q-v)||1
    const fx=(w-u)/len,fz=(q-v)/len
    const at=location(x,z,fx,fz)
    const y=Math.max(land.terrain(x,z),y0-land.originHeight)
    const {part,beam,finish}=structure(scene,'東西輸電線',x,y,z,fx,fz,material)
    const spread=h=>h<23?3.77-.126*h:1.13-.011*h
    for(const a of [-1,1])for(const b of [-1,1]){
      const foot=at(a*3.77,b*3.77)
      const h=land.terrain(foot.x,foot.z)-y
      const top=Math.min(h+.42,0)
      part(a*3.77,h-.37,b*3.77,1.18,1.55,1.18,stone)
      beam([a*3.77,top,b*3.77],[a*spread(23),23,b*spread(23)],.23,steel)
      beam([a*spread(23),23,b*spread(23)],[a*spread(39),39,b*spread(39)],.17,steel)
      if(dist<78**2)colliders.push({...foot,r:.72})
      for(let j=0;j<10;j++){
        const start=j<6?j*23/6:23+(j-6)*4
        const end=j<6?(j+1)*23/6:start+4
        const l=spread(start),k=spread(end),base=[a*l,start,b*l]
        beam(base,[-a*k,end,b*k],.089,steel)
        beam(base,[a*k,end,-b*k],.089,steel)
        beam([a*k,end,b*k],[b*k,end,-a*k],.098,steel)
      }
    }
    const nodes=[]
    for(let j=0;j<3;j++)for(const sign of [-1,1]){
      const span=j===1?6:5,arm=span*sign,h=25+j*5.55
      beam([0,h,0],[arm,h,0],.23,steel)
      for(const b of [-1,1]){
        beam([0,h+2,b*.77],[arm,h,0],.122,steel)
        beam([0,h,b*.77],[arm,h,0],.112,steel)
      }
      beam([arm,h,0],[arm,h-1.7,0],.096,iron)
      for(let j=0;j<8;j++)part(arm,h-.29-j*.173,0,.26,.084,.25,0x4d665e)
      nodes.push({...at(arm,0),y:y+h-1.7})
    }
    finish()
    if(prev){
      const span=Math.hypot(prev.x-x,prev.z-z),segments=[]
      // Omit a span when it would cut the hillside or a switchback.
      let clearance=Infinity
      for(let j=1;j<24;j++){
        const t=j/24,X=mix(x,prev.x,t),Z=mix(z,prev.z,t)
        clearance=Math.min(clearance,(mix(nodes[0].y,prev.nodes[0].y,t)-land.terrain(X,Z)-7)/(4*t*(1-t)))
      }
      if(clearance>0&&span<980){
        const sag=Math.min(15,span*.023,clearance)
        for(let k=0;k<nodes.length;k++){
          const a=nodes[k],b=prev.nodes[k]
          for(let j=0;j<16;j++)for(let m=0;m<2;m++){
            const t=(j+m)/16
            segments.push(mix(a.x,b.x,t),mix(a.y,b.y,t)-sag*4*t*(1-t),mix(a.z,b.z,t))
          }
        }
        const geo=new T.BufferGeometry()
        geo.setAttribute('position',new T.Float32BufferAttribute(segments,3))
        scene.add(new T.LineSegments(geo,cable))
      }
    }
    prev={x,z,nodes}
  }
}

export function landmarks(scene,land,maps){
  const material=new T.MeshStandardMaterial({roughness:.85})
  // A common world-space grain keeps neighbouring boards and weather stains
  // in scale, including the steep posts below the downhill side of each hut.
  const wood=material.clone()
  wood.onBeforeCompile=shader=>{
    shader.uniforms.weathering={value:maps.needles}
    shader.vertexShader='varying vec3 board;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      board=(instanceMatrix*vec4(position,1.)).xyz;
    `)
    shader.fragmentShader='varying vec3 board;uniform sampler2D weathering;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 face=vec2(board.x+board.z,board.y);
      float knots=texture2D(weathering,face*vec2(.96,.19)).g;
      float mottling=texture2D(weathering,board.xz*.42+board.y*.17).g;
      float under=1.-.31*smoothstep(2.07,2.61,board.y)*(1.-smoothstep(2.58,3.2,board.y));
      diffuseColor.rgb*=under*clamp(.78+.74*knots+.54*mottling,.78,1.33);
    `)
  }
  const colliders=[]
  for(const stop of land.data.stops||[]){
    if(/二分所|三分所|六分所|孫海招待所|七彩湖/.test(stop.name))
      building(scene,land,maps?.needles?wood:material,colliders,stop)
  }
  transmission(scene,land,material,colliders)
  return colliders
}
