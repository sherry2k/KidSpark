import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ItemIcon from './mechanics/ItemIcon';
import SparkMascot from './SparkMascot';
import {
  getCategoryState,
  orderCategories,
  shadowFor,
  nextUnlock,
  CATEGORY_SHORT_NAME,
} from '../data/categoryTiers';
import { isNewCategory } from '../data/skillCurriculum';
import { getUnseenUnlocks, acknowledgeUnlock } from '../utils/skillProgress';
import { buzz, speak, POP } from '../utils/kidJuice';
import { playSparkVoice, subscribeSparkSpeaking } from '../utils/sparkVoice';
import { playClick, playWrong, playComplete } from '../utils/sounds';

/**
 * CategoryGrid — the Skills hub.
 *
 * Top: Spark's welcome banner (tap him to hear him).
 * Then three groups, in this order:
 *   OPEN        playable now
 *   GOALS       locked, with a stated condition and a progress bar
 *   COMING SOON honestly labelled, not pretending to be broken
 *
 * A locked card always answers three questions — why is it locked, what
 * opens it, and how close am I?
 *
 * Spacing uses gap / flex / inline styles on purpose: the phone CSS reset
 * zeroes Tailwind margin and padding utilities.
 */

export interface CatLike {
  id: string;
  name: string;
  emoji: string;
  description: string;
  /** tailwind gradient classes, e.g. "from-orange-400 to-red-500" */
  gradient: string;
  items: { id: string }[];
}

interface Props<T extends CatLike> {
  categories: T[];
  /** ids of completed skills — pass the persisted list */
  completedSkills: string[];
  onSelect: (cat: T) => void;
}

/* ------------------------------------------------------------------ */
/* Spark's welcome banner                                              */
/* ------------------------------------------------------------------ */

const SparkBanner: React.FC<{ count: number }> = ({ count }) => {
  const [talking, setTalking] = useState(false);
  useEffect(() => subscribeSparkSpeaking(setTalking), []);

  const line =
    count === 0
      ? "Hi! I'm Spark. Pick something and let's make it together!"
      : count < 3
      ? `You made ${count} thing${count === 1 ? '' : 's'}! Let's make another one!`
      : `Wow, ${count} makes already! What shall we try next?`;

  return (
    <motion.div
      initial={{ y: -14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}
    >
      <button
        onClick={() => {
          buzz('tick');
          playSparkVoice('hello');
        }}
        aria-label="Tap Spark to hear him"
        style={{ width: 92, flexShrink: 0, background: 'none', border: 'none', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}
      >
        <SparkMascot mode={talking ? 'talk' : 'hello'} className="w-full" />
      </button>

      <div
        style={{
          position: 'relative',
          flex: 1,
          background: '#fff',
          border: '4px solid #FFD63A',
          borderRadius: 22,
          padding: '10px 14px',
          boxShadow: '0 5px 0 rgba(0,0,0,.10)',
        }}
      >
        {/* little tail pointing at Spark */}
        <div
          style={{
            position: 'absolute',
            left: -12,
            top: '50%',
            marginTop: -9,
            width: 0,
            height: 0,
            borderTop: '9px solid transparent',
            borderBottom: '9px solid transparent',
            borderRight: '12px solid #FFD63A',
          }}
        />
        <p style={{ fontFamily: "'Bubblegum One', cursive", color: '#4A1D7A', fontSize: 17, lineHeight: 1.2 }}>{line}</p>
        <p style={{ fontSize: 11, color: '#9CA3AF', fontWeight: 700, marginTop: 3 }}>👆 tap me to say hi</p>
      </div>
    </motion.div>
  );
};

/* ------------------------------------------------------------------ */
/* One card                                                            */
/* ------------------------------------------------------------------ */

interface CardProps {
  cat: CatLike;
  index: number;
  completedInCat: number;
  state: ReturnType<typeof getCategoryState>;
  onPlay: () => void;
  onBlocked: (msg: string) => void;
}

const CategoryCard: React.FC<CardProps> = ({ cat, index, completedInCat, state, onPlay, onBlocked }) => {
  const shadow = shadowFor(cat.id);
  const locked = !state.playable;
  const fresh = isNewCategory(cat.id);
  const total = cat.items.length;
  const allDone = !locked && total > 0 && completedInCat >= total;

  const handle = () => {
    if (state.playable) {
      onPlay();
      return;
    }
    if (state.tier === 'unlockable') {
      const name = CATEGORY_SHORT_NAME[cat.id] || cat.name;
      const n = state.remaining;
      onBlocked(`Finish ${n} more make${n === 1 ? '' : 's'} to open the ${name}!`);
    } else {
      onBlocked(`The ${CATEGORY_SHORT_NAME[cat.id] || cat.name} is coming soon!`);
    }
  };

  return (
    <motion.button
      onClick={handle}
      className={`relative overflow-hidden rounded-3xl text-white border-4 border-white bg-gradient-to-br ${cat.gradient}`}
      style={{
        padding: 14,
        boxShadow: locked
          ? `0 5px 0 ${shadow}80, 0 8px 18px rgba(0,0,0,.14)`
          : `0 8px 0 ${shadow}, 0 12px 25px rgba(0,0,0,.2)`,
        minHeight: 196,
        filter: locked ? 'grayscale(.72) brightness(.97)' : 'none',
      }}
      initial={{ y: 30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: index * 0.05, type: 'spring' }}
      whileHover={locked ? { scale: 1.02 } : { scale: 1.05, y: -3 }}
      whileTap={{ scale: 0.95, y: 4 }}
      aria-label={locked ? `${cat.name}, locked. ${state.teaser}` : cat.name}
    >
      {/* NEW ribbon */}
      {fresh && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            zIndex: 3,
            background: '#FFD63A',
            color: '#7A3E00',
            fontFamily: "'Bubblegum One', cursive",
            fontSize: 12,
            padding: '2px 10px',
            borderRadius: 999,
            border: '2px solid #fff',
            boxShadow: '0 2px 0 rgba(0,0,0,.2)',
            filter: 'none',
          }}
        >
          NEW
        </div>
      )}

      {/* progress badge (open cards only) */}
      {!locked && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            background: '#fff',
            color: allDone ? '#fff' : '#16A34A',
            ...(allDone ? { background: '#22C55E' } : {}),
            fontSize: 12,
            fontWeight: 800,
            padding: '2px 10px',
            borderRadius: 999,
            border: `2px solid ${allDone ? '#fff' : '#4ADE80'}`,
            boxShadow: '0 2px 0 rgba(0,0,0,.15)',
          }}
        >
          {allDone ? '✓ All done' : `${completedInCat}/${total}`}
        </div>
      )}

      {/* the emoji */}
      <motion.div
        style={{ marginTop: 18, marginBottom: 8, display: 'flex', justifyContent: 'center' }}
        animate={locked ? {} : { y: [0, -5, 0], rotate: [0, -3, 3, 0] }}
        transition={{ duration: 2 + index * 0.3, repeat: Infinity }}
      >
        <ItemIcon icon={cat.emoji} size={58} label={cat.name} />
      </motion.div>

      <h4
        className="text-lg md:text-xl font-bold text-center"
        style={{ fontFamily: "'Bubblegum One', cursive", textShadow: '2px 2px 0 rgba(0,0,0,.15)', marginBottom: 4 }}
      >
        {cat.name}
      </h4>

      <p className="text-white/90 text-xs md:text-sm text-center leading-tight">
        {locked ? state.teaser : cat.description}
      </p>

      {/* completed progress (open) — always shown so a new child sees an empty bar to fill */}
      {!locked && total > 0 && (
        <div style={{ marginTop: 10, height: 9, background: 'rgba(255,255,255,.3)', borderRadius: 999, overflow: 'hidden' }}>
          <motion.div
            style={{ height: '100%', background: '#fff', borderRadius: 999 }}
            initial={{ width: 0 }}
            animate={{ width: `${(completedInCat / total) * 100}%` }}
            transition={{ duration: 0.8, delay: 0.3 }}
          />
        </div>
      )}

      {/* ---- LOCKED OVERLAY ---- */}
      {locked && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-end',
            background: 'rgba(0,0,0,.25)',
            padding: 12,
          }}
        >
          <motion.div
            style={{ position: 'absolute', top: 12, right: 12, fontSize: 24 }}
            animate={state.tier === 'soon' ? { rotate: [0, -8, 8, 0] } : { y: [0, -3, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            {state.tier === 'soon' ? '🎁' : '🔒'}
          </motion.div>

          {state.tier === 'unlockable' ? (
            <div style={{ width: '100%' }}>
              <p
                className="text-white text-[11px] font-bold text-center leading-tight"
                style={{ fontFamily: "'Bubblegum One', cursive", textShadow: '1px 1px 0 rgba(0,0,0,.4)', marginBottom: 4 }}
              >
                {state.remaining} more make{state.remaining === 1 ? '' : 's'} to open!
              </p>
              <div style={{ height: 12, background: 'rgba(0,0,0,.35)', borderRadius: 999, overflow: 'hidden', border: '1px solid rgba(255,255,255,.4)' }}>
                <motion.div
                  style={{ height: '100%', borderRadius: 999, background: 'linear-gradient(90deg,#FDE047,#F59E0B)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${state.progress * 100}%` }}
                  transition={{ duration: 0.9, delay: 0.2 }}
                />
              </div>
              <p className="text-white/85 text-[10px] text-center font-bold tabular-nums" style={{ marginTop: 4 }}>
                {state.requires - state.remaining} / {state.requires}
              </p>
            </div>
          ) : (
            <span
              className="bg-white/95 text-gray-700 text-[11px] font-bold rounded-full"
              style={{ fontFamily: "'Bubblegum One', cursive", padding: '6px 12px' }}
            >
              Coming soon
            </span>
          )}
        </div>
      )}
    </motion.button>
  );
};

/* ------------------------------------------------------------------ */
/* The grid                                                            */
/* ------------------------------------------------------------------ */

const SectionHead: React.FC<{ label: string; sub?: string }> = ({ label, sub }) => (
  <div className="col-span-full" style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 14, marginBottom: 2, paddingLeft: 4 }}>
    <h3 className="text-base font-bold text-gray-700" style={{ fontFamily: "'Bubblegum One', cursive" }}>
      {label}
    </h3>
    {sub && <span className="text-xs text-gray-400 font-semibold">{sub}</span>}
  </div>
);

function CategoryGrid<T extends CatLike>({ categories, completedSkills, onSelect }: Props<T>) {
  const count = completedSkills.length;
  const [toast, setToast] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState<T | null>(null);

  const ordered = useMemo(() => orderCategories(categories), [categories]);

  const groups = useMemo(() => {
    const open: T[] = [];
    const goals: T[] = [];
    const soon: T[] = [];
    ordered.forEach((c) => {
      const s = getCategoryState(c.id, count);
      if (s.playable) open.push(c);
      else if (s.tier === 'unlockable') goals.push(c);
      else soon.push(c);
    });
    return { open, goals, soon };
  }, [ordered, count]);

  /* ---- unlock celebration ---- */
  useEffect(() => {
    const unseen = getUnseenUnlocks(count);
    if (!unseen.length) return;
    const cat = categories.find((c) => c.id === unseen[0]);
    if (!cat) {
      acknowledgeUnlock(unseen[0]);
      return;
    }
    const t = setTimeout(() => {
      setCelebrate(cat);
      playComplete();
      buzz('success');
      speak(`You opened the ${CATEGORY_SHORT_NAME[cat.id] || cat.name}! Go and have a look.`);
    }, 450);
    return () => clearTimeout(t);
  }, [count, categories]);

  const closeCelebration = () => {
    if (celebrate) acknowledgeUnlock(celebrate.id);
    setCelebrate(null);
  };

  const blocked = (msg: string) => {
    playWrong();
    buzz('oops');
    setToast(msg);
    speak(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const goal = nextUnlock(count);

  const cardsFor = (list: T[], offset: number) =>
    list.map((cat, i) => (
      <CategoryCard
        key={cat.id}
        cat={cat}
        index={offset + i}
        completedInCat={cat.items.filter((s) => completedSkills.includes(s.id)).length}
        state={getCategoryState(cat.id, count)}
        onPlay={() => {
          playClick();
          buzz('tick');
          onSelect(cat);
        }}
        onBlocked={blocked}
      />
    ));

  return (
    <div className="max-w-4xl mx-auto">
      <SparkBanner count={count} />

      {/* next goal banner — one clear thing to aim at */}
      {goal && (
        <motion.div
          className="rounded-2xl bg-white/95 border-4 border-white"
          style={{ marginBottom: 12, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 5px 0 rgba(0,0,0,.10)' }}
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          <motion.span className="text-2xl" animate={{ y: [0, -4, 0] }} transition={{ duration: 1.8, repeat: Infinity }}>
            🔓
          </motion.span>
          <div style={{ flex: 1 }}>
            <p className="text-sm font-bold text-gray-700 leading-tight" style={{ fontFamily: "'Bubblegum One', cursive" }}>
              {goal.remaining} more make{goal.remaining === 1 ? '' : 's'} opens the{' '}
              {CATEGORY_SHORT_NAME[goal.id] || goal.id}!
            </p>
            <p className="text-[11px] text-gray-400 font-semibold tabular-nums">{count} finished so far</p>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
        {cardsFor(groups.open, 0)}

        {groups.goals.length > 0 && <SectionHead label="🔒 Unlock these next" sub="finish makes to open" />}
        {cardsFor(groups.goals, groups.open.length)}

        {groups.soon.length > 0 && <SectionHead label="🎁 Coming soon" sub="we're building these!" />}
        {cardsFor(groups.soon, groups.open.length + groups.goals.length)}
      </div>

      {/* toast for a blocked tap — a locked card must always answer back */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="fixed left-1/2 -translate-x-1/2 bottom-24 z-50 rounded-2xl bg-gray-900/92 text-white font-bold text-sm text-center max-w-xs"
            initial={{ y: 20, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={POP}
            style={{ fontFamily: "'Bubblegum One', cursive", padding: '12px 20px' }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* unlock celebration */}
      <AnimatePresence>
        {celebrate && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/55 text-center"
            style={{ padding: 32 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCelebration}
          >
            <motion.div
              className={`rounded-[2rem] border-4 border-white bg-gradient-to-br ${celebrate.gradient}`}
              style={{ padding: 32, boxShadow: `0 10px 0 ${shadowFor(celebrate.id)}` }}
              initial={{ scale: 0.4, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={POP}
            >
              <motion.div
                animate={{ scale: [1, 1.15, 1], rotate: [0, -6, 6, 0] }}
                transition={{ duration: 1.6, repeat: Infinity }}
                className="flex justify-center"
              >
                <ItemIcon icon={celebrate.emoji} size={96} label={celebrate.name} />
              </motion.div>
              <p
                className="text-white text-2xl font-bold"
                style={{ fontFamily: "'Bubblegum One', cursive", textShadow: '2px 2px 0 rgba(0,0,0,.25)', marginTop: 12 }}
              >
                Unlocked!
              </p>
              <p className="text-white/95 text-lg font-bold" style={{ fontFamily: "'Bubblegum One', cursive" }}>
                {celebrate.name}
              </p>
            </motion.div>

            <div style={{ width: 120, marginTop: 14 }}>
              <SparkMascot mode="cheer" className="w-full" />
            </div>

            <motion.button
              onClick={(e) => {
                e.stopPropagation();
                acknowledgeUnlock(celebrate.id);
                setCelebrate(null);
                playClick();
                onSelect(celebrate);
              }}
              className="rounded-2xl bg-white text-gray-800 font-bold border-4 border-white"
              style={{ marginTop: 18, padding: '16px 32px', boxShadow: '0 6px 0 rgba(0,0,0,.3)', fontFamily: "'Bubblegum One', cursive", fontSize: '1.1rem' }}
              whileTap={{ scale: 0.95, y: 3 }}
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              Let&apos;s go! →
            </motion.button>
            <p className="text-white/70 text-xs" style={{ marginTop: 12 }}>tap anywhere to close</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default CategoryGrid;
