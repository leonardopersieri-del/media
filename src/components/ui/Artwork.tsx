/**
 * Illustrazione generativa del paesaggio della Tuscia (colline, tufo, laghi, torri).
 * Viene usata quando un contenuto non ha ancora fotografie con licenza verificata:
 * è dichiaratamente un'illustrazione, non una fotografia del luogo.
 */
import { memo } from 'react';

const PALETTES = [
  { sky: ['#0a1430', '#1e3669', '#d77657'], hills: ['#152852', '#0e1c3c', '#060c1f'], sun: '#ddb95a', water: '#1fa8ff' },
  { sky: ['#152852', '#2d4a87', '#e5a187'], hills: ['#1e3669', '#152852', '#0a1430'], sun: '#ead595', water: '#55c4ff' },
  { sky: ['#06223f', '#0058a5', '#93dbff'], hills: ['#064b88', '#0b3f70', '#0a1430'], sun: '#f5ebcc', water: '#c9edff' },
  { sky: ['#2a1a12', '#8b3927', '#ddb95a'], hills: ['#723226', '#5f2d24', '#2a1a12'], sun: '#f5ebcc', water: '#ddb95a' },
  { sky: ['#0e1c3c', '#4d6aa8', '#ead595'], hills: ['#2d4a87', '#1e3669', '#0e1c3c'], sun: '#fbf7ec', water: '#93dbff' },
];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

type Variant = 'lake' | 'town' | 'hills' | 'ruins' | 'forest';
const variantFor = (kind?: string): Variant => {
  if (!kind) return 'hills';
  if (/lag|lake/.test(kind)) return 'lake';
  if (/borgh|castell|palazz|chies|monument|town|musei/.test(kind)) return 'town';
  if (/archeo|ruin/.test(kind)) return 'ruins';
  if (/parch|trek|giardin|natura/.test(kind)) return 'forest';
  return 'hills';
};

function ArtworkBase({ seed, kind, className = '', label }: { seed: string; kind?: string; className?: string; label?: string }) {
  const h = hash(seed);
  const p = PALETTES[h % PALETTES.length];
  const v = variantFor(kind);
  const id = `g${h}`;
  const sx = 60 + (h % 260);
  const sy = 40 + ((h >> 4) % 40);
  const r = (n: number) => ((h >> n) % 30) - 15;
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label={label ?? 'Illustrazione del paesaggio'}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={p.sky[0]} />
          <stop offset=".62" stopColor={p.sky[1]} />
          <stop offset="1" stopColor={p.sky[2]} />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={p.sun} stopOpacity=".9" />
          <stop offset="1" stopColor={p.sun} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="240" fill={`url(#${id}s)`} />
      <circle cx={sx} cy={sy + 60} r="70" fill={`url(#${id}g)`} />
      <circle cx={sx} cy={sy + 60} r="16" fill={p.sun} opacity=".95" />
      <path d={`M0 ${150 + r(2)} C 80 ${120 + r(3)}, 140 ${140 + r(5)}, 210 ${125 + r(7)} S 340 ${110 + r(9)}, 400 ${135 + r(11)} V240 H0Z`} fill={p.hills[0]} opacity=".85" />
      {v === 'lake' && (
        <>
          <ellipse cx="200" cy="190" rx="260" ry="34" fill={p.water} opacity=".55" />
          <ellipse cx={140 + r(4)} cy="186" rx="26" ry="6" fill={p.hills[1]} />
          <path d="M0 200 H400" stroke="white" strokeOpacity=".15" />
        </>
      )}
      {v === 'town' && (
        <g fill={p.hills[2]}>
          <path d={`M110 175 V150 h14 v-8 h8 v8 h10 V128 h10 v-14 l6 -8 l6 8 v14 h10 v22 h12 v-12 h18 v12 h16 v-18 l10 -10 l10 10 v18 h14 v27Z`} />
          <rect x="166" y="112" width="3" height="6" fill={p.sun} opacity=".8" />
          <rect x="230" y="150" width="3" height="5" fill={p.sun} opacity=".8" />
        </g>
      )}
      {v === 'ruins' && (
        <g fill={p.hills[2]}>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={130 + i * 30} y={140 + (i % 2) * 10} width="10" height={50 - (i % 2) * 10} rx="2" />
          ))}
          <rect x="125" y="134" width="90" height="8" rx="2" />
        </g>
      )}
      {v === 'forest' && (
        <g fill={p.hills[2]}>
          {Array.from({ length: 14 }).map((_, i) => {
            const x = 10 + i * 29 + r(i % 9);
            const hgt = 30 + ((h >> (i % 20)) % 25);
            return <path key={i} d={`M${x} 190 l12 -${hgt} l12 ${hgt}Z`} />;
          })}
        </g>
      )}
      <path d={`M0 ${190 + r(6)} C 90 ${168 + r(8)}, 170 ${195 + r(10)}, 260 ${178 + r(12)} S 360 ${172 + r(14)}, 400 ${185}`} fill={p.hills[1]} />
      <path d={`M0 ${215} C 120 ${200 + r(13)}, 240 ${222}, 400 ${205 + r(15)} V240 H0Z`} fill={p.hills[2]} />
    </svg>
  );
}

export const Artwork = memo(ArtworkBase);
