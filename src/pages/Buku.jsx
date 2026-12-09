import { BookMarked, BookOpen, CheckCircle2, ExternalLink, Heart, History, Info, Library, Lock, Search, Sparkles } from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { addHistory, history } from '../app/activity.js';
import { useCollection } from '../app/activity-db.js';
import { booksStore, readingStore } from '../app/stores.js';
import { Paragraphs, PageHeader, SourceNote } from '../components/ui/Content.jsx';
import { Dialog } from '../components/ui/Dialog.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { DataNotice, EmptyState, ErrorState, Skeleton } from '../components/ui/Status.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { BOOK_CATEGORIES, BOOK_PICK_QUERY, BOOK_PICKS, bookCategoryById } from '../data/books.js';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { useResource } from '../hooks/useResource.js';
import { getIslamhouseCatalog } from '../services/api/islamhouse.js';
import { ACCESS, coverUrl, getBookDetail, LANGUAGES, languageLabel, PAGE_SIZE, searchBooks, workUrl } from '../services/api/books.js';
import { useStore } from '../utils/storage.js';
import './kajian.css';

const TABS = [
  { id: 'baca', label: 'Baca di iMuslim', icon: BookOpen },
  { id: 'jelajah', label: 'Katalog', icon: Sparkles },
  { id: 'favorit', label: 'Favorit', icon: Heart },
  { id: 'ingin-dibaca', label: 'Ingin dibaca', icon: BookMarked },
  { id: 'riwayat', label: 'Riwayat', icon: History },
];
const ACCESS_ICON = { public: CheckCircle2, borrowable: BookOpen, printdisabled: Lock, no_ebook: Info };
const brief = (b) => ({ id: b.id, title: b.title, authors: b.authors, year: b.year, cover: b.cover, access: b.access });

export default function Buku() {
  useDocumentMeta({
    title: 'Perpustakaan Buku Keislaman',
    description: 'Temukan buku keislaman: panduan sholat, fiqih, aqidah, akhlak, tafsir, hadits, sirah, sejarah Islam, dan lainnya dari katalog Open Library, dengan label ketersediaan yang jujur.',
    path: '/buku',
  });
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'baca';
  const books = useStore(booksStore);
  const [open, setOpen] = useState(null);
  const setParam = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === '' || v === 1) next.delete(k);
      else next.set(k, String(v));
    }
    setParams(next, { replace: true });
  };
  const show = (book) => {
    setOpen(book);
    addHistory('buku', brief(book));
  };

  return (
    <div className="page buku">
      <PageHeader
        eyebrow="Belajar"
        title="Perpustakaan Buku"
        description="Ratusan buku Islam berbahasa Indonesia dari IslamHouse yang bisa dibaca langsung di sini, ditambah katalog Open Library dengan label ketersediaan yang jujur."
        icon={Library}
      />
      <div className="segmented kajian-tabs" role="tablist" aria-label="Bagian perpustakaan">
        {TABS.map(({ id, label, icon: Icon }) => {
          const count = id === 'favorit' ? books.favorites.length : id === 'ingin-dibaca' ? books.wantToRead.length : 0;
          return (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setParam({ tab: id === 'baca' ? null : id, halaman: null })}>
              <Icon aria-hidden="true" /> {label}
              {count > 0 && <span className="badge">{count}</span>}
            </button>
          );
        })}
      </div>

      {tab === 'baca' && <ReadShelf />}
      {tab === 'jelajah' && <Explore params={params} setParam={setParam} books={books} onOpen={show} />}
      {tab === 'favorit' && <SavedList list={books.favorites} books={books} onOpen={show} empty="Tekan ikon hati pada buku untuk menyimpannya di sini." />}
      {tab === 'ingin-dibaca' && <SavedList list={books.wantToRead} books={books} onOpen={show} empty="Tandai buku dengan “Ingin dibaca” untuk membuat daftar bacaan." />}
      {tab === 'riwayat' && <BookHistory books={books} onOpen={show} />}

      <BookDialog book={open} books={books} onClose={() => setOpen(null)} />

      <SourceNote>
        Buku “Baca di iMuslim” berasal dari{' '}
        <a href="https://islamhouse.com/id/" target="_blank" rel="noopener noreferrer">
          IslamHouse.com
        </a>{' '}
        dan dibaca langsung dari server IslamHouse. Data katalog, sampul, dan status ketersediaan berasal dari <a href="https://openlibrary.org" target="_blank" rel="noopener noreferrer">Open Library</a> (Internet Archive) dan
        ditampilkan apa adanya — katalog komunitas ini bisa memuat data yang kurang lengkap. Isi buku Open Library tidak ditampilkan di iMuslim. Label “Bisa dibaca penuh” hanya dipakai
        bila Open Library menandai buku itu domain publik; buku lain mungkin tersedia di toko atau perpustakaan. Google Books belum dipakai karena API-nya kini memerlukan kunci
        (diuji 2 Desember 2026).
      </SourceNote>
    </div>
  );
}

const SHELF_STEP = 24;

/** Buku IslamHouse yang bisa dibaca penuh di iMuslim + lanjutkan bacaan. */
function ReadShelf() {
  const id = useId();
  const reading = useStore(readingStore).books;
  const res = useResource('buku:islamhouse', ({ signal, force }) => getIslamhouseCatalog({ signal, force }), { isEmpty: (d) => !d?.books?.length });
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(SHELF_STEP);
  const needle = q.trim().toLowerCase();
  const list = (res.data?.books ?? []).filter((b) => !needle || b.title.toLowerCase().includes(needle));

  return (
    <>
      {reading.length > 0 && (
        <section className="section" aria-labelledby="lanjut-baca">
          <h2 id="lanjut-baca" className="section__title">
            Lanjutkan membaca
          </h2>
          <ul className="shelf shelf--continue">
            {reading.slice(0, 4).map((b) => (
              <ShelfBook key={b.id} book={b} note={b.pages ? `Halaman ${b.page} dari ${b.pages}` : `Halaman ${b.page}`} />
            ))}
          </ul>
        </section>
      )}
      <div className="kajian-search" role="search">
        <label htmlFor={id} className="visually-hidden">
          Cari judul buku
        </label>
        <div className="search">
          <Search aria-hidden="true" />
          <input id={id} className="input" type="search" value={q} onChange={(e) => (setQ(e.target.value), setShown(SHELF_STEP))} placeholder="Cari judul, mis. sholat, puasa, aqidah" maxLength={100} />
        </div>
      </div>
      {res.status === 'loading' || res.status === 'idle' ? (
        <BookSkeleton />
      ) : res.status === 'error' ? (
        <ErrorState error={res.error} onRetry={res.reload} title="Katalog buku belum bisa dimuat" />
      ) : (
        <section aria-labelledby="rak-buku">
          <DataNotice meta={res.meta} error={res.error} onRetry={res.reload} />
          <h2 id="rak-buku" className="section__title">
            {needle ? `${list.length} buku cocok` : `${list.length} buku bisa dibaca di iMuslim`}
          </h2>
          {list.length === 0 ? (
            <EmptyState icon="search" title="Tidak ada judul yang cocok" text="Coba kata lain, mis. “wudhu”, “zakat”, atau “akhlak”." />
          ) : (
            <ul className="shelf">
              {list.slice(0, shown).map((b) => (
                <ShelfBook key={b.id} book={b} note={b.size ? `PDF · ${b.size}` : 'PDF'} />
              ))}
            </ul>
          )}
          {list.length > shown && (
            <button type="button" className="btn btn--block" onClick={() => setShown((n) => n + SHELF_STEP)}>
              Tampilkan {Math.min(SHELF_STEP, list.length - shown)} buku lagi
            </button>
          )}
        </section>
      )}
    </>
  );
}

function ShelfBook({ book, note }) {
  return (
    <li>
      <Link to={`/buku/baca/?id=${book.id}`} className="shelf__book">
        {book.image ? <img src={book.image} alt="" width="96" height="136" loading="lazy" decoding="async" /> : <span className="shelf__cover" aria-hidden="true" />}
        <span className="shelf__text">
          <span className="shelf__title">{book.title}</span>
          <span className="shelf__note">{note}</span>
        </span>
      </Link>
    </li>
  );
}

function Explore({ params, setParam, books, onOpen }) {
  const id = useId();
  const q = (params.get('q') ?? '').trim();
  const cat = bookCategoryById(params.get('kategori'));
  const lang = LANGUAGES.some((l) => l.id === params.get('bahasa')) ? params.get('bahasa') : 'ind';
  const sort = ['relevance', 'readinglog', 'new'].includes(params.get('urutan')) ? params.get('urutan') : 'relevance';
  const page = Math.max(1, Math.min(50, Number(params.get('halaman')) || 1));
  const [draft, setDraft] = useState(q);
  const query = q || cat?.query || '';
  const toggleInterest = (c) => booksStore.set((b) => ({ ...b, interests: b.interests.includes(c) ? b.interests.filter((x) => x !== c) : [...b.interests, c] }));

  return (
    <>
      <form
        className="kajian-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setParam({ q: draft.trim() || null, kategori: null, halaman: null });
        }}
      >
        <label htmlFor={id} className="visually-hidden">
          Cari buku
        </label>
        <div className="search">
          <Search aria-hidden="true" />
          <input id={id} className="input" type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Judul, penulis, atau topik" enterKeyHint="search" maxLength={100} />
        </div>
        <button type="submit" className="btn btn--primary">
          Cari
        </button>
      </form>
      <div className="chips kajian-cats" role="group" aria-label="Kategori buku">
        {BOOK_CATEGORIES.map((c) => (
          <button key={c.id} type="button" className="chip" aria-pressed={cat?.id === c.id} onClick={() => (setDraft(''), setParam({ kategori: cat?.id === c.id ? null : c.id, q: null, halaman: null }))}>
            {c.label}
          </button>
        ))}
      </div>

      {query ? (
        <section aria-labelledby="hasil-buku">
          <div className="kajian-filters">
            <h2 id="hasil-buku" className="section__title">
              {cat ? cat.label : `Hasil untuk “${q}”`}
            </h2>
            <label>
              <span className="visually-hidden">Bahasa</span>
              <select className="select" value={lang} onChange={(e) => setParam({ bahasa: e.target.value === 'ind' ? null : e.target.value, halaman: null })}>
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="visually-hidden">Urutkan</span>
              <select className="select" value={sort} onChange={(e) => setParam({ urutan: e.target.value === 'relevance' ? null : e.target.value, halaman: null })}>
                <option value="relevance">Paling relevan</option>
                <option value="readinglog">Paling banyak disimpan pembaca</option>
                <option value="new">Terbaru</option>
              </select>
            </label>
          </div>
          <BookResults query={query} lang={lang} sort={sort} page={page} books={books} onOpen={onOpen} onPage={(p) => setParam({ halaman: p })} />
        </section>
      ) : (
        <>
          <details className="kajian-interests">
            <summary>
              Topik minat untuk rekomendasi <span className="subtle">({books.interests.length ? `${books.interests.length} dipilih` : 'belum dipilih'})</span>
            </summary>
            <div className="chips" role="group" aria-label="Topik minat buku">
              {BOOK_CATEGORIES.map((c) => (
                <button key={c.id} type="button" className="chip chip--soft" aria-pressed={books.interests.includes(c.id)} onClick={() => toggleInterest(c.id)}>
                  {c.label}
                </button>
              ))}
            </div>
          </details>
          <section className="section" aria-labelledby="pilihan-buku">
            <div className="section__head">
              <h2 id="pilihan-buku" className="section__title section__title--ornate">
                Buku pilihan iMuslim
              </h2>
              <span className="subtle kajian-sub">Karya rujukan yang tercatat di Open Library</span>
            </div>
            <BookResults query={BOOK_PICK_QUERY} lang="all" sort="relevance" page={1} books={books} onOpen={onOpen} order={BOOK_PICKS.map((b) => b.id)} hidePager />
          </section>
          {books.interests.length > 0 && (
            <section className="section" aria-labelledby="rekom-buku">
              <div className="section__head">
                <h2 id="rekom-buku" className="section__title">
                  Sesuai minat Anda: {bookCategoryById(books.interests[0])?.label}
                </h2>
              </div>
              <BookResults query={bookCategoryById(books.interests[0])?.query ?? 'islam'} lang="ind" sort="readinglog" page={1} books={books} onOpen={onOpen} limit={6} hidePager />
            </section>
          )}
          <section className="section" aria-labelledby="populer-buku">
            <div className="section__head">
              <h2 id="populer-buku" className="section__title">
                Populer di Open Library
              </h2>
              <span className="subtle kajian-sub">Paling banyak disimpan pembaca Open Library — bukan ukuran mutu isi.</span>
            </div>
            <BookResults query="islam" lang="ind" sort="readinglog" page={1} books={books} onOpen={onOpen} limit={6} hidePager />
          </section>
        </>
      )}
    </>
  );
}

function BookResults({ query, lang, sort, page, books, onOpen, onPage, order, limit, hidePager = false }) {
  const res = useResource(`buku:${query}|${lang}|${sort}|${page}`, ({ signal, force }) => searchBooks(query, { lang, sort, page, signal, force }), { isEmpty: (d) => !d?.items?.length });
  if (res.status === 'loading' || res.status === 'idle') return <BookSkeleton />;
  if (res.status === 'error') return <ErrorState error={res.error} onRetry={res.reload} title="Katalog buku belum bisa dimuat" />;
  if (res.status === 'empty')
    return (
      <EmptyState
        icon="search"
        title="Tidak ada buku yang cocok"
        text={lang !== 'all' ? 'Coba pilih “Semua bahasa” atau kata kunci lain.' : 'Coba kata kunci lain.'}
      />
    );
  let items = res.data.items;
  if (order) items = [...items].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  if (limit) items = items.slice(0, limit);
  const totalPages = Math.min(50, Math.ceil(res.data.total / PAGE_SIZE));
  return (
    <>
      <DataNotice meta={res.meta} error={res.error} onRetry={res.reload} />
      <ul className="books-grid">
        {items.map((b) => (
          <li key={b.id}>
            <BookCard book={b} books={books} onOpen={onOpen} />
          </li>
        ))}
      </ul>
      {!hidePager && <Pagination page={page} totalPages={totalPages} onChange={onPage} totalItems={Math.min(res.data.total, totalPages * PAGE_SIZE)} pageSize={PAGE_SIZE} label="buku" />}
    </>
  );
}

function AccessLabel({ access }) {
  const a = ACCESS[access] ?? ACCESS.no_ebook;
  const Icon = ACCESS_ICON[access] ?? Info;
  return (
    <span className={`access access--${a.tone}`} title={a.desc}>
      <Icon aria-hidden="true" /> {a.label}
    </span>
  );
}

function useSaved(book, books) {
  const toast = useToast();
  const fav = books.favorites.some((b) => b.id === book.id);
  const want = books.wantToRead.some((b) => b.id === book.id);
  const toggle = (key, on, msgOn, msgOff) => {
    booksStore.set((s) => ({ ...s, [key]: on ? s[key].filter((b) => b.id !== book.id) : [{ ...brief(book), savedAt: Date.now() }, ...s[key]] }));
    toast.show(on ? msgOff : msgOn, { type: 'info', duration: 1600 });
  };
  return {
    fav,
    want,
    toggleFav: () => toggle('favorites', fav, 'Disimpan ke favorit', 'Dihapus dari favorit'),
    toggleWant: () => toggle('wantToRead', want, 'Ditambahkan ke daftar ingin dibaca', 'Dihapus dari daftar ingin dibaca'),
  };
}

function BookCard({ book, books, onOpen }) {
  const s = useSaved(book, books);
  return (
    <article className="bcard">
      <button type="button" className="bcard__cover" onClick={() => onOpen(book)} aria-label={`Detail buku ${book.title}`}>
        {book.cover ? <img src={coverUrl(book.cover, 'M')} alt="" width="84" height="126" loading="lazy" decoding="async" /> : <BookOpen aria-hidden="true" />}
      </button>
      <div className="bcard__body">
        <h3 className="bcard__title">
          <button type="button" onClick={() => onOpen(book)}>
            {book.title}
          </button>
        </h3>
        {book.authors?.length > 0 && <p className="bcard__author">{book.authors.join(', ')}</p>}
        <p className="bcard__meta subtle">
          {[book.year, book.languages?.length ? book.languages.map(languageLabel).join(', ') : null].filter(Boolean).join(' · ')}
        </p>
        <AccessLabel access={book.access} />
        <div className="bcard__actions">
          <button type="button" className={`icon-btn icon-btn--sm ${s.fav ? 'is-active' : ''}`} aria-pressed={s.fav} aria-label={s.fav ? `Hapus ${book.title} dari favorit` : `Simpan ${book.title} ke favorit`} onClick={s.toggleFav}>
            <Heart fill={s.fav ? 'currentColor' : 'none'} />
          </button>
          <button type="button" className={`icon-btn icon-btn--sm ${s.want ? 'is-active' : ''}`} aria-pressed={s.want} aria-label={s.want ? `Hapus ${book.title} dari ingin dibaca` : `Tandai ${book.title} ingin dibaca`} onClick={s.toggleWant}>
            <BookMarked fill={s.want ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>
    </article>
  );
}

function BookDialog({ book, books, onClose }) {
  return (
    <Dialog open={Boolean(book)} onClose={onClose} title={book?.title ?? ''} description={book?.authors?.join(', ') || undefined}>
      {book && <BookDetailBody key={book.id} book={book} books={books} />}
    </Dialog>
  );
}

function BookDetailBody({ book, books }) {
  const res = useResource(`buku:detail:${book.id}`, ({ signal, force }) => getBookDetail(book.id, { signal, force }));
  const s = useSaved(book, books);
  const a = ACCESS[book.access] ?? ACCESS.no_ebook;
  return (
    <div className="book-detail">
      {book.cover ? <img className="book-detail__cover" src={coverUrl(book.cover, 'L')} alt={`Sampul ${book.title}`} width="140" height="210" /> : <span className="book-detail__cover" aria-hidden="true" />}
      <div>
        <dl>
          {book.subtitle && (
            <>
              <dt>Subjudul</dt>
              <dd>{book.subtitle}</dd>
            </>
          )}
          <dt>Penulis</dt>
          <dd>{book.authors?.join(', ') || 'Tidak tercatat'}</dd>
          <dt>Terbit pertama</dt>
          <dd>{book.year ?? 'Tidak tercatat'}</dd>
          <dt>Penerbit</dt>
          <dd>{book.publishers?.join(', ') || 'Tidak tercatat'}</dd>
          <dt>Bahasa</dt>
          <dd>{book.languages?.length ? book.languages.map(languageLabel).join(', ') : 'Tidak tercatat'}</dd>
          {book.pages && (
            <>
              <dt>Halaman</dt>
              <dd>± {book.pages}</dd>
            </>
          )}
          {book.editions && (
            <>
              <dt>Edisi</dt>
              <dd>{book.editions}</dd>
            </>
          )}
        </dl>
        <p style={{ marginTop: 12 }}>
          <AccessLabel access={book.access} />
        </p>
        <p className="subtle" style={{ fontSize: 'var(--fs-xs)', marginTop: 4 }}>
          {a.desc}
        </p>
        {res.status === 'loading' && (
          <div style={{ display: 'grid', gap: 6, marginTop: 12 }} aria-busy="true">
            <Skeleton height={14} />
            <Skeleton height={14} width="85%" />
          </div>
        )}
        {res.status === 'error' && <p className="subtle" style={{ marginTop: 12, fontSize: 'var(--fs-sm)' }}>Deskripsi belum bisa dimuat dari Open Library.</p>}
        {res.status === 'success' &&
          (res.data.description ? (
            <Paragraphs text={res.data.description} className="book-detail__desc" />
          ) : (
            <p className="subtle" style={{ marginTop: 12, fontSize: 'var(--fs-sm)' }}>
              Open Library tidak memiliki deskripsi untuk buku ini.
            </p>
          ))}
        {(res.data?.subjects?.length || book.subjects?.length) > 0 && (
          <p className="subtle" style={{ marginTop: 10, fontSize: 'var(--fs-xs)' }}>
            Kategori: {(res.data?.subjects?.length ? res.data.subjects : book.subjects).slice(0, 6).join(' · ')}
          </p>
        )}
        <div className="cluster" style={{ marginTop: 14 }}>
          <a className="btn btn--sm btn--primary" href={workUrl(book.id)} target="_blank" rel="noopener noreferrer">
            {book.access === 'public' ? 'Baca di Open Library' : book.access === 'borrowable' ? 'Pinjam di Open Library' : 'Lihat di Open Library'} <ExternalLink aria-hidden="true" />
          </a>
          <button type="button" className={`btn btn--sm ${s.fav ? 'btn--soft' : ''}`} aria-pressed={s.fav} onClick={s.toggleFav}>
            <Heart aria-hidden="true" fill={s.fav ? 'currentColor' : 'none'} /> Favorit
          </button>
          <button type="button" className={`btn btn--sm ${s.want ? 'btn--soft' : ''}`} aria-pressed={s.want} onClick={s.toggleWant}>
            <BookMarked aria-hidden="true" fill={s.want ? 'currentColor' : 'none'} /> Ingin dibaca
          </button>
        </div>
      </div>
    </div>
  );
}

function SavedList({ list, books, onOpen, empty }) {
  if (!list.length) return <EmptyState title="Daftar masih kosong" text={empty} action={<Link to="/buku" className="btn">Jelajahi buku</Link>} />;
  return (
    <ul className="books-grid">
      {[...list]
        .sort((a, b) => b.savedAt - a.savedAt)
        .map((b) => (
          <li key={b.id}>
            <BookCard book={b} books={books} onOpen={onOpen} />
          </li>
        ))}
    </ul>
  );
}

function BookHistory({ books, onOpen }) {
  const hist = useCollection(history);
  if (!hist.ready) return <BookSkeleton />;
  const list = [...hist.map.values()].filter((h) => h.kind === 'buku').sort((a, b) => b.at - a.at);
  if (!list.length) return <EmptyState title="Belum ada riwayat" text="Buku yang detailnya Anda buka akan tercatat di sini (hanya di perangkat ini)." />;
  return (
    <ul className="books-grid">
      {list.map((h) => (
        <li key={h.meta.id}>
          <BookCard book={h.meta} books={books} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}

function BookSkeleton() {
  return (
    <div className="books-grid" aria-busy="true" role="status">
      <span className="visually-hidden">Memuat buku…</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="bcard">
          <Skeleton width={84} height={126} radius={6} />
          <div className="bcard__body">
            <Skeleton height={16} />
            <Skeleton height={14} width="60%" />
          </div>
        </div>
      ))}
    </div>
  );
}
