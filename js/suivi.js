// Suivi au quotidien : carnet de douleur, « À ne pas oublier », mon parcours, mes médecins.
import { state, save } from './store.js';
import { blocMalaises } from './malaise.js';
import { illu, visage, corps, ZONES } from './illus.js';
import { marquer, vient, simple, esc, ic, uid, cap, fmtDate, today, isoDate, head, retour, remplacer, render, toast, confirmer, champ, MOIS, MOIS_COURT, ACTIONS, FORMS, INPUTS } from './ui.js';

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
// Autres signes de la journée (version 8) : pour que le médecin voie ce qui revient souvent.
export const SYMPT = [['vertiges', 'Des vertiges'], ['tete', 'Mal à la tête'], ['nausees', 'Des nausées'], ['fourmis', 'Des fourmillements'], ['force', 'Un bras ou une jambe sans force'], ['souffle', 'Essoufflée'], ['coeur', 'Le cœur qui bat vite'], ['ventre', 'Mal au ventre'], ['rien', 'Rien de plus']];
export const SYMPT_TXT = Object.fromEntries(SYMPT);
let choix = new Set();
// Le jour qu'on est en train de noter : aujourd'hui, ou hier si elle a oublié (version 8).
let cible = '';
const jc = () => cible || today();
const hier = () => ilYa(1);
const etape = (k, txt, titre, corps) => `<div class="card dujour"><span class="kicker">${ic(k)} ${cible ? 'Hier · ' : ''}${txt}</span><h2>${titre}</h2>${corps}
    <button class="lien-petit" data-act="douleurRefaire">Recommencer</button></div>`;
const puces = (act, liste) => `<div class="puces">${liste.map(([v, l]) => `<button class="puce${choix.has(v) ? ' on' : ''}" data-act="${act}" data-v="${v}" aria-pressed="${choix.has(v)}">${choix.has(v) ? ic('check') : ''}${l}</button>`).join('')}</div>`;

// Jours notés de suite, jusqu'à aujourd'hui (ou hier si aujourd'hui n'est pas encore noté).
export function serie() {
  let n = 0, i = jour(today())?.douleur != null ? 0 : 1;
  while (jour(ilYa(i))?.douleur != null) { n++; i++; }
  return n;
}
const oubliHier = () => !jour(hier())?.soulage && state.journal.some(j => j.douleur != null && j.date < hier());

export function blocDuJour({ accueil = false } = {}) {
  const j = jour(jc());
  if (!j || j.douleur == null) {
    return `<div class="card dujour"><span class="kicker">${ic('douleur')} ${cible ? 'Hier, ' + esc(fmtDate(cible, { jour: true, sansAnnee: true })) : 'Aujourd’hui'}</span><h2>Votre douleur, de 0 à 10 ?</h2>
      <div class="echelle">${MOTS.map((m, n) => `<button data-act="douleur" data-n="${n}" style="--c:${couleurDouleur(n)}" aria-label="${n} : ${m}">${n}</button>`).join('')}</div>
      <div class="echelle-l"><span>${visage(0, couleurDouleur(0))}Aucune</span><span>${visage(5, couleurDouleur(5))}Moyenne</span><span>${visage(10, couleurDouleur(10))}Insupportable</span></div>
      ${cible ? '<button class="lien-petit" data-act="pourAujourdhui">Revenir à aujourd’hui</button>' : oubliHier() ? '<button class="lien-petit" data-act="pourHier">Vous avez oublié hier ? Le noter</button>' : ''}</div>`;
  }
  if (!j.sommeil) return etape('lune', 'Et cette nuit ?', `Douleur ${j.douleur}/10 notée. Comment avez-vous dormi ?`,
    `<div class="sommeil">${SOMMEIL.map(([v, l]) => `<button class="btn btn-line" data-act="sommeil" data-v="${v}">${l}</button>`).join('')}</div>`);
  if (!j.fatigue) return etape('lune', 'Votre énergie', 'Comment vous sentez-vous aujourd’hui ?',
    `<div class="sommeil">${FATIGUE.map(([v, l]) => `<button class="btn btn-line" data-act="fatigue" data-v="${v}">${l}</button>`).join('')}</div>`);
  if (!Array.isArray(j.symptomes) && !Array.isArray(j.soulage)) return etape('alert', 'Autre chose ?', 'Avez-vous eu autre chose aujourd’hui ?',
    `<p class="aide">Touchez tout ce qui vous est arrivé. Le médecin verra ce qui revient souvent.</p>${puces('symptT', SYMPT)}
    <button class="btn btn-main espace-s" data-act="symptOk"${choix.size ? '' : ' disabled'}>${ic('check')} Continuer</button>
    <button class="btn btn-line" data-act="symptPasser">Passer</button>`);
  if (!Array.isArray(j.soulage)) return etape('heart', 'Ce qui vous aide', 'Qu’est-ce qui vous a soulagée aujourd’hui ?',
    `<p class="aide">Touchez une ou plusieurs réponses. Avec le temps, vous verrez ce qui marche le mieux pour vous.</p>${puces('soulageT', SOULAGE)}
    <button class="btn btn-main espace-s" data-act="soulageOk"${choix.size ? '' : ' disabled'}>${ic('check')} C’est noté</button>
    <button class="btn btn-line" data-act="soulagePasser">Passer</button>`);
  const n = serie();
  const corps = `<span class="pastille" style="background:${couleurDouleur(j.douleur)}">${j.douleur}</span><span class="grow"><b>Journée notée</b><span class="s">${esc([MOTS[j.douleur], NUIT[j.sommeil], FAT[j.fatigue]].filter(Boolean).join(' · '))}</span>${n >= 2 ? `<span class="s accent">${n} jours notés de suite, merci</span>` : ''}</span>`;
  return accueil
    ? `<button class="card dujour fait" data-go="#douleur">${corps}${illu('merci', 'merci')}</button>${oubliHier() ? '<button class="lien-petit" data-act="pourHier">Vous avez oublié hier ? Le noter</button>' : ''}`
    : `<div class="card dujour"><div class="fait-l">${corps}</div><button class="lien-petit" data-act="douleurRefaire">Changer</button></div>`;
}

ACTIONS.pourHier = () => { cible = hier(); choix = new Set(); render(true); document.querySelector('.dujour')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
ACTIONS.pourAujourdhui = () => { cible = ''; choix = new Set(); render(true); };
ACTIONS.douleur = el => {
  const d = jc();
  let j = jour(d);
  if (!j) { j = { id: 'j' + d, date: d, douleur: 0, sommeil: '', note: '' }; state.journal.push(j); }
  j.douleur = +el.dataset.n;
  save();
  render(true);
};
ACTIONS.sommeil = el => {
  const j = jour(jc());
  if (!j) return;
  j.sommeil = el.dataset.v;
  save();
  render(true);
};
ACTIONS.fatigue = el => {
  const j = jour(jc());
  if (!j) return;
  j.fatigue = el.dataset.v;
  choix = new Set();
  save();
  render(true);
};
const basculer = el => {
  const v = el.dataset.v;
  if (choix.has(v)) choix.delete(v);
  else if (v === 'rien') choix = new Set(['rien']);
  else { choix.delete('rien'); choix.add(v); }
  render(true);
};
ACTIONS.soulageT = basculer;
ACTIONS.symptT = basculer;
const finirSympt = liste => { const j = jour(jc()); if (!j) return; j.symptomes = liste.filter(k => k !== 'rien'); choix = new Set(); save(); render(true); };
ACTIONS.symptOk = () => finirSympt([...choix]);
ACTIONS.symptPasser = () => finirSympt([]);
const finir = liste => {
  const j = jour(jc());
  if (!j) return;
  j.soulage = liste;
  choix = new Set();
  const etaitHier = !!cible;
  cible = '';
  save();
  toast(etaitHier ? 'Hier est noté, merci' : 'C’est noté, merci');
  render(true);
};
ACTIONS.soulageOk = () => finir([...choix]);
ACTIONS.soulagePasser = () => finir([]);
ACTIONS.douleurRefaire = () => {
  const j = jour(jc());
  if (j) { j.douleur = null; j.sommeil = ''; delete j.fatigue; delete j.soulage; delete j.symptomes; choix = new Set(); save(); render(true); }
};

// ---------- Où j'ai mal (carte du corps, version 8) ----------
function blocCorps() {
  const j = jour(today());
  const z = j?.zones || [];
  return `<h2>Où avez-vous mal aujourd’hui ?</h2><div class="card">
    <p class="aide" style="margin-top:0">Touchez les endroits douloureux. Touchez encore pour enlever.</p>${corps(z)}
    <p class="s center">${z.length ? esc(z.map(k => ZONES.find(x => x[0] === k)?.[1]).filter(Boolean).join(', ')) : 'Rien de choisi pour l’instant.'}</p></div>`;
}
ACTIONS.zone = el => {
  const d = today();
  let j = jour(d);
  if (!j) { j = { id: 'j' + d, date: d, douleur: null, sommeil: '', note: '' }; state.journal.push(j); }
  const z = new Set(j.zones || []), k = el.dataset.z;
  z.has(k) ? z.delete(k) : z.add(k);
  j.zones = [...z];
  save();
  render(true);
};

// Ce qui revient le plus souvent sur une période : signes et zones douloureuses.
export function frequents(depuis, jusqua = today()) {
  const js = state.journal.filter(j => j.date >= depuis && j.date <= jusqua);
  const compte = k => { const o = {}; for (const j of js) for (const x of j[k] || []) o[x] = (o[x] || 0) + 1; return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  return { sympt: compte('symptomes'), zones: compte('zones') };
}
export const nomZone = k => ZONES.find(x => x[0] === k)?.[1] || k;

// ---------- La semaine sur l'accueil, le mois en couleurs (version 8) ----------
const INIT = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
export function bandeSemaine() {
  if (!state.journal.some(j => j.douleur != null)) return '';
  let out = '';
  for (let i = 6; i >= 0; i--) {
    const d = ilYa(i), j = jour(d), dt = new Date(d + 'T12:00:00');
    const m = (state.malaises || []).some(x => x.date === d);
    out += `<span class="bj${i === 0 ? ' auj' : ''}"><span class="bj-l">${INIT[dt.getDay()]}</span><span class="bj-p" style="${j?.douleur != null ? `background:${couleurDouleur(j.douleur)};color:#fff` : ''}">${j?.douleur != null ? j.douleur : ''}</span>${m ? '<span class="bj-m"></span>' : ''}</span>`;
  }
  return `<button class="card semaine" data-go="#douleur"><span class="kicker">Ma semaine</span><span class="bande">${out}</span></button>`;
}

let decal = 0; // 0 = ce mois-ci, 1 = le mois d'avant…
function calendrier() {
  const n = new Date(); const base = new Date(n.getFullYear(), n.getMonth() - decal, 1);
  const y = base.getFullYear(), mo = base.getMonth(), nbj = new Date(y, mo + 1, 0).getDate();
  const vide = (base.getDay() + 6) % 7; // lundi en premier
  let cases = '';
  for (let i = 0; i < vide; i++) cases += '<span></span>';
  for (let d = 1; d <= nbj; d++) {
    const iso = isoDate(new Date(y, mo, d)), j = jour(iso), m = (state.malaises || []).some(x => x.date === iso);
    cases += `<span class="cj${iso === today() ? ' auj' : ''}${iso > today() ? ' futur' : ''}" style="${j?.douleur != null ? `background:${couleurDouleur(j.douleur)};color:#fff;border-color:transparent` : ''}">${d}${m ? '<i></i>' : ''}</span>`;
  }
  return `<div class="card"><div class="cal-h"><button class="mini" data-act="mois" data-d="1" aria-label="Mois d’avant">${ic('back')}</button><b>${cap(MOIS[mo])} ${y}</b><button class="mini" data-act="mois" data-d="-1" aria-label="Mois suivant"${decal ? '' : ' disabled'}>${ic('chev')}</button></div>
    <div class="cal-j">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<b>${x}</b>`).join('')}${cases}</div>
    <div class="cal-leg"><span><i style="background:${couleurDouleur(2)}"></i>Légère</span><span><i style="background:${couleurDouleur(5)}"></i>Moyenne</span><span><i style="background:${couleurDouleur(8)}"></i>Forte</span><span><i class="m"></i>Malaise</span></div></div>`;
}
ACTIONS.mois = el => { decal = Math.max(0, decal + +el.dataset.d); render(true); };

// Votre semaine en bref (pour elle) : comparée à la semaine d'avant, avec des mots doux.
function semaineEnBref() {
  const a = bilan(ilYa(6)), b = bilan(ilYa(13), ilYa(7));
  if (!a?.n || a.n < 3) return '';
  const p = [];
  if (b?.n >= 3) {
    if (a.moy < b.moy - 0.5) p.push('Votre douleur a un peu baissé par rapport à la semaine d’avant.');
    else if (a.moy > b.moy + 0.5) p.push('Votre douleur a été plus forte que la semaine d’avant. Prenez soin de vous, et parlez-en au médecin si ça continue.');
    else p.push('Votre douleur est à peu près la même que la semaine d’avant.');
    if (a.forts < b.forts) p.push(`Moins de jours très douloureux (${a.forts} au lieu de ${b.forts}).`);
  } else p.push(`Douleur moyenne de ${String(a.moy).replace('.', ',')} sur 10 cette semaine.`);
  if (a.soul[0]) p.push(`Ce qui vous a le plus aidée : ${SOUL[a.soul[0][0]].toLowerCase()}.`);
  return `<div class="card enbrefsem"><span class="kicker">${ic('heart')} Votre semaine en bref</span>${p.map(x => `<p>${esc(x)}</p>`).join('')}</div>`;
}

// Mois par mois : la douleur moyenne des 6 derniers mois.
function moisParMois() {
  const n = new Date(), lignes = [];
  for (let i = 5; i >= 0; i--) {
    const d0 = new Date(n.getFullYear(), n.getMonth() - i, 1), d1 = new Date(n.getFullYear(), n.getMonth() - i + 1, 0);
    const b = bilan(isoDate(d0), isoDate(d1));
    if (b?.n) lignes.push([MOIS[d0.getMonth()], b.moy, b.n]);
  }
  if (lignes.length < 2) return '';
  return `<h2>Mois par mois</h2><div class="card"><p class="s" style="margin-top:0">Votre douleur moyenne chaque mois.</p><div class="soul">${lignes.map(([m, moy, nb]) => `<div class="soul-l"><span class="soul-t">${esc(cap(m))}</span><span class="soul-b"><span style="width:${moy * 10}%;background:${couleurDouleur(moy)}"></span></span><b>${String(moy).replace('.', ',')}/10</b></div>`).join('')}</div></div>`;
}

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
  ${blocCorps()}
  ${semaineEnBref()}
  <h2>Mon mois en couleurs</h2>
  ${calendrier()}
  <div class="card espace-s">${b30 ? `<span class="kicker">Les 30 derniers jours</span>` + graphique() + `<p class="bilan">${esc(phraseBilan(b30, avant))}</p>` : '<p class="muted">Rien de noté pour l’instant. Commencez aujourd’hui : vos jours se coloreront ici.</p>'}</div>
  ${frequentsHtml()}
  ${b30?.soul.length ? `<h2>Ce qui vous soulage</h2><div class="card"><p class="s">Sur les 30 derniers jours, ce qui vous a le plus aidée :</p>${barresSoulage(b30.soul)}</div>` : ''}
  ${moisParMois()}
  ${blocMalaises()}
  ${derniers.length ? `<h2>Derniers jours notés</h2><div class="list">${derniers.map(j => `<div class="row"><span class="pastille" style="background:${couleurDouleur(j.douleur)}">${j.douleur}</span><span class="grow"><span class="t">${esc(cap(fmtDate(j.date, { jour: true, sansAnnee: true })))}</span><span class="s">${esc([MOTS[j.douleur], NUIT[j.sommeil], FAT[j.fatigue]].filter(Boolean).join(' · '))}</span>${j.symptomes?.length ? `<span class="s">${esc(j.symptomes.map(k => SYMPT_TXT[k]).filter(Boolean).join(', '))}</span>` : ''}${j.soulage?.length && j.soulage[0] !== 'rien' ? `<span class="s">Soulagée par : ${esc(j.soulage.map(k => SOUL[k]?.toLowerCase()).filter(Boolean).join(', '))}</span>` : ''}${j.note ? `<span class="s note">${esc(j.note)}</span>` : ''}</span></div>`).join('')}</div>` : ''}`;
}

function frequentsHtml() {
  const f = frequents(ilYa(29));
  if (!f.sympt.length && !f.zones.length) return '';
  return `<h2>Ce qui revient souvent</h2><div class="card"><p class="s" style="margin-top:0">Sur les 30 derniers jours.</p>
    ${f.sympt.length ? `<ul class="bref">${f.sympt.slice(0, 5).map(([k, n]) => `<li>${esc(SYMPT_TXT[k] || k)} : <b>${n} jour${n > 1 ? 's' : ''}</b></li>`).join('')}</ul>` : ''}
    ${f.zones.length ? `<p class="espace-s"><b>Là où vous avez le plus souvent mal :</b> ${esc(f.zones.slice(0, 4).map(([k]) => nomZone(k).toLowerCase()).join(', '))}</p>` : ''}</div>`;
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
  ${actifs.length ? `<div class="list espace-s">${actifs.map(ligneRappel).join('')}</div>` : `<div class="empty">${illu('rappels', 'vide')}<p>Rien à faire pour le moment.</p></div>`}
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
  if (!ev.length) return head('Mon parcours', '#') + `<div class="empty">${illu('histoire', 'vide')}<p>Votre parcours apparaîtra ici quand vous aurez ajouté des documents datés.</p></div>`;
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
// Le prochain rendez-vous avec ce médecin, ou un bouton pour en noter un (version 8).
function prochainAvec(m) {
  const x = simple(m.nom);
  const r = state.rdv.filter(r => r.date >= today() && x && simple(r.medecin || '').includes(x)).sort((a, b) => a.date.localeCompare(b.date))[0];
  return r ? `<button class="lien-petit" data-go="#rdv/${r.id}">Prochain rendez-vous : ${esc(fmtDate(r.date, { jour: true, sansAnnee: true }))}</button>`
    : `<button class="lien-petit" data-go="#rdvedit/nouveau/${encodeURIComponent([m.nom, m.specialite].filter(Boolean).join(', '))}">J’ai pris un rendez-vous avec ce médecin</button>`;
}
export function viewMedecins() {
  const ms = state.medecins;
  return head('Mes médecins', '#') + `
  ${ms.length ? `<div class="medecins">${ms.map(m => `<div class="card medecin">
    <div class="medecin-h"><span class="grow"><b>${esc(m.nom)}</b>${m.specialite ? `<span class="s">${esc(m.specialite)}</span>` : ''}</span><button class="mini" data-go="#item/medecins/${m.id}" aria-label="Modifier">${ic('edit')}</button></div>
    ${m.tel ? `<p class="s adr">${ic('phone')}<span>${esc(m.tel)}</span></p>` : ''}
    ${m.adresse ? `<p class="s adr">${ic('lieu')}<span>${esc(m.adresse)}</span></p>` : ''}
    <div class="medecin-b">${m.tel ? `<a class="btn btn-main" href="tel:${esc(m.tel.replace(/[^\d+]/g, ''))}">${ic('phone')} Appeler</a>` : ''}${m.adresse ? `<a class="btn btn-line" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.adresse)}" target="_blank" rel="noopener">${ic('lieu')} Itinéraire</a>` : ''}</div>
    ${prochainAvec(m)}
  </div>`).join('')}</div>` : `<div class="empty">${illu('rdv', 'vide')}<p>Aucun médecin enregistré.</p></div>`}
  <button class="btn btn-line espace" data-go="#item/medecins/nouveau">${ic('plus')} Ajouter un médecin</button>`;
}
