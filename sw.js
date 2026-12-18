const CACHE="soh-v13";
const ASSETS=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png"];

/* Precache tahan-gagal: kalau satu aset (mis. icon) belum ada di repo, install SW tidak ikut gagal. */
self.addEventListener("install",e=>{
  e.waitUntil(
    caches.open(CACHE)
      .then(c=>Promise.all(ASSETS.map(a=>c.add(new Request(a,{cache:"reload"})).catch(()=>{}))))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

/* Halaman (html/js): ambil dari internet dulu agar selalu terbaru, fallback ke cache saat offline.
   Aset lain (icon, manifest): dari cache dulu karena jarang berubah. */
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  const isPage=r.mode==="navigate"||/\.(html|js)$/.test(new URL(r.url).pathname);
  e.respondWith(caches.open(CACHE).then(async c=>{
    if(isPage){
      try{
        const res=await fetch(r,{cache:"no-cache"});
        if(res&&res.ok)c.put(r,res.clone());
        return res;
      }catch(_){
        return (await c.match(r,{ignoreSearch:true}))||(await c.match("index.html"))||(await c.match("./"))||new Response("Offline",{status:503});
      }
    }
    const hit=await c.match(r,{ignoreSearch:true});
    if(hit)return hit;
    const res=await fetch(r).catch(()=>null);
    if(res&&res.ok)c.put(r,res.clone());
    return res||new Response("Offline",{status:503});
  }));
});
