// Lou, l'assistante du carnet (version 9) : elle lui pose une question, Lou répond À PARTIR DE SON CARNET
// (documents, rendez-vous, médecins, notes, lexique). Lou n'invente jamais rien de médical : quand elle ne sait pas,
// elle le dit, propose de demander au médecin, et garde la question pour que son fils l'aide à mieux comprendre.
// Carnet des incompréhensions : state.incompris = [{ id, at, q, cas, sujet, p, top, choix }] (partagé et chiffré
// avec le carnet ; lu sur le PC par « node carnet-pc.mjs incompris »).
import { state, save } from './store.js';
import { esc, nl, ic, uid, cap, fmtDate, today, dans, head, go, toast, ecouter, ACTIONS, FORMS } from './ui.js';
import { lou } from './illus.js';
import { expliquer } from './mots.js';
import { motsCles, documentsPour, medecinsPour, maladiesPour, motsDuLexique, motDemande, quandDit, clair } from './comprendre.js';
import { iaSujet, iaVecteur, iaPrete, iaState, iaOn, iaStart, iaWarm, enWifi, iaPossible } from './ia.js';
import { prochainRdv, titreRdv, quand, cmp, medecinDe } from './rdv.js';
import { bilan, phraseBilan, SOUL_TXT, rappelsActifs } from './suivi.js';
import { proches } from './urgence.js';

const NOM = 'Lou';
// La conversation reste le temps de l'utilisation (pas enregistrée) : revenir d'un document la retrouve.
let fil = [], ctx = {}, dernier = 0;
const MAX_LOG = 150;
const ilYa = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
const prenom = () => state.identite.prenom || '';

// ---------- Questions toutes prêtes ----------
const PRETES = [
  ['rdv', 'Mon prochain rendez-vous'], ['trouver', 'Où est un document ?'], ['resumeDernier', 'Résume mon dernier document'],
  ['bilan', 'Comment j’ai été ce mois-ci ?'], ['medicaments', 'Mes médicaments'], ['soulage', 'Qu’est-ce qui me soulage ?'],
];
const TITRES = {
  trouver: 'Trouver un document', resume: 'Le résumé d’un document', expliquer: 'Expliquer un mot', pourquoi: 'Pourquoi j’ai ça ?',
  rdv: 'Mon prochain rendez-vous', medecindit: 'Ce qu’a dit le médecin', appeler: 'Appeler un médecin', adresse: 'L’adresse de mon rendez-vous',
  medicaments: 'Mes médicaments', maladies: 'Mes maladies', bilan: 'Comment j’ai été ce mois-ci', soulage: 'Ce qui me soulage',
  noter: 'Noter ma journée', malaise: 'Noter un malaise', grave: 'Est-ce que c’est grave ?', urgence: 'J’ai besoin d’aide tout de suite',
  question: 'Ajouter une question pour le médecin', rappels: 'Ce que je ne dois pas oublier', histoire: 'Mon histoire', fiche: 'Ma fiche',
  moral: 'Ça ne va pas', respirer: 'Respirer un moment', demarches: 'Mes démarches', aide: 'Ce que tu sais faire',
};

// ---------- Écran ----------
export function viewLou() {
  if (Date.now() - dernier > 30 * 60000) { fil = []; ctx = {}; }
  if (!state.reglages.louVu) { state.reglages.louVu = Date.now(); save(); }
  iaWarm();
  return {
    html: head(NOM + ', votre assistante', '#') + `
    <div class="lou-tete">${lou('lou-g')}<div><p class="lou-dit">${esc(bonjour())}</p><p class="aide">Je réponds avec ce qu’il y a dans votre carnet. Pour tout ce qui est médical, c’est votre médecin qui sait.</p></div></div>
    <div id="fil" class="fil" aria-live="polite">${fil.map(bulle).join('')}</div>
    <div id="lou-pretes">${pretes()}</div>
    <form data-form="lou" class="lou-champ" autocomplete="off"><input name="q" id="lou-q" type="text" enterkeyhint="send" placeholder="Écrivez votre question…" aria-label="Votre question" autocapitalize="sentences">
      <button class="btn btn-main lou-envoi" type="submit" aria-label="Envoyer">${ic('chev')}</button></form>
    <p class="aide dicter">${ic('micro')} Pas envie d’écrire ? Touchez le micro du clavier et parlez.</p>`,
    apres: () => { const f = document.getElementById('fil'); if (fil.length) f?.lastElementChild?.scrollIntoView({ block: 'start' }); },
  };
}
const bonjour = () => {
  const h = new Date().getHours(), p = prenom() ? ' ' + prenom() : '';
  return `${h < 5 || h >= 19 ? 'Bonsoir' : 'Bonjour'}${p}, je suis ${NOM}. Que voulez-vous savoir ?`;
};
const pretes = () => `<p class="aide">Touchez une question, ou écrivez la vôtre :</p><div class="puces lou-puces">${PRETES.map(([k, t]) => `<button class="puce" data-act="louPrete" data-k="${k}">${esc(t)}</button>`).join('')}</div>`;

// Une bulle : { de: 'elle' | 'lou', txt (texte lu à voix haute), html, btn: [html], pasCa: id du carnet, pense }
function bulle(m) {
  if (m.de === 'elle') return `<div class="msg elle"><p>${esc(m.txt)}</p></div>`;
  if (m.pense) return `<div class="msg lou pense">${lou('lou-p pense')}<div class="b"><span class="points"><i></i><i></i><i></i></span></div></div>`;
  return `<div class="msg lou" id="${m.id}">${lou('lou-p' + (m.joie ? ' joie' : ''))}<div class="b"><div class="txt">${m.html}</div>
    ${m.btn?.length ? `<div class="lou-btns">${m.btn.join('')}</div>` : ''}
    <div class="lou-bas">${ecouter('#' + m.id + ' .txt')}${m.pasCa ? `<button class="lien-petit" data-act="louPasCa" data-q="${esc(m.pasCa.q)}" data-s="${esc(m.pasCa.sujet || '')}">Ce n’est pas ce que je voulais</button>` : ''}</div></div></div>`;
}
function afficherFil() {
  const f = document.getElementById('fil');
  if (!f) return;
  f.innerHTML = fil.map(bulle).join('');
  const p = document.getElementById('lou-pretes');
  if (p) p.innerHTML = fil.length ? '' : pretes();
  const der = f.lastElementChild;
  if (der) der.scrollIntoView({ block: der.classList.contains('elle') ? 'end' : 'start', behavior: 'smooth' });
}

FORMS.lou = (f, fd) => {
  const q = String(fd.get('q') || '').trim();
  if (!q) return;
  f.reset();
  document.activeElement?.blur?.(); // ferme le clavier pour qu'elle voie la réponse
  demander(q);
};
ACTIONS.louPrete = el => {
  const k = el.dataset.k;
  if (k === 'resumeDernier') return demander('Résume mon dernier document', { sujet: 'resume', dernier: true });
  demander(TITRES[k] || el.textContent, { sujet: k });
};
// « Tu vouliez dire… » : le bouton choisi est noté dans le carnet (c'était la bonne réponse).
ACTIONS.louChoix = el => {
  const e = (state.incompris || []).find(x => x.id === el.dataset.log);
  if (e) { e.choix = el.dataset.k; save(); }
  repondreA(el.dataset.q, { sujet: el.dataset.k }, TITRES[el.dataset.k]);
};
ACTIONS.louPasCa = el => {
  const q = el.dataset.q || '';
  const id = noter('pas-ca', q, { sujet: el.dataset.s });
  el.remove();
  ajouter({ html: `<p>Pardon. Dites-le-moi avec d’autres mots, ou choisissez :</p>`, txt: 'Pardon. Dites-le-moi avec d’autres mots, ou choisissez.', btn: choixSujets(q, id) });
};
ACTIONS.louDoc = el => { ctx.doc = el.dataset.id; go('#doc/' + el.dataset.id); };
ACTIONS.louResume = el => repondreA('Résume-le-moi', { sujet: 'resume', doc: el.dataset.id }, 'Résume-le-moi');
ACTIONS.louQuestion = el => {
  const t = el.dataset.q, r = el.dataset.rdv && state.rdv.find(x => x.id === el.dataset.rdv);
  if (r) { r.questions.push({ t, ok: false }); save(); ajouter({ html: `<p>C’est noté. Je l’ai ajoutée à votre rendez-vous ${esc(titreRdv(r))} du ${esc(fmtDate(r.date, { sansAnnee: true }))}.</p>`, txt: 'C’est noté.', btn: [btnGo('Voir mes questions', '#rdv/' + r.id, 'cal')], joie: true }); }
  else { state.rappels.push({ id: uid(), quoi: 'Demander au médecin : ' + t, quand: '', fait: false }); save(); ajouter({ html: '<p>C’est noté dans « À ne pas oublier ». Vous la retrouverez au prochain rendez-vous.</p>', txt: 'C’est noté.', btn: [btnGo('À ne pas oublier', '#rappels', 'cloche')], joie: true }); }
  el.closest('.lou-btns')?.remove();
};

function ajouter(m) {
  m.id = m.id || 'm' + uid();
  const i = fil.findIndex(x => x.pense);
  if (i >= 0) fil.splice(i, 1);
  fil.push(m);
  if (fil.length > 40) fil.splice(0, fil.length - 40);
  dernier = Date.now();
  afficherFil();
}
async function demander(q, force = null) {
  fil.push({ de: 'elle', txt: q });
  repondreA(q, force);
}
async function repondreA(q, force, montre) {
  if (montre) fil.push({ de: 'elle', txt: montre });
  fil.push({ pense: true });
  afficherFil();
  const t0 = Date.now();
  let r;
  try { r = await repondre(q, force || {}); }
  catch (e) { console.error(e); noter('erreur', q, { err: String(e?.message || e).slice(0, 120) }); r = { html: '<p>Oups, je me suis embrouillée. Pouvez-vous reposer la question autrement ?</p>', txt: 'Oups, je me suis embrouillée.' }; }
  const att = 650 - (Date.now() - t0);
  if (att > 0) await new Promise(res => setTimeout(res, att));
  ajouter(r);
}

// ---------- Carnet des incompréhensions ----------
function noter(cas, q, info = {}) {
  const L = state.incompris || (state.incompris = []);
  const e = { id: uid(), at: new Date().toISOString().slice(0, 16), q: String(q || '').slice(0, 240), cas };
  for (const [k, v] of Object.entries(info)) if (v != null && v !== '') e[k] = v;
  L.push(e);
  if (L.length > MAX_LOG) L.splice(0, L.length - MAX_LOG);
  save();
  return e.id;
}

// ---------- Comprendre ----------
const btnGo = (t, h, i = 'chev') => `<button class="btn btn-line" data-go="${esc(h)}">${ic(i)} ${esc(t)}</button>`;
const btnTel = (t, n) => `<a class="btn btn-main" href="tel:${esc(String(n).replace(/[^\d+]/g, ''))}">${ic('phone')} ${esc(t)}</a>`;
const btnAct = (t, act, data = {}, i = 'chev', cls = 'btn-line') => `<button class="btn ${cls}" data-act="${act}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}>${ic(i)} ${esc(t)}</button>`;
const choixSujets = (q, logId, liste) => {
  const ks = liste?.length ? liste : ['trouver', 'resume', 'rdv', 'expliquer', 'bilan', 'question'];
  return ks.slice(0, 4).map(k => `<button class="btn btn-line" data-act="louChoix" data-k="${k}" data-q="${esc(q)}" data-log="${logId}">${esc(TITRES[k])}</button>`);
};
let vecs = null; // vecteurs des documents : { id: Float32Array }
async function vecteursDocs() {
  if (!iaPrete()) return null;
  if (!vecs) vecs = {};
  let gard = {};
  try { gard = JSON.parse(localStorage.getItem('carnet-sante.vec') || '{}'); } catch { gard = {}; }
  let change = false;
  for (const d of state.documents) {
    const txt = [d.titre, d.type, d.date?.slice(0, 4), (d.resume || '').slice(0, 220)].filter(Boolean).join('. ');
    const h = String(txt.length) + ':' + txt.slice(0, 40);
    if (vecs[d.id]?.h === h) continue;
    if (gard[d.id]?.h === h) { const b = Uint8Array.from(atob(gard[d.id].v), c => c.charCodeAt(0)); vecs[d.id] = { h, v: Float32Array.from(new Int16Array(b.buffer), x => x / 32000) }; continue; }
    const v = await iaVecteur(txt);
    if (!v) return null;
    vecs[d.id] = { h, v };
    const i16 = Int16Array.from(v, x => Math.max(-32000, Math.min(32000, Math.round(x * 32000)))), b = new Uint8Array(i16.buffer);
    let s = ''; for (const c of b) s += String.fromCharCode(c);
    gard[d.id] = { h, v: btoa(s) }; change = true;
  }
  if (change) { for (const k of Object.keys(gard)) if (!state.documents.some(d => d.id === k)) delete gard[k]; try { localStorage.setItem('carnet-sante.vec', JSON.stringify(gard)); } catch { /* plein */ } }
  return Object.fromEntries(Object.entries(vecs).map(([k, x]) => [k, x.v]));
}
// Prépare les documents dès que l'IA est prête (en fond, pour que la première question soit rapide).
iaOn(() => { if (iaPrete()) setTimeout(() => vecteursDocs().catch(() => {}), 1500); });

async function repondre(q, force) {
  const kw = motsCles(q);
  const ia = force.sujet ? null : await iaSujet(q, kw);
  let sujet = force.sujet || ia?.id || null;
  if (!sujet && !ia && kw.length && (kw[0][1] >= 3 || (kw[0][1] >= 2 && (!kw[1] || kw[1][1] < kw[0][1])))) sujet = kw[0][0];
  const dv = ia?.vec ? await vecteursDocs() : null;
  const docs = force.doc ? [[state.documents.find(d => d.id === force.doc), 9]].filter(x => x[0]) : documentsPour(q, ia?.vec, dv || {});
  const meds = medecinsPour(q), lex = motsDuLexique(q);
  // Sans sujet clair, ce dont elle parle peut suffire : un document, un médecin, un mot.
  if (!sujet && docs.length && docs[0][1] >= (lex.length ? 2 : 3)) sujet = 'trouver';
  if (!sujet && meds.length && clair(q).split(' ').length <= 5) sujet = 'medecin';
  if (!sujet && lex.length && clair(q).split(' ').length <= 4) sujet = 'expliquer';
  // Suites de conversation : « et son adresse ? », « résume-le ».
  const frais = Date.now() - (ctx.at || 0) < 10 * 60000;
  const e = { q, docs, meds, lex, ia, kw, frais, dernier: force.dernier };
  const info = { sujet, p: ia ? Math.round(ia.p * 100) / 100 : null, top: ia ? ia.top.map(([k, p]) => k + ' ' + p.toFixed(2)).join(', ') : kw.slice(0, 3).map(([k, p]) => k + ' ' + p).join(', '), ms: ia?.ms };
  if (!sujet || sujet === 'off') {
    const id = noter(sujet === 'off' ? 'hors-sujet' : 'pas-compris', q, info);
    if (sujet === 'off') return { html: `<p>Je suis seulement l’assistante de votre carnet santé : je connais vos documents, vos rendez-vous, vos médecins et vos notes. Pour le reste, je ne peux pas vous aider.</p>`, txt: 'Je suis seulement l’assistante de votre carnet santé.', btn: choixSujets(q, id, ['aide']) };
    const proposes = ia ? ia.top.map(([k]) => k).filter(k => TITRES[k]) : kw.map(([k]) => k).filter(k => TITRES[k]);
    return { html: `<p>Je n’ai pas bien compris, pardon. Vous vouliez dire :</p>`, txt: 'Je n’ai pas bien compris, pardon. Vous vouliez dire :', btn: choixSujets(q, id, [...new Set([...proposes, 'trouver', 'rdv', 'expliquer'])]) };
  }
  const r = (REP[sujet] || REP.aide)(e);
  ctx.sujet = sujet; ctx.at = Date.now();
  // Seuls les ratés vont dans le carnet des incompréhensions (pas les questions bien comprises).
  if (r.log && !['pourquoi', 'grave'].includes(r.log)) noter(r.log, q, Object.assign(info, r.logInfo || {}));
  else if (ia && ia.p < 0.75 && !force.sujet) noter('hesite', q, info); // à vérifier : Lou n'était pas tout à fait sûre
  r.pasCa = { q, sujet };
  return r;
}

// ---------- Réponses ----------
const docLigne = d => [d.type, fmtDate(d.date)].filter(Boolean).join(' · ');
const docBtn = d => `<button class="row doc-lou" data-act="louDoc" data-id="${d.id}">${ic('doc')}<span class="grow"><span class="t">${esc(d.titre)}</span><span class="s">${esc(docLigne(d))}</span></span>${ic('chev', 'chev')}</button>`;
const phrase = s => { const p = String(s || '').split(/(?<=[.!?])\s+/)[0]; return p.length > 180 ? p.slice(0, 177) + '…' : p; };
// Le document voulu : le mieux classé, ou celui dont on parlait juste avant, ou le plus récent si elle dit « dernier ».
function leDoc(e) {
  if (e.dernier) { const l = [...state.documents].sort((a, b) => (b.date || '').localeCompare(a.date || '')); return l.find(d => d.resume?.trim()) || l[0]; }
  if (e.docs.length && (e.docs.length === 1 || e.docs[0][1] >= e.docs[1][1] + 1.5)) return e.docs[0][0];
  if (!e.docs.length && e.frais && ctx.doc) return state.documents.find(d => d.id === ctx.doc);
  return null;
}
function leMedecin(e) {
  if (e.meds.length) return e.meds[0];
  if (e.frais && ctx.med) return state.medecins.find(m => m.id === ctx.med);
  return null;
}
const futurs = () => state.rdv.filter(r => r.date >= today()).sort(cmp);
const rdvLigne = r => `${quand(r).replace(/^\p{Lu}/u, c => c.toLowerCase())}${r.lieu ? ', ' + r.lieu : ''}`;
const questionTexte = q => { const t = String(q).trim().replace(/\s+/g, ' '); return cap(t.endsWith('?') ? t : t + ' ?'); };
function btnQuestion(q, med) {
  const r = (med && futurs().find(x => medecinDe(x)?.id === med.id)) || prochainRdv();
  return btnAct(r ? `Ajouter à mon rendez-vous du ${fmtDate(r.date, { sansAnnee: true })}` : 'La noter pour le médecin', 'louQuestion', { q: questionTexte(q), rdv: r?.id || '' }, 'plus');
}
const appel15 = () => `<a class="btn btn-rouge" href="tel:15">${ic('phone')} Appeler le 15</a>`;

const REP = {
  trouver(e) {
    const d = leDoc(e);
    if (d) {
      ctx.doc = d.id;
      const m = e.lex.find(x => clair(d.titre).includes(clair(x.mot)));
      return { html: `<p>Voici « ${esc(d.titre)} »${d.date ? ', du ' + esc(fmtDate(d.date)) : ''}.</p>${m ? `<p class="s">${esc(m.titre)} : ${esc(m.texte.charAt(0).toLowerCase() + m.texte.slice(1))}</p>` : ''}`, txt: `Voici ${d.titre}.`, btn: [btnAct('Ouvrir le document', 'louDoc', { id: d.id }, 'doc', 'btn-main'), d.resume ? btnAct('Me le résumer', 'louResume', { id: d.id }, 'son') : ''].filter(Boolean) };
    }
    if (e.docs.length) {
      const l = e.docs.slice(0, 4).map(([x]) => x);
      return { html: `<p>J’ai trouvé ${l.length} documents qui peuvent correspondre. Lequel ?</p><div class="list">${l.map(docBtn).join('')}</div>`, txt: `J’ai trouvé ${l.length} documents qui peuvent correspondre.` };
    }
    if (!state.documents.length) return { html: '<p>Il n’y a pas encore de document dans votre carnet.</p>', txt: 'Il n’y a pas encore de document dans votre carnet.', btn: [btnGo('Mes documents', '#docs', 'doc')] };
    const vague = e.q && clair(e.q).split(' ').filter(w => w.length > 3).length <= 2;
    return { html: `<p>${vague ? 'Tous vos documents sont rangés dans « Mes documents ».' : 'Je n’ai pas trouvé ce document dans votre carnet. Il n’a peut-être pas encore été pris en photo.'}</p>`, txt: 'Je n’ai pas trouvé ce document.', btn: [btnGo('Voir tous mes documents', '#docs', 'doc')], log: vague ? null : 'pas-trouve' };
  },
  resume(e) {
    const d = leDoc(e);
    if (!d) {
      if (e.lex.length) return REP.expliquer(e);
      const r = REP.trouver(e);
      return e.docs.length ? r : Object.assign(r, { log: 'pas-trouve' });
    }
    ctx.doc = d.id;
    if (!d.resume?.trim()) return { html: `<p>« ${esc(d.titre)} » n’a pas encore de résumé. Je l’ai noté pour votre fils : il pourra le préparer et vous l’envoyer dans le carnet.</p>`, txt: `${d.titre} n’a pas encore de résumé. Je l’ai noté pour votre fils.`, btn: [btnAct('Ouvrir le document', 'louDoc', { id: d.id }, 'doc')], log: 'resume-manquant', logInfo: { doc: d.titre } };
    return { html: `<p><b>${esc(d.titre)}</b>${d.date ? ` <span class="s">(${esc(fmtDate(d.date))})</span>` : ''}</p><p>${expliquer(d.resume)}</p><p class="aide">Touchez un mot souligné pour son explication.</p>`, txt: `${d.titre}. ${d.resume}`, btn: [btnAct('Ouvrir le document', 'louDoc', { id: d.id }, 'doc')] };
  },
  expliquer(e) {
    const m = e.lex[0];
    if (m) {
      const ou = state.documents.filter(d => clair([d.titre, d.resume].join(' ')).includes(clair(m.mot))).slice(0, 2);
      return { html: `<p><b>${esc(m.titre)}</b></p><p>${esc(m.texte)}</p>${ou.length ? `<p class="s">Ce mot apparaît dans :</p><div class="list">${ou.map(docBtn).join('')}</div>` : ''}`, txt: `${m.titre}. ${m.texte}` };
    }
    const d = leDoc(e);
    if (d && d.resume && e.kw.some(([k]) => k === 'resume')) return REP.resume(e);
    const w = motDemande(e.q);
    return { html: `<p>Je ne connais pas encore ${w ? `le mot « ${esc(w)} »` : 'ce mot'}. Je l’ai noté pour que votre fils l’ajoute à mes explications.</p><p>En attendant, votre médecin ou votre pharmacien peut vous l’expliquer.</p>`, txt: 'Je ne connais pas encore ce mot. Je l’ai noté pour votre fils.', btn: [btnQuestion(w ? `Que veut dire « ${w} »` : e.q)], log: 'mot-inconnu', logInfo: { mot: w } };
  },
  pourquoi(e) {
    const mal = maladiesPour(e.q)[0] || state.maladies.find(x => e.lex.some(l => clair(x.nom).includes(clair(l.mot))));
    const med = leMedecin(e);
    if (mal) {
      const docs = state.documents.filter(d => d.maladie === mal.id && d.resume).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 2);
      const l = [mal.notes?.trim() && `<p>${nl(mal.notes)}</p>`, ...docs.map(d => `<p>D’après « ${esc(d.titre)} »${d.date ? ` (${esc(fmtDate(d.date, { sansAnnee: false }))})` : ''} : ${expliquer(phrase(d.resume))}</p>`)].filter(Boolean);
      return { html: `<p>Voici ce que dit votre carnet sur <b>${esc(mal.nom)}</b>${mal.depuis ? ` (depuis ${esc(mal.depuis)})` : ''} :</p>${l.join('') || '<p>Rien de plus n’est écrit pour l’instant.</p>'}<p>Pour savoir pourquoi, chez vous, seul votre médecin peut répondre${mal.suivi ? ` (${esc(mal.suivi)})` : ''}.</p>`, txt: `Voici ce que dit votre carnet sur ${mal.nom}. Pour savoir pourquoi, seul votre médecin peut répondre.`, btn: [btnQuestion(e.q, med)], log: 'pourquoi', logInfo: { maladie: mal.nom } };
    }
    return { html: '<p>Je ne peux pas le savoir, et je ne veux pas vous dire n’importe quoi : seul un médecin peut répondre, en vous examinant.</p><p>Voulez-vous garder cette question pour votre prochain rendez-vous ?</p>', txt: 'Je ne peux pas le savoir : seul un médecin peut répondre. Voulez-vous garder cette question pour votre prochain rendez-vous ?', btn: [btnQuestion(e.q, med)], log: 'pourquoi' };
  },
  rdv(e) {
    const med = leMedecin(e), l = futurs().filter(r => !med || medecinDe(r)?.id === med.id);
    if (!l.length) return { html: `<p>${med ? `Aucun rendez-vous n’est prévu avec ${esc(med.nom)} dans votre carnet.` : 'Aucun rendez-vous n’est prévu dans votre carnet.'}</p>`, txt: 'Aucun rendez-vous n’est prévu.', btn: [btnGo('Ajouter un rendez-vous', med ? '#rdvedit/nouveau/' + encodeURIComponent([med.nom, med.specialite].filter(Boolean).join(', ')) : '#rdvedit/nouveau', 'plus')] };
    const r = l[0], m = medecinDe(r);
    if (m) ctx.med = m.id;
    const ensuite = l.slice(1, 3);
    return { html: `<p>Votre prochain rendez-vous${med ? ' avec ' + esc(med.nom) : ''} : <b>${esc(titreRdv(r))}</b>, ${esc(dans(r.date).toLowerCase() || '')}${dans(r.date) ? ', ' : ''}${esc(rdvLigne(r))}.</p>${ensuite.length ? `<p class="s">Ensuite : ${ensuite.map(x => esc(titreRdv(x) + ', ' + fmtDate(x.date, { jour: true, sansAnnee: true }))).join(' ; ')}.</p>` : ''}`,
      txt: `Votre prochain rendez-vous : ${titreRdv(r)}, ${quand(r)}.`, btn: [btnGo('Voir le rendez-vous', '#rdv/' + r.id, 'cal'), m?.tel ? btnTel('Appeler', m.tel) : ''].filter(Boolean) };
  },
  medecindit(e) {
    const med = leMedecin(e);
    const passes = state.rdv.filter(r => r.date <= today() && (!med || medecinDe(r)?.id === med.id)).sort(cmp).reverse();
    const r = passes.find(x => (x.cr || '').trim()) || null, dernier = passes[0];
    const nomMed = med ? clair(med.nom).replace(/\b(docteur|dr)\b/g, '').trim().split(' ').pop() : '';
    const doc = nomMed ? state.documents.filter(d => d.resume && clair(d.titre + ' ' + d.resume).includes(nomMed)).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0] : null;
    const parts = [];
    if (r) parts.push(`<p>Après votre rendez-vous du ${esc(fmtDate(r.date))} (${esc(titreRdv(r))}), vous avez noté :</p><p class="cite">${expliquer(r.cr)}</p>`);
    if (doc) parts.push(`<p>Il y a aussi « ${esc(doc.titre)} »${doc.date ? ` du ${esc(fmtDate(doc.date))}` : ''} : ${expliquer(phrase(doc.resume))}</p>`);
    if (!parts.length) return { html: `<p>Vous n’avez rien noté après ${dernier ? `votre rendez-vous du ${esc(fmtDate(dernier.date))}` : 'vos rendez-vous'}${med ? ' avec ' + esc(med.nom) : ''}.</p>`, txt: 'Vous n’avez rien noté après ce rendez-vous.', btn: dernier ? [btnGo('Le noter maintenant', '#rdv/' + dernier.id, 'edit')] : [], log: 'pas-trouve' };
    return { html: parts.join(''), txt: r ? `Vous avez noté : ${r.cr}` : `${doc.titre} : ${phrase(doc.resume)}`, btn: [r ? btnGo('Voir le rendez-vous', '#rdv/' + r.id, 'cal') : '', doc ? btnAct('Ouvrir le document', 'louDoc', { id: doc.id }, 'doc') : ''].filter(Boolean) };
  },
  appeler(e) {
    const t = clair(e.q);
    if (/\b(fils|fille|mari|sœur|soeur|frere|famille|proche)\b/.test(t) && proches().length) {
      return { html: '<p>Voici les personnes à prévenir de votre carnet :</p>', txt: 'Voici les personnes à prévenir.', btn: proches().map(p => btnTel(`Appeler ${p.nom}`, p.tel)) };
    }
    const med = leMedecin(e);
    if (med) {
      ctx.med = med.id;
      if (!med.tel) return { html: `<p>Je n’ai pas le numéro de ${esc(med.nom)} dans votre carnet.</p>`, txt: `Je n’ai pas le numéro de ${med.nom}.`, btn: [btnGo('Ajouter son numéro', '#item/medecins/' + med.id, 'edit')] };
      return { html: `<p><b>${esc(med.nom)}</b>${med.specialite ? ', ' + esc(med.specialite) : ''} : ${esc(med.tel)}</p>`, txt: `${med.nom} : ${med.tel}`, btn: [btnTel(`Appeler ${med.nom}`, med.tel)] };
    }
    const avec = state.medecins.filter(m => m.tel);
    if (!avec.length) return { html: '<p>Il n’y a pas encore de numéro de médecin dans votre carnet.</p>', txt: 'Il n’y a pas encore de numéro de médecin.', btn: [btnGo('Mes médecins', '#medecins', 'medecin')] };
    return { html: '<p>Lequel voulez-vous appeler ?</p>', txt: 'Lequel voulez-vous appeler ?', btn: avec.slice(0, 6).map(m => `<a class="btn btn-line" href="tel:${esc(m.tel.replace(/[^\d+]/g, ''))}">${ic('phone')} ${esc(m.nom)}${m.specialite ? ` <span class="s">${esc(m.specialite)}</span>` : ''}</a>`) };
  },
  adresse(e) {
    const med = leMedecin(e);
    const r = futurs().find(x => !med || medecinDe(x)?.id === med.id);
    const lieu = (med && med.adresse) || r?.lieu || (r && medecinDe(r)?.adresse) || '';
    const qui = med ? med.nom : r ? titreRdv(r) : '';
    if (!lieu) return { html: `<p>Je n’ai pas d’adresse${qui ? ' pour ' + esc(qui) : ''} dans votre carnet.</p>`, txt: 'Je n’ai pas cette adresse.', btn: [med ? btnGo('Ajouter l’adresse', '#item/medecins/' + med.id, 'edit') : btnGo('Mes médecins', '#medecins', 'medecin')] };
    return { html: `<p>${qui ? `<b>${esc(qui)}</b> : ` : ''}${nl(lieu)}</p>${r && !med ? `<p class="s">C’est pour votre rendez-vous ${esc(quand(r).toLowerCase())}.</p>` : ''}`, txt: `${qui} : ${lieu}`, btn: [`<a class="btn btn-main" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lieu)}" target="_blank" rel="noopener">${ic('lieu')} Y aller</a>`] };
  },
  medecin(e) {
    const m = e.meds[0]; ctx.med = m.id;
    const r = futurs().find(x => medecinDe(x)?.id === m.id);
    return { html: `<p><b>${esc(m.nom)}</b>${m.specialite ? ', ' + esc(m.specialite) : ''}</p>${m.adresse ? `<p class="s">${nl(m.adresse)}</p>` : ''}${r ? `<p>Prochain rendez-vous : ${esc(quand(r))}.</p>` : ''}`, txt: `${m.nom}${r ? '. Prochain rendez-vous : ' + quand(r) : ''}`, btn: [m.tel ? btnTel('Appeler', m.tel) : '', r ? btnGo('Le rendez-vous', '#rdv/' + r.id, 'cal') : ''].filter(Boolean) };
  },
  medicaments() {
    const l = state.traitements;
    if (!l.length) return { html: '<p>Votre carnet n’indique aucun médicament en ce moment.</p>', txt: 'Votre carnet n’indique aucun médicament en ce moment.', btn: [btnGo('Ma fiche', '#fiche', 'fiche')] };
    return { html: `<p>Dans votre carnet :</p><ul class="bref">${l.map(t => `<li><b>${esc([t.nom, t.dose].filter(Boolean).join(' '))}</b>${t.quand ? ', ' + esc(t.quand) : ''}${t.pour ? ` <span class="s">(pour ${esc(t.pour)})</span>` : ''}</li>`).join('')}</ul><p class="aide">En cas de doute sur une dose, demandez à votre pharmacien.</p>`, txt: 'Dans votre carnet : ' + l.map(t => [t.nom, t.dose, t.quand].filter(Boolean).join(' ')).join(', '), btn: [btnGo('Ma fiche', '#fiche', 'fiche')] };
  },
  maladies() {
    const l = state.maladies;
    if (!l.length) return { html: '<p>Aucune maladie n’est encore écrite dans votre fiche.</p>', txt: 'Aucune maladie n’est encore écrite dans votre fiche.', btn: [btnGo('Ma fiche', '#fiche', 'fiche')] };
    return { html: `<p>Dans votre fiche :</p><ul class="bref">${l.map(m => `<li>${expliquer(m.nom)}${m.depuis ? ` <span class="s">depuis ${esc(m.depuis)}</span>` : ''}</li>`).join('')}</ul><p class="aide">Touchez un mot souligné pour son explication.</p>`, txt: 'Dans votre fiche : ' + l.map(m => m.nom).join(', '), btn: [btnGo('Ma fiche', '#fiche', 'fiche')] };
  },
  bilan(e) {
    const sem = /\bsemaine\b/.test(clair(e.q)), n = sem ? 7 : 30;
    const b = bilan(ilYa(n - 1)), avant = bilan(ilYa(2 * n - 1), ilYa(n));
    if (!b) return { html: `<p>Vous n’avez rien noté ${sem ? 'cette semaine' : 'ces 30 derniers jours'}. Si vous notez votre journée chaque soir, je pourrai vous dire comment ça évolue.</p>`, txt: 'Vous n’avez rien noté pour l’instant.', btn: [btnGo('Noter ma journée', '#douleur', 'douleur')] };
    const soul = b.soul[0];
    return { html: `<p>${sem ? 'Ces 7 derniers jours' : 'Ces 30 derniers jours'} :</p><p>${esc(phraseBilan(b, avant))}</p>${soul ? `<p>Ce qui vous a le plus soulagée : ${esc(SOUL_TXT[soul[0]].toLowerCase())}.</p>` : ''}`, txt: phraseBilan(b, avant), btn: [btnGo('Ma douleur en détail', '#douleur', 'douleur')] };
  },
  soulage() {
    const b = bilan(ilYa(59));
    if (!b || !b.soul.length) return { html: '<p>Je ne sais pas encore. Chaque soir, dans le bilan du jour, notez ce qui vous a soulagée : je vous le dirai ensuite.</p>', txt: 'Je ne sais pas encore.', btn: [btnGo('Noter ma journée', '#douleur', 'douleur')] };
    return { html: `<p>Ces deux derniers mois, ce qui vous a le plus soulagée :</p><ul class="bref">${b.soul.slice(0, 3).map(([k, n]) => `<li>${esc(SOUL_TXT[k])} <span class="s">(${n} fois)</span></li>`).join('')}</ul>`, txt: 'Ce qui vous a le plus soulagée : ' + b.soul.slice(0, 3).map(([k]) => SOUL_TXT[k]).join(', ') };
  },
  noter: () => ({ html: '<p>Allons-y : notez votre journée en quelques touches.</p>', txt: 'Allons-y : notez votre journée.', btn: [btnGo('Noter ma journée', '#douleur', 'douleur')] }),
  malaise: () => ({ html: '<p>Je suis désolée. Notons-le ensemble : ça aidera beaucoup votre médecin.</p><p>Si vous vous sentez encore mal, ou si vous êtes tombée et avez mal, appelez le 15.</p>', txt: 'Je suis désolée. Notons-le ensemble. Si vous vous sentez encore mal, appelez le 15.', btn: [btnAct('Noter ce malaise', 'malaise', {}, 'alert', 'btn-main'), appel15()] }),
  grave(e) {
    const m = e.lex[0];
    return { html: `<p>Je ne peux pas le savoir, et je ne veux pas vous inquiéter ni vous rassurer à tort. Votre médecin, lui, peut vous répondre.</p>${m ? `<p class="s">Pour comprendre le mot : <b>${esc(m.titre)}</b>, ${esc(m.texte.charAt(0).toLowerCase() + m.texte.slice(1))}</p>` : ''}<p>Si c’est soudain ou très fort, appelez le 15.</p>`, txt: 'Je ne peux pas le savoir. Votre médecin peut vous répondre. Si c’est soudain ou très fort, appelez le 15.', btn: [btnQuestion(e.q, leMedecin(e)), appel15()], log: 'grave' };
  },
  urgence: () => ({ html: '<p><b>Si vous vous sentez très mal, appelez le 15 tout de suite.</b></p><p>Restez assise ou allongée, et prévenez quelqu’un.</p>', txt: 'Si vous vous sentez très mal, appelez le 15 tout de suite.', btn: [appel15(), ...proches().slice(0, 2).map(p => btnTel(`Appeler ${p.nom}`, p.tel)), btnGo('Ma fiche pour les secours', '#urgence', 'fiche')] }),
  question(e) {
    const t = e.q.replace(/^\s*(je (veux|voudrais|dois)|il faut que je|pense à|penser à|ajoute|rajoute|note|écris)[^,:]*?(demander|question)( (au|à|a) (médecin|docteur|gastro|neurologue|spécialiste)\w*)?\s*(pour|si|:|,)?\s*/i, '').trim();
    const q = t.split(' ').length >= 2 ? t : e.q;
    return { html: `<p>Je note cette question :</p><p class="cite">${esc(questionTexte(q))}</p>`, txt: `Je note cette question : ${questionTexte(q)}`, btn: [btnQuestion(q, leMedecin(e))] };
  },
  rappels() {
    const l = rappelsActifs();
    if (!l.length) return { html: '<p>Rien à ne pas oublier pour l’instant. Tout est fait.</p>', txt: 'Rien à ne pas oublier pour l’instant.', btn: [btnGo('À ne pas oublier', '#rappels', 'cloche')] };
    return { html: `<p>À ne pas oublier :</p><ul class="bref">${l.slice(0, 6).map(r => `<li>${esc(r.quoi)}</li>`).join('')}</ul>`, txt: 'À ne pas oublier : ' + l.slice(0, 6).map(r => r.quoi).join(', '), btn: [btnGo('Voir la liste', '#rappels', 'cloche')] };
  },
  histoire: () => ({ html: '<p>Votre histoire en une minute est prête à montrer : le médecin la lit très vite.</p>', txt: 'Votre histoire en une minute est prête à montrer.', btn: [btnGo('Montrer mon histoire', '#histoire', 'fiche')] }),
  fiche: () => ({ html: `<p>Votre fiche rassemble vos maladies, vos médicaments${state.allergies.length ? ', vos allergies' : ''} et vos opérations.</p>${state.allergies.length ? `<p>Allergies : <b>${esc(state.allergies.map(a => a.quoi).join(', '))}</b>.</p>` : ''}`, txt: 'Voici votre fiche.', btn: [btnGo('Montrer ma fiche', '#fiche', 'fiche')] }),
  moral: () => ({ html: '<p>Je suis là. Vous avez le droit d’avoir des jours difficiles, et vous faites déjà beaucoup.</p><p>Voulez-vous respirer un moment avec moi, ou appeler quelqu’un qui compte pour vous ?</p>', txt: 'Je suis là. Vous avez le droit d’avoir des jours difficiles.', btn: [btnGo('Respirer quelques minutes', '#respirer', 'lune'), btnGo('Des idées douces', '#difficile', 'heart'), ...proches().slice(0, 1).map(p => btnTel(`Appeler ${p.nom}`, p.tel))] }),
  respirer: () => ({ html: '<p>Bonne idée. Installez-vous, et suivez le cercle : il grandit quand vous inspirez.</p>', txt: 'Bonne idée. Suivez le cercle.', btn: [btnGo('Respirer quelques minutes', '#respirer', 'lune')] }),
  demarches: () => ({ html: '<p>Les aides et les droits à vérifier sont expliqués simplement dans « Mes démarches » : 100 %, transport, MDPH, mutuelle…</p>', txt: 'Tout est expliqué dans Mes démarches.', btn: [btnGo('Mes démarches', '#demarches', 'info')] }),
  aide: () => ({ html: `<p>Je connais votre carnet. Vous pouvez me demander par exemple :</p><ul class="bref"><li>« Où est ma prise de sang ? »</li><li>« Résume le compte rendu du gastro »</li><li>« C’est quoi une IRM ? »</li><li>« C’est quand mon prochain rendez-vous ? »</li><li>« Qu’a dit le médecin la dernière fois ? »</li><li>« J’ai eu un vertige »</li></ul><p>Pour tout ce qui est médical, je vous propose de garder la question pour votre médecin.</p>`, txt: 'Je connais votre carnet. Demandez-moi un document, un rendez-vous, ou un mot à expliquer.' }),
  bonjour: () => ({ html: `<p>${esc(bonjour())}</p>`, txt: bonjour(), joie: true }),
  merci: () => ({ html: '<p>Avec plaisir. Je suis là quand vous voulez.</p>', txt: 'Avec plaisir.', joie: true }),
};

// ---------- Sur l'accueil : la petite soignante, qui ouvre la discussion ----------
export function louAccueil() {
  const vu = state.reglages.louVu;
  return `<button class="lou-acc" data-go="#lou" aria-label="Poser une question à ${NOM}, votre assistante">${lou('lou-m')}<span class="lou-bulle">${vu ? 'Une question ?' : `Bonjour, je suis ${NOM}. Touchez-moi !`}</span></button>`;
}
export { iaState, iaOn, iaStart, enWifi };

// ---------- Réglages : la petite IA de Lou ----------
export function blocLou() {
  return `<h2>${NOM}, votre assistante</h2><div class="card stack" id="bloc-lou">${blocLouIn()}</div>`;
}
function blocLouIn() {
  const S = iaState(), c = state.reglages.lou || {};
  let h = `<p>${NOM} répond à vos questions avec ce qu’il y a dans votre carnet. Elle marche sans internet et n’envoie rien : ce qu’elle ne comprend pas reste dans votre carnet partagé, que seuls vous et votre fils pouvez lire.</p>`;
  if (!iaPossible()) return h + `<p class="s">${ic('check')} Sur ce téléphone, ${NOM} comprend vos questions grâce aux mots que vous écrivez. Rien à télécharger.</p>`;
  if (S.st === 'ready') h += `<p class="s">${ic('check')} ${NOM} comprend bien les questions, même écrites vite ou avec des fautes.</p>`;
  else if (S.st === 'dl' || S.st === 'load') h += `<p class="s">${S.st === 'dl' ? `${NOM} apprend à mieux comprendre : ${S.pct} %` : 'Presque prête…'}</p><div class="barre"><i style="width:${S.st === 'dl' ? S.pct : 100}%"></i></div><p class="aide">Ça continue tant que le carnet est ouvert.</p>`;
  else {
    if (S.st === 'error') h += `<p class="s">Le téléchargement n’a pas marché. Vérifiez le Wi-Fi et réessayez.</p>`;
    h += `<p class="aide">Pour qu’elle comprenne mieux, elle a besoin d’un fichier de ${S.mo} Mo, téléchargé une seule fois. Faites-le en Wi-Fi.${c.non ? '' : ' Il se télécharge tout seul quand le téléphone est en Wi-Fi.'}</p><button class="btn btn-main" data-act="louIa">${ic('save')} Télécharger maintenant</button>`;
  }
  if (S.st === 'ready') h += `<button class="btn btn-line" data-act="louIaNon">Retirer (libère ${S.mo} Mo)</button>`;
  return h;
}
iaOn(() => { const b = document.getElementById('bloc-lou'); if (b) b.innerHTML = blocLouIn(); });
ACTIONS.louIa = () => { const c = state.reglages.lou || (state.reglages.lou = {}); c.non = false; save(); iaStart(); };
ACTIONS.louIaNon = async () => {
  const { confirmer } = await import('./ui.js');
  if (!await confirmer({ titre: `Retirer la mémoire de ${NOM} ?`, texte: `Elle comprendra moins bien les questions. Vous pourrez la retélécharger.`, oui: 'Retirer', danger: true })) return;
  const { iaRetirer } = await import('./ia.js');
  await iaRetirer();
};
