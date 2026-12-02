// Ce que Lou comprend d'une question : le SUJET (mots-clés, aidés par la petite IA quand elle est là)
// et ce dont elle parle dans son carnet (un document, un médecin, une maladie, un mot du lexique, une période).
// Rien n'est inventé : on ne fait que retrouver ce qui est déjà dans le carnet.
import { state } from './store.js';
import { simple } from './ui.js';
import { lexique } from './mots.js';

export const norm = s => simple(s).replace(/['’`]/g, ' ').replace(/[^a-z0-9%]+/g, ' ').replace(/\s+/g, ' ').trim();
const ABR = { rdv: 'rendez vous', rv: 'rendez vous', doc: 'document', docs: 'documents', dr: 'docteur', doct: 'docteur', toubib: 'medecin', medoc: 'medicament', medocs: 'medicaments', pk: 'pourquoi', pq: 'pourquoi', pourkoi: 'pourquoi', koi: 'quoi', kwa: 'quoi', qd: 'quand', kan: 'quand', cmt: 'comment', jai: 'j ai', chui: 'je suis', jsuis: 'je suis', cest: 'c est', ske: 'ce que', keske: 'qu est ce que', kesk: 'qu est ce que', quesque: 'qu est ce que', exam: 'examen', ordo: 'ordonnance', gastro: 'gastro', rhumato: 'rhumatologue', neuro: 'neurologue', endocrino: 'endocrinologue', cardio: 'cardiologue', gyneco: 'gynecologue', psy: 'psychiatre', kine: 'kinesitherapeute', generaliste: 'generaliste', irm: 'irm' };
export const clair = s => norm(s).split(' ').map(w => ABR[w] || w).join(' ');

// ---------- Sujets par mots-clés ----------
const DOCW = /\b(document|papier|compte rendu|courrier|lettre|analyse|prise de sang|bilan sanguin|irm|scanner|radio|echo|echographie|biopsie|coloscopie|mammographie|ordonnance|resultat|examen|tep|emg|endoscopie)/;
const R = {
  trouver: [[/\b(ou (est|sont|se trouve|je trouve|trouver|il est|elle est|j ai range|j ai mis|j ai pose)|il est ou|elle est ou|c est ou les|trouve|retrouve|cherche|montre|ouvr|affiche|sortir|je veux (voir|regarder))\b/, 2], [DOCW, 1]],
  resume: [[/\b(resum|ce que dit|que dit|qu est ce que dit|dit quoi|ca dit|raconte|en gros|l essentiel|retenir de|ca donne quoi|montre quoi|ont trouve|conclu|lis moi)/, 3], [DOCW, 1]],
  expliquer: [[/\b(c est quoi|c est quoi un|qu est ce que c est|qu est ce qu un|qu est ce qu une|ca veut dire|veut dire quoi|signifie|explique|definition|comprends pas le mot|ca sert a quoi)\b/, 3]],
  pourquoi: [[/\b(pourquoi|d ou (vient|viennent)|a cause de quoi|la cause)\b/, 3]],
  rdv: [[/\b(rendez vous|quand (je vois|je dois voir|est ce que je vois|je retourne|dois je)|consultation|je vois qui)\b/, 2], [/\b(prochain|quand|quel jour|heure)\b/, 1]],
  medecindit: [[/\b(a dit|m a dit|avait dit|m avait|a explique|ca avait donne|s est dit|j ai note apres|en pense|en pensait|en a pense|pense quoi|son avis|l avis)\b/, 3]],
  appeler: [[/\b(numero|telephone|appeler|appelle|joindre)\b/, 3]],
  adresse: [[/\b(adresse|cabinet|comment (y aller|aller|je vais)|chemin|il habite|se trouve l hopital|clinique)\b/, 3]],
  medicaments: [[/\b(medicament|traitement|cachet|comprime|pilule|je prends quoi|dois prendre|ordonnance en cours)/, 3]],
  maladies: [[/\b(mes maladies|quelles? maladies?|comme maladie|ma maladie|problemes de sante|diagnostic|ce que j ai|de quoi je suis malade|on m a trouve)\b/, 3]],
  bilan: [[/\b(comment (j ai ete|je vais|ca s est passe|j ai dormi)|ce mois|cette semaine|mon mois|ma semaine|derniers (jours|temps)|ces derniers|mon bilan du mois|ca s ameliore|ca va mieux|mieux ou moins bien|fais moi le point|combien de (jours|malaises))\b/, 3]],
  soulage: [[/\b(soulag|m aide|calme ma douleur|marche le mieux|fait du bien|moins mal)/, 3]],
  noter: [[/\b(noter|note ma|enregistre ma|remplir ma journee|bilan du jour|j ai (tres |trop )?mal aujourd hui|aujourd hui j ai (tres |trop )?mal|oublie de noter)\b/, 3]],
  malaise: [[/\b(vertige|malaise|evanoui|tete (m a|qui) tourn|tournait|suis tombee|perdu connaissance|sentie partir)/, 3]],
  grave: [[/\b(grave|dangereux|inquiet|m inquieter|inquietant|normal (que|d avoir)|c est mauvais|cancer|mourir|guerir|peur que)/, 3]],
  urgence: [[/\b(au secours|vite|samu|pompiers|appelle le 15|le 15|tres mal a la poitrine|poitrine|respirer plus|arrive plus a respirer|etouffe|je ne sens plus|plus mon bras|vais tomber|me relever|horrible)\b/, 4], [/^urgence$/, 5]],
  question: [[/\b(demander au|lui demander|ajoute (une|la|cette) question|note cette question|une question pour|mes questions|pense a demander|faire demander|question pour)\b/, 4]],
  rappels: [[/\b(ne (dois )?pas oublier|oublie|rappel|a faire|dois faire|examens? a faire)\b/, 3]],
  histoire: [[/\b(mon histoire|raconter mon histoire|ce qui m est arrive|reexpliquer|nouveau (medecin|docteur)|depuis l accident)\b/, 3]],
  fiche: [[/\b(ma fiche|fiche medicale|allergi|mes operations|informations medicales|montre au medecin)\b/, 3]],
  moral: [[/\b(triste|marre|moral|n en peux plus|peux plus|angoiss|ca ne va pas|ca va pas|epuisee de|seule|pleure|decourag|envie de rien|stresse|trop dur|j ai peur)\b/, 3]],
  respirer: [[/\b(respir|me calmer|calme|detendre|relax|souffler)\b/, 2]],
  demarches: [[/\b(ald|100 %|100|cent pour cent|mdph|handicap|cpam|secu|securite sociale|mutuelle|rembours|mes droits|droit a|aides|accident du travail|taxi|transport|assistante sociale|demarche|carte de stationnement|complementaire)\b/, 3]],
  aide: [[/\b(tu sais faire|tu sers|comment tu marches|ca marche|te demander|tu peux faire quoi|qui es tu|aide moi|comment on utilise|comprends pas comment)\b/, 3]],
  bonjour: [[/^(bonjour|bonsoir|salut|coucou|hello|ca va lou|bonne journee)\b/, 3]],
  merci: [[/^(merci|super|parfait|d accord|ok|tres bien|genial|c est gentil)\b/, 3]],
};
// [[sujet, points], …] du plus sûr au moins sûr.
export function motsCles(q) {
  const t = clair(q), s = {};
  for (const [id, regles] of Object.entries(R)) for (const [re, p] of regles) if (re.test(t)) s[id] = (s[id] || 0) + p;
  // Quelques règles qui départagent.
  if (s.pourquoi && s.malaise) s.malaise -= 2;
  if (s.expliquer && DOCW.test(t) && /\b(mon|ma|mes|le compte|la prise|du gastro|du docteur)\b/.test(t)) s.resume = (s.resume || 0) + 2;
  if (s.resume && s.trouver) s.trouver -= 1;
  if (s.medecindit && s.rdv) s.rdv -= 1;
  if (s.adresse && s.rdv) s.rdv -= 1;
  if (s.grave && s.urgence && !/\b(poitrine|respirer|etouffe|secours|samu|pompiers|15)\b/.test(t)) s.urgence -= 3;
  if (s.question && s.pourquoi) s.pourquoi -= 2;
  if (s.demarches && s.expliquer) s.expliquer -= 2;
  if (s.appeler && /\b(taxi)\b/.test(t)) s.appeler -= 2;
  return Object.entries(s).filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1]);
}

// ---------- Ce dont elle parle ----------
const VIDES = new Set('le la les l un une des du de d au aux a et ou en dans sur pour par avec mon ma mes ton ta tes son sa ses mes votre vos je j tu il elle on me m te t se s moi toi ce c ca cet cette ces qui que qu quoi quel quelle quels quelles est sont etait ai as avait avais suis es dit dire fait faire peux peut veux voudrais pourrais tu vous lou svp plait s il merci bien tres plus moins tout tous toute toutes ne pas n y la ici voir montre montrer ouvre ouvrir trouve trouver retrouve cherche affiche resume resumer explique expliquer quand pourquoi comment combien document documents papier papiers derniere dernier fois annee mois semaine jour hier aujourd hui avant apres alors donc oui non'.split(' '));
const MOTS_DOC = { sang: ['analyse de sang', 'prise de sang', 'bilan sanguin'], analyse: ['analyse de sang'], irm: ['irm'], scanner: ['scanner'], radio: ['radio'], echo: ['echographie', 'echo'], echographie: ['echographie', 'echo'], ordonnance: ['ordonnance'], courrier: ['courrier', 'lettre'], lettre: ['courrier', 'lettre'], compte: ['compte rendu'], operation: ['operation', 'operatoire', 'chirurgie'], biopsie: ['biopsie', 'anatomopathologie'] };
const lev = (a, b) => {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } }
  return d[b.length];
};
// Un mot de la question ressemble-t-il à un mot du texte ? (début de mot, ou une ou deux fautes)
const proche = (m, mots) => mots.some(w => w === m || (m.length >= 4 && w.startsWith(m)) || (w.length >= 5 && m.startsWith(w)) || (m.length >= 5 && lev(m, w) <= (m.length >= 8 ? 2 : 1)));
export const motsUtiles = q => clair(q).split(' ').filter(w => w.length > 1 && !VIDES.has(w) && !/^\d$/.test(w));

// Dates dans la question : une année, un mois, « l'année dernière », « le dernier ».
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
export function quandDit(q) {
  const t = clair(q), y = new Date().getFullYear(), o = {};
  const an = t.match(/\b(20\d\d)\b/); if (an) o.an = +an[1];
  if (/annee derniere|l an dernier|an passe/.test(t)) o.an = y - 1;
  if (/cette annee/.test(t)) o.an = y;
  const m = MOIS.findIndex(x => new RegExp('\\b' + x + '\\b').test(t)); if (m >= 0) o.mois = m + 1;
  if (/\b(dernier|derniere|recent|le plus recent|nouveau|nouvelle)\b/.test(t)) o.dernier = true;
  return o;
}
const nomMaladie = id => state.maladies.find(m => m.id === id)?.nom || '';
const texteDoc = d => clair([d.titre, d.type, nomMaladie(d.maladie), d.resume].join(' '));
// Documents classés selon la question : mots en commun (le titre compte double), date, puis la petite IA si elle est là.
export function documentsPour(q, vecQ = null, vecs = {}) {
  const mots = motsUtiles(q), dt = quandDit(q);
  const extra = mots.flatMap(m => MOTS_DOC[m] || []);
  const res = state.documents.map(d => {
    const titre = clair([d.titre, d.type].join(' ')).split(' '), tout = texteDoc(d).split(' ');
    let s = 0;
    for (const m of mots) { if (proche(m, titre)) s += 2; else if (proche(m, tout)) s += 1; }
    for (const e of extra) if (texteDoc(d).includes(e)) s += 1.5;
    if (dt.an && d.date) s += d.date.startsWith(String(dt.an)) ? 2 : -1;
    if (dt.mois && d.date) s += +d.date.slice(5, 7) === dt.mois ? 1.5 : 0;
    const v = vecQ && vecs[d.id];
    if (v) { let c = 0; for (let j = 0; j < v.length; j++) c += v[j] * vecQ[j]; s += Math.max(0, c - 0.35) * 12; }
    return [d, s];
  }).filter(([, s]) => s > 0.9);
  res.sort((a, b) => b[1] - a[1] || (dt.dernier ? (b[0].date || '').localeCompare(a[0].date || '') : 0));
  return res;
}

// Médecins : par nom (« docteur Martin ») ou par spécialité (« le gastro »).
const SPE = { gastro: 'gastro', 'gastro enterologue': 'gastro', neurologue: 'neuro', rhumatologue: 'rhumato', endocrinologue: 'endocrino', cardiologue: 'cardio', gynecologue: 'gyneco', dentiste: 'dent', stomatologue: 'stomato', orl: 'orl', dermatologue: 'derma', psychiatre: 'psy', psychologue: 'psycholog', kinesitherapeute: 'kine', generaliste: 'general', traitant: 'general', pneumologue: 'pneumo', urologue: 'urolog', ophtalmo: 'ophtalm', chirurgien: 'chirurg', radiologue: 'radiolog', oncologue: 'oncolog', hepatologue: 'hepato' };
export function medecinsPour(q) {
  const t = clair(q), mots = motsUtiles(q);
  return state.medecins.map(m => {
    const nom = clair(m.nom).replace(/\b(docteur|dr|professeur|pr)\b/g, '').trim().split(' ').filter(w => w.length > 2);
    const spe = clair(m.specialite || '');
    let s = 0;
    if (nom.some(w => proche(w, mots))) s += 3;
    for (const [k, rac] of Object.entries(SPE)) if (t.includes(k) && spe.includes(rac)) s += 2.5;
    if (/\b(medecin traitant|generaliste|mon medecin)\b/.test(t) && /general|traitant/.test(spe)) s += 2;
    if (spe && spe.split(' ').some(w => w.length > 4 && proche(w, mots))) s += 1.5;
    return [m, s];
  }).filter(([, s]) => s >= 1.5).sort((a, b) => b[1] - a[1]).map(([m]) => m);
}
export function maladiesPour(q) {
  const mots = motsUtiles(q);
  return state.maladies.filter(m => { const n = clair(m.nom).split(' ').filter(w => w.length > 3 && !VIDES.has(w)); return n.length && n.some(w => proche(w, mots)); });
}
// Les mots du lexique cités dans la question (le plus long d'abord).
export function motsDuLexique(q) {
  const t = ' ' + clair(q) + ' ', mots = motsUtiles(q), out = [];
  for (const [k, def] of lexique()) {
    const c = clair(k);
    if (t.includes(' ' + c + ' ') || (c.length >= 5 && !c.includes(' ') && proche(c, mots))) out.push([k, def, c.length]);
  }
  const vus = new Set();
  return out.sort((a, b) => b[2] - a[2]).filter(([, d]) => !vus.has(d[0]) && vus.add(d[0])).map(([k, d]) => ({ mot: k, titre: d[0], texte: d[1] }));
}
// Le mot qu'elle veut comprendre, quand il n'est pas dans le lexique : « c'est quoi (un|une|le) XXX ».
export function motDemande(q) {
  const t = clair(q).replace(/\b(s il (te|vous) plait|lou|stp|svp)\b/g, '').trim();
  const m = t.match(/(?:c est quoi|qu est ce que c est|qu est ce qu|veut dire|signifie|explique moi|definition de|le mot|ca sert a quoi)\s+(?:(?:un|une|le|la|les|l|des|du|de|d|ce|cette|mot|ce que c est|ce que|que|ca)\s+)*([a-z0-9 ]{2,40})/);
  const w = (m ? m[1] : '').replace(/\b(veut dire|ca veut dire|quoi|exactement|simplement)\b/g, '').trim();
  return w && !VIDES.has(w) ? w : '';
}
