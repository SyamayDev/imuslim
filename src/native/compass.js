// Kompas native aplikasi Android (plugin "Compass", lihat android/…/kiblat/CompassPlugin.java).
// Hanya dimuat di build aplikasi (__NATIVE__).
import { registerPlugin } from '@capacitor/core';

const Compass = registerPlugin('Compass');

/** Mulai membaca sensor; `onData({heading, accuracy, status, pitch, roll})`. Mengembalikan fungsi berhenti. */
export async function startNativeCompass(onData) {
  const handle = await Compass.addListener('heading', onData);
  try {
    await Compass.start();
  } catch (error) {
    await handle.remove();
    throw error;
  }
  return () => {
    Compass.stop().catch(() => {});
    handle.remove();
  };
}

/** Izin lokasi Android sudah diberikan? (tidak memunculkan dialog izin) */
export async function nativeLocationGranted() {
  try {
    return (await Compass.locationGranted()).granted === true;
  } catch {
    return false;
  }
}
