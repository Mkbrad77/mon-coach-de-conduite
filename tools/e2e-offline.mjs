// Test de bout en bout réel (navigateur Chromium/Edge headless piloté par CDP, sans dépendance) :
// installation du service worker, séance complète, fermeture/réouverture, fonctionnement SANS serveur ni réseau,
// persistance, puis parcours des 30 jours. Usage : node tools/e2e-offline.mjs [chemin-du-navigateur]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const BROWSER = process.argv[2] || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 8091, DBG = 9333, URL0 = `http://localhost:${PORT}/index.html`;
const OUT = process.env.E2E_OUT || join(root, 'tools', 'e2e-screens'); mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log('•', ...a);
let failures = 0; const check = (cond, msg) => { console.log(cond ? '  ✓' : '  ✗', msg); if (!cond) failures++; };

const startServer = () => spawn(process.execPath, [join(root, 'tools', 'serve.mjs'), String(PORT)], { stdio: 'ignore' });
// Refuse de se connecter à un navigateur resté ouvert d'un run précédent (son état fausserait le test).
if (await fetch(`http://127.0.0.1:${DBG}/json/version`).then(() => true, () => false)) { console.error(`Le port ${DBG} est déjà utilisé (navigateur d'un test précédent ?). Fermez-le puis relancez.`); process.exit(2); }
let server = startServer();
const profile = mkdtempSync(join(tmpdir(), 'coach-e2e-'));
const br = spawn(BROWSER, ['--headless=new', `--remote-debugging-port=${DBG}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
await sleep(2500);

const ver = await (await fetch(`http://127.0.0.1:${DBG}/json/version`)).json();
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } };
const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });

async function openPage() {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId); await send('Runtime.enable', {}, sessionId); await send('Network.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sessionId);
  await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }, sessionId);
  return { targetId, sessionId };
}
const evalIn = async (s, expr, ms = 90000) => { const r = await Promise.race([send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, s), sleep(ms).then(() => { throw new Error('délai dépassé (' + ms / 1000 + ' s) pour : ' + expr.slice(0, 80)); })]); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const nav = async (s, url) => { await send('Page.navigate', { url }, s); await sleep(1200); };
const shot = async (s, name) => { const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }, s); writeFileSync(join(OUT, name + '.png'), Buffer.from(data, 'base64')); };

// Pilote une séance via l'interface : répond juste avec une probabilité `p`.
const DRIVER = (p) => `(async () => {
  const E = await import('/js/engine.js'); const S = await import('/js/store.js');
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  for (let guard = 0; guard < 400; guard++) {
    await sleep(30);
    const home = document.querySelector('[data-home]'); if (home) { home.click(); return 'done'; }
    const simDone = document.querySelector('[data-done]'); if (simDone) { simDone.click(); continue; }
    const simBtn = document.querySelector('[data-sim]'); if (simBtn) { simBtn.click(); continue; }
    const nextFb = document.querySelector('[data-act=next]'); if (nextFb) { nextFb.click(); continue; }
    const self = document.querySelector('[data-self]'); if (self) { document.querySelector('[data-self="' + (Math.random() < ${p} ? 1 : 0) + '"]').click(); continue; }
    const reveal = document.querySelector('[data-act=reveal]'); if (reveal) { document.querySelector('textarea').value = 'Je cède le passage, je ralentis, je regarde à droite'; reveal.click(); continue; }
    const choices = [...document.querySelectorAll('.choice:not([disabled])')];
    if (choices.length) {
      const dec = document.querySelector('.decision'); if (dec) dec.value = 'Je ralentis et j’observe';
      const sess = S.getState().session; let correct = null;
      if (sess) { const st = sess.steps[sess.step]; const list = st === 'quiz' ? sess.queue : st === 'reinforce' ? sess.reinforce : null; const k = st === 'quiz' ? 'qi' : 'ri'; if (list) correct = E.qById(list[sess[k] || 0])?.answer; if (st === 'situation') correct = E.dayObj(sess.day).situation.answer; }
      const want = Math.random() < ${p};
      const idxs = correct ? (want ? correct : [choices.findIndex((_, i) => !correct.includes(i))]) : [0];
      idxs.forEach(i => choices[Math.max(0, i)].click());
      document.querySelector('[data-act=validate]').click(); continue;
    }
    const nx = document.querySelector('[data-next]'); if (nx) { nx.click(); continue; }
  }
  return 'stuck:' + location.hash + ' ' + document.querySelector('.s-title small')?.textContent;
})()`;

try {
  // 1) Premier chargement en ligne : installation du service worker et pré-cache
  log('Premier chargement en ligne');
  let { targetId, sessionId: s } = await openPage();
  await nav(s, URL0);
  const sw = await evalIn(s, `(async () => { const r = await navigator.serviceWorker.ready; for (let i = 0; i < 40; i++) { const k = await caches.keys(); if (k.length) { const c = await caches.open(k[0]); const n = (await c.keys()).length; if (n >= 25) return { active: !!r.active, cache: k[0], entries: n }; } await new Promise(r => setTimeout(r, 250)); } return { active: !!r.active, entries: 0 }; })()`);
  check(sw.active, `service worker actif (${sw.cache})`);
  check(sw.entries >= 25, `${sw.entries} ressources en cache`);
  await shot(s, '01-accueil');

  // 2) Séance du jour 1 complète via l'interface
  log('Séance du jour 1');
  await evalIn(s, `location.hash = '#/day/1'`); await sleep(500);
  await shot(s, '02-lecon');
  const r1 = await evalIn(s, DRIVER(0.7));
  check(r1 === 'done', `séance terminée (${r1})`);
  const st1 = await evalIn(s, `(async () => (await import('/js/store.js')).getState().days[1])()`);
  check(st1?.done, `jour 1 enregistré : ${st1?.score}/${st1?.total}`);

  // 3) Fermeture de l'application, arrêt du serveur, réseau coupé, réouverture
  log('Fermeture, coupure du serveur et du réseau, réouverture');
  await send('Target.closeTarget', { targetId }); server.kill(); await sleep(800);
  ({ targetId, sessionId: s } = await openPage());
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, s);
  await nav(s, URL0); await sleep(800);
  const offHome = await evalIn(s, `({ online: navigator.onLine, h1: document.querySelector('h1')?.textContent, hero: document.querySelector('.hero h2')?.textContent, offlinePill: getComputedStyle(document.querySelector('.offline-pill')).display })`);
  check(!!offHome.hero, `accueil hors ligne affiché : « ${offHome.hero} »`);
  check(offHome.hero?.includes('Jour 1'), 'progression du jour 1 conservée après réouverture');
  await shot(s, '03-accueil-hors-ligne');

  // 4) Séance du jour 2 hors ligne
  log('Jour 2 entièrement hors ligne');
  await evalIn(s, `location.hash = '#/day/2'`); await sleep(400);
  await shot(s, '04-lecon-hors-ligne');
  const r2 = await evalIn(s, DRIVER(0.5));
  check(r2 === 'done', `séance hors ligne terminée (${r2})`);
  for (const [h, name, sel] of [['#/progress', '05-progres', '.chart, .card'], ['#/calendar', '06-calendrier', '.cal-d'], ['#/train', '07-entrainement', '.tile'], ['#/exam', '08-examen', '.tile'], ['#/sims', '09-simulations', '.list-item'], ['#/exam/oral', '10-oral', '.examiner-say'], ['#/settings', '11-reglages', 'h1']]) {
    await evalIn(s, `location.hash = '${h}'`); await sleep(400);
    const ok = await evalIn(s, `!!document.querySelector('${sel}')`); check(ok, `écran ${h} rendu hors ligne`); await shot(s, name);
  }
  // simulation complète hors ligne
  await evalIn(s, `location.hash = '#/sim/sim-rond-point'`); await sleep(400); await shot(s, '12-simulation');
  const rs = await evalIn(s, `(async () => { for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 30)); const d = document.querySelector('[data-done]'); if (d) { d.click(); return 'ok'; } const n = document.querySelector('[data-act=next]'); if (n) { n.click(); continue; } const c = document.querySelector('.choice:not([disabled])'); if (c) { c.click(); document.querySelector('[data-act=validate]').click(); } } return 'stuck'; })()`);
  check(rs === 'ok', 'simulation terminée hors ligne');

  // 5) Réouverture pour vérifier la persistance IndexedDB hors ligne
  await send('Target.closeTarget', { targetId });
  ({ targetId, sessionId: s } = await openPage());
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, s);
  await nav(s, URL0);
  const persisted = await evalIn(s, `(async () => { const S = await import('/js/store.js'); const st = S.getState(); return { d1: !!st.days[1]?.done, d2: !!st.days[2]?.done, att: st.attempts.length, sims: Object.keys(st.sims).length, idb: await new Promise(r => { const q = indexedDB.open('coach-conduite'); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get('state'); g.onsuccess = () => r(!!g.result?.days?.[2]?.done); }; q.onerror = () => r(false); }) }; })()`);
  check(persisted.d1 && persisted.d2 && persisted.idb, `persistance après 2e réouverture hors ligne (IndexedDB : ${persisted.idb}, ${persisted.att} réponses, ${persisted.sims} simulation)`);

  // 6) Parcours des jours 3 à 30 (hors ligne) : révisions, renforts adaptatifs, examen blanc, bilan final
  log('Parcours complet jusqu’au jour 30 (hors ligne)');
  let reinforceSeen = 0;
  for (let d = 3; d <= 30; d++) {
    await evalIn(s, `location.hash = '#/day/${d}'`); await sleep(150);
    const info = await evalIn(s, `(async () => { const S = await import('/js/store.js'); const x = S.getState().session; return { steps: x.steps.join(','), q: x.queue.length, r: x.reinforce.length }; })()`);
    if (info.r) reinforceSeen++;
    if (d === 7 || d === 29 || d === 30) log(`  J${d} : ${info.steps} · ${info.q} questions`);
    if (d === 29) check(info.q === 40, 'examen blanc : 40 questions');
    const r = await evalIn(s, DRIVER(d % 3 === 0 ? 0.55 : 0.85));
    if (r !== 'done') { check(false, `J${d} : ${r}`); break; }
  }
  const fin = await evalIn(s, `(async () => { const E = await import('/js/engine.js'); const S = await import('/js/store.js'); const st = S.getState(); return { done: E.doneCount(), cur: E.currentDay(), weak: E.weakThemes().map(w => w.t + ':' + w.pct), badges: Object.keys(st.badges), exams: st.exams, avg: E.averageScore() }; })()`);
  check(fin.done === 30 && fin.cur === null, `30/30 jours terminés (moyenne ${fin.avg} %)`);
  check(reinforceSeen > 5, `renforts ciblés proposés sur ${reinforceSeen} séances`);
  log('  thèmes faibles détectés :', fin.weak.join(', ') || 'aucun');
  log('  badges :', fin.badges.join(', '));
  await evalIn(s, `location.hash = '#/progress'`); await sleep(500); await shot(s, '13-progres-final');
  await evalIn(s, `location.hash = '#/'`); await sleep(300); await shot(s, '14-accueil-final');
} catch (e) {
  console.error('ERREUR', e); failures++;
} finally {
  try { await Promise.race([send('Browser.close'), sleep(2000)]); } catch {}
  ws.close(); br.kill(); server.kill();
  console.log(failures ? `\n${failures} échec(s)` : '\nTous les tests sont passés ✓');
  setTimeout(() => process.exit(failures ? 1 : 0), 300);
}
