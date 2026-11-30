// Illustrations 2D faites pour le carnet (version 8) : dessins plats et doux, aux couleurs du carnet.
// Pas d'organe ni rien d'inquiétant : des objets du quotidien, la nature, une tasse, un coussin.
// illu(nom) renvoie un <svg> ; visage(n) = le petit visage de l'échelle de douleur ; corps() = la carte « où j'ai mal ».

const C = { creme: '#F6F1E8', blanc: '#FFFDF9', vert: '#1D6A6E', vertC: '#DDEDE8', vertM: '#7FB5AE', sable: '#F3E6CF', sableF: '#E3C58F', brun: '#8A5A1C', rose: '#F6E0DC', roseF: '#E39A8E', prune: '#E9E1F0', pruneF: '#6A4C86', bleu: '#DDE8F3', bleuF: '#7FA4C9', soleil: '#F2C66D', encre: '#1F2B2E' };

const S = (vb, corps, cls = '') => `<svg class="illu ${cls}" viewBox="${vb}" aria-hidden="true" focusable="false">${corps}</svg>`;

// Petite plante en pot, qu'on retrouve dans plusieurs dessins.
const plante = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">
  <path d="M0 -14c-9-6-16-19-10-28 7 5 11 15 10 28z" fill="${C.vertM}"/><path d="M0 -14c8-8 18-14 24-8-4 8-14 11-24 8z" fill="${C.vert}"/>
  <path d="M0 -10c-6-4-14-4-18 1 6 4 13 4 18-1z" fill="${C.vert}" opacity=".8"/>
  <path d="M-12 -12h24l-3 16h-18z" fill="${C.roseF}"/><path d="M-13 -14h26v5h-26z" fill="#D58476"/></g>`;

const TASSE = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-14 0h28l-3 20a5 5 0 0 1-5 4h-12a5 5 0 0 1-5-4z" fill="${C.blanc}" stroke="${C.vert}" stroke-width="2.5"/>
  <path d="M14 5h4a5 5 0 0 1 0 10h-5" fill="none" stroke="${C.vert}" stroke-width="2.5"/>
  <path d="M-5 -6c-3-4 3-6 0-11M4 -6c-3-4 3-6 0-11" fill="none" stroke="${C.vertM}" stroke-width="2" stroke-linecap="round"/>
  <path d="M-18 25h36" stroke="${C.sableF}" stroke-width="3" stroke-linecap="round"/></g>`;

const D = {
  // Le matin : soleil qui se lève sur des collines.
  matin: () => S('0 0 200 120', `<circle cx="138" cy="62" r="26" fill="${C.soleil}"/>
    <g stroke="${C.soleil}" stroke-width="3" stroke-linecap="round"><path d="M138 22v-8M104 40l-6-5M172 40l6-5M96 66h-8M180 66h8"/></g>
    <path d="M0 86c30-22 64-24 100-6s70 14 100-4v44H0z" fill="${C.vertM}"/><path d="M0 98c40-16 80-12 120 2s60 8 80 0v20H0z" fill="${C.vert}"/>
    <path d="M28 40c4-5 12-5 15 0 6-1 9 6 4 9H25c-5-2-3-9 3-9z" fill="${C.blanc}"/>`),
  // Le soir : la lune et les étoiles derrière une fenêtre.
  soir: () => S('0 0 200 120', `<rect x="40" y="10" width="120" height="96" rx="14" fill="#2E4C61"/>
    <path d="M118 30a20 20 0 1 0 18 30 16 16 0 0 1-18-30z" fill="${C.soleil}"/>
    <g fill="${C.blanc}"><circle cx="64" cy="32" r="2.2"/><circle cx="82" cy="54" r="1.6"/><circle cx="60" cy="76" r="1.8"/><circle cx="140" cy="84" r="1.6"/><circle cx="100" cy="24" r="1.4"/></g>
    <path d="M100 10v96M40 58h120" stroke="${C.blanc}" stroke-width="4" opacity=".9"/>
    <rect x="40" y="10" width="120" height="96" rx="14" fill="none" stroke="${C.blanc}" stroke-width="5"/>
    <path d="M30 108h140" stroke="${C.sableF}" stroke-width="6" stroke-linecap="round"/>${plante(152, 104, .7)}`),
  // Merci : la journée est notée.
  merci: () => S('0 0 200 110', `<ellipse cx="100" cy="98" rx="70" ry="7" fill="${C.sable}"/>${plante(70, 96, 1.1)}${TASSE(128, 70)}
    <path d="M100 28s-11-7-11-15a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 8-11 15-11 15z" fill="${C.roseF}"/>`),
  // Rendez-vous : un calendrier avec un cœur.
  rdv: () => S('0 0 200 120', `<rect x="56" y="22" width="88" height="80" rx="12" fill="${C.blanc}" stroke="${C.vert}" stroke-width="3"/>
    <path d="M56 46h88" stroke="${C.vert}" stroke-width="3"/><rect x="56" y="22" width="88" height="24" rx="12" fill="${C.vertC}"/>
    <path d="M78 14v16M122 14v16" stroke="${C.vert}" stroke-width="4" stroke-linecap="round"/>
    <g fill="${C.sable}"><rect x="68" y="56" width="14" height="12" rx="3"/><rect x="93" y="56" width="14" height="12" rx="3"/><rect x="68" y="78" width="14" height="12" rx="3"/><rect x="93" y="78" width="14" height="12" rx="3"/></g>
    <path d="M125 90s-10-6-10-13a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 7-10 13-10 13z" fill="${C.roseF}"/>${plante(166, 106, .6)}`),
  // Documents : un dossier avec des feuilles.
  docs: () => S('0 0 200 120', `<rect x="64" y="14" width="64" height="80" rx="6" fill="${C.blanc}" stroke="${C.bleuF}" stroke-width="2.5" transform="rotate(-8 96 54)"/>
    <rect x="76" y="18" width="64" height="80" rx="6" fill="${C.blanc}" stroke="${C.bleuF}" stroke-width="2.5"/>
    <path d="M88 36h40M88 48h40M88 60h28" stroke="${C.bleuF}" stroke-width="3" stroke-linecap="round"/>
    <path d="M44 56h40l8 8h64a6 6 0 0 1 6 6v34a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6V62a6 6 0 0 1 6-6z" fill="${C.sableF}"/>
    <path d="M38 72h124v32a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6z" fill="${C.sable}"/>`),
  // Rappels : une liste cochée.
  rappels: () => S('0 0 200 120', `<rect x="58" y="12" width="84" height="98" rx="10" fill="${C.blanc}" stroke="${C.vert}" stroke-width="3"/>
    <rect x="82" y="6" width="36" height="14" rx="5" fill="${C.vertM}"/>
    ${[36, 60, 84].map((y, i) => `<rect x="70" y="${y}" width="14" height="14" rx="4" fill="${i < 2 ? C.vert : C.blanc}" stroke="${C.vert}" stroke-width="2.5"/>${i < 2 ? `<path d="M73 ${y + 7}l3 3 6-6" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>` : ''}<path d="M92 ${y + 7}h38" stroke="${i < 2 ? C.vertC : C.sableF}" stroke-width="4" stroke-linecap="round"/>`).join('')}
    ${plante(162, 108, .7)}`),
  // Mon histoire : un carnet ouvert et un stylo.
  histoire: () => S('0 0 200 120', `<path d="M100 28c-18-10-40-12-60-8v76c20-4 42-2 60 8z" fill="${C.blanc}" stroke="${C.vert}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M100 28c18-10 40-12 60-8v76c-20-4-42-2-60 8z" fill="${C.blanc}" stroke="${C.vert}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M52 40c14-2 28 0 38 4M52 54c14-2 28 0 38 4M52 68c14-2 28 0 38 4M112 44c10-4 24-6 38-4M112 58c10-4 24-6 38-4" stroke="${C.vertC}" stroke-width="3" stroke-linecap="round"/>
    <path d="M150 64l22-34 8 5-22 34-10 5z" fill="${C.soleil}" stroke="${C.brun}" stroke-width="2" stroke-linejoin="round"/>`),
  // Journée difficile : un coussin, une couverture et une tasse.
  doux: () => S('0 38 200 80', `<ellipse cx="100" cy="106" rx="84" ry="8" fill="${C.sable}"/>
    <path d="M30 70c0-14 10-22 26-22h50c16 0 26 8 26 22v26H30z" fill="${C.prune}"/>
    <path d="M44 62c6-10 32-12 42 0-2 12-36 14-42 0z" fill="${C.blanc}"/>
    <path d="M26 82c30-8 80-8 110 0v18H26z" fill="${C.bleuF}"/><path d="M40 86v14M60 84v16M80 84v16M100 84v16M120 86v14" stroke="${C.bleu}" stroke-width="3"/>
    ${TASSE(166, 76)}`),
  // Respirer : un nuage et des vagues.
  respirer: () => S('0 0 200 110', `<path d="M58 54c0-14 14-22 26-16 6-14 30-14 36 2 14-2 22 12 16 22H62c-4-2-4-6-4-8z" fill="${C.blanc}" stroke="${C.bleuF}" stroke-width="2.5"/>
    <path d="M20 84c14-8 26-8 40 0s26 8 40 0 26-8 40 0 26 8 40 0" fill="none" stroke="${C.vertM}" stroke-width="4" stroke-linecap="round"/>
    <path d="M40 98c14-8 26-8 40 0s26 8 40 0 26-8 40 0" fill="none" stroke="${C.vert}" stroke-width="4" stroke-linecap="round" opacity=".7"/>`),
  // Urgence : un téléphone et un cœur, sans rien d'alarmant.
  appel: () => S('0 0 200 120', `<rect x="72" y="8" width="56" height="104" rx="12" fill="${C.encre}"/><rect x="77" y="18" width="46" height="80" rx="5" fill="${C.rose}"/>
    <circle cx="100" cy="105" r="3.5" fill="#55626A"/>
    <path d="M100 74s-14-8-14-18a7.5 7.5 0 0 1 14-4 7.5 7.5 0 0 1 14 4c0 10-14 18-14 18z" fill="#C0504A"/>
    <path d="M140 40c6 6 6 16 0 22M150 32c11 11 11 27 0 38M60 40c-6 6-6 16 0 22M50 32c-11 11-11 27 0 38" fill="none" stroke="${C.roseF}" stroke-width="3" stroke-linecap="round"/>`),
  // Aide : une main qui tient le téléphone.
  aide: () => S('0 0 200 120', `<circle cx="100" cy="62" r="50" fill="${C.vertC}"/>
    <rect x="80" y="20" width="44" height="80" rx="10" fill="${C.encre}"/><rect x="84" y="28" width="36" height="60" rx="4" fill="${C.creme}"/>
    <rect x="88" y="34" width="28" height="12" rx="3" fill="${C.vert}"/><rect x="88" y="50" width="13" height="13" rx="3" fill="${C.sableF}"/><rect x="103" y="50" width="13" height="13" rx="3" fill="${C.roseF}"/><rect x="88" y="66" width="13" height="13" rx="3" fill="${C.bleuF}"/><rect x="103" y="66" width="13" height="13" rx="3" fill="${C.pruneF}"/>
    <path d="M70 70c0-8 10-8 10 0v14h46c8 0 10 10 4 14l-14 10H84c-8 0-14-6-14-14z" fill="#E8B89A"/>`),
  // Démarches : une enveloppe et un tampon.
  demarches: () => S('0 0 200 120', `<rect x="40" y="30" width="96" height="66" rx="8" fill="${C.blanc}" stroke="${C.brun}" stroke-width="2.5"/>
    <path d="M42 34l46 34 46-34" fill="none" stroke="${C.brun}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="150" cy="78" r="22" fill="${C.vertC}" stroke="${C.vert}" stroke-width="3"/><path d="M140 78l7 7 13-14" stroke="${C.vert}" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  // Bravo (série de jours) : une petite pousse qui grandit.
  pousse: () => S('0 0 120 90', `<ellipse cx="60" cy="82" rx="40" ry="6" fill="${C.sable}"/>${plante(60, 80, 1.15)}
    <g fill="${C.soleil}"><circle cx="22" cy="22" r="3"/><circle cx="98" cy="18" r="2.5"/><circle cx="92" cy="44" r="2"/></g>`),
};
export const illu = (nom, cls = '') => (D[nom] ? D[nom]().replace('class="illu ', `class="illu ${cls} `) : '');

// Visages de l'échelle de douleur (0 = sourire, 10 = très mal), dessinés simplement.
export function visage(n, couleur) {
  const k = Math.min(5, Math.round(n / 2)); // 0..5
  const bouche = ['M8 15c2.5 3 7.5 3 10 0', 'M8.5 15.5c2.5 1.6 6.5 1.6 9 0', 'M8.5 16h9', 'M8.5 17c2.5-1.5 6.5-1.5 9 0', 'M8 17.5c2.5-2.6 7.5-2.6 10 0', 'M8.5 18.5c2-3.2 7-3.2 9 0'][k];
  const sourcils = k >= 3 ? `<path d="M7.5 ${k >= 4 ? 8 : 8.5}l3 1M18.5 ${k >= 4 ? 8 : 8.5}l-3 1" stroke="${couleur}" stroke-width="1.4" stroke-linecap="round"/>` : '';
  return `<svg class="visage" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11.5" fill="#fff" stroke="${couleur}" stroke-width="1.6"/>
    ${sourcils}<circle cx="9.5" cy="11" r="1.3" fill="${couleur}"/><circle cx="16.5" cy="11" r="1.3" fill="${couleur}"/>
    <path d="${bouche}" fill="none" stroke="${couleur}" stroke-width="1.6" stroke-linecap="round"/></svg>`;
}

// Carte du corps : face et dos, chaque zone se touche (data-z). zones = liste des zones choisies.
export const ZONES = [['tete', 'Tête'], ['nuque', 'Nuque et cou'], ['epaules', 'Épaules'], ['brasD', 'Bras droit'], ['brasG', 'Bras gauche'], ['ventre', 'Ventre'], ['haut-dos', 'Haut du dos'], ['bas-dos', 'Bas du dos'], ['bassin', 'Bassin et hanches'], ['jambes', 'Jambes'], ['genoux', 'Genoux'], ['pieds', 'Pieds']];
export function corps(zones = [], act = 'zone') {
  const on = z => zones.includes(z) ? ' on' : '';
  const Z = (z, d) => `<path class="zone${on(z)}" data-act="${act}" data-z="${z}" d="${d}"/>`;
  // Le corps est vu de face : son bras droit est à gauche de l'image.
  const face = `<g>
    ${Z('nuque', 'M50 34h20l4 16H46z')}
    ${Z('tete', 'M60 6a15 17 0 1 1 0 34a15 17 0 1 1 0-34z')}
    ${Z('epaules', 'M34 54c4-5 13-6 26-6s22 1 26 6l2 8H32z')}
    ${Z('brasD', 'M31 54l-8 4-7 44-2 30 9 2 6-30 6-28z')}
    ${Z('brasG', 'M89 54l8 4 7 44 2 30-9 2-6-30-6-28z')}
    ${Z('ventre', 'M36 64h48l-2 46H38z')}
    ${Z('bassin', 'M38 112h44l4 20H34z')}
    ${Z('jambes', 'M35 134h23l-2 46H38zM62 134h23l-3 46H64z')}
    ${Z('genoux', 'M38 182h18v16H39zM64 182h18l-1 16H64z')}
    ${Z('jambes', 'M39 200h17l-2 38H41zM64 200h17l-2 38H66z')}
    ${Z('pieds', 'M40 240h14l2 10H34zM66 240h14l6 10H64z')}</g>`;
  const dos = `<g transform="translate(140 0)">
    ${Z('nuque', 'M49 30h22l5 21H44z')}
    ${Z('tete', 'M60 6a15 17 0 1 1 0 30a15 17 0 1 1 0-30z')}
    ${Z('epaules', 'M34 54c4-5 13-6 26-6s22 1 26 6l2 8H32z')}
    ${Z('brasG', 'M31 54l-8 4-7 44-2 30 9 2 6-30 6-28z')}
    ${Z('brasD', 'M89 54l8 4 7 44 2 30-9 2-6-30-6-28z')}
    ${Z('haut-dos', 'M36 64h48l-1 24H37z')}
    ${Z('bas-dos', 'M37 90h46l-1 20H38z')}
    ${Z('bassin', 'M38 112h44l4 20H34z')}
    ${Z('jambes', 'M35 134h23l-2 46H38zM62 134h23l-3 46H64z')}
    ${Z('genoux', 'M38 182h18v16H39zM64 182h18l-1 16H64z')}
    ${Z('jambes', 'M39 200h17l-2 38H41zM64 200h17l-2 38H66z')}
    ${Z('pieds', 'M40 240h14l2 10H34zM66 240h14l6 10H64z')}</g>`;
  return `<div class="corps"><svg viewBox="0 0 260 256" role="group" aria-label="Touchez là où vous avez mal">${face}${dos}</svg>
    <div class="corps-l"><span>De face</span><span>De dos</span></div></div>`;
}

// Lou, l'assistante du carnet (version 9) : un petit personnage tout rond (une tête qui flotte, comme le coach
// d'Ascension), bleu-vert, avec une petite coiffe de soignant à croix et de grands yeux doux.
// .lou.joie = yeux qui sourient ; .lou.pense = elle réfléchit (elle penche, trois petits points). Animations en CSS.
let nLou = 0;
export function lou(cls = '') {
  const k = 'lou' + (++nLou);
  return `<svg class="lou ${cls}" viewBox="0 0 140 132" aria-hidden="true" focusable="false">
  <defs><radialGradient id="${k}t" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#9FDCD2"/><stop offset=".5" stop-color="#2E8E89"/><stop offset="1" stop-color="#155A5D"/></radialGradient>
    <linearGradient id="${k}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E4EFEC"/></linearGradient></defs>
  <ellipse class="lou-ombre" cx="70" cy="125" rx="30" ry="4.5"/>
  <g class="lou-corps">
    <circle cx="70" cy="66" r="46" fill="url(#${k}t)"/>
    <ellipse cx="53" cy="44" rx="15" ry="8.5" fill="#fff" opacity=".18" transform="rotate(-24 53 44)"/>
    <g class="lou-coiffe"><path d="M40 30 Q70 11 100 30 L96 41 Q70 31 44 41 Z" fill="url(#${k}c)"/>
      <path d="M70 19.5v12M64 25.5h12" stroke="#D9534F" stroke-width="3.6" stroke-linecap="round"/></g>
    <ellipse cx="47" cy="83" rx="7" ry="4" fill="#FF8E8A" opacity=".7"/><ellipse cx="93" cy="83" rx="7" ry="4" fill="#FF8E8A" opacity=".7"/>
    <g class="lou-yeux"><rect class="lou-oeil" x="51" y="60" width="10" height="20" rx="5"/><rect class="lou-oeil" x="79" y="60" width="10" height="20" rx="5"/>
      <path class="lou-rire" d="M50 72 Q56 63 62 72 M78 72 Q84 63 90 72"/></g>
  </g>
  <g class="lou-points"><circle cx="118" cy="18" r="3.2"/><circle cx="128" cy="11" r="2.4"/><circle cx="135" cy="5.5" r="1.7"/></g></svg>`;
}
