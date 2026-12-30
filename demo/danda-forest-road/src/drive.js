import {models,isBike} from './specs.js'
import {approach,clamp,smooth,mix} from './land.js'
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Keyboard and touch use booleans. Gamepad triggers and split axes use [0, 1].
const input=value=>clamp(+value||0)
// Barycentric samples on the same two triangles as the 37.5 cm road mesh.
export function contactHeight(land,x,z){
  const h=.375,i=Math.floor(x/h)*h,j=Math.floor(z/h)*h
  const u=(x-i)/h,v=(z-j)/h
  const a=land.terrain(i+h,j),b=land.terrain(i,j+h)
  if(u+v<1)return (1-u-v)*land.terrain(i,j)+a*u+b*v
  return (u+v-1)*land.terrain(i+h,j+h)+a*(1-v)+b*(1-u)
}
export function pose(land,type,x,z,heading){
  const f=Math.sin(heading),g=Math.cos(heading),bike=isBike(type)
  const b=models[type].wb*.5, a=models[type].track*.5
  const wheel=(r,l)=>contactHeight(land,x+r*g+l*f,z+r*f-l*g)
  const fl=wheel(-a,b),fr=bike?fl:wheel(a,b),rl=wheel(-a,-b),rr=bike?rl:wheel(a,-b)
  const y=(fl+fr+rl+rr)*.25
  const pitch=Math.atan2((fl+fr-rr-rl)*.5,2*b)
  const roll=bike?0:Math.atan2((fr+rr-fl-rl)*.5,2*a)
  return {y:y-.009,pitch,roll,heights:bike?[fl,rl]:[fl,fr,rl,rr]}
}

export class Drive{
  constructor(land,woods,hit){
    this.snow=0;this.wet=0;this.land=land;this.woods=woods;this.hit=hit
  }
  reset(type,s=0,reverse=false){
    const p=this.land.at(s)
    Object.assign(this,{type,x:p.x,z:p.z,s,heading:p.heading+(reverse?Math.PI:0),speed:0,side:0,
      mud:0,water:0,bog:0,loose:0,sink:0,spin:0,stuck:false,yaw:0,steer:0,lean:0,slide:0,throttle:0,offroad:0,vertical:0,brake:false,cool:0,wall:''})
    Object.assign(this,pose(this.land,type,this.x,this.z,this.heading))
    this.r=this.land.nearest(this.x,this.z,true)
    this.woods.update(this.x,this.z)
  }
  step(dt,keys){
    const bike=isBike(this.type),nx=window.__nxMod||{},{wb,radius,turn}=models[this.type],top=models[this.type].top*(nx.turbo?1.9:1),accel=models[this.type].accel*(nx.turbo?1.8:1)
    let {speed,heading,x,z}=this
    const v=Math.abs(speed), gas=input(keys.gas), reverse=input(keys.back), stop=input(keys.stop)
    const pedal=speed>.15?reverse:speed<-.15?gas:0
    const brake=stop>0||pedal>0
    const steerInput=input(keys.right)-input(keys.left)
    const rough=smooth(-.13,1.16,this.r.d-this.r.w)
    const f0=Math.sin(heading),g0=Math.cos(heading)
    let mud=0,water=0,bog=0,loose=0
    const track=models[this.type].track
    for(const a of [-.5,.5]){
      const b=wb*a
      for(let i=0;i<(bike?1:2);i++){
        const side=(i-.5)*track
        const patch=this.land.surface(x+f0*b+g0*side,z-g0*b+f0*side)
        if(patch){mud+=patch.mud;water+=patch.water;bog+=patch.bog||0;loose+=patch.loose||0}
      }
    }
    this.mud=mud/(bike?2:4)
    this.water=water/(bike?2:4)
    this.bog=bog/(bike?2:4)
    this.loose=loose/(bike?2:4)
    const grip=models[this.type].grip??(bike?.73:this.type==='lc'?1.10:1)
    const sinkLimit=bike?.193:.284
    // At speed the tyres float across soft soil. Sustained wheelspin at
    // low speed digs down. Backing out compresses the tracks and frees them.
    const dig=this.bog*(1-smooth(.75,6.2,v))*(.43+.57*gas+.12*this.wet)/grip
    const sinkTarget=nx.antiStuck?0:reverse?0:sinkLimit*clamp(dig)
    this.sink=approach(this.sink,sinkTarget,sinkTarget>this.sink?1.38:reverse?3.2:2.25,dt)
    const depth=this.sink/sinkLimit
    this.stuck=!!(!nx.antiStuck&&depth>.63&&this.bog>.66&&v<1.2)
    this.spin=approach(this.spin,gas*this.bog*clamp(.18+depth)*7.9,6,dt)
    const snow=this.land.bore(this.s)?0:this.snow
    const slip=clamp((.21*this.wet+.49*this.mud+.31*this.water+.22*this.loose+.29*snow+.26*depth)*(nx.antiStuck?.3:1))
    const steerLimit=Math.min(bike?.52:.62,Math.atan(wb*turn/(v*v+3))+.024)
    this.steer=approach(this.steer,steerInput*steerLimit,steerInput?(bike?6.8:5.55):8.7,dt)
    this.throttle=approach(this.throttle,brake?0:Math.max(gas,reverse),9,dt)
    const slope=Math.sin(this.pitch),dir=gas-reverse
    const drag=.34*this.loose+this.bog*(.38+.03*v+(reverse?0:depth*5.3))/grip+this.mud*(.36+.072*v)+this.water*v*.22+.64+.041*v+.0068*v*v+rough*(.85+v*.39)
    if(brake){
      // Blend from coasting to full braking so a light squeeze still includes
      // rolling resistance. Use the stronger brake if both are pressed.
      const traction=1-.21*rough-.37*slip-.075*snow
      const coast=drag+8.85*slope*Math.sign(speed)
      const decel=Math.max(pedal?mix(coast,8.1*traction,pedal):0,stop?mix(coast,11.6*traction,stop):0)
      speed=Math.sign(speed)*Math.max(0,v-dt*decel)
    }else{
      const power=(dir>0?accel:3.18)*(1-.36*rough-slip*(this.type==='lc'?.12:bike?.28:.21))
      const loss=.085*this.loose+.12*snow+(reverse?0:this.bog*(.2+.60*depth)/grip)
      const thrust=dir*power*Math.cos(this.pitch)*(1-clamp(loss)) - 8.85*slope
      speed+=dt*thrust
      speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-dt*drag)
      if(!dir&&v<.14)speed=0
    }
    speed=clamp(speed,-5.8,top)
    const slide=clamp((v-4)/10)*Math.min(.91,mix(.08,.74,stop)+rough*.22+slip*.32)
    const rate=speed*Math.tan(this.steer)/wb
    this.yaw=approach(this.yaw,clamp(rate*(1+slide*.41),-1.2,1.2),bike?10.5:7.6,dt)
    heading+=dt*this.yaw*smooth(.06,.67,Math.abs(speed))
    this.side=approach(this.side,-this.yaw*v*(.055+slide*.35)-Math.sin(this.roll)*rough*1.45,(1-slide*.84)*10,dt)
    this.lean=approach(this.lean,clamp(Math.atan2(this.yaw*speed,10.7),-.64,.64),6.84,dt)
    const f=Math.sin(heading),g=Math.cos(heading)
    x+=dt*(speed*f+this.side*g);z+=dt*(-speed*g+this.side*f)
    this.cool-=dt
    const impact=()=>{
      if(this.cool<=0&&v>1.3)this.hit()
      this.cool=.3
      speed=-.16*speed;this.side*=.18
    }
    // Capsule/trunk intersection along the segment between the axles.
    for(const ob of this.woods.colliders){
      const rx=x-ob.x,rz=z-ob.z
      if(Math.abs(rx)>5||Math.abs(rz)>5)continue
      const a=clamp(f*rx-g*rz,-wb*.5,wb*.5),dx=rx-f*a,dz=rz+g*a
      const d=Math.hypot(dx,dz),m=radius+ob.r
      if(d<m&&d>0){
        x+=dx*(m-d+.01)/d
        z+=dz*(m-d+.01)/d
        if((f*dx-g*dz)*speed<0)impact()
      }
    }
    let r=this.land.nearest(x,z,true)
    let wall=''
    const span=this.land.bore(r.s,1)
    if(span&&r.s>=span[0]-.35&&r.s<=span[1]+.35&&this.r.d<3.2){
      const limit=2.99-radius-.5*wb*Math.abs(Math.sin(heading-r.heading))
      if(r.d>limit){
        const excess=(r.d-limit)*Math.sign(r.offset)
        x-=Math.cos(r.heading)*excess
        z-=Math.sin(r.heading)*excess
        if(Math.abs(speed*Math.sin(heading-r.heading))>2.6)impact()
        else{speed*=Math.exp(-dt*1.8);this.side=0}
        r=this.land.nearest(x,z,true)
      }
    }
    const deep=this.land.lake(x,z).d< -1.1
    if(deep||r.s< -6||r.s>this.land.length+7||r.d>49){
      x=this.x;z=this.z
      wall=deep?'已到七彩湖岸，按 R 回到路面':r.s< -6?'已到達起點，按 T 迴轉':r.s>this.land.length+7?'已到達終點，按 T 迴轉':'已到達山區邊界，按 R 回到路面'
      impact();r=this.r
    }
    let h=pose(this.land,this.type,x,z,heading)
    const wasY=this.y
    if((h.y-wasY)>.4+v*dt*.64&&v>1.5){
      x=this.x;z=this.z;r=this.r
      h=pose(this.land,this.type,x,z,heading)
      impact()
    }
    this.vertical+=(h.y-this.y)*dt*(bike?504:321)
    this.vertical*=Math.exp(-(bike?27:22)*dt)
    this.y=clamp(this.y+this.vertical*dt,h.y-.063,h.y+.215)
    this.pitch=approach(this.pitch,h.pitch,15,dt)
    this.roll=approach(this.roll,h.roll,12,dt)
    this.heights=h.heights
    Object.assign(this,{x,z,heading,speed,brake:!!brake,r,s:clamp(r.s,0,this.land.length),offroad:rough,wall})
  }
  show(v,dt,time){
    const {x,y,z,pitch,heading,roll,speed,brake,lean,steer}=this
    v.root.position.set(x,y-this.sink,z)
    v.root.rotation.set(pitch,-heading,roll,'YXZ')
    const bike=isBike(this.type), b=Math.tan(pitch)*models[this.type].wb*.5,a=Math.tan(roll)*models[this.type].track*.5
    const dh=bike?[b,-b]:[b-a,b+a,-b-a,-b+a]
    const compressions=this.heights.map((h,i)=>h-.01-y-dh[i])
    v.update({speed:speed+this.spin,brake,lean,steer,compressions,dt,time})
  }
}
