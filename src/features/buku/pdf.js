// PDF.js (Mozilla) dimuat hanya saat pembaca buku dibuka, agar halaman lain tetap ringan.
let loading = null;

/** "142.92 MB" / "952.33 KB" → megabyte, atau null. */
export function sizeInMb(size) {
  const m = /^([\d.]+)\s*(KB|MB|GB)$/i.exec(String(size ?? '').trim());
  if (!m) return null;
  const n = Number(m[1]);
  const unit = m[2].toUpperCase();
  return unit === 'GB' ? n * 1024 : unit === 'KB' ? n / 1024 : n;
}

export function loadPdfjs() {
  loading ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([pdfjs, worker]) => {
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return pdfjs;
  });
  loading.catch(() => {
    loading = null; // gagal (mis. offline) → boleh dicoba lagi
  });
  return loading;
}
