// Pengingat ibadah (puasa, tilawah, dzikir) lewat Web Push.
// Aplikasi menyusun daftar pengingat 7 hari ke depan (src/features/reminders/plan.js) lalu
// mengirimnya ke sini; server hanya menyimpan daftar itu dan mengirimkannya tepat waktu.
// Yang disimpan: judul, isi, waktu, dan tautan tiap pengingat — tanpa data pribadi lain.
//
// Hemat kuota QStash: satu pesan terjadwal per MENIT unik (bukan per pengguna); saat dipanggil,
// endpoint remind mengirim semua pengingat yang jatuh tempo di menit itu.
import { config } from './env.js';
import { HttpError } from './http.js';
import { publishBatch } from './qstash.js';
import { redis } from './redis.js';
import { subId } from './subs.js';

export const REMINDER_CATS = ['fasting', 'fasting_reminder', 'fasting_iftar', 'quran_streak', 'quran_target', 'dhikr', 'daily_reminder'];
const MAX_ITEMS = 60;
const HORIZON = 9 * 86400000;
const URL_RE = /^[a-z0-9][a-z0-9/._?=&%-]{0,120}$/i;

export const RK = {
  due: 'push:rem:due',
  item: (member) => `push:rem:item:${member}`,
  sub: (id) => `push:rem:sub:${id}`,
  minute: (m) => `push:rem:min:${m}`,
};

const clip = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');

export function validateItems(items, now = Date.now()) {
  if (!Array.isArray(items)) throw new HttpError(400, 'Daftar pengingat tidak valid');
  if (items.length > MAX_ITEMS) throw new HttpError(400, `Maksimal ${MAX_ITEMS} pengingat`);
  const seen = new Set();
  return items
    .filter((it) => it && typeof it === 'object')
    .map((it) => ({
      id: clip(it.id, 80),
      cat: it.cat,
      at: Number(it.at),
      title: clip(it.title, 80),
      body: clip(it.body, 200),
      url: typeof it.url === 'string' && URL_RE.test(it.url) && !it.url.includes('..') ? it.url : '',
    }))
    .filter((it) => {
      const ok = /^[a-z_]+:[\w:.-]+$/.test(it.id) && REMINDER_CATS.includes(it.cat) && Number.isFinite(it.at) && it.at > now - 60000 && it.at < now + HORIZON && it.title && !seen.has(it.id);
      if (ok) seen.add(it.id);
      return ok;
    });
}

/** Ganti seluruh daftar pengingat satu langganan & pastikan tiap menitnya terjadwal di QStash. */
export async function saveReminders(endpoint, items, { now = Date.now(), c = config() } = {}) {
  const id = subId(endpoint);
  const [old] = await redis([['SMEMBERS', RK.sub(id)]], c);
  const cmds = [];
  if (old?.length) cmds.push(['ZREM', RK.due, ...old], ['DEL', ...old.map(RK.item)], ['DEL', RK.sub(id)]);
  for (const it of items) {
    const member = `${id}|${it.id}`;
    const ttl = Math.max(60, Math.ceil((it.at - now) / 1000) + 3600);
    cmds.push(['ZADD', RK.due, it.at, member], ['SET', RK.item(member), JSON.stringify(it), 'EX', ttl], ['SADD', RK.sub(id), member]);
  }
  if (items.length) cmds.push(['EXPIRE', RK.sub(id), Math.ceil(HORIZON / 1000)]);
  if (cmds.length) await redis(cmds, c);
  return { saved: items.length, scheduled: await scheduleMinutes(items.map((i) => i.at), { c }) };
}

export async function clearReminders(endpoint, c = config()) {
  return saveReminders(endpoint, [], { c });
}

/** Satu pesan QStash per menit unik (idempoten lewat SET NX + Deduplication-Id). */
export async function scheduleMinutes(times, { c = config() } = {}) {
  const minutes = [...new Set(times.map((t) => Math.floor(t / 60000) * 60000))];
  if (!minutes.length) return 0;
  const flags = await redis(minutes.map((m) => ['SET', RK.minute(m), '1', 'NX', 'EX', Math.ceil(HORIZON / 1000)]), c);
  const fresh = minutes.filter((_, i) => flags[i] === 'OK');
  if (!fresh.length) return 0;
  const url = `${c.publicBase.replace(/\/+$/, '')}/api/push/remind/`;
  try {
    const results = await publishBatch(
      fresh.map((m) => ({ url, notBefore: Math.floor(m / 1000), dedupId: `imuslim-rem-${m}`, body: { minute: m } })),
      c,
    );
    const failed = fresh.filter((_, i) => Array.isArray(results) && results[i]?.error);
    if (failed.length) await redis(failed.map((m) => ['DEL', RK.minute(m)]), c);
    return fresh.length - failed.length;
  } catch (error) {
    await redis(fresh.map((m) => ['DEL', RK.minute(m)]), c).catch(() => {});
    throw error;
  }
}

/** Ambil (dan keluarkan dari antrean) pengingat yang jatuh tempo sampai akhir menit tertentu. */
export async function takeDue(minute, c = config()) {
  const [members] = await redis([['ZRANGEBYSCORE', RK.due, '-inf', minute + 59999]], c);
  if (!members?.length) return [];
  const [payloads] = await redis([['MGET', ...members.map(RK.item)]], c);
  await redis([['ZREM', RK.due, ...members], ['DEL', ...members.map(RK.item)]], c);
  return members
    .map((member, i) => {
      const [sid] = member.split('|');
      try {
        return payloads[i] ? { subId: sid, member, item: JSON.parse(payloads[i]) } : null;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

/** Payload notifikasi push untuk satu pengingat (dibaca public/sw.js). */
export function reminderPayload(item) {
  // Pengingat streak bertingkat (…:s1, …:s2) memakai tag hari yang sama → saling menggantikan.
  return { type: item.cat, title: item.title, body: item.body, tag: item.id.replace(/:s\d+$/, ''), at: item.at, url: item.url || '' };
}
