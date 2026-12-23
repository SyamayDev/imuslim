// QA audio video v3 tanpa perlu mendengar:
//  1. onset efek suara tepat di frame cue gambar (stem efek) — notifikasi, hentakan, QR, centang;
//  2. perkusi benar-benar senyap selama layar Al-Qur'an, lafaz tasbih, dan doa berbuka (stem perkusi).
//   node scripts/audio/sync-v3.mjs   (setelah node scripts/audio/render-audio.mjs v3)
import { readFileSync } from 'node:fs';
import { BAR, CUES_V3, SEGMENTS } from '../../src/v3/timeline.js';

const SR = 48000;
function readWav(url) {
  const buf = readFileSync(url);
  let off = 12;
  while (buf.toString('ascii', off, off + 4) !== 'data') off += 8 + buf.readUInt32LE(off + 4);
  const n = buf.readUInt32LE(off + 4) / 6;
  const m = new Float32Array(n);
  for (let i = 0, o = off + 8; i < n; i++, o += 6) m[i] = (buf.readIntLE(o, 3) + buf.readIntLE(o + 3, 3)) / 2 / 8388608;
  return m;
}
const rms = (x, a, b) => {
  let s = 0;
  for (let i = Math.max(0, a); i < Math.min(x.length, b); i++) s += x[i] * x[i];
  return Math.sqrt(s / Math.max(1, b - a));
};
const dB = (v) => (20 * Math.log10(v + 1e-12)).toFixed(1);
const at = (scene, f) => SEGMENTS.find((s) => s.scene === scene).from + f;
const stem = (name) => readWav(new URL(`../../out/audio/stems/imuslim-v3-stem-${name}.wav`, import.meta.url));
const sfx = stem('efek');
const perc = stem('perkusi');

// onset: energi 30 ms setelah frame cue dibanding 60 ms sebelumnya
const onset = (frame) => {
  const i = Math.round((frame / 60) * SR);
  return rms(sfx, i, i + 0.03 * SR) / (rms(sfx, i - 0.08 * SR, i - 0.02 * SR) + 1e-9);
};
const checks = [
  ['hentakan "3"', 144],
  ...CUES_V3.bawel.notifs.map(([tm, , f]) => [`notifikasi bawel ${tm}`, at('V3Bawel', f)]),
  ['centang Maghrib', at('V3Sudah', CUES_V3.sudahCheck)],
  ['cincin panduan 1', at('V3Tour', 8)],
  ['QR muncul', at('V3Finale', CUES_V3.V3Finale.qr)],
];
let ok = true;
for (const [name, f] of checks) {
  const r = onset(f);
  const pass = r > 2;
  ok &&= pass;
  console.log(`${pass ? '✓' : '✗'} ${name.padEnd(26)} frame ${String(f).padStart(5)} · lonjakan ×${r > 1e4 ? '>10.000 (dari hening)' : r.toFixed(1)}`);
}
// perkusi di bagian sakral (lewati 0,4 dtk pertama: ekor dari bar sebelumnya; ketukan pertama bagian
// berikutnya boleh maju ±3 ms karena humanisasi)
const groove = rms(perc, Math.round(((14 * BAR) / 60) * SR), Math.round(((18 * BAR) / 60) * SR));
for (const [name, [b0, b1]] of [
  ["Al-Qur'an (bar 18–19)", [18, 20]],
  ['tasbih (bar 26–27)', [26, 28]],
  ['doa berbuka (bar 30–31)', [30, 32]],
]) {
  const v = rms(perc, Math.round(((b0 * BAR) / 60 + 0.4) * SR), Math.round(((b1 * BAR) / 60 - 0.02) * SR));
  const pass = v < groove * 0.01;
  ok &&= pass;
  console.log(`${pass ? '✓' : '✗'} perkusi ${name.padEnd(24)} ${dB(v)} dBFS (groove ${dB(groove)} dBFS)`);
}
console.log(ok ? 'SEMUA LOLOS' : 'ADA YANG GAGAL');
if (!ok) process.exitCode = 1;
