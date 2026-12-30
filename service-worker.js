// TORREMOLINOS — Scoped offline cache. May be content-hashed in deployment builds.
// Never delete caches belonging to other applications hosted on github.io.
const CACHE_PREFIX='torremolinos-';
const CACHE='torremolinos-v49';
const SCOPE_URL=new URL(self.registration.scope);
const FILES=[
  './','./index.html','./offline.html','./locale-accessibility.js','./approved-clean-2026.js','./footer-professional-2026.js','./brand/torremolinos-logo-clean.svg','./product-v6.js','./narrative-v7.js','./luminosity-v8.js','./apple-runtime.js','./craft-runtime.js','./favicon.svg','./manifest.webmanifest','./icons/apple-touch-icon.png','./icons/icon-192.png','./icons/icon-512.png',
  './brand/torremolinos-logo.svg','./brand/torremolinos-logo-light.svg','./brand/torremolinos-symbol.svg','./assets/illustrations/pride-flag-ai.svg','./legal/ai-transparency.html',
  './gallery/','./gallery/data.js','./gallery/app.js',
  './tu-torremolinos/','./tu-torremolinos/index.html','./tu-torremolinos/planner.js','./explore/','./explore/catalog.js','./explore/catalog-app.js',
  './assets/photos/home-review/explore-mare-800.webp','./assets/photos/home-review/explore-nogalera-800.webp','./assets/photos/home-review/explore-sapori-800.webp','./assets/photos/home-review/explore-primi-passi-800.webp',
  './explore/la-nogalera/','./explore/la-nogalera/data.js','./explore/la-nogalera/app.js',
  './album-motion.js','./listen/','./listen/content.js','./listen/language.js','./listen/en.html','./listen/it.html','./listen/de.html','./listen/fr.html','./listen/ru.html','./legal/','./legal/app.js','./legal/data.js',
  './assets/photos/home-review/home-mangiare-800.webp','./assets/photos/home-review/home-agenda-672.webp','./assets/photos/home-review/home-gallery-800.webp','./assets/photos/home-review/home-stories-800.webp',
  './assets/photos/home-review/gallery-forme-800.webp','./assets/photos/home-review/gallery-luce-800.webp','./assets/photos/home-review/gallery-dettagli-800.webp',
  './assets/photos/hero-apple-2026.webp','./assets/photos/hero-apple-2026-mobile.webp','./assets/photos/sound-headphones-torremolinos.webp','./assets/photos/home-review/sound-headphones-800.webp',
  './assets/photos/hero-torremolinos-desktop.webp',
  './assets/photos/hero-torremolinos-mobile.webp',
  './assets/photos/playa-palmeras-panorama.webp',
  './assets/photos/el-bajondillo-letrero.webp',
  './assets/photos/paseo-palmeras.webp',
  './assets/photos/costa-torremolinos.webp',
  './assets/photos/paseo-centro.webp',
  './assets/gallery/batch-03/g17-calle-san-miguel-navidad-vertical-640.webp','./assets/gallery/batch-03/g21-bajondillo-letrero-tortola-vertical-640.webp','./assets/gallery/batch-03/g26-ascensor-a-la-playa-horizontal-800.webp',
  './assets/gallery/batch-04/g31-bodega-guerola-horizontal-800.webp','./assets/gallery/batch-04/g34-cozy-inns-cafe-horizontal-800.webp',
  './assets/gallery/batch-05/g40-luces-avenida-palma-de-mallorca-horizontal-800.webp','./assets/gallery/batch-05/g43-pasaje-begona-cartel-vertical-640.webp','./assets/gallery/batch-05/g45-guadalupe-nogalera-fachada-horizontal-800.webp',
  './stories/','./stories/language.js','./stories/en.html','./stories/it.html','./stories/de.html','./stories/fr.html','./stories/ru.html','./agenda/', './agenda/app.js', './agenda/events.json','./home-agenda.js','./home-2027.css','./inner-2027.css','./inner-menu.js','./home-2027.js', './comer/', './comer/data.js', './comer/app.js',
  './stories/torremolinos-mucho-mas-que-sol-y-playa.html',
  './stories/torremolinos-mucho-mas-que-sol-y-playa-en.html','./stories/torremolinos-mucho-mas-que-sol-y-playa-it.html','./stories/torremolinos-mucho-mas-que-sol-y-playa-de.html','./stories/torremolinos-mucho-mas-que-sol-y-playa-fr.html','./stories/torremolinos-mucho-mas-que-sol-y-playa-ru.html',
  './stories/la-nogalera-donde-la-noche-tiene-historia.html',
  './stories/la-nogalera-donde-la-noche-tiene-historia-en.html','./stories/la-nogalera-donde-la-noche-tiene-historia-it.html','./stories/la-nogalera-donde-la-noche-tiene-historia-de.html','./stories/la-nogalera-donde-la-noche-tiene-historia-fr.html','./stories/la-nogalera-donde-la-noche-tiene-historia-ru.html',
  './stories/pasaje-begona-memoria-de-libertad.html',
  './stories/pasaje-begona-memoria-de-libertad-en.html','./stories/pasaje-begona-memoria-de-libertad-it.html','./stories/pasaje-begona-memoria-de-libertad-de.html','./stories/pasaje-begona-memoria-de-libertad-fr.html','./stories/pasaje-begona-memoria-de-libertad-ru.html',
  './stories/san-miguel-la-fiesta-que-saca-torremolinos-a-la-calle.html',
  './stories/san-miguel-la-fiesta-que-saca-torremolinos-a-la-calle-en.html','./stories/san-miguel-la-fiesta-que-saca-torremolinos-a-la-calle-it.html','./stories/san-miguel-la-fiesta-que-saca-torremolinos-a-la-calle-de.html','./stories/san-miguel-la-fiesta-que-saca-torremolinos-a-la-calle-fr.html','./stories/san-miguel-la-fiesta-que-saca-torremolinos-a-la-calle-ru.html',
  './stories/navidad-ano-nuevo-torremolinos-malaga-2026-2027.html',
  './stories/navidad-ano-nuevo-torremolinos-malaga-2026-2027-en.html','./stories/navidad-ano-nuevo-torremolinos-malaga-2026-2027-it.html','./stories/navidad-ano-nuevo-torremolinos-malaga-2026-2027-de.html','./stories/navidad-ano-nuevo-torremolinos-malaga-2026-2027-fr.html','./stories/navidad-ano-nuevo-torremolinos-malaga-2026-2027-ru.html'
];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(
        keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE)
          .map(key=>caches.delete(key))
      ))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  const url=new URL(req.url);
  // Only requests inside our registered scope are eligible for caching.
  // This explicitly excludes other projects (LUNE_X, MANZO AI, etc.)
  // even when they share the same github.io origin.
  if(req.method!=='GET'||url.origin!==SCOPE_URL.origin||
     !url.pathname.startsWith(SCOPE_URL.pathname))return;
  event.respondWith(
    fetch(req).then(resp=>{
      if(resp.ok){const copy=resp.clone();caches.open(CACHE).then(cache=>cache.put(req,copy))}
      return resp;
    }).catch(()=>caches.match(req).then(resp=>{
      if(resp)return resp;
      return req.mode==='navigate'?caches.match('./offline.html'):Response.error();
    }))
  );
});
