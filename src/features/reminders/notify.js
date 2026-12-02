// Notifikasi lokal (saat iMuslim terbuka) untuk pengingat ibadah & notifikasi uji.
/** Notifikasi lokal lewat service worker (atau Notification biasa). */
export async function showLocalNotification(item) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false;
  const base = new URL(import.meta.env.BASE_URL, window.location.origin);
  const options = {
    body: item.body,
    tag: item.id,
    icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
    badge: `${import.meta.env.BASE_URL}icons/badge-96.png`,
    data: { url: new URL(item.url || '', base).href, type: item.cat },
  };
  try {
    const reg = await navigator.serviceWorker?.getRegistration(import.meta.env.BASE_URL);
    if (reg) {
      await reg.showNotification(item.title, options);
      return true;
    }
    new Notification(item.title, options);
    return true;
  } catch {
    return false;
  }
}
