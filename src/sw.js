// Scope by directory so two installations on the same origin can coexist.
// Only an explicit save writes the index. An incomplete download cannot
// replace the last playable edition. Artwork paths are content-addressed.
const base = self.registration.scope;
const cacheName = 'firelock-pack:' + base;
self.addEventListener('activate', event=>event.waitUntil(self.clients.claim()));
// A page restored during activation can miss the initial claim. Let that
// page request control again without replacing the worker or reloading.
self.addEventListener('message',event=>{
  if(event.data==='firelock-claim') event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(base)) return;
  // Route fragments and query strings refer to the same cached document.
  const path=new URL(request.url).pathname.slice(new URL(base).pathname.length);
  // A repair must reach the host instead of serving a known corrupt entry.
  if(request.cache==='reload'&&/^assets\/[a-f0-9]{24}\.(?:jpg|webp|js|wasm)$/.test(path)) return;
  // Refresh manifest and icons from the host during an explicit save.
  if(request.cache==='no-store'&&['manifest.webmanifest','field-192.png','field-512.png'].includes(path)) return;
  const home=request.mode==='navigate'&&(path===''||path==='index.html');
  if(!home&&!/^assets\/[a-f0-9]{24}\.(?:jpg|webp|js|wasm)$/.test(path)&&
    !['manifest.webmanifest','field-192.png','field-512.png'].includes(path)) return;
  const key=base+(home?'index.html':path);
  event.respondWith(caches.match(key,{cacheName}).catch(()=>null).then(hit=>hit||fetch(request)));
});
