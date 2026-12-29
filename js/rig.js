// Le squelette : une pose (quelques nombres) devient la position de chaque os.
// Repère : y vers le haut, z devant la personne, x vers sa gauche. Côté s = +1 (gauche) ou -1 (droite).
import { Vector3 as V, Matrix4, Quaternion, Euler } from '../vendor/three.min.js';

const D = Math.PI / 180;
export const OS = ['pelvis', 'spine', 'chest', 'neck', 'head', ...['L', 'R'].flatMap(c => ['clav', 'delt', 'uarm', 'farm', 'farm2', 'hand', 'thigh', 'shin', 'foot'].map(n => n + c))];
export const L = { uarm: 0.295, farm: 0.255, main: 0.075, thigh: 0.43, shin: 0.42 };
// position de chaque articulation, debout, bras le long du corps
export const N = {
  pelvis: [0, 0.96, 0], spine: [0, 1.03, 0], chest: [0, 1.2, 0], neck: [0, 1.5, -0.012], head: [0, 1.6, 0],
  clav: [0.02, 1.455, 0], shoulder: [0.19, 1.44, -0.008], elbow: [0.19, 1.145, -0.008], wrist: [0.19, 0.89, -0.008],
  hip: [0.092, 0.93, 0], knee: [0.092, 0.5, 0], ankle: [0.092, 0.08, 0],
};
const U0 = [0.8, -0.52, 0.3]; // direction du bras au repos du maillage
const v = a => new V(a[0], a[1], a[2]);
const BAS = new V(0, -1, 0), AV = new V(0, 0, 1);
const rot = (x, y, z, o = 'YXZ') => new Quaternion().setFromEuler(new Euler((x || 0) * D, (y || 0) * D, (z || 0) * D, o));
const arc = (a, b) => new Quaternion().setFromUnitVectors(a, b);
const perp = (z, y) => { const r = z.clone().addScaledVector(y, -z.dot(y)); return r.lengthSq() < 1e-8 ? new V(1, 0, 0).addScaledVector(y, -y.x).normalize() : r.normalize(); };
function base(y, z) { const Z = perp(z, y), X = new V().crossVectors(y, Z); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, y, Z)); }
// deux segments vers une cible, le coude ou le genou pointe vers « pole »
function ik(a, cible, l1, l2, pole) {
  const d = cible.clone().sub(a); let n = d.length(); const max = (l1 + l2) * 0.9985, trop = Math.max(0, n - max); n = Math.min(Math.max(n, Math.abs(l1 - l2) + 0.02), max);
  d.normalize(); const x = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = perp(pole, d);
  return { mil: a.clone().addScaledVector(d, x).addScaledVector(p, h), fin: a.clone().addScaledVector(d, n), pole: p, trop };
}
const cote = (P, nom, s) => { const o = P[nom + (s > 0 ? 'L' : 'R')] || P[nom] || {}; return o; };
const mir = (a, s) => new V(a[0] * s, a[1], a[2]);

// P = { p, r, sp, hd, a|aL|aR, j|jL|jR, sc } → { os: {nom: Matrix4}, pts: {…}, trop }
export function poser(P) {
  const os = {}, pts = {}; let trop = 0;
  const pose = (n, o, q) => { os[n] = new Matrix4().compose(o, q, new V(1, 1, 1)); };
  const p0 = v(P.p || [0, 0.96, 0]), r = P.r || [0, 0, 0], qp = rot(r[0], r[1], r[2]); if (P.rr) qp.multiply(rot(0, P.rr, 0)); // rr : roulé sur le côté
  const rel = (o, q, de, vers) => o.clone().add(v(vers).sub(v(de)).applyQuaternion(q));
  pose('pelvis', p0, qp);
  const sp = P.sp || [0, 0, 0], moit = rot(sp[0] / 2, sp[1] / 2, sp[2] / 2);
  const oS = rel(p0, qp, N.pelvis, N.spine), qS = qp.clone().multiply(moit); pose('spine', oS, qS);
  const oC = rel(oS, qS, N.spine, N.chest), qC = qS.clone().multiply(moit); pose('chest', oC, qC);
  const hd = P.hd || [0, 0, 0], oN = rel(oC, qC, N.chest, N.neck), qN = qC.clone().multiply(rot(hd[0] * 0.45, hd[1] * 0.45, hd[2] * 0.45)); pose('neck', oN, qN);
  const oH = rel(oN, qN, N.neck, N.head), qH = qN.clone().multiply(rot(hd[0] * 0.55, hd[1] * 0.55, hd[2] * 0.55)); pose('head', oH, qH);
  Object.assign(pts, { bassin: p0, taille: oS, buste: oC, cou: oN, tete: oH.clone().add(new V(0, 0.09, 0.01).applyQuaternion(qH)), nez: oH.clone().add(new V(0, 0.075, 0.1).applyQuaternion(qH)) });
  for (const s of [1, -1]) {
    const c = s > 0 ? 'L' : 'R', A = cote(P, 'a', s), sc = A.sc || P.sc || [0, 0];
    // --- bras
    const oK = rel(oC, qC, N.chest, [N.clav[0] * s, N.clav[1], N.clav[2]]);
    const epaule = q => oK.clone().add(new V((N.shoulder[0] - N.clav[0]) * s, N.shoulder[1] - N.clav[1], N.shoulder[2] - N.clav[2]).applyQuaternion(q));
    const vise = (e, q) => {
      if (A.k) { // angles : élévation, plan (0 devant, 90 côté), rotation, coude
        const [el, az, ro, co] = A.k, se = Math.sin(el * D), loc = new V(s * se * Math.sin(az * D), -Math.cos(el * D), se * Math.cos(az * D));
        const u = loc.clone().applyQuaternion(A.w ? new Quaternion() : qC), Z = AV.clone().applyQuaternion(arc(BAS, loc)).applyAxisAngle(loc, -s * (ro || 0) * D).applyQuaternion(A.w ? new Quaternion() : qC);
        const f = u.clone().multiplyScalar(Math.cos((co || 0) * D)).addScaledVector(perp(Z, u), Math.sin((co || 0) * D));
        const m = e.clone().addScaledVector(u, L.uarm); return { mil: m, fin: m.clone().addScaledVector(f, L.farm), Z };
      }
      const t = mir(A.t || [0.25, 0.85, 0], s); if (A.o === 'e') t.add(e); else if (A.o === 'c') t.sub(v(N.chest)).applyQuaternion(qC).add(oC); // 'c' : point collé au buste
      // la cible est le creux de la main : on recule de la longueur de la main
      const po = mir(A.c || [0.3, -0.2, -1], s); if (A.o === 'c') po.applyQuaternion(qC); let k = ik(e, t, L.uarm, L.farm + L.main, po); trop = Math.max(trop, k.trop);
      const f = k.fin.clone().sub(k.mil).normalize(); return { mil: k.mil, fin: k.mil.clone().addScaledVector(f, L.farm), Z: k.pole.clone().negate() };
    };
    let e = epaule(qC), b = vise(e, qC); const u1 = b.mil.clone().sub(e).normalize().applyQuaternion(qC.clone().invert());
    const el = Math.acos(Math.max(-1, Math.min(1, -u1.y))) / D, haut = Math.max(0, Math.min(34, (el - 35) * 0.27)) + (sc[0] || 0), av = Math.max(-10, Math.min(16, u1.z * 14)) + (sc[1] || 0);
    const qK = qC.clone().multiply(rot(0, -s * av, s * haut)); e = epaule(qK); b = vise(e, qK); pose('clav' + c, oK, qK);
    const u = b.mil.clone().sub(e).normalize(), f = b.fin.clone().sub(b.mil).normalize(), plie = u.clone().cross(f).length() > 0.12;
    const Zu = perp(plie ? f : b.Z, u), qU = base(u.clone().negate(), Zu); pose('uarm' + c, e, qU);
    const u0 = v(U0).normalize(); u0.x *= s; const inv = qK.clone().invert(), ul = u.clone().applyQuaternion(inv);
    pose('delt' + c, e, qK.clone().multiply(arc(u0, ul)).multiply(arc(BAS, u0)));
    const X = new V(1, 0, 0).applyQuaternion(qU), qF = base(f.clone().negate(), new V().crossVectors(X, f.clone().negate())); pose('farm' + c, b.mil, qF);
    // main : l'axe de la prise va du petit doigt vers le pouce
    let g; if (A.g) { g = mir(A.g, s); if (A.o === 'c') g.applyQuaternion(qC); } else g = new V(0, 0, 1).applyAxisAngle(new V(0, 1, 0), -s * (A.pr || 0) * D).applyQuaternion(qF);
    const fy = f.clone(); if (A.cp) fy.applyAxisAngle(new V().crossVectors(perp(g, f), f).normalize(), s * A.cp * D);
    const qM = base(fy.clone().negate(), g); pose('hand' + c, b.fin, qM); pose('farm2' + c, b.mil, qF.clone().slerp(qM, 0.5));
    pts['epaule' + c] = e; pts['coude' + c] = b.mil; pts['poignet' + c] = b.fin; pts['main' + c] = b.fin.clone().addScaledVector(fy, L.main); pts['prise' + c] = perp(g, fy);
    // --- jambe
    const J = cote(P, 'j', s), oT = rel(p0, qp, N.pelvis, [N.hip[0] * s, N.hip[1], N.hip[2]]); let g2, ch, qPied;
    if (J.k) { // angles : flexion de hanche, écart, genou
      const [fl, ec, ge, tw] = J.k, qt = (J.w ? new Quaternion() : qp).clone().multiply(rot(-fl, 0, s * ec, 'XZY')).multiply(rot(0, s * (tw || 0), 0));
      g2 = oT.clone().add(new V(0, -L.thigh, 0).applyQuaternion(qt)); const qs = qt.clone().multiply(rot(ge, 0, 0)); ch = g2.clone().add(new V(0, -L.shin, 0).applyQuaternion(qs));
      pose('thigh' + c, oT, qt); pose('shin' + c, g2, qs); qPied = qs.clone().multiply(rot(J.fp || 0, 0, 0));
    } else {
      const t = mir(J.t || [0.11, 0.08, 0], s), ou = (J.o ?? 12) * D, dir = new V(s * Math.sin(ou), 0, Math.cos(ou)), k = ik(oT, t, L.thigh, L.shin, J.c ? mir(J.c, s) : dir); trop = Math.max(trop, k.trop); g2 = k.mil; ch = k.fin;
      const ut = g2.clone().sub(oT).normalize(), us = ch.clone().sub(g2).normalize(), Zt = k.pole; pose('thigh' + c, oT, base(ut.clone().negate(), Zt)); const Xt = new V(1, 0, 0).applyQuaternion(base(ut.clone().negate(), Zt));
      pose('shin' + c, g2, base(us.clone().negate(), new V().crossVectors(Xt, us.clone().negate())));
      qPied = J.n ? base(v(J.n), J.z ? mir(J.z, s) : dir) : rot(0, s * ou / D, 0).multiply(rot(J.fp || 0, 0, 0));
    }
    pose('foot' + c, ch, qPied);
    pts['hanche' + c] = oT; pts['genou' + c] = g2; pts['cheville' + c] = ch; pts['pointe' + c] = ch.clone().add(new V(0, -0.055, 0.17).applyQuaternion(qPied)); pts['talon' + c] = ch.clone().add(new V(0, -0.06, -0.045).applyQuaternion(qPied));
  }
  return { os, pts, trop };
}

// matrices de repos : debout → pose où le maillage a été sculpté (à mi-chemin de tous les mouvements)
const ORIGINE = n => { const s = n.endsWith('L') ? 1 : n.endsWith('R') ? -1 : 0, b = s ? n.slice(0, -1) : n, k = { delt: 'shoulder', uarm: 'shoulder', farm: 'elbow', farm2: 'elbow', hand: 'wrist', thigh: 'hip', shin: 'knee', foot: 'ankle' }[b] || b, o = N[k]; return s ? [o[0] * s, o[1], o[2]] : o; };
export const origine = ORIGINE;
export const REPOS = { p: [0, 0.96, 0], a: { k: [62, 68, 10, 40], pr: 20 }, j: { k: [38, 16, 48] } };

const lerp = (a, b, t) => Array.isArray(a) ? a.map((x, i) => x + ((b[i] ?? x) - x) * t) : typeof a === 'number' ? a + (b - a) * t : a;
const ZERO = { r: [0, 0, 0], sp: [0, 0, 0], hd: [0, 0, 0], sc: [0, 0], rr: 0, fp: 0, cp: 0, pr: 0 }; // ce qui manque vaut zéro, pas la valeur d'en face
export function melange(A, B, t) {
  const o = {}; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[k] ?? ZERO[k], b = B[k] ?? ZERO[k]; if (a == null) { o[k] = b; continue; } if (b == null) { o[k] = a; continue; }
    o[k] = Array.isArray(a) || typeof a === 'number' ? lerp(a, b, t) : typeof a === 'object' ? melange(a, b, t) : t < 0.5 ? a : b;
  } return o;
}
