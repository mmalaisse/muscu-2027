import { $, e, toast, pl } from '../ui.js'; import { monter, demonter } from '../scene-page.js'; import { EXO, EXOS, evite, toutes, derniere, viser } from '../seances-lib.js'; import { NOM } from '../muscles.js'; import { mettre } from '../stock.js'; import { carte } from './trouver.js'; import { suivi } from '../coach/dispo.js';
const M = { barre: 'Barre', halteres: 'Haltères', machine: 'Machine', poulie: 'Poulie', corps: 'Sans matériel' };
export default async function (p, [id]) {
  const x = EXO[id]; if (!x) { p.innerHTML = '<h1>Exercice introuvable</h1><p><a class="b" href="#/">Voir tous les exercices</a></p>'; return; } const non = () => evite()[id], d = derniere(id), dans = toutes().filter(s => s.exos.some(y => y.id === id)).slice(0, 4);
  p.innerHTML = `<div class="fiche"><div id="s"></div><div><h1>${e(x.nom)}</h1>
  <p class="muscles" style="margin:14px 0 20px">${x.muscles.map(m => `<i>${e(NOM[m])}</i>`).join('')}${x.second.map(m => `<i class="s">${e(NOM[m])}</i>`).join('')}</p>
  <div class="dose"><div><b>${x.series} × ${e(x.reps.replace('-', ' à '))}</b><span>séries et répétitions</span></div><div><b>${x.repos >= 60 ? Math.floor(x.repos / 60) + ' min' + (x.repos % 60 ? ' ' + x.repos % 60 : '') : x.repos + ' s'}</b><span>de repos</span></div><div><b>${M[x.matos]}</b><span>${['', 'facile à apprendre', 'demande de la technique', 'technique et lourd'][x.niveau]}</span></div></div>
  <p class="ligne" style="margin:20px 0 26px">${suivi(id) ? `<a class="b plein" href="#/coach/${id}">Le faire devant la caméra</a>` : ''}<button class="b" id="non">${non() ? 'Me le proposer à nouveau' : 'Ne plus me le proposer'}</button></p>
  <section><h2>Comment faire</h2><p style="margin-bottom:14px">${e(x.place)}</p><ol class="pas">${x.fais.map(f => `<li><span>${e(f)}</span></li>`).join('')}</ol></section>
  <section><h2>À éviter</h2><ul class="evite">${x.evite.map(f => `<li>${e(f)}</li>`).join('')}</ul></section>
  <section><h2>Où tu dois le sentir</h2><p>${e(x.sent)}</p>${d ? `<p style="margin-top:10px">${e(viser({ id, r: x.reps, s: x.series }).txt)}</p>` : ''}</section>
  ${dans.length ? `<section><h2>Dans ces séances</h2><ul>${dans.map(s => `<li style="padding:4px 0"><a href="#/seance/${s.id}">${e(s.nom)}</a></li>`).join('')}</ul></section>` : ''}</div></div>
  <section style="margin-top:36px"><h2>À la place</h2><div class="exos">${x.autres.map(i => EXO[i]).filter(Boolean).map(carte).join('')}</div></section>`;
  $('#non', p).onclick = v => { const n = !non(); mettre('evite', id, { non: n }); v.target.textContent = n ? 'Me le proposer à nouveau' : 'Ne plus me le proposer'; toast(n ? 'Noté, je ne te le proposerai plus.' : 'Il revient dans tes propositions.'); };
  await monter($('#s', p), { ex: x, vues: true, jeu: true }); return demonter;
}
