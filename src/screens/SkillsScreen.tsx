import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { GameBackground } from '../components/Background';
import Navigation from '../components/Navigation';
import Celebration from '../components/Celebration';
import { careerCategories, SkillCategory, SkillItem } from '../data/gameData';
import { GameProgress } from '../store/gameStore';
import { playClick, playCorrect, playWrong, playComplete } from '../utils/sounds';

// ---- KidSpark rebuild ----
import CategoryGrid from '../components/CategoryGrid';
import MyStuffShelf from '../components/MyStuffShelf';
import ItemIcon from '../components/mechanics/ItemIcon';
import SkillActivity from '../games/SkillActivity';
import { getActivity, isRebuilt } from '../data/skillActivities';
import { shadowFor } from '../data/categoryTiers';
import { visibleItems, isNewSkill } from '../data/skillCurriculum';
import { STEP_LABEL } from '../data/activityTypes';
import SparkMascot from '../components/SparkMascot';
import { playSparkVoice, subscribeSparkSpeaking } from '../utils/sparkVoice';
import { getCompletedSkills, markSkillComplete, primeSeenUnlocksOnce } from '../utils/skillProgress';

interface SkillsScreenProps {
  progress: GameProgress;
  onBack: () => void;
  onComplete: (stars: number) => void;
}

type View = 'career-select' | 'skill-list' | 'skill-detail' | 'my-stuff';

// Stars earned per skill (best result), kept on this device.
const STARS_KEY = 'kidspark.skillStars.v1';
const loadSkillStars = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(STARS_KEY) || '{}') || {};
  } catch {
    return {};
  }
};
const saveSkillStars = (skillId: string, stars: number): Record<string, number> => {
  const all = loadSkillStars();
  all[skillId] = Math.max(all[skillId] || 0, stars);
  try {
    localStorage.setItem(STARS_KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
  return all;
};

// Activity data for each skill - defines what items to collect/assemble
const SKILL_ACTIVITIES: Record<string, {
  intro: string;
  correctItems: string[];
  allItems: string[];
  finalResult: string;
  successMessage: string;
}> = {
  // ============================================
  // 🍳 COOKING STUDIO
  // ============================================
  'sandwich': {
    intro: 'Build a yummy sandwich!',
    correctItems: ['🍞', '🥬', '🍅', '🧀', '🍞'],
    allItems: ['🍞', '🧀', '🍅', '🥬', '🍔', '🍟', '🍦', '🍿', '🍫', '🥚'],
    finalResult: '🥪',
    successMessage: 'Delicious sandwich ready!'
  },
  'baking': {
    intro: 'Bake a delicious cake!',
    correctItems: ['🌾', '🥚', '🥛', '🍯', '🎂'],
    allItems: ['🌾', '🥚', '🥛', '🍯', '🎂', '🍅', '🥩', '🌶️', '🧅', '🥕'],
    finalResult: '🎂',
    successMessage: 'Yummy cake baked!'
  },
  'cupcake': {
    intro: 'Decorate colorful cupcakes!',
    correctItems: ['🧁', '🍓', '🍫', '🌈', '⭐'],
    allItems: ['🧁', '🍓', '🍫', '🌈', '⭐', '🥕', '🥬', '🌶️', '🧅', '🥩'],
    finalResult: '🧁',
    successMessage: 'Beautiful cupcakes!'
  },
  'pizza': {
    intro: 'Make a tasty pizza!',
    correctItems: ['🍞', '🍅', '🧀', '🌶️', '🍄'],
    allItems: ['🍞', '🧀', '🍅', '🥩', '🌶️', '🥬', '🍄', '🥒', '🧅', '🍎'],
    finalResult: '🍕',
    successMessage: 'Delicious pizza ready!'
  },
  'burger': {
    intro: 'Build the perfect burger!',
    correctItems: ['🍞', '🥩', '🧀', '🥬', '🍅'],
    allItems: ['🍞', '🥩', '🧀', '🥬', '🍅', '🥕', '🍎', '🍿', '🍇', '🥭'],
    finalResult: '🍔',
    successMessage: 'Perfect burger!'
  },
  'juice': {
    intro: 'Squeeze fresh juice!',
    correctItems: ['🍊', '🍋', '🍏', '🍇'],
    allItems: ['🍊', '🍋', '🍏', '🍇', '🍅', '🥕', '🥩', '🧀', '🍔', '🍟'],
    finalResult: '🧃',
    successMessage: 'Fresh juice made!'
  },
  'vegwash': {
    intro: 'Wash the vegetables!',
    correctItems: ['🥬', '🥕', '🥒', '🌽', '🥦'],
    allItems: ['🥬', '🥕', '🥒', '🌽', '🥦', '🍦', '🍫', '🍔', '🍿', '🎂'],
    finalResult: '✨',
    successMessage: 'All clean and fresh!'
  },
  'mixing': {
    intro: 'Mix ingredients together!',
    correctItems: ['🥛', '🥚', '🌾', '🍯'],
    allItems: ['🥛', '🥚', '🌾', '🍯', '🌶️', '🧅', '🍔', '🍟', '🍕', '🥩'],
    finalResult: '🥣',
    successMessage: 'Well mixed!'
  },
  'safety': {
    intro: 'Choose safe kitchen items!',
    correctItems: ['🧤', '🧯', '🧼', '🥽'],
    allItems: ['🧤', '🧯', '🧼', '🥽', '🎮', '🎪', '🎨', '⚽', '🎈', '🎭'],
    finalResult: '✅',
    successMessage: 'Safety first!'
  },
  'recipe': {
    intro: 'Follow recipe steps in order!',
    correctItems: ['📖', '🥣', '🥄', '🍽️'],
    allItems: ['📖', '🥣', '🥄', '🍽️', '🎮', '📱', '📺', '🎧', '📚', '✏️'],
    finalResult: '👨‍🍳',
    successMessage: 'Recipe followed!'
  },
  'salad': {
    intro: 'Make a healthy salad!',
    correctItems: ['🥬', '🍅', '🥒', '🥕', '🌽'],
    allItems: ['🥬', '🍅', '🥒', '🥕', '🌽', '🍦', '🍫', '🎂', '🍔', '🍟'],
    finalResult: '🥗',
    successMessage: 'Healthy salad!'
  },
  'smoothie': {
    intro: 'Blend a yummy smoothie!',
    correctItems: ['🍓', '🍌', '🥛', '🍯'],
    allItems: ['🍓', '🍌', '🥛', '🍯', '🍔', '🥩', '🍟', '🌶️', '🧅', '🍕'],
    finalResult: '🥤',
    successMessage: 'Yummy smoothie!'
  },
  'cookie': {
    intro: 'Bake sweet cookies!',
    correctItems: ['🌾', '🥚', '🧈', '🍫'],
    allItems: ['🌾', '🥚', '🧈', '🍫', '🍅', '🥬', '🌶️', '🧅', '🥩', '🍔'],
    finalResult: '🍪',
    successMessage: 'Delicious cookies!'
  },
  'pancake': {
    intro: 'Make fluffy pancakes!',
    correctItems: ['🌾', '🥛', '🥚', '🧈'],
    allItems: ['🌾', '🥛', '🥚', '🧈', '🍔', '🍟', '🍫', '🍅', '🥬', '🍕'],
    finalResult: '🥞',
    successMessage: 'Perfect pancakes!'
  },

  // ============================================
  // 💄 BEAUTY & FASHION STUDIO
  // ============================================
  'dressup': {
    intro: 'Choose a complete outfit!',
    correctItems: ['👗', '👠', '👜', '👒'],
    allItems: ['👗', '👠', '👜', '👒', '🍕', '🚗', '📱', '🎮', '⚽', '🔨'],
    finalResult: '💃',
    successMessage: 'Stylish outfit!'
  },
  'hairstyle': {
    intro: 'Style your hair!',
    correctItems: ['💇', '💧', '🎀', '🪞'],
    allItems: ['💇', '💧', '🎀', '🪞', '🍔', '🚗', '⚽', '🎮', '📱', '🎨'],
    finalResult: '👱‍♀️',
    successMessage: 'Beautiful hair!'
  },
  'facepainting': {
    intro: 'Paint a fun design!',
    correctItems: ['🎨', '🖌️', '💧', '⭐'],
    allItems: ['🎨', '🖌️', '💧', '⭐', '🍔', '🚗', '📱', '🎮', '⚽', '📚'],
    finalResult: '🎭',
    successMessage: 'Amazing face paint!'
  },
  'nailart': {
    intro: 'Create colorful nails!',
    correctItems: ['💅', '💎', '⭐', '🌈'],
    allItems: ['💅', '💎', '⭐', '🌈', '🍔', '🚗', '⚽', '📱', '🎨', '📚'],
    finalResult: '💅',
    successMessage: 'Pretty nails!'
  },
  'accessory': {
    intro: 'Add stylish accessories!',
    correctItems: ['👜', '👒', '🕶️', '💍'],
    allItems: ['👜', '👒', '🕶️', '💍', '🍔', '🚗', '📱', '🎮', '⚽', '🎨'],
    finalResult: '✨',
    successMessage: 'So stylish!'
  },
  'colorcoord': {
    intro: 'Match beautiful colors!',
    correctItems: ['🔴', '🌸', '🌷', '❤️'],
    allItems: ['🔴', '🌸', '🌷', '❤️', '🍔', '⚽', '🚗', '📱', '🎮', '📚'],
    finalResult: '🎨',
    successMessage: 'Perfect colors!'
  },
  'fashiondesign': {
    intro: 'Design an outfit!',
    correctItems: ['✏️', '📏', '🎨', '🧵'],
    allItems: ['✏️', '📏', '🎨', '🧵', '🍔', '🚗', '⚽', '🎮', '📱', '🍕'],
    finalResult: '👗',
    successMessage: 'Amazing design!'
  },
  'jewelry': {
    intro: 'Make pretty jewelry!',
    correctItems: ['💎', '🔴', '🔵', '🟡'],
    allItems: ['💎', '🔴', '🔵', '🟡', '🍔', '🚗', '⚽', '🎮', '📱', '🎨'],
    finalResult: '📿',
    successMessage: 'Beautiful jewelry!'
  },
  'braiding': {
    intro: 'Braid the hair!',
    correctItems: ['👱‍♀️', '🎀', '💧', '🪞'],
    allItems: ['👱‍♀️', '🎀', '💧', '🪞', '🍔', '🚗', '⚽', '🎮', '📱', '📚'],
    finalResult: '👧',
    successMessage: 'Beautiful braids!'
  },
  'sewing': {
    intro: 'Sew with needle and thread!',
    correctItems: ['🧵', '🪡', '📏', '✂️'],
    allItems: ['🧵', '🪡', '📏', '✂️', '🍔', '🚗', '⚽', '🎮', '📱', '🍕'],
    finalResult: '👕',
    successMessage: 'Great sewing!'
  },

  // ============================================
  // 🔨 BUILDER WORKSHOP
  // ============================================
  'hammer': {
    intro: 'Hammer some nails!',
    correctItems: ['🔨', '📌', '🪵', '📐'],
    allItems: ['🔨', '📌', '🪵', '📐', '🍔', '🎮', '⚽', '📱', '🎨', '📚'],
    finalResult: '🏗️',
    successMessage: 'Great hammering!'
  },
  'screwdriver': {
    intro: 'Use the screwdriver!',
    correctItems: ['🪛', '🔩', '🔧', '🪵'],
    allItems: ['🪛', '🔩', '🔧', '🪵', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '✅',
    successMessage: 'Well screwed in!'
  },
  'wrench': {
    intro: 'Use the wrench!',
    correctItems: ['🔧', '🔩', '⚙️', '🛠️'],
    allItems: ['🔧', '🔩', '⚙️', '🛠️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🔧',
    successMessage: 'Tight and secure!'
  },
  'measuring': {
    intro: 'Measure with tools!',
    correctItems: ['📏', '📐', '✏️', '📝'],
    allItems: ['📏', '📐', '✏️', '📝', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '📊',
    successMessage: 'Perfectly measured!'
  },
  'sawing': {
    intro: 'Cut wood safely!',
    correctItems: ['🪚', '🪵', '📐', '🥽'],
    allItems: ['🪚', '🪵', '📐', '🥽', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🪵',
    successMessage: 'Clean cut!'
  },
  'drilling': {
    intro: 'Drill some holes!',
    correctItems: ['🔩', '🪵', '📏', '🥽'],
    allItems: ['🔩', '🪵', '📏', '🥽', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '⚫',
    successMessage: 'Perfect holes!'
  },
  'buildchair': {
    intro: 'Build a chair!',
    correctItems: ['🪵', '🔨', '🔩', '📏'],
    allItems: ['🪵', '🔨', '🔩', '📏', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🪑',
    successMessage: 'Sturdy chair!'
  },
  'repairbike': {
    intro: 'Fix the bicycle!',
    correctItems: ['🔧', '🛞', '⚙️', '🚲'],
    allItems: ['🔧', '🛞', '⚙️', '🚲', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🚴',
    successMessage: 'Bike fixed!'
  },
  'toolmatch': {
    intro: 'Match the right tools!',
    correctItems: ['🔨', '🪛', '🔧', '🪚'],
    allItems: ['🔨', '🪛', '🔧', '🪚', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🧰',
    successMessage: 'Right tools!'
  },
  'fixtoy': {
    intro: 'Fix the broken toy!',
    correctItems: ['🔧', '🧸', '🩹', '✨'],
    allItems: ['🔧', '🧸', '🩹', '✨', '🍔', '⚽', '📱', '🎮', '🎨', '📚'],
    finalResult: '🧸',
    successMessage: 'Toy fixed!'
  },
  'birdhouse': {
    intro: 'Build a birdhouse!',
    correctItems: ['🪵', '🔨', '🔩', '🐦'],
    allItems: ['🪵', '🔨', '🔩', '🐦', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🏠',
    successMessage: 'Cozy birdhouse!'
  },
  'painting': {
    intro: 'Paint the wood!',
    correctItems: ['🖌️', '🎨', '🪵', '💧'],
    allItems: ['🖌️', '🎨', '🪵', '💧', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🎨',
    successMessage: 'Beautiful paint!'
  },

  // ============================================
  // ⚙️ ENGINEERING LAB
  // ============================================
  'bridge': {
    intro: 'Build a strong bridge!',
    correctItems: ['🌉', '🧱', '🔩', '📏'],
    allItems: ['🌉', '🧱', '🔩', '📏', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌉',
    successMessage: 'Strong bridge!'
  },
  'house': {
    intro: 'Build a house!',
    correctItems: ['🧱', '🚪', '🪟', '🏠'],
    allItems: ['🧱', '🚪', '🪟', '🏠', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🏡',
    successMessage: 'Beautiful house!'
  },
  'roads': {
    intro: 'Design a road!',
    correctItems: ['🛣️', '🚦', '🚧', '🚗'],
    allItems: ['🛣️', '🚦', '🚧', '🚗', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🛣️',
    successMessage: 'Smooth road!'
  },
  'tower': {
    intro: 'Build a tall tower!',
    correctItems: ['🗼', '🧱', '📐', '📏'],
    allItems: ['🗼', '🧱', '📐', '📏', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🗼',
    successMessage: 'Tall tower!'
  },
  'gears': {
    intro: 'Connect the gears!',
    correctItems: ['⚙️', '🔩', '🛠️', '🔧'],
    allItems: ['⚙️', '🔩', '🛠️', '🔧', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '⚙️',
    successMessage: 'Gears working!'
  },
  'pulley': {
    intro: 'Build a pulley system!',
    correctItems: ['⚙️', '🪢', '⚖️', '🔗'],
    allItems: ['⚙️', '🪢', '⚖️', '🔗', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🏗️',
    successMessage: 'Pulley works!'
  },
  'crane': {
    intro: 'Operate the crane!',
    correctItems: ['🏗️', '🔗', '📦', '⚙️'],
    allItems: ['🏗️', '🔗', '📦', '⚙️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🏗️',
    successMessage: 'Crane operational!'
  },
  'pipes': {
    intro: 'Connect the pipes!',
    correctItems: ['🔧', '💧', '🚰', '🛠️'],
    allItems: ['🔧', '💧', '🚰', '🛠️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🚿',
    successMessage: 'Water flowing!'
  },
  'circuit': {
    intro: 'Light up the bulb!',
    correctItems: ['🔋', '💡', '⚡', '🔌'],
    allItems: ['🔋', '💡', '⚡', '🔌', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '💡',
    successMessage: 'Light is on!'
  },
  'solar': {
    intro: 'Set up solar power!',
    correctItems: ['☀️', '🔋', '💡', '⚡'],
    allItems: ['☀️', '🔋', '💡', '⚡', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '☀️',
    successMessage: 'Solar power ready!'
  },
  'windmill': {
    intro: 'Build a windmill!',
    correctItems: ['💨', '⚙️', '🏗️', '🌪️'],
    allItems: ['💨', '⚙️', '🏗️', '🌪️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌬️',
    successMessage: 'Windmill spinning!'
  },
  'robot': {
    intro: 'Design a robot!',
    correctItems: ['🤖', '⚙️', '🔩', '💻'],
    allItems: ['🤖', '⚙️', '🔩', '💻', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🤖',
    successMessage: 'Robot alive!'
  },

  // ============================================
  // 🏭 FACTORY SIMULATOR
  // ============================================
  'toyfactory': {
    intro: 'Make toys in factory!',
    correctItems: ['🧸', '🎁', '📦', '✨'],
    allItems: ['🧸', '🎁', '📦', '✨', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🧸',
    successMessage: 'Toys made!'
  },
  'chocolate': {
    intro: 'Make chocolate bars!',
    correctItems: ['🍫', '🥛', '🍯', '📦'],
    allItems: ['🍫', '🥛', '🍯', '📦', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🍫',
    successMessage: 'Yummy chocolate!'
  },
  'juicefactory': {
    intro: 'Make juice bottles!',
    correctItems: ['🍊', '💧', '🍶', '📦'],
    allItems: ['🍊', '💧', '🍶', '📦', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🧃',
    successMessage: 'Juice bottled!'
  },
  'carfactory': {
    intro: 'Assemble a car!',
    correctItems: ['🚗', '🛞', '⚙️', '🔧'],
    allItems: ['🚗', '🛞', '⚙️', '🔧', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🚗',
    successMessage: 'Car ready!'
  },
  'furniture': {
    intro: 'Build furniture!',
    correctItems: ['🪵', '🔨', '🪑', '🔩'],
    allItems: ['🪵', '🔨', '🪑', '🔩', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🪑',
    successMessage: 'Nice furniture!'
  },
  'recycle': {
    intro: 'Sort recyclables!',
    correctItems: ['♻️', '🥤', '📰', '🗑️'],
    allItems: ['♻️', '🥤', '📰', '🗑️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '♻️',
    successMessage: 'Great recycling!'
  },
  'assembly': {
    intro: 'Work on assembly line!',
    correctItems: ['📦', '⚙️', '🔧', '✅'],
    allItems: ['📦', '⚙️', '🔧', '✅', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🏭',
    successMessage: 'Assembled!'
  },
  'packing': {
    intro: 'Pack the boxes!',
    correctItems: ['📦', '🎁', '📋', '✂️'],
    allItems: ['📦', '🎁', '📋', '✂️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '📦',
    successMessage: 'All packed!'
  },
  'quality': {
    intro: 'Check quality!',
    correctItems: ['🔍', '✅', '📋', '⭐'],
    allItems: ['🔍', '✅', '📋', '⭐', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '💯',
    successMessage: 'Top quality!'
  },

  // ============================================
  // 🚗 VEHICLE GARAGE
  // ============================================
  'carrepair': {
    intro: 'Fix the car!',
    correctItems: ['🚗', '🔧', '⚙️', '🛠️'],
    allItems: ['🚗', '🔧', '⚙️', '🛠️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🚗',
    successMessage: 'Car fixed!'
  },
  'carwash': {
    intro: 'Wash the car!',
    correctItems: ['🚗', '🧽', '💧', '🧼'],
    allItems: ['🚗', '🧽', '💧', '🧼', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '✨',
    successMessage: 'Sparkling clean!'
  },
  'paintcar': {
    intro: 'Paint the car!',
    correctItems: ['🎨', '🖌️', '🚗', '💧'],
    allItems: ['🎨', '🖌️', '🚗', '💧', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🚗',
    successMessage: 'Beautiful color!'
  },
  'tirechange': {
    intro: 'Change the tires!',
    correctItems: ['🛞', '🔧', '⚙️', '🚗'],
    allItems: ['🛞', '🔧', '⚙️', '🚗', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🛞',
    successMessage: 'New tires!'
  },
  'fillfuel': {
    intro: 'Fill the fuel!',
    correctItems: ['⛽', '🚗', '💧', '📊'],
    allItems: ['⛽', '🚗', '💧', '📊', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '⛽',
    successMessage: 'Tank full!'
  },
  'checkengine': {
    intro: 'Check the engine!',
    correctItems: ['🔍', '⚙️', '🔧', '📋'],
    allItems: ['🔍', '⚙️', '🔧', '📋', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '✅',
    successMessage: 'Engine perfect!'
  },
  'buildbike': {
    intro: 'Build a bicycle!',
    correctItems: ['🛞', '⚙️', '🔧', '🚲'],
    allItems: ['🛞', '⚙️', '🔧', '🚲', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🚲',
    successMessage: 'Bike ready!'
  },
  'raceprep': {
    intro: 'Prepare for race!',
    correctItems: ['🏎️', '🛞', '⛽', '🏁'],
    allItems: ['🏎️', '🛞', '⛽', '🏁', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🏆',
    successMessage: 'Ready to race!'
  },
  'buildcar': {
    intro: 'Design your car!',
    correctItems: ['🚗', '🛞', '🎨', '⚙️'],
    allItems: ['🚗', '🛞', '🎨', '⚙️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🚙',
    successMessage: 'Dream car!'
  },
  'airplane': {
    intro: 'Learn airplane parts!',
    correctItems: ['✈️', '🛩️', '🚁', '🛬'],
    allItems: ['✈️', '🛩️', '🚁', '🛬', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '✈️',
    successMessage: 'Flying high!'
  },

  // ============================================
  // 🌱 GARDEN & FARM
  // ============================================
  'plantflowers': {
    intro: 'Plant flowers!',
    correctItems: ['🌱', '🪴', '💧', '☀️', '🌸'],
    allItems: ['🌱', '🪴', '💧', '☀️', '🌸', '🍔', '⚽', '🎮', '📱', '🎨'],
    finalResult: '🌺',
    successMessage: 'Flowers blooming!'
  },
  'growveggies': {
    intro: 'Grow vegetables!',
    correctItems: ['🌱', '💧', '☀️', '🥕'],
    allItems: ['🌱', '💧', '☀️', '🥕', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🥕',
    successMessage: 'Fresh veggies!'
  },
  'watering': {
    intro: 'Water the plants!',
    correctItems: ['💧', '🚿', '🌱', '☀️'],
    allItems: ['💧', '🚿', '🌱', '☀️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌿',
    successMessage: 'Plants happy!'
  },
  'harvest': {
    intro: 'Harvest fruits!',
    correctItems: ['🍎', '🍊', '🍇', '🧺'],
    allItems: ['🍎', '🍊', '🍇', '🧺', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🍎',
    successMessage: 'Fresh harvest!'
  },
  'feedanimals': {
    intro: 'Feed the animals!',
    correctItems: ['🌽', '🥕', '🐄', '🐔'],
    allItems: ['🌽', '🥕', '🐄', '🐔', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🐮',
    successMessage: 'Happy animals!'
  },
  'decorategarden': {
    intro: 'Decorate the garden!',
    correctItems: ['🌸', '🌷', '🪴', '🦋'],
    allItems: ['🌸', '🌷', '🪴', '🦋', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌷',
    successMessage: 'Beautiful garden!'
  },
  'composting': {
    intro: 'Make compost!',
    correctItems: ['🍎', '🥬', '🍌', '♻️'],
    allItems: ['🍎', '🥬', '🍌', '♻️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌱',
    successMessage: 'Great compost!'
  },
  'butterflygarden': {
    intro: 'Attract butterflies!',
    correctItems: ['🌸', '🌺', '🌻', '🦋'],
    allItems: ['🌸', '🌺', '🌻', '🦋', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🦋',
    successMessage: 'Butterflies came!'
  },
  'herbgarden': {
    intro: 'Grow herbs!',
    correctItems: ['🌿', '🪴', '💧', '☀️'],
    allItems: ['🌿', '🪴', '💧', '☀️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌿',
    successMessage: 'Fresh herbs!'
  },
  'treeplanting': {
    intro: 'Plant a tree!',
    correctItems: ['🌱', '🪴', '💧', '🌳'],
    allItems: ['🌱', '🪴', '💧', '🌳', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌳',
    successMessage: 'Tree growing!'
  },

  // ============================================
  // 🏥 MEDICAL CLINIC
  // ============================================
  'heartbeat': {
    intro: 'Check the heartbeat!',
    correctItems: ['💓', '🩺', '👂', '📋'],
    allItems: ['💓', '🩺', '👂', '📋', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '❤️',
    successMessage: 'Heart is healthy!'
  },
  'bandage': {
    intro: 'Apply the bandage!',
    correctItems: ['🩹', '🧴', '💧', '🩺'],
    allItems: ['🩹', '🧴', '💧', '🩺', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '❤️‍🩹',
    successMessage: 'All better!'
  },
  'temperature': {
    intro: 'Check temperature!',
    correctItems: ['🌡️', '📋', '💊', '🩺'],
    allItems: ['🌡️', '📋', '💊', '🩺', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌡️',
    successMessage: 'Temperature checked!'
  },
  'dental': {
    intro: 'Take care of teeth!',
    correctItems: ['🦷', '🪥', '💧', '🧴'],
    allItems: ['🦷', '🪥', '💧', '🧴', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '😁',
    successMessage: 'Shiny teeth!'
  },
  'eyecheck': {
    intro: 'Check the eyes!',
    correctItems: ['👁️', '🔍', '📋', '👓'],
    allItems: ['👁️', '🔍', '📋', '👓', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '👀',
    successMessage: 'Eyes are great!'
  },
  'healthy': {
    intro: 'Choose healthy items!',
    correctItems: ['🥗', '🏃', '💧', '😴'],
    allItems: ['🥗', '🏃', '💧', '😴', '🍔', '🍟', '🍕', '🍫', '🍦', '🍿'],
    finalResult: '💪',
    successMessage: 'Super healthy!'
  },
  'firstaid': {
    intro: 'First aid kit!',
    correctItems: ['🩹', '💊', '🧴', '🩺'],
    allItems: ['🩹', '💊', '🧴', '🩺', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🏥',
    successMessage: 'First aid ready!'
  },
  'handwash': {
    intro: 'Wash your hands!',
    correctItems: ['💧', '🧼', '🫧', '🖐️'],
    allItems: ['💧', '🧼', '🫧', '🖐️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '✨',
    successMessage: 'Clean hands!'
  },
  'xray': {
    intro: 'X-ray examination!',
    correctItems: ['🩻', '🦴', '📋', '💻'],
    allItems: ['🩻', '🦴', '📋', '💻', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🦴',
    successMessage: 'X-ray done!'
  },
  'ambulance': {
    intro: 'Emergency response!',
    correctItems: ['🚑', '🩺', '🏥', '⚡'],
    allItems: ['🚑', '🩺', '🏥', '⚡', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🚑',
    successMessage: 'Help on the way!'
  },

  // ============================================
  // 🎨 ART & DESIGN
  // ============================================
  'drawing': {
    intro: 'Draw a picture!',
    correctItems: ['✏️', '📄', '🎨', '🖌️'],
    allItems: ['✏️', '📄', '🎨', '🖌️', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🖼️',
    successMessage: 'Beautiful drawing!'
  },
  'artpainting': {
    intro: 'Paint a masterpiece!',
    correctItems: ['🎨', '🖌️', '🖼️', '💧'],
    allItems: ['🎨', '🖌️', '🖼️', '💧', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🖼️',
    successMessage: 'Masterpiece!'
  },
  'pottery': {
    intro: 'Make pottery!',
    correctItems: ['🏺', '💧', '🎨', '🔥'],
    allItems: ['🏺', '💧', '🎨', '🔥', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🏺',
    successMessage: 'Nice pottery!'
  },
  'origami': {
    intro: 'Fold origami!',
    correctItems: ['📄', '✂️', '🦢', '📐'],
    allItems: ['📄', '✂️', '🦢', '📐', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🦢',
    successMessage: 'Beautiful origami!'
  },
  'crafts': {
    intro: 'Make a craft!',
    correctItems: ['✂️', '📄', '🎨', '🖌️'],
    allItems: ['✂️', '📄', '🎨', '🖌️', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🎁',
    successMessage: 'Amazing craft!'
  },
  'stickers': {
    intro: 'Design stickers!',
    correctItems: ['🎨', '✏️', '✂️', '⭐'],
    allItems: ['🎨', '✏️', '✂️', '⭐', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🏷️',
    successMessage: 'Cool stickers!'
  },
  'poster': {
    intro: 'Create a poster!',
    correctItems: ['📃', '✏️', '🎨', '🖌️'],
    allItems: ['📃', '✏️', '🎨', '🖌️', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '📃',
    successMessage: 'Great poster!'
  },
  'sculpting': {
    intro: 'Sculpt something!',
    correctItems: ['🗿', '🎨', '🛠️', '💧'],
    allItems: ['🗿', '🎨', '🛠️', '💧', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🗿',
    successMessage: 'Amazing sculpture!'
  },
  'collage': {
    intro: 'Make a collage!',
    correctItems: ['🖼️', '📄', '✂️', '🎨'],
    allItems: ['🖼️', '📄', '✂️', '🎨', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🎨',
    successMessage: 'Cool collage!'
  },
  'tiedye': {
    intro: 'Create tie-dye!',
    correctItems: ['👕', '🌈', '💧', '🎨'],
    allItems: ['👕', '🌈', '💧', '🎨', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🌈',
    successMessage: 'Colorful!'
  },

  // ============================================
  // 💻 CODING & ROBOTICS
  // ============================================
  'basiccode': {
    intro: 'Write your first code!',
    correctItems: ['💻', '⌨️', '🖱️', '📝'],
    allItems: ['💻', '⌨️', '🖱️', '📝', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '👨‍💻',
    successMessage: 'You coded!'
  },
  'robotcontrol': {
    intro: 'Control the robot!',
    correctItems: ['🤖', '🎮', '📱', '⚙️'],
    allItems: ['🤖', '🎮', '📱', '⚙️', '🍔', '⚽', '🎨', '🍕', '📚', '🎈'],
    finalResult: '🤖',
    successMessage: 'Robot obeys!'
  },
  'buildrobot': {
    intro: 'Build a robot!',
    correctItems: ['🤖', '⚙️', '🔩', '💡'],
    allItems: ['🤖', '⚙️', '🔩', '💡', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🦾',
    successMessage: 'Robot ready!'
  },
  'logic': {
    intro: 'Solve the puzzle!',
    correctItems: ['🧩', '💡', '🔍', '✅'],
    allItems: ['🧩', '💡', '🔍', '✅', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🧠',
    successMessage: 'Smart thinking!'
  },
  'animation': {
    intro: 'Create animation!',
    correctItems: ['🎬', '💻', '🎨', '🎭'],
    allItems: ['🎬', '💻', '🎨', '🎭', '🍔', '⚽', '🎮', '📱', '📚', '🍕'],
    finalResult: '🎬',
    successMessage: 'Cool animation!'
  },
  'movement': {
    intro: 'Program movement!',
    correctItems: ['⬆️', '⬇️', '⬅️', '➡️'],
    allItems: ['⬆️', '⬇️', '⬅️', '➡️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🏃',
    successMessage: 'Moving!'
  },
  'loops': {
    intro: 'Use loops!',
    correctItems: ['🔁', '🔄', '➰', '💻'],
    allItems: ['🔁', '🔄', '➰', '💻', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🔁',
    successMessage: 'Loop works!'
  },
  'debugging': {
    intro: 'Fix the bug!',
    correctItems: ['🐛', '🔍', '🛠️', '✅'],
    allItems: ['🐛', '🔍', '🛠️', '✅', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '✅',
    successMessage: 'Bug fixed!'
  },
  'gamedesign': {
    intro: 'Design a game!',
    correctItems: ['🎮', '👾', '🏆', '🎯'],
    allItems: ['🎮', '👾', '🏆', '🎯', '🍔', '⚽', '📱', '💻', '🎨', '📚'],
    finalResult: '🎮',
    successMessage: 'Fun game!'
  },
  'appinventor': {
    intro: 'Create an app!',
    correctItems: ['📱', '💻', '🎨', '⚙️'],
    allItems: ['📱', '💻', '🎨', '⚙️', '🍔', '⚽', '🎮', '📚', '🍕', '🎈'],
    finalResult: '📱',
    successMessage: 'App created!'
  },

  // ============================================
  // 🔬 SCIENCE LAB
  // ============================================
  'volcano': {
    intro: 'Make a volcano!',
    correctItems: ['🌋', '🧪', '💧', '🔴'],
    allItems: ['🌋', '🧪', '💧', '🔴', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌋',
    successMessage: 'Volcano erupted!'
  },
  'fossil': {
    intro: 'Dig for fossils!',
    correctItems: ['🦕', '🔨', '🔍', '🦴'],
    allItems: ['🦕', '🔨', '🔍', '🦴', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🦖',
    successMessage: 'Amazing fossil!'
  },
  'microscope': {
    intro: 'Use the microscope!',
    correctItems: ['🔬', '💧', '🧪', '📋'],
    allItems: ['🔬', '💧', '🧪', '📋', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🔬',
    successMessage: 'Amazing view!'
  },
  'weather': {
    intro: 'Track the weather!',
    correctItems: ['☀️', '🌧️', '⛅', '🌡️'],
    allItems: ['☀️', '🌧️', '⛅', '🌡️', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌤️',
    successMessage: 'Weather tracked!'
  },
  'planets': {
    intro: 'Learn about planets!',
    correctItems: ['🌍', '🪐', '🌙', '⭐'],
    allItems: ['🌍', '🪐', '🌙', '⭐', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌌',
    successMessage: 'Space explorer!'
  },
  'static': {
    intro: 'Static electricity!',
    correctItems: ['⚡', '🎈', '💇', '📄'],
    allItems: ['⚡', '🎈', '💇', '📄', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '⚡',
    successMessage: 'Zap!'
  },
  'telescope': {
    intro: 'Look at stars!',
    correctItems: ['🔭', '⭐', '🌙', '🌌'],
    allItems: ['🔭', '⭐', '🌙', '🌌', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌟',
    successMessage: 'Beautiful stars!'
  },
  'chemistry': {
    intro: 'Mix chemicals!',
    correctItems: ['🧪', '⚗️', '💧', '🧴'],
    allItems: ['🧪', '⚗️', '💧', '🧴', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🧪',
    successMessage: 'Chemistry magic!'
  },
  'magnets': {
    intro: 'Play with magnets!',
    correctItems: ['🧲', '🔩', '📎', '🔧'],
    allItems: ['🧲', '🔩', '📎', '🔧', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🧲',
    successMessage: 'Magnets stick!'
  },
  'plants': {
    intro: 'Study plants!',
    correctItems: ['🌱', '💧', '☀️', '🪴'],
    allItems: ['🌱', '💧', '☀️', '🪴', '🍔', '⚽', '🎮', '📱', '🎨', '📚'],
    finalResult: '🌿',
    successMessage: 'Plant grew!'
  },

  // Default fallback for any missing skills
  'default': {
    intro: 'Complete this skill!',
    correctItems: ['⭐', '✨', '💫', '🌟'],
    allItems: ['⭐', '✨', '💫', '🌟', '🎈', '🎉', '🎊', '🏆', '🎁', '💝'],
    finalResult: '🎉',
    successMessage: 'Well done!'
  }
};

const getActivityForSkill = (skillId: string) => {
  return SKILL_ACTIVITIES[skillId] || SKILL_ACTIVITIES.default;
};

const SkillsScreen: React.FC<SkillsScreenProps> = ({ progress, onBack, onComplete }) => {
  const [view, setView] = useState<View>('career-select');
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<SkillItem | null>(null);
  const [completedSkills, setCompletedSkills] = useState<string[]>(() => getCompletedSkills());
  const [skillStars, setSkillStars] = useState<Record<string, number>>(() => loadSkillStars());
  const [sparkTalking, setSparkTalking] = useState(false);

  // Children see a small starter set per category (see data/skillCurriculum.ts).
  const visibleCategories = useMemo<SkillCategory[]>(
    () => careerCategories.map((c) => ({ ...c, items: visibleItems(c.id, c.items) })),
    []
  );

  useEffect(() => subscribeSparkSpeaking(setSparkTalking), []);
  const [showCelebration, setShowCelebration] = useState(false);
  const [collectedItems, setCollectedItems] = useState<string[]>([]);
  const [wrongTaps, setWrongTaps] = useState<number[]>([]);
  const [shuffledItems, setShuffledItems] = useState<string[]>([]);

  // Mark whatever is already unlocked as "seen" the first time only, so an
  // existing player isn't shown three unlock popups in a row.
  useEffect(() => {
    primeSeenUnlocksOnce();
  }, []);

  // Shuffle items when skill changes (old tap-in-order game)
  useEffect(() => {
    if (selectedSkill) {
      const activity = getActivityForSkill(selectedSkill.id);
      const combined = [...new Set([...activity.correctItems, ...activity.allItems])];
      const shuffled = [...combined].sort(() => Math.random() - 0.5);
      setShuffledItems(shuffled);
      setCollectedItems([]);
      setWrongTaps([]);
    }
  }, [selectedSkill]);

  const handleCategorySelect = (cat: SkillCategory) => {
    setSelectedCategory(cat);
    setView('skill-list');
  };

  const handleSkillSelect = (skill: SkillItem) => {
    playClick();
    setSelectedSkill(skill);
    setView('skill-detail');
  };

  // Called by the new engine when a rebuilt activity finishes
  const handleActivityComplete = (earned: number) => {
    if (selectedSkill) {
      setCompletedSkills(markSkillComplete(selectedSkill.id));
      setSkillStars(saveSkillStars(selectedSkill.id, earned));
    }
    onComplete(earned);
  };

  const handleItemTap = (item: string, index: number) => {
    if (!selectedSkill) return;
    const activity = getActivityForSkill(selectedSkill.id);

    const nextExpectedItem = activity.correctItems[collectedItems.length];

    if (item === nextExpectedItem) {
      playCorrect();
      const newCollected = [...collectedItems, item];
      setCollectedItems(newCollected);

      if (newCollected.length === activity.correctItems.length) {
        setCompletedSkills(markSkillComplete(selectedSkill.id));
        setSkillStars(saveSkillStars(selectedSkill.id, 3));
        setTimeout(() => {
          playComplete();
          setShowCelebration(true);
          onComplete(3);
          setTimeout(() => {
            setShowCelebration(false);
            setView('skill-list');
            setSelectedSkill(null);
          }, 2500);
        }, 500);
      }
    } else {
      playWrong();
      setWrongTaps([...wrongTaps, index]);
      setTimeout(() => {
        setWrongTaps((prev) => prev.filter((i) => i !== index));
      }, 800);
    }
  };

  const handleReset = () => {
    playClick();
    if (selectedSkill) {
      const activity = getActivityForSkill(selectedSkill.id);
      const combined = [...new Set([...activity.correctItems, ...activity.allItems])];
      const shuffled = [...combined].sort(() => Math.random() - 0.5);
      setShuffledItems(shuffled);
      setCollectedItems([]);
      setWrongTaps([]);
    }
  };

  const goBackOne = () => {
    playClick();
    switch (view) {
      case 'skill-list':
        setView('career-select');
        setSelectedCategory(null);
        break;
      case 'skill-detail':
        setView('skill-list');
        setSelectedSkill(null);
        break;
      default:
        onBack();
    }
  };

  // =============================================
  // MY STUFF — everything the child has made
  // =============================================
  if (view === 'my-stuff') {
    return (
      <GameBackground variant="game">
        <div className="h-full flex flex-col overflow-x-hidden">
          <Navigation title="🗄️ My Stuff" onBack={() => setView('career-select')} stars={progress.stars} />
          <MyStuffShelf onBack={() => setView('career-select')} />
        </div>
      </GameBackground>
    );
  }

  // =============================================
  // CAREER SELECTION
  // =============================================
  if (view === 'career-select') {
    return (
      <GameBackground variant="game">
        <div className="h-full flex flex-col overflow-x-hidden">
          <Navigation title="🌟 Skills" onBack={() => { playClick(); onBack(); }} stars={progress.stars} />

          <div className="flex-1 overflow-y-auto px-4 md:px-6 pb-8">
            <CategoryGrid
              categories={visibleCategories}
              completedSkills={completedSkills}
              onSelect={handleCategorySelect}
            />

            {/* Stats + My Stuff */}
            <motion.div
              className="mt-6 text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <div className="inline-flex items-center gap-4 bg-white/95 rounded-2xl px-6 py-3 shadow-lg border-4 border-white">
                <div className="text-center">
                  <p
                    className="text-2xl font-bold text-purple-600"
                    style={{ fontFamily: "'Bubblegum One', cursive" }}
                  >
                    {completedSkills.length}
                  </p>
                  <p className="text-xs text-gray-500 font-semibold">Skills Done</p>
                </div>
                <div className="w-px h-10 bg-gray-200" />
                <button onClick={() => { playClick(); setView('my-stuff'); }} className="text-center">
                  <p className="text-2xl">🗄️</p>
                  <p className="text-xs text-gray-500 font-semibold">My Stuff</p>
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </GameBackground>
    );
  }

  // =============================================
  // SKILL LIST — a path: do them in order, Spark cheers you on
  // =============================================
  if (view === 'skill-list' && selectedCategory) {
    const catShadow = shadowFor(selectedCategory.id);
    const items = selectedCategory.items;
    const doneCount = items.filter((s) => completedSkills.includes(s.id)).length;
    const nextSkill = items.find((s) => !completedSkills.includes(s.id));
    const allDone = items.length > 0 && doneCount === items.length;
    const pct = items.length ? (doneCount / items.length) * 100 : 0;
    const catRebuilt = items.some((s) => isRebuilt(selectedCategory.id, s.id));

    const sparkLine = allDone
      ? 'You did them all! Amazing!'
      : doneCount === 0
      ? "Start with the first one. I'll help!"
      : `${items.length - doneCount} left. You can do it!`;

    return (
      <GameBackground variant="game">
        <div className="h-full flex flex-col overflow-x-hidden">
          <Navigation
            title={`${selectedCategory.emoji} ${selectedCategory.name}`}
            onBack={goBackOne}
            stars={progress.stars}
          />

          <div className="flex-1 overflow-y-auto" style={{ padding: '4px 16px 32px' }}>
            {/* header card: category, progress bar, Spark on the corner */}
            <motion.div
              className={`bg-gradient-to-r ${selectedCategory.gradient} text-white border-4 border-white`}
              style={{
                position: 'relative',
                borderRadius: 28,
                padding: '18px 16px',
                marginTop: 34,
                marginBottom: 16,
                boxShadow: `0 8px 0 ${catShadow}, 0 12px 25px rgba(0,0,0,0.2)`,
              }}
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
            >
              <button
                onClick={() => {
                  playClick();
                  playSparkVoice('hello');
                }}
                aria-label="Tap Spark"
                style={{ position: 'absolute', top: -40, right: 10, width: 88, background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <SparkMascot mode={sparkTalking ? 'talk' : allDone ? 'cheer' : 'hello'} className="w-full" />
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingRight: 70 }}>
                <motion.div
                  style={{ fontSize: 54, lineHeight: 1 }}
                  animate={{ scale: [1, 1.08, 1], rotate: [0, -5, 5, 0] }}
                  transition={{ duration: 2.4, repeat: Infinity }}
                >
                  {selectedCategory.emoji}
                </motion.div>
                <div style={{ flex: 1 }}>
                  <h3
                    className="text-xl md:text-2xl font-bold"
                    style={{ fontFamily: "'Bubblegum One', cursive", textShadow: '2px 2px 0 rgba(0,0,0,0.2)', lineHeight: 1.1 }}
                  >
                    {selectedCategory.name}
                  </h3>
                  <p className="text-white/90 text-xs md:text-sm" style={{ marginTop: 2 }}>
                    {sparkLine}
                  </p>
                </div>
              </div>

              <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1, height: 14, background: 'rgba(255,255,255,.3)', borderRadius: 999, overflow: 'hidden' }}>
                  <motion.div
                    style={{ height: '100%', background: '#fff', borderRadius: 999 }}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                  />
                </div>
                <span className="text-sm font-bold tabular-nums" style={{ minWidth: 38, textAlign: 'right' }}>
                  {doneCount}/{items.length}
                </span>
              </div>
            </motion.div>

            {/* the path */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: 14,
                maxWidth: 900,
                margin: '0 auto',
              }}
            >
              {items.map((skill, i) => {
                const isCompleted = completedSkills.includes(skill.id);
                const isNext = !allDone && nextSkill?.id === skill.id;
                const earned = skillStars[skill.id] || (isCompleted ? 3 : 0);
                const act = isRebuilt(selectedCategory.id, skill.id) ? getActivity(skill.id) : null;
                const stepIcons = act
                  ? Array.from(new Set(act.steps.map((s) => (STEP_LABEL[s.kind] || '').split(' ')[0]).filter(Boolean)))
                  : [];
                const fresh = isNewSkill(skill.id);

                return (
                  <motion.button
                    key={skill.id}
                    onClick={() => handleSkillSelect(skill)}
                    className="bg-white/95 text-left border-4"
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      borderRadius: 26,
                      padding: '14px 16px',
                      borderColor: isCompleted ? '#4ADE80' : isNext ? '#FBBF24' : '#fff',
                      background: isCompleted ? 'rgba(240,253,244,.97)' : isNext ? '#FFFBEB' : undefined,
                      boxShadow: isCompleted
                        ? '0 6px 0 #047857, 0 8px 20px rgba(0,0,0,0.1)'
                        : isNext
                        ? '0 6px 0 #D97706, 0 10px 24px rgba(245,158,11,.35)'
                        : `0 6px 0 ${catShadow}80, 0 8px 20px rgba(0,0,0,0.1)`,
                      minHeight: 96,
                    }}
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1, scale: isNext ? [1, 1.025, 1] : 1 }}
                    transition={isNext ? { delay: i * 0.05, scale: { duration: 1.8, repeat: Infinity } } : { delay: i * 0.05 }}
                    whileTap={{ scale: 0.96, y: 4 }}
                  >
                    {/* step number */}
                    <div
                      className={`bg-gradient-to-br ${selectedCategory.gradient} text-white font-bold`}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 999,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 14,
                        fontFamily: "'Bubblegum One', cursive",
                        flexShrink: 0,
                        border: '2px solid #fff',
                        boxShadow: '0 2px 0 rgba(0,0,0,.15)',
                      }}
                    >
                      {i + 1}
                    </div>

                    <div style={{ flexShrink: 0 }}>
                      <ItemIcon icon={skill.emoji} size={52} label={skill.name} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4
                        className="font-bold text-gray-800 text-base leading-tight"
                        style={{ fontFamily: "'Bubblegum One', cursive" }}
                      >
                        {skill.name}
                      </h4>
                      <p className="text-gray-500 text-xs leading-tight" style={{ marginTop: 2 }}>
                        {skill.description}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                        {isCompleted ? (
                          <span style={{ fontSize: 15, letterSpacing: 1 }}>
                            {[0, 1, 2].map((s) => (
                              <span key={s} style={s < earned ? undefined : { opacity: 0.25, filter: 'grayscale(1)' }}>
                                ⭐
                              </span>
                            ))}
                          </span>
                        ) : (
                          stepIcons.length > 0 && (
                            <span style={{ fontSize: 14, letterSpacing: 2, opacity: 0.85 }}>{stepIcons.join(' ')}</span>
                          )
                        )}
                        {isNext && (
                          <span
                            style={{
                              background: '#F59E0B',
                              color: '#fff',
                              fontSize: 11,
                              fontFamily: "'Bubblegum One', cursive",
                              padding: '2px 10px',
                              borderRadius: 999,
                            }}
                          >
                            {doneCount === 0 ? 'Start here ▶' : 'Next up ▶'}
                          </span>
                        )}
                      </div>
                    </div>

                    {isCompleted && (
                      <motion.div
                        className="bg-green-500 text-white font-bold border-2 border-white"
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 999,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 16,
                          flexShrink: 0,
                          boxShadow: '0 2px 6px rgba(0,0,0,.2)',
                        }}
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                      >
                        ✓
                      </motion.div>
                    )}

                    {fresh && !isCompleted && (
                      <div
                        style={{
                          position: 'absolute',
                          top: -8,
                          right: 12,
                          background: '#FFD63A',
                          color: '#7A3E00',
                          fontFamily: "'Bubblegum One', cursive",
                          fontSize: 11,
                          padding: '2px 10px',
                          borderRadius: 999,
                          border: '2px solid #fff',
                          boxShadow: '0 2px 0 rgba(0,0,0,.2)',
                        }}
                      >
                        NEW
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>

            {catRebuilt && (
              <p className="text-center text-gray-400 text-xs font-semibold" style={{ marginTop: 18 }}>
                ✨ More skills are coming soon!
              </p>
            )}
          </div>
        </div>
      </GameBackground>
    );
  }

  // =============================================
  // SKILL DETAIL
  // =============================================
  if (view === 'skill-detail' && selectedSkill && selectedCategory) {
    // ---------- rebuilt categories run the new engine ----------
    const rebuilt = getActivity(selectedSkill.id);

    if (rebuilt && isRebuilt(selectedCategory.id, selectedSkill.id)) {
      return (
        <GameBackground variant="game">
          <div className="h-full flex flex-col overflow-x-hidden">
            <Navigation
              title={`${selectedSkill.emoji} ${selectedSkill.name}`}
              onBack={goBackOne}
              stars={progress.stars}
            />
            <SkillActivity
              activity={rebuilt}
              categoryId={selectedCategory.id}
              gradient={selectedCategory.gradient}
              shadow={shadowFor(selectedCategory.id)}
              stars={progress.stars}
              onBack={goBackOne}
              onComplete={handleActivityComplete}
              ageBand="mid"
            />
          </div>
        </GameBackground>
      );
    }

    // ---------- original tap-in-order game (categories not yet rebuilt) ----------
    const activity = getActivityForSkill(selectedSkill.id);
    const totalNeeded = activity.correctItems.length;
    const progressPercent = (collectedItems.length / totalNeeded) * 100;
    const catShadow = shadowFor(selectedCategory.id);

    return (
      <GameBackground variant="game">
        <div className="h-full flex flex-col overflow-x-hidden">
          <Navigation
            title={`${selectedSkill.emoji} ${selectedSkill.name}`}
            onBack={goBackOne}
            stars={progress.stars}
            showProgress
            progress={progressPercent}
          />

          <Celebration show={showCelebration} message={activity.successMessage} stars={3} />

          <div className="flex-1 overflow-y-auto px-3 pb-4">
            <div className="max-w-2xl mx-auto">
              {/* Score bar */}
              <motion.div
                className={`bg-gradient-to-r ${selectedCategory.gradient} rounded-2xl p-3 mb-3 text-white shadow-lg border-4 border-white flex items-center justify-between`}
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
              >
                <div className="text-center flex-1">
                  <p className="text-xs opacity-90">Progress</p>
                  <p className="text-xl font-bold" style={{ fontFamily: "'Bubblegum One', cursive" }}>
                    {collectedItems.length}/{totalNeeded}
                  </p>
                </div>
                <div className="w-px h-10 bg-white/30" />
                <div className="text-center flex-1">
                  <p className="text-xs opacity-90">Category</p>
                  <p className="text-sm font-bold" style={{ fontFamily: "'Bubblegum One', cursive" }}>
                    {selectedCategory.name}
                  </p>
                </div>
                <div className="w-px h-10 bg-white/30" />
                <div className="text-center flex-1">
                  <p className="text-xs opacity-90">Stars</p>
                  <p
                    className="text-xl font-bold flex items-center justify-center gap-1"
                    style={{ fontFamily: "'Bubblegum One', cursive" }}
                  >
                    ⭐ {progress.stars}
                  </p>
                </div>
              </motion.div>

              {/* Instruction */}
              <motion.div
                className={`bg-gradient-to-br ${selectedCategory.gradient} rounded-3xl p-5 mb-3 text-white text-center shadow-xl border-4 border-white`}
                style={{ boxShadow: `0 6px 0 ${catShadow}, 0 8px 20px rgba(0,0,0,0.15)` }}
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
              >
                <motion.div
                  className="mb-2 flex justify-center"
                  animate={{ scale: [1, 1.15, 1], rotate: [0, -5, 5, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <ItemIcon icon={selectedSkill.emoji} size={72} label={selectedSkill.name} />
                </motion.div>
                <h2
                  className="text-xl md:text-2xl font-bold mb-1"
                  style={{ fontFamily: "'Bubblegum One', cursive", textShadow: '2px 2px 0 rgba(0,0,0,0.2)' }}
                >
                  {activity.intro}
                </h2>
                <p className="text-white/90 text-sm md:text-base">Tap items in the right order! 👆</p>
              </motion.div>

              {/* Collection area */}
              <motion.div
                className="bg-white/95 rounded-3xl p-4 md:p-5 mb-3 shadow-xl border-4 border-white"
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
              >
                <p
                  className="text-center text-base md:text-lg font-bold text-gray-700 mb-3"
                  style={{ fontFamily: "'Bubblegum One', cursive" }}
                >
                  🎯 Your Progress
                </p>

                <div className="flex justify-center items-center gap-2 flex-wrap min-h-[70px]">
                  {activity.correctItems.map((item, i) => (
                    <motion.div
                      key={i}
                      className={`rounded-2xl flex items-center justify-center border-4 shadow-lg ${
                        i < collectedItems.length
                          ? 'bg-gradient-to-br from-green-400 to-emerald-500 border-white'
                          : 'bg-gray-100 border-gray-300 border-dashed'
                      }`}
                      style={{
                        width: '60px',
                        height: '65px',
                        boxShadow:
                          i < collectedItems.length ? '0 4px 0 #047857' : 'inset 0 2px 4px rgba(0,0,0,0.05)',
                      }}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      {i < collectedItems.length ? (
                        <ItemIcon icon={collectedItems[i]} size={34} />
                      ) : (
                        <span className="text-gray-400 text-3xl">?</span>
                      )}
                    </motion.div>
                  ))}
                </div>

                {collectedItems.length === totalNeeded && (
                  <motion.div
                    className="text-center mt-4 bg-gradient-to-r from-yellow-100 to-orange-100 rounded-2xl p-4 border-4 border-yellow-300"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-2xl">✨</span>
                      <ItemIcon icon={activity.finalResult} size={40} />
                      <span className="text-2xl">✨</span>
                    </div>
                    <p
                      className="text-yellow-700 font-bold text-lg mt-2"
                      style={{ fontFamily: "'Bubblegum One', cursive" }}
                    >
                      {activity.successMessage}
                    </p>
                  </motion.div>
                )}
              </motion.div>

              <div className="mb-3 text-center">
                <p
                  className="text-base md:text-lg font-bold text-gray-700 bg-white/95 rounded-full px-6 py-3 inline-block shadow-lg border-4 border-white"
                  style={{ fontFamily: "'Bubblegum One', cursive" }}
                >
                  👆 Tap the correct items!
                </p>
              </div>

              {/* Available items */}
              <div className="grid grid-cols-4 md:grid-cols-5 gap-2 md:gap-3">
                {shuffledItems.map((item, i) => {
                  const isCollected =
                    collectedItems.filter((x) => x === item).length >=
                    activity.correctItems.filter((x) => x === item).length;
                  const isWrong = wrongTaps.includes(i);

                  return (
                    <motion.button
                      key={`${item}-${i}`}
                      onClick={() => !isCollected && handleItemTap(item, i)}
                      disabled={isCollected}
                      className={`aspect-square rounded-2xl flex items-center justify-center shadow-lg border-4 transition-all ${
                        isWrong
                          ? 'bg-red-200 border-red-500 scale-95'
                          : isCollected
                          ? 'bg-gray-100 border-gray-300 opacity-40'
                          : 'bg-white border-white hover:border-purple-300'
                      }`}
                      style={{
                        boxShadow: isWrong
                          ? '0 4px 0 #B91C1C'
                          : isCollected
                          ? 'none'
                          : '0 6px 0 rgba(0,0,0,0.15)',
                        minHeight: '75px',
                      }}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1, x: isWrong ? [-5, 5, -5, 5, 0] : 0 }}
                      transition={{ delay: i * 0.02, x: { duration: 0.3 } }}
                      whileHover={!isCollected ? { scale: 1.1, y: -3 } : {}}
                      whileTap={!isCollected ? { scale: 0.9, y: 3 } : {}}
                    >
                      {isCollected ? (
                        <span className="text-3xl text-green-500">✓</span>
                      ) : (
                        <ItemIcon icon={item} size={40} />
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {/* Reset */}
              {collectedItems.length > 0 && collectedItems.length < totalNeeded && (
                <motion.button
                  onClick={handleReset}
                  className="mt-4 mx-auto block bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-2xl px-6 py-4 font-bold shadow-lg border-4 border-white"
                  style={{
                    boxShadow: '0 6px 0 #C2410C, 0 8px 15px rgba(0,0,0,0.15)',
                    fontFamily: "'Bubblegum One', cursive",
                    fontSize: '1.1rem',
                    textShadow: '2px 2px 0 rgba(0,0,0,0.2)',
                  }}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95, y: 3 }}
                >
                  🔄 Try Again
                </motion.button>
              )}

              {/* Fun fact */}
              <motion.div
                className="mt-4 bg-gradient-to-r from-yellow-100 to-orange-100 rounded-2xl p-4 border-4 border-yellow-300 shadow-lg max-w-md mx-auto"
                style={{ boxShadow: '0 4px 0 #F59E0B, 0 6px 15px rgba(0,0,0,0.1)' }}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
              >
                <div className="flex items-start gap-2">
                  <span className="text-2xl md:text-3xl">💡</span>
                  <p
                    className="text-yellow-800 text-sm md:text-base font-bold flex-1"
                    style={{ fontFamily: "'Bubblegum One', cursive" }}
                  >
                    {selectedSkill.funFact}
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </GameBackground>
    );
  }

  return null;
};

export default SkillsScreen;





