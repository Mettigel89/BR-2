const VERSION='br-v5-2025-10-27';
const CACHE=`br-precache-${VERSION}`;
const ASSETS=['/','/index.html','/manifest.webmanifest','/service-worker.js',
'/assets/js/br-qrpdf.js','/assets/js/qrcode.min.js',
'/assets/icons/icon-192.png','/assets/icons/icon-512.png','/assets/icons/maskable-192.png','/assets/icons/maskable-512.png','/assets/icons/apple-touch-180.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))).then(()=>self.clients.claim())});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const html=r.headers.get('accept')?.includes('text/html');
  if(html){ e.respondWith(caches.match('/index.html').then(m=>m||fetch(r))); return; }
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const copy=res.clone(); caches.open(CACHE).then(c=>c.put(r,copy)); return res;})));
});