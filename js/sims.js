// Simulations de conduite : scènes successives, décision écrite facultative puis choix, correction détaillée.
import { SIMULATIONS } from '../content/simulations.js';
import { THEMES } from '../content/themes.js';
import { getState } from './store.js';
import { recordSim, fmtDate } from './engine.js';
import { esc, mountQuestion, themeChip, badgeToasts } from './ui.js';

export function runSim(el, sim, onFinish, dayHint) {
  let i = 0, score = 0;
  const step = () => {
    if (i >= sim.steps.length) {
      const got = recordSim(sim.id, score, sim.steps.length, dayHint); badgeToasts(got);
      el.innerHTML = `<div class="card summary"><h2>🎬 ${esc(sim.title)} — terminé</h2><p class="big-num">${score}/${sim.steps.length}</p>
        <div class="memo">🧠 Débriefing : ${esc(sim.debrief)}</div><button class="btn primary big" data-done>Continuer</button></div>`;
      el.querySelector('[data-done]').onclick = () => onFinish(score, sim.steps.length);
      return;
    }
    const s = sim.steps[i];
    el.innerHTML = `<div class="q-host"></div>`;
    mountQuestion(el.querySelector('.q-host'), { ...s, q: s.prompt }, { decision: true, label: `🎬 ${esc(sim.title)} · scène ${i + 1}/${sim.steps.length}${i === 0 ? `<br><span class="muted">${esc(sim.intro)}</span>` : ''}` }, (ok) => {
      if (ok) score++; i++; step(); window.scrollTo(0, 0);
    });
  };
  step();
}

export function renderSims(root) {
  const st = getState();
  root.innerHTML = `<div class="page"><a class="back" href="#/train">‹ Entraînement</a><h1>🎬 Simulations</h1>
    <p class="muted">Des scènes en plusieurs étapes, proches de ce que tu vis en leçon. Écris d’abord ce que tu ferais, puis choisis.</p>
    ${SIMULATIONS.map(s => { const r = st.sims[s.id]; return `<a class="card list-item" href="#/sim/${s.id}"><div>${themeChip(s.theme)}<h3>${esc(s.title)}</h3><p class="small muted">${esc(s.intro)}</p></div><div class="li-right">${r ? `<b>${r.best}/${r.total}</b><small>${esc(fmtDate(r.date))}</small>` : '<span class="pill">Nouveau</span>'}</div></a>`; }).join('')}</div>`;
}

export function renderSim(root, id) {
  const sim = SIMULATIONS.find(s => s.id === id);
  if (!sim) { location.hash = '#/sims'; return; }
  root.innerHTML = `<div class="page"><a class="back" href="#/sims">‹ Simulations</a><div class="sim-host"></div></div>`;
  runSim(root.querySelector('.sim-host'), sim, () => { location.hash = '#/sims'; });
}
export { THEMES };
