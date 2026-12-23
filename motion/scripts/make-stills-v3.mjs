// Still deliverable video v3: sampul reel (1080×1920), thumbnail YouTube (1280×720), dan frame kunci
// 4K dari film 16:9 + frame kunci reel 9:16.
//   node scripts/make-stills-v3.mjs          → semua
//   node scripts/make-stills-v3.mjs cover    → sampul & thumbnail saja
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import sharp from 'sharp';

const motion = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(motion, 'out');
const stills = resolve(out, 'stills-v3');
await mkdir(stills, { recursive: true });
const serveUrl = await bundle({ entryPoint: resolve(motion, 'src/index.js'), publicDir: resolve(motion, 'public') });
const opts = { imageFormat: 'png', chromiumOptions: { gl: 'angle' } };

async function still(id, output, { frame = 0, scale = 1 } = {}) {
  const composition = await selectComposition({ serveUrl, id });
  await renderStill({ serveUrl, composition, frame, output, scale, ...opts });
  console.log(output);
  return output;
}

const cover = await still('IMuslimV3Cover', resolve(out, 'imuslim-v3-cover-1080x1920.png'));
await sharp(cover).jpeg({ quality: 92, mozjpeg: true }).toFile(cover.replace(/\.png$/, '.jpg'));
const thumb = await still('IMuslimV3Thumb', resolve(out, 'imuslim-v3-thumbnail-1280x720.png'));
await sharp(thumb).jpeg({ quality: 92, mozjpeg: true }).toFile(thumb.replace(/\.png$/, '.jpg'));
if (process.argv.includes('cover')) process.exit(0);

// Frame dipilih saat gerak sudah tenang (bukan di tengah transisi).
const KEY = [
  [236, '01-angka-3'],
  [470, '02-satu-hari'],
  [760, '03-adzan-masjid'],
  [1030, '04-radar-masjid'],
  [1560, '05-hari-ini'],
  [2200, '06-pengingat-bawel'],
  [2830, '07-satu-ayat'],
  [3360, '08-perpustakaan'],
  [3640, '09-kiblat'],
  [3980, '10-tasbih'],
  [4200, '11-puasa'],
  [4500, '12-berbuka'],
  [5390, '13-rekap'], // ke-12 ubin sudah masuk, sebelum berkumpul (f5406)
  [5560, '14-imuslim-3'],
  [6000, '15-pindai-qr'], // kartu QR tenang, sebelum denyut kadens (f6048)
];
for (const [frame, name] of KEY) {
  await still('IMuslimV3Film', resolve(stills, `imuslim-v3-${name}-3840x2160.png`), { frame, scale: 2 });
  await still('IMuslimV3Reel', resolve(stills, `imuslim-v3-${name}-1080x1920.png`), { frame });
}
