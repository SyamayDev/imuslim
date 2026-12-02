import { BadgeCheck, Clock, ExternalLink, Heart, History, MonitorPlay, Play, Search, Sparkles, TrendingUp, X } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { addHistory, history } from '../app/activity.js';
import { useCollection } from '../app/activity-db.js';
import { kajianStore } from '../app/stores.js';
import { PageHeader, SourceNote } from '../components/ui/Content.jsx';
import { Dialog } from '../components/ui/Dialog.jsx';
import { DataNotice, EmptyState, ErrorState, Skeleton } from '../components/ui/Status.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import { categoriesOf, CHANNEL_IDS, CHANNELS, categoryById, DURATIONS, KAJIAN_CATEGORIES, KAJIAN_VERIFIED_AT, youtubeSearchUrl, youtubeThumb, youtubeWatchUrl } from '../data/kajian.js';
import { YouTubePlayer } from '../features/kajian/YouTubePlayer.jsx';
import { useDocumentMeta } from '../hooks/useDocumentMeta.js';
import { useNow } from '../hooks/useNow.js';
import { useResource } from '../hooks/useResource.js';
import { getKajianFeed, searchKajian } from '../services/api/kajian.js';
import { formatShortDate, localIso, number, relativeTimeFrom } from '../utils/format.js';
import { useStore } from '../utils/storage.js';
import './kajian.css';

const TABS = [
  { id: 'jelajah', label: 'Jelajah', icon: Sparkles },
  { id: 'favorit', label: 'Favorit', icon: Heart },
  { id: 'riwayat', label: 'Riwayat', icon: History },
];

function durationText(sec) {
  if (!Number.isFinite(sec)) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
function publishedText(iso, now) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t) || now == null) return '';
  return now - t < 30 * 86400000 ? relativeTimeFrom(t, now) : formatShortDate(localIso(new Date(t)));
}
const matches = (video, words) => {
  const text = `${video.title} ${video.description ?? ''} ${video.channel}`.toLowerCase();
  return words.some((w) => text.includes(w));
};
function dayNumber(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export default function Kajian() {
  useDocumentMeta({
    title: 'Kajian Islam',
    description: 'Temukan kajian dan ceramah Islam di YouTube berdasarkan topik: aqidah, fiqih, tata cara sholat, tafsir, hadits, sirah, akhlak, keluarga, dan lainnya. Simpan favorit dan lanjutkan kajian terakhir.',
    path: '/kajian',
  });
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'jelajah';
  const kajian = useStore(kajianStore);
  const [playing, setPlaying] = useState(null); // { video, start }
  const now = useNow(60000);

  const setParam = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === '' || v === false) next.delete(k);
      else next.set(k, String(v));
    }
    setParams(next, { replace: true });
  };

  const play = (video, start = 0) => {
    setPlaying({ video, start });
    addHistory('kajian', { id: video.id, title: video.title, channel: video.channel, channelId: video.channelId, published: video.published });
  };
  const onProgress = (t, duration) => {
    if (!playing) return;
    const v = playing.video;
    // Kajian yang hampir selesai tidak ditawarkan untuk dilanjutkan dari menit terakhir.
    const position = duration && t > duration - 20 ? 0 : t;
    kajianStore.set((k) => ({ ...k, last: { id: v.id, title: v.title, channel: v.channel, channelId: v.channelId, published: v.published, position, at: Date.now() } }));
  };

  return (
    <div className="page kajian">
      <PageHeader
        eyebrow="Belajar"
        title="Kajian Islam"
        description="Ceramah & kajian dari YouTube. Kanal pilihan iMuslim ditandai; hasil pencarian lain selalu menampilkan nama kanalnya agar Anda bisa menilai sumbernya."
        icon={MonitorPlay}
      />

      <div className="segmented kajian-tabs" role="tablist" aria-label="Bagian kajian">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setParam({ tab: id === 'jelajah' ? null : id })}>
            <Icon aria-hidden="true" /> {label}
            {id === 'favorit' && kajian.favorites.length > 0 && <span className="badge">{kajian.favorites.length}</span>}
          </button>
        ))}
      </div>

      {tab === 'jelajah' && <Explore params={params} setParam={setParam} kajian={kajian} now={now} onPlay={play} />}
      {tab === 'favorit' && <Favorites kajian={kajian} now={now} onPlay={play} />}
      {tab === 'riwayat' && <WatchHistory now={now} onPlay={play} kajian={kajian} />}

      <Dialog open={Boolean(playing)} onClose={() => setPlaying(null)} title={playing?.video.title ?? ''} description={playing ? `${playing.video.channel} · YouTube` : ''} className="dialog--video">
        {playing && (
          <>
            <YouTubePlayer videoId={playing.video.id} title={playing.video.title} start={playing.start} onProgress={onProgress} />
            <p className="kajian-player__links">
              <a href={youtubeWatchUrl(playing.video.id)} target="_blank" rel="noopener noreferrer">
                Buka di YouTube <ExternalLink aria-hidden="true" />
              </a>
              {CHANNEL_IDS.has(playing.video.channelId) ? (
                <span className="badge badge--brand">
                  <BadgeCheck aria-hidden="true" /> Kanal pilihan
                </span>
              ) : (
                <span className="subtle">Bukan kanal pilihan iMuslim — periksa sumbernya.</span>
              )}
            </p>
          </>
        )}
      </Dialog>

      <SourceNote>
        Video diputar dengan pemutar resmi YouTube (mode privasi youtube-nocookie.com) setelah Anda menekan putar. Daftar kanal pilihan diverifikasi lewat feed resmi YouTube pada{' '}
        {formatShortDate(KAJIAN_VERIFIED_AT)} dan mencakup lembaga serta penceramah dari beragam latar; ini bukan rekomendasi mazhab dan bukan jaminan kebenaran setiap materi. Jumlah
        tayangan tidak menunjukkan benar-salahnya isi kajian — rujuk guru atau ulama yang Anda percayai. Favorit, minat, dan riwayat hanya tersimpan di perangkat ini.
      </SourceNote>
    </div>
  );
}

function Explore({ params, setParam, kajian, now, onPlay }) {
  const searchId = useId();
  const q = (params.get('q') ?? '').trim();
  const cat = categoryById(params.get('kategori'));
  const durasi = DURATIONS.some((d) => d.id === params.get('durasi')) ? params.get('durasi') : 'any';
  const urutan = ['relevance', 'date', 'viewCount'].includes(params.get('urutan')) ? params.get('urutan') : 'relevance';
  const onlyCurated = params.get('pilihan') === '1';
  const [draft, setDraft] = useState(q);
  const feed = useResource('kajian:feed', ({ signal, force }) => getKajianFeed({ signal, force }), { isEmpty: (d) => !d?.videos?.length });
  const searching = Boolean(q || cat);
  const query = q || cat?.query || '';

  const toggleInterest = (id) => kajianStore.set((k) => ({ ...k, interests: k.interests.includes(id) ? k.interests.filter((x) => x !== id) : [...k.interests, id] }));

  return (
    <>
      <form
        className="kajian-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setParam({ q: draft.trim() || null, kategori: null });
        }}
      >
        <label htmlFor={searchId} className="visually-hidden">
          Cari kajian
        </label>
        <div className="search">
          <Search aria-hidden="true" />
          <input id={searchId} className="input" type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Cari topik, mis. tata cara wudhu, tafsir Al-Kahfi" enterKeyHint="search" maxLength={80} />
        </div>
        <button type="submit" className="btn btn--primary">
          Cari
        </button>
      </form>

      <div className="chips kajian-cats" role="group" aria-label="Kategori kajian">
        {KAJIAN_CATEGORIES.map((c) => (
          <button key={c.id} type="button" className="chip" aria-pressed={cat?.id === c.id} onClick={() => (setDraft(''), setParam({ kategori: cat?.id === c.id ? null : c.id, q: null }))}>
            {c.label}
          </button>
        ))}
      </div>

      {searching ? (
        <Results query={query} cat={cat} q={q} durasi={durasi} urutan={urutan} onlyCurated={onlyCurated} setParam={setParam} feed={feed} kajian={kajian} now={now} onPlay={onPlay} />
      ) : (
        <Discover feed={feed} kajian={kajian} now={now} onPlay={onPlay} toggleInterest={toggleInterest} />
      )}
    </>
  );
}

function Results({ query, cat, q, durasi, urutan, onlyCurated, setParam, feed, kajian, now, onPlay }) {
  const res = useResource(`kajian:search:${query}|${durasi}|${urutan}`, ({ signal, force }) => searchKajian(query, { durasi, urutan, signal, force }), { isEmpty: (d) => !d?.videos?.length });
  const notConfigured = res.status === 'error' && res.error?.code === 'not-configured';
  const words = cat ? cat.keywords : q.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const fallback = useMemo(() => (feed.data?.videos ?? []).filter((v) => matches(v, words)), [feed.data, words]);
  const list = res.status === 'success' ? res.data.videos.filter((v) => !onlyCurated || v.curated) : notConfigured ? fallback : [];

  return (
    <section aria-labelledby="hasil-kajian">
      <div className="kajian-filters">
        <h2 id="hasil-kajian" className="section__title">
          {cat ? cat.label : `Hasil untuk “${q}”`}
        </h2>
        <label>
          <span className="visually-hidden">Durasi</span>
          <select className="select" value={durasi} onChange={(e) => setParam({ durasi: e.target.value === 'any' ? null : e.target.value })} disabled={notConfigured}>
            {DURATIONS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="visually-hidden">Urutkan</span>
          <select className="select" value={urutan} onChange={(e) => setParam({ urutan: e.target.value === 'relevance' ? null : e.target.value })} disabled={notConfigured}>
            <option value="relevance">Paling relevan</option>
            <option value="date">Terbaru</option>
            <option value="viewCount">Paling banyak ditonton</option>
          </select>
        </label>
        <label className="kajian-filters__check">
          <input type="checkbox" checked={onlyCurated || notConfigured} disabled={notConfigured} onChange={(e) => setParam({ pilihan: e.target.checked ? '1' : null })} /> Hanya kanal pilihan
        </label>
      </div>

      {notConfigured && (
        <div className="notice notice--neutral" role="status">
          <div className="notice__body">
            <strong>Pencarian YouTube belum diaktifkan di server iMuslim.</strong> Menampilkan video kanal pilihan yang cocok dengan kata kunci (dari feed resmi YouTube, tanpa filter durasi).{' '}
            <a href={youtubeSearchUrl(query)} target="_blank" rel="noopener noreferrer">
              Cari “{query}” langsung di YouTube <ExternalLink aria-hidden="true" width={14} height={14} />
            </a>
          </div>
        </div>
      )}
      {res.status === 'loading' && <VideoSkeleton />}
      {res.status === 'error' && !notConfigured && (
        <>
          <ErrorState error={res.error} onRetry={res.reload} title={res.error?.serverMessage || 'Pencarian kajian gagal'} />
          <p className="kajian-alt">
            <a href={youtubeSearchUrl(query)} target="_blank" rel="noopener noreferrer">
              Cari “{query}” langsung di YouTube <ExternalLink aria-hidden="true" width={14} height={14} />
            </a>
          </p>
        </>
      )}
      {res.status === 'success' && <DataNotice meta={res.meta} error={res.error} onRetry={res.reload} />}
      {(res.status === 'success' || res.status === 'empty' || notConfigured) &&
        (list.length ? (
          <VideoGrid videos={list} kajian={kajian} now={now} onPlay={onPlay} />
        ) : (
          <EmptyState
            icon="search"
            title="Belum ada kajian yang cocok"
            text={notConfigured && feed.status !== 'success' ? 'Video kanal pilihan belum bisa dimuat.' : 'Coba kata kunci lain atau kategori yang lebih umum.'}
            action={
              <a className="btn" href={youtubeSearchUrl(query)} target="_blank" rel="noopener noreferrer">
                Cari di YouTube <ExternalLink aria-hidden="true" />
              </a>
            }
          />
        ))}
    </section>
  );
}

function Discover({ feed, kajian, now, onPlay, toggleInterest }) {
  const hist = useCollection(history);
  const today = now == null ? null : localIso(new Date(now));
  const videos = useMemo(() => feed.data?.videos ?? [], [feed.data]);
  const watched = useMemo(() => new Set([...hist.map.values()].filter((h) => h.kind === 'kajian').map((h) => h.meta.id)), [hist.map]);

  const daily = useMemo(() => {
    if (!today || !videos.length) return null;
    const recent = videos.filter((v) => now - Date.parse(v.published) < 21 * 86400000);
    const pool = recent.length ? recent : videos;
    return pool[dayNumber(today) % pool.length];
  }, [videos, today, now]);

  const recommended = useMemo(() => {
    const fromHistory = [...hist.map.values()].filter((h) => h.kind === 'kajian').flatMap((h) => categoriesOf(h.meta));
    const wanted = new Set([...kajian.interests, ...fromHistory]);
    if (!wanted.size) return [];
    return videos.filter((v) => !watched.has(v.id) && v.id !== daily?.id && categoriesOf(v).some((c) => wanted.has(c))).slice(0, 6);
  }, [videos, kajian.interests, hist.map, watched, daily]);

  const popular = useMemo(
    () =>
      videos
        .filter((v) => now != null && now - Date.parse(v.published) < 30 * 86400000)
        .sort((a, b) => b.views - a.views)
        .slice(0, 6),
    [videos, now],
  );
  const latest = videos.slice(0, 12);
  const last = kajian.last;

  return (
    <>
      {last && (
        <section className="kajian-continue" aria-label="Lanjutkan kajian terakhir">
          <img src={youtubeThumb(last.id)} alt="" width="160" height="90" loading="lazy" decoding="async" />
          <div className="kajian-continue__text">
            <span className="eyebrow">Lanjutkan kajian terakhir</span>
            <p className="kajian-continue__title">{last.title}</p>
            <p className="subtle">
              {last.channel}
              {last.position > 30 ? ` · berhenti di ${durationText(Math.floor(last.position))}` : ''}
            </p>
          </div>
          <div className="cluster">
            <button type="button" className="btn btn--primary btn--sm" onClick={() => onPlay(last, last.position)}>
              <Play aria-hidden="true" /> {last.position > 30 ? 'Lanjutkan' : 'Putar lagi'}
            </button>
            <button type="button" className="icon-btn icon-btn--sm" aria-label="Hapus dari lanjutkan" onClick={() => kajianStore.set((k) => ({ ...k, last: null }))}>
              <X />
            </button>
          </div>
        </section>
      )}

      <details className="kajian-interests">
        <summary>
          Topik minat untuk rekomendasi{' '}
          <span className="subtle">({kajian.interests.length ? `${kajian.interests.length} dipilih` : 'belum dipilih'})</span>
        </summary>
        <div className="chips" role="group" aria-label="Topik minat">
          {KAJIAN_CATEGORIES.map((c) => (
            <button key={c.id} type="button" className="chip chip--soft" aria-pressed={kajian.interests.includes(c.id)} onClick={() => toggleInterest(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
      </details>

      {feed.status === 'loading' && <FeedSkeleton />}
      {feed.status === 'error' && <ErrorState error={feed.error} onRetry={feed.reload} title="Kajian kanal pilihan belum bisa dimuat" />}
      {feed.status === 'success' && (
        <>
          <DataNotice meta={feed.meta} error={feed.error} onRetry={feed.reload} />
          {daily && (
            <section className="section" aria-labelledby="pilihan-hari">
              <div className="section__head">
                <h2 id="pilihan-hari" className="section__title section__title--ornate">
                  Kajian pilihan hari ini
                </h2>
              </div>
              <VideoGrid videos={[daily]} kajian={kajian} now={now} onPlay={onPlay} featured />
            </section>
          )}
          {recommended.length > 0 && (
            <section className="section" aria-labelledby="rekom-title">
              <div className="section__head">
                <h2 id="rekom-title" className="section__title">
                  Rekomendasi untuk Anda
                </h2>
                <span className="subtle kajian-sub">Dari topik minat & riwayat tontonan</span>
              </div>
              <VideoGrid videos={recommended} kajian={kajian} now={now} onPlay={onPlay} />
            </section>
          )}
          <section className="section" aria-labelledby="terbaru-title">
            <div className="section__head">
              <h2 id="terbaru-title" className="section__title">
                Terbaru dari kanal pilihan
              </h2>
            </div>
            <VideoGrid videos={latest} kajian={kajian} now={now} onPlay={onPlay} />
          </section>
          {popular.length > 0 && (
            <section className="section" aria-labelledby="populer-title">
              <div className="section__head">
                <h2 id="populer-title" className="section__title">
                  <TrendingUp aria-hidden="true" className="kajian-title-icon" /> Populer 30 hari terakhir
                </h2>
                <span className="subtle kajian-sub">Berdasarkan jumlah tayangan YouTube — bukan ukuran kebenaran materi.</span>
              </div>
              <VideoGrid videos={popular} kajian={kajian} now={now} onPlay={onPlay} showViews />
            </section>
          )}
        </>
      )}

      <section className="section" aria-labelledby="kanal-title">
        <div className="section__head">
          <h2 id="kanal-title" className="section__title">
            Kanal pilihan
          </h2>
        </div>
        <ul className="kajian-channels">
          {CHANNELS.map((c) => (
            <li key={c.id}>
              <a href={`https://www.youtube.com/channel/${c.id}`} target="_blank" rel="noopener noreferrer">
                <strong>{c.name}</strong>
                <span className="subtle">{c.note}</span>
                <ExternalLink aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Favorites({ kajian, now, onPlay }) {
  if (!kajian.favorites.length) {
    return <EmptyState title="Belum ada kajian favorit" text="Tekan ikon hati pada kartu kajian untuk menyimpannya di sini." action={<Link to="/kajian" className="btn">Jelajahi kajian</Link>} />;
  }
  return <VideoGrid videos={[...kajian.favorites].sort((a, b) => b.savedAt - a.savedAt)} kajian={kajian} now={now} onPlay={onPlay} />;
}

function WatchHistory({ now, onPlay, kajian }) {
  const hist = useCollection(history);
  const toast = useToast();
  const list = [...hist.map.values()].filter((h) => h.kind === 'kajian').sort((a, b) => b.at - a.at);
  if (!hist.ready) return <VideoSkeleton />;
  if (!list.length) return <EmptyState title="Belum ada riwayat" text="Kajian yang Anda putar di iMuslim akan tercatat di sini (hanya di perangkat ini)." />;
  return (
    <>
      <div className="kajian-history-head">
        <p className="muted">{list.length} kajian pernah diputar.</p>
        <button
          type="button"
          className="btn btn--sm"
          onClick={async () => {
            for (const h of list) await history.update(`kajian:${h.meta.id}`, () => null);
            toast.show('Riwayat kajian dihapus', { type: 'info' });
          }}
        >
          Hapus riwayat
        </button>
      </div>
      <VideoGrid videos={list.map((h) => ({ ...h.meta, watchedAt: h.at }))} kajian={kajian} now={now} onPlay={onPlay} />
    </>
  );
}

function VideoGrid({ videos, kajian, now, onPlay, featured = false, showViews = false }) {
  return (
    <ul className={`videos-grid ${featured ? 'videos-grid--featured' : ''}`}>
      {videos.map((v) => (
        <li key={v.id}>
          <VideoCard video={v} favorite={kajian.favorites.some((f) => f.id === v.id)} now={now} onPlay={onPlay} showViews={showViews} />
        </li>
      ))}
    </ul>
  );
}

function VideoCard({ video, favorite, now, onPlay, showViews }) {
  const toast = useToast();
  const curated = CHANNEL_IDS.has(video.channelId);
  const toggleFav = () => {
    kajianStore.set((k) => ({
      ...k,
      favorites: favorite ? k.favorites.filter((f) => f.id !== video.id) : [{ id: video.id, title: video.title, channel: video.channel, channelId: video.channelId, published: video.published, savedAt: Date.now() }, ...k.favorites],
    }));
    toast.show(favorite ? 'Dihapus dari favorit' : 'Disimpan ke favorit', { type: 'info', duration: 1600 });
  };
  return (
    <article className="vcard">
      <button type="button" className="vcard__thumb" onClick={() => onPlay(video)} aria-label={`Putar: ${video.title}`}>
        <img src={youtubeThumb(video.id)} alt="" width="320" height="180" loading="lazy" decoding="async" />
        <span className="vcard__play" aria-hidden="true">
          <Play />
        </span>
        {Number.isFinite(video.duration) && <span className="vcard__dur tabular">{durationText(video.duration)}</span>}
      </button>
      <div className="vcard__body">
        <h3 className="vcard__title">{video.title}</h3>
        <p className="vcard__channel">
          {curated && <BadgeCheck aria-label="Kanal pilihan iMuslim" className="vcard__check" />}
          {video.channel}
        </p>
        <p className="vcard__meta subtle">
          {publishedText(video.published, now)}
          {showViews && video.views ? ` · ${number(video.views)} tayangan` : ''}
          {video.watchedAt && now != null ? (
            <>
              {' · '}
              <Clock aria-hidden="true" width={12} height={12} /> ditonton {relativeTimeFrom(video.watchedAt, now)}
            </>
          ) : null}
        </p>
      </div>
      <div className="vcard__actions">
        <button type="button" className={`icon-btn icon-btn--sm ${favorite ? 'is-active' : ''}`} aria-pressed={favorite} aria-label={favorite ? 'Hapus dari favorit' : 'Simpan ke favorit'} onClick={toggleFav}>
          <Heart fill={favorite ? 'currentColor' : 'none'} />
        </button>
        <a className="icon-btn icon-btn--sm" href={youtubeWatchUrl(video.id)} target="_blank" rel="noopener noreferrer" aria-label={`Buka di YouTube: ${video.title}`}>
          <ExternalLink />
        </a>
      </div>
    </article>
  );
}

/** Kerangka setinggi isi akhir (kartu unggulan + kisi) agar bagian di bawahnya tidak bergeser. */
function FeedSkeleton() {
  return (
    <div className="kajian-feed-loading">
      <Skeleton height={28} width="40%" radius={8} style={{ margin: '24px 0 14px' }} />
      <Skeleton height={0} radius={20} style={{ aspectRatio: '32 / 9', height: 'auto', minHeight: 220 }} />
      <Skeleton height={28} width="45%" radius={8} style={{ margin: '28px 0 14px' }} />
      <VideoSkeleton count={6} />
    </div>
  );
}

function VideoSkeleton({ count = 3 }) {
  return (
    <div className="videos-grid" aria-busy="true" role="status">
      <span className="visually-hidden">Memuat kajian…</span>
      {Array.from({ length: count }, (_, i) => i).map((i) => (
        <div key={i} className="vcard">
          <Skeleton height={0} style={{ aspectRatio: '16 / 9', height: 'auto' }} radius={12} />
          <div className="vcard__body">
            <Skeleton height={16} />
            <Skeleton height={14} width="60%" />
          </div>
        </div>
      ))}
    </div>
  );
}
