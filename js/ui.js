// Composants d'interface partagés : échappement, visuels, sources, question interactive avec correction.
import { sign, SIGN_NAMES } from './svg/signs.js';
import { scene } from './svg/scenes.js';
import { SOURCES, NATURE, CONTENT_UPDATED } from '../content/sources.js';
import { THEMES } from '../content/themes.js';
import { fmtDate } from './engine.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);

export function themeChip(t) {
  const th = THEMES[t]; if (!th) return '';
  return `<span class="chip" style="--c:${th.color}">${th.icon} ${esc(th.name)}</span>`;
}
export const natureChip = (k) => `<span class="nature ${NATURE[k].cls}" title="${esc(NATURE[k].help)}">${NATURE[k].label}</span>`;

export function signsRow(codes, withNames = true) {
  return `<div class="signs">${codes.map(c => `<figure class="sign-fig">${sign(c)}${withNames ? `<figcaption><b>${esc(c)}</b> ${esc(SIGN_NAMES[c] || '')}</figcaption>` : ''}</figure>`).join('')}</div>`;
}

export const SCENE_LEGEND = `<p class="legend"><span class="lg-ego">TOI</span> ta voiture · <span class="lg-other">A</span> autres usagers · flèches = trajectoires · <span class="lg-zone"></span> zone de danger · vue du dessus</p>`;

export function visual(v, { legend = true } = {}) {
  if (!v) return '';
  let out = '';
  if (v.signs) out += signsRow(v.signs);
  if (v.scene) out += `<div class="scene-wrap">${scene(v.scene)}</div>${legend ? SCENE_LEGEND : ''}`;
  if (v.photo) out += `<figure class="photo"><img src="${esc(v.photo.src)}" alt="${esc(v.photo.alt || '')}" loading="lazy"><figcaption>${esc(v.photo.credit || '')}</figcaption></figure>`;
  if (v.caption) out += `<p class="caption">${esc(v.caption)}</p>`;
  return `<div class="visual">${out}</div>`;
}

export function sourcesBlock(ids = []) {
  if (!ids.length) return '';
  return `<details class="sources"><summary>📚 Sources officielles (${ids.length})</summary><ul>${ids.map(id => {
    const s = SOURCES[id]; if (!s) return '';
    return `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.org)} — ${esc(s.title)}</a><br><small>${s.checked ? `Consultée et vérifiée le ${esc(fmtDate(s.checked))} ${s.checked.slice(0, 4)}` : 'Référence non revérifiée en ligne lors de la rédaction : à contrôler'}</small></li>`;
  }).join('')}</ul><p class="muted small">Contenu pédagogique mis à jour le ${esc(fmtDate(CONTENT_UPDATED))} ${CONTENT_UPDATED.slice(0, 4)}. Les liens nécessitent une connexion Internet.</p></details>`;
}

const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Affiche une question dans `el`. q : { q, choices, answer:[...], explain, why, rule, type:'short', expected, keys, scene, signs }
 * opts : { decision:true (zone de texte « ta décision » avant les choix), label } ; done(ok, info) appelé au clic sur « Continuer ».
 */
export function mountQuestion(el, q, opts, done) {
  const multi = (q.answer || []).length > 1;
  const media = (q.scene || q.signs) ? visual({ scene: q.scene, signs: q.signs }, { legend: !!q.scene }) : '';
  const head = `${opts.label ? `<div class="q-label">${opts.label}</div>` : ''}${media}<h3 class="q-text">${esc(q.q || q.prompt)}</h3>`;
  if (q.type === 'short') {
    el.innerHTML = `<div class="card q-card">${head}<p class="muted small">Réponds avec tes mots, puis compare avec la réponse attendue.</p>
      <textarea class="answer" rows="4" placeholder="Ta réponse…"></textarea>
      <button class="btn primary" data-act="reveal">Voir la correction</button><div class="feedback"></div></div>`;
    el.querySelector('[data-act=reveal]').onclick = () => {
      const txt = el.querySelector('textarea').value.trim();
      const keys = q.keys || []; const hits = keys.filter(k => norm(txt).includes(norm(k)));
      el.querySelector('[data-act=reveal]').remove(); el.querySelector('textarea').disabled = true;
      el.querySelector('.feedback').innerHTML = `<div class="fb neutral"><h4>Réponse attendue</h4><p>${esc(q.expected || q.a)}</p>
        ${keys.length ? `<p class="small">Éléments clés repérés dans ta réponse : <b>${hits.length}/${keys.length}</b>${hits.length ? ` (${hits.map(esc).join(', ')})` : ''}. Ce repérage est indicatif : c’est à toi de juger.</p>` : ''}
        ${q.explain ? `<p>${esc(q.explain)}</p>` : ''}${q.rule ? `<p class="rule">📌 ${esc(q.rule)}</p>` : ''}
        <p class="small"><b>Ta réponse était-elle juste sur l’essentiel ?</b></p>
        <div class="row"><button class="btn ok" data-self="1">✓ J’avais bon</button><button class="btn ko" data-self="0">✗ J’avais faux / incomplet</button></div></div>`;
      el.querySelectorAll('[data-self]').forEach(b => b.onclick = () => done(b.dataset.self === '1', { text: txt, self: true }));
    };
    return;
  }
  el.innerHTML = `<div class="card q-card">${head}
    ${opts.decision ? `<label class="small muted">Ta décision, avec tes mots (facultatif) :</label><textarea class="answer decision" rows="2" placeholder="Ce que je ferais…"></textarea>` : ''}
    ${multi ? '<p class="small muted">Plusieurs réponses possibles.</p>' : ''}
    <div class="choices">${q.choices.map((c, i) => `<button class="choice" data-i="${i}"><span class="letter">${'ABCDEF'[i]}</span><span>${esc(c)}</span></button>`).join('')}</div>
    <button class="btn primary" data-act="validate" disabled>Valider</button><div class="feedback"></div></div>`;
  const sel = new Set();
  const btnV = el.querySelector('[data-act=validate]');
  el.querySelectorAll('.choice').forEach(b => b.onclick = () => {
    if (b.disabled) return; const i = Number(b.dataset.i);
    if (multi) { sel.has(i) ? sel.delete(i) : sel.add(i); } else { sel.clear(); sel.add(i); }
    el.querySelectorAll('.choice').forEach(x => x.classList.toggle('selected', sel.has(Number(x.dataset.i))));
    btnV.disabled = sel.size === 0;
  });
  btnV.onclick = () => {
    const ans = new Set(q.answer); const ok = sel.size === ans.size && [...sel].every(i => ans.has(i));
    el.querySelectorAll('.choice').forEach(x => { const i = Number(x.dataset.i); x.disabled = true; if (ans.has(i)) x.classList.add('correct'); else if (sel.has(i)) x.classList.add('wrong'); });
    const dec = el.querySelector('.decision'); if (dec) dec.disabled = true;
    btnV.remove();
    const good = q.answer.map(i => `${'ABCDEF'[i]}. ${esc(q.choices[i])}`).join(' — ');
    const whys = Object.entries(q.why || {}).filter(([i]) => !ans.has(Number(i)));
    el.querySelector('.feedback').innerHTML = `<div class="fb ${ok ? 'good' : 'bad'}">
      <h4>${ok ? '✓ Exact' : '✗ Pas tout à fait'}</h4>
      <p><b>Bonne réponse :</b> ${good}</p>
      <p>${esc(q.explain)}</p>
      ${whys.length ? `<div class="whys"><b>Pourquoi les autres réponses sont fausses :</b><ul>${whys.map(([i, t]) => `<li><b>${'ABCDEF'[i]}.</b> ${esc(t)}</li>`).join('')}</ul></div>` : ''}
      ${q.rule ? `<p class="rule">📌 À retenir : ${esc(q.rule)}</p>` : ''}
      <button class="btn primary" data-act="next">Continuer</button></div>`;
    el.querySelector('.feedback').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    el.querySelector('[data-act=next]').onclick = () => done(ok, { chosen: [...sel], decision: dec?.value || '' });
  };
}

export function toast(html) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html; document.body.appendChild(t);
  setTimeout(() => t.classList.add('show'), 10); setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 3200);
}
export function badgeToasts(list = []) { list.forEach((b, i) => setTimeout(() => toast(`<b>${b.icon} Badge débloqué :</b> ${esc(b.name)}`), i * 900)); }

export function progressRing(pct, size = 64, label = '') {
  const r = (size - 8) / 2, c = 2 * Math.PI * r, off = c * (1 - (pct || 0) / 100);
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="7"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#grad)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 ${size / 2} ${size / 2})"/><defs><linearGradient id="grad"><stop offset="0" stop-color="#14b8a6"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size="${size / 4.2}" font-weight="800" fill="currentColor">${label}</text></svg>`;
}
