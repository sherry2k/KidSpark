import React, { useEffect, useRef, useState } from 'react';
import { SnowDrift } from './WinterDecor';
import { playClick } from '../utils/sounds';

/**
 * SnowmanPal — the snowy ground with a snowman who reacts when a child taps him.
 *
 * Drop-in replacement for <SnowDrift /> on the Home screen. It draws the same
 * ground and trees (SnowDrift with snowman={false}) and puts the snowman on top
 * as its own little character:
 *   - tap 1, 3, 5...  he wobbles
 *   - tap 2, 4, 6...  he hops
 *   - every tap       a puff of snowflakes and a short speech bubble
 *   - every 5th tap   a bigger "Snow party!" burst
 *
 * Everything else on the screen ignores taps as before; only the snowman
 * himself is tappable. Inline styles only (the phone CSS reset zeroes Tailwind
 * margin/padding utilities).
 */

const LINES = ['Brrr! ❄️', 'Hi, friend! ⛄', "Let's play!", 'I love snow!', 'Learn with me!', 'Keep going! ⭐', 'Snow much fun!'];

const CSS = `
@keyframes ks-sm-wobble{0%{transform:rotate(0)}20%{transform:rotate(-9deg)}45%{transform:rotate(8deg)}70%{transform:rotate(-4deg)}100%{transform:rotate(0)}}
@keyframes ks-sm-hop{0%{transform:translateY(0) scaleY(1)}22%{transform:translateY(0) scaleY(.92)}55%{transform:translateY(-16px) scaleY(1.04)}80%{transform:translateY(0) scaleY(.95)}100%{transform:translateY(0) scaleY(1)}}
@keyframes ks-sm-puff{0%{opacity:1;transform:translate(0,0) scale(.6) rotate(0)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.15) rotate(200deg)}}
@keyframes ks-sm-pop{0%{opacity:0;transform:translateY(8px) scale(.7)}14%{opacity:1;transform:translateY(0) scale(1.06)}86%{opacity:1;transform:translateY(0) scale(1)}100%{opacity:0;transform:translateY(-4px) scale(1)}}
.ks-sm-wobble{animation:ks-sm-wobble .7s ease-out}
.ks-sm-hop{animation:ks-sm-hop .7s ease-out}
@media (prefers-reduced-motion: reduce){.ks-sm-wobble,.ks-sm-hop,.ks-sm-puff{animation:none !important}}
`;

const SnowmanPal: React.FC<{ zIndex?: number }> = ({ zIndex = 4 }) => {
  const [taps, setTaps] = useState(0);
  const [line, setLine] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const onTap = () => {
    playClick();
    const n = taps + 1;
    setTaps(n);
    setLine(n % 5 === 0 ? 'Snow party! 🎉' : LINES[(n - 1) % LINES.length]);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setLine(null), 1900);
  };

  const party = taps > 0 && taps % 5 === 0;
  const anim = taps === 0 ? undefined : taps % 2 === 1 ? 'ks-sm-wobble' : 'ks-sm-hop';
  const flakes = party ? 14 : 8;

  return (
    <>
      {/* the ground and the trees, without the snowman */}
      <SnowDrift snowman={false} zIndex={zIndex} />

      {/* same box as the ground, so the snowman lands exactly where he used to stand */}
      <div
        style={{
          position: 'fixed',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(100%, 640px)',
          bottom: 0,
          zIndex: zIndex + 2,
          pointerEvents: 'none',
          lineHeight: 0,
        }}
      >
        <style>{CSS}</style>

        <svg viewBox="0 0 576 150" style={{ width: '100%', display: 'block', overflow: 'visible' }}>
          <g transform="translate(470 4)">
            <g
              key={taps}
              className={anim}
              style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' } as React.CSSProperties}
            >
              <ellipse cx="42" cy="108" rx="40" ry="8" fill="#B9C6F2" opacity=".5" />
              <circle cx="42" cy="86" r="28" fill="#fff" stroke="#DCE6FF" strokeWidth="2" />
              <circle cx="42" cy="48" r="21" fill="#fff" stroke="#DCE6FF" strokeWidth="2" />
              <circle cx="35" cy="44" r="3" fill="#2B2B50" />
              <circle cx="49" cy="44" r="3" fill="#2B2B50" />
              <path d="M42 50 L58 54 L42 56 Z" fill="#FF8A3D" />
              {/* a little smile while he is being tapped */}
              {taps > 0 && <path d="M36 57 Q42 62 48 57" fill="none" stroke="#2B2B50" strokeWidth="2" strokeLinecap="round" />}
              <circle cx="42" cy="78" r="3" fill="#2B2B50" />
              <circle cx="42" cy="90" r="3" fill="#2B2B50" />
              <path d="M22 64 Q42 76 62 64 L62 72 Q42 84 22 72 Z" fill="#E5303A" />
              <path d="M56 70 L64 92 L56 94 Z" fill="#E5303A" />
              <rect x="26" y="22" width="32" height="8" rx="3" fill="#7C3AED" />
              <rect x="31" y="6" width="22" height="18" rx="3" fill="#7C3AED" />
              <rect x="31" y="18" width="22" height="5" fill="#FF6B8C" />
            </g>
          </g>
          {/* the tappable area: only the snowman, nothing else */}
          <rect
            x="462"
            y="2"
            width="84"
            height="120"
            fill="transparent"
            role="button"
            aria-label="Tap the snowman"
            onClick={onTap}
            style={{ pointerEvents: 'all', cursor: 'pointer', WebkitTapHighlightColor: 'transparent', touchAction: 'manipulation' } as React.CSSProperties}
          />
        </svg>

        {/* snowflake puff */}
        {taps > 0 && (
          <div key={`p${taps}`} style={{ position: 'absolute', left: '88.9%', top: '30%', width: 0, height: 0, pointerEvents: 'none' }}>
            {Array.from({ length: flakes }, (_, i) => {
              const a = (i / flakes) * Math.PI * 2 + (taps % 3) * 0.4;
              const d = (party ? 46 : 32) + (i % 3) * 14;
              return (
                <span
                  key={i}
                  className="ks-sm-puff"
                  style={{
                    position: 'absolute',
                    left: -7,
                    top: -7,
                    fontSize: party ? 18 : 14,
                    lineHeight: 1,
                    color: i % 2 ? '#FFD63A' : '#fff',
                    textShadow: '0 0 4px rgba(120,140,255,.9)',
                    ['--dx' as string]: `${Math.cos(a) * d}px`,
                    ['--dy' as string]: `${Math.sin(a) * d - 14}px`,
                    animation: 'ks-sm-puff .9s ease-out forwards',
                  }}
                >
                  {i % 2 ? '✦' : '❄'}
                </span>
              );
            })}
          </div>
        )}

        {/* speech bubble above him */}
        {line && (
          <div
            key={`b${taps}`}
            style={{
              position: 'absolute',
              right: '3%',
              bottom: 'calc(100% + 2px)',
              background: '#fff',
              border: '3px solid #FFD63A',
              borderRadius: 14,
              padding: '4px 11px',
              fontFamily: "'Bubblegum One', cursive",
              fontSize: 14,
              lineHeight: 1.2,
              color: '#6A2CFF',
              whiteSpace: 'nowrap',
              boxShadow: '0 3px 0 rgba(0,0,0,.12)',
              pointerEvents: 'none',
              animation: 'ks-sm-pop 1.9s ease-out forwards',
            }}
          >
            {line}
            <span
              style={{
                position: 'absolute',
                right: 26,
                bottom: -8,
                width: 10,
                height: 10,
                background: '#fff',
                borderRight: '3px solid #FFD63A',
                borderBottom: '3px solid #FFD63A',
                transform: 'rotate(45deg)',
              }}
            />
          </div>
        )}
      </div>
    </>
  );
};

export default SnowmanPal;
