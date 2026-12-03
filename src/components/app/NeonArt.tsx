import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { CalendarDays, Link, ShoppingBag, Image, MousePointer2, Users, BarChart3 } from 'lucide-react';
import { YouTubeMark } from '@/components/brand/SocialIcons';
import youtube from '@/assets/social/youtube.png.asset.json';
import twitter from '@/assets/social/twitter.png.asset.json';
import facebook from '@/assets/social/facebook.png.asset.json';
import instagram from '@/assets/social/instagram.png.asset.json';
import tiktok from '@/assets/social/tik-tok.png.asset.json';
import snapchat from '@/assets/social/snapchat.png.asset.json';
import whatsapp from '@/assets/social/whatsapp.png.asset.json';
import telegram from '@/assets/social/telegram.png.asset.json';
import welcomeWaves from '@/assets/brand/welcome-waves.jpg.asset.json';
import mockProfile from '@/assets/mockups/mock-profile.png.asset.json';

const TILES = [
  { src: youtube, label: 'YouTube' },
  { src: twitter, label: 'X' },
  { src: facebook, label: 'Facebook' },
  { src: instagram, label: 'Instagram' },
  { src: tiktok, label: 'TikTok' },
  { src: snapchat, label: 'Snapchat' },
  { src: whatsapp, label: 'WhatsApp' },
  { src: telegram, label: 'Telegram' },
];

const COLS = 4;
const ROWS = 2;
const FIRST_SEED = 20261127;

/** Deterministic PRNG so the server-rendered layout matches the first client paint. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Placement = { left: string; top: string; scale: number; tilt: number; bob: number; delay: number };
type Spot = { cx: number; cy: number; s: number };

/** How much two round marks of these sizes would overlap if centred at (dx, dy) apart. */
const PAD = 1.15; // marks are tilted, so their boxes sit a little wider than the circle
const clash = (a: Spot, b: Spot) =>
  Math.max(0, ((a.s + b.s) / 2) * PAD - Math.abs(a.cx - b.cx)) * Math.max(0, ((a.s + b.s) / 2) * PAD - Math.abs(a.cy - b.cy));

/**
 * First paint (also the server render): a jittered 3x2 lattice in percentages, so no
 * measurement is needed. Marks in the middle column are nudged out to the sides.
 */
function scatter(seed: number): Placement[] {
  const rnd = mulberry32(seed);
  const cells = Array.from({ length: COLS * ROWS }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const keep = cells[i]!;
    cells[i] = cells[j]!;
    cells[j] = keep;
  }
  return cells.map((cell) => {
    const col = cell % COLS;
    const row = Math.floor(cell / COLS);
    let x = (col + 0.5) * (100 / COLS) + (rnd() - 0.5) * 22;
    if (x > 30 && x < 70) x = x < 50 ? 26 - rnd() * 10 : 74 + rnd() * 10;
    const y = (row + 0.5) * (100 / ROWS) + (rnd() - 0.5) * 26;
    return {
      left: `${clamp(x, 10, 90)}%`,
      top: `${clamp(y, 14, 86)}%`,
      scale: 0.78 + rnd() * 0.44,
      tilt: (rnd() - 0.5) * 24,
      bob: 4.2 + rnd() * 3.4,
      delay: rnd() * 4,
    };
  });
}

/**
 * Once the artwork is measured, scatter the marks in real pixels: random side of the
 * phone, random spot in that band, random size and tilt, rejecting spots that would
 * overlap a mark already placed. The phone's face is left out of the bands entirely.
 */
function scatterPx(w: number, h: number, seed: number): { places: Placement[]; size: number } {
  const rnd = mulberry32(seed);
  const size = clamp(h * 0.21, 22, 40);
  const placed: Spot[] = [];
  const places: Placement[] = [];

  for (let i = 0; i < TILES.length; i++) {
    const scale = 0.8 + rnd() * 0.4;
    const s = size * scale;
    const spot = { cx: 0, cy: 0, s };
    let best: Spot | null = null;
    let bestScore = Infinity;

    for (let attempt = 0; attempt < 90; attempt++) {
      const left = rnd() < 0.5;
      const lo = left ? 0 : w * 0.71;
      const hi = left ? w * 0.29 : w;
      const cx = lo + (hi - lo - s > 0 ? rnd() * (hi - lo - s) : 0) + s / 2;
      const cy = (h - s > 0 ? rnd() * (h - s) : 0) + s / 2;
      const cand = { cx, cy, s };
      const score = placed.reduce((sum, p) => sum + clash(p, cand), 0);
      if (score < bestScore) { bestScore = score; best = cand; }
      if (score === 0) break;
    }

    const win = best ?? spot;
    placed.push(win);
    places.push({
      left: `${Math.round(win.cx)}px`,
      top: `${Math.round(win.cy)}px`,
      scale,
      tilt: (rnd() - 0.5) * 24,
      bob: 4.2 + rnd() * 3.4,
      delay: rnd() * 4,
    });
  }

  return { places, size };
}

function SocialFloat() {
  const box = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [seed, setSeed] = useState(FIRST_SEED);

  // Fresh arrangement each visit; the first paint uses the fixed seed so SSR matches.
  useEffect(() => { setSeed(Math.floor(Math.random() * 1e9) >>> 0); }, []);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(() => (size ? scatterPx(size.w, size.h, seed) : null), [size, seed]);

  const style = {
    '--tile-size': layout ? `${Math.round(layout.size)}px` : undefined,
  } as CSSProperties;

  return (
    <div className="social-float" aria-hidden="true" ref={box} style={style}>
      {(layout ? layout.places : scatter(seed)).map((p, i) => {
        const tile = TILES[i]!;
        const mark = {
          '--x': p.left,
          '--y': p.top,
          '--scale': p.scale,
          '--tilt': `${p.tilt}deg`,
          '--bob': `${p.bob}s`,
          '--delay': `${p.delay}s`,
        } as CSSProperties;
        return (
          <span className="social-tile" key={tile.label} style={mark}>
            <img src={tile.src.url} alt="" width={64} height={64} draggable={false} />
          </span>
        );
      })}
    </div>
  );
}

export function WalkthroughArt({ kind }: { kind: 'links' | 'analytics' | 'style' }) {
  return <div className={`walk-art walk-art-${kind}`}><MiniPhone/>{kind==='links' ? <SocialFloat/> : kind==='analytics' ? <NeonTrend/> : <div className="style-palette"><div className="palette-top"><Image size={36}/><strong>Aa</strong></div><div className="palette-swatches"><i/><i/><i/><i/></div><MousePointer2 className="palette-pointer" size={34}/></div>}</div>;
}

export function BrandWaves() {
  return <img className="brand-waves" src={welcomeWaves.url} alt="" aria-hidden="true" draggable={false} />;
}

/** Neon line + area used by the analytics walkthrough art. */
export function NeonTrend() {
  return (
    <svg className="neon-trend" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--neon-bright)" stopOpacity="0.45"/>
          <stop offset="1" stopColor="var(--neon-bright)" stopOpacity="0"/>
        </linearGradient>
      </defs>
      <path d="M0 78 L40 62 L80 70 L120 38 L160 52 L200 22 L240 34 L300 10 L300 100 L0 100 Z" fill="url(#trend-fill)"/>
      <path d="M0 78 L40 62 L80 70 L120 38 L160 52 L200 22 L240 34 L300 10" fill="none" stroke="var(--neon-bright)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

export function MiniPhone() {
  return (
    <div className="mini-phone">
      <span className="phone-notch"/>
      <div className="mini-avatar"><img src={mockProfile.url} alt="" className="mini-avatar-img"/></div>
      <p>@yourname</p>
      <div className="mini-link"><span/><span style={{ width: 34 }}/></div>
      <div className="mini-link"><span/><span style={{ width: 44 }}/></div>
      <div className="mini-link"><span/><span style={{ width: 28 }}/></div>
    </div>
  );
}

export function IntroStats() {
  return (
    <div className="intro-stats">
      <div className="intro-stat-row">
        <span><CalendarDays size={18}/>7 days</span>
        <span><Users size={18}/>1,204</span>
        <span><BarChart3 size={18}/>+38%</span>
      </div>
      <NeonTrend/>
      <div className="intro-links">
        <div className="intro-link"><span className="intro-link-icon"><Link size={14}/></span>Shop my collection</div>
        <div className="intro-link"><span className="intro-link-icon"><ShoppingBag size={14}/></span>Book a session</div>
        <div className="intro-link"><span className="intro-link-icon"><YouTubeMark className="h-3.5 w-3.5"/></span>Watch my latest</div>
      </div>
    </div>
  );
}
