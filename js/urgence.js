// En cas d'urgence (version 5) : appeler le 15 ou la personne à prévenir, et une fiche courte pour les secours.
import { state } from './store.js';
import { esc, ic, head, ecouter } from './ui.js';
import { enBref } from './fiche.js';
import { illu } from './illus.js';

const tel = t => String(t || '').replace(/[^\d+]/g, '');
export const proches = () => state.urgence.filter(u => tel(u.tel));
export const boutonsAppel = () => proches().map(u => `<a class="btn btn-line appel" href="tel:${esc(tel(u.tel))}">${ic('phone')} Appeler ${esc(u.lien ? u.lien.toLowerCase() + ' (' + u.nom + ')' : u.nom)}</a>`).join('');

export function viewUrgence() {
  const lignes = enBref().filter(([k]) => !k.startsWith('Douleur'));
  return head('En cas d’urgence', '#') + `
  ${illu('appel', 'grande')}<p class="lead">Si vous vous sentez très mal, ne restez pas seule : asseyez-vous ou allongez-vous, et appelez.</p>
  <a class="btn btn-rouge btn-grand" href="tel:15">${ic('phone')} Appeler le 15 (SAMU)</a>
  ${boutonsAppel() || `<button class="btn btn-line" data-go="#item/urgence/nouveau">${ic('plus')} Ajouter la personne à prévenir</button>`}
  <h2>Pour les secours</h2>
  <p class="aide">Montrez cette fiche à la personne qui vous aide ou aux secours.</p>
  <section class="card enbref espace-s"><div class="enbref-h"><h3>À savoir</h3>${ecouter('#secours')}</div>
    <ul id="secours" class="bref">${lignes.map(([k, v, fort]) => `<li${fort ? ' class="fort"' : ''}>${k ? `<b>${esc(k)} :</b> ` : '<b>'}${esc(v)}${k ? '' : '</b>'}</li>`).join('')}
    ${state.urgence.map(u => `<li><b>Personne à prévenir :</b> ${esc(u.nom)}${u.lien ? ` (${esc(u.lien)})` : ''}${u.tel ? `, ${esc(u.tel)}` : ''}</li>`).join('')}</ul></section>
  <button class="btn btn-line espace-s" data-go="#fiche">${ic('fiche')} Voir toute ma fiche</button>`;
}
