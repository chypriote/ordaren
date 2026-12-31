// Decides what happens to a person who did a great crime. No land has a written law, so the judge starts from what people often do
// there. Then three things change it: what the judge needs on this day, how rich the person is, and chance.
import { CITIES } from '../shared/lists.mjs';
import { follows, revolt } from '../food/hunger.mjs';
import { poverty } from '../war/prisoners.mjs';
import { PLACE } from '../shared/roads.mjs';
import { less } from '../shared/scales.mjs';
import { withNames } from '../people/generations.mjs';
import { dies } from '../people/seats.mjs';
import { newPerson } from '../people/people.mjs';

// Of all judgements, the world follows only those that people talk about for years.
const A_YEAR = 0.012, RICH = 0.3;
// A burned mill or a broken dam takes so much of the grain of a town: about what a mill family keeps.
const LOST = 0.1;
const GRAIN = ['burned a mill', 'broke a dam'];
const onWater = (name) => PLACE[name].t === 'stilt' || PLACE[name].k.includes('on an island');
const placeOf = ({ name, region }) => (onWater(name) ? 'the water' : CITIES[region] || region === 'Medrenne' ? region : 'Tranelle');

// How much people hate a ruler whom they do not love.
const ANGRY = 5, LOVES_NOBODY = 3.5;
// What often happens for a great crime: the table in wiki/peoples/crime-and-punishment.md .
const OFTEN = {
  Tranelle: { works: 3, sold: 1, hangs: 2 },
  Varagne: { works: 3, hangs: 2 },
  Neresol: { works: 3, hangs: 2 },
  Medrenne: { works: 3, hangs: 2 },
  'the water': { leaves: 5 },
};

const crimes = (food, { name, region, hungry, obeys }) => ({
  'robbed a grain store': hungry ? 6 : 0,
  [onWater(name) ? 'robbed boats' : 'robbed caravans']: 2 * food.bandits[region] / food.firstBandits[region],
  'called the farmers to rise': onWater(name) ? 0 : ANGRY * less(obeys, LOVES_NOBODY, 5),
  'killed a neighbor': 2,
  'poisoned somebody of the own family': 1,
  // In a hunger, people hate the full mill.
  'burned a mill': onWater(name) ? 0 : hungry ? 3 : 1,
  'broke a dam': region === 'Varagne' ? 1 : 0,
});
// Rich people do not do this.
const ONLY_POOR = ['robbed a grain store', 'called the farmers to rise'];

// How probable each end is.
// Rule: towns 9.
export function chances(food, land, { crime, rich }) {
  const { ruler, people, atFirst, hungry } = land;
  const often = OFTEN[placeOf(land)];
  const hands = Math.max(0, 1 - people / atFirst);
  return {
    works: often.works ? often.works + 15 * hands : 0,
    sold: often.sold && !rich ? often.sold + 5 * poverty(food, land.name) : 0,
    hangs: often.hangs ? often.hangs + (hungry ? 2 : 0) + (crime === 'called the farmers to rise' ? 4 : 0) - (rich ? 1.5 : 0) : 0,
    leaves: often.leaves ?? 0,
    // Money buys favors, most of all from a judge without loyalty.
    'goes free': rich ? 12 - ruler.loyalty : 0.3,
  };
}

const UNFAIR = -0.6, FAIR = 0.4, AFRAID = 3, NEXT_REVOLT = 0.12;
const ESCAPES = 0.35, CAUGHT = 0.5;
const LATER = { outlaw: 2, 'a hired fighter': 1, 'a new life': 1 };

// Rules: towns 9, towns 10, towns 11, towns 12.
export function judge(food, land, luck, tell, sure = {}) {
  const { folk, year } = food;
  const list = crimes(food, land);
  const crime = sure.crime ?? luck.pick(Object.keys(list), (one) => list[one]);
  const rich = sure.rich ?? (!ONLY_POOR.includes(crime) && luck.happens(RICH));
  const ends = chances(food, land, { crime, rich });
  const how = sure.how ?? luck.pick(Object.keys(ends), (end) => ends[end]);
  const who = newPerson(folk, luck, { home: land.name, is: 'accused', from: land.name, years: Math.round(luck.near(20, 45)) });
  const event = { what: 'a judgement', land: land.name, region: land.region, place: placeOf(land), who: who.id, crime, rich, how };
  // Rule: towns 10.
  const by = rich ? (how === 'goes free' ? UNFAIR : FAIR) : how === 'hangs' ? UNFAIR : 0;
  land.obeys = Math.min(9, Math.max(1, land.obeys + by));
  if (how === 'hangs' || how === 'sold') dies(folk, who, how === 'hangs' ? 'a judgement' : 'the mines');
  // Rule: towns 12.
  if (how === 'leaves' || (how === 'works' && luck.happens(ESCAPES))) {
    event.escapes = how === 'works';
    if (event.escapes && luck.happens(CAUGHT)) dies(folk, who, 'a judgement');
    else event.later = luck.pick(Object.keys(LATER), (later) => LATER[later]);
  }
  // The death of a poor person makes people afraid, or it starts the next revolt.
  // Rule: towns 11.
  event.revolt = how === 'hangs' && !rich && luck.happens(NEXT_REVOLT * ANGRY * less(land.obeys, LOVES_NOBODY, 5));
  // Rule: towns 13.
  if (GRAIN.includes(crime)) land.store *= 1 - LOST;
  tell(withNames(folk, event));
  // The world follows only the ones who can come back with other brigands.
  if (event.later === 'outlaw') who.is = 'outlaw';
  else if (!who.dead) delete folk.all[who.id];
  if (how !== 'hangs') return;
  if (event.revolt) follows(food, land, { ...revolt(land, luck), hanged: who.name, crime }, luck, tell);
  else land.afraid = year + AFRAID;
}

export function judgements(food, luck, tell) {
  for (const land of food.lands) {
    const own = luck.at(food.year, land.name);
    if (land.ruler && own.happens(A_YEAR * (land.hungry ? 2 : 1))) judge(food, land, own, tell);
  }
}
