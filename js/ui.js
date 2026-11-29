// Briques communes : navigation, icônes, champs de formulaire, dates, messages.
import { state, getFichier } from './store.js';

export const ACTIONS = {}; // data-act="nom"  -> ACTIONS.nom(élément)
export const FORMS = {};   // data-form="nom" -> FORMS.nom(formulaire, FormData)
export const INPUTS = {};  // data-in="nom"   -> INPUTS.nom(champ), à chaque frappe

// Navigation : l'adresse (#docs, #rdv/abc…) choisit l'écran. go() ajoute une page à l'historique,
// pour que le bouton retour du téléphone fonctionne ; retour() revient en arrière ou va à la page parente.
let _render = () => {};
export const setRender = f => { _render = f; };
export const render = garderScroll => _render(garderScroll);
export function go(hash) { history.pushState({ d: 1 }, '', hash); render(); }
export function remplacer(hash) { history.replaceState(history.state, '', hash); render(); }
export function retour(parent = '#') {
  if (history.state && history.state.d) history.back();
  else remplacer(parent);
}
ACTIONS.retour = el => retour(el.dataset.p);

// Typographie française : l'espace avant : ? ! » ne doit jamais se retrouver seule en début de ligne.
export const fr = s => s.replace(/ ([:?!»])/g, ' $1').replace(/« /g, '« ');

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const nl = s => esc(s).replace(/\n/g, '<br>');

const P = {
  back: '<path d="M15 18l-6-6 6-6"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  fiche: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h3.5"/>',
  doc: '<path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  cal: '<rect x="4" y="5" width="16" height="16" rx="2.5"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.6-2.2h4.8L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="12.8" r="3.3"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M20.5 16l-5-5-8.5 8"/>',
  phone: '<path d="M6 4h3l1.8 4.5-2.3 1.4a11 11 0 0 0 5.6 5.6l1.4-2.3L20 15v3a2 2 0 0 1-2 2A15 15 0 0 1 4 6a2 2 0 0 1 2-2z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7M9 7V4h6v3"/>',
  alert: '<path d="M10.3 4.2L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"/><path d="M12 10v4.5M12 17.5v.01"/>',
  save: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14"/>',
  upload: '<path d="M12 20V9M7.5 13.5L12 9l4.5 4.5M5 4h14"/>',
  print: '<path d="M7 9V3.5h10V9M7 17H4.5v-7.5h15V17H17"/><rect x="7" y="14" width="10" height="7" rx="1"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/>',
  son: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  douleur: '<path d="M3 12h4l2.5-6 5 12 2.5-6H21"/>',
  parcours: '<circle cx="6" cy="6" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M8.2 6H15a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h6.8"/>',
  medecin: '<path d="M6 3v5a4 4 0 0 0 8 0V3"/><path d="M10 12v3a4.5 4.5 0 0 0 9 0v-2"/><circle cx="19" cy="11" r="2"/>',
  cloche: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  grand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  lieu: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  lune: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  micro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
};
export const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

export function head(titre, parent = '#', droite = '') {
  return `<header class="top"><button class="back" data-act="retour" data-p="${esc(parent)}">${ic('back')}<span>Retour</span></button>${droite}</header><h1>${esc(titre)}</h1>`;
}

// Listes de suggestions pour les champs (médecins déjà enregistrés, maladies…)
function suggestions(nom) {
  if (nom === 'medecins') return state.medecins.map(m => [m.nom, m.specialite].filter(Boolean).join(', '));
  if (nom === 'maladies') return state.maladies.map(m => m.nom);
  return [];
}

// f = { k: nom du champ, l: libellé, type, req, ph: exemple, options: [[valeur, texte]], liste: suggestions }
export function champ(f, val = '') {
  const id = 'f-' + f.k;
  const req = f.req ? ' required' : '';
  const ph = f.ph ? ` placeholder="${esc(f.ph)}"` : '';
  let input;
  if (f.type === 'textarea') input = `<textarea id="${id}" name="${f.k}"${ph}${req}>${esc(val)}</textarea>`;
  else if (f.type === 'select') input = `<select id="${id}" name="${f.k}">${f.options.map(([v, t]) => `<option value="${esc(v)}"${v === val ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  else {
    const t = f.type || 'text';
    const sugg = f.liste ? suggestions(f.liste) : [];
    input = `<input id="${id}" name="${f.k}" type="${t}" value="${esc(val)}"${ph}${req}${t === 'tel' ? ' inputmode="tel"' : ''}${sugg.length ? ` list="dl-${f.k}"` : ''} autocomplete="off" autocapitalize="sentences">`
      + (sugg.length ? `<datalist id="dl-${f.k}">${sugg.map(o => `<option value="${esc(o)}">`).join('')}</datalist>` : '');
  }
  return `<label class="field" for="${id}"><span>${esc(f.l)}</span>${input}</label>`;
}

export const telLien = t => t ? `<a class="tel" href="tel:${esc(t.replace(/[^\d+]/g, ''))}">${ic('phone')}<span>${esc(t)}</span></a>` : '';

// Dates : on garde « 2026-11-14 » et on affiche « samedi 14 novembre 2026 ».
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const MOIS_COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const okDate = iso => /^\d{4}-\d{2}-\d{2}$/.test(iso || '');
const lire = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const isoDate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => isoDate(new Date());
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';

export function fmtDate(iso, { jour = false, sansAnnee = false } = {}) {
  if (!okDate(iso)) return iso || '';
  const dt = lire(iso), d = dt.getDate();
  return `${jour ? JOURS[dt.getDay()] + ' ' : ''}${d === 1 ? '1er' : d} ${MOIS[dt.getMonth()]}${sansAnnee ? '' : ' ' + dt.getFullYear()}`;
}

export function age(iso) {
  if (!okDate(iso)) return null;
  const b = lire(iso), n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a >= 0 && a < 130 ? a : null;
}

export function dans(iso) {
  if (!okDate(iso)) return '';
  const n = Math.round((lire(iso) - lire(today())) / 864e5);
  if (n === 0) return 'Aujourd’hui';
  if (n === 1) return 'Demain';
  if (n === -1) return 'Hier';
  if (n > 1) return n < 14 ? `Dans ${n} jours` : n < 60 ? `Dans ${Math.round(n / 7)} semaines` : `Dans ${Math.round(n / 30)} mois`;
  return '';
}

export const heure = t => {
  if (!t) return '';
  const [h, m] = t.split(':');
  return `${+h} h${m && m !== '00' ? ' ' + m : ''}`;
};

let tt;
export function toast(m) {
  const t = document.getElementById('toast');
  t.textContent = fr(m);
  t.classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('on'), 2600);
}

// Fenêtre de confirmation, en gros, avec deux boutons clairs.
export function confirmer({ titre, texte = '', oui = 'Oui', non = 'Annuler', danger = false }) {
  return new Promise(res => {
    const bg = document.createElement('div');
    bg.className = 'dlg-bg';
    bg.innerHTML = fr(`<div class="dlg" role="dialog" aria-modal="true"><h2>${esc(titre)}</h2>${texte ? `<p>${nl(texte)}</p>` : ''}<div class="btns"><button class="btn ${danger ? 'btn-rouge' : 'btn-main'}" data-r="1">${esc(oui)}</button>${non ? `<button class="btn btn-line" data-r="0">${esc(non)}</button>` : ''}</div></div>`);
    bg.addEventListener('click', e => {
      const b = e.target.closest('[data-r]');
      if (b || e.target === bg) { bg.remove(); res(!!(b && b.dataset.r === '1')); }
    });
    document.body.appendChild(bg);
  });
}

// Les photos sont dans IndexedDB : <img data-file="id"> reçoit son image après l'affichage.
const urls = new Map();
export async function hydrater(racine) {
  for (const img of racine.querySelectorAll('img[data-file]')) {
    const id = img.dataset.file;
    let u = urls.get(id);
    if (!u) {
      const b = await getFichier(id).catch(() => null);
      if (!b) continue;
      u = URL.createObjectURL(b);
      urls.set(id, u);
    }
    img.src = u;
  }
}
export function oublier(id) {
  for (const k of [id, id + '_t']) if (urls.has(k)) { URL.revokeObjectURL(urls.get(k)); urls.delete(k); }
}

// Sans accents ni majuscules, pour chercher.
export const simple = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Lecture à voix haute (voix française du téléphone, marche sans internet sur Android).
let parle = null;
export function lireTout(texte, bouton) {
  const synth = window.speechSynthesis;
  if (!synth) return toast('La lecture à voix haute n’est pas possible sur ce téléphone.');
  const encours = parle;
  synth.cancel();
  document.querySelectorAll('.ecoute.on').forEach(b => b.classList.remove('on'));
  if (encours && encours === bouton) { parle = null; return; }
  const u = new SpeechSynthesisUtterance(texte.replace(/\bDr\b/g, 'Docteur'));
  u.lang = 'fr-FR';
  u.rate = 0.92;
  const voix = synth.getVoices().find(v => v.lang && v.lang.startsWith('fr'));
  if (voix) u.voice = voix;
  u.onend = u.onerror = () => { bouton?.classList.remove('on'); if (parle === bouton) parle = null; };
  parle = bouton || true;
  bouton?.classList.add('on');
  synth.speak(u);
}
export const arreterLecture = () => { window.speechSynthesis?.cancel(); parle = null; };
// <button data-act="ecouter" data-cible="#id"> lit le texte de l'élément visé.
ACTIONS.ecouter = el => {
  const c = document.querySelector(el.dataset.cible);
  if (c) lireTout(c.innerText, el);
};
export const ecouter = cible => `<button class="ecoute" data-act="ecouter" data-cible="${cible}">${ic('son')}<span>Écouter</span></button>`;

// Animation de la coche : seul l'élément qu'on vient de toucher se dessine (pas tous à chaque affichage).
let marque = '';
export const marquer = id => { marque = id; };
export const vient = id => { if (id && id === marque) { marque = ''; return ' vient'; } return ''; };
