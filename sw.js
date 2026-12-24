// YakuGames demo service worker: sajikan asset demo besar yang dipecah chunk
const CACHE='yakugames-demo-v1';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
function ctype(u){const x=u.toLowerCase();
 if(x.endsWith('.html')||x.endsWith('.htm'))return 'text/html';
 if(x.endsWith('.js')||x.endsWith('.mjs'))return 'text/javascript';
 if(x.endsWith('.css'))return 'text/css';
 if(x.endsWith('.json'))return 'application/json';
 if(x.endsWith('.wasm'))return 'application/wasm';
 if(x.endsWith('.png'))return 'image/png';
 if(x.endsWith('.jpg')||x.endsWith('.jpeg'))return 'image/jpeg';
 if(x.endsWith('.webp'))return 'image/webp';
 if(x.endsWith('.mp3'))return 'audio/mpeg';
 if(x.endsWith('.ogg'))return 'audio/ogg';
 if(x.endsWith('.mp4'))return 'video/mp4';
 return 'application/octet-stream'}
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(url.origin!==self.location.origin||!url.pathname.includes('/demo/'))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const hit=await cache.match(e.request.url);
  if(hit)return hit;
  try{
   const manRes=await cache.match(self.location.origin+'/__yakugames_demo_manifest__.json');
   if(manRes){const man=await manRes.json();const parts=man[e.request.url];
    if(parts&&parts.length){
     const blobs=[];
     for(const p of parts){const r=await fetch(p);if(!r.ok)throw new Error('part '+r.status);blobs.push(await r.blob())}
     const blob=new Blob(blobs,{type:ctype(e.request.url)});
     const res=new Response(blob,{headers:{'Content-Type':ctype(e.request.url)}});
     await cache.put(e.request.url,res.clone());
     return res;}}
  }catch(err){}
  return fetch(e.request);
 })());
});
