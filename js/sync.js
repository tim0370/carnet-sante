// Carnet partagé : son fils lui envoie documents et rappels depuis son PC (photo-santé-maman/carnet-pc.mjs), sans fichier.
// Marche aussi entre deux téléphones (« J’ai reçu un code »).
// Les changements passent par le petit serveur Cloudflare (gratuit), CHIFFRÉS dans le téléphone avant l'envoi :
// le code de partage (XXXX-XXXX-XXXX-XXXX) donne l'adresse de la boîte ET la clé ; sans lui, rien n'est lisible.
// Fusion « à trois » : on garde la version du dernier échange (base) pour savoir qui a ajouté, changé ou supprimé quoi.
// Ne passent pas d'un téléphone à l'autre : la taille du texte, le mot d'accueil, la date de la dernière sauvegarde.
import { state, save, surSave, LISTES, getFichier, putFichier, clesFichiers } from './store.js';
import { esc, ic, render, toast, confirmer, ACTIONS, FORMS } from './ui.js';

// En test sur le PC (localhost), le serveur tourne aussi sur le PC (npx wrangler dev --port 8788, adresse 127.0.0.1).
const API = ['localhost', '127.0.0.1'].includes(location.hostname) ? 'http://127.0.0.1:8788/cs/' : 'https://ascension-push.tim0370.workers.dev/cs/';
const CLE = 'carnet-sante.partage'; // { code, rev, base, at, err } dans ce téléphone seulement
const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // sans 0, O, 1, I, L : rien à confondre en le recopiant
const LOCAL = ['reglages', 'motVu', 'sauvegarde'];
const PDF = 'application/pdf';

const lireCfg = () => { try { return JSON.parse(localStorage.getItem(CLE)) || null; } catch { return null; } };
const ecrireCfg = c => { try { c ? localStorage.setItem(CLE, JSON.stringify(c)) : localStorage.removeItem(CLE); } catch { /* plein */ } };
export const partageOn = () => !!lireCfg()?.code;

const nouveauCode = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => ABC[x % ABC.length]).join('');
export const joli = c => c.match(/.{4}/g).join('-');
const nettoyer = s => { const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 16 && [...c].every(x => ABC.includes(x)) ? c : ''; };

// ---------- Chiffrement ----------
const enc = new TextEncoder(), dec = new TextDecoder();
const hex = u => Array.from(u, b => b.toString(16).padStart(2, '0')).join('');
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let cles = null;
async function deriver(code) {
  if (cles?.code === code) return cles;
  const id = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('carnet-sante-id:' + code))).slice(0, 16));
  const brut = await crypto.subtle.digest('SHA-256', enc.encode('carnet-sante-cle:' + code));
  cles = { code, id, key: await crypto.subtle.importKey('raw', brut, 'AES-GCM', false, ['encrypt', 'decrypt']) };
  return cles;
}
async function gz(bytes, serrer) {
  const s = new Blob([bytes]).stream().pipeThrough(serrer ? new CompressionStream('gzip') : new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function chiffrer(key, bytes, serrer) {
  let b = bytes, f = 0;
  if (serrer && typeof CompressionStream === 'function') { try { b = await gz(bytes, true); f = 1; } catch { b = bytes; } }
  const plain = new Uint8Array(b.length + 1); plain[0] = f; plain.set(b, 1);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  const o = new Uint8Array(12 + ct.length); o.set(iv); o.set(ct, 12);
  return b64(o);
}
async function dechiffrer(key, txt) {
  const u = unb64(txt);
  const p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)));
  return p[0] === 1 ? gz(p.slice(1), false) : p.slice(1);
}
async function appel(route, corps) {
  const r = await fetch(API + route, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(corps) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.err || 'serveur ' + r.status);
  return j;
}

// ---------- Fusion ----------
// Texte « stable » (clés triées) : deux carnets identiques donnent exactement le même texte.
const stable = v => Array.isArray(v) ? '[' + v.map(stable).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}'
  : JSON.stringify(v ?? null);
const pareil = (a, b) => stable(a) === stable(b);

function fusionListe(b = [], l = [], r = []) {
  const mb = new Map(b.map(x => [x.id, x])), mr = new Map(r.map(x => [x.id, x])), ml = new Map(l.map(x => [x.id, x]));
  const out = [];
  const garder = (B, L, R) => {
    if (L && R) return pareil(L, R) || !B || !pareil(L, B) ? L : R; // changé des deux côtés : celui de ce téléphone
    if (L) return B && pareil(B, L) ? null : L; // supprimé là-bas sans changement ici : on supprime
    return B && pareil(B, R) ? null : R; // supprimé ici
  };
  for (const x of l) { const y = garder(mb.get(x.id), x, mr.get(x.id)); if (y) out.push(y); }
  for (const x of r) if (!ml.has(x.id)) { const y = garder(mb.get(x.id), null, x); if (y) out.push(y); }
  return out;
}
function fusionValeur(B, L, R) {
  if (pareil(L, R)) return L;
  if (L == null || (B !== undefined && pareil(L, B))) return R;
  return L;
}
function fusion(B, L, R) {
  const M = {};
  for (const k of new Set([...Object.keys(L), ...Object.keys(R)])) {
    if (LISTES.includes(k)) M[k] = fusionListe(B[k], L[k], R[k]);
    else if (k === 'identite') {
      const o = {}, b = B[k] || {}, l = L[k] || {}, r = R[k] || {};
      for (const c of new Set([...Object.keys(l), ...Object.keys(r)])) { const v = fusionValeur(b[c], l[c], r[c]); if (v != null && v !== '') o[c] = v; }
      M[k] = o;
    } else M[k] = fusionValeur(B[k], L[k], R[k]);
  }
  return M;
}
const partie = s => { const o = {}; for (const k of Object.keys(s)) if (!LOCAL.includes(k)) o[k] = s[k]; return o; };

function appliquer(M) {
  for (const k of Object.keys(M)) state[k] = M[k];
  for (const k of LISTES) if (!Array.isArray(state[k])) state[k] = [];
  state.identite = state.identite || {};
  save(true);
  redessiner();
}
// On ne redessine pas sous ses doigts : pas pendant qu'elle écrit, ni avec une fenêtre ouverte.
let enAttente = false;
function redessiner() {
  const a = document.activeElement;
  if ((a && a.matches('input, textarea, select')) || document.querySelector('.dlg-bg, .zoom, .mot, body.grand')) { enAttente = true; return; }
  enAttente = false;
  render(true);
}
document.addEventListener('focusout', () => { if (enAttente) setTimeout(redessiner, 300); });

// ---------- Échange ----------
let enCours = null, encore = false;
export const etat = { phase: '', n: 0, total: 0 };
function montrer(phase, n, total) {
  Object.assign(etat, { phase, n, total });
  const el = document.getElementById('partage-etat');
  if (el) el.textContent = texteEtat();
}

export function synchroniser() {
  if (!partageOn() || !crypto?.subtle) return Promise.resolve(false);
  if (enCours) { encore = true; return enCours; }
  enCours = (async () => {
    let ok = false;
    try { let tours = 0; do { encore = false; ok = await tour(); } while (encore && ++tours < 4); }
    catch (e) {
      console.error(e);
      const c = lireCfg();
      if (c) { c.err = navigator.onLine === false ? 'hors' : 'erreur'; ecrireCfg(c); }
      ok = false;
    } finally { enCours = null; montrer('', 0, 0); }
    return ok;
  })();
  return enCours;
}

async function tour() {
  const c = lireCfg();
  if (!c?.code) return false;
  if (navigator.onLine === false) { c.err = 'hors'; ecrireCfg(c); return false; }
  const { id, key } = await deriver(c.code);
  montrer('Mise à jour…');
  const L = partie(state);
  const r = await appel('get', { id });
  const rev = r.rev || 0;
  let M = L, R = null;
  if (rev && rev !== c.rev) {
    R = JSON.parse(dec.decode(await dechiffrer(key, r.data)));
    M = fusion(c.base ? JSON.parse(c.base) : {}, L, R);
    if (!pareil(M, L)) appliquer(M);
  }
  const ms = stable(M);
  const aEnvoyer = !rev || (R ? ms !== stable(R) : ms !== c.base);
  let nrev = rev;
  if (aEnvoyer) {
    const p = await appel('put', { id, base: rev, data: await chiffrer(key, enc.encode(ms), true) });
    if (p.conflit) { encore = true; return false; } // l'autre téléphone vient d'envoyer : on recommence avec sa version
    nrev = p.rev;
  }
  Object.assign(c, { rev: nrev, base: ms, at: Date.now(), err: '' });
  ecrireCfg(c);
  await fichiers(id, key);
  return true;
}

// Photos et PDF : envoyés une fois, puis récupérés par l'autre téléphone (seulement ceux des documents du carnet).
async function fichiers(id, key) {
  const voulues = new Set();
  for (const d of state.documents) for (const p of d.pages || []) { voulues.add(p.id); if (p.mime !== PDF) voulues.add(p.id + '_t'); }
  const dist = new Set((await appel('fliste', { id })).k || []);
  const loc = new Set(await clesFichiers());
  const envoi = [...voulues].filter(k => loc.has(k) && !dist.has(k));
  const recu = [...voulues].filter(k => !loc.has(k) && dist.has(k));
  let n = 0;
  for (const k of envoi) {
    montrer('Envoi des photos', ++n, envoi.length);
    const b = await getFichier(k);
    if (!b) continue;
    const data = (b.type || 'image/jpeg') + ';' + await chiffrer(key, new Uint8Array(await b.arrayBuffer()), false);
    await appel('fput', { id, k, data });
  }
  n = 0;
  for (const k of recu) {
    montrer('Réception des photos', ++n, recu.length);
    const r = await appel('fget', { id, k });
    if (!r.data) continue;
    const i = r.data.indexOf(';');
    await putFichier(k, new Blob([await dechiffrer(key, r.data.slice(i + 1))], { type: r.data.slice(0, i) }));
  }
  if (recu.length) redessiner();
}

// Envoi quelques secondes après chaque changement, et mise à jour à l'ouverture, au retour et toutes les 2 minutes.
let minuterie;
surSave(() => { if (!partageOn()) return; clearTimeout(minuterie); minuterie = setTimeout(synchroniser, 3000); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') synchroniser(); });
window.addEventListener('online', () => synchroniser());
setInterval(() => { if (document.visibilityState === 'visible') synchroniser(); }, 120000);

// ---------- Écran des réglages ----------
function texteEtat() {
  if (etat.phase) return etat.total ? `${etat.phase} : ${etat.n} sur ${etat.total}…` : etat.phase;
  const c = lireCfg();
  if (!c) return '';
  if (c.err === 'hors') return 'Pas de connexion internet : vos changements partiront dès qu’elle reviendra.';
  if (c.err) return 'La dernière mise à jour n’a pas marché. Elle sera refaite toute seule.';
  if (!c.at) return 'Pas encore mis à jour.';
  const min = Math.round((Date.now() - c.at) / 60000);
  return 'À jour' + (min < 1 ? ' à l’instant.' : min < 60 ? ` il y a ${min} minute${min > 1 ? 's' : ''}.` : ` le ${new Date(c.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} à ${new Date(c.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`);
}

let saisie = false;
export function blocPartage() {
  const c = lireCfg();
  if (c) return `<h2>Carnet partagé</h2>
  <div class="card stack">
    <p>Votre carnet est relié à l’ordinateur de votre fils. Ce qu’il vous prépare (documents, rappels…) arrive ici tout seul.</p>
    <p class="s" id="partage-etat">${esc(texteEtat())}</p>
    <button class="btn btn-main" data-act="partageMaj">${ic('check')} Mettre à jour maintenant</button>
    <button class="btn btn-line" data-act="partageCode">Voir le code</button>
    <button class="btn btn-line" data-act="partageStop">Ne plus recevoir</button>
  </div>`;
  return `<h2>Carnet partagé</h2>
  <div class="card stack">
    <p>Votre fils peut vous envoyer des documents et des rappels depuis son ordinateur. Ils arrivent ici tout seuls, sans fichier à ouvrir.</p>
    <p class="s">Tout est chiffré : seuls vous et votre fils pouvez le lire. Il faut internet pour la mise à jour.</p>
    ${saisie ? `<form data-form="partageRejoindre" class="form">
      <label class="field"><span>Code de partage</span><input name="code" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>
      <button class="btn btn-main" type="submit">${ic('check')} Relier ce téléphone</button>
    </form>` : `<button class="btn btn-main" data-act="partageCreer">${ic('share')} Relier à l’ordinateur de mon fils</button>
    <button class="btn btn-line" data-act="partageSaisir">J’ai reçu un code</button>`}
  </div>`;
}

async function montrerCode(code, nouveau) {
  await confirmer({
    titre: nouveau ? 'C’est relié' : 'Votre code',
    texte: `${joli(code)}\n\nDonnez ce code à votre fils, et à personne d’autre : c’est la clé de votre carnet.`,
    oui: 'J’ai compris', non: '',
  });
}

ACTIONS.partageCreer = async el => {
  if (!crypto?.subtle) { toast('Ce téléphone ne permet pas le partage.'); return; }
  el.disabled = true;
  const code = nouveauCode();
  ecrireCfg({ code, rev: 0, base: '', at: 0, err: '' });
  render(true);
  const ok = await synchroniser();
  render(true);
  if (!ok) toast('Le partage sera terminé dès qu’il y aura internet.');
  await montrerCode(code, true);
};
ACTIONS.partageSaisir = () => { saisie = true; render(true); document.querySelector('[name=code]')?.focus(); };
FORMS.partageRejoindre = async (f, fd) => {
  const code = nettoyer(fd.get('code'));
  if (!code) { toast('Ce code n’est pas complet. Il a 16 lettres et chiffres.'); return; }
  f.querySelector('button').disabled = true;
  toast('Recherche du carnet…');
  try {
    const { id } = await deriver(code);
    const r = await appel('get', { id });
    if (!r.rev) { toast('Aucun carnet ne correspond à ce code.'); f.querySelector('button').disabled = false; return; }
  } catch { toast('Pas de connexion internet. Réessayez plus tard.'); f.querySelector('button').disabled = false; return; }
  saisie = false;
  ecrireCfg({ code, rev: 0, base: '', at: 0, err: '' });
  render(true);
  const ok = await synchroniser();
  render(true);
  toast(ok ? 'Le carnet est relié' : 'Relié. La mise à jour se terminera dès qu’il y aura internet.');
};
ACTIONS.partageMaj = async el => {
  el.disabled = true;
  const ok = await synchroniser();
  render(true);
  toast(ok ? 'Le carnet est à jour' : 'La mise à jour n’a pas marché. Vérifiez internet.');
};
ACTIONS.partageCode = () => { const c = lireCfg(); if (c) montrerCode(c.code, false); };
ACTIONS.partageStop = async () => {
  if (!await confirmer({ titre: 'Ne plus recevoir ce que votre fils envoie ?', texte: 'Votre carnet reste dans ce téléphone. Vous pourrez le relier de nouveau avec le code.', oui: 'Ne plus recevoir', danger: true })) return;
  ecrireCfg(null);
  render(true);
};
