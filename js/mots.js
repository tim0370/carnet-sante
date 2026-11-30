// Mots médicaux expliqués simplement : dans les résumés et les notes, ils deviennent touchables.
import { esc, nl, confirmer, ACTIONS } from './ui.js';

// Clé = le mot tel qu'il apparaît (sans majuscule obligatoire) ; les variantes pointent vers la même explication.
const L = {
  'tumeur neuroendocrine': ['Tumeur neuroendocrine (TNE)', 'Une tumeur qui naît de cellules qui fabriquent des hormones. Celles « bien différenciées » et de grade 1 grossissent en général lentement.'],
  'TNE': '=tumeur neuroendocrine',
  'bien différenciée': ['Bien différenciée', 'Les cellules de la tumeur ressemblent encore beaucoup aux cellules normales. C’est plutôt rassurant.'],
  'grade 1': ['Grade 1', 'Le grade dit à quelle vitesse une tumeur grossit. Le grade 1 est le plus lent.'],
  'Ki-67': ['Ki-67', 'Un chiffre qui mesure combien de cellules de la tumeur se divisent. Plus il est bas, plus la tumeur est lente. 1 % est très bas.'],
  'pT1N0': ['pT1N0', 'Code utilisé après l’analyse : T1 = petite tumeur, N0 = aucun ganglion touché.'],
  'biopsie': ['Biopsie', 'Petit prélèvement d’un morceau de tissu, analysé ensuite au microscope.'],
  'écho-endoscopie': ['Écho-endoscopie', 'Examen avec un tube souple passé par la bouche, muni d’une petite sonde d’échographie, pour voir le pancréas de très près.'],
  'cœlioscopie': ['Cœlioscopie', 'Opération faite par quelques petites ouvertures dans le ventre, avec une caméra, au lieu d’une grande cicatrice.'],
  'pancréas': ['Pancréas', 'Organe derrière l’estomac. Il aide à digérer et fabrique l’insuline, qui règle le sucre dans le sang.'],
  'Wirsung': ['Canal de Wirsung', 'Le canal principal du pancréas, qui amène le suc digestif vers l’intestin.'],
  'TEP': ['TEP scanner', 'Examen d’imagerie avec un produit légèrement radioactif injecté, qui montre les zones du corps qui fonctionnent différemment.'],
  'Dotatoc': ['TEP au Ga-DOTATOC', 'TEP scanner avec un produit qui se fixe spécialement sur les tumeurs neuroendocrines.'],
  'FDG': ['TEP au FDG', 'TEP scanner avec un sucre marqué : il montre les zones du corps qui consomment beaucoup de sucre.'],
  'scanner': ['Scanner', 'Radio en trois dimensions qui montre l’intérieur du corps en tranches.'],
  'IRM': ['IRM', 'Examen avec un gros aimant, sans rayons, qui donne des images très précises (cerveau, moelle, foie…).'],
  'EMG': ['EMG (électromyogramme)', 'Examen qui mesure le bon fonctionnement des nerfs et des muscles, avec de petites stimulations électriques.'],
  'électromyogramme': '=EMG',
  'fibromyalgie': ['Fibromyalgie', 'Maladie qui donne des douleurs dans tout le corps, une grande fatigue et un sommeil peu reposant. Les examens sont normaux, mais les douleurs sont bien réelles.'],
  'SADAM': ['SADAM', 'Syndrome algo-dysfonctionnel de l’appareil manducateur : douleurs et blocages de la mâchoire, souvent liés au fait de serrer les dents.'],
  'bruxisme': ['Bruxisme', 'Le fait de serrer ou de grincer des dents, souvent la nuit, sans s’en rendre compte.'],
  'gouttière': ['Gouttière', 'Protection en plastique portée sur les dents, souvent la nuit, pour soulager la mâchoire.'],
  'cone beam': ['Cone beam', 'Petit scanner des dents et des mâchoires.'],
  'diverticules': ['Diverticules', 'Petites poches qui se forment dans la paroi de l’intestin. Très fréquentes, souvent sans gravité.'],
  'polypes': ['Polypes', 'Petites excroissances dans l’intestin. On les retire pendant la coloscopie pour les analyser.'],
  'hémorroïdes': ['Hémorroïdes', 'Veines gonflées au niveau de l’anus. Elles peuvent saigner.'],
  'coloscopie': ['Coloscopie', 'Examen de l’intérieur de l’intestin avec une caméra, sous anesthésie.'],
  'colique néphrétique': ['Colique néphrétique', 'Très forte douleur du rein, souvent due à un petit calcul qui bloque l’écoulement de l’urine.'],
  'ACR 2': ['ACR 2', 'Classement des mammographies : ACR 2 veut dire « anomalie bénigne », sans gravité.'],
  'hyperplasies nodulaires focales': ['Hyperplasie nodulaire focale (HNF)', 'Zone du foie où les cellules sont plus nombreuses. C’est le plus souvent bénin.'],
  'ganglions': ['Ganglions', 'Petites boules du système de défense du corps, qui peuvent gonfler ou devenir sensibles.'],
  'kyste': ['Kyste', 'Petite poche remplie de liquide, le plus souvent sans gravité.'],
  'vertèbres C4 et C7': ['Vertèbres C4 à C7', 'Les vertèbres du bas du cou.'],
  'rachis cervical': ['Rachis cervical', 'La colonne vertébrale au niveau du cou.'],
  'moelle': ['Moelle épinière', 'Le gros cordon de nerfs qui passe dans la colonne vertébrale.'],
  'endocrinologue': ['Endocrinologue', 'Médecin des hormones et du diabète.'],
  'gastro-entérologue': ['Gastro-entérologue', 'Médecin du tube digestif : estomac, intestin, foie, pancréas.'],
  'stomatologue': ['Stomatologue', 'Médecin de la bouche et des mâchoires.'],
  'rhumatologue': ['Rhumatologue', 'Médecin des os, des articulations et des douleurs.'],
  'neurologue': ['Neurologue', 'Médecin du cerveau et des nerfs.'],
  'Innohep': ['Innohep', 'Piqûres pour éviter les caillots de sang après une opération.'],
  'Néfopam': ['Néfopam', 'Médicament contre la douleur.'],
  'Inexium': ['Inexium', 'Médicament qui protège l’estomac (contre l’acidité).'],
  'Spasfon': ['Spasfon', 'Médicament contre les crampes du ventre.'],
  'Quviviq': ['Quviviq', 'Médicament pour aider à dormir.'],
  'TENS': ['TENS', 'Petit appareil qui envoie de légères impulsions électriques sur la peau pour calmer la douleur.'],
  'kétamine': ['Kétamine', 'Médicament donné à l’hôpital, à petite dose, contre les douleurs difficiles à soulager.'],
  'petit diabète': ['Petit diabète', 'Taux de sucre dans le sang un peu trop élevé à jeun. À surveiller avec des prises de sang.'],
  'pancréatite chronique': ['Pancréatite chronique', 'Inflammation du pancréas qui dure dans le temps et peut donner des douleurs du ventre.'],
  'rectocolite hémorragique': ['Rectocolite hémorragique', 'Inflammation de longue durée du rectum et du côlon, qui peut faire saigner.'],
};
const cle = k => k.toLowerCase();
const DICO = new Map(Object.entries(L).map(([k, v]) => [cle(k), v]));
const def = k => { let v = DICO.get(cle(k)); while (typeof v === 'string') v = DICO.get(cle(v.slice(1))); return v; };
// Pour Lou : chaque mot du lexique avec son explication [mot, [titre, texte]] (les variantes comprises).
export const lexique = () => Object.keys(L).map(k => [k, def(k)]).filter(([, d]) => d);
const motif = new RegExp(`(?<![\\p{L}\\d-])(${Object.keys(L).sort((a, b) => b.length - a.length).map(k => esc(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\d])`, 'giu');

// Texte brut -> HTML où chaque mot connu (une fois par texte) est un bouton.
export function expliquer(texte) {
  const vus = new Set();
  return nl(texte).replace(motif, m => {
    const d = def(m);
    if (!d || vus.has(d[0])) return m;
    vus.add(d[0]);
    return `<span class="lex" role="button" tabindex="0" data-act="lex" data-m="${esc(m)}">${m}</span>`;
  });
}

ACTIONS.lex = (el, e) => {
  e?.stopPropagation();
  const d = def(el.dataset.m);
  if (d) confirmer({ titre: d[0], texte: d[1], oui: 'J’ai compris', non: '' });
};
