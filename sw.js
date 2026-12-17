// Offline play: keeps every file of the game (and the level layouts) on the device, so it
// runs with no connection. tools/stamp.mjs fills in VERSION and FILES on every deploy.
const VERSION = '02629ae35b9b';
const FILES = [
  "./index.html",
  "./css/style.css",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-180.png",
  "./icon-512.png",
  "./js/audio.js?v=6255d102d5",
  "./js/editor.js?v=bd9343d3ac",
  "./js/editstore.js?v=ea95e64c3d",
  "./js/gl.js?v=e3d1e3c5bd",
  "./js/kit-critters.js?v=abd1c06793",
  "./js/kit-decor.js?v=4a723fbe25",
  "./js/kit-furn.js?v=39bc52a901",
  "./js/kit-groups.js?v=9eb5811984",
  "./js/kit-home.js?v=a21c3e127a",
  "./js/kit-hospital.js?v=b4885bdbea",
  "./js/kit-planet.js?v=17b9e614a6",
  "./js/kit-school.js?v=f1633d117c",
  "./js/kit-shop.js?v=7458d8cf42",
  "./js/kit-space.js?v=6bd3d1e1f3",
  "./js/kit-xmas.js?v=573bf28829",
  "./js/kit.js?v=5852f0c75e",
  "./js/layout.js?v=25ba6e959c",
  "./js/layouts-index.js?v=887fddc035",
  "./js/levels/apartments.js?v=beea0ddab9",
  "./js/levels/hospital.js?v=b0b3a925f2",
  "./js/levels/office.js?v=13f00bc9ae",
  "./js/levels/school.js?v=8cd3c6619f",
  "./js/levels/shop.js?v=c03f0087be",
  "./js/levels/xmas.js?v=25281aa100",
  "./js/main.js?v=755676da2a",
  "./js/view.js?v=a97d20fbf1",
  "./js/world.js?v=7712a33e58",
  "./js/zoom-core.js?v=f310cc210a",
  "./js/zoom.js?v=4f192d832b",
  "./js/zoom/atom.js?v=a4577715c5",
  "./js/zoom/cell.js?v=e7535fbc34",
  "./js/zoom/city.js?v=7e2b8cbaaf",
  "./js/zoom/country.js?v=1a58484219",
  "./js/zoom/county.js?v=785e65b36a",
  "./js/zoom/house.js?v=04f1adecdc",
  "./js/zoom/kit-atom.js?v=22082f1222",
  "./js/zoom/kit-cell.js?v=0d67de1172",
  "./js/zoom/kit-city.js?v=20e9183ff2",
  "./js/zoom/kit-house.js?v=bdabf9a534",
  "./js/zoom/kit-maps.js?v=152ef2d752",
  "./js/zoom/maps.js?v=3f46709121",
  "./js/zoom/molecule.js?v=fdd39909f0",
  "./js/zoom/person.js?v=1cbf1ca4fb",
  "./js/zoom/quantum.js?v=f91280e837",
  "./js/zoom/state.js?v=085487242c",
  "./js/zoom/street.js?v=c7a34c864f",
  "./vendor/three.module.min.js?v=512c8b83df",
  "./layouts/apartments.json",
  "./layouts/hospital.json",
  "./layouts/office.json",
  "./layouts/school.json",
  "./layouts/shop.json",
  "./layouts/xmas.json",
  "./layouts/zoom-atom.json",
  "./layouts/zoom-cell.json",
  "./layouts/zoom-city.json",
  "./layouts/zoom-country.json",
  "./layouts/zoom-county.json",
  "./layouts/zoom-galaxy.json",
  "./layouts/zoom-house.json",
  "./layouts/zoom-molecule.json",
  "./layouts/zoom-person.json",
  "./layouts/zoom-planet.json",
  "./layouts/zoom-quantum.json",
  "./layouts/zoom-state.json",
  "./layouts/zoom-street.json"
];
const CACHE = 'fap-' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('fap-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const url = new URL(req.url);
  // the page itself: the newest when online, the saved copy when not
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) {
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  // level layouts (the editor can publish new ones at any time): the newest when online
  if (url.pathname.includes('/layouts/')) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  // everything else is versioned by its ?v= hash: the saved copy first
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; })));
});
