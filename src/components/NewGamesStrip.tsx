/**
 * The list of fresh games for the Home screen ("Fresh games!" card).
 *
 * The card itself now lives in WinterBreakRow.tsx. This file only holds the list.
 *
 * It looks after itself: a game is fresh for 21 days after its `added` date,
 * newest first (max 6). When nothing is fresh any more, the card hides.
 * To feature a new game, add ONE line to NEW_GAMES with today's date.
 */

export interface NewGame {
  id: string;
  title: string;
  emoji: string;
  /** the game mode id the Home cards use (wordbuilder, math, sounds, learn, puzzle ...) */
  mode: string;
  where: string;
  /** the day it went live, YYYY-MM-DD */
  added: string;
  grad: string;
  shadow: string;
}

export const NEW_GAMES: NewGame[] = [
  { id: 'clock', title: 'Half & Quarter Past', emoji: '🕐', mode: 'math', where: 'Math', added: '2026-12-17', grad: 'linear-gradient(135deg,#34D399,#14B8A6)', shadow: '#0F766E' },
  { id: 'longwords', title: 'Longer Words', emoji: '🔤', mode: 'wordbuilder', where: 'Words', added: '2026-12-17', grad: 'linear-gradient(135deg,#60A5FA,#22D3EE)', shadow: '#0369A1' },
  { id: 'sudoku', title: 'Picture Sudoku', emoji: '🎲', mode: 'puzzle', where: 'Puzzle', added: '2026-12-14', grad: 'linear-gradient(135deg,#A78BFA,#EC4899)', shadow: '#6D28D9' },
  { id: 'sentence', title: 'Sentence Builder', emoji: '💬', mode: 'wordbuilder', where: 'Words', added: '2026-12-09', grad: 'linear-gradient(135deg,#FBBF24,#F97316)', shadow: '#B45309' },
  { id: 'trace', title: 'Trace the Letter', emoji: '✏️', mode: 'wordbuilder', where: 'Words', added: '2026-12-06', grad: 'linear-gradient(135deg,#34D399,#14B8A6)', shadow: '#0F766E' },
  { id: 'coins', title: 'Count the Coins', emoji: '💰', mode: 'math', where: 'Math', added: '2026-11-29', grad: 'linear-gradient(135deg,#FB923C,#F59E0B)', shadow: '#B45309' },
];

const SHOW_DAYS = 21;
const MAX_SHOWN = 6;
const DAY = 86400000;

/** the games that are still fresh, newest first */
export const getFreshGames = (): NewGame[] => {
  const now = Date.now();
  return NEW_GAMES
    .map((g, order) => ({ g, order, age: (now - Date.parse(g.added)) / DAY }))
    .filter((x) => x.age >= 0 && x.age <= SHOW_DAYS)
    .sort((a, b) => a.age - b.age || a.order - b.order)
    .slice(0, MAX_SHOWN)
    .map((x) => x.g);
};
