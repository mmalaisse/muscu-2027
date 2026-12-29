// Sculpte le corps : chaque muscle est une forme simple, fondue avec ses voisines, puis maillée. Écrit data/corps.bin.
import { writeFileSync } from 'node:fs';
import { Vector3 as V, Matrix4, Quaternion, Euler } from '../vendor/three.min.js';
import { poser, REPOS, OS, origine } from '../js/rig.js';
import { IDX } from '../js/muscles.js';
const PAS = +process.argv[2] || 0.0078, bind = poser(REPOS).os, D = Math.PI / 180;
const B = {}; for (const n of OS) B[n] = bind[n].clone().multiply(new Matrix4().makeTranslation(...origine(n).map(x => -x)));
const F = [];
// e : ellipsoïde ; c : capsule conique. os = 'chest' ou {chest:.7,clav:.3} ; le nom d'os reçoit L ou R si la forme est paire
function ajoute(t, os, m, k, paire, g) {
  for (const s of paire ? [1, -1] : [0]) {
    const poids = {}; for (const [n, w] of Object.entries(typeof os === 'string' ? { [os]: 1 } : os)) poids[OS.indexOf(OS.includes(n) ? n : n + (s > 0 ? 'L' : 'R'))] = w;
    const n0 = OS[+Object.keys(poids).sort((a, b) => poids[b] - poids[a])[0]], M = B[n0], f = { t, poids, m: IDX[m] ?? 0, k, s };
    const S = s || 1;
    if (t === 'e') { const [c, r, a = [0, 0, 0]] = g, q = new Quaternion().setFromEuler(new Euler(a[0] * D, a[1] * D * S, a[2] * D * S)); const W = M.clone().multiply(new Matrix4().compose(new V(c[0] * S, c[1], c[2]), q, new V(1, 1, 1))); f.i = W.clone().invert().elements; f.r = r; f.c = new V().setFromMatrixPosition(W); f.R = Math.max(...r); }
    else { const [a, b, r1, r2] = g; f.a = new V(a[0] * S, a[1], a[2]).applyMatrix4(M); f.b = new V(b[0] * S, b[1], b[2]).applyMatrix4(M); f.r1 = r1; f.r2 = r2; f.c = f.a.clone().add(f.b).multiplyScalar(0.5); f.R = f.a.distanceTo(f.b) / 2 + Math.max(r1, r2); f.ba = f.b.clone().sub(f.a); f.l2 = f.ba.lengthSq(); }
    F.push(f);
  }
}
const e = (os, m, c, r, a, k = 0.02) => ajoute('e', os, m, k, false, [c, r, a]), e2 = (os, m, c, r, a, k = 0.018) => ajoute('e', os, m, k, true, [c, r, a]);
const c1 = (os, m, a, b, r1, r2, k = 0.02) => ajoute('c', os, m, k, false, [a, b, r1, r2]), c2 = (os, m, a, b, r1, r2, k = 0.02) => ajoute('c', os, m, k, true, [a, b, r1, r2]);

// --- volumes du tronc
e('chest', 0, [0, 1.31, -0.008], [0.142, 0.18, 0.1]); e('chest', 0, [0, 1.42, -0.018], [0.125, 0.075, 0.078], undefined, 0.04);
e({ spine: 0.7, chest: 0.3 }, 0, [0, 1.13, 0.002], [0.12, 0.13, 0.085], undefined, 0.05); e('pelvis', 0, [0, 0.97, -0.004], [0.142, 0.095, 0.092], undefined, 0.05);
e('pelvis', 0, [0, 0.9, 0.012], [0.07, 0.06, 0.06], undefined, 0.04);
// --- devant
e2('chest', 'pec-haut', [0.082, 1.405, 0.058], [0.082, 0.036, 0.034], [-18, 10, 14], 0.016);
e2('chest', 'pec', [0.078, 1.345, 0.076], [0.083, 0.055, 0.036], [-4, 18, 6], 0.012);
c2({ delt: 0.3, clav: 0.35, chest: 0.35 }, 'pec', [0.125, 1.375, 0.052], [0.178, 1.395, 0.018], 0.032, 0.022, 0.025);
for (const [y, z, h] of [[1.222, 0.09, 0.029], [1.163, 0.087, 0.029], [1.104, 0.084, 0.029]]) e2(y > 1.2 ? { chest: 0.6, spine: 0.4 } : 'spine', 'abdos', [0.034, y, z], [0.036, h + 0.003, 0.016], undefined, 0.009);
e2({ spine: 0.45, pelvis: 0.55 }, 'abdos', [0.032, 1.03, 0.08], [0.034, 0.055, 0.018], [6, 0, 0], 0.01);
e2('spine', 'obliques', [0.103, 1.115, 0.026], [0.03, 0.085, 0.056], [0, 0, 6], 0.018); e2('pelvis', 'obliques', [0.118, 1.02, 0.028], [0.03, 0.045, 0.05], [0, 0, -14], 0.02);
for (let i = 0; i < 3; i++) e2('chest', 'obliques', [0.12 - i * 0.004, 1.285 - i * 0.034, 0.04 + i * 0.006], [0.018, 0.019, 0.042], [0, 25, -20], 0.016);
// --- dos
e2('chest', 'dorsal', [0.108, 1.275, -0.05], [0.055, 0.135, 0.046], [6, -14, -9], 0.018); c2({ spine: 0.6, chest: 0.4 }, 'dorsal', [0.085, 1.2, -0.06], [0.045, 1.07, -0.068], 0.034, 0.014, 0.02);
c2({ delt: 0.25, clav: 0.35, chest: 0.4 }, 'dorsal', [0.135, 1.33, -0.052], [0.172, 1.375, -0.03], 0.034, 0.022, 0.025);
c2({ chest: 0.45, clav: 0.4, neck: 0.15 }, 'trap', [0.034, 1.53, -0.03], [0.14, 1.462, -0.022], 0.042, 0.032, 0.03);
e2('chest', 'trap', [0.03, 1.45, -0.075], [0.034, 0.06, 0.022], [-12, 0, 0], 0.014);
e2('chest', 'dos', [0.048, 1.365, -0.088], [0.05, 0.075, 0.02], [0, 0, -18], 0.012); e2({ chest: 0.75, clav: 0.25 }, 'dos', [0.112, 1.395, -0.078], [0.052, 0.045, 0.026], [0, -22, 14], 0.012);
c2({ spine: 0.75, pelvis: 0.25 }, 'lomb', [0.03, 1.02, -0.07], [0.03, 1.2, -0.078], 0.027, 0.02, 0.012);
// --- épaules
e2({ clav: 0.55, delt: 0.45 }, 'delt', [0.186, 1.425, -0.006], [0.05, 0.05, 0.048], undefined, 0.03);
c2({ clav: 0.8, chest: 0.2 }, 'delt-av', [0.1, 1.448, 0.022], [0.185, 1.45, 0.016], 0.022, 0.03, 0.03); c2({ clav: 0.8, chest: 0.2 }, 'delt-ar', [0.1, 1.435, -0.055], [0.185, 1.44, -0.035], 0.026, 0.03, 0.03);
e2({ delt: 0.8, clav: 0.2 }, 'delt', [0.22, 1.405, -0.008], [0.04, 0.076, 0.044], [0, 0, 6], 0.016);
e2({ delt: 0.75, clav: 0.25 }, 'delt-av', [0.198, 1.405, 0.03], [0.038, 0.07, 0.032], [0, 0, 3], 0.016); e2({ delt: 0.75, clav: 0.25 }, 'delt-ar', [0.2, 1.405, -0.045], [0.038, 0.068, 0.032], [0, 0, 3], 0.016);
// --- bras
c2({ uarm: 0.7, delt: 0.3 }, 0, [0.192, 1.42, -0.008], [0.19, 1.15, -0.008], 0.034, 0.03, 0.02);
e2('uarm', 'biceps', [0.19, 1.272, 0.018], [0.034, 0.088, 0.034], undefined, 0.01);
e2('uarm', 'triceps', [0.18, 1.3, -0.036], [0.031, 0.1, 0.029], undefined, 0.01); e2('uarm', 'triceps', [0.212, 1.305, -0.026], [0.024, 0.078, 0.028], undefined, 0.009);
e2({ uarm: 0.5, farm: 0.5 }, 0, [0.19, 1.146, -0.012], [0.032, 0.036, 0.032], undefined, 0.02);
c2({ farm: 0.6, farm2: 0.4 }, 'avbras', [0.19, 1.14, -0.008], [0.19, 0.9, -0.008], 0.033, 0.02, 0.02);
e2({ farm: 0.8, farm2: 0.2 }, 'avbras', [0.207, 1.075, 0.004], [0.028, 0.08, 0.034], [0, 0, 5], 0.011); e2({ farm: 0.8, farm2: 0.2 }, 'avbras', [0.176, 1.075, -0.01], [0.026, 0.078, 0.032], [0, 0, -4], 0.011);
// --- main fermée
e2('hand', 0, [0.19, 0.853, -0.006], [0.021, 0.045, 0.04], undefined, 0.02); c2({ hand: 0.6, farm2: 0.4 }, 0, [0.19, 0.905, -0.008], [0.19, 0.87, -0.008], 0.02, 0.019, 0.02);
for (let i = 0; i < 4; i++) { const z = 0.027 - i * 0.019; c2('hand', 0, [0.198, 0.822, z], [0.19, 0.788, z], 0.0115, 0.0112, 0.008); c2('hand', 0, [0.19, 0.788, z], [0.163, 0.797, z], 0.0112, 0.0105, 0.006); c2('hand', 0, [0.163, 0.797, z], [0.16, 0.82, z], 0.0105, 0.0098, 0.006); }
c2('hand', 0, [0.18, 0.86, 0.028], [0.158, 0.818, 0.04], 0.0135, 0.0115, 0.012); c2('hand', 0, [0.158, 0.818, 0.04], [0.156, 0.795, 0.026], 0.0115, 0.01, 0.006);
// --- cou et tête
c1({ neck: 0.8, chest: 0.2 }, 'cou', [0, 1.47, -0.018], [0, 1.6, 0.0], 0.055, 0.05, 0.03); c2('neck', 'cou', [0.022, 1.478, 0.03], [0.052, 1.615, -0.008], 0.012, 0.016, 0.012);
e('head', 0, [0, 1.712, -0.006], [0.073, 0.088, 0.092], undefined, 0.02); e('head', 0, [0, 1.665, 0.022], [0.06, 0.075, 0.07], undefined, 0.03); e('head', 0, [0, 1.612, 0.05], [0.034, 0.024, 0.034], undefined, 0.03);
c1('head', 0, [0, 1.695, 0.086], [0, 1.66, 0.104], 0.008, 0.013, 0.012); e2('head', 0, [0.03, 1.703, 0.068], [0.026, 0.014, 0.02], undefined, 0.025); e2('head', 0, [0.034, 1.655, 0.058], [0.022, 0.022, 0.024], undefined, 0.03); e('head', 0, [0, 1.63, 0.07], [0.026, 0.016, 0.022], undefined, 0.025);
e2('head', 0, [0.074, 1.678, -0.004], [0.009, 0.028, 0.017], [0, 25, 0], 0.006);
// --- hanches et cuisses
e2({ pelvis: 0.5, thigh: 0.5 }, 'fessier', [0.076, 0.93, -0.066], [0.076, 0.082, 0.062], [10, 0, 0], 0.014); e2({ pelvis: 0.7, thigh: 0.3 }, 'moyfess', [0.122, 0.985, -0.018], [0.036, 0.052, 0.052], [0, 0, 10], 0.016);
c2('thigh', 0, [0.095, 0.92, 0], [0.092, 0.52, 0.002], 0.068, 0.046, 0.035);
e2('thigh', 'quadri', [0.1, 0.735, 0.042], [0.04, 0.17, 0.036], undefined, 0.02); e2('thigh', 'quadri', [0.136, 0.71, 0.014], [0.032, 0.165, 0.044], [0, 0, 3], 0.02); e2('thigh', 'quadri', [0.066, 0.605, 0.028], [0.032, 0.075, 0.034], [0, 0, -6], 0.02);
e2('thigh', 'ischio', [0.115, 0.705, -0.044], [0.034, 0.17, 0.032], undefined, 0.018); e2('thigh', 'ischio', [0.074, 0.7, -0.042], [0.032, 0.17, 0.032], undefined, 0.018);
e2({ thigh: 0.85, pelvis: 0.15 }, 'adduct', [0.052, 0.8, 0.002], [0.038, 0.125, 0.046], [0, 0, 6], 0.014);
e2({ thigh: 0.5, shin: 0.5 }, 0, [0.092, 0.5, 0.012], [0.045, 0.055, 0.044], undefined, 0.035);
c2('shin', 0, [0.092, 0.48, 0], [0.092, 0.1, -0.002], 0.038, 0.025, 0.02);
e2('shin', 'mollet', [0.074, 0.378, -0.034], [0.032, 0.092, 0.034], undefined, 0.009); e2('shin', 'mollet', [0.112, 0.388, -0.03], [0.029, 0.086, 0.032], undefined, 0.009); c2('shin', 'mollet', [0.092, 0.3, -0.03], [0.092, 0.13, -0.034], 0.028, 0.011, 0.02);
e2('shin', 'tibial', [0.104, 0.35, 0.02], [0.022, 0.12, 0.02], undefined, 0.012);
// --- pieds
e2({ foot: 0.6, shin: 0.4 }, 0, [0.092, 0.085, -0.002], [0.032, 0.03, 0.034], undefined, 0.02); e2('foot', 0, [0.092, 0.042, -0.03], [0.031, 0.036, 0.038], undefined, 0.02);
c2('foot', 0, [0.092, 0.06, 0.005], [0.1, 0.028, 0.125], 0.036, 0.024, 0.02); e2('foot', 0, [0.1, 0.022, 0.15], [0.043, 0.02, 0.05], [0, 8, 0], 0.02);

function dist(f, x, y, z) {
  if (f.t === 'e') { const i = f.i, r = f.r, a = (i[0] * x + i[4] * y + i[8] * z + i[12]) / r[0], b = (i[1] * x + i[5] * y + i[9] * z + i[13]) / r[1], c = (i[2] * x + i[6] * y + i[10] * z + i[14]) / r[2], k0 = Math.sqrt(a * a + b * b + c * c), A = a / r[0], Bb = b / r[1], C = c / r[2], k1 = Math.sqrt(A * A + Bb * Bb + C * C); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1; }
  const px = x - f.a.x, py = y - f.a.y, pz = z - f.a.z, h = Math.max(0, Math.min(1, (px * f.ba.x + py * f.ba.y + pz * f.ba.z) / f.l2)), dx = px - f.ba.x * h, dy = py - f.ba.y * h, dz = pz - f.ba.z * h; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (f.r1 + (f.r2 - f.r1) * h);
}
const champ = (l, x, y, z) => { let d = 1; for (const f of l) { const e = dist(f, x, y, z), h = Math.max(f.k - Math.abs(d - e), 0) / f.k; d = Math.min(d, e) - h * h * f.k * 0.25; } return d; };
const autour = (x, y, z, m) => F.filter(f => Math.hypot(x - f.c.x, y - f.c.y, z - f.c.z) < f.R + m);

// --- grille
const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const f of F) ['x', 'y', 'z'].forEach((a, i) => { lo[i] = Math.min(lo[i], f.c[a] - f.R); hi[i] = Math.max(hi[i], f.c[a] + f.R); });
const n = lo.map((x, i) => Math.ceil((hi[i] - x) / PAS) + 5), o = lo.map(x => x - 2 * PAS), G = new Float32Array(n[0] * n[1] * n[2]).fill(1), id = (i, j, k) => i + n[0] * (j + n[1] * k), T = 8;
for (let K = 0; K < n[2]; K += T) for (let J = 0; J < n[1]; J += T) for (let I = 0; I < n[0]; I += T) {
  const cx = o[0] + (I + T / 2) * PAS, cy = o[1] + (J + T / 2) * PAS, cz = o[2] + (K + T / 2) * PAS, l = autour(cx, cy, cz, T * PAS * 0.87 + 0.055); if (!l.length) continue;
  for (let k = K; k < Math.min(K + T, n[2]); k++) for (let j = J; j < Math.min(J + T, n[1]); j++) for (let i = I; i < Math.min(I + T, n[0]); i++) G[id(i, j, k)] = champ(l, o[0] + i * PAS, o[1] + j * PAS, o[2] + k * PAS);
}
// --- « surface nets » : un sommet par case traversée
const P = [], tri = [], cas = new Int32Array(G.length).fill(-1);
for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
  const c = []; let s = 0; for (let q = 0; q < 8; q++) { const g = G[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; c.push(g); if (g < 0) s++; } if (s === 0 || s === 8) continue;
  let x = 0, y = 0, z = 0, m = 0; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const A = c[a], C = c[a | b]; if ((A < 0) === (C < 0)) continue; const t = A / (A - C); x += (a & 1) + (b === 1 ? t : 0); y += (a >> 1 & 1) + (b === 2 ? t : 0); z += (a >> 2) + (b === 4 ? t : 0); m++; }
  cas[id(i, j, k)] = P.length; P.push([o[0] + (i + x / m) * PAS, o[1] + (j + y / m) * PAS, o[2] + (k + z / m) * PAS]);
}
for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
  const g = G[id(i, j, k)] < 0; const quad = (b, A) => { if (A.some(x => x < 0)) return; const [p, q, r, s] = b ? A : [A[0], A[3], A[2], A[1]]; tri.push(p, q, r, p, r, s); };
  if (g !== G[id(i + 1, j, k)] < 0) quad(g, [cas[id(i, j - 1, k - 1)], cas[id(i, j, k - 1)], cas[id(i, j, k)], cas[id(i, j - 1, k)]]);
  if (g !== G[id(i, j + 1, k)] < 0) quad(g, [cas[id(i - 1, j, k - 1)], cas[id(i - 1, j, k)], cas[id(i, j, k)], cas[id(i, j, k - 1)]]);
  if (g !== G[id(i, j, k + 1)] < 0) quad(g, [cas[id(i - 1, j - 1, k)], cas[id(i, j - 1, k)], cas[id(i, j, k)], cas[id(i - 1, j, k)]]);
}
// --- chaque sommet : collé à la surface, normale, ombre des creux, muscle, os
const nv = P.length, vois = Array.from({ length: nv }, () => new Set()); for (let t = 0; t < tri.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { vois[tri[t + a]].add(tri[t + b]); vois[tri[t + b]].add(tri[t + a]); }
const Nn = [], AO = [], MU = [], W = P.map(() => new Float32Array(OS.length));
P.forEach((p, i) => {
  const l = autour(...p, 0.12), g = (x, y, z) => { const h = 0.0012, d = new V(champ(l, x + h, y, z) - champ(l, x - h, y, z), champ(l, x, y + h, z) - champ(l, x, y - h, z), champ(l, x, y, z + h) - champ(l, x, y, z - h)); return d.normalize(); };
  let N; for (let r = 0; r < 3; r++) { N = g(...p); const d = champ(l, ...p); const q = Math.max(-0.004, Math.min(0.004, d)); p[0] -= N.x * q; p[1] -= N.y * q; p[2] -= N.z * q; } Nn[i] = N;
  let ao = 0; for (const h of [0.008, 0.018, 0.034, 0.06]) ao += Math.max(0, h - champ(l, p[0] + N.x * h, p[1] + N.y * h, p[2] + N.z * h)) / h; AO[i] = Math.max(0, Math.min(1, 1 - ao / 3.1));
  const mu = {}; let tot = 0; for (const f of l) { const d = dist(f, ...p), w = Math.exp(-Math.max(0, d) / 0.0035); mu[f.m] = (mu[f.m] || 0) + w * (f.m ? 1.35 : 0.8); const u = Math.exp(-Math.max(0, d) / 0.011); for (const [b, q] of Object.entries(f.poids)) { W[i][b] += u * q; tot += u * q; } }
  for (let b = 0; b < OS.length; b++) W[i][b] /= tot || 1; const t = Object.entries(mu).sort((a, b) => b[1] - a[1]), a = t[0], b = t[1] || [0, 0]; MU[i] = [+a[0], +b[0], a[1] / (a[1] + b[1])];
});
for (let r = 0; r < 22; r++) { const C = W.map(w => w.slice()); for (let i = 0; i < nv; i++) { const v = [...vois[i]]; for (let b = 0; b < OS.length; b++) { let s = 0; for (const j of v) s += C[j][b]; W[i][b] = C[i][b] * 0.4 + (v.length ? s / v.length : C[i][b]) * 0.6; } } }
const pos = new Int16Array(nv * 3), nor = new Int8Array(nv * 3), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), mus = new Uint8Array(nv * 4), idx = new Uint16Array(tri), E = 16000;
for (let i = 0; i < nv; i++) {
  for (let a = 0; a < 3; a++) { pos[i * 3 + a] = Math.round(P[i][a] * E); nor[i * 3 + a] = Math.round(Nn[i].getComponent(a) * 127); }
  const t = [...W[i]].map((w, b) => [w, b]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = t.reduce((a, x) => a + x[0], 0); let q = t.map(x => Math.round(x[0] / s * 255)); q[0] += 255 - q.reduce((a, b) => a + b, 0); t.forEach((x, a) => { si[i * 4 + a] = x[1]; sw[i * 4 + a] = q[a]; });
  mus.set([MU[i][0], MU[i][1], Math.round(MU[i][2] * 255), Math.round(AO[i] * 255)], i * 4);
}
const tete = new Uint32Array([0x5055434d, nv, tri.length, E]); const parts = [tete, pos, nor, si, sw, mus, idx], buf = []; for (const p of parts) { const b = Buffer.from(p.buffer, p.byteOffset, p.byteLength); buf.push(b); const r = b.length % 4; if (r) buf.push(Buffer.alloc(4 - r)); }
writeFileSync(new URL('../data/corps.bin', import.meta.url), Buffer.concat(buf)); console.log(F.length, 'formes', nv, 'sommets', tri.length / 3, 'triangles', Math.round(Buffer.concat(buf).length / 1024), 'Ko', nv > 65535 ? 'TROP DE SOMMETS' : '');
