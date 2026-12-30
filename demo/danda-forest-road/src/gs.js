// R 1300 GS Adventure. Local dimensions in metres and forward along -Z.
// https://www.bmw-motorrad.co.uk/en/models/adventure/r1300gs-adventure/technicaldata.html
import * as T from 'three'
import {Part,node,steel,alloy,black,dark,trim,white,amber,tyre,spring,riderLegs,helmet,riderUpper,
  up,v,H,PI,TAU,sides,decal} from './vehicles.js'

const half=.767,frontR=.326,rearR=.318,rake=26.2*Math.PI/180
const ice=0xf6f6f2,red=0xd91732,blue=0x114da4,navy=0x101e38,sky=0x3794ee,brass=0xbb8b48
const metal='metal',paint='paint'

// Gold tubeless rims. Spoke pairs cross the centreline to reach the opposite flange.
function wheel(parent,ctx,front){
  const R=front?frontR:rearR,r=front?.241:.216,w=front?.038:.057
  const part=node(parent,0,R,front?-half:half),p=new Part(ctx,1)
  tyre(p,R,front?.12:.17,r,true)
  const ring=(color,x,r,t)=>p.ring(color,[x,0,0],r,t,undefined,metal,48)
  const radial=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)]
  p.add(new T.LatheGeometry([[r-.018,-w],[r,-w],[r,w],[r-.018,w],[r-.018,-w]]
    .map(a=>new T.Vector2(...a)),56),brass,null,[0,0,H],null,metal)
  p.rod(dark,[-.059,0,0],[.059,0,0],.055,metal,24)
  for(const s of sides){
    ring(0xd7ab62,s*w,r-.005,.006)
    ring(brass,s*w,r-.018,.004)
    ring(steel,s*.053,.048,.006)
    for(let i=0;i<20;i++){
      const t=(i+(s===1?.5:0))*TAU/20,a=radial(-s*.04,.049,t+(i%2?.79:-.79))
      const b=radial(s*w,r-.014,t)
      p.rod(alloy,a,b,.002,metal,5)
      p.rod(steel,b,v(b).lerp(v(a),.056).toArray(),.004,metal,6)
    }
    if(!front&&s<0)continue
    const x=s*(front?.071:.084),d=front?.155:.1425
    p.add(new T.RingGeometry(d-.034,d,60),alloy,[x,0,0],[0,s*H,0],null,metal)
    ring(steel,x,d-.033,.0035)
    ring(alloy,x,d-.002,.002)
    for(let j=0;j<30;j++){
      const a=TAU*j/30
      if(j%5===0){
        p.rod(trim,radial(s*.041,.039,a-.25),radial(x,d-.03,a),.012,metal,7)
        p.rod(brass,radial(x-.004,d-.03,a),radial(x+.004,d-.03,a),.007,metal,7)
      }
      for(const k of [0,1])
        p.rod(dark,radial(x-.001,d-.01-.011*k,a+k*.09),radial(x+.001,d-.01-.011*k,a+k*.09),.003,'matte',6)
    }
  }
  p.finish(part)
  return part
}

function engine(p,frame,ctx){
  p.box(0x484b4f,[0,.49,.024],[.32,.39,.49],.088,null,metal)
  p.box(0x777778,[0,.318,.014],[.296,.15,.43],.05,null,metal)
  p.box(alloy,[0,.236,-.01],[.35,.04,.47],.014,null,metal)
  p.box(alloy,[0,.302,-.264],[.346,.174,.015],.006,[-.52,0,0],metal)
  for(let i=-3;i<=3;i++)p.box(black,[i*.04,.316,-.282],[.017,.063,.006],.002,[-.52,0,0])
  for(const s of sides){
    // Staggered barrel centres, cooling fins, machined valve cover and tubular guard.
    const z=-.189+s*.021
    const cover=(c,x,w,h,d,r)=>p.box(c,[s*x,.495,z],[w,h,d],r,[.08,0,0],metal)
    cover(0x555960,.217,.18,.193,.22,.04)
    for(let i=0;i<7;i++)cover(steel,.166+i*.019,.009,.212,.24,.004)
    cover(0x737676,.314,.092,.227,.253,.03)
    cover(black,.363,.022,.214,.237,.009)
    cover(0x3d4144,.397,.071,.207,.235,.031)
    cover(trim,.432,.01,.113,.204,.004)
    for(const k of sides){
      p.box(alloy,[s*.431,.494+k*.059,z],[.011,.013,.188],.004,[.1,0,0],metal)
      for(const j of sides)p.rod(alloy,[s*.422,.494+k*.067,z+j*.09],[s*.439,.494+k*.067,z+j*.09],.008,metal,6)
    }
    decal(frame,'BMW',[s*.439,.495,z],.092,.032,s*H,'#cacaca')
    p.pipe(0x976844,[[s*.302,.455,z-.04],[s*.29,.403,z-.163],[s*.246,.31,-.314],
      [s*.183,.282,-.145],[s*.136,.268,.019],[s*.117,.271,.25]],.024,metal,22)
    p.pipe(alloy,[[s*.128,.321,.135],[s*.362,.345,-.019],[s*.447,.377,z],
      [s*.425,.474,-.359],[s*.315,.633,-.377],[s*.163,.643,-.372]],.014,metal,21)
    p.pipe(alloy,[[s*.309,.626,-.363],[s*.337,.712,-.543],[s*.317,.933,-.55],
      [s*.31,.972,-.288],[s*.281,.895,-.175]],.013,metal,17)
    p.rod(black,[s*.314,.718,-.524],[s*.314,.718,-.595],.047,metal,14)
    p.rod(ice,[s*.314,.718,-.595],[s*.314,.718,-.602],.034,'head',14)
    // Red subframe and enduro platform footpegs.
    p.pipe(red,[[s*.097,.858,-.203],[s*.14,.528,.162],[s*.147,.788,.617],[s*.141,.93,.824]],.024,paint,14)
    p.beam(red,[s*.141,.566,.207],[s*.114,.858,.421],.041,.041,paint)
    p.beam(trim,[s*.144,.48,.17],[s*.228,.345,.206],.041,.046,metal)
    p.box(steel,[s*.211,.34,.203],[.143,.026,.079],.008,null,metal)
    for(let k=0;k<6;k++)p.box(black,[s*(.151+.023*k),.355,.203],[.009,.009,.077])
    p.rod(alloy,[s*.127,.47,.18],[s*.165,.47,.18],.029,metal,10)
    p.rod(black,[s*.136,.582,.322],[s*.234,.564,.43],.013,metal)
    p.box(trim,[s*.245,.562,.43],[.106,.029,.05],.006)
  }
  p.rod(dark,[0,.409,.267],[0,.782,.333],.035,metal)
  spring(p,[0,.43,.271],[0,.749,.328],.048,8,.007,white)
  // Single-sided rear shaft drive, bevel housing and torque link.
  const pivot=node(frame,0,.466,.178),arm=node(pivot,0,-.466,-.178),a=new Part(ctx)
  a.side(0x484a4d,-.165,-.096,[[.16,.517],[.729,.361],[.803,.328],[.786,.262],[.635,.261],[.212,.356]],metal)
  a.rod(trim,[-.13,.407,.193],[-.13,.31,half],.052,metal,18)
  a.rod(steel,[-.151,.535,.193],[-.151,.39,half],.015,metal)
  for(const [x,r,c] of [[-.169,.109,trim],[-.182,.091,black],[-.189,.045,steel],[-.196,.034,dark]]){
    a.rod(c,[x+.105,rearR,half],[x,rearR,half],r,metal,24)
  }
  a.box(steel,[.081,.414,.701],[.055,.087,.096],.015,[.69,0,0],metal)
  a.pipe(black,[[-.15,.358,.793],[-.159,.39,1.05],[-.121,.44,1.104],[0,.476,1.101]],.018,'matte',11)
  a.box(black,[0,.47,1.096],[.217,.142,.032],.015,[.39,0,0])
  a.finish(arm)
  // Twin-port upswept exhaust with a brushed aluminium heat shield.
  p.pipe(steel,[[.106,.259,.202],[.167,.285,.388],[.184,.432,.567],[.192,.556,.737]],.034,metal,15)
  p.rod(0x777778,[.194,.477,.598],[.194,.645,.958],.073,metal,8,.085)
  p.rod(black,[.194,.633,.932],[.194,.658,.997],.087,metal,8,.078)
  for(const t of sides){
    const y=.659+t*.033
    p.rod(alloy,[.195,y,.982],[.195,y+.012,1.016],.03,metal,12)
    p.rod(black,[.195,y+.008,1.015],[.195,y+.013,1.02],.024,'matte',12)
  }
  return {pivot,rear:wheel(arm,ctx,false)}
}

// Two-tone adventure cases, stainless trim, replaceable black corner protectors.
function luggage(p,frame){
  for(const s of sides){
    const x=s*.391
    p.beam(alloy,[s*.135,.81,.605],[s*.306,.816,.66],.036,.05,metal)
    p.beam(alloy,[s*.129,.868,.91],[s*.296,.842,.933],.031,.045,metal)
    p.box(0xbebdb6,[x,.787,.81],[.215,.37,.452],.028,null,metal)
    p.box(black,[x,.948,.81],[.224,.03,.465],.009)
    p.box(0xdad9d2,[x,.979,.81],[.216,.054,.461],.019,null,metal)
    for(const k of sides){
      const z=.81+.203*k
      for(const y of [.63,.983])p.box(trim,[x,y,z],[.223,.061,.069],.012)
      p.box(steel,[x+s*.105,.786,z],[.011,.263,.02],.004,null,metal)
      p.box(black,[x,1.013,.81+.129*k],[.121,.016,.027],.005)
      for(const y of [.683,.902])p.rod(alloy,[x+s*.102,y,z],[x+s*.116,y,z],.005,metal,6)
    }
    for(let i=-1;i<=1;i++)
      p.box(0x979998,[x+s*.108,.78+i*.053,.81],[.006,.019,.284],.003,null,metal)
    p.box(trim,[x,.921,1.041],[.084,.106,.018],.006)
    p.box(alloy,[x,.912,1.052],[.06,.054,.008],.004,null,metal)
    p.box(red,[x,.672,1.041],[.141,.028,.008],.002,null,'tail')
    decal(frame,'GS',[x,.79,1.039],.113,.054,0,'#292d32')
    p.pipe(alloy,[[s*.159,.854,.451],[s*.212,.996,.521],[s*.212,1.003,.921],[s*.135,.951,1.01]],.014,metal,15)
    p.box(0x494c51,[s*.18,.93,.989],[.062,.046,.267],.01,null,metal)
    p.box(red,[s*.126,.896,1.025],[.111,.04,.033],.007,[0,-s*.18,0],'tail')
  }
  p.box(trim,[0,.934,.979],[.386,.044,.287],.012)
  p.box(black,[0,.865,.915],[.243,.113,.194],.02)
  p.box(red,[0,.877,1.018],[.176,.023,.017],.006,null,'tail')
  p.side(black,-.053,.053,[[.866,.836],[.949,.851],[1.156,.643],[1.13,.627],[1.035,.743]])
  p.box(black,[0,.719,1.139],[.225,.147,.026],.008,[-.31,0,0])
  p.box(0xcc1832,[0,.719,1.153],[.212,.121,.01],.003,[-.31,0,0],paint)
  const plate=node(frame,0,.721,1.16)
  plate.rotation.x=-.31
  decal(plate,'GS-1300',[0,0,0],.194,.047)
}

function fairing(p,frame){
  // Tank, painted saddle panels and pilot / pillion pads.
  p.loft(ice,[[.677,0,-.26,.15,.186],[.79,0,-.23,.241,.276],[.981,0,-.266,.286,.31],
    [1.038,0,-.244,.25,.293],[1.087,0,-.19,.159,.207],[1.092,0,-.188,.118,.16]],paint,.53,24)
  p.rod(steel,[0,1.089,-.153],[0,1.1,-.153],.063,metal,24)
  p.rod(black,[0,1.1,-.153],[0,1.104,-.153],.045,metal,24)
  p.box(trim,[0,.745,.245],[.271,.217,.549],.054)
  p.loft(black,[[.789,0,.199,.134,.256],[.855,0,.198,.157,.279],
    [.887,0,.212,.144,.219],[.898,0,.212,.126,.157]],'matte',.55)
  p.box(navy,[0,.874,.625],[.337,.145,.479],.058,[-.09,0,0])
  p.box(black,[0,.933,.633],[.318,.075,.41],.036,[-.09,0,0])
  for(const s of sides){
    const side=(col,x,d,pts)=>p.side(col,s*x,s*(x+d),pts,paint)
    side(blue,.146,.02,[[.023,.851],[.227,.765],[.689,.819],[.806,.896],[.487,.878],[.335,.821]])
    side(red,.167,.004,[[.214,.779],[.428,.802],[.661,.873],[.31,.794]])
    side(navy,.167,.082,[[-.617,.94],[-.478,1.026],[-.207,.964],[-.273,.65],[-.422,.671],[-.492,.872]])
    side(ice,.245,.037,[[-.532,.994],[-.398,1.045],[-.16,1.055],[-.073,.997],[-.147,.806],[-.373,.806],[-.492,.869]])
    side(blue,.282,.004,[[-.519,.986],[-.403,1.04],[-.161,1.05],[-.075,.995],[-.133,.909],[-.45,.925]])
    side(red,.283,.005,[[-.503,.91],[-.437,.951],[-.259,.971],[-.334,.919],[-.447,.874]])
    side(black,.252,.017,[[-.456,.84],[-.221,.791],[-.29,.65],[-.397,.683]])
    for(let i=0;i<4;i++)p.box(trim,[s*.266,.701+i*.031,-.354-i*.006],[.018,.012,.114],.003,[.12,0,0])
    decal(frame,'R 1300',[s*.29,.997,-.213],.153,.044,s*H)
    decal(frame,'GS',[s*.286,.863,-.245],.169,.08,s*H,'#173767')
    const center=[s*.292,.981,-.441]
    p.rod(black,[s*.271,.981,-.441],center,.048,metal,28)
    p.ring(alloy,center,.046,.002,undefined,metal)
    for(let k=0;k<4;k++)p.add(new T.CircleGeometry(.032,10,k*H,H),k%2?sky:ice,
      [s*.294,.981,-.441],[0,s*H,0],null,paint)
    p.rod(black,[s*.103,.884,-.307],[s*.153,.998,-.779],.044)
  }
  // Raised white beak with split intake, radar pod and crossed light guides.
  p.loft(navy,[[.863,0,-.75,.094,.252],[.92,0,-.781,.167,.275],[.959,0,-.756,.189,.182]],paint,.56)
  p.loft(ice,[[.914,0,-.75,.157,.319],[.949,0,-.759,.179,.255],[.997,0,-.681,.191,.135]],paint,.58)
  p.box(dark,[0,.946,-1.007],[.181,.036,.094],.015,[.13,0,0])
  p.box(black,[0,1.058,-.757],[.335,.203,.203],.048,[.16,0,0])
  p.box(0x24303b,[0,1.062,-.849],[.306,.175,.035],.017,[.16,0,0],'glass')
  for(const s of sides){
    p.pipe(0xe9f6ff,[[s*.126,1.142,-.859],[s*.08,1.125,-.862],[s*.034,1.08,-.87],
      [s*.034,1.047,-.875],[s*.113,.995,-.88]],.011,'head',12)
    p.rod(steel,[s*.089,1.063,-.84],[s*.089,1.063,-.871],.034,metal,18)
    p.oval(white,[s*.089,1.063,-.871],[.027,.027,.013],null,'head')
  }
  p.box(black,[0,1.183,-.786],[.169,.078,.111],.022)
  p.box(trim,[0,1.187,-.845],[.136,.056,.009],.004,null,'glass')
  p.box(black,[0,1.064,-.881],[.044,.055,.023],.009)
  // Slightly curved touring windscreen. Separate transparent surface for cockpit view.
  const lens=[],indices=[]
  for(const [y,z,width] of [[1.153,-.734,.129],[1.264,-.724,.218],[1.536,-.558,.197],[1.588,-.523,.161]]){
    for(let i=-5;i<=5;i++){
      const n=lens.length/3,x=i*.2
      lens.push(x*width,y-.01*x*x,z+.053*x*x)
      if(n>10&&i>-5)indices.push(n-12,n-11,n,n-12,n,n-1)
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(lens,3))
  geom.setIndex(indices);geom.computeVertexNormals()
  const glass=new T.Mesh(geom,new T.MeshStandardMaterial({color:0x96c1cd,transparent:true,opacity:.14,
    roughness:.11,metalness:.44,depthWrite:false,side:T.DoubleSide}))
  frame.add(glass)
  for(const s of sides){
    p.pipe(0x637479,[[s*.129,1.143,-.681],[s*.218,1.254,-.671],[s*.197,1.526,-.505],[s*.161,1.578,-.47]],.0027,metal)
    p.pipe(trim,[[s*.08,1.094,-.708],[s*.121,1.252,-.679],[s*.121,1.341,-.646]],.011,metal)
    p.rod(alloy,[s*.121,1.324,-.675],[s*.121,1.324,-.642],.012,metal)
  }
  p.pipe(0x8a9b9c,[[-.161,1.578,-.47],[0,1.588,-.523],[.161,1.578,-.47]],.002,metal,10)
}

function controls(front,ctx){
  const p=new Part(ctx),low=new Part(ctx),lower=node(front)
  const fork=y=>-half+(y-frontR)*Math.tan(rake)
  for(const s of sides){
    const x=s*.111
    const tube=(part,c,a,b,r)=>part.rod(c,[x,a,fork(a)],[x,b,fork(b)],r,metal,16)
    tube(low,trim,.295,.687,.033)
    tube(low,black,.674,.697,.037)
    tube(p,alloy,.608,1.123,.024)
    tube(p,trim,1.064,1.134,.032)
    low.rod(steel,[0,frontR,-half],[s*.145,frontR,-half],.022,metal)
    low.box(black,[s*.086,.397,-.644],[.058,.109,.062],.014,[.48,0,0])
    low.box(amber,[s*.144,.56,-.654],[.009,.093,.03],.003,[rake,0,0],'lens')
    low.beam(trim,[x,.453,-.704],[s*.072,.643,-.745],.023,.031)
    p.pipe(black,[[s*.088,.403,-.638],[s*.147,.732,-.538],[s*.123,.992,-.412],[s*.232,1.186,-.312]],.005,'matte',16)
    p.pipe(steel,[[0,1.148,-.36],[s*.147,1.148,-.338],[s*.241,1.207,-.287],[s*.456,1.212,-.226]],.015,metal,11)
    p.rod(black,[s*.314,1.207,-.273],[s*.464,1.211,-.223],.023)
    p.box(trim,[s*.283,1.207,-.273],[.063,.074,.067],.011)
    p.box(s===1?red:steel,[s*.28,1.214,-.239],[.036,.022,.011],.004)
    p.box(black,[s*.367,1.211,-.345],[.259,.107,.052],.022,[0,-s*.23,0])
    p.box(ice,[s*.371,1.248,-.359],[.25,.058,.06],.02,[0,-s*.23,0],paint)
    p.box(amber,[s*.386,1.212,-.374],[.167,.012,.009],.004,[0,-s*.23,0],'lens')
    p.pipe(trim,[[s*.445,1.21,-.232],[s*.493,1.21,-.244],[s*.486,1.221,-.331]],.011,metal,8)
    p.rod(alloy,[s*.292,1.202,-.295],[s*.435,1.198,-.307],.007,metal)
    p.pipe(black,[[s*.261,1.226,-.277],[s*.288,1.359,-.305],[s*.397,1.404,-.313]],.009,'matte',9)
    p.box(black,[s*.398,1.43,-.309],[.161,.099,.045],.022,[0,-s*.34,s*.17])
    p.box(0x7890a3,[s*.39,1.43,-.287],[.146,.087,.012],.006,[0,-s*.34,s*.17],'window')
  }
  p.box(trim,[0,1.124,-.369],[.262,.06,.073],.013,null,metal)
  // Thin arched mudguard with rolled edges, clear of the rotating tread.
  const shell=[],triangles=[],edge=[[],[]]
  for(let i=0;i<=20;i++){
    const a=-.88+2.08*i/20
    const width=.084-.019*(Math.abs(i-10)/10)**3
    for(const k of [-1,-.86,-.59,0,.59,.86,1]){
      const r=.368-.027*k**4
      const point=[width*k,frontR+r*Math.cos(a),-half+r*Math.sin(a)]
      if(Math.abs(k)===1)edge[k>0?1:0].push(point)
      const n=shell.length
      shell.push(point)
      if(i&&k>-1)triangles.push(n-8,n-1,n,n-8,n,n-7)
    }
  }
  low.patch(0x30343a,shell,triangles,'matte')
  for(const seam of edge)low.pipe(black,seam,.005,'matte',20)
  low.finish(lower)
  p.finish(front)
  return {lower,tire:wheel(lower,ctx,true)}
}

function cockpit(p,frame){
  // Chassis-mounted TFT and instrument hood, independent of steering angle.
  p.box(black,[0,1.243,-.569],[.264,.153,.062],.019,[-.49,0,0])
  p.box(0x111d2a,[0,1.261,-.538],[.246,.128,.013],.006,[-.49,0,0],'glass')
  p.box(trim,[0,1.314,-.613],[.258,.016,.099],.008,[-.17,0,0])
  p.rod(trim,[0,1.096,-.621],[0,1.224,-.585],.033)
  for(const s of sides){
    p.rod(steel,[s*.065,1.099,-.398],[s*.075,1.153,-.354],.02,metal)
    for(const t of sides)p.rod(alloy,[s*.074,1.142,-.348+.021*t],[s*.074,1.176,-.348+.021*t],.006,metal,6)
  }
  if(typeof document==='undefined')return ()=>{}
  const panel=document.createElement('canvas')
  panel.width=640;panel.height=320
  const c=panel.getContext('2d')
  const map=new T.CanvasTexture(panel)
  map.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(.232,.116),new T.MeshBasicMaterial({map,toneMapped:false}))
  mesh.position.set(0,1.266,-.528)
  mesh.rotation.x=-.49
  frame.add(mesh)
  let previous=-1
  return speed=>{
    const km=Math.round(Math.abs(speed)*3.6)
    if(km===previous)return
    previous=km
    c.fillStyle='#071019';c.fillRect(0,0,640,320)
    const text=(str,x,y,size,col='#fafcff')=>{
      c.font='italic 800 '+size+'px Cond, sans-serif';c.fillStyle=col
      c.fillText(str,x,y)
    }
    text('R 1300 GS',28,39,32)
    text('ENDURO',478,39,32,'#ffc548')
    const gear=Math.min(6,1+Math.floor(km/22))
    for(let i=0;i<40;i++){
      c.fillStyle=i>34?'#ec3347':i<6+km*.45?'#44c8ff':'#283646'
      c.fillRect(13+i*15.3,53,12,17+i*.65)
    }
    text(km,38,244,184)
    text('km/h',323,239,43,'#a9bfd0')
    text(km>0?gear:'N',499,242,129,km?'#ffcb51':'#7be9a3')
    c.fillStyle='#25394e';c.fillRect(13,265,614,3)
    text('BMW MOTORRAD',24,303,27,'#bcd0e5')
    text('DTC    ABS',462,303,27,'#bcd0e5')
    map.needsUpdate=true
  }
}

function pilot(root,ctx,frame,front){
  // Textile touring suit and peak helmet. Use the shared anatomy with a lower,
  // upright GS seating position and hands constrained to the wider controls.
  const colors={0xf3460e:blue,0xcf441f:red,0x292c2d:navy,0x43474a:trim,
    0xeeeae0:ice,0x635648:0x38495e,0x9e6d38:0x9ec3e7,0x1e2327:navy}
  class TouringKit extends Part{
    add(geometry,color,...rest){super.add(geometry,colors[color]??color,...rest)}
  }
  const legs=new TouringKit(ctx,0)
  riderLegs(legs)
  for(const s of sides)legs.beam(red,[s*.285,.813,-.095],[s*.228,.959,.078],.015,.043,'matte',.005)
  const lower=node(frame,0,.016,.126)
  lower.scale.y=.925
  legs.finish(lower)
  const waist=node(frame,0,1.004,.234),torso=node(waist,0,-1.07,-.108)
  root.userData.upper=waist
  riderUpper(torso,ctx)
  const search=new T.Color(),jacket=new Map([[0xf3460e,ice],[0xf34b14,blue],[0x282c30,navy],[0xdfdfd7,0xe8e5db]])
  torso.traverse(o=>{
    if(!o.isMesh)return
    const c=o.geometry.attributes.color
    for(let i=0;i<c.count;i++){
      const match=jacket.get(search.fromBufferAttribute(c,i).getHex())
      if(match){
        search.setHex(match)
        c.setXYZ(i,search.r,search.g,search.b)
      }
    }
  })
  const neck=node(torso,0,1.52,-.153),shell=node(neck,0,-1.52,.153)
  const head=new TouringKit(ctx,0)
  helmet(head)
  head.oval(ice,[0,1.817,-.224],[.068,.05,.137],null,paint)
  for(const s of sides){
    head.pipe(s>0?red:ice,[[0,1.701,-.036],[s*.099,1.741,-.083],[s*.143,1.737,-.196],
      [s*.124,1.725,-.315]],.011,paint,14)
    head.rod(black,[s*.143,1.66,-.159],[s*.155,1.66,-.159],.026,metal,14)
  }
  head.finish(shell)
  decal(shell,'GS',[0,1.654,-.031],.069,.023,0,'#122849')
  const gloves=new Part(ctx,0)
  const arms=sides.map(s=>{
    const arm=node(frame),sleeve=new Part(ctx,0)
    sleeve.loft(navy,[[0,0,0,.071,.067],[.26,0,0,.076,.071],[.64,0,0,.062,.056],[1,0,0,.037,.041]])
    sleeve.loft(ice,[[.16,0,0,.078,.074],[.32,0,0,.076,.073],[.66,0,0,.063,.058]])
    sleeve.loft(blue,[[.33,0,0,.078,.075],[.55,0,0,.069,.066]])
    sleeve.loft(red,[[.553,0,0,.069,.066],[.612,0,0,.066,.063]])
    sleeve.loft(black,[[.767,0,0,.059,.056],[.968,0,0,.053,.05]])
    sleeve.finish(arm)
    const x=s*.385
    gloves.oval(black,[x,1.212,-.248],[.071,.047,.061],[0,-s*.25,0])
    gloves.oval(trim,[x,1.241,-.246],[.057,.023,.041])
    for(let i=0;i<4;i++){
      const a=(i-1.5)*.024
      gloves.box(steel,[x+s*a,1.259,-.263+a*.26],[.017,.012,.023],.004)
    }
    return {arm,elbow:v([s*.332,1.168,.063]),grip:v([x,1.211,-.238])}
  })
  gloves.finish(front)
  return {arms,waist,neck}
}

export function buildGS(root,ctx){
  const frame=node(root),p=new Part(ctx)
  ctx.mats.head.emissive.setHex(0xc6ebff)
  ctx.mats.head.emissiveIntensity=.93
  const {pivot,rear}=engine(p,frame,ctx)
  fairing(p,frame)
  luggage(p,frame)
  const display=cockpit(p,frame)
  p.finish(frame)
  const joint=node(frame,0,1.095,-half+(1.095-frontR)*Math.tan(rake))
  const front=node(joint,0,-joint.position.y,-joint.position.z)
  const {lower,tire}=controls(front,ctx)
  const {waist,neck,arms}=pilot(root,ctx,frame,front)
  const axis=v([0,Math.cos(rake),Math.sin(rake)])
  const elbow=new T.Vector3(),wrist=new T.Vector3()
  function update({speed=0,steer=0,lean=0,dt=0,time=0,brake=false,compressions=[]}={}){
    display(speed)
    frame.rotation.z=-lean
    joint.quaternion.setFromAxisAngle(axis,-steer)
    const travel=T.MathUtils.clamp(compressions[0]||0,-.049,.068)
    lower.position.set(0,travel,travel*Math.tan(rake))
    tire.rotation.x-=speed*dt/frontR
    pivot.rotation.x=-T.MathUtils.clamp(compressions[1]||0,-.046,.07)/(half-.178)
    rear.rotation.x-=speed*dt/rearR
    ctx.mats.tail.emissiveIntensity=brake?3.3:.39
    waist.rotation.x=-.014-Math.min(.066,Math.abs(speed)*.003)-(brake?.024:0)-Math.sin(time*2.4)*.004
    waist.rotation.z=-lean*.14
    neck.rotation.set(-waist.rotation.x*.35,-steer*.38-lean*.26,lean*.44,'YXZ')
    for(const a of arms){
      elbow.copy(a.elbow).sub(waist.position).applyQuaternion(waist.quaternion).add(waist.position)
      wrist.copy(a.grip).sub(joint.position).applyQuaternion(joint.quaternion).add(joint.position).sub(elbow)
      a.arm.position.copy(elbow)
      a.arm.scale.y=wrist.length()
      a.arm.quaternion.setFromUnitVectors(up,wrist.normalize())
    }
  }
  update()
  return update
}
