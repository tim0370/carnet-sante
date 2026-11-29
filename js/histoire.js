// « Mon histoire en 1 minute » (à tendre au médecin, pour ne plus tout raconter) et
// « Pour mon rendez-vous » : la page préparée toute seule avant chaque rendez-vous (douleur, fatigue, malaises, questions).
// state.histoire = { accident, depuis, essaye, demande } (texte libre, écrit à la première personne).
import { state, save } from './store.js';
import { esc, nl, ic, cap, fmtDate, today, isoDate, head, retour, toast, ecouter, ACTIONS, FORMS } from './ui.js';
import { bilan, phraseMalaises, SOUL_TXT, SYMPT_TXT, frequents, nomZone } from './suivi.js';
import { resumeMalaise } from './malaise.js';
import { illu } from './illus.js';
import { titreRdv, quand, cmp } from './rdv.js';

const PARTIES = [
  ['accident', 'Ce qui m’est arrivé', 'ex. Ce qui a tout déclenché, et quand…'],
  ['depuis', 'Ce que j’ai depuis', 'ex. Mes douleurs, ce qui me gêne au quotidien…'],
  ['essaye', 'Ce qui a déjà été fait', 'ex. Examens, traitements, spécialistes vus…'],
  ['demande', 'Ce que je demande aujourd’hui', 'ex. Ce que j’attends de ce médecin…'],
];
const h = () => state.histoire || {};
export const histoireVide = () => !PARTIES.some(([k]) => (h()[k] || '').trim());

export function viewHistoire() {
  if (histoireVide()) return head('Mon histoire', '#fiche') + `<div class="empty">${illu('histoire', 'vide')}<p>Écrivez une fois votre histoire : ce qui vous est arrivé, ce que vous avez depuis, ce qui a été fait, ce que vous demandez.<br>Ensuite, tendez simplement le téléphone au médecin.</p><button class="btn btn-main" data-go="#histoireedit">Écrire mon histoire</button></div>`;
  const nom = [state.identite.prenom, state.identite.nom].filter(Boolean).join(' ');
  return head('Mon histoire', '#fiche', `<button class="btn-top" data-go="#histoireedit">${ic('edit')}<span>Modifier</span></button>`) + `
  <p class="lead">À tendre au médecin : il la lit en une minute.</p>
  <article class="card histoire" id="histoire"><div class="enbref-h"><h3>${esc(nom || 'Mon histoire')}</h3>${ecouter('#histoire-txt')}</div>
    <div id="histoire-txt">${PARTIES.filter(([k]) => (h()[k] || '').trim()).map(([k, t]) => `<section class="hsec${k === 'demande' ? ' demande' : ''}"><h4>${t}</h4><p>${nl(h()[k])}</p></section>`).join('')}</div>
  </article>
  <button class="btn btn-line espace-s" data-go="#fiche">${ic('fiche')} Voir aussi ma fiche</button>`;
}

export function viewHistoireEdit() {
  return head('Mon histoire', '#histoire') + `<p class="lead">Écrivez comme vous le diriez au médecin. Des phrases courtes suffisent.</p>
  <form data-form="histoire" class="form">
    ${PARTIES.map(([k, l, ph]) => `<label class="field"><span>${l}</span><textarea name="${k}" rows="4" placeholder="${esc(ph)}">${esc(h()[k] || '')}</textarea></label>`).join('')}
    <p class="aide dicter">${ic('micro')} Pas envie d’écrire ? Touchez le micro du clavier et parlez.</p>
    <button class="btn btn-main" type="submit">${ic('check')} Enregistrer</button>
  </form>`;
}
FORMS.histoire = (f, fd) => {
  state.histoire = Object.fromEntries(PARTIES.map(([k]) => [k, (fd.get(k) || '').trim()]));
  save();
  toast('Enregistré');
  retour('#histoire');
};

// ---------- Pour mon rendez-vous ----------
const ilYa = n => { const d = new Date(); d.setDate(d.getDate() - n); return isoDate(d); };
export function viewPourMedecin(id) {
  const r = state.rdv.find(x => x.id === id);
  if (!r) return head('Rendez-vous introuvable', '#rdvs');
  const avant = state.rdv.filter(x => x !== r && x.date < r.date).sort(cmp).pop();
  const debut = avant?.date && avant.date > ilYa(90) ? avant.date : ilYa(29);
  const fin = r.date < today() ? r.date : today();
  const b = bilan(debut, fin), f = frequents(debut, fin);
  const depuis = avant?.date === debut ? `depuis mon dernier rendez-vous (${fmtDate(debut)})` : 'ces 30 derniers jours';
  const nom = [state.identite.prenom, state.identite.nom].filter(Boolean).join(' ');
  const qs = r.questions.filter(q => !q.ok);
  const ms = b ? [...b.malaises].sort((x, y) => (x.date + (x.heure || '')).localeCompare(y.date + (y.heure || ''))) : [];
  return head('Pour le médecin', '#rdv/' + id) + `
  <p class="lead">Tendez ce résumé au médecin au début du rendez-vous.</p>
  <article class="card pourmed" id="pourmed"><div class="enbref-h"><h3>${esc(nom)}${nom ? ' · ' : ''}${esc(titreRdv(r))}</h3>${ecouter('#pourmed-txt')}</div>
  <div id="pourmed-txt">
    <p class="s">${esc(cap(quand(r)))}</p>
    <section class="hsec"><h4>Comment je vais ${esc(depuis)}</h4>
      ${b && b.n ? `<ul class="bref">
        <li><b>Douleur moyenne :</b> ${String(b.moy).replace('.', ',')} sur 10 (${b.n} jours notés)</li>
        ${b.forts ? `<li class="fort"><b>Jours très douloureux (7 ou plus) :</b> ${b.forts}</li>` : ''}
        ${b.epuisee ? `<li class="fort"><b>Jours épuisée :</b> ${b.epuisee}</li>` : ''}
        ${b.malDormi ? `<li><b>Nuits où j’ai mal dormi :</b> ${b.malDormi}</li>` : ''}
        ${f.sympt.length ? `<li><b>Ce qui revient :</b> ${esc(f.sympt.slice(0, 5).map(([k, n]) => `${SYMPT_TXT[k].toLowerCase()} (${n} jour${n > 1 ? 's' : ''})`).join(', '))}</li>` : ''}
        ${f.zones.length ? `<li><b>Là où j’ai le plus souvent mal :</b> ${esc(f.zones.slice(0, 5).map(([k]) => nomZone(k).toLowerCase()).join(', '))}</li>` : ''}
        ${b.soul.length ? `<li><b>Ce qui me soulage :</b> ${esc(b.soul.slice(0, 3).map(([k, n]) => `${SOUL_TXT[k].toLowerCase()} (${n} fois)`).join(', '))}</li>` : ''}
      </ul>` : '<p class="muted">Pas de journée notée sur cette période.</p>'}
    </section>
    ${ms.length ? `<section class="hsec demande"><h4>Mes malaises et vertiges</h4><p><b>${esc(phraseMalaises(ms))}</b></p>
      <ul class="bref">${ms.map(m => `<li>${esc(cap(fmtDate(m.date, { sansAnnee: true })))}${m.heure ? ' à ' + esc(m.heure.replace(/^0/, '').replace(':', ' h ')) : ''} : ${esc(resumeMalaise(m))}${m.note ? ` (${esc(m.note)})` : ''}</li>`).join('')}</ul></section>` : ''}
    ${qs.length ? `<section class="hsec"><h4>Mes questions</h4><ol class="bref">${qs.map(q => `<li>${esc(q.t)}</li>`).join('')}</ol></section>` : ''}
    ${r.ressenti?.trim() ? `<section class="hsec"><h4>Ce que je ressens</h4><p>${nl(r.ressenti)}</p></section>` : ''}
  </div></article>
  ${histoireVide() ? '' : `<button class="btn btn-main espace-s" data-go="#histoire">${ic('fiche')} Montrer mon histoire</button>`}
  <button class="btn btn-line" data-go="#fiche">${ic('fiche')} Montrer ma fiche</button>`;
}
