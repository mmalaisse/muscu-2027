// Des 33 points du corps aux angles. Aucune dépendance : testable hors du navigateur.
// Une image = { im: [[x, y, vu] ×33] (x et y en fraction de l'image), monde: [[x, y, z] ×33] (mètres, y vers le bas), ratio: largeur/hauteur }
export const P = { nez: 0, oreilleL: 7, oreilleR: 8, epauleL: 11, epauleR: 12, coudeL: 13, coudeR: 14, poignetL: 15, poignetR: 16, hancheL: 23, hancheR: 24, genouL: 25, genouR: 26, chevilleL: 27, chevilleR: 28, talonL: 29, talonR: 30, pointeL: 31, pointeR: 32 };
const R = 180 / Math.PI;
const moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mil = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const n = a => Math.hypot(a[0], a[1], a[2]) || 1e-9, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const angle = (a, b, c) => { const u = moins(a, b), v = moins(c, b); return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / n(u) / n(v)))) * R; };

// quels points faut-il voir pour chaque mesure
export const BESOIN = { coude: ['epaule', 'coude', 'poignet'], epaule: ['hanche', 'epaule', 'coude'], bras: ['epaule', 'poignet', 'hanche'], hanche: ['epaule', 'hanche', 'genou'], genou: ['hanche', 'genou', 'cheville'], cheville: ['genou', 'cheville', 'pointe'], buste: ['epaule', 'hanche'], cuisse: ['hanche', 'genou'], haussement: ['oreille', 'epaule'], ecartMains: ['poignet', 'epaule'], ecartGenoux: ['genou', 'hanche'], enroule: ['epaule', 'hanche', 'genou'], tourne: ['epaule', 'hanche'], talon: ['talon', 'pointe', 'cheville'], assise: ['hanche', 'cheville'] };
const PAIRE = new Set(['coude', 'epaule', 'bras', 'hanche', 'genou', 'cheville', 'cuisse', 'talon']);
export const estPaire = m => PAIRE.has(m);

// orientation : 0 = face à la caméra, 90 = de profil, 180 = de dos
export function orientation(f) {
  const a = f.monde[P.epauleL], b = f.monde[P.epauleR], h = f.monde[P.hancheL], i = f.monde[P.hancheR]; const d = [(a[0] - b[0]) + (h[0] - i[0]), 0, (a[2] - b[2]) + (h[2] - i[2])];
  return Math.abs(Math.atan2(d[2], d[0]) * R);
}
// toutes les mesures d'une image. 3 = dans l'espace, 2 = à plat dans l'image
export function mesurer(f) {
  const r = f.ratio || 4 / 3, pt = { 3: k => f.monde[P[k]], 2: k => { const p = f.im[P[k]]; return [p[0] * r, p[1], 0]; } }, out = { 2: {}, 3: {}, vu: {} };
  for (const d of [2, 3]) {
    const g = pt[d], o = out[d], sm = mil(g('epauleL'), g('epauleR')), hm = mil(g('hancheL'), g('hancheR')), torse = n(moins(sm, hm));
    for (const c of ['L', 'R']) {
      const e = g('epaule' + c), k = g('coude' + c), w = g('poignet' + c), h = g('hanche' + c), ge = g('genou' + c), ch = g('cheville' + c), po = g('pointe' + c), ta = g('talon' + c);
      o['coude' + c] = angle(e, k, w); o['epaule' + c] = angle(h, e, k); o['bras' + c] = angle(h, e, w); o['hanche' + c] = angle(e, h, ge); o['genou' + c] = angle(h, ge, ch); o['cheville' + c] = angle(ge, ch, po);
      o['cuisse' + c] = Math.acos(Math.max(-1, Math.min(1, (ge[1] - h[1]) / n(moins(ge, h))))) * R; o['talon' + c] = (po[1] - ta[1]) / Math.max(1e-6, n(moins(ge, ch))) * 100;
    }
    o.buste = Math.acos(Math.max(-1, Math.min(1, (hm[1] - sm[1]) / torse))) * R; o.haussement = n(moins(mil(g('oreilleL'), g('oreilleR')), sm)) / torse * 100;
    o.ecartMains = n(moins(g('poignetL'), g('poignetR'))) / torse * 100; o.ecartGenoux = n(moins(g('genouL'), g('genouR'))) / torse * 100; o.enroule = n(moins(sm, mil(g('genouL'), g('genouR')))) / torse * 100;
    o.ecartPieds = n(moins(g('chevilleL'), g('chevilleR'))) / torse * 100;
    o.assise = (mil(g('chevilleL'), g('chevilleR'))[1] - hm[1]) / torse * 100; // hauteur des hanches : juste même si les genoux rentrent
    // corps droit (gainage) : hanches au-dessus (+) ou en dessous (−) de la ligne épaules-chevilles
    const am = mil(g('chevilleL'), g('chevilleR')), v = moins(am, sm), u = moins(hm, sm), t = dot(u, v) / dot(v, v); o.ligne = (sm[1] + v[1] * t - hm[1]) / torse * 100;
    o.mentonBarre = (mil(g('poignetL'), g('poignetR'))[1] - g('nez')[1]) / torse * 100;
  }
  const a = moins(f.monde[P.epauleL], f.monde[P.epauleR]), h = moins(f.monde[P.hancheL], f.monde[P.hancheR]); let t = (Math.atan2(a[2], a[0]) - Math.atan2(h[2], h[0])) * R; if (t > 180) t -= 360; if (t < -180) t += 360; out[3].tourne = t; out[2].tourne = (f.im[P.epauleL][0] - f.im[P.epauleR][0]) * r / Math.max(1e-6, n(moins(mil(pt[2]('epauleL'), pt[2]('epauleR')), mil(pt[2]('hancheL'), pt[2]('hancheR'))))) * 100;
  for (const k of Object.keys(P)) out.vu[k] = f.im[P[k]][2]; out.yaw = orientation(f); return out;
}
// lecture d'une mesure « coude », côté L, R ou les deux (pondéré par ce que la caméra voit)
export function lire(m, nom, mode, cote) {
  const o = m[mode]; if (!estPaire(nom)) return { v: o[nom], vu: Math.min(...(BESOIN[nom] || ['epaule', 'hanche']).map(b => Math.max(m.vu[b + 'L'] ?? 1, m.vu[b + 'R'] ?? 1))) };
  const q = c => Math.min(...BESOIN[nom].map(b => m.vu[b + c])); if (cote) return { v: o[nom + cote], vu: q(cote) };
  const a = q('L') ** 3, b = q('R') ** 3; return { v: (o[nom + 'L'] * a + o[nom + 'R'] * b) / (a + b || 1), vu: Math.max(q('L'), q('R')) };
}
