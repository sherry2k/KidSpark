import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GameBackground } from '../components/Background';
import Navigation from '../components/Navigation';
import Celebration, { FeedbackPopup } from '../components/Celebration';
import SparkResult from '../components/SparkResult';
import SparkMascot, { SparkMode } from '../components/SparkMascot';
import { encouragementMessages } from '../data/gameData';
import { GameProgress, PlayerProfile } from '../store/gameStore';
import { playClick, playCorrect, playComplete } from '../utils/sounds';
import { playSparkVoice } from '../utils/sparkVoice';
import { LETTER_STROKES, wordFor, Pt } from '../data/letterPaths';

/**
 * Trace the Letter (Words hub)
 *
 * A big dotted letter with an orange numbered start dot. The child drags a
 * finger along the letter in the right order; the path fills in purple as they
 * go. Several strokes (A has 3) are done one after another. "Show me" plays a
 * little demo, "Try again" clears the letter.
 *
 * Age fit (profile.difficulty): easy = straight capitals first, medium = all
 * capitals A-Z, hard = small letters a-z. The ABC / abc switch lets the child
 * choose either at any time.
 *
 * Spacing is inline on purpose (the phone CSS reset zeroes Tailwind
 * margin/padding utilities).
 */

interface Props {
  profile?: PlayerProfile;
  progress: GameProgress;
  onBack: () => void;
  onComplete: (stars: number) => void;
}

const FONT = "'Fredoka', ui-rounded, system-ui, sans-serif";
const BUBBLE = "'Bubblegum One', cursive";
const TOTAL = 6;

/* how forgiving the tracing is, in drawing units (the letter box is 100 wide) */
const START_R = 20; // how close a finger must start to the dot
const FOLLOW_R = 13; // how close it must stay to the dotted path
const LOOK_AHEAD = 10; // how many path points a finger may jump forward in one move

const EASY_CAPS = 'ILTHEFAVXZYKNMW'.split('');
const ALL_CAPS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const EASY_SMALL = 'litvxzcou'.split('');
const ALL_SMALL = 'abcdefghijklmnopqrstuvwxyz'.split('');

type CaseMode = 'capital' | 'small';

const levelOf = (profile?: PlayerProfile): string =>
  String((profile as unknown as { difficulty?: unknown } | undefined)?.difficulty ?? 'medium');

const poolFor = (mode: CaseMode, level: string): string[] =>
  mode === 'capital' ? (level === 'easy' ? EASY_CAPS : ALL_CAPS) : level === 'easy' ? EASY_SMALL : ALL_SMALL;

const makeRound = (mode: CaseMode, level: string): string[] =>
  [...poolFor(mode, level)].sort(() => Math.random() - 0.5).slice(0, TOTAL);

/** turn a stroke into evenly spaced points we can follow */
const resample = (pts: Pt[], step = 3): Pt[] => {
  const out: Pt[] = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let d = step - carry;
    while (d <= len) {
      const t = d / len;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      d += step;
    }
    carry = len - (d - step);
  }
  const last = pts[pts.length - 1];
  const tail = out[out.length - 1];
  if (Math.hypot(last.x - tail.x, last.y - tail.y) > 0.5) out.push(last);
  return out;
};

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const pointsAttr = (pts: Pt[]) => pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');

const TraceLetter: React.FC<Props> = ({ progress, onBack, onComplete, profile }) => {
  const level = levelOf(profile);
  const [caseMode, setCaseMode] = useState<CaseMode>(level === 'hard' ? 'small' : 'capital');
  const [letters, setLetters] = useState<string[]>(() => makeRound(level === 'hard' ? 'small' : 'capital', level));
  const [index, setIndex] = useState(0);
  const [reached, setReached] = useState<number[]>([]);
  const [letterDone, setLetterDone] = useState(false);
  const [hintOn, setHintOn] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [perfect, setPerfect] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [isFinished, setIsFinished] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [wobble, setWobble] = useState(0);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef(false);
  const reachedRef = useRef<number[]>([]);
  const doneRef = useRef(false);
  const usedHintRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const letter = letters[index];
  const strokes = useMemo(() => (LETTER_STROKES[letter] ?? []).map((s) => resample(s)), [letter]);
  const info = wordFor(letter);

  /* start every letter with an empty path */
  useEffect(() => {
    const zero = strokes.map(() => 0);
    reachedRef.current = zero;
    doneRef.current = false;
    usedHintRef.current = false;
    setReached(zero);
    setLetterDone(false);
    setHintOn(false);
    setUsedHint(false);
  }, [strokes]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  /** the stroke the child is on now (first one that is not finished) */
  const currentStroke = (r: number[]) => strokes.findIndex((s, i) => r[i] < s.length - 1);

  const toSvg = (e: React.PointerEvent<SVGSVGElement>): Pt | null => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const o = pt.matrixTransform(m.inverse());
    return { x: o.x, y: o.y };
  };

  const finishLetter = useCallback(() => {
    doneRef.current = true;
    setLetterDone(true);
    setHintOn(false);
    playCorrect();
    if (Math.random() < 0.5) playSparkVoice('correct');
    const msgs = encouragementMessages.correct;
    setFeedbackMessage(msgs[Math.floor(Math.random() * msgs.length)]);
    setShowFeedback(true);
    const wasPerfect = !usedHintRef.current;
    const nextPerfect = perfect + (wasPerfect ? 1 : 0);
    setPerfect(nextPerfect);

    timer.current = setTimeout(() => {
      setShowFeedback(false);
      if (index < letters.length - 1) {
        setIndex((i) => i + 1);
      } else {
        const stars = nextPerfect >= TOTAL - 1 ? 3 : nextPerfect >= 3 ? 2 : 1;
        playComplete();
        setIsFinished(true);
        setShowCelebration(true);
        onComplete(stars);
      }
    }, 1600);
  }, [index, letters.length, onComplete, perfect]);

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (doneRef.current) return;
    const p = toSvg(e);
    if (!p) return;
    const s = currentStroke(reachedRef.current);
    if (s < 0) return;
    const wp = strokes[s];
    const r = reachedRef.current[s];
    if (dist(p, wp[r]) <= START_R) {
      dragging.current = true;
      try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* ignore */ }
    } else {
      setWobble((w) => w + 1); // the start dot gives a little wiggle: "start here"
    }
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging.current || doneRef.current) return;
    const p = toSvg(e);
    if (!p) return;
    const s = currentStroke(reachedRef.current);
    if (s < 0) return;
    const wp = strokes[s];
    const r = reachedRef.current[s];
    let best = r;
    const to = Math.min(r + LOOK_AHEAD, wp.length - 1);
    for (let i = r + 1; i <= to; i++) {
      if (dist(p, wp[i]) <= FOLLOW_R) best = i;
    }
    if (best === r) return;
    const strokeDone = best >= wp.length - 2;
    const next = reachedRef.current.slice();
    next[s] = strokeDone ? wp.length - 1 : best;
    reachedRef.current = next;
    setReached(next);
    if (strokeDone) {
      dragging.current = false;
      setHintOn(false);
      if (currentStroke(next) < 0) finishLetter();
      else playClick();
    }
  };

  const onUp = () => { dragging.current = false; };

  const tryAgain = () => {
    if (doneRef.current) return;
    playClick();
    const zero = strokes.map(() => 0);
    reachedRef.current = zero;
    setReached(zero);
  };

  const showMe = () => {
    if (doneRef.current) return;
    playClick();
    if (!hintOn) {
      usedHintRef.current = true;
      setUsedHint(true);
      playSparkVoice('hint');
    }
    setHintOn((h) => !h);
  };

  const restart = (mode: CaseMode) => {
    if (timer.current) clearTimeout(timer.current);
    setCaseMode(mode);
    setLetters(makeRound(mode, level));
    setIndex(0);
    setPerfect(0);
    setIsFinished(false);
    setShowCelebration(false);
    setShowFeedback(false);
  };

  /* ---------------- results ---------------- */
  if (isFinished) {
    const stars = perfect >= TOTAL - 1 ? 3 : perfect >= 3 ? 2 : 1;
    return (
      <GameBackground variant="game">
        <div className="h-full flex flex-col items-center justify-center" style={{ padding: '0 16px' }}>
          <Celebration show={showCelebration} message="Super Tracing!" stars={stars} />
          <motion.div
            className="bg-white/95 backdrop-blur-xl shadow-2xl max-w-md w-full text-center border-4 border-white"
            style={{ borderRadius: 28, padding: 28 }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: 'spring' }}
          >
            <SparkResult stars={stars} />
            <h2 className="font-bold text-gray-800" style={{ fontFamily: BUBBLE, fontSize: 28, marginBottom: 14 }}>
              All Letters Traced! 🎉
            </h2>
            <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white" style={{ borderRadius: 18, padding: 14, marginBottom: 18 }}>
              <p className="font-bold" style={{ fontFamily: BUBBLE, fontSize: 34 }}>
                {perfect} / {TOTAL}
              </p>
              <p style={{ fontSize: 13, opacity: 0.9, marginTop: 2 }}>Traced on your own</p>
            </div>
            <div className="grid grid-cols-2" style={{ gap: 12 }}>
              <motion.button
                onClick={() => { playClick(); onBack(); }}
                className="bg-gradient-to-r from-gray-400 to-gray-500 text-white font-bold shadow-lg border-4 border-white"
                style={{ borderRadius: 18, padding: '14px 0', boxShadow: '0 4px 0 #374151, 0 6px 15px rgba(0,0,0,0.2)', fontFamily: BUBBLE }}
                whileTap={{ scale: 0.95 }}
              >
                📝 Words
              </motion.button>
              <motion.button
                onClick={() => { playClick(); restart(caseMode); }}
                className="bg-gradient-to-r from-sky-500 to-blue-500 text-white font-bold shadow-lg border-4 border-white"
                style={{ borderRadius: 18, padding: '14px 0', boxShadow: '0 4px 0 #1E40AF, 0 6px 15px rgba(0,0,0,0.2)', fontFamily: BUBBLE }}
                whileTap={{ scale: 0.95 }}
              >
                🔄 New Letters
              </motion.button>
            </div>
          </motion.div>
        </div>
      </GameBackground>
    );
  }

  /* ---------------- the game ---------------- */
  const cur = Math.max(0, currentStroke(reached));
  const small = caseMode === 'small';
  const viewBox = small ? '0 0 100 160' : '0 0 100 130';
  const sparkMode: SparkMode = letterDone ? 'cheer' : hintOn ? 'point' : 'think';
  const hintPath = hintOn && !letterDone && strokes[cur] ? strokes[cur].filter((_, i) => i % 3 === 0) : [];

  return (
    <GameBackground variant="game">
      <div className="h-full flex flex-col">
        <Navigation
          title="✏️ Trace the Letter"
          onBack={() => { playClick(); onBack(); }}
          stars={progress.stars}
          showProgress
          progress={((index + (letterDone ? 1 : 0)) / letters.length) * 100}
        />

        <FeedbackPopup show={showFeedback} correct={true} message={feedbackMessage} />

        <div className="flex-1 overflow-y-auto" style={{ padding: '0 12px 16px' }}>
          <div className="max-w-2xl mx-auto">
            {/* score strip + case switch */}
            <div
              className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg border-4 border-white flex items-center justify-between"
              style={{ borderRadius: 18, padding: '8px 12px', marginBottom: 10 }}
            >
              <div className="text-center" style={{ flex: 1 }}>
                <p style={{ fontSize: 11, opacity: 0.9 }}>Letter</p>
                <p className="font-bold" style={{ fontFamily: BUBBLE, fontSize: 20 }}>{index + 1}/{letters.length}</p>
              </div>
              <div style={{ width: 1, height: 36, background: 'rgba(255,255,255,.35)' }} />
              <div className="flex items-center justify-center" style={{ flex: 1, gap: 8 }}>
                {(['capital', 'small'] as CaseMode[]).map((m) => (
                  <button
                    key={m}
                    onClick={() => { if (m !== caseMode) { playClick(); restart(m); } }}
                    className="font-bold"
                    style={{
                      fontFamily: BUBBLE,
                      fontSize: 16,
                      padding: '4px 12px',
                      borderRadius: 14,
                      border: '2px solid #fff',
                      background: m === caseMode ? '#fff' : 'rgba(255,255,255,.18)',
                      color: m === caseMode ? '#0F766E' : '#fff',
                    }}
                  >
                    {m === 'capital' ? 'ABC' : 'abc'}
                  </button>
                ))}
              </div>
              <div style={{ width: 1, height: 36, background: 'rgba(255,255,255,.35)' }} />
              <div className="text-center" style={{ flex: 1 }}>
                <p style={{ fontSize: 11, opacity: 0.9 }}>On my own</p>
                <p className="font-bold" style={{ fontFamily: BUBBLE, fontSize: 20 }}>⭐ {perfect}</p>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${caseMode}-${index}-${letter}`}
                className="bg-white/95 backdrop-blur-xl shadow-2xl border-4 border-white"
                style={{ borderRadius: 26, padding: '14px 14px 16px', position: 'relative' }}
                initial={{ x: 80, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -80, opacity: 0 }}
                transition={{ type: 'spring' }}
              >
                {/* Spark in the corner */}
                <div style={{ position: 'absolute', top: 6, right: 8, width: 60 }}>
                  <SparkMascot mode={sparkMode} className="w-[60px]" />
                </div>

                <h2 className="font-bold text-gray-800 text-center" style={{ fontFamily: BUBBLE, fontSize: 24, marginBottom: 2 }}>
                  Trace the letter!
                </h2>
                {info && (
                  <p className="text-center text-gray-600 font-bold" style={{ fontFamily: FONT, fontSize: 16, marginBottom: 4 }}>
                    {letter.toUpperCase()} is for {info.word} <span style={{ fontSize: 22 }}>{info.emoji}</span>
                  </p>
                )}
                <p className="text-center text-gray-500" style={{ fontFamily: FONT, fontSize: 13, marginBottom: 6 }}>
                  {letterDone ? 'You did it! 🌟' : reached[cur] === 0 ? '👆 Start at the orange dot' : '✨ Keep going along the dots'}
                </p>

                <div className="flex justify-center" style={{ minHeight: 0 }}>
                  <svg
                    ref={svgRef}
                    viewBox={viewBox}
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                    style={{
                      width: 'min(100%, 300px)',
                      height: 'auto',
                      touchAction: 'none',
                      userSelect: 'none',
                      background: 'linear-gradient(180deg,#F5F3FF,#EEF2FF)',
                      borderRadius: 20,
                      border: '3px dashed #C7D2FE',
                    }}
                  >
                    {/* writing lines */}
                    <line x1="0" x2="100" y1="15" y2="15" stroke="#C7D2FE" strokeWidth="0.8" strokeDasharray="3 3" />
                    {small && <line x1="0" x2="100" y1="55" y2="55" stroke="#DDD6FE" strokeWidth="0.8" strokeDasharray="2 3" />}
                    <line x1="0" x2="100" y1="115" y2="115" stroke="#A5B4FC" strokeWidth="1" />

                    {/* the track to follow */}
                    {strokes.map((wp, si) => (
                      <g key={`t${si}`}>
                        <polyline points={pointsAttr(wp)} fill="none" stroke="#DDD6FE" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
                        <polyline points={pointsAttr(wp)} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0.1 5" />
                      </g>
                    ))}

                    {/* what the child has traced */}
                    {strokes.map((wp, si) => (
                      <polyline
                        key={`p${si}`}
                        points={pointsAttr(wp.slice(0, (reached[si] ?? 0) + 1))}
                        fill="none"
                        stroke={letterDone ? '#22C55E' : '#7C3AED'}
                        strokeWidth="11"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity={(reached[si] ?? 0) > 0 ? 1 : 0}
                      />
                    ))}

                    {/* start dots, numbered */}
                    {!letterDone &&
                      strokes.map((wp, si) => {
                        const r = reached[si] ?? 0;
                        if (r >= wp.length - 1) return null;
                        const st = wp[r];
                        if (si === cur) {
                          return (
                            <motion.g
                              key={`s${si}-${wobble}`}
                              initial={false}
                              animate={wobble ? { x: [0, -3, 3, -2, 2, 0] } : {}}
                              transition={{ duration: 0.35 }}
                            >
                              <motion.circle
                                cx={st.x}
                                cy={st.y}
                                fill="#F97316"
                                stroke="#fff"
                                strokeWidth="2.5"
                                animate={{ r: r === 0 ? [8, 10.5, 8] : [5.5, 7, 5.5] }}
                                transition={{ duration: 1, repeat: Infinity }}
                              />
                              {r === 0 && strokes.length > 1 && (
                                <text x={st.x} y={st.y + 3.6} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff" style={{ fontFamily: FONT, pointerEvents: 'none' }}>
                                  {si + 1}
                                </text>
                              )}
                            </motion.g>
                          );
                        }
                        return (
                          <g key={`s${si}`} opacity={0.85}>
                            <circle cx={wp[0].x} cy={wp[0].y} r="6.5" fill="#A5B4FC" stroke="#fff" strokeWidth="2" />
                            <text x={wp[0].x} y={wp[0].y + 3.2} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff" style={{ fontFamily: FONT, pointerEvents: 'none' }}>
                              {si + 1}
                            </text>
                          </g>
                        );
                      })}

                    {/* "Show me" demo pen */}
                    {hintPath.length > 1 && (
                      <motion.circle
                        key={`hint-${cur}-${index}`}
                        r="7"
                        fill="#FACC15"
                        stroke="#fff"
                        strokeWidth="2.5"
                        initial={{ cx: hintPath[0].x, cy: hintPath[0].y }}
                        animate={{ cx: hintPath.map((q) => q.x), cy: hintPath.map((q) => q.y) }}
                        transition={{ duration: Math.max(1.2, hintPath.length * 0.07), ease: 'linear', repeat: Infinity, repeatDelay: 0.5 }}
                      />
                    )}
                  </svg>
                </div>

                <div className="flex justify-center" style={{ gap: 12, marginTop: 12 }}>
                  <motion.button
                    onClick={showMe}
                    className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white font-bold shadow-lg border-4 border-white"
                    style={{ borderRadius: 999, padding: '9px 18px', fontSize: 15, boxShadow: '0 4px 0 #B45309, 0 6px 15px rgba(0,0,0,0.15)', fontFamily: BUBBLE }}
                    whileTap={{ scale: 0.95, y: 3 }}
                  >
                    💡 {hintOn ? 'Got it!' : usedHint ? 'Show me again' : 'Show me'}
                  </motion.button>
                  <motion.button
                    onClick={tryAgain}
                    className="bg-gradient-to-r from-sky-400 to-blue-500 text-white font-bold shadow-lg border-4 border-white"
                    style={{ borderRadius: 999, padding: '9px 18px', fontSize: 15, boxShadow: '0 4px 0 #1E40AF, 0 6px 15px rgba(0,0,0,0.15)', fontFamily: BUBBLE }}
                    whileTap={{ scale: 0.95, y: 3 }}
                  >
                    🔁 Try again
                  </motion.button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </GameBackground>
  );
};

export default TraceLetter;
