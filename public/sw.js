const CACHE='kana-pop-v4';
const VOICES=['femme-grave','femme','homme','homme-grave'].flatMap(v=>[`/voices/${v}.json`,`/voices/${v}.bin`]);
const FONTS=['round-Medium','round-ExtraBold','round-Black','noto','dela','rocknroll','yusei','reggae','potta','kaisei'].map(f=>`/fonts/${f}.woff2`);
const CORE=['/','/manifest.webmanifest','/icon.svg',...FONTS];
const isStatic=path=>/^\/(voices|fonts|assets)\//.test(path);
const store=async(request,response)=>{if(response.ok){const cache=await caches.open(CACHE);await cache.put(request,response.clone())}return response};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(async c=>{await c.addAll(CORE);await c.addAll(VOICES).catch(()=>{})}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==location.origin)return;
  if(isStatic(url.pathname)){e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>store(e.request,r))));return}
  e.respondWith(fetch(e.request).then(r=>store(e.request,r)).catch(()=>caches.match(e.request).then(hit=>hit||caches.match('/'))));
});
