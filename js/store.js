// Persistance locale : IndexedDB (base « coach-conduite », magasin « kv »), avec copie de secours dans localStorage.
// L'état complet est chargé en mémoire au démarrage puis sauvegardé à chaque modification.
const DB = 'coach-conduite', STORE = 'kv', KEY = 'state', LS_KEY = 'coach-conduite-state';

export const blankState = () => ({
  version: 1,
  startedAt: null,
  days: {},          // { [day]: { done, date, score, total, pct, completedAt } }
  attempts: [],      // [{ qid, theme, n, ok, day, date, ctx }]
  qstats: {},        // { [qid]: { seen, ok, box, last, lastOk } }  (boîtes de Leitner 1..5)
  sims: {},          // { [id]: { done, best, total, date } }
  oral: [],          // [{ date, score, ids }]
  exams: [],         // [{ date, score, total }]
  session: null,     // séance en cours (reprise après fermeture)
  badges: {},        // { [id]: date }
});

let db = null;
let state = blankState();

function openDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in self)) return reject(new Error('IndexedDB indisponible'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
const idbGet = () => new Promise((res, rej) => { const r = db.transaction(STORE).objectStore(STORE).get(KEY); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const idbPut = (v) => new Promise((res, rej) => { const tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(v, KEY); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });

export async function loadState() {
  let loaded = null;
  try { db = await openDB(); loaded = await idbGet(); } catch (e) { console.warn('IndexedDB :', e); db = null; }
  if (!loaded) { try { loaded = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch { loaded = null; } }
  state = Object.assign(blankState(), loaded || {});
  // Demande de stockage persistant (évite l'éviction automatique quand c'est possible)
  try { if (navigator.storage?.persist) await navigator.storage.persist(); } catch { /* ignoré */ }
  return state;
}

export const getState = () => state;

let pending = null;
export function save() {
  // Sauvegarde immédiate en localStorage (synchrone) + IndexedDB (asynchrone, regroupée)
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch { /* quota */ }
  if (!db) return Promise.resolve();
  if (pending) return pending;
  pending = Promise.resolve().then(() => idbPut(JSON.parse(JSON.stringify(state)))).catch(e => console.warn(e)).finally(() => { pending = null; });
  return pending;
}

export function replaceState(next) { state = Object.assign(blankState(), next); return save(); }
export function resetState() { state = blankState(); return save(); }
export function exportJSON() { return JSON.stringify({ app: 'mon-coach-de-conduite', exportedAt: new Date().toISOString(), state }, null, 1); }
export function importJSON(text) {
  const data = JSON.parse(text);
  const s = data.state || data;
  if (!s || typeof s !== 'object' || !('days' in s) || !('attempts' in s)) throw new Error('Fichier de sauvegarde non reconnu');
  return replaceState(s);
}
