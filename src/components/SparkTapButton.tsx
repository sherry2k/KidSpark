import React, { useCallback, useEffect, useRef, useState } from 'react';
import SparkMascot, { SparkMode } from './SparkMascot';
import { playSparkVoice, subscribeSparkSpeaking } from '../utils/sparkVoice';

/**
 * The tappable Spark on the Home "Welcome back" banner.
 *
 *  - He never just waves: he runs through a playlist of moves (wave, dance,
 *    think, hop, point, spin, peek, surprised) in a shuffled order, never the
 *    same move twice in a row.
 *  - Tap him: he says hello (Spark's voice clip) and talks. If the voice is
 *    switched off he just does a happy hop.
 *  - Leave the app alone for ~40 seconds: he falls asleep (zzz). Touch
 *    anywhere and he wakes up surprised, then carries on.
 *  - "Tap me!" bubble shows when the screen opens and when he wakes up.
 *
 * Spacing is inline on purpose (the phone CSS reset zeroes Tailwind
 * margin/padding utilities). Same usage as before:
 *   <SparkTapButton className="w-[68px] md:w-24" />
 */

/** The idle playlist, with how long each move plays (ms). */
const MOVES: { mode: SparkMode; ms: number }[] = [
  { mode: 'hello', ms: 5200 },
  { mode: 'dance', ms: 4800 },
  { mode: 'think', ms: 4200 },
  { mode: 'jump', ms: 3800 },
  { mode: 'point', ms: 3600 },
  { mode: 'spin', ms: 3400 },
  { mode: 'peek', ms: 3600 },
  { mode: 'surprised', ms: 2800 },
];

const SLEEP_AFTER_MS = 40000;

const reducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Props {
  className?: string;
}

const SparkTapButton: React.FC<Props> = ({ className = 'w-24' }) => {
  const [mode, setMode] = useState<SparkMode>('peek'); // he slides in when Home opens
  const [talking, setTalking] = useState(false);
  const [bubble, setBubble] = useState<string | null>('Tap me!');

  const last = useRef<SparkMode>('peek');
  const asleep = useRef(false);
  const lastTouch = useRef(Date.now());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bag = useRef<typeof MOVES>([]);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const showBubble = useCallback((text: string, ms = 5000) => {
    setBubble(text);
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    bubbleTimer.current = ms > 0 ? setTimeout(() => setBubble(null), ms) : null;
  }, []);

  /** Next move from a shuffled bag, never the one just played. */
  const nextMove = () => {
    if (bag.current.length === 0) {
      bag.current = [...MOVES].sort(() => Math.random() - 0.5);
    }
    let pick = bag.current.pop()!;
    if (pick.mode === last.current && bag.current.length) {
      const other = bag.current.pop()!;
      bag.current.push(pick);
      pick = other;
    }
    return pick;
  };

  const step = useCallback(() => {
    clearTimer();
    if (typeof document !== 'undefined' && document.hidden) {
      timer.current = setTimeout(step, 2000);
      return;
    }
    if (Date.now() - lastTouch.current > SLEEP_AFTER_MS) {
      asleep.current = true;
      last.current = 'sleepy';
      setMode('sleepy');
      showBubble('Zzz... tap me!', 0);
      return; // stay asleep until a touch wakes him
    }
    const m = nextMove();
    last.current = m.mode;
    setMode(m.mode);
    timer.current = setTimeout(step, m.ms);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showBubble]);

  const wake = useCallback(() => {
    lastTouch.current = Date.now();
    if (asleep.current) {
      asleep.current = false;
      clearTimer();
      last.current = 'surprised';
      setMode('surprised');
      showBubble('Tap me!', 4000);
      timer.current = setTimeout(step, 2800);
    }
  }, [showBubble, step]);

  useEffect(() => subscribeSparkSpeaking(setTalking), []);

  useEffect(() => {
    if (reducedMotion()) {
      setMode('hello');
      return;
    }
    showBubble('Tap me!', 6000);
    timer.current = setTimeout(step, 3600); // let the peek-in finish first
    const onTouch = () => wake();
    window.addEventListener('pointerdown', onTouch, { passive: true });
    window.addEventListener('keydown', onTouch);
    return () => {
      clearTimer();
      if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
      window.removeEventListener('pointerdown', onTouch);
      window.removeEventListener('keydown', onTouch);
    };
  }, [step, wake, showBubble]);

  const onTap = () => {
    lastTouch.current = Date.now();
    const wasAsleep = asleep.current;
    if (wasAsleep) asleep.current = false;
    setBubble(null);
    const spoke = playSparkVoice('hello');
    if (!spoke) {
      // voice is off: a happy hop instead
      clearTimer();
      last.current = 'jump';
      setMode('jump');
      timer.current = setTimeout(step, 2600);
    } else {
      // keep the playlist running after he has finished talking
      clearTimer();
      timer.current = setTimeout(step, 3600);
    }
  };

  const shown: SparkMode = talking ? 'talk' : mode;

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      {bubble && (
        <div
          style={{
            position: 'absolute',
            right: '100%',
            top: 2,
            marginRight: 4,
            background: '#fff',
            border: '3px solid #FFD63A',
            borderRadius: 14,
            padding: '3px 10px',
            fontFamily: "'Bubblegum One', cursive",
            fontSize: 13,
            color: '#6A2CFF',
            whiteSpace: 'nowrap',
            boxShadow: '0 3px 0 rgba(0,0,0,.12)',
            pointerEvents: 'none',
          }}
        >
          {bubble}
        </div>
      )}
      <button
        onClick={onTap}
        aria-label="Tap Spark to say hello"
        style={{ display: 'block', background: 'none', border: 'none', padding: 0, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}
      >
        <SparkMascot mode={shown} className={className} />
      </button>
    </div>
  );
};

export default SparkTapButton;
