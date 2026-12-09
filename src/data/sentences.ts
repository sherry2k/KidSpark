/**
 * Sentences for Sentence Builder (Words hub).
 *
 * Each sentence is a list of words (the first one already starts with a capital
 * letter; the full stop is added by the game). `pic` is the picture clue.
 *
 *   level 1 = 3 words     (easy start)
 *   level 2 = 4 words
 *   level 3 = 5-6 words
 *
 * To add a sentence, add one line. Keep emoji at Unicode 11 or older, and
 * avoid sentences whose words can be put in another sensible order.
 */

export interface SentenceItem {
  words: string[];
  pic: string;
  level: 1 | 2 | 3;
}

const s = (text: string, pic: string, level: 1 | 2 | 3): SentenceItem => ({ words: text.split(' '), pic, level });

export const SENTENCES: SentenceItem[] = [
  /* level 1 - 3 words */
  s('Dogs can bark', '🐶', 1),
  s('Birds can fly', '🐦', 1),
  s('Fish can swim', '🐟', 1),
  s('Frogs can jump', '🐸', 1),
  s('Cows say moo', '🐮', 1),
  s('Cats say meow', '🐱', 1),
  s('Bees make honey', '🐝', 1),
  s('Snow is cold', '❄️', 1),
  s('Fire is hot', '🔥', 1),
  s('I like cake', '🍰', 1),
  s('I love pizza', '🍕', 1),
  s('I eat apples', '🍎', 1),
  s('I like milk', '🥛', 1),
  s('We can run', '🏃', 1),

  /* level 2 - 4 words */
  s('The sun is hot', '☀️', 2),
  s('The dog can run', '🐕', 2),
  s('I like to read', '📖', 2),
  s('The bus is yellow', '🚌', 2),
  s('I ride my bike', '🚲', 2),
  s('The moon is bright', '🌙', 2),
  s('Fish live in water', '🐟', 2),
  s('Birds sing in trees', '🐦', 2),
  s('I drink cold milk', '🥛', 2),
  s('The baby is happy', '👶', 2),
  s('We eat red apples', '🍎', 2),
  s('The train is fast', '🚆', 2),
  s('A rabbit eats carrots', '🐰', 2),
  s('Rain falls from clouds', '☔', 2),
  s('I wear warm socks', '🧦', 2),

  /* level 3 - 5 or 6 words */
  s('The big dog can run', '🐕', 3),
  s('I see a red balloon', '🎈', 3),
  s('The small bird can fly', '🐦', 3),
  s('The cat is on the bed', '🐱', 3),
  s('I like to eat ice cream', '🍦', 3),
  s('The sun is in the sky', '☀️', 3),
  s('The frog jumps on a log', '🐸', 3),
  s('The boy kicks the ball', '⚽', 3),
  s('Mom bakes a yummy cake', '🎂', 3),
  s('A fish swims in the sea', '🐠', 3),
  s('The owl is awake at night', '🦉', 3),
  s('I read a book every day', '📚', 3),
  s('The penguin likes cold snow', '🐧', 3),
  s('We build a big snowman', '⛄', 3),
  s('We saw a rainbow today', '🌈', 3),
  s('Spark loves to learn new words', '⭐', 3),
  s('The girl has a red hat', '👧', 3),
  s('My dad drives a blue car', '🚗', 3),
];
