// POST /api/push/remind/ {minute} — dipanggil Upstash QStash pada menit pengingat. Mengirim semua
// pengingat ibadah yang jatuh tempo (bisa milik banyak perangkat). Hanya menerima tanda tangan QStash.
import { readiness } from '../_lib/env.js';
import { handle, HttpError, json } from '../_lib/http.js';
import { verifySignature } from '../_lib/qstash.js';
import { reminderPayload, takeDue } from '../_lib/reminders.js';
import { removeById, subscriptionsById } from '../_lib/subs.js';
import { sendPush } from '../_lib/webpush.js';

export const maxDuration = 60;
const LATE = 30 * 60 * 1000; // pengingat yang terlambat > 30 menit tidak dikirim lagi
const GRACE = 15 * 60 * 1000;

export const POST = handle(async (request) => {
  if (!readiness().ok) throw new HttpError(503, 'Belum dikonfigurasi');
  const raw = await request.text();
  if (!verifySignature(request.headers.get('upstash-signature'), raw)) throw new HttpError(401, 'Tanda tangan tidak valid');
  const { minute } = JSON.parse(raw);
  if (!Number.isFinite(minute)) throw new HttpError(400, 'Pesan tidak valid');

  const due = await takeDue(minute);
  const subs = await subscriptionsById([...new Set(due.map((d) => d.subId))]);
  let sent = 0;
  let skipped = 0;
  const dead = new Set();
  for (const { subId, item } of due) {
    const sub = subs.get(subId);
    if (!sub || !sub.reminders || Date.now() - item.at > LATE) {
      skipped++;
      continue;
    }
    const result = await sendPush(sub, reminderPayload(item), { ttl: 1800 });
    if (result === 'ok') sent++;
    else if (result === 'gone' && Date.now() - (sub.createdAt ?? 0) > GRACE) dead.add(sub);
  }
  await Promise.all([...dead].map((s) => removeById(s.id, s.cityId)));
  return json(request, 200, { ok: true, due: due.length, sent, skipped, gone: dead.size });
});
