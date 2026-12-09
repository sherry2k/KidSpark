import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { playClick } from '../utils/sounds';
import { playSparkIntro } from '../utils/sparkVoice';

/**
 * NewGamesStrip — "Fresh games to try!"
 *
 * A small row of the newest games, shown under the Welcome banner on Home.
 * Tapping a chip opens that game's hub (Words, Math, Sounds...), where the game
 * itself has its NEW ribbon.
 *
 * It looks after itself: a game shows here for 21 days after its `added` date,
 * newest first (max 6). When nothing is fresh any more the whole strip hides.
 * To feature a new game, add one line to NEW_GAMES with today's date.
 *
 * Inline styles only (the phone CSS reset zeroes Tailwind margin/padding).
 */

interface NewGame {
  id: string;
  title: string;
  emoji: string;
  /** the game mode id the Home cards use (wordbuilder, math, sounds, learn, memory ...) */
  mode: string;
  where: string;
  /** the day it went live, YYYY-MM-DD */
  added: string;
  grad: string;
  shadow: string;
}

const NEW_GAMES: NewGame[] = [
  { id: 'sentence', title: 'Sentence Builder', emoji: '💬', mode: 'wordbuilder', where: 'Words', added: '2026-12-09', grad: 'linear-gradient(135deg,#FBBF24,#F97316)', shadow: '#B45309' },
  { id: 'trace', title: 'Trace the Letter', emoji: '✏️', mode: 'wordbuilder', where: 'Words', added: '2026-12-06', grad: 'linear-gradient(135deg,#34D399,#14B8A6)', shadow: '#0F766E' },
  { id: 'coins', title: 'Count the Coins', emoji: '💰', mode: 'math', where: 'Math', added: '2026-11-29', grad: 'linear-gradient(135deg,#FB923C,#F59E0B)', shadow: '#B45309' },
  { id: 'space', title: 'Space & Animal Homes', emoji: '🚀', mode: 'learn', where: 'Learn', added: '2026-11-29', grad: 'linear-gradient(135deg,#60A5FA,#22D3EE)', shadow: '#0369A1' },
  { id: 'missing', title: 'Missing Letter', emoji: '🔍', mode: 'wordbuilder', where: 'Words', added: '2026-11-26', grad: 'linear-gradient(135deg,#38BDF8,#3B82F6)', shadow: '#1D4ED8' },
  { id: 'helpers', title: 'Who Helps Us?', emoji: '🚒', mode: 'memory', where: 'Memory', added: '2026-11-24', grad: 'linear-gradient(135deg,#4ADE80,#10B981)', shadow: '#047857' },
  { id: 'firstsound', title: 'First Sound', emoji: '🔤', mode: 'sounds', where: 'Sounds', added: '2026-11-24', grad: 'linear-gradient(135deg,#818CF8,#A855F7)', shadow: '#4338CA' },
  { id: 'rhyme', title: 'Rhyme Time', emoji: '🎵', mode: 'sounds', where: 'Sounds', added: '2026-11-22', grad: 'linear-gradient(135deg,#F472B6,#F43F5E)', shadow: '#BE185D' },
  { id: 'order', title: 'Number Order', emoji: '🔢', mode: 'math', where: 'Math', added: '2026-11-22', grad: 'linear-gradient(135deg,#F87171,#EC4899)', shadow: '#B91C1C' },
];

const SHOW_DAYS = 21;
const FRESH_DAYS = 7;
const MAX_SHOWN = 6;
const DAY = 86400000;
const FONT = "'Fredoka', 'Arial Black', sans-serif";

const NewGamesStrip: React.FC<{ onSelectMode: (mode: string) => void }> = ({ onSelectMode }) => {
  const items = useMemo(() => {
    const now = Date.now();
    return NEW_GAMES
      .map((g, order) => ({ g, order, age: (now - Date.parse(g.added)) / DAY }))
      .filter((x) => x.age <= SHOW_DAYS)
      .sort((a, b) => a.age - b.age || a.order - b.order)
      .slice(0, MAX_SHOWN);
  }, []);

  if (items.length === 0) return null;

  return (
    <div style={{ marginTop: 10, marginBottom: 6 }}>
      <style>{`.ks-newstrip::-webkit-scrollbar{display:none}`}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px', marginBottom: 0 }}>
        <span
          style={{
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 12,
            letterSpacing: 1,
            color: '#fff',
            background: 'linear-gradient(90deg,#EF4444,#EC4899)',
            border: '2px solid #fff',
            borderRadius: 999,
            padding: '2px 10px',
            boxShadow: '0 2px 6px rgba(0,0,0,.18)',
          }}
        >
          NEW
        </span>
        <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 17, color: '#1F2937' }}>Fresh games to try!</span>
      </div>

      <div
        className="ks-newstrip"
        style={{
          display: 'flex',
          gap: 10,
          overflowX: 'auto',
          padding: '6px 16px 12px',
          scrollSnapType: 'x proximity',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'none',
        }}
      >
        {items.map(({ g, age }, i) => (
          <motion.button
            key={g.id}
            onClick={() => { playClick(); playSparkIntro(g.mode); onSelectMode(g.mode); }}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.26, delay: Math.min(i, 4) * 0.04 }}
            whileTap={{ scale: 0.95, y: 3 }}
            style={{
              flex: '0 0 auto',
              width: 120,
              minHeight: 88,
              position: 'relative',
              background: g.grad,
              color: '#fff',
              border: '3px solid #fff',
              borderRadius: 20,
              boxShadow: `0 5px 0 ${g.shadow}, 0 8px 16px rgba(0,0,0,.18)`,
              padding: '8px 6px 7px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              scrollSnapAlign: 'start',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            {age <= FRESH_DAYS && (
              <span
                style={{
                  position: 'absolute',
                  top: -9,
                  right: -6,
                  fontFamily: FONT,
                  fontWeight: 900,
                  fontSize: 10,
                  letterSpacing: 0.5,
                  background: '#FACC15',
                  color: '#7C2D12',
                  border: '2px solid #fff',
                  borderRadius: 999,
                  padding: '1px 7px',
                  transform: 'rotate(8deg)',
                  boxShadow: '0 2px 4px rgba(0,0,0,.2)',
                }}
              >
                NEW
              </span>
            )}
            <span style={{ fontSize: 28, lineHeight: 1 }}>{g.emoji}</span>
            <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: 13, lineHeight: 1.1, textAlign: 'center', textShadow: '1px 2px 0 rgba(0,0,0,.2)' }}>
              {g.title}
            </span>
            <span style={{ fontSize: 10.5, fontWeight: 700, background: 'rgba(255,255,255,.25)', borderRadius: 999, padding: '1px 8px' }}>
              in {g.where}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
};

export default NewGamesStrip;
