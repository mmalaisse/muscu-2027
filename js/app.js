import { $, $$, toast } from './ui.js';
const PAGES = { '': 'trouver', exo: 'exo', seances: 'seances', seance: 'seance', faire: 'faire', programme: 'programme', coach: 'coach', carnet: 'carnet' };
let quitter = null, tour = 0;
async function aller() {
  const h = location.hash.replace(/^#\/?/, ''), [p, ...a] = h.split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } }), nom = PAGES[p] || 'trouver', n = ++tour; if (quitter) { try { quitter(); } catch (x) { console.error(x); } quitter = null; }
  const onglet = { '': '', exo: '', seances: 'seances', seance: 'seances', faire: 'seances', programme: 'programme', coach: 'coach', carnet: 'carnet' }[p] ?? ''; for (const l of $$('#nav a')) { if (l.getAttribute('href') === '#/' + onglet) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current'); }
  try { const m = await import(`./pages/${nom}.js`); if (n !== tour) return; const page = $('#page'); page.innerHTML = ''; const f = await m.default(page, a, p); if (n !== tour) { if (f) f(); return; } quitter = f || null; document.title = (page.querySelector('h1')?.textContent || 'Muscu') + ' · Muscu'; if (premier) premier = false; else { page.focus({ preventScroll: true }); scrollTo(0, 0); } }
  catch (x) { console.error(x); if (n === tour) $('#page').innerHTML = '<h1>Cette page n’a pas pu s’ouvrir</h1><p>Vérifie ta connexion, puis recharge.</p><p><button class="b plein" onclick="location.reload()">Recharger</button></p>'; }
}
let premier = true; addEventListener('hashchange', aller); addEventListener('stock-plein', () => toast('Pas enregistré : le stockage du navigateur est plein.')); aller();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
