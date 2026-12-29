// Une seule scène 3D pour toute l'application : on la déplace d'une page à l'autre.
import { Scene3D, phase } from './scene.js';
import { MUSCLES } from './muscles.js';
import { Vector3 } from '../vendor/three.min.js';
import { pref, regle } from './stock.js';
import { $, $$, e } from './ui.js';
let S, toile, boucle, zone, obs, t0 = 0, vit = 1, joue = true, base = 0, cbMuscle;
export const NEUTRE = { id: 'neutre', poses: [{ a: { k: [17, 80, 0, 14] }, j: { t: [0.13, 0.08, 0] } }, { a: { k: [18, 80, 0, 15] }, j: { t: [0.13, 0.08, 0] }, sp: [-1.5, 0, 0] }], tempo: [1.8, 0.1, 1.8, 0.1], muscles: [], second: [], cam: [28, 7] };
const DOS = new Set(['delt-ar', 'trap', 'dos', 'dorsal', 'lomb', 'triceps', 'fessier', 'ischio', 'mollet']);
const calme = matchMedia('(prefers-reduced-motion: reduce)');
async function pret() { if (S) return S; toile = document.createElement('canvas'); toile.setAttribute('role', 'img'); S = new Scene3D(toile, { vue: pref().vue || 'muscles' }); await S.init(); gestes(); return S; }
function image(t) { boucle = requestAnimationFrame(image); if (document.hidden || !zone || !zone.isConnected) return; if (joue && S.ex) { const dt = Math.min(0.1, (t - t0) / 1000 || 0); base += dt * vit; const p = phase(S.ex, base); S.a(p.u); if (S.cible != null) { let d = ((S.cible - S.az + 540) % 360) - 180; if (Math.abs(d) < 0.5) S.cible = null; else S.az += d * Math.min(1, dt * 5); } S.dessine(); } t0 = t; }
function gestes() {
  let x, y, az, el, bouge; toile.addEventListener('pointerdown', v => { x = v.clientX; y = v.clientY; az = S.az; el = S.el; bouge = 0; toile.setPointerCapture(v.pointerId); }); toile.addEventListener('pointermove', v => { if (x == null) return; const dx = v.clientX - x, dy = v.clientY - y; bouge = Math.max(bouge, Math.hypot(dx, dy)); if (bouge < 5) return; S.cible = null; S.az = az - dx * 0.55; S.el = Math.max(-4, Math.min(65, el + dy * 0.35)); if (!joue) S.dessine(); });
  const fin = v => { if (x != null && bouge < 6 && cbMuscle && v.type === 'pointerup') { const m = sousLeDoigt(v); if (m) cbMuscle(m); } x = null; }; toile.addEventListener('pointerup', fin); toile.addEventListener('pointercancel', fin);
}
function sousLeDoigt(v) { const r = toile.getBoundingClientRect(), px = (v.clientX - r.left) / r.width * 2 - 1, py = 1 - (v.clientY - r.top) / r.height * 2, asp = r.width / r.height, p = new Vector3(), compte = {}; const mus = S.geo ? S.musc() : null; let zmin = 9; const l = []; for (let i = 0; i < mus.nv; i += 2) { S.mesh.getVertexPosition(i, p); p.project(S.cam); const d = Math.hypot((p.x - px) * asp, p.y - py); if (d < 0.05) { l.push([p.z, d, i]); if (p.z < zmin) zmin = p.z; } } for (const [z, d, i] of l) if (z < zmin + 0.004) { const m = MUSCLES[mus.mus[i * 4]][0]; if (m !== 'rien' && m !== 'cou') compte[m] = (compte[m] || 0) + 1 / (0.01 + d); } return Object.entries(compte).sort((a, b) => b[1] - a[1])[0]?.[0]; }
// o : { ex, vues (boutons), jeu (pause/vitesse), muscle(fn), az, el, heat }
export async function monter(el, o = {}) {
  el.classList.add('scene'); try { await pret(); } catch (x) { console.error(x); el.innerHTML = `<p style="padding:24px">La 3D ne marche pas sur cet appareil. ${o.ex && o.ex.id !== 'neutre' ? 'Voici l’image de l’exercice.' : 'Tu peux quand même chercher tes exercices.'}</p>${o.ex && o.ex.nom ? `<img src="vignettes/${o.ex.id}.webp" alt="${e(o.ex.nom)}">` : ''}`; return null; }
  if (!el.isConnected) return null; zone = el; cbMuscle = o.muscle; el.prepend(toile); toile.setAttribute('aria-label', o.ex && o.ex.nom ? `Démonstration en 3D : ${o.ex.nom}` : 'Corps en 3D'); S.zoom = o.zoom || 1; vit = 1; joue = !calme.matches; base = 0; S.cible = null;
  const taille = () => { const r = el.getBoundingClientRect(); if (r.width && r.height) { S.taille(r.width, r.height); if (S.ex) S.dessine(); } }; if (obs) obs.disconnect(); obs = new ResizeObserver(taille); obs.observe(el); montrer(o.ex || NEUTRE, o); taille();
  if (o.vues) { const d = document.createElement('div'); d.className = 'vues'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Affichage du corps'); d.innerHTML = [['baton', 'Bâtons'], ['silhouette', 'Silhouette'], ['muscles', 'Muscles']].map(([k, n]) => `<button data-v="${k}" aria-pressed="${S.vue === k}">${n}</button>`).join(''); d.onclick = v => { const b = v.target.closest('[data-v]'); if (!b) return; S.setVue(b.dataset.v); regle({ vue: b.dataset.v }); $$('button', d).forEach(x => x.setAttribute('aria-pressed', x === b)); }; el.append(d); }
  if (o.jeu) { const d = document.createElement('div'); d.className = 'outil3d'; d.innerHTML = `<button data-l aria-label="Ralentir" aria-pressed="false">½</button><button data-p aria-label="${joue ? 'Pause' : 'Lecture'}">${joue ? 'Ⅱ' : '▶'}</button>`; d.onclick = v => { const b = v.target.closest('button'); if (!b) return; if (b.dataset.l != null) { vit = vit === 1 ? 0.4 : 1; b.textContent = vit === 1 ? '½' : '1×'; b.setAttribute('aria-label', vit === 1 ? 'Ralentir' : 'Vitesse normale'); } else { joue = !joue; b.textContent = joue ? 'Ⅱ' : '▶'; b.setAttribute('aria-label', joue ? 'Pause' : 'Lecture'); } }; el.append(d); }
  cancelAnimationFrame(boucle); boucle = requestAnimationFrame(image); return S;
}
export function montrer(ex, o = {}) { if (!S) return; S.setExercice(ex); if (o.az != null) { S.az = o.az; S.el = o.el ?? 6; } if (o.heat) S.teinte(o.heat); base = 0; if (!joue && ex.poses.length) { S.a(0.5); } S.setVue(o.vue || (o.vues === false ? 'muscles' : pref().vue || 'muscles')); }
export function allumer(muscles, fort = 1) { if (!S) return; const h = {}; for (const m of muscles) h[m] = fort; S.teinte(h, 'muscles'); if (S.vue !== 'muscles') S.setVue('muscles'); if (muscles.length) { const d = muscles.filter((m, i) => i < 3 && DOS.has(m)).length; S.cible = d * 2 >= Math.min(3, muscles.length) ? 205 : 28; if (!joue) { S.az = S.cible; S.dessine(); } } }
export function chaleur(h) { if (S) { S.teinte(h, 'muscles'); S.setVue('muscles'); } }
export function tourner(az) { if (S) S.cible = az; }
export function demonter() { cancelAnimationFrame(boucle); if (obs) obs.disconnect(); obs = null; if (toile) toile.remove(); zone = null; cbMuscle = null; }
