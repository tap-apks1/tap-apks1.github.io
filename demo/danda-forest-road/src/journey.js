// Profile and jump points share the same station axis as the physics.
const $=id=>document.getElementById(id)
const storageKey='danda-55km:last-drive'
const format=s=>(s/1000).toFixed(2)+' km'
export function trip(land,confirm){
  const {data,at,length,originHeight}=land
  const stops=data.stops||[{s:0,name:'孫海橋'},{s:length,name:'七彩湖'}]
  const choices=stops.slice()
  function add(s,name){
    if(s>=0&&s<length&&!choices.some(p=>Math.abs(p.s-s)<45))choices.push({s:Math.round(s),name})
  }
  add(land.crossing-32,'淺灘')
  for(const kind of ['gravel','bog']){
    const patch=land.patches.find(p=>p.kind===kind)
    if(patch)add(patch.s-patch.half-5,kind==='bog'?'爛泥地':'碎石坡')
  }
  const peak=land.points.reduce((i,p,j)=>land.points[i].y>p.y?i:j,0)
  add(peak*2,'路線最高點')
  for(const [i,span] of land.tunnels.entries())add(span[0]-24,['石隧道','第二隧道','第三隧道'][i]||'隧道')
  choices.sort((a,b)=>a.s-b.s)
  const altitude=s=>Math.round(originHeight+at(s).y)
  const nearest=(s,list=choices)=>list.reduce((best,p)=>Math.abs(p.s-s)<Math.abs(best.s-s)?p:best)
  function title(s){
    const point=nearest(s)
    return Math.abs(point.s-s)<110?point.name:format(s)
  }
  const track=$('distance')
  track.max=length
  const buttons=choices.map(({s,name})=>{
    const button=document.createElement('button'),km=document.createElement('small')
    button.textContent=name
    km.textContent=(s/1000).toFixed(2)
    button.append(km)
    button.onclick=()=>set(s)
    $('stations').append(button)
    return button
  })
  const h=s=>109-(altitude(s)-370)*.036
  const x=s=>660*s/length
  const contour=[]
  for(let i=0;i<=660;i++){
    const s=i*length/660
    contour.push(i+','+h(s).toFixed(2))
  }
  $('relief').innerHTML='<defs><linearGradient id="rise" x2="0" y2="1"><stop stop-color="#9ec49f" stop-opacity=".54"/><stop offset="1" stop-color="#84bba0" stop-opacity=".06"/></linearGradient></defs>'+
    '<polygon points="0,116 '+contour.join(' ')+' 660,116" fill="url(#rise)"/>'+
    '<polyline points="'+contour.join(' ')+'" fill="none" stroke="#acd6b9" stroke-width="2"/>'+
    stops.map(p=>'<circle cx="'+x(p.s)+'" cy="'+h(p.s)+'" r="3" fill="#eeeedd"/>').join('')+
    '<path id="cursor" stroke="#ff813c" stroke-width="2"/><circle id="mark" fill="#ff7629" stroke="white" stroke-width="2" r="5"/>'
  let station=0
  function set(s){
    station=Math.round(Math.min(length,Math.max(0,s)))
    const point=nearest(station)
    track.value=station
    $('pointName').textContent=Math.abs(point.s-station)<120?point.name:'自選里程'
    $('pointKm').textContent=format(station)
    $('pointHeight').textContent=altitude(station).toLocaleString('en-US')+' m'
    $('cursor').setAttribute('d','M'+x(station)+',0v116')
    $('mark').setAttribute('cx',x(station))
    $('mark').setAttribute('cy',h(station))
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',choices[i].s===station))
    track.setAttribute('aria-valuetext',format(station))
  }
  track.oninput=()=>set(Math.round(Number(track.value)/10)*10)
  $('goThere').onclick=()=>confirm(station)
  let saved=null
  try{
    const record=JSON.parse(localStorage.getItem(storageKey))
    if(record?.s>30&&record.s<=length)saved=record
  }catch{}
  function show(s,driving){
    set(s)
    $('goThere').firstChild.textContent=driving?'前往選定位置 ':'設為起點 '
    const resume=$('continueTrip')
    resume.hidden=!saved||Math.abs(saved.s-s)<10
    if(!resume.hidden){
      resume.textContent='繼續上次行程　'+format(saved.s)+(saved.reverse?'　往孫海橋':'　往七彩湖')
      resume.onclick=()=>confirm(saved.s,saved.reverse)
    }
  }
  function record(s,reverse){
    if(s<30||saved&&Math.abs(saved.s-s)<20&&reverse===saved.reverse)return
    saved={s:Math.round(s),reverse}
    try{localStorage.setItem(storageKey,JSON.stringify(saved))}catch{}
  }
  return {show,record,title,stops,nearest}
}
