import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GameBackground } from '../components/Background';
import Navigation from '../components/Navigation';
import Celebration, { FeedbackPopup } from '../components/Celebration';
import SparkResult from '../components/SparkResult';
import SparkMascot, { SparkMode } from '../components/SparkMascot';
import { encouragementMessages } from '../data/gameData';
import { GameProgress, PlayerProfile } from '../store/gameStore';
import { playClick, playCorrect, playWrong, playComplete } from '../utils/sounds';
import { playSparkVoice } from '../utils/sparkVoice';
import { SENTENCES, SentenceItem } from '../data/sentences';

/**
 * Sentence Builder (Words hub)
 *
 * A picture and a row of empty slots. The child taps the scrambled words in the
 * right order to build the sentence; a tap on a word in the row sends it back.
 * When the row is full it is checked: wrong words turn red and go back (the
 * right ones stay), a right sentence turns green and is read out on screen.
 * "Hint" lights up the next word.
 *
 * Age fit (profile.difficulty): easy starts with 3-word sentences, medium with
 * 4-5 words, hard with 5-6 words. Every round gets a little harder as it goes.
 * Stars: sentences built on their own (no wrong try, no hint): 5+ = 3 stars,
 * 3+ = 2 stars.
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

const levelOf = (profile?: PlayerProfile): string =>
  String((profile as unknown as { difficulty?: unknown } | undefined)?.difficulty ?? 'medium');

/* which sentence level each of the 6 sentences uses (gets harder as it goes) */
const RAMP: Record<string, (1 | 2 | 3)[]> = {
  easy: [1, 1, 1, 1, 2, 2],
  medium: [1, 2, 2, 2, 3, 3],
  hard: [2, 2, 3, 3, 3, 3],
};

const shuffle = <T,>(a: T[]): T[] => [...a].sort(() => Math.random() - 0.5);

const makeRound = (level: string): SentenceItem[] => {
  const ramp = RAMP[level] ?? RAMP.medium;
  const used = new Set<SentenceItem>();
  return ramp.map((lv) => {
    const pool = shuffle(SENTENCES.filter((x) => x.level === lv && !used.has(x)));
    const pick = pool[0] ?? shuffle(SENTENCES.filter((x) => !used.has(x)))[0];
    used.add(pick);
    return pick;
  });
};

interface Tile {
  id: number;
  word: string;
}

/** the words as tiles, in a shuffled order that is not already the answer */
const makeTray = (item: SentenceItem): { tiles: Tile[]; order: number[] } => {
  const tiles = item.words.map((word, id) => ({ id, word }));
  let order = shuffle(tiles.map((t) => t.id));
  for (let tries = 0; tries < 8 && order.every((id, i) => tiles[id].word === item.words[i]); tries++) {
    order = shuffle(order);
  }
  return { tiles, order };
};

const SentenceBuilder: React.FC<Props> = ({ progress, onBack, onComplete, profile }) => {
  const level = levelOf(profile);
  const [items, setItems] = useState<SentenceItem[]>(() => makeRound(level));
  const [index, setIndex] = useState(0);
  const [{ tiles, order }, setTray] = useState(() => makeTray(items[0]));
  const [placed, setPlaced] = useState<number[]>([]);
  const [status, setStatus] = useState<'play' | 'wrong' | 'right'>('play');
  const [wrongFrom, setWrongFrom] = useState<number | null>(null);
  const [slip, setSlip] = useState(false); // a wrong try or a hint on this sentence
  const [hint, setHint] = useState<{ kind: 'tray' | 'placed'; key: number } | null>(null);
  const [perfect, setPerfect] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [isFinished, setIsFinished] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const item = items[index];
  const n = item.words.length;

  const loadSentence = (list: SentenceItem[], i: number) => {
    setTray(makeTray(list[i]));
    setPlaced([]);
    setStatus('play');
    setWrongFrom(null);
    setSlip(false);
    setHint(null);
    setShowFeedback(false);
  };

  const check = useCallback(
    (next: number[]) => {
      const built = next.map((id) => tiles[id].word);
      const bad = built.findIndex((w, i) => w !== item.words[i]);

      if (bad === -1) {
        /* right */
        setStatus('right');
        playCorrect();
        if (Math.random() < 0.5) playSparkVoice('correct');
        const nextPerfect = perfect + (slip ? 0 : 1);
        setPerfect(nextPerfect);
        later(() => {
          if (index < items.length - 1) {
            setIndex(index + 1);
            loadSentence(items, index + 1);
          } else {
            const stars = nextPerfect >= TOTAL - 1 ? 3 : nextPerfect >= 3 ? 2 : 1;
            playComplete();
            setIsFinished(true);
            setShowCelebration(true);
            onComplete(stars);
          }
        }, 2100);
      } else {
        /* wrong: the right words stay, the rest go back */
        setStatus('wrong');
        setWrongFrom(bad);
        setSlip(true);
        playWrong();
        playSparkVoice('wrong');
        const msgs = encouragementMessages.incorrect;
        setFeedbackMessage(msgs[Math.floor(Math.random() * msgs.length)]);
        setShowFeedback(true);
        later(() => {
          setShowFeedback(false);
          setPlaced(next.slice(0, bad));
          setWrongFrom(null);
          setStatus('play');
        }, 1300);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tiles, item, perfect, slip, index, items, onComplete],
  );

  const tapTile = (id: number) => {
    if (status !== 'play' || placed.includes(id)) return;
    playClick();
    setHint(null);
    const next = [...placed, id];
    setPlaced(next);
    if (next.length === n) check(next);
  };

  const tapPlaced = (pos: number) => {
    if (status !== 'play') return;
    playClick();
    setHint(null);
    setPlaced(placed.filter((_, i) => i !== pos));
  };

  const showHint = () => {
    if (status !== 'play') return;
    playClick();
    playSparkVoice('hint');
    setSlip(true);
    const badPos = placed.findIndex((id, i) => tiles[id].word !== item.words[i]);
    if (badPos !== -1) {
      setHint({ kind: 'placed', key: badPos });
    } else {
      const want = item.words[placed.length];
      const tile = order.map((id) => tiles[id]).find((t) => !placed.includes(t.id) && t.word === want);
      if (tile) setHint({ kind: 'tray', key: tile.id });
    }
    later(() => setHint(null), 2400);
  };

  const restart = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const list = makeRound(level);
    setItems(list);
    setIndex(0);
    setPerfect(0);
    setIsFinished(false);
    setShowCelebration(false);
    loadSentence(list, 0);
  };

  /* ---------------- results ---------------- */
  if (isFinished) {
    const stars = perfect >= TOTAL - 1 ? 3 : perfect >= 3 ? 2 : 1;
    return (
      <GameBackground variant="game">
        <div className="h-full flex flex-col items-center justify-center" style={{ padding: '0 16px' }}>
          <Celebration show={showCelebration} message="Sentence Star!" stars={stars} />
          <motion.div
            className="bg-white/95 backdrop-blur-xl shadow-2xl max-w-md w-full text-center border-4 border-white"
            style={{ borderRadius: 28, padding: 28 }}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: 'spring' }}
          >
            <SparkResult stars={stars} />
            <h2 className="font-bold text-gray-800" style={{ fontFamily: BUBBLE, fontSize: 28, marginBottom: 14 }}>
              All Sentences Built! 🎉
            </h2>
            <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white" style={{ borderRadius: 18, padding: 14, marginBottom: 18 }}>
              <p className="font-bold" style={{ fontFamily: BUBBLE, fontSize: 34 }}>
                {perfect} / {TOTAL}
              </p>
              <p style={{ fontSize: 13, opacity: 0.9, marginTop: 2 }}>Built on your own</p>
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
                onClick={() => { playClick(); restart(); }}
                className="bg-gradient-to-r from-sky-500 to-blue-500 text-white font-bold shadow-lg border-4 border-white"
                style={{ borderRadius: 18, padding: '14px 0', boxShadow: '0 4px 0 #1E40AF, 0 6px 15px rgba(0,0,0,0.2)', fontFamily: BUBBLE }}
                whileTap={{ scale: 0.95 }}
              >
                🔄 New Sentences
              </motion.button>
            </div>
          </motion.div>
        </div>
      </GameBackground>
    );
  }

  /* ---------------- the game ---------------- */
  const sparkMode: SparkMode = status === 'right' ? 'cheer' : status === 'wrong' ? 'comfort' : hint ? 'point' : 'think';
  const fs = n <= 4 ? 24 : 21;
  const slotW = (w: string) => Math.max(52, w.length * (fs * 0.56) + 26);
  const nextText =
    status === 'right'
      ? 'You did it! 🌟'
      : status === 'wrong'
        ? wrongFrom && wrongFrom > 0
          ? 'Almost! The green words are right 💚'
          : 'Not quite, try again! 💪'
        : placed.length === 0
          ? '👆 Tap the words in order'
          : '✨ Keep going!';

  return (
    <GameBackground variant="game">
      <div className="h-full flex flex-col">
        <Navigation
          title="💬 Sentence Builder"
          onBack={() => { playClick(); onBack(); }}
          stars={progress.stars}
          showProgress
          progress={((index + (status === 'right' ? 1 : 0)) / items.length) * 100}
        />

        <FeedbackPopup show={showFeedback} correct={false} message={feedbackMessage} />

        <div className="flex-1 overflow-y-auto" style={{ padding: '0 12px 16px' }}>
          <div className="max-w-2xl mx-auto">
            {/* score strip */}
            <div
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg border-4 border-white flex items-center justify-between"
              style={{ borderRadius: 18, padding: '8px 12px', marginBottom: 10 }}
            >
              <div className="text-center" style={{ flex: 1 }}>
                <p style={{ fontSize: 11, opacity: 0.9 }}>Sentence</p>
                <p className="font-bold" style={{ fontFamily: BUBBLE, fontSize: 20 }}>{index + 1}/{items.length}</p>
              </div>
              <div style={{ width: 1, height: 36, background: 'rgba(255,255,255,.35)' }} />
              <div className="text-center" style={{ flex: 1 }}>
                <p style={{ fontSize: 11, opacity: 0.9 }}>On my own</p>
                <p className="font-bold" style={{ fontFamily: BUBBLE, fontSize: 20 }}>⭐ {perfect}</p>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={index}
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

                <h2 className="font-bold text-gray-800 text-center" style={{ fontFamily: BUBBLE, fontSize: 24, marginBottom: 4 }}>
                  Build the sentence!
                </h2>

                <motion.div
                  className="text-center"
                  style={{ fontSize: 72, lineHeight: 1.1, marginBottom: 2 }}
                  animate={{ scale: [1, 1.07, 1], rotate: [0, -3, 3, 0] }}
                  transition={{ duration: 2.4, repeat: Infinity }}
                >
                  {item.pic}
                </motion.div>

                <p className="text-center text-gray-500" style={{ fontFamily: FONT, fontSize: 14, marginBottom: 8 }}>
                  {nextText}
                </p>

                {/* the sentence row */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    justifyContent: 'center',
                    alignItems: 'center',
                    minHeight: n > 4 ? 124 : 66,
                    alignContent: 'center',
                    padding: '10px 8px',
                    borderRadius: 20,
                    background: status === 'right' ? 'linear-gradient(180deg,#ECFDF5,#D1FAE5)' : 'linear-gradient(180deg,#FFFBEB,#FEF3C7)',
                    border: `3px dashed ${status === 'right' ? '#6EE7B7' : '#FCD34D'}`,
                    marginBottom: 10,
                  }}
                >
                  {item.words.map((w, i) => {
                    const id = placed[i];
                    const filled = id !== undefined;
                    const word = filled ? tiles[id].word : '';
                    const isRight = status === 'right' || (status === 'wrong' && wrongFrom !== null && i < wrongFrom);
                    const isWrong = status === 'wrong' && wrongFrom !== null && i >= wrongFrom;
                    const hinted = hint?.kind === 'placed' && hint.key === i;
                    const last = i === n - 1;
                    return (
                      <span key={i} style={{ display: 'inline-flex', alignItems: 'flex-end', whiteSpace: 'nowrap' }}>
                        <motion.button
                          onClick={() => filled && tapPlaced(i)}
                          className={`font-bold border-4 ${
                            filled
                              ? isWrong
                                ? 'bg-gradient-to-br from-red-400 to-pink-500 border-white text-white'
                                : isRight
                                  ? 'bg-gradient-to-br from-green-400 to-emerald-500 border-white text-white'
                                  : 'bg-gradient-to-br from-blue-400 to-blue-500 border-white text-white'
                              : 'bg-white/70 border-amber-300 border-dashed text-transparent'
                          }`}
                          style={{
                            fontFamily: BUBBLE,
                            fontSize: fs,
                            minWidth: slotW(w),
                            height: 54,
                            padding: '0 10px',
                            borderRadius: 16,
                            boxShadow: filled
                              ? `0 5px 0 ${isWrong ? '#B91C1C' : isRight ? '#15803D' : '#1E40AF'}${hinted ? ', 0 0 0 5px #FDE047' : ''}`
                              : 'none',
                            textShadow: filled ? '2px 2px 0 rgba(0,0,0,0.15)' : 'none',
                          }}
                          animate={
                            status === 'right'
                              ? { y: [0, -8, 0], transition: { delay: i * 0.08, duration: 0.45 } }
                              : isWrong
                                ? { x: [0, -5, 5, -4, 4, 0], transition: { duration: 0.4 } }
                                : hinted
                                  ? { scale: [1, 1.12, 1], transition: { duration: 0.7, repeat: 3 } }
                                  : { y: 0, x: 0, scale: 1 }
                          }
                          whileTap={filled && status === 'play' ? { scale: 0.94, y: 3 } : {}}
                        >
                          {filled ? (
                            <motion.span
                              style={{ display: 'inline-block' }}
                              initial={{ scale: 0.4, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                            >
                              {word}
                            </motion.span>
                          ) : (
                            '_'
                          )}
                        </motion.button>
                        {last && (
                          <span style={{ fontFamily: BUBBLE, fontSize: fs + 6, lineHeight: 1, marginLeft: 3, color: status === 'right' ? '#16A34A' : '#D97706' }}>
                            .
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>

                {/* the finished sentence, written out */}
                <div style={{ minHeight: 28, marginBottom: 4 }}>
                  {status === 'right' && (
                    <motion.p
                      className="text-center font-bold"
                      style={{ fontFamily: FONT, fontSize: 19, color: '#15803D' }}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {item.words.join(' ')}. ✅
                    </motion.p>
                  )}
                </div>

                <p className="text-center font-bold text-gray-700" style={{ fontFamily: BUBBLE, fontSize: 16, marginBottom: 8 }}>
                  👆 Tap the words:
                </p>

                {/* the word tiles */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', minHeight: 60 }}>
                  {order.map((id, k) => {
                    const used = placed.includes(id);
                    const hinted = hint?.kind === 'tray' && hint.key === id;
                    return (
                      <motion.button
                        key={id}
                        onClick={() => tapTile(id)}
                        disabled={used}
                        className={`font-bold border-4 border-white ${
                          used ? 'bg-gray-200 text-transparent' : 'bg-gradient-to-br from-yellow-400 to-orange-500 text-white'
                        }`}
                        style={{
                          fontFamily: BUBBLE,
                          fontSize: fs,
                          height: 54,
                          minWidth: 56,
                          padding: '0 12px',
                          borderRadius: 16,
                          boxShadow: used ? 'none' : `0 5px 0 #C2410C${hinted ? ', 0 0 0 5px #FDE047' : ''}`,
                          textShadow: used ? 'none' : '2px 2px 0 rgba(0,0,0,0.2)',
                        }}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={hinted ? { scale: [1, 1.15, 1], opacity: 1, transition: { duration: 0.7, repeat: 3 } } : { scale: 1, opacity: 1 }}
                        transition={{ delay: 0.15 + k * 0.05, type: 'spring' }}
                        whileTap={!used ? { scale: 0.94, y: 3 } : {}}
                      >
                        {tiles[id].word}
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex justify-center" style={{ gap: 12, marginTop: 16 }}>
                  <motion.button
                    onClick={showHint}
                    className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white font-bold shadow-lg border-4 border-white"
                    style={{ borderRadius: 999, padding: '9px 18px', fontSize: 15, boxShadow: '0 4px 0 #B45309, 0 6px 15px rgba(0,0,0,0.15)', fontFamily: BUBBLE }}
                    whileTap={{ scale: 0.95, y: 3 }}
                  >
                    💡 Hint
                  </motion.button>
                  {placed.length > 0 && status === 'play' && (
                    <motion.button
                      onClick={() => { playClick(); setHint(null); setPlaced([]); }}
                      className="bg-gradient-to-r from-sky-400 to-blue-500 text-white font-bold shadow-lg border-4 border-white"
                      style={{ borderRadius: 999, padding: '9px 18px', fontSize: 15, boxShadow: '0 4px 0 #1E40AF, 0 6px 15px rgba(0,0,0,0.15)', fontFamily: BUBBLE }}
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      whileTap={{ scale: 0.95, y: 3 }}
                    >
                      🔁 Start again
                    </motion.button>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </GameBackground>
  );
};

export default SentenceBuilder;
