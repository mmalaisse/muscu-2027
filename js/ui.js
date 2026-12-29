export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pl = (n, m, p) => `${n} ${n > 1 ? p || m + 's' : m}`;
let tt; export function toast(x, annuler) { let t = $('#toast'); t.innerHTML = `<span>${e(x)}</span>${annuler ? '<button>Annuler</button>' : ''}`; t.hidden = false; clearTimeout(tt); if (annuler) $('button', t).onclick = () => { annuler(); t.hidden = true; }; tt = setTimeout(() => { t.hidden = true; }, annuler ? 7000 : 3500); }
// contour des disques : la charge d'une séance se lit comme une barre (rouge exclu : le rouge veut dire « muscle travaillé »)
export const disques = min => { const n = min >= 75 ? [3, 2, 1] : min >= 60 ? [3, 2] : min >= 45 ? [3] : [1]; return `<span class="disques" aria-hidden="true">${n.map(k => `<i class="d${k}"></i>`).join('')}</span>`; };
export const vignette = (x, cl = '') => `<img class="vig ${cl}" src="vignettes/${x.id}.webp" alt="" width="240" height="240" loading="lazy">`;
export const quand = d => { const a = new Date(d + 'T12:00'), n = Math.round((new Date(new Date().toDateString()) - new Date(a.toDateString())) / 864e5); return n === 0 ? 'aujourd’hui' : n === 1 ? 'hier' : n < 7 && n > 0 ? `il y a ${n} jours` : a.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); };
