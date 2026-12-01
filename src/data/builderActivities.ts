/**
 * builderActivities.ts
 *
 * Builder Workshop as DATA, same idea as cookingRecipes.ts.
 * Every activity is a short list of steps; every step uses a stage that
 * already exists (gather, sort, time, stir, pour, scrub, decorate), so there
 * are NO new components in this file.
 *
 * Starter set: 5 skills. More can be added later by adding an entry here and
 * moving the matching line from builderLaterSkills back into
 * builderWorkshopSkills in gameData.ts.
 *
 * Every id MUST match a skill id in gameData.ts.
 * All emoji are Unicode 11 or older so they show on every phone.
 */

import { Activity } from './activityTypes';

const SILLY = [
  { icon: '⚽', name: 'a football' },
  { icon: '🧦', name: 'a sock' },
  { icon: '🍌', name: 'a banana' },
  { icon: '🖍️', name: 'a crayon' },
  { icon: '🦆', name: 'a duck' },
];

export const BUILDER_ACTIVITIES: Record<string, Activity> = {
  /* ---------------------------------------------------------------- */
  toolmatch: {
    id: 'toolmatch',
    title: 'Tool Matching',
    hook: 'Every job needs the right tool. Can you match them?',
    result: { icon: '🧰', name: 'packed toolbox' },
    learned: 'Matching a tool to its job · sorting into groups · packing for a task',
    funFact: 'A builder with the right tool can finish a job in half the time!',
    steps: [
      {
        kind: 'sort',
        say: 'Which tool does each job need? Drag it to the right tool!',
        bins: [
          { id: 'hammer', label: 'Hammer', icon: '🔨', color: '#F97316' },
          { id: 'wrench', label: 'Wrench', icon: '🔧', color: '#3B82F6' },
          { id: 'brush', label: 'Paintbrush', icon: '🖌️', color: '#A855F7' },
          { id: 'ruler', label: 'Ruler', icon: '📏', color: '#22C55E' },
        ],
        items: [
          { icon: '📌', name: 'knock in a nail', bin: 'hammer' },
          { icon: '🖼️', name: 'hang a picture', bin: 'hammer' },
          { icon: '🔩', name: 'tighten a bolt', bin: 'wrench' },
          { icon: '🚰', name: 'fix a tap', bin: 'wrench' },
          { icon: '🎨', name: 'paint a wall', bin: 'brush' },
          { icon: '🏡', name: 'paint a fence', bin: 'brush' },
          { icon: '📐', name: 'measure a shelf', bin: 'ruler' },
          { icon: '🚪', name: 'measure a door', bin: 'ruler' },
        ],
      },
      {
        kind: 'gather',
        say: 'Now pack the toolbox with the builder tools!',
        vessel: { icon: '🧰', label: 'toolbox' },
        need: [
          { icon: '🔨', name: 'a hammer' },
          { icon: '🔧', name: 'a wrench' },
          { icon: '📏', name: 'a ruler' },
        ],
        decoys: SILLY.slice(0, 4),
        decoyQuip: 'That is not a builder tool! Silly.',
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  hammer: {
    id: 'hammer',
    title: 'Using a Hammer',
    hook: 'Time to hammer some nails, safely!',
    result: { icon: '🏅', name: 'hammer helper' },
    learned: 'Safe tool use · gentle taps then firm hits · timing and control',
    funFact: 'People have been using hammers for over 3 million years!',
    steps: [
      {
        kind: 'gather',
        say: 'Get ready! Put the hammer, nails and gloves in the toolbox.',
        vessel: { icon: '🧰', label: 'toolbox' },
        need: [
          { icon: '🔨', name: 'a hammer' },
          { icon: '📌', name: 'nails' },
          { icon: '🧤', name: 'gloves' },
        ],
        decoys: SILLY.slice(0, 4),
        decoyQuip: 'That does not go in a toolbox!',
      },
      {
        kind: 'time',
        say: 'Tap gently first. Stop in the green!',
        zoneStart: 38,
        zoneWidth: 36,
        speed: 32,
        sceneIcon: '📌',
        actionLabel: 'Tap!',
        lateQuip: 'Too hard! Start with a gentle tap.',
      },
      {
        kind: 'time',
        say: 'Now hit it firmly. Stop in the green!',
        zoneStart: 58,
        zoneWidth: 22,
        speed: 46,
        sceneIcon: '📌',
        actionLabel: 'Bang!',
        lateQuip: 'Oops, bent the nail! Try again.',
      },
      {
        kind: 'time',
        say: 'One more nail. You are getting good at this!',
        zoneStart: 60,
        zoneWidth: 18,
        speed: 52,
        sceneIcon: '🖼️',
        actionLabel: 'Bang!',
        lateQuip: 'Missed the nail! Go again.',
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  measuring: {
    id: 'measuring',
    title: 'Measuring',
    hook: 'Measure twice, cut once. That is the builder rule!',
    result: { icon: '📏', name: 'perfect cut' },
    learned: 'Reading a scale · half of a number · measuring before cutting',
    funFact: 'Builders always measure twice and cut once, so nothing gets wasted!',
    steps: [
      {
        kind: 'gather',
        say: 'Collect your measuring things.',
        vessel: { icon: '🧰', label: 'toolbox' },
        need: [
          { icon: '📏', name: 'a ruler' },
          { icon: '✏️', name: 'a pencil' },
          { icon: '📐', name: 'a set square' },
        ],
        decoys: [SILLY[0], SILLY[2], SILLY[4]],
        decoyQuip: 'You cannot measure with that!',
      },
      {
        kind: 'pour',
        say: 'Pull the tape out to the line. Stop at six!',
        target: 60,
        tolerance: 10,
        liquid: { icon: '📏', name: 'measuring tape', color: '#FACC15' },
        amountLabel: 'six',
      },
      {
        kind: 'pour',
        say: 'Now half of six. That is three!',
        target: 30,
        tolerance: 9,
        liquid: { icon: '📏', name: 'measuring tape', color: '#FACC15' },
        amountLabel: 'three',
      },
      {
        kind: 'time',
        say: 'Cut on the line. Stop in the green!',
        zoneStart: 50,
        zoneWidth: 18,
        speed: 46,
        sceneIcon: '✂️',
        actionLabel: 'Snip!',
        lateQuip: 'Too far! Measure twice, cut once.',
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  screwdriver: {
    id: 'screwdriver',
    title: 'Using a Screwdriver',
    hook: 'This toy robot has loose screws. Can you fix it?',
    result: { icon: '🤖', name: 'fixed robot' },
    learned: 'Turning to tighten · right tool for the job · finishing a repair',
    funFact: 'A screw holds things together much better than a nail!',
    steps: [
      {
        kind: 'gather',
        say: 'Get the screws and the screwdriver for the robot!',
        vessel: { icon: '🧰', label: 'toolbox' },
        need: [
          { icon: '🔩', name: 'screws' },
          { icon: '🔧', name: 'a screwdriver' },
          { icon: '🤖', name: 'the robot' },
        ],
        decoys: [SILLY[0], SILLY[1], SILLY[3]],
        decoyQuip: 'Not for fixing a robot!',
      },
      {
        kind: 'stir',
        say: 'Turn the screwdriver round and round!',
        turns: 4,
        vesselIcon: '🔩',
        fromColor: '#E2E8F0',
        toColor: '#64748B',
        becomes: 'a tight screw',
      },
      {
        kind: 'stir',
        say: 'One more screw. Round and round!',
        turns: 5,
        vesselIcon: '🔩',
        fromColor: '#E2E8F0',
        toColor: '#64748B',
        becomes: 'a snug screw',
      },
      {
        kind: 'scrub',
        say: 'All fixed! Rub the robot clean and shiny.',
        distance: 800,
        dirtyIcon: '🤖',
        cleanIcon: '🤖',
      },
    ],
  },

  /* ---------------------------------------------------------------- */
  birdhouse: {
    id: 'birdhouse',
    title: 'Build a Birdhouse',
    hook: 'Let us build a cosy home for the birds!',
    result: { icon: '🏠', name: 'birdhouse' },
    learned: 'Planning a build · sanding · hammering · making it your own',
    funFact: 'Over 50 kinds of birds will happily move into a birdhouse!',
    steps: [
      {
        kind: 'gather',
        say: 'First, get your building tools ready.',
        vessel: { icon: '🧰', label: 'toolbox' },
        need: [
          { icon: '📏', name: 'a ruler' },
          { icon: '🔨', name: 'a hammer' },
          { icon: '📌', name: 'nails' },
        ],
        decoys: SILLY.slice(0, 4),
        decoyQuip: 'Birds do not need that!',
      },
      {
        kind: 'scrub',
        say: 'Sand the wood until it is smooth. Rub back and forth!',
        distance: 800,
        dirtyIcon: '🏠',
        cleanIcon: '🏠',
      },
      {
        kind: 'time',
        say: 'Nail the walls together. Stop in the green!',
        zoneStart: 52,
        zoneWidth: 24,
        speed: 44,
        sceneIcon: '🏠',
        actionLabel: 'Bang!',
        lateQuip: 'Oops, a crooked wall! Try again.',
      },
      {
        kind: 'time',
        say: 'Now nail on the roof!',
        zoneStart: 58,
        zoneWidth: 20,
        speed: 50,
        sceneIcon: '🏠',
        actionLabel: 'Bang!',
        lateQuip: 'The roof slipped! Go again.',
      },
      {
        kind: 'decorate',
        say: 'Paint your birdhouse any way you like!',
        base: '🏠',
        frostings: [
          { name: 'sunny yellow', color: '#FFD966' },
          { name: 'sky blue', color: '#7EC8F0' },
          { name: 'barn red', color: '#E0533F' },
          { name: 'leaf green', color: '#8FDCA6' },
          { name: 'pretty pink', color: '#FF8FB1' },
          { name: 'grape purple', color: '#B79CEB' },
        ],
        toppings: [
          { icon: '🌸', name: 'flower' },
          { icon: '🍃', name: 'leaf' },
          { icon: '⭐', name: 'star' },
          { icon: '❤️', name: 'heart' },
          { icon: '🐦', name: 'bird' },
          { icon: '🌈', name: 'rainbow' },
        ],
      },
    ],
  },
};

/** Order the starter skills appear in the list: easy to proud finish. */
export const BUILDER_STARTER_IDS = ['toolmatch', 'hammer', 'measuring', 'screwdriver', 'birdhouse'];

export const getBuilderActivity = (skillId: string): Activity | null =>
  BUILDER_ACTIVITIES[skillId] ?? null;
