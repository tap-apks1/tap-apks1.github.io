// The Gamepad API provides snapshots. Never compare live Gamepad objects
// between frames as some browsers mutate the same buttons in place.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const zone=(value,dead)=>Math.sign(value)*clamp((Math.abs(value)-dead)/(1-dead))
const curve=x=>x*(.59+.41*Math.abs(x))
const sony=/dualshock|wireless controller|054c.*(?:05c4|09cc|0ba0)/i

export function readPad(g){
  if(!g||g.connected===false||!g.axes||!g.buttons)return null
  const axes=g.axes,buttons=g.buttons
  const raw=!g.mapping&&sony.test(g.id)&&axes.length>=6&&buttons.length===14
  if(!raw&&!(g.mapping==='standard'||(!g.mapping&&axes.length===4&&buttons.length>=16)))return null
  const axis=i=>Number.isFinite(axes[i])?clamp(axes[i],-1,1):0
  const value=i=>{
    const b=buttons[i]
    return clamp((typeof b==='number'?b:b?.value)||(b?.pressed?1:0))
  }
  // Raw Sony HID reports use square, cross, circle and triangle. Safari
  // and Chrome normally use the W3C order cross, circle, square, triangle.
  const down=i=>value(raw&&i<3?[1,2,0][i]:i)>.5
  const trigger=i=>zone(raw?(down(i)?(axis(i-3)+1)/2:0):value(i),.04)
  let dx=+down(15)-down(14),dy=+down(13)-down(12)
  if(raw){
    dx=dy=0
    const hat=axes[9]
    if(Number.isFinite(hat)&&Math.abs(hat)<=1){
      const direction=Math.round((hat+1)*3.5)*Math.PI/4
      dx=Math.round(Math.sin(direction));dy=-Math.round(Math.cos(direction))
    }
  }
  const x=axis(0),y=axis(1),steer=curve(zone(x,.13))
  const leftStickX=Math.abs(x)>.56?Math.sign(x):0
  const leftStickY=Math.abs(y)>.56?Math.sign(y):0
  return {
    steer,gas:trigger(7),back:trigger(6),stop:down(0),
    lookX:zone(axis(2),.15),lookY:zone(axis(raw?5:3),.15),
    dx:dx||leftStickX,dy:dy||leftStickY,
    confirm:down(0),cancel:down(1),sky:down(2),camera:down(3),
    map:down(4),group:down(5),pause:down(9)
  }
}

export function mergeControls(keys,touch,pad){
  const gas=Math.max(+keys.gas,+touch.gas,pad?.gas||0)
  const back=Math.max(+keys.back,+touch.back,pad?.back||0)
  const digital=+(keys.right||touch.right)- +(keys.left||touch.left)
  const steer=digital||pad?.steer||0
  return {gas:back?0:gas,back,left:Math.max(0,-steer),right:Math.max(0,steer),
    stop:keys.stop||touch.stop||!!pad?.stop}
}

export function controller(notify){
  let active=null,previous={},waitNeutral=false,waitRelease=false,nextRepeat=0,nextPulse=0
  let enabled=true,muted=false,available=true
  function reset(){
    waitNeutral=true
    waitRelease=true
    previous={}
    try{active?.vibrationActuator?.reset?.()?.catch?.(()=>{})}catch{}
  }
  function disconnect(){
    if(!active)return
    reset()
    active=null
    notify('lost')
  }
  function poll(now){
    let list
    if(!available||document.hidden||!enabled)return null
    try{list=navigator.getGamepads?.()||[]}
    catch{available=false;disconnect();notify('blocked');return null}
    if(active){
      const g=list[active.index]
      if(!g||g.connected===false||g.id!==active.id){
        disconnect()
        return null
      }
      active=g
    }else{
      for(const gamepad of list){
        if(readPad(gamepad)){active=gamepad;break}
      }
      if(!active)return null
      notify('connected',active)
    }
    const sample=readPad(active)
    if(!sample){disconnect();return null}
    // Pause and focus changes require the driver to let go before resuming.
    if(waitNeutral){
      if(!Object.values(sample).some(Boolean))waitNeutral=false
      previous=sample
      return null
    }
    const edge={}
    for(const k of ['confirm','cancel','sky','camera','map','group','pause'])
      edge[k]=sample[k]&&!previous[k]
    if(sample.dx!==previous.dx||sample.dy!==previous.dy||now>=nextRepeat){
      edge.dx=sample.dx;edge.dy=sample.dy
      nextRepeat=now+((previous.dx||previous.dy)?215:420)
    }
    // The confirm button doubles as the handbrake after it is released.
    if(!sample.confirm)waitRelease=false
    previous=sample
    return {edge,input:{...sample,stop:sample.stop&&!waitRelease}}
  }
  function feedback(now,d){
    const motor=active?.vibrationActuator
    if(!motor?.playEffect||muted||now<nextPulse||!enabled||waitNeutral)return
    const speed=clamp(Math.abs(d.speed)/9)
    const low=clamp(d.bog*(speed*.35+d.spin*.037)+d.water*speed*.25)
    const high=clamp(d.loose*speed*.39+low*.18)
    if(low+high<.05)return
    nextPulse=now+145
    try{
      motor.playEffect('dual-rumble',{duration:95,startDelay:0,weakMagnitude:high,strongMagnitude:low})?.catch?.(()=>{})
    }catch{}
  }
  window.addEventListener('gamepaddisconnected',e=>{
    if(active&&active.index===e.gamepad.index)disconnect()
  })
  window.addEventListener('blur',()=>{enabled=false;reset()})
  window.addEventListener('focus',()=>{enabled=true})
  return {poll,feedback,reset,consumeConfirm(){waitRelease=true},
    mute(v){muted=v;if(v)reset()}}
}
