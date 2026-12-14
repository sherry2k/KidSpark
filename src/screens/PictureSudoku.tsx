import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SparkResult from '../components/SparkResult';
import SparkMascot, { SparkMode } from '../components/SparkMascot';
import { playClick, playCorrect, playWrong, playComplete } from '../utils/sounds';
import { playSparkVoice } from '../utils/sparkVoice';
import { isWinter } from '../components/WinterDecor';

/**
 * Picture Sudoku (Puzzle hub)
 *
 * A small grid and a few pictures. Every picture must appear exactly once in
 * every row and every column (and, on the 4x4 board, in every 2x2 box).
 * The child picks a picture from the bar, then taps an empty square.
 *
 *  - right picture  -> it stays, with a little pop
 *  - wrong picture  -> the square shakes red and the picture goes away again,
 *                      with a line saying why ("already in this row")
 *  - Hint           -> fills one square for them (counts like a mistake)
 *
 * Every puzzle is made on the spot (so there is no list to run out) and has
 * exactly one answer, so a wrong picture is always really wrong.
 *
 * Age fit (profile.difficulty): easy starts on the 3x3 board, medium and hard
 * on the 4x4 board (hard leaves more squares empty). The child can switch.
 *
 * Spacing is inline on purpose (the phone CSS reset zeroes Tailwind
 * margin/padding utilities).
 */

interface Props {
  onWin: (stars: number) => void;
  onExit: () => void;
  level?: string;
}

const FONT = "'Fredoka', ui-rounded, system-ui, sans-serif";
const BUBBLE = "'Bubblegum One', cursive";

/* ---------------- the pictures (emoji at Unicode 11 or older) ---------------- */

const PICTURE_SETS: string[][] = [
  ['🐶', '🐱', '🐸', '🐰'],
  ['🍎', '🍌', '🍇', '🍓'],
  ['🚗', '🚌', '🚲', '🚆'],
  ['⭐', '🌙', '☀️', '☁️'],
  ['🌸', '🌻', '🌳', '🍄'],
  ['🐟', '🐢', '🐙', '🐬'],
];

/** a light phone buzz (silently ignored where unsupported) */
const buzz = (kind: 'tick' | 'soft' | 'oops' | 'success') => {
  try {
    const ms = { tick: 8, soft: 14, oops: [30, 40, 30], success: [20, 30, 20, 30, 40] }[kind];
    navigator.vibrate?.(ms as number | number[]);
  } catch { /* no vibration here */ }
};
const POP = { type: 'spring' as const, stiffness: 420, damping: 18 };

/** one picture, drawn as a text emoji */
const Pic: React.FC<{ icon: string; size: number }> = ({ icon, size }) => (
  <span role="img" aria-label={icon} style={{ fontSize: size, lineHeight: 1, display: 'block' }}>{icon}</span>
);

/** winter (15 Nov - 15 Feb): these sets show up more often than the normal ones */
const WINTER_SETS: string[][] = [
  ['⛄', '🐧', '🧤', '❄️'],
  ['🧣', '🎿', '☕', '🌲'],
  ['🧥', '🧣', '🧤', '🧦'],
];

/* ---------------- puzzle making ---------------- */

type Grid = number[][]; // value 0..n-1, or -1 for an empty square

const shuffle = <T,>(a: T[]): T[] => {
  const c = [...a];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
};

/** the box a square is in (only the 4x4 board has boxes) */
const boxOf = (n: number, r: number, c: number) => (n === 4 ? Math.floor(r / 2) * 2 + Math.floor(c / 2) : -1);

const conflicts = (g: Grid, n: number, r: number, c: number, v: number): 'row' | 'column' | 'box' | null => {
  for (let i = 0; i < n; i++) {
    if (i !== c && g[r][i] === v) return 'row';
    if (i !== r && g[i][c] === v) return 'column';
  }
  if (n === 4) {
    const br = Math.floor(r / 2) * 2;
    const bc = Math.floor(c / 2) * 2;
    for (let i = br; i < br + 2; i++) {
      for (let j = bc; j < bc + 2; j++) {
        if ((i !== r || j !== c) && g[i][j] === v) return 'box';
      }
    }
  }
  return null;
};

/** how many ways can this grid be finished? (stops counting at `limit`) */
const countSolutions = (g: Grid, n: number, limit = 2): number => {
  let found = 0;
  const work = g.map((row) => [...row]);
  const go = () => {
    if (found >= limit) return;
    let br = -1;
    let bc = -1;
    let best: number[] = [];
    for (let r = 0; r < n && br === -1; r++) {
      for (let c = 0; c < n; c++) {
        if (work[r][c] === -1) {
          const opts: number[] = [];
          for (let v = 0; v < n; v++) if (!conflicts(work, n, r, c, v)) opts.push(v);
          if (br === -1 || opts.length < best.length) {
            br = r;
            bc = c;
            best = opts;
          }
        }
      }
    }
    if (br === -1) {
      found++;
      return;
    }
    for (const v of best) {
      work[br][bc] = v;
      go();
      work[br][bc] = -1;
      if (found >= limit) return;
    }
  };
  go();
  return found;
};

/** a full, correct board in a random look */
const makeSolution = (n: number): Grid => {
  const base: Grid =
    n === 3
      ? [[0, 1, 2], [1, 2, 0], [2, 0, 1]]
      : [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]];

  /* new order of the rows / columns that keeps the board correct */
  const order = (): number[] => {
    if (n === 3) return shuffle([0, 1, 2]);
    const bands = shuffle([0, 1]);
    return bands.flatMap((b) => shuffle([b * 2, b * 2 + 1]));
  };
  const rows = order();
  const cols = order();
  const sym = shuffle(Array.from({ length: n }, (_, i) => i));
  const flip = Math.random() < 0.5;

  const out: Grid = rows.map((r) => cols.map((c) => sym[base[r][c]]));
  return flip ? out[0].map((_, c) => out.map((row) => row[c])) : out;
};

/** a puzzle with exactly one answer and (about) this many empty squares */
const makePuzzle = (n: number, blanks: number): { solution: Grid; start: Grid } => {
  const solution = makeSolution(n);
  const start: Grid = solution.map((row) => [...row]);
  const cells = shuffle(Array.from({ length: n * n }, (_, i) => i));
  let removed = 0;
  for (const i of cells) {
    if (removed >= blanks) break;
    const r = Math.floor(i / n);
    const c = i % n;
    const keep = start[r][c];
    start[r][c] = -1;
    if (countSolutions(start, n) === 1) removed++;
    else start[r][c] = keep;
  }
  return { solution, start };
};

/* ---------------- settings ---------------- */

const levelOf = (level?: string) => String(level ?? 'medium');

/** (board size, empty squares) for each age level */
const SETTINGS: Record<string, { n: 3 | 4; blanks: number }> = {
  easy: { n: 3, blanks: 4 },
  medium: { n: 4, blanks: 6 },
  hard: { n: 4, blanks: 9 },
};

const boardsFor = (n: number) => (n === 3 ? 3 : 2);
const starsFor = (penalty: number) => (penalty <= 2 ? 3 : penalty <= 6 ? 2 : 1);

const reasonText = (why: 'row' | 'column' | 'box' | null) =>
  why === 'row'
    ? 'That picture is already in this row ↔️'
    : why === 'column'
      ? 'That picture is already in this column ↕️'
      : why === 'box'
        ? 'That picture is already in this box 🔲'
        : 'Not there! Try another square 🤔';

/* ---------------- the win card ---------------- */

const WinCard: React.FC<{ stars: number; onAgain: () => void; onMenu: () => void }> = ({ stars, onAgain, onMenu }) => (
  <div className="flex-1 overflow-y-auto" style={{ padding: '0 20px 32px' }}>
    <div className="max-w-md mx-auto text-center">
      <SparkResult stars={stars} />
      <motion.p
        className="font-bold text-gray-800"
        style={{ fontFamily: BUBBLE, fontSize: 26, marginTop: 12 }}
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        Sudoku star! 🎉
      </motion.p>
      <div className="flex justify-center" style={{ gap: 4, marginTop: 8 }}>
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            style={{ fontSize: 36, opacity: i < stars ? 1 : 0.2 }}
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.15 + i * 0.14, type: 'spring' }}
          >
            ⭐
          </motion.span>
        ))}
      </div>
      <div className="bg-white/90 border-4 border-white text-left" style={{ marginTop: 16, borderRadius: 16, padding: 12 }}>
        <p style={{ fontSize: 11, fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 4 }}>For grown-ups</p>
        <p style={{ fontSize: 14, fontWeight: 600, color: '#4B5563' }}>Logical thinking · ruling things out · rows and columns</p>
      </div>
      <div className="flex justify-center" style={{ gap: 12, marginTop: 20 }}>
        <motion.button
          onClick={onAgain}
          className="bg-white text-gray-700 font-bold border-4 border-white"
          style={{ borderRadius: 16, padding: '14px 24px', boxShadow: '0 5px 0 rgba(0,0,0,.12)', fontFamily: BUBBLE }}
          whileTap={{ scale: 0.95, y: 3 }}
        >
          🔄 Again
        </motion.button>
        <motion.button
          onClick={onMenu}
          className="text-white font-bold border-4 border-white"
          style={{ borderRadius: 16, padding: '14px 24px', background: 'linear-gradient(135deg,#8B5CF6,#6366F1)', boxShadow: '0 5px 0 #4C1D95', fontFamily: BUBBLE }}
          whileTap={{ scale: 0.95, y: 3 }}
        >
          🧩 More puzzles
        </motion.button>
      </div>
    </div>
  </div>
);

/* ================================================================== */
/* The game                                                            */
/* ================================================================== */

const PictureSudoku: React.FC<Props> = ({ onWin, onExit, level }) => {
  const preset = SETTINGS[levelOf(level)] ?? SETTINGS.medium;
  const [n, setN] = useState<3 | 4>(preset.n);
  const [started, setStarted] = useState(false);
  const [board, setBoard] = useState(0);
  const [icons, setIcons] = useState<string[]>(PICTURE_SETS[0]);
  const [solution, setSolution] = useState<Grid>([]);
  const [given, setGiven] = useState<boolean[][]>([]);
  const [grid, setGrid] = useState<Grid>([]);
  const [brush, setBrush] = useState<number | null>(null);
  const [wrong, setWrong] = useState<{ r: number; c: number; v: number } | null>(null);
  const [popped, setPopped] = useState<string | null>(null);
  const [penalty, setPenalty] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [boardDone, setBoardDone] = useState(false);
  const [won, setWon] = useState(false);
  const timers = useRef<number[]>([]);
  const awarded = useRef(false);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  const blanksFor = (size: 3 | 4) => (size === 3 ? 4 : preset.n === 4 ? preset.blanks : 6);
  const totalBoards = boardsFor(n);

  const loadBoard = (size: 3 | 4) => {
    const { solution: sol, start } = makePuzzle(size, blanksFor(size));
    setSolution(sol);
    setGrid(start);
    setGiven(start.map((row) => row.map((v) => v !== -1)));
    /* in winter, 2 of every 3 boards use a winter set */
    const pool = isWinter() ? [...WINTER_SETS, ...WINTER_SETS, ...PICTURE_SETS.slice(0, 3)] : PICTURE_SETS;
    setIcons(shuffle(pool[Math.floor(Math.random() * pool.length)]).slice(0, size));
    setBrush(null);
    setWrong(null);
    setMessage(null);
    setBoardDone(false);
  };

  const start = () => {
    playClick();
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setStarted(true);
    setBoard(0);
    setPenalty(0);
    setWon(false);
    awarded.current = false;
    loadBoard(n);
  };

  const finishBoard = (nextGrid: Grid) => {
    if (nextGrid.some((row) => row.some((v) => v === -1))) return;
    setBoardDone(true);
    playComplete();
    buzz('success');
    if (Math.random() < 0.5) playSparkVoice('correct');
    later(() => {
      if (board + 1 >= totalBoards) {
        setWon(true);
        if (!awarded.current) {
          awarded.current = true;
          onWin(starsFor(penalty));
        }
      } else {
        setBoard(board + 1);
        loadBoard(n);
      }
    }, 1500);
  };

  const place = (r: number, c: number) => {
    if (boardDone || given[r][c] || grid[r][c] !== -1 || wrong) return;
    if (brush === null) {
      setMessage('Pick a picture first 👇');
      buzz('tick');
      return;
    }
    if (solution[r][c] === brush) {
      playCorrect();
      buzz('soft');
      const next = grid.map((row) => [...row]);
      next[r][c] = brush;
      setGrid(next);
      setMessage(null);
      setPopped(`${r}-${c}`);
      later(() => setPopped(null), 450);
      finishBoard(next);
    } else {
      playWrong();
      buzz('oops');
      playSparkVoice('wrong');
      setPenalty((p) => p + 1);
      setWrong({ r, c, v: brush });
      setMessage(reasonText(conflicts(grid, n, r, c, brush)));
      later(() => {
        setWrong(null);
      }, 900);
      later(() => setMessage(null), 2800);
    }
  };

  /** fill one empty square for the child, preferring one that has only one possible picture */
  const hint = () => {
    if (boardDone || wrong) return;
    playClick();
    playSparkVoice('hint');
    const empties: { r: number; c: number; opts: number }[] = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c] === -1) {
          let opts = 0;
          for (let v = 0; v < n; v++) if (!conflicts(grid, n, r, c, v)) opts++;
          empties.push({ r, c, opts });
        }
      }
    }
    if (!empties.length) return;
    empties.sort((a, b) => a.opts - b.opts);
    const pick = empties[0];
    const next = grid.map((row) => [...row]);
    next[pick.r][pick.c] = solution[pick.r][pick.c];
    setGrid(next);
    setPenalty((p) => p + 1);
    setMessage('Here is one for you! 💡');
    setPopped(`${pick.r}-${pick.c}`);
    later(() => setPopped(null), 450);
    later(() => setMessage(null), 2200);
    finishBoard(next);
  };

  /* how many of each picture are still to place */
  const left = useMemo(() => {
    const counts = Array.from({ length: n }, () => n);
    grid.forEach((row) => row.forEach((v) => v >= 0 && counts[v]--));
    return counts;
  }, [grid, n]);

  /* ---------------- intro ---------------- */
  if (!started) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center" style={{ padding: '0 24px 32px' }}>
        <div className="flex justify-center" style={{ gap: 8, fontSize: 44 }}>
          {['🐶', '🐱', '🐸'].map((e, i) => (
            <motion.span key={e} animate={{ y: [0, -8, 0] }} transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.25 }}>
              {e}
            </motion.span>
          ))}
        </div>
        <h2 className="font-bold text-gray-800" style={{ fontFamily: BUBBLE, fontSize: 26, marginTop: 10 }}>
          Picture Sudoku
        </h2>
        <p className="text-gray-600" style={{ fontFamily: FONT, fontSize: 16, marginTop: 6, maxWidth: 280 }}>
          Every picture must be in each row and each column <b>once</b>.
        </p>

        <div className="flex justify-center" style={{ gap: 10, marginTop: 16 }}>
          {([3, 4] as const).map((s) => (
            <motion.button
              key={s}
              onClick={() => { playClick(); buzz('tick'); setN(s); }}
              className={`font-bold border-4 border-white ${n === s ? 'bg-purple-500 text-white' : 'bg-white text-gray-600'}`}
              style={{ borderRadius: 16, padding: '8px 18px', fontSize: 15, boxShadow: '0 4px 0 rgba(0,0,0,.12)', fontFamily: BUBBLE }}
              whileTap={{ scale: 0.93, y: 2 }}
            >
              {s}×{s} {s === 3 ? '⭐⭐' : '⭐⭐⭐'}
            </motion.button>
          ))}
        </div>

        <motion.button
          onClick={start}
          className="text-white font-bold border-4 border-white"
          style={{
            marginTop: 22,
            borderRadius: 24,
            padding: '16px 36px',
            background: 'linear-gradient(135deg,#34D399,#0D9488)',
            boxShadow: '0 8px 0 #0F766E',
            fontFamily: BUBBLE,
            fontSize: 20,
          }}
          whileTap={{ scale: 0.95, y: 4 }}
        >
          🚀 Start!
        </motion.button>
        <button onClick={onExit} className="text-gray-500 font-semibold underline" style={{ marginTop: 16, fontSize: 14 }}>
          ← Back to puzzles
        </button>
      </div>
    );
  }

  if (won) {
    return <WinCard stars={starsFor(penalty)} onAgain={start} onMenu={onExit} />;
  }

  if (!solution.length) return null;

  /* ---------------- the game ---------------- */
  const cell = n === 3 ? 84 : 66;
  const gap = n === 3 ? 8 : 6;
  const boxGap = n === 4 ? 8 : 0;
  const sparkMode: SparkMode = boardDone ? 'cheer' : wrong ? 'comfort' : brush !== null ? 'point' : 'think';

  return (
    <div className="flex-1 flex flex-col items-center min-h-0 overflow-y-auto" style={{ padding: '0 12px 16px' }}>
      <div className="flex" style={{ gap: 6, margin: '8px 0' }}>
        {Array.from({ length: totalBoards }, (_, i) => (
          <span key={i} className="rounded-full" style={{ width: 10, height: 10, background: i < board ? '#22C55E' : i === board ? '#F97316' : 'rgba(0,0,0,.15)' }} />
        ))}
      </div>

      <div className="relative bg-white/95 border-4 border-white" style={{ borderRadius: 26, padding: '14px 14px 16px', boxShadow: '0 8px 0 rgba(0,0,0,.10)' }}>
        <div style={{ position: 'absolute', top: -34, right: -6, width: 56 }}>
          <SparkMascot mode={sparkMode} className="w-[56px]" />
        </div>

        {/* the board */}
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${n}, ${cell}px)`, gap }}>
          {grid.map((row, r) =>
            row.map((v, c) => {
              const isGiven = given[r]?.[c];
              const isWrong = wrong && wrong.r === r && wrong.c === c;
              const shown = isWrong ? wrong!.v : v;
              const key = `${r}-${c}`;
              const boxA = boxOf(n, r, c);
              return (
                <motion.button
                  key={key}
                  onClick={() => place(r, c)}
                  aria-label={shown >= 0 ? icons[shown] : 'empty square'}
                  className="flex items-center justify-center border-4"
                  style={{
                    width: cell,
                    height: cell,
                    borderRadius: 16,
                    marginRight: n === 4 && c === 1 ? boxGap : 0,
                    marginBottom: n === 4 && r === 1 ? boxGap : 0,
                    background: isWrong ? '#FEE2E2' : isGiven ? '#EEF2FF' : v >= 0 ? '#DCFCE7' : boxA % 2 === 0 && n === 4 ? '#FFFBEB' : '#FEF3C7',
                    borderColor: isWrong ? '#EF4444' : isGiven ? '#C7D2FE' : v >= 0 ? '#86EFAC' : '#FCD34D',
                    borderStyle: shown >= 0 || isWrong ? 'solid' : 'dashed',
                    boxShadow: isGiven ? '0 4px 0 #C7D2FE' : v >= 0 ? '0 4px 0 #86EFAC' : 'none',
                  }}
                  animate={
                    isWrong
                      ? { x: [0, -6, 6, -5, 5, 0], transition: { duration: 0.4 } }
                      : popped === key
                        ? { scale: [1, 1.18, 1], transition: { duration: 0.35 } }
                        : { x: 0, scale: 1 }
                  }
                  whileTap={!isGiven && v < 0 && !boardDone ? { scale: 0.94 } : {}}
                >
                  {shown >= 0 && <Pic icon={icons[shown]} size={cell * 0.58} />}
                </motion.button>
              );
            }),
          )}
        </div>

        <div style={{ minHeight: 40, marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <AnimatePresence mode="wait">
            <motion.p
              key={message ?? (boardDone ? 'done' : brush === null ? 'pick' : 'tap')}
              className="text-center font-bold"
              style={{
                fontFamily: FONT,
                fontSize: 14,
                color: message && wrong ? '#B45309' : boardDone ? '#15803D' : '#6B7280',
                maxWidth: 270,
                lineHeight: 1.2,
              }}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              {message ?? (boardDone ? 'You did it! 🌟' : brush === null ? '👇 Pick a picture, then tap an empty square' : '👆 Now tap an empty square')}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* the pictures to choose from */}
      <div className="flex justify-center" style={{ gap: 10, marginTop: 14 }}>
        {icons.map((ic, i) => {
          const used = left[i] <= 0;
          const on = brush === i;
          return (
            <motion.button
              key={ic}
              onClick={() => { if (!boardDone && !used) { playClick(); buzz('tick'); setBrush(on ? null : i); } }}
              aria-label={ic}
              className="relative flex items-center justify-center border-4"
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                background: on ? '#FEF08A' : '#fff',
                borderColor: on ? '#F59E0B' : '#fff',
                boxShadow: on ? '0 6px 0 #B45309' : '0 5px 0 rgba(0,0,0,.14)',
                opacity: used ? 0.3 : 1,
              }}
              animate={{ y: on ? -6 : 0 }}
              transition={POP}
              whileTap={!used ? { scale: 0.92 } : {}}
            >
              <Pic icon={ic} size={36} />
              {!used && (
                <span
                  className="absolute flex items-center justify-center text-white font-bold"
                  style={{ top: -8, right: -8, width: 22, height: 22, borderRadius: 11, background: '#6366F1', fontSize: 12, border: '2px solid #fff', fontFamily: FONT }}
                >
                  {left[i]}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      <motion.button
        onClick={hint}
        className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white font-bold border-4 border-white"
        style={{ marginTop: 16, borderRadius: 999, padding: '9px 20px', fontSize: 15, boxShadow: '0 4px 0 #B45309, 0 6px 15px rgba(0,0,0,0.15)', fontFamily: BUBBLE }}
        whileTap={{ scale: 0.95, y: 3 }}
      >
        💡 Hint
      </motion.button>
    </div>
  );
};

export default PictureSudoku;
