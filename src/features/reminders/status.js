// Status pengiriman pengingat ibadah untuk UI (halaman Pengingat).
import { useSyncExternalStore } from 'react';

const INITIAL = { state: 'idle', channel: null, count: 0, at: 0, error: '' };
let status = INITIAL;
const listeners = new Set();

export function setReminderStatus(next) {
  status = { ...INITIAL, ...next };
  listeners.forEach((l) => l());
}

export function useReminderStatus() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => INITIAL,
  );
}
