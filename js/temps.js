// Le rythme d'un geste et la pose à un instant donné.
import { melange } from './rig.js';
export const doux = t => t * t * (3 - 2 * t);
// où en est le mouvement à l'instant t (secondes) : aller, pause, retour, pause
export function phase(ex, t) {
  const [a, pa, r, pr] = ex.tempo || [1.5, 0.25, 1.1, 0.35], d = a + pa + r + pr, x = ((t % d) + d) % d;
  return { u: x < a ? doux(x / a) : x < a + pa ? 1 : x < a + pa + r ? 1 - doux((x - a - pa) / r) : 0, d, retour: x > a + pa / 2 };
}
export function poseA(ex, u) { const k = ex.poses; if (k.length === 1) return k[0]; if (k.length === 2) return melange(k[0], k[1], u); const x = u * (k.length - 1), i = Math.min(k.length - 2, Math.floor(x)); return melange(k[i], k[i + 1], x - i); }
