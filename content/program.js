// Programme complet de 30 jours. Les journées « lesson » viennent des fichiers week*.js ;
// les révisions, l'examen blanc et le bilan final sont générés par le moteur (js/engine.js)
// à partir de la banque de questions et de tes résultats.
import { WEEK1 } from './week1.js';
import { WEEK2 } from './week2.js';
import { WEEK3 } from './week3.js';
import { WEEK4 } from './week4.js';

const review = (day, week, title, subtitle, days, sim) => ({
  day, week, type: 'review', title, subtitle, reviewDays: days, sim, theme: null,
  intro: 'Journée de révision générale : pas de nouvelle leçon. Tu retravailles la semaine écoulée, en priorité les questions que tu as ratées et les thèmes où ta maîtrise est la plus faible.',
});

export const DAYS = [
  ...WEEK1.map(d => ({ ...d, week: 1, type: 'lesson' })),
  review(7, 1, 'Révision : semaine 1', 'Panneaux, feux et marquages', [1, 2, 3, 4, 5, 6]),
  ...WEEK2.map(d => ({ ...d, week: 2, type: 'lesson' })),
  review(14, 2, 'Révision : semaine 2', 'Priorités, intersections, ronds-points', [8, 9, 10, 11, 12, 13], 'sim-priorite-droite'),
  ...WEEK3.map(d => ({ ...d, week: 3, type: 'lesson' })),
  review(21, 3, 'Révision : semaine 3', 'Vitesses, placement, dépassements', [15, 16, 17, 18, 19, 20], 'sim-depassement'),
  ...WEEK4.map(d => ({ ...d, week: 4, type: 'lesson' })),
  review(28, 4, 'Révision : semaine 4', 'Usagers, autoroute, stationnement, sécurité', [22, 23, 24, 25, 26, 27]),
  { day: 29, week: 5, type: 'exam', title: 'Examen blanc', subtitle: '40 questions sur tout le programme', theme: null,
    intro: 'Comme à l’épreuve théorique du Code : 40 questions tirées de tout le programme. Objectif : 35 bonnes réponses ou plus. Les corrections détaillées s’affichent après chaque question pour que tu continues à apprendre.' },
  { day: 30, week: 5, type: 'final', title: 'Bilan final et consolidation', subtitle: 'Tes points faibles, une dernière fois', theme: null,
    intro: 'Dernière séance : des questions ciblées sur tes thèmes les plus faibles et tes erreurs récurrentes, puis ton bilan complet. Pense aussi à t’entraîner à l’oral de l’examen pratique (onglet Examen).' },
].sort((a, b) => a.day - b.day);

export const TOTAL_DAYS = 30;
