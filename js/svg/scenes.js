// Générateur de scènes routières vues du dessus (SVG) — circulation à droite, conventions françaises.
// Une scène = { layout, opts, els:[...] }. Voir README (section « Format des scènes »).
import { sign, trafficLight } from './signs.js';

const W = 400, H = 300;
const C = { grass: '#78a85a', grass2: '#6c9c50', asphalt: '#50555c', walk: '#cfc8bb', curb: '#a39d92', line: '#f4f4f4', yellow: '#f6c800', build: '#b8a48c' };
const HEAD = { N: 0, E: 90, S: 180, W: 270 };
let uid = 0;

// ---------- Géométrie des dispositions ----------
const CROSS = {
  stop: { S: 192, N: 108, E: 242, W: 158 },
  pos(at, d = 0) { // position d'approche (devant la ligne d'arrêt), d = recul supplémentaire
    switch (at) {
      case 'S': return [216, 214 + d, 0];
      case 'N': return [184, 86 - d, 180];
      case 'E': return [264 + d, 134, 270];
      case 'W': return [136 - d, 166, 90];
      case 'C': return [200, 150, 0];
    }
  },
  signPos: { S: [252, 210], N: [148, 90], E: [258, 96], W: [142, 204] },
};
const OUT = { N: [216, 8], S: [184, 292], E: [392, 166], W: [8, 134] };
const MOVES = { S: { S: 'N', R: 'E', L: 'W' }, N: { S: 'S', R: 'W', L: 'E' }, E: { S: 'W', R: 'N', L: 'S' }, W: { S: 'E', R: 'S', L: 'N' } };

const RB = { cx: 200, cy: 150, outer: 96, island: 48 };
const ARMBASE = { S: 270, E: 0, N: 90, W: 180 };
const ringPt = (deg, r) => [RB.cx + r * Math.cos(deg * Math.PI / 180), RB.cy - r * Math.sin(deg * Math.PI / 180)];

// ---------- Primitives ----------
function vehicle(el) {
  const k = el.t;
  const color = el.color || ({ car: '#c8ccd2', bus: '#2f6fd1', truck: '#e0e0e0', emerg: '#ffffff', moto: '#333', bike: '#e86a1a', tram: '#d9d9d9' }[k]);
  const dims = { car: [17, 32], bus: [20, 62], truck: [20, 52], emerg: [18, 34], moto: [8, 20], bike: [6, 18], tram: [20, 100] }[k] || [17, 32];
  const [w, l] = dims; const hw = w / 2, hl = l / 2;
  let body = '';
  if (k === 'bike' || k === 'moto') {
    body = `<rect x="${-hw / 2}" y="${-hl}" width="${hw}" height="${l}" rx="2" fill="#222"/><ellipse cx="0" cy="1" rx="${hw + 3}" ry="5" fill="${color}"/><circle cx="0" cy="1" r="4" fill="${k === 'moto' ? '#eee' : '#8a5a3c'}" stroke="#222" stroke-width="1"/>`;
  } else {
    body = `<rect x="${-hw}" y="${-hl}" width="${w}" height="${l}" rx="${k === 'car' || k === 'emerg' ? 5 : 3}" fill="${color}" stroke="rgba(0,0,0,.45)" stroke-width="1"/>`;
    if (k === 'car' || k === 'emerg') {
      body += `<rect x="${-hw + 2}" y="${-hl + 6}" width="${w - 4}" height="7" rx="2" fill="#1e2a36" opacity=".85"/><rect x="${-hw + 2}" y="${hl - 9}" width="${w - 4}" height="5" rx="2" fill="#1e2a36" opacity=".75"/>`;
      body += `<rect x="${-hw + 1}" y="${-hl}" width="4" height="2" fill="#fffbd0"/><rect x="${hw - 5}" y="${-hl}" width="4" height="2" fill="#fffbd0"/><rect x="${-hw + 1}" y="${hl - 2}" width="4" height="2" fill="#c11"/><rect x="${hw - 5}" y="${hl - 2}" width="4" height="2" fill="#c11"/>`;
    }
    if (k === 'emerg') body += `<rect x="${-hw + 2}" y="-2" width="${w - 4}" height="4" fill="#d11"/><rect x="${-hw + 3}" y="${-hl + 15}" width="${w - 6}" height="3" fill="#2a6bff"><animate attributeName="opacity" values="1;.2;1" dur=".7s" repeatCount="indefinite"/></rect>`;
    if (k === 'bus' || k === 'tram') body += `<rect x="${-hw + 2}" y="${-hl + 3}" width="${w - 4}" height="6" rx="2" fill="#1e2a36" opacity=".8"/>` + Array.from({ length: Math.floor(l / 14) }, (_, i) => `<rect x="${-hw + 3}" y="${-hl + 14 + i * 13}" width="${w - 6}" height="2" fill="rgba(255,255,255,.35)"/>`).join('');
    if (k === 'truck') body += `<rect x="${-hw}" y="${-hl}" width="${w}" height="14" rx="3" fill="#c0392b"/>`;
  }
  if (el.blink) {
    const x = el.blink === 'L' ? -hw : hw;
    body += `<g fill="#ffa21a"><circle cx="${x}" cy="${-hl + 2}" r="3"><animate attributeName="opacity" values="1;0;1" dur=".9s" repeatCount="indefinite"/></circle><circle cx="${x}" cy="${hl - 2}" r="3"><animate attributeName="opacity" values="1;0;1" dur=".9s" repeatCount="indefinite"/></circle></g>`;
  }
  if (el.ego) body = `<rect x="${-hw - 4}" y="${-hl - 4}" width="${w + 8}" height="${l + 8}" rx="8" fill="none" stroke="#2ee6c5" stroke-width="2.5" stroke-dasharray="5 3"/>` + body;
  const lab = el.ego ? 'TOI' : el.label;
  const tag = lab ? `<g transform="rotate(${-el.r || 0})"><circle r="${el.ego ? 11 : 8.5}" fill="${el.ego ? '#0fb39a' : '#ffcf33'}" stroke="#fff" stroke-width="1.5"/><text y="${el.ego ? 3.5 : 3.5}" text-anchor="middle" font-size="${el.ego ? 8 : 10}" font-weight="800" fill="${el.ego ? '#fff' : '#222'}" font-family="system-ui,Arial">${lab}</text></g>` : '';
  return `<g transform="translate(${el.x} ${el.y}) rotate(${el.r || 0})">${body}${tag}</g>`;
}

function pedestrian(el) {
  const col = el.color || '#e0574a';
  const lab = el.label ? `<text x="0" y="-12" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" stroke="#000" stroke-width=".6" font-family="system-ui">${el.label}</text>` : '';
  return `<g transform="translate(${el.x} ${el.y}) rotate(${el.r || 0})"><ellipse rx="7" ry="4.5" fill="${col}"/><circle r="3.6" fill="#3b2a20"/>${lab}</g>`;
}

function signAt(code, x, y, s = 26) {
  const svg = (code.startsWith('light:') ? trafficLight(code.slice(6)) : sign(code));
  const w = code.startsWith('light:') ? s * 0.5 : s;
  return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + s * 0.55}" stroke="#555" stroke-width="2"/>` +
    svg.replace('<svg ', `<svg x="${x - w / 2}" y="${y - s / 2}" width="${w}" height="${s}" `);
}

function smoothPath(pts) {
  if (pts.length < 3) return `M${pts[0][0]} ${pts[0][1]} L${pts[1][0]} ${pts[1][1]}`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

function arrow(d, color = '#ffd23f', dashed = false, id) {
  return `<defs><marker id="ah${id}" markerWidth="5" markerHeight="5" refX="2.5" refY="2.5" orient="auto"><path d="M0 0 L5 2.5 L0 5 Z" fill="${color}"/></marker></defs>` +
    `<path d="${d}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" ${dashed ? 'stroke-dasharray="7 6"' : ''} marker-end="url(#ah${id})"/>`;
}

const zebraH = (x, y1, y2, w = 22) => { // passage piéton traversant une route horizontale (bandes verticales... posées horizontalement)
  let s = ''; for (let y = y1 + 3; y < y2 - 4; y += 10) s += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="5" fill="${C.line}"/>`; return s;
};
const zebraV = (y, x1, x2, h = 22) => {
  let s = ''; for (let x = x1 + 3; x < x2 - 4; x += 10) s += `<rect x="${x}" y="${y - h / 2}" width="5" height="${h}" fill="${C.line}"/>`; return s;
};
const dashH = (y, x1, x2, dash = '14 10', col = C.line, w = 2.5) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${col}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
const dashV = (x, y1, y2, dash = '14 10', col = C.line, w = 2.5) => `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${col}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
const solidH = (y, x1, x2, w = 2.5) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${C.line}" stroke-width="${w}"/>`;
const solidV = (x, y1, y2, w = 2.5) => `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${C.line}" stroke-width="${w}"/>`;

function trees(n = 6, avoid) {
  const spots = [[40, 40], [340, 40], [40, 260], [350, 255], [90, 70], [310, 80], [80, 235], [300, 240], [20, 120], [380, 200]];
  return spots.slice(0, n).filter(p => !avoid || !avoid(p)).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#4f8a3c"/><circle cx="${x - 4}" cy="${y - 4}" r="9" fill="#62a04b"/>`).join('');
}
function buildings(quads) {
  return quads.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${C.build}" stroke="#9c8a74"/><rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="2" fill="#c9b8a1"/>`).join('');
}

// ---------- Fonds ----------
function bgCross(o) {
  const arms = o.arms || 'NESW', urban = o.urban;
  let s = `<rect width="${W}" height="${H}" fill="${urban ? '#bdb6a8' : C.grass}"/>`;
  if (urban) s += buildings([[0, 0, 140, 92], [260, 0, 140, 92], [0, 208, 140, 92], [260, 208, 140, 92]]);
  else s += trees(8, ([x, y]) => (x > 150 && x < 250) || (y > 100 && y < 200));
  if (urban) { // trottoirs
    if (arms.includes('N')) s += `<rect x="152" y="0" width="96" height="118" fill="${C.walk}"/>`;
    if (arms.includes('S')) s += `<rect x="152" y="182" width="96" height="118" fill="${C.walk}"/>`;
    if (arms.includes('E')) s += `<rect x="232" y="102" width="168" height="96" fill="${C.walk}"/>`;
    if (arms.includes('W')) s += `<rect x="0" y="102" width="168" height="96" fill="${C.walk}"/>`;
  }
  s += `<rect x="168" y="118" width="64" height="64" fill="${C.asphalt}"/>`;
  if (arms.includes('N')) s += `<rect x="168" y="0" width="64" height="120" fill="${C.asphalt}"/>` + dashV(200, 0, 108, o.solid?.includes('N') ? '0' : '14 10');
  if (arms.includes('S')) s += `<rect x="168" y="180" width="64" height="120" fill="${C.asphalt}"/>` + dashV(200, 192, 300, o.solid?.includes('S') ? '0' : '14 10');
  if (arms.includes('E')) s += `<rect x="230" y="118" width="170" height="64" fill="${C.asphalt}"/>` + dashH(150, 242, 400, o.solid?.includes('E') ? '0' : '14 10');
  if (arms.includes('W')) s += `<rect x="0" y="118" width="170" height="64" fill="${C.asphalt}"/>` + dashH(150, 0, 158, o.solid?.includes('W') ? '0' : '14 10');
  // lignes d'arrêt / cédez le passage
  const st = o.lines || {};
  const lineFor = (a, kind) => {
    const dash = kind === 'yield' ? 'stroke-dasharray="6 5"' : '';
    const w = kind === 'stop' ? 5 : 3;
    if (a === 'S') return `<line x1="201" y1="${CROSS.stop.S}" x2="231" y2="${CROSS.stop.S}" stroke="${C.line}" stroke-width="${w}" ${dash}/>`;
    if (a === 'N') return `<line x1="169" y1="${CROSS.stop.N}" x2="199" y2="${CROSS.stop.N}" stroke="${C.line}" stroke-width="${w}" ${dash}/>`;
    if (a === 'E') return `<line x1="${CROSS.stop.E}" y1="119" x2="${CROSS.stop.E}" y2="149" stroke="${C.line}" stroke-width="${w}" ${dash}/>`;
    if (a === 'W') return `<line x1="${CROSS.stop.W}" y1="151" x2="${CROSS.stop.W}" y2="181" stroke="${C.line}" stroke-width="${w}" ${dash}/>`;
  };
  for (const [a, kind] of Object.entries(st)) s += lineFor(a, kind);
  for (const a of (o.zebras || [])) {
    if (a === 'S') s += zebraV(206, 168, 232, 14);
    if (a === 'N') s += zebraV(94, 168, 232, 14);
    if (a === 'E') s += zebraH(252, 118, 182, 14);
    if (a === 'W') s += zebraH(148, 118, 182, 14);
  }
  return s;
}

function bgRound(o) {
  const lanes = o.lanes || 1;
  let s = `<rect width="${W}" height="${H}" fill="${o.urban ? '#bdb6a8' : C.grass}"/>` + (o.urban ? buildings([[0, 0, 110, 70], [290, 0, 110, 70], [0, 230, 110, 70], [290, 230, 110, 70]]) : trees(4));
  s += `<rect x="168" y="0" width="64" height="300" fill="${C.asphalt}"/><rect x="0" y="118" width="400" height="64" fill="${C.asphalt}"/>`;
  s += `<circle cx="${RB.cx}" cy="${RB.cy}" r="${RB.outer}" fill="${C.asphalt}"/>`;
  // îlots séparateurs des branches
  s += `<path d="M196 300 L196 252 L200 244 L204 252 L204 300 Z" fill="${C.walk}"/><path d="M196 0 L196 48 L200 56 L204 48 L204 0 Z" fill="${C.walk}"/>`;
  s += `<path d="M0 146 L48 146 L56 150 L48 154 L0 154 Z" fill="${C.walk}"/><path d="M400 146 L352 146 L344 150 L352 154 L400 154 Z" fill="${C.walk}"/>`;
  // lignes de cédez-le-passage (pointillés) aux entrées
  s += `<line x1="205" y1="244" x2="231" y2="240" stroke="${C.line}" stroke-width="3" stroke-dasharray="6 5"/>`;
  s += `<line x1="169" y1="60" x2="195" y2="56" stroke="${C.line}" stroke-width="3" stroke-dasharray="6 5"/>`;
  s += `<line x1="290" y1="120" x2="294" y2="146" stroke="${C.line}" stroke-width="3" stroke-dasharray="6 5"/>`;
  s += `<line x1="110" y1="154" x2="106" y2="180" stroke="${C.line}" stroke-width="3" stroke-dasharray="6 5"/>`;
  if (lanes === 2) s += `<circle cx="${RB.cx}" cy="${RB.cy}" r="72" fill="none" stroke="${C.line}" stroke-width="2" stroke-dasharray="12 9"/>`;
  s += `<circle cx="${RB.cx}" cy="${RB.cy}" r="${RB.island + 6}" fill="#9b958a"/><circle cx="${RB.cx}" cy="${RB.cy}" r="${RB.island}" fill="${C.grass2}"/><circle cx="${RB.cx - 8}" cy="${RB.cy - 6}" r="16" fill="#4f8a3c"/>`;
  return s;
}

function bgRoad(o) {
  const urban = o.urban;
  let s = `<rect width="${W}" height="${H}" fill="${urban ? '#bdb6a8' : C.grass}"/>`;
  if (urban) s += buildings([[10, 4, 110, 60], [140, 4, 120, 60], [280, 4, 110, 60], [10, 236, 120, 60], [150, 236, 100, 60], [270, 236, 120, 60]]) + `<rect x="0" y="72" width="400" height="38" fill="${C.walk}"/><rect x="0" y="190" width="400" height="38" fill="${C.walk}"/>`;
  else s += trees(10, ([x, y]) => y > 95 && y < 205);
  s += `<rect x="0" y="110" width="400" height="80" fill="${C.asphalt}"/>`;
  if (!urban) s += solidH(113, 0, 400, 2) + solidH(187, 0, 400, 2);
  const cl = o.center || 'dashed';
  if (cl === 'dashed') s += dashH(150, 0, 400, '22 12');
  else if (cl === 'solid') s += solidH(150, 0, 400, 3);
  else if (cl === 'mixed') s += dashH(146, 0, 400, '22 12') + solidH(154, 0, 400, 3); // discontinue côté nord, continue côté sud (toi, sud, ne peux pas franchir)
  else if (cl === 'mixed2') s += solidH(146, 0, 400, 3) + dashH(154, 0, 400, '22 12');
  else if (cl === 'warning') s += dashH(150, 0, 400, '38 8'); // ligne d'avertissement
  if (o.zebra != null) s += zebraH(o.zebra, 110, 190, 26);
  if (o.bikeLane) s += `<line x1="0" y1="178" x2="400" y2="178" stroke="${C.line}" stroke-width="2" stroke-dasharray="8 6"/>`;
  if (o.busStop) s += `<path d="M${o.busStop} 190 l10 -10 h50 l10 10" fill="none" stroke="${C.yellow}" stroke-width="2.5"/>` + `<text x="${o.busStop + 35}" y="186" text-anchor="middle" font-size="9" font-weight="700" fill="${C.yellow}">BUS</text>`;
  if (o.narrow) s += `<rect x="${o.narrow - 30}" y="110" width="60" height="22" fill="${C.walk}"/>`;
  if (o.rail != null) s += `<rect x="${o.rail - 16}" y="90" width="32" height="120" fill="#6d6458"/>` + [-8, 8].map(d => `<line x1="${o.rail + d}" y1="90" x2="${o.rail + d}" y2="210" stroke="#ccc" stroke-width="2"/>`).join('') + `<line x1="${o.rail - 26}" y1="108" x2="${o.rail - 26}" y2="192" stroke="${C.line}" stroke-width="4"/>`;
  return s;
}

function bgMotorway(o) {
  let s = `<rect width="${W}" height="${H}" fill="${C.grass}"/>` + trees(4, ([x, y]) => y > 40 && y < 240);
  s += `<rect x="0" y="20" width="400" height="50" fill="${C.asphalt}"/>` + dashH(45, 0, 400, '20 14'); // chaussée opposée
  s += `<rect x="0" y="70" width="400" height="12" fill="#8c8c8c"/><line x1="0" y1="76" x2="400" y2="76" stroke="#ddd" stroke-width="3"/>`; // TPC + glissière
  s += `<rect x="0" y="82" width="400" height="94" fill="${C.asphalt}"/>`;
  s += solidH(86, 0, 400, 2) + dashH(115, 0, 400, '24 14') + dashH(145, 0, 400, '24 14');
  if (o.entry) { // voie d'accélération (insertion) qui se termine en biseau
    s += `<path d="M0 176 L330 176 L260 206 L0 206 Z" fill="${C.asphalt}"/>`;
    s += `<line x1="0" y1="176" x2="330" y2="176" stroke="${C.line}" stroke-width="3.5" stroke-dasharray="10 7"/>`;
    s += `<path d="M0 205 L260 205 L330 176 L400 176" fill="none" stroke="${C.line}" stroke-width="2"/>`;
    s += `<rect x="330" y="177" width="70" height="22" fill="#5c6168"/>`;
  } else {
    s += `<rect x="0" y="176" width="400" height="26" fill="#5c6168"/>` + solidH(176, 0, 400, 3) + solidH(201, 0, 400, 2);
  }
  if (o.exit) s += `<path d="M250 176 L330 176 L400 230 L400 262 L300 200 L250 200 Z" fill="${C.asphalt}"/><line x1="250" y1="176" x2="330" y2="176" stroke="${C.line}" stroke-width="3.5" stroke-dasharray="10 7"/>`;
  return s;
}

const LAYOUTS = { cross: bgCross, round: bgRound, road: bgRoad, motorway: bgMotorway };

// ---------- Placement des éléments ----------
function place(layout, el) {
  const e = { ...el };
  if (e.at && layout === 'cross') { const [x, y, r] = CROSS.pos(e.at, e.d || 0); Object.assign(e, { x, y, r: e.r ?? r }); }
  if (e.ring != null && layout === 'round') { const r0 = e.lane === 'in' ? 60 : (e.lane === 'out' ? 84 : 72); const [x, y] = ringPt(e.ring, r0); Object.assign(e, { x, y, r: e.r ?? -e.ring }); }
  if (e.arm && layout === 'round') { const d = e.d || 0; const p = { S: [216, 266 + d, 0], N: [184, 34 - d, 180], E: [366 + d, 134, 270], W: [34 - d, 166, 90] }[e.arm]; Object.assign(e, { x: p[0], y: p[1], r: e.r ?? p[2] }); }
  if (e.lane && layout === 'road') { const y = { R: 170, L: 130, B: 181 }[e.lane]; Object.assign(e, { y: e.y ?? y, r: e.r ?? (e.dir === 'W' || (e.lane === 'L' && e.dir !== 'E') ? 270 : 90) }); }
  if (e.lane != null && layout === 'motorway') { const y = { 1: 160, 2: 130, 3: 100, bau: 189, entry: 191, exit: 191, opp: 45 }[e.lane]; Object.assign(e, { y: e.y ?? y, r: e.r ?? (e.lane === 'opp' ? 270 : 90) }); }
  if (typeof e.r === 'string') e.r = HEAD[e.r];
  return e;
}

function arrowPath(layout, a) {
  if (a.pts) return smoothPath(a.pts);
  if (layout === 'cross' && a.move) { // ex. 'S-L'
    const [from, m] = a.move.split('-'); const to = MOVES[from][m];
    const [sx, sy] = CROSS.pos(from, -6); const [ex, ey] = OUT[to];
    const entry = { S: [216, 196], N: [184, 104], E: [246, 134], W: [154, 166] }[from];
    const exit = { N: [216, 104], S: [184, 196], E: [246, 166], W: [154, 134] }[to];
    const mid = m === 'S' ? [(entry[0] + exit[0]) / 2, (entry[1] + exit[1]) / 2] : (m === 'R' ? { S: [222, 172], N: [178, 128], E: [222, 128], W: [178, 172] }[from] : [200 + ({ S: -6, N: 6, E: 0, W: 0 }[from]), 150 + ({ E: 6, W: -6, S: 0, N: 0 }[from])]);
    const endPt = [ex + (to === 'E' ? -60 : to === 'W' ? 60 : 0), ey + (to === 'S' ? -60 : to === 'N' ? 60 : 0)];
    return smoothPath([[sx, sy], entry, mid, exit, endPt]);
  }
  if (layout === 'round' && a.from) { // { from:'S', exit:1..4, lane:'in'|'out' }
    const r0 = a.lane === 'in' ? 60 : (a.lane === 'out' ? 84 : 72);
    const order = ['S', 'E', 'N', 'W']; const i = order.indexOf(a.from);
    const toArm = order[(i + a.exit) % 4];
    const e0 = ARMBASE[a.from] + 14; let x0 = ARMBASE[toArm] - 14; while (x0 <= e0) x0 += 360;
    const pts = [];
    const start = { S: [216, 282], N: [184, 18], E: [382, 134], W: [18, 166] }[a.from];
    pts.push(start);
    for (let d = e0; d <= x0; d += 18) pts.push(ringPt(d, r0).map(v => +v.toFixed(1)));
    pts.push(ringPt(x0, r0).map(v => +v.toFixed(1)));
    pts.push({ S: [184, 282], N: [216, 18], E: [382, 166], W: [18, 134] }[toArm]);
    return smoothPath(pts);
  }
  return '';
}

// ---------- API ----------
export function scene(spec) {
  if (!spec) return '';
  const id = ++uid;
  const layout = spec.layout || 'cross';
  let s = (LAYOUTS[layout] || bgCross)(spec.opts || {});
  const els = (spec.els || []).map(e => place(layout, e));
  // ordre de dessin : zones, flèches, véhicules, piétons, panneaux, textes
  for (const e of els) if (e.t === 'zone') s += `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="6" fill="${e.fill || 'rgba(255,80,80,.28)'}" stroke="${e.stroke || '#ff5050'}" stroke-width="2" stroke-dasharray="6 4"/>`;
  for (const e of els) if (e.t === 'cone') s += `<path d="M${e.x - 5} ${e.y + 5} L${e.x} ${e.y - 7} L${e.x + 5} ${e.y + 5} Z" fill="#ff7a00" stroke="#fff" stroke-width="1"/>`;
  for (const e of els) if (e.t === 'tri') s += `<path d="M${e.x - 7} ${e.y + 6} L${e.x} ${e.y - 7} L${e.x + 7} ${e.y + 6} Z" fill="none" stroke="#e22" stroke-width="3"/>`;
  let ai = 0;
  for (const e of els) if (e.t === 'arrow') s += arrow(arrowPath(layout, e), e.color, e.dashed, `${id}_${ai++}`);
  for (const e of els) if (['car', 'bus', 'truck', 'emerg', 'moto', 'bike', 'tram'].includes(e.t)) s += vehicle(e);
  for (const e of els) if (e.t === 'ped') s += pedestrian(e);
  for (const e of els) if (e.t === 'barrier') s += `<rect x="${e.x - 3}" y="${e.y}" width="6" height="${e.h || 80}" fill="#fff" stroke="#d22" stroke-width="2" stroke-dasharray="8 8"/>`;
  for (const e of els) if (e.t === 'sign') { const p = e.at && layout === 'cross' ? CROSS.signPos[e.at] : [e.x, e.y]; s += signAt(e.code, p[0] + (e.dx || 0), p[1] + (e.dy || 0), e.s || 26); }
  for (const e of els) if (e.t === 'light') { const p = e.at && layout === 'cross' ? CROSS.signPos[e.at] : [e.x, e.y]; s += signAt('light:' + e.state, p[0] + (e.dx || 0), p[1] + (e.dy || 0), e.s || 30); }
  for (const e of els) if (e.t === 'text') s += `<g><rect x="${e.x - (e.text.length * 3.1) - 5}" y="${e.y - 11}" width="${e.text.length * 6.2 + 10}" height="16" rx="8" fill="rgba(15,23,42,.82)"/><text x="${e.x}" y="${e.y + 1}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" font-family="system-ui,Arial">${e.text}</text></g>`;
  for (const e of els) if (e.t === 'num') s += `<g><circle cx="${e.x}" cy="${e.y}" r="9" fill="#ff3d71" stroke="#fff" stroke-width="2"/><text x="${e.x}" y="${e.y + 3.5}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" font-family="system-ui">${e.n}</text></g>`;
  return `<svg class="scene" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${(spec.alt || 'Scène routière vue du dessus').replace(/"/g, '')}">${s}</svg>`;
}
