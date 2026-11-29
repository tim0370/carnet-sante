// Mes démarches (version 5) : les aides et droits à vérifier, avec qui contacter, et où elle en est.
// Rien n'est promis : ce sont des choses à DEMANDER (médecin traitant, assistante sociale). state.demarches = { id: 'non' | 'cours' | 'fait' }.
import { state, save } from './store.js';
import { esc, ic, head, render, ACTIONS } from './ui.js';
import { illu } from './illus.js';

const D = [
  ['ald', 'Prise en charge à 100 % (ALD)',
    'Pour une maladie longue ou grave, comme une tumeur, l’Assurance maladie peut rembourser à 100 % les soins liés à cette maladie (au tarif de la Sécurité sociale). C’est l’« affection de longue durée ».',
    'Votre médecin traitant fait la demande. Demandez-lui : « Est-ce que mes maladies sont reconnues en ALD ? »'],
  ['at', 'Un accident du travail',
    'Un accident reconnu comme accident du travail donne droit à des soins pris en charge à 100 % pour ce qui en découle, et à des indemnités. Si des séquelles restent, une rente ou une indemnité peut être versée.',
    'Vérifiez avec votre médecin traitant et la CPAM (3646) que l’accident a bien été déclaré et reconnu, et que vos soins actuels y sont rattachés.'],
  ['mdph', 'Aides du handicap (MDPH)',
    'Quand marcher ou faire les tâches de tous les jours est difficile, la MDPH peut accorder une carte de stationnement (carte mobilité inclusion) ou une aide pour la maison.',
    'Le dossier se demande à la mairie ou à la MDPH de votre département, avec un certificat médical rempli par votre médecin.'],
  ['transport', 'Transport pour les soins',
    'Dans certains cas (ALD, accident du travail, état qui ne permet pas de conduire), le trajet en taxi conventionné ou en VSL vers les examens peut être remboursé.',
    'Il faut une prescription du médecin AVANT le trajet. Demandez-lui à chaque nouveau rendez-vous loin de chez vous.'],
  ['css', 'Mutuelle gratuite ou presque',
    'La Complémentaire santé solidaire remplace une mutuelle, gratuitement ou pour moins d’un euro par jour, selon les revenus du foyer.',
    'Simulation et demande sur ameli.fr, ou avec l’aide de la CPAM (3646).'],
  ['social', 'Être aidée pour tout ça',
    'Une assistante sociale peut vous aider gratuitement à faire ces démarches et à remplir les papiers.',
    'Service social de l’Assurance maladie (3646, demandez le service social) ou CCAS de votre mairie.'],
];
const ETATS = [['non', 'Pas encore'], ['cours', 'En cours'], ['fait', 'C’est fait']];
const etat = id => (state.demarches || {})[id] || '';
export const demarchesAFaire = () => D.filter(([id]) => etat(id) !== 'fait').length;

export function viewDemarches() {
  return head('Mes démarches', '#') + `${illu('demarches', 'grande')}<p class="lead">Des aides auxquelles vous avez peut-être droit. Rien n’est automatique : il faut les demander. Notez où vous en êtes.</p>
  ${D.map(([id, t, quoi, qui]) => `<section class="card demarche${etat(id) === 'fait' ? ' fait' : ''}">
    <h2>${esc(t)}</h2><p>${esc(quoi)}</p>
    <p class="qui">${ic('info')}<span>${esc(qui)}</span></p>
    <div class="seg petit">${ETATS.map(([v, l]) => `<button class="${etat(id) === v ? 'on' : ''}" data-act="demarche" data-id="${id}" data-v="${v}">${l}</button>`).join('')}</div>
  </section>`).join('')}
  <p class="aide espace-s">Ces informations sont générales : votre médecin ou une assistante sociale vous dira ce qui vous concerne.</p>`;
}
ACTIONS.demarche = el => {
  state.demarches = Object.assign({}, state.demarches, { [el.dataset.id]: el.dataset.v });
  save();
  render(true);
};
