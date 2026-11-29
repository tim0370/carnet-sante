// Malaises et vertiges : noter en 4 touches ce qui s'est passé, pour que les médecins aient des faits précis.
// Un malaise = { id, date, heure, type, quoi, duree, tombee (bool), note } dans state.malaises.
import { state, save } from './store.js';
import { esc, ic, uid, cap, fmtDate, today, isoDate, head, go, remplacer, render, toast, confirmer, ACTIONS, INPUTS } from './ui.js';
import { boutonsAppel } from './urgence.js';

export const TYPES = [['malaise', 'Un malaise', 'Je me suis sentie partir'], ['evanoui', 'Je me suis évanouie', 'J’ai perdu connaissance'], ['vertige', 'Un vertige', 'Tout tournait autour de moi']];
export const QUOI = [['escaliers', 'Je montais des escaliers'], ['lever', 'Je me levais'], ['tete', 'Je tournais la tête'], ['marche', 'Je marchais'], ['repos', 'J’étais au repos'], ['autre', 'Autre chose']];
export const DUREE = [['sec', 'Quelques secondes'], ['min', 'Quelques minutes'], ['long', 'Plus longtemps']];
const nom = (liste, k) => (liste.find(x => x[0] === k) || [])[1] || '';
const maintenant = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const QUOI_COURT = { escaliers: 'en montant des escaliers', lever: 'en se levant', tete: 'en tournant la tête', marche: 'en marchant', repos: 'au repos', autre: '' };
export const resumeMalaise = m => [nom(TYPES, m.type), QUOI_COURT[m.quoi], nom(DUREE, m.duree).toLowerCase(), m.tombee ? 'avec une chute' : ''].filter(Boolean).join(' · ');

// Brouillon en cours (4 questions, une par écran).
let b = {};
ACTIONS.malaise = () => { b = { heure: maintenant() }; go('#malaise'); };

const choix = (act, liste) => `<div class="choix">${liste.map(([v, l, s]) => `<button class="choix-b" data-act="${act}" data-v="${v}"><b>${l}</b>${s ? `<span>${s}</span>` : ''}</button>`).join('')}</div>`;

export function viewMalaise() {
  if (!b.heure) b = { heure: maintenant() };
  const n = !b.type ? 1 : !b.quoi ? 2 : !b.duree ? 3 : 4;
  const q = {
    1: ['Que s’est-il passé ?', choix('mType', TYPES)],
    2: ['Que faisiez-vous à ce moment-là ?', choix('mQuoi', QUOI)],
    3: ['Combien de temps cela a duré ?', choix('mDuree', DUREE)],
    4: ['Êtes-vous tombée ?', choix('mTombee', [['oui', 'Oui'], ['non', 'Non']])],
  }[n];
  return head('Malaise ou vertige', '#') + `<div class="pas" aria-label="Question ${n} sur 4">${[1, 2, 3, 4].map(i => `<span class="${i <= n ? 'on' : ''}"></span>`).join('')}</div>
  <h1 class="q">${q[0]}</h1>${q[1]}
  ${n > 1 ? `<button class="lien-petit" data-act="mRetour">Revenir à la question d’avant</button>` : ''}`;
}

ACTIONS.mType = el => { b.type = el.dataset.v; render(); };
ACTIONS.mQuoi = el => { b.quoi = el.dataset.v; render(); };
ACTIONS.mDuree = el => { b.duree = el.dataset.v; render(); };
ACTIONS.mRetour = () => { if (b.duree) delete b.duree; else if (b.quoi) delete b.quoi; else delete b.type; render(); };
ACTIONS.mTombee = el => {
  const m = { id: uid(), date: today(), heure: b.heure || maintenant(), type: b.type, quoi: b.quoi, duree: b.duree, tombee: el.dataset.v === 'oui', note: '' };
  if (!Array.isArray(state.malaises)) state.malaises = [];
  state.malaises.push(m);
  b = {};
  save();
  remplacer('#malaisevu/' + m.id);
};

// Après l'enregistrement : le résumé, l'heure et une remarque modifiables, et le 15 si c'est grave.
export function viewMalaiseVu(id) {
  const m = (state.malaises || []).find(x => x.id === id);
  if (!m) return head('Malaise', '#douleur') + '<p class="muted">Ce malaise a été supprimé.</p>';
  const grave = m.type === 'evanoui' || m.tombee || m.duree === 'long';
  return head('C’est noté', '#') + `<div class="card espace-s"><span class="kicker">${ic('check')} Enregistré</span>
    <p class="grand">${esc(nom(TYPES, m.type))}</p><p>${esc(cap(resumeMalaise(m).split(' · ').slice(1).join(', ')))}</p>
    <p class="s">${esc(cap(fmtDate(m.date, { jour: true })))}</p></div>
  ${grave ? `<div class="card urgence-c"><p><b>Vous ne vous sentez pas bien en ce moment ?</b> Ne restez pas seule, asseyez-vous ou allongez-vous, et appelez.</p>
    <a class="btn btn-rouge" href="tel:15">${ic('phone')} Appeler le 15</a>${boutonsAppel()}</div>` : ''}
  <div class="field espace"><span>C’était quand ?</span><div class="seg petit">${[0, 1, 2].map(n => `<button class="${m.date === ilYa(n) ? 'on' : ''}" data-act="mJour" data-id="${m.id}" data-n="${n}">${['Aujourd’hui', 'Hier', 'Avant-hier'][n]}</button>`).join('')}</div></div>
  <label class="field"><span>À quelle heure ?</span><input type="time" value="${esc(m.heure || '')}" data-in="mHeure" data-id="${m.id}"></label>
  <label class="field"><span>Autre chose à dire ? (facultatif)</span><textarea data-in="mNote" data-id="${m.id}" placeholder="ex. j’avais chaud, le cœur qui battait vite, je n’avais pas mangé…">${esc(m.note)}</textarea></label><p class="aide dicter">${ic('micro')} Pas envie d’écrire ? Touchez le micro du clavier et parlez.</p>
  <p class="aide">Vos malaises apparaissent dans « Ma douleur » et dans la préparation de vos rendez-vous : le médecin verra quand et comment ils arrivent.</p>
  <button class="btn btn-main espace" data-go="#">${ic('check')} Terminé</button>`;
}
const ilYa = n => { const d = new Date(); d.setDate(d.getDate() - n); return isoDate(d); };
ACTIONS.mJour = el => { const m = trouver(el); if (!m) return; m.date = ilYa(+el.dataset.n); save(); render(true); };
let minut;
const trouver = el => (state.malaises || []).find(x => x.id === el.dataset.id);
INPUTS.mHeure = el => { const m = trouver(el); if (!m) return; m.heure = el.value; clearTimeout(minut); minut = setTimeout(save, 400); };
INPUTS.mNote = el => { const m = trouver(el); if (!m) return; m.note = el.value; clearTimeout(minut); minut = setTimeout(save, 400); };

// La liste, dans « Ma douleur ».
export function blocMalaises() {
  const ms = [...(state.malaises || [])].sort((a, c) => (c.date + (c.heure || '')).localeCompare(a.date + (a.heure || '')));
  return `<h2>Mes malaises et vertiges</h2>
  <button class="btn btn-line" data-act="malaise">${ic('alert')} Noter un malaise ou un vertige</button>
  ${ms.length ? `<div class="list espace-s">${ms.slice(0, 15).map(m => `<div class="row"><span class="grow"><span class="t">${esc(cap(fmtDate(m.date, { jour: true, sansAnnee: true })))}${m.heure ? ' à ' + esc(m.heure.replace(/^0/, '').replace(':', ' h ')) : ''}</span><span class="s">${esc(resumeMalaise(m))}</span>${m.note ? `<span class="s note">${esc(m.note)}</span>` : ''}</span><button class="qx" data-act="mSuppr" data-id="${m.id}" aria-label="Supprimer">${ic('trash')}</button></div>`).join('')}</div>` : ''}`;
}
ACTIONS.mSuppr = async el => {
  const m = trouver(el);
  if (!m || !await confirmer({ titre: 'Supprimer ce malaise ?', texte: `${cap(fmtDate(m.date))} : ${resumeMalaise(m)}`, oui: 'Supprimer', danger: true })) return;
  state.malaises = state.malaises.filter(x => x !== m);
  save();
  toast('Supprimé');
  render(true);
};
