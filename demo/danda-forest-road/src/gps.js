// Heading-up moving map. Generate contour lines once from the same height field.
export function navigator(land,canvas){
  const c=canvas.getContext('2d'),tile=document.createElement('canvas')
  tile.width=tile.height=704
  const t=tile.getContext('2d'),last=land.points.length-1
  const routes=land.tunnels.map(([start,end])=>{
    const path=new Path2D(),a=land.at(start),b=land.at(end)
    path.moveTo(a.x,a.z)
    for(let i=start+2;i<end;i+=2){
      const p=land.at(i);path.lineTo(p.x,p.z)
    }
    path.lineTo(b.x,b.z)
    return {path,portals:[a,b]}
  })
  let x0=Infinity,z0=Infinity,path,local
  function refresh(x,z){
    x0=Math.floor((x-352)/10)*10;z0=Math.floor((z-352)/10)*10
    path=new Path2D();local=[]
    let lastDraw=-1
    for(let i=0;i<=last;i++){
      const p=land.points[i]
      if(p.x<x0-10||p.x>x0+714||p.z<z0-10||p.z>z0+714)continue
      if(i===lastDraw+1)path.lineTo(p.x,p.z)
      else path.moveTo(p.x,p.z)
      lastDraw=i;local.push(i)
    }
    t.resetTransform();t.clearRect(0,0,704,704);t.translate(-x0,-z0)
  t.lineWidth=1.05
  for(let x=x0;x<x0+tile.width;x+=10)for(let z=z0;z<z0+tile.height;z+=10){
    const h=[land.sample(x,z),land.sample(x+10,z),land.sample(x+10,z+10),land.sample(x,z+10)]
    for(let k=Math.ceil(Math.min(...h)/8)*8;k<=Math.max(...h);k+=8){
      let n=0
      t.beginPath()
      for(let i=0;i<4;i++){
        const a=h[i],b=h[(i+1)%4]
        if((a>=k)===(b>=k))continue
        const f=(k-a)/(b-a),dx=[f,1,1-f,0][i]*10,dz=[0,f,1,1-f][i]*10
        if(n++%2===0)t.moveTo(x+dx,z+dz)
        else t.lineTo(x+dx,z+dz)
      }
      t.strokeStyle=k%40?'#cce6ba35':'#cce6ba69'
      t.stroke()
    }
  }
  t.lineCap='round';t.lineJoin='round'
  for(const [line,width] of [[land.data.river,19],[land.data.tributary,12]]){
    if(!line?.length)continue
    t.beginPath()
    line.forEach(([x,z],i)=>i?t.lineTo(x,z):t.moveTo(x,z))
    t.strokeStyle='#75ddd680';t.lineWidth=width+4;t.stroke()
    t.strokeStyle='#2799a7';t.lineWidth=width;t.stroke()
    t.strokeStyle='#85e8ec';t.lineWidth=3;t.stroke()
  }

    if(land.data.lake){
      t.beginPath()
      for(const [x,z] of land.data.lake)t.lineTo(x,z)
      t.closePath();t.fillStyle='#248996';t.fill()
      t.strokeStyle='#91dfe0';t.lineWidth=3;t.stroke()
    }
  }
  return d=>{
    if(Math.max(Math.abs(d.x-x0-352),Math.abs(d.z-z0-352))>155)refresh(d.x,d.z)
    c.resetTransform();c.clearRect(0,0,420,420)
    c.translate(210,210)
    c.save()
    c.rotate(-d.heading)
    c.scale(1.21,1.21)
    c.translate(-d.x,-d.z)
    c.drawImage(tile,x0,z0)
    c.lineCap='round';c.lineJoin='round'
    c.strokeStyle='#0b1514';c.lineWidth=13;c.stroke(path)
    c.strokeStyle='#eeeada';c.lineWidth=8;c.stroke(path)
    c.strokeStyle='#ff792d';c.lineWidth=9
    c.beginPath()
    const station=Math.min(land.length,Math.max(0,d.s))
    let prev=-2
    for(const i of local){
      if(i*2>station)break
      const p=land.points[i]
      if(i===prev+1)c.lineTo(p.x,p.z)
      else c.moveTo(p.x,p.z)
      prev=i
    }
    const here=land.at(station)
    c.lineTo(here.x,here.z)
    c.stroke()
    for(const {portals,path:tunnel} of routes){
      c.save()
      c.strokeStyle='#172321';c.lineWidth=15;c.stroke(tunnel)
      c.lineCap='butt';c.setLineDash([9,6])
      c.strokeStyle='#f8dc8f';c.lineWidth=7;c.stroke(tunnel)
      c.restore()
      for(const p of portals){
        c.beginPath();c.arc(p.x,p.z,8,0,Math.PI*2)
        c.fillStyle='#172321';c.fill()
        c.lineWidth=3;c.strokeStyle='#f8dc8f';c.stroke()
      }
    }
    for(const i of [0,last]){
      const p=land.points[i]
      c.beginPath();c.arc(p.x,p.z,9,0,Math.PI*2);c.fillStyle='#f97322';c.fill()
    }
    c.restore()
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#fffbeb';c.font='800 28px Cond'
    c.fillText('N',-Math.sin(d.heading)*180,-Math.cos(d.heading)*180)
    c.beginPath();c.moveTo(0,-28);c.lineTo(19,20);c.lineTo(0,13);c.lineTo(-19,20);c.closePath()
    c.strokeStyle='#171713';c.lineWidth=12;c.stroke()
    c.strokeStyle='#fff';c.lineWidth=5;c.stroke();c.fillStyle='#ff681a';c.fill()
  }
}
