// Vérifie la cohérence du contenu pédagogique : node tools/validate-content.mjs
import { DAYS } from '../content/program.js';
import { SIMULATIONS } from '../content/simulations.js';
import { SOURCES } from '../content/sources.js';
import { THEMES } from '../content/themes.js';
import { VERIFS, PS, EXAM_INFO } from '../content/exam.js';
import { SIGN_NAMES } from '../js/svg/signs.js';

const errors = []; const warn = []; const ids = new Set();
const err = (m) => errors.push(m);
const checkSigns = (where, codes = []) => codes.forEach(c => SIGN_NAMES[c] || err(`${where} : panneau inconnu ${c}`));
const checkScene = (where, sc) => { if (sc) for (const e of sc.els || []) if (e.t === 'sign') checkSigns(where, [e.code]); };
const checkQ = (where, q, needId = true) => {
  if (needId) { if (!q.id) err(`${where} : id manquant`); else if (ids.has(q.id)) err(`id dupliqué ${q.id}`); else ids.add(q.id); }
  if (q.type === 'short') { if (!q.expected) err(`${where} : réponse attendue manquante`); }
  else {
    if (!Array.isArray(q.choices) || q.choices.length < 2) err(`${where} : choix insuffisants`);
    if (!Array.isArray(q.answer) || !q.answer.length) err(`${where} : réponse manquante`);
    for (const a of q.answer || []) if (a < 0 || a >= (q.choices || []).length) err(`${where} : index de réponse ${a} hors limites`);
    for (const k of Object.keys(q.why || {})) if (Number(k) >= q.choices.length) err(`${where} : why[${k}] hors limites`);
    for (const k of Object.keys(q.why || {})) if ((q.answer || []).includes(Number(k))) warn.push(`${where} : why sur une bonne réponse (${k})`);
  }
  if (!q.explain && q.type !== 'short' && !q.prompt) err(`${where} : explication manquante`);
  checkSigns(where, q.signs); checkScene(where, q.scene);
};

const days = DAYS.map(d => d.day);
for (let i = 1; i <= 30; i++) if (!days.includes(i)) err(`jour ${i} manquant`);
let nQ = 0;
for (const d of DAYS) {
  const w = `J${d.day}`;
  if (d.type === 'lesson') {
    if (!THEMES[d.theme]) err(`${w} : thème inconnu ${d.theme}`);
    const L = d.lesson; ['intro', 'rules', 'when', 'mistakes', 'examples', 'memo'].forEach(k => L?.[k] || err(`${w} : leçon sans ${k}`));
    for (const [k] of L.rules) if (!'ORPE'.includes(k)) err(`${w} : nature inconnue ${k}`);
    (d.visuals || []).forEach((v, i) => { checkSigns(`${w} visuel ${i}`, v.signs); checkScene(`${w} visuel ${i}`, v.scene); });
    if (!d.visuals?.length) err(`${w} : aucun visuel`);
    checkQ(`${w} situation`, d.situation, false);
    if ((d.quiz || []).length < 6) err(`${w} : moins de 6 questions`);
    for (const q of d.quiz) { checkQ(`${w} ${q.id}`, q); nQ++; }
    for (const s of d.sources || []) if (!SOURCES[s]) err(`${w} : source inconnue ${s}`);
    if (!d.sources?.length) err(`${w} : aucune source`);
  }
  if (d.sim && !SIMULATIONS.find(s => s.id === d.sim)) err(`${w} : simulation inconnue ${d.sim}`);
}
for (const s of SIMULATIONS) s.steps.forEach((st, i) => checkQ(`${s.id} étape ${i + 1}`, st, false));
for (const v of VERIFS) { if (!v.q || !v.a || !v.secu?.q || !v.secu?.a) err(`examen ${v.id} incomplet`); }
for (const p of PS) if (!p.q || !p.a) err(`premiers secours ${p.id} incomplet`);
for (const s of EXAM_INFO.sources) if (!SOURCES[s]) err(`examen : source inconnue ${s}`);

console.log(`Jours : ${DAYS.length} · questions de quiz : ${nQ} · simulations : ${SIMULATIONS.length} (${SIMULATIONS.reduce((a, s) => a + s.steps.length, 0)} scènes) · vérifications : ${VERIFS.length} · premiers secours : ${PS.length}`);
warn.forEach(w => console.log('⚠', w));
if (errors.length) { errors.forEach(e => console.log('✗', e)); process.exit(1); }
console.log('✓ Contenu cohérent');
