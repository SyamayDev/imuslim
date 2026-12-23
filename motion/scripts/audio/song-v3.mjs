// Lagu utuh video v3 "Satu Hari bersama iMuslim" — 100 BPM, 4/4, 44 bar (105,6 dtk).
// Satu aransemen yang mengikuti hari, dikunci ke gambar lewat src/v3/timeline.js:
//   malam (Nahawand D) → Subuh tenang → terbit: modulasi mediant A → F (Ajam F, cerah) → siang:
//   groove maqsum penuh + nada "bawel" yang diulang-ulang → baca Al-Qur'an: TANPA perkusi →
//   sore → tasbih: TANPA perkusi → Maghrib: Hijaz D, TANPA perkusi → malam → rekap (build) →
//   penutup: hook utama kembali di F mayor, kadens akhir yang berdering.
// Motif "3": tiga nada naik — A–D–F (minor) di pembuka, C–F–A (mayor) di penutup.
// Semua bunyi disintesis (instruments.mjs); tidak ada sampel/musik pihak lain.
import { Easing, spring } from 'remotion';
import { readFileSync } from 'node:fs';
import { CUES_V3, DURATION, SEGMENTS } from '../../src/v3/timeline.js';
import { Bus, rng, scale } from './dsp.mjs';
import * as I from './instruments.mjs';

const v3 = JSON.parse(readFileSync(new URL('../../src/data/v3.json', import.meta.url), 'utf8'));
const FPS = 60;
const BAR = 144;
const BEAT = 36;
const S16 = 9;
const S8 = 18;
const T = (frame) => frame / FPS;
const seg = (scene) => SEGMENTS.find((s) => s.scene === scene);
const at = (scene, local = 0) => seg(scene).from + local;

/* ---------------------------------------------------------------- harmoni */
// voicing pad (MIDI) & akar bass
export const CH = {
  // voicing dinaikkan (nada terendah ≥ G3) agar low-mid tidak keruh; bass memegang akar
  Dm: [57, 62, 65, 69],
  Dopen: [50, 57, 62, 69],
  Gm: [55, 58, 62, 67],
  Bb: [58, 62, 65, 70],
  A: [57, 61, 64, 69],
  F: [57, 60, 65, 69],
  C: [55, 60, 64, 67],
  D: [57, 62, 66, 69], // Hijaz: tonika mayor
  Eb: [58, 63, 67, 70],
};
const ROOT = { Dm: 38, Dopen: 38, Gm: 43, Bb: 34, A: 45, F: 41, C: 36, D: 38, Eb: 39 };

// akor per bar (dua nilai = setengah bar masing-masing)
export const CHORDS = {
  0: ['Dopen'], 1: ['Dm'], 2: ['Dm'], 3: ['Gm'],
  4: ['Dm'], 5: ['Gm'], 6: ['Bb'], 7: ['A'], 8: ['Dm'], 9: ['A'],
  10: ['F'], 11: ['C'], 12: ['Dm'], 13: ['Bb', 'C'],
  14: ['F'], 15: ['Dm'], 16: ['Bb'], 17: ['C'],
  18: ['F'], 19: ['Dm', 'Bb'],
  20: ['Bb'], 21: ['F'], 22: ['Gm'], 23: ['C'],
  24: ['Dm'], 25: ['A'], 26: ['Dm'], 27: ['Gm', 'A'],
  28: ['Bb'], 29: ['Gm'], 30: ['D'], 31: ['Gm', 'D'],
  32: ['Bb'], 33: ['A'], 34: ['Dm'], 35: ['Bb', 'A'],
  36: ['Gm'], 37: ['A'],
  38: ['F'], 39: ['C'], 40: ['Dm'], 41: ['Bb', 'C'], 42: ['F'], 43: ['F'],
};

/** Frasa per bar (satuan seperdelapan; boleh 0,5 = seperenambelas), total 8 per bar. */
export const P = {
  dawn: [
    [[69, 2], [70, 1], [69, 1], [67, 2], [65, 2]],
    [[64, 1], [65, 1], [67, 1], [69, 1], [62, 4]],
  ],
  subuh: [
    [[74, 1], [73, 1], [74, 1], [76, 1], [77, 2], [76, 1], [74, 1]],
    [[73, 2], [69, 2], [70, 1], [69, 1], [67, 1], [69, 1]],
  ],
  hookA: [
    [[72, 1], [77, 1], [81, 2], [79, 1], [77, 1], [79, 2]],
    [[76, 1], [79, 1], [84, 2], [82, 1], [81, 1], [79, 2]],
    [[77, 1], [81, 1], [86, 2], [84, 1], [81, 1], [77, 2]],
    [[82, 1], [81, 1], [79, 1], [77, 1], [76, 2], [72, 2]],
  ],
  // "bawel": nada yang diulang-ulang seperti diingatkan terus
  nag: [
    [[81, 0.5], [81, 0.5], [81, 1], [79, 1], [77, 1], [81, 0.5], [81, 0.5], [81, 1], [84, 2]],
    [[77, 0.5], [77, 0.5], [77, 1], [76, 1], [74, 1], [77, 0.5], [77, 0.5], [77, 1], [81, 2]],
    [[86, 0.5], [86, 0.5], [86, 1], [84, 1], [82, 1], [81, 1], [79, 1], [77, 2]],
    [[76, 1], [79, 1], [84, 1], [88, 1], [86, 1], [84, 1], [82, 1], [79, 1]],
  ],
  baca: [
    [[69, 3], [72, 1], [70, 2], [69, 2]],
    [[67, 2], [69, 2], [65, 4]],
  ],
  hookB: [
    [[74, 1], [77, 1], [82, 2], [81, 1], [79, 1], [77, 2]],
    [[72, 1], [77, 1], [81, 2], [79, 1], [77, 1], [76, 2]],
    [[74, 1], [79, 1], [82, 2], [81, 1], [79, 1], [77, 2]],
    [[76, 1], [79, 1], [84, 2], [82, 1], [81, 1], [79, 2]],
  ],
  tasbih: [
    [[74, 4], [76, 2], [77, 2]],
    [[79, 2], [77, 2], [76, 4]],
  ],
  puasa: [
    [[77, 2], [74, 1], [72, 1], [74, 1], [77, 1], [82, 2]],
    [[82, 2], [81, 1], [79, 1], [81, 1], [82, 1], [81, 2]],
  ],
  maghrib: [
    [[69, 2], [70, 1], [69, 1], [67, 1], [66, 1], [67, 2]],
    [[66, 1], [63, 1], [66, 1], [67, 1], [66, 1], [63, 1], [62, 2]],
  ],
  ney: [
    // garis balasan ney di penutup (ritme panjang di atas hook)
    [[84, 4], [81, 2], [79, 2]],
    [[79, 4], [76, 4]],
    [[81, 4], [77, 2], [81, 2]],
    [[82, 2], [81, 2], [79, 4]],
  ],
};

const PAT = {
  maqsum: [['D', 1], null, ['T', 0.9], null, ['k', 0.45], null, ['T', 0.85], null, ['D', 0.95], null, ['k', 0.45], null, ['T', 0.9], null, ['k', 0.45], ['k', 0.3]],
  light: [null, null, ['k', 0.45], null, ['T', 0.65], null, ['k', 0.4], null, ['D', 0.5], null, ['k', 0.45], null, ['T', 0.65], null, ['k', 0.4], null],
};
const BASS_STEPS = [
  [0, 0, 0.38],
  [3, 0, 0.2],
  [6, 7, 0.2],
  [8, 0, 0.3],
  [11, 12, 0.18],
  [14, 7, 0.2],
];

/** Kerapatan bagian per bar: perc = jenis perkusi (null = tanpa perkusi). */
const SECTION = (bar) => {
  if (bar <= 1) return { kind: 'intro' };
  if (bar <= 3) return { kind: 'calm' };
  if (bar <= 5) return { kind: 'pulse' }; // adzan: denyut rebana saja
  if (bar <= 7) return { kind: 'pulse+' }; // radar
  if (bar <= 9) return { kind: 'light', perc: 'light' };
  if (bar <= 11) return { kind: 'groove', perc: 'light' };
  if (bar <= 13) return { kind: 'groove', perc: 'maqsum' };
  if (bar <= 17) return { kind: 'full', perc: 'maqsum' };
  if (bar <= 19) return { kind: 'sacred' }; // Al-Qur'an
  if (bar <= 23) return { kind: 'full', perc: 'maqsum' };
  if (bar <= 25) return { kind: 'groove', perc: 'light' };
  if (bar <= 27) return { kind: 'sacred' }; // tasbih
  if (bar <= 29) return { kind: 'groove', perc: 'light' };
  if (bar <= 31) return { kind: 'sacred' }; // berbuka & doa
  if (bar <= 33) return { kind: 'pulse' };
  if (bar <= 35) return { kind: 'pulse' };
  if (bar <= 37) return { kind: 'build', perc: 'light' };
  if (bar <= 41) return { kind: 'full', perc: 'maqsum' };
  return { kind: 'outro' };
};

const FILL = new Set([9, 13, 23, 37, 41]);
const RAMP_DOWN = new Set([17, 25, 29]);

/* ---------------------------------------------------------------- mesin */
export function scoreV3() {
  const seconds = DURATION / FPS;
  const mk = () => new Bus(seconds);
  const b = { mus: mk(), darb: mk(), daf: mk(), hit: mk(), sfx: mk(), amb: mk() };
  const r = rng(3030);
  const seed = () => 1 + Math.floor(r() * 1e6);
  const jit = () => (r() - 0.5) * 0.006;
  const end = DURATION;
  const put = (bus, frame, sig, gain = 1, pan = 0, j = 0) => {
    if (frame < 0 || frame >= end) return;
    bus.add(sig, Math.max(0, T(frame) + j), gain, pan);
  };
  const putEnd = (bus, frameEnd, durF, make, gain = 1, pan = 0) => {
    const f0 = Math.max(0, frameEnd - durF);
    bus.add(make((frameEnd - f0) / FPS), T(f0), gain, pan);
  };
  const whooshAt = (frame, dur, opts, gain) => {
    const start = frame - Math.round((dur / 2) * FPS);
    if (start < 0) return;
    b.sfx.add(I.whoosh(dur, opts), T(start), gain);
  };

  /* ---------- lapisan dasar ---------- */
  function pad(frame, chord, dur, { vel = 0.7, cutoff = 1700, attack = 0.35 } = {}) {
    put(b.mus, frame, I.pad(CH[chord], T(dur) + 0.15, { attack, release: 1.3, cutoff, vel, seed: seed() }), 1);
  }
  function melody(bar, notes, inst, { gain = 1, pan = 0, octave = 0, ring = 0.14, vel = 1 } = {}) {
    let f = bar * BAR;
    for (const [m, u] of notes) {
      put(b.mus, f, inst(m + 12 * octave, T(u * S8) + ring, { vel: vel * (0.92 + r() * 0.14), seed: seed() }), gain, pan, jit());
      f += u * S8;
    }
  }
  function neyLine(bar, notes, { gain = 0.85, vel = 0.85, octave = 0 } = {}) {
    put(b.mus, bar * BAR, I.ney(notes.map(([m, u]) => [m + 12 * octave, T(u * S8)]), { vel, seed: seed(), breath: 0.2 }), gain, 0.08);
  }
  function bassBar(bar, { vel = 1, steps = BASS_STEPS, long = false } = {}) {
    const ch = CHORDS[bar];
    for (const [s, iv, dur] of steps) {
      const c = ch.length > 1 && s >= 8 ? ch[1] : ch[0];
      put(b.mus, bar * BAR + s * S16, I.bass(ROOT[c] + iv, long ? dur * 3 : dur, { vel: vel * (s === 0 ? 1 : 0.85) }), 0.62, 0, jit());
    }
  }
  function drums(bar, { style = 'maqsum', vel = 1, ghosts = true, riq = true, daf = [0, 8], clap = true, ramp = null, fill = false } = {}) {
    const pat = PAT[style];
    for (let s = 0; s < 16; s++) {
      const f = bar * BAR + s * S16;
      const rv = ramp ? ramp(s) : 1;
      const v = vel * rv * (0.9 + r() * 0.2);
      if (fill && s >= 12) {
        put(b.darb, f, I.darbuka(s % 2 ? 'ka' : 'tek', { vel: v * (0.55 + (s - 12) * 0.13), seed: seed() }), 0.85, 0.1, jit());
        if (s === 12) put(b.darb, f, I.darbuka('dum', { vel: v * 0.8, seed: seed() }), 0.9, 0, jit());
        continue;
      }
      const p = pat[s];
      if (p) {
        const [k, w] = p;
        put(b.darb, f, I.darbuka(k === 'D' ? 'dum' : k === 'T' ? 'tek' : 'ka', { vel: v * w, seed: seed() }), k === 'D' ? 0.95 : 0.8, k === 'D' ? 0 : 0.12, jit());
      } else if (ghosts && s % 2 === 1 && r() < 0.4) {
        put(b.darb, f, I.darbuka('ka', { vel: v * 0.22, seed: seed() }), 0.6, 0.18, jit());
      }
      if (riq) {
        if (s % 4 === 2) put(b.darb, f, I.daf('jingle', { vel: v * 0.5, seed: seed() }), 0.5, -0.35, jit());
        else if (s % 2 === 1) put(b.darb, f, I.daf('jingle', { vel: v * 0.16, seed: seed() }), 0.45, -0.3, jit());
      }
      if (daf.includes(s)) put(b.daf, f, I.daf('boom', { vel: v * (s === 0 ? 0.75 : 0.55), seed: seed() }), 0.62, 0, jit());
      if (clap && (s === 4 || s === 12)) put(b.darb, f, I.clap({ vel: v * 0.75, seed: seed() }), 0.5, s === 4 ? -0.15 : 0.15, jit());
    }
  }
  /** Denyut rebana lembut (ketukan 1 & 3) — juga dipakai versi tanpa alat musik. */
  function heartbeat(bar, vel = 0.5) {
    put(b.daf, bar * BAR, I.daf('boom', { vel, seed: seed() }), 0.55);
    put(b.daf, bar * BAR + 2 * BEAT, I.daf('boom', { vel: vel * 0.7, seed: seed() }), 0.5);
  }
  function ostinato(bar, { vel = 0.4, gain = 0.5, sixteenth = false } = {}) {
    const ch = CHORDS[bar];
    const notes = (c) => CH[c].slice(-3).map((m) => (m < 60 ? m + 12 : m));
    const steps = sixteenth ? 16 : 8;
    for (let i = 0; i < steps; i++) {
      const c = ch.length > 1 && i >= steps / 2 ? ch[1] : ch[0];
      const [t0, t1, t2] = notes(c);
      const pattern = [t0, t1, t2, t1 + 12, t2, t1, t0, t1];
      const m = pattern[i % 8];
      put(b.mus, bar * BAR + i * (sixteenth ? S16 : S8), I.qanun(m, 0.9, { vel: vel * (i % 2 ? 0.8 : 1), seed: seed() }), gain, -0.25 + (i % 4) * 0.17, jit());
    }
  }
  function crash(bar, kind = 'mid') {
    const f = bar * BAR;
    put(b.daf, f, I.daf('boom', { vel: 1, seed: seed() }), kind === 'big' ? 0.9 : 0.7);
    put(b.darb, f, I.daf('jingle', { vel: 1, seed: seed() }), 0.6, 0.25);
    put(b.sfx, f + 2, I.glint({ vel: kind === 'big' ? 0.8 : 0.5, seed: seed() }), 0.32);
    if (kind === 'big') put(b.hit, f, I.impact({ vel: 0.8, size: 1, seed: seed() }), 0.85);
  }
  function padBar(bar, opt) {
    const ch = CHORDS[bar];
    if (ch.length > 1) {
      pad(bar * BAR, ch[0], BAR / 2, opt);
      pad(bar * BAR + BAR / 2, ch[1], BAR / 2, opt);
    } else pad(bar * BAR, ch[0], BAR, opt);
  }
  /** Motif "3": tiga nada naik (seperdelapan) dengan bel + qanun. */
  function motif3(frame, notes, { gain = 0.5, bell = true } = {}) {
    notes.forEach((m, i) => {
      put(b.mus, frame + i * S8, I.qanun(m, 2.4, { vel: 0.75, seed: seed() }), gain, -0.2 + i * 0.2);
      if (bell) put(b.sfx, frame + i * S8, I.bell(m + 12, { vel: 0.45, dur: 2.6 }), 0.3, -0.2 + i * 0.2);
    });
  }

  /* ---------- aransemen per bar ---------- */
  for (let bar = 0; bar < DURATION / BAR; bar++) {
    const sec = SECTION(bar);
    const next = SECTION(bar + 1);
    const f0 = bar * BAR;
    // sebelum bagian tanpa perkusi: menurun perlahan; sebelum bagian baru: isian darbuka
    const lastBeforeCalm = RAMP_DOWN.has(bar);
    const fillToNext = FILL.has(bar);

    if (sec.kind === 'intro') {
      if (bar === 0) {
        pad(0, 'Dopen', BAR, { vel: 0.5, cutoff: 1000, attack: 1.0 });
        // bintang tergambar: arpeggio qanun D minor menanjak (16-an) sepanjang goresan (f6–58)
        [62, 65, 69, 74, 77, 81].forEach((m, k) => put(b.mus, 6 + k * S16, I.qanun(m, 1.4, { vel: 0.28 + k * 0.05, seed: seed() }), 0.5, -0.4 + k * 0.16));
        put(b.sfx, 6, I.glint({ vel: 0.5, seed: 9, dur: 0.6 }), 0.3);
        // morph bintang → 3
        whooshAt(92, 1.1, { vel: 0.55, dir: 1, low: 300, high: 2400 }, 0.3);
        put(b.sfx, 0, I.subRise(T(BAR), { from: 30, to: 52 }), 0.32);
        putEnd(b.sfx, BAR, BAR, (d) => I.riser(d, { vel: 0.85 }), 0.36);
        putEnd(b.sfx, BAR, 44, (d) => I.swell(d, { vel: 0.7 }), 0.42);
        // isian darbuka menuju hentakan
        for (let s = 8; s < 16; s++) put(b.darb, f0 + s * S16, I.darbuka(s % 2 ? 'ka' : 'tek', { vel: 0.3 + (s - 8) * 0.08, seed: seed() }), 0.8, 0.08, jit());
      } else {
        // HENTAKAN "3" (f144): impact, rebana, akor Dm, motif A–D–F
        put(b.hit, f0, I.impact({ vel: 1, size: 1.2, seed: 37 }), 0.9);
        put(b.daf, f0, I.daf('boom', { vel: 1, seed: seed() }), 0.85);
        put(b.sfx, f0 + 3, I.glint({ vel: 0.9, seed: 47, dur: 0.7 }), 0.42);
        pad(f0, 'Dm', BAR, { vel: 0.85, cutoff: 2200, attack: 0.05 });
        [50, 57, 62, 65, 69].forEach((m, k) => put(b.mus, f0, I.oud(m, 3, { vel: 0.9, seed: seed() }), 0.55, -0.25 + k * 0.12, k * 0.012));
        put(b.mus, f0, I.bass(38, 1.6, { vel: 0.95 }), 0.62);
        motif3(f0 + BEAT, [69, 74, 77], { gain: 0.55 });
        // lockup & pertanyaan
        put(b.sfx, f0 + 24, I.bell(86, { vel: 0.3, dur: 2 }), 0.22, 0.3);
        put(b.mus, f0 + 26, I.ney([[74, 0.9], [77, 0.5], [76, 0.4], [74, 1.4]], { vel: 0.7, seed: seed() }), 0.55, 0.05);
      }
    }

    if (sec.kind === 'calm') {
      padBar(bar, { vel: 0.62, cutoff: 1250, attack: 0.8 });
      bassBar(bar, { vel: 0.45, steps: [[0, 0, 0.9]], long: true });
      if (bar === 2) neyLine(2, [...P.dawn[0], ...P.dawn[1]], { gain: 0.8, vel: 0.85 });
      if (bar === 3) ostinato(3, { vel: 0.22, gain: 0.4 });
    }

    if (sec.kind === 'pulse' || sec.kind === 'pulse+') {
      padBar(bar, { vel: 0.62, cutoff: 1400 });
      bassBar(bar, { vel: 0.55, steps: [[0, 0, 0.7], [8, 0, 0.5]], long: true });
      heartbeat(bar, sec.kind === 'pulse+' ? 0.55 : 0.45);
      ostinato(bar, { vel: sec.kind === 'pulse+' ? 0.32 : 0.24, gain: 0.45 });
      if (sec.kind === 'pulse+') drums(bar, { style: 'light', vel: 0.42, ghosts: false, riq: true, daf: [], clap: false });
      if (bar === 34) neyLine(34, [[74, 3], [73, 1], [74, 4], [77, 4], [76, 4]], { gain: 0.5, vel: 0.7 });
    }

    if (sec.kind === 'light') {
      padBar(bar, { vel: 0.64, cutoff: 1500 });
      bassBar(bar, { vel: 0.75, steps: BASS_STEPS.filter(([s]) => s % 6 === 0 || s === 8) });
      drums(bar, { style: 'light', vel: 0.75, ghosts: false, clap: false, daf: [0], fill: bar === 9 });
      melody(bar, P.subuh[bar - 8], I.oud, { gain: 0.95, pan: -0.1 });
    }

    if (sec.kind === 'groove' || sec.kind === 'full' || sec.kind === 'build') {
      const full = sec.kind === 'full';
      if (bar === 10 || bar === 20) crash(bar, 'mid');
      if (bar === 38) crash(bar, 'big');
      padBar(bar, { vel: full ? 0.6 : 0.64, cutoff: full ? 1900 : 1600 });
      bassBar(bar, { vel: full ? 1 : 0.85 });
      const isLastBeforeCalm = lastBeforeCalm;
      drums(bar, {
        style: sec.perc,
        vel: full ? 1 : sec.kind === 'build' ? 0.7 + (bar - 36) * 0.15 : 0.82,
        ghosts: full,
        clap: full && !isLastBeforeCalm,
        daf: full ? [0, 8] : [0],
        // sebelum bagian tanpa perkusi: menurun perlahan di paruh akhir bar (tidak berhenti mendadak)
        ramp: isLastBeforeCalm ? (s) => (s < 8 ? 1 : 1 - ((s - 8) / 8) * 0.85) : null,
        fill: fillToNext,
      });
      // melodi per bagian
      if (bar >= 10 && bar <= 13) melody(bar, P.hookA[bar - 10], I.oud, { gain: 1.1, pan: -0.1 });
      if (bar >= 12 && bar <= 13) melody(bar, P.hookA[bar - 10], I.qanun, { gain: 0.24, pan: 0.38, octave: 1, ring: 0.4, vel: 0.65 });
      if (bar >= 14 && bar <= 17) {
        melody(bar, P.nag[bar - 14], I.oud, { gain: 1.1, pan: -0.1 });
        melody(bar, P.nag[bar - 14], I.qanun, { gain: 0.26, pan: 0.4, octave: 1, ring: 0.3, vel: 0.6 });
      }
      if (bar >= 20 && bar <= 23) melody(bar, P.hookB[bar - 20], I.oud, { gain: 1.08, pan: -0.1 });
      if (bar >= 22 && bar <= 23) melody(bar, P.hookB[bar - 20], I.qanun, { gain: 0.24, pan: 0.38, octave: 1, ring: 0.4, vel: 0.65 });
      if (bar === 24 || bar === 25) ostinato(bar, { vel: 0.3, gain: 0.42 });
      if (bar >= 28 && bar <= 29) melody(bar, P.puasa[bar - 28], I.oud, { gain: 0.95, pan: -0.1 });
      if (bar === 36) {
        ostinato(36, { vel: 0.32, gain: 0.45, sixteenth: true });
        putEnd(b.sfx, 38 * BAR, 2 * BAR, (d) => I.riser(d, { vel: 0.9 }), 0.36);
        put(b.sfx, 36 * BAR, I.subRise(T(2 * BAR), { from: 32, to: 56 }), 0.3);
      }
      if (bar === 37) {
        // lari qanun A mayor (Nahawand: C#) menuju penutup
        [57, 61, 64, 69, 73, 76, 81, 85, 88, 93].forEach((m, k) => put(b.mus, f0 + 36 + k * S16, I.qanun(m, k < 9 ? 0.8 : 2.2, { vel: 0.4 + k * 0.04, seed: seed() }), 0.55, -0.5 + k / 9));
        putEnd(b.sfx, 38 * BAR, 40, (d) => I.swell(d, { vel: 0.8 }), 0.42);
      }
      if (bar >= 38 && bar <= 41) {
        melody(bar, P.hookA[bar - 38], I.oud, { gain: 1.15, pan: -0.1 });
        melody(bar, P.hookA[bar - 38], I.qanun, { gain: 0.3, pan: 0.38, octave: 1, ring: 0.45, vel: 0.7 });
        if (bar === 38 || bar === 40) neyLine(bar, [...P.ney[bar - 38], ...P.ney[bar - 37]], { gain: 0.42, vel: 0.72 });
      }
    }

    if (sec.kind === 'sacred') {
      // tanpa perkusi: pad, bass panjang, ostinato qanun menjaga denyut, ney melantun
      padBar(bar, { vel: 0.52, cutoff: 1250, attack: 0.6 });
      bassBar(bar, { vel: 0.42, steps: [[0, 0, 0.7], [8, 0, 0.5]], long: true });
      ostinato(bar, { vel: 0.17, gain: 0.4 });
      if (bar === 18) neyLine(18, [...P.baca[0], ...P.baca[1]], { gain: 0.58, vel: 0.8 });
      if (bar === 26) neyLine(26, [...P.tasbih[0], ...P.tasbih[1]], { gain: 0.48, vel: 0.76 });
      if (bar === 30) neyLine(30, [...P.maghrib[0], ...P.maghrib[1]], { gain: 0.66, vel: 0.86 });
      if (next.kind !== 'sacred') putEnd(b.sfx, (bar + 1) * BAR, 60, (d) => I.swell(d, { vel: 0.45 }), 0.3);
    }

    if (sec.kind === 'outro') {
      if (bar === 42) {
        // kadens akhir: akor F berdering + motif "3" mayor C–F–A
        const fin = f0;
        put(b.daf, fin, I.daf('boom', { vel: 0.95, seed: seed() }), 0.8);
        put(b.darb, fin, I.daf('jingle', { vel: 0.8, seed: seed() }), 0.5, 0.25);
        put(b.mus, fin, I.bass(41, 2.4, { vel: 0.85 }), 0.6);
        pad(fin, 'F', 2 * BAR, { vel: 0.7, cutoff: 1600, attack: 0.08 });
        [53, 57, 60, 65, 69].forEach((m, k) => put(b.mus, fin, I.oud(m, 4, { vel: 0.85, seed: seed() }), 0.55, -0.25 + k * 0.12, k * 0.014));
        [89, 88, 84, 81, 77, 76, 72, 69].forEach((m, k) => put(b.mus, fin + 6 + k * 3, I.qanun(m, 2.4, { vel: 0.3, seed: seed() }), 0.4, 0.5 - k / 8));
        motif3(fin + BEAT, [72, 77, 81], { gain: 0.5 });
        put(b.mus, fin + BEAT, I.ney([[77, 1], [76, 0.5], [77, 2.6]], { vel: 0.72, seed: seed() }), 0.55, 0.05);
      } else {
        pad(f0, 'F', BAR, { vel: 0.5, cutoff: 1200, attack: 0.6 });
      }
    }
  }

  /* ---------- efek suara yang mengunci ke gambar ---------- */
  // potongan adegan: whoosh lembut memuncak di potongan (kecuali saat hentakan)
  for (const s of SEGMENTS) if (s.from > 0 && ![144, 5472].includes(s.from)) whooshAt(s.from, 0.7, { vel: 0.45, dir: (s.from / BAR) % 2 ? 1 : -1, low: 400, high: 3000 }, 0.26);

  // fajar: detik jam tiap ketukan + kicau burung
  for (let k = 0; k < 8; k++) put(b.sfx, at('V3Dawn', 24 + k * BEAT), I.tick({ vel: 0.5, seed: 70 + k, tone: k % 2 ? 3100 : 4200 }), 0.42, k % 2 ? 0.2 : -0.2);
  CUES_V3.V3Dawn.birds.forEach((f, k) => put(b.amb, at('V3Dawn', f), I.bird({ vel: 0.9, seed: 900 + k }), 0.5, k % 2 ? 0.6 : -0.5));
  [30, 70].forEach((f, k) => put(b.amb, at('V3Adzan', f), I.bird({ vel: 0.6, seed: 940 + k }), 0.35, k % 2 ? 0.5 : -0.6));

  // adzan: notifikasi kecil lalu kartu besar terangkat; gelombang = ayunan lembut; sorotan
  put(b.sfx, at('V3Adzan', 30), I.ding(81, { m2: 86 }), 0.42, 0.1);
  whooshAt(at('V3Adzan', 60), 0.45, { vel: 0.4, low: 700, high: 3800 }, 0.22);
  [54, 126, 198].forEach((f) => putEnd(b.sfx, at('V3Adzan', f) + 20, 40, (d) => I.swell(d, { vel: 0.3 }), 0.2));
  put(b.sfx, at('V3Adzan', 200), I.tick({ vel: 0.6, seed: 201, tone: 2600 }), 0.35);
  put(b.sfx, at('V3Adzan', 214), I.bell(81, { vel: 0.35, dur: 2 }), 0.28);

  // radar: ping sonar saat sapuan melewati masjid (nada akor Bb / A)
  {
    const REV = 90;
    const pts = v3.masjid.radar.filter((m) => m.distance <= 800);
    const named = pts.filter((m) => !/tanpa nama/.test(m.name)).slice(0, 5).map((m) => m.id);
    const tones = [74, 77, 82, 86, 89];
    let n = 0;
    for (const m of pts) {
      const f = at('V3Radar', Math.round(6 + ((((m.bearing % 360) + 360) % 360) / 360) * REV));
      const isNamed = named.includes(m.id);
      put(b.sfx, f, I.ping(isNamed ? tones[n++ % tones.length] : 81, { vel: isNamed ? 0.8 : 0.35 }), isNamed ? 0.32 : 0.16, (m.bearing > 180 ? -1 : 1) * 0.4);
    }
    put(b.sfx, at('V3Radar', 120), I.bell(86, { vel: 0.45, dur: 2.6 }), 0.32, 0.1);
    put(b.sfx, at('V3Radar', 122), I.glint({ vel: 0.5, seed: 222 }), 0.22);
    [0, 1, 2, 3].forEach((k) => put(b.sfx, at('V3Radar', 140 + k * 10), I.tick({ vel: 0.35, seed: 230 + k, tone: 2400 + k * 300 }), 0.25));
    whooshAt(at('V3Radar', 156), 0.4, { vel: 0.35, low: 600, high: 3400 }, 0.2);
  }
  // kartu rekomendasi
  [36, 72].forEach((f, k) => put(b.sfx, at('V3MasjidPhone', f), I.tick({ vel: 0.55, seed: 300 + k, tone: 2800 + k * 400 }), 0.32, k ? 0.3 : -0.3));
  put(b.sfx, at('V3MasjidPhone', 144), I.glint({ vel: 0.45, seed: 310 }), 0.24);
  whooshAt(at('V3MasjidPhone', 146), 0.4, { vel: 0.4, low: 600, high: 3600 }, 0.2);

  // Hari Ini: tiap pergantian bagian hari = denting naik (C–F–A–C)
  CUES_V3.V3HariIni.states.slice(1).forEach((f, k) => {
    put(b.sfx, at('V3HariIni', f), I.ding([77, 81, 84][k], { decay: 0.4 }), 0.3, -0.2 + k * 0.2);
    whooshAt(at('V3HariIni', f), 0.35, { vel: 0.3, low: 900, high: 4200 }, 0.15);
  });
  // streak pagi
  put(b.sfx, at('V3StreakPagi', 30), I.ding(77, { m2: 84 }), 0.4, 0.1);
  whooshAt(at('V3StreakPagi', 48), 0.45, { vel: 0.4, low: 700, high: 3800 }, 0.2);
  whooshAt(at('V3StreakPagi', 152), 0.5, { vel: 0.45, low: 400, high: 2600 }, 0.22);
  putEnd(b.sfx, at('V3StreakPagi', 168), 30, (d) => I.swell(d, { vel: 0.5 }), 0.3);
  put(b.sfx, at('V3StreakPagi', 168), I.glint({ vel: 0.6, seed: 401 }), 0.26);

  // BAWEL: tiap notifikasi berbunyi tepat di ketukan, nadanya makin tinggi (makin "bawel")
  CUES_V3.bawel.notifs.forEach(([, , f], k) => {
    const m = [77, 79, 81, 84, 86][k];
    put(b.sfx, at('V3Bawel', f), I.ding(m, { m2: m + 5 }), 0.42, k % 2 ? 0.25 : -0.25);
    if (k === 4) put(b.sfx, at('V3Bawel', f + S8), I.ding(m + 5, { m2: m + 7 }), 0.36, 0.3);
  });
  whooshAt(at('V3Bawel', CUES_V3.bawel.app), 0.5, { vel: 0.45, low: 400, high: 2600 }, 0.22);
  put(b.sfx, at('V3Bawel', CUES_V3.bawel.ring), I.tick({ vel: 0.6, seed: 450, tone: 2600 }), 0.32);
  put(b.sfx, at('V3Bawel', CUES_V3.bawel.settings), I.glint({ vel: 0.45, seed: 451 }), 0.24);
  whooshAt(at('V3Bawel', CUES_V3.bawel.settings + 2), 0.4, { vel: 0.38, low: 600, high: 3600 }, 0.2);

  // satu ayat: denting sangat lembut (+1 ayat), api menyala lagi — tanpa perkusi
  CUES_V3.V3Baca.count.forEach((f, k) => put(b.sfx, at('V3Baca', f), I.ding([81, 84, 89][k], { decay: 0.35 }), 0.16, 0.3));
  putEnd(b.sfx, at('V3Baca', 216), 40, (d) => I.swell(d, { vel: 0.45 }), 0.26);
  put(b.sfx, at('V3Baca', 216), I.glint({ vel: 0.5, seed: 501 }), 0.2);
  put(b.sfx, at('V3Baca', 218), I.bell(89, { vel: 0.3, dur: 2.4 }), 0.2);

  // kajian: pita topik masuk
  [24, 34, 44].forEach((f, k) => put(b.sfx, at('V3Kajian', f), I.tick({ vel: 0.4, seed: 600 + k, tone: 3000 + k * 300 }), 0.22, -0.3 + k * 0.3));
  // buku: punggung buku berdiri, hitungan 365, halaman dibalik
  for (let i = 0; i < 8; i++) put(b.sfx, at('V3Buku', 20 + i * 5), I.tick({ vel: 0.35, seed: 700 + i, tone: 1800 + i * 120 }), 0.2, -0.4 + i * 0.1);
  {
    let last = -1;
    for (let f = 30; f <= 110; f++) {
      const n = Math.round(Easing.bezier(0.16, 1, 0.3, 1)(Math.min(1, (f - 30) / 80)) * v3.buku.total);
      const bucket = Math.floor(n / 30);
      if (bucket !== last) {
        last = bucket;
        put(b.sfx, at('V3Buku', f), I.tick({ vel: 0.3, seed: 720 + f, tone: 5200 }), 0.2, 0.2);
      }
    }
  }
  put(b.sfx, at('V3Buku', 150), I.pageTurn({ vel: 0.9 }), 0.4, 0.15);

  // kiblat: kompas masuk, jarum berayun (qanun naik), bunyi "kunci" tepat saat jarum pertama sampai
  {
    whooshAt(at('V3Kiblat', 8), 0.7, { vel: 0.45, low: 300, high: 2200 }, 0.24);
    let cross = 30;
    for (let f = 0; f < 240; f++) {
      if (spring({ frame: f, fps: FPS, config: { damping: 9, stiffness: 60, mass: 0.9 } }) >= 1) {
        cross = f;
        break;
      }
    }
    [62, 65, 69, 74, 77].forEach((m, k) => put(b.mus, at('V3Kiblat', 60 + k * 6), I.qanun(m, 1, { vel: 0.35 + k * 0.05, seed: seed() }), 0.4, -0.3 + k * 0.15));
    put(b.sfx, at('V3Kiblat', 60 + cross), I.tick({ vel: 1.1, seed: 801, tone: 2600 }), 0.5);
    put(b.sfx, at('V3Kiblat', 62 + cross), I.bell(81, { vel: 0.5, dur: 2.6 }), 0.4, 0.15);
  }

  // tasbih: pengingat dzikir petang, klik butir tiap hitungan (lembut), denting target 33
  put(b.sfx, at('V3Tasbih', 8), I.ding(77, { m2: 81 }), 0.34, -0.1);
  {
    const ez = Easing.bezier(0.65, 0, 0.35, 1);
    let prev = 0;
    for (let f = 54; f <= 240; f++) {
      const c = Math.min(33, Math.floor(ez(Math.min(1, (f - 54) / 186)) * 33.99));
      if (c > prev) {
        put(b.sfx, at('V3Tasbih', f), I.bead({ vel: 0.7, seed: 1100 + c }), 0.3, ((c % 5) - 2) * 0.1);
        prev = c;
      }
    }
  }
  put(b.sfx, at('V3Tasbih', 242), I.bell(86, { vel: 0.45, dur: 3 }), 0.34);
  put(b.sfx, at('V3Tasbih', 244), I.glint({ vel: 0.45, seed: 1201 }), 0.2);

  // puasa: sel kalender berkilau, sorotan hari ini, kartu detail
  for (let k = 0; k < 6; k++) put(b.sfx, at('V3Puasa', 12 + k * 9), I.tick({ vel: 0.25, seed: 1300 + k, tone: 4400 + k * 200 }), 0.14, -0.3 + k * 0.12);
  put(b.sfx, at('V3Puasa', 100), I.ding(81, { decay: 0.4 }), 0.26);
  whooshAt(at('V3Puasa', 124), 0.4, { vel: 0.35, low: 600, high: 3400 }, 0.18);

  // berbuka (tanpa perkusi) & "sudah sholat?"
  put(b.sfx, at('V3Maghrib', 24), I.ding(74, { m2: 81 }), 0.4, 0.1);
  whooshAt(at('V3Maghrib', 44), 0.45, { vel: 0.35, low: 700, high: 3600 }, 0.18);
  putEnd(b.sfx, at('V3Maghrib', 146), 40, (d) => I.swell(d, { vel: 0.35 }), 0.22);
  put(b.sfx, at('V3Sudah', 18), I.ding(74, { m2: 79 }), 0.4, -0.1);
  whooshAt(at('V3Sudah', 34), 0.45, { vel: 0.35, low: 700, high: 3600 }, 0.18);
  whooshAt(at('V3Sudah', 116), 0.5, { vel: 0.35, low: 400, high: 2400 }, 0.18);
  put(b.sfx, at('V3Sudah', CUES_V3.V3Sudah.ring), I.tick({ vel: 0.55, seed: 1500, tone: 2600 }), 0.3);
  put(b.sfx, at('V3Sudah', CUES_V3.sudahCheck), I.ding(81, { m2: 86, gap: 0.06 }), 0.4, 0.2);

  // panduan sorotan: denting tiap cincin muncul
  [0, 1, 2].forEach((i) => put(b.sfx, at('V3Tour', i * CUES_V3.tourStep + 8), I.ding([74, 77, 81][i], { decay: 0.45 }), 0.3, -0.2 + i * 0.2));

  // rekap: ubin muncul dalam triol, lalu berkumpul (riser sudah di bar 36–37)
  for (let i = 0; i < 12; i++) put(b.sfx, at('V3Recap', CUES_V3.recapTile * (i + 1)), I.tick({ vel: 0.45, seed: 1600 + i, tone: 2600 + i * 180 }), 0.24, -0.4 + (i % 4) * 0.27);
  whooshAt(at('V3Recap', 250), 0.9, { vel: 0.6, dir: 1, low: 300, high: 2800 }, 0.3);

  // penutup: kilau logo, QR muncul → denting lembut
  put(b.sfx, at('V3Finale', 4), I.glint({ vel: 0.9, seed: 1700, dur: 0.7 }), 0.4);
  put(b.sfx, at('V3Finale', CUES_V3.V3Finale.qr), I.bell(86, { vel: 0.42, dur: 3.2 }), 0.34, 0.1);
  put(b.sfx, at('V3Finale', CUES_V3.V3Finale.qr + 2), I.glint({ vel: 0.5, seed: 1701, dur: 0.6 }), 0.22);

  /* ---------- bed: drone & angin mengikuti hari ---------- */
  const night = (t) => {
    const f = t * FPS;
    if (f < 1440) return 1; // malam & Subuh
    if (f < 4320) return 0.35; // siang & sore
    return 0.9; // Maghrib & malam
  };
  const drone = new Bus(seconds).add(I.drone(50, seconds), 0);
  drone.automate((t) => (0.45 + 0.4 * night(t)) * Math.min(1, t / 1.2));
  drone.mixInto(b.mus, 0.85);
  const wind = new Bus(seconds).add(I.wind(seconds), 0);
  wind.automate((t) => 0.25 + 0.45 * night(t));
  wind.mixInto(b.amb, 2.2);
  scale(b.darb, 0.8);
  const v = { segments: SEGMENTS.map((s) => ({ ...s })) };
  return { v, seconds, b };
}
