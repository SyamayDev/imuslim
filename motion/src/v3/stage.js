// Tata letak dasar adegan v3 untuk potret (reel 9:16) dan lanskap (film 16:9).
import { useLayout } from '../lib/layout.js';

/** Panjang ponsel total ≈ lebar × 2,083 (layar 390×844 + bezel). */
export const PHONE_RATIO = 2.083;

export function useStage() {
  const L = useLayout();
  const { width, height, u, landscape, safeTop } = L;
  if (landscape) {
    const phoneW = 410 * u;
    return {
      ...L,
      titleX: width * 0.065,
      titleY: height * 0.14,
      titleW: width * 0.44,
      titleSize: 74,
      cx: width * 0.71,
      cy: height * 0.52,
      phoneW,
      phoneTop: (height - phoneW * PHONE_RATIO) / 2,
      chipX: width * 0.065,
      chipY: height * 0.58,
    };
  }
  const phoneW = 500 * u;
  return {
    ...L,
    titleX: 80 * u,
    titleY: safeTop + 4 * u,
    titleW: width - 160 * u,
    titleSize: 84,
    cx: width / 2,
    cy: height * 0.64,
    phoneW,
    phoneTop: height * 0.355,
    chipX: 48 * u,
    chipY: height * 0.44,
  };
}

/** Posisi & skala kartu notifikasi besar (BigNotif): k = px video per px CSS kartu. */
export function bigNotifAt(S, { y } = {}) {
  const { width, height, u, landscape, phoneTop } = S;
  if (landscape) return { k: 1.75 * u, x: S.chipX, y: y ?? height * 0.55 };
  const k = 2.39 * u;
  return { k, x: (width - 360 * k) / 2, y: y ?? phoneTop + 380 * u };
}

