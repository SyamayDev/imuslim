// Histori pengguna yang bisa terus bertambah (aktivitas tilawah per hari, checklist ibadah per
// hari, riwayat kajian & buku) disimpan di IndexedDB "imuslim-data" — bukan satu objek
// localStorage yang terus membesar. Setiap koleksi dimuat sekali ke memori agar bisa dibaca
// sinkron oleh React (useSyncExternalStore), lalu setiap perubahan ditulis langsung ke IndexedDB.
// Tanpa IndexedDB (mode privat tertentu, prerender) koleksi tetap berfungsi di memori saja.
import { useSyncExternalStore } from 'react';

const DB_NAME = 'imuslim-data';
const DB_VERSION = 1;
export const COLLECTIONS = ['quranDays', 'worshipDays', 'history'];

let dbPromise = null;
function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = () => {
        for (const name of COLLECTIONS) if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function run(db, store, mode, fn) {
  return new Promise((resolve) => {
    try {
      const t = db.transaction(store, mode);
      const s = t.objectStore(store);
      const out = fn(s);
      t.oncomplete = () => resolve(out?.result);
      t.onerror = () => resolve(undefined);
      t.onabort = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

async function readAll(db, store) {
  const keys = (await run(db, store, 'readonly', (s) => s.getAllKeys())) ?? [];
  const values = (await run(db, store, 'readonly', (s) => s.getAll())) ?? [];
  return keys.map((k, i) => [k, values[i]]);
}

// Tab lain mengubah data → muat ulang koleksi yang sama.
// Hanya di browser: di Node (prerender) BroadcastChannel menahan proses agar tidak selesai.
const channel = typeof window !== 'undefined' && typeof BroadcastChannel === 'function' ? new BroadcastChannel('imuslim-data') : null;
const registry = new Map();
channel?.addEventListener('message', (e) => registry.get(e.data?.store)?.reload());

const EMPTY = { ready: false, map: new Map() };

/**
 * Koleksi kunci→nilai tervalidasi.
 * validate(value, key) mengembalikan nilai bersih atau null (dibuang).
 * prune(entries) opsional: memangkas entri (mis. batas jumlah riwayat) setelah tiap tulis.
 */
export function createCollection(store, { validate, prune } = {}) {
  let snapshot = EMPTY;
  let loading = null;
  const listeners = new Set();
  const emit = () => listeners.forEach((l) => l());
  const clean = (entries) => entries.map(([k, v]) => [k, validate ? validate(v, k) : v]).filter(([, v]) => v != null);

  const load = () => {
    loading ??= (async () => {
      const db = await openDb();
      const entries = db ? clean(await readAll(db, store)) : [...snapshot.map];
      snapshot = { ready: true, map: new Map(entries) };
      emit();
      return snapshot;
    })();
    return loading;
  };

  const persist = async (puts, deletes) => {
    const db = await openDb();
    if (db) {
      await run(db, store, 'readwrite', (s) => {
        for (const [k, v] of puts) s.put(v, k);
        for (const k of deletes) s.delete(k);
      });
    }
    channel?.postMessage({ store });
  };

  /** Ubah satu entri: fn(nilaiLama | undefined) → nilai baru (null = hapus). */
  const update = async (key, fn) => {
    await load();
    const map = new Map(snapshot.map);
    const next = fn(map.get(key));
    const value = next == null ? null : validate ? validate(next, key) : next;
    const deletes = [];
    if (value == null) {
      map.delete(key);
      deletes.push(key);
    } else map.set(key, value);
    const removed = prune ? prune([...map.entries()]) : [];
    for (const k of removed) {
      map.delete(k);
      deletes.push(k);
    }
    snapshot = { ready: true, map };
    emit();
    await persist(value == null ? [] : [[key, value]], deletes);
    return value;
  };

  /** Ganti seluruh isi (impor/hapus). */
  const replaceAll = async (entries) => {
    await load();
    const cleaned = clean(entries);
    const db = await openDb();
    if (db) await run(db, store, 'readwrite', (s) => s.clear());
    snapshot = { ready: true, map: new Map(cleaned) };
    emit();
    await persist(cleaned, []);
  };

  const api = {
    store,
    load,
    update,
    replaceAll,
    clear: () => replaceAll([]),
    get: () => snapshot,
    entries: async () => [...(await load()).map.entries()],
    reload: () => {
      loading = null;
      return load();
    },
    subscribe(listener) {
      listeners.add(listener);
      if (typeof window !== 'undefined') load();
      return () => listeners.delete(listener);
    },
  };
  registry.set(store, api);
  return api;
}

/** { ready, map } — `ready` false saat prerender/hydration & sebelum IndexedDB selesai dibaca. */
export function useCollection(collection) {
  return useSyncExternalStore(collection.subscribe, collection.get, () => EMPTY);
}

// Hanya untuk pengujian: paksa mode memori.
export function __memoryOnlyForTests() {
  dbPromise = Promise.resolve(null);
}
