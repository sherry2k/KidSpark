import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playClick } from '../utils/sounds';
import { playSparkIntro } from '../utils/sparkVoice';
import { getFreshGames } from './NewGamesStrip';

/**
 * WinterBreakRow — two small cards side by side under the Welcome banner.
 *
 *   LEFT   Snowflake Trail  (winter only): 7 circles, one snowflake for each day in a row.
 *                           Uses the streak the app already keeps, no new saving.
 *   RIGHT  Fresh games!     shows ONE fresh game at a time. It changes by itself every
 *                           4 seconds, or the child can swipe it. Tap = open that game's hub.
 *
 * Outside winter the Snowflake Trail is hidden and the Fresh games card gets the full width.
 * When nothing is fresh any more, only the Snowflake Trail shows (or nothing, outside winter).
 *
 * Inline styles only (the phone CSS reset zeroes Tailwind margin/padding).
 */

const FONT = "'Fredoka', 'Arial Black', sans-serif";
const ROTATE_MS = 4000;
const SWIPE_PX = 40;

/* ---------------- Snowflake Trail ---------------- */

const SnowflakeTrail: React.FC<{ streak: number; playedToday: boolean }> = ({ streak, playedToday }) => {
  /* a new trail every 7 days: streak 1..6 fills that many, 7 fills all (the gift lights up), 8 starts over */
  const filled = streak <= 0 ? 0 : streak % 7 === 0 ? 7 : streak % 7;
  const done = filled === 7;
  const label = done ? 'Trail complete! 🎉' : filled === 0 ? 'Play today to start!' : playedToday ? `${filled} of 7 days` : `${filled} of 7 · play today!`;

  return (
    <div
      style={{
        flex: '0 0 138px',
        position: 'relative',
        border: '3px solid #fff',
        borderRadius: 22,
        color: '#fff',
        padding: '9px 9px 8px',
        background: 'linear-gradient(135deg,#3B82F6,#6366F1 60%,#A855F7)',
        boxShadow: '0 5px 0 #3730A3, 0 8px 16px rgba(55,48,163,.3)',
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        fontFamily: FONT,
      }}
    >
      <span
        style={{
          fontSize: 9,
          fontWeight: 900,
          letterSpacing: 0.8,
          background: 'rgba(255,255,255,.22)',
          border: '1.5px solid rgba(255,255,255,.7)',
          borderRadius: 999,
          padding: '0 7px',
          alignSelf: 'flex-start',
        }}
      >
        WINTER BREAK
      </span>
      <b style={{ fontSize: 14, lineHeight: 1.05, fontWeight: 900, whiteSpace: 'nowrap', textShadow: '1px 2px 0 rgba(0,0,0,.2)' }}>Snowflake Trail</b>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4, marginTop: 2 }}>
        {Array.from({ length: 7 }, (_, i) => {
          const n = i + 1;
          const on = n <= filled;
          const gift = n === 7;
          return (
            <div
              key={n}
              style={{
                height: 23,
                borderRadius: '50%',
                border: `2px solid ${on ? '#fff' : 'rgba(255,255,255,.7)'}`,
                background: gift
                  ? on
                    ? 'linear-gradient(135deg,#FDE68A,#F59E0B)'
                    : 'rgba(253,230,138,.55)'
                  : on
                    ? 'linear-gradient(135deg,#BAE6FD,#fff)'
                    : 'rgba(255,255,255,.18)',
                boxShadow: on ? '0 0 8px rgba(186,230,253,.9)' : 'none',
                color: on ? '#38BDF8' : '#fff',
                fontSize: gift ? 11 : on ? 13 : 10,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1,
              }}
            >
              {gift ? '🎁' : on ? '❄' : n}
            </div>
          );
        })}
      </div>

      <span style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.95 }}>{label}</span>
    </div>
  );
};

/* ---------------- Fresh games card (one game at a time) ---------------- */

const FreshCard: React.FC<{ onSelectMode: (mode: string) => void }> = ({ onSelectMode }) => {
  const games = useMemo(() => getFreshGames(), []);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const dragged = useRef(false);

  /* auto-change. The timer restarts after every change, so a swipe gets a full 4 seconds too. */
  useEffect(() => {
    if (games.length < 2) return;
    const t = window.setTimeout(() => {
      setDir(1);
      setI((x) => (x + 1) % games.length);
    }, ROTATE_MS);
    return () => window.clearTimeout(t);
  }, [i, games.length]);

  if (games.length === 0) return null;
  const g = games[i % games.length];

  const go = (d: number) => {
    setDir(d);
    setI((x) => (x + d + games.length) % games.length);
  };

  return (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        position: 'relative',
        border: '3px solid #fff',
        borderRadius: 22,
        padding: '8px 10px 6px',
        color: '#fff',
        background: g.grad,
        boxShadow: `0 5px 0 ${g.shadow}, 0 8px 16px rgba(0,0,0,.18)`,
        overflow: 'hidden',
        fontFamily: FONT,
        transition: 'background .35s',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span
          style={{
            fontSize: 9,
            fontWeight: 900,
            letterSpacing: 1,
            background: 'linear-gradient(90deg,#EF4444,#EC4899)',
            border: '2px solid #fff',
            borderRadius: 999,
            padding: '1px 7px',
          }}
        >
          NEW
        </span>
        <b style={{ fontSize: 13, fontWeight: 900, whiteSpace: 'nowrap' }}>Fresh games!</b>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 3 }}>
          {games.map((x, k) => (
            <span
              key={x.id}
              style={{
                width: k === i % games.length ? 15 : 6,
                height: 6,
                borderRadius: 4,
                background: k === i % games.length ? '#fff' : 'rgba(255,255,255,.5)',
                transition: 'width .25s',
              }}
            />
          ))}
        </span>
      </div>

      <div style={{ position: 'relative', marginTop: 6, flex: 1, minHeight: 50 }}>
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={g.id}
            custom={dir}
            role="button"
            aria-label={`${g.title}, in ${g.where}. Tap to open`}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            onDragStart={() => { dragged.current = true; }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -SWIPE_PX) go(1);
              else if (info.offset.x > SWIPE_PX) go(-1);
              window.setTimeout(() => { dragged.current = false; }, 0);
            }}
            onClick={() => {
              if (dragged.current) return;
              playClick();
              playSparkIntro(g.mode);
              onSelectMode(g.mode);
            }}
            initial={{ x: dir * 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir * -40, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.2, 0.7, 0.3, 1] }}
            whileTap={{ scale: 0.97 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(255,255,255,.2)',
              borderRadius: 16,
              padding: '6px 8px',
              cursor: 'pointer',
              touchAction: 'pan-y',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <span style={{ fontSize: 34, lineHeight: 1 }}>{g.emoji}</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-start', minWidth: 0 }}>
              <b style={{ fontSize: 14.5, lineHeight: 1.05, fontWeight: 900, textShadow: '1px 2px 0 rgba(0,0,0,.2)' }}>{g.title}</b>
              <span style={{ fontSize: 10.5, fontWeight: 700, background: 'rgba(255,255,255,.28)', borderRadius: 999, padding: '0 8px' }}>
                in {g.where}
              </span>
            </div>
            <span
              style={{
                marginLeft: 'auto',
                flex: '0 0 auto',
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: '#fff',
                color: g.shadow,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11,
                boxShadow: '0 3px 0 rgba(0,0,0,.15)',
              }}
            >
              ▶
            </span>
          </motion.div>
        </AnimatePresence>
      </div>

      {games.length > 1 && (
        <span style={{ fontSize: 9.5, fontWeight: 700, opacity: 0.85, textAlign: 'center', marginTop: 3 }}>‹ swipe for the next one ›</span>
      )}
    </div>
  );
};

/* ---------------- the row ---------------- */

const WinterBreakRow: React.FC<{
  winter: boolean;
  streak: number;
  playedToday: boolean;
  onSelectMode: (mode: string) => void;
}> = ({ winter, streak, playedToday, onSelectMode }) => {
  const hasFresh = useMemo(() => getFreshGames().length > 0, []);
  if (!winter && !hasFresh) return null;

  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'stretch', margin: '0 16px 16px' }}>
      {winter && <SnowflakeTrail streak={streak} playedToday={playedToday} />}
      {hasFresh && <FreshCard onSelectMode={onSelectMode} />}
    </div>
  );
};

export default WinterBreakRow;
