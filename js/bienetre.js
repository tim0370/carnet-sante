// Pour elle, au quotidien (version 8) : respirer, une journée difficile, le guide du carnet, chercher dans tout le carnet.
import { state } from './store.js';
import { esc, ic, head, simple, fmtDate, cap, today, isoDate, lireTout, toast, ACTIONS, INPUTS } from './ui.js';
import { illu } from './illus.js';
import { bilan, SOUL_TXT } from './suivi.js';
import { proches, boutonsAppel } from './urgence.js';

// ---------- Respirer : 5 secondes pour inspirer, 5 pour souffler ----------
let tour = null, finA = 0, verrou = null;
export function viewRespirer() {
  return { html: head('Respirer', '#') + `<p class="lead">Respirer lentement aide à calmer la douleur et le stress. Suivez le cercle : il grandit, vous inspirez ; il rapetisse, vous soufflez.</p>
    <div class="souffle" id="souffle"><div class="souffle-c"></div><div class="souffle-t" id="souffle-t">Prête ?</div></div>
    <p class="center s" id="souffle-r">&nbsp;</p>
    <div class="seg" id="souffle-b">${[[1, '1 minute'], [3, '3 minutes'], [5, '5 minutes']].map(([m, l]) => `<button data-act="respirer" data-m="${m}"><b class="aa">${m}</b>${l.split(' ')[1]}</button>`).join('')}</div>
    <button class="btn btn-line espace-s" data-act="respirerStop" hidden id="souffle-s">Arrêter</button>
    <p class="aide">Assise ou allongée, les épaules relâchées. Inspirez par le nez, soufflez doucement par la bouche.</p>`, apres: arreter };
}
function arreter() {
  clearInterval(tour); tour = null;
  verrou?.release?.().catch(() => {}); verrou = null;
  const s = document.getElementById('souffle');
  if (s) { s.classList.remove('go'); document.getElementById('souffle-t').textContent = 'Prête ?'; document.getElementById('souffle-r').innerHTML = '&nbsp;'; document.getElementById('souffle-b').hidden = false; document.getElementById('souffle-s').hidden = true; }
}
ACTIONS.respirer = async el => {
  arreter();
  finA = Date.now() + +el.dataset.m * 60e3;
  try { verrou = await navigator.wakeLock?.request('screen'); } catch { /* pas grave */ }
  const s = document.getElementById('souffle'), t = document.getElementById('souffle-t'), r = document.getElementById('souffle-r');
  document.getElementById('souffle-b').hidden = true; document.getElementById('souffle-s').hidden = false;
  s.classList.add('go');
  const pas = () => {
    if (!document.getElementById('souffle')) return arreter();
    const reste = finA - Date.now();
    if (reste <= 0) { arreter(); document.getElementById('souffle-t').textContent = 'Bravo'; toast('C’est fini. Prenez le temps de revenir doucement.'); return; }
    const phase = Math.floor((Date.now() - (finA - +el.dataset.m * 60e3)) / 5000) % 2;
    t.textContent = phase ? 'Soufflez' : 'Inspirez';
    const m = Math.floor(reste / 60e3), sec = Math.ceil(reste / 1000) % 60;
    r.textContent = `Encore ${m ? m + ' min ' : ''}${String(sec).padStart(m ? 2 : 1, '0')} s`;
  };
  pas();
  tour = setInterval(pas, 250);
};
ACTIONS.respirerStop = arreter;
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#respirer')) arreter(); });

// ---------- Une journée difficile ----------
export function viewDifficile() {
  const d = new Date(); d.setDate(d.getDate() - 59);
  const b = bilan(isoDate(d));
  const aide = b?.soul?.slice(0, 3).map(([k]) => SOUL_TXT[k].toLowerCase()) || [];
  return head('Ça ne va pas aujourd’hui', '#') + `${illu('doux', 'grande')}
  <p class="lead">Les jours difficiles arrivent. Vous n’avez rien à prouver aujourd’hui : faites seulement ce qui vous fait du bien.</p>
  ${aide.length ? `<div class="card espace-s"><span class="kicker">${ic('heart')} Ce qui vous aide d’habitude</span><p>D’après votre carnet : <b>${esc(aide.join(', '))}</b>.</p></div>` : ''}
  <h2>Quelques idées</h2>
  <div class="list">
    <button class="row" data-go="#respirer"><span class="rond-s t-bleu">${ic('lune')}</span><span class="grow"><span class="t">Respirer doucement</span><span class="s">1 à 5 minutes, guidée</span></span>${ic('chev', 'chev')}</button>
    <div class="row"><span class="rond-s t-sable">${ic('heart')}</span><span class="grow"><span class="t">Vous installer au chaud</span><span class="s">Une couverture, une bouillotte, un bain chaud</span></span></div>
    <div class="row"><span class="rond-s t-vert">${ic('check')}</span><span class="grow"><span class="t">Boire un grand verre d’eau</span><span class="s">Et manger un petit quelque chose</span></span></div>
    <div class="row"><span class="rond-s t-prune">${ic('son')}</span><span class="grow"><span class="t">Mettre une musique douce</span><span class="s">Ou une émission que vous aimez</span></span></div>
    <div class="row"><span class="rond-s t-rose">${ic('phone')}</span><span class="grow"><span class="t">Parler à quelqu’un</span><span class="s">Vous n’êtes pas seule</span></span></div>
  </div>
  ${proches().length ? `<div class="espace-s">${boutonsAppel()}</div>` : ''}
  <div class="card urgence-c espace"><p><b>Si la douleur est très forte et nouvelle</b>, si vous faites un malaise, ou si vous avez du mal à parler ou à respirer : appelez le 15.</p><a class="btn btn-rouge" href="tel:15">${ic('phone')} Appeler le 15</a></div>
  <button class="btn btn-line espace-s" data-act="malaise">${ic('alert')} Noter un malaise ou un vertige</button>`;
}

// ---------- Le guide du carnet, en images ----------
const GUIDE = [
  ['fiche', 'Montrer ma fiche', 'Chez un nouveau médecin, touchez le grand bouton vert de l’accueil. Il voit vos maladies, vos allergies et vos médecins en une minute.'],
  ['douleur', 'Noter ma journée', 'Chaque jour, quelques touches : la douleur de 0 à 10, la nuit, la fatigue, ce qui vous a soulagée. Le carnet en fait un résumé pour le médecin.'],
  ['alert', 'Un malaise ou un vertige', 'Juste après, touchez « J’ai eu un malaise ». Quatre questions, et le médecin saura quand et comment ils arrivent.'],
  ['cal', 'Mes rendez-vous', 'Ajoutez-les dès qu’ils sont pris. La veille, le carnet vous le rappelle et prépare un résumé à montrer.'],
  ['doc', 'Mes documents', 'Prenez en photo vos courriers et vos examens. Votre fils peut aussi vous en envoyer depuis son ordinateur.'],
  ['son', 'Écouter', 'Le bouton « Écouter » lit le texte à voix haute. Pratique quand les yeux sont fatigués.'],
  ['micro', 'Parler au lieu d’écrire', 'Dans une case où il faut écrire, touchez le petit micro du clavier et parlez : le téléphone écrit pour vous.'],
  ['medecin', 'Poser une question à Lou', 'Touchez la petite soignante en haut de l’accueil. Demandez-lui un document, un rendez-vous, ou un mot à expliquer : elle répond avec ce qu’il y a dans votre carnet.'],
  ['reglages', 'Écrire plus gros', 'Dans les Réglages, choisissez « Grand » ou « Très grand » : tout le carnet grossit.'],
];
export function viewAide() {
  return head('Comment utiliser mon carnet', '#') + `${illu('aide', 'grande')}<p class="lead">Tout ce qu’il faut savoir, en ${GUIDE.length} points.</p><button class="ecoute" data-act="ecouter" data-cible="#guide">${ic('son')}<span>Tout écouter</span></button>
  <div id="guide" class="guide espace-s">${GUIDE.map(([i, t, s], n) => `<div class="card gpas"><span class="gnum">${n + 1}</span><span class="grow"><b>${ic(i)} ${t}</b><span>${s}</span></span></div>`).join('')}</div>`;
}

// ---------- Chercher dans tout le carnet ----------
function index() {
  const L = [];
  const add = (t, s, go, i, ...txt) => L.push({ t, s, go, i, q: simple([t, s, ...txt].join(' ')) });
  for (const d of state.documents) add(d.titre, [d.type, fmtDate(d.date)].filter(Boolean).join(' · '), '#doc/' + d.id, 'doc', d.resume);
  for (const m of state.medecins) add(m.nom, [m.specialite, m.tel].filter(Boolean).join(' · '), '#medecins', 'medecin', m.adresse);
  for (const m of state.maladies) add(m.nom, 'Maladie', '#fiche', 'fiche', m.notes, m.suivi);
  for (const t of state.traitements) add(t.nom, 'Médicament' + (t.dose ? ' · ' + t.dose : ''), '#fiche', 'fiche', t.pour);
  for (const r of state.rdv) add(r.medecin || r.motif || 'Rendez-vous', cap(fmtDate(r.date)), '#rdv/' + r.id, 'cal', r.motif, r.lieu, r.cr, r.ressenti, ...(r.questions || []).map(q => q.t));
  for (const r of state.rappels) add(r.quoi, r.fait ? 'Rappel fait' : 'À ne pas oublier', '#rappels', 'cloche');
  for (const j of state.journal) if (j.note) add(cap(fmtDate(j.date)), j.note, '#douleur', 'douleur', j.note);
  for (const m of state.malaises || []) add('Malaise du ' + fmtDate(m.date), m.note || '', '#malaisevu/' + m.id, 'alert', m.note);
  return L;
}
export function viewChercher() {
  return { html: head('Chercher', '#') + `<label class="cherche">${ic('search')}<input type="search" id="cherche-tout" data-in="chercheTout" placeholder="Un mot : IRM, docteur, sang…" autocomplete="off" aria-label="Chercher dans mon carnet"></label>
    <p class="aide">Cherche dans vos documents, vos médecins, vos rendez-vous, vos rappels et vos notes.</p><div id="res-tout" class="espace-s"></div>`,
  apres: () => document.getElementById('cherche-tout')?.focus() };
}
INPUTS.chercheTout = el => {
  const mots = simple(el.value).split(/\s+/).filter(Boolean), res = document.getElementById('res-tout');
  if (!res) return;
  if (!mots.length) { res.innerHTML = ''; return; }
  const r = index().filter(x => mots.every(m => x.q.includes(m))).slice(0, 30);
  res.innerHTML = r.length ? `<div class="list">${r.map(x => `<button class="row" data-go="${esc(x.go)}"><span class="rond-s t-vert">${ic(x.i)}</span><span class="grow"><span class="t">${esc(x.t)}</span>${x.s ? `<span class="s">${esc(x.s.length > 90 ? x.s.slice(0, 90) + '…' : x.s)}</span>` : ''}</span>${ic('chev', 'chev')}</button>`).join('')}</div>`
    : '<p class="muted center">Rien trouvé. Essayez un autre mot.</p>';
};
