// Ce que le coach surveille selon le geste, et ce qu'il dit.
export const MESURES = {
  pousser: ['coude', 'epaule', 'bras'], ecarter: ['ecartMains', 'bras', 'epaule'], 'tirer-bas': ['epaule', 'bras', 'coude'], 'tirer-vers': ['coude', 'epaule', 'bras'], charniere: ['hanche', 'buste', 'enroule'], hausser: ['haussement'], 'pousser-haut': ['epaule', 'coude', 'bras'], lever: ['epaule', 'bras'],
  'ecarter-arriere': ['ecartMains', 'bras', 'epaule'], 'plier-bras': ['coude'], 'tendre-bras': ['coude', 'bras'], squat: ['genou', 'hanche', 'cuisse'], fente: ['genou', 'hanche', 'cuisse'], 'tendre-jambe': ['genou'], 'plier-jambe': ['genou'], pont: ['hanche', 'buste'], hanche: ['ecartGenoux', 'hanche', 'cuisse'], mollet: ['talon', 'cheville'], enrouler: ['enroule', 'hanche', 'buste'], tourner: ['tourne'], gainage: [], porter: [],
};
export const UN_COTE = new Set(['row-haltere', 'row-un-bras-poulie', 'lat-poulie', 'curl-concentre', 'kickback', 'fessier-poulie', 'abduction-poulie']);
export const ALTERNE = new Set(['curl-halteres']);
export const TENIR = new Set(['planche', 'planche-cote', 'fermier']);
export const SANS_CAMERA = new Set(['poignets', 'kickback', 'mollets-presse', 'tri-nuque-haltere', 'lombaires', 'roue']); // trop petit, trop caché ou trop allongé pour être suivi honnêtement
// exercices où l'aller (départ vers arrivée) est la descente du poids
const DESCEND = new Set(['dc-barre', 'dc-halteres', 'di-barre', 'di-halteres', 'di-smith', 'dc-serre', 'pompes', 'dips-pecs', 'dips-triceps', 'dips-banc', 'pull-over', 'barre-front', 'squat', 'squat-avant', 'hack-squat', 'presse', 'gobelet', 'squat-smith', 'fentes', 'bulgare', 'sdt-roumain', 'sdt-roumain-halteres', 'good-morning', 'roue']);
export const allerDescend = id => DESCEND.has(id);
// amplitude trop courte à l'arrivée / au retour
const COURT = {
  pousser: ['Tends plus les bras', 'Reviens plus loin en arrière'], ecarter: ['Rapproche plus les mains', 'Ouvre plus les bras'], 'tirer-bas': ['Tire plus bas', 'Laisse remonter plus haut'], 'tirer-vers': ['Tire plus loin, coudes en arrière', 'Tends plus les bras'], charniere: ['Redresse-toi jusqu’en haut', 'Descends plus bas'], hausser: ['Monte plus les épaules', 'Redescends jusqu’en bas'], 'pousser-haut': ['Tends les bras en haut', 'Descends jusqu’aux épaules'], lever: ['Monte jusqu’à l’épaule', 'Redescends jusqu’en bas'],
  'ecarter-arriere': ['Ouvre plus les bras', 'Reviens jusqu’au bout'], 'plier-bras': ['Monte plus haut', 'Tends le bras en bas'], 'tendre-bras': ['Tends le bras jusqu’au bout', 'Plie plus le coude'], squat: ['Descends plus bas', 'Remonte jusqu’en haut'], fente: ['Descends plus bas', 'Remonte jusqu’en haut'], 'tendre-jambe': ['Tends plus la jambe', 'Reviens plus bas'], 'plier-jambe': ['Plie plus le genou', 'Tends plus la jambe'], pont: ['Monte plus les hanches', 'Descends plus bas'], hanche: ['Va plus loin', 'Reviens jusqu’au bout'], mollet: ['Monte plus sur la pointe', 'Descends plus le talon'], enrouler: ['Enroule plus le ventre', 'Reviens jusqu’en bas'], tourner: ['Tourne plus le buste', 'Reviens plus loin'],
};
const COURT_ID = {};
for (const i of ['dc-barre', 'dc-halteres', 'di-barre', 'di-halteres', 'di-smith', 'dc-serre', 'pompes', 'dips-pecs', 'dips-triceps', 'dips-banc']) COURT_ID[i] = ['Descends plus bas', 'Tends les bras en haut'];
for (const i of ['sdt-roumain', 'sdt-roumain-halteres', 'good-morning']) COURT_ID[i] = ['Descends plus, pousse les fesses', 'Remonte jusqu’en haut'];
Object.assign(COURT_ID, { 'barre-front': ['Descends plus près du front', 'Tends les bras en haut'], 'step-up': ['Monte jusqu’en haut', 'Redescends jusqu’au sol'], 'releve-jambes': ['Monte plus les jambes', 'Redescends jusqu’en bas'], 'releve-genoux': ['Monte plus les genoux', 'Redescends jusqu’en bas'], roue: ['Va plus loin devant', 'Reviens sur tes genoux'], 'pull-over': ['Descends plus derrière la tête', 'Remonte au-dessus de la poitrine'], adduction: ['Serre jusqu’au bout', 'Ouvre plus'], abduction: ['Ouvre plus', 'Reviens jusqu’au bout'] });
export const court = (id, g) => COURT_ID[id] || COURT[g] || ['Va plus loin', 'Reviens jusqu’au bout'];

// Défauts de posture : on compare l'écart depuis la position de départ à l'écart normal du geste.
// m = mesure, plus / moins = tolérance en degrés dans chaque sens, vue = où c'est fiable
const buste = (plus, moins, a, b) => [{ id: 'buste+', m: 'buste', sens: 1, tol: plus, dit: a, os: ['epaule', 'hanche'] }, ...(b ? [{ id: 'buste-', m: 'buste', sens: -1, tol: moins, dit: b, os: ['epaule', 'hanche'] }] : [])];
const coudeFixe = tol => ({ id: 'coude', m: 'epaule', sens: 0, tol, dit: 'Garde le coude immobile', os: ['epaule', 'coude'] });
const brasFixe = (tol, dit) => ({ id: 'bras', m: 'coude', sens: -1, tol, dit, os: ['epaule', 'coude', 'poignet'] });
const DEFAUTS = {
  'plier-bras': [coudeFixe(26), ...buste(13, 0, 'Tu balances le dos, garde le buste fixe')], 'tendre-bras': [coudeFixe(26), ...buste(14, 0, 'Garde le buste fixe')],
  lever: [...buste(13, 0, 'Tu prends de l’élan avec le dos'), brasFixe(38, 'Garde les bras presque tendus')], hausser: [brasFixe(30, 'Garde les bras tendus')], 'pousser-haut': [...buste(10, 0, 'Tu cambres, serre les abdos')],
  squat: [...buste(20, 0, 'Buste trop penché, sors la poitrine')], fente: [...buste(18, 0, 'Redresse le buste')], 'tirer-vers': [...buste(17, 17, 'Garde le buste fixe', 'Ton buste remonte, garde-le penché')], 'tirer-bas': [...buste(17, 0, 'Tu te balances, garde le buste fixe')],
  ecarter: [brasFixe(42, 'Garde le même angle aux coudes')], 'ecarter-arriere': [brasFixe(42, 'Garde les bras presque tendus')], charniere: [brasFixe(34, 'Garde les bras tendus')],
};
const PAR_ID = {
  pompes: [{ id: 'ligne-', m: 'ligne', sens: -1, tol: 13, abs: -10, dit: 'Tes hanches tombent, serre les fesses', os: ['hanche'], profil: 1 }, { id: 'ligne+', m: 'ligne', sens: 1, tol: 17, dit: 'Tes fesses montent, aligne le corps', os: ['hanche'], profil: 1 }],
  'sdt-roumain': [brasFixe(34, 'Garde les bras tendus'), { id: 'genou', m: 'genou', sens: -1, tol: 28, dit: 'Plie moins les genoux, recule les fesses', os: ['hanche', 'genou', 'cheville'] }],
  'hip-thrust': [], swing: [brasFixe(40, 'Garde les bras tendus')], lombaires: [], arnold: [...buste(10, 0, 'Tu cambres, serre les abdos')], 'row-menton': [...buste(13, 0, 'Tu prends de l’élan avec le dos')], 'lat-machine': [...buste(13, 0, 'Garde le dos contre le dossier')], 'hack-squat': [], presse: [], 'crunch-poulie': [], 'face-pull': [...buste(14, 0, 'Garde le buste fixe')], 'curl-araignee': [coudeFixe(28)],
};
PAR_ID['sdt-roumain-halteres'] = PAR_ID['sdt-roumain']; PAR_ID['good-morning'] = [PAR_ID['sdt-roumain'][1]];
export const defauts = (id, g) => PAR_ID[id] || DEFAUTS[g] || [];
export const GENOUX = new Set(['squat', 'squat-avant', 'gobelet', 'squat-smith']); // genoux qui rentrent : seulement de face
export const NOM_POINT = { epaule: 'tes épaules', coude: 'tes coudes', poignet: 'tes mains', hanche: 'tes hanches', genou: 'tes genoux', cheville: 'tes chevilles', pointe: 'tes pieds', talon: 'tes talons', oreille: 'ta tête' };
