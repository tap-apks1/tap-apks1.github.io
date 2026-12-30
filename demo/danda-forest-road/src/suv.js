// Original full-size bodies, dimensions in metres. Technical data:
// https://www.toyota.com.au/-/media/toyota/main-site/vehicle-hubs/lc300/files/20260924-lc300_spec_table_gto010157.pdf
// https://www.landrover.co.uk/content/dam/lrdx/pdfs/uk/DEFENDER_110_STANDARD.pdf
import * as T from 'three'
import {Part,node,tyre,spring,decal,weather,PI,H,TAU,sides,v,black,dark,trim,alloy,steel,white,red,amber} from './vehicles.js'

const pearl=0xf1f1ed,olive=0x758068,obsidian=0x171c1f,smoke=0x2d383c,chrome=0xb2b5b6
const lc={a:1.425,r:.414,track:1.667,front:-2.395,tail:2.6,c:pearl,w:.952,roof:1.905,
  nose:-2.238,rear:2.47,sill:1.222,base:-.937,rake:.586,drop:.221}
const lr={a:1.511,r:.411,track:1.704,front:-2.356,tail:2.402,c:olive,w:.943,roof:1.918,
  nose:-2.223,rear:2.296,sill:1.265,base:-1.01,rake:.344,drop:.048,def:true}

function skin(p,col,grid,out,finish='paint'){
  const n=grid[0].length,points=grid.flat(),idx=[],axis=v(out)
  for(let j=1;j<grid.length;j++)for(let i=1;i<n;i++){
    const d=j*n+i,c=d-1,b=d-n,a=b-1
    const normal=v(points[b]).sub(v(points[a])).cross(v(points[c]).sub(v(points[a])))
    if(normal.dot(axis)>0)idx.push(a,b,c,c,b,d)
    else idx.push(a,c,b,c,d,b)
  }
  p.patch(col,points,idx,finish)
}
function face(p,col,z,depth,pts,finish='paint',bevel=.003){
  const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)))
  p.add(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2}),
    col,[0,0,z<0?z:z-depth],null,null,finish)
}
function plate(p,body,x,y,z,txt){
  const sign=Math.sign(z)
  p.box(black,[x,y,z],[.413,.144,.026],.012)
  p.box(white,[x,y,z+sign*.014],[.399,.128,.008],.004,null,'paint')
  decal(body,txt,[x,y,z+sign*.019],.392,.112,sign<0?PI:0,'#171e20','#efefec')
  for(const s of sides)p.rod(trim,[x+s*.141,y+.049,z+sign*.017],[x+s*.141,y+.049,z+sign*.021],.006,'metal',8)
}
function badgeGR(p,body,x,y,z){
  const d=Math.sign(z)
  p.box(chrome,[x,y,z],[.103,.056,.009],.004,null,'metal')
  for(const s of sides){
    const u=x+d*s*.0235
    p.box(s<0?0x121318:0xd70817,[u,y,z+d*.006],[.047,.049,.007],.002,null,'paint')
    decal(body,s<0?'G':'R',[u,y,z+d*.01],.048,.055,d<0?PI:0,'#ffffff')
  }
}
function badgeLR(p,body,x,y,z){
  const d=Math.sign(z)
  p.oval(0xaeb5af,[x,y,z],[.074,.039,.008],null,'metal')
  p.oval(0x174038,[x,y,z+d*.004],[.069,.035,.006],null,'paint')
  for(const i of sides)decal(body,i>0?'LAND':'ROVER',[x,y+i*.011,z+d*.011],.082,.027,d<0?PI:0)
}

function rim(ctx,{def,r}){
  const p=new Part(ctx,1),g=new T.Group(),n=def?5:6,R=def?.255:.229
  tyre(p,r,def?.267:.27,R,false)
  p.rod(0x1b1f21,[-.098,0,0],[.066,0,0],R,'metal',48)
  p.rod(0x777972,[.067,0,0],[.081,0,0],.176,'metal',48)
  p.rod(0x292c2e,[.08,0,0],[.086,0,0],.115,'metal',40)
  for(const [x,h,t,col] of [[.086,.161,.003,steel],[.082,R-.027,.022,black],
    [.108,R-.012,.015,obsidian],[.122,R-.006,.004,def?steel:0x575d60]]){
    p.ring(col,[x,0,0],h,t,undefined,'metal',48)
  }
  for(let i=0;i<n;i++){
    const a=TAU*i/n,pt=(x,r,k=0)=>[x,r*Math.cos(a+k),r*Math.sin(a+k)]
    for(const s of sides){
      const f=def?.172:.104
      p.beam(0x2c3033,pt(.103,.055,s*f),pt(.104,R-.02,s*f*1.29),def?.041:.032,.049,'metal',.005)
      p.beam(def?0x818686:0x464a4e,pt(.123,.078,s*f),pt(.122,R-.02,s*f*1.3),.012,.025,'metal',.003)
    }
    p.rod(black,pt(.108,.059,PI/n),pt(.124,.059,PI/n),.015,'metal',10)
    p.rod(chrome,pt(.123,.059,PI/n),pt(.134,.059,PI/n),.0097,'metal',6)
  }
  p.rod(trim,[.084,0,0],[.119,0,0],.079,'metal',20)
  p.rod(black,[.12,0,0],[.13,0,0],.042,'metal',28)
  p.ring(steel,[.131,0,0],.036,.002,undefined,'metal')
  p.oval(def?0x275449:0x66696b,[.132,0,0],[.002,.014,.029],null,'metal')
  p.finish(g)
  return g
}

function chassis(p,{a,def}){
  p.box(0x191b1d,[0,.509,.04],[1.282,.367,4.285],.054)
  p.box(black,[0,.391,0],[1.639,.154,1.764],.029)
  p.box(trim,[0,.323,-1.46],[.914,.064,1.31],.032,[.046,0,0],'metal')
  if(!def)p.rod(black,[0,.398,1.978],[0,.571,1.978],.396,null,36)
  for(const z of [-a,a]){
    p.rod(black,[-.78,.4,z],[.78,.4,z],.059)
    p.oval(dark,[0,.385,z],[.196,.149,.178],null,'metal')
    for(const s of sides){
      p.rod(steel,[s*.624,.362,z],[s*.601,.819,z],.032,'metal')
      spring(p,[s*.622,.433,z],[s*.604,.8,z],.058,7,.009,def?trim:0xa62b25)
      p.beam(black,[s*.703,.369,z],[s*.42,.351,z*.61],.086,.058,'metal')
      p.beam(trim,[s*.703,.39,z],[s*.33,.411,z-.135],.083,.069,'metal')
      p.box(black,[s*.843,.405,z+.512],[.239,.251,.033],.014,[.14,0,0])
      for(let j=0;j<3;j++)p.box(trim,[s*.85,.305+j*.019,z+.543-j*.003],[.183,.008,.005])
    }
  }
}

function sidesAndHood(p,m){
  const {a,w,c,nose,rear,sill,def,base}=m
  const cut=def?[[-.498,.458],[-.497,.639],[-.441,.747],[-.328,.877],[-.254,.916],[-.175,.926]]:
    [[-.493,.448],[-.48,.571],[-.441,.675],[-.382,.763],[-.279,.844],[-.139,.909]]
  cut.push([0,.928],...cut.slice().reverse().map(([z,y])=>[-z,y]))
  const profile=[[nose,.536],[nose+.041,.477],[nose+.115,.461],
    ...cut.map(([z,y])=>[z-a,y]),[-.803,.434],[-.71,.433],[-.503,.429],[.044,.429],[.497,.429],[.711,.432],[.827,.434],
    ...cut.map(([z,y])=>[z+a,y]),[rear-.183,.492],[rear-.082,.516],[rear-.037,.544],[rear,.559]]
  p.side(dark,-.77,.77,[...profile,[rear,sill-.031],[nose,sill-.031]])
  for(const s of sides){
    const rows=[]
    for(const [z,y] of profile){
      const edge=Math.min(z-nose,rear-z)
      const bulge=1-T.MathUtils.smoothstep(Math.abs(Math.abs(z)-a),.48,.766)
      const k=w-.073*(1-T.MathUtils.smoothstep(edge,0,.179))
      const wide=k+.014*bulge
      const shoulder=def?1.151:1.104+.038*T.MathUtils.smoothstep(z,0,1.6)
      const h=(y+.092)*bulge+(1-bulge)*.656
      const row=[[.75,y],[wide-.028,y],[wide-.01,y+.028],[wide,h-.035],[wide,h],
        [wide-.012,h+.027],[k-.009,(shoulder+h)/2],[k,shoulder-.019],[k+.003,shoulder],
        [k-.002,shoulder+.016],[k-.025,sill-.015],[k-.049,sill],[.735,sill]]
      rows.push(row.map(([x,y])=>[x*s,y,z]))
    }
    skin(p,c,rows,[s,.15,0])
    for(const z of [-a,a]){
      const inner=cut.map(([u,h])=>[z+u,h]),outer=cut.map(([u,h])=>[z+u*1.133,h+.07*(h-.44)/.49])
      p.side(black,s*.658,s*.12,[...inner,[z+.493,.342],[z-.493,.342]])
      p.side(0x202327,s*.805,s*.981,[...inner,...outer.slice().reverse()])
      skin(p,0x2a2e30,inner.map(([zz,y],i)=>{
        const [ox,oy]=outer[i],f=(w,t)=>[s*w,y+(oy-y)*t,zz+(ox-zz)*t]
        return [f(.98,0),f(.994,.095),f(def?1.002:.995,.68),f(.987,.92),f(.98,1)]
      }),[s,0,0],'matte')
      p.pipe(black,inner.map(([zz,y])=>[s*.985,y,zz]),.006)
      p.pipe(0x13171a,outer.map(([zz,y])=>[s*.981,y,zz]),.004)
    }
    const l=a-.545
    p.box(black,[s*.897,.459,0],[.112,.102,l*2],.018)
    p.box(0x222426,[s*.909,.391,0],[.157,.053,l*1.96],.021,null,'metal')
    p.box(def?steel:trim,[s*.986,.39,0],[.016,.027,l*1.898],.006,null,'metal')
    for(let i=0;i<28;i++)p.box(trim,[s*.944,.42,l*(i/15-.91)],[.077,.008,.028])
    const seam=(points,r=.004)=>p.pipe(0x303435,points.map(([z,y,u])=>[s*(w+u),y,z]),r)
    for(const z of [def?-.78:-.724,.269]){
      seam([[z+.01,.505,-.002],[z,.569,.001],[z,.681,-.006],[z,.88,-.007],
        [z,1.104,.003],[z,sill-.067,.003],[z,sill-.014,-.022],[z,sill,-.045]])
    }
    seam([[1.19,.974,.01],[1.236,1.026,.01],[1.274,1.098,.003],[1.28,sill-.05,-.009],[1.28,sill,-.043]])
    for(const z of [.104,1.076]){
      const x=w+(z>1?.015:0)
      p.oval(def?0x3c453e:0x747874,[s*x,1.066,z],[.013,.043,.092])
      for(const j of sides)p.box(black,[s*(x+.015),1.069,z+j*.073],[.036,.03,.039],.009)
      p.box(obsidian,[s*(x+.036),1.07,z],[.031,.038,.19],.014,null,'paint')
      p.box(steel,[s*(x+.053),1.075,z+.06],[.006,.013,.02],.002)
    }
    if(def){
      p.box(0x222729,[s*.967,1.049,-.906],[.027,.179,.156],.012,null,'paint')
      for(let j=0;j<5;j++)p.box(0x545a5b,[s*.984,.998+j*.025,-.907],[.006,.009,.118])
    }
    if(s>0){
      p.box(black,[s*(w+.004),1.093,1.808],[.011,.148,.171],.005)
      p.box(c,[s*(w+.011),1.093,1.808],[.008,.138,.161],.004,null,'paint')
    }
  }
  // Raised shoulders around the hood recess. Facets meet the A-pillar plenum.
  const edge=def?-2.301:-2.329
  const sections=[]
  for(const [z,dy,t] of [[edge,-.054,0],[edge+.016,-.022,.12],[edge+.06,.001,.5],
    [edge+.213,.014,.93],[-1.61,.019,1],[-1.235,.023,.89],[base,.027,.26],[base+.09,.02,0]]){
    const h=sill+.021+dy,r=(def?.012:.055)*t
    const half=[[.19,0],[.38,0],[.455,.004],[.497,r*.76],[.563,r],[.607,r],[.741,r*.75],
      [.811,.002],[.856,-.014],[.891,-.038],[.897,-.078]]
    const side=sign=>half.map(([x,y])=>[x*sign,h+y,z+.056*Math.max(0,(x-.46)/.44)])
    sections.push([...side(-1).reverse(),[0,h,z],...side(1)])
  }
  skin(p,c,sections,[0,1,-.2])
  p.box(c,[0,sill-.043,edge+.103],[1.758,.093,.219],.04,null,'paint')
  for(const s of sides){
    p.pipe(0x25272a,sections.slice(2).map(r=>r[s<0?1:r.length-2]),.004)
    if(def){
      p.box(black,[s*.709,1.314,-1.55],[.209,.026,.628],.012,null,'paint')
      for(let i=0;i<18;i++)p.box(trim,[s*.709,1.329,-1.828+.033*i],[.176,.006,.015])
    }
    p.rod(black,[s*.47,sill+.044,base-.03],[s*.47-.25,sill+.096,base+.007],.013)
    p.rod(dark,[s*.47-.438,sill+.1,base+.015],[s*.47+.053,sill+.107,base+.014],.014)
  }
}

function canopy(p,m){
  const {sill,base,roof,rear,w,rake,drop,c,def}=m
  const hi=roof-.09,fw=base+rake,rw=rear-drop
  const span=t=>(w-.06)-(def?.061:.121)*t
  const glassTop=def?obsidian:c
  p.side(0x121619,-.719,.719,[[base,sill-.014],[fw,hi],[rw,hi],[rear,sill-.014]])
  for(const s of sides){
    const pt=(z,t,k=0)=>[s*(span(t)+k),sill+t*(hi-sill),z]
    const band=(col,k,points,finish='paint')=>{
      const coords=points.map(([z,t])=>pt(z,t,k))
      const shape=points.map(([z,t])=>new T.Vector2(z,t))
      const idx=T.ShapeUtils.triangulateShape(shape,[]).flatMap(([a,b,c])=>s>0?[a,c,b]:[a,b,c])
      p.patch(col,coords,idx,finish)
    }
    const strip=(col,k,line,r,finish)=>p.pipe(col,line.map(([z,t])=>pt(z,t,k)),r,finish)
    band(glassTop,0,[[base,-.019],[fw,1.029],[rw,1.029],[rear,-.019]])
    const end=def?rw-.08:rw-.137
    band(0x14191c,.005,[[base+.078,.009],[fw+.016,.987],[end,.987],[end+.055,.875],[end+.114,.011]],'matte')
    const lift=def?.05:.125
    const panes=[
      [[base+.161,.039],[fw+.065,.866],[fw+.126,.923],[.198,.923],[.204,.04]],
      [[.324,.04],[.324,.923],[1.196,.923],[1.195,lift],[.959,lift],[.731,.04]],
      [[1.326,lift],[1.323,.923],[end-.061,.923],[end,.857],[end+.037,lift+.066],[end-.026,lift]]
    ]
    for(let i=0;i<panes.length;i++){
      const a=panes[i]
      band(i?0x2b373c:0x405454,.013,a,'window')
      strip(black,.015,[...a,a[0]],.007)
    }
    for(const z of [.26,1.26])strip(trim,.017,[[z,.023],[z,.963]],.004)
    strip(black,.019,[[1.031,lift],[1.029,.938]],.012)
    strip(def?trim:alloy,.014,[[base+.125,.018],[.73,.018],[.95,lift-.02],[end+.04,lift-.02]],.006,'metal')
    strip(glassTop,.003,[[base,0],[fw,1.006]],.027,'paint')
    strip(glassTop,.002,[[rear,.01],[rw,.985]],.031,'paint')
    if(def){
      // Signature opaque square behind the second row, inset Alpine light.
      band(c,.026,[[1.315,.028],[1.318,.896],[1.348,.932],[1.766,.932],[1.799,.888],[1.799,.03]])
      strip(0x3b4840,.028,[[1.315,0],[1.316,.901],[1.342,.939],[1.765,.939],[1.807,.893],[1.807,.027]],.008)
      p.box(0x0f171b,[s*.817,1.855,1.764],[.056,.08,.77],.025,[0,0,.24*s],'glass')
      p.box(0x3d5056,[s*.843,1.858,1.764],[.011,.056,.698],.005,[0,0,.24*s],'window')
    }
    const mz=def?-.698:-.602,mx=def?.026:0
    p.rod(black,[s*.9,sill-.061,mz],[s*.973,sill+.04,mz],.038)
    p.box(obsidian,[s*(.979-mx),sill+.105,mz],[.194,.159,.144],.049,[0,-s*.14,0],'paint')
    p.box(black,[s*(.985-mx),sill+.101,mz+.064],[.183,.145,.04],.019,[0,-s*.14,0])
    p.box(0x667479,[s*(.984-mx),sill+.105,mz+.085],[.162,.123,.013],.006,[0,-s*.14,0],'window')
    p.box(0xbec5c5,[s*(1.007-mx),sill+.102,mz-.066],[.125,.016,.016],.006,[0,-s*.14,0],'glass')
  }
  for(const side of sides){
    const front=side<0
    const panel=(inset,k)=>Array.from({length:7},(_,j)=>{
      const t=inset+j/6*(1-2*inset),z=front?base+rake*t:rear-drop*t
      return Array.from({length:17},(_,i)=>{
        const f=(i/8-1)*(1-inset-(j===0||j===6?.018:0))
        return [f*span(t),sill+t*(hi-sill),z+side*(.024*(1-f*f)+k)]
      })
    })
    skin(p,black,panel(0,0),[0,.18,side],'matte')
    skin(p,front?0x455459:smoke,panel(.058,.008),[0,.18,side],'window')
  }
  p.box(glassTop,[0,roof-.065,(rw+fw)/2],[span(1)*2+.04,.124,rw-fw+.171],.059,null,'paint')
  p.box(0x14191d,[0,roof-.003,.55],[1.239,.028,1.601],.012,null,'glass')
  p.box(smoke,[0,roof+.011,.55],[1.17,.009,1.529],.004,null,'window')
  p.box(black,[0,roof+.018,.608],[1.205,.006,.058])
  for(const s of sides){
    const x=def?.735:.69
    p.side(black,s*x,s*(x+.047),[[fw+.114,roof-.011],[fw+.231,roof+.042],[rw-.371,roof+.042],
      [rw-.239,roof-.01],[rw-.471,roof-.01],[rw-.546,roof+.017],[fw+.385,roof+.017],[fw+.31,roof-.011]],'metal')
    p.box(dark,[s*(x+.023),roof+.007,.892],[.048,.033,.14],.011)
  }
  p.box(obsidian,[0,hi-.027,rw+.079],[1.54,.058,.231],.023)
  p.box(glassTop,[0,hi+.02,rw+.061],[1.56,.056,.251],.027,[.061,0,0],'paint')
  p.box(red,[0,hi-.019,rw+.197],[.446,.021,.009],.004,null,'tail')
  for(let j=0;j<8;j++){
    const t=.168+j*.089,y=sill+t*(hi-sill),z=rear-drop*t
    p.pipe(0x3a4342,[[-.697,y,z+.016],[0,y,z+.035],[.697,y,z+.016]],.0012,'glass')
  }
  if(!def){
    p.side(c,-.022,.022,[[1.631,roof-.021],[1.733,roof+.048],[1.771,roof+.048],[1.807,roof-.021]],'paint')
    p.rod(black,[-.079,1.306,2.425],[.144,1.337,2.465],.015)
    p.rod(dark,[-.102,1.342,2.464],[.413,1.343,2.455],.012)
  }
}

// The GR front has a full-height coarse mesh grille and separate intake cheeks.
function grFront(p,body){
  p.box(obsidian,[0,.832,-2.221],[1.84,.691,.162],.067)
  p.box(black,[0,.913,-2.299],[1.171,.549,.078],.038)
  face(p,0x212326,-2.353,.032,[[-.585,1.177],[.585,1.177],[.564,.721],[.498,.644],[-.498,.644],[-.564,.721]],'paint',.011)
  face(p,0x0a0c0d,-2.363,.017,[[-.553,1.155],[.553,1.155],[.528,.746],[.481,.68],[-.481,.68],[-.528,.746]],'matte')
  for(let j=0;j<9;j++)for(let i=-8;i<=8;i++){
    const x=i*.061+(j%2)*.03,y=.704+j*.052
    if(Math.abs(x)>.491+.006*j)continue
    for(const s of sides)p.beam(0x34383a,[x,y-.025,-2.367],[x+s*.031,y+.025,-2.367],.007,.008)
  }
  p.box(0x14181a,[0,.997,-2.371],[.69,.135,.013],.006)
  decal(body,'T O Y O T A',[0,.999,-2.379],.705,.152,PI,'#f5f4ee')
  badgeGR(p,body,-.437,.845,-2.374)
  p.rod(0x374348,[0,.875,-2.364],[0,.875,-2.38],.022,'glass',18)
  p.box(0x1f2325,[0,.543,-2.26],[1.868,.224,.222],.07)
  p.box(0x46494b,[0,.435,-2.234],[1.134,.087,.236],.028,[-.291,0,0],'metal')
  p.box(0x121516,[0,.536,-2.359],[.998,.127,.032],.014)
  for(let i=-10;i<=10;i++)p.box(trim,[i*.046,.531,-2.377],[.013,.099,.009])
  plate(p,body,0,.658,-2.376,'GR - 0300')
  for(const s of sides){
    const unit=(color,z,d,profile,finish,r)=>face(p,color,z,d,profile.map(([x,y])=>[s*x,y]),finish,r)
    unit(pearl,-2.34,.16,[[.58,.887],[.648,.688],[.715,.602],[.904,.623],[.931,.853],[.902,1.04],[.595,1.035]],'paint',.012)
    unit(black,-2.358,.045,[[.629,.897],[.741,.585],[.868,.576],[.886,.919]],'matte',.009)
    for(let i=0;i<6;i++)p.box(trim,[s*(.799-.007*i),.619+.044*i,-2.369],[.12+.013*i,.014,.015])
    p.box(white,[s*.804,.65,-2.377],[.113,.029,.01],.004,null,'head')
    p.box(red,[s*.606,.464,-2.333],[.117,.051,.057],.019,null,'paint')
    p.box(black,[s*.773,1.087,-2.284],[.379,.183,.12],.026)
    p.box(0x2a3439,[s*.754,1.093,-2.343],[.347,.136,.024],.011,null,'glass')
    for(let i=0;i<3;i++){
      const x=s*(.641+.081*i)
      p.box(0x767e84,[x,1.108,-2.36],[.073,.061,.016],.007,null,'metal')
      p.box(0x354349,[x,1.11,-2.369],[.061,.048,.011],.005,null,'glass')
      p.oval(0xc1d0da,[x,1.113,-2.378],[.024,.016,.006],null,'head')
    }
    p.pipe(white,[[s*.592,1.083,-2.374],[s*.622,1.047,-2.374],[s*.823,1.047,-2.374],[s*.915,1.124,-2.365]],.009,'head')
    p.box(amber,[s*.913,1.092,-2.343],[.028,.104,.016],.006,null,'lens')
    p.box(black,[s*.927,1.094,-2.221],[.035,.147,.192],.017)
    p.box(0xb29d7b,[s*.945,1.117,-2.241],[.009,.067,.119],.004,null,'glass')
    p.box(pearl,[s*.899,.841,-2.194],[.084,.286,.178],.031,null,'paint')
    p.box(dark,[s*.911,.55,-2.132],[.101,.203,.328],.043)
  }
}

function grRear(p,body){
  p.box(pearl,[0,.936,2.462],[1.825,.606,.157],.064,null,'paint')
  p.box(pearl,[0,1.207,2.454],[1.701,.104,.091],.03,null,'paint')
  p.box(0x252a2b,[0,1.258,2.479],[1.64,.031,.042],.013)
  p.box(0xdddedb,[0,.829,2.544],[.665,.257,.022],.01,null,'paint')
  p.box(black,[0,.939,2.559],[.499,.044,.034],.011)
  plate(p,body,0,.839,2.559,'GR - 0300')
  decal(body,'L A N D   C R U I S E R',[0,1.034,2.549],.839,.088,0,'#242931')
  p.oval(0x24282b,[0,1.158,2.545],[.091,.065,.012],null,'paint')
  for(const [y,w,h] of [[0,.086,.056],[0,.023,.051],[.026,.069,.019]]){
    const pts=Array.from({length:29},(_,i)=>[w*Math.cos(TAU*i/28),1.158+y+h*Math.sin(TAU*i/28),2.56])
    p.pipe(chrome,pts,.004,'metal')
  }
  badgeGR(p,body,.519,.806,2.548)
  decal(body,'V6  TWIN TURBO',[-.482,.797,2.546],.255,.047,0,'#232529')
  p.box(obsidian,[0,.562,2.459],[1.897,.219,.246],.064)
  p.box(black,[0,.665,2.539],[1.323,.035,.118],.014)
  for(let k=-15;k<=15;k++)p.box(trim,[k*.042,.684,2.545],[.026,.008,.073])
  p.box(0x505354,[0,.483,2.479],[1.24,.123,.197],.038,[.19,0,0],'metal')
  for(let i=-2;i<=2;i++)p.box(0x25282a,[i*.212,.488,2.573],[.1,.067,.036],.016)
  for(const s of sides){
    p.box(black,[s*.874,.552,2.259],[.172,.182,.509],.043,[.067,0,0])
    p.box(pearl,[s*.885,.78,2.401],[.099,.241,.211],.035,null,'paint')
    p.box(trim,[s*.646,.93,2.54],[.008,.551,.007])
    p.box(0x4e1519,[s*.804,.611,2.568],[.16,.057,.027],.011,null,'glass')
    p.box(0xb61622,[s*.804,.611,2.583],[.142,.038,.009],.004,null,'paint')
    p.rod(steel,[s*.665,.404,2.148],[s*.665,.397,2.478],.046,'metal',20)
    p.rod(black,[s*.665,.397,2.473],[s*.665,.397,2.486],.04,null,20)
    const unit=(col,z,d,points)=>face(p,col,z,d,points.map(([x,y])=>[x*s,y]),'glass',.006)
    unit(0x32151b,2.554,.082,[[.406,1.151],[.885,1.169],[.919,1.141],[.921,.988],[.846,.922],[.498,.947],[.406,1.01]])
    unit(0x74111b,2.563,.015,[[.426,1.138],[.876,1.152],[.901,1.131],[.901,.993],[.841,.943],[.511,.961],[.427,1.019]])
    for(const y of [1.051,1.116]){
      const line=[[.457,y+.007],[.77,y+.023],[.847,y+.024],[.87,y+.002],[.87,y-.028],[.789,y-.04],[.685,y-.04]]
      p.pipe(red,line.map(([x,t])=>[s*x,t,2.574]),.01,'tail')
    }
    p.box(0xb4b8b6,[s*.653,.986,2.572],[.251,.027,.01],.004,null,'glass')
    p.box(black,[s*.65,1.054,2.577],[.007,.202,.008])
    p.box(0x49151b,[s*.936,1.057,2.392],[.035,.192,.273],.014,null,'glass')
    for(const h of [1.071,1.136])p.box(red,[s*.954,h,2.423],[.009,.017,.184],.004,null,'tail')
  }
}

function defenderFront(p,body){
  p.box(olive,[0,.933,-2.224],[1.85,.57,.15],.058,null,'paint')
  p.box(olive,[0,1.223,-2.251],[1.787,.125,.131],.044,null,'paint')
  decal(body,'D E F E N D E R',[0,1.232,-2.322],.809,.09,PI,'#171b1e')
  // Flush upper grille, twin open rings and separate square projector modules.
  p.box(obsidian,[0,1.023,-2.299],[1.846,.286,.065],.03,null,'paint')
  p.box(0x3f4648,[0,1.033,-2.334],[1.001,.237,.027],.011,null,'metal')
  for(let j=0;j<4;j++)for(let i=-9;i<=9;i++){
    p.box(0x101314,[i*.05, .95+j*.053,-2.348],[.043,.036,.01])
  }
  badgeLR(p,body,-.36,1.061,-2.349)
  p.box(black,[0,.817,-2.308],[1.606,.118,.048],.02)
  for(let i=-13;i<=13;i++)p.box(trim,[i*.052,.811,-2.333],[.011,.078,.009])
  p.box(0x34393c,[0,.621,-2.24],[1.882,.29,.181],.064)
  p.box(0x787d7a,[0,.491,-2.197],[1.393,.128,.293],.042,[-.28,0,0],'metal')
  p.box(0x111416,[0,.604,-2.321],[1.199,.194,.043],.019)
  for(let i=-11;i<=11;i++)p.box(trim,[i*.049,.602,-2.346],[.01,.164,.011])
  for(const h of [.567,.633])p.box(0x404448,[0,h,-2.349],[1.164,.011,.007])
  plate(p,body,0,.672,-2.337,'LR - 0110')
  for(const s of sides){
    const x=s*.645,y=1.03
    p.box(0x20272c,[s*.711,y,-2.33],[.395,.243,.03],.014,null,'glass')
    p.rod(0x646f73,[x,y,-2.33],[x,y,-2.343],.115,'metal',40)
    p.rod(0x141a20,[x,y,-2.341],[x,y,-2.349],.108,'glass',40)
    const arc=Array.from({length:28},(_,i)=>{
      const a=-.39+i*(PI+.78)/27
      return [x+.091*Math.cos(a),y-.091*Math.sin(a),-2.351]
    })
    p.pipe(white,arc,.009,'head')
    p.oval(0x56727b,[x,y,-2.35],[.056,.05,.006],null,'glass')
    p.box(white,[x,y+.004,-2.353],[.083,.02,.006],.002,null,'head')
    for(const dy of [-.052,.052]){
      p.box(0x6c747a,[s*.825,y+dy,-2.345],[.09,.089,.014],.007,null,'glass')
      p.box(black,[s*.825,y+dy,-2.351],[.071,.07,.006],.003)
      p.box(dy>0?amber:0xbfd2d7,[s*.825,y+dy,-2.354],[.042,.038,.004],.002,null,dy>0?'lens':'glass')
    }
    p.box(black,[s*.927,1.027,-2.206],[.045,.238,.191],.02)
    p.box(olive,[s*.907,.817,-2.207],[.081,.191,.166],.029,null,'paint')
    p.box(black,[s*.893,.599,-2.133],[.162,.226,.255],.042)
    p.box(0x171a1b,[s*.767,.619,-2.33],[.223,.159,.033],.016)
    p.box(0xbac5c6,[s*.767,.639,-2.35],[.151,.032,.008],.004,null,'head')
    p.rod(black,[s*.767,.565,-2.338],[s*.767,.565,-2.352],.017,null,14)
    p.box(black,[s*.473,.486,-2.323],[.129,.092,.043],.017)
    p.box(0xcd6627,[s*.473,.484,-2.342],[.092,.041,.024],.011,null,'paint')
  }
}

function defenderRear(p,body,wheel){
  p.box(olive,[0,.948,2.27],[1.862,.651,.122],.052,null,'paint')
  p.box(olive,[0,.956,2.336],[1.417,.596,.041],.018,null,'paint')
  p.box(black,[0,1.259,2.321],[1.591,.037,.037],.017)
  p.box(dark,[0,.584,2.285],[1.865,.189,.211],.05)
  p.box(0x171a1d,[0,.658,2.318],[1.414,.041,.161],.018)
  p.box(0x818483,[0,.514,2.251],[1.428,.124,.257],.053,[.294,0,0],'metal')
  for(let k=-3;k<=3;k++)p.box(trim,[k*.161,.503,2.378],[.093,.069,.026],.009)
  for(const s of sides){
    const x=s*.801
    p.box(black,[s*.898,.544,2.161],[.138,.153,.278],.034)
    p.box(0x181d20,[s*.819,1.029,2.324],[.232,.581,.065],.031,null,'paint')
    p.box(black,[s*.826,1.538,2.292],[.104,.573,.055],.026,[-.081,0,0])
    p.box(0x5b151a,[s*.804,.684,2.358],[.153,.044,.018],.008,null,'glass')
    p.box(0xc21e26,[s*.804,.684,2.369],[.131,.028,.006],.003,null,'paint')
    for(const y of [.929,1.108]){
      p.box(0x581419,[x,y,2.357],[.137,.151,.065],.031,null,'glass')
      p.box(red,[x,y,2.382],[.125,.138,.036],.017,null,'tail')
      p.box(0x4c1019,[x,y,2.389],[.091,.102,.027],.013,null,'glass')
      p.box(0xba2831,[x,y,2.403],[.069,.079,.006],.003,null,'glass')
      for(let i=-2;i<=2;i++)p.box(0xef4853,[x+i*.011,y,2.407],[.004,.055,.005],0,null,'paint')
    }
    for(const y of [.801,1.241]){
      p.box(0x685d59,[x,y,2.372],[.076,.072,.039],.019,null,'glass')
      p.box(y>1?amber:chrome,[x,y,2.391],[.055,.055,.014],.006,null,y>1?'lens':'glass')
    }
    p.box(black,[s*.7,.964,2.351],[.009,.594,.009])
  }
  p.box(black,[.065,1.115,2.381],[.411,.349,.066],.029)
  const spare=node(body,.066,1.134,2.513)
  spare.rotation.y=-H
  spare.add(wheel.clone())
  p.box(0x222728,[.066,1.579,2.437],[.055,.192,.057],.02)
  p.box(0x1a2226,[.066,1.647,2.464],[.091,.05,.078],.02)
  p.rod(steel,[.066,1.645,2.5],[.066,1.645,2.51],.016,'glass',14)
  p.box(black,[-.58,1.149,2.363],[.194,.055,.04],.016)
  p.box(trim,[-.58,1.152,2.388],[.172,.03,.024],.011)
  plate(p,body,-.493,.837,2.377,'LR - 0110')
  badgeLR(p,body,.597,1.142,2.361)
  decal(body,'DEFENDER',[-.519,1.017,2.36],.288,.05,0,'#13191d')
  decal(body,'110',[.599,.845,2.358],.143,.058,0,'#1a1f22')
}

function assemble(root,ctx,m){
  const body=node(root),p=new Part(ctx,3),wheel=rim(ctx,m),wheels=[]
  body.name=m.def?'Defender 110':'Land Cruiser 300 GR Sport'
  ctx.mats.paint=weather(new T.MeshPhysicalMaterial({
    vertexColors:true,metalness:m.def?.29:.16,roughness:.275,clearcoat:.79,clearcoatRoughness:.146
  }))
  ctx.mats.head.emissive.setHex(0xe0edf8)
  ctx.mats.head.emissiveIntensity=1.43
  ctx.mats.tail.emissive.setHex(0xff1b1a)
  for(const z of [-m.a,m.a])for(const s of sides){
    const stub=node(root,s*m.track*.5,m.r,z),hub=node(stub),g=wheel.clone()
    if(s<0)g.rotation.y=PI
    hub.add(g)
    wheels.push({stub,hub,z,s})
  }
  chassis(p,m)
  sidesAndHood(p,m)
  canopy(p,m)
  if(m.def){defenderFront(p,body);defenderRear(p,body,wheel)}
  else{grFront(p,body);grRear(p,body)}
  p.finish(body)
  let pitch=0,roll=0,last=0
  const clamp=T.MathUtils.clamp
  return ({speed=0,steer=0,brake=false,dt=0,compressions=[]}={})=>{
    const accel=dt>.001?(speed-last)/dt:0,tangent=Math.tan(steer)
    last=speed
    const response=1-Math.exp(-dt*(m.def?6.6:7.4))
    pitch+=(clamp(accel*.00275,-.034,.031)-pitch)*response
    roll+=(clamp(speed*speed*tangent*(m.def?.0015:.00125),-.045,.045)-roll)*response
    body.rotation.set(pitch,0,roll)
    wheels.forEach(({stub,hub,z,s},i)=>{
      stub.position.y=m.r+clamp(compressions[i]||0,-.107,.082)
      stub.rotation.y=z<0?-Math.atan(tangent/(1-s*tangent*m.track/(4*m.a))):0
      hub.rotation.x-=speed*dt/m.r
    })
    ctx.mats.tail.emissiveIntensity=brake?4.1:.69
  }
}
export const buildLC300=(root,ctx)=>assemble(root,ctx,lc)
export const buildDefender=(root,ctx)=>assemble(root,ctx,lr)
