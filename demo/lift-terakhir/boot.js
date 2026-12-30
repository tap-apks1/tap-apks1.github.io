import {BREAKER} from './breach.js';
import {hunter} from './walk-3d.js';
import {LiftSimulation,VERSION,EXIT_FLOOR,MAX_RESCUES} from './simulation.js';
import {liftRenderer} from './render-3d.js';
import {LiftAudio} from './audio.js';
import {locales} from './locales.js';
import {cabinReadout} from './escape.js';
import {lastScene,showPassengers} from './result.js';
import {tweetIntent} from './share.mjs';
import {createSession} from './poki.js';
const $=id=>document.getElementById(id),sim=new LiftSimulation(),renderer=liftRenderer($('view')),audio=new LiftAudio();
const scene=lastScene($('last-frame'));
const logos=new Map(),art=new Map();let ready=false,lang=document.documentElement.lang,paused=false,resultShown=false,helpInvoker=null,previous=performance.now();
let muted=false;
try{muted=localStorage.getItem('fiftieth-sound')==='off';}catch{}
if(new URLSearchParams(location.search).get('mute')==='1')muted=true;
audio.enabled=!muted;
let replayDue=false,waitingForAd=false;
const session=createSession({
 pause,
 onSettings(available){$('consent-options').hidden=!available;},
 onAnalytics(mode){
  window.dispatchEvent(new CustomEvent('elevator-analytics-ready',{detail:mode}));
 },
 onAnalyticsStop(){
  window.dispatchEvent(new Event('elevator-analytics-stop'));
 }
});
function text(){return locales[lang]||locales.en;}
function format(value,props){return value.replace(/\{(\w+)\}/g,(_,key)=>String(props[key]??''));}
function setText(id,value){$(id).textContent=value;}
function localize(){
 const t=text();document.documentElement.lang=lang;document.title=t.title;$('language').value=lang;
 $('privacy-open').setAttribute('aria-label',t.privacy);
 $('privacy-open').querySelector('span').textContent=t.privacy;
 setText('privacy-heading',t.privacy);setText('site-policy',t.sitePolicy);
 setText('poki-policy',t.pokiPolicy);setText('consent-options',t.consent);setText('privacy-close',t.helpClose);
 setText('poki-disclosure',t.pokiDisclosure);setText('poki-choices',t.pokiChoices);
 updateAdButton(t);
 for(const [id,key]of Object.entries({back:'back',start:'start','help-open':'help','door-label':'close','again':'again',home:'home','result-help':'help','saved-label':'saved','help-game':'title','help-heading':'help','help-close':'helpClose','help-return':'helpReturn','help-summary':'summary','controls-heading':'controls','mobile-label':'mobile','mobile-help':'mobileHelp','pc-label':'pc','pc-help':'pcHelp','rules-heading':'rules','rules-help':'rulesHelp','end-help':'endHelp','tip-help':'tip','trouble-heading':'trouble','trouble-help':'troubleHelp','pause-title':'paused',resume:'resume','load-error-label':'loadFail',reload:'reload'}))setText(id,t[key]);
 $('back').href='/?lang='+lang;$('sound').querySelector('span').textContent=muted?t.soundOff:t.soundOn;$('sound').setAttribute('aria-pressed',String(!muted));$('door-close').setAttribute('aria-label',t.closeLabel);$('share').querySelector('span').textContent=t.share;$('share').setAttribute('aria-label',t.shareLabel);
 for(const button of examples)button.textContent=t[button.dataset.example];
 if($('help').open)showExample();
 for(const id of ['logo','result-logo']){$(id).src=logos.get(lang)?.src||'art/logo-'+lang+'.png';$(id).alt=t.title;}
 updateIntro();if(resultShown)updateResult();window.tesaguriLoading?.refresh();
}
function updateResult(){
 const t=text(),escaped=sim.floor===EXIT_FLOOR;
 const full=escaped&&sim.rescued.length===MAX_RESCUES;
 $('result').dataset.outcome=escaped?(full?'perfect':'escape'):'loss';
 setText('result-heading',escaped?(full?t.perfect:t.safe):t.dead);
 setText('saved-label',escaped?t.saved:t.companions);
 setText('reached',format(t.reached,{n:sim.floor}));
 const n=String(sim.rescued.length),number=document.createElement('span');
 number.textContent=n;
 $('saved-count').replaceChildren(number,format(t.people,{n:'',total:MAX_RESCUES}));
}
async function start(){
 if(!ready||waitingForAd||document.hidden||$('privacy').open||$('help').open)return;
 if(replayDue){
  replayDue=false;
  audio.setActive(false);
  audio.unlock();
  const ad=session.beforeReplay();
  if(ad){
   waitingForAd=true;
   $('stage').inert=true;
   document.querySelector('header').inert=true;
   try{await ad;}finally{
    document.querySelector('header').inert=false;
    $('stage').inert=false;
    waitingForAd=false;
   }
   if(document.hidden)return;
  }
 }
 previous=performance.now();
 session.playing(true);
 scene.reset();sim.reset(Date.now()^Math.floor(Math.random()*1e8),sim.lastAmbushHall);sim.start();resultShown=false;paused=false;$('pause').hidden=true;$('title').hidden=true;$('result').hidden=true;$('door-close').hidden=false;updateIntro();audio.reset();audio.unlock();audio.setActive(true);window.tesaguriGameAnalytics?.update('fiftieth-floor','Countdown');window.tesaguriGameAnalytics?.update('fiftieth-floor','Playing');$('door-close').focus({preventScroll:true});}
function home(){session.playing(false);sim.reset();resultShown=false;paused=false;$('title').hidden=false;$('result').hidden=true;$('pause').hidden=true;$('door-close').hidden=true;$('intro').hidden=true;audio.setActive(false);$('start').focus({preventScroll:true});}
function flushEvents(){for(const e of sim.drain()){audio.event(e);if(e.type==='result')showResult();}}
function closeDoor(){
 if(!ready||paused||$('help').open||sim.state!=='playing')return;
 // Start the switch sound in the input handler, even if rendering is slow.
 sim.close();
 flushEvents();
}
function showResult(){
 session.playing(false);
 replayDue=true;
 resultShown=true;
 updateResult();
 showPassengers($('passenger-lights'),sim.rescued,MAX_RESCUES);
 $('result').hidden=false;
 $('door-close').hidden=true;
 $('intro').hidden=true;
 audio.setActive(false);
 $('again').focus({preventScroll:true});
}
function pause(){if(sim.state!=='playing'||paused)return;paused=true;session.playing(false);$('pause').hidden=false;$('intro').hidden=true;audio.setActive(false);}
function resume(){if(!paused||document.hidden||$('privacy').open||waitingForAd)return;paused=false;session.playing(true);updateIntro();previous=performance.now();$('pause').hidden=true;audio.unlock();audio.setActive(true);$('door-close').focus({preventScroll:true});}
const examples=document.querySelectorAll('#help [data-example]');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let example='rescue';
function showExample(still=motion.matches){
 const t=text(),image=$('example-image');
 for(const button of examples)button.setAttribute('aria-pressed',String(button.dataset.example===example));
 setText('example-action',t[example+'Action']);
 image.alt=t[example+'Alt'];
 image.hidden=false;
 const src='help/'+example+'-'+lang+(still?'.png':'.gif');
 if(image.getAttribute('src')!==src)image.src=src;
}
for(const button of examples)button.addEventListener('click',()=>{
 example=button.dataset.example;showExample();
});
$('example-image').addEventListener('error',()=>{
 if(!$('help').open)return;
 if($('example-image').getAttribute('src')?.endsWith('.gif'))showExample(true);
 else $('example-image').hidden=true;
});
motion.addEventListener('change',()=>{if($('help').open)showExample();});
function help(event){
 if(sim.state==='playing'||sim.state==='attacking'||$('help').open)return;
 helpInvoker=event.currentTarget;
 example='rescue';
 $('help').showModal();
 showExample();
 $('help').querySelector('.help-body').scrollTop=0;
 $('help-close').focus({preventScroll:true});
}
$('start').addEventListener('click',start);$('again').addEventListener('click',start);$('home').addEventListener('click',home);
$('door-close').addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;e.preventDefault();closeDoor();});
$('door-close').addEventListener('click',e=>{if(e.detail===0)closeDoor();});
// Space is handled on keydown. Suppress the native button click on
// release even if the door has finished opening while the key was held.
$('door-close').addEventListener('keyup',e=>{if(e.code==='Space')e.preventDefault();});
function updateAdButton(t){
 $('poki-notice').hidden=!session.showAdNotice;
 $('poki-toggle').hidden=session.adPreference===null;
 setText('poki-toggle',session.adPreference?t.stopPoki:t.allowPoki);
}
$('poki-toggle').addEventListener('click',()=>{session.toggleAdPreference();updateAdButton(text());});
window.addEventListener('storage',()=>updateAdButton(text()));
function openPrivacy(){
 if(waitingForAd||sim.state==='attacking')return;
 pause();
 updateAdButton(text());
 $('privacy').showModal();
}
$('privacy-open').addEventListener('click',openPrivacy);
$('poki-choices').addEventListener('click',openPrivacy);
$('privacy-close').addEventListener('click',()=>$('privacy').close());
$('consent-options').addEventListener('click',()=>{
 $('privacy').close();
 session.settings();
});
document.addEventListener('keydown',e=>{
 if($('help').open||$('privacy').open||waitingForAd)return;
 if(e.key==='Enter'&&e.target===$('door-close')){e.preventDefault();if(!e.repeat)closeDoor();return;}
 if(e.code==='Space'&&sim.state==='playing'&&!paused&&!['SELECT','INPUT'].includes(e.target.tagName)&&!e.target.closest('header')){e.preventDefault();if(!e.repeat)closeDoor();}
 if(e.code==='Escape'&&sim.state==='playing'){e.preventDefault();paused?resume():pause();}
});
for(const id of ['help-open','result-help'])$(id).addEventListener('click',help);
for(const id of ['help-close','help-return'])$(id).addEventListener('click',()=>$('help').close());
$('help').addEventListener('close',()=>{
 if($('help').open)return;
 $('example-image').removeAttribute('src');
 helpInvoker?.focus({preventScroll:true});
});
$('help').addEventListener('keydown',e=>e.stopPropagation());
$('resume').addEventListener('click',resume);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();audio.setActive(false);}else if(!paused&&!waitingForAd)audio.setActive(sim.state==='playing');});
$('language').addEventListener('change',()=>{lang=$('language').value;try{localStorage.setItem('fiftieth-language',lang);}catch{}localize();});
$('sound').addEventListener('click',()=>{muted=!muted;audio.setEnabled(!muted);audio.setActive(sim.state==='playing'&&!paused);try{localStorage.setItem('fiftieth-sound',muted?'off':'on');}catch{}localize();});
$('reload').addEventListener('click',()=>location.reload());
$('share').addEventListener('click',()=>{
 if(resultShown)window.open(tweetIntent(sim,lang),'_blank','noopener,noreferrer');
});
function updateIntro(){
 const intro=$('intro');
 const visible=!paused&&sim.state==='playing'&&(
  sim.stops===0||sim.stops<=2&&!['depart','travel'].includes(sim.phase));
 if(intro.hidden===visible)intro.hidden=!visible;
 if(visible){
  const line=sim.stops===2?text().warning:text().intro;
  if(intro.textContent!==line)intro.textContent=line;
 }
}
const portrait=matchMedia('(orientation:portrait) and (max-width:760px)');
function alignCloseLabel(view){
 // Only the lettering follows the metal plate. The hit area and the
 // separate portrait controls stay fixed throughout the impact.
 const label=$('door-label');
 if(!view||view.scale===1||portrait.matches){
  if(label.style.transform)label.style.transform='';
  return;
 }
 const canvas=$('view'),zoom=view.scale-1;
 const x=canvas.clientWidth*(view.x/640+(.74-.5)*zoom);
 const y=canvas.clientHeight*(view.y/360+(.655-.5)*zoom);
 label.style.transform=`translate(${x}px,${y}px) scale(${view.scale})`;
}
function frame(now){
 const dt=Math.min(.1,(now-previous)/1000);
 previous=now;
 if(ready&&!paused&&!document.hidden)sim.update(dt*((window.__nexoraMod&&window.__nexoraMod.slowMotion)?0.35:1));
 flushEvents();
 audio.update(sim);
 if(!resultShown){
  $('door-close').classList.toggle('pressed',sim.feedback>0);
  $('door-close').setAttribute('aria-disabled',String(!sim.canClose));
  updateIntro();
  const floor=String(sim.phase==='travel'?Math.ceil(sim.position):sim.floor).padStart(2,'0');
  const count=cabinReadout(sim);
  if($('portrait-floor').textContent!==floor)$('portrait-floor').textContent=floor;
  if($('portrait-count').textContent!==count)$('portrait-count').textContent=count;
  alignCloseLabel(renderer.draw(sim));
  scene.capture(sim,$('view'));
 }
 requestAnimationFrame(frame);
}
localize();$('door-close').hidden=true;requestAnimationFrame(frame);
async function boot(){
 try{
  const response=await fetch('manifest.json');if(!response.ok)throw Error('manifest');const manifest=await response.json();let bytes=0;
  const assets=manifest.assets.filter(a=>renderer.gl?!(a.id?.startsWith('stride-')&&hunter(a.id.slice(7)))&&a.id!=='stride-'+BREAKER&&a.id!=='stride-boilerman'&&!a.id?.endsWith('-walk')&&!/^stride-(human|escape|mimic)-/.test(a.id):a.id!=='wardrobe'&&a.id!=='uniforms'&&a.id!==BREAKER&&a.id!=='boilerman');
  const total=assets.reduce((n,a)=>n+a.bytes,0);
  await Promise.all(assets.map(async asset=>{
   const r=await fetch(asset.path);if(!r.ok)throw Error(asset.path);const reader=r.body?.getReader(),parts=[];
   if(reader){while(true){const {value,done}=await reader.read();if(done)break;parts.push(value);bytes+=value.byteLength;window.tesaguriLoading?.progress(Math.min(.99,bytes/total));}}
   else{const b=await r.arrayBuffer();parts.push(b);bytes+=b.byteLength;window.tesaguriLoading?.progress(Math.min(.99,bytes/total));}
   if(asset.type==='audio'){audio.load(asset.id,await new Blob(parts).arrayBuffer());return;}
   const img=new Image(),mime=asset.path.endsWith('.webp')?'image/webp':'image/png';
   const blob=new Blob(parts,{type:mime}),objectUrl=URL.createObjectURL(blob);
   if(asset.id?.startsWith('stride-')){
    img.compressed=blob;img.decoding='async';
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=objectUrl;});
   }else{img.src=objectUrl;await img.decode();}
   if(asset.lang)logos.set(asset.lang,img);else{art.set(asset.id,img);URL.revokeObjectURL(objectUrl);}
  }));
  // Pixel scenery is cached synchronously; these are actual completed work items.
  renderer.setArt(art);art.clear();for(let floor=1;floor<=50;floor++)renderer.corridor(floor);
  localize();window.tesaguriLoading?.progress(1);$('loading').hidden=true;ready=true;session.loaded();$('start').focus({preventScroll:true});
 }catch(e){window.tesaguriLoading?.fail();$('load-error').hidden=false;console.error('The Last Elevator loading failed:',e.message);}
}
boot();
// Read-only state for verification and bug reports, with no gameplay cheat controls.
window.fiftiethFloor={version:VERSION,get snapshot(){return{state:sim.state,phase:sim.phase,phaseTime:sim.phaseTime,openTime:sim.openTime,encounterStarted:sim.encounterStarted,hold:sim.hold,floor:sim.floor,position:sim.position,door:sim.door,clock:sim.clock,impact:sim.impact,rescued:sim.rescued.length,escapees:sim.escapees.map(v=>({look:v.look,progress:v.progress,escaped:v.escaped})),audio:audio.snapshot,visitors:sim.visitors.map(v=>({kind:v.kind,look:v.look,anomaly:v.anomaly,archetype:v.archetype,pursuing:!!v.pursuing,sideRoom:!!v.sideRoom,breach:!!v.breach,rushed:!!v.rushed,progress:v.progress,entered:v.entered,blocked:!!v.blocked})),paused,lang,muted};}};
