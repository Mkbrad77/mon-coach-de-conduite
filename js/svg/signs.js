// Rendu SVG des panneaux français (approximations fidèles des formes, couleurs et pictogrammes).
// Usage : sign('AB4') -> chaîne SVG. Les codes suivent la nomenclature de l'instruction interministérielle.

const RED = '#d0202e', BLUE = '#1d5fb8', BLK = '#1b1b1b', YEL = '#f6c800', WHT = '#ffffff', GRY = '#8b8b8b';

const wrap = (inner, label = '') =>
  `<svg class="sign" viewBox="0 0 100 100" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

const tri = (c) => `<path d="M50 7 L94 86 L6 86 Z" fill="${WHT}" stroke="${RED}" stroke-width="9" stroke-linejoin="round"/>${c}`;
const invTri = (c = '') => `<path d="M6 12 L94 12 L50 91 Z" fill="${WHT}" stroke="${RED}" stroke-width="9" stroke-linejoin="round"/>${c}`;
const redCircle = (c, fill = WHT) => `<circle cx="50" cy="50" r="43" fill="${fill}" stroke="${RED}" stroke-width="10"/>${c}`;
const blueCircle = (c) => `<circle cx="50" cy="50" r="46" fill="${BLUE}" stroke="${WHT}" stroke-width="2"/>${c}`;
const blueSquare = (c) => `<rect x="4" y="4" width="92" height="92" rx="8" fill="${BLUE}" stroke="${WHT}" stroke-width="3"/>${c}`;
const endCircle = (c) => `<circle cx="50" cy="50" r="44" fill="${WHT}" stroke="${GRY}" stroke-width="3"/>${c}`;
const bar = (color = BLK, w = 7) => `<line x1="20" y1="80" x2="80" y2="20" stroke="${color}" stroke-width="${w}"/>`;

// Pictogrammes
const person = (x, y, s = 1, color = BLK) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${color}" stroke-width="4.5" stroke-linecap="round" fill="none">
  <circle cx="0" cy="-16" r="4.5" fill="${color}" stroke="none"/>
  <path d="M0 -10 L-1 4 M-1 4 L-7 16 M-1 4 L6 16 M0 -7 L-7 0 M0 -7 L7 -1"/></g>`;
const carFront = (x, y, s = 1, color = BLK) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${color}">
  <path d="M-14 4 L-11 -7 Q-10 -10 -6 -10 L6 -10 Q10 -10 11 -7 L14 4 Z"/>
  <rect x="-16" y="2" width="32" height="10" rx="3"/>
  <rect x="-15" y="11" width="6" height="6" rx="1.5"/><rect x="9" y="11" width="6" height="6" rx="1.5"/>
  <rect x="-8" y="-7" width="16" height="7" rx="1.5" fill="${WHT}"/></g>`;
const bike = (x, y, s = 1, color = BLK) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${color}" stroke-width="3" fill="none" stroke-linecap="round">
  <circle cx="-11" cy="6" r="7"/><circle cx="11" cy="6" r="7"/>
  <path d="M-11 6 L-3 -6 L8 -6 L11 6 M-3 -6 L1 6 L8 -6 M-5 -9 L-1 -9 M8 -6 L6 -11 L10 -11"/></g>`;
const arrowUp = (color = WHT, x = 50, y1 = 82, y2 = 20, w = 12) =>
  `<path d="M${x} ${y1} L${x} ${y2 + 14}" stroke="${color}" stroke-width="${w}"/><path d="M${x - 15} ${y2 + 18} L${x} ${y2} L${x + 15} ${y2 + 18} Z" fill="${color}"/>`;
const num = (n, color = BLK, size = 40, y = 64) =>
  `<text x="50" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${size}" fill="${color}">${n}</text>`;

const SIGNS = {
  // ---------- Intersections et priorité ----------
  AB1: ['Intersection où s’applique la priorité à droite', 'danger',
    () => tri(`<path d="M34 46 L66 78 M66 46 L34 78" stroke="${BLK}" stroke-width="7"/>`)],
  AB2: ['Intersection avec une route non prioritaire (priorité ponctuelle)', 'danger',
    () => tri(`<rect x="45" y="38" width="10" height="44" fill="${BLK}"/><rect x="30" y="58" width="40" height="5" fill="${BLK}"/>`)],
  AB3a: ['Cédez le passage à l’intersection', 'intersection', () => invTri()],
  AB3b: ['Cédez le passage à 150 m', 'intersection', () => invTri(`<text x="50" y="44" text-anchor="middle" font-family="Arial" font-weight="700" font-size="13" fill="${BLK}">150 m</text>`)],
  AB4: ['STOP : arrêt obligatoire puis céder le passage', 'intersection',
    () => `<path d="M31 4 L69 4 L96 31 L96 69 L69 96 L31 96 L4 69 L4 31 Z" fill="${RED}" stroke="${WHT}" stroke-width="3"/>` + num('STOP', WHT, 27, 60)],
  AB6: ['Route à caractère prioritaire', 'intersection',
    () => `<path d="M50 4 L96 50 L50 96 L4 50 Z" fill="${WHT}" stroke="${BLK}" stroke-width="2"/><path d="M50 18 L82 50 L50 82 L18 50 Z" fill="${YEL}"/>`],
  AB7: ['Fin de route à caractère prioritaire', 'intersection',
    () => `<path d="M50 4 L96 50 L50 96 L4 50 Z" fill="${WHT}" stroke="${BLK}" stroke-width="2"/><path d="M50 18 L82 50 L50 82 L18 50 Z" fill="${YEL}"/><line x1="30" y1="70" x2="70" y2="30" stroke="${BLK}" stroke-width="7"/>`],
  AB25: ['Carrefour à sens giratoire', 'danger',
    () => tri(`<g fill="none" stroke="${BLK}" stroke-width="5"><path d="M38 70 A13 13 0 0 1 44 51"/><path d="M56 51 A13 13 0 0 1 62 70"/><path d="M57 78 A13 13 0 0 1 43 78"/></g>
      <g fill="${BLK}"><path d="M40 47 L50 49 L43 56 Z"/><path d="M65 64 L62 74 L57 66 Z"/><path d="M40 82 L36 73 L45 75 Z"/></g>`)],
  // ---------- Danger ----------
  A1a: ['Virage à droite', 'danger', () => tri(`<path d="M42 82 L42 64 Q42 48 60 44" fill="none" stroke="${BLK}" stroke-width="8"/>`)],
  A1b: ['Virage à gauche', 'danger', () => tri(`<path d="M58 82 L58 64 Q58 48 40 44" fill="none" stroke="${BLK}" stroke-width="8"/>`)],
  A2b: ['Ralentisseur de type dos d’âne', 'danger', () => tri(`<path d="M24 76 L36 76 Q50 56 64 76 L76 76" fill="none" stroke="${BLK}" stroke-width="6"/>`)],
  A3: ['Chaussée rétrécie', 'danger', () => tri(`<path d="M36 82 L36 70 L43 58 L43 42 M64 82 L64 70 L57 58 L57 42" fill="none" stroke="${BLK}" stroke-width="6"/>`)],
  A4: ['Chaussée particulièrement glissante', 'danger', () => tri(carFront(50, 56, 0.8) + `<path d="M34 76 q4 -6 8 0 t8 0 M50 76 q4 -6 8 0 t8 0" fill="none" stroke="${BLK}" stroke-width="3"/>`)],
  A7: ['Passage à niveau muni de barrières', 'danger', () => tri(`<g fill="none" stroke="${BLK}" stroke-width="3.5"><rect x="30" y="52" width="40" height="22"/><path d="M30 52 L50 74 L70 52 M30 74 L50 52 L70 74"/></g>`)],
  A8: ['Passage à niveau sans barrière', 'danger', () => tri(`<g fill="${BLK}"><rect x="30" y="58" width="34" height="16" rx="2"/><rect x="58" y="46" width="12" height="28"/><rect x="34" y="50" width="6" height="8"/><circle cx="37" cy="78" r="4"/><circle cx="55" cy="78" r="4"/></g>`)],
  A13a: ['Endroit fréquenté par les enfants', 'danger', () => tri(person(42, 66, 0.9) + person(60, 68, 0.75))],
  A13b: ['Passage pour piétons', 'danger', () => tri(person(50, 64, 0.95) + `<g fill="${BLK}"><rect x="28" y="79" width="7" height="3"/><rect x="40" y="79" width="7" height="3"/><rect x="53" y="79" width="7" height="3"/><rect x="65" y="79" width="7" height="3"/></g>`)],
  A14: ['Autres dangers (nature précisée par un panonceau)', 'danger', () => tri(`<rect x="46" y="38" width="8" height="28" rx="2" fill="${BLK}"/><circle cx="50" cy="74" r="5" fill="${BLK}"/>`)],
  A17: ['Feux tricolores', 'danger', () => tri(`<rect x="41" y="38" width="18" height="44" rx="4" fill="${BLK}"/><circle cx="50" cy="47" r="5" fill="#e33"/><circle cx="50" cy="60" r="5" fill="#f5a300"/><circle cx="50" cy="73" r="5" fill="#2bb34a"/>`)],
  A18: ['Circulation dans les deux sens', 'danger', () => tri(`<path d="M40 82 L40 50" stroke="${BLK}" stroke-width="5"/><path d="M33 52 L40 40 L47 52 Z" fill="${BLK}"/><path d="M60 40 L60 72" stroke="${BLK}" stroke-width="5"/><path d="M53 70 L60 82 L67 70 Z" fill="${BLK}"/>`)],
  A21: ['Débouché de cyclistes', 'danger', () => tri(bike(50, 66, 1))],
  // ---------- Interdiction ----------
  B0: ['Circulation interdite à tout véhicule dans les deux sens', 'interdiction', () => redCircle('')],
  B1: ['Sens interdit', 'interdiction', () => `<circle cx="50" cy="50" r="46" fill="${RED}"/><rect x="18" y="42" width="64" height="16" fill="${WHT}"/>`],
  B2a: ['Interdiction de tourner à gauche', 'interdiction', () => redCircle(`<path d="M58 80 L58 48 Q58 38 48 38 L38 38" fill="none" stroke="${BLK}" stroke-width="8"/><path d="M40 28 L26 38 L40 48 Z" fill="${BLK}"/>` + `<line x1="24" y1="24" x2="76" y2="76" stroke="${RED}" stroke-width="8"/>`)],
  B2b: ['Interdiction de tourner à droite', 'interdiction', () => redCircle(`<path d="M42 80 L42 48 Q42 38 52 38 L62 38" fill="none" stroke="${BLK}" stroke-width="8"/><path d="M60 28 L74 38 L60 48 Z" fill="${BLK}"/>` + `<line x1="24" y1="24" x2="76" y2="76" stroke="${RED}" stroke-width="8"/>`)],
  B2c: ['Interdiction de faire demi-tour', 'interdiction', () => redCircle(`<path d="M60 80 L60 44 Q60 30 48 30 Q36 30 36 44 L36 58" fill="none" stroke="${BLK}" stroke-width="7"/><path d="M27 54 L36 68 L45 54 Z" fill="${BLK}"/><line x1="24" y1="76" x2="76" y2="24" stroke="${RED}" stroke-width="7"/>`)],
  B3: ['Interdiction de dépasser tous les véhicules à moteur autres que les deux-roues sans side-car', 'interdiction', () => redCircle(carFront(35, 52, 0.9, RED) + carFront(65, 52, 0.9, BLK))],
  B6a1: ['Stationnement interdit', 'interdiction', () => `<circle cx="50" cy="50" r="43" fill="${BLUE}" stroke="${RED}" stroke-width="10"/><line x1="22" y1="22" x2="78" y2="78" stroke="${RED}" stroke-width="9"/>`],
  B6d: ['Arrêt et stationnement interdits', 'interdiction', () => `<circle cx="50" cy="50" r="43" fill="${BLUE}" stroke="${RED}" stroke-width="10"/><path d="M22 22 L78 78 M78 22 L22 78" stroke="${RED}" stroke-width="9"/>`],
  'B14-30': ['Limitation de vitesse à 30 km/h', 'interdiction', () => redCircle(num(30, BLK, 42, 65))],
  'B14-50': ['Limitation de vitesse à 50 km/h', 'interdiction', () => redCircle(num(50, BLK, 42, 65))],
  'B14-70': ['Limitation de vitesse à 70 km/h', 'interdiction', () => redCircle(num(70, BLK, 42, 65))],
  'B14-80': ['Limitation de vitesse à 80 km/h', 'interdiction', () => redCircle(num(80, BLK, 42, 65))],
  'B14-90': ['Limitation de vitesse à 90 km/h', 'interdiction', () => redCircle(num(90, BLK, 42, 65))],
  'B14-110': ['Limitation de vitesse à 110 km/h', 'interdiction', () => redCircle(num(110, BLK, 34, 62))],
  'B14-130': ['Limitation de vitesse à 130 km/h', 'interdiction', () => redCircle(num(130, BLK, 34, 62))],
  B15: ['Céder le passage à la circulation venant en sens inverse', 'interdiction', () => redCircle(arrowUp(BLK, 38, 80, 22, 9) + `<path d="M62 22 L62 64" stroke="${RED}" stroke-width="9"/><path d="M51 60 L62 78 L73 60 Z" fill="${RED}"/>`)],
  B31: ['Fin de toutes les interdictions précédemment signalées (pour les véhicules en mouvement)', 'fin', () => endCircle(`<g stroke="${BLK}" stroke-width="3"><line x1="22" y1="70" x2="70" y2="22"/><line x1="27" y1="76" x2="76" y2="27"/><line x1="32" y1="81" x2="81" y2="32"/></g>`)],
  'B33-70': ['Fin de limitation de vitesse à 70 km/h', 'fin', () => endCircle(num(70, GRY, 42, 65) + bar(BLK, 6))],
  B34: ['Fin d’interdiction de dépasser', 'fin', () => endCircle(carFront(35, 52, 0.9, GRY) + carFront(65, 52, 0.9, GRY) + bar(BLK, 6))],
  // ---------- Obligation ----------
  'B21-1': ['Obligation de tourner à droite avant le panneau', 'obligation', () => blueCircle(`<path d="M40 82 L40 52 Q40 40 52 40 L60 40" fill="none" stroke="${WHT}" stroke-width="11"/><path d="M58 26 L76 40 L58 54 Z" fill="${WHT}"/>`)],
  'B21-2': ['Obligation de tourner à gauche avant le panneau', 'obligation', () => blueCircle(`<path d="M60 82 L60 52 Q60 40 48 40 L40 40" fill="none" stroke="${WHT}" stroke-width="11"/><path d="M42 26 L24 40 L42 54 Z" fill="${WHT}"/>`)],
  B21a1: ['Contournement obligatoire par la droite', 'obligation', () => blueCircle(`<path d="M30 30 L62 62" stroke="${WHT}" stroke-width="11"/><path d="M50 72 L74 74 L72 50 Z" fill="${WHT}"/>`)],
  B21c1: ['Direction obligatoire : tout droit', 'obligation', () => blueCircle(arrowUp(WHT, 50, 84, 18, 12))],
  B22a: ['Piste ou bande obligatoire pour les cycles', 'obligation', () => blueCircle(bike(50, 52, 1.35, WHT))],
  B25: ['Vitesse minimale obligatoire', 'obligation', () => blueCircle(num(30, WHT, 42, 65))],
  // ---------- Indication ----------
  C1a: ['Parking', 'indication', () => blueSquare(num('P', WHT, 64, 74))],
  C12: ['Circulation à sens unique', 'indication', () => blueSquare(arrowUp(WHT, 50, 86, 14, 14))],
  C13a: ['Impasse', 'indication', () => blueSquare(`<rect x="42" y="36" width="16" height="50" fill="${WHT}"/><rect x="24" y="18" width="52" height="16" fill="${RED}"/>`)],
  C18: ['Priorité par rapport à la circulation venant en sens inverse', 'indication', () => blueSquare(arrowUp(WHT, 38, 84, 16, 10) + `<path d="M64 16 L64 62" stroke="${RED}" stroke-width="8"/><path d="M54 58 L64 76 L74 58 Z" fill="${RED}"/>`)],
  C20a: ['Passage pour piétons', 'indication', () => blueSquare(`<path d="M50 12 L88 82 L12 82 Z" fill="${WHT}"/>` + person(50, 62, 0.9) + `<g fill="${BLK}"><rect x="28" y="75" width="7" height="3"/><rect x="40" y="75" width="7" height="3"/><rect x="53" y="75" width="7" height="3"/><rect x="65" y="75" width="7" height="3"/></g>`)],
  C107: ['Route à accès réglementé (voie express)', 'indication', () => `<rect x="4" y="4" width="92" height="92" rx="8" fill="${BLUE}" stroke="${WHT}" stroke-width="3"/>` + carFront(50, 50, 1.6, WHT)],
  C207: ['Début de section d’autoroute', 'indication', () => blueSquare(`<g fill="${WHT}"><path d="M44 88 L48 50 L52 50 L56 88 Z"/><path d="M14 88 L42 50 L46 50 L24 88 Z"/><path d="M86 88 L58 50 L54 50 L76 88 Z"/><rect x="14" y="30" width="72" height="9"/><rect x="20" y="39" width="6" height="12"/><rect x="74" y="39" width="6" height="12"/></g>`)],
  C208: ['Fin de section d’autoroute', 'indication', () => blueSquare(`<g fill="${WHT}"><path d="M44 88 L48 50 L52 50 L56 88 Z"/><path d="M14 88 L42 50 L46 50 L24 88 Z"/><path d="M86 88 L58 50 L54 50 L76 88 Z"/><rect x="14" y="30" width="72" height="9"/></g><line x1="12" y1="88" x2="88" y2="12" stroke="${RED}" stroke-width="8"/>`)],
  EB10: ['Entrée d’agglomération', 'indication', () => `<rect x="3" y="22" width="94" height="56" rx="4" fill="${WHT}" stroke="${RED}" stroke-width="5"/>` + num('VILLE', BLK, 22, 58)],
  EB20: ['Sortie d’agglomération', 'indication', () => `<rect x="3" y="22" width="94" height="56" rx="4" fill="${WHT}" stroke="${RED}" stroke-width="5"/>` + num('VILLE', BLK, 22, 58) + `<line x1="10" y1="72" x2="90" y2="28" stroke="${RED}" stroke-width="6"/>`],
  B30: ['Entrée de zone 30', 'interdiction', () => `<rect x="10" y="3" width="80" height="94" rx="6" fill="${WHT}" stroke="${BLK}" stroke-width="2"/><circle cx="50" cy="40" r="28" fill="${WHT}" stroke="${RED}" stroke-width="7"/>` + num(30, BLK, 28, 50) + num('ZONE', BLK, 18, 90)],
};

export const SIGN_NAMES = Object.fromEntries(Object.entries(SIGNS).map(([k, v]) => [k, v[0]]));
export const SIGN_CATS = Object.fromEntries(Object.entries(SIGNS).map(([k, v]) => [k, v[1]]));

export function sign(code) {
  const s = SIGNS[code];
  if (!s) return wrap(`<rect width="100" height="100" fill="#eee"/><text x="50" y="55" text-anchor="middle" font-size="12">${code}</text>`, code);
  return wrap(s[2](), s[0]);
}

// Feu tricolore (élément autonome) : state = 'red' | 'orange' | 'green' | 'blink' | 'off'
export function trafficLight(state = 'red') {
  const on = (c) => ({ red: '#ff3030', orange: '#ffa500', green: '#26d04a' }[c]);
  const lamp = (c, y) => `<circle cx="25" cy="${y}" r="11" fill="${(state === c || (state === 'blink' && c === 'orange')) ? on(c) : '#3a3a3a'}"/>`;
  return `<svg class="sign" viewBox="0 0 50 100" role="img" aria-label="Feu ${state}" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="4" width="40" height="92" rx="8" fill="#222"/>${lamp('red', 24)}${lamp('orange', 50)}${lamp('green', 76)}</svg>`;
}
