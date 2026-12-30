// The presets that a history can start with, beside the seed: base/rules/presets.csv.
import { rules } from '../shared/lists.mjs';

export const PRESETS = Object.fromEntries(rules('presets').map(({ name, ...numbers }) => [name, Object.fromEntries(Object.entries(numbers).map(([what, number]) => [what, +number]))]));
const STATS = ['ambition', 'courage', 'loyalty', 'strength'];
// A child already has a part of the change from the parents.
const OWN_PART = 0.7;
const FIRST_DAY = 1041;

// Moves the stats of each person one time: the people of the first day, and each person who is born later.
export function presetYear({ preset, folk }) {
  if (!preset) return;
  for (const one of Object.values(folk.all)) {
    if (one.moved || one.ambition === undefined) continue;
    one.moved = true;
    const part = one.born > FIRST_DAY && one.parents?.length ? OWN_PART : 1;
    for (const stat of STATS) one[stat] = Math.max(1, Math.min(10, Math.round(one[stat] + preset[stat] * part)));
  }
}

// "food" is the first day. The preset stays with it for the whole history.
// Rule: century 10.
export function withPreset(food, name = 'wiki') {
  if (!Object.hasOwn(PRESETS, name)) throw new Error(`No preset "${name}". There are: ${Object.keys(PRESETS).join(', ')}.`);
  const preset = PRESETS[name];
  food.preset = preset;
  for (const order of Object.values(food.orders.all)) order.finds = Math.round(order.finds * preset.white_stones);
  presetYear(food);
  return food;
}
