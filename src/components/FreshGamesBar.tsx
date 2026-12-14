import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playClick } from '../utils/sounds';
import { playSparkIntro } from '../utils/sparkVoice';
import { getFreshGames } from './NewGamesStrip';

/**
 * FreshGamesBar — a slim full-width bar under the Welcome card.
 *
 * It shows ONE fresh game at a time and changes by itself every 4 seconds.
 * The child can also swipe it left or right. Tap = open that game's hub.
 * The dots on the right show which game is showing.
 * It hides itself when nothing is fresh (the list is in NewGamesStrip.tsx).
 *
 * Inline styles only (the phone CSS reset zeroes Tailwind margin/padding).
 */

const FONT = "'Fredoka', 'Arial Black', sans-serif";
const ROTATE_MS = 4000;
const SWIPE_PX = 40;

const FreshGamesBar: React.FC<{ onSelectMode: (mode: string) => void }> = ({ onSelectMode }) => {
  const games = useMemo(() => getFreshGames(), []);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const dragged = useRef(false);

  /* auto-change. The timer restarts after every change, so a swipe also gets the full 4 seconds. */
  useEffect(() => {
    if (games.length < 2) return;
    const t = window.setTimeout(() => {
      setDir(1);
      setI((x) => (x + 1) % games.length);
    }, ROTATE_MS);
    return () => window.clearTimeout(t);
  }, [i, games.length]);

  if (games.length === 0) return null;
  const cur = i % games.length;
  const g = games[cur];

  const go = (d: number) => {
    setDir(d);
    setI((x) => (x + d + games.length) % games.length);
  };

  return (
    <div
      style={{
        position: 'relative',
        /* the phone CSS reset zeroes the cards' Tailwind margins, so the space is set here:
           full width like the cards around it, with clear room above and below */
        margin: '18px 0 16px', width: '100%',
        height: 68,
        border: '3px solid #fff',
        borderRadius: 20,
        color: '#fff',
        background: g.grad,
        boxShadow: `0 5px 0 ${g.shadow}, 0 8px 16px rgba(0,0,0,.18)`,
        overflow: 'hidden',
        transition: 'background .35s',
        fontFamily: FONT,
      }}
    >
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.div
          key={g.id}
          custom={dir}
          role="button"
          aria-label={`New game: ${g.title}, in ${g.where}. Tap to open`}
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
          initial={{ x: dir * 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: dir * -50, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.2, 0.7, 0.3, 1] }}
          whileTap={{ scale: 0.98 }}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '0 10px',
            cursor: 'pointer',
            touchAction: 'pan-y',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          <span style={{ fontSize: 34, lineHeight: 1, flex: '0 0 auto' }}>{g.emoji}</span>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start', minWidth: 0, flex: 1 }}>
            <b style={{ fontSize: 15, lineHeight: 1.05, fontWeight: 900, textShadow: '1px 2px 0 rgba(0,0,0,.2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
              {g.title}
            </b>
            <span style={{ fontSize: 10.5, fontWeight: 700, background: 'rgba(255,255,255,.28)', borderRadius: 999, padding: '0 8px' }}>in {g.where}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 5, flex: '0 0 auto' }}>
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
            {games.length > 1 && (
              <span style={{ display: 'flex', gap: 3 }}>
                {games.map((x, k) => (
                  <span
                    key={x.id}
                    style={{ width: k === cur ? 15 : 6, height: 6, borderRadius: 4, background: k === cur ? '#fff' : 'rgba(255,255,255,.55)', transition: 'width .25s' }}
                  />
                ))}
              </span>
            )}
          </div>

          <span
            style={{
              flex: '0 0 auto',
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: '#fff',
              color: g.shadow,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              boxShadow: '0 3px 0 rgba(0,0,0,.15)',
            }}
          >
            ▶
          </span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default FreshGamesBar;
