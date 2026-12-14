// Moteur pédagogique local (sans IA) : banque de questions, maîtrise par thème, révisions adaptatives,
// construction des séances, séries, badges et objectifs.
import { DAYS, TOTAL_DAYS } from '../content/program.js';
import { THEMES } from '../content/themes.js';
import { SIMULATIONS } from '../content/simulations.js';
import { getState, save } from './store.js';

export const dayObj = (n) => DAYS.find(d => d.day === Number(n));

// ---------- Banque de questions ----------
export const QUESTIONS = {};
for (const d of DAYS) for (const q of (d.quiz || [])) QUESTIONS[q.id] = { ...q, day: d.day, theme: q.theme || d.theme };
export const qById = (id) => QUESTIONS[id];

// ---------- Dates ----------
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayDiff = (a, b) => Math.round((new Date(a + 'T12:00') - new Date(b + 'T12:00')) / 864e5);
export const fmtDate = (s) => s ? new Date(s + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '';

// ---------- Avancement ----------
export const isDone = (n) => !!getState().days[n]?.done;
export const doneCount = () => Object.values(getState().days).filter(d => d.done).length;
export function currentDay() { for (let i = 1; i <= TOTAL_DAYS; i++) if (!isDone(i)) return i; return null; }
export const isUnlocked = (n) => n <= (currentDay() || TOTAL_DAYS);
export const doneToday = () => Object.entries(getState().days).filter(([, d]) => d.done && d.date === today()).map(([k]) => Number(k));

const ymd = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const prevDay = (s) => { const t = new Date(s + 'T12:00'); t.setDate(t.getDate() - 1); return ymd(t); };
// Série : jours calendaires consécutifs avec au moins une séance terminée (aujourd'hui ou hier inclus).
export function streak() {
  const dates = new Set(Object.values(getState().days).filter(d => d.done).map(d => d.date));
  let cur = today();
  if (!dates.has(cur)) { cur = prevDay(cur); if (!dates.has(cur)) return 0; }
  let s = 0; while (dates.has(cur)) { s++; cur = prevDay(cur); }
  return s;
}
export function bestStreak() {
  const dates = [...new Set(Object.values(getState().days).filter(d => d.done).map(d => d.date))].sort();
  let best = 0, run = 0, prev = null;
  for (const d of dates) { run = prev && dayDiff(d, prev) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}

export function averageScore() {
  const ds = Object.values(getState().days).filter(d => d.done && d.total);
  if (!ds.length) return null;
  return Math.round(ds.reduce((s, d) => s + d.pct, 0) / ds.length);
}

// ---------- Maîtrise par thème ----------
export function mastery(theme) {
  const at = getState().attempts.filter(a => a.theme === theme).slice(-20);
  if (!at.length) return { pct: null, n: 0 };
  let w = 0, s = 0; at.forEach((a, i) => { const wi = i + 1; w += wi; s += a.ok ? wi : 0; });
  return { pct: Math.round(100 * s / w), n: getState().attempts.filter(a => a.theme === theme).length };
}
export const masteryLabel = (p) => p == null ? 'Pas encore vu' : p >= 90 ? 'Maîtrisé' : p >= 75 ? 'Solide' : p >= 50 ? 'En progrès' : 'À travailler';
export function weakThemes() {
  return Object.keys(THEMES).map(t => ({ t, ...mastery(t) })).filter(m => m.pct != null && m.n >= 3 && m.pct < 70).sort((a, b) => a.pct - b.pct);
}
export const studiedThemes = () => [...new Set(DAYS.filter(d => d.theme && isDone(d.day)).map(d => d.theme))];

export function errorHistory(limit = 40) {
  return getState().attempts.filter(a => !a.ok).slice(-limit).reverse();
}
export function failedQuestionIds() {
  return Object.entries(getState().qstats).filter(([id, s]) => QUESTIONS[id] && s.box === 1 && s.seen > 0 && !s.lastOk).map(([id]) => id);
}

// ---------- Enregistrement des réponses ----------
export function recordAnswer(qid, ok, ctx, day) {
  const st = getState(); const q = QUESTIONS[qid];
  st.attempts.push({ qid, theme: q?.theme, n: q?.n, ok: !!ok, day: day ?? null, date: today(), ctx });
  if (st.attempts.length > 4000) st.attempts.splice(0, st.attempts.length - 4000);
  const s = st.qstats[qid] || { seen: 0, ok: 0, box: 1, last: null, lastOk: false };
  s.seen++; if (ok) s.ok++; s.box = ok ? Math.min(5, s.box + 1) : 1; s.last = today(); s.lastOk = !!ok;
  st.qstats[qid] = s;
  save();
}

// ---------- Sélection adaptative ----------
const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
function priority(id, weakSet) {
  const s = getState().qstats[id]; const q = QUESTIONS[id];
  let p = Math.random() * 0.5;
  if (!s) p += 1; else { if (!s.lastOk) p += 4; p += (5 - s.box); if (s.last === today()) p -= 3; }
  if (weakSet.has(q.theme)) p += 3;
  return p;
}
function pick(ids, count, exclude = new Set()) {
  const weakSet = new Set(weakThemes().map(w => w.t));
  return ids.filter(id => !exclude.has(id)).map(id => [id, priority(id, weakSet)]).sort((a, b) => b[1] - a[1]).slice(0, count).map(x => x[0]);
}
const idsOfDays = (days, { qcmOnly = false } = {}) => Object.values(QUESTIONS).filter(q => days.includes(q.day) && (!qcmOnly || q.type !== 'short')).map(q => q.id);

// Renfort ciblé ajouté aux séances : questions déjà étudiées, en priorité ratées et sur thèmes faibles.
export function reinforcement(dayNum, count = 3) {
  const prev = DAYS.filter(d => d.day < dayNum && d.type === 'lesson').map(d => d.day);
  if (!prev.length) return [];
  const weak = new Set(weakThemes().map(w => w.t));
  const failed = new Set(failedQuestionIds());
  const pool = idsOfDays(prev).filter(id => failed.has(id) || weak.has(QUESTIONS[id].theme));
  if (!pool.length) return pick(idsOfDays(prev), Math.min(2, count)); // révision espacée légère
  return pick(pool, count);
}

export function trainingSet(theme, count = 10) {
  const ids = Object.values(QUESTIONS).filter(q => (!theme || q.theme === theme) && (isDone(q.day) || q.day <= (currentDay() || 30))).map(q => q.id);
  return pick(ids, count);
}
export function errorsSet(count = 12) { return pick(failedQuestionIds(), count); }

// ---------- Construction d'une séance ----------
export function buildSession(n) {
  const d = dayObj(n); const steps = []; let queue = []; let reinforce = [];
  if (d.type === 'lesson') {
    steps.push('lesson', 'visual', 'situation', 'quiz');
    queue = d.quiz.map(q => q.id);
    reinforce = reinforcement(n, 3);
    if (reinforce.length) steps.push('reinforce');
    if (d.sim) steps.push('sim');
  } else if (d.type === 'review') {
    const ex = new Set();
    const a = pick(idsOfDays(d.reviewDays), 7); a.forEach(x => ex.add(x));
    const weak = weakThemes().map(w => w.t);
    const studied = DAYS.filter(x => x.type === 'lesson' && x.day < n).map(x => x.day);
    const b = pick(idsOfDays(studied).filter(id => weak.includes(QUESTIONS[id].theme)), 3, ex); b.forEach(x => ex.add(x));
    const c = pick(idsOfDays(studied), 12 - a.length - b.length, ex);
    queue = shuffle([...a, ...b, ...c]);
    steps.push('intro', 'quiz'); if (d.sim) steps.push('sim');
  } else if (d.type === 'exam') {
    const byTheme = {};
    for (const q of Object.values(QUESTIONS)) if (q.type !== 'short' && q.day < 29) (byTheme[q.theme] ||= []).push(q.id);
    const lists = Object.values(byTheme).map(shuffle); const out = [];
    while (out.length < 40 && lists.some(l => l.length)) for (const l of lists) if (l.length && out.length < 40) out.push(l.pop());
    queue = shuffle(out); steps.push('intro', 'quiz');
  } else if (d.type === 'final') {
    const weak = weakThemes().map(w => w.t); const ex = new Set();
    const a = pick(failedQuestionIds(), 6); a.forEach(x => ex.add(x));
    const b = pick(Object.keys(QUESTIONS).filter(id => weak.includes(QUESTIONS[id].theme)), 6, ex); b.forEach(x => ex.add(x));
    const c = pick(Object.keys(QUESTIONS), 15 - a.length - b.length, ex);
    queue = shuffle([...a, ...b, ...c]); steps.push('intro', 'quiz');
  }
  steps.push('summary');
  return { kind: 'day', day: n, steps, step: 0, queue, reinforce, qi: 0, answers: {}, situation: null, startedAt: Date.now() };
}

export function buildTraining(kind, ids, title) {
  return { kind, title, day: null, steps: ['quiz', 'summary'], step: 0, queue: ids, reinforce: [], qi: 0, answers: {}, startedAt: Date.now() };
}

// Fin de séance : calcul du score, enregistrement, badges
export function finishSession(sess) {
  const st = getState();
  const all = [...sess.queue, ...sess.reinforce];
  const answered = all.filter(id => sess.answers[id]);
  const ok = answered.filter(id => sess.answers[id].ok).length;
  const situationOk = sess.situation ? (sess.situation.ok ? 1 : 0) : 0;
  const total = answered.length + (sess.situation ? 1 : 0);
  const score = ok + situationOk;
  const pct = total ? Math.round(100 * score / total) : 0;
  if (sess.kind === 'day') {
    if (!st.startedAt) st.startedAt = today();
    const prev = st.days[sess.day];
    st.days[sess.day] = { done: true, date: prev?.date || today(), score, total, pct: prev?.done ? Math.max(prev.pct, pct) : pct, completedAt: Date.now(), lastPct: pct };
    if (dayObj(sess.day).type === 'exam') st.exams.push({ date: today(), score: ok, total: answered.length });
  }
  const unlocked = checkBadges({ pct, total });
  save();
  return { score, total, pct, unlocked };
}

// ---------- Badges et objectifs ----------
export const BADGES = [
  { id: 'first', icon: '🚗', name: 'Contact !', desc: 'Terminer ta première séance' },
  { id: 'streak3', icon: '🔥', name: 'Sur la lancée', desc: '3 jours d’affilée' },
  { id: 'streak7', icon: '🔥', name: 'Une semaine pile', desc: '7 jours d’affilée' },
  { id: 'streak14', icon: '🏆', name: 'Régularité de pro', desc: '14 jours d’affilée' },
  { id: 'week1', icon: '🛑', name: 'Signalisation', desc: 'Terminer la semaine 1' },
  { id: 'week2', icon: '⚠️', name: 'Maître des priorités', desc: 'Terminer la semaine 2' },
  { id: 'week3', icon: '🛣️', name: 'Dans le flot', desc: 'Terminer la semaine 3' },
  { id: 'week4', icon: '🛡️', name: 'Conducteur prudent', desc: 'Terminer la semaine 4' },
  { id: 'perfect', icon: '💯', name: 'Sans faute', desc: 'Une séance à 100 %' },
  { id: 'q100', icon: '🧠', name: '100 réponses', desc: 'Répondre à 100 questions' },
  { id: 'q400', icon: '📚', name: '400 réponses', desc: 'Répondre à 400 questions' },
  { id: 'sim1', icon: '🎬', name: 'Première simulation', desc: 'Terminer une simulation' },
  { id: 'simAll', icon: '🎥', name: 'Toutes les scènes', desc: 'Terminer toutes les simulations' },
  { id: 'oral3', icon: '🗣️', name: 'Prêt pour l’oral', desc: '3 simulations d’oral d’examen' },
  { id: 'exam35', icon: '🎓', name: 'Examen blanc réussi', desc: '35/40 ou plus à l’examen blanc' },
  { id: 'master', icon: '⭐', name: 'Spécialiste', desc: 'Un thème maîtrisé à 90 % (10 réponses min.)' },
  { id: 'finish', icon: '🏁', name: 'Programme terminé', desc: 'Terminer les 30 jours' },
];
export function checkBadges(last = {}) {
  const st = getState(); const got = []; const give = (id) => { if (!st.badges[id]) { st.badges[id] = today(); got.push(BADGES.find(b => b.id === id)); } };
  if (doneCount() >= 1) give('first');
  const bs = Math.max(bestStreak(), streak());
  if (bs >= 3) give('streak3'); if (bs >= 7) give('streak7'); if (bs >= 14) give('streak14');
  [[1, 7], [2, 14], [3, 21], [4, 28]].forEach(([w, end]) => { let all = true; for (let i = end - 6; i <= end; i++) if (!isDone(i)) all = false; if (all) give('week' + w); });
  if (last.total >= 5 && last.pct === 100) give('perfect');
  if (st.attempts.length >= 100) give('q100'); if (st.attempts.length >= 400) give('q400');
  const sd = Object.values(st.sims).filter(s => s.done).length;
  if (sd >= 1) give('sim1'); if (sd >= SIMULATIONS.length) give('simAll');
  if (st.oral.length >= 3) give('oral3');
  if (st.exams.some(e => e.score >= 35)) give('exam35');
  if (Object.keys(THEMES).some(t => { const m = mastery(t); return m.n >= 10 && m.pct >= 90; })) give('master');
  if (isDone(30)) give('finish');
  return got;
}

export function weekOf(n) { return n <= 7 ? 1 : n <= 14 ? 2 : n <= 21 ? 3 : n <= 28 ? 4 : 5; }
export function weeklyGoals() {
  const st = getState(); const w = weekOf(currentDay() || 30);
  const range = w === 5 ? [29, 30] : [(w - 1) * 7 + 1, w * 7];
  const days = []; for (let i = range[0]; i <= range[1]; i++) days.push(i);
  const done = days.filter(isDone);
  const pcts = done.map(i => st.days[i].pct);
  const avg = pcts.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length) : null;
  const extra = Object.values(st.sims).filter(s => s.done && days.includes(s.dayHint)).length + st.oral.filter(o => o.week === w).length;
  return { week: w, goals: [
    { label: `Terminer les ${days.length} séances de la semaine`, cur: done.length, max: days.length },
    { label: 'Score moyen de la semaine ≥ 80 %', cur: avg ?? 0, max: 80, unit: '%' },
    { label: 'Faire 1 simulation ou 1 oral d’examen', cur: Math.min(1, extra), max: 1 },
  ] };
}

export function recordSim(id, score, total, dayHint) {
  const st = getState(); const prev = st.sims[id];
  st.sims[id] = { done: true, best: Math.max(prev?.best || 0, score), total, date: today(), dayHint: dayHint || prev?.dayHint || null };
  const got = checkBadges(); save(); return got;
}
export function recordOral(score, ids) {
  const st = getState(); st.oral.push({ date: today(), score, ids, week: weekOf(currentDay() || 30) });
  const got = checkBadges(); save(); return got;
}
