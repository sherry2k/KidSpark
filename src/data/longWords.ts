/**
 * Longer picture words for "Build the Word" (Words hub).
 *
 * Same shape as the words in the app: { word, emoji, hint }.
 * medium level adds the 4-letter words, hard level adds the 4- and 5-letter words.
 * Easy level is unchanged (short words only).
 * All emoji are Unicode 11 or older, so they show on every phone.
 *
 * To add more: just add a line. Words that are already in the app's own list are skipped.
 */

export interface LongWord {
  word: string;
  emoji: string;
  hint: string;
}

export const LONG_WORDS_4: LongWord[] = [
  { word: 'frog', emoji: '🐸', hint: 'It says ribbit' },
  { word: 'fish', emoji: '🐟', hint: 'It swims in water' },
  { word: 'duck', emoji: '🦆', hint: 'It says quack' },
  { word: 'bear', emoji: '🐻', hint: 'A big furry animal' },
  { word: 'lion', emoji: '🦁', hint: 'The king of the jungle' },
  { word: 'bird', emoji: '🐦', hint: 'It can fly and sing' },
  { word: 'crab', emoji: '🦀', hint: 'It walks sideways' },
  { word: 'wolf', emoji: '🐺', hint: 'It howls at the moon' },
  { word: 'goat', emoji: '🐐', hint: 'It says maa' },
  { word: 'swan', emoji: '🦢', hint: 'A graceful white bird' },
  { word: 'cake', emoji: '🍰', hint: 'A sweet treat for a party' },
  { word: 'milk', emoji: '🥛', hint: 'A white drink from a cow' },
  { word: 'corn', emoji: '🌽', hint: 'Yellow and grows on a cob' },
  { word: 'star', emoji: '⭐', hint: 'It twinkles at night' },
  { word: 'moon', emoji: '🌙', hint: 'It shines at night' },
  { word: 'tree', emoji: '🌳', hint: 'It has leaves and branches' },
  { word: 'rose', emoji: '🌹', hint: 'A red flower' },
  { word: 'snow', emoji: '❄️', hint: 'White and cold in winter' },
  { word: 'rain', emoji: '🌧️', hint: 'Drops fall from the clouds' },
  { word: 'ship', emoji: '🚢', hint: 'A big boat on the sea' },
  { word: 'boat', emoji: '⛵', hint: 'It floats on water' },
  { word: 'bike', emoji: '🚲', hint: 'You pedal it' },
  { word: 'bell', emoji: '🔔', hint: 'Ding dong!' },
  { word: 'door', emoji: '🚪', hint: 'You open it to go in' },
  { word: 'book', emoji: '📖', hint: 'You read it' },
  { word: 'ball', emoji: '⚽', hint: 'You kick or throw it' },
  { word: 'drum', emoji: '🥁', hint: 'You hit it: boom boom!' },
  { word: 'shoe', emoji: '👟', hint: 'You wear it on your foot' },
  { word: 'sock', emoji: '🧦', hint: 'Keeps your foot warm' },
  { word: 'foot', emoji: '🦶', hint: 'You stand on it' },
  { word: 'hand', emoji: '✋', hint: 'It has five fingers' },
  { word: 'nose', emoji: '👃', hint: 'You smell with it' },
  { word: 'ring', emoji: '💍', hint: 'You wear it on a finger' },
];

export const LONG_WORDS_5: LongWord[] = [
  { word: 'apple', emoji: '🍎', hint: 'A red or green fruit' },
  { word: 'grape', emoji: '🍇', hint: 'Small and round, grows in bunches' },
  { word: 'lemon', emoji: '🍋', hint: 'Yellow and sour' },
  { word: 'mango', emoji: '🥭', hint: 'A sweet tropical fruit' },
  { word: 'peach', emoji: '🍑', hint: 'Soft and fuzzy fruit' },
  { word: 'melon', emoji: '🍈', hint: 'Big, green and juicy' },
  { word: 'pizza', emoji: '🍕', hint: 'Cheesy and round' },
  { word: 'bread', emoji: '🍞', hint: 'You make toast with it' },
  { word: 'candy', emoji: '🍬', hint: 'A sweet little treat' },
  { word: 'honey', emoji: '🍯', hint: 'Bees make it' },
  { word: 'horse', emoji: '🐴', hint: 'You can ride it' },
  { word: 'sheep', emoji: '🐑', hint: 'Soft wool, says baa' },
  { word: 'zebra', emoji: '🦓', hint: 'It has black and white stripes' },
  { word: 'tiger', emoji: '🐯', hint: 'A big cat with stripes' },
  { word: 'whale', emoji: '🐳', hint: 'The biggest animal in the sea' },
  { word: 'snake', emoji: '🐍', hint: 'It slithers and hisses' },
  { word: 'mouse', emoji: '🐭', hint: 'A tiny squeaky animal' },
  { word: 'camel', emoji: '🐫', hint: 'It has a hump' },
  { word: 'panda', emoji: '🐼', hint: 'Black and white, loves bamboo' },
  { word: 'train', emoji: '🚆', hint: 'It runs on tracks' },
  { word: 'plane', emoji: '✈️', hint: 'It flies in the sky' },
  { word: 'truck', emoji: '🚚', hint: 'A big vehicle that carries things' },
  { word: 'house', emoji: '🏠', hint: 'A place to live' },
  { word: 'cloud', emoji: '☁️', hint: 'White and fluffy in the sky' },
  { word: 'heart', emoji: '❤️', hint: 'A symbol of love' },
  { word: 'robot', emoji: '🤖', hint: 'A machine that beeps' },
  { word: 'earth', emoji: '🌍', hint: 'The planet we live on' },
  { word: 'piano', emoji: '🎹', hint: 'A music instrument with keys' },
  { word: 'shirt', emoji: '👕', hint: 'You wear it on your body' },
  { word: 'crown', emoji: '👑', hint: 'A king wears it' },
  { word: 'clock', emoji: '⏰', hint: 'It tells the time' },
];

/** which long words to add for a level (easy adds none) */
export const longWordsFor = (level?: string): LongWord[] => {
  if (level === 'hard') return [...LONG_WORDS_4, ...LONG_WORDS_5];
  if (level === 'easy') return [];
  return LONG_WORDS_4; // medium (the default)
};
