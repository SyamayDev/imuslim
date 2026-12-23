// Path SVG angka "3" (dan "v") dari huruf Fraunces 600 asli (font judul iMuslim) → src/data/v3-glyphs.json.
// Dipakai adegan pembuka v3: pena cahaya menggambar bintang delapan, goresannya mengalir menjadi
// angka 3 (stroke-draw), lalu angka terisi emas. Huruf: SIL OFL 1.1 (@fontsource/fraunces).
//   node scripts/make-glyphs-v3.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const motion = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// opentype.js terpasang di aplikasi (devDependency), cukup dipakai saat membuat data ini.
const require = createRequire(resolve(motion, '../package.json'));
const opentype = require('opentype.js');

const buf = await readFile(resolve(motion, 'node_modules/@fontsource/fraunces/files/fraunces-latin-600-normal.woff'));
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

/** Path glif pada ukuran `size` px, digeser agar kotak batasnya mulai di (0,0). */
function glyph(ch, size = 1000) {
  const p = font.getPath(ch, 0, 0, size);
  const bb = p.getBoundingBox();
  const shifted = font.getPath(ch, -bb.x1, -bb.y1, size);
  const d = shifted.toPathData(2);
  const contours = d.split(/(?=M)/).filter(Boolean);
  return { d, contours, w: +(bb.x2 - bb.x1).toFixed(2), h: +(bb.y2 - bb.y1).toFixed(2), advance: +((font.charToGlyph(ch).advanceWidth / font.unitsPerEm) * size).toFixed(2) };
}

const out = { font: 'Fraunces 600 (SIL OFL 1.1)', size: 1000, three: glyph('3'), v: glyph('v') };
await writeFile(resolve(motion, 'src/data/v3-glyphs.json'), `${JSON.stringify(out, null, 2)}\n`);
console.log(`"3": ${out.three.contours.length} kontur, ${out.three.w}×${out.three.h} · "v": ${out.v.contours.length} kontur`);
