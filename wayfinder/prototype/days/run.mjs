// PROTOTYPE, throwaway. Runs the rules and gives each half of the calendar its days.
import { firstFood, harvest } from '../../../world/scripts/food/food.mjs';
import { chance } from '../../../world/scripts/shared/chance.mjs';
import { caravans, daysOf, HALF } from './days.mjs';

const AFTER = new Set(['hunger', 'shares', 'keeps', 'raid', 'rising', 'attack', 'bad harvest', 'very bad harvest', 'a ransom', 'nobody pays the ransom', 'prisoners go to the mines', 'farmers come home']);
// What the rules call "year 2, first half" holds two things: what the people do in it, and the harvest at its end. The answer to a harvest,
// such as a war or a hunger, falls into the next half of the calendar.
export function run(seed, years, each) {
  const luck = chance(seed), busy = new Map(), dead = new Map();
  let food = firstFood(), after = [];
  for (let half = 0; half < years * 2; half++) {
    const end = harvest(food, luck);
    const next = end.events.filter(({ what }) => AFTER.has(what)), yearly = end.events.filter(({ what }) => !AFTER.has(what));
    const votes = yearly.filter(({ what }) => what === 'an election');
    const seats = Object.fromEntries(food.folk.seats.map(({ land, title }) => [land, title]).reverse());
    const events = daysOf(half, after, yearly.filter((one) => !votes.includes(one)), { seed, seats, busy, dead });
    const closed = events.flatMap(({ steps }) => steps.filter((step) => step.closed).map((step) => ({ place: step.closed, start: step.start, end: step.end })));
    each({ half, start: half * HALF, food: end.food, before: food, events, walks: () => caravans(half, end.food, { seed, closed }) });
    after = [...votes, ...next];
    food = end.food;
  }
}
