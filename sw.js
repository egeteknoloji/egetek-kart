const VER="1.33",V="egetek-v"+VER,F=["./index.html","./icon.svg","./manifest.json","./icon-192.png","./icon-512.png","./icon-maske-512.png","./icon-180.png","./bildirim-96.png"],REM="egetek-rem",TAG="egetek-ozet";
/* Kurulum: dosyalar sunucudan taze alınır. index.html aynı sürümde değilse (yükleme yarım kaldıysa) kurulum iptal olur, sonra yeniden denenir. */
self.addEventListener("install",e=>{e.waitUntil((async()=>{
  const got=[];for(const f of F){const r=await fetch(f,{cache:"reload"});if(!r.ok)throw new Error(f+" "+r.status);got.push([f,r])}
  const t=await got[0][1].clone().text();if(!t.includes('const VER="'+VER+'"'))throw new Error("index.html sürümü farklı");
  const c=await caches.open(V);for(const [f,r] of got)await c.put(f,r)})())});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==V&&k!==REM&&k.startsWith("egetek"))await caches.delete(k);
  await self.clients.claim();
  /* beklenmez: bildirim takılsa da uygulamanın açılışını geciktirmesin */
  self.registration.getNotifications().then(L=>L.forEach(n=>{if(n.tag!==TAG)n.close()})).catch(()=>{}).then(check)})())});
/* takılmaya karşı süre sınırı */
const later=ms=>new Promise(r=>setTimeout(r,ms));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
  const root=new URL("./",location.href).pathname,p=u.pathname;if(/\/(surum\.json|sw\.js)$/.test(p))return;
  const f=p===root||p===root+"index.html"?"./index.html":F.find(x=>root+x.slice(2)===p);if(!f)return;
  e.respondWith(Promise.race([caches.open(V).then(c=>c.match(f)).catch(()=>null),later(3000)]).then(r=>r||fetch(e.request)))});

/* ---------- bildirimler: tek özet bildirim ---------- */
let chain=Promise.resolve();
const check=()=>chain=chain.then(()=>Promise.race([remCheck(),later(10000)])).catch(()=>{});
async function remCheck(){const c=await caches.open(REM),r=await c.match("rem.json");if(!r)return;const d=await r.json(),now=Date.now();
  const open=(await self.registration.getNotifications({tag:TAG}))[0];
  const act=d.on?d.list.filter(x=>x.at<=now&&now-x.at<864e5).sort((a,b)=>b.at-a.at):[];
  const sr=await c.match("shown.json"),sh=sr?await sr.json():{};
  const fresh=act.filter(x=>!sh[x.k]);act.forEach(x=>sh[x.k]=1);
  Object.keys(sh).forEach(k=>{if(!d.list.some(x=>x.k===k))delete sh[k]});
  if(!act.length){if(open)open.close()}
  else{const L=act.slice(0,6).map(x=>(act.length>1?"• ":"")+(act.length>1?x.t.replace(/\n/g," · "):x.t)),body=L.join("\n")+(act.length>6?"\n+"+(act.length-6)+" hatırlatma daha":"");
    const o={body,icon:"icon-192.png",badge:"bildirim-96.png",tag:TAG},title=act.length>1?"Ödeme Takip · "+act.length+" hatırlatma":"EGETEK Ödeme Takip";
    if(fresh.length)await self.registration.showNotification(title,Object.assign(o,{renotify:true}));
    else if(open&&open.body!==body)await self.registration.showNotification(title,Object.assign(o,{silent:true}))}
  await c.put("shown.json",new Response(JSON.stringify(sh)))}
self.addEventListener("periodicsync",e=>{if(e.tag===REM)e.waitUntil(check())});
self.addEventListener("message",e=>{const m=e.data||{};
  if(m.t==="ver"&&e.ports[0])e.ports[0].postMessage(VER);
  else if(m.t==="skip")self.skipWaiting();
  else if(m.t==="rem")e.waitUntil(check());
  else if(m.t==="test")e.waitUntil(self.registration.showNotification("EGETEK Ödeme Takip",{body:"Bildirimler açıldı",icon:"icon-192.png",badge:"bildirim-96.png",tag:"egetek-test"}))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(L=>{for(const c of L){if("focus" in c)return c.focus()}return self.clients.openWindow("./index.html")}))});
