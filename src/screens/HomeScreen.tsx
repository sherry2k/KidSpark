import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { GameBackground } from '../components/Background';
import { gameModes, dailyChallenges } from '../data/gameData';
import { PlayerProfile, GameProgress } from '../store/gameStore';
import { playClick } from '../utils/sounds';
import FeedbackButton, { buildId } from '../components/FeedbackButton';
import SparkTapButton from '../components/SparkTapButton';
import { playSparkIntro } from '../utils/sparkVoice';
import WhatsNew from '../components/WhatsNew';
import { isWinter, SnowFall, SnowCap, Icicles, DRIFT_PAD } from '../components/WinterDecor';
import SnowmanPal from '../components/SnowmanPal';
import WinterTrailCard from '../components/WinterTrailCard';
import FreshGamesBar from '../components/FreshGamesBar';
import { NewYearBanner, NewYearSparkles } from '../components/NewYear';

/**
 * HomeScreen — same screen, without the main-thread tax.
 *
 * WHAT WAS SLOW
 *
 * 1. ~35 framer-motion loops with `repeat: Infinity` ran at once, forever,
 *    including every card scrolled off the bottom of the phone. Twenty of them
 *    were in the game grid alone — each card had a spinning sparkle and a
 *    bobbing emoji. All of that is JavaScript writing inline styles every
 *    frame. They're now CSS keyframes on transform/opacity, which the browser
 *    runs on the compositor without waking JavaScript at all.
 *
 * 2. The streak banner animated `boxShadow` on a loop. `box-shadow` can't be
 *    composited, so that repainted the banner every frame of every second the
 *    app was open. Gone.
 *
 * 3. The grid staggered with `delay: 0.1 + index * 0.05` on a spring. Ten
 *    cards means the last one starts at 0.55s and settles around 1.2s — that
 *    is the slow cascade you're seeing. The stagger is now capped, so the last
 *    card lands at ~0.25s however many games you add.
 *
 * 4. `new Date()` ran five times per render. Once now, memoised.
 *
 * Everything on screen looks the same. Nothing about the layout changed.
 *
 * WINTER THEME (see components/WinterDecor.tsx)
 *
 * While isWinter() is true the screen gets an icy background, snow caps on the
 * game cards, icicles on the welcome banner, a few falling snowflakes and the
 * snowy ground with the snowman. All of it is decoration: it ignores taps, and
 * with winter off the screen is exactly the same as before.
 *
 * NEW (Dec 2026)
 *
 *  - ONE banner (welcome + streak) instead of two, so more game cards fit on the first screen.
 *    COMPACT_CARDS (near the top of this file) can switch the grid to 3 smaller cards per row.
 *  - WINTER BREAK (Dec 2026): in winter the Welcome banner is <WinterTrailCard /> = "Welcome back" + the
 *    Snowflake Trail (7 days of the streak) in ONE card. Under it, <FreshGamesBar /> is a slim bar that
 *    shows one fresh game and changes by itself every 4 seconds or by swipe. The list of fresh games
 *    is in components/NewGamesStrip.tsx.
 *    New sky background, a soft shine on the game cards (winter only).
 *  - NEW YEAR (28 Dec to 5 Jan): <NewYearBanner /> under the Welcome card (countdown, then Happy New Year) and
 *    <NewYearSparkles /> (a few drifting sparkles). Both render nothing on other days. Test: ?newyear=2026-12-29
 *  - <SnowmanPal /> instead of <SnowDrift />: the snowman reacts when tapped
 *    (wobble / hop, snowflakes, a short speech bubble). Only he is tappable.
 */

interface HomeScreenProps {
  profile: PlayerProfile;
  progress: GameProgress;
  onSelectMode: (mode: string) => void;
  onOpenProfile: () => void;
  onOpenProgress: () => void;
  onOpenSettings: () => void;
  onOpenAchievements: () => void;
}

const FONT = "'Fredoka', 'Arial Black', sans-serif";

/* Winter Break sky: bright blue -> lilac -> pink, with a soft glow at the top (see the wrapper at the bottom of this file) */
const WINTER_BREAK_BG = 'linear-gradient(180deg,#9EC5FF 0%,#C9D6FF 22%,#E3D4FF 50%,#F8DDF0 78%,#FFF1F6 100%)';
const AURORA_BG =
  'radial-gradient(ellipse 60% 50% at 25% 40%, rgba(94,234,212,.75), transparent 70%), radial-gradient(ellipse 55% 45% at 75% 30%, rgba(244,114,182,.6), transparent 70%)';

/* true = 3 smaller game cards per row (emoji + name, no description), so a lot more games fit on the first screen.
   false = the normal 2 big cards per row. */
const COMPACT_CARDS = false;

const GAME_MODE_STYLES: Record<string, { gradient: string; shadow: string; difficulty: string; stars: string }> = {
  learn: { gradient: 'from-blue-400 to-cyan-500', shadow: '#0369A1', difficulty: 'Easy', stars: '⭐' },
  quiz: { gradient: 'from-purple-500 to-pink-500', shadow: '#6B21A8', difficulty: 'Medium', stars: '⭐⭐' },
  memory: { gradient: 'from-green-500 to-emerald-500', shadow: '#047857', difficulty: 'Easy', stars: '⭐' },
  match: { gradient: 'from-orange-400 to-yellow-500', shadow: '#B45309', difficulty: 'Easy', stars: '⭐' },
  math: { gradient: 'from-red-500 to-pink-500', shadow: '#B91C1C', difficulty: 'Medium', stars: '⭐⭐' },
  wordbuilder: { gradient: 'from-sky-400 to-blue-500', shadow: '#1E40AF', difficulty: 'Medium', stars: '⭐⭐' },
  coloring: { gradient: 'from-pink-400 to-rose-500', shadow: '#BE185D', difficulty: 'Easy', stars: '⭐' },
  puzzle: { gradient: 'from-violet-500 to-purple-500', shadow: '#6D28D9', difficulty: 'Medium', stars: '⭐⭐' },
  skills: { gradient: 'from-amber-400 to-orange-500', shadow: '#C2410C', difficulty: 'Fun', stars: '⭐⭐⭐' },
  creative: { gradient: 'from-pink-400 to-purple-500', shadow: '#7a2ec9', difficulty: 'Fun', stars: '⭐⭐' },
  sounds: { gradient: 'from-indigo-500 to-purple-500', shadow: '#4338CA', difficulty: 'Medium', stars: '⭐⭐' },
  music: { gradient: 'from-teal-400 to-cyan-500', shadow: '#0F766E', difficulty: 'Fun', stars: '⭐⭐' },
};

/* games that show a NEW ribbon on their card. Remove an id here after a few weeks. */
const NEW_MODES = ['puzzle', 'math', 'wordbuilder'];

/* the order the cards appear on the Home screen. Any game not listed here goes to the end. */
const HOME_ORDER = [
  'learn',
  'quiz',
  'sounds',
  'music',
  'math',
  'wordbuilder',
  'memory',
  'match',
  'coloring',
  'puzzle',
  'skills',
  'creative',
];

const rank = (id: string) => {
  const i = HOME_ORDER.indexOf(id);
  return i === -1 ? 999 : i;
};

const orderedModes = [...gameModes].sort((a, b) => rank(a.id) - rank(b.id));


const getStreakMessage = (streak: number) => {
  if (streak === 0) return { message: 'Start your learning journey!', emoji: '🚀', color: 'from-blue-400 to-purple-500' };
  if (streak === 1) return { message: 'Great start! Keep going!', emoji: '🌱', color: 'from-green-400 to-emerald-500' };
  if (streak < 3) return { message: "You're doing amazing!", emoji: '✨', color: 'from-yellow-400 to-orange-500' };
  if (streak < 7) return { message: "You're on fire! 🔥", emoji: '🔥', color: 'from-orange-500 to-red-500' };
  if (streak < 14) return { message: 'Wow! Super Learner!', emoji: '⭐', color: 'from-purple-500 to-pink-500' };
  if (streak < 30) return { message: "Amazing! You're a Star!", emoji: '🌟', color: 'from-pink-500 to-red-500' };
  return { message: 'LEGENDARY! Master Learner!', emoji: '👑', color: 'from-yellow-400 to-yellow-600' };
};

/** Short, capped entrance. Never a spring — springs overshoot and take longer. */
const rise = (i = 0) => ({
  initial: { y: 14, opacity: 0 },
  animate: { y: 0, opacity: 1 },
  transition: { duration: 0.26, delay: Math.min(i, 5) * 0.035, ease: [0.2, 0.7, 0.3, 1] as const },
});

const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  progress,
  onSelectMode,
  onOpenProfile,
  onOpenProgress,
  onOpenSettings,
  onOpenAchievements,
}) => {
  /* one Date, not five per render */
  const { todayChallenge, challengeCompleted, isNewDay, dayLabel } = useMemo(() => {
    const now = new Date();
    const key = now.toDateString();
    const challenge = dailyChallenges[now.getDay() % dailyChallenges.length];
    return {
      todayChallenge: challenge,
      challengeCompleted: progress.dailyChallengesCompleted.includes(`${key}_${challenge.id}`),
      isNewDay: progress.lastPlayDate !== key,
      dayLabel: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][now.getDay()],
    };
  }, [progress.dailyChallengesCompleted, progress.lastPlayDate]);

  const winter = useMemo(() => isWinter(), []);

  /* the "What's new" pop-up is only for children who have already played */
  const existingUser =
    progress.gamesPlayed > 0 || progress.lessonsCompleted > 0 || progress.quizzesCompleted > 0 || progress.stars > 0 || progress.streak > 0;

  const streakInfo = getStreakMessage(progress.streak);
  const accuracy = progress.totalAnswers > 0 ? Math.round((progress.correctAnswers / progress.totalAnswers) * 100) : 0;

  const body = (
    <div
      className="h-full flex flex-col overflow-y-auto overflow-x-hidden pb-6"
      /* in winter the snowy ground is fixed at the bottom, so leave room for it */
      style={winter ? { paddingBottom: DRIFT_PAD } : undefined}
    >
      {/* ---------------- top bar ---------------- */}
      <motion.div className="flex items-center justify-between px-4 py-3 md:px-6 md:py-4 gap-2" {...rise()}>
        <motion.button
          onClick={() => { playClick(); onOpenProfile(); }}
          className="flex items-center gap-2 bg-white/90 rounded-2xl pl-2 pr-4 py-3 shadow-lg border-4 border-white"
          style={{ minHeight: 65 }}
          whileTap={{ scale: 0.95 }}
        >
          <span className="text-4xl md:text-5xl">{profile.avatar}</span>
          <div className="text-left">
            <p className="font-bold text-gray-800 text-sm md:text-base leading-tight" style={{ fontFamily: FONT, fontWeight: 900 }}>
              {profile.name || 'Little Star'}
            </p>
            <p className="text-xs text-gray-500 font-semibold flex items-center gap-1">
              <span className="ks-pulse inline-block">🔥</span>
              {progress.streak} day streak
            </p>
          </div>
        </motion.button>

        <div className="flex items-center gap-2 md:gap-3">
          <motion.button
            onClick={() => { playClick(); onOpenProgress(); }}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl px-4 py-3 shadow-lg border-4 border-white"
            style={{ minHeight: 65, minWidth: 75 }}
            whileTap={{ scale: 0.95 }}
          >
            <span className="text-2xl md:text-3xl ks-wiggle inline-block">🌟</span>
            <span className="font-black text-white text-lg md:text-xl" style={{ fontFamily: FONT, fontVariantNumeric: 'tabular-nums' }}>
              {progress.stars}
            </span>
          </motion.button>

          <motion.button
            onClick={() => { playClick(); onOpenProgress(); }}
            className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl px-4 py-3 shadow-lg border-4 border-white"
            style={{ minHeight: 65, minWidth: 75 }}
            whileTap={{ scale: 0.95 }}
          >
            <span className="text-2xl md:text-3xl ks-spin inline-block">🪙</span>
            <span className="font-black text-white text-lg md:text-xl" style={{ fontFamily: FONT, fontVariantNumeric: 'tabular-nums' }}>
              {progress.coins}
            </span>
          </motion.button>

          <motion.button
            onClick={() => { playClick(); onOpenSettings(); }}
            className="flex items-center justify-center bg-gradient-to-r from-blue-400 to-indigo-500 rounded-2xl p-3 shadow-lg border-4 border-white"
            style={{ minHeight: 65, minWidth: 65 }}
            whileTap={{ scale: 0.9 }}
          >
            <span className="text-3xl md:text-4xl ks-spin-slow inline-block">⚙️</span>
          </motion.button>
        </div>
      </motion.div>

      {/* ---------------- ONE banner: welcome + streak (was two banners) ---------------- */}
      <motion.div className="mb-4 relative" style={{ margin: 0 }} {...rise(1)}>
        {winter ? (
          /* winter: welcome + Snowflake Trail in ONE card */
          <WinterTrailCard name={profile.name || 'Little Star'} streak={progress.streak} playedToday={!isNewDay} />
        ) : (
        <div
          className={`bg-gradient-to-r ${streakInfo.color} rounded-3xl text-white border-4 border-white relative overflow-hidden`}
          /* static shadow — the animated box-shadow loop repainted this every frame */
          style={{
            boxShadow: '0 8px 0 rgba(0,0,0,0.15), 0 12px 25px rgba(0,0,0,0.2)',
            /* inline spacing: the phone CSS reset zeroes Tailwind padding. Right side leaves room for Spark. */
            padding: '10px 80px 10px 10px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            minHeight: 68,
          }}
        >
          <div className="absolute bottom-1 left-1 text-yellow-200 text-base ks-twinkle ks-d3">✨</div>

          <div
            className="ks-bob-tilt"
            style={{
              width: 46,
              height: 46,
              flex: '0 0 auto',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 28,
              lineHeight: 1,
            }}
          >
            {streakInfo.emoji}
          </div>

          <div style={{ minWidth: 0 }}>
            <h2 style={{ fontFamily: FONT, fontWeight: 900, fontSize: 16, lineHeight: 1.15, textShadow: '2px 2px 0 rgba(0,0,0,0.2)' }}>
              Welcome back, {profile.name || 'Little Star'}! 🎉
            </h2>
            {/* the streak number is already in the profile chip at the top, so this line stays short */}
            <p style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.2, opacity: 0.95, marginTop: 3, textShadow: '1px 1px 0 rgba(0,0,0,0.2)' }}>
              {isNewDay && progress.streak > 0 ? '🎁 Play today to keep your streak!' : streakInfo.message}
            </p>
          </div>
        </div>
        )}

        {/* winter: icicles hang from the top edge of the banner */}
        {winter && <Icicles seed={2} inset={16} />}

        {/* Spark sits on top of the banner, so he is never clipped */}
        <div
          className={winter ? 'absolute right-3 md:right-5 z-20' : 'absolute right-3 md:right-5 bottom-1 z-20'}
          /* winter: the card is taller, so Spark stands on its top-right corner */
          style={winter ? { top: -16 } : undefined}
        >
          <SparkTapButton className="w-[68px] md:w-24" />
        </div>
      </motion.div>

      {/* ---------------- New Year (28 Dec to 5 Jan only; renders nothing on other days) ---------------- */}
      <NewYearBanner />

      {/* ---------------- NEW: slim Fresh games bar (changes game by itself, or swipe) ---------------- */}
      <motion.div {...rise(2)}>
        <FreshGamesBar onSelectMode={onSelectMode} />
      </motion.div>

      {/* ---------------- daily challenge ---------------- */}
      <motion.div className="mb-4" style={{ margin: '0 0 14px' }} {...rise(3)}>
        <motion.button
          onClick={() => { if (!challengeCompleted) { playSparkIntro(todayChallenge.gameMode); onSelectMode(todayChallenge.gameMode); } }}
          className="w-full text-left"
          whileTap={!challengeCompleted ? { scale: 0.98 } : {}}
          disabled={challengeCompleted}
        >
          <div
            className={`rounded-2xl p-4 border-2 relative overflow-hidden ${
              challengeCompleted
                ? 'bg-gradient-to-r from-green-100 to-emerald-100 border-green-300'
                : 'bg-gradient-to-r from-yellow-400 to-orange-500 border-orange-300'
            }`}
            style={
              challengeCompleted
                ? { boxShadow: '0 4px 0 #059669, 0 6px 15px rgba(0,0,0,0.1)' }
                : { boxShadow: '0 6px 0 #C2410C, 0 8px 20px rgba(0,0,0,0.15)' }
            }
          >
            {!challengeCompleted && (
              <>
                <div className="absolute top-2 right-2 text-yellow-200 text-xl opacity-80 ks-twinkle">✨</div>
                <div className="absolute bottom-2 left-16 text-yellow-200 text-sm opacity-60 ks-twinkle ks-d3">⭐</div>
              </>
            )}

            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-3">
                <div className={`text-4xl rounded-2xl p-2 ${challengeCompleted ? 'bg-green-200' : 'bg-white/20'} ${challengeCompleted ? '' : 'ks-bob'}`}>
                  {challengeCompleted ? '✅' : todayChallenge.emoji}
                </div>
                <div>
                  <div className="flex items-center gap-1 mb-0.5">
                    <span
                      className={`text-xs font-black uppercase tracking-wide ${challengeCompleted ? 'text-green-600' : 'text-white/80'}`}
                      style={{ fontFamily: FONT }}
                    >
                      {winter ? '⛄' : '🎯'} Daily Challenge
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                        challengeCompleted ? 'bg-green-200 text-green-700' : 'bg-white/20 text-white'
                      }`}
                    >
                      {dayLabel}
                    </span>
                  </div>
                  <p
                    className={`font-black text-sm md:text-base leading-tight ${challengeCompleted ? 'text-green-800' : 'text-white'}`}
                    style={{ fontFamily: FONT, textShadow: challengeCompleted ? 'none' : '1px 1px 0 rgba(0,0,0,0.2)' }}
                  >
                    {todayChallenge.title}
                  </p>
                  {todayChallenge.description && (
                    <p className={`text-xs mt-0.5 ${challengeCompleted ? 'text-green-600' : 'text-white/80'}`}>
                      {challengeCompleted ? '🎉 Completed today!' : todayChallenge.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center gap-1 ml-2">
                <div
                  className={`flex items-center gap-1 rounded-2xl px-3 py-2 border-2 ${
                    challengeCompleted ? 'bg-green-200 border-green-300' : 'bg-white border-white/50 ks-pulse'
                  }`}
                >
                  <span className="text-lg">⭐</span>
                  <span
                    className={`font-black text-base ${challengeCompleted ? 'text-green-700' : 'text-yellow-600'}`}
                    style={{ fontFamily: FONT, fontVariantNumeric: 'tabular-nums' }}
                  >
                    +{todayChallenge.reward}
                  </span>
                </div>
                {!challengeCompleted && <span className="text-white/70 text-xs font-semibold">Tap to play!</span>}
              </div>
            </div>
          </div>
        </motion.button>
      </motion.div>

      {/* ---------------- game grid ---------------- */}
      <div className="px-4 md:px-6 mb-4">
        <h3
          className="text-xl md:text-2xl font-black text-center text-gray-800 mb-4 flex items-center justify-center gap-2"
          /* winter: a little extra room so the snow caps do not touch the heading */
          style={{ fontFamily: FONT, ...(winter ? { marginBottom: 20 } : {}) }}
        >
          {winter ? '❄️ Choose Your Game! ❄️' : '🎮 Choose Your Game!'}
        </h3>

        <div
          className={`grid ${COMPACT_CARDS ? 'grid-cols-3 md:grid-cols-4' : 'grid-cols-2 md:grid-cols-3'} gap-3 md:gap-4 max-w-4xl mx-auto`}
          style={winter ? { rowGap: 20 } : undefined}
        >
          {orderedModes.map((mode, index) => {
            const style = GAME_MODE_STYLES[mode.id] || {
              gradient: 'from-gray-400 to-gray-500',
              shadow: '#374151',
              difficulty: 'Fun',
              stars: '⭐',
            };
            /* only the first six sparkle — beyond that it's noise nobody sees at once */
            const sparkles = index < 6;

            return (
              /* wrapper so the snow cap can sit on the card edge without being clipped */
              <div key={mode.id} style={{ position: 'relative' }}>
                <motion.button
                  onClick={() => { playClick(); playSparkIntro(mode.id); onSelectMode(mode.id); }}
                  className={`bg-gradient-to-br ${style.gradient} rounded-3xl p-4 md:p-5 text-white border-4 border-white relative overflow-hidden`}
                  style={{ boxShadow: `0 8px 0 ${style.shadow}, 0 12px 25px rgba(0,0,0,0.2)`, minHeight: COMPACT_CARDS ? 112 : 144, width: '100%', height: '100%', ...(COMPACT_CARDS ? { padding: '12px 4px 8px' } : {}) }}
                  initial={{ y: 16, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  /* capped: the last card lands at ~0.25s no matter how many games you add */
                  transition={{ duration: 0.26, delay: Math.min(index, 5) * 0.035, ease: [0.2, 0.7, 0.3, 1] }}
                  whileTap={{ scale: 0.95, y: 4 }}
                >
                  {/* winter: a soft shine across the top of the card */}
                  {winter && (
                    <div
                      aria-hidden
                      style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '46%', background: 'linear-gradient(rgba(255,255,255,.26), rgba(255,255,255,0))', pointerEvents: 'none' }}
                    />
                  )}

                  {sparkles && (
                    <div className={`absolute top-2 right-2 text-yellow-200 text-lg opacity-70 ks-twinkle ks-d${(index % 5) + 1}`}>
                      ✨
                    </div>
                  )}

                  {NEW_MODES.includes(mode.id) && (
                    <div
                      data-kind="new"
                      className="absolute z-10 text-center text-white font-bold bg-gradient-to-r from-red-500 to-pink-500 shadow-md pointer-events-none"
                      style={COMPACT_CARDS ? { top: 10, right: -30, width: 86, transform: 'rotate(40deg)', fontSize: 10, letterSpacing: '1px', padding: '1px 0', borderTop: '2px solid #fff', borderBottom: '2px solid #fff' } : { top: 16, right: -32, width: 110, transform: 'rotate(40deg)', fontSize: 13, letterSpacing: '1px', padding: '2px 0', borderTop: '2px solid #fff', borderBottom: '2px solid #fff' }}
                    >
                      NEW
                    </div>
                  )}

                  <div className={`relative ${COMPACT_CARDS ? 'text-4xl md:text-5xl mb-1' : 'text-5xl md:text-6xl mb-2'} text-center ks-bob-tilt ks-d${(index % 5) + 1}`}>{mode.emoji}</div>

                  <h4
                    className={`relative ${COMPACT_CARDS ? 'text-sm md:text-base' : 'text-lg md:text-xl'} font-black mb-1 text-center`}
                    style={{ fontFamily: FONT, textShadow: '2px 2px 0 rgba(0,0,0,0.15)' }}
                  >
                    {mode.name}
                  </h4>
                  {!COMPACT_CARDS && <p className="relative text-white/90 text-xs md:text-sm text-center mb-2 leading-tight">{mode.description}</p>}
                  <div className="relative flex items-center justify-center gap-1 mt-auto">
                    <span className="text-sm md:text-base">{style.stars}</span>
                    <span className="text-xs md:text-sm text-white/90 font-semibold">{style.difficulty}</span>
                  </div>
                </motion.button>

                {winter && <SnowCap seed={index + 1} />}
              </div>
            );
          })}
        </div>
      </div>

      {/* ---------------- below the fold ---------------- */}
      {/* content-visibility lets the browser skip this work until it scrolls in */}
      <div className="ks-lazy-section">
        <div className="px-4 md:px-6 mb-4">
          <h3 className="text-lg md:text-xl font-black text-gray-700 mb-3" style={{ fontFamily: FONT }}>
            📊 Your Journey
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <motion.button
              onClick={() => { playClick(); onOpenProgress(); }}
              className="bg-gradient-to-br from-teal-400 to-cyan-500 rounded-2xl p-4 text-center border-4 border-white text-white"
              style={{ boxShadow: '0 6px 0 #0F766E, 0 8px 20px rgba(0,0,0,0.15)' }}
              whileTap={{ scale: 0.95, y: 4 }}
            >
              <span className="text-3xl block mb-1">📈</span>
              <span className="text-xs md:text-sm font-black" style={{ fontFamily: FONT }}>Progress</span>
            </motion.button>

            <motion.button
              onClick={() => { playClick(); onOpenAchievements(); }}
              className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl p-4 text-center border-4 border-white text-white relative"
              style={{ boxShadow: '0 6px 0 #C2410C, 0 8px 20px rgba(0,0,0,0.15)' }}
              whileTap={{ scale: 0.95, y: 4 }}
            >
              <span className="text-3xl block mb-1">🏆</span>
              <span className="text-xs md:text-sm font-black" style={{ fontFamily: FONT }}>Badges</span>
              {progress.earnedBadges.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold border-2 border-white">
                  {progress.earnedBadges.length}
                </span>
              )}
            </motion.button>

            <motion.button
              onClick={() => { playClick(); onOpenProfile(); }}
              className="bg-gradient-to-br from-pink-400 to-rose-500 rounded-2xl p-4 text-center border-4 border-white text-white"
              style={{ boxShadow: '0 6px 0 #BE185D, 0 8px 20px rgba(0,0,0,0.15)' }}
              whileTap={{ scale: 0.95, y: 4 }}
            >
              <span className="text-3xl block mb-1">👤</span>
              <span className="text-xs md:text-sm font-black" style={{ fontFamily: FONT }}>Profile</span>
            </motion.button>
          </div>
        </div>

        <div className="mx-4 md:mx-6 mb-4">
          <div className="bg-white/80 rounded-2xl p-4 border-4 border-white">
            <div className="grid grid-cols-4 gap-3 text-center" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {[
                { v: progress.lessonsCompleted, label: 'Lessons', c: 'text-purple-600' },
                { v: progress.quizzesCompleted, label: 'Quizzes', c: 'text-green-600' },
                { v: progress.gamesPlayed, label: 'Games', c: 'text-blue-600' },
                { v: `${accuracy}%`, label: 'Accuracy', c: 'text-orange-600' },
              ].map((s) => (
                <div key={s.label}>
                  <p className={`text-2xl font-black ${s.c}`} style={{ fontFamily: FONT }}>{s.v}</p>
                  <p className="text-xs text-gray-500 font-semibold">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-4 md:mx-6 mb-4">
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-4 text-white border-4 border-white text-center">
            <p className="text-sm md:text-base font-black ks-bob" style={{ fontFamily: FONT }}>
              💡 Play &amp; Learn daily to keep your streak growing! 🔥
            </p>
            <p className="text-xs text-white/80 mt-1">New games are coming soon! ✨</p>
          </div>
        </div>
        <div className="mx-4 md:mx-6 mb-24 flex items-center justify-center gap-3">
          <FeedbackButton />
          <span className="font-mono text-[10px] text-gray-400">{buildId()}</span>
        </div>
      </div>

      <WhatsNew existingUser={existingUser} />
    </div>
  );

  /* winter: own icy background + falling snow + snowy ground; otherwise the normal background */
  if (winter) {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: WINTER_BREAK_BG }}>
        {/* soft glow at the top of the sky (does not scroll, ignores taps) */}
        <div aria-hidden style={{ position: 'absolute', left: -40, right: -40, top: -30, height: 260, filter: 'blur(28px)', opacity: 0.75, background: AURORA_BG, pointerEvents: 'none' }} />
        {body}
        <SnowFall count={18} />
        <NewYearSparkles />
        <SnowmanPal />
      </div>
    );
  }

  return <GameBackground variant="home">{body}</GameBackground>;
};

export default HomeScreen;
