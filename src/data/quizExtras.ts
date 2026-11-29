// ============================================================
// QUIZ QUESTIONS — batch 3: Space, Where animals live, Around the home
// Same shape as every other quiz question. Every picture is an emoji from
// Unicode 11 or older, and every answer word has a picture in answerIcons.ts
// so pre-readers can answer from the pictures.
// ============================================================

import type { QuizQuestion } from './gameData';

export const extraQuizQuestions: QuizQuestion[] = [
  // ---------- space ----------
  { question: 'What shines in the sky during the day?', emoji: '☀️', options: ['Sun', 'Moon', 'Comet', 'Rocket'], correct: 0, category: 'space' },
  { question: 'What do we see shining in the sky at night?', emoji: '🌙', options: ['Sun', 'Moon', 'Rainbow', 'Cloud'], correct: 1, category: 'space' },
  { question: 'What is this?', emoji: '🚀', options: ['Plane', 'Bus', 'Rocket', 'Boat'], correct: 2, category: 'space' },
  { question: 'Which one do astronomers use to look at stars?', emoji: '🔭', options: ['Spoon', 'Broom', 'Clock', 'Telescope'], correct: 3, category: 'space' },
  { question: 'What is the name of our home planet?', emoji: '🌍', options: ['Earth', 'Sun', 'Moon', 'Star'], correct: 0, category: 'space' },
  { question: 'What twinkles in the night sky?', emoji: '🌌', options: ['Cars', 'Stars', 'Shoes', 'Cakes'], correct: 1, category: 'space' },
  { question: 'What has a long glowing tail and flies through space?', emoji: '☄️', options: ['Rocket', 'Satellite', 'Comet', 'Sun'], correct: 2, category: 'space' },
  { question: 'What goes around the Earth and helps phones and maps work?', emoji: '🛰️', options: ['Bus', 'Plane', 'Boat', 'Satellite'], correct: 3, category: 'space' },
  { question: 'Which one is a star that gives us light and warmth?', emoji: '⭐', options: ['Sun', 'Moon', 'Earth', 'Rocket'], correct: 0, category: 'space' },
  { question: 'How many Moons does the Earth have?', emoji: '🌙', options: ['2', '1', '5', '10'], correct: 1, category: 'space' },
  { question: 'Which one is make-believe, from space stories?', emoji: '👽', options: ['Dog', 'Fish', 'Alien', 'Duck'], correct: 2, category: 'space' },

  // ---------- where animals live ----------
  { question: 'Where do fish live?', emoji: '🐟', options: ['Desert', 'Mountain', 'Cave', 'Ocean'], correct: 3, category: 'habitats' },
  { question: 'Where do camels live?', emoji: '🐪', options: ['Desert', 'Ocean', 'Pond', 'Beach'], correct: 0, category: 'habitats' },
  { question: 'Where do cows and sheep live?', emoji: '🐄', options: ['Ocean', 'Farm', 'Desert', 'Cave'], correct: 1, category: 'habitats' },
  { question: 'Where do bees live?', emoji: '🐝', options: ['Nest', 'Cave', 'Beehive', 'Pond'], correct: 2, category: 'habitats' },
  { question: 'Where do birds lay their eggs?', emoji: '🐦', options: ['Cave', 'Ocean', 'Desert', 'Nest'], correct: 3, category: 'habitats' },
  { question: 'Where do bats sleep?', emoji: '🦇', options: ['Cave', 'Farm', 'Beach', 'Pond'], correct: 0, category: 'habitats' },
  { question: 'Which animal lives in the ocean?', emoji: '🌊', options: ['Lion', 'Whale', 'Cow', 'Camel'], correct: 1, category: 'habitats' },
  { question: 'Which animal lives on a farm?', emoji: '🚜', options: ['Shark', 'Penguin', 'Cow', 'Monkey'], correct: 2, category: 'habitats' },
  { question: 'Which animal lives in a pond?', emoji: '🐸', options: ['Lion', 'Camel', 'Elephant', 'Frog'], correct: 3, category: 'habitats' },
  { question: 'Which animal lives in the hot, dry desert?', emoji: '🏜️', options: ['Camel', 'Whale', 'Penguin', 'Duck'], correct: 0, category: 'habitats' },
  { question: 'Which animal lives in the rainforest?', emoji: '🌴', options: ['Cow', 'Monkey', 'Camel', 'Shark'], correct: 1, category: 'habitats' },
  { question: 'Which animal lives on the grassy savanna?', emoji: '🦒', options: ['Whale', 'Penguin', 'Giraffe', 'Frog'], correct: 2, category: 'habitats' },
  { question: 'Which animal climbs high up the rocky mountains?', emoji: '🏔️', options: ['Fish', 'Frog', 'Crab', 'Goat'], correct: 3, category: 'habitats' },
  { question: 'Which animal walks on the beach?', emoji: '🏖️', options: ['Crab', 'Cow', 'Lion', 'Bat'], correct: 0, category: 'habitats' },

  // ---------- around the home ----------
  { question: 'Where do we sleep at night?', emoji: '🌙', options: ['Sofa', 'Bed', 'Bath', 'Door'], correct: 1, category: 'home' },
  { question: 'What do we use to open and lock a door?', emoji: '🚪', options: ['Spoon', 'Soap', 'Key', 'Plate'], correct: 2, category: 'home' },
  { question: 'What do we use to eat soup?', emoji: '🍲', options: ['Broom', 'Key', 'Soap', 'Spoon'], correct: 3, category: 'home' },
  { question: 'What do we use to sweep the floor?', emoji: '🏠', options: ['Broom', 'Spoon', 'Plate', 'Clock'], correct: 0, category: 'home' },
  { question: 'What tells us the time?', emoji: '🕐', options: ['Soap', 'Clock', 'Door', 'Bed'], correct: 1, category: 'home' },
  { question: 'What do we use to wash our hands and kill germs?', emoji: '🙌', options: ['Key', 'Plate', 'Soap', 'Broom'], correct: 2, category: 'home' },
  { question: 'What lights up a dark room?', emoji: '🏠', options: ['Spoon', 'Plate', 'Soap', 'Light Bulb'], correct: 3, category: 'home' },
  { question: 'Where do we have a bath?', emoji: '🛁', options: ['Bathtub', 'Sofa', 'Clock', 'Door'], correct: 0, category: 'home' },
  { question: 'What do we put our food on?', emoji: '🍽️', options: ['Key', 'Plate', 'Broom', 'Bed'], correct: 1, category: 'home' },
  { question: 'What do we use to call a friend?', emoji: '📱', options: ['Spoon', 'Broom', 'Phone', 'Soap'], correct: 2, category: 'home' },
  { question: 'Where do we sit to watch TV?', emoji: '📺', options: ['Bathtub', 'Door', 'Shower', 'Sofa'], correct: 3, category: 'home' },
  { question: 'What do we watch shows on?', emoji: '📺', options: ['TV', 'Broom', 'Spoon', 'Key'], correct: 0, category: 'home' },
  { question: 'Water falls from this to wash us. What is it?', emoji: '🚿', options: ['Sofa', 'Shower', 'Clock', 'Door'], correct: 1, category: 'home' },
];
