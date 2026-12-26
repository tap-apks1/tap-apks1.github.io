/* BONEWARD Online - Dialog Update
   EDIT URL JSON DI SINI (atau di assets/update.json via MT Manager):
   - JSONBin : https://api.jsonbin.io/v3/b/ID_BIN_KAMU/latest
   - Pastebin: https://pastebin.com/raw/KODE_PASTE_KAMU
   Selama URL masih berisi GANTI, dialog tidak akan muncul. */
(function(){
'use strict';
var CURRENT_VERSION='3.2';
var CURRENT_CODE=32;
var UPDATE_URL='https://pastebin.com/raw/pvuccUUd';
var checked=false;
var POLL_MS=30000; /* cek update tiap 30 detik selama main */
var resolvedUrl=UPDATE_URL;
var lastCheck=0;
var checking=false;
function isPlaceholder(u){return !u||/GANTI|example\.com|YOUR_/i.test(u);}
function cmpVer(a,b){
  var pa=String(a||'0').replace(/^v/i,'').split('.').map(function(x){return parseInt(x,10)||0;});
  var pb=String(b||'0').replace(/^v/i,'').split('.').map(function(x){return parseInt(x,10)||0;});
  for(var i=0;i<Math.max(pa.length,pb.length);i++){
    var d=(pa[i]||0)-(pb[i]||0); if(d)return d>0?1:-1;
  }
  return 0;
}
function unwrap(j){
  if(!j||typeof j!=='object')return null;
  if(j.record&&typeof j.record==='object')return j.record; /* JSONBin v3 */
  if(j.data&&typeof j.data==='object'&&!j.latestVersion)return j.data;
  return j;
}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

var blocked=false;
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,String(v));}catch(e){}}
function rememberMax(code,ver,info){
  var mc=parseInt(lsGet('bwMaxCode'),10)||0;
  if(code>mc)lsSet('bwMaxCode',code);
  if(ver&&cmpVer(ver,lsGet('bwMaxVer')||'0')>0)lsSet('bwMaxVer',ver);
  if(info&&(info.downloadUrl||info.url))lsSet('bwLastDownload',info.downloadUrl||info.url);
  if(info)lsSet('bwLastInfo',JSON.stringify(info));
}
function lastInfo(){try{return JSON.parse(lsGet('bwLastInfo')||'null');}catch(e){return null;}}
function blackBlock(info,reason){
  if(blocked)return; blocked=true;
  window.__bwBlocked=true;
  info=info||lastInfo()||{};
  if(!info.downloadUrl)info.downloadUrl=lsGet('bwLastDownload')||'';
  if(!info.latestVersion)info.latestVersion=lsGet('bwMaxVer')||'';
  /* hentikan audio game di belakang layar hitam */
  try{document.querySelectorAll('audio,video').forEach(function(a){a.pause();a.muted=true;});}catch(e){}
  showDialog(info);
  var ov=document.getElementById('bw-update-overlay');
  if(ov){ov.style.background='#000';ov.setAttribute('data-reason',reason||'downgrade');}
}
function localDowngradeCheck(){
  var mc=parseInt(lsGet('bwMaxCode'),10)||0;
  var mv=lsGet('bwMaxVer')||'0';
  /* Pernah jalan versi lebih baru, sekarang versi lebih lama = downgrade,
     langsung layar hitam walau offline. */
  if(mc>CURRENT_CODE||cmpVer(mv,CURRENT_VERSION)>0){blackBlock(null,'local-downgrade');return true;}
  rememberMax(CURRENT_CODE,CURRENT_VERSION,null);
  return false;
}
function nativeVersionCheck(){
  /* Bandingkan versi JS dengan versionCode asli APK (native).
     Modder edit CURRENT_CODE / manifest biar kelihatan baru = mismatch = hitam. */
  return fetchJson('https://localhost/__bw_version').then(function(v){
    if(v&&v.integrity===false){blackBlock(null,'anticheat-integrity');return true;}
    var nc=parseInt(v&&v.versionCode,10)||0;
    var nv=(v&&v.versionName)||'';
    if(nc&&nc!==CURRENT_CODE){blackBlock(null,'tamper-native-mismatch');return true;}
    if(nv&&cmpVer(nv,CURRENT_VERSION)!==0){blackBlock(null,'tamper-native-mismatch');return true;}
    return false;
  }).catch(function(){return false;});
}
function showDialog(info){
  var ex=document.getElementById('bw-update-overlay');
  if(ex){var b=document.getElementById('bw-upd-dl');var u=info.downloadUrl||info.url||info.link||'';
    if(b&&u)b.onclick=function(){window.open(u,'_blank');};return;}
  var latest=info.latestVersion||info.version||'';
  var code=parseInt(info.versionCode,10)||0;
  var log=info.changelog||info.notes||'';
  if(Array.isArray(log))log=log.map(function(x){return '• '+x;}).join('\n');
  var ov=document.createElement('div');
  ov.id='bw-update-overlay';
  ov.style.cssText='position:fixed;inset:0;z-index:999999;background:#000;display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;font-family:system-ui,Roboto,Arial,sans-serif;';
  ov.innerHTML=
   '<div style="position:relative;width:min(480px,94vw);max-height:88vh;overflow:auto;background:linear-gradient(160deg,#0b1d20,#071114);border:1.5px solid #14e0c8;border-radius:20px;padding:22px 20px 18px;color:#eafffb;box-shadow:0 18px 60px rgba(0,0,0,.65);box-sizing:border-box;">'
  +'<div style="font-size:12px;letter-spacing:2px;color:#ff5a4e;font-weight:800;">VERSI LAMA / DOWNGRADE TERDETEKSI</div>'
  +'<div style="font-size:24px;font-weight:900;margin:6px 0 2px;">'+esc(info.title||'BONEWARD Online')+'</div>'
  +'<div style="font-size:14px;color:#b9d8d3;">Versi kamu <b style="color:#fff;">v'+esc(CURRENT_VERSION)+'</b> &nbsp;→&nbsp; versi baru <b style="color:#14e0c8;">v'+esc(latest)+'</b>'+(code?' <span style="opacity:.7;">('+code+')</span>':'')+(info.size?' &nbsp;•&nbsp; '+esc(info.size):'')+'</div>'
  +(log?'<div style="margin-top:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.10);border-radius:14px;padding:12px 14px;font-size:14px;line-height:1.55;white-space:pre-wrap;">'+esc(log)+'</div>':'')
  +'<button id="bw-upd-dl" style="width:100%;margin-top:16px;padding:15px;border:0;border-radius:14px;background:#14e0c8;color:#04211d;font-size:16px;font-weight:900;letter-spacing:.5px;">DOWNLOAD UPDATE</button>'
  +'<div style="margin-top:10px;text-align:center;font-size:12px;color:#ffb4a2;">Layar dikunci hitam. Versi lama/downgrade tidak boleh main online. Update ke versi terbaru dulu.</div>'
  +'</div>';
  document.body.appendChild(ov);
  document.getElementById('bw-upd-dl').onclick=function(){
    var url=info.downloadUrl||info.url||info.link||'';
    if(url)window.open(url,'_blank');
  };
}
function fetchJson(url){
  var sep=url.indexOf('?')>=0?'&':'?';
  return fetch(url+sep+'t='+Date.now(),{cache:'no-store'})
    .then(function(r){if(!r.ok)throw new Error(r.status);return r.json();});
}
function check(url){
  url=url||resolvedUrl||UPDATE_URL;
  if(isPlaceholder(url)||checking)return Promise.resolve(null);
  checking=true; lastCheck=Date.now();
  /* Lewat proxy native https://localhost/__bw_update supaya tidak kena
     CORS Pastebin dan tidak dicegat 404 wrapper. Fallback fetch langsung. */
  return fetchJson('https://localhost/__bw_update')
    .catch(function(){return fetchJson(url);})
    .then(function(j){
      var info=unwrap(j); if(!info)return null;
      var latest=info.latestVersion||info.version||'0';
      var code=parseInt(info.versionCode,10)||0;
      var min=parseInt(info.minVersionCode,10)||0;
      rememberMax(Math.max(code,min),latest,info);
      if(min>CURRENT_CODE||code>CURRENT_CODE||cmpVer(latest,CURRENT_VERSION)>0)
        blackBlock(info,min>CURRENT_CODE?'below-min':'below-latest');
      return info;
    })
    .catch(function(){return null;}) /* offline / JSON salah: diam, game tetap jalan */
    .then(function(v){checking=false;return v;});
}
function checkThrottled(){
  if(Date.now()-lastCheck>5000)check();
}
function start(){
  if(checked)return; checked=true;
  if(localDowngradeCheck())return;
  nativeVersionCheck();
  /* URL bisa diganti tanpa rebuild lewat update.json (MT Manager) */
  var cands=['update.json','../../../../update.json','/update.json','/assets/update.json'];
  (function next(i){
    if(i>=cands.length){beginPolling();return;}
    fetch(cands[i]+'?t='+Date.now(),{cache:'no-store'})
      .then(function(r){return r.ok?r.json():null;})
      .then(function(cfg){
        if(cfg&&(cfg.updateUrl||cfg.url)){resolvedUrl=cfg.updateUrl||cfg.url;beginPolling();}
        else next(i+1);
      })
      .catch(function(){next(i+1);});
  })(0);
}
function beginPolling(){
  setTimeout(function(){check();},2000);
  /* Polling terus selama main: dialog muncul live di tengah game,
     bukan cuma pas buka game. */
  setInterval(function(){check();},POLL_MS);
  document.addEventListener('visibilitychange',function(){
    if(!document.hidden)checkThrottled();
  });
  window.addEventListener('focus',checkThrottled);
  window.addEventListener('online',checkThrottled);
}
window.BonewardUpdate={blocked:function(){return blocked;},check:check,currentVersion:CURRENT_VERSION,currentCode:CURRENT_CODE,show:showDialog,pollMs:POLL_MS,url:function(){return resolvedUrl;}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);
else start();
})();
