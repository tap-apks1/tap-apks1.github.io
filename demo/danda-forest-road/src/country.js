import {light, limits} from './quality.js'
import {contactHeight} from './drive.js'
import * as T from 'three'
import {clamp,random,noise,smooth} from './land.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const entry=15
const roadsidePlans=new WeakMap()
function trailSigns(land){
  if(roadsidePlans.has(land))return roadsidePlans.get(land)
  const signs=[{s:entry,side:-1,title:'孫海橋',label:'林道入口',text:'SUNHAI BRIDGE'}]
  const stops=land.data.stops||[]
  function add(s,title,km=false){
    const station=s+16
    const tunnel=land.bore?.(s,10)
    if(tunnel)s=tunnel[0]-15
    const p=land.at(s),w=land.nearest(p.x,p.z).w+(km?.68:1.21)
    const grade=side=>Math.abs(land.terrain(p.x+p.rx*w*side,p.z+p.rz*w*side)-p.y)
    const side=grade(1)<grade(-1)?1:-1
    signs.push({s,side,title,km,label:'丹大林道',text:(station/1000).toFixed(2)+' KM'})
  }
  for(const stop of stops)if(stop.s>320&&stop.s<land.length-35)add(stop.s-16,stop.name)
  add(land.length-16,'七彩湖')
  for(let k=1;k*1000<=land.length;k++){
    let s=k*1000
    if(signs.some(a=>Math.abs(a.s-s)<7))s-=12
    add(s,String(k),true)
  }
  roadsidePlans.set(land,signs)
  return signs
}
const broadleaf=[3,4,6,7],needle=[0,2,5]
// Stay clear of the old west/east abutments and suspension terminal.
const abutments=[[50.5,-50.8],[41.6,-24.4],[128.5,-53.4]]

function stoneGeo(variant){
  const g=new T.IcosahedronGeometry(1,variant===0?0:variant===4||variant===5||variant===7?2:1)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    let k=.66+noise(x*2+variant*5,z*2-y*1.33)*.57
    if(variant>=6){
      // Water-worn cobbles have softer, more even faces than the road cut.
      k=.77+.29*k
      p.setXYZ(i,(x-y*.073)*k,Math.tanh(y*1.42)*k,z*k)
    }else p.setXYZ(i,(x-y*.23)*k,Math.min(.71,y*k),z*k)
    g.attributes.uv.setXY(i,x*.52+z*.38,y*.54-z*.29)
  }
  if(variant<6)g.computeVertexNormals()
  return g
}
export function scenery(scene,land,maps,forest){
  const {nearest,terrain,cover}=land
  const signs=trailSigns(land)
  const reserves=new Map()
  function reserve(a,start,end){
    for(let i=Math.floor(start/32);i<=Math.floor(end/32);i++){
      if(!reserves.has(i))reserves.set(i,[])
      reserves.get(i).push(a)
    }
  }
  for(const a of signs)reserve(a,a.s-15,a.s+5)
  for(const stop of land.data.stops||[])if(stop.s>320)
    reserve({s:stop.s,site:true},stop.s-10,stop.s+10)
  const opening=land.at(1)
  const cells=new Map(),temp=new T.Object3D(),tint=new T.Color()
  const rockMat=new T.MeshStandardMaterial({map:maps.rock,normalMap:maps.rock_n,roughness:.89,envMapIntensity:.3})
  const batches=[12000,4300,2400,2400,600,600,3900,1700].map((n,i)=>{
    const mesh=new T.InstancedMesh(stoneGeo(i),rockMat,n)
    mesh.receiveShadow=true
    mesh.castShadow=i>0&&i!==6
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh);return mesh
  })
  let prevX=1e6,prevZ=1e6,colliders=[]
  const getRandom=(cx,cz)=>{let n=4;return ()=>random(cx,cz,n++)}
  function fill(cx,cz,q){
    const out=[]
    const rnd=getRandom(cx,cz)
    const mx=cx*32+16,mz=cz*32+16
    const riparian=land.river(mx,mz).d<105
    const lake=land.lake?.(mx,mz)
    const shoreline=lake&&(lake.d==null||lake.d<52)
    const elevation=land.sample(mx,mz)
    const upland=smooth(1450,2360,elevation)
    const alpine=smooth(2550,2820,elevation)
    // Interior cells need no tyre gravel, river gravel or shoreline tests.
    const road=nearest(mx,mz)
    const n=(light?[46,168,Math.floor(720+320*alpine),!riparian&&(!road||road.d>29)?78:520]:[49,302,Math.floor(1480+660*alpine),!riparian&&(!road||road.d>29)?135:1240])[q]
    for(let i=0;i<n;i++){
      // One potential bole per jittered patch keeps mature trees from occupying
      // the same position, while letting the smaller plants form dense colonies.
      const u=rnd(),v=rnd()
      const x=(cx+(q===0?(i%7+.08+.84*u)/7:u))*32
      const z=(cz+(q===0?((i/7|0)+.08+.84*v)/7:v))*32
      const seed=rnd()
      const r=nearest(x,z)
      if(r&&r.d<5&&land.bore?.(r.s,6))continue
      const border=r?r.d-r.w:100
      if(q===0&&(border<2.12+seed*1.17||r&&r.s<29&&r.d<5.6))continue
      if(q===1&&border<.39+.5*seed||q===2&&border<.06)continue
      if(q===3&&!riparian&&border>1.5&&i>132)continue
      if(shoreline){
        const l=land.lake(x,z)
        if(l.water>.01||l.d<(q===0?27:3)||l.shore>.08&&q!==3)continue
      }
      const flood=riparian?land.river(x,z):null
      const bed=flood?.bed||0,water=flood?.water||0
      if(q<2&&(bed>.2||water>.01))continue
      if(q===2&&(water>.03||bed>.58||bed>.2&&seed<bed))continue
      const edge=r&&Math.abs(border)<1.3
      const sightline=r&&border<11&&reserves.get(Math.floor(r.s/32))?.some(sign=>sign.site
        ? Math.abs(r.s-sign.s)<10 : border<4.5&&r.offset*sign.side>0&&r.s>sign.s-15&&r.s<sign.s+5)
      if(sightline&&(q<2||q===3&&border>0))continue
      if(q===0){
        if(abutments.some(([a,b])=>(x-a)**2+(z-b)**2<9**2))continue
        const c=clamp(cover(x,z),0,25)
        const grove=noise(x*.048+12,z*.048)
        const alt=land.sample(x,z)+(noise(x*.012,z*.012)-.5)*130
        const meadow=smooth(2530,2810,alt)
        const density=.63+clamp(c/12)*.27+(grove-.5)*.7-bed
        if(rnd()>density*(1-.96*meadow))continue
        const mix=noise(x*.045-3,z*.045)+.31*(rnd()-.5)
        const conifer=alt>1200&&(alt>2470||mix<smooth(1200,2470,alt))
        const type=conifer?needle[Math.floor(rnd()*3)]:alt<1320&&mix<.26?1:broadleaf[Math.floor(rnd()*4)]
        const young=rnd()<.18
        const factor=young?.55:type===1?.68:type>=6?.83:1
        const h=(9.3+Math.min(15,c)*.66)*(rnd()*.61+.74)*factor*(1+.27*upland-.73*meadow)
        out.push({x,y:terrain(x,z,r)-h*.038,z,h,seed,type,snag:type!==1&&border>3&&rnd()<.012})
      }else if(q===1){
        const patch=noise(x*.148,z*.148)
        if(rnd()>(.76+(patch-.53)*1.14-bed*2.1)*(1-.78*alpine))continue
        const y=terrain(x,z,r)
        // Windfalls follow the grade rather than balancing on a single point.
        if(!shoreline&&bed<.06&&border>4.4&&rnd()<.015*(1-alpine)){
          const a=r?r.heading+.8*(rnd()-.5):rnd()*6.283
          const length=1.2+2.75*rnd()
          const dx=Math.sin(a)*length,dz=-Math.cos(a)*length
          const dy=terrain(x+dx,z+dz)-y
          const mid=terrain(x+dx*.5,z+dz*.5)
          if(Math.abs(mid-y-.5*dy)<.13&&Math.abs(dy)<length*.56){
            out.push({x,y:y+.045,z,h:length,dx,dy,dz,seed,fallen:true})
            continue
          }
        }
        const aspect=noise(x*.092-13,z*.092)-.5
        const guild=rnd()+aspect*.72
        const type=alpine>.65?Math.floor(rnd()*3):upland>.25&&patch>.58?3:guild<.17?0:guild<.34?1:guild<.50?2:guild<.73?3:guild<.89?4:guild<.94?5:6
        const span=edge ? .57 : type===3 ? .91 : type===6 ? 1.43 : 1.15
        const h=(.56+.81*patch+.63*rnd())*span*(1-.51*alpine)
        const sx=r?Math.cos(r.heading):1,sz=r?Math.sin(r.heading):0
        const slope=r?clamp(terrain(x+sx,z+sz)-y,-.98,.98):0
        out.push({x,y:y-h*.08,z,h,seed,type,dx:sx*slope,dz:sz*slope})
        if(!shoreline&&alpine<.3&&border>1.65&&bed<.05&&patch>.68&&border<9&&!land.bore?.(r.s,9)){
          const step=(.6+seed*.81)*(seed>.5?1:-1)
          const ax=x-sz*step,az=z+sx*step
          if((!riparian||land.river(ax,az).bed<.19)&&(nearest(ax,az)?.d??100)>4.2)
            out.push({x:ax,y:terrain(ax,az)-.12,z:az,h:1+seed*1.11,seed:1-seed,type:seed>.41?3:4,dx:sx*slope,dz:sz*slope})
        }
      }else if(q===2){
        const patch=noise(x*.23+6,z*.23)
        if(rnd()>.83+(patch-.5)*1.32-.79*bed)continue
        const damp=clamp(.27+.76*noise(x*.071,z*.071+7)-bed*.38-.42*alpine)
        const v=damp+(seed-.5)*.53
        const type=v<.18?0:v<.38?2:v<.56?1:v<.77?3:4
        const y=terrain(x,z,r)
        const h=(.15+.22*rnd()+patch*.34)*(1.14-.44*bed+.25*alpine)*(border<.2 ? .58 : 1)
        const sx=r?Math.cos(r.heading):1,sz=r?Math.sin(r.heading):0
        const slope=r&&border>.5?terrain(x+sx,z+sz)-y:0
        // Steep road cuts expose the rock and litter rather than a carpet of
        // upright grass. Suppress the ground layer before reaching a cliff.
        const grade=Math.abs(slope)
        if(grade>.51+.22*seed)continue
        out.push({x,y:y-h*.045,z,h,seed,type,dx:sx*slope,dz:sz*slope,damp})
        if(!shoreline&&r&&border>.48&&border<1.87&&bed<.18&&!land.bore?.(r.s,9)){
          const ax=x-sz*.53,az=z+sx*.53
          out.push({x:ax,y:terrain(ax,az)-.016,z:az,h:h*.83,seed:1-seed,type,dx:sx*slope,dz:sz*slope,damp})
        }
      }else{
        let size,variant
        const bar=bed>.24
        if(border<-.42){
          const shoulder=r.d>1.35||r.d<.33
          size=.018+rnd()**4*(shoulder?.086:.034)
          variant=0
        }else if(bar){
          // Rounded grey gravel bars, with coarser deposits clustered at bends.
          const cluster=noise(x*.133,z*.133)
          if(rnd()>.57+cluster*.69-.44*water)continue
          const draw=rnd()
          const safe=border>2.6&&!abutments.some(([a,b])=>(x-a)**2+(z-b)**2<10**2)
          if(draw<.052&&safe){
            size=.74+(1.16+1.58*cluster)*rnd()**2
            variant=draw<.021?5:7
          }else if(draw<.24&&border>1.02){
            size=.21+.46*rnd()
            variant=draw<.113?2:6
          }else{
            size=.044+.22*rnd()**2
            variant=size<.14?0:1
          }
          if(border<size+.81&&size>.21)continue
        }else if(border<1.5){
          size=.025+rnd()**4*.28
          variant=size>.17?1:0
        }else{
          if(i>83+48*alpine||r&&r.s<21&&i<7)continue
          const boulder=i<7+6*alpine
          size=boulder?.53+rnd()**2*(1.43+.73*alpine):.11+rnd()*.59
          variant=(boulder?4:2)+Math.floor(rnd()*2)
          if(border<size+1.15)continue
          if(size>.57&&abutments.some(([a,b])=>(x-a)**2+(z-b)**2<10**2))continue
        }
        const y=variant===0&&border<.1 ? contactHeight(land,x,z):terrain(x,z,r)
        out.push({x,z,y,seed,size,variant,bar,wet:water})
      }
    }
    // The camera can orbit the first vehicle in this small roadside clearing.
    // Trim after generation so it never changes the seed sequence elsewhere.
    if(Math.abs(cx*32+16-opening.x)<26&&Math.abs(cz*32+16-opening.z)<26){
      return out.filter(p=>{
        if((p.x-opening.x)**2+(p.z-opening.z)**2>8.55**2)return true
        if(q===3)return p.size<.22
        if(q===0||p.fallen)return false
        p.h=Math.min(p.h,.13+.07*p.seed)
        p.y=terrain(p.x,p.z)-p.h*.085
        return true
      })
    }
    return out
  }
  function update(x,z){
    if((x-prevX)**2+(z-prevZ)**2<17**2)return
    prevX=x;prevZ=z
    const cx=Math.floor(x/32),cz=Math.floor(z/32)
    const arrays=[[],[],[],[]]
    for(let i=cx-11;i<=cx+11;i++)for(let j=cz-11;j<=cz+11;j++){
      const dist=Math.hypot(x-i*32-16,z-j*32-16)
      if(dist>limits.reach[0]+23)continue
      const key=i*65536+j
      let c=cells.get(key)
      if(!c){c={i,j};cells.set(key,c)}
      for(let q=0;q<=3;q++){
        const reach=limits.reach[q]
        if(dist>reach+23)continue
        if(!c[q])c[q]=fill(i,j,q)
        for(const a of c[q]){
          const radius=q===3&&a.variant<2?limits.stone:reach
          if((x-a.x)**2+(z-a.z)**2<radius*radius)arrays[q].push(a)
        }
      }
    }
    for(const [k,c] of cells)if((cx-c.i)**2+(cz-c.j)**2>13*13)cells.delete(k)
    const [trees,shrubs,grasses,stones]=arrays
    forest.update(x,z,trees,shrubs,grasses)
    colliders=[]
    for(const a of trees)if((x-a.x)**2+(z-a.z)**2<65**2)colliders.push({x:a.x,z:a.z,r:.09+.012*a.h})
    for(const b of batches)b.count=0
    for(const a of stones){
      let {x,y,z,size:s,seed:k,variant:v}=a
      const b=batches[v]
      if(b.count>=b.instanceMatrix.count)continue
      const sy=s*(a.bar?.49+k*.43:.38+k*.55)
      temp.position.set(x,y-(a.bar?.24:v>1?.42:.11)*sy,z)
      temp.rotation.set((k-.43)*.63,k*181,k*.52-.19)
      temp.scale.set(s,sy,s*(.42+.55*k))
      temp.updateMatrix()
      b.setMatrixAt(b.count,temp.matrix)
      const f=.28+k*.55
      if(a.bar){
        const c=(.46+.68*k)*(1-.43*a.wet)
        const t=(k*31)%1
        tint.setRGB(c*(.73+.18*t),c*.96,c*(1.28-.31*t))
      }else tint.setRGB(f*.71,f*.94,f*1.22)
      b.setColorAt(b.count,tint)
      b.count++
      if(s>.77)colliders.push({x,z,r:s*.72})
    }
    for(const b of batches){
      b.visible=b.count>0
      if(!b.visible)continue
      b.instanceMatrix.clearUpdateRanges()
      b.instanceColor.clearUpdateRanges()
      b.instanceMatrix.addUpdateRange(0,b.count*16)
      b.instanceColor.addUpdateRange(0,b.count*3)
      b.instanceMatrix.needsUpdate=true
      b.instanceColor.needsUpdate=true
    }
  }
  return {update,get colliders(){return colliders}}
}

export function roadside(scene,land){
  const signs=trailSigns(land)
  const boards=signs.filter(a=>!a.km).length
  const canvas=document.createElement('canvas')
  const kmTop=Math.ceil(boards/4)*256
  canvas.width=2048;canvas.height=kmTop+Math.ceil((signs.length-boards)/16)*160
  const c=canvas.getContext('2d')
  const faces=[]
  let board=0,km=0
  const backs=[],posts=[]
  function rod(x,y,z,by,w,col){
    const matrix=new T.Matrix4().makeScale(w,Math.abs(by-y),w)
    matrix.setPosition(x,(by+y)/2,z)
    posts.push([matrix,col])
  }
  for(const sign of signs){
    const p=land.at(sign.s)
    const off=(land.nearest(p.x,p.z).w+(sign.s===entry?.88:sign.km?.68:1.21))*sign.side
    const x=p.x+p.rx*off,z=p.z+p.rz*off
    const rot=-p.heading-sign.side*.32
    const w=sign.km?.43:sign.s===entry?1.68:2.04,h=sign.km?.54:w*.5
    const edgeY=Math.max(...[-1,1].map(side=>land.terrain(
      x+side*w*.5*Math.cos(rot),z-side*w*.5*Math.sin(rot))))
    const y=sign.km?Math.max(edgeY+.66,p.y+.91):
      Math.max(edgeY+h*.5+.31,land.terrain(x,z)+1.46,p.y+1.15)
    for(const side of sign.km?[0]:[-1,1]){
      const a=x+side*w*.34*Math.cos(rot)-Math.sin(rot)*.094
      const b=z-side*w*.34*Math.sin(rot)-Math.cos(rot)*.094
      rod(a,land.terrain(a,b)-.55,b,y+.15,.11,0x604a38)
    }
    backs.push(new T.BoxGeometry(w,h,.086).rotateY(rot).translate(x,y,z))
    const u=sign.km?(km%16)*128:(board%4)*512
    const v=sign.km?kmTop+Math.floor(km/16)*160:Math.floor(board/4)*256
    c.save();c.translate(u,v)
    if(sign.km){
      km++
      c.fillStyle='#155145';c.fillRect(0,0,128,160)
      c.strokeStyle='#ece7d1';c.lineWidth=4;c.strokeRect(6,6,116,148)
      c.textAlign='center';c.fillStyle='#fff9e4'
      c.font='800 82px Barlow, sans-serif';c.fillText(sign.title,64,92,105)
      c.font='700 36px Barlow, sans-serif';c.fillText('KM',64,136)
    }else{
      board++
      c.scale(.5,.5)
      c.fillStyle='#19483e';c.fillRect(0,0,1024,512)
      c.strokeStyle='#e3e0cf';c.lineWidth=8
      c.beginPath();c.roundRect(19,19,986,474,24);c.stroke()
      c.textAlign='center'
      c.fillStyle='#f8ce79'
      c.font='700 69px Danda, sans-serif';c.fillText(sign.label,512,121)
      c.fillRect(109,93,206,5);c.fillRect(709,93,206,5)
      c.fillStyle='#fffaed'
      c.font='800 180px Danda, sans-serif';c.fillText(sign.title,512,331,916)
      c.font='700 68px Barlow, sans-serif';c.fillText(sign.text,512,438)
      for(const u of [48,976])for(const v of [48,464]){
        c.fillStyle='#afa994';c.beginPath();c.arc(u,v,7,0,Math.PI*2);c.fill()
      }
    }
    c.restore()
    const face=new T.PlaneGeometry(w,h).rotateY(rot).translate(x+Math.sin(rot)*.047,y,z+Math.cos(rot)*.047)
    const uv=face.attributes.uv
    for(let j=0;j<uv.count;j++){
      const a=u+2+uv.getX(j)*(sign.km?124:508),b=v+2+(1-uv.getY(j))*(sign.km?156:252)
      uv.setXY(j,a/canvas.width,1-b/canvas.height)
    }
    faces.push(face)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const mesh=new T.Mesh(mergeGeometries(faces),new T.MeshStandardMaterial({
    map,roughness:.74,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  }))
  mesh.receiveShadow=true
  scene.add(mesh)
  for(const g of faces)g.dispose()
  // Outside of the curve, with the steepest bends getting closely spaced posts.
  for(let s=320;s<land.length-10;s+=9){
    const a=land.at(s-13),b=land.at(s+13)
    const angle=Math.atan2(a.rx*b.rz-a.rz*b.rx,a.rx*b.rx+a.rz*b.rz)
    if(s>975&&Math.abs(angle)<.7)continue
    if(s<975&&Math.floor(s/54)%2===0)continue
    if(land.bore?.(s,8)||signs.some(sign=>Math.abs(sign.s-s)<6))continue
    const p=land.at(s),off=(land.nearest(p.x,p.z).w+.43)*(s<975||angle<0?1:-1)
    const x=p.x+p.rx*off,z=p.z+p.rz*off,base=land.terrain(x,z)
    if(Math.abs(base-p.y)>1.45)continue
    const y=Math.max(base,p.y-.14)
    rod(x,base-.27,z,y+.65,.096,0xc7c5b5)
    rod(x,y+.65,z,y+.88,.097,0x252622)
    rod(x,y+.721,z,y+.814,.102,0xf9ab39)
  }
  const poles=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.71}),posts.length)
  posts.forEach(([m,col],i)=>{poles.setMatrixAt(i,m);poles.setColorAt(i,new T.Color(col))})
  poles.receiveShadow=poles.castShadow=true
  scene.add(poles)
  const obj=new T.Mesh(mergeGeometries(backs),new T.MeshStandardMaterial({color:0x443729,roughness:.8}))
  obj.castShadow=obj.receiveShadow=true
  scene.add(obj)
  for(const g of backs)g.dispose()
}
