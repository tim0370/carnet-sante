// Rendez-vous : préparer ses questions avant, noter ce que le médecin a dit après.
// Un rendez-vous = { id, date, heure, medecin, lieu, motif, questions: [{ t, ok }], ressenti, cr }.
import { state, save } from './store.js';
import { marquer, vient, esc, ic, uid, cap, fmtDate, today, isoDate, dans, heure, head, retour, remplacer, render, toast, confirmer, champ, ecouter, MOIS_COURT, ACTIONS, FORMS, INPUTS } from './ui.js';
import { bilan, phraseBilan } from './suivi.js';

// « Ce qui a changé » depuis le rendez-vous précédent (ou sur 30 jours s'il n'y en a pas).
function depuisAvant(r) {
  const avant = state.rdv.filter(x => x !== r && x.date < r.date).sort(cmp).pop();
  let debut = avant?.date;
  if (!debut) { const d = new Date(); d.setDate(d.getDate() - 29); debut = isoDate(d); }
  const fin = r.date < today() ? r.date : today();
  const b = bilan(debut, fin);
  if (!b) return '';
  const notes = b.notes.slice(-4).map(([d, n]) => `${fmtDate(d, { sansAnnee: true })} : ${n}`);
  return `<h2>Ce qui a changé ${avant ? 'depuis le ' + esc(fmtDate(avant.date)) : 'ces 30 derniers jours'}</h2>
  <div class="card"><div class="enbref-h"><h3>Mon carnet de douleur</h3>${ecouter('#change')}</div><div id="change"><p>${esc(phraseBilan(b))}</p>${notes.length ? `<p class="s">${notes.map(esc).join('<br>')}</p>` : ''}</div></div>`;
}

// Lien vers l'agenda Google du téléphone, pré-rempli (l'agenda propose ensuite un rappel).
function lienAgenda(r) {
  const d = r.date.replace(/-/g, '');
  let dates;
  if (r.heure) {
    const [h, m] = r.heure.split(':').map(Number);
    const fin = new Date(2000, 0, 1, h + 1, m);
    dates = `${d}T${r.heure.replace(':', '')}00/${d}T${String(fin.getHours()).padStart(2, '0')}${String(fin.getMinutes()).padStart(2, '0')}00`;
  } else {
    const n = new Date(r.date + 'T12:00:00');
    n.setDate(n.getDate() + 1);
    dates = `${d}/${isoDate(n).replace(/-/g, '')}`;
  }
  const p = new URLSearchParams({ action: 'TEMPLATE', text: 'Rendez-vous : ' + titreRdv(r), dates, ctz: 'Europe/Paris', details: r.motif || '', location: r.lieu || '' });
  return 'https://calendar.google.com/calendar/render?' + p;
}

export const cmp = (a, b) => (a.date + (a.heure || '')).localeCompare(b.date + (b.heure || ''));
export const prochainRdv = () => state.rdv.filter(r => r.date >= today()).sort(cmp)[0];
export const titreRdv = r => r.medecin || r.motif || 'Rendez-vous';
export const quand = r => cap(fmtDate(r.date, { jour: true })) + (r.heure ? ' à ' + heure(r.heure) : '');

function carte(r) {
  const [, m, d] = r.date.split('-').map(Number);
  const reste = r.questions.filter(q => !q.ok).length;
  const futur = r.date >= today();
  return `<button class="row" data-go="#rdv/${r.id}"><span class="rdv-date"><b>${d}</b><span>${MOIS_COURT[m - 1]}</span></span><span class="grow"><span class="t">${esc(titreRdv(r))}</span><span class="s">${esc(quand(r))}</span>${futur ? `<span class="s accent">${dans(r.date)}${reste ? ` · ${reste} question${reste > 1 ? 's' : ''} à poser` : ''}</span>` : ''}</span>${ic('chev', 'chev')}</button>`;
}

export function viewRdvs() {
  const t = today();
  const avenir = state.rdv.filter(r => r.date >= t).sort(cmp);
  const passes = state.rdv.filter(r => r.date < t).sort(cmp).reverse();
  return head('Mes rendez-vous', '#') + `<button class="btn btn-main" data-go="#rdvedit/nouveau">${ic('plus')} Nouveau rendez-vous</button>
  <h2>À venir</h2>${avenir.length ? `<div class="list">${avenir.map(carte).join('')}</div>` : '<p class="muted">Aucun rendez-vous prévu.</p>'}
  ${passes.length ? `<h2>Passés</h2><div class="list">${passes.map(carte).join('')}</div>` : ''}`;
}

export function viewRdv(id) {
  const r = state.rdv.find(x => x.id === id);
  if (!r) return head('Rendez-vous introuvable', '#rdvs') + '<p class="muted">Ce rendez-vous a été supprimé.</p>';
  const futur = r.date >= today();
  const questions = r.questions.map((q, i) => `<div class="row q${q.ok ? ' fait' : ''}${vient(r.id + '-' + i)}">
      <button class="qbtn" data-act="qCocher" data-id="${r.id}" data-i="${i}"><span class="box">${q.ok ? ic('check') : ''}</span><span class="t">${esc(q.t)}</span></button>
      <button class="qx" data-act="qSuppr" data-id="${r.id}" data-i="${i}" aria-label="Supprimer cette question">${ic('close')}</button>
    </div>`).join('');
  return head(titreRdv(r), '#rdvs', `<button class="btn-top" data-go="#rdvedit/${r.id}">${ic('edit')}<span>Modifier</span></button>`) + `
  <div class="card infos">
    <p class="grand">${esc(quand(r))}</p>
    ${futur ? `<p class="accent">${dans(r.date)}</p>` : ''}
    ${r.medecin && r.motif ? `<p>${esc(r.motif)}</p>` : ''}
    ${r.lieu ? `<p class="s">${esc(r.lieu)}</p>` : ''}
  </div>
  <button class="btn btn-main espace-s" data-go="#pourmedecin/${r.id}">${ic('fiche')} Résumé à montrer au médecin</button>
  ${futur ? `<a class="btn btn-line" href="${esc(lienAgenda(r))}" target="_blank" rel="noopener">${ic('cal')} Ajouter à mon agenda</a>` : ''}
  ${depuisAvant(r)}
  <h2>Mes questions pour le médecin</h2>
  <p class="aide">Notez-les dès qu’elles vous viennent. Pendant le rendez-vous, touchez une question pour la cocher.</p>
  <div class="list">${questions}
    <form class="row qajout" data-form="qAjout" data-id="${r.id}"><input name="q" placeholder="Écrire une question…" autocomplete="off" autocapitalize="sentences" required><button class="btn btn-soft" type="submit" aria-label="Ajouter la question">${ic('plus')}</button></form>
  </div>
  <h2>Comment je me sens</h2>
  <textarea data-in="rdvTexte" data-id="${r.id}" data-k="ressenti" placeholder="Symptômes, douleurs, ce qui a changé depuis la dernière fois…">${esc(r.ressenti)}</textarea><p class="aide dicter">${ic('micro')} Pas envie d’écrire ? Touchez le micro du clavier et parlez.</p>
  <h2>Ce que le médecin m’a dit</h2>
  <textarea data-in="rdvTexte" data-id="${r.id}" data-k="cr" placeholder="À noter après : résultats, changement de traitement, prochain rendez-vous…">${esc(r.cr)}</textarea>
  <button class="btn btn-main espace" data-go="#fiche">${ic('fiche')} Montrer ma fiche au médecin</button>
  <button class="btn btn-danger" data-act="supprRdv" data-id="${r.id}">${ic('trash')} Supprimer ce rendez-vous</button>`;
}

export function viewRdvEdit(id) {
  const r = id === 'nouveau' ? {} : state.rdv.find(x => x.id === id);
  if (!r) return head('Rendez-vous introuvable', '#rdvs');
  return head(id === 'nouveau' ? 'Nouveau rendez-vous' : 'Modifier le rendez-vous', id === 'nouveau' ? '#rdvs' : '#rdv/' + id) + `
  <form data-form="rdv" data-id="${esc(id)}" class="form">
    ${champ({ k: 'date', l: 'Date', type: 'date', req: 1 }, r.date || '')}
    ${champ({ k: 'heure', l: 'Heure', type: 'time' }, r.heure || '')}
    ${champ({ k: 'medecin', l: 'Avec qui', ph: 'ex. Dr Martin, cardiologue', liste: 'medecins' }, r.medecin || '')}
    ${champ({ k: 'lieu', l: 'Où', ph: 'ex. Cabinet, 12 rue …' }, r.lieu || '')}
    ${champ({ k: 'motif', l: 'Pourquoi', ph: 'ex. contrôle tous les 6 mois' }, r.motif || '')}
    <button class="btn btn-main" type="submit">${ic('check')} Enregistrer</button>
  </form>`;
}

FORMS.rdv = (f, fd) => {
  const id = f.dataset.id;
  const o = {};
  for (const k of ['date', 'heure', 'medecin', 'lieu', 'motif']) o[k] = (fd.get(k) || '').trim();
  if (id === 'nouveau') {
    const r = { id: uid(), ...o, questions: [], ressenti: '', cr: '' };
    state.rdv.push(r);
    save();
    toast('Rendez-vous ajouté');
    remplacer('#rdv/' + r.id);
  } else {
    Object.assign(state.rdv.find(x => x.id === id) || {}, o);
    save();
    toast('Enregistré');
    retour('#rdv/' + id);
  }
};

const trouver = el => state.rdv.find(x => x.id === el.dataset.id);

FORMS.qAjout = (f, fd) => {
  const r = trouver(f);
  const t = (fd.get('q') || '').trim();
  if (!r || !t) return;
  r.questions.push({ t, ok: false });
  save();
  render(true);
  document.querySelector('.qajout input')?.focus();
};

ACTIONS.qCocher = el => {
  const q = trouver(el)?.questions[+el.dataset.i];
  if (!q) return;
  q.ok = !q.ok;
  if (q.ok) marquer(el.dataset.id + '-' + el.dataset.i);
  save();
  render(true);
};

ACTIONS.qSuppr = async el => {
  const r = trouver(el);
  const q = r?.questions[+el.dataset.i];
  if (!q || !await confirmer({ titre: 'Supprimer cette question ?', texte: q.t, oui: 'Supprimer', danger: true })) return;
  r.questions.splice(+el.dataset.i, 1);
  save();
  render(true);
};

let minuterie;
INPUTS.rdvTexte = el => {
  const r = trouver(el);
  if (!r) return;
  r[el.dataset.k] = el.value;
  clearTimeout(minuterie);
  minuterie = setTimeout(save, 400);
};

ACTIONS.supprRdv = async el => {
  const r = trouver(el);
  if (!r || !await confirmer({ titre: 'Supprimer ce rendez-vous ?', texte: `${titreRdv(r)}, ${quand(r)}`, oui: 'Supprimer', danger: true })) return;
  state.rdv = state.rdv.filter(x => x !== r);
  save();
  toast('Rendez-vous supprimé');
  retour('#rdvs');
};
