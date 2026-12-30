// People who are born with better stats than others. Heroes are a switch at each new start, beside the preset.
// Nobody knows a hero at birth. The script of the people spares them from age and sickness and gives them a sword more often,
// and the script of the troubles sends them against dangers.
import { fullName, isAlive } from '../people/people.mjs';

// So often in a year, one child of the year is a hero: 3 to 5 in a century.
const BORN = 0.04;
const BETTER = 2, STATS = ['courage', 'cleverness', 'strength'];

export const withHeroes = (food) => { food.heroes = true; return food; };

// One year, after the births. "food.folk.year" is already the next year.
// Rules: heroes 1, heroes 2, heroes 4.
export function heroesYear(food, luck, tell) {
  if (!food.heroes) return;
  const all = Object.values(food.folk.all).filter(isAlive);
  for (const one of all.filter(({ hero, sword }) => hero && sword)) {
    if (one.told) continue;
    one.told = true;
    tell({ what: 'a hero joins an order', land: one.order, who: one.id, name: fullName(one), home: one.home });
  }
  if (!luck.happens(BORN)) return;
  const born = all.filter((one) => !one.hero && one.born === food.folk.year - 1 && one.parents.length);
  if (!born.length) return;
  const hero = luck.pick(born);
  hero.hero = true;
  for (const stat of STATS) hero[stat] = Math.min(10, hero[stat] + BETTER);
}

export const HEROES_TOLD = {
  'a hero joins an order': ({ name, home, land }) => `${name} of ${home} takes a living sword, and joins ${land}.`,
};
