const CACHE='kana-pop-v12';
const VOICE_CACHE='kana-pop-voices-6';
const FONTS=['round-Medium','round-ExtraBold','round-Black','noto','dela','rocknroll','yusei','reggae','potta','kaisei'].map(f=>`/fonts/${f}.woff2`);
const CORE=['/','/manifest.webmanifest','/icon.svg',...FONTS];
const isStatic=path=>/^\/(fonts|assets)\//.test(path);
const store=async(request,response)=>{if(response.ok){const cache=await caches.open(CACHE);await cache.put(request,response.clone())}return response};
const install=async()=>{const cache=await caches.open(CACHE);const page=await(await fetch('/',{cache:'no-cache'})).text();const assets=page.match(/\/assets\/[^"]+/g)||[];await cache.addAll([...assets,...CORE])};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(install())});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&k!==VOICE_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/voices/'))return;
  if(isStatic(url.pathname)){e.respondWith(caches.match(e.request,{ignoreVary:true}).then(hit=>hit||fetch(e.request).then(r=>store(e.request,r))));return}
  e.respondWith(fetch(e.request).then(r=>store(e.request,r)).catch(()=>caches.match(e.request).then(hit=>hit||caches.match('/'))));
});
