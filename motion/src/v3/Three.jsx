// Angka "3" dari huruf Fraunces 600 asli (src/data/v3-glyphs.json): bisa tergambar garis
// (stroke-draw) dengan "pena cahaya" di ujungnya, tampil sebagai bintang delapan (morph 0), lalu
// terisi emas dengan kedalaman & kilau.
import { getLength, getPointAtLength } from '@remotion/paths';
import { useMemo } from 'react';
import { useMorph } from '../components/Ornaments.jsx';
import glyphs from '../data/v3-glyphs.json';
import { khatam } from '../lib/geometry.js';
import { C } from '../lib/theme.js';

const G = glyphs.three;
const PAD = 60;
const VB = `${-PAD} ${-PAD} ${G.w + PAD * 2} ${G.h + PAD * 2}`;
export const THREE_ASPECT = (G.w + PAD * 2) / (G.h + PAD * 2);

/**
 * height: tinggi elemen (px). morph 0 = bintang delapan, 1 = angka 3. draw: gambar garis 0..1.
 * retract: garis ditarik dari pangkalnya 0..1 (ekor mengejar kepala). fill: isi emas 0..1.
 * depth: lapisan ekstrusi. glint: posisi kilau (−0.2..1.3, −1 mati).
 * tip: "pena cahaya" di ujung goresan yang sedang tergambar (0..1, 0 mati).
 */
export function Three({ height, morph = 1, draw = 1, retract = 0, fill = 1, depth = 0, glint = -1, glow = 0, strokeWidth = 7, starRot = 0, tip = 0, id = 'three', lineColor = C.goldLight }) {
  const star = useMemo(() => khatam(G.w / 2, G.h / 2, G.h * 0.46, starRot), [starRot]);
  const toStar = useMorph(star, G.d);
  const d = morph >= 1 ? G.d : morph <= 0 ? star : toStar(morph);
  const len = useMemo(() => getLength(d), [d]);
  const head = tip > 0 && draw > 0 && draw < 1 ? getPointAtLength(d, len * draw) : null;
  const width = height * THREE_ASPECT;
  const layers = Array.from({ length: depth }, (_, i) => depth - i);
  return (
    <svg width={width} height={height} viewBox={VB} style={{ overflow: 'visible', filter: glow ? `drop-shadow(0 0 ${glow}px ${C.goldLight})` : undefined }}>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset="0.28" stopColor={C.goldPale} />
          <stop offset="0.62" stopColor={C.goldLight} />
          <stop offset="1" stopColor={C.gold} />
        </linearGradient>
        <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a6116" />
          <stop offset="1" stopColor="#4d3609" />
        </linearGradient>
        <linearGradient id={`${id}-glint`} gradientUnits="userSpaceOnUse" x1={glint * (G.w + 400) - 300} y1="0" x2={glint * (G.w + 400) - 120} y2={G.h}>
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-tip`}>
          <stop offset="0" stopColor="#fffef6" />
          <stop offset="0.22" stopColor={C.goldPale} stopOpacity="0.8" />
          <stop offset="1" stopColor={C.goldLight} stopOpacity="0" />
        </radialGradient>
      </defs>
      {fill > 0 &&
        layers.map((l) => (
          <path key={l} d={d} transform={`translate(${l * 1.3} ${l * 2})`} fill={`url(#${id}-side)`} opacity={fill} />
        ))}
      {fill > 0 && <path d={d} fill={`url(#${id}-gold)`} opacity={fill} />}
      <path
        d={d}
        fill="none"
        stroke={lineColor}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - draw - retract}
        opacity={(1 - fill * 0.6) * (retract >= 1 ? 0 : 1)}
      />
      {glint > -0.5 && glint < 1.4 && fill > 0.5 && <path d={d} fill={`url(#${id}-glint)`} style={{ mixBlendMode: 'screen' }} />}
      {head && (
        <g opacity={tip}>
          <circle cx={head.x} cy={head.y} r={46} fill={`url(#${id}-tip)`} />
          <circle cx={head.x} cy={head.y} r={6.5} fill="#fffef6" />
        </g>
      )}
    </svg>
  );
}
