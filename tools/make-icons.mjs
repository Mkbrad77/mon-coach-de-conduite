// Génère les icônes PNG (iOS exige du PNG) sans dépendance : rastérisation simple + encodeur PNG (zlib).
// node tools/make-icons.mjs
import { writeFile, mkdir } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function png(size, px) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) { raw[y * (size * 4 + 1)] = 0; px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const mix = (a, b, t) => a + (b - a) * t;
// Dessin en coordonnées normalisées (0..1) : fond dégradé, volant blanc, panneau triangle.
function shade(x, y, maskable) {
  const top = [15, 118, 110], bot = [67, 56, 202]; const t = (x + y) / 2;
  let c = [mix(top[0], bot[0], t), mix(top[1], bot[1], t), mix(top[2], bot[2], t)];
  const s = maskable ? 0.78 : 1; const cx = 0.5, cy = 0.5;
  const X = (x - cx) / s + cx, Y = (y - cy) / s + cy;
  const dx = X - 0.5, dy = Y - 0.52, r = Math.hypot(dx, dy);
  const white = [255, 255, 255];
  if (r > 0.27 && r < 0.335) c = white;                       // jante du volant
  if (r < 0.075) c = white;                                    // moyeu
  if (Math.abs(dy) < 0.035 && Math.abs(dx) < 0.29 && dy < 0.04) c = white; // branche horizontale
  if (Math.abs(dx) < 0.035 && dy > 0 && dy < 0.29) c = white;  // branche basse
  // petit panneau « attention » en haut à droite
  const tx = X - 0.74, ty = Y - 0.24;
  const inTri = (h) => ty < h && ty > -h && Math.abs(tx) < (ty + h) * 0.62;
  if (inTri(0.13)) c = [239, 68, 68]; if (inTri(0.085)) c = white;
  if (Math.abs(tx) < 0.012 && ty > -0.05 && ty < 0.03) c = [30, 30, 30];
  return c;
}
function render(size, maskable = false, ss = 3) {
  const px = Buffer.alloc(size * size * 4); const rad = maskable ? 0 : 0.22;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
      const u = (x + (sx + .5) / ss) / size, v = (y + (sy + .5) / ss) / size;
      // coins arrondis (iOS arrondit lui-même, on garde un léger arrondi pour les autres plateformes)
      const cu = Math.min(u, 1 - u), cv = Math.min(v, 1 - v);
      if (rad && cu < rad && cv < rad && Math.hypot(rad - cu, rad - cv) > rad) continue;
      const c = shade(u, v, maskable); r += c[0]; g += c[1]; b += c[2]; a += 255;
    }
    const n = ss * ss, i = (y * size + x) * 4;
    px[i] = r / n; px[i + 1] = g / n; px[i + 2] = b / n; px[i + 3] = a / n;
  }
  return png(size, px);
}
await mkdir(join(root, 'icons'), { recursive: true });
const full = (s) => { const px = render(s, true); return px; }; // iOS : icône pleine, sans transparence
await writeFile(join(root, 'icons', 'apple-touch-icon.png'), full(180));
await writeFile(join(root, 'icons', 'icon-192.png'), render(192));
await writeFile(join(root, 'icons', 'icon-512.png'), render(512));
await writeFile(join(root, 'icons', 'icon-maskable-512.png'), render(512, true));
console.log('Icônes générées dans icons/');
