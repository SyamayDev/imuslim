// Pemutar YouTube resmi (IFrame Player API, mode privasi youtube-nocookie.com) — sesuai
// ketentuan YouTube: video diputar di pemutar YouTube, bukan diunduh/diputar ulang.
// Skrip YouTube baru dimuat saat pengguna menekan putar (tidak ada permintaan pihak ketiga sebelumnya).
// Posisi terakhir disimpan berkala agar "Lanjutkan kajian terakhir" bisa melanjutkan.
import { useEffect, useRef, useState } from 'react';

let apiPromise = null;
function loadApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => {
      apiPromise = null;
      reject(new Error('Pemutar YouTube tidak dapat dimuat. Periksa koneksi atau buka di YouTube.'));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

export function YouTubePlayer({ videoId, title, start = 0, onProgress }) {
  const host = useRef(null);
  const [error, setError] = useState('');
  const progress = useRef(onProgress);
  useEffect(() => {
    progress.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    let player = null;
    let timer = null;
    let alive = true;
    const report = () => {
      try {
        const t = player?.getCurrentTime?.();
        if (Number.isFinite(t)) progress.current?.(t, player.getDuration?.() ?? 0);
      } catch {
        /* pemutar sudah ditutup */
      }
    };
    loadApi()
      .then((YT) => {
        if (!alive || !host.current) return;
        const el = document.createElement('div');
        host.current.replaceChildren(el);
        player = new YT.Player(el, {
          host: 'https://www.youtube-nocookie.com',
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { start: Math.floor(start), rel: 0, playsinline: 1, autoplay: 1, hl: 'id', cc_lang_pref: 'id' },
          events: {
            onReady: (e) => {
              e.target.getIframe()?.setAttribute('title', `Pemutar YouTube: ${title}`);
              timer = setInterval(report, 5000);
            },
            onStateChange: (e) => {
              if (e.data === 2 || e.data === 0) report(); // jeda / selesai
            },
            onError: () => setError('Video tidak dapat diputar di sini (mungkin dibatasi pemiliknya). Buka langsung di YouTube.'),
          },
        });
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
      clearInterval(timer);
      report();
      try {
        player?.destroy?.();
      } catch {
        /* abaikan */
      }
    };
  }, [videoId, start, title]);

  return (
    <div className="yt-frame">
      <div ref={host} className="yt-frame__host" />
      {error && (
        <p className="yt-frame__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
