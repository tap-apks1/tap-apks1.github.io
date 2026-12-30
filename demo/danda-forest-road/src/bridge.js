// Sunhai Bridge, Zhuoshui River at the Danda confluence. Positions from OSM,
// metric dimensions estimated from the surviving piers in the March 2024 photo
// https://mnya.tw/k3/word/1831.html and https://mnya.tw/yo/word/2220.html
// Both decks are gone. The diagonal portal belongs to the later suspension bridge.
import * as T from 'three'
import {random,clamp} from './land.js'

const stone=0x76746a, concrete=0xc5c0b5, old=0x928e83, rust=0x703e29

function surface(rock){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
    s.uniforms.aggregate={value:rock}
    s.vertexShader='varying vec3 vPier;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vPier=position;')
    s.fragmentShader='varying vec3 vPier;uniform sampler2D aggregate;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 u=vec2(vPier.x+vPier.z*.82,vPier.y+.13*vPier.z);
      vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix);
      u=mix(u,vPier.xz,smoothstep(.47,.89,abs(wn.y)));
      vec3 rock=texture2D(aggregate,u*.46).rgb;
      vec3 streak=texture2D(aggregate,u*vec2(.48,.038)).rgb;
      vec3 chips=texture2D(aggregate,u*1.85).rgb;
      vec3 weather=vec3(.44)+min(rock*1.2,vec3(.36))+min(streak*1.3,vec3(.33))+min(chips*.92,vec3(.27));
      diffuseColor.rgb*=mix(weather,weather*vec3(.69,.72,.61),1.-smoothstep(.06,.2,streak.g));
    `)
  }
  return mat
}

export function bridge(scene,land,maps){
  const {piers,abutments,pylons}=land.data.bridge
  const yaw=([[x,z],[u,w]])=>Math.atan2(z-w,u-x)
  const span=yaw(abutments),diagonal=yaw(pylons)
  const pos=[],rgb=[],obstacles=[]
  let sequence=0
  const rnd=()=>random(116,250,sequence++)
  const local=(x,z,yaw=span)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw)
    return (u,y,w)=>[x+c*u+s*w,y,z-s*u+c*w]
  }
  const swatch=new Map()
  function face(a,b,c,color,shade=1){
    if(!swatch.has(color))swatch.set(color,new T.Color(color))
    const col=swatch.get(color)
    pos.push(...a,...b,...c)
    for(let i=0;i<3;i++)rgb.push(col.r*shade,col.g*shade,col.b*shade)
  }
  // Variable sections with clipped corners. Keep the polygon loops aligned
  // vertically so the water stains continue around the cutwater.
  function masonry(loc,u,w,sections,round=.05,rough=0){
    const loops=sections.map(([y,d,b],j)=>{
      const pts=[]
      const r=Math.min(d/2,b/2,round)
      for(let i=0;i<4;i++){
        const a=Math.PI*i/2,sx=i===0||i===3?1:-1,sz=i<2?1:-1
        const n=round>.15?6:1
        for(let k=0;k<=n;k++){
          const angle=a+Math.PI*k/(n*2)
          const noise=(rnd()-.5)*(j===sections.length-1?rough:rough*.16)
          pts.push(loc(u+sx*(d*.5-r)+Math.cos(angle)*r+noise*.23,
            y+noise,w+sz*(b*.5-r)+Math.sin(angle)*r+noise*.21))
        }
      }
      return pts
    })
    for(let j=1;j<loops.length;j++){
      const bottom=loops[j-1],top=loops[j],color=sections[j][3]
      for(let i=0;i<bottom.length;i++){
        const k=(i+1)%bottom.length,tint=.954+.092*rnd()
        face(bottom[i],top[i],bottom[k],color,tint)
        face(bottom[k],top[i],top[k],color,tint)
        if(j===1)face(loc(u,sections[0][0],w),bottom[i],bottom[k],color,.69)
        if(j===loops.length-1)face(loc(u,sections[j][0],w),top[k],top[i],color,.89)
      }
    }
  }
  function block(loc,u,y,w,d,h,b,col,chamfer=.03,rough=0){
    masonry(loc,u,w,[[y-h/2,d,b],[y+h/2,d,b,col]],chamfer,rough)
  }
  function rod(loc,a,b,r,color){
    const A=new T.Vector3(...loc(...a)),B=new T.Vector3(...loc(...b))
    const axis=B.clone().sub(A).normalize()
    const normal=new T.Vector3(0,1,0)
    if(Math.abs(axis.y)>.95)normal.set(1,0,0)
    const tangent=normal.cross(axis).normalize().multiplyScalar(r)
    let lastA,lastB
    for(let k=0;k<=7;k++){
      const delta=tangent.clone().applyAxisAngle(axis,Math.PI*k/3.5)
      const x=A.clone().add(delta).toArray(),y=B.clone().add(delta).toArray()
      if(k){
        face(lastA,lastB,x,color)
        face(x,lastB,y,color)
      }
      lastA=x;lastB=y
    }
  }
  function cable(loc,pts,r,col){
    for(let j=1;j<pts.length;j++)rod(loc,pts[j-1],pts[j],r,col)
  }
  function collider(loc,u,w,r){
    const [x,,z]=loc(u,0,w)
    obstacles.push({x,z,r})
  }
  const river=land.river(...piers[1])
  const surfaceY=river.level
  const platform=surfaceY+clamp(land.at(0).y-surfaceY,7.4,10.4)
  const low=surfaceY-3.7

  function pier(x,z,i){
    const loc=local(x,z),foot=land.terrain(x,z)
    const deck=Math.max(foot+[2.7,5.25,4.3][i],
      platform-[4.1,1.98,2.76][i])
    const cap=i===1?1.17:i===2?.74:.15
    const shaft=deck-cap
    const band=Math.min(shaft-1.47,Math.max(surfaceY,foot)+.57)
    const d=i===0?1.88:1.76,b=i===1?4.72:4.35
    masonry(loc,0,0,[
      [Math.min(low,foot-2.1),d+1.18,b+1.11],
      [band-.53,d+.68,b+.57,0x686c5e],
      [band-.27,d+.6,b+.54,0x8b8879],
      [band-.23,d+.49,b+.45,0x575b52],
      [band-.11,d+.42,b+.42,0x9d998b],
      [band,d+.37,b+.37,0xa29f92],
      [shaft-.82,d+.12,b+.1,0xbab6ae],
      [shaft-.76,d+.11,b+.09,old],
      [shaft-.26,d,b,concrete],
      [shaft,d-.09,b-.15,0xadaa9e]
    ],i===0?.19:.812,i===0?.4:.18)
    if(i===1){
      // The middle cap is separated from its shaft by a spalled seam.
      block(loc,.018,shaft+.035,-.17,1.37,.32,3.81,0x625f56,.38,.14)
      block(loc,-.095,shaft+.66,.065,2.05,1.07,4.8,concrete,.16,.17)
    }else if(i===2){
      block(loc,0,shaft+.36,0,1.99,.73,4.48,concrete,.12,.097)
    }
    // Delaminated concrete along the lip; projecting bent reinforcement.
    for(let k=0;k<[13,25,11][i];k++){
      const u=(rnd()-.5)*1.25,w=(rnd()-.5)*(b-.53),s=.13+.43*rnd()
      block(loc,u,deck+.002,w,s,.1+.15*rnd(),s*.79,rnd()<.37?old:0xa8a59d,.05,.14)
    }
    if(i===1)for(let j=0;j<12;j++){
      const u=(rnd()-.5)*.96,w=(rnd()-.5)*2.37,h=.33+rnd()*.59
      cable(loc,[[u,deck-.12,w],[u+.04,deck+h*.49,w],[u+.16,deck+h,w+.14],
        [u+.48,deck+h-.12,w+.35],[u+.58,deck+h-.33,w+.38]],.013,rust)
    }
    if(i===1)for(const s of [-1,1]){
      const side=s*.88
      cable(loc,[[side,shaft-.14,-1.36],[side*1.02,shaft-.49,-1.11],
        [side*1.02,shaft-.64,-.82],[side,shaft-1.04,-.4],[side*1.04,shaft-1.28,-.38]],.012,0x48443a)
    }
    for(let j=-2;j<=2;j++)collider(loc,0,j*.89,1.14)
  }
  piers.forEach(([x,z],index)=>pier(x,z,index))

  // A clearance check only affects bank structures. The three OSM bridge
  // piers remain fixed in the channel. Keep the playable ford unobstructed.
  function bank(x,z,r,yaw){
    for(let j=0;j<5;j++){
      const n=land.nearest(x,z,true)
      if(!n||n.d>=n.w+r+1.3)break
      const dist=n.w+r+1.32-n.d,p=land.at(n.s)
      const sign=Math.sign(n.offset)||-1
      x+=p.rx*dist*sign;z+=p.rz*dist*sign
    }
    return {loc:local(x,z,yaw),ground:land.terrain(x,z)}
  }
  // Old west abutment with the sheared deck return and a low retaining wing.
  const west=bank(...abutments[0],4.3,span),westY=Math.max(platform,west.ground+.16)
  masonry(west.loc,0,0,[
    [Math.min(low,west.ground-1),5.7,6.83],
    [westY-1.04,3.7,6.08,0x878472],
    [westY-.68,3.63,6.06,0x757267],
    [westY-.42,3.41,6.02,old],
    [westY,3.49,6.09,concrete]
  ],.11,.10)
  for(let j=-2;j<=2;j++)collider(west.loc,0,j*.98,1.98)
  for(let j=0;j<11;j++){
    const w=-2.4+j*.46
    cable(west.loc,[[1.6,westY-.15,w],[2.16,westY-.23,w],[2.26,westY-.51-rnd()*.71,w+.09]],.019,rust)
  }

  // The southward offset and diagonal angle distinguish the suspension
  // bridge from the older road bridge. No cable or deck crosses the river.
  const east=bank(...pylons[1],6.13,diagonal)
  const top=Math.max(platform-.55,east.ground+.18),loc=east.loc
  masonry(loc,0,0,[
    [Math.min(east.ground-1.7,low),7.34,10.28],
    [top-.86,5.55,9.18,0x787768],[top-.49,5.48,9.06,old],
    [top-.19,5.4,9,0x6b6c5c],[top,5.51,9.1,old]
  ],.09,.06)
  for(let j=-2;j<=2;j++)collider(loc,0,j*1.61,2.96)
  for(let j=0;j<11;j++){
    const w=(rnd()-.5)*8
    block(loc,-2.57,top-.021,w,.59,.27,.47,stone,.045,.085)
  }
  // Remaining tower clad in horizontal split slate. Open lower and upper
  // portals, a central tie, and the two steel saddle bearings on the crown.
  function slate(L,u,y,w,d,h,b){
    block(L,u,y,w,d-.082,h,b-.055,0x544f46,.047,.053)
    const count=Math.ceil(h/.138)
    for(let i=0;i<count;i++){
      const yy=y-h/2+(i+.5)*h/count,split=b*(.35+.33*rnd())
      const col=[0x918c7f,0x86867e,0x73766f,0x7b7568,0x949187][Math.floor(rnd()*5)]
      block(L,u,yy,w-b/2+split/2,d+.065*rnd(),h/count-.008,split-.011,col,.016,.017)
      block(L,u,yy,w+split/2,d+.056*rnd(),h/count-.008,b-split-.012,col,.016,.019)
    }
  }
  block(loc,0,top+.22,0,3.34,.49,5.56,old,.073)
  for(let k=-2;k<=2;k++)rod(loc,[-1.58,top+.23,k*.72],[-1.58,top+1.36,k*.72],.033,rust)
  for(const s of [-1,1]){
    block(loc,0,top+.74,s*1.56,1.51,.74,1.43,0x66655a,.07)
    slate(loc,0,top+4.43,s*1.56,1.01,6.66,1.02)
    block(loc,0,top+8.43,s*1.56,.93,.19,.89,0x554e42,.037)
    block(loc,0,top+8.61,s*1.56,.52,.29,.54,0xaba89b,.116)
    for(const u of [-.34,.34])rod(loc,[u,top+8.4,s*1.56],[u,top+8.65,s*1.56],.034,rust)
    cable(loc,[[-.22,top+8.63,s*1.54],[-.82,top+8.47,s*1.55],
      [-.96,top+7.9,s*1.54],[-.89,top+6.62,s*1.49],[-1.04,top+5.91,s*1.58]],.029,0x382f28)
    rod(loc,[-1.58,top+.88*s*.31+.84,-1.55],[-1.58,top+.88*s*.31+.84,1.55],.032,rust)
  }
  slate(loc,0,top+4.63,0,.96,.82,2.14)
  slate(loc,0,top+8.04,0,1.22,.81,4.59)

  // Continue the retaining walls until they merge into the DEM hillside.
  // Their upper stone courses form the two lost road approaches.
  function terrace(L,direction,count,y,width){
    for(let j=0;j<count;j++){
      const u=direction*(2.35+2.15*j),h=y-.13-.026*j
      const [x,,z]=L(u,h,0)
      if(land.terrain(x,z)>h+.65)break
      masonry(L,u,0,[
        [low,2.21,width+1.59],[h-.51,2.18,width,stone],
        [h-.36,2.21,width+.04,old],[h-.1,2.19,width,0x787767],
        [h,2.19,width+.02,0x87816f]
      ],.037,.055)
      for(let k=-1;k<=1;k++)collider(L,u,k*width*.326,width*.222)
      for(let k=0;k<16;k++){
        const w=(rnd()>.5?1:-1)*(width*.47-rnd()*.46),a=u+rnd()*2-1
        const root=L(a,h-.067,w)
        for(let f=0;f<7;f++){
          const leaf=L(a+rnd()*.7-.35,h+.14+rnd()*.46,w+rnd()*.51-.255)
          face(root,L(a+.071,h-.04,w+.041),leaf,rnd()<.67?0x727539:0x9e9357)
        }
      }
    }
  }
  terrace(west.loc,-1,6,westY,5.88)
  const returnWall=local(abutments[1][0]-1.12,abutments[1][1]-2.2,span)
  terrace(returnWall,1,8,top,7.32)

  // West anchorage remains at road level, outside the passable track.
  const foot=bank(...pylons[0],3.4,diagonal)
  const grade=foot.ground+.26
  block(foot.loc,0,grade-1.05,0,2.7,2.24,5.15,old,.07,.076)
  for(const s of [-1,1]){
    block(foot.loc,0,grade+.59,s*1.56,1.4,1.36,1.31,0x817c70,.075,.082)
    block(foot.loc,0,grade+1.31,s*1.56,1.12,.18,1.02,stone,.11,.134)
    for(const w of [-.28,.28])cable(foot.loc,[[0,grade+1.2,s*1.56+w],[.05,grade+1.62,s*1.56+w],
      [.45,grade+1.7,s*1.56+w],[.65,grade+1.38,s*1.56+w]],.03,rust)
  }
  for(let j=-1;j<=1;j++)collider(foot.loc,0,j*1.58,1.49)

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.computeVertexNormals()
  const ruins=new T.Mesh(geometry,surface(maps.rock))
  ruins.name='孫海橋與丹大吊橋遺址'
  ruins.castShadow=ruins.receiveShadow=true
  scene.add(ruins)
  return obstacles
}
