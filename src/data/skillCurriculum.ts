/**
 * skillCurriculum.ts — which skills a child SEES in each category.
 *
 * Every skill still lives in gameData.ts; nothing is deleted. This file just
 * decides the small starter set that shows, and in what order (easy first).
 * To release a skill later: add its id to the list for its category.
 *
 * For rebuilt categories a listed skill only shows if it really has a rebuilt
 * activity, so a typo here can never put the old tap game in front of a child.
 * Categories not listed here show all their skills, in gameData order.
 */

import { REBUILT_CATEGORIES, isRebuilt } from './skillActivities';

export const VISIBLE_SKILLS: Record<string, string[]> = {
  cooking: ['safety', 'sandwich', 'pizza', 'smoothie', 'baking', 'cupcake'],
  beauty: ['dressup', 'colorcoord', 'facepainting', 'hairstyle', 'nailart'],
  art: ['drawing', 'painting', 'stickers', 'collage', 'tiedye'],
  garden: ['plantflowers', 'growveggies', 'watering', 'feedanimals', 'harvest'],
  builder: ['toolmatch', 'hammer', 'measuring', 'screwdriver', 'birdhouse'],
  // not rebuilt yet: a short list of the best ones for now
  garage: ['carwash', 'fillfuel', 'tirechange', 'carrepair'],
  medical: ['handwash', 'bandage', 'temperature', 'dental'],
};

const MIN_SHOWN = 4;
const TARGET_SHOWN = 5;

export function visibleItems<T extends { id: string }>(categoryId: string, items: T[]): T[] {
  const ids = VISIBLE_SKILLS[categoryId];
  if (!ids) return items;
  const byId = new Map(items.map((s) => [s.id, s]));
  const rebuilt = REBUILT_CATEGORIES.includes(categoryId);
  const ok = (s: T) => !rebuilt || isRebuilt(categoryId, s.id);

  const picked = ids.map((id) => byId.get(id)).filter((s): s is T => !!s && ok(s));

  // Safety net: if some listed ids have no activity, top up from the category's
  // other playable skills so a category is never nearly empty.
  if (picked.length < MIN_SHOWN) {
    for (const s of items) {
      if (picked.length >= TARGET_SHOWN) break;
      if (!picked.includes(s) && ok(s)) picked.push(s);
    }
  }
  return picked;
}

/** Skills that carry a NEW ribbon, with the date the ribbon expires. */
export const NEW_SKILLS_UNTIL = '2026-12-31';
export const NEW_SKILL_IDS = ['toolmatch', 'hammer', 'measuring', 'screwdriver', 'birdhouse'];
export const isNewSkill = (id: string) => NEW_SKILL_IDS.includes(id) && Date.now() < Date.parse(NEW_SKILLS_UNTIL);

/** Categories that carry a NEW ribbon on the hub. */
export const NEW_CATEGORY_IDS = ['builder'];
export const isNewCategory = (id: string) => NEW_CATEGORY_IDS.includes(id) && Date.now() < Date.parse(NEW_SKILLS_UNTIL);
