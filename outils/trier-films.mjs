// node outils/trier-films.mjs id:vue,id:vue… : retire des vues qui comptent mal de data/coach.js
import { COACH } from '../data/coach.js'; import { writeFileSync } from 'node:fs';
for (const x of process.argv[2].split(',')) { const [i, a] = x.split(':'); if (Object.keys(COACH[i].vues).length > 1) delete COACH[i].vues[a]; else console.log('dernière vue gardée', x); }
writeFileSync(new URL('../data/coach.js', import.meta.url), '// Fabriqué par outils/regler.mjs puis trié (essai-moteur.mjs, trier-films.mjs) : seules les vues qui comptent juste sont gardées.\nexport const COACH = ' + JSON.stringify(COACH).replace(/},"(?=[a-z][a-z0-9-]*":{"vues)/g, '},\n"') + ';\n');
