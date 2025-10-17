const CACHE_NAME = 'lobo-fashion-v1';
const OFFLINE_URL = '/index.html';
const FILES_TO_CACHE = [
  '/',
  '/index.html',
  '/styles.css',
  '/main.js',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

self.addEventListener('install', (evt)=>{
  evt.waitUntil((async ()=>{
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(FILES_TO_CACHE);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (evt)=>{
  evt.waitUntil((async ()=>{
    const keys = await caches.keys();
    await Promise.all(keys.map(k => { if(k !== CACHE_NAME) return caches.delete(k); }));
    self.clients.claim();
  })());
});

self.addEventListener('fetch', (evt)=>{
  if(evt.request.mode === 'navigate'){
    evt.respondWith((async ()=>{
      try{ const preload = await evt.preloadResponse; if(preload) return preload; const response = await fetch(evt.request); return response; }
      catch(err){ const cache = await caches.open(CACHE_NAME); return await cache.match(OFFLINE_URL); }
    })());
    return;
  }
  evt.respondWith(caches.match(evt.request).then(resp => resp || fetch(evt.request)));
});
