// POST /api/push/reminders/ {endpoint, items[]} → ganti daftar pengingat ibadah perangkat ini
// (puasa, tilawah, dzikir) untuk 7 hari ke depan. items: [] = hapus semua.
import { guard } from '../_lib/guard.js';
import { handle, HttpError, json, preflight, readJson } from '../_lib/http.js';
import { saveReminders, validateItems } from '../_lib/reminders.js';
import { getSubscription, validateEndpoint } from '../_lib/subs.js';

export const maxDuration = 30;
export const OPTIONS = preflight;

export const POST = handle(async (request) => {
  await guard(request);
  const body = await readJson(request, 48 * 1024);
  const endpoint = validateEndpoint(body?.endpoint);
  const sub = await getSubscription(endpoint);
  if (!sub) throw new HttpError(404, 'Langganan tidak ditemukan di server. Aktifkan ulang notifikasi.');
  const items = sub.reminders ? validateItems(body?.items) : [];
  const r = await saveReminders(endpoint, items);
  return json(request, 200, { ok: true, ...r });
});
