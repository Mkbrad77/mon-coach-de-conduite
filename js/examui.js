// Module « Examen pratique » : modalités, fiches par catégorie, simulation d'oral (l'application joue l'examinateur).
import { EXAM_INFO, VERIFS, PS } from '../content/exam.js';
import { getState } from './store.js';
import { recordOral, fmtDate } from './engine.js';
import { esc, sourcesBlock, badgeToasts } from './ui.js';

const CATS = {
  int: { name: 'Vérifications intérieures', icon: '🎛️', list: () => VERIFS.filter(v => v.cat === 'int') },
  ext: { name: 'Vérifications extérieures', icon: '🔧', list: () => VERIFS.filter(v => v.cat === 'ext') },
  secu: { name: 'Questions de sécurité routière', icon: '🛡️', list: () => VERIFS.map(v => ({ id: v.id + 's', q: v.secu.q, a: v.secu.a, from: v.q })) },
  ps: { name: 'Premiers secours', icon: '⛑️', list: () => PS },
};

export function renderExam(root) {
  const st = getState(); const last = st.oral.slice(-5).reverse();
  const avg = st.oral.length ? (st.oral.reduce((s, o) => s + o.score, 0) / st.oral.length).toFixed(1) : null;
  root.innerHTML = `<div class="page"><h1>🎓 Examen pratique</h1>
    <div class="card hero-card"><h3>🗣️ Simulation d’oral</h3><p>L’application joue l’examinateur : une vérification (intérieure ou extérieure), la question de sécurité routière associée, puis une question de premiers secours. Tu réponds par écrit, puis tu compares.</p>
      <a class="btn primary big" href="#/exam/oral">Démarrer un oral (≈ 3 min)</a>
      ${avg ? `<p class="small">Moyenne : <b>${avg}/3</b> sur ${st.oral.length} oral(aux). Derniers : ${last.map(o => `${o.score}/3 (${esc(fmtDate(o.date))})`).join(' · ')}</p>` : ''}</div>
    <h2>Réviser par catégorie</h2>
    <div class="grid2">${Object.entries(CATS).map(([k, c]) => `<a class="card tile" href="#/exam/cat/${k}"><span class="tile-ic">${c.icon}</span><b>${c.name}</b><small>${c.list().length} questions</small></a>`).join('')}</div>
    <div class="card"><h3>📋 Comment se passe l’épreuve (vérifié le 14 déc. 2026)</h3><ul>${EXAM_INFO.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      <p class="small muted">Les questions de cette application s’inspirent des thèmes officiels mais ne reproduisent pas mot pour mot la liste de l’examinateur : complète avec les fiches de ton auto-école.</p>${sourcesBlock(EXAM_INFO.sources)}</div></div>`;
}

export function renderExamCat(root, cat) {
  const c = CATS[cat]; if (!c) { location.hash = '#/exam'; return; }
  root.innerHTML = `<div class="page"><a class="back" href="#/exam">‹ Examen</a><h1>${c.icon} ${c.name}</h1>
    <p class="muted small">Lis la question, réponds dans ta tête (ou à voix haute), puis touche « Voir la réponse ».</p>
    ${c.list().map(x => `<details class="card flash"><summary><b>${esc(x.q)}</b>${x.from ? `<br><small class="muted">Liée à : ${esc(x.from)}</small>` : ''}<span class="reveal">Voir la réponse</span></summary>
      <p>${esc(x.a)}</p>${x.secu ? `<p class="secu"><b>🛡️ Question de sécurité routière associée :</b> ${esc(x.secu.q)}<br>${esc(x.secu.a)}</p>` : ''}</details>`).join('')}
    ${cat === 'ps' ? sourcesBlock(['gqs', 'psc-2026']) : sourcesBlock(['arrete-2010', 'sr-permis-b'])}</div>`;
}

const pickRandom = (arr, avoid) => { const pool = arr.filter(x => !avoid.has(x.id)); const src = pool.length ? pool : arr; return src[Math.floor(Math.random() * src.length)]; };

export function renderOral(root) {
  const st = getState();
  const recent = new Set(st.oral.slice(-6).flatMap(o => o.ids || []));
  const v = pickRandom(VERIFS, recent); const p = pickRandom(PS, recent);
  const parts = [
    { tag: v.cat === 'int' ? '🎛️ Vérification intérieure' : '🔧 Vérification extérieure', q: v.q, a: v.a, hint: 'Décris le geste ou ce que tu montres.' },
    { tag: '🛡️ Question de sécurité routière', q: v.secu.q, a: v.secu.a, hint: 'Explique le risque et le bon comportement.' },
    { tag: '⛑️ Premiers secours', q: p.q, a: p.a, hint: 'Sois précis et ordonné.' },
  ];
  let i = 0, score = 0;
  const step = () => {
    if (i >= parts.length) {
      const got = recordOral(score, [v.id, p.id]); badgeToasts(got);
      root.innerHTML = `<div class="page"><div class="card summary"><h2>Résultat de l’oral</h2><p class="big-num">${score}/3</p>
        <p>${score === 3 ? 'Parfait : tu aurais obtenu les 3 points de ce volet.' : 'Relis les réponses attendues : ce volet rapporte jusqu’à 3 points à l’examen.'}</p>
        <div class="row col"><a class="btn primary big" href="#/exam/oral" data-again>Nouvel oral</a><a class="btn" href="#/exam">Retour</a></div></div></div>`;
      root.querySelector('[data-again]').onclick = (e) => { e.preventDefault(); renderOral(root); };
      return;
    }
    const x = parts[i];
    root.innerHTML = `<div class="page"><a class="back" href="#/exam">‹ Examen</a>
      <div class="steps">${parts.map((_, k) => `<span class="${k < i ? 'done' : k === i ? 'cur' : ''}"></span>`).join('')}</div>
      <div class="card q-card examiner"><div class="q-label">${x.tag} · ${i + 1}/3</div><p class="examiner-say">🧑‍✈️ « ${esc(x.q)} »</p>
      <textarea class="answer" rows="4" placeholder="${esc(x.hint)}"></textarea><button class="btn primary" data-reveal>Voir la réponse attendue</button><div class="feedback"></div></div></div>`;
    root.querySelector('[data-reveal]').onclick = (e) => {
      e.target.remove(); root.querySelector('textarea').disabled = true;
      root.querySelector('.feedback').innerHTML = `<div class="fb neutral"><h4>Réponse attendue</h4><p>${esc(x.a)}</p>
        <p class="small"><b>À retenir :</b> l’examinateur attend l’idée essentielle (le geste juste, le risque, la bonne action), pas une récitation mot pour mot.</p>
        <div class="row"><button class="btn ok" data-s="1">✓ J’ai l’essentiel (1 point)</button><button class="btn ko" data-s="0">✗ Incomplet (0 point)</button></div></div>`;
      root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { score += Number(b.dataset.s); i++; step(); window.scrollTo(0, 0); });
    };
  };
  step();
}
