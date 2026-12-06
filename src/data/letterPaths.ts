/**
 * letterPaths.ts
 *
 * Stroke paths for Trace the Letter: every capital A-Z and small a-z, written
 * the way a teacher would write them (stroke order + direction).
 *
 * Drawing box: 100 wide x 160 tall.
 *   y = 15   top line (capitals and tall small letters)
 *   y = 55   middle line (top of small letters like a, c, e)
 *   y = 115  baseline
 *   y = 145  bottom of letters that hang below the line (g, j, p, q, y)
 *
 * Each letter is a list of strokes; each stroke is a list of points to follow.
 */

export interface Pt { x: number; y: number }
export type Stroke = Pt[];

const p = (x: number, y: number): Pt => ({ x, y });

/** straight line(s) through the given points */
const line = (...c: [number, number][]): Stroke => c.map(([x, y]) => p(x, y));

/** part of an ellipse. 0deg = right, 90deg = bottom, -90deg = top (screen coords) */
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): Stroke => {
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 8));
  const out: Stroke = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push(p(cx + rx * Math.cos(a), cy + ry * Math.sin(a)));
  }
  return out;
};

/** join pieces into one stroke (drops duplicate joints) */
const join = (...parts: Stroke[]): Stroke => {
  const out: Stroke = [];
  parts.forEach((s) => s.forEach((q) => {
    const last = out[out.length - 1];
    if (!last || Math.hypot(last.x - q.x, last.y - q.y) > 0.5) out.push(q);
  }));
  return out;
};

export const LETTER_STROKES: Record<string, Stroke[]> = {
  /* ------------------------------ capitals ------------------------------ */
  A: [line([50, 15], [15, 115]), line([50, 15], [85, 115]), line([28, 80], [72, 80])],
  B: [
    line([25, 15], [25, 115]),
    join(line([25, 15], [50, 15]), arc(50, 37, 28, 22, -90, 90), line([25, 59])),
    join(line([25, 59], [52, 59]), arc(52, 87, 30, 28, -90, 90), line([25, 115])),
  ],
  C: [arc(55, 65, 38, 50, -40, -320)],
  D: [line([25, 15], [25, 115]), join(line([25, 15], [45, 15]), arc(45, 65, 40, 50, -90, 90), line([25, 115]))],
  E: [line([25, 15], [25, 115]), line([25, 15], [78, 15]), line([25, 65], [68, 65]), line([25, 115], [78, 115])],
  F: [line([25, 15], [25, 115]), line([25, 15], [78, 15]), line([25, 62], [68, 62])],
  G: [arc(52, 65, 38, 50, -40, -320), line([55, 72], [84, 72], [84, 100])],
  H: [line([25, 15], [25, 115]), line([75, 15], [75, 115]), line([25, 65], [75, 65])],
  I: [line([50, 15], [50, 115]), line([30, 15], [70, 15]), line([30, 115], [70, 115])],
  J: [join(line([62, 15], [62, 88]), arc(42, 88, 20, 27, 0, 150))],
  K: [line([25, 15], [25, 115]), line([75, 15], [25, 68]), line([45, 50], [78, 115])],
  L: [line([28, 15], [28, 115], [75, 115])],
  M: [line([18, 115], [18, 15]), line([18, 15], [50, 95], [82, 15], [82, 115])],
  N: [line([22, 115], [22, 15]), line([22, 15], [78, 115]), line([78, 115], [78, 15])],
  O: [arc(50, 65, 38, 50, -90, -450)],
  P: [line([25, 15], [25, 115]), join(line([25, 15], [50, 15]), arc(50, 40, 28, 25, -90, 90), line([25, 65]))],
  Q: [arc(50, 63, 38, 48, -90, -450), line([55, 85], [85, 118])],
  R: [
    line([25, 15], [25, 115]),
    join(line([25, 15], [50, 15]), arc(50, 40, 28, 25, -90, 90), line([25, 65])),
    line([48, 65], [78, 115]),
  ],
  S: [join(arc(50, 38, 28, 23, -35, -270), arc(50, 88, 30, 27, -90, 150))],
  T: [line([50, 15], [50, 115]), line([20, 15], [80, 15])],
  U: [join(line([23, 15], [23, 80]), arc(50, 80, 27, 35, 180, 0), line([77, 15]))],
  V: [line([18, 15], [50, 115], [82, 15])],
  W: [line([10, 15], [30, 115], [50, 45], [70, 115], [90, 15])],
  X: [line([20, 15], [80, 115]), line([80, 15], [20, 115])],
  Y: [line([20, 15], [50, 65]), line([80, 15], [50, 65]), line([50, 65], [50, 115])],
  Z: [line([22, 15], [78, 15], [22, 115], [78, 115])],

  /* ----------------------------- small letters ----------------------------- */
  a: [arc(48, 85, 26, 30, -45, -360), line([74, 55], [74, 115])],
  b: [line([28, 15], [28, 115]), arc(52, 85, 26, 30, -150, 150)],
  c: [arc(52, 85, 26, 30, -40, -320)],
  d: [arc(48, 85, 26, 30, -45, -360), line([74, 15], [74, 115])],
  e: [join(line([24, 85], [76, 85]), arc(50, 85, 26, 30, 0, -320))],
  f: [join(arc(65, 36, 20, 20, -20, -180), line([45, 115])), line([28, 58], [66, 58])],
  g: [arc(48, 85, 26, 30, -45, -360), join(line([74, 55], [74, 128]), arc(50, 128, 24, 17, 0, 150))],
  h: [line([28, 15], [28, 115]), join(arc(50, 78, 22, 22, -180, 0), line([72, 115]))],
  i: [line([50, 55], [50, 115]), line([50, 24], [50, 36])],
  j: [join(line([45, 55], [45, 125]), arc(25, 125, 20, 20, 0, 110)), line([45, 24], [45, 36])],
  k: [line([28, 15], [28, 115]), line([72, 55], [28, 90]), line([45, 78], [76, 115])],
  l: [line([50, 15], [50, 115])],
  m: [
    line([20, 55], [20, 115]),
    join(arc(37, 76, 17, 20, -180, 0), line([54, 115])),
    join(arc(71, 76, 17, 20, -180, 0), line([88, 115])),
  ],
  n: [line([30, 55], [30, 115]), join(arc(50, 78, 20, 23, -180, 0), line([70, 115]))],
  o: [arc(50, 85, 27, 30, -90, -450)],
  p: [line([30, 55], [30, 145]), arc(54, 85, 26, 30, -150, 150)],
  q: [arc(48, 85, 26, 30, -45, -360), line([74, 55], [74, 145])],
  r: [line([32, 55], [32, 115]), arc(52, 78, 20, 22, -180, -60)],
  s: [join(arc(50, 70, 22, 15, -35, -270), arc(50, 100, 24, 15, -90, 150))],
  t: [join(line([45, 25], [45, 100]), arc(62, 100, 17, 15, 180, 60)), line([28, 58], [70, 58])],
  u: [join(line([28, 55], [28, 95]), arc(50, 95, 22, 20, 180, 60)), line([72, 55], [72, 115])],
  v: [line([25, 55], [50, 115], [75, 55])],
  w: [line([12, 55], [31, 115], [50, 70], [69, 115], [88, 55])],
  x: [line([28, 55], [72, 115]), line([72, 55], [28, 115])],
  y: [line([25, 55], [50, 112]), line([75, 55], [38, 142])],
  z: [line([28, 55], [72, 55], [28, 115], [72, 115])],
};

/** a picture word for each letter: "A is for Apple". All emoji are Unicode 11 or older. */
export const LETTER_WORD: Record<string, { word: string; emoji: string }> = {
  A: { word: 'Apple', emoji: '🍎' },
  B: { word: 'Ball', emoji: '⚽' },
  C: { word: 'Cat', emoji: '🐱' },
  D: { word: 'Dog', emoji: '🐶' },
  E: { word: 'Egg', emoji: '🥚' },
  F: { word: 'Fish', emoji: '🐟' },
  G: { word: 'Grapes', emoji: '🍇' },
  H: { word: 'Horse', emoji: '🐴' },
  I: { word: 'Ice cream', emoji: '🍦' },
  J: { word: 'Jam', emoji: '🍯' },
  K: { word: 'Key', emoji: '🔑' },
  L: { word: 'Lion', emoji: '🦁' },
  M: { word: 'Moon', emoji: '🌙' },
  N: { word: 'Nose', emoji: '👃' },
  O: { word: 'Octopus', emoji: '🐙' },
  P: { word: 'Pig', emoji: '🐷' },
  Q: { word: 'Queen', emoji: '👑' },
  R: { word: 'Rainbow', emoji: '🌈' },
  S: { word: 'Sun', emoji: '☀️' },
  T: { word: 'Tree', emoji: '🌳' },
  U: { word: 'Umbrella', emoji: '☔' },
  V: { word: 'Violin', emoji: '🎻' },
  W: { word: 'Whale', emoji: '🐋' },
  X: { word: 'X-ray', emoji: '🦴' },
  Y: { word: 'Yacht', emoji: '⛵' },
  Z: { word: 'Zebra', emoji: '🦓' },
};

export const wordFor = (letter: string) => LETTER_WORD[letter.toUpperCase()];
