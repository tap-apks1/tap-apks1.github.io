// Safari can report several sizes while rotating or moving its toolbars.
// Use the same CSS-pixel rectangle for the layout, WebGL and camera.
export function gameSize(change){
  const root=document.documentElement,v=window.visualViewport
  const size={width:0,height:0}
  let frame=0,lastScale=0
  function measure(){
    frame=0
    const width=Math.round(v?.width||innerWidth),height=Math.round(v?.height||innerHeight)
    if(width<1||height<1)return
    const x=Math.max(0,Math.round(v?.offsetLeft||0)),y=Math.max(0,Math.round(v?.offsetTop||0))
    if(size.x!==x||size.y!==y){
      root.style.setProperty('--game-x',x+'px');root.style.setProperty('--game-y',y+'px')
      size.x=x;size.y=y
    }
    if(width===size.width&&height===size.height&&lastScale===devicePixelRatio)return
    const rotated=size.width>0&&((width>height)!==(size.width>size.height))
    size.width=width;size.height=height;lastScale=devicePixelRatio
    root.style.setProperty('--game-w',width+'px')
    root.style.setProperty('--game-h',height+'px')
    root.classList.toggle('widePhone',width>height&&height<=550)
    change(width,height,rotated)
  }
  const sync=()=>{if(!frame)frame=requestAnimationFrame(measure)}
  let middle,late
  function settle(){
    sync()
    clearTimeout(middle);clearTimeout(late)
    middle=setTimeout(sync,120);late=setTimeout(sync,620)
  }
  for(const event of ['orientationchange','pageshow','resize'])window.addEventListener(event,settle)
  window.screen?.orientation?.addEventListener?.('change',settle)
  v?.addEventListener('resize',sync)
  v?.addEventListener('scroll',sync)
  document.addEventListener('visibilitychange',settle)
  measure()
  return {size,settle}
}

export function screenButton(showHelp,settle,toast){
  const root=document.documentElement,btn=document.getElementById('full')
  const fullscreen=()=>document.fullscreenElement||document.webkitFullscreenElement
  const isApp=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches||
    matchMedia('(display-mode: fullscreen)').matches
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
  function update(){
    const active=!!fullscreen()
    btn.setAttribute('aria-pressed',String(active))
    btn.title=active?'退出全螢幕':'全螢幕'
    btn.setAttribute('aria-label',btn.title)
    btn.querySelector('use').setAttribute('href',active?'#shrink':'#expand')
    settle()
  }
  function fallback(){
    if(fullscreen()){update();return}
    if(isApp()){toast('已從主畫面開啟，目前使用獨立視窗');return}
    if(!document.getElementById('modal').open)showHelp(apple)
  }
  for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,update)
  for(const event of ['fullscreenerror','webkitfullscreenerror'])document.addEventListener(event,fallback)
  btn.onclick=async()=>{
    try{
      if(fullscreen()){
        await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
      }else{
        const request=(document.fullscreenEnabled!==false&&root.requestFullscreen)||
          (document.webkitFullscreenEnabled!==false&&root.webkitRequestFullscreen)
        if(!request)return fallback()
        const result=request.call(root)
        if(result?.then)await result
        // Some WebKit versions expose a void method and reject silently.
        if(!fullscreen())setTimeout(()=>{if(!fullscreen())fallback()},700)
      }
      update()
    }catch{fallback()}
  }
  update()
}
