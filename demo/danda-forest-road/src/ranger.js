// Double-cab Ranger Raptor. Metres, origin midway between axles, front toward -Z.
// https://www.ford.co.uk/content/dam/guxeu/uk/documents/brochures/commercial-vehicles/BRO-Ranger.pdf#page=35
import * as T from 'three'
import {Part, node, decal, weather, tyre, spring, PI, H, TAU, sides, black, dark,
  trim, steel, alloy, white, red, amber, v} from './vehicles.js'

const axle=1.635, track=.855, radius=.418
const orange=0xff5515, flare=0xff7027, burnt=0xa92c09, satin=0x252a2f, coal=0x101418
const gun=0x454b51, pane=0x344958

// Gridded sheet with continuous normals. Row and column order vary by panel.
function sheet(p,c,rows,facing,finish='paint'){
  const points=rows.flat(), n=rows[0].length, index=[]
  const axis=v(facing)
  for(let j=1;j<rows.length;j++)for(let i=1;i<n;i++){
    const d=j*n+i, b=d-n, a=b-1, e=d-1
    const cross=v(points[b]).sub(v(points[a])).cross(v(points[e]).sub(v(points[a])))
    if(cross.dot(axis)>0)index.push(a,b,e,b,d,e)
    else index.push(a,e,b,b,e,d)
  }
  p.patch(c,points,index,finish)
}

function relief(p,c,z,depth,outline,finish='matte',r=.002,holes=[]){
  const line=pts=>pts.map(([x,y])=>new T.Vector2(x,y))
  const shape=new T.Shape(line(outline))
  for(const loop of holes)shape.holes.push(new T.Path(line(loop)))
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:r>0,bevelSize:r,bevelThickness:r,bevelSegments:1})
  p.add(geo,c,[0,0,z],null,null,finish)
}

// 17-inch satin split-spoke alloy with bead ring, visible rotor and six lugs.
function wheel(ctx){
  const part=new Part(ctx,1), rim=new T.Group()
  tyre(part,radius,.292,.221,false)
  part.rod(black,[-.107,0,0],[.073,0,0],.223,'metal',40)
  part.rod(steel,[.074,0,0],[.086,0,0],.165,'metal',48)
  part.rod(0x393939,[.086,0,0],[.09,0,0],.115,'metal',32)
  part.ring(0x36383b,[.127,0,0],.206,.017,undefined,'metal',48)
  part.ring(0x939291,[.14,0,0],.218,.004,undefined,'metal',48)
  part.ring(0x1e2023,[.113,0,0],.189,.012,undefined,'metal',40)
  part.rod(0x282d31,[.091,0,0],[.14,0,0],.083,'metal',18)
  part.rod(black,[.14,0,0],[.151,0,0],.043,'metal',20)
  part.ring(gun,[.15,0,0],.034,.003,undefined,'metal',20)
  for(let i=0;i<6;i++){
    const at=(x,r,d=0)=>[x,r*Math.cos(i*TAU/6+d),r*Math.sin(i*TAU/6+d)]
    for(const side of sides){
      const d=side*.07
      part.beam(satin,at(.121,.06,d),at(.13,.2,3.5*d),.039,.034,'metal',.004)
      part.beam(gun,at(.139,.081,d),at(.145,.196,3.5*d),.007,.019,'metal',.002)
    }
    part.rod(dark,at(.139,.061,.51),at(.145,.061,.51),.016,'metal',10)
    part.rod(alloy,at(.145,.061,.51),at(.152,.061,.51),.01,'metal',6)
    for(let j=0;j<4;j++){
      part.rod(0x858889,at(.14,.205,.26*j),at(.149,.205,.26*j),.005,'metal',6)
      part.rod(0x31363b,at(.085,.145,.26*j),at(.088,.145,.26*j),.005,'metal',6)
      part.box(0x343434,at(.142,.316,.26*j),[.004,.018,.054],0,[i*TAU/6+.26*j,0,0])
    }
  }
  part.finish(rim)
  return rim
}

function runningGear(p){
  p.box(coal,[0,.56,.035],[1.23,.33,4.7],.07)
  p.box(trim,[0,.351,-1.61],[.93,.103,1.03],.033,null,'metal')
  p.rod(black,[0,.414,2.127],[0,.661,2.127],.388,'matte',40)
  p.rod(gun,[0,.407,2.127],[0,.413,2.127],.2,'metal',32)
  for(const s of sides){
    p.box(satin,[s*.511,.47,.12],[.11,.211,4.97],.024,null,'metal')
    p.box(black,[s*.926,.447,-.01],[.158,.073,2.163],.029)
    p.box(gun,[s*.976,.46,-.01],[.07,.022,2.08],.009,null,'metal')
    for(let i=-20;i<=20;i++)p.box(trim,[s*.935,.486,i*.05],[.132,.008,.023])
    for(const z of [-.82,-.18,.51,.88])p.rod(dark,[s*.637,.481,z],[s*.97,.448,z],.024)
    for(const z of [-axle,axle]){
      p.rod(black,[0,.414,z],[s*.81,.414,z],.057)
      p.beam(gun,[s*.73,.409,z],[s*.445,.37,z*.57],.064,.088,'metal')
      p.rod(alloy,[s*.62,.417,z],[s*.524,.923,z+.062],.028,'metal')
      p.rod(0xd49031,[s*.573,.676,z+.032],[s*.533,.87,z+.056],.041,'metal')
      spring(p,[s*.607,.45,z],[s*.607,.808,z],.059,6,.009,orange)
      p.box(0x15191d,[s*.839,.438,z+.534],[.304,.302,.034],.012,[.12,0,0])
      p.box(0x414449,[s*.839,.306,z+.535],[.21,.013,.015],.005)
    }
  }
  for(const z of [-axle,axle])p.oval(satin,[0,.413,z],[.183,.144,.158],null,'metal')
}

// Side cutouts are real voids. A rounded shoulder rolls outward into the dark trim.
const opening=[[-.498,.49],[-.481,.66],[-.423,.778],[-.327,.876],[-.221,.935],
  [-.113,.961],[.114,.961],[.232,.933],[.338,.871],[.426,.771],[.48,.662],[.498,.49]]
function arch(p,s,z){
  const profile=(dist,x)=>opening.map(([d,y])=>{
    const a=Math.atan2(y-.465,d)
    return [x*s,y+Math.sin(a)*dist,z+d+Math.cos(a)*dist]
  })
  const band=(from,to,inside,outside,color,finish)=>{
    const a=profile(from,inside),b=profile(to,outside)
    const points=[...a,...b],idx=[],n=a.length
    for(let i=1;i<n;i++){
      const k=i-1
      if(s<0)idx.push(k,i,n+k,i,n+i,n+k)
      else idx.push(k,n+k,i,i,n+k,n+i)
    }
    p.patch(color,points,idx,finish)
  }
  band(.002,.095,.93,.935,orange,'paint')
  band(.015,.09,1.013,.919,satin,'matte')
  band(-.011,.015,1.014,1.013,gun,'matte')
  band(-.011,0,1.014,.646,black,'matte')
  for(const i of [1,3,5,6,8,10]){
    const [,y,zz]=profile(.018,1.01)[i]
    p.rod(black,[s*1.005,y,zz],[s*1.015,y,zz],.008,'metal',6)
  }
}

function bodySides(p,body){
  p.box(orange,[0,.913,-.065],[1.774,.839,2.067],.06,null,'paint')
  p.box(orange,[0,1.111,-1.74],[1.811,.299,1.355],.068,null,'paint')
  p.box(black,[0,.742,-1.735],[1.304,.531,1.316],.044)
  for(const s of sides){
    const side=(color,a,b,points,finish='paint')=>p.side(color,s*a,s*b,points,finish)
    const arc=z=>opening.map(([d,y])=>[d+z,y])
    side(orange,.661,.913,[[-2.409,.634],...arc(-axle),[-1.12,.5],[.931,.5],[.966,.554],[.966,1.304],
      [.894,1.348],[-.31,1.329],[-1.02,1.282],[-1.414,1.282],[-2.322,1.231],[-2.416,1.158]])
    side(orange,.745,.925,[[1.001,.55],...arc(axle),[2.48,.57],[2.669,.689],[2.669,1.322],
      [1.011,1.348]])
    for(const z of [-axle,axle])arch(p,s,z)
    // Shoulder crease and inset lower door pressing.
    side(flare,.912,.915,[[-2.301,1.152],[-1.99,1.174],[.94,1.19],[.94,1.214],[-1.872,1.206]])
    side(burnt,.913,.915,[[-1.097,.569],[-.93,.662],[.765,.677],[.961,.647],[.954,.613]])
    side(orange,.915,.917,[[-1.076,.559],[-.921,.632],[.847,.644],[.957,.612],[.934,.556]])
    p.box(black,[s*.905,.513,-.081],[.056,.047,2.065],.01)
    const seam=points=>p.pipe(0x5f2315,points.map(([z,y])=>[s*.919,y,z]),.004)
    seam([[-1.018,1.286],[-1.056,1.17],[-1.054,.637],[-1.027,.539],[-.93,.525],[.813,.525],[.86,.558],[.876,1.339]])
    seam([[-.036,.525],[-.05,.95],[-.044,1.335]])
    for(const z of [-.214,.665]){
      p.oval(burnt,[s*.917,1.139,z],[.013,.036,.085])
      p.box(black,[s*.944,1.148,z],[.037,.035,.187],.014)
      p.box(gun,[s*.952,1.156,z],[.024,.013,.158],.006)
      p.rod(steel,[s*.951,1.144,z+.058],[s*.965,1.144,z+.058],.006)
    }
    // Fender vent with inset slats and capacity badge.
    side(black,.916,.931,[[-1.401,1.194],[-1.12,1.194],[-1.12,.942],[-1.177,.944],[-1.236,1.111],[-1.392,1.141]],'matte')
    for(let k=0;k<5;k++)p.box(gun,[s*.935,1.082-k*.024,-1.17+k*.003],[.01,.009,.072-k*.005])
    decal(body,'V6',[s*.935,1.163,-1.229],.131,.056,H*s,'#e4e0db')
    const mirrorZ=-.902
    p.beam(black,[s*.872,1.325,mirrorZ],[s*.995,1.381,mirrorZ],.078,.092,'matte',.014)
    p.box(black,[s*1.002,1.413,mirrorZ],[.199,.153,.147],.045)
    p.box(satin,[s*1.003,1.443,mirrorZ-.012],[.195,.102,.138],.042,null,'paint')
    p.box(0x73838c,[s*1.006,1.411,mirrorZ+.072],[.16,.115,.019],.009,[0,-s*.055,0],'window')
    p.box(0xc2c6bf,[s*1.038,1.408,mirrorZ-.081],[.102,.014,.01],.004,null,'glass')
    p.box(amber,[s*1.071,1.408,mirrorZ-.084],[.033,.008,.008],.002,null,'lens')
  }
}

function cab(p){
  // The A pillars sweep back and taper into a mildly crowned roof.
  const roofRows=[]
  for(const [z,y,w] of [[-.714,1.794,.762],[-.661,1.84,.77],[-.52,1.887,.782],
                        [-.31,1.902,.779],[.498,1.91,.776],[.747,1.889,.775],[.848,1.853,.762],[.884,1.787,.751]]){
    roofRows.push([-1,-.96,-.84,-.79,-.63,0,.63,.79,.84,.96,1].map(t=>[w*t,y-.035*t*t,z+.023*t*t]))
  }
  sheet(p,orange,roofRows,[0,1,0])
  p.box(orange,[0,1.786,.091],[1.484,.161,1.475],.039,null,'paint')
  p.box(black,[0,1.894,.547],[.071,.044,.124],.019)
  p.box(satin,[0,1.912,.567],[.046,.02,.069],.009)
  const glazing=(rear,c,lo,hi,wide,offset)=>{
    const rows=[]
    for(const u of [lo,(lo+hi)*.5,hi]){
      const width=(.884-.115*u)*wide
      rows.push([-1,-.82,-.45,0,.45,.82,1].map(t=>{
        const curve=t*t, y=(rear?1.325:1.271)+u*(rear?.495:.554)
        const z=rear?.957-.077*u-.026*curve:-1.315+.635*u+(.124-.075*u)*curve
        return [width*t,y-.024*curve*u,z+offset*(rear?1:-1)]
      }))
    }
    sheet(p,c,rows,[0,0,rear?1:-1],c===black?'matte':'window')
  }
  for(const rear of [false,true]){
    glazing(rear,black,0,1,1,0)
    glazing(rear,rear?0x22303a:pane,.065,.943,.934,.007)
  }
  p.box(black,[0,1.78,.896],[.48,.055,.051],.013)
  p.box(0x8a1211,[0,1.781,.924],[.427,.036,.018],.009,null,'glass')
  for(let k=-7;k<=7;k++)p.box(red,[k*.026,1.782,.933],[.021,.021,.007],.002,null,'tail')
  for(let k=0;k<7;k++){
    const y=1.395+.047*k, z=.954-.0073*k
    p.pipe(0x3b3934,[[-.689,y,z-.017],[0,y,z],[.689,y,z-.017]],.0012,'glass')
  }
  p.box(black,[0,1.553,.935],[.491,.347,.024],.01,[-.155,0,0])
  p.box(0x24353f,[0,1.553,.951],[.453,.318,.012],.005,[-.155,0,0],'window')
  for(const s of sides){
    const outer=[[-1.229,1.247],[-.689,1.774],[-.602,1.83],[-.372,1.857],[.728,1.851],
      [.876,1.798],[.937,1.612],[.967,1.289],[-.061,1.299]]
    const a=[[-1.142,1.297],[-.659,1.747],[-.565,1.795],[-.155,1.804],[-.146,1.347],[-.742,1.306]]
    const b=[[-.047,1.347],[-.061,1.806],[.665,1.794],[.727,1.75],[.771,1.379],[.65,1.355]]
    const sheetAt=(color,profile,offset,finish='paint')=>{
      const x=y=>s*(.916-(y-1.29)*.245+offset)
      const points=profile.map(([z,y])=>[x(y),y,z])
      const tri=T.ShapeUtils.triangulateShape(profile.map(([z,y])=>new T.Vector2(z,y)),[])
      const index=[]
      for(const [a,b,c] of tri){
        const cross=v(points[b]).sub(v(points[a])).cross(v(points[c]).sub(v(points[a])))
        if(cross.x*s>0)index.push(a,b,c)
        else index.push(a,c,b)
      }
      p.patch(color,points,index,finish)
    }
    sheetAt(orange,outer,0)
    const surround=[[-1.158,1.282],[-.678,1.763],[-.57,1.814],[-.273,1.829],
                    [.684,1.818],[.751,1.765],[.798,1.341],[-.102,1.32]]
    sheetAt(black,surround,.005,'matte')
    sheetAt(pane,a,.012,'window')
    sheetAt(0x24333e,b,.012,'window')
    sheetAt(black,[[-1.142,1.296],[-.886,1.518],[-.846,1.311]],.019,'matte')
    sheetAt(black,[[.558,1.352],[.534,1.799],[.559,1.799],[.583,1.352]],.016,'matte')
    sheetAt(gun,[[-.945,1.293],[.791,1.337],[.793,1.346],[-.941,1.303]],.019,'metal')
    p.pipe(orange,[[s*.885,1.279,-1.191],[s*.83,1.502,-.947],[s*.774,1.756,-.691],
      [s*.731,1.817,-.582]],.047,'paint',12)
    p.pipe(orange,[[s*.882,1.31,.908],[s*.848,1.485,.906],[s*.766,1.78,.832],[s*.725,1.824,.786]],.064,'paint',10)
    p.pipe(burnt,[[s*.656,1.859,-.558],[s*.666,1.883,-.241],[s*.663,1.889,.445],[s*.656,1.854,.735]],.006,'paint',18)
    p.box(black,[s*.776,1.783,.036],[.037,.095,1.325],.018)
  }
  // A-pillar backing and wipers at the base of the screen.
  p.box(black,[0,1.262,-1.285],[1.61,.069,.146],.019)
  for(const s of sides){
    p.rod(black,[.24*s-.126,1.29,-1.31],[.36*s+.09,1.323,-1.282],.011)
    p.rod(black,[.352*s-.235,1.328,-1.269],[.352*s+.285,1.335,-1.258],.009)
  }
}

function hood(p){
  const rows=[]
  for(const [z,h,w,dome] of [[-2.426,1.178,.845,.012],[-2.427,1.218,.882,.018],
    [-2.381,1.251,.908,.035],[-2.245,1.273,.913,.048],[-1.92,1.304,.914,.055],
    [-1.59,1.324,.914,.047],[-1.315,1.33,.916,.026],[-1.18,1.308,.916,.001]]){
    const half=[[.174,.01],[.316,.005],[.404,-.004],[.452,-.021],[.49,-.045],
      [.535,-.047],[.674,-.041],[.724,-.023],[.788,-.012],[.873,-.03],[w,-.077]]
    const pts=half.map(([x,dy])=>[x,h+dy+dome*Math.max(0,1-Math.pow(x/.51,4)),z+.034*x*x])
    rows.push([...pts.slice().reverse().map(([x,y,z])=>[-x,y,z]),[0,h+.012+dome,z],...pts])
  }
  sheet(p,orange,rows,[0,1,0])
  for(const s of sides){
    p.pipe(burnt,[[s*.756,1.23,-2.358],[s*.756,1.286,-1.996],[s*.764,1.307,-1.558],[s*.786,1.307,-1.293]],.004,'paint',14)
    p.box(black,[s*.532,1.268,-1.821],[.154,.032,.409],.015,[-.087,0,0])
    p.box(gun,[s*.532,1.285,-1.826],[.146,.012,.393],.006,[-.087,0,0])
    for(let j=0;j<6;j++)p.box(coal,[s*.532,1.277+j*.0046,-1.962+j*.054],[.121,.015,.034],.005,[-.26,0,0])
    p.pipe(orange,[[s*.891,1.214,-2.331],[s*.89,1.246,-1.9],[s*.891,1.272,-1.178]],.027,'paint',16)
  }
}

function cargo(p,body){
  // Double skinned load box, floor ribs, exposed wheel tubs, anchors and rail caps.
  p.box(black,[0,.739,1.825],[1.54,.188,1.64],.026)
  p.box(orange,[0,1.065,1.041],[1.771,.541,.097],.031,null,'paint')
  p.box(coal,[0,1.074,1.094],[1.481,.494,.021],.008)
  p.box(satin,[0,.849,1.841],[1.545,.051,1.561],.015)
  for(let k=-12;k<=12;k++){
    const z=Math.abs(k)>9?2.354:1.842
    const len=Math.abs(k)>9?.407:1.435
    p.box(0x303438,[k*.059,.877,z],[.031,.019,len],.007)
    p.box(trim,[k*.059,1.09,1.109],[.028,.38,.012],.005)
  }
  p.box(black,[0,1.352,1.042],[1.802,.035,.109],.014)
  for(const s of sides){
    p.box(black,[s*.751,1.089,1.851],[.055,.501,1.538],.019)
    p.box(satin,[s*.686,.944,1.635],[.21,.219,.929],.087)
    p.box(satin,[s*.83,1.346,1.849],[.209,.044,1.719],.019)
    p.box(gun,[s*.831,1.368,1.849],[.128,.008,1.633],.004)
    for(const z of [1.234,2.506]){
      p.box(black,[s*.825,1.374,z],[.088,.01,.129],.004)
      p.box(black,[s*.714,1.081,z],[.033,.1,.083],.012)
      p.ring(steel,[s*.687,1.074,z],.029,.006,[0,H,0],'metal',16)
    }
    // Tubular sports bar, short swept-back stays and triangular foot plates.
    p.pipe(satin,[[s*.847,1.373,1.166],[s*.841,1.554,1.139],
      [s*.758,1.768,1.082],[s*.645,1.805,1.076],[0,1.805,1.076]],.039,'matte',22)
    p.rod(satin,[s*.793,1.71,1.103],[s*.846,1.372,1.785],.035)
    p.side(black,s*.813,s*.845,[[1.13,1.385],[1.135,1.623],[1.23,1.639],[1.49,1.493],[1.493,1.383]],'matte')
    for(let k=0;k<3;k++)p.box(gun,[s*.847,1.509-.02*k,1.206+.053*k],[.009,.133-.039*k,.021],.004,[.29,0,0])
    // Angular off-road graphic sweeps across the rear quarter above the arch.
    p.side(coal,s*.925,s*.928,[[1.011,1.315],[1.586,1.318],[1.768,1.231],[2.61,1.231],
        [2.61,1.077],[1.503,1.076],[1.232,1.196],[1.357,1.194]],'matte')
    p.side(gun,s*.928,s*.93,[[1.229,1.309],[1.393,1.309],[1.754,1.083],[1.573,1.084]],'matte')
    p.side(black,s*.925,s*.928,[[2.044,1.043],[2.467,1.041],[2.631,.805],[2.631,.702],[2.432,.77]],'matte')
    decal(body,'RAPTOR',[s*.934,1.153,2.169],.716,.167,H*s,'#eee9df')
  }
}

// Raised block wordmark mirrors into the forward-facing -Z plane.
function grilleLetters(p){
  const forms=[
    [[[0,0],[0,1],[1,1],[1,.72],[.34,.72],[.34,.59],[.86,.59],[.86,.34],[.34,.34],[.34,0]]],
    [[[.13,0],[0,.14],[0,.85],[.13,1],[.87,1],[1,.85],[1,.14],[.87,0]],
      [[.32,.27],[.68,.27],[.68,.73],[.32,.73]]],
    [[[0,0],[0,1],[.87,1],[1,.87],[1,.51],[.85,.36],[.72,.36],[1,0],[.615,0],[.389,.32],[.32,.32],[.32,0]],
     [[.32,.586],[.665,.586],[.665,.739],[.32,.739]]],
    [[[0,0],[0,1],[.74,1],[1,.764],[1,.241],[.74,0]],
     [[.32,.261],[.58,.261],[.675,.34],[.675,.66],[.58,.74],[.32,.74]]],
  ]
  forms.forEach(([outer,hole],i)=>{
    const at=path=>path.map(([x,y])=>[.521-.263*i-.24*x,.879+.196*y])
    relief(p,0x4a5053,-2.489,.042,at(outer),'metal',.004,hole?[at(hole)]:[])
  })
}

function nose(p,body){
  const contour=[[-.658,1.218],[.658,1.218],[.724,1.147],[.655,.817],[.551,.74],[-.551,.74],[-.655,.817],[-.724,1.147]]
  relief(p,black,-2.437,.227,contour,'matte',.013)
  p.pipe(satin,[...contour,contour[0]].map(([x,y])=>[x,y,-2.443]),.021)
  for(let k=0;k<7;k++)for(let j=-8;j<=8;j++){
    const x=.071*j+(k%2?.035:0), y=.789+.058*k
    if(Math.abs(x)>.55&&k<2)continue
    const path=Array.from({length:7},(_,i)=>[x+.04*Math.sin(i*PI/3),y+.039*Math.cos(i*PI/3),-2.45])
    p.pipe(0x272c2e,path,.0045)
  }
  grilleLetters(p)
  for(const x of [-.292,0,.292]){
    p.box(black,[x,1.17,-2.46],[.069,.036,.016],.006)
    p.box(amber,[x,1.17,-2.471],[.047,.016,.009],.004,null,'lens')
  }
  p.box(black,[0,.698,-2.388],[1.861,.138,.225],.049)
  p.box(satin,[0,.741,-2.463],[1.215,.068,.126],.028,null,'paint')
  p.box(black,[0,.591,-2.338],[1.304,.157,.207],.017)
  for(let i=-7;i<=7;i++)p.box(trim,[i*.063,.609,-2.448],[.019,.163,.031])
  p.box(0x959b9b,[0,.467,-2.344],[1.094,.162,.212],.027,[.39,0,0],'metal')
  p.box(steel,[0,.377,-2.105],[1.079,.051,.495],.017,[.247,0,0],'metal')
  p.box(0xb4b6b3,[0,.56,-2.456],[1.108,.038,.083],.014,null,'metal')
  for(let k=-3;k<=3;k++)p.box(black,[k*.117,.48,-2.457],[.079,.061,.012],.006,[.39,0,0])
  p.box(black,[0,.676,-2.512],[.432,.133,.025],.009)
  decal(body,'RAPTOR',[0,.68,-2.526],.407,.115,PI,'#ededeb','#0f1215')
  for(const s of sides){
    const at=outline=>outline.map(([x,y])=>[s*x,y])
    const lamp=[[.556,1.168],[.613,1.205],[.879,1.185],[.932,1.134],
      [.916,.867],[.87,.801],[.614,.802],[.58,.836],[.616,.998]]
    relief(p,coal,-2.438,.206,at(lamp),'glass',.009)
    p.box(0x323d44,[s*.766,.994,-2.45],[.263,.326,.022],.011,null,'glass')
    const clamp=[[.603,1.157],[.848,1.151],[.879,1.122],[.879,.886],[.846,.851],[.637,.85]]
    p.pipe(0xc9d3d1,at(clamp).map(([x,y])=>[x,y,-2.465]),.019,'head')
    for(const y of [.918,1.064]){
      p.box(0x101921,[s*.743,y,-2.47],[.215,.101,.018],.008,null,'glass')
      p.rod(steel,[s*.72,y,-2.48],[s*.72,y,-2.492],.047,'metal',20)
      p.rod(0x2c4659,[s*.72,y,-2.493],[s*.72,y,-2.497],.039,'glass',20)
      p.rod(0xb2d2d8,[s*.72,y,-2.498],[s*.72,y,-2.501],.026,'head',20)
      for(let k=0;k<3;k++)p.box(0x94b1b7,[s*(.789+.018*k),y,-2.487],[.012,.06,.013],.003,null,'glass')
    }
    p.box(amber,[s*.767,.992,-2.476],[.2,.017,.015],.003,null,'lens')
    p.box(0x393d42,[s*.937,1.009,-2.313],[.018,.239,.135],.007,null,'glass')
    p.box(amber,[s*.947,1.032,-2.325],[.009,.16,.021],.004,null,'lens')
    p.box(orange,[s*.784,.779,-2.331],[.328,.077,.212],.031,null,'paint')
    p.box(satin,[s*.786,.613,-2.343],[.35,.205,.25],.046,[0,-s*.123,0])
    p.box(black,[s*.785,.629,-2.458],[.221,.102,.067],.026,null,'glass')
    p.box(0xa0aaac,[s*.785,.644,-2.494],[.148,.031,.015],.007,null,'glass')
    p.box(white,[s*.785,.645,-2.503],[.118,.013,.009],.004,null,'head')
    p.box(gun,[s*.586,.579,-2.415],[.098,.199,.105],.027,[0,0,-s*.42])
    p.pipe(red,[[s*.684,.523,-2.369],[s*.674,.446,-2.388],[s*.602,.446,-2.4],[s*.59,.502,-2.369]],.016,'paint',12)
    p.box(satin,[s*.91,.651,-2.239],[.123,.215,.249],.045)
    p.box(0x202429,[s*.944,.793,-2.178],[.086,.248,.098],.029)
  }
}

function tail(p,body){
  p.box(orange,[0,.973,2.632],[1.787,.716,.146],.038,null,'paint')
  p.box(orange,[0,.979,2.71],[1.422,.589,.038],.018,null,'paint')
  p.box(black,[0,1.335,2.66],[1.513,.043,.119],.019)
  p.box(0x2d3234,[0,1.241,2.73],[.397,.089,.044],.015)
  p.box(coal,[0,1.234,2.752],[.287,.061,.013],.006)
  p.box(gun,[0,1.25,2.764],[.274,.026,.013],.006,null,'metal')
  p.rod(black,[0,1.203,2.746],[0,1.203,2.758],.016,'glass',12)
  p.rod(steel,[0,1.203,2.758],[0,1.203,2.76],.008,'glass',12)
  p.oval(0xabb1b1,[0,1.108,2.727],[.136,.058,.021],null,'metal')
  p.oval(0x11284b,[0,1.108,2.741],[.127,.051,.018],null,'glass')
  decal(body,'Ford',[0,1.108,2.76],.178,.082,0,'#f6f6f8','','Georgia')
  decal(body,'R A N G E R',[0,.905,2.732],1.384,.196,0,'#1d2124')
  decal(body,'RAPTOR',[.488,.753,2.732],.36,.083,0,'#15191a')
  p.box(black,[0,.566,2.654],[1.843,.179,.253],.046)
  p.box(satin,[0,.591,2.771],[1.327,.165,.104],.026)
  p.box(black,[0,.601,2.812],[.472,.155,.027],.012)
  decal(body,'RPT-3270',[0,.602,2.827],.434,.132,0,'#182226','#e6e5d9')
  p.box(gun,[0,.477,2.668],[1.036,.081,.146],.023,null,'metal')
  p.box(black,[0,.43,2.704],[.092,.096,.174],.014)
  p.box(trim,[0,.43,2.792],[.079,.078,.015],.005,null,'metal')
  p.box(coal,[0,.43,2.801],[.058,.058,.006])
  for(const s of sides){
    p.box(coal,[s*.729,.983,2.699],[.015,.652,.029],.005)
    p.box(0x3b1617,[s*.831,1.035,2.628],[.194,.546,.196],.042,null,'glass')
    p.box(0x92191d,[s*.832,1.028,2.715],[.164,.504,.042],.021,null,'glass')
    p.box(0x52161a,[s*.834,1.02,2.732],[.129,.426,.013],.006,null,'glass')
    p.pipe(red,[[s*.775,1.25,2.745],[s*.873,1.25,2.745],[s*.893,1.224,2.745],
      [s*.893,.845,2.745],[s*.868,.819,2.745],[s*.775,.819,2.745]],.015,'tail')
    for(const y of [.893,1.14])for(let j=0;j<4;j++){
      p.box(red,[s*.821,y+.021*j,2.743],[.086,.009,.011],.003,null,'tail')
    }
    p.box(0xb9c1c0,[s*.821,1.029,2.745],[.104,.087,.016],.008,null,'glass')
    p.box(amber,[s*.823,1.058,2.753],[.099,.022,.009],.004,null,'lens')
    p.box(0x8c1019,[s*.928,1.047,2.632],[.014,.404,.118],.006,null,'glass')
    for(const y of [.855,1.219])p.box(red,[s*.939,y,2.636],[.008,.018,.109],.004,null,'tail')
    p.box(satin,[s*.858,.59,2.545],[.17,.192,.417],.027)
    p.box(0xae151c,[s*.769,.566,2.783],[.157,.028,.015],.007,null,'glass')
    p.box(black,[s*.572,.658,2.74],[.524,.043,.146],.016)
    for(let k=0;k<12;k++)p.box(trim,[s*(.358+k*.039),.68,2.744],[.021,.007,.106])
    for(const x of [.356,.587,.867])p.rod(gun,[s*x,.598,2.769],[s*x,.598,x>.72?2.787:2.825],.014,'metal')
    p.rod(gun,[s*.672,.442,2.096],[s*.69,.397,2.744],.063,'metal',24)
    p.ring(steel,[s*.69,.397,2.743],.06,.007,[.073,0,0],'metal',28)
    p.rod(black,[s*.69,.397,2.74],[s*.69,.397,2.749],.054,'matte',24)
  }
}

export function buildRanger(root,ctx){
  const body=node(root),p=new Part(ctx,3),rolling=wheel(ctx),hubs=[]
  body.name='Ranger Raptor · Double Cab'
  ctx.mats.paint=weather(new T.MeshPhysicalMaterial({vertexColors:true,metalness:.18,
    roughness:.263,clearcoat:.76,clearcoatRoughness:.124}))
  ctx.mats.head.emissive.setHex(0xe8f4ff)
  ctx.mats.head.emissiveIntensity=1.62
  ctx.mats.tail.emissive.setHex(0xff1706)
  for(const z of [-axle,axle])for(const s of sides){
    const stub=node(root,s*track,radius,z),hub=node(stub),rim=rolling.clone()
    if(s<0)rim.rotation.y=PI
    hub.add(rim)
    hubs.push({s,z,stub,hub})
  }
  runningGear(p)
  bodySides(p,body)
  cab(p)
  hood(p)
  cargo(p,body)
  nose(p,body)
  tail(p,body)
  p.finish(body)
  let pitch=0,roll=0,prev=0
  return ({speed=0,brake=false,steer=0,compressions=[],dt=0}={})=>{
    const k=1-Math.exp(-dt*6.7),tan=Math.tan(steer)
    const acc=dt>.001?(speed-prev)/dt:0
    prev=speed
    pitch+=(T.MathUtils.clamp(.0032*acc,-.037,.032)-pitch)*k
    roll+=(T.MathUtils.clamp(speed*speed*tan*.0016,-.055,.055)-roll)*k
    body.rotation.set(pitch,0,roll)
    hubs.forEach(({s,z,stub,hub},i)=>{
      stub.position.y=radius+T.MathUtils.clamp(compressions[i]||0,-.114,.088)
      const sideFactor=1-s*tan*track/(2*axle)
      stub.rotation.y=z<0?-Math.atan(tan/sideFactor):0
      hub.rotation.x-=speed*dt/radius*(z<0?Math.hypot(sideFactor,tan):sideFactor)
    })
    ctx.mats.tail.emissiveIntensity=brake?3.85:.63
  }
}

