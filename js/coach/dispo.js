import { COACH } from '../../data/coach.js'; import { TENIR, SANS_CAMERA } from './regles.js';
const vues = id => Object.entries((COACH[id] || { vues: {} }).vues).filter(([, v]) => v.n >= 0.76).sort((a, b) => b[1].n - a[1].n);
export const suivi = id => TENIR.has(id) || (!SANS_CAMERA.has(id) && vues(id).length > 0);
export const conf = id => COACH[id] || { vues: {} };
// où poser le téléphone : { az, txt }
export function placement(id) { if (id.startsWith('planche')) return { az: 90, txt: 'de profil, le corps en entier dans l’image' }; if (id === 'fermier') return { az: 0, txt: 'en face de toi, au bout de ton trajet' }; const v = vues(id)[0]; if (!v) return { az: 35, txt: 'de trois quarts' }; const y = v[1].y; return { az: +v[0], txt: y < 25 ? 'en face de toi' : y < 52 ? 'de trois quarts, entre la face et le profil' : y < 125 ? 'de profil' : 'derrière toi' }; }
