// Pelacak bacaan Al-Qur'an untuk Quran Streak.
// Ayat dihitung "dibaca" bila:
//  - minimal 60% bagiannya terlihat di layar selama waktu yang sebanding dengan panjang teks
//    Arabnya (2,5–15 detik) ketika tab aktif, atau
//  - murattal ayat itu diputar sampai pindah ke ayat berikutnya / selesai, atau
//  - pengguna menandainya "terakhir dibaca".
// Membuka halaman saja tidak dihitung. Waktu membaca = detik ketika tab aktif, ada ayat di layar,
// dan ada interaksi (gulir/ketuk/tombol) dalam 90 detik terakhir atau murattal sedang berjalan —
// karena itu ditampilkan sebagai perkiraan.
import { useCallback, useEffect, useRef } from 'react';
import { recordAyahs, recordSeconds, recordSession } from '../../app/activity.js';

const SESSION_GAP = 30 * 60 * 1000;
const IDLE = 90 * 1000;
export const dwellFor = (arabLength) => Math.min(15000, Math.max(2500, (arabLength || 0) * 35));

function createTracker(surah) {
  const s = { surah, lengths: new Map(), visible: new Set(), dwell: new Map(), read: new Set(), pending: [], seconds: 0, lastInput: Date.now(), lastRead: 0, sessionAt: 0, audio: false };
  s.markRead = (numbers) => {
    const fresh = numbers.filter((n) => !s.read.has(n));
    if (!fresh.length) return;
    const now = Date.now();
    if (!s.sessionAt || now - s.lastRead > SESSION_GAP) {
      s.sessionAt = now;
      recordSession(s.surah, now);
    }
    s.lastRead = now;
    for (const n of fresh) {
      s.read.add(n);
      s.pending.push({ surah: s.surah, ayah: n });
    }
  };
  s.flush = () => {
    if (s.pending.length) recordAyahs(s.pending.splice(0));
    if (s.seconds >= 1 && s.read.size) recordSeconds(s.seconds);
    s.seconds = 0;
  };
  s.tick = () => {
    if (document.visibilityState !== 'visible') return;
    const done = [];
    for (const n of s.visible) {
      if (s.read.has(n)) continue;
      const d = (s.dwell.get(n) ?? 0) + 1000;
      s.dwell.set(n, d);
      if (d >= dwellFor(s.lengths.get(n))) done.push(n);
    }
    if (done.length) s.markRead(done);
    const active = s.visible.size > 0 && (Date.now() - s.lastInput < IDLE || s.audio);
    if (active && s.read.size) s.seconds += 1;
  };
  return s;
}

/**
 * @param surah   nomor surah
 * @param ayahs   [{ number, arab }] (null selama data belum ada)
 * @param rendered jumlah ayat yang sudah dirender (surah panjang dirender bertahap)
 * @param playingAyah nomor ayat yang sedang diputar murattalnya (null bila tidak ada)
 * @param audioStatus status pemutar ('playing' | 'ended' | …)
 */
export function useReadingTracker({ surah, ayahs, rendered, playingAyah, audioStatus }) {
  const ref = useRef(null);
  if (ref.current === null) ref.current = createTracker(surah);

  useEffect(() => {
    ref.current.lengths = new Map((ayahs ?? []).map((a) => [a.number, a.arab?.length ?? 0]));
  }, [ayahs]);

  useEffect(() => {
    ref.current.audio = audioStatus === 'playing';
  }, [audioStatus]);

  // Ayat yang terlihat (diamati ulang saat ayat baru dirender bertahap).
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const s = ref.current;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const n = Number(e.target.id.replace('ayat-', ''));
          if (e.isIntersecting && e.intersectionRatio >= 0.6) s.visible.add(n);
          else s.visible.delete(n);
        }
      },
      { threshold: [0, 0.6, 1] },
    );
    document.querySelectorAll('.ayah-list > li[id^="ayat-"]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [rendered]);

  useEffect(() => {
    const s = ref.current;
    const onInput = () => {
      s.lastInput = Date.now();
    };
    const events = ['scroll', 'pointerdown', 'keydown', 'touchstart', 'wheel'];
    events.forEach((t) => window.addEventListener(t, onInput, { passive: true }));
    const tick = setInterval(s.tick, 1000);
    const periodic = setInterval(s.flush, 15000);
    const onHide = () => s.flush();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => {
      events.forEach((t) => window.removeEventListener(t, onInput));
      clearInterval(tick);
      clearInterval(periodic);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
      s.flush();
    };
  }, []);

  // Murattal per ayat: ayat yang selesai diputar (pindah ke ayat berikutnya / selesai) dihitung.
  const prevAyah = useRef(null);
  useEffect(() => {
    const prev = prevAyah.current;
    prevAyah.current = playingAyah;
    if (prev && prev !== playingAyah) ref.current.markRead([prev]);
    if (playingAyah && audioStatus === 'ended') ref.current.markRead([playingAyah]);
  }, [playingAyah, audioStatus]);

  /** Tandai manual (mis. tombol "terakhir dibaca"). */
  return useCallback((n) => {
    ref.current.markRead([n]);
    ref.current.flush();
  }, []);
}
