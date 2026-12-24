import React, { useEffect, useMemo, useState } from 'react';
import { playClick } from '../utils/sounds';

/**
 * NewYear — a short, time-limited New Year touch for the Home screen (28 Dec to 5 Jan).
 *
 *   <NewYearBanner />    slim banner with the countdown ("3 days"), Happy New Year after midnight.
 *                        Tap it for a little confetti pop.
 *   <NewYearSparkles />  a few gold sparkles and confetti pieces drifting down (CSS only, very light).
 *
 * Both render NOTHING outside the dates, so there is nothing to remove later.
 * Neutral on purpose (no Christmas), like the rest of the winter theme.
 *
 * To test before 28 Dec open the site with:
 *   ?newyear=1             (forces it on, pretends it is 29 Dec if today is outside the dates)
 *   ?newyear=2026-12-31    (pretends it is that day: try 2026-12-29, 2026-12-31, 2027-01-01, 2027-01-03)
 *
 * Inline styles only (the phone CSS reset zeroes Tailwind margin/padding).
 */

const FONT = "'Fredoka', 'Arial Black', sans-serif";
const DAY = 86400000;

/** "today" as the device sees it, or the test date from ?newyear= */
function todayInfo(): { date: Date; forced: boolean } {
  let q = '';
  try { q = new URLSearchParams(window.location.search).get('newyear') || ''; } catch { /* ignore */ }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q)) {
    const [y, m, d] = q.split('-').map(Number);
    return { date: new Date(y, m - 1, d, 12, 0, 0), forced: true };
  }
  const now = new Date();
  if (q === '1' && !inWindow(now)) return { date: new Date(now.getFullYear(), 11, 29, 12, 0, 0), forced: true };
  return { date: now, forced: q === '1' };
}

function inWindow(d: Date): boolean {
  const m = d.getMonth(), day = d.getDate();
  return (m === 11 && day >= 28) || (m === 0 && day <= 5);
}

interface Info { show: boolean; year: number; daysLeft: number; phase: 'countdown' | 'eve' | 'day' | 'after' }

function info(): Info {
  const { date } = todayInfo();
  if (!inWindow(date)) return { show: false, year: 0, daysLeft: 0, phase: 'after' };
  const isDec = date.getMonth() === 11;
  const year = isDec ? date.getFullYear() + 1 : date.getFullYear();
  if (!isDec) return { show: true, year, daysLeft: 0, phase: date.getDate() === 1 ? 'day' : 'after' };
  const newYear = new Date(year, 0, 1, 0, 0, 0).getTime();
  const startOfToday = new Date(date.getFullYear(), 11, date.getDate(), 0, 0, 0).getTime();
  const daysLeft = Math.round((newYear - startOfToday) / DAY); // 31 Dec = 1
  return { show: true, year, daysLeft, phase: daysLeft <= 1 ? 'eve' : 'countdown' };
}

const CSS = `
@keyframes ny-fall { 0%{transform:translate3d(0,-8vh,0) rotate(0deg);opacity:0} 8%{opacity:.95} 92%{opacity:.9} 100%{transform:translate3d(var(--dx,0px),108vh,0) rotate(var(--rot,360deg));opacity:0} }
@keyframes ny-pop  { 0%{transform:translate(0,0) scale(.3) rotate(0deg);opacity:1} 100%{transform:translate(var(--bx),var(--by)) scale(1) rotate(var(--br));opacity:0} }
@keyframes ny-glow { 0%,100%{opacity:.55;transform:scale(.9)} 50%{opacity:1;transform:scale(1.15)} }
@media (prefers-reduced-motion: reduce){ .ny-fall,.ny-pop,.ny-glow{animation:none!important} .ny-fall{display:none!important} }
`;

/* ---------------- falling sparkles / confetti ---------------- */
const BITS = ['✨', '🎊', '⭐', '✨', '🎉', '✨', '⭐', '🎊'];
const COLORS = ['#FDE047', '#F472B6', '#60A5FA', '#34D399', '#FB923C', '#A78BFA'];

export const NewYearSparkles: React.FC = () => {
  const inf = useMemo(info, []);
  const pieces = useMemo(() => {
    let s = 17;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    return Array.from({ length: 16 }, (_, i) => ({
      left: 3 + r() * 94,
      size: 14 + r() * 14,
      dur: 9 + r() * 7,
      delay: -r() * 14,
      dx: (r() - 0.5) * 90,
      rot: (r() > 0.5 ? 1 : -1) * (180 + r() * 360),
      bit: BITS[i % BITS.length],
      conf: i % 3 === 1,
      color: COLORS[i % COLORS.length],
    }));
  }, []);
  if (!inf.show) return null;
  return (
    <div aria-hidden style={{ position: 'fixed', inset: 0, zIndex: 4, pointerEvents: 'none', overflow: 'hidden' }}>
      <style>{CSS}</style>
      {pieces.map((p, i) =>
        p.conf ? (
          <span
            key={i}
            className="ny-fall"
            style={{
              position: 'absolute', top: 0, left: `${p.left}%`, width: p.size * 0.55, height: p.size * 0.3, borderRadius: 2,
              background: p.color, opacity: 0,
              ['--dx' as any]: `${p.dx}px`, ['--rot' as any]: `${p.rot}deg`,
              animation: `ny-fall ${p.dur}s linear ${p.delay}s infinite`,
            }}
          />
        ) : (
          <span
            key={i}
            className="ny-fall"
            style={{
              position: 'absolute', top: 0, left: `${p.left}%`, fontSize: p.size, lineHeight: 1, opacity: 0,
              ['--dx' as any]: `${p.dx}px`, ['--rot' as any]: `${p.rot}deg`,
              animation: `ny-fall ${p.dur}s linear ${p.delay}s infinite`,
            }}
          >
            {p.bit}
          </span>
        )
      )}
    </div>
  );
};

/* ---------------- slim banner ---------------- */
const BURST = ['🎉', '🎊', '✨', '⭐', '🎆', '✨', '🎉', '⭐', '🎊', '✨'];

export const NewYearBanner: React.FC = () => {
  const inf = useMemo(info, []);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    if (!burst) return;
    const t = setTimeout(() => setBurst(0), 1300);
    return () => clearTimeout(t);
  }, [burst]);
  if (!inf.show) return null;

  let icon = '🎆', title = '', sub = '', pill = '';
  if (inf.phase === 'countdown') {
    title = 'New Year countdown!';
    sub = `Spark can't wait for ${inf.year}!`;
    pill = `${inf.daysLeft} days`;
  } else if (inf.phase === 'eve') {
    icon = '🎉';
    title = "It's New Year's Eve!";
    sub = `${inf.year} starts tonight!`;
    pill = 'Tonight!';
  } else if (inf.phase === 'day') {
    icon = '🎉';
    title = `Happy New Year ${inf.year}!`;
    sub = 'New year, new games to play!';
    pill = '🎆';
  } else {
    icon = '✨';
    title = 'Happy New Year!';
    sub = "Let's learn something new today";
    pill = String(inf.year);
  }

  return (
    <div style={{ margin: '16px 0 0', position: 'relative' }}>
      <style>{CSS}</style>
      <button
        onClick={() => { playClick(); setBurst((b) => b + 1); }}
        aria-label={`${title} ${sub}`}
        style={{
          display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', cursor: 'pointer',
          padding: '8px 10px', boxSizing: 'border-box', border: '4px solid #fff', borderRadius: 22, fontFamily: FONT, color: '#fff',
          background: 'linear-gradient(135deg,#1E1B4B,#4C1D95 55%,#BE185D)',
          boxShadow: '0 6px 0 #2E1065, 0 10px 20px rgba(46,16,101,.35)',
          position: 'relative', overflow: 'hidden',
        }}
      >
        {/* twinkles */}
        <span className="ny-glow" style={{ position: 'absolute', left: 58, top: 5, fontSize: 11, animation: 'ny-glow 1.8s ease-in-out infinite' }}>✨</span>
        <span className="ny-glow" style={{ position: 'absolute', right: 96, bottom: 4, fontSize: 10, animation: 'ny-glow 2.3s ease-in-out .6s infinite' }}>✨</span>

        <span style={{ flex: '0 0 auto', width: 40, height: 40, borderRadius: '50%', background: 'rgba(255,255,255,.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, lineHeight: 1 }}>
          {icon}
        </span>
        <span style={{ flex: '1 1 auto', minWidth: 0 }}>
          <span style={{ display: 'block', fontWeight: 800, fontSize: 15.5, lineHeight: 1.1, color: '#FDE047', textShadow: '1px 2px 0 rgba(0,0,0,.35)' }}>{title}</span>
          <span style={{ display: 'block', fontWeight: 600, fontSize: 12, lineHeight: 1.2, marginTop: 2, opacity: 0.95 }}>{sub}</span>
        </span>
        <span style={{ flex: '0 0 auto', padding: '6px 12px', borderRadius: 16, fontWeight: 900, fontSize: 15, color: '#3B0764', background: 'linear-gradient(180deg,#FDE047,#F59E0B)', boxShadow: '0 3px 0 #B45309', whiteSpace: 'nowrap' }}>
          {pill}
        </span>
      </button>

      {/* confetti pop on tap */}
      {burst > 0 && (
        <div key={burst} aria-hidden style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, pointerEvents: 'none', zIndex: 5 }}>
          {BURST.map((b, i) => {
            const a = (i / BURST.length) * Math.PI * 2;
            const d = 70 + (i % 3) * 26;
            return (
              <span
                key={i}
                className="ny-pop"
                style={{
                  position: 'absolute', left: -12, top: -12, fontSize: 24, lineHeight: 1,
                  ['--bx' as any]: `${Math.cos(a) * d * 1.6}px`, ['--by' as any]: `${Math.sin(a) * d * 0.7 - 20}px`, ['--br' as any]: `${i % 2 ? 200 : -200}deg`,
                  animation: 'ny-pop 1.1s ease-out forwards',
                }}
              >
                {b}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default NewYearBanner;
