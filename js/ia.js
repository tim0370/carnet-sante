// La petite IA de Lou, dans le téléphone (aucun service en ligne pour comprendre).
// Elle COMPREND seulement (le sujet de la question, le document dont elle parle) : les réponses viennent du carnet.
// Les fichiers (dossier ia/, environ 435 Mo) sont téléchargés une seule fois, en Wi-Fi, et gardés dans le cache
// « carnet-ia-1 » (sw.js le garde à chaque mise à jour et sert ia/ depuis ce cache). Sans elle, Lou marche quand même
// avec les mots-clés (comprendre.js), en moins malin.
import { state, save } from './store.js';

export const IA_CACHE = 'carnet-ia-1';
const BASE = new URL('../ia/', import.meta.url).href;
let files = null; // ia/liste.json : [{ f, n }]
let st = 'off'; // off | dl | load | ready | error
let pct = 0, err = '', enc = null, bank = null, mod = null, loading = null;
const subs = new Set();
const tell = () => subs.forEach(f => { try { f(); } catch { /* rien */ } });
export const iaOn = f => { subs.add(f); return () => subs.delete(f); };
export const iaState = () => ({ st, pct, err, mo: files ? Math.round(files.reduce((a, x) => a + x.n, 0) / 1e6) : 435 });
const cfg = () => state.reglages.lou || (state.reglages.lou = {});
const cacheOk = () => typeof caches !== 'undefined' && location.protocol === 'https:';

async function list() {
  if (!files) {
    try { const r = await fetch(BASE + 'liste.json?fresh=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('liste'); files = await r.json(); }
    catch { files = await (await fetch(BASE + 'liste.json')).json(); }
  }
  return files;
}

// Le téléphone est-il en Wi-Fi ? (Android le dit ; sinon on ne sait pas : on autorise seulement sur ordinateur.)
export function enWifi() {
  const c = navigator.connection;
  if (!c || !c.type) return !/Android|iPhone|iPad/i.test(navigator.userAgent);
  return c.type === 'wifi' || c.type === 'ethernet';
}

// Le modèle demande près de 1 Go de mémoire au chargement : trop pour un téléphone, qui fermait le carnet
// toutes les 30 secondes (02/12/2026). Sur téléphone, Lou comprend avec les mots-clés (comprendre.js).
export const iaPossible = () => !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

export function iaStart() {
  if (!iaPossible()) return Promise.resolve();
  if (loading) return loading;
  loading = (async () => {
    try {
      const L = await list();
      try { await navigator.storage?.persist?.(); } catch { /* rien */ }
      if (cacheOk()) {
        const c = await caches.open(IA_CACHE);
        const same = async (hit, x) => { if (!hit) return false; if (x.h) return hit.headers.get('X-H') === x.h; if (x.n < 2e6) return (await hit.clone().arrayBuffer()).byteLength === x.n; const n = hit.headers.get('X-N'); return !n || +n === x.n; };
        const miss = [];
        for (const x of L) if (!(await same(await c.match(BASE + x.f), x))) miss.push(x);
        if (miss.length) {
          st = 'dl'; pct = 0; tell();
          const total = miss.reduce((a, x) => a + x.n, 0);
          let got = 0;
          for (const x of miss) {
            const r = await fetch(BASE + x.f + '?v=' + (x.h || x.n), { cache: 'no-store' });
            if (!r.ok || !r.body) throw new Error('Téléchargement impossible (' + x.f + ')');
            const rd = r.body.getReader(), parts = [];
            for (;;) {
              const { done, value } = await rd.read();
              if (done) break;
              parts.push(value); got += value.length;
              const p = Math.min(99, Math.floor((got / total) * 100));
              if (p !== pct) { pct = p; tell(); }
            }
            await c.put(BASE + x.f, new Response(new Blob(parts), { headers: { 'Content-Type': x.f.endsWith('.mjs') ? 'text/javascript' : 'application/octet-stream', 'X-N': String(x.n), 'X-H': x.h || '' } }));
          }
        }
      }
      st = 'load'; tell();
      const t0 = performance.now();
      await boot(L);
      cfg().charge = Math.round(performance.now() - t0);
      st = 'ready'; pct = 100; tell();
      if (!cfg().pret) { cfg().pret = Date.now(); save(); }
    } catch (e) {
      console.error(e);
      st = 'error'; err = String(e?.message || e); loading = null; tell();
    }
  })();
  return loading;
}
async function bytes(f) {
  if (cacheOk()) { const c = await caches.open(IA_CACHE); const r = await c.match(BASE + f); if (r) return r.arrayBuffer(); }
  const r = await fetch(BASE + f);
  if (!r.ok) throw new Error(f);
  return r.arrayBuffer();
}
async function boot(L) {
  const [ort, tok, core] = await Promise.all([import(BASE + 'ort.wasm.min.mjs'), import('../ia/tok.js'), import('../ia/core.js')]);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = BASE;
  const V = tok.loadVocab(await bytes('vocab.bin'));
  // Les parties sont recopiées une à une dans un seul bloc (moins de mémoire que de tout garder deux fois).
  const ps = L.filter(x => /^modele\.\d+\.bin$/.test(x.f)).sort((a, b) => a.f.localeCompare(b.f));
  let model = new Uint8Array(ps.reduce((a, x) => a + x.n, 0)), o = 0;
  for (const x of ps) { const p = new Uint8Array(await bytes(x.f)); model.set(p, o); o += p.byteLength; }
  enc = await core.makeEncoder(ort, V, model);
  model = null;
  bank = core.loadBank(await bytes('sujets.bin'));
  mod = core;
}
export const iaPrete = () => st === 'ready';

// Le sens d'une phrase (1024 nombres), ou null si l'IA n'est pas prête.
export async function iaVecteur(text) {
  if (st !== 'ready') return null;
  try { return await enc(mod.prep(text)); } catch (e) { console.error(e); return null; }
}
// Le sujet : { id (ou null si pas sûre), p, top: [[id, p]…], vec, ms }.
export async function iaSujet(text, kw) {
  if (st !== 'ready') return null;
  try {
    const t0 = performance.now();
    const vec = await enc(mod.prep(text));
    const r = mod.classify(bank, vec, Object.fromEntries(kw || []));
    r.vec = vec; r.ms = Math.round(performance.now() - t0);
    return r;
  } catch (e) { console.error(e); return null; }
}

// Démarrage discret : déjà téléchargée = on la charge ; pas encore = seulement en Wi-Fi (sauf si coupée dans les réglages).
export function iaWarm() {
  if (!iaPossible()) {
    // Libère la place prise par un ancien téléchargement (environ 435 Mo), une seule fois.
    if (!cfg().libere) { cfg().libere = Date.now(); cfg().pret = 0; save(); try { if (typeof caches !== 'undefined') caches.delete(IA_CACHE); } catch { /* rien */ } }
    return;
  }
  if (cfg().non) return;
  setTimeout(() => { if (st === 'off' && (cfg().pret || enWifi())) iaStart(); }, 4000);
}
export async function iaRetirer() {
  try { if (typeof caches !== 'undefined') await caches.delete(IA_CACHE); } catch { /* rien */ }
  cfg().pret = 0; cfg().non = true; save();
  st = 'off'; enc = null; bank = null; loading = null; tell();
}
