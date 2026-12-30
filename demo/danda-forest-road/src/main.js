import {light} from './quality.js'
import {gameSize,screenButton} from './display.js'
import {controller,mergeControls} from './gamepad.js'
import {padMenu} from './pad-menu.js'
import {driveControls} from './controls.js'
import {trip} from './journey.js'
import {forecasts} from './weather.js'
import {models} from './specs.js'
import {stage} from './stage.js'
import {clamp} from './land.js'
import {Drive,wrap} from './drive.js'
import {Follow,dust} from './motion.js'
import {Sound} from './audio.js'
import {navigator as createMap} from './gps.js'

const $=id=>document.getElementById(id), canvas=$('viewport')
const loader=n=>{
  document.querySelector('#loading .track div').style.width=n+'%'
  $('message').textContent=n>=81?'準備車輛與光影':n>=52?'建立林道與樹林':'載入地形與材質'
}
function fail(e){
  console.error(e.stack||e)
  $('message').textContent=e.message||'無法載入遊戲，請重新整理。'
  $('retry').hidden=false
  $('loading').classList.remove('done')
}
$('retry').onclick=()=>location.reload()
const next=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const args=new URLSearchParams(location.search)
async function main(){
  loader(13)
  await document.fonts.load('900 48px Danda','丹大林道').catch(()=>{})
  const W=await stage(canvas,loader)
  const {length,originHeight,at,data}=W.land
  const km=(length/1000).toFixed(2)
  const startHeight=Math.round(originHeight+at(0).y)
  const [lat,lon]=data.origin
  $('elevation').textContent=startHeight.toLocaleString('en-US')+' m'
  $('coord').textContent=lat.toFixed(5)+'° N　'+lon.toFixed(5)+'° E'
  for(const item of document.querySelectorAll('[data-length]'))item.textContent=km+' km'
  const sound=new Sound(),d=new Drive(W.land,W.woods,()=>sound.hit());window.__nxDrive=d
  const camera=new Follow(W),plume=dust(W.scene),map=createMap(W.land,$('gps'))
  const modal=$('modal'),keys={gas:false,back:false,stop:false,left:false,right:false}
  const bindings={KeyW:'gas',KeyS:'back',KeyA:'left',KeyD:'right',ArrowUp:'gas',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',Space:'stop'}
  const choices=Object.keys(models)
  let type='lc300',driving=false,vol=true,drag=null,angle=0,time=0,dirty=true,last=0,hudTime=-1
  let activeVehicle,showHelp=false,toastTime=0,wallTime=-2,finish=false,returning=false
  let lastMilestone=0
  function toast(s,ms=2100){
    clearTimeout(toastTime)
    $('toast').textContent=s
    $('toast').classList.toggle('show',!!s)
    toastTime=setTimeout(()=>$('toast').classList.remove('show'),ms)
  }
  const touch={...keys}
  const clearPads=driveControls(touch,()=>driving&&!modal.open)
  function release(){
    clearPads()
    for(const k in touch)touch[k]=false
    for(const k in keys)keys[k]=false
    drag=null
    document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))
  }
  const padUI=padMenu()
  let looking=false
  const pad=controller((status,g)=>{
    const message=padUI.connection(status,g)
    if(status==='lost'){
      release()
      if(driving&&!modal.open)dialog()
      if(modal.open)$('mtitle').textContent='手把已斷線'
    }
    if(!modal.open)toast(status==='connected'&&!driving?'手把已連線　方向鍵選車，按 × 出發':message)
  })
  $('padInfo').onclick=()=>{
    dialog(true)
    $('padHelp').open=true
  }
  $('vibration').onclick=()=>{
    const muted=$('vibration').getAttribute('aria-pressed')==='true'
    pad.mute(muted)
    $('vibration').setAttribute('aria-pressed',!muted)
    $('vibration').textContent=muted?'路面震動已關閉':'路面震動已開啟'
  }
  function select(t){
    type=t
    const group=Math.floor(choices.indexOf(t)/4)
    for(const [i,id] of choices.entries()){
      $(id).hidden=Math.floor(i/4)!==group
      $(id).setAttribute('aria-pressed',id===t)
    }
    $('latest').setAttribute('aria-pressed',group===0)
    $('classic').setAttribute('aria-pressed',group===1)
    angle=0
    dirty=true
  }
  let weather,menuFrame=-1000
  const followWeather=forecasts(w=>{weather=w;dirty=true;d.wet=w.wet;d.snow=w.snow||0},lat,lon,startHeight,args.get('sky'))
  let departure=0,reverseStart=false
  const journey=trip(W.land,(s,reverse=false)=>{
    modal.close()
    last=performance.now()
    if(driving){
      spawn(s,reverse)
      toast(journey.title(s)+'　'+Math.round(originHeight+at(s).y).toLocaleString('en-US')+' m')
    }else setOrigin(s,reverse)
  })
  function locationWeather(s){
    const site=journey.nearest(s,journey.stops)
    followWeather(site,Math.round(originHeight+at(site.s).y))
  }
  function setOrigin(s,back=false){
    departure=clamp(s,0,length);reverseStart=back
    const p=at(departure),site=journey.nearest(s,journey.stops)
    $('from').textContent=journey.title(departure)+(back?'　回程':'')
    $('elevation').textContent=Math.round(originHeight+p.y).toLocaleString('en-US')+' m'
    const lat0=site.lat+(at(site.s).z-p.z)/110760,lon0=site.lon+(p.x-at(site.s).x)/101952
    $('coord').textContent=lat0.toFixed(4)+'° N　'+lon0.toFixed(4)+'° E'
    angle=0;dirty=true
    locationWeather(s)
  }
  setOrigin(Math.min(length,Math.max(0,Number(args.get('km'))*1000||0)))
  function explore(){dialog(false,false,true)}
  $('trailhead').onclick=$('routePicker').onclick=explore
  function dialog(guide=false,sky=false,route=false,screenHelp=false){
    release();showHelp=guide
    modal.classList.toggle('explorer',route)
    $('screenHelp').hidden=!screenHelp
    $('journey').hidden=!route
    if(route)journey.show(driving?d.s:departure,driving)
    $('mtitle').textContent=screenHelp?'全螢幕遊玩':route?(driving?'前往沿途地標':'選擇出發位置'):sky?'林道天氣':guide?'操作說明':'暫停駕駛'
    $('skies').hidden=!sky
    $('guide').hidden=!guide||sky
    $('pausemenu').hidden=guide||sky||route||screenHelp
    if(!modal.open)modal.showModal()
    padUI.enter()
    sound.update({active:false})
    toast('')
  }
  function dismiss(){
    if(showHelp&&driving)dialog(false)
    else {modal.close();dirty=true;last=performance.now()}
  }
  modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
  $('close').onclick=dismiss
  $('helpButton').onclick=$('instructions').onclick=()=>dialog(true)
  $('weather').onclick=$('conditions').onclick=()=>dialog(false,true)
  $('pause').onclick=()=>dialog(false)
  $('resume').onclick=dismiss
  $('sound').onclick=()=>{
    vol=!vol
    sound.enable(vol)
    $('sound').setAttribute('aria-pressed',vol)
    toast(vol?'音效已開啟':'已靜音',1150)
  }
  const {size,settle}=gameSize((width,height,rotated)=>{
    if(rotated)release()
    W.resize(width,height)
    dirty=true
    if(modal.open){
      if(driving)camera.update(0,d,drag)
      else W.menuView(type,angle,width,height,departure)
      W.draw()
    }
  })
  screenButton(apple=>{
    $('iphoneApp').hidden=!apple
    $('otherApp').hidden=apple
    dialog(false,false,false,true)
  },settle,toast)
  $('screenDone').onclick=dismiss
  function spawn(s=0,reverse=false){
    release();plume(null);camera.reset();dirty=true
    d.reset(type,s,reverse)
    locationWeather(s)
    returning=reverse
    lastMilestone=Math.floor(s/500)
    finish=reverse
    wallTime=-2;hudTime=-1
  }
  function recover(turn=false){
    const backward=Math.abs(wrap(d.heading-d.r.heading))>Math.PI/2
    const patch=!turn&&d.bog>.25&&W.land.patches.find(p=>p.kind==='bog'&&Math.abs(p.s-d.s)<p.half+4)
    spawn(patch?patch.s+(backward?1:-1)*(patch.half+9):d.s,turn?!backward:backward)
    toast(turn?'已迴轉':'已回到路面',1250)
  }
  function view(){
    camera.mode=(camera.mode+1)%3
    camera.reset()
    toast(['追車視角','車前視角','高位視角'][camera.mode],1200)
  }
  $('turn').onclick=()=>{dismiss();recover(true)}
  $('restart').onclick=()=>{dismiss();spawn();toast('已回到起點')}
  $('cam').onclick=view
  $('reset').onclick=()=>recover()
  $('gps').parentElement.onclick=explore
  $('garage').onclick=()=>{
    dismiss();driving=false;plume(null);release()
    setOrigin(d.s,Math.abs(wrap(d.heading-d.r.heading))>Math.PI/2)
    document.body.dataset.mode='menu'
    select(type)
    toast('')
    sound.enable(false)
  }
  $('latest').onclick=()=>{if(choices.indexOf(type)>=4)select(choices[0])}
  $('classic').onclick=()=>{if(choices.indexOf(type)<4)select(choices[4])}
  for(const id of choices)$(id).onclick=()=>select(id)
  select(choices.includes(args.get('vehicle'))?args.get('vehicle'):type)
  function start(){
    sound.enable(vol)
    driving=true;document.body.dataset.mode='drive'
    activeVehicle=W.vehicle(type)
    camera.mode=0;spawn(departure,reverseStart)
    last=performance.now()
    document.activeElement?.blur()
  }
  $('start').onclick=start
  const qualityLink=new URL(location.href)
  qualityLink.searchParams.set('quality',light?'high':'light')
  $('graphics').href=qualityLink.href
  $('graphics').textContent=light?'切換高畫質':'切換省電模式'
  addEventListener('keydown',e=>{
    if(modal.open||e.metaKey||e.ctrlKey||e.altKey)return
    if(e.code==='KeyJ'&&!e.repeat)return explore()
    if(e.code==='KeyF'&&!e.repeat)return dialog(false,true)
    if(!driving){
      if(e.code==='ArrowRight'||e.code==='ArrowLeft')select(choices[(choices.indexOf(type)+(e.code==='ArrowRight'?1:choices.length-1))%choices.length])
      else if(e.code==='Enter'&&document.activeElement.tagName!=='BUTTON')start()
      else if(/^Digit[1-8]$/.test(e.code))select(choices[+e.code[5]-1])
      return
    }
    if(bindings[e.code]&&e.code!=='KeyC'){
      keys[bindings[e.code]]=true;e.preventDefault()
      return
    }
    if(e.repeat)return
    if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();dialog()}
    if(e.code==='KeyR')recover()
    if(e.code==='KeyT')recover(true)
    if(e.code==='KeyC')view()
    if(e.code==='KeyM')$('sound').click()
  })
  addEventListener('keyup',e=>{if(bindings[e.code])keys[bindings[e.code]]=false})
  function blur(){pad.reset();release();if(driving&&!modal.open)dialog()}
  addEventListener('blur',blur)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return
    const dx=(e.clientX-drag.x)/size.width*5.4
    if(driving){
      camera.orbit=wrap(camera.orbit-dx)
      camera.pitch=clamp(camera.pitch+(e.clientY-drag.y)/size.height*1.3,-.65,.29)
    }else{
      angle=wrap(angle-dx);dirty=true
    }
    drag.x=e.clientX;drag.y=e.clientY
  }
  canvas.onlostpointercapture=canvas.onpointerup=()=>drag=null
  canvas.onwheel=e=>{if(driving)camera.zoom=clamp(camera.zoom+e.deltaY*.001,.74,1.55)}
  function hud(){
    $('gear').textContent=d.speed<-.15?'R':d.speed>.15?'D':'N'
    $('km').textContent=(d.s/1000).toFixed(2)
    $('alt').textContent=Math.round(originHeight+d.y).toLocaleString('en-US')
    document.querySelector('#leg .track div').style.width=(100*d.s/length)+'%'
    $('hints').style.opacity=camera.mode!==1&&(d.s<35||Math.abs(d.speed)<.2)?'1':'0'
    map(d)
    const reach=W.land.river(d.x,d.z)
    const depth=Math.max(0,Math.round((reach.level-W.land.terrain(d.x,d.z))*100))
    const fording=reach.water>.05&&depth>0
    const span=W.land.bore(d.s),closest=journey.nearest(d.s,journey.stops)
    const back=Math.abs(wrap(d.heading-d.r.heading))>Math.PI/2
    const next=back?journey.stops.findLast(p=>p.s<d.s):journey.stops.find(p=>p.s>d.s)
    let zone=d.s<W.land.crossing?'孫海橋遺址':d.s<317?'濁水溪河床':d.s<1000?'丹大林道':
      Math.abs(closest.s-d.s)<125?closest.name:'往 '+(next?.name||'七彩湖')
    if(span)zone=['石隧道','第二隧道','第三隧道'][W.land.tunnels.indexOf(span)]||'隧道'
    if(d.loose>.26)zone='鬆碎石'
    if(d.bog>.25)zone='爛泥地　'+Math.round(d.sink*100)+' cm'
    if(d.stuck)zone='陷車　倒車或復位'
    if(fording)zone='涉水　'+depth+' cm'
    if(Math.abs(d.speed)>1)journey.record(d.s,back)
    $('sectionName').classList.toggle('stuck',d.stuck)
    $('sectionName').textContent=zone
    $('sectionName').classList.toggle('ford',fording)
    const here=Math.floor(d.s/500)
    if(here!==lastMilestone&&here>0&&here*500<length&&Math.abs(d.s-here*500)<20){
      toast((here*.5).toFixed(2)+' km　·　'+Math.round(d.y+originHeight).toLocaleString('en-US')+' m',1700)
    }
    if(here!==lastMilestone)locationWeather(d.s)
    lastMilestone=here
    if(d.s>=length-1&&!finish){
      finish=true
      toast('已抵達七彩湖　'+km+' km　可從暫停選單迴轉或返回選車',6000)
    }
    if(returning&&d.s<.75){
      toast('已回到孫海橋起點',3000);returning=false
    }
    if(d.wall&&time-wallTime>2){
      toast(d.wall,2500);wallTime=time
    }
  }
  function render(dt){
    W.sync(d.x,d.y,d.z,d.heading,type)
    d.show(activeVehicle,dt,time)
    if(activeVehicle.root.userData.upper)activeVehicle.root.userData.upper.visible=camera.mode!==1
    camera.update(dt,d,drag||looking)
    W.conditions({...weather,dt,speed:d.speed,mud:d.mud,water:d.water,bog:d.bog,spin:d.spin,loose:d.loose,sink:d.sink})
    plume(d,dt)
    sound.update({type,speed:d.speed+d.spin,throttle:d.throttle,brake:d.brake,offroad:d.offroad,weather,river:W.land.river(d.x,d.z).sound,water:d.water,mud:d.mud,dt,active:true})
    const value=String(Math.round(Math.abs(d.speed)*3.6))
    if($('speed').textContent!==value)$('speed').textContent=value
    if(time-hudTime>.057||dirty){hudTime=time;hud()}
    W.draw()
  }
  // A browser may require a tap for audio even when the gamepad started the trip.
  function unlock(){
    if(driving&&vol&&sound.ctx?.state==='suspended')sound.enable(true)
  }
  addEventListener('pointerup',unlock)
  addEventListener('keydown',unlock)
  function gamepad(now,dt){
    looking=false
    const state=pad.poll(now)
    if(!state)return null
    const {input,edge}=state
    if(edge.confirm&&(modal.open||!driving))pad.consumeConfirm()
    if(modal.open){padUI.navigate(edge);return null}
    if(edge.pause){dialog(!driving);return null}
    if(edge.map){explore();return null}
    if(edge.sky){
      const skies=Array.from(document.querySelectorAll('[data-sky]'))
      const index=skies.findIndex(b=>b.getAttribute('aria-pressed')==='true')
      skies[(index+1)%skies.length].click()
      toast('天氣　'+$('weather').querySelector('b').textContent,1300)
    }
    if(!driving){
      const change=edge.group?4:edge.dx||edge.dy*2
      if(change)select(choices[(choices.indexOf(type)+change+choices.length)%choices.length])
      if(input.lookX){angle=wrap(angle+input.lookX*dt*2.7);dirty=true}
      if(edge.confirm){
        start()
        toast(vol&&sound.ctx?.state==='suspended'?'輕點畫面開啟音效':'',2600)
      }
      return null
    }
    if(edge.cancel){recover();return null}
    if(edge.camera)view()
    if(!drag&&(input.lookX||input.lookY)){
      looking=true
      camera.orbit=wrap(camera.orbit+dt*input.lookX*3.05)
      if(camera.mode===1)camera.orbit=clamp(camera.orbit,-1.38,1.38)
      camera.pitch=clamp(camera.pitch-dt*input.lookY*1.36,-.65,.29)
    }
    return input
  }
  function frame(now){
    const dt=clamp((now-last)*.001,.001,.093)*(window.__nxMod&&window.__nxMod.slow?.35:1)
    last=now
    const input=gamepad(now,dt)
    if(!modal.open&&!document.hidden){
      if(!driving){
        if(dirty||now-menuFrame>(weather.rain||weather.snow?54:90)){W.conditions(weather);W.menuView(type,angle,size.width,size.height,departure);W.draw();menuFrame=now}
      }else{
        const steps=Math.ceil(dt*100)
        const controls=mergeControls(keys,touch,input)
        for(let i=0;i<steps;i++)d.step(dt/steps,controls)
        if(input)pad.feedback(now,d)
        time+=dt
        render(dt)
      }
      dirty=false
    }
    requestAnimationFrame(frame)
  }
  W.conditions(weather);W.menuView(type,angle,size.width,size.height,departure);W.draw()
  loader(100)
  await next()
  $('loading').classList.add('done')
  requestAnimationFrame(frame)
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  window.dispatchEvent(new Event('blur'))
  document.getElementById('modal').close()
  fail(new Error('繪圖連線中斷，請重新載入。'))
})
main().catch(fail)
