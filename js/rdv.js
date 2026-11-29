// Rendez-vous : préparer ses questions avant, noter ce que le médecin a dit après.
// Un rendez-vous = { id, date, heure, medecin, lieu, motif, questions: [{ t, ok }], ressenti, cr }.
import { state, save } from './store.js';
import { marquer, vient, simple, esc, ic, uid, cap, fmtDate, today, isoDate, dans, heure, head, retour, remplacer, render, toast, confirmer, champ, ecouter, MOIS_COURT, ACTIONS, FORMS, INPUTS } from './ui.js';
import { bilan, phraseBilan } from './suivi.js';
import { illu } from './illus.js';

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
  <h2>À venir</h2>${avenir.length ? `<div class="list">${avenir.map(carte).join('')}</div>` : `<div class="empty">${illu('rdv', 'vide')}<p>Aucun rendez-vous prévu.<br>Ajoutez-le dès qu’il est pris : le carnet vous le rappellera.</p></div>`}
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
  ${actionsPratiques(r)}
  ${futur ? emporter(r) : ''}
  ${depuisAvant(r)}
  <h2>Mes questions pour le médecin</h2>
  <p class="aide">Notez-les dès qu’elles vous viennent. Pendant le rendez-vous, touchez une question pour la cocher.</p>
  <div class="list">${questions}
    <form class="row qajout" data-form="qAjout" data-id="${r.id}"><input name="q" placeholder="Écrire une question…" autocomplete="off" autocapitalize="sentences" required><button class="btn btn-soft" type="submit" aria-label="Ajouter la question">${ic('plus')}</button></form>
  </div>
  ${questionsPretes(r)}
  <h2>Comment je me sens</h2>
  <textarea data-in="rdvTexte" data-id="${r.id}" data-k="ressenti" placeholder="Symptômes, douleurs, ce qui a changé depuis la dernière fois…">${esc(r.ressenti)}</textarea><p class="aide dicter">${ic('micro')} Pas envie d’écrire ? Touchez le micro du clavier et parlez.</p>
  <h2>Ce que le médecin m’a dit</h2>
  <textarea data-in="rdvTexte" data-id="${r.id}" data-k="cr" placeholder="À noter après : résultats, changement de traitement, prochain rendez-vous…">${esc(r.cr)}</textarea><p class="aide dicter">${ic('micro')} Touchez le micro du clavier et répétez ce qu’il a dit.</p>
  ${!futur ? `<div class="duo"><button class="btn btn-line" data-go="#rappel/nouveau">${ic('cloche')} Un rappel</button><button class="btn btn-line" data-go="#rdvedit/nouveau/${encodeURIComponent(r.medecin || '')}">${ic('cal')} Le prochain rendez-vous</button></div>` : ''}
  <button class="btn btn-main espace" data-go="#fiche">${ic('fiche')} Montrer ma fiche au médecin</button>
  <button class="btn btn-danger" data-act="supprRdv" data-id="${r.id}">${ic('trash')} Supprimer ce rendez-vous</button>`;
}

export function viewRdvEdit(id, avec = '') {
  const r = id === 'nouveau' ? { medecin: avec, lieu: medecinDe({ medecin: avec })?.adresse || '' } : state.rdv.find(x => x.id === id);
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

// ---------- Version 8 : ce qui aide autour d'un rendez-vous ----------
// Le médecin enregistré qui correspond au rendez-vous (même début de nom).
export function medecinDe(r) {
  const n = simple(r.medecin || '').split(',')[0].trim();
  if (!n) return null;
  return state.medecins.find(m => { const x = simple(m.nom); return x && (n.startsWith(x) || x.startsWith(n)); }) || null;
}
function actionsPratiques(r) {
  const m = medecinDe(r), lieu = r.lieu || m?.adresse || '';
  const b = [];
  if (m?.tel) b.push(`<a class="btn btn-line" href="tel:${esc(m.tel.replace(/[^\d+]/g, ''))}">${ic('phone')} Appeler</a>`);
  if (lieu) b.push(`<a class="btn btn-line" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lieu)}" target="_blank" rel="noopener">${ic('lieu')} Y aller</a>`);
  return b.length ? `<div class="duo">${b.join('')}</div>` : '';
}
const EMPORTER = [['vitale', 'Ma carte Vitale'], ['mutuelle', 'Ma carte de mutuelle'], ['ordo', 'Mes ordonnances en cours'], ['examens', 'Mes derniers examens et résultats'], ['tel', 'Mon téléphone chargé (avec ce carnet)'], ['lunettes', 'Mes lunettes'], ['eau', 'Une bouteille d’eau et un petit en-cas']];
function emporter(r) {
  const e = r.emporter || {}, n = EMPORTER.filter(([k]) => e[k]).length;
  return `<h2>À emporter</h2><div class="list">${EMPORTER.map(([k, l]) => `<div class="row q${e[k] ? ' fait' : ''}${vient(r.id + '-e' + k)}"><button class="qbtn" data-act="emporter" data-id="${r.id}" data-k="${k}"><span class="box">${e[k] ? ic('check') : ''}</span><span class="t">${l}</span></button></div>`).join('')}</div>
  <p class="aide">${n === EMPORTER.length ? 'Tout est prêt.' : `${n} sur ${EMPORTER.length} dans le sac.`}</p>`;
}
ACTIONS.emporter = el => {
  const r = trouver(el); if (!r) return;
  r.emporter = Object.assign({}, r.emporter, { [el.dataset.k]: !r.emporter?.[el.dataset.k] });
  if (r.emporter[el.dataset.k]) marquer(r.id + '-e' + el.dataset.k);
  save(); render(true);
};
const PRETES = ['D’où peuvent venir mes malaises ?', 'Pourquoi suis-je aussi fatiguée ?', 'Faut-il faire d’autres examens ?', 'Puis-je voir un autre spécialiste ?', 'Ce traitement peut-il me fatiguer ou me donner des vertiges ?', 'Que dois-je faire si ça recommence ?', 'Quand dois-je revenir vous voir ?', 'Pouvez-vous m’écrire ce qu’il faut retenir ?'];
function questionsPretes(r) {
  const deja = new Set(r.questions.map(q => q.t));
  const p = PRETES.filter(q => !deja.has(q));
  return p.length ? `<p class="aide">Des idées de questions (touchez pour l’ajouter) :</p><div class="puces">${p.map(q => `<button class="puce" data-act="qPrete" data-id="${r.id}" data-q="${esc(q)}">${ic('plus')}${esc(q)}</button>`).join('')}</div>` : '';
}
ACTIONS.qPrete = el => { const r = trouver(el); if (!r) return; r.questions.push({ t: el.dataset.q, ok: false }); save(); toast('Question ajoutée'); render(true); };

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
