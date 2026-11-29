// Documents : photos des comptes rendus, analyses, ordonnances…, rangés par maladie.
// Un document = { id, titre, date, type, maladie (id), resume, pages: [{ id, mime }] }.
// Chaque page photo est gardée deux fois : en grand (id) et en miniature (id + '_t').
import { state, save, putFichier, delFichier, getFichier } from './store.js';
import { esc, ic, uid, nl, fmtDate, head, go, retour, remplacer, toast, confirmer, champ, hydrater, oublier, ecouter, simple, ACTIONS, FORMS, INPUTS } from './ui.js';
import { expliquer } from './mots.js';
import { illu } from './illus.js';

export const TYPES = ['Compte rendu', 'Analyse de sang', 'Radio, scanner, IRM', 'Ordonnance', 'Courrier', 'Autre'];
const PDF = 'application/pdf';

const nomMaladie = id => state.maladies.find(m => m.id === id)?.nom || '';
const sansMaladie = d => !d.maladie || !state.maladies.some(m => m.id === d.maladie);
const parDate = (a, b) => (b.date || '').localeCompare(a.date || '');

function vignette(d) {
  const p = d.pages[0];
  if (p && p.mime !== PDF) return `<img class="thumb" data-file="${p.id}_t" alt="">`;
  return `<span class="thumb">${ic('doc')}</span>`;
}

export function viewDocs(filtre = '') {
  let docs = [...state.documents].sort(parDate);
  if (filtre === 'autres') docs = docs.filter(sansMaladie);
  else if (filtre) docs = docs.filter(d => d.maladie === filtre);

  const choix = [['', 'Tous'], ...state.maladies.map(m => [m.id, m.nom])];
  if (state.documents.some(sansMaladie)) choix.push(['autres', 'Autres']);
  const chips = state.documents.length && state.maladies.length
    ? `<div class="chips">${choix.map(([v, l]) => `<button class="chip${v === filtre ? ' on' : ''}" data-act="filtre" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>` : '';

  const liste = docs.length
    ? `<div class="list" id="liste-docs">${docs.map(d => `<button class="row doc" data-go="#doc/${d.id}" data-q="${esc(simple([d.titre, d.type, d.resume, nomMaladie(d.maladie), fmtDate(d.date)].join(' ')))}">${vignette(d)}<span class="grow"><span class="t">${esc(d.titre)}</span><span class="s">${esc([d.type, fmtDate(d.date)].filter(Boolean).join(' · '))}</span>${!filtre && nomMaladie(d.maladie) ? `<span class="tag">${esc(nomMaladie(d.maladie))}</span>` : ''}</span>${ic('chev', 'chev')}</button>`).join('')}</div>`
    : `<div class="empty">${illu('docs', 'vide')}<p>${state.documents.length ? 'Aucun document ici pour l’instant.' : 'Aucun document pour l’instant.<br>Prenez en photo vos comptes rendus, analyses et ordonnances : vous les aurez toujours sur vous.'}</p></div>`;

  const recherche = state.documents.length > 4
    ? `<label class="cherche">${ic('search')}<input type="search" data-in="chercheDoc" placeholder="Chercher : IRM, prise de sang, 2024…" autocomplete="off" aria-label="Chercher un document"></label>` : '';
  return head('Mes documents', '#') + `<button class="btn btn-main" data-act="nouveauDoc" data-m="${esc(filtre === 'autres' ? '' : filtre)}">${ic('camera')} Ajouter un document</button>${recherche}${chips}${liste}<p class="muted center rien" hidden>Aucun document ne correspond.</p>`;
}
INPUTS.chercheDoc = el => {
  const mots = simple(el.value).split(/\s+/).filter(Boolean);
  let n = 0;
  document.querySelectorAll('#liste-docs .doc').forEach(r => { const ok = mots.every(m => r.dataset.q.includes(m)); r.hidden = !ok; if (ok) n++; });
  const l = document.getElementById('liste-docs');
  if (l) l.hidden = !n;
  document.querySelector('.rien')?.toggleAttribute('hidden', !!n);
};
ACTIONS.filtre = el => remplacer('#docs' + (el.dataset.v ? '/' + el.dataset.v : ''));

// ---------- Voir un document ----------
export function viewDoc(id) {
  const d = state.documents.find(x => x.id === id);
  if (!d) return head('Document introuvable', '#docs') + '<p class="muted">Ce document a été supprimé.</p>';
  const m = nomMaladie(d.maladie);
  return head(d.titre, '#docs', `<button class="btn-top" data-act="modifierDoc" data-id="${d.id}">${ic('edit')}<span>Modifier</span></button>`) + `
  <p class="meta">${esc([d.type, fmtDate(d.date)].filter(Boolean).join(' · '))}</p>
  ${m ? `<button class="tag lien" data-go="#docs/${d.maladie}">${esc(m)}</button>` : ''}
  ${d.resume ? `<div class="card resume"><div class="enbref-h"><h3>À retenir</h3>${ecouter('#resume-txt')}</div><p id="resume-txt">${expliquer(d.resume)}</p><p class="aide">Touchez un mot souligné pour avoir son explication.</p></div>` : ''}
  ${d.pages.length ? `<button class="btn btn-soft" data-act="envoyerDoc" data-id="${d.id}">${ic('share')} Envoyer ce document</button>` : ''}
  <div class="pages-full espace-s">${d.pages.map((p, i) => p.mime === PDF
    ? `<button class="btn btn-line" data-act="ouvrirPdf" data-id="${p.id}">${ic('doc')} Ouvrir le PDF${d.pages.length > 1 ? ' (' + (i + 1) + ')' : ''}</button>`
    : `<img class="page-full" data-file="${p.id}" data-act="zoom" alt="Page ${i + 1}">`).join('')}</div>
  ${d.pages.length ? '<p class="aide center">Touchez une page pour l’agrandir.</p>' : '<p class="muted">Pas de photo pour ce document.</p>'}
  <button class="btn btn-danger" data-act="supprDoc" data-id="${d.id}">${ic('trash')} Supprimer ce document</button>`;
}

// Agrandir une page : on ajoute une étape à l'historique pour que « retour » ferme l'image.
ACTIONS.zoom = el => {
  if (!el.src) return;
  history.pushState({ d: 1 }, '', location.hash);
  const z = document.createElement('div');
  z.className = 'zoom';
  z.innerHTML = `<img src="${el.src}" alt=""><button class="zoom-x" data-act="retour" aria-label="Fermer">${ic('close')}<span>Fermer</span></button>`;
  document.body.appendChild(z);
};

// Envoyer le document (photos ou PDF) par WhatsApp, mail… avec le partage du téléphone.
ACTIONS.envoyerDoc = async el => {
  const d = state.documents.find(x => x.id === el.dataset.id);
  if (!d) return;
  const base = d.titre.replace(/[^\p{L}\d]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'document';
  const files = [];
  for (const [i, p] of d.pages.entries()) {
    const b = await getFichier(p.id);
    if (b) files.push(new File([b], `${base}${d.pages.length > 1 ? '-' + (i + 1) : ''}.${p.mime === PDF ? 'pdf' : 'jpg'}`, { type: p.mime }));
  }
  const texte = [d.titre, fmtDate(d.date)].filter(Boolean).join(', ');
  if (!files.length || !navigator.canShare?.({ files })) return toast('L’envoi n’est pas possible sur ce téléphone.');
  try { await navigator.share({ files, title: d.titre, text: texte }); }
  catch (e) { if (e.name !== 'AbortError') toast('L’envoi n’a pas pu se faire.'); }
};

ACTIONS.ouvrirPdf = async el => {
  const b = await getFichier(el.dataset.id);
  if (!b) return toast('Fichier introuvable');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.target = '_blank';
  a.rel = 'noopener';
  a.click();
};

ACTIONS.supprDoc = async el => {
  const d = state.documents.find(x => x.id === el.dataset.id);
  if (!d) return;
  if (!await confirmer({ titre: `Supprimer « ${d.titre} » ?`, texte: 'Le document et ses photos seront effacés de ce téléphone.', oui: 'Supprimer', danger: true })) return;
  for (const p of d.pages) { await delFichier(p.id); await delFichier(p.id + '_t'); oublier(p.id); }
  state.documents = state.documents.filter(x => x !== d);
  await save();
  toast('Document supprimé');
  retour('#docs');
};

// ---------- Ajouter ou modifier ----------
// br = brouillon en cours : les nouvelles photos restent en mémoire tant qu'on n'a pas enregistré.
let br = null;
let enCours = Promise.resolve();
let occupe = 0;

ACTIONS.nouveauDoc = el => {
  br = { id: uid(), nouveau: true, maladie: el.dataset.m || '', pages: [], suppr: [] };
  go('#docedit/' + br.id);
};
ACTIONS.modifierDoc = el => {
  br = null;
  go('#docedit/' + el.dataset.id);
};

export function viewDocEdit(id) {
  const d = state.documents.find(x => x.id === id);
  if (!br || br.id !== id) br = d ? { id, nouveau: false, pages: d.pages.map(p => ({ ...p })), suppr: [] } : { id, nouveau: true, maladie: '', pages: [], suppr: [] };
  const v = d || { maladie: br.maladie };
  const html = head(br.nouveau ? 'Nouveau document' : 'Modifier le document', d ? '#doc/' + id : '#docs') + `
  <form data-form="doc" class="form">
    <div class="field"><span>Photos du document</span>
      <div id="pages" class="pages">${pagesHtml()}</div>
      <div class="duo">
        <button type="button" class="btn btn-soft" data-act="ajoutPhoto">${ic('camera')} Prendre en photo</button>
        <button type="button" class="btn btn-line" data-act="ajoutFichier">${ic('image')} Depuis la galerie</button>
      </div>
      <p class="aide">Une photo par page. Posez la feuille à plat, dans un endroit bien éclairé. Les photos sont rendues un peu plus contrastées pour mieux se lire.</p>
    </div>
    ${champ({ k: 'titre', l: 'Nom du document', req: 1, ph: 'ex. Prise de sang, IRM du genou…' }, v.titre || '')}
    ${champ({ k: 'date', l: 'Date du document', type: 'date' }, v.date || '')}
    ${champ({ k: 'type', l: 'Type', type: 'select', options: [['', 'Choisir…'], ...TYPES.map(t => [t, t])] }, v.type || '')}
    ${champ({ k: 'maladie', l: 'Pour quelle maladie', type: 'select', options: [['', 'Aucune en particulier'], ...state.maladies.map(m => [m.id, m.nom])] }, v.maladie || '')}
    ${champ({ k: 'resume', l: 'Ce qu’il faut retenir', type: 'textarea', ph: 'En quelques mots, ce que dit ce document' }, v.resume || '')}
    <button class="btn btn-main" type="submit">${ic('check')} Enregistrer</button>
  </form>
  <input type="file" id="in-photo" accept="image/*" capture="environment" hidden>
  <input type="file" id="in-fichier" accept="image/*,application/pdf" multiple hidden>`;
  return { html, apres: brancher };
}

function pagesHtml() {
  return br.pages.map((p, i) => {
    let img;
    if (p.mime === PDF) img = `<span class="pdf">${ic('doc')}<b>PDF</b></span>`;
    else if (p.thumb) img = `<img src="${p.url || (p.url = URL.createObjectURL(p.thumb))}" alt="">`;
    else img = `<img data-file="${p.id}_t" alt="">`;
    return `<div class="pg">${img}<span class="num">${i + 1}</span><button type="button" class="x" data-act="retirerPage" data-i="${i}" aria-label="Retirer la page ${i + 1}">${ic('close')}</button></div>`;
  }).join('') + (occupe ? '<div class="pg attente"><span class="spin"></span></div>' : '');
}

function majPages() {
  const el = document.getElementById('pages');
  if (el) { el.innerHTML = pagesHtml(); hydrater(el); }
}

function brancher() {
  for (const id of ['in-photo', 'in-fichier']) {
    const inp = document.getElementById(id);
    inp.onchange = () => { const f = [...inp.files]; inp.value = ''; ajouter(f); };
  }
}
ACTIONS.ajoutPhoto = () => document.getElementById('in-photo')?.click();
ACTIONS.ajoutFichier = () => document.getElementById('in-fichier')?.click();

function ajouter(fichiers) {
  const b = br;
  occupe += fichiers.length;
  majPages();
  enCours = enCours.then(async () => {
    for (const f of fichiers) {
      try {
        if (f.type === PDF) b.pages.push({ id: uid(), mime: PDF, blob: f });
        else {
          const grand = await reduire(f, 2200, 0.85, true);
          const petit = await reduire(f, 360, 0.75);
          b.pages.push({ id: uid(), mime: 'image/jpeg', blob: grand, thumb: petit });
        }
      } catch (e) {
        console.error(e);
        toast('Cette image n’a pas pu être lue.');
      }
      occupe--;
      majPages();
    }
  });
}

// Réduit une photo (les photos de téléphone font souvent 4 000 pixels : inutile et lourd).
// lisible : un peu plus de contraste et de lumière, pour qu'une feuille photographiée se lise mieux.
async function reduire(file, max, qualite, lisible = false) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch {
    src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  }
  const r = Math.min(1, max / Math.max(src.width, src.height));
  const c = document.createElement('canvas');
  c.width = Math.round(src.width * r);
  c.height = Math.round(src.height * r);
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  if (lisible) g.filter = 'contrast(1.2) brightness(1.06) saturate(0.9)';
  g.drawImage(src, 0, 0, c.width, c.height);
  g.filter = 'none';
  return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('image')), 'image/jpeg', qualite));
}

ACTIONS.retirerPage = el => {
  const [p] = br.pages.splice(+el.dataset.i, 1);
  if (p && !p.blob) br.suppr.push(p.id);
  majPages();
};

FORMS.doc = async (f, fd) => {
  const btn = f.querySelector('[type=submit]');
  btn.disabled = true;
  try {
    await enCours;
    const b = br;
    for (const p of b.pages) if (p.blob) {
      await putFichier(p.id, p.blob);
      if (p.thumb) await putFichier(p.id + '_t', p.thumb);
    }
    for (const id of b.suppr) { await delFichier(id); await delFichier(id + '_t'); oublier(id); }
    const o = {
      titre: (fd.get('titre') || '').trim(), date: fd.get('date') || '', type: fd.get('type') || '',
      maladie: fd.get('maladie') || '', resume: (fd.get('resume') || '').trim(),
      pages: b.pages.map(p => ({ id: p.id, mime: p.mime })),
    };
    const d = state.documents.find(x => x.id === b.id);
    if (d) Object.assign(d, o); else state.documents.push({ id: b.id, ...o });
    await save();
    br = null;
    toast('Document enregistré');
    if (d) retour('#doc/' + b.id); else remplacer('#doc/' + b.id);
  } catch (e) {
    console.error(e);
    toast('Le document n’a pas pu être enregistré.');
    btn.disabled = false;
  }
};
