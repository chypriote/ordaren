// A ruler goes to war for the metal of a town, also without a quarrel.
import { aimFor, fightFor, friendship } from '../food/hunger.mjs';
import { dares } from '../towns/state.mjs';
import { less } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { fears, keepsWord } from './pacts.mjs';
import { caution } from './supply.mjs';
import { wantsMetal } from './target.mjs';

const EAGER = 0.04;
// The wish for a far town halves with each so many km.
const HALVES = 600;
const FRIENDS = 3;

// The one war for metal that this ruler starts now, or null.
// Rules: war 4, war 52.
export function forMetal(food, lands, who, luck) {
  if (!who.ruler || who.hungry || who.holder || food.year < who.tired) return null;
  for (const land of lands) {
    if (land === who || !land.ruler || land.holder || land.ruler === who.ruler) continue;
    const wants = wantsMetal(land, who);
    if (!wants || !luck.happens(EAGER * wants * 0.5 ** ((way(who.name, land.name)?.km ?? Infinity) / HALVES))) continue;
    const aim = aimFor(lands, who, land, luck);
    if (!aim || aim.villages) continue;
    const dared = Math.min(1, aim.wish) * dares(land) * fears(food, land.name) * keepsWord(food, who.name, land.name, who.ruler.loyalty) * caution(food, who.name, land.name) * less(friendship(food, who.name, land.name), FRIENDS);
    if (!luck.happens(dared)) continue;
    const attack = fightFor(food, lands, who, land, aim, luck);
    if (attack) return { ...attack, metal: true };
  }
  return null;
}
