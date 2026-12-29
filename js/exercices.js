// Assemble la liste, les gestes et les textes.
import { GESTES } from './mouvements.js';
import { LISTE } from '../data/liste.js';
import { TEXTES } from '../data/textes.js';
export const EXOS = LISTE.map(l => ({ ...l, ...GESTES[l.id], ...TEXTES[l.id] }));
export const EXO = Object.fromEntries(EXOS.map(e => [e.id, e]));
