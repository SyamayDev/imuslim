import { ArrowLeft, ChevronLeft, ChevronRight, Download, ExternalLink, Minus, Plus } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { readingStore } from '../app/stores.js';
import { PageHeader, SourceNote } from '../components/ui/Content.jsx';
import { EmptyState, ErrorState, LoadingBlock } from '../components/ui/Status.jsx';
import { loadPdfjs, sizeInMb } from '../features/buku/pdf.js';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { useHydrated } from '../hooks/useHydrated.js';
import { useResource } from '../hooks/useResource.js';
import { getIslamhouseCatalog, islamhouseUrl } from '../services/api/islamhouse.js';
import { useStore } from '../utils/storage.js';
import './buku-baca.css';

const ZOOMS = [0.75, 1, 1.25, 1.5, 2];
// Server IslamHouse tidak mengekspos Accept-Ranges lewat CORS, jadi PDF selalu diunduh utuh:
// buku besar dibuka hanya setelah pengguna setuju (hemat kuota).
const LARGE_MB = 20;

export default function BukuBaca() {
  const [params] = useSearchParams();
  const hydrated = useHydrated();
  const id = hydrated ? Number(params.get('id')) : NaN;
  const catalog = useResource(Number.isInteger(id) && id > 0 ? 'buku:islamhouse' : null, ({ signal, force }) => getIslamhouseCatalog({ signal, force }), { isEmpty: (d) => !d?.books?.length });
  const book = catalog.data?.books.find((b) => b.id === id) ?? null;
  useDocumentMeta({ title: book ? book.title : 'Baca Buku', description: 'Baca buku Islam berbahasa Indonesia dari IslamHouse langsung di iMuslim.', path: '/buku/baca' });

  const back = (
    <Link to="/buku" className="btn btn--sm btn--ghost">
      <ArrowLeft aria-hidden="true" /> Perpustakaan
    </Link>
  );

  let body;
  if (!hydrated || catalog.status === 'loading') body = <LoadingBlock label="Memuat buku…" rows={2} />;
  else if (!Number.isInteger(id) || id <= 0) body = <EmptyState title="Belum ada buku yang dipilih" text="Pilih buku dari Perpustakaan untuk mulai membaca." action={back} />;
  else if (catalog.status === 'error') body = <ErrorState error={catalog.error} onRetry={catalog.reload} title="Katalog buku belum bisa dimuat" />;
  else if (!book) body = <EmptyState title="Buku tidak ditemukan" text="Buku ini tidak ada lagi di katalog IslamHouse saat ini." action={back} />;
  else body = <LargeGate key={book.id} book={book} />;

  return (
    <div className="page buku-baca">
      <PageHeader eyebrow="Perpustakaan" title={book?.title ?? 'Baca Buku'} back={{ to: '/buku', label: 'Perpustakaan' }} />
      {body}
      <SourceNote>
        Buku dari{' '}
        <a href="https://islamhouse.com/id/" target="_blank" rel="noopener noreferrer">
          IslamHouse.com
        </a>
        , dibaca langsung dari server IslamHouse (tidak disalin ke server iMuslim) dan ditampilkan dengan PDF.js (Mozilla). Isi buku adalah tanggung jawab penulis & penerbitnya.
      </SourceNote>
    </div>
  );
}

function LargeGate({ book }) {
  const mb = sizeInMb(book.size);
  const opened = useStore(readingStore).books.some((b) => b.id === book.id);
  const [ok, setOk] = useState(false);
  if (ok || opened || mb == null || mb < LARGE_MB) return <PdfReader book={book} />;
  return (
    <div className="panel reader-gate">
      <p className="reader-gate__title">Buku ini berukuran {book.size}</p>
      <p className="reader-note">Seluruh berkas akan diunduh saat dibuka. Sebaiknya gunakan Wi-Fi.</p>
      <div className="reader__bottom">
        <a className="btn" href={book.pdf} target="_blank" rel="noopener noreferrer">
          <Download aria-hidden="true" /> Unduh PDF
        </a>
        <button type="button" className="btn btn--primary" onClick={() => setOk(true)}>
          Buka di iMuslim
        </button>
      </div>
    </div>
  );
}

/** Pembaca PDF satu halaman per tampilan: ringan di ponsel, posisi terakhir diingat. */
function PdfReader({ book }) {
  const saved = useStore(readingStore).books.find((b) => b.id === book.id);
  const [doc, setDoc] = useState(null);
  const [state, setState] = useState({ status: 'loading', progress: 0, error: null });
  const [page, setPage] = useState(saved?.page ?? 1);
  const [zoom, setZoom] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const pageInputId = useId();

  // Muat dokumen.
  useEffect(() => {
    let task = null;
    let alive = true;
    loadPdfjs()
      .then((pdfjs) => {
        if (!alive) return null;
        task = pdfjs.getDocument({ url: book.pdf, isEvalSupported: false });
        task.onProgress = ({ loaded, total }) => alive && total && setState((s) => ({ ...s, progress: Math.round((loaded / total) * 100) }));
        return task.promise;
      })
      .then((pdf) => {
        if (!alive || !pdf) return;
        setDoc(pdf);
        setPage((p) => Math.min(Math.max(1, p), pdf.numPages));
        setState({ status: 'ready', progress: 100, error: null });
      })
      .catch((error) => alive && setState({ status: 'error', progress: 0, error }));
    return () => {
      alive = false;
      task?.destroy();
    };
  }, [book.pdf, attempt]);

  // Render halaman aktif ke kanvas (lebar mengikuti wadah × zoom, tajam di layar HiDPI).
  useEffect(() => {
    if (!doc) return undefined;
    let renderTask = null;
    let cancelled = false;
    doc.getPage(page).then((p) => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      const width = Math.max(240, wrapRef.current?.clientWidth ?? 600);
      const base = p.getViewport({ scale: 1 });
      const viewport = p.getViewport({ scale: (width / base.width) * zoom });
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewport.width * ratio);
      canvas.height = Math.floor(viewport.height * ratio);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;
      renderTask = p.render({ canvas, viewport, transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : null });
      renderTask.promise.catch(() => {});
    });
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [doc, page, zoom]);

  // Simpan posisi baca.
  useEffect(() => {
    if (!doc) return;
    readingStore.set((s) => ({ books: [{ id: book.id, title: book.title, image: book.image, pdf: book.pdf, page, pages: doc.numPages, at: Date.now() }, ...s.books.filter((b) => b.id !== book.id)] }));
  }, [doc, page, book]);

  const total = doc?.numPages ?? 0;
  const go = useCallback((n) => {
    setPage((p) => Math.min(Math.max(1, n(p)), total || 1));
    wrapRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [total]);

  // Panah kiri/kanan berpindah halaman (kecuali saat mengetik).
  useEffect(() => {
    if (!doc) return undefined;
    const onKey = (e) => {
      if (e.target instanceof HTMLInputElement || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') go((p) => p + 1);
      if (e.key === 'ArrowLeft') go((p) => p - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, go]);

  if (state.status === 'error') {
    return (
      <div className="panel">
        <ErrorState error={state.error} onRetry={() => (setState({ status: 'loading', progress: 0, error: null }), setAttempt((a) => a + 1))} title="Buku belum bisa dibuka" />
        <p className="reader-note">
          <a href={book.pdf} target="_blank" rel="noopener noreferrer">
            Unduh PDF dari IslamHouse
          </a>
        </p>
      </div>
    );
  }

  const zi = ZOOMS.indexOf(zoom);
  return (
    <section className="reader" aria-label={`Pembaca buku ${book.title}`}>
      <div className="reader__bar">
        <div className="reader__nav">
          <button type="button" className="icon-btn icon-btn--outline" onClick={() => go((p) => p - 1)} disabled={!doc || page <= 1} aria-label="Halaman sebelumnya">
            <ChevronLeft />
          </button>
          <label htmlFor={pageInputId} className="reader__page">
            <span className="visually-hidden">Nomor halaman</span>
            <input
              id={pageInputId}
              className="input"
              type="number"
              inputMode="numeric"
              min={1}
              max={total || 1}
              value={page}
              disabled={!doc}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isInteger(n) && n >= 1 && n <= total) setPage(n);
              }}
            />
            <span aria-hidden="true">/ {total || '…'}</span>
          </label>
          <button type="button" className="icon-btn icon-btn--outline" onClick={() => go((p) => p + 1)} disabled={!doc || page >= total} aria-label="Halaman berikutnya">
            <ChevronRight />
          </button>
        </div>
        <div className="reader__zoom">
          <button type="button" className="icon-btn icon-btn--outline" onClick={() => setZoom(ZOOMS[zi - 1])} disabled={zi <= 0} aria-label="Perkecil">
            <Minus />
          </button>
          <span className="tabular" aria-live="polite">
            {Math.round(zoom * 100)}%
          </span>
          <button type="button" className="icon-btn icon-btn--outline" onClick={() => setZoom(ZOOMS[zi + 1])} disabled={zi >= ZOOMS.length - 1} aria-label="Perbesar">
            <Plus />
          </button>
        </div>
      </div>

      <div className="reader__page-wrap" ref={wrapRef}>
        {!doc && (
          <div className="reader__loading" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" /> Membuka buku… {state.progress > 0 ? `${state.progress}%` : ''}
            {book.size && <span className="reader-note">Ukuran berkas {book.size}</span>}
          </div>
        )}
        <canvas ref={canvasRef} className="reader__canvas" hidden={!doc} role="img" aria-label={`Halaman ${page} dari ${total}: ${book.title}`} />
      </div>

      {doc && (
        <div className="reader__bottom">
          <button type="button" className="btn" onClick={() => go((p) => p - 1)} disabled={page <= 1}>
            <ChevronLeft aria-hidden="true" /> Sebelumnya
          </button>
          <button type="button" className="btn btn--primary" onClick={() => go((p) => p + 1)} disabled={page >= total}>
            Berikutnya <ChevronRight aria-hidden="true" />
          </button>
        </div>
      )}
      <p className="reader-note">
        <a href={book.pdf} target="_blank" rel="noopener noreferrer">
          <Download aria-hidden="true" /> Unduh PDF
        </a>{' '}
        ·{' '}
        <a href={islamhouseUrl(book.id)} target="_blank" rel="noopener noreferrer">
          <ExternalLink aria-hidden="true" /> Lihat di IslamHouse
        </a>
      </p>
    </section>
  );
}
