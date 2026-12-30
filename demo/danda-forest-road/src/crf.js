// Honda CRF300L, Extreme Red. Original metric geometry and paint masks.
// Reference proportions: https://www.honda.co.uk/motorcycles/range/adventure/crf300l/specifications.html
import * as T from 'three'
import {Part,node,steel,alloy,black,dark,trim,white,amber,tyre,spring,riderLegs,helmet,up,v,H,PI,TAU,sides} from './vehicles.js'

const red=0xf31326, cherry=0xc30720, flash=0xff3741, blue=0x1239a8, navy=0x102040
const ice=0xf8f8f5, gold=0xdca053, half=.7275, frontR=.347, rearR=.325
const rake=27.5*Math.PI/180

// Thin painted film. +Z faces the rider, y rotation +/- PI/2 faces the flanks.
function label(parent,text,position,width,height,yaw,color='#fff',angle=0,tilt=0,style='italic 900'){
  if(typeof document==='undefined')return
  const panel=document.createElement('canvas');panel.width=512;panel.height=160
  const pen=panel.getContext('2d')
  pen.fillStyle=color;pen.textBaseline='middle';pen.textAlign='center'
  pen.font=style+' 134px Arial, sans-serif'
  pen.translate(256,89)
  pen.scale(460/pen.measureText(text).width,1.23)
  pen.fillText(text,0,0)
  const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshStandardMaterial({
    map,transparent:true,alphaTest:.22,roughness:.4,polygonOffset:true,polygonOffsetFactor:-1
  }))
  mesh.rotation.set(tilt,yaw,angle,'XYZ');mesh.position.set(...position);parent.add(mesh)
}

// Curved seat, tank and mudguards. Each station is [z, top, half width, depth, shoulder drop].
function shell(p,color,rows,finish='paint'){
  const verts=[],index=[]
  for(const [z,y,w,d,s] of rows){
    const end=verts.length
    for(const [x,h] of [[-1,-s],[-.74,-s*.27],[0,0],[.74,-s*.27],[1,-s],[.95,-d],[0,-d*.9],[-.95,-d]]){
      verts.push([w*x,y+h,z])
    }
    if(end)for(let k=0;k<8;k++){
      const i=end+k,j=end+(k+1)%8
      index.push(i-8,i,j,j,j-8,i-8)
    }
  }
  const last=verts.length-8
  for(let k=1;k<7;k++)index.push(0,k,k+1,last,last+k+1,last+k)
  p.patch(color,verts,index,finish)
}

function wheel(parent,ctx,front){
  const R=front?frontR:rearR, w=front?.084:.122, rim=front?.267:.229
  const wheel=node(parent,0,R,front?-half:half),p=new Part(ctx,1)
  tyre(p,R,w,rim,true)
  const rimW=front?.025:.038
  p.add(new T.LatheGeometry([
    [rim-.019,-rimW],[rim+.003,-rimW],[rim+.003,rimW],[rim-.019,rimW],[rim-.019,-rimW]
  ].map(([a,b])=>new T.Vector2(a,b)),60),0x29282b,null,[0,0,-H],null,'metal')
  p.rod(steel,[-.068,0,0],[.068,0,0],.035,'metal',24)
  for(const s of sides){
    p.ring(black,[s*rimW,0,0],rim-.004,.006,undefined,'metal',48)
    p.ring(0x43464a,[s*rimW,0,0],rim-.016,.004,undefined,'metal',48)
    p.rod(0x505254,[s*.024,0,0],[s*.037,0,0],.047,'metal',24)
    for(let j=0;j<18;j++){
      const a=TAU*j/18+(s<0?0:PI/18), b=a+(j%2?.6:-.6)
      const end=[s*rimW*.39,(rim-.018)*Math.cos(a),(rim-.018)*Math.sin(a)]
      const start=[s*.032,.041*Math.cos(b),.041*Math.sin(b)]
      p.rod(0xe2e0d7,start,end,.00185,'metal',5)
      p.rod(steel,v(end).lerp(v(start),.052).toArray(),end,.0037,'metal',6)
    }
    p.rod(trim,[s*.036,0,0],[s*.077,0,0],.022,'metal')
  }
  // Floating, scalloped 256/220 mm discs, six carriers and two rows of drillings.
  const radius=front?.128:.11, cx=front?-.064:.074
  const contour=new T.Shape()
  for(let i=0;i<144;i++){
    const a=i*TAU/144, r=radius-.003*(1+Math.cos(12*a))
    contour[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))
  }
  contour.closePath()
  const hole=new T.Path()
  hole.absarc(0,0,radius-.029,0,TAU,true)
  contour.holes.push(hole)
  const disc=new T.ExtrudeGeometry(contour,{depth:.004,bevelEnabled:false,curveSegments:25})
  p.add(disc,0xe0dfd6,[cx-.002,0,0],[0,H,0],null,'metal')
  const station=(x,r,a)=>[x,r*Math.cos(a),r*Math.sin(a)]
  for(let k=0;k<36;k++){
    const a=TAU*k/36
    for(const r of [radius-.011,radius-.022])
      p.rod(dark,station(cx-.0025,r,a),station(cx+.0025,r,a),.0031,'matte',6)
    if(k%6===0){
      p.beam(steel,station(cx,.029,a-.28),station(cx,radius-.026,a),.006,.022,'metal')
      p.rod(alloy,station(cx-.005,.085,a),station(cx+.005,.085,a),.006,'metal',6)
    }
  }
  if(!front){
    p.ring(steel,[-.085,0,0],.098,.008,undefined,'metal')
    for(let i=0;i<40;i++){
      const a=i*TAU/40
      p.box(steel,station(-.085,.105,a),[.012,.01,.007],0,[a,0,0],'metal')
      if(i%5===0)p.beam(0x9ba0a1,[-.085,0,0],station(-.085,.096,a),.012,.019,'metal')
    }
  }
  p.finish(wheel)
  return wheel
}

function powertrain(p,frame,ctx){
  const silver=0xb9b9b4
  // DOHC single with a forward-canted cylinder, crankcase, covers and fasteners.
  p.box(0x838585,[0,.449,.014],[.265,.247,.318],.053,[.11,0,0],'metal')
  p.box(0x777779,[0,.591,-.102],[.194,.216,.182],.018,[-.39,0,0],'metal')
  for(let k=0;k<4;k++){
    p.box(0x9b9c9c,[0,.562+k*.027,-.095-k*.012],[.211,.014,.185],.004,[-.39,0,0],'metal')
  }
  p.box(0xaaa9aa,[0,.67,-.136],[.229,.112,.193],.024,[-.39,0,0],'metal')
  p.box(0x404040,[0,.734,-.162],[.23,.048,.204],.017,[-.39,0,0],'metal')
  p.rod(dark,[0,.702,-.04],[0,.754,.119],.042)
  p.rod(steel,[0,.709,-.018],[0,.737,.08],.046,'metal')
  for(const s of sides){
    const centerZ=s>0?.053:-.023
    p.rod(silver,[s*.102,.469,centerZ],[s*.153,.469,centerZ],.102,'metal',28)
    p.rod(0x858382,[s*.153,.469,centerZ],[s*.166,.469,centerZ],.081,'metal',28,.078)
    p.rod(0x9d9d9a,[s*.166,.469,centerZ],[s*.17,.469,centerZ],.068,'metal',28)
    p.ring(silver,[s*.169,.469,centerZ],.069,.003,undefined,'metal')
    label(frame,'HONDA',[s*.172,.471,centerZ],.105,.024,H*s,'#555754',0,0,'900')
    for(let k=0;k<8;k++){
      const a=TAU*k/8,y=.469+Math.sin(a)*.094,z=centerZ+Math.cos(a)*.094
      p.rod(alloy,[s*.147,y,z],[s*.16,y,z],.0068,'metal',6)
    }
    p.rod(0x808182,[s*.11,.38,-.048],[s*.151,.38,-.048],.037,'metal',18)
    p.rod(silver,[s*.15,.38,-.048],[s*.158,.38,-.048],.026,'metal',14)
    p.pipe(0xcccccc,[[s*.035,.962,-.337],[s*.09,.662,-.243],[s*.1,.392,-.147],
      [s*.098,.311,-.05],[s*.1,.31,.107],[s*.105,.378,.185]],.014,'metal',19)
    p.pipe(black,[[s*.127,.498,-.119],[s*.128,.582,-.165],[s*.112,.668,-.211],[s*.125,.751,-.248]],.012,'matte',9)
    p.pipe(0xd8d9d4,[[s*.05,.997,-.339],[s*.1,.823,-.116],[s*.109,.675,.083],
      [s*.108,.582,.172],[s*.112,.462,.215],[s*.11,.402,.207]],.026,'metal',16)
    p.beam(0xbcbcb8,[s*.107,.451,.209],[s*.112,.833,.638],.034,.041,'metal',.008)
    p.beam(0xcacac8,[s*.109,.517,.199],[s*.112,.768,.097],.04,.049,'metal',.006)
    p.rod(steel,[s*.089,.434,.205],[s*.15,.434,.205],.043,'metal',12)
    p.rod(black,[s*.144,.434,.205],[s*.158,.434,.205],.019)
    p.rod(0xb4af9d,[s*.159,.434,.205],[s*.166,.434,.205],.011,'metal',6)
    p.rod(dark,[s*.115,.345,.074],[s*.266,.345,.074],.012)
    p.box(steel,[s*.213,.337,.075],[.142,.019,.067],.005,null,'metal')
    for(let i=0;i<6;i++)p.box(alloy,[s*(.153+i*.022),.349,.074],[.01,.008,.062],0,null,'metal')
    p.rod(steel,[s*.127,.528,.307],[s*.167,.609,.404],.011,'metal')
    p.box(0xc4c4bf,[s*.164,.611,.402],[.066,.039,.047],.009,null,'metal')
  }
  // Curved bronze header, catalytic converter, slotted heat shield and long dark silencer.
  p.pipe(0x8f725a,[[.054,.625,-.214],[.074,.543,-.245],[.137,.472,-.217],
    [.156,.531,-.144],[.173,.601,.056],[.141,.572,.27],[.146,.641,.472]],.023,'metal',30)
  p.pipe(0xc7c8c3,[[.155,.561,-.166],[.178,.589,-.095],[.176,.606,.042],[.163,.592,.108]],.027,'metal',11)
  for(const z of [.038,-.024])p.box(black,[.203,.601+z*.12,z],[.005,.009,.051],.002,[.21,0,0])
  p.rod(0x36373b,[.135,.6,.345],[.144,.68,.507],.038,'metal',22,.061)
  p.rod(0x292a2b,[.144,.678,.502],[.147,.846,.861],.061,'metal',24,.072)
  p.rod(0xb5b2ac,[.147,.845,.859],[.147,.867,.911],.073,'metal',24,.059)
  p.rod(dark,[.147,.868,.909],[.147,.879,.926],.048,'metal',22,.037)
  p.rod(black,[.147,.879,.926],[.147,.88,.928],.03,'matte',22)
  p.side(0x49494a,.184,.207,[[.413,.657],[.623,.732],[.796,.829],[.823,.915],[.675,.859],[.516,.754]],'metal')
  for(const z of [.546,.762])p.rod(alloy,[.205,.717+(z-.546)*.635,z],[.212,.717+(z-.546)*.635,z],.007,'metal',6)
  // Pro-Link rear suspension. Axle, chain and hydraulic caliper follow the swingarm.
  p.rod(steel,[0,.432,.243],[0,.813,.3],.03,'metal',14)
  spring(p,[0,.486,.251],[0,.792,.299],.043,8,.007,red)
  const pivot=node(frame,0,.43,.207),arm=node(pivot,0,-.43,-.207),a=new Part(ctx)
  for(const s of sides){
    a.side(0xc7c9c8,s*.083,s*.126,[[.192,.46],[.713,.353],[.759,.333],[.753,.299],[.712,.288],[.203,.372]],'metal')
    a.beam(0x969896,[s*.127,.409,.26],[s*.127,.325,.73],.004,.016,'metal')
    a.rod(alloy,[s*.088,rearR,half],[s*.135,rearR,half],.024,'metal',14)
    a.rod(steel,[s*.135,rearR,half],[s*.148,rearR,half],.015,'metal',6)
  }
  for(const sign of sides){
    const chainA=[-.087,.443+sign*.043,.115],chainB=[-.087,.325+sign*.109,half]
    a.beam(0x493f31,chainA,chainB,.013,.01,'metal')
    for(let i=0;i<34;i++)
      a.box(0xbda77f,v(chainA).lerp(v(chainB),i/34).toArray(),[.018,.01,.009],0,null,'metal')
  }
  a.side(dark,-.119,-.076,[[.213,.509],[.674,.462],[.755,.424],[.444,.473],[.222,.481]])
  a.box(0x535250,[.092,.415,.674],[.049,.062,.087],.015,[.266,0,0],'metal')
  a.pipe(black,[[.093,.414,.666],[.101,.426,.563],[.135,.433,.318],[.137,.461,.234]],.005,'matte',10)
  a.finish(arm)
  return {pivot,rear:wheel(arm,ctx,false)}
}

function bodywork(p,frame){
  p.loft(trim,[[.686,0,-.118,.102,.139],[.847,0,-.166,.149,.156],[.968,0,-.16,.144,.138],
    [1.029,0,-.143,.11,.115],[1.045,0,-.139,.073,.069]],'matte',.69)
  p.rod(black,[0,1.038,-.152],[0,1.061,-.152],.044,'metal',16)
  p.rod(steel,[0,1.061,-.152],[0,1.063,-.152],.027,'metal',16)
  p.box(dark,[0,.752,.273],[.241,.251,.274],.037)
  shell(p,red,[[-.003,.989,.07,.085,.02],[.052,.911,.098,.095,.02],[.152,.881,.111,.1,.014],
    [.272,.891,.118,.079,.016],[.458,.907,.127,.081,.013],[.622,.927,.116,.068,.012],
    [.673,.931,.104,.044,.014]],'matte')
  shell(p,red,[[.454,.871,.131,.056,.011],[.638,.903,.127,.072,.024],[.747,.933,.115,.062,.02],
    [.946,.953,.088,.051,.009],[1.016,.951,.063,.023,.01]])
  p.side(black,-.065,.065,[[.712,.911],[.937,.927],[.971,.824],[1.068,.815],[1.172,.61],
    [1.153,.61],[1.024,.787],[.893,.803],[.713,.811]])
  p.box(0x35191b,[0,.906,.988],[.199,.063,.07],.016,[.21,0,0])
  p.box(0xe11a17,[0,.905,1.017],[.174,.046,.032],.011,[.21,0,0],'tail')
  for(let i=-3;i<=3;i++)p.box(0xff7270,[i*.021,.902,1.034],[.012,.021,.006],.002,null,'tail')
  p.box(black,[0,.73,1.109],[.217,.131,.022],.009,[-.47,0,0])
  p.box(0xf4cc4b,[0,.737,1.123],[.203,.108,.01],.004,[-.47,0,0],'paint')
  label(frame,'CRF-300',[0,.734,1.131],.198,.062,0,'#101821',0,-.47,'900')
  p.box(0xa71816,[0,.656,1.159],[.122,.018,.01],.003,[-.47,0,0],'tail')
  p.box(black,[0,.817,1.087],[.105,.026,.077],.007)
  label(frame,'HONDA',[0,.816,1.126],.089,.016,0,'#fefef9',0,0,'900')
  for(const s of sides){
    const panel=(color,x,points,thickness=.004,finish='paint')=>p.side(color,x*s,(x+thickness)*s,points,finish)
    // The upper shroud sweeps over the rad opening to the point below the fuel cap.
    panel(black,.113,[[-.389,.883],[-.214,.614],[-.171,.639],[-.128,.776],[.196,.748],[.267,.556],[.355,.576],[.462,.852],[-.201,.947]],.035)
    panel(red,.145,[[-.432,.893],[-.392,.947],[-.214,.984],[-.122,1.016],[-.062,1.007],[.027,.956],[.247,.688],[.054,.818],[-.062,.884],[-.19,.899]],.024)
    panel(flash,.169,[[-.428,.901],[-.195,.959],[-.092,.995],[-.018,.98],[-.214,.937]])
    panel(red,.168,[[-.428,.898],[-.339,.93],[-.239,.838],[-.193,.621],[-.27,.658],[-.33,.792]],.012)
    panel(ice,.18,[[-.413,.898],[-.344,.925],[-.165,.938],[-.302,.914],[-.246,.796]])
    panel(blue,.184,[[-.413,.895],[-.362,.912],[-.305,.907],[-.245,.723],[-.278,.746],[-.354,.851]])
    label(frame,'CRF',[s*.19,.856,-.341],.144,.068,s*H,'#ffffff',s*.76)
    label(frame,'300L',[s*.19,.786,-.298],.076,.022,s*H,'#ffffff',0)
    // Radiator fins, frame recess and trim under the rider's knees.
    p.box(black,[s*.129,.763,-.295],[.107,.247,.07],.014,[-.372,0,0])
    for(let j=0;j<6;j++)p.box(0x48484a,[s*.146,.682+.032*j,-.305-.013*j],[.074,.005,.033],0,[-.387,0,0],'metal')
    p.rod(steel,[s*.175,.673,-.227],[s*.184,.673,-.227],.008,'metal',6)
    panel(black,.11,[[.177,.754],[.25,.698],[.397,.69],[.681,.88],[.347,.879]],.019)
    panel(red,.13,[[.163,.786],[.246,.675],[.425,.685],[.678,.862],[.871,.931],[.559,.875]],.012)
    panel(ice,.142,[[.195,.775],[.251,.691],[.404,.698],[.666,.863],[.765,.9],[.488,.835]])
    panel(blue,.146,[[.187,.777],[.212,.746],[.543,.842],[.773,.91],[.464,.849]])
    panel(cherry,.15,[[.393,.816],[.521,.805],[.728,.901],[.547,.846]])
    panel(red,.13,[[.391,.89],[.641,.924],[.628,.88],[.424,.842]],.01,'matte')
    label(frame,'HONDA',[s*.142,.886,.527],.184,.035,s*H,'#ffffff',-s*.151,0,'900')
    for(const [z,y] of [[.226,.757],[.625,.855],[.287,.652]])p.rod(steel,[s*.122,y,z],[s*.154,y,z],.008,'metal',6)
    p.rod(black,[s*.081,.902,.899],[s*.188,.895,.9],.012)
    p.box(0x36383b,[s*.191,.894,.903],[.079,.033,.03],.009)
    p.box(amber,[s*.194,.894,.917],[.057,.02,.01],.005,null,'lens')
    p.rod(black,[s*.055,.739,1.065],[s*.097,.739,1.065],.028)
    p.rod(amber,[s*.097,.739,1.065],[s*.101,.739,1.065],.024,'lens',16)
  }
}

// Small local X/Y profiles tilted back into the wind. Extrusion extends in +Z.
function face(p,color,origin,profile,depth,rotation=0,finish='paint',bevel=.001){
  const shape=new T.Shape(profile.map(([x,y])=>new T.Vector2(x,y)))
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:!!bevel,bevelSegments:2,bevelSize:bevel,bevelThickness:bevel})
  p.add(geo,color,origin,[rotation,0,0],null,finish)
}
function nose(p,parent){
  // Twin-level LED aperture. Local panel coordinates are measured from y=1.078.
  const tilt=.408
  const badge=(col,delta,outline,finish='paint',thickness=.005)=>
    face(p,col,[0,1.078,-.566-delta],outline,thickness,tilt,finish)
  const shield=[[-.088,.129],[.088,.129],[.124,.092],[.112,.008],[.066,-.054],[.083,-.043],[.048,-.098],
    [.023,-.106],[-.023,-.106],[-.048,-.098],[-.083,-.043],[-.066,-.054],[-.112,.008],[-.124,.092]]
  badge(red,0,shield,'paint',.058)
  badge(ice,.005,[[-.085,.126],[.086,.126],[.121,.092],[.109,.011],[.038,-.027],[-.038,-.027],[-.109,.011],[-.121,.092]])
  badge(blue,.009,[[-.101,.106],[-.082,.123],[.078,.123],[.089,.112],[.005,.095]])
  badge(red,.011,[[-.101,.106],[-.082,.123],[-.046,.123],[-.018,.096]])
  const lamp=[[0,.044],[-.042,.051],[-.056,.029],[-.038,-.025],[-.042,-.035],[-.033,-.061],
    [0,-.076],[.033,-.061],[.042,-.035],[.038,-.025],[.056,.029],[.042,.051]]
  const inset=k=>lamp.map(([x,y])=>[x*k,y*k])
  badge(cherry,.009,lamp)
  badge(black,.013,inset(.965),'matte')
  badge(0xbfcad1,.017,inset(.886),'glass')
  for(const s of sides){
    badge(0xe9f5ff,.021,[[s*.002,.039],[s*.036,.044],[s*.048,.028],[s*.031,-.021],[s*.002,-.009]],'head')
    for(let i=1;i<=3;i++){
      const a=s*i*.01
      badge(0xa7c3cd,.024,[[a,.036],[a+.001,.036],[a+.001,-.012],[a,-.012]],'glass',.001)
    }
    badge(0x58616a,.02,[[0,-.015],[s*.036,-.029],[s*.028,-.054],[0,-.066]],'glass')
    badge(0xe6ecf1,.026,[[0,-.018],[s*.032,-.03],[s*.03,-.034],[0,-.022]],'head')
  }
  p.rod(black,[0,.998,-.599],[0,.998,-.615],.006,'metal',6)
  label(parent,'HONDA',[0,1.136,-.552],.09,.017,PI,'#de1024',0,tilt,'900')
  shell(p,red,[[-.96,.777,.038,.014,.006],[-.904,.808,.068,.026,.012],[-.812,.866,.088,.043,.027],
    [-.704,.916,.084,.054,.032],[-.55,.951,.074,.058,.02],[-.47,.932,.07,.058,.028],
    [-.404,.87,.062,.038,.021],[-.32,.697,.058,.029,.022],[-.27,.579,.042,.02,.011]])
  shell(p,flash,[[-.873,.832,.017,.019,.009],[-.788,.896,.049,.029,.019],[-.674,.94,.056,.042,.016],
    [-.551,.967,.042,.029,.019],[-.49,.946,.034,.023,.014]])
  // Drainage channels and side ridges moulded into the fender.
  for(const s of sides)p.pipe(cherry,[[s*.063,.809,-.898],[s*.086,.85,-.806],[s*.083,.899,-.691],[s*.068,.914,-.532]],.004,'paint',9)
}

function steering(front,ctx){
  const p=new Part(ctx), lower=node(front),low=new Part(ctx)
  const x0=.088, forkZ=y=>-half+(y-frontR)*Math.tan(rake)
  nose(p,front)
  p.box(0x383738,[0,1.077,-.359],[.227,.041,.076],.012,[rake,0,0],'metal')
  p.box(trim,[0,.89,-.439],[.204,.044,.078],.012,[rake,0,0],'metal')
  for(const s of sides){
    const x=x0*s
    const tube=(part,c,y1,y2,r,finish='metal')=>part.rod(c,[x,y1,forkZ(y1)],[x,y2,forkZ(y2)],r,finish,20)
    tube(low,alloy,.349,.711,.0215)
    tube(low,0x363639,.313,.396,.033)
    tube(p,gold,.595,1.105,.027)
    tube(p,0xf3c878,.604,.624,.028)
    tube(p,0x33312c,.591,.6,.029)
    tube(p,0x735632,.625,.629,.0278)
    for(const y of [.889,1.072]){
      tube(p,steel,y-.02,y+.02,.033)
      for(const k of [-1,1])p.rod(alloy,[s*.112,y+.009*k,forkZ(y)],[s*.126,y+.009*k,forkZ(y)],.005,'metal',6)
    }
    low.rod(0x58595b,[0,frontR,-half],[s*.12,frontR,-half],.021,'metal',16)
    low.rod(0xccccce,[s*.119,frontR,-half],[s*.126,frontR,-half],.013,'metal',6)
    low.loft(red,[[.355,x,-.747,.03,.025],[.384,x,-.751,.036,.046],[.491,x,-.697,.036,.047],
      [.615,x,-.64,.036,.045],[.663,x,-.615,.03,.025],[.682,x,-.605,.016,.011]],'paint',.65)
    low.rod(steel,[x,.375,-.786],[x,.375,-.798],.007,'metal',8)
    low.beam(flash,[s*.119,.395,-.754],[s*.122,.623,-.646],.004,.02,'paint')
    p.rod(black,[x,1.078,-.457],[s*.204,1.077,-.483],.011)
    p.box(trim,[s*.203,1.077,-.482],[.069,.027,.036],.012)
    p.box(0xb4ab96,[s*.205,1.077,-.499],[.061,.021,.009],.004,null,'glass')
    p.box(amber,[s*.203,1.077,-.504],[.024,.012,.006],.002,null,'lens')
    // Levers, hand protection, mirrors and wiring.
    p.pipe(dark,[[0,1.116,-.345],[s*.114,1.116,-.345],[s*.199,1.143,-.329],[s*.398,1.149,-.287]],.012,'metal',12)
    p.rod(black,[s*.262,1.146,-.317],[s*.407,1.149,-.284],.02)
    p.box(black,[s*.239,1.143,-.327],[.049,.063,.055],.01)
    p.box(s>0?red:trim,[s*.239,1.155,-.296],[.026,.019,.011],.004)
    p.pipe(alloy,[[s*.221,1.153,-.341],[s*.279,1.14,-.371],[s*.38,1.128,-.351]],.006,'metal',8)
    p.oval(steel,[s*.384,1.126,-.351],[.008,.009,.012])
    p.pipe(black,[[s*.219,1.15,-.331],[s*.236,1.246,-.346],[s*.303,1.301,-.369]],.006,'matte',8)
    p.rod(trim,[s*.279,1.282,-.358],[s*.322,1.312,-.371],.012)
    const mirror=(c,d,k,finish='matte')=>{
      const m=[[-.069,-.029],[-.034,.027],[.039,.04],[.075,.022],[.055,-.027],[-.034,-.042]]
      face(p,c,[s*.333,1.321,-.381+d],m.map(([x,y])=>[s*x*k,y*k]),.008,0,finish,.006)
    }
    mirror(black,0,1);mirror(0x6f8797,.012,.84,'window')
    const guard=(c,outline,z,d)=>face(p,c,[s*.3,1.145,z],outline.map(([x,y])=>[x*s,y]),d,0,'paint',.004)
    guard(red,[[-.096,.002],[.011,.047],[.077,.034],[.102,.014],[.102,-.006],[.067,-.036],[-.011,-.053],[-.079,-.026]],-.412,.022)
    guard(flash,[[-.084,.002],[.011,.047],[.077,.034],[.1,.014],[-.049,-.005]],-.419,.003)
    for(const x of [-.015,.033,.071])p.box(0x732129,[s*(.3+x),1.126+x*.15,-.418],
      [.033,.004,.006],.001,[0,0,s*.15])
    p.rod(cherry,[s*.219,1.14,-.336],[s*.219,1.136,-.401],.017)
    p.pipe(black,[[s*.217,1.137,-.332],[s*.161,1.142,-.379],[s*.087,1.062,-.402],[s*.074,.973,-.431]],.005,'matte',10)
    p.rod(steel,[s*.05,1.078,-.347],[s*.05,1.139,-.347],.018,'metal')
    for(const z of [-.366,-.337])p.rod(black,[s*.052,1.123,z],[s*.052,1.142,z],.007,'metal',6)
  }
  p.pipe(black,[[-.136,1.085,-.466],[-.102,1.238,-.486],[.029,1.251,-.482],[.13,1.227,-.457],[.228,1.15,-.353]],.005,'matte',15)
  low.box(0x46484b,[-.075,.375,-.624],[.063,.095,.059],.018,[-.31,0,0],'metal')
  low.pipe(black,[[-.091,.407,-.634],[-.125,.57,-.613],[-.116,.766,-.495],[-.107,.848,-.471]],.006,'matte',14)
  p.pipe(black,[[-.113,.77,-.497],[-.126,.889,-.493],[-.11,1.017,-.48],[-.078,1.104,-.458]],.005,'matte',10)
  p.box(black,[0,1.166,-.489],[.207,.128,.051],.013,[-.603,0,0])
  for(const s of sides){
    p.box(0x373b3d,[s*.093,1.18,-.459],[.014,.067,.012],.004,[-.603,0,0])
    for(let i=0;i<3;i++)p.box([0x4e8149,0x245ba3,0xaa762f][i],
      [s*.093,1.203-i*.016,-.469+i*.011],[.009,.008,.009],.003,[-.603,0,0],'glass')
  }
  p.box(trim,[0,1.186,-.465],[.174,.09,.019],.009,[-.603,0,0],'glass')
  p.finish(front);low.finish(lower)
  return {lower,tire:wheel(lower,ctx,true)}
}

function dash(front){
  if(typeof document==='undefined')return ()=>{}
  const c=document.createElement('canvas');c.width=720;c.height=300
  const pen=c.getContext('2d'), map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  const plane=new T.Mesh(new T.PlaneGeometry(.164,.07),new T.MeshBasicMaterial({map,toneMapped:false}))
  plane.rotation.x=-.603;plane.position.set(0,1.194,-.454);front.add(plane)
  let last=-1
  return speed=>{
    const km=Math.round(Math.abs(speed)*3.6)
    if(last===km)return
    last=km
    const gear=km<2?'N':Math.min(6,1+Math.floor(km/16))
    pen.fillStyle='#141c20';pen.fillRect(0,0,c.width,c.height)
    pen.fillStyle='#bed4c9';pen.fillRect(18,10,685,276)
    pen.textBaseline='middle';pen.fillStyle='#263331'
    pen.font='900 34px Arial';pen.fillText('CRF',37,56)
    pen.fillRect(161,112,3,146);pen.fillRect(36,104,645,3)
    pen.font='bold 33px Cond, sans-serif';pen.fillText('GEAR',53,143)
    pen.font='bold 109px Cond, sans-serif';pen.fillText(gear,57,221)
    pen.font='bold 176px Cond, sans-serif';pen.textAlign='right';pen.fillText(km,448,202)
    pen.font='bold 38px Cond, sans-serif';pen.fillText('km/h',532,237);pen.textAlign='left'
    pen.font='bold 31px Cond, sans-serif';pen.fillText('10:30',571,149);pen.fillText('E',570,249);pen.fillText('F',659,249)
    for(let i=0;i<6;i++)pen.fillRect(570+i*16,185,12,37)
    for(let i=0;i<25;i++){
      pen.fillStyle=i<3+km*.32?'#293537':'#99aba9'
      pen.fillRect(145+i*21,45,16,47)
    }
    map.needsUpdate=true
  }
}

// The rider uses the team's red, white and deep blue kit, an integrated
// back protector and a peak helmet with tinted goggles.
function rider(frame,front,root,ctx){
  class Kit extends Part {
    add(geometry,color,...args){
      const palette={0xf3460e:red,0xcf441f:blue,0x292c2d:navy,0xbdbcb3:ice,0x43474a:blue,
        0xeeeae0:ice,0x635648:0x1a4a81,0x9e6d38:0x499ec2,0x171718:navy,0x1e2327:blue}
      super.add(geometry,palette[color]??color,...args)
    }
  }
  const legs=new Kit(ctx,0),lower=node(frame,0,.026,0)
  lower.scale.y=.93
  riderLegs(legs)
  for(const s of sides){
    legs.beam(white,[s*.293,.829,-.08],[s*.234,.965,.099],.014,.057,'matte',.006)
    legs.box(red,[s*.21,.404,.151],[.118,.053,.011],.005)
    legs.box(ice,[s*.21,.442,.134],[.106,.017,.015],.005)
    // Overlapping knee armour and boot buckles.
    legs.oval(0x252731,[s*.233,.775,-.263],[.081,.091,.046],[-.18,-s*.22,0])
    legs.oval(0x414858,[s*.235,.775,-.279],[.07,.072,.04],[-.18,-s*.22,0])
    for(let i=0;i<3;i++){
      legs.beam(i===0?red:black,[s*.218,.803-i*.02,-.319],[s*.26,.815-i*.02,-.311],.009,.008)
      legs.box(white,[s*.278,.482+i*.064,.025-i*.034],[.018,.017,.13],.005,[-.369,0,0])
    }
    legs.rod(steel,[s*.285,.773,-.259],[s*.316,.773,-.259],.008,'metal',6)
  }
  legs.finish(lower)
  const waist=node(frame,0,1.02,.108),torso=node(waist,0,-1.02,-.108)
  root.userData.upper=waist
  const p=new Part(ctx,0)
  p.loft(navy,[[.99,0,.124,.146,.13],[1.049,0,.098,.175,.156],[1.092,0,.09,.168,.151],
    [1.195,0,.052,.17,.151],[1.306,0,-.016,.201,.162],[1.401,0,-.062,.207,.139],
    [1.445,0,-.08,.152,.125],[1.461,0,-.103,.087,.114]],'matte',.85)
  p.loft(red,[[1.147,0,.065,.178,.163],[1.247,0,.023,.195,.16],[1.308,0,-.014,.207,.165],
    [1.383,0,-.052,.219,.154],[1.428,0,-.079,.193,.135],[1.453,0,-.083,.13,.112]],'matte',.8)
  p.loft(ice,[[1.346,0,-.037,.218,.164],[1.38,0,-.052,.222,.16],[1.401,0,-.065,.217,.154]],'matte',.8)
  p.loft(cherry,[[1.105,0,.203,.112,.035],[1.145,0,.189,.136,.045],
    [1.247,0,.14,.15,.046],[1.343,0,.089,.161,.053],[1.365,0,.082,.14,.045]],'matte',.48)
  label(torso,'HONDA',[0,1.32,.159],.227,.041,0,'#fff',0,-.46,'900')
  label(torso,'30',[0,1.223,.201],.19,.148,0,'#fff',0,-.46)
  label(torso,'HONDA',[0,1.377,-.217],.228,.038,PI,'#c30e1b',0,-.37,'900')
  label(torso,'30',[0,1.268,-.16],.14,.105,PI,'#fff',0,-.547)
  p.box(black,[0,1.053,.263],[.241,.089,.072],.026,[-.21,0,0])
  p.box(0x273140,[0,1.053,.287],[.217,.057,.051],.012,[-.21,0,0])
  for(const s of sides){
    p.loft(ice,[[1.156,s*.34,-.061,.044,.052],[1.201,s*.332,-.061,.074,.078],
      [1.296,s*.291,-.074,.074,.091],[1.372,s*.226,-.076,.09,.106],[1.409,s*.213,-.077,.059,.073]])
    p.loft(blue,[[1.177,s*.342,-.06,.062,.071],[1.203,s*.34,-.061,.077,.081],
      [1.255,s*.313,-.068,.082,.091],[1.29,s*.297,-.075,.078,.097]])
    p.oval(navy,[s*.338,1.184,-.052],[.076,.071,.084],[.227,0,.25*s])
    p.oval(red,[s*.213,1.384,-.077],[.104,.077,.109],[.095,0,.471*s])
    p.oval(ice,[s*.253,1.397,-.081],[.077,.059,.105],[.07,0,.584*s])
    p.oval(0x252936,[s*.29,1.407,-.079],[.045,.039,.086],[.07,0,.584*s])
    for(let k=0;k<3;k++)p.box(k===2?red:0x7b8491,[s*.33,1.405,-.113+.034*k],[.008,.021,.016],.003,[.19,0,s*.718])
    p.pipe(black,[[s*.114,1.445,-.18],[s*.154,1.36,-.164],[s*.15,1.242,-.074],[s*.115,1.099,.008]],.012,'matte',12)
    p.pipe(ice,[[s*.179,1.283,-.088],[s*.179,1.238,-.031],[s*.157,1.17,.083]],.009,'matte',7)
    p.beam(blue,[s*.128,1.324,.149],[s*.101,1.122,.243],.014,.011,'matte',.003)
    p.beam(white,[s*.133,1.322,.145],[s*.11,1.216,.198],.007,.01,'matte',.003)
    p.box(0x454a4f,[s*.133,1.129,.216],[.045,.029,.021],.007,[-.42,0,0])
    p.beam(blue,[s*.276,1.372,.015],[s*.213,1.426,.009],.028,.032,'matte',.009)
    p.pipe(navy,[[s*.18,1.132,.095],[s*.19,1.22,.063],[s*.201,1.296,.053],[s*.2,1.333,.026]],.018,'matte',8)
    p.box(0x1c2637,[s*.094,1.053,.314],[.019,.053,.018],.004)
  }
  p.finish(torso)
  const neck=node(torso,0,1.473,-.12),shell=node(neck,0,-1.52,.153),head=new Kit(ctx,0)
  helmet(head)
  head.oval(ice,[0,1.8,-.227],[.068,.061,.124],[.1,0,0],'paint')
  head.oval(blue,[0,1.818,-.228],[.045,.053,.132],[.102,0,0],'paint')
  head.box(ice,[0,1.657,-.032],[.123,.032,.008],.003)
  label(shell,'HONDA',[0,1.657,-.027],.115,.024,0,'#de1627',0,0,'900')
  for(const s of sides){
    label(shell,'CRF',[s*.156,1.655,-.207],.095,.034,s*H,'#fff',s*.095)
    head.pipe(red,[[s*.125,1.668,-.36],[s*.111,1.709,-.396],[s*.053,1.722,-.418],
      [0,1.721,-.419]],.007,'paint',9)
    head.pipe(ice,[[s*.12,1.624,-.38],[s*.079,1.624,-.417],[s*.033,1.625,-.438],
      [0,1.639,-.441]],.006,'paint',8)
    head.pipe(blue,[[s*.019,1.698,-.044],[s*.089,1.722,-.08],[s*.14,1.731,-.148],
      [s*.143,1.731,-.248],[s*.139,1.729,-.319]],.012,'paint',13)
    head.beam(red,[s*.082,1.571,-.09],[s*.117,1.587,-.201],.026,.029,'paint',.007)
    head.box(navy,[s*.065,1.582,-.437],[.018,.038,.019],.006)
  }
  head.finish(shell)
  const gloves=new Part(ctx,0)
  const arms=sides.map(s=>{
    const sleeve=new Part(ctx,0),arm=node(frame)
    sleeve.loft(navy,[[0,0,0,.062,.06],[.25,0,0,.071,.063],[.59,0,0,.063,.06],
      [.86,0,0,.049,.047],[1,0,0,.037,.04]],'matte',.83,14)
    sleeve.loft(red,[[.27,0,0,.074,.066],[.5,0,0,.07,.064],[.71,0,0,.059,.059]])
    sleeve.loft(ice,[[.49,0,0,.072,.067],[.57,0,0,.068,.064]])
    sleeve.loft(black,[[.825,0,0,.054,.056],[.946,0,0,.051,.051]])
    sleeve.finish(arm)
    const x=s*.333
    gloves.oval(navy,[x,1.149,-.303],[.067,.046,.059],[0,-s*.22,0])
    gloves.oval(red,[x,1.176,-.308],[.056,.024,.042])
    gloves.oval(black,[x-.043*s,1.133,-.283],[.021,.025,.042])
    for(let i=0;i<4;i++){
      const dx=s*(i-1.5)*.024
      gloves.oval(0x25272c,[x+dx,1.16,-.35+dx*s*.22],[.012,.027,.022])
      gloves.box(ice,[x+dx,1.191,-.322+dx*s*.2],[.018,.013,.022],.005)
    }
    return {arm,elbow:v([s*.338,1.184,-.052]),grip:v([x,1.143,-.275])}
  })
  gloves.finish(front)
  return {waist,neck,arms}
}

export function buildCrf(root,ctx){
  const frame=node(root), p=new Part(ctx)
  ctx.mats.head.emissive.setHex(0xcdeaff)
  ctx.mats.head.emissiveIntensity=.82
  const {pivot,rear}=powertrain(p,frame,ctx)
  bodywork(p,frame)
  p.finish(frame)
  const joint=node(frame,0,1.025,-.373)
  const front=node(joint,0,-1.025,.373)
  const {lower,tire}=steering(front,ctx)
  const display=dash(front)
  const {waist,neck,arms}=rider(frame,front,root,ctx)
  const axis=v([0,Math.cos(rake),Math.sin(rake)])
  const elbowAt=new T.Vector3(),wrist=new T.Vector3()
  function update({speed=0,steer=0,lean=0,dt=0,time=0,brake=false,compressions=[]}={}){
    display(speed)
    frame.rotation.z=-lean
    joint.quaternion.setFromAxisAngle(axis,-steer)
    const damper=T.MathUtils.clamp(compressions[0]||0,-.04,.058)
    lower.position.set(0,damper,damper*Math.tan(rake))
    tire.rotation.x-=speed*dt/frontR
    pivot.rotation.x=-T.MathUtils.clamp(compressions[1]||0,-.043,.064)/(half-.207)
    rear.rotation.x-=speed*dt/rearR
    ctx.mats.tail.emissiveIntensity=brake?3.5:.41
    waist.rotation.x=-.035-Math.min(.069,Math.abs(speed)*.0038)-(brake?.022:0)-Math.sin(time*2.3)*.004
    waist.rotation.z=-lean*.173
    neck.rotation.set(-.026-waist.rotation.x*.31,-steer*.41-lean*.28,lean*.47,'YXZ')
    for(const {arm,elbow,grip} of arms){
      elbowAt.copy(elbow).sub(waist.position).applyQuaternion(waist.quaternion).add(waist.position)
      wrist.copy(grip).sub(joint.position).applyQuaternion(joint.quaternion).add(joint.position).sub(elbowAt)
      arm.position.copy(elbowAt)
      arm.scale.y=wrist.length()
      arm.quaternion.setFromUnitVectors(up,wrist.normalize())
    }
  }
  update()
  return update
}
