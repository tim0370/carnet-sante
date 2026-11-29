// Notifications (version 5) : bilan du soir, rendez-vous (la veille et le jour même), « À ne pas oublier »,
// et « votre fils vous a ajouté quelque chose » (envoyée depuis son PC par carnet-pc.mjs).
// Elles partent du programme Cloudflare d'Ascension (même système que l'app de son fils) : l'app lui donne la liste
// des prochaines notifications, il les envoie à l'heure. Textes neutres : jamais de détail médical (écran verrouillé).
// Réglages propres à ce téléphone : state.reglages.notif = { on, heure, off: { soir, rdv, rappels, fils } }.
// state.pushId (partagé avec le PC) = adresse de la boîte ; state.notifFils = false si elle ne veut pas des envois du PC.
import { state, save, surSave } from './store.js';
import { esc, ic, today, isoDate, render, toast, ACTIONS, INPUTS } from './ui.js';

const API = 'https://ascension-push.tim0370.workers.dev/';
const VAPID = 'BPGhDAjyJfVBJg0mgkx5nMvzcCp5SCDfGWjJI0tLLcLt_XJCL4eNXzEzC2wKZ4fo2CeKznODB911xHHkOnte1cs';
const TITRE = 'Mon carnet santé';
export const SORTES = [['soir', 'Le bilan du soir', 'Pour noter votre journée'], ['rdv', 'Mes rendez-vous', 'La veille et le jour même'], ['rappels', 'À ne pas oublier', 'Quand un rappel arrive'], ['fils', 'Ce que mon fils m’envoie', 'Un document, un rappel…']];

const cfg = () => state.reglages.notif || {};
export const notifOn = () => !!(cfg().on && state.pushId);
const possible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:';
const coupee = k => !!cfg().off?.[k];

async function poster(route, corps) {
  const r = await fetch(API + route, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(corps) });
  return r;
}
const cle = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(s + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0)); };
const nouvelId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');

// ---------- Ce qui part : les notifications des 8 prochains jours ----------
const a = (d, hhmm) => { const [h, m] = hhmm.split(':').map(Number); const x = new Date(d + 'T00:00:00'); x.setHours(h, m, 0, 0); return x.getTime(); };
const heureTxt = hhmm => { const [h, m] = hhmm.split(':'); return `${+h} h${m !== '00' ? ' ' + m : ''}`; };
export function liste() {
  const now = Date.now(), items = [], jours = [];
  for (let i = 0; i < 8; i++) { const d = new Date(); d.setDate(d.getDate() + i); jours.push(isoDate(d)); }
  if (!coupee('soir')) {
    const h = cfg().heure || '19:00';
    for (const d of jours) {
      const j = state.journal.find(x => x.date === d);
      if (d === today() && j && Array.isArray(j.soulage)) continue; // déjà notée aujourd'hui
      items.push({ at: a(d, h), title: TITRE, body: 'Comment s’est passée votre journée ? Notez-la en quelques touches.', tag: 'soir' });
    }
  }
  if (!coupee('rdv')) {
    for (const r of state.rdv) {
      if (!r.date || r.date < today()) continue;
      const veille = new Date(r.date + 'T12:00:00'); veille.setDate(veille.getDate() - 1);
      const q = r.questions?.filter(x => !x.ok).length;
      items.push({ at: a(isoDate(veille), '18:00'), title: TITRE, body: `Demain${r.heure ? ' à ' + heureTxt(r.heure) : ''} : rendez-vous. ${q ? 'Vos questions sont prêtes dans votre carnet.' : 'Pensez à noter vos questions dans votre carnet.'}`, tag: 'rdv' });
      let jour = a(r.date, '08:30');
      if (r.heure) jour = Math.min(Math.max(a(r.date, r.heure) - 2 * 3600e3, a(r.date, '07:00')), a(r.date, r.heure) - 30 * 60e3);
      items.push({ at: jour, title: TITRE, body: `Rendez-vous aujourd’hui${r.heure ? ' à ' + heureTxt(r.heure) : ''}. Pensez à montrer votre fiche au médecin.`, tag: 'rdv' });
    }
  }
  if (!coupee('rappels')) {
    const mois = today().slice(0, 7);
    const n = state.rappels.filter(r => !r.fait && r.quand && r.quand <= mois).length;
    if (n) {
      // Une fois par semaine, à partir du lundi, un jour où elle a moins de 2 notifications (jamais plus de 2 par jour).
      const nb = d => items.filter(i => isoDate(new Date(i.at)) === d).length;
      const i0 = jours.findIndex(d => new Date(d + 'T12:00:00').getDay() === 1 && a(d, '10:00') > now);
      const lundi = i0 < 0 ? null : jours.slice(i0).find(d => nb(d) < 2);
      if (lundi) items.push({ at: a(lundi, '10:00'), title: TITRE, body: `${n === 1 ? 'Une chose' : n + ' choses'} à ne pas oublier ce mois-ci. Touchez pour voir.`, tag: 'rappels' });
    }
  }
  return items.filter(i => i.at > now + 60e3).sort((x, y) => x.at - y.at).slice(0, 30);
}

let minut, derniere = '';
export function planifier(tout = false) {
  if (!notifOn() || !possible()) return;
  clearTimeout(minut);
  minut = setTimeout(async () => {
    const items = liste(), txt = JSON.stringify(items);
    if (!tout && txt === derniere) return;
    try {
      const r = await poster('plan', { id: state.pushId, items });
      if (r.status === 410) { await abonner(); await poster('plan', { id: state.pushId, items }); }
      derniere = txt;
    } catch { /* pas d'internet : ce sera pour la prochaine fois */ }
  }, 1500);
}
document.addEventListener('visibilitychange', () => planifier(document.visibilityState === 'visible'));
surSave(() => planifier());

async function abonner() {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle(VAPID) });
  if (!state.pushId) state.pushId = nouvelId();
  const r = await poster('sub', { id: state.pushId, sub: sub.toJSON() });
  if (!r.ok) throw new Error('sub');
}

// ---------- Réglages ----------
export function blocNotif() {
  if (!possible()) return `<h2>Notifications</h2><div class="card"><p class="s">Les notifications marchent quand le carnet est installé sur l’écran d’accueil du téléphone et ouvert depuis son icône.</p></div>`;
  const c = cfg();
  if (!notifOn()) return `<h2>Notifications</h2><div class="card stack">
    <p>Le carnet peut vous rappeler de noter votre journée, vos rendez-vous et ce qu’il ne faut pas oublier. Pas plus de deux par jour.</p>
    ${Notification.permission === 'denied' ? '<p class="s">Les notifications sont bloquées pour cette application. Ouvrez les réglages du téléphone, puis Applications, Mon carnet santé, Notifications, et autorisez-les.</p>' : ''}
    <button class="btn btn-main" data-act="notifOn">${ic('cloche')} Activer les notifications</button></div>`;
  return `<h2>Notifications</h2><div class="card stack">
    <label class="field"><span>Heure du bilan du soir</span><input type="time" value="${esc(c.heure || '19:00')}" data-in="notifHeure"></label>
    <div class="list">${SORTES.map(([k, l, s]) => `<button class="row bascule" data-act="notifSorte" data-k="${k}" aria-pressed="${!coupee(k)}"><span class="grow"><span class="t">${l}</span><span class="s">${s}</span></span><span class="interr${coupee(k) ? '' : ' on'}"></span></button>`).join('')}</div>
    <button class="btn btn-line" data-act="notifEssai">Recevoir une notification d’essai</button>
    <button class="btn btn-line" data-act="notifOff">Couper toutes les notifications</button></div>`;
}

ACTIONS.notifOn = async el => {
  el.disabled = true;
  try {
    const p = await Notification.requestPermission();
    if (p !== 'granted') { toast('Les notifications n’ont pas été autorisées.'); render(true); return; }
    await abonner();
    state.reglages.notif = Object.assign({ heure: '19:00', off: {} }, cfg(), { on: true });
    await save();
    planifier(true);
    toast('Notifications activées');
  } catch (e) { console.error(e); toast('Impossible pour le moment. Vérifiez internet et réessayez.'); }
  render(true);
};
ACTIONS.notifOff = async () => {
  state.reglages.notif = Object.assign({}, cfg(), { on: false });
  await save();
  try { await poster('plan', { id: state.pushId, items: [] }); } catch { /* plus tard */ }
  toast('Notifications coupées');
  render(true);
};
ACTIONS.notifSorte = async el => {
  const c = state.reglages.notif = Object.assign({ off: {} }, cfg());
  c.off = Object.assign({}, c.off, { [el.dataset.k]: !c.off?.[el.dataset.k] });
  if (el.dataset.k === 'fils') state.notifFils = !c.off.fils; // le PC le lit pour savoir s'il peut prévenir
  await save();
  planifier(true);
  render(true);
};
ACTIONS.notifEssai = async () => {
  try {
    const r = await poster('now', { id: state.pushId, title: TITRE, body: 'Les notifications marchent.', tag: 'essai' });
    toast(r.ok ? 'Envoyée : elle arrive dans quelques secondes' : 'L’essai n’a pas marché.');
  } catch { toast('Pas de connexion internet.'); }
};
let minH;
INPUTS.notifHeure = el => {
  if (!el.value) return;
  state.reglages.notif = Object.assign({}, cfg(), { heure: el.value });
  clearTimeout(minH);
  minH = setTimeout(() => { save(); planifier(true); }, 600);
};
