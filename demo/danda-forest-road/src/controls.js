// Keep Safari's long press, text selection, double tap and pinch away from
// the pedals. Dialogs and the distance slider keep normal browser behaviour.
export function driveControls(keys,enabled){
  const row=document.getElementById('touch')
  const pointers=new Map(),touches=new Map()
  const buttons=[...row.querySelectorAll('[data-key]')]
  function sync(){
    const held=new Set([...pointers.values(),...touches.values()])
    for(const b of buttons){
      keys[b.dataset.key]=held.has(b)
      b.classList.toggle('held',held.has(b))
      b.setAttribute('aria-pressed',held.has(b))
    }
  }
  function block(e){if(e.cancelable)e.preventDefault()}
  for(const b of buttons){
    b.draggable=false
    b.onpointerdown=e=>{
      if(!enabled()||(e.pointerType==='mouse'&&e.button!==0))return
      block(e)
      // Real touches use Touch identifiers, which stay stable across another
      // finger being lifted. Mouse, pen and Pointer-only engines use capture.
      if(e.pointerType==='touch'&&'ontouchstart' in window)return
      pointers.set(e.pointerId,b)
      try{b.setPointerCapture(e.pointerId)}catch{}
      sync()
    }
    b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
      if(pointers.delete(e.pointerId))sync()
    }
    b.addEventListener('touchstart',e=>{
      if(!enabled())return
      block(e)
      for(const t of e.changedTouches)touches.set(t.identifier,b)
      sync()
    },{passive:false})
    for(const name of ['touchend','touchcancel'])b.addEventListener(name,e=>{
      block(e)
      for(const t of e.changedTouches)touches.delete(t.identifier)
      if(!e.touches.length)touches.clear()
      sync()
    },{passive:false})
    for(const name of ['touchmove','contextmenu','selectstart','dragstart','dblclick','gesturestart','gesturechange','gestureend']){
      b.addEventListener(name,block,{passive:false})
    }
  }
  for(const name of ['gesturestart','gesturechange','gestureend','dblclick','selectstart','contextmenu']){
    document.addEventListener(name,e=>{if(enabled()&&!e.target.closest?.('dialog'))block(e)},{capture:true,passive:false})
  }
  function clear(){
    pointers.clear();touches.clear()
    for(const b of buttons)b.setAttribute('aria-pressed',false)
  }
  addEventListener('pagehide',()=>{clear();sync()})
  return clear
}
