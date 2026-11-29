// Suivi au quotidien : carnet de douleur, « À ne pas oublier », mon parcours, mes médecins.
import { state, save } from './store.js';
import { blocMalaises } from './malaise.js';
import { marquer, vient, esc, ic, uid, cap, fmtDate, today, isoDate, head, retour, remplacer, render, toast, confirmer, champ, MOIS, MOIS_COURT, ACTIONS, FORMS, INPUTS } from './ui.js';

// ---------- Carnet de douleur ----------
const MOTS = ['Aucune', 'Très légère', 'Légère', 'Légère', 'Gênante', 'Moyenne', 'Moyenne', 'Forte', 'Forte', 'Très forte', 'Insupportable'];
const SOMMEIL = [['bien', 'Bien dormi'], ['moyen', 'Moyen'], ['mal', 'Mal dormi']];
const NUIT = { bien: 'bien dormi', moyen: 'nuit moyenne', mal: 'mal dormi' };
export const couleurDouleur = n => n <= 3 ? '#4E9A7E' : n <= 6 ? '#D49A2A' : '#C0504A';
const jour = d => state.journal.find(j => j.date === d);
const ilYa = n => { const d = new Date(); d.setDate(d.getDate() - n); return isoDate(d); };

// Le petit bloc « Comment ça va aujourd'hui ? » : douleur, puis sommeil, fatigue, et ce qui l'a soulagée.
const FATIGUE = [['forme', 'En forme'], ['fatiguee', 'Fatiguée'], ['epuisee', 'Épuisée']];
const FAT = { forme: 'en forme', fatiguee: 'fatiguée', epuisee: 'épuisée' };
export const SOULAGE = [['repos', 'Le repos'], ['chaleur', 'La chaleur, un bain chaud'], ['medicament', 'Un médicament'], ['bouger', 'Bouger un peu'], ['allonger', 'M’allonger'], ['rien', 'Rien ne m’a soulagée']];
const SOUL = Object.fromEntries(SOULAGE);
let choix = new Set();
const etape = (k, txt, titre, corps) => `<div class="card dujour"><span class="kicker">${ic(k)} ${txt}</span><h2>${titre}</h2>${corps}
    <button class="lien-petit" data-act="douleurRefaire">Recommencer</button></div>`;

export function blocDuJour({ accueil = false } = {}) {
  const j = jour(today());
  if (!j || j.douleur == null) {
    return `<div class="card dujour"><span class="kicker">${ic('douleur')} Aujourd’hui</span><h2>Votre douleur, de 0 à 10 ?</h2>
      <div class="echelle">${MOTS.map((m, n) => `<button data-act="douleur" data-n="${n}" style="--c:${couleurDouleur(n)}" aria-label="${n} : ${m}">${n}</button>`).join('')}</div>
      <div class="echelle-l"><span>0 : aucune</span><span>10 : insupportable</span></div></div>`;
  }
  if (!j.sommeil) return etape('lune', 'Et cette nuit ?', `Douleur ${j.douleur}/10 notée. Comment avez-vous dormi ?`,
    `<div class="sommeil">${SOMMEIL.map(([v, l]) => `<button class="btn btn-line" data-act="sommeil" data-v="${v}">${l}</button>`).join('')}</div>`);
  if (!j.fatigue) return etape('lune', 'Votre énergie', 'Comment vous sentez-vous aujourd’hui ?',
    `<div class="sommeil">${FATIGUE.map(([v, l]) => `<button class="btn btn-line" data-act="fatigue" data-v="${v}">${l}</button>`).join('')}</div>`);
  if (!Array.isArray(j.soulage)) return etape('heart', 'Ce qui vous aide', 'Qu’est-ce qui vous a soulagée aujourd’hui ?',
    `<p class="aide">Touchez une ou plusieurs réponses. Avec le temps, vous verrez ce qui marche le mieux pour vous.</p>
    <div class="puces">${SOULAGE.map(([v, l]) => `<button class="puce${choix.has(v) ? ' on' : ''}" data-act="soulageT" data-v="${v}" aria-pressed="${choix.has(v)}">${choix.has(v) ? ic('check') : ''}${l}</button>`).join('')}</div>
    <button class="btn btn-main espace-s" data-act="soulageOk"${choix.size ? '' : ' disabled'}>${ic('check')} C’est noté</button>
    <button class="btn btn-line" data-act="soulagePasser">Passer</button>`);
  const corps = `<span class="pastille" style="background:${couleurDouleur(j.douleur)}">${j.douleur}</span><span class="grow"><b>Journée notée</b><span class="s">${esc([MOTS[j.douleur], NUIT[j.sommeil], FAT[j.fatigue]].filter(Boolean).join(' · '))}</span></span>`;
  return accueil
    ? `<button class="card dujour fait" data-go="#douleur">${corps}${ic('chev', 'chev')}</button>`
    : `<div class="card dujour"><div class="fait-l">${corps}</div><button class="lien-petit" data-act="douleurRefaire">Changer</button></div>`;
}

ACTIONS.douleur = el => {
  const d = today();
  let j = jour(d);
  if (!j) { j = { id: 'j' + d, date: d, douleur: 0, sommeil: '', note: '' }; state.journal.push(j); }
  j.douleur = +el.dataset.n;
  save();
  render(true);
};
ACTIONS.sommeil = el => {
  const j = jour(today());
  if (!j) return;
  j.sommeil = el.dataset.v;
  save();
  render(true);
};
ACTIONS.fatigue = el => {
  const j = jour(today());
  if (!j) return;
  j.fatigue = el.dataset.v;
  choix = new Set();
  save();
  render(true);
};
ACTIONS.soulageT = el => {
  const v = el.dataset.v;
  if (choix.has(v)) choix.delete(v);
  else if (v === 'rien') choix = new Set(['rien']);
  else { choix.delete('rien'); choix.add(v); }
  render(true);
};
const finir = liste => {
  const j = jour(today());
  if (!j) return;
  j.soulage = liste;
  choix = new Set();
  save();
  toast('C’est noté, merci');
  render(true);
};
ACTIONS.soulageOk = () => finir([...choix]);
ACTIONS.soulagePasser = () => finir([]);
ACTIONS.douleurRefaire = () => {
  const j = jour(today());
  if (j) { j.douleur = null; j.sommeil = ''; delete j.fatigue; delete j.soulage; choix = new Set(); save(); render(true); }
};

// Ce qui a changé sur une période : moyenne, jours difficiles, nuits.
export function bilan(depuis, jusqua = today()) {
  const js = state.journal.filter(j => j.date >= depuis && j.date <= jusqua && j.douleur != null);
  const ms = (state.malaises || []).filter(m => m.date >= depuis && m.date <= jusqua);
  if (!js.length && !ms.length) return null;
  const moy = js.length ? js.reduce((s, j) => s + j.douleur, 0) / js.length : null;
  const soul = {};
  for (const j of js) for (const k of j.soulage || []) if (k !== 'rien') soul[k] = (soul[k] || 0) + 1;
  return {
    n: js.length, moy: moy == null ? null : Math.round(moy * 10) / 10,
    forts: js.filter(j => j.douleur >= 7).length,
    malDormi: js.filter(j => j.sommeil === 'mal').length,
    epuisee: js.filter(j => j.fatigue === 'epuisee').length,
    soul: Object.entries(soul).sort((a, b) => b[1] - a[1]),
    malaises: ms,
    notes: js.filter(j => j.note).map(j => [j.date, j.note]),
  };
}

// Phrase simple à lire au médecin.
export function phraseBilan(b, avant) {
  if (!b) return '';
  let p = '';
  if (b.n) {
    p = `Douleur moyenne : ${String(b.moy).replace('.', ',')} sur 10 (${b.n} jour${b.n > 1 ? 's' : ''} noté${b.n > 1 ? 's' : ''})`;
    if (avant?.moy != null) p += b.moy > avant.moy + 0.5 ? ', en hausse' : b.moy < avant.moy - 0.5 ? ', en baisse' : ', stable';
    p += '.';
    if (b.forts) p += ` ${b.forts} jour${b.forts > 1 ? 's' : ''} très douloureux (7 ou plus).`;
    if (b.malDormi) p += ` Mal dormi ${b.malDormi} nuit${b.malDormi > 1 ? 's' : ''}.`;
    if (b.epuisee) p += ` Épuisée ${b.epuisee} jour${b.epuisee > 1 ? 's' : ''}.`;
  }
  if (b.malaises.length) p += (p ? ' ' : '') + phraseMalaises(b.malaises);
  return p;
}
export function phraseMalaises(ms) {
  const n = ms.length, ev = ms.filter(m => m.type === 'evanoui').length, ve = ms.filter(m => m.type === 'vertige').length;
  const esca = ms.filter(m => m.quoi === 'escaliers').length;
  const d = [];
  if (ev) d.push(`${ev} perte${ev > 1 ? 's' : ''} de connaissance`);
  if (ve) d.push(`${ve} vertige${ve > 1 ? 's' : ''}`);
  if (esca) d.push(`${esca} en montant des escaliers`);
  return `${n} malaise${n > 1 ? 's' : ''} ou vertige${n > 1 ? 's' : ''} noté${n > 1 ? 's' : ''}` + (d.length ? ` (dont ${d.join(', ')})` : '') + '.';
}
export const SOUL_TXT = SOUL;

function graphique(jours = 30) {
  const w = 300, h = 120, bw = w / jours;
  let barres = '';
  for (let i = 0; i < jours; i++) {
    const d = ilYa(jours - 1 - i), j = jour(d);
    if (j && j.douleur != null) {
      const bh = Math.max(4, j.douleur / 10 * (h - 8));
      barres += `<rect x="${(i * bw + 1.5).toFixed(1)}" y="${(h - bh).toFixed(1)}" width="${(bw - 3).toFixed(1)}" height="${bh.toFixed(1)}" rx="2.5" fill="${couleurDouleur(j.douleur)}"/>`;
    }
    if ((state.malaises || []).some(m => m.date === d)) barres += `<circle cx="${(i * bw + bw / 2).toFixed(1)}" cy="6" r="4" class="pt-malaise"/>`;
  }
  const ligne = y => `<line x1="0" x2="${w}" y1="${h - y / 10 * (h - 8)}" y2="${h - y / 10 * (h - 8)}" class="grille"/>`;
  return `<svg class="graph" viewBox="0 0 ${w} ${h}" role="img" aria-label="Douleur des ${jours} derniers jours">${ligne(5)}${ligne(10)}${barres}</svg>
    <div class="graph-l"><span>${esc(fmtDate(ilYa(jours - 1), { sansAnnee: true }))}</span><span>aujourd’hui</span></div>`;
}

export function viewDouleur() {
  const b30 = bilan(ilYa(29)), avant = bilan(ilYa(59), ilYa(30));
  const derniers = [...state.journal].filter(j => j.douleur != null).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
  const j = jour(today());
  return head('Ma douleur', '#') + `<p class="lead">Notez chaque jour votre douleur : en rendez-vous, vous pourrez montrer comment elle a évolué.</p>
  ${blocDuJour()}
  ${j && j.douleur != null ? `<label class="field espace-s"><span>Une remarque sur aujourd’hui ? (facultatif)</span><textarea data-in="noteJour" placeholder="ex. douleur dans le dos après les courses, migraine…">${esc(j.note)}</textarea></label><p class="aide dicter">${ic('micro')} Pas envie d’écrire ? Touchez le micro du clavier et parlez.</p>` : ''}
  <h2>Les 30 derniers jours</h2>
  <div class="card">${b30 ? graphique() + (b30.malaises.length ? `<p class="legende"><span class="pt"></span> Jour avec un malaise ou un vertige</p>` : '') + `<p class="bilan">${esc(phraseBilan(b30, avant))}</p>` : '<p class="muted">Rien de noté pour l’instant. Commencez aujourd’hui : la courbe apparaîtra ici.</p>'}</div>
  ${b30?.soul.length ? `<h2>Ce qui vous soulage</h2><div class="card"><p class="s">Sur les 30 derniers jours, ce qui vous a le plus aidée :</p>${barresSoulage(b30.soul)}</div>` : ''}
  ${blocMalaises()}
  ${derniers.length ? `<h2>Derniers jours notés</h2><div class="list">${derniers.map(j => `<div class="row"><span class="pastille" style="background:${couleurDouleur(j.douleur)}">${j.douleur}</span><span class="grow"><span class="t">${esc(cap(fmtDate(j.date, { jour: true, sansAnnee: true })))}</span><span class="s">${esc([MOTS[j.douleur], NUIT[j.sommeil], FAT[j.fatigue]].filter(Boolean).join(' · '))}</span>${j.soulage?.length && j.soulage[0] !== 'rien' ? `<span class="s">Soulagée par : ${esc(j.soulage.map(k => SOUL[k]?.toLowerCase()).filter(Boolean).join(', '))}</span>` : ''}${j.note ? `<span class="s note">${esc(j.note)}</span>` : ''}</span></div>`).join('')}</div>` : ''}`;
}

function barresSoulage(soul) {
  const max = soul[0][1];
  return `<div class="soul">${soul.map(([k, n]) => `<div class="soul-l"><span class="soul-t">${esc(SOUL[k])}</span><span class="soul-b"><span style="width:${Math.round(n / max * 100)}%"></span></span><b>${n} fois</b></div>`).join('')}</div>`;
}

let minut;
INPUTS.noteJour = el => {
  const j = jour(today());
  if (!j) return;
  j.note = el.value;
  clearTimeout(minut);
  minut = setTimeout(save, 400);
};

// ---------- À ne pas oublier ----------
const moisTxt = q => { if (!/^\d{4}-\d{2}$/.test(q || '')) return q || ''; const [y, m] = q.split('-').map(Number); return `${MOIS[m - 1]} ${y}`; };
const parQuand = (a, b) => (a.quand || '0').localeCompare(b.quand || '0');
export const rappelsActifs = () => state.rappels.filter(r => !r.fait).sort(parQuand);

const enRetard = r => !r.fait && r.quand && r.quand < today().slice(0, 7);
const ligneRappel = r => `<div class="row rappel-l${r.fait ? ' fait' : ''}${vient(r.id)}${enRetard(r) ? ' retard' : ''}">
  <button class="qbtn" data-act="rappelCocher" data-id="${r.id}"><span class="box">${r.fait ? ic('check') : ''}</span><span class="grow"><span class="t">${esc(r.quoi)}</span>${r.quand ? `<span class="s">${enRetard(r) ? 'Prévu en ' + esc(moisTxt(r.quand)) + ' : à faire' : esc(cap(moisTxt(r.quand)))}</span>` : ''}</span></button>
  <button class="qx" data-go="#rappel/${r.id}" aria-label="Modifier">${ic('edit')}</button></div>`;

export function blocRappels() {
  const rs = rappelsActifs();
  if (!rs.length) return '';
  return `<h2 class="titre-ic">${ic('cloche')} À ne pas oublier</h2><div class="list">${rs.slice(0, 3).map(ligneRappel).join('')}
    <button class="row ajout" data-go="#rappels">${rs.length > 3 ? `Voir les ${rs.length} rappels` : 'Voir et ajouter'}</button></div>`;
}

export function viewRappels() {
  const actifs = rappelsActifs(), faits = state.rappels.filter(r => r.fait).sort(parQuand);
  return head('À ne pas oublier', '#') + `<p class="lead">Les examens de contrôle, les résultats à récupérer… Touchez la case quand c’est fait.</p>
  <button class="btn btn-main" data-go="#rappel/nouveau">${ic('plus')} Ajouter un rappel</button>
  ${actifs.length ? `<div class="list espace-s">${actifs.map(ligneRappel).join('')}</div>` : '<p class="muted espace-s">Rien à faire pour le moment.</p>'}
  ${faits.length ? `<h2>Déjà fait</h2><div class="list">${faits.map(ligneRappel).join('')}</div>` : ''}`;
}

export function viewRappel(id) {
  const r = id === 'nouveau' ? {} : state.rappels.find(x => x.id === id);
  if (!r) return head('Rappel introuvable', '#rappels');
  return head(id === 'nouveau' ? 'Nouveau rappel' : 'Modifier le rappel', '#rappels') + `<form data-form="rappel" data-id="${esc(id)}" class="form">
    ${champ({ k: 'quoi', l: 'Quoi', req: 1, ph: 'ex. Prise de sang de contrôle' }, r.quoi || '')}
    ${champ({ k: 'quand', l: 'Pour quand (mois)', type: 'month' }, r.quand || '')}
    <button class="btn btn-main" type="submit">${ic('check')} Enregistrer</button>
    ${id !== 'nouveau' ? `<button class="btn btn-danger" type="button" data-act="supprRappel" data-id="${esc(id)}">${ic('trash')} Supprimer</button>` : ''}
  </form>`;
}

FORMS.rappel = (f, fd) => {
  const id = f.dataset.id, o = { quoi: (fd.get('quoi') || '').trim(), quand: fd.get('quand') || '' };
  if (id === 'nouveau') state.rappels.push({ id: uid(), fait: false, ...o });
  else Object.assign(state.rappels.find(x => x.id === id) || {}, o);
  save();
  toast('Enregistré');
  retour('#rappels');
};
ACTIONS.rappelCocher = el => {
  const r = state.rappels.find(x => x.id === el.dataset.id);
  if (!r) return;
  r.fait = !r.fait;
  if (r.fait) marquer(r.id);
  save();
  if (r.fait) toast('Bravo, c’est fait');
  render(true);
};
ACTIONS.supprRappel = async el => {
  const r = state.rappels.find(x => x.id === el.dataset.id);
  if (!r || !await confirmer({ titre: 'Supprimer ce rappel ?', texte: r.quoi, oui: 'Supprimer', danger: true })) return;
  state.rappels = state.rappels.filter(x => x !== r);
  save();
  retour('#rappels');
};

// ---------- Mon parcours : tout, dans l'ordre du temps ----------
export function viewParcours() {
  const ev = [
    ...state.documents.filter(d => d.date).map(d => ({ date: d.date, t: d.titre, s: d.type, go: '#doc/' + d.id, ic: 'doc' })),
    ...state.rdv.filter(r => r.date && r.date < today()).map(r => ({ date: r.date, t: r.medecin || r.motif || 'Rendez-vous', s: 'Rendez-vous', go: '#rdv/' + r.id, ic: 'cal' })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  if (!ev.length) return head('Mon parcours', '#') + '<p class="muted">Votre parcours apparaîtra ici quand vous aurez ajouté des documents datés.</p>';
  let an = '', out = '';
  for (const e of ev) {
    const y = e.date.slice(0, 4);
    if (y !== an) { out += `${an ? '</div>' : ''}<h2 class="annee">${y}</h2><div class="frise">`; an = y; }
    const [, m, d] = e.date.split('-').map(Number);
    out += `<button class="etape" data-go="${e.go}"><span class="etape-d"><b>${d}</b>${MOIS_COURT[m - 1]}</span><span class="etape-c"><span class="t">${esc(e.t)}</span><span class="s">${esc(e.s || '')}</span></span></button>`;
  }
  return head('Mon parcours', '#') + `<p class="lead">Vos examens, courriers et rendez-vous, du plus récent au plus ancien. Touchez une ligne pour l’ouvrir.</p>${out}</div>`;
}

// ---------- Mes médecins ----------
export function viewMedecins() {
  const ms = state.medecins;
  return head('Mes médecins', '#') + `
  ${ms.length ? `<div class="medecins">${ms.map(m => `<div class="card medecin">
    <div class="medecin-h"><span class="grow"><b>${esc(m.nom)}</b>${m.specialite ? `<span class="s">${esc(m.specialite)}</span>` : ''}</span><button class="mini" data-go="#item/medecins/${m.id}" aria-label="Modifier">${ic('edit')}</button></div>
    ${m.tel ? `<p class="s adr">${ic('phone')}<span>${esc(m.tel)}</span></p>` : ''}
    ${m.adresse ? `<p class="s adr">${ic('lieu')}<span>${esc(m.adresse)}</span></p>` : ''}
    <div class="medecin-b">${m.tel ? `<a class="btn btn-main" href="tel:${esc(m.tel.replace(/[^\d+]/g, ''))}">${ic('phone')} Appeler</a>` : ''}${m.adresse ? `<a class="btn btn-line" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.adresse)}" target="_blank" rel="noopener">${ic('lieu')} Itinéraire</a>` : ''}</div>
  </div>`).join('')}</div>` : '<p class="muted">Aucun médecin enregistré.</p>'}
  <button class="btn btn-line espace" data-go="#item/medecins/nouveau">${ic('plus')} Ajouter un médecin</button>`;
}
