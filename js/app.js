// Point d'entrée : chargement de l'état, routeur, écrans Accueil / Calendrier / Entraînement / Progrès / Réglages.
import { loadState, getState, save, exportJSON, importJSON, resetState } from './store.js';
import { DAYS, TOTAL_DAYS } from '../content/program.js';
import { THEMES } from '../content/themes.js';
import { SOURCES, CONTENT_UPDATED } from '../content/sources.js';
import { SIMULATIONS } from '../content/simulations.js';
import * as E from './engine.js';
import { esc, themeChip, progressRing, toast, visual } from './ui.js';
import { renderSession, startDay, startTraining, lessonHTML } from './session.js';
import { renderSims, renderSim } from './sims.js';
import { renderExam, renderExamCat, renderOral } from './examui.js';

const root = document.getElementById('app');
const TABS = [['#/', '🏠', 'Aujourd’hui'], ['#/calendar', '📅', 'Calendrier'], ['#/train', '🎯', 'Entraînement'], ['#/exam', '🎓', 'Examen'], ['#/progress', '📈', 'Progrès']];

function tabbar(active) {
  return `<nav class="tabbar">${TABS.map(([h, i, l]) => `<a href="${h}" class="${active === h ? 'on' : ''}"><span>${i}</span><small>${l}</small></a>`).join('')}</nav>`;
}
const typeIcon = (d) => d.type === 'review' ? '🔁' : d.type === 'exam' ? '📝' : d.type === 'final' ? '🏁' : (THEMES[d.theme]?.icon || '📘');

// ---------- Accueil ----------
function home(el) {
  const st = getState(); const cur = E.currentDay(); const done = E.doneCount();
  const todayDone = E.doneToday(); const d = cur ? E.dayObj(cur) : null;
  const inProgress = st.session && st.session.kind === 'day' && st.session.day === cur && st.session.step > 0;
  const weak = E.weakThemes(); const avg = E.averageScore(); const sk = E.streak();
  let main;
  if (!cur) main = `<div class="card hero"><h2>🏁 Programme terminé !</h2><p>Tu as suivi les 30 jours. Continue à t’entraîner sur tes points faibles et à préparer l’oral.</p><a class="btn primary big" href="#/train">S’entraîner</a></div>`;
  else if (todayDone.length && !inProgress) main = `<div class="card hero done"><p class="eyebrow">Séance du jour terminée ✓</p><h2>Bravo ! Jour ${todayDone[todayDone.length - 1]} validé.</h2>
      <p>Tu peux t’arrêter là pour aujourd’hui — la régularité compte plus que la quantité. Si tu as du temps :</p>
      <div class="row col"><a class="btn" href="#/day/${cur}">Faire le jour ${cur} en avance : ${esc(d.title)}</a>${weak.length ? `<a class="btn" href="#/train/theme/${weak[0].t}">🎯 10 questions sur ${esc(THEMES[weak[0].t].name)}</a>` : ''}<a class="btn" href="#/exam/oral">🗣️ Un oral d’examen (3 min)</a></div></div>`;
  else main = `<div class="card hero"><p class="eyebrow">Ta séance du jour · ≈ 15-20 min</p><div class="hero-row"><span class="hero-ic">${typeIcon(d)}</span><div><h2>Jour ${cur} — ${esc(d.title)}</h2><p class="subtitle">${esc(d.subtitle || '')}</p></div></div>
      <p class="small muted">${d.type === 'lesson' ? `Leçon · illustration · situation · ${d.quiz.length} questions${d.sim ? ' · simulation' : ''} + renfort ciblé si besoin` : esc(d.intro)}</p>
      <a class="btn primary big" href="#/day/${cur}">${inProgress ? '▶ Reprendre ma séance' : '▶ Commencer la séance'}</a></div>`;
  el.innerHTML = `<div class="page"><header class="top"><div><p class="eyebrow">Mon Coach de Conduite</p><h1>${greeting()}</h1></div><a class="icon-btn" href="#/settings" aria-label="Réglages">⚙️</a></header>
    ${main}
    <div class="stats3"><div class="card stat">${progressRing(Math.round(100 * done / TOTAL_DAYS), 58, `${done}`)}<small>jours faits<br>sur 30</small></div>
      <div class="card stat"><b class="big-num">${sk}🔥</b><small>série de jours</small></div>
      <div class="card stat"><b class="big-num">${avg ?? '–'}${avg != null ? '%' : ''}</b><small>score moyen</small></div></div>
    ${weak.length ? `<div class="card"><h3>🎯 À retravailler en priorité</h3>${weak.slice(0, 3).map(w => `<a class="bar-row link" href="#/train/theme/${w.t}"><span>${THEMES[w.t].icon} ${esc(THEMES[w.t].name)}</span><div class="bar"><i style="width:${w.pct}%;background:${THEMES[w.t].color}"></i></div><b>${w.pct}%</b></a>`).join('')}<p class="small muted">Ces thèmes reviennent automatiquement dans tes renforts et révisions.</p></div>` : ''}
    ${weekStrip()}
    </div>${tabbar('#/')}`;
}
function greeting() { const h = new Date().getHours(); return h < 6 ? 'Bonne nuit 🌙' : h < 12 ? 'Bonjour ☀️' : h < 18 ? 'Bon après-midi 🚗' : 'Bonsoir 🌆'; }
function weekStrip() {
  const g = E.weeklyGoals();
  return `<div class="card"><h3>🗓️ Objectifs de la semaine ${g.week <= 4 ? g.week : 'finale'}</h3>${g.goals.map(x => { const p = Math.min(100, Math.round(100 * x.cur / x.max)); return `<div class="goal ${p >= 100 ? 'ok' : ''}"><span>${p >= 100 ? '✅' : '⬜'} ${esc(x.label)}</span><div class="bar"><i style="width:${p}%"></i></div><small>${x.cur}${x.unit || ''}/${x.max}${x.unit || ''}</small></div>`; }).join('')}</div>`;
}

// ---------- Calendrier ----------
function calendar(el) {
  const st = getState(); const cur = E.currentDay();
  const weeks = [[1, 7, 'Semaine 1 — Signalisation'], [8, 14, 'Semaine 2 — Priorités et carrefours'], [15, 21, 'Semaine 3 — Circulation'], [22, 28, 'Semaine 4 — Sécurité et situations particulières'], [29, 30, 'Finale']];
  el.innerHTML = `<div class="page"><h1>📅 Programme de 30 jours</h1><p class="muted">Une séance par jour, dans l’ordre. Les séances terminées peuvent être refaites ; les leçons se relisent dans Entraînement.</p>
    ${weeks.map(([a, b, t]) => `<h2 class="wk">${t}</h2><div class="cal">${DAYS.filter(d => d.day >= a && d.day <= b).map(d => {
      const r = st.days[d.day]; const state = r?.done ? 'done' : d.day === cur ? 'cur' : 'locked';
      const inner = `<span class="cal-n">J${d.day}</span><span class="cal-ic">${typeIcon(d)}</span><span class="cal-t">${esc(d.title)}</span>${r?.done ? `<span class="cal-s">${r.pct}% · ${esc(E.fmtDate(r.date))}</span>` : state === 'cur' ? '<span class="cal-s">Aujourd’hui</span>' : `<span class="cal-s">🔒</span>`}${d.sim ? '<span class="cal-sim" title="Simulation">🎬</span>' : ''}`;
      return state === 'locked' ? `<div class="cal-d locked">${inner}</div>` : `<a class="cal-d ${state}" href="#/day/${d.day}">${inner}</a>`;
    }).join('')}</div>`).join('')}</div>${tabbar('#/calendar')}`;
}

// ---------- Entraînement / Révisions ----------
function train(el) {
  const st = getState(); const weak = E.weakThemes(); const failed = E.failedQuestionIds().length;
  const studied = DAYS.filter(d => d.type === 'lesson' && E.isDone(d.day));
  const themes = E.studiedThemes();
  el.innerHTML = `<div class="page"><h1>🎯 Entraînement et révisions</h1>
    <div class="grid2"><a class="card tile ${failed ? '' : 'disabled'}" href="${failed ? '#/train/errors' : '#/train'}"><span class="tile-ic">❌</span><b>Mes erreurs</b><small>${failed} question(s) à corriger</small></a>
      <a class="card tile" href="#/sims"><span class="tile-ic">🎬</span><b>Simulations</b><small>${Object.values(st.sims).filter(s => s.done).length}/${SIMULATIONS.length} faites</small></a></div>
    <div class="card"><h3>Thèmes à retravailler</h3>${weak.length ? weak.map(w => `<a class="bar-row link" href="#/train/theme/${w.t}"><span>${THEMES[w.t].icon} ${esc(THEMES[w.t].name)}</span><div class="bar"><i style="width:${w.pct}%;background:${THEMES[w.t].color}"></i></div><b>${w.pct}%</b></a>`).join('') : '<p class="muted">Aucun thème faible détecté pour l’instant (il faut au moins 3 réponses sur un thème).</p>'}</div>
    <div class="card"><h3>S’entraîner sur un thème</h3>${themes.length ? `<div class="chips">${themes.map(t => `<a class="chip big" style="--c:${THEMES[t].color}" href="#/train/theme/${t}">${THEMES[t].icon} ${esc(THEMES[t].name)}</a>`).join('')}</div><a class="btn" href="#/train/mix">🔀 10 questions mélangées</a>` : '<p class="muted">Les thèmes apparaissent ici au fur et à mesure de ton programme.</p>'}</div>
    <div class="card"><h3>📖 Relire les leçons</h3>${studied.length ? `<ul class="lesson-list">${studied.map(d => `<li><a href="#/lesson/${d.day}">${THEMES[d.theme].icon} J${d.day} — ${esc(d.title)}</a></li>`).join('')}</ul>` : '<p class="muted">Les leçons terminées apparaîtront ici.</p>'}</div>
    </div>${tabbar('#/train')}`;
}
function lessonPage(el, n) {
  const d = E.dayObj(n);
  if (!d || d.type !== 'lesson' || !E.isUnlocked(n)) { location.hash = '#/train'; return; }
  el.innerHTML = `<div class="page"><a class="back" href="#/train">‹ Entraînement</a>${lessonHTML(d)}<div class="card"><h3>Illustrations</h3>${d.visuals.map(v => visual(v)).join('')}</div></div>`;
}

// ---------- Progrès ----------
function progress(el) {
  const st = getState(); const done = E.doneCount(); const avg = E.averageScore();
  const series = DAYS.filter(d => st.days[d.day]?.done).map(d => ({ day: d.day, pct: st.days[d.day].pct }));
  const errs = E.errorHistory(25);
  el.innerHTML = `<div class="page"><h1>📈 Ma progression</h1>
    <div class="stats4"><div class="card stat"><b class="big-num">${done}</b><small>jours effectués</small></div><div class="card stat"><b class="big-num">${TOTAL_DAYS - done}</b><small>jours restants</small></div>
      <div class="card stat"><b class="big-num">${avg ?? '–'}${avg != null ? '%' : ''}</b><small>score moyen</small></div><div class="card stat"><b class="big-num">${E.streak()}🔥</b><small>série (record ${E.bestStreak()})</small></div></div>
    <div class="card"><h3>Évolution des scores</h3>${chart(series)}</div>
    <div class="card"><h3>Maîtrise par thème</h3>${Object.keys(THEMES).map(t => { const m = E.mastery(t); return `<div class="bar-row"><span>${THEMES[t].icon} ${esc(THEMES[t].name)}</span><div class="bar"><i style="width:${m.pct || 0}%;background:${THEMES[t].color}"></i></div><b>${m.pct ?? '–'}${m.pct != null ? '%' : ''}</b><small>${E.masteryLabel(m.pct)}${m.n ? ` · ${m.n} rép.` : ''}</small></div>`; }).join('')}
      <p class="small muted">Calcul : moyenne pondérée de tes 20 dernières réponses sur le thème (les plus récentes comptent davantage).</p></div>
    ${weekStrip()}
    <div class="card"><h3>🏅 Badges (${Object.keys(st.badges).length}/${E.BADGES.length})</h3><div class="badges">${E.BADGES.map(b => `<div class="badge ${st.badges[b.id] ? 'on' : ''}" title="${esc(b.desc)}"><span>${b.icon}</span><b>${esc(b.name)}</b><small>${st.badges[b.id] ? esc(E.fmtDate(st.badges[b.id])) : esc(b.desc)}</small></div>`).join('')}</div></div>
    <div class="card"><h3>Historique des erreurs</h3>${errs.length ? `<ul class="err-list">${errs.map(a => { const q = E.qById(a.qid); return q ? `<li><span class="muted small">${esc(E.fmtDate(a.date))} · ${THEMES[q.theme].icon} ${esc(q.n || '')}</span><br>${esc(q.q)}</li>` : ''; }).join('')}</ul><a class="btn" href="#/train/errors">Corriger mes erreurs</a>` : '<p class="muted">Aucune erreur enregistrée.</p>'}</div>
    ${st.exams.length ? `<div class="card"><h3>Examens blancs</h3>${st.exams.map(x => `<p>${esc(E.fmtDate(x.date))} : <b>${x.score}/${x.total}</b> ${x.score >= 35 ? '✓' : ''}</p>`).join('')}</div>` : ''}
    </div>${tabbar('#/progress')}`;
}
function chart(series) {
  if (series.length < 2) return '<p class="muted">Le graphique apparaîtra après 2 séances.</p>';
  const W = 320, H = 140, p = 24; const x = (d) => p + (W - 2 * p) * (d - 1) / 29, y = (v) => H - p - (H - 2 * p) * v / 100;
  const pts = series.map(s => `${x(s.day).toFixed(1)},${y(s.pct).toFixed(1)}`).join(' ');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Scores par jour">${[0, 50, 100].map(v => `<line x1="${p}" x2="${W - p}" y1="${y(v)}" y2="${y(v)}" stroke="var(--track)"/><text x="2" y="${y(v) + 4}" font-size="9" fill="var(--muted)">${v}%</text>`).join('')}
    <line x1="${p}" x2="${W - p}" y1="${y(80)}" y2="${y(80)}" stroke="#14b8a6" stroke-dasharray="3 3" opacity=".6"/>
    <polyline points="${pts}" fill="none" stroke="#6366f1" stroke-width="2.5" stroke-linejoin="round"/>${series.map(s => `<circle cx="${x(s.day)}" cy="${y(s.pct)}" r="3.5" fill="#6366f1"><title>J${s.day} : ${s.pct}%</title></circle>`).join('')}
    <text x="${W - p}" y="${H - 6}" font-size="9" text-anchor="end" fill="var(--muted)">jour 30</text><text x="${p}" y="${H - 6}" font-size="9" fill="var(--muted)">jour 1</text></svg>`;
}

// ---------- Réglages / À propos ----------
function settings(el) {
  const checked = Object.values(SOURCES).filter(s => s.checked).length;
  el.innerHTML = `<div class="page"><a class="back" href="#/">‹ Accueil</a><h1>⚙️ Réglages et informations</h1>
    <div class="card"><h3>📲 Installer sur iPhone</h3><ol><li>Ouvre l’application dans <b>Safari</b>.</li><li>Touche le bouton <b>Partager</b> (carré avec une flèche).</li><li>Choisis <b>« Sur l’écran d’accueil »</b>, puis <b>Ajouter</b>.</li><li>Ouvre-la une fois avec Internet : tout le contenu est alors enregistré pour fonctionner hors connexion.</li></ol>
      <p class="small">État hors ligne : <b id="sw-state">vérification…</b></p></div>
    <div class="card"><h3>💾 Sauvegarde de ta progression</h3><p class="small muted">Ta progression est enregistrée uniquement sur cet appareil. Exporte-la de temps en temps (fichier à garder dans Fichiers/iCloud).</p>
      <div class="row col"><button class="btn" data-export>Exporter ma progression</button><label class="btn">Importer une sauvegarde<input type="file" accept="application/json,.json" data-import hidden></label><button class="btn ko" data-reset>Tout réinitialiser</button></div></div>
    <div class="card"><h3>📚 Sources et fiabilité</h3><p class="small">Contenu rédigé à partir de sources officielles françaises, mis à jour le ${esc(E.fmtDate(CONTENT_UPDATED))} 2026. ${checked} références sur ${Object.keys(SOURCES).length} ont été consultées en ligne le 14/12/2026 ; les autres sont indiquées « à contrôler ». Chaque règle est étiquetée : <span class="nature n-o">Obligation</span> <span class="nature n-r">Recommandation</span> <span class="nature n-p">Pratique</span> <span class="nature n-e">Exception</span>.</p>
      <ul class="src-list">${Object.values(SOURCES).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.org)} — ${esc(s.title)}</a> <small>${s.checked ? '✓ vérifiée 14/12/2026' : 'à contrôler'}</small></li>`).join('')}</ul>
      <p class="small muted">Cette application est un outil d’entraînement personnel. Elle ne remplace ni ton moniteur ni les textes officiels, qui font foi en cas de différence. Aucune IA n’est utilisée pendant son fonctionnement ; aucune donnée n’est envoyée sur Internet.</p></div>
    <div class="card"><h3>ℹ️ À propos des illustrations</h3><p class="small">Les scènes sont des vues du dessus dessinées (SVG) et les panneaux sont redessinés d’après la nomenclature officielle. Le format de contenu accepte aussi des photos (champ <code>photo</code>) si tu veux en ajouter.</p></div></div>`;
  el.querySelector('[data-export]').onclick = () => {
    const blob = new Blob([exportJSON()], { type: 'application/json' }); const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `coach-conduite-${E.today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  el.querySelector('[data-import]').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { await importJSON(await f.text()); toast('Sauvegarde importée ✓'); route(); } catch (err) { toast('Import impossible : ' + esc(err.message)); }
  };
  el.querySelector('[data-reset]').onclick = async () => { if (confirm('Effacer toute ta progression ? Cette action est définitive (pense à exporter avant).')) { await resetState(); toast('Progression réinitialisée'); location.hash = '#/'; } };
  const sws = el.querySelector('#sw-state');
  if (!('serviceWorker' in navigator)) sws.textContent = 'non disponible dans ce navigateur';
  else navigator.serviceWorker.getRegistration().then(r => { sws.textContent = r?.active ? (navigator.onLine ? 'prêt ✓ (contenu enregistré sur l’appareil)' : 'hors ligne ✓ — l’application fonctionne depuis le cache') : 'installation en cours… (garde la connexion quelques secondes)'; });
}

// ---------- Routeur ----------
function route() {
  const h = location.hash || '#/'; const parts = h.slice(2).split('/');
  document.body.classList.toggle('in-session', parts[0] === 'day' || parts[0] === 'session');
  window.scrollTo(0, 0);
  switch (parts[0]) {
    case '': return home(root);
    case 'calendar': return calendar(root);
    case 'day': {
      const n = Number(parts[1]);
      if (!E.dayObj(n) || !E.isUnlocked(n)) { location.hash = '#/calendar'; return; }
      startDay(n); return renderSession(root);
    }
    case 'session': return renderSession(root);
    case 'train':
      if (parts[1] === 'theme' && THEMES[parts[2]]) { startTraining('theme', parts[2]); location.replace('#/session'); return; }
      if (parts[1] === 'errors') { startTraining('errors'); location.replace('#/session'); return; }
      if (parts[1] === 'mix') { startTraining('mix'); location.replace('#/session'); return; }
      return train(root);
    case 'lesson': return lessonPage(root, Number(parts[1]));
    case 'sims': return renderSims(root);
    case 'sim': return renderSim(root, parts[1]);
    case 'exam':
      if (parts[1] === 'oral') return renderOral(root);
      if (parts[1] === 'cat') return renderExamCat(root, parts[2]);
      return renderExam(root);
    case 'progress': return progress(root);
    case 'settings': return settings(root);
    default: location.hash = '#/';
  }
}

// ---------- Service worker (hors ligne) ----------
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const offer = (w) => {
      const b = document.createElement('div'); b.className = 'update-banner';
      b.innerHTML = 'Nouvelle version disponible <button class="btn primary">Mettre à jour</button>';
      b.querySelector('button').onclick = () => w.postMessage('skipWaiting'); document.body.appendChild(b);
    };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
  }).catch(e => console.warn('SW :', e));
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}

(async function init() {
  await loadState();
  E.checkBadges(); save();
  window.addEventListener('hashchange', route);
  route();
  registerSW();
  const net = () => document.body.classList.toggle('offline', !navigator.onLine);
  window.addEventListener('online', net); window.addEventListener('offline', net); net();
})();
