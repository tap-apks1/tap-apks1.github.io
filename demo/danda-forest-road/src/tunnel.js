import * as T from 'three'
import {noise, smooth, mix} from './land.js'

// All sections follow station and grade, including the returns of both portals.
export function tunnel(scene,land,maps,[start,end]){
  const frames=new Map()
  function point(s,x,h){
    let p=frames.get(s)
    if(!p){
      p=land.at(s)
      const a=land.at(s-.85),b=land.at(s+.85),l=Math.hypot(b.x-a.x,b.z-a.z)
      p.rx=(a.z-b.z)/l
      p.rz=(b.x-a.x)/l
      frames.set(s,p)
    }
    return [p.x+x*p.rx,p.y+h,p.z+x*p.rz]
  }
  const group=new T.Group()
  group.name='山壁隧道'
  scene.add(group)
  function batch(name,props){
    const pos=[],uv=[],color=[],idx=[]
    function grid(m,n,fn){
      const base=pos.length/3
      for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
        const [s,x,h,u,v,c]=fn(i/m,j/n)
        pos.push(...point(s,x,h))
        uv.push(u,v)
        color.push(...c)
        if(i&&j){
          const d=base+j*(m+1)+i,a=d-m-2
          idx.push(a,a+1,d,a,d,d-1)
        }
      }
    }
    function build(){
      const g=new T.BufferGeometry()
      for(const [key,arr,size] of [['position',pos,3],['uv',uv,2],['color',color,3]])
        g.setAttribute(key,new T.Float32BufferAttribute(arr,size))
      g.setIndex(idx)
      g.computeVertexNormals()
      const mesh=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.94,...props}))
      mesh.name=name
      mesh.castShadow=mesh.receiveShadow=true
      group.add(mesh)
    }
    return {grid,build}
  }
  const rock=batch('岩層',{map:maps.rock,normalMap:maps.rock_n,normalScale:new T.Vector2(.65,.65),emissive:0x0b0b0b})
  const concrete=batch('拱圈',{map:maps.rock,normalMap:maps.rock_n,normalScale:new T.Vector2(.09,.09)})
  const paint=batch('警示漆',{})
  const lamp=batch('反光片',{emissive:0xff9b27,emissiveIntensity:1.28})
  const grey=k=>[k,k*.985,k*.94]
  // Piecewise arch parameter by distance around the excavated profile.
  const arc=3*Math.PI, length=arc+6
  function arch(t,dr){
    const d=t*length-3
    if(d<0)return [-3-dr,2.4+d]
    if(d>arc)return [3+dr,2.4+arc-d]
    return [-(3+dr)*Math.cos(d/3),2.4+(3+dr)*Math.sin(d/3)]
  }
  rock.grid(52,Math.ceil((end-start)*3),(t,q)=>{
    const s=mix(start,end,q),depth=Math.min(s-start,end-s),u=t*length
    const sun=1-smooth(0,10,depth)
    const lump=noise(s*.66,u*.75)*.25+noise(s*2.6,u*1.85)*.14
    const [x,h]=arch(t,.04+smooth(.4,2,depth)*lump)
    const flow=noise(s*3.75,h*.24)
    const k=(.47+.57*sun)*(.65+.38*flow+.22*noise(s,u))*(.45+.55*smooth(0,1.2,h))
    return [s,x,h,u*.24,s*.24,[k*.98,k,k*.99]]
  })
  // The outer lid sinks into the two ridges, with a weathered cut at each end.
  function ridge(s,t){
    const [x,h]=arch(t,0)
    const a=(t*length-3)/arc
    const rise=5.7*smooth(2.3,-2.4,x)
    if(a<0||a>1)return [Math.sign(x)*7.5,h*2.2+rise*smooth(-.6,2.4,h)]
    const xx=x*2.5
    const k=noise(s*.53,xx*.65)+.32*noise(s*1.83,xx*1.42)
    return [xx,5.28+rise+Math.sin(a*Math.PI)*(2.6+k*2)]
  }
  rock.grid(52,Math.ceil(end-start),(t,q)=>{
    const s=mix(start,end,q),[x,h]=ridge(s,t)
    return [s,x,h,t*6,s*.2,grey(.77+.46*noise(x,s))]
  })
  for(const [s,dir] of [[start,1],[end,-1]]){
    rock.grid(52,9,(t,v)=>{
      const [x,h]=arch(t,.38),[xx,hh]=ridge(s,t)
      const d=mix(x,xx,v),y=mix(h,hh,v)
      const n=noise(d*1.13,y*1.25)
      const shade=(.57+n*.62)*(.61+.39*smooth(0,.48,v))
      return [s-dir*Math.sin(v*Math.PI)*(.23+.94*n),d,y,d*.2,y*.2,[shade*.7,shade*.83,shade*.92]]
    })
    // Concrete collar, throat and coping. Return behind the rock face.
    const rings=[ [1.72,.41],[1.72,0],[-.47,0],[-.52,.065],[-.52,.52],[-.46,.59],[.35,.59] ]
    for(let j=1;j<rings.length;j++){
      const [a,b]=rings[j-1],[c,d]=rings[j]
      concrete.grid(64,3,(t,v)=>{
        const r=mix(b,d,v),z=mix(a,c,v),[x,h]=arch(t,r)
        const k=(j===2?.89:1.39)*(.63+.37*smooth(-.2,1.35,h))*(.74+.48*noise(x*4,h*.27))
        return [s+dir*z,x,h,t*1.36,(r+z)*.076,grey(k)]
      })
    }
    for(const side of [-1,1]){
      paint.grid(1,1,(u,v)=>[s-dir*.526,side*(3.075+u*.43),.11+v*2.08,u,v,grey(.025)])
      for(let i=0;i<5;i++)
        paint.grid(1,1,(u,v)=>[s-dir*.535,side*(3.075+u*.43),.165+i*.387+v*.173+u*.213,u,v,[.98,.58,.035]])
    }
  }
  for(let s=start+3;s<end-1;s+=5){
    for(const sign of [-1,1]){
      // Stem reaches the recesses of the blasted wall without extending into the lane.
      for(const dir of [-1,1]){
        paint.grid(1,1,(u,v)=>[s+dir*.044,sign*(3.004+u*.48),.77+v*.274,u,v,grey(.044)])
        lamp.grid(1,1,(u,v)=>[s+dir*.048,sign*(3.015+u*.122),.812+v*.18,u,v,[.97,.65,.12]])
        paint.grid(1,1,(u,v)=>[s+(u-.5)*.088,sign*(3.004+v*.48),.907+dir*.137,u,v,grey(.057)])
      }
      paint.grid(1,1,(u,v)=>[s+(u-.5)*.088,sign*3.004,.77+v*.274,u,v,grey(.078)])
    }
  }
  for(const b of [rock,concrete,paint,lamp])b.build()
}
