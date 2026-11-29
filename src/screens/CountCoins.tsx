import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GameBackground } from '../components/Background';
import Navigation from '../components/Navigation';
import SparkMascot from '../components/SparkMascot';
import { GameProgress } from '../store/gameStore';
import { Band } from '../data/mathModes';
import { buzz, speak, stopSpeaking, POP } from '../utils/kidJuice';
import { playClick, playCorrect, playWrong, playComplete } from '../utils/sounds';

/**
 * CountCoins — "Count the coins"
 *
 * Eight rounds that alternate between two kinds of question:
 *
 *   COUNT  A handful of coins is shown (biggest first). "How much money is
 *          this?" The child picks the total from four answers. A wrong answer
 *          is crossed out and they try again. "Count with me" walks along the
 *          coins out loud: 5 ... 7 ... 8.
 *
 *   PAY    A price tag shows an amount. The child taps coins from the tray into
 *          the purse until the purse holds exactly that amount. Tapping a coin
 *          in the purse takes it back out. Going over the amount shakes the
 *          purse and counts as a mistake.
 *
 *   easy   coins 1, 2, 5     totals up to 10   2–3 coins
 *   medium coins 1, 2, 5, 10 totals up to 20   3–4 coins
 *   hard   coins 1, 2, 5, 10 totals up to 50   4–6 coins
 *
 * The coins carry NO currency sign on purpose: the app is used all over the
 * world, so they are simply "1, 2, 5 and 10" coins, drawn in bronze, silver,
 * gold and gold-with-silver-middle so a child can tell them apart by colour
 * too. They are drawn as SVG, so they never depend on a font or an emoji.
 *
 * A round counts as "right" only when it was finished without a wrong answer,
 * so the stars still mean something. Props match the other Math games
 * (MissingNumbers, SkipCounting, NumberBonds, ClockTime, NumberOrder).
 *
 * NOTE: spacing is done with inline styles / gap on purpose — on phones the
 * global `* { margin:0; padding:0 }` rule in index.css overrides Tailwind
 * margin/padding utilities.
 */

interface CountCoinsProps {
  defaultBand: Band;
  progress: GameProgress;
  onBack: () => void;
  onAnswer: (correct: boolean) => void;
  onComplete: (stars: number) => void;
}

const TOTAL = 8;
const NUM = "'Fredoka', ui-rounded, system-ui, sans-serif";
const NAVY = '#1E2A4A';
const OPTION_COLORS = ['#A855F7', '#EC4899', '#2F9BF0', '#22C55E'];

type Denom = 1 | 2 | 5 | 10;

/* ------------------------------------------------------------------ */
/* Questions                                                           */
/* ------------------------------------------------------------------ */

interface CountQ {
  kind: 'count';
  coins: Denom[]; // shown biggest first
  total: number;
  options: number[];
  key: string;
}

interface PayQ {
  kind: 'pay';
  target: number;
  tray: Denom[];
  key: string;
}

type Q = CountQ | PayQ;

const rand = (n: number) => Math.floor(Math.random() * n);

const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const sum = (c: number[]) => c.reduce((a, b) => a + b, 0);

interface Settings {
  tray: Denom[];
  minCoins: number;
  maxCoins: number;
  maxTotal: number;
  minTarget: number;
}

const settings = (band: Band): Settings =>
  band === 'easy'
    ? { tray: [1, 2, 5], minCoins: 2, maxCoins: 3, maxTotal: 10, minTarget: 3 }
    : band === 'medium'
    ? { tray: [1, 2, 5, 10], minCoins: 3, maxCoins: 4, maxTotal: 20, minTarget: 6 }
    : { tray: [1, 2, 5, 10], minCoins: 4, maxCoins: 6, maxTotal: 50, minTarget: 11 };

const makeCount = (band: Band, prevKey: string | null): CountQ => {
  const s = settings(band);
  for (let guard = 0; guard < 200; guard++) {
    const n = s.minCoins + rand(s.maxCoins - s.minCoins + 1);
    const coins: Denom[] = [];
    for (let i = 0; i < n; i++) coins.push(s.tray[rand(s.tray.length)]);
    coins.sort((a, b) => b - a);
    const total = sum(coins);
    if (total > s.maxTotal || total < 3) continue;
    // medium and hard: at least two different coins, so it is not just "count the same coin"
    if (band !== 'easy' && new Set(coins).size < 2) continue;
    const key = `c:${coins.join(',')}`;
    if (key === prevKey) continue;

    // wrong answers a child could really make: off by one or two, the NUMBER of coins,
    // or forgetting / doubling a coin
    const pool = new Set<number>([total + 1, total - 1, total + 2, total - 2, n, total + coins[0], total - coins[coins.length - 1]]);
    if (band !== 'easy') {
      pool.add(total + 10);
      pool.add(total - 10);
      pool.add(total + 5);
      pool.add(total - 5);
    }
    pool.delete(total);
    let wrong = shuffle([...pool].filter((v) => v >= 1 && v <= s.maxTotal + 10));
    let fill = 3;
    while (wrong.length < 3) wrong.push(total + fill++);
    wrong = wrong.slice(0, 3);
    return { kind: 'count', coins, total, options: shuffle([total, ...wrong]), key };
  }
  // very unlikely fallback
  return { kind: 'count', coins: [5, 2, 1], total: 8, options: shuffle([8, 7, 9, 3]), key: 'c:fallback' };
};

const makePay = (band: Band, prevKey: string | null): PayQ => {
  const s = settings(band);
  for (let guard = 0; guard < 100; guard++) {
    const target = s.minTarget + rand(s.maxTotal - s.minTarget + 1);
    // never a single coin: the child has to put coins together
    if ((s.tray as number[]).includes(target)) continue;
    const key = `p:${target}`;
    if (key === prevKey) continue;
    return { kind: 'pay', target, tray: s.tray, key };
  }
  return { kind: 'pay', target: s.minTarget + 1, tray: s.tray, key: 'p:fallback' };
};

/** rounds alternate: count, pay, count, pay ... */
const makeQuestion = (band: Band, index: number, prevKey: string | null): Q =>
  index % 2 === 0 ? makeCount(band, prevKey) : makePay(band, prevKey);

/** the coin a child should add next to reach the target without going over */
const nextHintCoin = (target: number, have: number, tray: Denom[]): Denom => {
  const need = target - have;
  const fits = [...tray].filter((d) => d <= need).sort((a, b) => b - a);
  return (fits[0] ?? tray[0]) as Denom;
};

/* ------------------------------------------------------------------ */
/* A coin, drawn as SVG                                                */
/* ------------------------------------------------------------------ */

const COIN: Record<Denom, { face: string; rim: string; ink: string; scale: number; inner?: { face: string; rim: string } }> = {
  1: { face: '#EBA46B', rim: '#A5612C', ink: '#6A3812', scale: 0.82 },
  2: { face: '#DDE2EA', rim: '#8A93A3', ink: '#46505F', scale: 0.9 },
  5: { face: '#FFD84D', rim: '#C99A12', ink: '#7A5200', scale: 0.98 },
  10: { face: '#FFD84D', rim: '#C99A12', ink: '#5B6475', scale: 1.06, inner: { face: '#E4E8EF', rim: '#9AA3B2' } },
};

const Coin: React.FC<{ value: Denom; size: number; lit?: boolean }> = ({ value, size, lit }) => {
  const c = COIN[value];
  const px = size * c.scale;
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`${value} coin`}
      style={{
        display: 'block',
        filter: lit ? 'drop-shadow(0 0 7px #FDE047) drop-shadow(0 0 3px #FACC15)' : 'drop-shadow(0 3px 2px rgba(0,0,0,.22))',
      }}
    >
      <circle cx="50" cy="50" r="47" fill={c.rim} />
      <circle cx="50" cy="50" r="41" fill={c.face} />
      {c.inner && (
        <>
          <circle cx="50" cy="50" r="30" fill={c.inner.rim} />
          <circle cx="50" cy="50" r="27" fill={c.inner.face} />
        </>
      )}
      <path d="M20 40 A33 33 0 0 1 46 17" stroke="#fff" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" fill="none" />
      <text
        x="50"
        y="50"
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily={NUM}
        fontWeight={700}
        fontSize={value === 10 ? 34 : 46}
        fill={c.ink}
      >
        {value}
      </text>
    </svg>
  );
};

/* ================================================================== */
/* The game                                                            */
/* ================================================================== */

const CountCoins: React.FC<CountCoinsProps> = ({ defaultBand, progress, onBack, onAnswer, onComplete }) => {
  const [q, setQ] = useState<Q>(() => makeQuestion(defaultBand, 0, null));
  const [qIndex, setQIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; kind: 'good' | 'oops' | 'hint' } | null>(null);
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState(false);
  const awarded = useRef(false);

  // COUNT state
  const [crossed, setCrossed] = useState<number[]>([]);
  const [shakeOpt, setShakeOpt] = useState<number | null>(null);
  const [litCoin, setLitCoin] = useState<number | null>(null); // coin being counted in "Count with me"
  const [running, setRunning] = useState<number | null>(null);
  const [counting, setCounting] = useState(false);

  // PAY state
  const [purse, setPurse] = useState<{ id: number; d: Denom }[]>([]);
  const coinId = useRef(0);
  const [shakePurse, setShakePurse] = useState(false);
  const [hintOn, setHintOn] = useState(false);

  /* every pending timeout lives here, so leaving the game cancels them all */
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  };

  const instruction = (x: Q) => (x.kind === 'count' ? 'How much money is this?' : `Pay exactly ${x.target}. Tap the coins!`);

  useEffect(() => {
    speak(instruction(q));
    return () => {
      clearTimers();
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const purseTotal = sum(purse.map((p) => p.d));

  const resetRoundState = () => {
    setMistakes(0);
    setCrossed([]);
    setShakeOpt(null);
    setLitCoin(null);
    setRunning(null);
    setCounting(false);
    setPurse([]);
    setShakePurse(false);
    setHintOn(false);
    setFeedback(null);
    setLocked(false);
  };

  const restart = () => {
    clearTimers();
    stopSpeaking();
    playClick();
    buzz('tick');
    const nq = makeQuestion(defaultBand, 0, null);
    setQ(nq);
    setQIndex(0);
    resetRoundState();
    setScore(0);
    scoreRef.current = 0;
    setStreak(0);
    setDone(false);
    awarded.current = false;
    later(() => speak(instruction(nq)), 300);
  };

  const nextQuestion = () => {
    if (qIndex + 1 >= TOTAL) {
      setDone(true);
      playComplete();
      buzz('success');
      if (!awarded.current) {
        awarded.current = true;
        const s = scoreRef.current;
        onComplete(s >= TOTAL * 0.8 ? 3 : s >= TOTAL * 0.5 ? 2 : 1);
      }
      return;
    }
    const nq = makeQuestion(defaultBand, qIndex + 1, q.key);
    setQIndex((i) => i + 1);
    setQ(nq);
    resetRoundState();
    later(() => speak(instruction(nq)), 450);
  };

  const finishRound = (clean: boolean, praise: string, plain: string) => {
    setLocked(true);
    setHintOn(false);
    setCounting(false);
    onAnswer(clean);
    if (clean) {
      playCorrect();
      buzz('soft');
      setScore((s) => s + 1);
      scoreRef.current += 1;
      const st = streak + 1;
      setStreak(st);
      setFeedback({ text: st >= 3 ? `${st} in a row! 🔥 ${praise}` : `🎉 ${praise}`, kind: 'good' });
      speak(praise);
      later(nextQuestion, 1800);
    } else {
      playComplete();
      buzz('soft');
      setStreak(0);
      setFeedback({ text: `Well done! ${plain}`, kind: 'oops' });
      speak(`Well done! ${plain}`);
      later(nextQuestion, 2600);
    }
  };

  /* ---------------- COUNT: answers ---------------- */
  const pickOption = (n: number) => {
    if (locked || done || q.kind !== 'count' || crossed.includes(n)) return;
    if (n === q.total) {
      playClick();
      buzz('tick');
      finishRound(mistakes === 0, `${q.total}! You counted it!`, `It is ${q.total}.`);
    } else {
      playWrong();
      buzz('oops');
      setMistakes((m) => m + 1);
      setStreak(0);
      setCrossed((c) => [...c, n]);
      setShakeOpt(n);
      later(() => setShakeOpt(null), 420);
      const text = 'Not quite. Count the coins again!';
      setFeedback({ text: `🤔 ${text}`, kind: 'hint' });
      speak(text);
    }
  };

  /** "Count with me": light each coin in turn and say the running total */
  const countWithMe = () => {
    if (locked || counting || q.kind !== 'count') return;
    playClick();
    buzz('tick');
    setCounting(true);
    setFeedback(null);
    const coins = q.coins;
    let run = 0;
    speak('Start with the biggest coins.');
    coins.forEach((c, i) => {
      later(() => {
        run += c;
        setLitCoin(i);
        setRunning(run);
        speak(String(run));
        buzz('tick');
      }, 1500 + i * 950);
    });
    later(() => {
      setLitCoin(null);
      setCounting(false);
    }, 1500 + coins.length * 950 + 500);
  };

  /* ---------------- PAY: coins ---------------- */
  const addCoin = (d: Denom) => {
    if (locked || done || q.kind !== 'pay') return;
    if (purse.length >= 14) {
      setFeedback({ text: '👛 The purse is full! Take a coin out.', kind: 'hint' });
      return;
    }
    playClick();
    buzz('tick');
    coinId.current += 1;
    const np = [...purse, { id: coinId.current, d }];
    const total = sum(np.map((p) => p.d));
    setPurse(np);
    setHintOn(false);
    setFeedback(null);
    speak(String(total));
    if (total === q.target) {
      finishRound(mistakes === 0, `Exactly ${q.target}! You paid it!`, `${q.target} exactly.`);
    } else if (total > q.target) {
      playWrong();
      buzz('oops');
      setMistakes((m) => m + 1);
      setStreak(0);
      setShakePurse(true);
      later(() => setShakePurse(false), 420);
      const text = `That is ${total}, too much! Tap a coin to take it out.`;
      setFeedback({ text: `🤔 ${text}`, kind: 'hint' });
      later(() => speak(`That is too much! Take a coin out.`), 350);
    }
  };

  const removeCoin = (id: number) => {
    if (locked || done || q.kind !== 'pay') return;
    playClick();
    buzz('tick');
    const np = purse.filter((p) => p.id !== id);
    setPurse(np);
    setHintOn(false);
    setFeedback(null);
    speak(String(sum(np.map((p) => p.d))));
  };

  const payHint = () => {
    if (locked || hintOn || q.kind !== 'pay') return;
    playClick();
    buzz('tick');
    if (purseTotal > q.target) {
      setFeedback({ text: '💡 Tap a coin in the purse to take it out.', kind: 'hint' });
      speak('Tap a coin in the purse to take it out.');
      return;
    }
    setHintOn(true);
    const need = q.target - purseTotal;
    const text = `You need ${need} more. Try the glowing coin!`;
    setFeedback({ text: `💡 ${text}`, kind: 'hint' });
    speak(text);
  };

  /* ---------------- result ---------------- */
  if (done) {
    const stars = score >= TOTAL * 0.8 ? 3 : score >= TOTAL * 0.5 ? 2 : 1;
    return (
      <GameBackground variant="game">
        <div className="h-full flex flex-col overflow-x-hidden">
          <Navigation title="💰 Count the Coins" onBack={() => { playClick(); stopSpeaking(); onBack(); }} stars={progress.stars} />
          <div className="flex-1 overflow-y-auto" style={{ padding: '0 20px 32px' }}>
            <div className="max-w-md mx-auto text-center">
              <div className="flex justify-center" style={{ marginTop: 16 }}>
                <SparkMascot mode={stars === 3 ? 'cheer' : 'wave'} className="w-28" />
              </div>
              <p className="text-2xl font-bold text-gray-800" style={{ fontFamily: NUM, marginTop: 8 }}>
                {stars === 3 ? 'Coin counting star!' : 'Good work!'} 🎉
              </p>

              <div
                className="inline-flex items-baseline gap-1 bg-white border-4 border-white rounded-2xl"
                style={{ marginTop: 12, padding: '12px 24px', boxShadow: '0 5px 0 rgba(0,0,0,.12)' }}
              >
                <span style={{ fontFamily: NUM, fontWeight: 700, fontSize: 44, lineHeight: 1, color: '#D97706' }}>{score}</span>
                <span style={{ fontFamily: NUM, fontWeight: 700, fontSize: 22, lineHeight: 1, color: '#9CA3AF' }}>/{TOTAL}</span>
              </div>

              <div className="flex justify-center gap-1" style={{ marginTop: 12 }}>
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    className="text-4xl"
                    style={{ opacity: i < stars ? 1 : 0.2 }}
                    initial={{ scale: 0, rotate: -90 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.15 + i * 0.14, type: 'spring' }}
                  >
                    ⭐
                  </motion.span>
                ))}
              </div>

              <div className="bg-white/90 border-4 border-white rounded-2xl text-left" style={{ marginTop: 16, padding: 12 }}>
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest" style={{ marginBottom: 4 }}>
                  For grown-ups
                </p>
                <p className="text-sm text-gray-600 font-semibold">
                  Counting coins joins adding with money: start with the biggest coin, then add the rest on. Children
                  count coins up to 10, then 20, then 50, and also pay an exact amount. Try it at home with real
                  coins from your own money, such as a shop game or a piggy bank.
                </p>
              </div>

              <div className="flex gap-3 justify-center" style={{ marginTop: 20 }}>
                <motion.button
                  onClick={restart}
                  className="rounded-2xl bg-white text-gray-700 font-bold border-4 border-white"
                  style={{ padding: '16px 24px', boxShadow: '0 5px 0 rgba(0,0,0,.12)', fontFamily: NUM }}
                  whileTap={{ scale: 0.95, y: 3 }}
                >
                  🔄 Again
                </motion.button>
                <motion.button
                  onClick={() => { playClick(); stopSpeaking(); onBack(); }}
                  className="rounded-2xl text-white font-bold border-4 border-white"
                  style={{
                    padding: '16px 24px',
                    background: 'linear-gradient(135deg,#F59E0B,#D97706)',
                    boxShadow: '0 5px 0 #92400E',
                    fontFamily: NUM,
                  }}
                  whileTap={{ scale: 0.95, y: 3 }}
                >
                  🧮 New game
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </GameBackground>
    );
  }

  /* ---------------- playing ---------------- */
  const fbStyle =
    feedback?.kind === 'good'
      ? { background: 'linear-gradient(180deg,#4ADE80,#16A34A)', color: '#fff', borderColor: '#fff', boxShadow: '0 5px 0 #15803D' }
      : feedback?.kind === 'hint'
      ? { background: '#FEF9C3', color: '#854D0E', borderColor: '#FDE047', boxShadow: '0 4px 0 #FACC15' }
      : { background: '#DCFCE7', color: '#166534', borderColor: '#86EFAC', boxShadow: '0 4px 0 #22C55E' };

  const hintCoin = q.kind === 'pay' && hintOn ? nextHintCoin(q.target, purseTotal, q.tray) : null;
  const coinSize = q.kind === 'count' ? (q.coins.length >= 5 ? 50 : q.coins.length === 4 ? 58 : 68) : 38;
  const glowCorrect = q.kind === 'count' && mistakes >= 2 && !locked;

  return (
    <GameBackground variant="game">
      <div className="h-full flex flex-col overflow-x-hidden">
        <Navigation
          title="💰 Count the Coins"
          onBack={() => { playClick(); clearTimers(); stopSpeaking(); onBack(); }}
          stars={progress.stars}
          showProgress
          progress={(qIndex / TOTAL) * 100}
        />

        <div className="flex-1 flex flex-col items-center min-h-0 overflow-y-auto" style={{ padding: '0 12px 12px', gap: 10 }}>
          {/* progress + streak + kind of round */}
          <div className="flex items-center justify-between w-full" style={{ maxWidth: 384, marginTop: 4 }}>
            <div className="flex gap-1">
              {Array.from({ length: TOTAL }, (_, i) => (
                <span
                  key={i}
                  className="rounded-full"
                  style={{
                    width: 9,
                    height: 9,
                    background: i < qIndex ? '#22C55E' : i === qIndex ? '#F97316' : 'rgba(0,0,0,.14)',
                  }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2" style={{ fontFamily: NUM, fontSize: 12, fontWeight: 600, color: '#5B5675' }}>
              {streak >= 2 && <span style={{ color: '#F97316' }}>🔥 {streak}</span>}
              <span>{q.kind === 'count' ? '🔢 Count' : '👛 Pay'}</span>
            </div>
          </div>

          {/* ======================= COUNT ======================= */}
          {q.kind === 'count' && (
            <>
              <motion.div
                key={qIndex}
                className="w-full bg-white border-4 border-white flex flex-col items-center"
                style={{ maxWidth: 384, borderRadius: 28, boxShadow: '0 6px 0 rgba(0,0,0,.10)', padding: '14px 12px 14px', gap: 12 }}
                initial={{ y: -12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={POP}
              >
                <button
                  onClick={() => speak(instruction(q))}
                  style={{ fontFamily: NUM, fontWeight: 700, fontSize: 21, color: NAVY, background: 'none', border: 0, textAlign: 'center' }}
                >
                  How much money is this? <span style={{ fontSize: 15, opacity: 0.7 }}>🔊</span>
                </button>

                <div
                  className="flex w-full items-center justify-center"
                  style={{
                    gap: 8,
                    flexWrap: 'wrap',
                    padding: '14px 8px',
                    borderRadius: 20,
                    background: '#FFF7E0',
                    border: '3px dashed #F3D58A',
                    minHeight: 96,
                  }}
                >
                  {q.coins.map((c, i) => (
                    <motion.div
                      key={`${qIndex}-${i}`}
                      initial={{ scale: 0, y: 14 }}
                      animate={{ scale: litCoin === i ? 1.18 : 1, y: 0 }}
                      transition={litCoin === i ? { duration: 0.2 } : { delay: 0.08 + i * 0.07, ...POP }}
                    >
                      <Coin value={c} size={coinSize} lit={litCoin === i} />
                    </motion.div>
                  ))}
                </div>

                <div style={{ minHeight: 30, fontFamily: NUM, fontWeight: 700, fontSize: 22, color: '#D97706' }}>
                  {running !== null ? `= ${running}` : ''}
                </div>
              </motion.div>

              <div className="grid w-full" style={{ maxWidth: 384, gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {q.options.map((n, i) => {
                  const color = OPTION_COLORS[i % OPTION_COLORS.length];
                  const isCrossed = crossed.includes(n);
                  const isRight = n === q.total;
                  const showRight = locked && isRight;
                  const glow = glowCorrect && isRight;
                  return (
                    <motion.button
                      key={`${qIndex}-${n}`}
                      onClick={() => pickOption(n)}
                      disabled={isCrossed || locked}
                      aria-label={`${n}`}
                      className="flex items-center justify-center"
                      style={{
                        height: 78,
                        borderRadius: 22,
                        background: showRight ? '#DCFCE7' : '#fff',
                        border: `4px solid ${showRight ? '#22C55E' : color}`,
                        boxShadow: glow ? `0 0 0 5px #FDE047, 0 6px 0 ${color}` : `0 6px 0 ${showRight ? '#16A34A' : color}`,
                        opacity: isCrossed ? 0.3 : 1,
                      }}
                      initial={{ scale: 0, y: 18 }}
                      animate={
                        shakeOpt === n
                          ? { x: [0, -9, 9, -7, 7, 0], scale: 1, y: 0 }
                          : { x: 0, scale: glow ? [1, 1.07, 1] : 1, y: 0 }
                      }
                      transition={
                        shakeOpt === n
                          ? { duration: 0.4 }
                          : glow
                          ? { duration: 0.9, repeat: Infinity }
                          : { delay: 0.1 + i * 0.06, ...POP }
                      }
                      whileTap={isCrossed || locked ? {} : { scale: 0.94, y: 3 }}
                    >
                      <span
                        style={{
                          fontFamily: NUM,
                          fontWeight: 700,
                          fontSize: 42,
                          lineHeight: 1,
                          color: showRight ? '#16A34A' : color,
                          fontVariantNumeric: 'tabular-nums lining-nums',
                          textDecoration: isCrossed ? 'line-through' : 'none',
                        }}
                      >
                        {n}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </>
          )}

          {/* ======================= PAY ======================= */}
          {q.kind === 'pay' && (
            <>
              <motion.div
                key={qIndex}
                className="w-full bg-white border-4 border-white flex flex-col items-center"
                style={{ maxWidth: 384, borderRadius: 28, boxShadow: '0 6px 0 rgba(0,0,0,.10)', padding: '14px 12px 14px', gap: 10 }}
                initial={{ y: -12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={POP}
              >
                <button
                  onClick={() => speak(instruction(q))}
                  style={{ fontFamily: NUM, fontWeight: 700, fontSize: 21, color: NAVY, background: 'none', border: 0, textAlign: 'center' }}
                >
                  Pay exactly <span style={{ fontSize: 15, opacity: 0.7 }}>🔊</span>
                </button>

                {/* price tag */}
                <div
                  style={{
                    padding: '4px 34px',
                    borderRadius: 18,
                    background: 'linear-gradient(180deg,#FDE68A,#FBBF24)',
                    border: '4px solid #fff',
                    boxShadow: '0 5px 0 #D97706',
                  }}
                >
                  <span style={{ fontFamily: NUM, fontWeight: 700, fontSize: 52, lineHeight: 1.1, color: '#7A3E00', fontVariantNumeric: 'tabular-nums lining-nums' }}>
                    {q.target}
                  </span>
                </div>

                {/* purse */}
                <motion.div
                  className="w-full"
                  animate={shakePurse ? { x: [0, -9, 9, -7, 7, 0] } : { x: 0 }}
                  transition={{ duration: 0.4 }}
                  style={{
                    minHeight: 96,
                    borderRadius: 20,
                    background: purseTotal > q.target ? '#FEE2E2' : '#FFF7E0',
                    border: `3px dashed ${purseTotal > q.target ? '#FCA5A5' : '#F3D58A'}`,
                    padding: '8px 8px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div className="flex items-center justify-between" style={{ fontFamily: NUM, fontWeight: 600, fontSize: 12, color: '#8A6A1F' }}>
                    <span>👛 My purse</span>
                    <span style={{ fontWeight: 700, fontSize: 18, color: purseTotal > q.target ? '#DC2626' : '#D97706' }}>
                      {purseTotal} <span style={{ fontSize: 12, opacity: 0.7 }}>/ {q.target}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-center" style={{ gap: 4, flexWrap: 'wrap', minHeight: 52 }}>
                    <AnimatePresence>
                      {purse.map((c) => (
                        <motion.button
                          key={`${qIndex}-p${c.id}`}
                          onClick={() => removeCoin(c.id)}
                          aria-label={`Take out the ${c.d} coin`}
                          style={{ background: 'none', border: 0, padding: 0 }}
                          initial={{ scale: 0, y: 30 }}
                          animate={{ scale: 1, y: 0 }}
                          exit={{ scale: 0, pointerEvents: 'none' }}
                          transition={POP}
                          whileTap={{ scale: 0.9 }}
                        >
                          <Coin value={c.d} size={40} />
                        </motion.button>
                      ))}
                    </AnimatePresence>
                    {purse.length === 0 && (
                      <span style={{ fontFamily: NUM, fontWeight: 600, fontSize: 13, color: '#C9A74A' }}>Tap coins to fill the purse</span>
                    )}
                  </div>
                </motion.div>
              </motion.div>

              {/* the tray: an endless supply of each coin */}
              <div className="flex items-end justify-center w-full" style={{ maxWidth: 384, gap: 12, paddingTop: 2 }}>
                {q.tray.map((d, i) => (
                  <motion.button
                    key={`${qIndex}-t${d}`}
                    onClick={() => addCoin(d)}
                    disabled={locked}
                    aria-label={`Add a ${d} coin`}
                    style={{ background: 'none', border: 0, padding: 0 }}
                    initial={{ scale: 0, y: 18 }}
                    animate={{ scale: hintCoin === d ? [1, 1.14, 1] : 1, y: 0 }}
                    transition={hintCoin === d ? { duration: 0.9, repeat: Infinity } : { delay: 0.1 + i * 0.07, ...POP }}
                    whileTap={locked ? {} : { scale: 0.88, y: 3 }}
                  >
                    <Coin value={d} size={q.tray.length === 4 ? 72 : 84} lit={hintCoin === d} />
                  </motion.button>
                ))}
              </div>
            </>
          )}

          <p style={{ fontFamily: NUM, fontWeight: 600, fontSize: 12, color: '#5B5675', textAlign: 'center' }}>
            {q.kind === 'count' ? '👆 Add up the coins, then pick the total' : '👆 Tap a coin to add it, tap it in the purse to take it back'}
          </p>

          {/* feedback (or the help button) */}
          <div className="flex items-center justify-center" style={{ minHeight: 56 }}>
            <AnimatePresence mode="wait">
              {feedback ? (
                <motion.p
                  key={feedback.text}
                  className="font-bold text-center border-4"
                  style={{ ...fbStyle, fontFamily: NUM, fontSize: 15, borderRadius: 20, padding: '8px 16px', maxWidth: 340 }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={POP}
                >
                  {feedback.text}
                </motion.p>
              ) : (
                <motion.button
                  key="help"
                  onClick={q.kind === 'count' ? countWithMe : payHint}
                  disabled={counting}
                  className="font-bold border-4 border-white flex items-center"
                  style={{
                    gap: 8,
                    height: 46,
                    padding: '0 20px',
                    borderRadius: 23,
                    background: 'linear-gradient(180deg,#FDE047,#FBBF24)',
                    boxShadow: '0 5px 0 #D97706',
                    fontFamily: NUM,
                    fontSize: 17,
                    color: '#7A3E00',
                    opacity: counting ? 0.6 : 1,
                  }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={POP}
                  whileTap={{ scale: 0.95, y: 3 }}
                >
                  {q.kind === 'count' ? '👆 Count with me' : '💡 Need a hint?'}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </GameBackground>
  );
};

export default CountCoins;
