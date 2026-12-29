// La scène : le corps (bâtons, silhouette, muscles) et le matériel de salle.
import * as T from '../vendor/three.min.js';
import { poser, OS, REPOS, origine } from './rig.js';
import { poseA } from './temps.js';
export { phase, poseA, doux } from './temps.js';
import { IDX } from './muscles.js';
const V = T.Vector3, D = Math.PI / 180;
const C = { peau: new T.Color('#c3ccd1'), rouge: new T.Color('#d3121d'), rose: new T.Color('#e8757a'), acier: 0x9aa7ad, noir: 0x20292e, coussin: 0x2b4a63, poids: [0x1f5fbf, 0xd9a400, 0x2f8f4e] };
let corps; // chargé une seule fois
export async function chargerCorps(url = new URL('../data/corps.bin', import.meta.url)) {
  if (corps) return corps; const b = await (await fetch(url)).arrayBuffer(), [m, nv, ni, e] = new Uint32Array(b, 0, 4); if (m !== 0x5055434d) throw new Error('Corps 3D illisible');
  let o = 16; const lit = (K, n) => { const a = new K(b, o, n); o += Math.ceil(a.byteLength / 4) * 4; return a; };
  const p = lit(Int16Array, nv * 3), pos = new Float32Array(nv * 3); for (let i = 0; i < pos.length; i++) pos[i] = p[i] / e;
  corps = { pos, nor: lit(Int8Array, nv * 3), si: lit(Uint8Array, nv * 4), sw: lit(Uint8Array, nv * 4), mus: lit(Uint8Array, nv * 4), idx: lit(Uint16Array, ni), nv }; return corps;
}

const mat = (c, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const M = { acier: mat(C.acier, 0.35, 0.6), noir: mat(C.noir, 0.75), coussin: mat(C.coussin, 0.7), cable: mat(0x39454b, 0.5), bois: mat(0x8c979c, 0.8), baton: mat(0x22343d, 0.6), joint: mat(0x1f5fbf, 0.5) };
const cyl = new T.CylinderGeometry(1, 1, 1, 24), boule = new T.SphereGeometry(1, 20, 14);
const HAUT = new V(0, 1, 0);
function entre(m, a, b, r) { const d = b.clone().sub(a), l = d.length() || 1e-4; m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(HAUT, d.divideScalar(l)); m.scale.set(r, l, r); return m; }
const tube = (a, b, r, mt = M.acier) => entre(ombre(new T.Mesh(cyl, mt)), new V(...a), new V(...b), r);
const ombre = m => { m.castShadow = true; m.receiveShadow = true; return m; };
function pave(s, mt = M.coussin, arr = 0.025) { // bloc aux bords arrondis
  const [x, y, z] = s, r = Math.min(arr, x / 2.1, z / 2.1), f = new T.Shape(), a = x / 2 - r, b = z / 2 - r, e = Math.min(r, y / 2.2) * 0.6;
  f.moveTo(-a, -b - r + e); f.lineTo(a, -b - r + e); f.quadraticCurveTo(a + r - e, -b - r + e, a + r - e, -b); f.lineTo(a + r - e, b); f.quadraticCurveTo(a + r - e, b + r - e, a, b + r - e); f.lineTo(-a, b + r - e); f.quadraticCurveTo(-a - r + e, b + r - e, -a - r + e, b); f.lineTo(-a - r + e, -b); f.quadraticCurveTo(-a - r + e, -b - r + e, -a, -b - r + e);
  const g = new T.ExtrudeGeometry(f, { depth: y - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 3, curveSegments: 5 }); g.translate(0, 0, -(y - 2 * e) / 2); g.rotateX(-Math.PI / 2); return ombre(new T.Mesh(g, mt));
}
function poidsBarre(g, l, r, ep, y) { // disques sur l'axe y du groupe
  const n = r > 0.2 ? [[r, 0, ep], [r * 0.82, 1, ep * 0.8]] : [[r, 0, ep]]; let h = y; for (const [R, c, e] of n) for (const s of [1, -1]) { const m = ombre(new T.Mesh(cyl, matDisque[c])); m.scale.set(R, e, R); m.position.y = s * (h + e / 2); g.add(m); if (s < 0) h += e + 0.006; }
}
const matDisque = C.poids.map(c => mat(c, 0.65));
function barre(l = 2, r = 0.225, prise = 0.014) { const g = new T.Group(), b = ombre(new T.Mesh(cyl, M.acier)); b.scale.set(prise, l, prise); g.add(b); if (r) poidsBarre(g, l, r, 0.035, l / 2 - 0.3 * (l > 1.5 ? 1 : 0.55)); return g; }
function haltere(R = 0.062) { const g = new T.Group(), b = ombre(new T.Mesh(cyl, M.acier)); b.scale.set(0.015, 0.16, 0.015); g.add(b); for (const s of [1, -1]) for (const [k, e, y] of [[1, 0.035, 0.088], [0.82, 0.028, 0.121]]) { const m = ombre(new T.Mesh(cyl, M.noir)); m.scale.set(R * k, e, R * k); m.position.y = s * y; g.add(m); } return g; }
function kettle() { const g = new T.Group(), b = ombre(new T.Mesh(boule, M.noir)); b.scale.setScalar(0.1); b.position.x = 0; b.position.y = -0.15; g.add(b); const t = ombre(new T.Mesh(new T.TorusGeometry(0.055, 0.014, 10, 24), M.acier)); t.position.y = -0.04; g.add(t); return g; }

// --- matériel : chaque élément ajoute des objets fixes, et une fonction qui suit le corps
const OUTILS = {
  barre(g, suit, o = {}) { const b = barre(o.l, o.r, o.e); g.add(b); suit.push(p => { let c, axe; if (o.sur) { c = p.local('chest', o.sur); axe = new V(1, 0, 0).applyQuaternion(p.q('chest')); } else if (o.bassin) { c = p.local('pelvis', o.bassin); axe = new V(1, 0, 0); } else { c = p.mainL.clone().add(p.mainR).multiplyScalar(0.5); axe = p.mainL.clone().sub(p.mainR).normalize(); } b.position.copy(c); b.quaternion.setFromUnitVectors(HAUT, axe); }); },
  halteres(g, suit, o = {}) { for (const c of o.un ? [o.un === true ? 'R' : o.un] : ['L', 'R']) { const h = haltere(o.r); g.add(h); suit.push(p => { h.position.copy(p['main' + c]); h.quaternion.setFromUnitVectors(HAUT, p['prise' + c]); }); } },
  haltere2(g, suit, o = {}) { const h = haltere(o.r || 0.08); g.add(h); suit.push(p => { h.position.copy(p.mainL).add(p.mainR).multiplyScalar(0.5).add(new V(...(o.d || [0, 0, 0]))); if (o.debout) h.quaternion.identity(); else if (o.suit) h.quaternion.setFromUnitVectors(HAUT, p.mainL.clone().add(p.mainR).multiplyScalar(0.5).sub(p.coudeL.clone().add(p.coudeR).multiplyScalar(0.5)).normalize()); else h.quaternion.setFromUnitVectors(HAUT, new V(1, 0, 0)); }); },
  kettle(g, suit, o = {}) { const h = kettle(); g.add(h); suit.push(p => { h.position.copy(p.mainL).add(p.mainR).multiplyScalar(0.5); const d = p.poignetL.clone().add(p.poignetR).multiplyScalar(0.5).sub(h.position).normalize(); h.quaternion.setFromUnitVectors(HAUT, o.bas ? HAUT : d); }); },
  disque(g, suit) { const m = ombre(new T.Mesh(cyl, matDisque[0])); m.scale.set(0.2, 0.035, 0.2); g.add(m); suit.push(p => { m.position.copy(p.mainL).add(p.mainR).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(HAUT, new V(0, 0, 1)); }); },
  banc(g, suit, o = {}) { // assise + dossier ; a = angle du dossier
    const a = (o.a || 0) * D, y = o.y ?? 0.44, z = o.z ?? 0, lo = o.l ?? 0.86; const as = pave([0.29, 0.07, o.as ?? 0.36]); as.position.set(0, y - 0.035, z + (o.as ?? 0.36) / 2); as.rotation.x = -(o.b || 0) * D; g.add(as);
    const d = pave([0.29, 0.07, lo]); d.rotation.x = a; d.position.set(0, y - 0.035 * Math.cos(a) + Math.sin(a) * (lo / 2 + 0.015), z - Math.cos(a) * (lo / 2 + 0.015) - 0.035 * Math.sin(a) * -1 * -1); g.add(d);
    g.add(tube([0, y - 0.08, z + 0.22], [0, 0.03, z + 0.22], 0.025, M.noir), tube([-0.24, 0.03, z + 0.22], [0.24, 0.03, z + 0.22], 0.025, M.noir), tube([0, 0.05, z + 0.22], [0, 0.05, z - 0.72], 0.025, M.noir), tube([-0.24, 0.03, z - 0.72], [0.24, 0.03, z - 0.72], 0.025, M.noir));
    const h = y - 0.07 + Math.sin(a) * lo * 0.62, zz = z - Math.cos(a) * lo * 0.62; g.add(tube([0, 0.05, Math.min(z - 0.5, zz)], [0, Math.max(0.1, h - 0.02), zz], 0.022, M.noir)); },
  bloc(g, suit, o) { const m = pave(o.s, M[o.m || 'coussin'], o.r); m.position.set(...o.c); m.rotation.set(...(o.a || [0, 0, 0]).map(x => x * D)); g.add(m); if (o.x2) { const q = m.clone(); q.position.x *= -1; q.rotation.y *= -1; q.rotation.z *= -1; g.add(q); } },
  tube(g, suit, o) { for (const s of o.x2 ? [1, -1] : [1]) g.add(tube([o.a[0] * s, o.a[1], o.a[2]], [o.b[0] * s, o.b[1], o.b[2]], o.r || 0.025, M[o.m || 'acier'])); },
  // poulie : une colonne, un câble vers la main ou la cheville, une poignée
  poulie(g, suit, o) { const cotes = o.x2 ? [1, -1] : [1]; for (const s of cotes) { const a = new V(o.de[0] * s, o.de[1], o.de[2]); const col = o.col || [o.de[0], o.de[2] + (o.arr ?? 0.12) * Math.sign(o.de[2] || 1)];
      g.add(tube([col[0] * s, 0, col[1]], [col[0] * s, 2.25, col[1]], 0.035, M.noir), tube([col[0] * s, a.y, col[1]], [a.x, a.y, a.z], 0.018)); const po = ombre(new T.Mesh(cyl, M.acier)); po.scale.set(0.045, 0.025, 0.045); po.rotation.z = Math.PI / 2; po.position.copy(a); g.add(po);
      for (let i = 0; i < 9; i++) { const b = pave([0.2, 0.045, 0.1], M.acier, 0.006); b.position.set(col[0] * s, 0.12 + i * 0.05, col[1] + 0.05 * Math.sign(col[1] || 1)); g.add(b); }
      const c = ombre(new T.Mesh(cyl, M.cable)); g.add(c); const quoi = o.a || 'mains'; suit.push(p => { let b; if (quoi === 'mains') b = p.mainL.clone().add(p.mainR).multiplyScalar(0.5).add(o.p === 'corde' ? a.clone().sub(p.mainL).normalize().multiplyScalar(0.12) : new V()); else b = p[quoi + (o.x2 ? (s * (o.croise ? -1 : 1) > 0 ? 'L' : 'R') : (o.c || 'R'))].clone(); entre(c, a, b, 0.006); c.userData.fin = b; });
      if (o.p === 'corde') for (const k of ['L', 'R']) { const r = ombre(new T.Mesh(cyl, M.noir)); g.add(r); suit.push(p => entre(r, c.userData.fin, p['main' + k].clone().addScaledVector(p['prise' + k], -0.05), 0.012)); }
      else if (o.p === 'poignee') { for (const k of o.x2 ? [s * (o.croise ? -1 : 1) > 0 ? 'L' : 'R'] : quoi === 'mains' ? ['L', 'R'] : [o.c || 'R']) { const r = ombre(new T.Mesh(cyl, M.noir)); g.add(r); suit.push(p => entre(r, p['main' + k].clone().addScaledVector(p['prise' + k], -0.06), p['main' + k].clone().addScaledVector(p['prise' + k], 0.06), 0.014)); } }
      else if (o.p === 'cheville') { const r = ombre(new T.Mesh(cyl, M.noir)); g.add(r); suit.push(p => { const k = p[quoi + (o.c || 'R')], h = p['genou' + (o.c || 'R')]; const d = h.clone().sub(k).normalize(); entre(r, k.clone().addScaledVector(d, 0.02), k.clone().addScaledVector(d, 0.08), 0.05); }); }
      else if (o.p !== 'rien') { const r = ombre(new T.Mesh(cyl, M.acier)); g.add(r); const deb = o.dep ?? 0.1; suit.push(p => { const d = p.mainL.clone().sub(p.mainR).normalize(); entre(r, p.mainR.clone().addScaledVector(d, -deb), p.mainL.clone().addScaledVector(d, deb), 0.014); }); } } },
  traction(g, suit, o = {}) { const y = o.y ?? 2.25; g.add(tube([-0.62, y, 0], [0.62, y, 0], 0.016), ...[1, -1].flatMap(s => [tube([0.62 * s, 0, -0.35], [0.62 * s, y + 0.02, -0.35], 0.03, M.noir), tube([0.62 * s, y, -0.35], [0.62 * s, y, 0], 0.022, M.noir)])); },
  dips(g, suit, o = {}) { const x = o.x ?? 0.27, y = o.y ?? 1.2; for (const s of [1, -1]) g.add(tube([x * s, y, -0.32], [x * s, y, 0.22], 0.017), tube([x * s, 0, -0.32], [x * s, y, -0.32], 0.026, M.noir), tube([x * s, 0.02, -0.5], [x * s, 0.02, 0.4], 0.026, M.noir)); },
  rack(g, suit, o = {}) { const z = o.z ?? -0.5; for (const s of [1, -1]) g.add(tube([0.58 * s, 0, z], [0.58 * s, 2.2, z], 0.032, M.noir), tube([0.58 * s, 0.03, z - 0.4], [0.58 * s, 0.03, z + 0.7], 0.03, M.noir)); g.add(tube([-0.58, 2.2, z], [0.58, 2.2, z], 0.028, M.noir)); },
  smith(g, suit, o = {}) { const z = o.z ?? 0; for (const s of [1, -1]) g.add(tube([0.72 * s, 0, z], [0.72 * s, 2.2, z], 0.018), tube([0.78 * s, 0, z - 0.1], [0.78 * s, 2.2, z - 0.1], 0.032, M.noir)); g.add(tube([-0.78, 2.2, z - 0.1], [0.78, 2.2, z - 0.1], 0.028, M.noir)); },
  // coussin rond posé contre une articulation
  rouleau(g, suit, o) { const m = ombre(new T.Mesh(cyl, M.coussin)); g.add(m); const l = (o.l ?? 0.4) / 2; suit.push(p => { const b = p.local2(o.os, o.d); const x = new V(1, 0, 0); entre(m, b.clone().addScaledVector(x, -l), b.clone().addScaledVector(x, l), o.r || 0.045); if (o.piv) { m.userData.b = m.userData.b || [1, -1].map(() => { const t = ombre(new T.Mesh(cyl, M.acier)); g.add(t); return t; }); [1, -1].forEach((s, i) => entre(m.userData.b[i], new V(l * s, o.piv[1], o.piv[2]), b.clone().addScaledVector(x, l * s), 0.02)); } }); },
  // bras de machine : de l'axe à la main, chaque côté
  levier(g, suit, o) { for (const s of [1, -1]) { const c = s > 0 ? 'L' : 'R', b = ombre(new T.Mesh(cyl, M.acier)), h = ombre(new T.Mesh(cyl, M.noir)); g.add(b, h); const a = new V(o.piv[0] * s, o.piv[1], o.piv[2]); suit.push(p => { const m = p[(o.quoi || 'main') + c]; const f = m.clone().add(new V((o.dx ?? 0.08) * s, 0, 0)); entre(b, a, f, 0.022); entre(h, m.clone().addScaledVector(p['prise' + c], -0.07), m.clone().addScaledVector(p['prise' + c], 0.07), 0.016); if (!b.userData.l) { b.userData.l = ombre(new T.Mesh(cyl, M.acier)); g.add(b.userData.l); } entre(b.userData.l, f, m, 0.014); }); } },
  plateau(g, suit, o = {}) { const m = pave([o.l || 0.62, 0.04, o.h || 0.5], M.noir, 0.02); g.add(m); suit.push(p => { const c = p.chevilleL.clone().add(p.chevilleR).multiplyScalar(0.5), n = new V(0, 1, 0).applyQuaternion(p.q('footL').clone()); n.x = 0; n.normalize(); const z = new V(1, 0, 0).cross(n); m.position.copy(c).addScaledVector(n, -0.1).addScaledVector(z, 0.05); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new V(1, 0, 0), n, z)); }); },
  // pièce fixée à un os (coussin de chariot, de genou…)
  colle(g, suit, o) { for (const s of o.x2 ? [1, -1] : [0]) { const m = o.cyl ? ombre(new T.Mesh(cyl, M[o.m || 'coussin'])) : pave(o.s, M[o.m || 'coussin']); if (o.cyl) m.scale.set(o.s[0], o.s[1], o.s[0]); g.add(m); const n = OS.includes(o.os) ? o.os : o.os + (s > 0 ? 'L' : 'R'); suit.push(p => { m.position.copy(p.local(n, [(o.d[0] || 0) * (s || 1), o.d[1], o.d[2]])); m.quaternion.copy(p.q(n)).multiply(new T.Quaternion().setFromEuler(new T.Euler(...(o.a || [0, 0, 0]).map((x, i) => x * D * (i && s ? s : 1))))); }); } },
  tbar(g, suit, o) { const b = ombre(new T.Mesh(cyl, M.acier)), q = new T.Group(), h = ombre(new T.Mesh(cyl, M.noir)); poidsBarre(q, 0, 0.17, 0.04, 0.02); g.add(b, q, h); const a = new V(...o.piv); suit.push(p => { const m = p.mainL.clone().add(p.mainR).multiplyScalar(0.5).add(new V(0, -0.05, 0)), d = m.clone().sub(a).normalize(), f = m.clone().addScaledVector(d, 0.42); entre(b, a, f, 0.016); q.position.copy(m).addScaledVector(d, 0.27); q.quaternion.setFromUnitVectors(HAUT, d); entre(h, p.mainL.clone().add(new V(0.03, 0, 0)), p.mainR.clone().add(new V(-0.03, 0, 0)), 0.014); }); },
  roue(g, suit) { const m = ombre(new T.Mesh(cyl, M.noir)), b = ombre(new T.Mesh(cyl, M.acier)); g.add(m, b); suit.push(p => { m.position.copy(p.mainL).add(p.mainR).multiplyScalar(0.5); m.rotation.z = Math.PI / 2; m.scale.set(0.1, 0.05, 0.1); entre(b, p.mainL.clone().add(new V(0.06, 0, 0)), p.mainR.clone().add(new V(-0.06, 0, 0)), 0.013); }); },
};

export class Scene3D {
  constructor(toile, o = {}) {
    this.o = o; this.r = new T.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, preserveDrawingBuffer: !!o.garder }); this.r.setPixelRatio(o.ratio || Math.min(2, devicePixelRatio || 1)); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap; this.r.toneMapping = T.NeutralToneMapping;
    this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(28, 1, 0.1, 30); this.az = 35; this.el = 10; this.vue = o.vue || 'muscles'; this.heat = {};
    this.s.add(new T.HemisphereLight(0xffffff, 0x9fb0b8, 1.5)); const k = this.k = new T.DirectionalLight(0xffffff, 2.6); k.position.set(2.2, 4.5, 3); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 5; k.shadow.bias = -0.0006; k.shadow.normalBias = 0.02; Object.assign(k.shadow.camera, { left: -1.8, right: 1.8, top: 2.4, bottom: -1.4, near: 0.5, far: 10 }); this.s.add(k, k.target); const f = new T.DirectionalLight(0xdfefff, 1.1); f.position.set(-3, 2, -2.5); this.s.add(f);
    const sol = new T.Mesh(new T.CircleGeometry(4, 48), new T.ShadowMaterial({ opacity: 0.2 })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; this.s.add(sol);
    this.g = new T.Group(); this.s.add(this.g); this.baton = new T.Group(); this.s.add(this.baton); this.suit = [];
  }
  async init() {
    const c = await chargerCorps(), g = this.geo = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(c.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(c.nor, 3, true)); g.setAttribute('skinIndex', new T.BufferAttribute(c.si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(c.sw, 4, true)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(c.nv * 3), 3)); g.setIndex(new T.BufferAttribute(c.idx, 1));
    const rep = poser(REPOS).os; this.bones = OS.map(n => { const b = new T.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; });
    const sk = new T.Skeleton(this.bones, OS.map(n => rep[n].clone().invert())); this.mesh = new T.SkinnedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.02 })); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.bindMode = 'detached'; this.mesh.bind(sk, new T.Matrix4()); this.s.add(this.mesh); this.teinte({}); this.fait = true; return this;
  }
  // heat : { muscle: 0..1 }
  teinte(heat, vue = this.vue) {
    this.heat = heat; const { mus, nv } = corps, a = this.geo.attributes.color, t = new Float32Array(IDX ? Object.keys(IDX).length : 0); for (const [k, v] of Object.entries(heat)) if (IDX[k]) t[IDX[k]] = v;
    const c = new T.Color(), peau = this.o.peau ? new T.Color(this.o.peau) : C.peau; for (let i = 0; i < nv; i++) { const w = mus[i * 4 + 2] / 255, x = vue === 'muscles' ? Math.min(1, t[mus[i * 4]] * w + t[mus[i * 4 + 1]] * (1 - w)) : 0, ao = 0.42 + 0.58 * mus[i * 4 + 3] / 255; c.copy(peau); if (x > 0) { if (x < 0.5) c.lerp(C.rose, x * 2); else c.copy(C.rose).lerp(C.rouge, x * 2 - 1); } a.array[i * 3] = c.r * ao; a.array[i * 3 + 1] = c.g * ao; a.array[i * 3 + 2] = c.b * ao; } a.needsUpdate = true;
  }
  setVue(v) { this.vue = v; if (this.fait) this.teinte(this.heat, v); this.mesh.visible = v !== 'baton'; this.baton.visible = v === 'baton'; this.dessine(); }
  setExercice(ex, garderCam) {
    this.ex = ex; this.g.traverse(m => { if (m.geometry && m.geometry !== cyl && m.geometry !== boule) m.geometry.dispose(); }); this.g.clear(); this.suit = []; for (const [n, o] of ex.materiel || []) OUTILS[n](this.g, this.suit, o);
    const h = {}; for (const m of ex.second || []) h[m] = 0.42; for (const m of ex.muscles || []) h[m] = 1; this.teinte(h); this.g.visible = true;
    const b = new T.Box3(); for (const u of [0, 0.5, 1]) for (const p of Object.entries(poser(poseA(ex, u)).pts)) if (!p[0].startsWith('prise')) b.expandByPoint(p[1]); b.expandByScalar(0.1); b.min.y = Math.max(0, Math.min(b.min.y, 0.02)); this.boite = b; if (!garderCam) { this.az = ex.cam?.[0] ?? 40; this.el = ex.cam?.[1] ?? 9; } this.cadre(); this.a(0);
  }
  cadre() { const b = this.boite; if (!b) return; const c = b.getCenter(new V()), t = b.getSize(new V()), as = this.cam.aspect, f = Math.tan(this.cam.fov * D / 2), larg = Math.hypot(t.x, t.z) * 0.5 + 0.12, d = Math.max((t.y / 2 + 0.06) / f, larg / (f * as)) * (this.zoom || 1) + Math.min(t.x, t.z) * 0.32; const e = this.el * D, z = this.az * D, lz = z - 0.55; this.cam.position.set(c.x + d * Math.cos(e) * Math.sin(z), Math.max(0.12, c.y + d * Math.sin(e)), c.z + d * Math.cos(e) * Math.cos(z)); this.cam.lookAt(c); this.k.target.position.copy(c); this.k.position.set(c.x + 3.4 * Math.sin(lz), c.y + 4, c.z + 3.4 * Math.cos(lz)); }
  taille(w, h) { this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.cadre(); }
  musc() { return corps; }
  a(u) { this.u = u; this.pose(poseA(this.ex, u)); }
  pose(P) {
    const { os, pts, trop } = poser(P); this.pts = pts; this.trop = trop; OS.forEach((n, i) => this.bones[i].matrixWorld.copy(os[n]));
    const q = n => new T.Quaternion().setFromRotationMatrix(os[n]); const p = { ...pts, q, local: (n, a) => { const o = origine(n); return new V(a[0] - o[0], a[1] - o[1], a[2] - o[2]).applyMatrix4(os[n]); }, local2: (n, a) => p.local(n + 'L', a).add(p.local(n + 'R', [-a[0], a[1], a[2]])).multiplyScalar(0.5) };
    for (const f of this.suit) f(p); if (this.vue === 'baton') this.batons(pts);
  }
  batons(p) {
    if (!this.bt) { const l = []; for (const c of ['L', 'R']) l.push(['cou', 'epaule' + c], ['epaule' + c, 'coude' + c], ['coude' + c, 'main' + c], ['bassin', 'hanche' + c], ['hanche' + c, 'genou' + c], ['genou' + c, 'cheville' + c], ['cheville' + c, 'pointe' + c]); l.push(['bassin', 'taille'], ['taille', 'buste'], ['buste', 'cou'], ['cou', 'tete']); this.bt = l.map(x => { const m = ombre(new T.Mesh(cyl, M.baton)); this.baton.add(m); return [x, m]; }); this.bj = ['epaule', 'coude', 'main', 'hanche', 'genou', 'cheville'].flatMap(n => ['L', 'R'].map(c => { const m = ombre(new T.Mesh(boule, M.joint)); m.scale.setScalar(0.028); this.baton.add(m); return [n + c, m]; })); this.bh = ombre(new T.Mesh(boule, M.baton)); this.bh.scale.setScalar(0.1); this.baton.add(this.bh); }
    for (const [[a, b], m] of this.bt) entre(m, p[a], p[b], 0.015); for (const [n, m] of this.bj) m.position.copy(p[n]); this.bh.position.copy(p.tete);
  }
  dessine() { if (this.fait && this.ex) { this.cadre(); if (this.vue === 'baton') this.batons(this.pts); this.r.render(this.s, this.cam); } }
}
