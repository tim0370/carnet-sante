// Données : tout est gardé dans le téléphone (IndexedDB), rien n'est envoyé nulle part.
// Base « carnet-sante » : magasin « etat » (une seule entrée « state ») et magasin « fichiers » (photos et PDF, clé = id de page, « id_t » = miniature).
// Si la forme des données change : augmenter v et adapter normaliser(), sans jamais perdre ce qui existe.

const NOM = 'carnet-sante';
let db;
export let state;
// journal = carnet de douleur { id: 'j' + date, date, douleur 0-10, sommeil, note } ; rappels = « À ne pas oublier » { id, quoi, quand (AAAA-MM), fait }.
export const LISTES = ['allergies', 'maladies', 'traitements', 'operations', 'medecins', 'urgence', 'documents', 'rdv', 'journal', 'rappels', 'malaises', 'incompris'];

const vide = () => ({
  v: 1, identite: {}, allergies: [], maladies: [], traitements: [], operations: [], medecins: [], urgence: [],
  documents: [], rdv: [], journal: [], rappels: [], malaises: [], incompris: [], reglages: { taille: 'normal' }, majFiche: null, sauvegarde: null,
});

function normaliser(s) {
  const o = Object.assign(vide(), s || {});
  for (const k of LISTES) if (!Array.isArray(o[k])) o[k] = [];
  o.identite = o.identite || {};
  o.reglages = Object.assign({ taille: 'normal' }, o.reglages);
  for (const r of o.rdv) if (!Array.isArray(r.questions)) r.questions = [];
  for (const d of o.documents) if (!Array.isArray(d.pages)) d.pages = [];
  return o;
}

function ouvrir() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(NOM, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('etat'); r.result.createObjectStore('fichiers'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

function req(magasin, mode, fn) {
  return new Promise((res, rej) => {
    const t = db.transaction(magasin, mode);
    const r = fn(t.objectStore(magasin));
    t.oncomplete = () => res(r ? r.result : undefined);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('annulé'));
  });
}

export async function charger() {
  db = await ouvrir();
  state = normaliser(await req('etat', 'readonly', st => st.get('state')));
  try { navigator.storage?.persist?.(); } catch { /* pas grave */ }
}

// Carnet partagé (sync.js) : prévenu après chaque enregistrement, pour envoyer les changements.
const apresSave = [];
export const surSave = f => { apresSave.push(f); };

export function save(sansPartage) {
  if (!sansPartage) for (const f of apresSave) f();
  return req('etat', 'readwrite', st => st.put(state, 'state')).catch(e => {
    console.error(e);
    alert('Impossible d’enregistrer : la mémoire du téléphone est peut-être pleine.');
  });
}

export const putFichier = (id, blob) => req('fichiers', 'readwrite', st => st.put(blob, id));
export const getFichier = id => req('fichiers', 'readonly', st => st.get(id));
export const delFichier = id => req('fichiers', 'readwrite', st => st.delete(id));
export const clesFichiers = () => req('fichiers', 'readonly', st => st.getAllKeys());

const enDataUrl = b => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(b);
});

// Sauvegarde = un fichier JSON avec les données et les photos.
// Avec « ajout: true », le fichier s'ajoute au carnet au lieu de le remplacer (pour envoyer des documents préparés sur PC).
export async function exporter() {
  const cles = await req('fichiers', 'readonly', st => st.getAllKeys());
  const fichiers = {};
  for (const k of cles) {
    const b = await getFichier(k);
    if (b) fichiers[k] = await enDataUrl(b);
  }
  return JSON.stringify({ app: 'carnet-sante', v: 1, date: new Date().toISOString(), state, fichiers });
}

export function lireSauvegarde(texte) {
  let d;
  try { d = JSON.parse(texte); } catch { d = null; }
  if (!d || d.app !== 'carnet-sante' || !d.state) throw new Error('Ce fichier n’est pas une sauvegarde du carnet.');
  return d;
}

export async function importer(d) {
  const fichiers = d.fichiers || {};
  for (const [k, u] of Object.entries(fichiers)) await putFichier(k, await (await fetch(u)).blob());
  if (d.ajout) {
    const s = normaliser(d.state);
    for (const k of LISTES) for (const x of s[k]) if (x && x.id && !state[k].some(y => y.id === x.id)) state[k].push(x);
    for (const [k, v] of Object.entries(s.identite)) if (v && !state.identite[k]) state.identite[k] = v;
    // Fichier préparé par son fils : le mot d'accueil s'affichera à la prochaine ouverture, pour elle.
    if (d.state.motVu === false) state.motVu = false;
  } else {
    const garder = new Set(Object.keys(fichiers));
    const cles = await req('fichiers', 'readonly', st => st.getAllKeys());
    for (const k of cles) if (!garder.has(k)) await delFichier(k);
    state = normaliser(d.state);
  }
  await save();
}
