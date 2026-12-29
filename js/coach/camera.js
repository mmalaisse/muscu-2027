// La caméra et le détecteur de points (MediaPipe Pose, servi par ce site : aucune image ne sort de l'appareil).
const BASE = new URL('../../vendor/pose/', import.meta.url).href; let pose, attente, niveau = 1, res;
const script = u => new Promise((ok, ko) => { if (window.Pose) return ok(); const s = document.createElement('script'); s.src = u; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => ko(new Error('Le détecteur ne s’est pas chargé. Vérifie ta connexion.')); document.head.append(s); });
export async function detecteur(n = 1) { await script(BASE + 'pose.js'); if (!pose) { const p = new window.Pose({ locateFile: f => BASE + f }); p.onResults(r => { res = r; }); niveau = n; p.setOptions({ modelComplexity: n, smoothLandmarks: false, minDetectionConfidence: 0.55, minTrackingConfidence: 0.5 }); await p.initialize(); pose = p; } else regler(n); return pose; }
export function regler(n) { if (pose && n !== niveau) { niveau = n; pose.setOptions({ modelComplexity: n, smoothLandmarks: false, minDetectionConfidence: 0.55, minTrackingConfidence: 0.5 }); } } export const precision = () => niveau;
export async function analyser(src, w, h) { res = null; await pose.send({ image: src }); const r = res; if (!r || !r.poseLandmarks || !r.poseWorldLandmarks) return null; return { im: r.poseLandmarks.map(p => [p.x, p.y, p.visibility ?? 0]), monde: r.poseWorldLandmarks.map(p => [p.x, p.y, p.z]), ratio: w / h }; }
export const oublier = () => { if (pose) pose.reset(); };
export async function ouvrir(video, face) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('Ce navigateur ne donne pas accès à la caméra. Ouvre la page dans Chrome, Edge ou Safari.');
  try { const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: face, width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } }); video.srcObject = f; await video.play(); return f; }
  catch (x) { throw new Error(x.name === 'NotAllowedError' ? 'La caméra est bloquée. Autorise-la dans les réglages du navigateur pour ce site, puis réessaie.' : x.name === 'NotFoundError' ? 'Aucune caméra trouvée sur cet appareil.' : x.name === 'NotReadableError' ? 'La caméra est déjà utilisée par une autre application. Ferme-la, puis réessaie.' : 'La caméra ne démarre pas : ' + x.message); }
}
// --- dessin : un nuage de petits points posé sur le corps
const OS = [[11, 13, 0.16, ['epaule', 'coude'], ['delt', 'delt-av', 'delt-ar', 'biceps', 'triceps']], [13, 15, 0.12, ['coude', 'poignet'], ['avbras']], [23, 25, 0.2, ['hanche', 'genou'], ['quadri', 'ischio', 'adduct']], [25, 27, 0.15, ['genou', 'cheville'], ['mollet', 'tibial']]];
const NOMS = { 11: 'epaule', 13: 'coude', 15: 'poignet', 23: 'hanche', 25: 'genou', 27: 'cheville' };
const TORSE = [['pec', 'pec-haut', 'trap', 'dos'], ['pec', 'dorsal', 'dos'], ['abdos', 'obliques', 'dorsal', 'lomb'], ['abdos', 'obliques', 'lomb']];
export function dessiner(cx, W, H, im, { mauvais = {}, muscles = [], pret = false } = {}) {
  cx.clearRect(0, 0, W, H); if (!im) return; const p = i => [im[i][0] * W, im[i][1] * H], vu = i => im[i][2], u = Math.hypot((im[11][0] + im[12][0] - im[23][0] - im[24][0]) / 2 * W, (im[11][1] + im[12][1] - im[23][1] - im[24][1]) / 2 * H) || H / 4, r = Math.max(1.6, u / 70), M = new Set(muscles); const B = '#ffffff', R = '#ff2a35', O = '#ff9d2e';
  const pt = (x, y, t, c, a) => { cx.globalAlpha = a; cx.fillStyle = c; cx.beginPath(); cx.arc(x, y, t, 0, 7); cx.fill(); };
  cx.shadowColor = '#000a'; cx.shadowBlur = r * 2;
  // torse
  if (Math.min(vu(11), vu(12), vu(23), vu(24)) > 0.3) { const a = p(11), b = p(12), c = p(23), d = p(24), larg = Math.max(0.34, Math.hypot(a[0] - b[0], a[1] - b[1]) / u), nx = Math.max(4, Math.round(larg * 10)), mal = mauvais.hanche || mauvais.epaule; for (let j = 0; j <= 11; j++) for (let i = 0; i <= nx; i++) { const s = i / nx, t = j / 11, pinc = 1 - 0.18 * Math.sin(Math.PI * t), S = 0.5 + (s - 0.5) * pinc; const x = (a[0] + (b[0] - a[0]) * S) * (1 - t) + (c[0] + (d[0] - c[0]) * S) * t, y = (a[1] + (b[1] - a[1]) * S) * (1 - t) + (c[1] + (d[1] - c[1]) * S) * t, zone = TORSE[Math.min(3, Math.floor(t * 4))].some(m => M.has(m)); pt(x + (j % 2 ? 0.5 : 0) * u * 0.02, y, r * (zone ? 1.15 : 0.85), mal ? O : zone ? R : B, zone || mal ? 0.95 : 0.6); } }
  for (const [i0, j0, lar, noms, mus] of OS) for (const k of [0, 1]) { const i = i0 + k, j = j0 + k, v = Math.min(vu(i), vu(j)); if (v < 0.3) continue; const [x, y] = p(i), [X, Y] = p(j), l = Math.hypot(X - x, Y - y) || 1, n = Math.max(4, Math.round(l / (r * 5))), nx = -(Y - y) / l, ny = (X - x) / l, zone = mus.some(m => M.has(m)), mal = noms.every(q => mauvais[q]) || (noms.some(q => mauvais[q]) && Object.keys(mauvais).length < 2 && mauvais[noms[0]]); for (let q = 0; q <= n; q++) { const t = q / n, e = lar * u * 0.5 * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12))); for (const w of [-1, -0.33, 0.33, 1]) pt(x + (X - x) * t + nx * e * w, y + (Y - y) * t + ny * e * w, r * (zone ? 1.1 : 0.8), mal ? O : zone ? R : B, (zone || mal ? 0.95 : 0.6) * Math.min(1, v * 1.3)); } }
  for (const [a, b] of [[27, 31], [28, 32], [27, 29], [28, 30], [15, 19], [16, 20]]) if (Math.min(vu(a), vu(b)) > 0.4) { const [x, y] = p(a), [X, Y] = p(b); for (let q = 0; q <= 4; q++) pt(x + (X - x) * q / 4, y + (Y - y) * q / 4, r * 0.8, B, 0.7); }
  for (const i of [0, 2, 5, 7, 8, 9, 10]) if (vu(i) > 0.4) pt(...p(i), r, B, 0.85);
  // articulations
  cx.lineWidth = r * 1.1; for (const [i, n] of Object.entries(NOMS)) for (const k of [0, 1]) { const q = +i + k; if (vu(q) < 0.35) continue; const [x, y] = p(q), mal = mauvais[n]; pt(x, y, r * (mal ? 4.2 : 2.6), mal ? O : pret ? '#54e08c' : B, 1); if (mal) { cx.strokeStyle = O; cx.globalAlpha = 0.9; cx.beginPath(); cx.arc(x, y, r * 8, 0, 7); cx.stroke(); } }
  cx.globalAlpha = 1; cx.shadowBlur = 0;
}
// --- voix
let fr; const voix = () => { if (fr) return fr; const l = speechSynthesis.getVoices().filter(v => /^fr/i.test(v.lang)); fr = l.find(v => /natural|google|thomas|amelie|audrey/i.test(v.name)) || l[0]; return fr; };
export function parler(x, prio = 1) { if (!('speechSynthesis' in window)) return; if (prio >= 3) speechSynthesis.cancel(); else if (speechSynthesis.pending) return; const s = new SpeechSynthesisUtterance(x); s.lang = 'fr-FR'; const v = voix(); if (v) s.voice = v; s.rate = /^\d+$/.test(x) ? 1.25 : 1.08; speechSynthesis.speak(s); }
export const taire = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };
