// Moteur de Lou (sans internet) : le modèle bge-m3 transforme une phrase en 1024 nombres qui résument son sens.
// Deux phrases qui veulent dire la même chose donnent des nombres proches, même avec d'autres mots ou des fautes.
// Lou s'en sert seulement pour COMPRENDRE (le sujet de la question, le document dont elle parle) : les réponses
// viennent toujours de son carnet. Ce fichier ne dépend que de onnxruntime : il sert dans le téléphone et sur le PC.
import { encode } from './tok.js';

// Petites fautes et abréviations courantes, remises en clair (le modèle les connaît mal).
const ABR = { rdv: 'rendez-vous', rdvs: 'rendez-vous', rv: 'rendez-vous', doc: 'document', docs: 'documents', dr: 'docteur', doc_: 'docteur', toubib: 'médecin', medoc: 'médicament', medocs: 'médicaments', pk: 'pourquoi', pq: 'pourquoi', pourkoi: 'pourquoi', koi: 'quoi', kwa: 'quoi', qd: 'quand', kan: 'quand', cmt: 'comment', koman: 'comment', stp: "s'il te plaît", svp: "s'il vous plaît", jai: "j'ai", chui: 'je suis', jsuis: 'je suis', cest: "c'est", ya: 'il y a', bcp: 'beaucoup', tjr: 'toujours', tjrs: 'toujours', mtn: 'maintenant', auj: "aujourd'hui", ajd: "aujourd'hui", aujd: "aujourd'hui", cb: 'combien', cmb: 'combien', pr: 'pour', ds: 'dans', ac: 'avec', avc: 'avec', tt: 'tout', bjr: 'bonjour', slt: 'salut', ske: 'ce que', keske: "qu'est-ce que", kesk: "qu'est-ce que", quesque: "qu'est-ce que", quesqu: "qu'est-ce qu'" };
export function prep(s) {
  return String(s || '').toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}'%?!.,\- ]+/gu, ' ')
    .split(/\s+/).filter(Boolean).map((w) => (w in ABR ? ABR[w] : w)).join(' ');
}

// bge-m3 : le premier élément (CLS) résume la phrase, puis on le ramène à une longueur de 1.
export async function makeEncoder(ort, V, model, max = 96) {
  const sess = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  const names = sess.inputNames;
  return async function embed(text) {
    const ids = encode(V, text, max);
    const n = ids.length;
    const big = (a) => new ort.Tensor('int64', BigInt64Array.from(a, (x) => BigInt(x)), [1, n]);
    const feeds = {};
    if (names.includes('input_ids')) feeds.input_ids = big(ids);
    if (names.includes('attention_mask')) feeds.attention_mask = big(ids.map(() => 1));
    if (names.includes('token_type_ids')) feeds.token_type_ids = big(ids.map(() => 0));
    const res = await sess.run(feeds);
    const t = res[sess.outputNames[0]];
    const H = t.dims[t.dims.length - 1], d = t.data, v = new Float32Array(H);
    for (let j = 0; j < H; j++) v[j] = d[j];
    let s = 0;
    for (let j = 0; j < H; j++) s += v[j] * v[j];
    s = Math.sqrt(s) || 1;
    for (let j = 0; j < H; j++) v[j] /= s;
    return v;
  };
}
export const cos = (a, b) => { let s = 0; for (let j = 0; j < a.length; j++) s += a[j] * b[j]; return s; };

// sujets.bin (fabriqué sur le PC par sante-ia/fabriquer.mjs à partir d'exemples.txt) : un petit classifieur appris
// sur les phrases d'exemple. Format : C, D, longueur des noms, noms (JSON), puis b (C) et W (C x D) en float32.
export function loadBank(buf) {
  const dv = new DataView(buf);
  const C = dv.getUint32(0, true), D = dv.getUint32(4, true), L = dv.getUint32(8, true);
  const ids = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 12, L)));
  let o = 12 + L; o += (4 - (o % 4)) % 4;
  const b = new Float32Array(buf.slice(o, o + C * 4)); o += C * 4;
  const W = new Float32Array(buf.slice(o, o + C * D * 4));
  return { ids, C, D, b, W };
}
export const SURE = 0.5;
// Probabilité de chaque sujet. bonus = { sujet: points } donnés par les mots-clés (comprendre.js) : ils aident
// quand l'IA hésite. L'IA seule d'abord : si elle est sûre à 0,6, les mots-clés ne comptent pas.
export function classify(bank, q, bonus = {}, k = 0.8) {
  const r = raw(bank, q, {}, 0);
  return r.p >= 0.6 || !k ? r : raw(bank, q, bonus, k);
}
function raw(bank, q, bonus, k) {
  const { C, D, W, b, ids } = bank, z = new Float64Array(C);
  let m = -1e9;
  for (let c = 0; c < C; c++) {
    let s = b[c] + Math.min(bonus[ids[c]] || 0, 8) * k;
    for (let j = 0; j < D; j++) s += W[c * D + j] * q[j];
    z[c] = s; if (s > m) m = s;
  }
  let S = 0;
  for (let c = 0; c < C; c++) { z[c] = Math.exp(z[c] - m); S += z[c]; }
  const top = ids.map((id, c) => [id, z[c] / S]).sort((x, y) => y[1] - x[1]).slice(0, 3);
  return { id: top[0][1] >= SURE ? top[0][0] : null, p: top[0][1], top };
}
