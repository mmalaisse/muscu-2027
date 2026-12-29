// Les zones du corps. L'ordre compte : il est écrit dans data/corps.bin.
export const MUSCLES = [
  ['rien', ''], ['pec-haut', 'Haut des pecs'], ['pec', 'Pectoraux'], ['delt-av', 'Avant des épaules'], ['delt', 'Côté des épaules'], ['delt-ar', 'Arrière des épaules'],
  ['trap', 'Trapèzes'], ['dos', 'Milieu du dos'], ['dorsal', 'Grand dorsal'], ['lomb', 'Bas du dos'], ['biceps', 'Biceps'], ['triceps', 'Triceps'], ['avbras', 'Avant-bras'],
  ['abdos', 'Abdos'], ['obliques', 'Obliques'], ['fessier', 'Fessiers'], ['moyfess', 'Côté des fesses'], ['quadri', 'Quadriceps'], ['ischio', 'Ischios'], ['adduct', 'Intérieur des cuisses'], ['mollet', 'Mollets'], ['tibial', 'Devant du tibia'], ['cou', 'Cou'],
];
export const NOM = Object.fromEntries(MUSCLES), IDX = Object.fromEntries(MUSCLES.map(([k], i) => [k, i]));
