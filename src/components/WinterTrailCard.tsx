import React from 'react';

/**
 * WinterTrailCard — the Welcome card in winter: "Welcome back" + the Snowflake Trail in ONE card.
 *
 * 7 circles = 7 days in a row. It uses the streak the app already keeps (no new saving):
 *   streak 1-6 fills that many circles, 7 lights up the gift, 8 starts a new trail.
 *
 * HomeScreen draws the icicles and Spark on top of this card.
 * Inline styles only (the phone CSS reset zeroes Tailwind margin/padding).
 */

const FONT = "'Fredoka', 'Arial Black', sans-serif";

const WinterTrailCard: React.FC<{ name: string; streak: number; playedToday: boolean }> = ({ name, streak, playedToday }) => {
  const filled = streak <= 0 ? 0 : streak % 7 === 0 ? 7 : streak % 7;
  const done = filled === 7;
  const label = done
    ? 'Trail complete! Great job! 🎉'
    : filled === 0
      ? 'Play today to start your trail!'
      : playedToday
        ? `${filled} of 7 days · come back tomorrow!`
        : `${filled} of 7 days · play today to keep it going!`;

  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        border: '4px solid #fff',
        borderRadius: 26,
        color: '#fff',
        padding: '12px 12px 11px',
        background: 'linear-gradient(135deg,#3B82F6,#6366F1 55%,#A855F7)',
        boxShadow: '0 7px 0 #3730A3, 0 10px 22px rgba(55,48,163,.35)',
        fontFamily: FONT,
      }}
    >
      {/* soft glow in the corner */}
      <div aria-hidden style={{ position: 'absolute', right: -30, top: -40, width: 150, height: 150, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,.3), transparent 70%)', pointerEvents: 'none' }} />

      {/* the right side is left free for Spark */}
      <div style={{ position: 'relative', paddingRight: 78 }}>
        <h2 style={{ fontWeight: 900, fontSize: 17, lineHeight: 1.1, textShadow: '2px 2px 0 rgba(0,0,0,.2)' }}>Welcome back, {name}! 🎉</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <span
            style={{
              fontSize: 9.5,
              fontWeight: 900,
              letterSpacing: 0.8,
              background: 'rgba(255,255,255,.22)',
              border: '2px solid rgba(255,255,255,.7)',
              borderRadius: 999,
              padding: '0 8px',
              whiteSpace: 'nowrap',
            }}
          >
            WINTER BREAK
          </span>
          <span style={{ fontSize: 12.5, fontWeight: 800, whiteSpace: 'nowrap' }}>Snowflake Trail ❄️</span>
        </div>
      </div>

      <div style={{ position: 'relative', marginTop: 12 }}>
        {/* the line behind the circles */}
        <div aria-hidden style={{ position: 'absolute', left: '7%', right: '7%', top: '50%', height: 4, marginTop: -2, borderRadius: 2, background: 'rgba(255,255,255,.35)' }} />
        <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
          {Array.from({ length: 7 }, (_, i) => {
            const n = i + 1;
            const on = n <= filled;
            const gift = n === 7;
            return (
              <div
                key={n}
                style={{
                  width: '100%',
                  maxWidth: 42,
                  aspectRatio: '1 / 1',
                  justifySelf: 'center',
                  borderRadius: '50%',
                  border: `3px solid ${on || gift ? '#fff' : 'rgba(255,255,255,.75)'}`,
                  background: gift
                    ? on
                      ? 'linear-gradient(135deg,#FDE68A,#F59E0B)'
                      : 'linear-gradient(135deg,rgba(253,230,138,.7),rgba(245,158,11,.55))'
                    : on
                      ? 'linear-gradient(135deg,#BAE6FD,#fff)'
                      : 'rgba(255,255,255,.18)',
                  boxShadow: on ? '0 0 12px rgba(186,230,253,.95)' : 'none',
                  color: on ? '#38BDF8' : '#fff',
                  fontSize: gift ? 19 : on ? 21 : 16,
                  fontWeight: 900,
                  lineHeight: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {gift ? '🎁' : on ? '❄' : n}
              </div>
            );
          })}
        </div>
      </div>

      <p style={{ position: 'relative', fontSize: 11.5, fontWeight: 700, marginTop: 8, opacity: 0.95, lineHeight: 1.2 }}>{label}</p>
    </div>
  );
};

export default WinterTrailCard;
