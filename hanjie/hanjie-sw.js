// Service Worker für „Hanjie“: hält die installierte Version fest, bis der blaue Update-Hinweis angetippt wird,
// und lässt die App auch ohne Internet starten.
// Seite: Cache zuerst (eigener Cache „hanjie-page“), damit Neuladen oder ein Neustart durch iOS die Version nicht
// von selbst wechselt. Nur ohne Kopie (erster Besuch) kommt sie aus dem Netz und wird gespeichert.
// Der Tipp auf den Hinweis legt die neue Seite in diesen Cache und lädt neu.
// Die Versionsprüfung (hanjie.html?v=…) geht am Service Worker vorbei ins Netz.
const C="hanjie-v1",PC="hanjie-page";
const PAGE=new URL("hanjie.html",self.location).href;
const FILES=["motive-1.js","hanjie.webmanifest","hanjie-icon-192.png","hanjie-icon-512.png","hanjie-icon-maskable-512.png"];
async function fromNet(){const res=await fetch(PAGE,{cache:"no-cache"});if(res.ok){const c=await caches.open(PC);await c.put(PAGE,res.clone())}return res}
self.addEventListener("install",e=>{e.waitUntil((async()=>{
  try{await (await caches.open(C)).addAll(FILES)}catch(err){}
  // Vorhandene Kopie behalten (Update des Service Workers), sonst die aktuelle Seite speichern
  if(!(await (await caches.open(PC)).match(PAGE)))try{await fromNet()}catch(err){}
  await self.skipWaiting()})())});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("hanjie-")&&n!==C&&n!==PC).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
  if(r.url.split(/[?#]/)[0]===PAGE){
    // Seite öffnen: Cache zuerst. Alle anderen Abrufe der Seite (Versionsprüfung, Hinweis-Tipp) gehen direkt ins Netz.
    if(r.mode==="navigate")e.respondWith((async()=>{const hit=await (await caches.open(PC)).match(PAGE);return hit||fromNet()})());
    return}
  const font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!font)return;
  // Die anderen Seiten von Denkart Games (Versionsprüfung für alle) gehen immer direkt ins Netz
  if(!font&&/(\/|\.html)$/.test(u.pathname))return;
  // Motive und gemalte Bilder ändern sich nie unter demselben Namen: einmal geladen, reicht der Cache
  if(/\/(bilder\/\d+\.webp|motive-\d+\.js)$/.test(u.pathname)){e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok){const k=res.clone();caches.open(C).then(c=>c.put(r,k))}return res})));return}
  // Schriften und Bilder: Cache zuerst, im Hintergrund erneuern
  e.respondWith(caches.match(r).then(hit=>{const net=fetch(r).then(res=>{if(res.ok||res.type==="opaque"){const k=res.clone();caches.open(C).then(c=>c.put(r,k))}return res}).catch(()=>hit);return hit||net}))});
