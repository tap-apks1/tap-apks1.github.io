// BONEWARD Online Co-op via MQTT public broker (EMQX). Host authoritative enemies.
(function(){
'use strict';
var BROKER='wss://broker.emqx.io:8084/mqtt';
var myId='p'+Math.random().toString(36).slice(2,9);
var ws=null,connected=false,room='',isHost=false,started=false,seq=1;
var remotes={},netEnemies={},nextNid=1,lastEnemySnap=0,lastEnemySnapAt=0;
var fireSeq=0,knifeSeq=0,kickSeq=0,grenSeq=0,reloadSeq=0,hurtTarget=null,flowFor='',flowAt=0;
var doorBaseline=null,doorHeard={}; // suara pintu spatial + anti dobel event MQTT vs watcher lokal
var remoteGrens=[],wasGround=true;
// Gerbang misi co-op: misi TIDAK dimulai/dikunci sebelum SEMUA pemain room masuk area misi.
var pendingMissions={},missionToastAt=0,missionReqAt=0,lateDoorToastAt=0;
// Kunci pagar misi: admitted = sudah di dalam area saat misi terkunci (tidak bisa keluar);
// pending = pemain baru join / respawn returning (boleh masuk sampai ketemu teman, lalu terkunci).
var missionLock={key:'',admitted:{},seen:{},enteredAt:{}};
// Respawn tim: mati -> balik ke titik asal lantai, SEMUA pintu terbuka sampai ketemu teman hidup.
var respawnSeq=0,myRespawn={phase:'',at:0,deadline:0,seq:0,floor:null,lastAliveAt:0};
// Lobby ROOM ONLINE: daftar room publik via retained presence MQTT.
// Host publish retained nexora/boneward/v1/lobby/<KODE> (refresh berkala);
// misi tamat/gagal -> retained dihapus (payload kosong) -> room hilang dari publik.
var lobbyRooms={},subscribedLobby=false,subscribedRoom='',keepAliveStarted=false;
var roomPublic=true,roomTitle='',lastPresenceAt=0,roomFinished=false,finishTimer=null;
var pendingJoin=null; // guest menunggu hello-ack host sebelum start (room selesai = tidak ada ack)
// Karakter pemain ASLI game: model badan + tekstur skin/cloth prosedural asli (drawBody type 'player'),
// warna asal dari viewmodel pemain asli (lengan COL.c, sarung tangan COL.h, celana tendangan, boot).
// Skin = varian outfit taktis manusia, jelas beda musuh (tanpa luka, mata menyala, mulut darah).
var SKINS=[
 {name:'Original Survivor',hex:'#2ee6c8',skin:[0.86,0.63,0.46],shirt:[0.24,0.27,0.21],pants:[0.22,0.22,0.25],vest:[0.16,0.17,0.15],hair:[0.16,0.11,0.07],glove:[0.20,0.17,0.14],boot:[0.18,0.15,0.12],eye:[0.1,0.08,0.08],accent:[0.04,0.82,0.74]},
 {name:'Crimson Ops',hex:'#ff4655',skin:[0.78,0.55,0.40],shirt:[0.38,0.14,0.16],pants:[0.14,0.14,0.16],vest:[0.12,0.10,0.11],hair:[0.08,0.06,0.05],glove:[0.16,0.13,0.12],boot:[0.14,0.12,0.11],eye:[0.1,0.08,0.08],accent:[0.85,0.16,0.22]},
 {name:'Golden Hunter',hex:'#ffd65a',skin:[0.62,0.42,0.28],shirt:[0.45,0.36,0.18],pants:[0.30,0.24,0.16],vest:[0.24,0.19,0.11],hair:[0.10,0.07,0.04],glove:[0.28,0.20,0.12],boot:[0.22,0.16,0.10],eye:[0.1,0.08,0.08],accent:[0.95,0.72,0.16]},
 {name:'Violet Phantom',hex:'#b26bff',skin:[0.88,0.68,0.55],shirt:[0.28,0.20,0.38],pants:[0.16,0.14,0.24],vest:[0.14,0.11,0.20],hair:[0.20,0.12,0.28],glove:[0.16,0.13,0.18],boot:[0.13,0.11,0.15],eye:[0.1,0.08,0.08],accent:[0.62,0.36,0.95]},
 {name:'Arctic White',hex:'#aee9ff',skin:[0.92,0.72,0.58],shirt:[0.72,0.76,0.80],pants:[0.42,0.50,0.60],vest:[0.36,0.42,0.48],hair:[0.45,0.32,0.18],glove:[0.30,0.34,0.38],boot:[0.24,0.27,0.30],eye:[0.1,0.08,0.08],accent:[0.45,0.85,1]},
 {name:'Jungle Ranger',hex:'#69e06b',skin:[0.55,0.38,0.25],shirt:[0.20,0.32,0.18],pants:[0.26,0.30,0.18],vest:[0.15,0.22,0.13],hair:[0.07,0.05,0.04],glove:[0.18,0.20,0.14],boot:[0.16,0.15,0.11],eye:[0.1,0.08,0.08],accent:[0.35,0.85,0.35]},
 {name:'Midnight Navy',hex:'#6b8cff',skin:[0.80,0.58,0.42],shirt:[0.14,0.20,0.36],pants:[0.10,0.12,0.20],vest:[0.09,0.11,0.18],hair:[0.06,0.06,0.08],glove:[0.12,0.13,0.16],boot:[0.10,0.11,0.13],eye:[0.1,0.08,0.08],accent:[0.35,0.55,1]},
 {name:'Sakura Pink',hex:'#ff8fc7',skin:[0.94,0.72,0.60],shirt:[0.62,0.34,0.44],pants:[0.55,0.50,0.55],vest:[0.34,0.22,0.28],hair:[0.30,0.16,0.22],glove:[0.30,0.22,0.26],boot:[0.24,0.18,0.20],eye:[0.1,0.08,0.08],accent:[1,0.50,0.78]}
];
function skinOf(i){i=parseInt(i,10);return SKINS[(i>=0&&i<SKINS.length)?i:0]}
function skinIdx(i){i=parseInt(i,10);return (i>=0&&i<SKINS.length)?i:0}
var mySkin=0;try{mySkin=skinIdx(localStorage.getItem('bwSkin'))}catch(e){}
function rgb(c){return 'rgb('+c.map(function(v){return Math.round(v*255)}).join(',')+')'}
function $(id){return document.getElementById(id)}
function encStr(s){var b=new TextEncoder().encode(s);return [b.length>>8,b.length&255].concat(Array.from(b))}
function remLen(n){var o=[];do{var d=n%128;n=(n/128)|0;if(n>0)d|=128;o.push(d)}while(n>0);return o}
function packet(type,body){return new Uint8Array([type].concat(remLen(body.length),body))}
function mqttConnect(cb){
  if(connected&&ws&&ws.readyState===1){subscribeLobby();if(room)subscribeRoom();cb&&cb();return;}
  if(ws&&ws.readyState===0){var iv=setInterval(function(){if(connected){clearInterval(iv);subscribeLobby();if(room)subscribeRoom();cb&&cb();}},200);
    setTimeout(function(){clearInterval(iv);},10000);return;}
  ws=new WebSocket(BROKER,'mqtt');ws.binaryType='arraybuffer';
  ws.onopen=function(){
    var vh=[0,4,77,81,84,84,4,2,0,60]; // MQTT 3.1.1 clean, keepalive 60
    ws.send(packet(0x10,vh.concat(encStr('nexora-bw-'+myId))));
  };
  ws.onmessage=function(ev){
    var buf=new Uint8Array(ev.data),i=0;
    while(i<buf.length){
      var type=buf[i++],mult=1,len=0,d;
      do{d=buf[i++];len+=(d&127)*mult;mult*=128}while(d&128);
      var body=buf.slice(i,i+len);i+=len;
      if(type===0x20){connected=true;subscribedLobby=false;subscribedRoom='';subscribeLobby();if(room)subscribeRoom();setStatus(room?('Terhubung broker. Room '+room+(isHost?' (HOST)':' (GUEST)')):'Terhubung broker. Daftar room publik dimuat.');cb&&cb();cb=null;}
      else if((type&0xf0)===0x30){
        var tl=(body[0]<<8)|body[1],topic=new TextDecoder().decode(body.slice(2,2+tl));
        var payload=new TextDecoder().decode(body.slice(2+tl));
        onMsg(topic,payload);
      }
    }
  };
  ws.onclose=function(){connected=false;subscribedLobby=false;subscribedRoom='';setStatus('Koneksi MQTT putus, menyambung lagi otomatis...');setTimeout(function(){mqttConnect(function(){subscribeLobby();if(isHost&&started)publishPresence(true);renderRoomList();});},1500);};
  ws.onerror=function(){setStatus('Gagal konek broker MQTT. Cek internet.');};
  if(!keepAliveStarted){keepAliveStarted=true;setInterval(function(){if(ws&&ws.readyState===1)ws.send(new Uint8Array([0xc0,0]))},25000);}
}
function subscribeTopics(topics){
  if(!connected||!ws||ws.readyState!==1||!topics.length)return;
  var body=[0,seq++&255];topics.forEach(function(t){body=body.concat(encStr(t),[0])});
  ws.send(packet(0x82,body));
}
function unsubscribeTopics(topics){
  if(!connected||!ws||ws.readyState!==1||!topics.length)return;
  var body=[0,seq++&255];topics.forEach(function(t){body=body.concat(encStr(t))});
  ws.send(packet(0xa2,body));
}
function roomTopics(code){var b='nexora/boneward/v1/'+code;
  return [b+'/p/+',b+'/e',b+'/dmg',b+'/hello',b+'/hurt',b+'/combat',b+'/act'];}
function subscribeRoom(){if(room&&subscribedRoom!==room){subscribeTopics(roomTopics(room));subscribedRoom=room;}}
function subscribeLobby(){if(!subscribedLobby&&connected){subscribeTopics(['nexora/boneward/v1/lobby/+']);subscribedLobby=true;}}
function base(){return 'nexora/boneward/v1/'+room}
function lobbyTopic(code){return 'nexora/boneward/v1/lobby/'+code}
function pubRaw(topic,text,retain){
  if(!connected||!ws||ws.readyState!==1)return;
  var payload=Array.from(new TextEncoder().encode(text));
  ws.send(packet(retain?0x31:0x30,encStr(topic).concat(payload)));
}
function pub(topic,obj,retain){pubRaw(topic,JSON.stringify(obj),retain);}
// Presence room (retained): publik tampil di daftar, privat hanya untuk cek kode.
// Refresh tiap 5 detik; daftar menyaring yang basi >25 detik (host disconnect).
function publishPresence(force){
  if(!isHost||!started||!room||roomFinished||!connected)return;
  var now=Date.now();if(!force&&now-lastPresenceAt<900)return;lastPresenceAt=now;
  var players=1;Object.values(remotes).forEach(function(r){if(now-(r.seen||0)<6000)players++;});
  var cleared=0,total=0;
  try{if(G&&G.L)G.L.rooms.forEach(function(rm){if(rm.type==='combat'||rm.type==='exit'){total++;if(rm.state==='cleared')cleared++;}});}catch(e){}
  pub(lobbyTopic(room),{id:myId,code:room,host:($('bwName')||{}).value||'Pemain',
    title:roomTitle||((($('bwName')||{}).value||'Pemain')+' Room'),public:roomPublic,
    players:players,floor:(typeof G!=='undefined'&&G&&G.run)?G.run.floor:1,
    cleared:cleared,total:total,state:'main',skin:mySkin,ts:now},true);
}
function deletePresence(code){if(!code)return;
  // broker publik EMQX tidak mengantar retained ke subscriber baru (terbukti tes),
  // jadi presence di-refresh berkala + sinyal selesai eksplisit untuk daftar yang sedang terbuka.
  pub(lobbyTopic(code),{id:myId,code:code,state:'selesai',public:false,ts:Date.now()});
  pubRaw(lobbyTopic(code),'',true);}
function onMsg(topic,payload){
  if(topic.indexOf('nexora/boneward/v1/lobby/')===0){
    var code=topic.split('/').pop();
    if(!payload){delete lobbyRooms[code];renderRoomList();return;} // room selesai/dihapus host
    var pr;try{pr=JSON.parse(payload)}catch(e){return}
    if(pr&&pr.code){if(pr.state==='selesai')delete lobbyRooms[pr.code];else lobbyRooms[pr.code]=pr;renderRoomList();}
    return;
  }
  var msg;try{msg=JSON.parse(payload)}catch(e){return}
  if(msg.id===myId)return;
  if(topic.indexOf('/p/')>0){
    var r=remotes[msg.id]||(remotes[msg.id]={}),now=Date.now();
    var fired=(msg.fc!=null&&r.fc!=null&&msg.fc!==r.fc),knifed=(msg.kc!=null&&r.kc!=null&&msg.kc!==r.kc);
    var kicked=(msg.kickc!=null&&r.kickc!=null&&msg.kickc!==r.kickc),grened=(msg.gc!=null&&r.gc!=null&&msg.gc!==r.gc);
    var pvx=msg.vx,pvz=msg.vz;
    if((pvx==null||pvz==null)&&r.tx!=null&&r.tAt){var dts=Math.max(0.03,(now-r.tAt)/1000);pvx=(msg.x-r.tx)/dts;pvz=(msg.z-r.tz)/dts;}
    var wasRet=!!r.ret;
    Object.assign(r,msg,{seen:now,tx:msg.x,tz:msg.z,ty:msg.y||0,tvy:msg.vy||0,tyaw:(msg.yaw!=null?msg.yaw:r.tyaw||0),tvx:pvx||0,tvz:pvz||0,tAt:now});
    if(r.dead||!(r.hp>0)){if(!r.deadSince)r.deadSince=now;}else r.deadSince=0;
    if(r.ret&&!wasRet){openAllDoors();teamToast((r.name||'Teman')+' respawn di titik asal — semua pintu dibuka sampai kalian ketemu lagi.');}
    if(!r.ret&&wasRet)relockCombatDoorsIfReady();
    if(fired&&msg.fc!==r.__fireSeen)remoteFire(r,msg); // fallback kalau event /act fire hilang
    if(knifed&&msg.kc!==r.__knifeSeen){r.__knifeSeen=msg.kc;if(r.avatar)r.avatar.__knifeT=0.35;
      if(typeof AU!=='undefined')AU.knifeAt(msg.x,msg.z);}
    if(kicked&&msg.kickc!==r.__kickSeen)remoteKick(r,msg);
    if(grened&&r.__grenSeen!==msg.gc){ // fallback kalau paket /act hilang (QoS0): granat kira-kira dari posisi+yaw/pitch
      var gyaw=msg.yaw||0,gpitch=Math.max(-1.2,Math.min(1.2,msg.pitch||0)),gcp=Math.cos(gpitch);
      var gfx=-Math.sin(gyaw)*gcp,gfy=Math.sin(gpitch),gfz=-Math.cos(gyaw)*gcp;
      spawnRemoteGren({id:msg.id,seq:msg.gc,kind:'hgren',x:msg.x+gfx*0.5,y:(msg.y||0)+1.55,z:msg.z+gfz*0.5,
        vx:gfx*15+(msg.vx||0)*0.5,vy:gfy*15+4,vz:gfz*15+(msg.vz||0)*0.5,grav:16,fuse:1.6,r:4.5,dmg:200});
    }
    updatePlayers();
  }
  else if(topic.endsWith('/e')&&!isHost&&started){applyEnemies(msg);}
  else if(topic.endsWith('/dmg')&&isHost){applyDamage(msg);}
  else if(topic.endsWith('/hello')){var hr=remotes[msg.id]||(remotes[msg.id]={});
    hr.id=msg.id;hr.name=msg.name||hr.name;hr.host=!!msg.host;hr.skin=msg.skin;hr.seen=Date.now();
    if(hr.hp==null)hr.hp=100;updatePlayers();setStatus((msg.name||'Pemain')+' masuk room '+room);
    if(isHost&&started&&!roomFinished){ // ack: room masih hidup, guest boleh start
      pub(base()+'/act',{id:myId,type:'hello-ack',to:msg.id,code:room,
        floor:(typeof G!=='undefined'&&G&&G.run)?G.run.floor:1,hostName:($('bwName')||{}).value||'Pemain'});
      publishPresence(true);
    }}
  else if(topic.endsWith('/hurt')&&started&&msg.to===myId){try{origHurt(msg.dmg,msg.fx,msg.fz);}catch(e){}}
  else if(topic.endsWith('/act')&&(started||pendingJoin)){
    if(msg.type==='hello-ack'&&pendingJoin&&msg.to===myId){confirmJoin(msg);return;}
    if(msg.type==='room-finish'){finishRoomLocal(msg.reason||'selesai',false);return;}
    if(!started)return;
    var rr=remotes[msg.id]||(remotes[msg.id]={seen:Date.now()});
    if(msg.type==='gren')spawnRemoteGren(msg);
    else if(msg.type==='fire'){if(msg.seq==null||rr.__fireSeen!==msg.seq)remoteFire(rr,msg);}
    else if(msg.type==='kick'){if(msg.seq==null||rr.__kickSeen!==msg.seq)remoteKick(rr,msg);}
    else if(msg.type==='knife'){if(msg.seq==null||rr.__knifeSeen!==msg.seq){rr.__knifeSeen=msg.seq;
      if(rr.avatar)rr.avatar.__knifeT=0.35;if(typeof AU!=='undefined'&&msg.x!=null)AU.knifeAt(msg.x,msg.z);}}
    else if(msg.type==='reload'){if(msg.seq==null||rr.__reloadSeen!==msg.seq){rr.__reloadSeen=msg.seq;
      if(typeof AU!=='undefined'&&msg.x!=null){AU.reloadAt('a',msg.x,msg.z);
        var rtok=msg.seq;setTimeout(function(){if(rr.__reloadSeen===rtok&&typeof AU!=='undefined')
          AU.reloadAt('b',rr.tx!=null?rr.tx:msg.x,rr.tz!=null?rr.tz:msg.z);},Math.max(250,(msg.dur||1.6)*550));}}}
    else if(msg.type==='door'){playDoorSfx(msg.door,msg.close,msg.x,msg.z,msg.floor);}
    else if(msg.type==='jump'){rr.ty=msg.y||0;rr.tvy=msg.vy||6.5;rr.tAt=Date.now();if(typeof AU!=='undefined'&&msg.x!=null)AU.jumpAt(msg.x,msg.z,0.95);
      if(rr.avatar)rr.avatar.ay=Math.max(rr.avatar.ay||0,msg.y||0);} // lompat langsung mulai, tidak nunggu smoothing
    else if(msg.type==='team-dead'||msg.type==='team-respawn'){rr.ret=1;rr.respawnSeq=msg.seq;rr.seen=Date.now();openAllDoors();
      teamToast((msg.name||rr.name||'Teman')+(msg.type==='team-dead'?' mati, respawn di titik asal':' sudah respawn di titik asal')+' — semua pintu dibuka sampai ketemu lagi.');}
    else if(msg.type==='team-reunited'){rr.ret=0;rr.seen=Date.now();relockCombatDoorsIfReady();
      teamToast('Tim sudah ketemu lagi — pintu misi dikunci, misi lanjut.');}
  }
  else if(topic.endsWith('/combat')&&started&&typeof G!=='undefined'&&G&&G.L){
    var rm=G.L.rooms[msg.room];
    if(rm&&(rm.type==='combat'||rm.type==='exit')&&(!G.run||msg.floor===G.run.floor)){
      if(msg.type==='start'&&!isHost){try{startMissionNow(rm);}catch(e){}} // host: semua sudah di dalam, mulai bareng instance yang sama
      else if(isHost){registerPendingMission(rm);hostCheckPendingMissions();} // guest siap di area: host cek semua pemain
    }
  }
}
function remoteFire(r,msg){
  if(msg.seq!=null)r.__fireSeen=msg.seq;else if(msg.fc!=null)r.__fireSeen=msg.fc;
  if(r.avatar)r.avatar.__fireT=0.12;
  try{
    if(!G||!G.P||!G.tracers)return;
    var dx=msg.x-G.P.x,dz=msg.z-G.P.z,dist=Math.hypot(dx,dz);
    var yaw=msg.yaw||0,pitch=Math.max(-1.2,Math.min(1.2,msg.pitch||0)),cp=Math.cos(pitch);
    var fx=-Math.sin(yaw)*cp,fy=Math.sin(pitch),fz=-Math.cos(yaw)*cp;
    var mx=msg.x+fx*0.7,my=(msg.y||0)+1.38+fy*0.7,mz=msg.z+fz*0.7;
    G.tracers.push({a:[mx,my,mz],b:[mx+fx*16,my+fy*16,mz+fz*16],life:0.07,max:0.07,c:msg.myth?[1,0.8,0.3]:[1,0.85,0.5],w:0.012});
    if(typeof AU!=='undefined'&&typeof WEAPONS!=='undefined'&&WEAPONS[msg.wid])AU.shotAt(WEAPONS[msg.wid].snd,msg.myth,msg.x,msg.z); // tembakan teman spatial: pan+redaman jarak
  }catch(e){}
}
function remoteKick(r,msg){
  if(r){if(msg.seq!=null)r.__kickSeen=msg.seq;else if(msg.kickc!=null)r.__kickSeen=msg.kickc;}
  if(r&&r.avatar)r.avatar.__kickT=0.32;
  try{var kx=(msg.x!=null?msg.x:(r?r.tx:0)),kz=(msg.z!=null?msg.z:(r?r.tz:0));
    if(typeof AU!=='undefined')AU.kickAt(kx,kz,!!msg.hit);}catch(e){}
}
// Suara pintu spatial sekali saja per transisi (watcher lokal + event MQTT teman anti dobel)
function playDoorSfx(doorId,close,x,z,floor){
  try{
    var key=(floor!=null?floor:(G&&G.run?G.run.floor:0))+':'+doorId+':'+(close?1:0),now=Date.now();
    if(doorHeard[key]&&now-doorHeard[key]<1800)return;
    var dkey='d:'+doorId;if(doorHeard[dkey]&&now-doorHeard[dkey]<900)return; // anti flap buka-tutup
    doorHeard[key]=now;doorHeard[dkey]=now;
    if(typeof AU!=='undefined'&&x!=null)AU.doorAt(!!close,x,z);
  }catch(e){}
}
// Watcher pintu: target berubah (misi mulai/selesai, pintu dibuka buat late-join/respawn, dikunci lagi)
// -> bunyi spatial dari posisi pintu + broadcast MQTT supaya teman yang simulasinya beda tetap dengar.
function watchDoors(){
  try{
    if(typeof G==='undefined'||!G||!G.L||!G.L.doors)return;
    var lvl=G.L;
    if(!doorBaseline||doorBaseline.lvl!==lvl){ // lantai baru: baseline tanpa bunyi
      doorBaseline={lvl:lvl,targets:lvl.doors.map(function(d){return d?d.target:0;})};return;
    }
    var changed=[];
    lvl.doors.forEach(function(d,i){
      if(!d)return;
      if(doorBaseline.targets[i]!==d.target){changed.push(d);doorBaseline.targets[i]=d.target;}
    });
    if(!changed.length||!started)return;
    changed.sort(function(a,b){
      var da=G.P?Math.hypot(a.bx-G.P.x,a.bz-G.P.z):0,db=G.P?Math.hypot(b.bx-G.P.x,b.bz-G.P.z):0;return da-db;});
    changed.slice(0,2).forEach(function(d){ // maks 2 pintu terdekat, tidak menumpuk keras
      playDoorSfx(d.id,d.target>0.5,d.bx,d.bz,G.run?G.run.floor:null);
      if(connected)pub(base()+'/act',{id:myId,type:'door',door:d.id,close:d.target>0.5,
        x:+d.bx.toFixed(2),z:+d.bz.toFixed(2),floor:G.run?G.run.floor:1});
    });
  }catch(e){}
}
// Granat teman: simulasi sendiri (bukan G.projs) supaya damage tidak dobel.
// Host yang menerima granat guest = damage asli (authoritative).
// Guest yang menerima granat host = visual saja (damage sudah dihitung host, musuh ikut snapshot).
function spawnRemoteGren(msg){
  var r=remotes[msg.id]||(remotes[msg.id]={seen:Date.now()});
  if(r.__grenSeen===msg.seq)return; // dedupe /act vs fallback posisi
  r.__grenSeen=msg.seq;
  if(r.avatar)r.avatar.__throwT=0.35;
  try{if(typeof AU!=='undefined')AU.pinAt(msg.x,msg.z);}catch(e){}
  remoteGrens.push({kind:msg.kind||'hgren',x:msg.x,y:msg.y,z:msg.z,vx:msg.vx,vy:msg.vy,vz:msg.vz,
    grav:msg.grav||16,fuse:(msg.fuse!=null?msg.fuse:1.6),life:(msg.life!=null?msg.life:10),
    r:msg.r||4.5,dmg:isHost?(msg.dmg||0):0,spin:0,cluster:!!msg.cluster,clusterDmg:isHost?(msg.dmg||0):0});
}
function updateRemoteGrens(dt){
  if(!remoteGrens.length||typeof G==='undefined'||!G.L)return;
  var Gc=(typeof CFG!=='undefined')?CFG.grenade:{bounce:0.45};
  for(var i=remoteGrens.length-1;i>=0;i--){
    var p=remoteGrens[i];p.fuse-=dt;p.life-=dt;p.spin+=dt*12;p.vy-=p.grav*dt;
    var nx=p.x+p.vx*dt,ny=p.y+p.vy*dt,nz=p.z+p.vz*dt,boom=false;
    var solid=function(x,z,y){try{return blocks(G.L,Math.floor(x),Math.floor(z))&&y<tileHeight(G.L,Math.floor(x),Math.floor(z));}catch(e){return false;}};
    if(p.kind==='hgren'){ // memantul seperti granat asli
      if(solid(nx,p.z,ny)){p.vx=-p.vx*Gc.bounce;nx=p.x;if(Math.abs(p.vx)>1&&typeof AU!=='undefined')AU.bounceAt(p.x,p.z,Math.abs(p.vx));}
      if(solid(nx,nz,ny)){p.vz=-p.vz*Gc.bounce;nz=p.z;if(Math.abs(p.vz)>1&&typeof AU!=='undefined')AU.bounceAt(p.x,p.z,Math.abs(p.vz));}
      if(ny<0.08){ny=0.08;if(p.vy<-1.5){if(typeof AU!=='undefined')AU.bounceAt(p.x,p.z,Math.abs(p.vy));p.vy=-p.vy*Gc.bounce;}else p.vy=0;
        p.vx*=Math.exp(-dt*4);p.vz*=Math.exp(-dt*4);}
      if(typeof CFG!=='undefined'&&ny>CFG.wallH-0.1){ny=CFG.wallH-0.1;p.vy=-Math.abs(p.vy)*Gc.bounce;}
      p.x=nx;p.y=ny;p.z=nz;
      boom=p.fuse<=0||p.life<=0;
      if(!boom&&G.enemies)for(var j=0;j<G.enemies.length;j++){var e=G.enemies[j];
        if(e&&!e.__remote&&!e.dead&&!e.idle&&Math.hypot(e.x-p.x,e.z-p.z)<(e.def?e.def.radius:0.4)+0.25&&p.y<1.9){boom=true;break;}}
    }else{ // grenade launcher / bomblet: meledak kena lantai/dinding/musuh
      boom=p.life<=0||ny<=0.05||solid(nx,nz,ny);
      if(!boom&&G.enemies)for(var j2=0;j2<G.enemies.length;j2++){var e2=G.enemies[j2];
        if(e2&&!e2.__remote&&!e2.dead&&!e2.idle&&Math.hypot(e2.x-nx,e2.z-nz)<(e2.def?e2.def.radius:0.4)+0.15&&ny<1.9){boom=true;break;}}
      p.x=nx;p.y=Math.max(0.05,ny);p.z=nz;
    }
    if(boom){
      remoteGrens.splice(i,1);
      try{explode(p.x,Math.max(0.3,p.y),p.z,p.r,p.dmg,true,p.kind==='bomblet'?0.7:1.4);}catch(e){}
      if(p.cluster&&typeof CFG!=='undefined'&&CFG.legend&&CFG.legend.clusternade){
        var C=CFG.legend.clusternade;
        for(var k=0;k<C.n;k++){var a=k/C.n*6.283+Math.random()*0.5;
          remoteGrens.push({kind:'bomblet',x:p.x,y:Math.max(0.5,p.y),z:p.z,vx:Math.cos(a)*4.5,vy:5,vz:Math.sin(a)*4.5,
            grav:14,fuse:2,life:2,r:C.r,dmg:p.clusterDmg*C.frac,spin:0,cluster:false,clusterDmg:0});}
      }
    }
  }
}
function drawRemoteGrens(D){
  for(var i=0;i<remoteGrens.length;i++){var p=remoteGrens[i];
    if(p.kind==='hgren'){
      D.ybox(p.x,p.y,p.z,0.07,0.09,0.07,p.spin,[0.3,0.36,0.24],0.05,TX.metal);
      var blink=Math.sin((typeof G!=='undefined'?G.time:0)*(p.fuse<0.6?40:14))>0;
      D.cube(p.x,p.y+0.1,p.z,0.025,0.02,0.025,blink?[1,0.25,0.1]:[0.3,0.05,0.05],blink?1:0.2,TX.glow);
    }else D.ybox(p.x,p.y,p.z,0.06,0.06,0.1,Math.atan2(p.vx,p.vz),[0.35,0.4,0.3],0.1,TX.metal);
  }
}
// ---- UI ----
var ui=document.createElement('div');
ui.innerHTML='<button id="bwBtn" style="position:fixed;right:12px;top:76px;z-index:9998;background:#0b2b26;color:#2ee6c8;border:2px solid #2ee6c8;border-radius:14px;padding:10px 14px;font-weight:800">ROOM ONLINE</button>'+
'<div id="bwPanel" style="display:none;position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.72);align-items:center;justify-content:center">'+
'<div style="width:min(94vw,470px);max-height:94vh;overflow-y:auto;background:#0d1514;border:2px solid #2ee6c8;border-radius:18px;padding:18px;color:#e8fff9;font-family:Arial">'+
'<div style="font-size:22px;font-weight:900;color:#2ee6c8">ROOM ONLINE</div>'+
'<div style="font-size:13px;opacity:.85;margin:6px 0 12px">Buat room sendiri atau masuk room publik buatan pemain lain. Semua spawn di area awal yang sama, misi tumpas musuh bareng. Misi tamat = room dihapus dari publik, semua balik ke lobi.</div>'+
'<label>Nama</label><input id="bwName" value="Yaku" style="width:100%;box-sizing:border-box;padding:11px;margin:4px 0 10px;border-radius:10px;border:1px solid #2ee6c8;background:#07100f;color:#fff">'+
'<label>Pilih Skin Karakter</label><div id="bwSkins" style="display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:5px 0 12px"></div>'+
'<div style="border-top:1px solid #2a3a37;padding-top:12px;font-weight:900;color:#2ee6c8">BUAT ROOM</div>'+
'<label>Nama Room</label><input id="bwTitle" maxlength="28" placeholder="Room Yaku" style="width:100%;box-sizing:border-box;padding:11px;margin:4px 0 8px;border-radius:10px;border:1px solid #2ee6c8;background:#07100f;color:#fff">'+
'<label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:2px 0 10px"><input id="bwPublic" type="checkbox" checked style="width:20px;height:20px">Room Publik (tampil di daftar, siapa saja bisa masuk)</label>'+
'<button id="bwCreate" style="width:100%;padding:13px;border-radius:12px;border:0;background:#2ee6c8;font-weight:900">BUAT ROOM</button>'+
'<div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #2a3a37;margin-top:14px;padding-top:12px"><span style="font-weight:900;color:#ffd65a">ROOM PUBLIK</span>'+
'<span style="padding:7px 12px;border-radius:9px;border:1px solid #2ee6c8;color:#2ee6c8;font-weight:800;font-size:12px">● LIVE OTOMATIS</span></div>'+
'<div id="bwRoomList" style="margin:8px 0 4px"></div>'+
'<div style="border-top:1px solid #2a3a37;margin-top:10px;padding-top:12px;font-weight:900;color:#9fe8ff">GABUNG PAKAI KODE</div>'+
'<div style="display:flex;gap:8px;margin-top:6px"><input id="bwRoom" maxlength="8" placeholder="KODE" style="flex:1;box-sizing:border-box;padding:11px;border-radius:10px;border:1px solid #2ee6c8;background:#07100f;color:#fff;text-transform:uppercase">'+
'<button id="bwJoin" style="flex:1;padding:11px;border-radius:12px;border:0;background:#ffd65a;font-weight:900">GABUNG</button></div>'+
'<button id="bwLeave" style="display:none;width:100%;margin-top:10px;padding:11px;border-radius:12px;border:0;background:#ff4655;color:#fff;font-weight:900">KELUAR ROOM</button>'+
'<button id="bwClose" style="width:100%;margin-top:8px;padding:11px;border-radius:12px;border:1px solid #557;background:transparent;color:#fff">Tutup</button>'+
'<div id="bwStatus" style="margin-top:12px;font-size:13px;color:#9fe8ff">Belum terhubung.</div>'+
'<div id="bwPlayers" style="margin-top:6px;font-size:13px"></div></div></div>'+
'<div id="bwHud" style="display:none;position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:9997;background:rgba(0,0,0,.55);color:#2ee6c8;padding:5px 12px;border-radius:99px;font:700 13px Arial"></div>';
document.body.appendChild(ui);
function setStatus(s){var e=$('bwStatus');if(e)e.textContent=s;var h=$('bwHud');if(h&&started){h.style.display='block';h.textContent='ROOM '+room+' · '+(isHost?'HOST':'GUEST')+' · '+s;}}
function updatePlayers(){
  var names=Object.values(remotes).filter(function(r){return Date.now()-r.seen<6000}).map(function(r){return (r.name||r.id)+' ('+skinOf(r.skin).name+')'});
  var e=$('bwPlayers');if(e)e.textContent='Pemain lain: '+(names.join(', ')||'-');
  if(started)setStatus('Pemain: '+(names.length+1));
}
$('bwBtn').onclick=function(){$('bwPanel').style.display='flex';renderRoomList();
  mqttConnect(function(){subscribeLobby();renderRoomList();});};
$('bwClose').onclick=function(){$('bwPanel').style.display='none';};
function randRoom(){var A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',s='';for(var i=0;i<5;i++)s+=A[Math.floor(Math.random()*A.length)];return s}

// Preview skin: karakter pemain ASLI digambar detail (proporsi model game, tekstur skin/cloth
// prosedural seperti atlas asli, rompi, sarung tangan, boot, senjata), bukan ikon warna flat.
function drawSkinPreview(cv,sk){
  var x=cv.getContext('2d'),W=cv.width,H=cv.height;
  function C(c,k){k=k==null?1:k;return 'rgb('+c.map(function(v){return Math.max(0,Math.min(255,Math.round(v*255*k)))}).join(',')+')';}
  var seed=90210;function rnd(){seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;}
  function tex(px,py,w,h,c,kind){ // tekstur prosedural mirip tile skin(6)/cloth(7) atlas asli
    x.fillStyle=C(c);x.fillRect(px,py,w,h);
    for(var i=0;i<w*h/7;i++){var n=rnd(),v=kind==='skin'?(n>0.82?0.72:0.92+n*0.16):(n<0.18?0.62:0.85+n*0.3);
      x.fillStyle=C(c,v);x.fillRect(px+Math.floor(rnd()*w),py+Math.floor(rnd()*h),2,2);}
    x.fillStyle='rgba(255,255,255,.14)';x.fillRect(px,py,Math.max(2,w*0.16),h); // cahaya kiri
    x.fillStyle='rgba(0,0,0,.28)';x.fillRect(px+w-Math.max(2,w*0.2),py,Math.max(2,w*0.2),h); // bayangan kanan
  }
  function box(px,py,w,h,c,kind){tex(px,py,w,h,c,kind||'cloth');x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=1;x.strokeRect(px+.5,py+.5,w-1,h-1);}
  // latar studio premium + bayangan lantai
  var g=x.createRadialGradient(W/2,H*0.42,6,W/2,H*0.5,W*0.75);
  g.addColorStop(0,'rgba(255,255,255,.20)');g.addColorStop(1,'rgba(0,0,0,.25)');
  x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.ellipse(W/2,H-7,W*0.34,6,0,0,7);x.fill();
  var cx=W/2;
  // kaki celana + boot asli
  box(cx-17,76,14,32,sk.pants);box(cx+3,76,14,32,sk.pants);
  box(cx-18,106,16,9,sk.boot);box(cx+2,106,16,9,sk.boot);
  x.fillStyle='rgba(0,0,0,.35)';x.fillRect(cx-18,113,16,2);x.fillRect(cx+2,113,16,2);
  // lengan baju asli miring memegang senjata
  x.save();x.translate(cx-20,42);x.rotate(0.5);box(-6,0,12,30,sk.shirt);x.restore();
  x.save();x.translate(cx+20,42);x.rotate(-0.55);box(-6,0,12,30,sk.shirt);x.restore();
  // torso shirt + rompi taktis + kantong + aksen
  box(cx-19,38,38,42,sk.shirt);
  box(cx-16,42,32,34,sk.vest);
  box(cx-13,58,10,12,sk.vest);box(cx+3,58,10,12,sk.vest);
  x.fillStyle=C(sk.accent);x.fillRect(cx-16,44,32,3);
  x.fillStyle='rgba(0,0,0,.4)';x.fillRect(cx-1,42,2,34);
  // senjata asli (metal/kayu) diagonal di depan + sarung tangan COL.h
  x.save();x.translate(cx+2,66);x.rotate(-0.28);
  box(-30,-4,52,7,[0.24,0.24,0.26]);box(14,-3,20,5,[0.46,0.47,0.5]);box(-12,3,7,13,[0.24,0.24,0.26]);
  box(2,3,16,6,[0.46,0.27,0.13]);x.fillStyle='#ff3b30';x.fillRect(6,-9,3,3);x.restore();
  box(cx-24,64,11,11,sk.glove);box(cx+13,58,11,11,sk.glove);
  // leher + kepala kulit asli + rambut + wajah manusia
  box(cx-6,32,12,8,sk.skin,'skin');
  box(cx-13,6,26,28,sk.skin,'skin');
  box(cx-14,3,28,10,sk.hair);box(cx-14,3,5,18,sk.hair);box(cx+9,3,5,18,sk.hair);
  x.fillStyle=C(sk.hair);x.fillRect(cx-10,17,7,2);x.fillRect(cx+3,17,7,2); // alis
  x.fillStyle='#f2f2ee';x.fillRect(cx-9,20,6,4);x.fillRect(cx+3,20,6,4);
  x.fillStyle='#14100e';x.fillRect(cx-7,21,3,3);x.fillRect(cx+5,21,3,3); // pupil
  x.fillStyle=C(sk.skin,0.82);x.fillRect(cx-1,24,3,5); // hidung
  x.fillStyle='rgba(120,65,50,.9)';x.fillRect(cx-4,31,8,2); // mulut normal
}
function renderSkins(){
  var box=$('bwSkins');if(!box)return;box.innerHTML='';
  SKINS.forEach(function(sk,i){
    var b=document.createElement('button');var sel=i===mySkin;
    b.style.cssText='position:relative;padding:7px 2px 6px;border-radius:12px;cursor:pointer;color:#e8fff9;background:'+(sel?'rgba(46,230,200,.16)':'#0a100f')+';border:2px solid '+(sel?sk.hex:'#2a3a37')+';box-shadow:'+(sel?'0 0 12px '+sk.hex:'none');
    b.innerHTML='<canvas width="96" height="120" style="width:100%;height:auto;display:block;border-radius:8px"></canvas>'+
      '<div style="font-size:10px;font-weight:800;margin-top:4px;line-height:1.15">'+sk.name+'</div>'+(sel?'<div style="position:absolute;top:2px;right:5px;color:'+sk.hex+';font-weight:900">✓</div>':'');
    try{drawSkinPreview(b.querySelector('canvas'),sk);}catch(e){}
    b.onclick=function(){mySkin=i;try{localStorage.setItem('bwSkin',String(i))}catch(e){}renderSkins();
setStatus('Skin dipilih: '+sk.name+'. Teman di room akan melihat skin ini.');};
    box.appendChild(b);
  });
}
renderSkins();
try{var sn=localStorage.getItem('bwName');if(sn)$('bwName').value=sn;var sr=localStorage.getItem('bwRoom');if(sr)$('bwRoom').value=sr;var st=localStorage.getItem('bwTitle');if(st&&$('bwTitle'))$('bwTitle').value=st;}catch(e){}
$('bwCreate').onclick=function(){startOnline(true)};
$('bwJoin').onclick=function(){startOnline(false)};
$('bwLeave').onclick=function(){leaveRoom(true);};
function escHtml(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function freshRooms(){
  var now=Date.now();
  return Object.values(lobbyRooms).filter(function(r){
    return r&&r.public&&r.state!=='selesai'&&now-(r.ts||0)<25000;})
    .sort(function(a,b){return (b.ts||0)-(a.ts||0);});
}
function renderRoomList(){
  var box=$('bwRoomList');if(!box)return;
  var list=freshRooms();
  if(!list.length){box.innerHTML='<div style="font-size:13px;opacity:.75;padding:8px 0">Belum ada room publik. Daftar update otomatis — buat room pertamamu biar langsung tampil di sini.</div>';return;}
  box.innerHTML='';
  list.forEach(function(r){
    var mine=r.id===myId;
    var d=document.createElement('div');
    d.style.cssText='display:flex;gap:8px;align-items:center;background:#0a100f;border:1px solid '+(mine?'#2ee6c8':'#2a3a37')+';border-radius:12px;padding:9px 10px;margin:6px 0';
    d.innerHTML='<div style="flex:1;min-width:0"><div style="font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+escHtml(r.title||'Room')+(mine?' (room kamu)':'')+'</div>'+
      '<div style="font-size:12px;opacity:.85">Host '+escHtml(r.host||'Pemain')+' · Kode '+escHtml(r.code)+' · '+(r.players||1)+' pemain · Lantai '+(r.floor||1)+
      (r.total?(' · Misi '+(r.cleared||0)+'/'+r.total):'')+'</div></div>';
    var b=document.createElement('button');
    b.textContent=mine?'KAMU':'MASUK';b.disabled=mine;
    b.style.cssText='padding:10px 13px;border-radius:10px;border:0;font-weight:900;background:'+(mine?'#33504a':'#ffd65a')+';color:'+(mine?'#9fe8ff':'#111');
    b.onclick=function(){$('bwRoom').value=r.code;startOnline(false,r.code);};
    d.appendChild(b);box.appendChild(d);
  });
}
function savePrefs(){
  try{localStorage.setItem('bwName',$('bwName').value||'Pemain');
    localStorage.setItem('bwRoom',room);localStorage.setItem('bwSkin',String(mySkin));
    localStorage.setItem('bwTitle',roomTitle);}catch(e){}
}
function startOnline(host,joinCode){
  if(started){setStatus('Kamu sudah di room '+room+'. Keluar dulu kalau mau pindah room.');return;}
  roomFinished=false;
  if(host){
    room=randRoom();
    var guard=0;while(lobbyRooms[room]&&Date.now()-(lobbyRooms[room].ts||0)<25000&&guard++<20)room=randRoom();
    roomPublic=!!($('bwPublic')&&$('bwPublic').checked);
    roomTitle=(($('bwTitle')||{}).value||'').trim().slice(0,28)||((($('bwName')||{}).value||'Pemain')+' Room');
    isHost=true;$('bwRoom').value=room;savePrefs();
    setStatus('Membuat room '+(roomPublic?'publik':'privat')+' '+room+'...');
    mqttConnect(function(){
      subscribeRoom();started=true;$('bwPanel').style.display='none';$('bwLeave').style.display='block';
      pub(base()+'/hello',{id:myId,name:$('bwName').value||'Pemain',host:true,skin:mySkin});
      try{startRun(room,'normal');applySpawnSpacing();setTimeout(applySpawnSpacing,700); // seed sama, posisi diberi jarak
        setTimeout(function(){try{if(G.state==='intro')beginPlay();}catch(e){}},900);
      }catch(e){setStatus('Gagal start game: '+e.message);}
      publishPresence(true);setTimeout(function(){publishPresence(true);},300);
      setTimeout(function(){publishPresence(true);},1000);
      setStatus('Room '+room+(roomPublic?' publik langsung tampil di daftar ROOM ONLINE.':' privat, bagikan kode ini ke teman.'));
    });
    return;
  }
  // GABUNG: langsung masuk. Hanya ditolak kalau room benar-benar sudah
  // selesai/dihapus (presence state 'selesai'). Presence yang belum tiba /
  // host sedang gameplay BUKAN alasan menolak: hello dikirim ulang berkala
  // dan posisi tersinkron lewat paket /p/ begitu host menerima.
  room=String(joinCode||($('bwRoom').value||'')).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
  if(!room){setStatus('Isi kode room dulu, atau pilih dari daftar room publik.');return;}
  $('bwRoom').value=room;isHost=false;savePrefs();
  var known=lobbyRooms[room];
  if(known&&known.state==='selesai'){
    delete lobbyRooms[room];renderRoomList();
    setStatus('Room '+room+' sudah selesai dan dihapus. Pilih room lain di daftar publik.');
    return;
  }
  setStatus('Masuk room '+room+'...');
  mqttConnect(function(){
    subscribeLobby();subscribeRoom();
    pendingJoin={code:room,at:Date.now()};
    var pr=lobbyRooms[room];
    pub(base()+'/hello',{id:myId,name:$('bwName').value||'Pemain',host:false,skin:mySkin});
    confirmJoin({floor:(pr&&pr.floor)||1,hostName:(pr&&pr.host)||'Pemain'});
    // hello ulang sampai host kelihatan (host bisa saja baru selesai loading)
    var helloTries=0,helloIv=setInterval(function(){
      helloTries++;
      if(!started||roomFinished||helloTries>25||Object.values(remotes).some(function(r){return r.host&&Date.now()-(r.seen||0)<6000;})){clearInterval(helloIv);return;}
      pub(base()+'/hello',{id:myId,name:$('bwName').value||'Pemain',host:false,skin:mySkin});
    },800);
  });
}
function confirmJoin(msg){
  if(!pendingJoin||pendingJoin.code!==room)return;
  pendingJoin=null;started=true;roomFinished=false;
  $('bwPanel').style.display='none';$('bwLeave').style.display='block';
  pub(base()+'/hello',{id:myId,name:$('bwName').value||'Pemain',host:false,skin:mySkin});
  try{
    startRun(room,'normal');applySpawnSpacing();setTimeout(applySpawnSpacing,700);
    if(msg.floor&&msg.floor>1)setTimeout(function(){try{enterFloor(msg.floor);applySpawnSpacing(true);}catch(e){}},300);
    setTimeout(function(){try{if(G.state==='intro')beginPlay();}catch(e){}},1100);
  }catch(e){setStatus('Gagal start game: '+e.message);}
  setStatus('Masuk room '+room+' · host '+(msg.hostName||'Pemain')+' · skin '+skinOf(mySkin).name+'.');
}
// Misi habis (tamat/gagal) atau host menutup: room dihapus dari publik,
// SEMUA pemain balik ke lobi game asli (title).
function finishRoomLocal(reason,announce){
  if(roomFinished)return;roomFinished=true;
  var code=room,wasHost=isHost;
  if(announce&&code)pub(base()+'/act',{id:myId,type:'room-finish',reason:reason});
  if(wasHost&&code)deletePresence(code);
  delete lobbyRooms[code];
  var text=reason==='tamat'?'Misi tamat! Room '+code+' selesai dan dihapus dari publik. Semua balik ke lobi.'
    :reason==='gagal'?'Tim habis. Room '+code+' selesai dan dihapus dari publik. Semua balik ke lobi.'
    :'Room '+code+' ditutup host dan dihapus dari publik. Semua balik ke lobi.';
  setTimeout(function(){leaveRoom(false);try{if(typeof UI!=='undefined'&&UI.toast)UI.toast(text,'gold',4);}catch(e){}
    setStatus(text);renderRoomList();},(reason==='tamat'||reason==='gagal')?3500:600);
}
function leaveRoom(manual){
  var code=room;
  if(manual&&started&&isHost){finishRoomLocal('ditutup',true);return;}
  if(manual&&started)pub(base()+'/act',{id:myId,type:'leave',name:($('bwName')||{}).value||'Pemain'});
  if(code)unsubscribeTopics(roomTopics(code));
  subscribedRoom='';started=false;isHost=false;room='';pendingJoin=null;roomFinished=false;
  pendingMissions={};netEnemies={};remoteGrens=[];
  Object.values(remotes).forEach(function(r){
    if(r.label)r.label.style.display='none';
    try{if(r.avatar&&G.enemies.includes(r.avatar))G.enemies.splice(G.enemies.indexOf(r.avatar),1);}catch(e){}
  });
  remotes={};myRespawn.phase='';
  var hud=$('bwHud');if(hud)hud.style.display='none';
  var lv=$('bwLeave');if(lv)lv.style.display='none';
  try{quitToTitle();}catch(e){try{UI.show('title');}catch(err){}}
  subscribeLobby();renderRoomList();
  if(manual)setStatus('Keluar room. Kamu di lobi, pilih atau buat room lagi.');
}
// ---- hooks ----
var origSpawn=window.spawnEnemy,origDamage=window.damageEnemy,origStartCombat=window.startCombat;
window.spawnEnemy=function(type,x,z,roomObj,opts){
  if(started&&!isHost&&!window.__bwFromNet){
    // guest: musuh datang dari snapshot host
    return {type:type,x:x,z:z,room:roomObj,def:ENEMIES[type],hp:1,maxHp:1,idle:true,dead:true,deathT:-1,rise:1,face:0,scale:1,moveAmt:0,ph:0,seed:0,J:new Float32Array(42),aff:null};
  }
  var e=origSpawn(type,x,z,roomObj,opts||{});
  if(started&&isHost&&e&&!e.idle)e.__nid=nextNid++;
  return e;
};
window.damageEnemy=function(e,dmg,o){
  if(started&&!isHost&&e&&e.__nid&&dmg>0){
    pub(base()+'/dmg',{id:myId,nid:e.__nid,dmg:dmg,head:!!(o&&o.head)});
    // guest: feedback lokal saja, kematian diputuskan host lewat snapshot
    var local=Math.min(dmg,Math.max(0,(e.hp||1)-1));
    if(local<=0){e.flash=0.05;return;}
    return origDamage(e,local,o);
  }
  return origDamage(e,dmg,o);
};
// ---- gerbang misi: tunggu semua pemain masuk area, pintu tetap terbuka ----
function missionKey(roomIdx,floor){return floor+':'+roomIdx;}
function roomPlayers(){
  var list=[{id:myId,name:($('bwName')||{}).value||'Pemain',x:(typeof G!=='undefined'&&G&&G.P)?G.P.x:null,z:(typeof G!=='undefined'&&G&&G.P)?G.P.z:null,
    floor:(typeof G!=='undefined'&&G&&G.run)?G.run.floor:null,dead:!!(typeof G!=='undefined'&&G&&G.P&&(G.P.dead||!(G.P.hp>0))),ret:!!myRespawn.phase&&myRespawn.phase!=='wipe',host:isHost,self:true}];
  Object.values(remotes).forEach(function(r){
    if(Date.now()-(r.seen||0)>6000)return; // disconnect lama: jangan softlock misi
    list.push({id:r.id,name:r.name||'Pemain',x:(r.tx!=null?r.tx:r.x),z:(r.tz!=null?r.tz:r.z),
      floor:(r.floor!=null?r.floor:null),dead:!!(r.dead||!(r.hp>0)),ret:!!r.ret,host:!!r.host,self:false});
  });
  return list.filter(function(pl){return !pl.dead;});
}
function insideMission(roomObj,pl){
  if(!roomObj||pl.x==null||pl.z==null)return false;
  if(pl.floor!=null&&typeof G!=='undefined'&&G&&G.run&&pl.floor!==G.run.floor)return false;
  return pl.x>roomObj.x0+0.05&&pl.x<roomObj.x1-0.05&&pl.z>roomObj.z0+0.05&&pl.z<roomObj.z1-0.05; // margin kecil: nempel pagar tetap DI DALAM (margin 0.4 lama bikin pintu dibuka lagi -> tembus)
}
function missionReadyInfo(roomObj){
  var players=roomPlayers(),inside=players.filter(function(pl){return insideMission(roomObj,pl);});
  return {players:players,inside:inside,waiting:players.filter(function(pl){return !insideMission(roomObj,pl);}),
    all:players.length>0&&inside.length===players.length};
}
function openMissionDoors(roomObj){
  try{(roomObj.doors||[]).forEach(function(id){if(G.L.doors[id])G.L.doors[id].target=0;});G.flowDirty=true;}catch(e){}
}
function deepInsideMission(roomObj,pl){
  if(!roomObj||!pl||pl.x==null||pl.z==null)return false;
  if(pl.floor!=null&&typeof G!=='undefined'&&G&&G.run&&pl.floor!==G.run.floor)return false;
  return pl.x>roomObj.x0+0.2&&pl.x<roomObj.x1-0.2&&pl.z>roomObj.z0+0.2&&pl.z<roomObj.z1-0.2;
}
function nearMission(roomObj,pl,pad){
  if(!roomObj||!pl||pl.x==null||pl.z==null)return false;
  if(pl.floor!=null&&typeof G!=='undefined'&&G&&G.run&&pl.floor!==G.run.floor)return false;
  return pl.x>roomObj.x0-pad&&pl.x<roomObj.x1+pad&&pl.z>roomObj.z0-pad&&pl.z<roomObj.z1+pad;
}
function inMissionDoorway(roomObj,pl){
  if(!roomObj||!pl||pl.x==null||typeof G==='undefined'||!G||!G.L)return false;
  return (roomObj.doors||[]).some(function(id){var d=G.L.doors[id];if(!d)return false;
    return d.horiz?(Math.abs(pl.x-d.bx)<1.4&&Math.abs(pl.z-d.bz)<2.4)
                  :(Math.abs(pl.z-d.bz)<1.4&&Math.abs(pl.x-d.bx)<2.4);});
}
function lockMissionDoorsSolid(roomObj){
  try{(roomObj.doors||[]).forEach(function(id){var d=G.L.doors[id];if(d){d.target=1;
    // solid SEKARANG juga (blocks() asli baru solid di closed>0.5, animasi 0,33 dtk = celah tembus)
    if(d.closed<0.51)d.closed=0.51;}});G.flowDirty=true;}catch(e){}
}
// Refresh status admitted/pending. Return {players,pending,admitted}.
function refreshMissionLock(roomObj){
  var out={players:[],pending:[],admitted:[]};
  if(!roomObj||typeof G==='undefined'||!G||!G.L||!G.run)return out;
  var key=missionKey(G.L.rooms.indexOf(roomObj),G.run.floor);
  if(missionLock.key!==key)missionLock={key:key,admitted:{},seen:{},enteredAt:{}};
  var now=Date.now(),players=roomPlayers();out.players=players;
  players.forEach(function(pl){
    if(pl.ret){delete missionLock.admitted[pl.id];delete missionLock.enteredAt[pl.id];} // respawn: pending masuk lagi
    else if(missionLock.admitted[pl.id]&&(!insideMission(roomObj,pl)&&!inMissionDoorway(roomObj,pl))){
      delete missionLock.admitted[pl.id];delete missionLock.enteredAt[pl.id]; // benar-benar di luar: harus masuk lagi
    }
    if(!pl.ret&&deepInsideMission(roomObj,pl)){
      if(missionLock.admitted[pl.id]){/* sudah terkunci di dalam */}
      else if(!missionLock.seen[pl.id])missionLock.admitted[pl.id]=1; // ada di dalam sejak misi mulai
      else{
        // pemain baru/respawn yang baru masuk: terkunci setelah ketemu teman di dalam
        if(!missionLock.enteredAt[pl.id])missionLock.enteredAt[pl.id]=now;
        var met=players.some(function(o){return o.id!==pl.id&&missionLock.admitted[o.id]&&o.x!=null&&Math.hypot(o.x-pl.x,o.z-pl.z)<=5;});
        if(met||now-missionLock.enteredAt[pl.id]>8000||players.length<=1)missionLock.admitted[pl.id]=1;
      }
    }else if(!deepInsideMission(roomObj,pl))delete missionLock.enteredAt[pl.id];
    missionLock.seen[pl.id]=1;
    if(missionLock.admitted[pl.id])out.admitted.push(pl);else out.pending.push(pl);
  });
  return out;
}
// Barrier satu arah pagar misi, dipanggil tiap frame setelah updatePlayer.
// Pemain admitted / yang sudah masuk interior: badan DIJEPIT di dalam ruangan,
// walau visual pagar terbuka untuk pemain pending yang mau masuk.
function enforceMissionBarrier(prev){
  try{
    if(!started||typeof G==='undefined'||!G||!G.P||!G.L||!G.combatRoom||G.combatRoom.state!=='combat')return;
    var rm=G.combatRoom,P=G.P,info=refreshMissionLock(rm);
    var me={id:myId,x:P.x,z:P.z,floor:G.run?G.run.floor:null};
    var wasInside=prev&&prev.x>rm.x0-0.05&&prev.x<rm.x1+0.05&&prev.z>rm.z0-0.05&&prev.z<rm.z1+0.05;
    var lockedIn=!!missionLock.admitted[myId]||wasInside||deepInsideMission(rm,me);
    if(lockedIn&&nearMission(rm,me,2.3)){
      var r=(typeof CFG!=='undefined'&&CFG.player&&CFG.player.radius)?CFG.player.radius:0.35;
      var nx=Math.max(rm.x0+r,Math.min(rm.x1-r,P.x)),nz=Math.max(rm.z0+r,Math.min(rm.z1-r,P.z));
      if(nx!==P.x){P.x=nx;P.vx=0;}
      if(nz!==P.z){P.z=nz;P.vz=0;}
    }
    // visual pagar: terbuka hanya kalau ada pemain pending yang belum masuk/ketemu
    if(info.pending.length)openMissionDoors(rm);else lockMissionDoorsSolid(rm);
  }catch(e){}
}
// ---- respawn tim co-op ----
function teamToast(text){
  try{if(typeof UI!=='undefined'&&UI.toast)UI.toast(text,'info',3);}catch(e){}
  setStatus(text);
}
function openAllDoors(){
  try{if(typeof G!=='undefined'&&G&&G.L&&G.L.doors){G.L.doors.forEach(function(d){if(d)d.target=0;});G.flowDirty=true;}}catch(e){}
}
function aliveTeammates(){
  var now=Date.now(),list=[];
  Object.values(remotes).forEach(function(r){
    if(now-(r.seen||0)>6000||r.dead||!(r.hp>0))return;
    list.push(r);
  });
  return list;
}
function teammateCanCover(){
  // teman hidup, atau teman yang juga sedang proses respawn (mati berurutan bukan team wipe)
  var now=Date.now(),ok=false;
  Object.values(remotes).forEach(function(r){
    if(now-(r.seen||0)>6000)return;
    if((!r.dead&&r.hp>0)||r.ret)ok=true;
  });
  return ok;
}
function anyRemoteSeen(){
  var now=Date.now(),ok=false;
  Object.values(remotes).forEach(function(r){if(now-(r.seen||0)<=6000)ok=true;});
  return ok;
}
function anyTeamReturning(){
  if(myRespawn.phase&&myRespawn.phase!=='wipe')return true;
  var now=Date.now(),ok=false;
  Object.values(remotes).forEach(function(r){
    if(now-(r.seen||0)>6000)return;
    if(r.ret)ok=true;
    else if((r.dead||!(r.hp>0))&&r.deadSince&&now-r.deadSince<10000)ok=true; // baru mati, respawn-nya menyusul
  });
  return ok;
}
function relockCombatDoorsIfReady(){
  try{
    if(typeof G==='undefined'||!G||!G.L||!G.combatRoom||G.combatRoom.state!=='combat')return false;
    var info=refreshMissionLock(G.combatRoom);
    if(info.pending.length){openMissionDoors(G.combatRoom);return false;} // pemain baru/respawn belum masuk+ketemu
    lockMissionDoorsSolid(G.combatRoom);
    return true;
  }catch(e){return false;}
}

// Spawn melingkar seperti gambar: 8 titik mengelilingi titik asal, semua
// menghadap ke tengah, jadi tiap pemain langsung melihat pemain lain di
// frame kamera (tidak dikira hilang). Slot dipilih sejauh mungkin dari
// pemain yang sudah ada di lingkaran: 2 pemain = berhadapan, 3 = segitiga,
// 4 = segi empat, dst.
var spawnCircleAt={floor:null,at:0,x:0,z:0};
function spawnSlotOffset(origin){
 if(!origin)return origin;
 var R=2.4,N=8;
 var occ=Object.values(remotes||{}).filter(function(r){return Date.now()-(r.seen||0)<8000&&isFinite(r.x)&&isFinite(r.z)&&Math.hypot(r.x-origin.x,r.z-origin.z)<6;});
 var room=origin.room;
 var rot=0;for(var h=0;h<String(myId).length;h++)rot=(rot*31+String(myId).charCodeAt(h))%N;
 var best=null;
 for(var n=0;n<N;n++){var i=(rot+n)%N;var a=i*Math.PI*2/N;
  var dx=Math.sin(a)*R,dz=-Math.cos(a)*R;
  var x=origin.x+dx,z=origin.z+dz;
  if(room&&!(x>room.x0+1&&x<room.x1-1&&z>room.z0+1&&z<room.z1-1))continue;
  var minD=1e9;
  for(var k=0;k<occ.length;k++)minD=Math.min(minD,Math.hypot(occ[k].x-x,occ[k].z-z));
  if(minD<1.4)continue; // titik sudah dipakai pemain lain
  // yaw menghadap tengah: forward game = (-sin yaw,-cos yaw) menuju (-dx,-dz)
  var cand={x:x,z:z,room:room,slot:i,yaw:Math.atan2(dx,dz),cx:origin.x,cz:origin.z,score:occ.length?minD:0};
  if(!best||cand.score>best.score+0.01)best=cand;
 }
 if(best)return best;
 // semua titik lingkaran penuh/diluar ruangan: lingkaran luar, tetap hadap tengah
 var a2=rot*Math.PI*2/N,dx2=Math.sin(a2)*(R+1.6),dz2=-Math.cos(a2)*(R+1.6);
 return {x:origin.x+dx2,z:origin.z+dz2,room:room,slot:rot,yaw:Math.atan2(dx2,dz2),cx:origin.x,cz:origin.z};
}
function applySpawnSpacing(force){
 try{
  if(typeof G==='undefined'||!G||!G.P||!G.L)return;
  var now=Date.now(),floor=(G.run)?G.run.floor:null;
  if(!force&&spawnCircleAt.floor===floor&&now-spawnCircleAt.at<2500){
   // panggilan ulang (700ms): jangan yank pemain yang sudah jalan;
   // hanya perbaiki kalau ternyata bertumpuk dengan pemain lain
   if(Math.hypot(G.P.x-spawnCircleAt.x,G.P.z-spawnCircleAt.z)>0.6)return;
   var clash=Object.values(remotes||{}).some(function(r){return Date.now()-(r.seen||0)<8000&&isFinite(r.x)&&Math.hypot(r.x-G.P.x,r.z-G.P.z)<1.4;});
   if(!clash)return;
  }
  var o=spawnSlotOffset(respawnOrigin());if(!o)return;
  G.P.x=o.x;G.P.z=o.z;G.P.vx=0;G.P.vz=0;
  if(o.yaw!=null){G.P.yaw=o.yaw;G.P.pitch=0;}
  spawnCircleAt={floor:floor,at:now,x:o.x,z:o.z};
  try{if(started)publishPos();}catch(e){}
 }catch(e){}
}
function respawnOrigin(){
  try{
    var start=G.L.rooms[0];
    return {x:start.cx,z:start.cz,room:start};
  }catch(e){return null;}
}
function beginTeamRespawn(){
  if(myRespawn.phase)return false;
  if(!anyRemoteSeen())return false; // solo: game over seperti asli
  myRespawn.seq=++respawnSeq;
  myRespawn.floor=(G&&G.run)?G.run.floor:null;
  myRespawn.lastAliveAt=Date.now();
  openAllDoors();
  if(teammateCanCover()){
    myRespawn.phase='waiting';myRespawn.at=Date.now()+2500;
    teamToast('Kamu mati — respawn di titik asal. Semua pintu dibuka sampai ketemu teman lagi.');
  }else{
    // semua kelihatan mati: beri jeda, siapa tahu teman sedang respawn; kalau tidak, team wipe
    myRespawn.phase='checking';myRespawn.deadline=Date.now()+3500;
    teamToast('Kamu mati — menunggu teman yang masih hidup...');
  }
  pub(base()+'/act',{id:myId,type:'team-dead',seq:myRespawn.seq,name:($('bwName')||{}).value||'Pemain',floor:myRespawn.floor});
  publishPos();
  return true;
}
function doTeamRespawn(){
  var o=spawnSlotOffset(respawnOrigin());if(!o||!G.P)return false;
  var P=G.P;
  P.x=o.x;P.z=o.z;P.y=0;P.vx=0;P.vy=0;P.vz=0;
  P.hp=P.maxHp;P.dead=false;P.deadT=0;P.hurtT=0;P.godT=Math.max(P.godT||0,3);
  P.stam=(typeof CFG!=='undefined'&&CFG.player)?CFG.player.stamMax:P.stam;P.onGround=true;P.moving=0;P.sprinting=false;
  P.yaw=(o.yaw!=null)?o.yaw:P.yaw;P.pitch=0;spawnCircleAt={floor:(G.run)?G.run.floor:null,at:Date.now(),x:o.x,z:o.z};
  G.curRoom=o.room;G.flowDirty=true;G.endT=0;G.state='playing';
  try{if(typeof UI!=='undefined'&&UI.showHUD)UI.showHUD(true);}catch(e){}
  try{if(typeof AU!=='undefined'&&AU.setMode)AU.setMode(G.combatRoom?'combat':'calm');}catch(e){}
  myRespawn.phase='returning';myRespawn.floor=G.run?G.run.floor:null;myRespawn.lastAliveAt=Date.now();
  openAllDoors();
  pub(base()+'/act',{id:myId,type:'team-respawn',seq:myRespawn.seq,name:($('bwName')||{}).value||'Pemain',
    floor:myRespawn.floor,x:+P.x.toFixed(2),z:+P.z.toFixed(2)});
  publishPos();
  teamToast('Respawn di titik asal — pergi ke temanmu, semua pintu tetap terbuka sampai kalian ketemu.');
  return true;
}
function finishTeamReturn(reason){
  myRespawn.phase='';
  pub(base()+'/act',{id:myId,type:'team-reunited',seq:myRespawn.seq,name:($('bwName')||{}).value||'Pemain',reason:reason||'met'});
  publishPos();
  if(relockCombatDoorsIfReady())teamToast('Sudah ketemu teman lagi — pintu misi dikunci, misi lanjut.');
  else teamToast('Sudah ketemu teman lagi — lanjut bareng, pintu misi dikunci saat semua masuk area misi.');
}
function checkTeamRespawn(){
  if(!started||typeof G==='undefined'||!G||!G.P||!G.L)return;
  var now=Date.now();
  // teman yang mati/respawn: pintu di HP ini juga wajib terbuka
  if(anyTeamReturning())openAllDoors();
  if(G.P.dead||!(G.P.hp>0)){
    if(!myRespawn.phase)beginTeamRespawn();
    if(myRespawn.phase==='checking'){
      G.P.deadT=0; // tahan game-over selama jeda cek teman
      if(teammateCanCover()){
        myRespawn.phase='waiting';myRespawn.at=now+1500;
        teamToast('Teman masih hidup — respawn di titik asal, semua pintu dibuka.');
      }else if(now>=myRespawn.deadline){
        myRespawn.phase='wipe';
        teamToast('Semua pemain mati — tim habis.');
        publishPos();
      }
    }else if(myRespawn.phase==='waiting'){
      G.P.deadT=0; // respawn tim, bukan endRun game asli
      openAllDoors();
      if(now>=myRespawn.at)doTeamRespawn();
    }else if(myRespawn.phase==='returning'){
      myRespawn.phase='';beginTeamRespawn(); // mati lagi di jalan pulang: respawn ulang dari asal
    }
    return;
  }
  if(myRespawn.phase==='returning'){
    openAllDoors();
    var alive=aliveTeammates(),met=null;
    alive.forEach(function(r){
      if(G.run&&r.floor!=null&&r.floor!==G.run.floor)return;
      var rx=(r.tx!=null?r.tx:r.x),rz=(r.tz!=null?r.tz:r.z);
      if(rx==null||rz==null)return;
      if(Math.hypot(rx-G.P.x,rz-G.P.z)<=3.5)met=r;
    });
    if(alive.length)myRespawn.lastAliveAt=now;
    if(met){finishTeamReturn('met');return;}
    if(!alive.length&&now-myRespawn.lastAliveAt>10000){
      // teman disconnect lama: jangan softlock pintu selamanya
      myRespawn.phase='';
      pub(base()+'/act',{id:myId,type:'team-reunited',seq:myRespawn.seq,reason:'disconnect'});
      publishPos();relockCombatDoorsIfReady();
      teamToast('Teman disconnect — pintu kembali normal, lanjut sendiri.');
    }
  }else if(myRespawn.phase==='waiting'||myRespawn.phase==='checking'){
    myRespawn.phase=''; // hidup lagi lewat jalur lain (perk dsb)
  }
}
function missionToast(text,kind){
  var now=Date.now();if(now-missionToastAt<3000)return;missionToastAt=now;
  try{if(typeof UI!=='undefined'&&UI.toast)UI.toast(text,kind||'info',2.6);}catch(e){}
  setStatus(text);
}
function registerPendingMission(roomObj){
  if(!roomObj||typeof G==='undefined'||!G||!G.L||!G.run)return null;
  var idx=G.L.rooms.indexOf(roomObj),key=missionKey(idx,G.run.floor);
  if(roomObj.state==='idle'&&!pendingMissions[key])pendingMissions[key]={room:idx,floor:G.run.floor,at:Date.now()};
  if(roomObj.state==='idle')openMissionDoors(roomObj); // pemain telat tetap bisa masuk
  return pendingMissions[key];
}
function startMissionNow(roomObj){
  if(!roomObj||typeof G==='undefined'||!G||!G.L)return false;
  var idx=G.L.rooms.indexOf(roomObj);
  if(G.run)delete pendingMissions[missionKey(idx,G.run.floor)];
  if(roomObj.state==='combat'){ // instance sama sudah jalan: kunci sinkron, kecuali ada pemain pending
    relockCombatDoorsIfReady();
    return true;
  }
  if(roomObj.state!=='idle')return false;
  origStartCombat(roomObj); // di sinilah pintu dikunci + wave dimulai, bareng untuk semua
  var lockInfo=refreshMissionLock(roomObj); // yang sudah di dalam = admitted, terkunci solid
  if(lockInfo.pending.length)openMissionDoors(roomObj); // pemain baru/respawn: pagar terbuka buat dia masuk
  else lockMissionDoorsSolid(roomObj);
  if(started&&!isHost){roomObj.total=99999;roomObj.waveCap=99999;} // guest tidak clear sendiri, ikut host
  try{Object.values(remotes).forEach(function(r){ensureAvatar(r);});}catch(e){} // semua kelihatan di instance misi yang sama
  publishPos();
  setStatus('Semua pemain masuk area misi — misi dimulai, pintu dikunci.');
  return true;
}
function hostStartMission(roomObj){
  if(!isHost||!roomObj||roomObj.state!=='idle')return false;
  var info=missionReadyInfo(roomObj);
  if(!info.all)return false; // host TIDAK boleh memulai sebelum semua di dalam
  pub(base()+'/combat',{id:myId,type:'start',room:G.L.rooms.indexOf(roomObj),floor:G.run?G.run.floor:1,
    players:info.players.map(function(pl){return pl.id;})});
  return startMissionNow(roomObj);
}
function hostCheckPendingMissions(){
  if(!isHost||!started||typeof G==='undefined'||!G||!G.L||!G.run)return;
  Object.keys(pendingMissions).forEach(function(key){
    var pm=pendingMissions[key];
    if(pm.floor!==G.run.floor){delete pendingMissions[key];return;}
    var rm=G.L.rooms[pm.room];
    if(!rm||rm.state!=='idle'){delete pendingMissions[key];return;}
    openMissionDoors(rm);
    if(anyTeamReturning())openAllDoors();
    else if(missionReadyInfo(rm).all)hostStartMission(rm);
  });
}
function requestMissionReady(roomObj){
  var now=Date.now();if(now-missionReqAt<700)return;missionReqAt=now;
  try{pub(base()+'/combat',{id:myId,type:'ready',room:G.L.rooms.indexOf(roomObj),floor:G.run?G.run.floor:1,
    x:+G.P.x.toFixed(2),z:+G.P.z.toFixed(2)});}catch(e){}
}
window.startCombat=function(roomObj){
  if(!started||!roomObj||roomObj.state!=='idle'){origStartCombat(roomObj);return;}
  var info=missionReadyInfo(roomObj);
  if(anyTeamReturning()){ // pemain respawn belum ketemu teman: misi jangan dimulai/dikunci
    registerPendingMission(roomObj);openAllDoors();
    if(!isHost)requestMissionReady(roomObj);
    missionToast('Pintu tetap terbuka — menunggu pemain respawn ketemu teman lagi','info');
    return;
  }
  if(info.players.length<=1){startMissionNow(roomObj);return;} // solo: seperti game asli
  registerPendingMission(roomObj); // pintu dibuka, misi BELUM dimulai
  if(info.all){
    if(isHost){hostStartMission(roomObj);return;}
    requestMissionReady(roomObj); // guest: host yang memutuskan mulai
    missionToast('Semua pemain di area misi, menunggu host memulai...','info');
    return;
  }
  if(!isHost)requestMissionReady(roomObj);
  missionToast('Menunggu semua pemain masuk area misi ('+info.inside.length+'/'+info.players.length+') — pintu tetap terbuka','info');
};
// Misi habis: endRun(true)=boss terakhir lantai 5 kalah (tamat), endRun(false)=tim habis.
// Host menghapus room dari publik + broadcast; semua balik lobi asli.
var origEndRun=window.endRun;
if(typeof origEndRun==='function')window.endRun=function(win){
  var out=origEndRun(win);
  if(started&&!roomFinished){
    if(isHost)finishRoomLocal(win?'tamat':'gagal',true);
    else setTimeout(function(){if(started&&!roomFinished)finishRoomLocal(win?'tamat':'gagal',false);},6000); // cadangan kalau broadcast host hilang
  }
  return out;
};
var origFireGun=window.fireGun,origStartKnife=window.startKnife,origHurt=window.hurtPlayer,origExplodeHostile=window.explodeHostile;
var origDoKick=window.doKick,origThrowGrenade=window.throwGrenade;
function publishGrenProj(p){
  if(!started||!p)return;
  grenSeq++;
  pub(base()+'/act',{id:myId,type:'gren',seq:grenSeq,kind:p.kind,
    x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),
    vx:+p.vx.toFixed(2),vy:+p.vy.toFixed(2),vz:+p.vz.toFixed(2),
    grav:p.grav,fuse:(p.fuse!=null?+p.fuse.toFixed(2):null),life:p.life,r:p.r,dmg:Math.round(p.dmg||0),
    cluster:!!(G.P&&G.P.perks&&G.P.perks.clusternade&&p.kind==='hgren')});
  if(!isHost)p.dmg=0; // guest: lokal visual saja, host yang hitung damage asli (anti dobel)
}
if(typeof origFireGun==='function')window.fireGun=function(w,st){
  fireSeq++;var before=(typeof G!=='undefined'&&G.projs)?G.projs.length:0;
  var out=origFireGun(w,st);
  if(started&&connected&&G&&G.P)pub(base()+'/act',{id:myId,type:'fire',seq:fireSeq,wid:w?w.id:'p9',
    myth:!!(w&&w.mythic),x:+G.P.x.toFixed(2),y:+(G.P.y||0).toFixed(2),z:+G.P.z.toFixed(2),
    yaw:+G.P.yaw.toFixed(2),pitch:+(G.P.pitch||0).toFixed(2)}); // tembakan langsung, tidak nunggu paket posisi
  if(started&&G&&G.projs&&G.projs.length>before){var p=G.projs[G.projs.length-1];
    if(p&&(p.kind==='gren'||p.kind==='bomblet'))publishGrenProj(p);}
  return out;
};
if(typeof origDoKick==='function')window.doKick=function(){
  var willKick=started&&typeof G!=='undefined'&&G.P&&!G.P.dead&&G.W&&!(G.W.kickCd>0);
  var kickHit=false,origKickHit=(typeof AU!=='undefined')?AU.kickHit:null;
  if(origKickHit)AU.kickHit=function(){kickHit=true;return origKickHit.call(AU);};
  var out=origDoKick();
  if(origKickHit)AU.kickHit=origKickHit;
  if(willKick){kickSeq++; // kirim langsung, tidak nunggu paket posisi 50ms
    pub(base()+'/act',{id:myId,type:'kick',seq:kickSeq,hit:kickHit?1:0,x:+G.P.x.toFixed(2),z:+G.P.z.toFixed(2),yaw:+G.P.yaw.toFixed(2)});}
  return out;
};
if(typeof origThrowGrenade==='function')window.throwGrenade=function(){
  var before=(typeof G!=='undefined'&&G.projs)?G.projs.length:0;
  var out=origThrowGrenade();
  if(started&&G&&G.projs&&G.projs.length>before){var p=G.projs[G.projs.length-1];
    if(p&&p.kind==='hgren')publishGrenProj(p);}
  return out;
};
if(typeof origStartKnife==='function')window.startKnife=function(q){
  var willKnife=started&&typeof G!=='undefined'&&G.P&&G.W&&!(G.W.knifeT>0);
  var out=origStartKnife(q);
  if(willKnife){knifeSeq++;
    pub(base()+'/act',{id:myId,type:'knife',seq:knifeSeq,x:+G.P.x.toFixed(2),z:+G.P.z.toFixed(2)});}
  return out;
};
var origStartReload=window.startReload;
if(typeof origStartReload==='function')window.startReload=function(){
  var wasReloading=(typeof G!=='undefined'&&G&&G.W)?G.W.reloadT:0;
  var out=origStartReload();
  if(started&&connected&&G&&G.P&&G.W&&!(wasReloading>0)&&G.W.reloadT>0){reloadSeq++;
    var cg=null;try{cg=(typeof curGun==='function')?curGun():null;}catch(e){}
    pub(base()+'/act',{id:myId,type:'reload',seq:reloadSeq,wid:cg?cg.id:'p9',
      dur:+(G.W.reloadTotal||G.W.reloadT).toFixed(2),x:+G.P.x.toFixed(2),z:+G.P.z.toFixed(2)});}
  return out;
};
// Saat online, AU.door() lokal (non-spatial) dimatikan: watcher pintu yang membunyikan spatial sekali.
if(typeof AU!=='undefined'&&AU.door){var origDoorSfx=AU.door;
  AU.door=function(close){if(started)return;return origDoorSfx.call(AU,close);};}
// Musik co-op ikut host: guest tidak boleh ganti track lokal (combat/calm beda
// karena state misi lokal telat), host broadcast mode+epoch di paket musuh.
var origSetMode=(typeof AU!=='undefined'&&AU.setMode)?AU.setMode:null;
if(origSetMode)AU.setMode=function(m,force){
  if(started&&!isHost&&m!=='none')return; // tunggu syncMode dari host
  return origSetMode.call(AU,m,force);
};
function hostMusicState(){
  if(typeof AU==='undefined')return null;
  var m=AU.mode||'calm'; if(m==='none')m=(typeof G!=='undefined'&&G&&G.combatRoom)?'combat':'calm';
  return {mode:m,epoch:(AU.musicEpoch&&AU.musicEpoch[m])||Date.now()};
}
var lastMusicSyncCheck=0;
function applyMusicSync(mus){
  if(!mus||isHost||typeof AU==='undefined'||!AU.syncMode)return;
  var now=Date.now();
  if(AU.mode!==mus.mode||now-lastMusicSyncCheck>4000){lastMusicSyncCheck=now;AU.syncMode(mus.mode,mus.epoch);}
}
if(typeof origHurt==='function')window.hurtPlayer=function(dmg,fromX,fromZ){
  // host: musuh menyerang guest terdekat -> damage dikirim ke HP guest itu, bukan host
  if(started&&isHost&&hurtTarget&&hurtTarget!==myId){
    pub(base()+'/hurt',{id:myId,to:hurtTarget,dmg:Math.round(dmg*10)/10,fx:fromX,fz:fromZ});
    return;
  }
  var out=origHurt(dmg,fromX,fromZ);
  if(started&&typeof G!=='undefined'&&G&&G.P&&(G.P.dead||!(G.P.hp>0)))try{checkTeamRespawn();}catch(e){}
  return out;
};
if(typeof origExplodeHostile==='function')window.explodeHostile=function(x,y,z,r,pdmg,zdmg){
  var out=origExplodeHostile(x,y,z,r,pdmg,zdmg);
  if(started&&isHost)Object.values(remotes).forEach(function(rm){
    if(rm.id===hurtTarget||Date.now()-rm.seen>3000||rm.dead||!(rm.hp>0))return;
    var d=Math.hypot(rm.tx-x,rm.tz-z);
    if(d<r)pub(base()+'/hurt',{id:myId,to:rm.id,dmg:Math.round(pdmg*(1-0.7*Math.min(1,d/r))*10)/10,fx:x,fz:z});
  });
  return out;
};
function applyDamage(msg){
  var e=G.enemies.find(function(q){return q.__nid===msg.nid&&!q.dead});
  if(e)origDamage(e,msg.dmg,{dir:[0,0,1],head:msg.head,src:'gun',knock:0,silent:false,at:[e.x,1,e.z]});
}
function applyEnemies(msg){
  lastEnemySnapAt=Date.now();
  if(!G||!G.L||!G.P)return;
  if(msg.floor&&G.run&&msg.floor!==G.run.floor){try{enterFloor(msg.floor);applySpawnSpacing(true);setTimeout(function(){if(G.state==='intro')beginPlay()},600);}catch(e){}return;}
  var seen={};
  (msg.list||[]).forEach(function(s){
    seen[s.i]=1;var e=netEnemies[s.i];
    if(!e||!G.enemies.includes(e)){
      window.__bwFromNet=true;
      try{e=origSpawn(s.t,s.x,s.z,G.L.rooms[s.r]||G.curRoom||G.L.rooms[0],{});}catch(err){e=null;}
      window.__bwFromNet=false;
      if(!e)return;e.__nid=s.i;e.rise=1;netEnemies[s.i]=e;
    }
    e.__tx=s.x;e.__tz=s.z;e.__tf=s.f;e.__tmv=(s.mv!=null?s.mv:0.7);e.__tgt=s.tg||'';
    e.hp=s.h;e.maxHp=s.m;e.idle=false;e.ay=s.ay||0;e.sub=s.sub||0;e.crawl=!!s.cr;
    if(s.atk)e.atkT=Math.max(e.atkT||0,0.2);
  });
  Object.keys(netEnemies).forEach(function(k){
    if(!seen[k]){var e=netEnemies[k];
      if(e&&G.enemies.includes(e)){ // mati menurut host: ragdoll di guest juga
        try{poseWorld(e);if(typeof makeRagdoll==='function')makeRagdoll(e,{dir:[Math.sin(e.face),0.3,Math.cos(e.face)],knock:4,src:'gun'});}catch(err){}
        e.dead=true;G.enemies.splice(G.enemies.indexOf(e),1);
      }
      delete netEnemies[k];}
  });
  // misi ikut host (cadangan kalau paket /combat 'start' hilang, QoS0)
  if(msg.mission&&msg.mission.state==='combat'&&G.L.rooms[msg.mission.room]){
    var mrm=G.L.rooms[msg.mission.room];
    if(mrm.state==='idle')try{startMissionNow(mrm);}catch(e){}
    else if(mrm.state==='combat'&&msg.mission.doorsOpen&&refreshMissionLock(mrm).pending.length)openMissionDoors(mrm); // ada pemain pending di luar
  }
  // mission clear ikut host: daftar SEMUA room cleared lantai ini (bukan cuma
  // room terakhir) + state eksplisit, jadi paket hilang/room lain tidak bikin
  // guest terkunci di luar pagar setelah musuh habis.
  applyMusicSync(msg.music);
  var clearedList=msg.clearedRooms||(msg.cleared&&msg.clearedRoom>=0?[msg.clearedRoom]:[]);
  clearedList.forEach(function(idx){
    var cr=G.L.rooms[idx]; if(!cr||cr.state==='cleared')return;
    if(cr.type!=='combat'&&cr.type!=='exit')return;
    try{
      if(G.combatRoom===cr)clearRoom(cr);
      else {cr.state='cleared';openMissionDoors(cr);if(G.combatRoom===cr)G.combatRoom=null;}
    }catch(e){}
    if(missionLock.key===missionKey(idx,G.run?G.run.floor:msg.floor))missionLock={key:'',admitted:{},seen:{},enteredAt:{}};
    delete pendingMissions[missionKey(idx,G.run?G.run.floor:msg.floor)];
  });
  if(G.combatRoom&&msg.mission&&msg.mission.state==='cleared'&&G.L.rooms.indexOf(G.combatRoom)===msg.mission.room){
    try{clearRoom(G.combatRoom);}catch(e){}
  }
  // Host sudah tidak combat + tidak ada musuh: pagar guest wajib terbuka.
  if(G.combatRoom&&!msg.mission&&(!msg.list||!msg.list.length))openMissionDoors(G.combatRoom);
}
// ---- avatar pemain remote: interpolasi mulus + animasi jalan manusia ----
// Penyebab bug lama: avatar zombie 'idle' di-update AI game (wander sendiri),
// lalu interval jaringan menarik posisinya balik tiap 120ms -> getar, kaki diam.
var JJ={HEAD:0,NECK:1,LSH:2,RSH:3,LEL:4,REL:5,LHA:6,RHA:7,LHIP:8,RHIP:9,LKN:10,RKN:11,LFT:12,RFT:13};
function posePlayer(e){
  var o=e.J,ph=e.ph||0,mv=Math.min(1.15,e.moveAmt||0),c=Math.cos(e.face),sn=Math.sin(e.face),y0=e.ay||0;
  function set(j,x,y,z){o[j*3]=e.x+c*x+sn*z;o[j*3+1]=y+y0;o[j*3+2]=e.z-sn*x+c*z;}
  var hipY=0.92+Math.abs(Math.sin(ph))*0.04*mv;
  var stride=0.34*mv,lz=Math.sin(ph)*stride;
  var ll=Math.max(0,Math.cos(ph))*0.16*mv,rl=Math.max(0,-Math.cos(ph))*0.16*mv;
  // tendangan: kaki kanan menyapu ke depan-atas (0.32s sama seperti animasi asli)
  var kickOut=0;
  if(e.__kickT>0){var kk=1-e.__kickT/0.32;kickOut=Math.sin(Math.min(1,kk*1.6)*Math.PI);}
  set(JJ.LHIP,-0.12,hipY,0);set(JJ.RHIP,0.12,hipY,0);
  set(JJ.LFT,-0.13,0.07+ll,lz);
  set(JJ.RFT,0.13,0.07+rl+kickOut*0.95,-lz*(1-kickOut)+kickOut*1.05);
  set(JJ.LKN,-0.13,(hipY+0.07+ll)/2+0.02,lz*0.55+0.07+ll*0.5);
  set(JJ.RKN,0.13,(hipY+0.07+rl)/2+0.02+kickOut*0.30,-lz*0.55*(1-kickOut)+0.07+rl*0.5+kickOut*0.46);
  var lean=0.04+0.06*mv,ny=hipY+0.53*Math.cos(lean),nz=0.53*Math.sin(lean);
  set(JJ.NECK,0,ny,nz);
  set(JJ.LSH,-0.22,ny-0.04,nz);set(JJ.RSH,0.22,ny-0.04,nz);
  set(JJ.HEAD,0,ny+0.18,nz+0.02); // kepala tegak, tidak goyang zombie
  // tangan memegang senjata ke depan (bukan ayun kosong), ikut pitch + recoil + ayunan pisau
  var wid=e.__wid||'p9',model=(typeof WEAPONS!=='undefined'&&WEAPONS[wid])?WEAPONS[wid].model:(wid==='knife'?'knife':'pistol');
  var aim=Math.max(-0.9,Math.min(0.9,e.__pitch||0)),handY=ny-0.20+aim*0.34;
  var rec=e.__fireT>0?Math.min(1,e.__fireT/0.12):0,bob=Math.sin(ph)*0.02*mv;
  var gx=(model==='dual'?0.18:0.10),gz=nz+0.34-rec*0.07+bob;
  if(model==='knife'){
    var kp=e.__knifeT>0?1-e.__knifeT/0.35:0,ks=kp>0?Math.sin(kp*Math.PI):0;
    set(JJ.REL,0.30,ny-0.34,nz+0.10);set(JJ.RHA,0.20-ks*0.34,handY+0.04-ks*0.10,gz+ks*0.22);
    set(JJ.LEL,-0.27,ny-0.33,nz+0.02);set(JJ.LHA,-0.25,ny-0.54,nz+0.10+Math.sin(ph)*0.10*mv);
  }else if(model==='dual'){
    set(JJ.REL,0.30,ny-0.33,nz+0.08);set(JJ.RHA,gx,handY,gz);
    set(JJ.LEL,-0.30,ny-0.33,nz+0.08);set(JJ.LHA,-gx,handY,gz+(rec>0?0.03:0));
  }else if(model==='pistol'||model==='revolver'){
    set(JJ.REL,0.29,ny-0.34,nz+0.08);set(JJ.RHA,gx,handY,gz);
    set(JJ.LEL,-0.24,ny-0.36,nz+0.16);set(JJ.LHA,0.02,handY-0.07,gz-0.02);
  }else{ // senjata panjang: tangan kiri menopang laras depan
    set(JJ.REL,0.30,ny-0.34,nz+0.06);set(JJ.RHA,gx,handY,gz);
    set(JJ.LEL,-0.28,ny-0.38,nz+0.20);set(JJ.LHA,0.02,handY-0.03,nz+0.56-rec*0.04+bob);
  }
  if(e.__throwT>0){ // lempar granat: tangan kiri mengayun ke atas-depan (0.35s)
    var tp=1-e.__throwT/0.35,ts=Math.sin(tp*Math.PI);
    set(JJ.LEL,-0.30,ny-0.18+ts*0.16,nz+0.10+ts*0.14);
    set(JJ.LHA,-0.20,ny+0.02+ts*0.30,nz+0.28+ts*0.30);
  }
}
function angLerp(a,b,k){var d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return a+d*k;}
function updateRemote(e,dt){
  var r=remotes[e.__remote];dt=Math.min(0.05,Math.max(0,dt||0.016));
  e.idle=true;e.rise=1;e.hp=e.maxHp=1e9;e.vx=e.vz=e.kx=e.kz=0;e.flash=0;e.flinch=0;e.atkT=0;e.strikeT=0;
  if(!r||r.tx==null){e.moveAmt=0;posePlayer(e);return;}
  var age=Math.min(0.28,Math.max(0,(Date.now()-(r.tAt||Date.now()))/1000));
  var tsp=Math.hypot(r.tvx||0,r.tvz||0);
  var px=r.tx+(tsp>0.15?(r.tvx||0)*age:0),pz=r.tz+(tsp>0.15?(r.tvz||0)*age:0);
  var dx=px-e.x,dz=pz-e.z,dist=Math.hypot(dx,dz),stepX=0,stepZ=0;
  if(dist>7){e.x=px;e.z=pz;} // respawn/pindah lantai: snap, bukan meluncur
  else if(dist>0.004||tsp>0.15){
    var k=1-Math.exp(-dt*9); // redaman eksponensial per-frame, anti getar
    stepX=(r.tvx||0)*dt+dx*k;stepZ=(r.tvz||0)*dt+dz*k;
    var sl=Math.hypot(stepX,stepZ),maxStep=Math.max(dist,dt*9);
    if(sl>maxStep&&sl>0){stepX*=maxStep/sl;stepZ*=maxStep/sl;}
    e.x+=stepX;e.z+=stepZ;
  }else{e.x=px;e.z=pz;} // diam: kunci persis di target, tidak jalan sendiri
  var dispSpd=dt>0?Math.hypot(stepX,stepZ)/dt:0;
  if(tsp<0.15&&dist<0.05)dispSpd=0;
  e.__spd=(e.__spd||0)+(dispSpd-(e.__spd||0))*Math.min(1,dt*10);
  if(e.__spd<0.08)e.__spd=0;
  var wantMove=Math.min(1.25,e.__spd/5);
  e.moveAmt+=(wantMove-e.moveAmt)*Math.min(1,dt*9);
  if(e.moveAmt<0.02)e.moveAmt=0;
  var prevStep=Math.floor((e.ph||0)/Math.PI);
  if(e.__spd>0.15)e.ph+=dt*e.__spd*1.9; // fase langkah ikut kecepatan asli
  // langkah kaki teman: bunyi tiap kaki menyentuh tanah, spatial jarak+arah
  if(Math.floor(e.ph/Math.PI)!==prevStep&&e.__spd>0.8&&!r.dead&&(e.ay||0)<0.05&&dist<=7&&typeof AU!=='undefined')
    AU.footstepAt(e.x,e.z,e.__spd>4.4,e.__spd>4.4?1.05:0.82);
  e.face=angLerp(e.face,(r.tyaw||0)+Math.PI,Math.min(1,dt*11));
  e.__wid=r.wid||e.__wid||'p9';e.__wlv=r.wlv||1;e.__myth=!!r.myth;e.__pitch=r.pitch||0;
  if(e.__fireT>0)e.__fireT=Math.max(0,e.__fireT-dt);
  if(e.__knifeT>0)e.__knifeT=Math.max(0,e.__knifeT-dt);
  if(e.__kickT>0)e.__kickT=Math.max(0,e.__kickT-dt);
  if(e.__throwT>0)e.__throwT=Math.max(0,e.__throwT-dt);
  // vertikal: prediksi balistik vy/gravitasi + kejar cepat saat di udara (delay lompat lama dari smoothing dt*12)
  var targetY=r.dead?-0.85:Math.max(0,(r.ty||0)+(r.tvy||0)*age-10*age*age);
  if(r.dead)e.ay=((e.ay||0)+((targetY-(e.ay||0))*Math.min(1,dt*12)));
  else if(targetY>0.02||(e.ay||0)>0.02||Math.abs(r.tvy||0)>0.5)
    e.ay=((e.ay||0)+((targetY-(e.ay||0))*Math.min(1,dt*30))); // di udara: hampir langsung
  else e.ay=0;
  if((e.__prevAy||0)>0.25&&e.ay<=0.02&&!r.dead&&typeof AU!=='undefined')AU.landAt(e.x,e.z,1.05);
  e.__prevAy=e.ay;
  posePlayer(e);
}
// Barrier pagar misi tiap frame + zombie dijepit di dalam ruangan misi
// (pagar visual terbuka untuk pemain pending, zombie tetap tidak bisa keluar).
var origUpdatePlayer=window.updatePlayer;
if(typeof origUpdatePlayer==='function')window.updatePlayer=function(dt){
  var prev=(typeof G!=='undefined'&&G&&G.P)?{x:G.P.x,z:G.P.z}:null;
  var out=origUpdatePlayer(dt);
  enforceMissionBarrier(prev);
  return out;
};
var origCollideCircle=window.collideCircle;
if(typeof origCollideCircle==='function')window.collideCircle=function(o,r){
  var out=origCollideCircle(o,r);
  try{
    if(started&&o&&typeof G!=='undefined'&&G&&G.combatRoom&&G.combatRoom.state==='combat'&&o!==G.P&&!o.__remote&&o.room===G.combatRoom){
      var rm=G.combatRoom,rr=r||0.35;
      o.x=Math.max(rm.x0+rr,Math.min(rm.x1-rr,o.x));
      o.z=Math.max(rm.z0+rr,Math.min(rm.z1-rr,o.z));
    }
  }catch(e){}
  return out;
};
// AI game tidak boleh menyentuh avatar remote (itu sumber wander/getar)
var origUpdateEnemy=window.updateEnemy;
function aliveTargets(e){
  var list=[];
  if(G.P&&!G.P.dead&&G.P.hp>0)list.push({id:myId,x:G.P.x,z:G.P.z,y:G.P.y||0,vx:G.P.vx||0,vz:G.P.vz||0,d:Math.hypot(G.P.x-e.x,G.P.z-e.z)});
  Object.values(remotes).forEach(function(r){
    if(Date.now()-r.seen>3000||r.dead||!(r.hp>0)||r.tx==null)return;
    if(G.run&&r.floor!=null&&r.floor!==G.run.floor)return;
    list.push({id:r.id,x:r.tx,z:r.tz,y:r.ty||0,vx:r.tvx||0,vz:r.tvz||0,d:Math.hypot(r.tx-e.x,r.tz-e.z)});
  });
  return list;
}
// Target zombie ACAK antar pemain hidup, bukan selalu yang terdekat:
// bobot jarak ringan + penalti jumlah zombie yang sudah mengejar pemain itu
// (horde terbagi), dievaluasi ulang berkala per zombie (stagger acak).
function pickTarget(e){
  var list=aliveTargets(e);
  if(!list.length)return null;
  if(list.length===1){e.__targetId=list[0].id;return list[0];}
  var now=Date.now();
  var cur=null;
  for(var i=0;i<list.length;i++)if(list[i].id===e.__targetId)cur=list[i];
  // tetap kejar target sekarang sampai waktunya evaluasi ulang,
  // kecuali target mati/hilang atau pemain lain sudah nempel menyerang jarak dekat
  if(cur&&e.__targetUntil&&now<e.__targetUntil)return cur;
  var counts={};
  try{(G.enemies||[]).forEach(function(o){
    if(o&&o!==e&&!o.dead&&!o.__remote&&o.__targetId)counts[o.__targetId]=(counts[o.__targetId]||0)+1;
  });}catch(err){}
  var total=0,weights=list.map(function(t){
    // jarak berpengaruh tapi tidak menentukan: pemain jauh tetap dapat jatah
    var w=1/(1+t.d*0.10);
    // bagi horde: makin banyak zombie ke pemain itu, makin kecil peluang dipilih lagi
    w/=1+(counts[t.id]||0)*0.65;
    // sedikit acak per zombie biar tidak seragam
    w*=0.75+Math.random()*0.5;
    total+=w;return w;
  });
  var roll=Math.random()*total,pick=list[list.length-1];
  for(var j=0;j<list.length;j++){roll-=weights[j];if(roll<=0){pick=list[j];break;}}
  e.__targetId=pick.id;
  e.__targetUntil=now+2200+Math.random()*2800; // evaluasi ulang 2,2–5 detik lagi
  return pick;
}
function nearestTarget(e){return pickTarget(e);}
function ensureFlow(x,z){
  var tile=Math.floor(z)+':'+Math.floor(x),now=Date.now();
  if((flowFor!==tile||now-flowAt>350)&&typeof updateFlow==='function'&&G.P){
    var svx=G.P.x,svz=G.P.z;G.P.x=x;G.P.z=z;
    flowFor=tile;flowAt=now;G.flowDirty=true;
    try{updateFlow();}catch(e){}
    G.P.x=svx;G.P.z=svz;G.flowDirty=true;
  }
}
function hostUpdateEnemy(e,dt){
  try{var base=(typeof ENEMIES!=='undefined')?ENEMIES[e.type]:null;if(base&&e.def&&!(e.def.speed>0))e.def.speed=base.speed>0?base.speed:1.5;if(typeof e.stagT==='number'&&(!isFinite(e.stagT)||e.stagT>1))e.stagT=0;if(typeof e.rise==='number'&&!isFinite(e.rise))e.rise=1;}catch(err){}
  var t=nearestTarget(e);
  e.__targetId=t?t.id:'';
  if(!t||t.id===myId){hurtTarget=null;if(t)ensureFlow(t.x,t.z);return origUpdateEnemy(e,dt);}
  // AI asli menarget G.P: tukar sementara ke posisi guest terdekat,
  // hurtPlayer di dalamnya diarahkan ke guest itu lewat hurtTarget.
  var P=G.P,sv={x:P.x,z:P.z,y:P.y,vx:P.vx,vz:P.vz,dead:P.dead,godT:P.godT};
  P.x=t.x;P.z=t.z;P.y=t.y;P.vx=t.vx;P.vz=t.vz;P.dead=false;P.godT=0;
  hurtTarget=t.id;
  try{
    ensureFlow(t.x,t.z); // pathfinding menuju guest terdekat, bukan host (P sudah ditukar)
    return origUpdateEnemy(e,dt);
  }finally{
    hurtTarget=null;
    P.x=sv.x;P.z=sv.z;P.y=sv.y;P.vx=sv.vx;P.vz=sv.vz;P.dead=sv.dead;P.godT=sv.godT;
    G.flowDirty=true; // flow host dihitung ulang frame berikutnya
  }
}
function guestUpdateEnemy(e,dt){
  // guest tidak simulate AI: hanya interpolasi snapshot host (anti desync)
  dt=Math.min(0.05,Math.max(0,dt||0.016));
  e.flash-=dt;e.flinch=Math.max(0,(e.flinch||0)-dt*5);
  if(e.rise<1)e.rise=Math.min(1,e.rise+dt/0.9);
  if(e.__tx!=null){
    var dx=e.__tx-e.x,dz=e.__tz-e.z,dist=Math.hypot(dx,dz),k=1;
    if(dist>8){e.x=e.__tx;e.z=e.__tz;}
    else{k=1-Math.exp(-dt*10);e.x+=dx*k;e.z+=dz*k;}
    e.face=angLerp(e.face,e.__tf!=null?e.__tf:e.face,Math.min(1,dt*10));
    var spd=dt>0?dist*k/dt:0;
    e.moveAmt=Math.max(0,Math.min(1.2,(e.__tmv!=null?e.__tmv:spd/Math.max(0.5,e.def.speed))));
    if(dist<0.03&&!(e.atkT>0))e.moveAmt=Math.min(e.moveAmt,0.15);
  }
  if(e.atkT>0)e.atkT-=dt;
  e.ph+=dt*Math.max(0.4,e.moveAmt)*3.2/Math.max(0.5,e.scale||1);
  try{poseWorld(e);}catch(err){}
}
if(typeof origUpdateEnemy==='function'){
  window.updateEnemy=function(e,dt){
    if(e&&e.__remote){updateRemote(e,dt);return;}
    if(started&&e&&!e.idle&&!e.dead){
      if(isHost)return hostUpdateEnemy(e,dt);
      if(e.__nid){if(lastEnemySnapAt&&Date.now()-lastEnemySnapAt>1500)return origUpdateEnemy(e,dt);return guestUpdateEnemy(e,dt);}
    }
    return origUpdateEnemy(e,dt);
  };
}
// penanda rekan: rompi + topi teal + alas glow, jelas bukan musuh
var origDrawEnemy=window.drawEnemy;
if(typeof origDrawEnemy==='function'){
  window.drawEnemy=function(D,e){
    if(typeof G!=='undefined'&&G&&window.__bwGrenDrawnAt!==G.time){window.__bwGrenDrawnAt=G.time;
      try{drawRemoteGrens(D);}catch(err){}}
    origDrawEnemy(D,e);
    if(e&&e.__remote){
      try{
        var fx=Math.sin(e.face),fz=Math.cos(e.face);
        // rompi/rambut/sarung tangan/boot sekarang digambar drawBody asli (type player), tanpa overlay topi lagi
        drawRemoteWeapon(D,e,fx,fz);
      }catch(err){}
    }
  };
}
function drawRemoteWeapon(D,e,fx,fz){
  var wid=e.__wid||'p9',model=(typeof WEAPONS!=='undefined'&&WEAPONS[wid])?WEAPONS[wid].model:(wid==='knife'?'knife':'pistol');
  var c=Math.cos(e.face),sn=Math.sin(e.face),y0=e.ay||0;
  var aim=Math.max(-0.9,Math.min(0.9,e.__pitch||0));
  var rec=e.__fireT>0?Math.min(1,e.__fireT/0.12):0;
  var hipY=0.92,ny=hipY+0.53,nz=0.03;
  var lx=(model==='dual'?0.18:0.10),ly=ny-0.14+aim*0.38,lz=nz+0.36-rec*0.07;
  if(model==='knife'&&e.__knifeT>0){var kp=1-e.__knifeT/0.35,ks=Math.sin(kp*Math.PI);lx=0.20-ks*0.34;ly=ny-0.16-ks*0.10;lz=nz+0.36+ks*0.22;}
  var wx=e.x+c*lx+sn*lz,wz=e.z-sn*lx+c*lz,wy=ly+y0;
  if(model==='knife'){
    D.ybox(wx,wy,wz,0.02,0.025,0.07,e.face,[0.15,0.13,0.12],0,TX.cloth);
    D.ybox(wx+fx*0.16,wy+aim*0.05,wz+fz*0.16,0.008,0.028,0.11,e.face,[0.85,0.88,0.92],0.25,TX.white);
    return;
  }
  if(typeof drawGunWorld==='function'&&typeof WEAPONS!=='undefined'&&WEAPONS[wid])
    drawGunWorld(D,wid,wx,wy,wz,e.face,0.95,{lv:e.__wlv||1,mythic:!!e.__myth});
  if(e.__fireT>0){ // muzzle flash saat teman menembak
    var ml=(model==='pistol'||model==='revolver'||model==='dual')?0.34:0.62;
    D.ybox(wx+fx*ml,wy+0.05+aim*0.2,wz+fz*ml,0.09,0.09,0.15,e.face,[1,0.75,0.3],1,TX.glow);
  }
}
// remote avatar pemain + label nama
function applySkin(e,idx){
  var sk=skinOf(idx);e.__skin=skinIdx(idx);e.__skinDef=sk;
  e.type='player'; // model+tekstur asli game, cabang pemain di drawBody (bukan zombie)
  e.def=Object.assign({},e.def,{radius:0.01,mass:1e6,hp:1e9,pts:0,lean:0.02,speed:3.6,
    col:{skin:sk.skin.slice(),shirt:sk.shirt.slice(),pants:sk.pants.slice(),eye:sk.eye.slice(),
      vest:sk.vest.slice(),hair:sk.hair.slice(),glove:sk.glove.slice(),boot:sk.boot.slice(),accent:sk.accent.slice()}});
}
function ensureAvatar(r){
  if(!G||!G.L||!G.P||G.state==='title'||G.state==='boot')return;
  if(r.avatar&&G.enemies.includes(r.avatar)){if(r.avatar.__skin!==skinIdx(r.skin))applySkin(r.avatar,r.skin);return;}
  window.__bwFromNet=true;
  var e;try{e=origSpawn('walker',(r.tx!=null?r.tx:r.x)||G.P.x,(r.tz!=null?r.tz:r.z)||G.P.z,G.curRoom||G.L.rooms[0],{idle:true});}catch(err){}
  window.__bwFromNet=false;
  if(!e)return;
  e.__remote=r.id;e.idle=true;e.rise=1;e.hp=e.maxHp=1e9;e.scale=1;e.moveAmt=0;e.ph=0;e.seed=0;
  e.vx=e.vz=e.kx=e.kz=0;e.wx=e.x;e.wz=e.z;e.wanderT=1e9;e.flash=0;e.flinch=0;e.atkT=0;e.strikeT=0;e.__spd=0;e.ay=r.ty||0;
  e.x=(r.tx!=null?r.tx:e.x);e.z=(r.tz!=null?r.tz:e.z);e.face=(r.tyaw||0)+Math.PI;
  e.__wid=r.wid||'p9';e.__wlv=r.wlv||1;e.__myth=!!r.myth;e.__pitch=r.pitch||0;e.__fireT=0;e.__knifeT=0;e.__kickT=0;e.__throwT=0;
  applySkin(e,r.skin); // skin pilihan pemain itu, tegak manusia bukan zombie
  posePlayer(e);
  r.avatar=e;
  if(!r.label){r.label=document.createElement('div');r.label.style.cssText='position:fixed;z-index:9996;pointer-events:none;background:rgba(0,0,0,.6);color:#2ee6c8;border:1px solid #2ee6c8;padding:2px 8px;border-radius:99px;font:700 12px Arial;transform:translate(-50%,-100%)';document.body.appendChild(r.label);}
  r.label.style.color=skinOf(r.skin).hex;r.label.style.borderColor=skinOf(r.skin).hex;r.label.textContent=r.name||'Pemain';
}
function project(r){
  if(!r.label||!G.P)return;
  var ax=r.avatar?r.avatar.x:(r.tx||0),az=r.avatar?r.avatar.z:(r.tz||0);var dx=ax-G.P.x,dz=az-G.P.z,dist=Math.hypot(dx,dz);
  var ang=Math.atan2(-dx,-dz)-G.P.yaw;
  while(ang>Math.PI)ang-=Math.PI*2;while(ang<-Math.PI)ang+=Math.PI*2;
  if(Math.abs(ang)>1.2||dist<0.5||dist>40){r.label.style.display='none';return;}
  r.label.style.display='block';
  r.label.style.left=(innerWidth/2+Math.tan(ang)*(innerWidth/2)/Math.tan(0.7))+'px';
  r.label.style.top=(innerHeight/2-70/Math.max(1,dist))+'px';
  r.label.textContent=(r.name||'Pemain')+' · '+Math.round(dist)+'m · HP '+Math.max(0,Math.round(r.hp||0));
}
function publishPos(){
  if(!started||!connected||typeof G==='undefined'||!G||!G.P||!G.run)return;
  var cg=null;try{cg=(typeof curGun==='function')?curGun():null;}catch(e){}
  pub(base()+'/p/'+myId,{id:myId,name:($('bwName')||{}).value||'Pemain',x:+G.P.x.toFixed(2),z:+G.P.z.toFixed(2),y:+(G.P.y||0).toFixed(2),vy:+(G.P.vy||0).toFixed(2),vx:+(G.P.vx||0).toFixed(2),vz:+(G.P.vz||0).toFixed(2),yaw:+G.P.yaw.toFixed(2),pitch:+(G.P.pitch||0).toFixed(2),hp:G.P.hp,dead:!!G.P.dead,skin:mySkin,wid:cg?cg.id:'knife',wlv:cg?cg.lv:1,myth:cg?!!cg.mythic:false,fc:fireSeq,kc:knifeSeq,kickc:kickSeq,gc:grenSeq,floor:G.run.floor,seed:G.run.seed,host:isHost,roomIdx:(G.curRoom&&G.L)?G.L.rooms.indexOf(G.curRoom):-1,combatIdx:(G.combatRoom&&G.L)?G.L.rooms.indexOf(G.combatRoom):-1,ret:(myRespawn.phase&&myRespawn.phase!=='wipe')?1:0,respawnPhase:myRespawn.phase||'',respawnSeq:myRespawn.seq,t:Date.now()});
}
// deteksi lompat tiap frame: kirim langsung saat kaki lepas tanah, jangan tunggu interval posisi
setInterval(function(){
  if(!started||!connected||typeof G==='undefined'||!G||!G.P)return;
  var ground=G.P.onGround!==false&&(G.P.y||0)<=0.01;
  if(wasGround&&!ground&&(G.P.vy||0)>1){
    pub(base()+'/act',{id:myId,type:'jump',x:+G.P.x.toFixed(2),z:+G.P.z.toFixed(2),y:+(G.P.y||0).toFixed(2),vy:+(G.P.vy||0).toFixed(2)});
    publishPos();
  }
  wasGround=ground;
},16);
// simulasi granat teman per-frame (ledakan sinkron, bukan nunggu interval jaringan)
var __bwGrenLast=Date.now();
setInterval(function(){
  var now=Date.now(),dt=Math.min(0.05,(now-__bwGrenLast)/1000);__bwGrenLast=now;
  if(started){try{updateRemoteGrens(dt);}catch(e){}try{watchDoors();}catch(e){}}
},16);
setInterval(function(){
  if(!started)return;
  try{checkTeamRespawn();}catch(e){} // respawn/pintu lokal tetap jalan walau MQTT sempat putus
  if(!connected)return;
  publishPos();
  if(isHost)publishPresence(false);
  // gerbang misi berkala: posisi pemain telat baru tiba -> host mulai; guest ulangi 'ready'
  try{
    if(isHost)hostCheckPendingMissions();
    else Object.keys(pendingMissions).forEach(function(key){
      var pm=pendingMissions[key],rm=(G&&G.L)?G.L.rooms[pm.room]:null;
      if(!rm||rm.state!=='idle'||!G.run||pm.floor!==G.run.floor){delete pendingMissions[key];return;}
      openMissionDoors(rm);
      var me=roomPlayers().filter(function(pl){return pl.self;})[0];
      if(me&&insideMission(rm,me)){
        if(roomPlayers().length<=1)startMissionNow(rm); // host disconnect: jangan softlock
        else requestMissionReady(rm);
      }
    });
    // pemain gabung telat saat misi sudah jalan: buka pintu sampai dia masuk, lalu kunci lagi
    if(G&&G.combatRoom&&G.combatRoom.state==='combat'){
      var lockInfo2=refreshMissionLock(G.combatRoom);
      if(lockInfo2.pending.length){
        // pagar terbuka KHUSUS pemain baru join/respawn sampai masuk+ketemu teman;
        // pemain yang sudah di dalam tetap dijepit barrier (tidak bisa tembus keluar)
        openMissionDoors(G.combatRoom);
        if(Date.now()-lateDoorToastAt>5000){lateDoorToastAt=Date.now();
          missionToast('Pagar misi dibuka untuk pemain yang mau masuk ('+lockInfo2.admitted.length+'/'+lockInfo2.players.length+' sudah di dalam)','info');}
      }else lockMissionDoorsSolid(G.combatRoom); // semua di dalam: kunci solid, badan tidak tembus pagar
    }
  }catch(e){}
  Object.values(remotes).forEach(function(r){
    if(Date.now()-r.seen>6000){if(r.label)r.label.style.display='none';if(r.avatar&&G.enemies.includes(r.avatar))G.enemies.splice(G.enemies.indexOf(r.avatar),1);r.avatar=null;return;}
    ensureAvatar(r);
    project(r);
  });
  if(isHost&&started&&G&&G.projs){ // asam spitter/boss kena guest juga
    for(var pi=G.projs.length-1;pi>=0;pi--){var pr=G.projs[pi];if(pr.kind!=='acid')continue;
      var hitR=null;Object.values(remotes).forEach(function(rm){
        if(Date.now()-rm.seen>3000||rm.dead||!(rm.hp>0))return;
        if(Math.hypot(rm.tx-pr.x,rm.tz-pr.z)<0.6&&Math.abs(pr.y-((rm.ty||0)+1))<1.0)hitR=rm;
      });
      if(hitR){pub(base()+'/hurt',{id:myId,to:hitR.id,dmg:Math.round(pr.dmg*10)/10,fx:pr.x-pr.vx,fz:pr.z-pr.vz});G.projs.splice(pi,1);}
    }
  }
  if(isHost&&G&&G.enemies&&Date.now()-lastEnemySnap>120){
    lastEnemySnap=Date.now();
    var list=G.enemies.filter(function(e){return !e.__remote&&!e.idle&&!e.dead}).map(function(e){
      if(!e.__nid)e.__nid=nextNid++;
      return {i:e.__nid,t:e.type,x:+e.x.toFixed(2),z:+e.z.toFixed(2),h:Math.round(e.hp),m:Math.round(e.maxHp),f:+e.face.toFixed(2),r:G.L?G.L.rooms.indexOf(e.room):0,tg:e.__targetId||'',mv:+(e.moveAmt||0).toFixed(2),atk:e.atkT>0?1:0,ay:+(e.ay||0).toFixed(2),sub:+(e.sub||0).toFixed(2),cr:e.crawl?1:0};
    });
    var clearedRoom=-1,cleared=false,clearedRooms=[];
    if(G.L&&G.run){for(var i=0;i<G.L.rooms.length;i++){var rm=G.L.rooms[i];if(rm.state==='cleared'&&(rm.type==='combat'||rm.type==='exit')){clearedRoom=i;cleared=true;clearedRooms.push(i);}}}
    var mission=null;
    if(G.combatRoom)mission={room:G.L.rooms.indexOf(G.combatRoom),floor:G.run?G.run.floor:1,state:'combat',
      doorsOpen:(function(){try{return refreshMissionLock(G.combatRoom).pending.length>0;}catch(err){return false;}})()};
    else{var pk=Object.keys(pendingMissions)[0];if(pk)mission={room:pendingMissions[pk].room,floor:pendingMissions[pk].floor,state:'waiting',doorsOpen:true};}
    pub(base()+'/e',{id:myId,floor:G.run?G.run.floor:1,list:list,cleared:cleared,clearedRoom:clearedRoom,clearedRooms:clearedRooms,mission:mission,music:hostMusicState(),t:Date.now()});
  }
},50);
// Auto-connect sejak game dibuka: daftar room publik langsung terisi
// tanpa buka panel / tanpa Refresh, host presence langsung tampil.
mqttConnect(function(){subscribeLobby();renderRoomList();});
setInterval(function(){var pn=$('bwPanel');if(pn&&pn.style.display==='flex')renderRoomList();},1000);
window.__BW_ONLINE__={id:myId,broker:BROKER,lobbyRooms:lobbyRooms,freshRooms:freshRooms,renderRoomList:renderRoomList,finishRoomLocal:finishRoomLocal,leaveRoom:leaveRoom,_pendingJoin:function(){return pendingJoin;},checkTeamRespawn:checkTeamRespawn,anyTeamReturning:anyTeamReturning,openAllDoors:openAllDoors,relockCombatDoorsIfReady:relockCombatDoorsIfReady,_state:function(){return {started:started,isHost:isHost,phase:myRespawn.phase,seq:myRespawn.seq};},_setStarted:function(v,host){started=!!v;isHost=!!host;},_setRemote:function(id,r){remotes[id]=Object.assign({id:id,seen:Date.now()},r||{});},_clearRemotes:function(){remotes={};},refreshMissionLock:refreshMissionLock,applyEnemies:applyEnemies,hostMusicState:hostMusicState,applyMusicSync:applyMusicSync,enforceMissionBarrier:enforceMissionBarrier,insideMission:insideMission,_missionLock:function(){return missionLock;},spawnSlotOffset:spawnSlotOffset,applySpawnSpacing:applySpawnSpacing,_resetMissionLock:function(){missionLock={key:'',admitted:{},seen:{},enteredAt:{}};}};
})();
