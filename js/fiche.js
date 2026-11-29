// La fiche médicale : ce qu'elle montre à un nouveau médecin, et l'écran pour la remplir.
import { state, save } from './store.js';
import { esc, ic, uid, nl, cap, fmtDate, age, today, isoDate, head, retour, toast, confirmer, champ, telLien, ecouter, arreterLecture, ACTIONS, FORMS } from './ui.js';
import { expliquer } from './mots.js';
import { bilan, phraseBilan } from './suivi.js';

const GROUPES = [['', 'Je ne sais pas'], ...['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(g => [g, g])];

const IDENTITE = [
  { k: 'prenom', l: 'Prénom', req: 1 },
  { k: 'nom', l: 'Nom' },
  { k: 'naissance', l: 'Date de naissance', type: 'date' },
  { k: 'groupe', l: 'Groupe sanguin', type: 'select', options: GROUPES },
  { k: 'traitant', l: 'Médecin traitant', ph: 'ex. Dr Martin', liste: 'medecins' },
  { k: 'infos', l: 'Autres choses importantes à savoir', type: 'textarea', ph: 'ex. pacemaker, régime particulier, difficultés à entendre…' },
];

// Chaque partie de la fiche : son titre, ses champs, et ce qu'on affiche dans la liste (resume).
export const SECTIONS = {
  maladies: {
    titre: 'Maladies', un: 'une maladie',
    champs: [
      { k: 'nom', l: 'Nom de la maladie', req: 1 },
      { k: 'depuis', l: 'Depuis quand', ph: 'ex. 2015' },
      { k: 'suivi', l: 'Suivie par', ph: 'ex. Dr Martin, cardiologue', liste: 'medecins' },
      { k: 'notes', l: 'À savoir', type: 'textarea', ph: 'Ce qu’un médecin doit savoir sur cette maladie' },
    ],
    resume: x => [x.nom, [x.depuis && 'depuis ' + x.depuis, x.suivi].filter(Boolean).join(' · ')],
  },
  traitements: {
    titre: 'Médicaments', un: 'un médicament',
    champs: [
      { k: 'nom', l: 'Nom du médicament', req: 1, ph: 'ex. Levothyrox' },
      { k: 'dose', l: 'Dose', ph: 'ex. 75 µg' },
      { k: 'quand', l: 'Quand le prendre', ph: 'ex. 1 le matin à jeun' },
      { k: 'pour', l: 'Pour quelle maladie', liste: 'maladies' },
    ],
    resume: x => [[x.nom, x.dose].filter(Boolean).join(' '), [x.quand, x.pour && 'pour ' + x.pour].filter(Boolean).join(' · ')],
  },
  allergies: {
    titre: 'Allergies', un: 'une allergie',
    champs: [
      { k: 'quoi', l: 'Allergique à', req: 1, ph: 'ex. pénicilline' },
      { k: 'reaction', l: 'Ce que ça provoque', ph: 'ex. plaques rouges, gonflement' },
    ],
    resume: x => [x.quoi, x.reaction],
  },
  operations: {
    titre: 'Opérations et hospitalisations', un: 'une opération',
    champs: [
      { k: 'quoi', l: 'Quoi', req: 1, ph: 'ex. opération de la vésicule' },
      { k: 'quand', l: 'Quand', ph: 'ex. 2019' },
      { k: 'ou', l: 'Où', ph: 'ex. hôpital de …' },
    ],
    resume: x => [x.quoi, [x.quand, x.ou].filter(Boolean).join(' · ')],
  },
  medecins: {
    titre: 'Mes médecins', un: 'un médecin',
    champs: [
      { k: 'nom', l: 'Nom', req: 1, ph: 'ex. Dr Martin' },
      { k: 'specialite', l: 'Spécialité', ph: 'ex. cardiologue' },
      { k: 'tel', l: 'Téléphone', type: 'tel' },
      { k: 'adresse', l: 'Adresse', type: 'textarea' },
    ],
    resume: x => [x.nom, [x.specialite, x.tel].filter(Boolean).join(' · ')],
  },
  urgence: {
    titre: 'Personne à prévenir', un: 'une personne',
    champs: [
      { k: 'nom', l: 'Nom', req: 1 },
      { k: 'lien', l: 'Qui est-ce', ph: 'ex. mon fils' },
      { k: 'tel', l: 'Téléphone', type: 'tel' },
    ],
    resume: x => [x.nom, [x.lien, x.tel].filter(Boolean).join(' · ')],
  },
};
const ORDRE = ['maladies', 'traitements', 'allergies', 'operations', 'medecins', 'urgence'];

export const ficheVide = () => !state.identite.prenom && ORDRE.every(k => !state[k].length);

// ---------- La fiche à montrer au médecin ----------
export function viewFiche() {
  const i = state.identite;
  const modifier = `<button class="btn-top" data-go="#modifier">${ic('edit')}<span>Modifier</span></button>`;
  if (ficheVide()) {
    return head('Ma fiche', '#') + `<div class="empty">${ic('fiche')}<p>Votre fiche est encore vide.<br>Remplissez-la une fois : vous n’aurez plus qu’à la montrer à chaque médecin.</p><button class="btn btn-main" data-go="#modifier">Remplir ma fiche</button></div>`;
  }
  const nom = [i.prenom, i.nom].filter(Boolean).join(' ');
  const a = age(i.naissance);
  const nbDocs = id => state.documents.filter(d => d.maladie === id).length;
  const bloc = (titre, contenu) => contenu ? `<section class="fsec"><h3>${titre}</h3>${contenu}</section>` : '';

  const allergies = state.allergies.length
    ? `<div class="alerte"><h3>${ic('alert')} Allergies</h3>${state.allergies.map(x => `<p><b>${esc(x.quoi)}</b>${x.reaction ? ` : ${esc(x.reaction)}` : ''}</p>`).join('')}</div>`
    : `<section class="fsec"><h3>Allergies</h3><p class="muted">Aucune allergie renseignée</p></section>`;

  const maladies = state.maladies.map(m => {
    const n = nbDocs(m.id);
    const sous = cap([m.depuis && 'Depuis ' + m.depuis, m.suivi && 'suivie par ' + m.suivi].filter(Boolean).join(', '));
    return `<div class="fitem"><b>${esc(m.nom)}</b>${sous ? `<span class="s">${esc(sous)}</span>` : ''}${m.notes ? `<span class="note">${expliquer(m.notes)}</span>` : ''}${n ? `<button class="nbdoc noprint" data-go="#docs/${m.id}">${ic('doc')}Voir ${n > 1 ? `les ${n} documents` : 'le document'}${ic('chev')}</button>` : ''}</div>`;
  }).join('');

  const meds = state.traitements.map(t => `<div class="fitem"><b>${esc(t.nom)}${t.dose ? ` <span class="dose">${esc(t.dose)}</span>` : ''}</b>${t.quand || t.pour ? `<span class="s">${esc([t.quand, t.pour && 'pour ' + t.pour].filter(Boolean).join(' · '))}</span>` : ''}</div>`).join('');
  const ops = state.operations.map(o => `<div class="fitem"><b>${esc(o.quoi)}</b>${o.quand || o.ou ? `<span class="s">${esc([o.quand, o.ou].filter(Boolean).join(' · '))}</span>` : ''}</div>`).join('');
  const docs = state.medecins.map(m => `<div class="fitem"><b>${esc(m.nom)}</b>${m.specialite ? `<span class="s">${esc(m.specialite)}</span>` : ''}${m.adresse ? `<span class="s">${nl(m.adresse)}</span>` : ''}${telLien(m.tel)}</div>`).join('');
  const urg = state.urgence.map(u => `<div class="fitem"><b>${esc(u.nom)}</b>${u.lien ? `<span class="s">${esc(u.lien)}</span>` : ''}${telLien(u.tel)}</div>`).join('');

  return head('Ma fiche', '#', modifier) + `
  <button class="btn btn-main noprint" data-act="grand">${ic('grand')} Montrer en grand au médecin</button>
  <button class="btn btn-line noprint" data-go="#histoire">${ic('parcours')} Mon histoire en 1 minute</button>
  <section class="card enbref"><div class="enbref-h"><h3>En bref</h3>${ecouter('#enbref')}</div><ul id="enbref" class="bref">${enBref().map(([k, v, fort]) => `<li${fort ? ' class="fort"' : ''}>${k ? `<b>${esc(k)} :</b> ` : '<b>'}${esc(v)}${k ? '' : '</b>'}</li>`).join('')}</ul></section>
  <article class="fiche">
    <div class="fiche-id">
      <h2>${esc(nom || 'Mon nom')}</h2>
      ${i.naissance ? `<p>Née le ${esc(fmtDate(i.naissance))}${a !== null ? ` · <b>${a} ans</b>` : ''}</p>` : ''}
      <div class="pills">${i.groupe ? `<span class="pill">Groupe sanguin <b>${esc(i.groupe)}</b></span>` : ''}${i.traitant ? `<span class="pill">Médecin traitant : <b>${esc(i.traitant)}</b></span>` : ''}</div>
    </div>
    ${allergies}
    ${bloc('Maladies', maladies)}
    ${bloc('Médicaments en cours', meds || '<p class="muted">Aucun médicament en ce moment</p>')}
    ${bloc('Opérations et hospitalisations', ops)}
    ${bloc('À savoir', i.infos ? `<p>${nl(i.infos)}</p>` : '')}
    ${bloc('Mes médecins', docs)}
    ${bloc('Personne à prévenir', urg)}
    ${state.majFiche ? `<p class="maj">Fiche mise à jour le ${esc(fmtDate(state.majFiche))}</p>` : ''}
  </article>
  <button class="btn btn-line noprint" data-act="imprimer">${ic('print')} Imprimer ou enregistrer en PDF</button>`;
}

ACTIONS.imprimer = () => window.print();

// L'essentiel en quelques phrases, pour un médecin pressé (et pour l'écouter).
export function enBref() {
  const i = state.identite;
  const a = age(i.naissance);
  const l = [];
  l.push(['', [i.prenom, i.nom].filter(Boolean).join(' ') + (a !== null ? `, ${a} ans` : '')]);
  l.push(['Allergie', state.allergies.length ? state.allergies.map(x => x.quoi).join(', ') : 'aucune connue', state.allergies.length > 0]);
  if (state.maladies.length) l.push(['Maladies', state.maladies.map(m => m.nom).join(', ')]);
  l.push(['Médicaments', state.traitements.length ? state.traitements.map(t => [t.nom, t.dose].filter(Boolean).join(' ')).join(', ') : 'aucun en ce moment']);
  const op = state.operations.find(o => o.quand) || state.operations[0];
  if (op) l.push(['Opération', op.quoi + (op.quand ? ', ' + op.quand : '')]);
  const d = new Date(); d.setDate(d.getDate() - 29);
  const b = bilan(isoDate(d));
  if (b) l.push(['Douleur sur 30 jours', phraseBilan(b).replace('Douleur moyenne : ', '')]);
  return l;
}

// Mode « montrer au médecin » : texte plus grand, écran qui ne s'éteint pas.
let verrou = null;
ACTIONS.grand = async () => {
  document.body.classList.add('grand');
  window.scrollTo(0, 0);
  if (!document.querySelector('.grand-x')) {
    const b = document.createElement('button');
    b.className = 'grand-x';
    b.dataset.act = 'petit';
    b.innerHTML = `${ic('close')}<span>Quitter le mode grand</span>`;
    document.body.appendChild(b);
  }
  try { verrou = await navigator.wakeLock?.request('screen'); } catch { verrou = null; }
};
export function quitterGrand() {
  document.body.classList.remove('grand');
  document.querySelector('.grand-x')?.remove();
  verrou?.release?.().catch(() => {});
  verrou = null;
  arreterLecture();
}
ACTIONS.petit = quitterGrand;
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && document.body.classList.contains('grand')) {
    try { verrou = await navigator.wakeLock?.request('screen'); } catch { /* pas grave */ }
  }
});

// ---------- Remplir la fiche ----------
export function viewModifier() {
  const i = state.identite;
  const moi = [[i.prenom, i.nom].filter(Boolean).join(' ') || 'Mon nom, ma date de naissance…', [i.naissance && fmtDate(i.naissance), i.groupe && 'groupe ' + i.groupe].filter(Boolean).join(' · ')];
  const ligne = (href, [t, s]) => `<button class="row" data-go="${href}"><span class="grow"><span class="t">${esc(t)}</span>${s ? `<span class="s">${esc(s)}</span>` : ''}</span>${ic('chev', 'chev')}</button>`;
  return head('Modifier ma fiche', '#fiche') + `<p class="lead">Touchez une ligne pour la modifier, ou « Ajouter » pour en créer une.</p>
  <h2>Moi</h2><div class="list">${ligne('#item/identite', moi)}</div>
  ${ORDRE.map(k => {
    const S = SECTIONS[k];
    return `<h2>${S.titre}</h2><div class="list">${state[k].map(x => ligne(`#item/${k}/${x.id}`, S.resume(x))).join('')}<button class="row ajout" data-go="#item/${k}/nouveau">${ic('plus')}<span>Ajouter ${S.un}</span></button></div>`;
  }).join('')}`;
}

export function viewItem(sec, id) {
  const ok = `<button class="btn btn-main" type="submit">${ic('check')} Enregistrer</button>`;
  if (sec === 'identite') {
    return head('Moi', '#modifier') + `<form data-form="identite" class="form">${IDENTITE.map(f => champ(f, state.identite[f.k] || '')).join('')}${ok}</form>`;
  }
  const S = SECTIONS[sec];
  const x = id === 'nouveau' ? {} : S && state[sec].find(y => y.id === id);
  if (!S || !x) return head('Introuvable', '#modifier') + '<p class="muted">Cette ligne a été supprimée.</p>';
  const titre = id === 'nouveau' ? 'Ajouter ' + S.un : S.resume(x)[0];
  return head(titre, '#modifier') + `<form data-form="item" data-sec="${sec}" data-id="${esc(id)}" class="form">
    ${S.champs.map(f => champ(f, x[f.k] || '')).join('')}${ok}
    ${id !== 'nouveau' ? `<button class="btn btn-danger" type="button" data-act="supprItem" data-sec="${sec}" data-id="${esc(id)}">${ic('trash')} Supprimer</button>` : ''}
  </form>`;
}

FORMS.identite = (f, fd) => {
  for (const c of IDENTITE) state.identite[c.k] = (fd.get(c.k) || '').trim();
  state.majFiche = today();
  save();
  toast('Enregistré');
  retour('#modifier');
};

FORMS.item = (f, fd) => {
  const { sec, id } = f.dataset;
  const S = SECTIONS[sec];
  const o = {};
  for (const c of S.champs) o[c.k] = (fd.get(c.k) || '').trim();
  if (id === 'nouveau') state[sec].push({ id: uid(), ...o });
  else Object.assign(state[sec].find(y => y.id === id) || {}, o);
  state.majFiche = today();
  save();
  toast(id === 'nouveau' ? 'Ajouté à votre fiche' : 'Enregistré');
  retour('#modifier');
};

ACTIONS.supprItem = async el => {
  const { sec, id } = el.dataset;
  const x = state[sec].find(y => y.id === id);
  if (!x) return;
  if (!await confirmer({ titre: `Supprimer « ${SECTIONS[sec].resume(x)[0]} » ?`, texte: 'Cette ligne sera retirée de votre fiche.', oui: 'Supprimer', danger: true })) return;
  state[sec] = state[sec].filter(y => y.id !== id);
  state.majFiche = today();
  save();
  toast('Supprimé');
  retour('#modifier');
};
