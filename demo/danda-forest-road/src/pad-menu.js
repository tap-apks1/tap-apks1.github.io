// Controller navigation uses the same buttons as touch and keyboard.
const $=id=>document.getElementById(id)
const all=selector=>Array.from(document.querySelectorAll(selector))
export function padMenu(){
  const modal=$('modal'),hints=$('hints'),start=$('start').firstElementChild
  const keyboardHints=hints.innerHTML,orbit=document.querySelector('.orbit'),orbitHelp=orbit.innerHTML
  const help=$('padHelp')
  let selected=null
  function connection(status,g){
    const connected=status==='connected'
    document.body.classList.toggle('controller',connected)
    const state=connected?'手把已連線':status==='lost'?'手把已斷線':status==='blocked'?'瀏覽器未開放手把權限':'按一下手把方向鍵以連線'
    $('padStatus').textContent=state
    $('padInfo').title=state+' · 手把操作'
    $('padInfo').setAttribute('aria-label',state+'，手把操作')
    $('vibration').hidden=!g?.vibrationActuator?.playEffect
    start.textContent=connected?'×　開始駕駛':'開始駕駛'
    orbit.innerHTML=connected?'方向鍵 選車　 ·　 L1 路線　 ·　 □ 天氣':orbitHelp
    hints.innerHTML=connected?
      '<span><kbd>R2</kbd> 油門</span><span><kbd>L2</kbd> 煞車 / 倒車</span><span><kbd>×</kbd> 手煞車</span><span><kbd>△</kbd> 視角</span><span><kbd>○</kbd> 復位</span>':keyboardHints
    help.open=connected
    if(!connected)focus(null)
    return state
  }
  function focus(el){
    if(selected)selected.classList.remove('padFocus')
    selected=el
    if(!el)return
    el.classList.add('padFocus')
    el.focus({preventScroll:true})
    el.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  function enter(){
    focus(null)
    if(!document.body.classList.contains('controller'))return
    if(!$('screenHelp').hidden)focus($('screenDone'))
    else if(!$('guide').hidden){help.open=true;focus(help.querySelector('summary'))}
    else if(!$('journey').hidden)focus($('stations').querySelector('[aria-pressed=true]')||$('goThere'))
    else if(!$('skies').hidden)focus($('skies').querySelector('[aria-pressed=true]'))
    else focus($('resume'))
  }
  function navigate(edge){
    if(edge.cancel||edge.pause){$('close').click();return}
    if(!edge.confirm&&!edge.dx&&!edge.dy)return
    const route=!$('journey').hidden
    const items=all('#modal button:not(#close),#modal summary,#modal a').filter(el=>el.getClientRects().length)
    let index=items.indexOf(selected)
    if(index<0){enter();index=items.indexOf(selected)}
    if(index<0||!items.length)return
    if(edge.confirm){
      selected.click()
      if(route&&selected?.parentNode===$('stations'))$('goThere').click()
    }else if(edge.dx||edge.dy){
      const columns=route?getComputedStyle($('stations')).gridTemplateColumns.split(' ').length:1
      const step=edge.dx||edge.dy*columns
      let next=index+step
      if(next<0)next=index===0?items.length-1:0
      if(next>=items.length)next=index===items.length-1?0:items.length-1
      focus(items[next])
      if(route&&selected.parentNode===$('stations')){
        selected.click()
        if(selected.getBoundingClientRect().bottom>$('goThere').getBoundingClientRect().top)
          selected.scrollIntoView({block:'center'})
      }
    }
  }
  modal.addEventListener('close',()=>focus(null))
  modal.addEventListener('pointerdown',()=>focus(null))
  connection(navigator.getGamepads?'waiting':'blocked')
  return {connection,enter,navigate}
}
