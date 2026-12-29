// À la salle, le réseau est mauvais : l'appli s'ouvre depuis la copie locale si la réponse tarde, et marche hors ligne.
// L'origine est partagée avec d'autres apps : on ne touche qu'aux caches « muscu-2027-* ».
const VERSION = 'v1', CACHE = 'muscu-2027-' + VERSION, LOURD = 'muscu-2027-lourd-1'; // LOURD : fichiers qui ne changent pas (détecteur, 3D, police)
const FICHIERS = ["./", "index.html", "css/app.css", "fonts/archivo.woff2", "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "/vie-hub/commun/sauvegarde.js", "vendor/three.min.js", "data/corps.bin", "js/app.js", "js/coach/camera.js", "js/coach/dispo.js", "js/coach/mesures.js", "js/coach/moteur.js", "js/coach/regles.js", "js/demande.js", "js/exercices.js", "js/ia.js", "js/micro.js", "js/mouvements.js", "js/muscles.js", "js/pages/carnet.js", "js/pages/coach.js", "js/pages/exo.js", "js/pages/faire.js", "js/pages/programme.js", "js/pages/seance.js", "js/pages/seances.js", "js/pages/trouver.js", "js/rig.js", "js/scene-page.js", "js/scene.js", "js/seances-lib.js", "js/stock.js", "js/temps.js", "js/ui.js", "data/coach.js", "data/liste.js", "data/seances.js", "data/textes.js"];
const VIGNETTES = ["abduction-poulie", "abduction", "adduction", "arnold", "barre-front", "bulgare", "crunch-poulie", "crunch", "curl-araignee", "curl-barre", "curl-concentre", "curl-corde", "curl-halteres", "curl-incline", "curl-inverse", "curl-marteau", "curl-poulie", "curl-pupitre", "dc-barre", "dc-halteres", "dc-machine", "dc-serre", "dd-barre", "de-halteres", "de-machine", "di-barre", "di-halteres", "di-smith", "dips-banc", "dips-pecs", "dips-triceps", "dm-barre", "ecarte-halteres", "ecarte-incline", "ecarte-poulie-basse", "ecarte-poulie-haute", "ecarte-poulie", "face-pull", "fentes", "fermier", "fessier-poulie", "front-halteres", "gobelet", "good-morning", "hack-squat", "hip-thrust", "kickback", "lat-halteres", "lat-machine", "lat-poulie", "leg-curl-assis", "leg-curl-couche", "leg-extension", "lombaires", "mollets-assis", "mollets-debout", "mollets-presse", "oiseau-machine", "oiseau-poulie", "oiseau", "pec-deck", "planche-cote", "planche", "poignets", "pompes", "presse", "pull-over", "releve-genoux", "releve-jambes", "rotation-poulie", "roue", "row-barre", "row-haltere", "row-incline", "row-machine", "row-menton", "row-poulie", "row-tbar", "row-un-bras-poulie", "russian-twist", "sdt-roumain-halteres", "sdt-roumain", "sdt-sumo", "sdt", "shrug-barre", "shrug-halteres", "squat-avant", "squat-smith", "squat", "step-up", "swing", "tirage-bras-tendus", "tirage-large", "tirage-serre", "tirage-sup", "tractions-sup", "tractions", "tri-barre", "tri-corde", "tri-nuque-corde", "tri-nuque-haltere"];
const fixe = u => /\/(vendor|fonts)\//.test(u.pathname);

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), l = await caches.open(LOURD);
  await Promise.all(FICHIERS.map(async f => { const d = fixe(new URL(f, location.href)) ? l : c; if (d === l && await l.match(f)) return; await d.add(f).catch(() => { }); }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('muscu-2027-') && k !== CACHE && k !== LOURD) await caches.delete(k);
  await self.clients.claim();
  const c = await caches.open(CACHE); for (const v of VIGNETTES) { const f = `vignettes/${v}.webp`; if (!await c.match(f)) await c.add(f).catch(() => { }); } // en douceur, après l'ouverture
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !(u.href.startsWith(self.registration.scope) || u.pathname === '/vie-hub/commun/sauvegarde.js')) return;
  e.respondWith((async () => {
    const c = await caches.open(fixe(u) ? LOURD : CACHE), deja = await c.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' && await c.match('index.html'));
    if (deja && fixe(u)) return deja;
    const net = fetch(r).then(async rep => { if (rep.status === 200) await c.put(r, rep.clone()).catch(() => { }); return rep; });
    if (!deja) return net; net.catch(() => { }); e.waitUntil(net.catch(() => { }));
    return Promise.race([net.then(rep => rep.ok ? rep : deja).catch(() => deja), new Promise(ok => setTimeout(ok, 2500, deja))]);
  })());
});
