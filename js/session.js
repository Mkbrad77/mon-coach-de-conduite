// Déroulé d'une séance : leçon → illustration → situation → quiz → renfort ciblé → (simulation) → bilan.
// L'état de la séance est sauvegardé à chaque étape : on peut fermer l'application et reprendre.
import { getState, save } from './store.js';
import { dayObj, buildSession, buildTraining, recordAnswer, finishSession, qById, mastery, masteryLabel, doneCount, weakThemes, trainingSet, errorsSet, currentDay } from './engine.js';
import { THEMES } from '../content/themes.js';
import { SIMULATIONS } from '../content/simulations.js';
import { esc, visual, sourcesBlock, natureChip, themeChip, mountQuestion, progressRing, badgeToasts } from './ui.js';
import { runSim } from './sims.js';

const STEP_NAMES = { lesson: 'Leçon', visual: 'Illustration', situation: 'Situation', intro: 'Consignes', quiz: 'Quiz', reinforce: 'Renfort', sim: 'Simulation', summary: 'Bilan' };

export function lessonHTML(d) {
  const L = d.lesson;
  const list = (title, items, cls = '') => items?.length ? `<section class="l-sec ${cls}"><h4>${title}</h4><ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>` : '';
  return `<article class="card lesson">
    <div class="l-head">${themeChip(d.theme)}<span class="muted small">Jour ${d.day} · ≈ 5 min de lecture</span></div>
    <h2>${esc(d.title)}</h2><p class="subtitle">${esc(d.subtitle || '')}</p>
    <p class="intro">${esc(L.intro)}</p>
    <section class="l-sec rules"><h4>📌 La règle à retenir</h4><ul class="rules">${L.rules.map(([k, t]) => `<li>${natureChip(k)} ${esc(t)}</li>`).join('')}</ul></section>
    ${list('🧭 Quand ça s’applique', L.when)}
    ${list('⚠️ Erreurs fréquentes à éviter', L.mistakes, 'warn')}
    ${list('🔀 Exceptions importantes', L.exceptions)}
    ${list('🚗 Exemples concrets', L.examples)}
    ${L.deeper?.length ? `<details class="deeper"><summary>🔎 Pour aller plus loin</summary>${L.deeper.map(x => `<h5>${esc(x.h)}</h5><p>${esc(x.p)}</p>`).join('')}</details>` : ''}
    <div class="memo">💡 ${esc(L.memo)}</div>
    ${sourcesBlock(d.sources)}
  </article>`;
}

function header(sess, title) {
  const n = sess.steps.length;
  return `<header class="s-head"><a class="icon-btn" href="#/" aria-label="Quitter (ta progression est sauvegardée)">✕</a>
    <div class="s-title"><b>${esc(title)}</b><small>${STEP_NAMES[sess.steps[sess.step]]} · étape ${sess.step + 1}/${n}</small></div></header>
    <div class="steps">${sess.steps.map((s, i) => `<span class="${i < sess.step ? 'done' : i === sess.step ? 'cur' : ''}" title="${STEP_NAMES[s]}"></span>`).join('')}</div>`;
}

export function startDay(n) {
  const st = getState();
  if (!st.session || st.session.kind !== 'day' || st.session.day !== n) { st.session = buildSession(n); save(); }
  return st.session;
}
export function startTraining(kind, arg) {
  const st = getState();
  let ids, title;
  if (kind === 'theme') { ids = trainingSet(arg, 10); title = `Entraînement : ${THEMES[arg]?.name}`; }
  else if (kind === 'errors') { ids = errorsSet(12); title = 'Mes erreurs à corriger'; }
  else { ids = trainingSet(null, 10); title = 'Entraînement mélangé'; }
  st.session = buildTraining('train', ids, title); save();
  return st.session;
}

export function renderSession(root) {
  const st = getState(); const sess = st.session;
  if (!sess) { location.hash = '#/'; return; }
  const d = sess.kind === 'day' ? dayObj(sess.day) : null;
  const title = d ? `Jour ${d.day} — ${d.title}` : sess.title;
  const step = sess.steps[sess.step];
  const next = () => { sess.step++; save(); renderSession(root); window.scrollTo(0, 0); };
  root.innerHTML = `<div class="session">${header(sess, title)}<div class="s-body"></div></div>`;
  const body = root.querySelector('.s-body');

  if (step === 'lesson') {
    body.innerHTML = lessonHTML(d) + `<button class="btn primary big" data-next>J’ai compris → Illustration</button>`;
  } else if (step === 'visual') {
    body.innerHTML = `<div class="card"><h3>👀 Observe la situation</h3><p class="muted small">Repère les éléments importants : panneaux, marquages, positions des usagers, trajectoires.</p>${(d.visuals || []).map(v => visual(v)).join('')}</div><button class="btn primary big" data-next>Passer à la situation pratique</button>`;
  } else if (step === 'situation') {
    body.innerHTML = `<div class="q-host"></div>`;
    mountQuestion(body.querySelector('.q-host'), { ...d.situation, q: d.situation.prompt }, { decision: true, label: '🚦 Situation pratique — réponds avant de voir la correction' }, (ok, info) => {
      sess.situation = { ok, decision: info.decision }; next();
    });
  } else if (step === 'intro') {
    const weak = weakThemes();
    body.innerHTML = `<div class="card"><h2>${esc(d.title)}</h2><p class="subtitle">${esc(d.subtitle || '')}</p><p>${esc(d.intro)}</p>
      <p><b>${sess.queue.length} questions</b> préparées pour toi${weak.length ? `, en ciblant tes thèmes fragiles : ${weak.slice(0, 3).map(w => themeChip(w.t)).join(' ')}` : ''}.</p>
      ${d.type === 'review' ? `<details class="deeper"><summary>📖 Fiches mémo de la semaine</summary><ul>${d.reviewDays.map(n => { const x = dayObj(n); return `<li><b>J${n} — ${esc(x.title)}</b> : ${esc(x.lesson.memo)}</li>`; }).join('')}</ul></details>` : ''}
      </div><button class="btn primary big" data-next>Commencer</button>`;
  } else if (step === 'quiz' || step === 'reinforce') {
    const list = step === 'quiz' ? sess.queue : sess.reinforce;
    const key = step === 'quiz' ? 'qi' : 'ri'; sess[key] ||= 0;
    if (sess[key] >= list.length) { next(); return; }
    const id = list[sess[key]]; const q = qById(id);
    const isR = step === 'reinforce';
    const label = isR
      ? `🎯 Renfort ciblé ${sess[key] + 1}/${list.length} — ${THEMES[q.theme]?.name} <small>(question du jour ${q.day}, choisie selon tes erreurs)</small>`
      : `Question ${sess[key] + 1}/${list.length}${sess.kind !== 'day' || d.type !== 'lesson' ? ` · ${THEMES[q.theme]?.icon || ''} ${esc(THEMES[q.theme]?.name || '')}` : ''}`;
    body.innerHTML = `<div class="q-host"></div>`;
    mountQuestion(body.querySelector('.q-host'), q, { label }, (ok) => {
      recordAnswer(id, ok, sess.kind === 'day' ? (isR ? 'reinforce' : d.type) : 'train', sess.day);
      (sess.answers ||= {})[id] = { ok };
      sess[key]++; save();
      if (sess[key] >= list.length) next(); else { renderSession(root); window.scrollTo(0, 0); }
    });
  } else if (step === 'sim') {
    const sim = SIMULATIONS.find(s => s.id === d.sim);
    body.innerHTML = `<div class="card"><h3>🎬 Simulation du jour (facultative)</h3><p><b>${esc(sim.title)}</b> — ${esc(sim.intro)}</p><p class="muted small">≈ 3 minutes. Tu peux aussi la faire plus tard depuis l’onglet Entraînement.</p>
      <div class="row"><button class="btn primary" data-sim>Lancer la simulation</button><button class="btn" data-next>Passer</button></div></div><div class="sim-host"></div>`;
    body.querySelector('[data-sim]').onclick = () => { body.innerHTML = '<div class="sim-host"></div>'; runSim(body.querySelector('.sim-host'), sim, () => next(), d.day); };
  } else if (step === 'summary') {
    if (!sess.result) { sess.result = finishSession(sess); save(); badgeToasts(sess.result.unlocked); }
    body.innerHTML = summaryHTML(sess, d);
    body.querySelector('[data-home]').onclick = () => { getState().session = null; save(); location.hash = '#/'; };
    const re = body.querySelector('[data-errors]');
    if (re) re.onclick = () => { startTraining('errors'); if (location.hash === '#/session') renderSession(root); else location.hash = '#/session'; };
  }
  body.querySelectorAll('[data-next]').forEach(b => b.onclick = next);
}

function summaryHTML(sess, d) {
  const r = sess.result; const all = [...sess.queue, ...(sess.reinforce || [])];
  const notions = {};
  for (const id of all) { const a = sess.answers?.[id]; if (!a) continue; const q = qById(id); const k = q.n || THEMES[q.theme].name; (notions[k] ||= { ok: 0, ko: 0 }); a.ok ? notions[k].ok++ : notions[k].ko++; }
  const good = Object.entries(notions).filter(([, v]) => !v.ko).map(([k]) => k);
  const bad = Object.entries(notions).filter(([, v]) => v.ko).map(([k]) => k);
  const errors = all.filter(id => sess.answers?.[id] && !sess.answers[id].ok).map(qById);
  const themes = [...new Set(all.map(id => qById(id).theme))];
  const msg = r.pct >= 90 ? 'Excellent travail !' : r.pct >= 75 ? 'Très bien, continue comme ça.' : r.pct >= 50 ? 'C’est en progrès. Les erreurs d’aujourd’hui reviendront dans tes prochaines séances.' : 'Séance difficile : c’est normal, l’application va te reproposer ces notions.';
  const okN = Object.values(sess.answers || {}).filter(a => a.ok).length;
  const exam = d?.type === 'exam' ? `<p class="exam-res ${okN >= 35 ? 'good' : 'bad'}">Examen blanc : <b>${okN}/${sess.queue.length}</b> — ${okN >= 35 ? 'réussi ✓' : 'pas encore'} (seuil de réussite de l’épreuve théorique : 35/40).</p>` : '';
  return `<div class="card summary"><h2>Bilan de la séance</h2>
    <div class="sum-top">${progressRing(r.pct, 96, r.pct + '%')}<div><p class="big-num">${r.score}/${r.total}</p><p>${msg}</p>${sess.situation ? `<p class="small muted">Situation pratique : ${sess.situation.ok ? '✓ réussie' : '✗ à revoir'}</p>` : ''}</div></div>
    ${exam}
    ${d ? `<p class="small"><b>Progression :</b> jour ${d.day} terminé · ${doneCount()}/30 jours effectués${currentDay() ? ` · prochain : jour ${currentDay()}` : ' · programme terminé 🎉'}</p>` : ''}
    </div>
    <div class="card"><h3>✅ Notions maîtrisées</h3>${good.length ? `<ul class="tags">${good.map(n => `<li class="tag ok">${esc(n)}</li>`).join('')}</ul>` : '<p class="muted">Aucune notion sans faute cette fois.</p>'}
    <h3>🔁 Notions à retravailler</h3>${bad.length ? `<ul class="tags">${bad.map(n => `<li class="tag ko">${esc(n)}</li>`).join('')}</ul><p class="small muted">Elles reviendront automatiquement dans les renforts et les révisions.</p>` : '<p class="muted">Rien à retravailler : bravo !</p>'}</div>
    ${errors.length ? `<div class="card"><h3>❌ Tes erreurs</h3><ol class="errors">${errors.map(q => `<li><p><b>${esc(q.q)}</b></p>${q.type === 'short' ? `<p>Réponse attendue : ${esc(q.expected)}</p>` : `<p>Bonne réponse : ${q.answer.map(i => esc(q.choices[i])).join(' / ')}</p>`}<p class="rule">📌 ${esc(q.rule || q.explain)}</p></li>`).join('')}</ol></div>` : ''}
    <div class="card"><h3>📈 Maîtrise des thèmes travaillés</h3>${themes.map(t => { const m = mastery(t); return `<div class="bar-row"><span>${THEMES[t].icon} ${esc(THEMES[t].name)}</span><div class="bar"><i style="width:${m.pct || 0}%;background:${THEMES[t].color}"></i></div><b>${m.pct ?? '–'}%</b><small>${masteryLabel(m.pct)}</small></div>`; }).join('')}</div>
    ${r.unlocked?.length ? `<div class="card"><h3>🏅 Nouveaux badges</h3>${r.unlocked.map(b => `<p>${b.icon} <b>${esc(b.name)}</b> — ${esc(b.desc)}</p>`).join('')}</div>` : ''}
    <div class="row col">${errors.length ? '<button class="btn" data-errors>Refaire mes erreurs maintenant</button>' : ''}<button class="btn primary big" data-home>Terminer</button></div>`;
}
