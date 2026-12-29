// Le coach : reçoit des images de points, guide le placement, compte les répétitions et corrige. Pur calcul, testable sans caméra.
import { mesurer, lire, estPaire, BESOIN } from './mesures.js';
import { UN_COTE, ALTERNE, TENIR, GENOUX, NOM_POINT, allerDescend, court, defauts } from './regles.js';

const med = l => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
// la mesure n'avance pas au même rythme que le geste : on la redresse avec la courbe du geste modèle
export const droit = (x, C) => { if (!C) return x; const X = [0, ...C, 1]; if (x <= 0) return x * 0.25 / Math.max(0.12, X[1]); if (x >= 1) return 1 + (x - 1) * 0.25 / Math.max(0.12, 1 - X[3]); let i = 0; while (i < 3 && x > X[i + 1]) i++; return (i + (x - X[i]) / (X[i + 1] - X[i] || 1)) / 4; };
const gauche = (u, C) => { if (!C) return u; const X = [0, ...C, 1], i = Math.max(0, Math.min(3, Math.floor(u * 4))); return X[i] + (X[i + 1] - X[i]) * (u * 4 - i); }; // l'inverse de droit()
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// filtre « one euro » : doux quand on est immobile, rapide quand ça bouge
class Euro { constructor(c, b) { this.c = c; this.b = b; this.x = null; this.d = 0; } f(x, dt) { if (this.x == null || dt > 0.6) { this.x = x; this.d = 0; return x; } const a = h => 1 / (1 + 1 / (2 * Math.PI * h * dt)); const d = (x - this.x) / dt; this.d += a(1.2) * (d - this.d); this.x += a(this.c + this.b * Math.abs(this.d)) * (x - this.x); return this.x; } }
export class Lisseur {
  constructor() { this.f = null; this.t = null; this.saut = new Array(33).fill(0); }
  image(f, t) {
    const dt = this.t == null ? 0.033 : Math.max(0.005, t - this.t); this.t = t; if (!this.f || dt > 0.6) this.f = { im: f.im.map(() => [new Euro(1.6, 9), new Euro(1.6, 9), new Euro(2, 0)]), monde: f.monde.map(() => [0, 1, 2].map(() => new Euro(1.4, 3))) };
    const im = f.im.map((p, i) => { const g = this.f.im[i], d = g[0].x == null ? 0 : Math.hypot(p[0] - g[0].x, p[1] - g[1].x); if (d > 0.16 && this.saut[i] < 3 && dt < 0.2) { this.saut[i]++; return [g[0].x, g[1].x, g[2].f(p[2] * 0.6, dt)]; } this.saut[i] = 0; return [g[0].f(p[0], dt), g[1].f(p[1], dt), g[2].f(p[2], dt)]; }); // un point qui téléporte est ignoré 3 images
    return { im, monde: f.monde.map((p, i) => p.map((v, k) => this.f.monde[i][k].f(v, dt))), ratio: f.ratio };
  }
}
// Compte les allers-retours d'un signal q (0 = départ, 1 = arrivée) avec hystérésis
export class Compteur {
  constructor(o = {}) { this.min = o.min ?? 0.46; this.reset(); }
  reset(q = 0, t = 0) { this.e = 0; this.bas = q; this.tb = t; this.haut = q; this.th = t; this.fond = q; }
  pas(q, t) { // renvoie un événement ou null
    if (this.e === 0) { if (q < this.bas) { this.bas = q; } if (q <= this.bas + 0.07) this.tb = t; if (q > this.bas + 0.24) { this.e = 1; this.haut = q; this.th = t; return { type: 'aller', bas: this.bas }; } return null; }
    if (this.e === 1) { if (q > this.haut) { this.haut = q; } if (q >= this.haut - 0.05) this.th = t; const amp = this.haut - this.bas; if (q < this.haut - 0.2 && !this.tourne) { this.tourne = this.th; if (amp >= this.min) { this.fond = q; return { type: 'arrivee', haut: this.haut }; } } if (this.tourne && q >= this.haut) this.tourne = 0;
      if (q < this.haut - Math.max(0.2, amp * 0.68)) { const ok = amp >= this.min, r = { type: ok ? 'rep' : 'essai', haut: this.haut, bas: this.bas, amp, aller: this.th - this.tb, debut: this.tb, sommet: this.th, t }; this.e = 0; this.tourne = 0; this.bas = q; this.tb = t; return r; } }
    return null;
  }
}

export class Coach {
  constructor(exo, conf, o = {}) {
    this.exo = exo; this.conf = conf || { vues: {} }; this.o = o; this.liss = new Lisseur(); this.phase = 'cherche'; this.reps = []; this.essais = 0; this.def = {}; this.histo = []; this.t0 = null; this.dit = []; this.tenu = 0; this.tenir = TENIR.has(exo.id); this.un = UN_COTE.has(exo.id); this.alt = ALTERNE.has(exo.id); this.txt = court(exo.id, exo.geste); this.regles = defauts(exo.id, exo.geste); this.mauvais = {};
    this.vues = Object.values(this.conf.vues || {}).filter(v => v.n >= 0.76); this.meilleure = this.vues.slice().sort((a, b) => b.n - a.n)[0]; this.dernierConseil = -9;
  }
  dire(x, prio = 1, t = this.t) { this.dit.push({ x, prio, t }); }
  vue(yaw) { let b = null; for (const v of this.vues) { const d = Math.abs(v.y - yaw); if (d <= 32 && (!b || d < b.d - (v.n < b.v.n - 0.1 ? 14 : 0))) b = { v, d }; } return b && b.v; }
  // entre deux angles de vue appris, on mélange les deux modèles : la caméra n'est jamais pile au bon degré
  modele(yaw, v) { const w = this.vues.filter(x => x !== v && x.m === v.m && x.k === v.k && (x.y - yaw) * (v.y - yaw) < 0 && Math.abs(x.y - v.y) < 70).sort((a, b) => Math.abs(a.y - yaw) - Math.abs(b.y - yaw))[0]; if (!w) return v; const k = (yaw - v.y) / (w.y - v.y), mix = (a, b) => a + (b - a) * k; return { ...v, a0: mix(v.a0, w.a0), a1: mix(v.a1, w.a1), C: v.C && w.C ? v.C.map((x, i) => mix(x, w.C[i])) : v.C }; }
  q(m, c) { const v = this.v, r = lire(m, v.m, v.k, c); return { q: droit((r.v - this.a0[c || '']) / (this.a1[c || ''] - this.a0[c || '']), v.C), vu: r.vu, a: r.v }; }
  cotes() { return (this.un || this.alt) && estPaire(this.v.m) ? ['L', 'R'] : ['']; }
  manque(m, noms) { // point invisible ou hors cadre
    for (const b of noms) { const ok = ['L', 'R'].some(c => { const p = this.f.im[IDX[b + c]]; return p[2] > 0.45 && p[0] > 0.005 && p[0] < 0.995 && p[1] > 0.005 && p[1] < 0.995; }); if (!ok) return b; } return null;
  }
  // f : image brute ou null si personne ; t en secondes. Renvoie l'état à afficher.
  image(f, t) {
    this.t = t; this.dit = []; const dt = this.tp == null ? 0 : Math.min(0.5, t - this.tp); this.tp = t;
    if (!f) { this.vide = (this.vide || 0) + dt; if (this.vide > 1.2 && this.phase !== 'fini') { if (this.phase === 'serie') { if (this.vide > 4) this.finir(); else this.message = 'Je ne te vois plus'; } else { this.phase = 'cherche'; this.message = 'Mets-toi devant la caméra, en entier'; } } return this.etat(); }
    this.vide = 0; this.f = this.liss.image(f, t); const m = this.m = mesurer(this.f); this.yaw = this.yaw == null ? m.yaw : this.yaw + (m.yaw - this.yaw) * Math.min(1, dt * 4); if (this.phase === 'fini') return this.etat();
    if (this.tenir) return this.gainage(m, dt);
    if (this.phase !== 'serie') this.placer(m, dt); else this.suivre(m, dt); return this.etat();
  }
  conseilPlace() { const b = this.meilleure; if (!b) return 'Montre tout ton corps'; return b.y < 25 ? 'Mets-toi face à la caméra' : b.y < 52 ? 'Tourne-toi un peu, de trois quarts' : b.y < 125 ? 'Mets-toi de profil' : 'Mets-toi dos à la caméra'; }
  placer(m, dt) {
    this.phase = 'place'; let v = this.vue(this.yaw); if (v) v = this.modele(this.yaw, v); if (!v) { this.stable = 0; this.message = this.conseilPlace(); return; }
    this.v = v; const mq = this.manque(m, [...new Set([...BESOIN[v.m], 'epaule', 'hanche'])]); if (mq) { this.stable = 0; this.message = `Je ne vois pas bien ${NOM_POINT[mq]}, recule ou décale-toi`; return; }
    const E = v.a1 - v.a0, l = this.cotes().map(c => lire(m, v.m, v.k, c).v); this.histo.push([t0(this.t), ...l]); while (this.histo.length && this.t - this.histo[0][0] > 0.8) this.histo.shift();
    const plage = Math.max(...l.map((_, i) => { const x = this.histo.map(h => h[i + 1]); return Math.max(...x) - Math.min(...x); })), stable = this.histo.length > 5 && this.t - this.histo[0][0] > 0.55 && plage < Math.abs(E) * 0.14 + 3;
    const p = l.map(x => droit((x - v.a0) / E, v.C)), pres = this.alt || this.un ? p.some(x => Math.abs(x) < 0.55) : Math.abs(p[0]) < 0.55, fin = !this.alt && !this.un && Math.abs(p[0] - 1) < 0.3;
    // position non reconnue : s'il tient sans bouger, c'est sa position de départ ; s'il a déjà commencé, on apprend son amplitude
    const L = (this.long = this.long || []); L.push([this.t, ...l]); while (L.length && this.t - L[0][0] > 6.5) L.shift(); const quart = i => { const x = L.map(h => h[i + 1]).sort((a, b) => a - b), n = x.length; return [x[Math.floor(n * 0.08)], x[Math.floor(n * 0.92)]]; };
    this.attend = (this.attend || 0) + dt; if (this.attend > 5.5 && L.length > 20 && !this.alt && !this.un) { let [b, h] = quart(0); if (E < 0) [b, h] = [h, b]; const am = (h - b) / E; if (am > 0.42 && am < 1.6 && Math.abs(b - v.a0) < Math.abs(E) * 0.9) { this.dep = 0; this.a0 = { '': b }; this.a1 = { '': b + E * Math.max(0.6, Math.min(1.25, am)) }; this.lancer(m); return; } }
    if (!pres && !fin) { this.fixe = stable && !this.un && !this.alt && Math.abs(p[0]) < 0.85 ? (this.fixe || 0) + dt : 0; if (this.fixe > 1.8) { const x = med(this.histo.map(h => h[1])); this.dep = 0; this.a0 = { '': x }; this.a1 = { '': v.a1 + (x - v.a0) * 0.3 }; this.lancer(m); return; } this.stable = 0; this.message = 'Mets-toi en position de départ'; return; }
    this.message = 'Bien placé, ne bouge plus'; this.stable = stable ? (this.stable || 0) + dt : 0; this.presque = (this.presque || 0) + dt; if (this.stable < 0.35 && !(this.presque > 3 && Math.min(...p.map(Math.abs)) < 0.12)) return; this.presque = 0;
    // on part de sa vraie position, pas d'une position idéale
    this.dep = fin && !pres ? 1 : 0; this.a0 = {}; this.a1 = {}; this.cotes().forEach((c, i) => { const x = med(this.histo.map(h => h[i + 1])); if (this.dep) { this.a1[c] = v.a1 + (x - v.a1) * 0.8; this.a0[c] = v.a0 + (x - v.a1) * 0.3; } else { const e = Math.abs(x - v.a0) < Math.abs(E) * 0.62 ? x - v.a0 : 0; this.a0[c] = v.a0 + e * 0.93; this.a1[c] = v.a1 + e * 0.3; } });
    this.lancer(m);
  }
  lancer(m) {
    this.cpt = Object.fromEntries(this.cotes().map(c => { const k = new Compteur(); k.reset(0, this.t); return [c, k]; })); this.base = this.secondaires(m); this.phase = 'serie'; this.debut = this.t; this.actif = this.t; this.yaw0 = this.yaw; this.message = 'C’est parti'; this.dire('C’est parti', 3); this.defRep = new Set(); this.genoux0 = m[2].ecartGenoux / Math.max(1, m[2].ecartPieds);
  }
  secondaires(m) { const o = {}; for (const r of this.regles) { const s = this.v.s && this.v.s[r.m]; if (s) o[r.m] = lire(m, r.m, s.k, this.travail || '').v; } return o; }
  suivre(m, dt) {
    const v = this.v; if ((this.p || 0) < 0.25 && m[2].buste < 50 && Math.abs(this.yaw - this.yaw0) > 50) { this.tourne = (this.tourne || 0) + dt; if (this.tourne > 2) { this.message = 'Tu as trop tourné, reviens comme au départ'; return; } } else this.tourne = 0;
    const mq = this.manque(m, BESOIN[v.m]); if (mq) { this.cache = (this.cache || 0) + dt; if (this.cache > 0.7) { this.message = `Je ne vois plus ${NOM_POINT[mq]}`; return; } } else this.cache = 0;
    let affiche = null; for (const c of this.cotes()) {
      const r = this.q(m, c); let q = this.dep ? 1 - r.q : r.q; if (r.vu < 0.3 && this.qv && this.qv[c] != null) q = this.qv[c]; (this.qv = this.qv || {})[c] = q; const h = (this.h3 = this.h3 || {}); (h[c] = h[c] || []).push(q); if (h[c].length > 3) h[c].shift(); const md = med(h[c]); q = clamp(Math.abs(q - md) > 0.35 ? md : q, -0.6, 1.7); if (affiche == null || Math.abs(q) > Math.abs(affiche)) affiche = q;
      const ev = this.cpt[c].pas(q, this.t); if (ev) { this.actif = this.t; if (ev.type === 'aller') { const B = (this.bas = this.bas || {})[c] || [9]; if (!this.dep && this.reps.length && ev.bas > 0.12 && ev.bas < 0.45 && Math.abs(ev.bas - B[0]) < 0.09) { this.a0[c] += (this.a1[c] - this.a0[c]) * gauche(ev.bas, this.v.C) * 0.8; ev.bas = 0; this.bas[c] = [9]; } else this.bas[c] = [ev.bas]; this.travail = this.un || this.alt ? c : ''; const p = this.reps[this.reps.length - 1]; if (p && p.c === c && ev.bas > 0.3 && !p.retourCourt) { p.retourCourt = 1; p.note -= 10; p.def.push(this.txt[this.dep ? 0 : 1]); this.conseil(this.txt[this.dep ? 0 : 1]); } } else if (ev.type === 'rep') { const d = this.reps.filter(x => x.c === c).pop(); if (this.t - ev.debut > 0.5 && (!d || this.t - d.t > 0.6)) this.rep(ev, c); } else if (ev.type === 'essai' && ev.amp > 0.28) { this.essais++; this.conseil(this.txt[this.dep ? 1 : 0]); } }
    }
    this.p = clamp(affiche, 0, 1); this.verifier(m, dt); if (this.t - this.actif > (this.o.pause || 12) && this.reps.length) this.finir();
  }
  verifier(m, dt) {
    this.mauvais = {}; const v = this.v, u = this.dep ? 1 - this.p : this.p, profil = this.yaw0 > 52 && this.yaw0 < 128;
    for (const r of this.regles) {
      const s = v.s && v.s[r.m]; if (!s || (r.profil && !profil)) continue; const x = lire(m, r.m, s.k, this.travail || ''); if (x.vu < 0.5) continue; const at = u < 0.5 ? s.e[0] + (s.e[1] - s.e[0]) * u * 2 : s.e[1] + (s.e[2] - s.e[1]) * (u * 2 - 1);
      const d = x.v - this.base[r.m] - (at - (this.dep ? s.e[2] : s.e[0])), tol = r.tol + s.b * 1.5, mal = r.sens === 0 ? Math.abs(d) > tol : d * r.sens > tol || (r.abs != null && (x.v - r.abs) * r.sens > 0); this.def[r.id] = mal ? (this.def[r.id] || 0) + dt : Math.max(0, (this.def[r.id] || 0) - dt * 2); if (this.def[r.id] > 0.28) this.faute(r);
    }
    if (GENOUX.has(this.exo.id) && this.yaw0 < 40) { const g = m[2].ecartGenoux / Math.max(1, m[2].ecartPieds), mal = this.p > 0.45 && g < Math.max(0.62, this.genoux0 * 0.8); this.def.genoux = mal ? (this.def.genoux || 0) + dt : 0; if (this.def.genoux > 0.25) this.faute({ id: 'genoux', dit: 'Tes genoux rentrent, pousse-les vers l’extérieur', os: ['genou'] }); }
  }
  faute(r) { for (const o of r.os) this.mauvais[o] = 1; if (!this.defRep.has(r.dit)) { this.defRep.add(r.dit); this.conseil(r.dit); } this.message = r.dit; }
  conseil(x) { this.dernier = { x, t: this.t }; if (this.t - this.dernierConseil > 3.2) { this.dernierConseil = this.t; this.dire(x, 2); } }
  rep(ev, c) {
    const retour = this.t - ev.sommet, desc = allerDescend(this.exo.id) !== !!this.dep ? ev.aller : retour / 0.68, r = { n: this.reps.length + 1, c, amp: +ev.haut.toFixed(2), aller: +ev.aller.toFixed(2), retour: +(retour / 0.68).toFixed(2), t: this.t, def: [...this.defRep], note: 100 };
    if (ev.haut > 1.12) { const k = c || ''; this.a1[k] += (this.a1[k] - this.a0[k]) * (ev.haut - 1) * 0.5 * (this.dep ? 0 : 1); } this.defRep = new Set(); r.note -= Math.min(36, r.def.length * 18); if (ev.haut < 0.78) { r.def.push(this.txt[this.dep ? 1 : 0]); r.note -= Math.round(12 + (0.78 - ev.haut) * 60); this.conseil(this.txt[this.dep ? 1 : 0]); }
    if (desc < 0.55 && this.exo.id !== 'swing') { r.def.push('Contrôle la descente'); r.note -= 12; this.conseil('Contrôle la descente'); } r.note = Math.max(20, r.note); this.reps.push(r); this.message = r.def.length ? r.def[r.def.length - 1] : ['Propre', 'Bien', 'Nickel', 'Continue'][r.n % 4]; this.dire(String(r.n), 3);
    if (this.o.objectif && r.n === this.o.objectif) this.dire('Objectif atteint', 2);
  }
  gainage(m, dt) {
    const plat = this.exo.id !== 'fermier'; const mq = this.manque(m, plat ? ['epaule', 'hanche', 'cheville'] : ['epaule', 'hanche', 'poignet']); if (mq) { this.message = `Je ne vois pas bien ${NOM_POINT[mq]}`; this.sort = (this.sort || 0) + dt; if (this.phase === 'serie' && this.sort > 3) this.finir(); return this.etat(); }
    const b = m[2].buste, en = plat ? b > 55 : b < 28; this.mauvais = {}; if (!en) { this.sort = (this.sort || 0) + dt; if (this.phase === 'serie' && this.sort > 1.6) this.finir(); else if (this.phase !== 'serie') { this.phase = 'place'; this.message = plat ? 'Mets-toi en position, de profil' : 'Tiens-toi droit, poids en mains'; } return this.etat(); }
    this.sort = 0; if (this.phase !== 'serie') { this.stable = (this.stable || 0) + dt; this.phase = 'place'; this.message = 'Bien placé, tiens'; if (this.stable > 0.9) { this.phase = 'serie'; this.debut = this.t; this.dire('C’est parti', 3); } return this.etat(); }
    let bon = true; if (plat) { const l = m[2].ligne; if (l < -9) { bon = false; this.message = 'Tes hanches tombent, remonte-les'; } else if (l > 15) { bon = false; this.message = 'Baisse un peu les fesses'; } if (!bon) this.mauvais.hanche = 1; } else if (b > 15) { bon = false; this.message = 'Redresse-toi'; this.mauvais.epaule = 1; }
    this.mal = bon ? 0 : (this.mal || 0) + dt; if (!bon && this.mal > 0.5) this.conseil(this.message); if (bon) this.message = 'Tiens bon'; const a = Math.floor(this.tenu / 10); this.tenu += dt; this.propre = (this.propre || 0) + (bon ? dt : 0); if (Math.floor(this.tenu / 10) > a) this.dire(`${Math.floor(this.tenu / 10) * 10} secondes`, 3); return this.etat();
  }
  finir() { if (this.phase === 'fini') return; this.phase = 'fini'; this.message = 'Série finie'; this.dire('Série finie', 3); }
  bilan() {
    const r = this.reps, n = r.length, c = {}; for (const x of r) for (const d of x.def) c[d] = (c[d] || 0) + 1; const top = Object.entries(c).sort((a, b) => b[1] - a[1]); if (this.tenir) return { secondes: Math.round(this.tenu), note: Math.round(100 * (this.propre || 0) / (this.tenu || 1)), top: [] };
    return { reps: n, note: n ? Math.round(r.reduce((a, b) => a + b.note, 0) / n) : 0, amplitude: n ? Math.round(100 * Math.min(1, r.reduce((a, b) => a + Math.min(1, b.amp), 0) / n)) : 0, tempo: n ? +(r.reduce((a, b) => a + b.aller + b.retour, 0) / n).toFixed(1) : 0, top, detail: r.map(x => ({ n: x.n, note: x.note, amp: x.amp, def: x.def })) };
  }
  etat() { return { phase: this.phase, message: this.message || '', reps: this.reps.length, p: this.p || 0, secondes: this.tenu, points: this.f && this.f.im, mauvais: this.mauvais, yaw: this.yaw, vue: this.v, dit: this.dit, derniere: this.reps[this.reps.length - 1], meilleure: this.meilleure }; }
}
const t0 = t => t; const IDX = { oreilleL: 7, oreilleR: 8, epauleL: 11, epauleR: 12, coudeL: 13, coudeR: 14, poignetL: 15, poignetR: 16, hancheL: 23, hancheR: 24, genouL: 25, genouR: 26, chevilleL: 27, chevilleR: 28, talonL: 29, talonR: 30, pointeL: 31, pointeR: 32 };
