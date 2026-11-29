// Point d'entrée : accueil, réglages, et l'aiguillage entre les écrans.
import { charger, state, save, exporter, lireSauvegarde, importer } from './store.js';
import { esc, fr, ic, fmtDate, today, dans, heure, go, setRender, render, toast, confirmer, hydrater, ACTIONS, FORMS, INPUTS } from './ui.js';
import { viewFiche, viewModifier, viewItem, ficheVide } from './fiche.js';
import { viewDocs, viewDoc, viewDocEdit } from './documents.js';
import { viewRdvs, viewRdv, viewRdvEdit, prochainRdv, titreRdv, quand } from './rdv.js';
import { quitterGrand } from './fiche.js';
import { blocDuJour, blocRappels, viewDouleur, viewRappels, viewRappel, viewParcours, viewMedecins } from './suivi.js';
import { blocPartage, partageOn, synchroniser } from './sync.js';
import { viewMalaise, viewMalaiseVu } from './malaise.js';
import { blocNotif, planifier } from './notif.js';
import { viewHistoire, viewHistoireEdit, viewPourMedecin } from './histoire.js';
import { viewUrgence } from './urgence.js';
import { viewDemarches, demarchesAFaire } from './demarches.js';

export const VERSION = '7';
const app = document.getElementById('app');

// ---------- Accueil ----------
function viewAccueil() {
  const i = state.identite;
  const r = prochainRdv();
  const nbDocs = state.documents.length;
  const joursSauv = state.sauvegarde ? Math.round((new Date(today()) - new Date(state.sauvegarde)) / 864e5) : Infinity;
  const rappelSauv = (nbDocs || !ficheVide()) && joursSauv > 30 && !partageOn(); // carnet partagé = déjà en double
  const aPoser = r ? r.questions.filter(q => !q.ok).length : 0;

  return `
  <div class="hello">
    <a class="urgence-btn" href="#urgence" data-go="#urgence">${ic('phone')}<span>Urgence</span></a>
    <p class="date">${esc(fmtDate(today(), { jour: true, sansAnnee: true }))}</p>
    <h1>Bonjour${i.prenom ? ' ' + esc(i.prenom) : ''}</h1>
  </div>
  ${ficheVide() ? `<div class="card bienvenue"><h2>Bienvenue dans votre carnet</h2><p>Commencez par remplir votre fiche : vos maladies, vos médicaments, vos allergies. Ensuite, il suffira de la montrer à chaque nouveau médecin.</p><button class="btn btn-main" data-go="#modifier">Remplir ma fiche</button></div>` : `
  <button class="hero" data-go="#fiche">${ic('fiche')}<span class="grow"><b>Montrer ma fiche au médecin</b><span>Maladies, médicaments, allergies</span></span>${ic('chev')}</button>`}
  ${r ? `<button class="card prochain" data-go="#rdv/${r.id}">
      <span class="kicker">Prochain rendez-vous · ${dans(r.date)}</span>
      <span class="t">${esc(titreRdv(r))}</span>
      <span class="s">${esc(quand(r))}</span>
      ${aPoser ? `<span class="s accent">${aPoser} question${aPoser > 1 ? 's' : ''} à poser</span>` : '<span class="s accent">Préparer mes questions</span>'}
    </button>` : ''}
  ${ficheVide() || state.reglages.vu5 ? '' : `<div class="card nouveau"><span class="kicker">${ic('heart')} Nouveau dans votre carnet</span>
    <ul class="bref"><li>Chaque jour, notez aussi votre fatigue et ce qui vous soulage.</li><li>Le bouton « J’ai eu un malaise » garde la trace de vos malaises pour le médecin.</li><li>Avant un rendez-vous, un résumé est prêt à montrer.</li><li>En haut, le bouton « Urgence ».</li><li>Dans « Mes démarches », les aides à demander.</li></ul>
    <button class="btn btn-main" data-act="vu5" data-go2="#reglages">${ic('cloche')} Activer les rappels sur le téléphone</button>
    <button class="btn btn-line" data-act="vu5">J’ai compris</button></div>`}
  ${ficheVide() ? '' : blocDuJour({ accueil: true })}
  ${ficheVide() ? '' : `<button class="malaise-btn" data-act="malaise">${ic('alert')}<span class="grow">J’ai eu un malaise ou un vertige</span>${ic('chev', 'chev')}</button>`}
  ${blocRappels()}
  <h2 class="titre-ic">Mon carnet</h2>
  <div class="tiles">
    <button class="tile t-sable" data-go="#docs"><span class="rond">${ic('doc')}</span><b>Mes documents</b><span>${nbDocs ? nbDocs + ' document' + (nbDocs > 1 ? 's' : '') : 'Prendre en photo'}</span></button>
    <button class="tile t-vert" data-go="#rdvs"><span class="rond">${ic('cal')}</span><b>Mes rendez-vous</b><span>${r ? 'Le prochain : ' + esc(fmtDate(r.date, { sansAnnee: true })) : 'Aucun de prévu'}</span></button>
    <button class="tile t-bleu" data-go="#medecins"><span class="rond">${ic('medecin')}</span><b>Mes médecins</b><span>${state.medecins.length ? state.medecins.length + ' médecin' + (state.medecins.length > 1 ? 's' : '') + ' à appeler' : 'Leurs numéros'}</span></button>
    <button class="tile t-rose" data-go="#douleur"><span class="rond">${ic('douleur')}</span><b>Ma douleur</b><span>Jour après jour</span></button>
    <button class="tile t-prune" data-go="#parcours"><span class="rond">${ic('parcours')}</span><b>Mon parcours</b><span>Tout, dans l’ordre</span></button>
    <button class="tile t-gris" data-go="#reglages"><span class="rond">${ic('reglages')}</span><b>Réglages</b><span>Texte, sauvegarde</span></button>
  </div>
  <button class="row-large" data-go="#demarches"><span class="rond">${ic('info')}</span><span class="grow"><b>Mes démarches et mes droits</b><span class="s">${demarchesAFaire() ? demarchesAFaire() + ' à vérifier' : 'Tout est fait'}</span></span>${ic('chev', 'chev')}</button>
  ${rappelSauv ? `<div class="card rappel">${ic('save')}<span class="grow"><b>Pensez à faire une sauvegarde</b><span class="s">${state.sauvegarde ? 'La dernière date du ' + esc(fmtDate(state.sauvegarde)) + '. ' : ''}Envoyez-la à votre fils : si le téléphone casse, rien ne sera perdu.</span><button class="btn btn-main" data-act="sauver">${ic('share')} Faire la sauvegarde</button></span></div>` : ''}
  <p class="signature">${ic('heart')}Fait par ton fils d’amour</p>`;
}

// Le mot de son fils, affiché une seule fois, à la toute première ouverture.
function motDAccueil() {
  if (state.motVu) return;
  const m = document.createElement('div');
  m.className = 'mot';
  m.innerHTML = fr(`<div class="mot-carte">${ic('heart', 'mot-coeur')}<p class="mot-petit">Pour que tu ne galères plus avec les médecins.</p><p class="mot-sign">Fait par ton fils d’amour</p><button class="btn btn-main" data-act="motFerme">Ouvrir mon carnet</button></div>`);
  document.body.appendChild(m);
}
ACTIONS.vu5 = el => { state.reglages.vu5 = true; save(); if (el.dataset.go2) go(el.dataset.go2); else render(true); };
ACTIONS.motFerme = () => { state.motVu = true; save(); document.querySelector('.mot')?.remove(); };

// ---------- Réglages ----------
function viewReglages() {
  const t = state.reglages.taille;
  const tailles = [['normal', 'Normal', 1], ['grande', 'Grand', 1.18], ['tres', 'Très grand', 1.36]];
  return `<header class="top"><button class="back" data-act="retour" data-p="#">${ic('back')}<span>Retour</span></button></header><h1>Réglages</h1>
  <h2>Taille du texte</h2>
  <div class="seg">${tailles.map(([v, l, e]) => `<button class="${v === t ? 'on' : ''}" data-act="taille" data-v="${v}"><span class="aa" style="font-size:${e}em">Aa</span>${l}</button>`).join('')}</div>
  ${blocNotif()}
  ${blocPartage()}
  <h2>Sauvegarde</h2>
  <div class="card stack">
    <p>${partageOn() ? 'Vos informations sont dans ce téléphone. Une copie chiffrée, que seuls vous et votre fils pouvez lire, sert à recevoir ce qu’il vous envoie.' : 'Vos informations sont gardées uniquement dans ce téléphone. Elles ne sont envoyées nulle part.'}</p>
    <p>Faites une sauvegarde de temps en temps et envoyez-la à votre fils (WhatsApp, mail…) : si le téléphone est perdu, cassé ou changé, elle permet de tout retrouver.</p>
    <p class="s">${state.sauvegarde ? 'Dernière sauvegarde : ' + esc(fmtDate(state.sauvegarde)) : 'Aucune sauvegarde pour l’instant.'}</p>
    <button class="btn btn-main" data-act="sauver">${ic('save')} Créer et envoyer une sauvegarde</button>
    <button class="btn btn-line" data-act="restaurer">${ic('upload')} Ouvrir une sauvegarde</button>
  </div>
  <h2>Ma fiche sur papier</h2>
  <button class="btn btn-line" data-act="imprimerFiche">${ic('print')} Imprimer ou enregistrer en PDF</button>
  <p class="version">Mon carnet santé · version ${VERSION}</p>`;
}

function appliquerTaille() { document.documentElement.dataset.taille = state.reglages.taille || 'normal'; }

ACTIONS.taille = el => { state.reglages.taille = el.dataset.v; save(); appliquerTaille(); render(true); };
ACTIONS.imprimerFiche = () => { go('#fiche'); setTimeout(() => window.print(), 400); };

function telecharger(blob, nom) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

ACTIONS.sauver = async el => {
  el.disabled = true;
  toast('Préparation de la sauvegarde…');
  try {
    const nom = `carnet-sante-${today()}.json`;
    const blob = new Blob([await exporter()], { type: 'application/json' });
    const fichier = new File([blob], nom, { type: 'application/json' });
    let fait = false;
    if (navigator.canShare?.({ files: [fichier] })) {
      try { await navigator.share({ files: [fichier], title: 'Sauvegarde de mon carnet santé' }); fait = true; }
      catch (e) { if (e.name === 'AbortError') { el.disabled = false; return; } }
    }
    if (!fait) telecharger(blob, nom);
    state.sauvegarde = today();
    await save();
    toast(fait ? 'Sauvegarde envoyée' : 'Sauvegarde enregistrée dans « Téléchargements »');
    render(true);
  } catch (e) {
    console.error(e);
    toast('La sauvegarde n’a pas pu être créée.');
    el.disabled = false;
  }
};

ACTIONS.restaurer = () => {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.onchange = async () => {
    const f = inp.files[0];
    if (!f) return;
    try {
      const d = lireSauvegarde(await f.text());
      const n = ['maladies', 'traitements', 'documents', 'rdv', 'rappels'].reduce((s, k) => s + (d.state[k]?.length || 0), 0);
      const ok = d.ajout
        ? await confirmer({ titre: 'Ajouter ces informations à votre carnet ?', texte: `${n} élément${n > 1 ? 's' : ''} seront ajoutés. Rien ne sera effacé.`, oui: 'Ajouter' })
        : await confirmer({ titre: 'Remplacer tout le carnet ?', texte: `Le carnet sera remplacé par la sauvegarde${d.date ? ' du ' + fmtDate(d.date.slice(0, 10)) : ''}. Ce qui est dans le téléphone en ce moment sera effacé.`, oui: 'Remplacer', danger: true });
      if (!ok) return;
      toast('Chargement…');
      await importer(d);
      appliquerTaille();
      toast(d.ajout ? 'Informations ajoutées' : 'Carnet restauré');
      history.replaceState(null, '', '#');
      render();
    } catch (e) {
      console.error(e);
      toast(e.message || 'Ce fichier n’a pas pu être ouvert.');
    }
  };
  inp.click();
};

// ---------- Aiguillage ----------
const ROUTES = {
  '': viewAccueil, fiche: viewFiche, modifier: viewModifier, item: viewItem,
  docs: viewDocs, doc: viewDoc, docedit: viewDocEdit,
  rdvs: viewRdvs, rdv: viewRdv, rdvedit: viewRdvEdit, reglages: viewReglages,
  douleur: viewDouleur, malaise: viewMalaise, malaisevu: viewMalaiseVu, histoire: viewHistoire, histoireedit: viewHistoireEdit, pourmedecin: viewPourMedecin, urgence: viewUrgence, demarches: viewDemarches, rappels: viewRappels, rappel: viewRappel, parcours: viewParcours, medecins: viewMedecins,
};

function afficher(garderScroll) {
  document.querySelectorAll('.dlg-bg, .zoom').forEach(e => e.remove());
  if (!location.hash.startsWith('#fiche')) quitterGrand();
  const [r, ...args] = location.hash.slice(1).split('/').map(decodeURIComponent);
  const y = window.scrollY;
  let out;
  try { out = (ROUTES[r] || viewAccueil)(...args); }
  catch (e) { console.error(e); out = `<div class="card espace"><p>Un problème est survenu sur cette page.</p><button class="btn btn-main" data-act="retour" data-p="#">Revenir à l’accueil</button></div>`; }
  const o = typeof out === 'string' ? { html: out } : out;
  app.innerHTML = fr(o.html);
  if (!garderScroll) { app.classList.remove('entree'); void app.offsetWidth; app.classList.add('entree'); }
  window.scrollTo(0, garderScroll ? y : 0);
  o.apres?.();
  hydrater(app);
}
setRender(afficher);

document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) { e.preventDefault(); go(g.dataset.go); return; }
  const a = e.target.closest('[data-act]');
  if (a && ACTIONS[a.dataset.act]) { e.preventDefault(); ACTIONS[a.dataset.act](a, e); }
});
document.addEventListener('submit', e => {
  const f = e.target;
  if (FORMS[f.dataset.form]) { e.preventDefault(); FORMS[f.dataset.form](f, new FormData(f)); }
});
document.addEventListener('input', e => {
  const t = e.target.closest('[data-in]');
  if (t && INPUTS[t.dataset.in]) INPUTS[t.dataset.in](t);
});
window.addEventListener('popstate', () => render());

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');

charger().then(() => { appliquerTaille(); afficher(); motDAccueil(); synchroniser(); planifier(true); }).catch(e => {
  console.error(e);
  app.innerHTML = '<div class="card espace"><p>Le carnet n’a pas pu s’ouvrir. Fermez l’application et rouvrez-la.</p></div>';
});
