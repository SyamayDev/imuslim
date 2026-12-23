// Mesin panduan sorotan: menggelapkan layar, melubangi bagian yang dibahas, dan melingkarinya dengan
// cincin beranimasi (riak + garis putus-putus yang berputar) agar mata langsung tertuju ke sana.
// Kartu penjelasan menempel di atas/bawah elemen. Keyboard: ←/→ berpindah langkah, Esc menutup;
// fokus tetap di dalam kartu dan halaman di belakangnya dijadikan `inert` selama tur berjalan.
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Mark } from '../../components/brand/Logo.jsx';
import { TOURS } from './tours.js';
import './tour.css';

const PAD = 8; // jarak lubang sorotan dari tepi elemen
const EDGE = 12; // jarak minimum kartu dari tepi layar
const GAP = 16; // jarak kartu dari lubang
const FIND_MS = 2500; // lama menunggu elemen pertama muncul (halaman/data dimuat malas)
const NEXT_MS = 400; // langkah berikutnya: halaman sudah tampil, elemen yang tidak ada segera dilewati

/** Elemen pertama yang cocok dan benar-benar terlihat (bukan display:none / ukuran nol). */
function findVisible(selector) {
  for (const el of document.querySelectorAll(selector)) {
    const r = el.getBoundingClientRect();
    if (r.width >= 2 && r.height >= 2 && getComputedStyle(el).visibility !== 'hidden') return el;
  }
  return null;
}

function inFixedLayer(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const pos = getComputedStyle(n).position;
    if (pos === 'fixed' || pos === 'sticky') return true;
  }
  return false;
}

/** Gulir seperlunya agar elemen terlihat (elemen tinggi: bagian atasnya, di bawah bilah atas). */
function bringIntoView(el) {
  // Di lapisan tetap (mis. tombol di bagian bawah panel samping yang bisa digulir): gulir wadahnya saja.
  if (inFixedLayer(el)) {
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return;
  }
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  if (r.top >= 76 && r.bottom <= vh - 96) return;
  const top = r.height > vh * 0.55 ? r.top + window.scrollY - 84 : r.top + window.scrollY - (vh - r.height) / 2;
  // Langsung (bukan smooth): lubang lalu bergeser sekali ke posisi baru. Gulir halus sambil lubang
  // ikut tiap frame + transisi CSS membuat sorotan tertinggal dan bergoyang (terlihat "glitch" di Android).
  window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
}

/** Lubang sorotan: kotak elemen + PAD, dipotong ke layar. Elemen kecil & hampir persegi → lingkaran. */
function holeFor(rect) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const left = Math.max(4, rect.left - PAD);
  const top = Math.max(4, rect.top - PAD);
  const right = Math.min(vw - 4, rect.left + rect.width + PAD);
  const bottom = Math.min(vh - 4, rect.top + rect.height + PAD);
  const w = Math.max(0, right - left);
  const h = Math.max(0, bottom - top);
  const ratio = Math.max(w, h) / Math.max(1, Math.min(w, h));
  if (Math.max(w, h) <= 132 && ratio <= 1.9) {
    const d = Math.max(w, h) + 6;
    const cx = left + w / 2;
    const cy = top + h / 2;
    return { left: cx - d / 2, top: cy - d / 2, width: d, height: d, round: true };
  }
  return { left, top, width: w, height: h, round: false };
}

/**
 * Posisi kartu: di bawah lubang bila muat, lalu di atas; untuk elemen tinggi (mis. panel samping)
 * di sebelahnya; selain itu menempel di bawah layar.
 */
function placeCard(hole, card) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!hole) return { left: (vw - card.w) / 2, top: Math.max(EDGE, (vh - card.h) / 2), side: 'center', arrow: 0 };
  const sideTop = Math.min(vh - card.h - EDGE, Math.max(EDGE, hole.top + hole.height / 2 - card.h / 2));
  const right = hole.left + hole.width + GAP;
  if (hole.height > vh * 0.5 && vw - right >= card.w + EDGE) return { left: right, top: sideTop, side: 'right', arrow: 0 };
  if (hole.height > vh * 0.5 && hole.left - GAP >= card.w + EDGE) return { left: hole.left - GAP - card.w, top: sideTop, side: 'left', arrow: 0 };
  const cx = hole.left + hole.width / 2;
  const left = Math.min(vw - card.w - EDGE, Math.max(EDGE, cx - card.w / 2));
  const arrow = Math.min(card.w - 24, Math.max(24, cx - left));
  const bottom = hole.top + hole.height;
  if (vh - bottom - GAP >= card.h + EDGE) return { left, top: bottom + GAP, side: 'below', arrow };
  if (hole.top - GAP >= card.h + EDGE) return { left, top: hole.top - GAP - card.h, side: 'above', arrow };
  return { left, top: vh - card.h - EDGE, side: 'overlay', arrow };
}

export default function Tour({ id, onClose }) {
  const tour = TOURS[id];
  const steps = tour.steps;
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [target, setTarget] = useState({ index: -1, el: null });
  const [rect, setRect] = useState(null);
  const [pos, setPos] = useState(null);
  // Transisi posisi hanya sesaat setelah pindah langkah; selebihnya lubang & kartu menempel langsung.
  const [moving, setMoving] = useState(false);
  const cardRef = useRef(null);
  const moveTimer = useRef(0);
  const titleId = useId();
  const textId = useId();
  const step = steps[index];
  // Langkah tengah (tanpa target) langsung siap; langkah bertarget siap setelah elemennya ditemukan.
  const ready = !step.target || target.index === index;
  const el = step.target && ready ? target.el : null;
  const hole = el && rect?.el === el ? holeFor(rect) : null;

  const moveTo = (next) => {
    clearTimeout(moveTimer.current);
    setMoving(true);
    moveTimer.current = setTimeout(() => setMoving(false), 420);
    setIndex(next);
  };
  useEffect(() => () => clearTimeout(moveTimer.current), []);

  // Halaman di belakang tidak bisa difokus/diklik selama tur; fokus dikembalikan saat selesai.
  useEffect(() => {
    const app = document.querySelector('.app');
    const prevFocus = document.activeElement;
    if (app) app.inert = true;
    return () => {
      if (app) app.inert = false;
      if (prevFocus instanceof HTMLElement && prevFocus.isConnected) prevFocus.focus({ preventScroll: true });
    };
  }, []);

  // Cari elemen langkah ini (menunggu sebentar bila halaman masih dimuat); tidak ada → lewati.
  useEffect(() => {
    if (!step.target) return undefined;
    const started = Date.now();
    const wait = target.index === -1 ? FIND_MS : NEXT_MS;
    let timer;
    const look = () => {
      const el = findVisible(step.target);
      if (el) {
        bringIntoView(el);
        setTarget({ index, el });
      } else if (Date.now() - started < wait) {
        timer = setTimeout(look, 120);
      } else {
        const next = index + dir;
        if (next >= steps.length) onClose(true);
        else if (next < 0) {
          setDir(1);
          moveTo(index + 1);
        } else moveTo(next);
      }
    };
    look();
    return () => clearTimeout(timer);
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ikuti posisi elemen (gulir, ubah ukuran, konten yang bergeser) setiap frame selama terlihat.
  useEffect(() => {
    if (!el) return undefined;
    let raf;
    let prev = '';
    const tick = () => {
      if (el.isConnected) {
        const r = el.getBoundingClientRect();
        const key = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)},${window.innerWidth},${window.innerHeight}`;
        if (key !== prev) {
          prev = key;
          setRect({ el, left: r.left, top: r.top, width: r.width, height: r.height });
        }
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [el]);

  // Ukur kartu lalu tempatkan sebelum digambar (tanpa kedip).
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card || !ready) return;
    const next = placeCard(hole, { w: card.offsetWidth, h: card.offsetHeight });
    setPos((p) => (p && p.left === next.left && p.top === next.top && p.side === next.side && p.arrow === next.arrow ? p : next));
  }, [ready, hole?.left, hole?.top, hole?.width, hole?.height, index]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fokus ke kartu setiap langkah baru → pembaca layar membacakan judul & isinya.
  useEffect(() => {
    if (ready) cardRef.current?.focus({ preventScroll: true });
  }, [ready, index]);

  const go = (delta) => {
    const next = index + delta;
    if (next >= steps.length) return onClose(true);
    if (next < 0) return;
    setDir(delta);
    moveTo(next);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose(false);
      } else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  // Tab berputar di dalam kartu.
  const trapTab = (e) => {
    if (e.key !== 'Tab') return;
    const items = [...cardRef.current.querySelectorAll('a[href], button:not([disabled])')];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === cardRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const last = index === steps.length - 1;
  // Posisi lewat `translate` (bukan left/top): pergeseran tidak dihitung sebagai layout shift & ringan.
  const box = hole ? { width: hole.width, height: hole.height } : null;
  const boxStyle = hole ? { ...box, translate: `${hole.left}px ${hole.top}px` } : null;

  return createPortal(
    <div className={`tour ${hole ? 'has-target' : 'is-center'} ${moving ? 'is-moving' : ''}`}>
      {/* Lapisan gelap: lubang (box-shadow raksasa) di atas elemen, atau gelap penuh untuk langkah tengah. */}
      <div className="tour__scrim" aria-hidden="true" onClick={(e) => e.stopPropagation()} />
      {box ? (
        <>
          <div className={`tour__hole ${hole.round ? 'is-round' : ''}`} style={boxStyle} aria-hidden="true" />
          <div key={index} className={`tour__ring ${hole.round ? 'is-round' : ''}`} style={boxStyle} aria-hidden="true">
            <span className="tour__ripple" />
            <span className="tour__ripple tour__ripple--late" />
            <svg className="tour__orbit" width={box.width} height={box.height} viewBox={`0 0 ${box.width} ${box.height}`}>
              {['tour__dash', 'tour__comet'].map((cls) =>
                hole.round ? (
                  <circle key={cls} cx={box.width / 2} cy={box.height / 2} r={Math.max(1, box.width / 2 - 2)} pathLength="100" className={cls} />
                ) : (
                  <rect key={cls} x="2" y="2" width={Math.max(1, box.width - 4)} height={Math.max(1, box.height - 4)} rx="14" pathLength="100" className={cls} />
                ),
              )}
            </svg>
          </div>
        </>
      ) : (
        <div className="tour__dim" aria-hidden="true" />
      )}

      <div
        ref={cardRef}
        className={`tour__card is-${pos?.side ?? 'center'} ${ready && pos ? 'is-placed' : ''}`}
        style={pos ? { translate: `${Math.round(pos.left)}px ${Math.round(pos.top)}px`, '--arrow': `${pos.arrow}px` } : undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={textId}
        tabIndex={-1}
        onKeyDown={trapTab}
      >
        <div className="tour__head">
          <span className="tour__count">
            {tour.label} · {index + 1}/{steps.length}
          </span>
          <button type="button" className="icon-btn icon-btn--sm" onClick={() => onClose(false)} aria-label="Tutup panduan">
            <X />
          </button>
        </div>
        {step.brand && (
          <span className="tour__mark" aria-hidden="true">
            <Mark animated />
          </span>
        )}
        <h2 id={titleId} className="tour__title">
          {step.title}
        </h2>
        <p id={textId} className="tour__text">
          {step.text}
        </p>
        {step.actions && (
          <div className="tour__actions">
            {step.actions.map((a) => (
              <Link key={a.to} to={a.to} className="btn btn--sm" onClick={() => onClose(true)}>
                {a.label}
              </Link>
            ))}
          </div>
        )}
        <div className="tour__progress" aria-hidden="true">
          <i style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
        </div>
        <div className="tour__foot">
          {index > 0 ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => go(-1)}>
              <ArrowLeft aria-hidden="true" /> Kembali
            </button>
          ) : (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => onClose(false)}>
              Lewati
            </button>
          )}
          <button type="button" className="btn btn--primary btn--sm" onClick={() => go(1)}>
            {last ? 'Selesai' : 'Lanjut'} {!last && <ArrowRight aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
