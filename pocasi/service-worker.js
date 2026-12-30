const VERSION="jd-pocasi-v1-pages";
const FILES=["NotoSansMono-Regular.woff2", "NotoSerif-Italic.woff2", "NotoSerif-Regular.woff2", "Phosphor-Bold.woff2", "VERSION.txt", "app.js", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon.svg", "index.html", "manifest.webmanifest", "site.css", "sun.js"];
const OLD=["pocasi-v4-shell-v6"];
const local=name=>new URL(name,self.registration.scope).href;
const urls=new Set(FILES.map(local));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(VERSION);
  await cache.addAll(FILES.map(name=>new Request(local(name),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()){
    if(name!==VERSION && (name.startsWith(VERSION.split('-v')[0]+'-v')||OLD.includes(name)))await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==self.location.origin)return;
  if(r.mode==='navigate'&&['','index.html','index'].some(path=>local(path)===u.origin+u.pathname))u.href=local('index.html');
  u.search='';u.hash='';
  if(!urls.has(u.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(VERSION);
    return (await cache.match(u.href))||fetch(r);
  })());
});
