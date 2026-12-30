import {models,isBike} from './specs.js'
import * as T from 'three'
import {approach,clamp,noise,smooth} from './land.js'
import {wrap} from './drive.js'
export class Follow {
  constructor(world){
    this.w=world
    this.mode=0
    this.reset()
  }
  reset(){
    this.first=true;this.orbit=0;this.pitch=0;this.zoom=1
  }
  update(dt,d,dragging){
    const {x,y,z,type,speed,heading}=d,{camera:c,land}=this.w,bike=isBike(type)
    if(!dragging){
      this.orbit=approach(this.orbit,0,4.6,dt)
      this.pitch=approach(this.pitch,0,4.6,dt)
    }
    if(this.first){
      this.camAngle=heading;this.y=y;this.grade=d.pitch
      c.clearViewOffset()
    }
    this.camAngle+=wrap(heading-this.camAngle)*(1-Math.exp(-dt*6.3))
    this.y=approach(this.y,y,11,dt)
    this.grade=approach(this.grade,d.pitch,6.8,dt)
    const v=clamp(Math.abs(speed)/21)
    const high=this.mode===2
    if(this.mode===1){
      const pitch=this.grade-.15+this.pitch,forward=bike?.035:models[type].hood??(type==='lc'?.94:.825)
      const a=heading+clamp(this.orbit,-1.38,1.38)
      const lateral=bike?1.42*Math.sin(d.lean):-.23
      c.position.set(x+Math.sin(heading)*forward+Math.cos(heading)*lateral,
        y+models[type].eye*(bike?Math.cos(d.lean):1)+forward*d.pitch,
        z-Math.cos(heading)*forward+Math.sin(heading)*lateral)
      c.rotation.set(pitch,-a,bike?-d.lean*.34:d.roll*.52,'YXZ')
      c.fov=72+4*v
    }else{
      const a=this.camAngle+this.orbit, f=Math.sin(a),g=Math.cos(a)
      const len=(high?9.6:bike?4.05:type==='ranger'?7.35:type==='truck'?5.75:6.95)*this.zoom+v*.55
      const elev=high?7.4:bike?2.18:type!=='truck'?2.45+.38*v:2.88
      const cx=x-f*len,cz=z+g*len
      const floor=land.terrain(cx,cz)+.74
      const rise=clamp(elev*this.zoom-Math.sin(this.grade)*len*Math.cos(this.orbit)-this.pitch*len,.55,18)
      let cy=Math.max(floor,this.y+rise)
      // Raise the boom when a cut in the hillside crosses the sightline.
      for(const k of [.86,.68,.5,.3]){
        const min=land.terrain(x-f*len*k,z+g*len*k)+.52
        cy=Math.max(cy,this.y+1+(min-this.y-1)/k)
      }
      this.camHeight=this.first?cy:Math.max(floor,approach(this.camHeight,cy,cy>this.camHeight?19:9,dt))
      c.position.set(cx,this.camHeight,cz)
      // Retract the boom into the clear envelope under the curved vault.
      // High camera, free look and reverse must also fit the two portals.
      const span=land.bore(d.s,30)
      if(span && d.s>span[0]-30 && d.s<span[1]+30){
        const behind=land.nearest(cx,cz,true)
        const inset=smooth(span[0]-10,span[0]-1,behind.s)*(1-smooth(span[1]+1,span[1]+10,behind.s))
        if(inset>0){
          const off=clamp(behind.offset,-1.64,1.64)
          const correction=(behind.offset-off)*inset
          c.position.x-=correction*Math.cos(behind.heading)
          c.position.z-=correction*Math.sin(behind.heading)
          const roof=behind.y+2.26+Math.sqrt(2.59**2-off**2)
          this.camHeight-=inset*Math.max(0,this.camHeight-roof)
          c.position.y=this.camHeight
        }
      }
      const lead=high?3.8:bike?2.45:type!=='truck'?4.05:2.95
      const aim=this.camAngle+this.orbit+clamp(d.yaw*.31,-.23,.23)
      c.lookAt(x+Math.sin(aim)*lead,this.y+(bike?.93:type!=='truck'&&!high?1.245:.97)+this.grade*lead*Math.cos(this.orbit),z-Math.cos(aim)*lead)
      c.fov=(high?54:bike?58:type!=='truck'?50:56)+v*6
    }
    c.position.y-=(d.sink||0)*.85
    if(c.aspect<1.04)c.fov=Math.min(86,c.fov+18*(1.04-c.aspect))
    c.updateProjectionMatrix();this.first=false
  }
}

// Trail dust, emitted at the rear wheels, with a small gust across the trail.
export function dust(scene){
  const count=80,positions=new Float32Array(count*3),size=new Float32Array(count),alpha=new Float32Array(count)
  const geo=new T.BufferGeometry()
  for(const [name,a,n] of [['position',positions,3],['size',size,1],['alpha',alpha,1]])geo.setAttribute(name,new T.BufferAttribute(a,n))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`attribute float size;attribute float alpha;varying float vAlpha;
    void main(){vAlpha=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(800.*size/max(1.,-mv.z),1.,320.);}`,
    fragmentShader:`varying float vAlpha;
    void main(){float a=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(.69,.59,.46,vAlpha*a*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
}`
  })
  const cloud=new T.Points(geo,material)
  cloud.frustumCulled=false
  scene.add(cloud)
  let i=0,interval=0
  const life=new Float32Array(count)
  return function update(d,dt){
    if(!d){life.fill(0);cloud.visible=false;return}
    cloud.visible=true
    const f=Math.sin(d.heading),g=Math.cos(d.heading),bike=isBike(d.type)
    interval+=Math.max(0,Math.abs(d.speed)-1.4)*Math.max(0,1-(d.wet||0)*1.65-(d.mud||0)*2)*dt*(bike?2:3.1)
    while(interval>=1){
      interval--
      const r=(i%2?.5:-.5)*models[d.type].track, b=models[d.type].wb*.55
      positions[3*i]=d.x-f*b+g*r
      positions[3*i+1]=d.y+.08-d.pitch*b
      positions[3*i+2]=d.z+g*b+f*r
      life[i]=1
      i=(i+1)%count
    }
    for(let j=0;j<count;j++){
      if(life[j]<=0){alpha[j]=0;continue}
      life[j]=Math.max(0,life[j]-dt*1.35)
      size[j]=.18+1.47*(1-life[j])
      alpha[j]=life[j]**1.45*(d.brake?.18:.086)
      positions[j*3+1]+=dt*(.48+noise(j,.74))
      positions[j*3]+=dt*(.62-noise(j,.23))
    }
    for(const a of Object.values(geo.attributes))a.needsUpdate=true
  }
}
