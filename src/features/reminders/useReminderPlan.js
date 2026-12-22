// Rencana pengingat ibadah yang sama untuk ReminderSync (pengiriman) dan halaman Pengingat (pratinjau).
import { useMemo } from 'react';
import { quranDays, worshipDays } from '../../app/activity.js';
import { useCollection } from '../../app/activity-db.js';
import { checklistStore, fastingStore, prefsStore, quranGoalStore, quranStore, reminderStore } from '../../app/stores.js';
import { localIso } from '../../utils/format.js';
import { timezoneForCity, wallClock } from '../../utils/prayer.js';
import { goalProgress, streakSummary } from '../../utils/quran-stats.js';
import { useStore } from '../../utils/storage.js';
import { useMonthSchedule } from '../sholat/usePrayerTimes.js';
import { planReminders } from './plan.js';

/** Jadwal sholat bulan ini + bulan depan (bila 7 hari ke depan melewati akhir bulan) → Map(tanggal → {times, tz}). */
export function usePrayerDays(cityId, now) {
  const tz = cityId ? timezoneForCity(cityId) : 'WIB';
  const wc = wallClock(now ?? 0, tz);
  const last = new Date(Date.UTC(wc.year, wc.month, 0)).getUTCDate();
  const ny = wc.month === 12 ? wc.year + 1 : wc.year;
  const nm = wc.month === 12 ? 1 : wc.month + 1;
  const a = useMonthSchedule(now != null ? cityId : null, wc.year, wc.month);
  const b = useMonthSchedule(now != null && wc.day > last - 8 ? cityId : null, ny, nm);
  return useMemo(() => {
    const map = new Map();
    for (const s of [a.data, b.data]) for (const d of s?.days ?? []) map.set(d.date, { times: d.times, tz: s.timezone });
    return map;
  }, [a.data, b.data]);
}

/**
 * Daftar pengingat mulai dari `from` (ms). `null` selama jam/histori belum diketahui
 * (prerender, hydration, IndexedDB belum terbaca).
 */
export function useReminderPlan(now, { from = now, override } = {}) {
  const stored = useStore(reminderStore);
  const rem = override ?? stored;
  const fasting = useStore(fastingStore);
  const prefs = useStore(prefsStore);
  const goal = useStore(quranGoalStore);
  const days = useCollection(quranDays);
  const worship = useCollection(worshipDays);
  const checklist = useStore(checklistStore);
  const lastRead = useStore(quranStore).lastRead;
  const prayerDays = usePrayerDays(prefs.cityId, now);
  const today = now == null ? null : localIso(new Date(now));
  const todayDay = today ? days.map.get(today) : null;
  const read = (todayDay?.ayahs?.length ?? 0) > 0;
  const goalMet = goalProgress(todayDay, goal).met;
  // Streak yang sedang berjalan (masih utuh bila kemarin membaca) & hari terakhir membaca — menentukan
  // nada teks pengingat (menjaga streak, streak baru putus, atau sudah lama tidak membaca).
  const summary = today && days.ready ? streakSummary(days.map, today) : null;
  const streak = summary?.current ?? 0;
  const lastReadDate = summary?.lastDate ?? null;
  const doneKey = (today && worship.map.get(today)?.done?.join()) || '';
  const checklistKey = checklist.items.map((i) => i.id).join();
  return useMemo(() => {
    if (now == null || !days.ready || !worship.ready) return null;
    return planReminders({
      now: from,
      rem,
      fasting,
      offset: prefs.hijriOffset,
      prayerDay: (iso) => prayerDays.get(iso) ?? null,
      quranToday: { date: today, read, goalMet, streak, lastReadDate, lastRead },
      worshipToday: { date: today, done: doneKey ? doneKey.split(',') : [] },
      checklist: checklistKey.split(','),
    });
  }, [now, from, days.ready, worship.ready, rem, fasting, prefs.hijriOffset, prayerDays, today, read, goalMet, streak, lastReadDate, lastRead, doneKey, checklistKey]);
}
