import {clamp} from './land.js'
export const presets={
  cloud:{label:'多雲',cloud:.9,rain:0,snow:0,wet:.16,fog:.17,wind:2.4,dir:265},
  sun:{label:'晴天',cloud:.13,rain:0,snow:0,wet:0,fog:0,wind:1.4,dir:85},
  fog:{label:'山霧',cloud:1,rain:0,snow:0,wet:.44,fog:.96,wind:1.8,dir:30},
  rain:{label:'大雨',cloud:1,rain:.95,snow:0,wet:1,fog:.42,wind:5.8,dir:278},
  snow:{label:'降雪',cloud:1,rain:0,snow:.87,wet:.73,fog:.35,wind:2.8,dir:315}
}
// Open-Meteo WMO snowfall, grains and showers. Precipitation includes snow.
const snowCodes={71:.27,73:.58,75:1,77:.18,85:.39,86:.9}
export function fromReport(data,now=Date.now()){
  const c=data.current
  const age=now-Date.parse(c.time+'+08:00')
  if(!Number.isFinite(age)||age>3600000||age< -900000||
    !['temperature_2m','precipitation','weather_code','cloud_cover','wind_speed_10m','wind_direction_10m'].every(k=>Number.isFinite(c[k])))throw Error('Weather unavailable')
  const code=c.weather_code, cloud=clamp(c.cloud_cover/100)
  const snow=snowCodes[code]??0
  const rain=!snow&&(code>=51||c.precipitation>0)?clamp(.12+Math.sqrt(Math.max(0,c.precipitation))*.55,.15,1):0
  const fog=clamp(Math.max(code===45||code===48?.85:0,1-(c.visibility??20000)/2600,cloud*.11+rain*.29+snow*.27))
  const wet=clamp(.1*cloud+Math.max(0,(c.relative_humidity_2m??60)-78)*.008+Math.sqrt(rain)*1.18+Math.sqrt(snow)*.68)
  return {label:snow>.8?'大雪':snow>.45?'降雪':snow?'小雪':rain>.73?'大雨':rain>.32?'降雨':rain?'細雨':fog>.55?'山霧':cloud>.85?'陰天':cloud>.25?'多雲':'晴天',
    temp:Math.round(c.temperature_2m),stamp:c.time.slice(11,16),cloud,rain,snow,wet,fog,wind:c.wind_speed_10m,dir:c.wind_direction_10m}
}
export function forecasts(change,lat,lon,height,initial){
  let place='孫海橋',code=0,version=0
  const cache=new Map()
  const url=()=>'https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&elevation='+height+'&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,visibility&timezone=Asia%2FTaipei&wind_speed_unit=ms'
  const $=id=>document.getElementById(id)
  let live,mode=Object.hasOwn(presets,initial)?initial:'live',pending=false,updated=0
  const buttons=document.querySelectorAll('[data-sky]')
  function publish(){
    const auto=mode==='live'
    const state=auto?live||presets.cloud:presets[mode]
    const label=state.label+(auto?(live?' '+live.temp+'°C':pending?' · 同步中':' · 離線'):'')
    for(const id of ['weather','conditions']){
      $(id).querySelector('b').textContent=label
      $(id).querySelector('use').setAttribute('href',state.snow?'#flake':state.rain?'#drops':state.cloud<.35?'#sun':'#cloud')
    }
    $('report').textContent=place+'　'+(live?live.stamp+'　'+live.label+'　'+live.temp+'°C　風速 '+live.wind.toFixed(1)+' m/s':
      pending?'取得天氣中…':'無法取得資料，暫用多雲。點選可重試。')
    for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.sky===mode)
    change(state)
  }
  async function refresh(){
    if(pending||mode!=='live')return
    const request=++version
    pending=true
    publish()
    try{
      const result=await fetch(url(),{signal:AbortSignal.timeout(7200),cache:'no-store'})
      if(!result.ok)throw Error('HTTP '+result.status)
      const parsed=fromReport(await result.json())
      if(request!==version)return
      live=parsed
      updated=Date.now()
      cache.set(code,{live,updated})
    }catch{if(request===version)live=null}
    finally{if(request===version){pending=false;publish()}}
  }
  for(const b of buttons)b.onclick=()=>{
    mode=b.dataset.sky
    if(mode==='live'&&(!live||Date.now()-updated>=900000))refresh()
    else publish()
    $('modal').close()
    document.activeElement?.blur()
  }
  setInterval(refresh,900000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-updated>900000)refresh()})
  if(mode==='live')refresh()
  else publish()
  return (site,h)=>{
    if(site.s===code)return
    code=site.s;place=site.name;version++;pending=false
    lat=site.lat;lon=site.lon;height=h
    const entry=cache.get(code)
    updated=entry?.updated||0
    live=entry?.live
    if(mode==='live'&&Date.now()-updated>=900000)refresh()
    else publish()
  }
}
