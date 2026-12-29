// Decides when the fishing families close the Mere, and when they open it again.
import { feel, quarrel } from './hunger.mjs';
import { less, more } from '../shared/scales.mjs';
import { PLACE } from '../shared/roads.mjs';

export const onWater = (name) => PLACE[name]?.t === 'stilt' || Boolean(PLACE[name]?.k.includes('on an island'));
const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;
const CLOSES = 0.02, AMONG = 1, COAST = 0.5, YEARS = [2, 5], PEACE = -3;

const sides = (lands) => {
  const mere = lands.filter(({ region }) => region === 'Tranelle');
  return [mere.filter(({ name }) => onWater(name)), mere.filter(({ name, ruler }) => !onWater(name) && ruler)];
};

// The families close the lake only when they are friends with each other, and hate the lords of the coast. Then no grain comes to them.
// The lords meet them at Selmarc after some years, and most of the hate goes.
// Rule: food 24.
export function mereYear(food, lands, luck, tell) {
  const [water, coast] = sides(lands);
  if (food.closed) {
    if (food.year < food.closed) return;
    food.closed = 0;
    for (const one of water) for (const lord of coast) if (quarrel(food, one.name, lord.name) > 0) feel(food, one.name, lord.name, PEACE);
    tell({ what: 'the Mere opens again' });
    return;
  }
  const among = mean(water.flatMap((one) => water.filter(({ name }) => name > one.name).map((other) => quarrel(food, one.name, other.name))));
  const hate = mean(water.flatMap((one) => coast.map((lord) => quarrel(food, one.name, lord.name))));
  if (!luck.happens(CLOSES * less(among, AMONG, 4) * more(hate, COAST, 6))) return;
  food.closed = food.year + Math.round(luck.near(...YEARS));
  tell({ what: 'the fishing families close the Mere' });
}
