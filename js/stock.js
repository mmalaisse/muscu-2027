// Données : dans ce navigateur, sous vie:muscu:<collection> = { id: document }. Sauvegardées par Ma vie avec le reste.
const P = 'vie:muscu:', objet = v => !!v && typeof v === 'object' && !Array.isArray(v), INTERDIT = ['__proto__', 'constructor', 'prototype'];
const lis = k => { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch { return null; } };
export const lire = c => { const o = lis(P + c); return objet(o) ? o : {}; };
function pose(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { dispatchEvent(new CustomEvent('stock-plein')); return false; } }
export function ecrire(c, o) { const a = localStorage.getItem(P + c); if (a != null && !objet(lis(P + c))) { try { localStorage.setItem('vie:_secours:' + P + c + ':' + Date.now(), a); } catch { return false; } } const ok = pose(P + c, o); if (ok) pose('vie:_maj', Date.now()); return ok; }
export const doc = (c, id) => { const d = lire(c)[id]; return objet(d) ? d : null; };
export const liste = c => Object.entries(lire(c)).filter(([, d]) => objet(d)).map(([id, d]) => ({ ...d, id }));
export function mettre(c, id, champs) { if (INTERDIT.includes(id)) return false; const o = lire(c); o[id] = { ...(objet(o[id]) ? o[id] : {}), ...champs, maj: Date.now() }; return ecrire(c, o); }
export function oter(c, id) { const o = lire(c); const d = o[id]; delete o[id]; ecrire(c, o); return d; }
export const neuf = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const pref = () => doc('prefs', 'moi') || {}; export const regle = o => mettre('prefs', 'moi', o);
export const cleGemini = () => { const r = lis('vie:reglages'); return r && typeof r.geminiKey === 'string' ? r.geminiKey : ''; };
// la séance finie apparaît aussi dans Athlete OS (Ma vie, page Sport)
export function versSport(id, s) { const k = 'vie:sport:seances', o = lis(k), v = objet(o) ? o : o == null ? {} : null; if (!v) return false; v['muscu-' + id] = { date: s.date, type: 'Muscu', duree: s.minutes || null, distance: null, effort: s.effort || null, fc: null, note: s.nom }; return pose(k, v) && pose('vie:_maj', Date.now()); }
export function oterSport(id) { const k = 'vie:sport:seances', o = lis(k); if (objet(o) && o['muscu-' + id]) { delete o['muscu-' + id]; pose(k, o); } }
