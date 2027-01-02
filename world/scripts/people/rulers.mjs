// Gives a ruler to each town and city that the list of people does not name. A city has its whole family from the first day. A town has only
// its ruler, with a name and a character, until something happens to it. Then the family appears too.
import { formsOf, placeName } from '../../../names/names.mjs';
import { nearestRegions } from '../../../names/regions.mjs';
import { chance } from '../shared/chance.mjs';
import { danger } from './generations.mjs';
import { household, newPerson, STATS } from './people.mjs';
import { PLACE } from '../shared/roads.mjs';
import { houses, seatOfTown } from './seats.mjs';

const FIRST_YEAR = 1041;
// The wiki says who decides there, and it is not one person: all houses, some families, the oldest, or nobody.
export const NO_RULER = new Set(['Ridouce', 'Quires', 'Vannot', 'Tabui', 'Attenport', 'Bomola', 'Centelay', 'Cantermon', 'Vorbort', 'Vosperse', 'Betulve', 'Vilmate', 'Fierpel']);
export const isCity = (town) => ['City', 'Great city'].includes(PLACE[town]?.k);
const isTown = (town) => PLACE[town]?.k === 'Town' || PLACE[town]?.k === 'Town at the south end of the Mere';

// The same first ruler in each world, because all worlds start on the same day. The later ones come from the seed of the world.
const firstDay = chance(FIRST_YEAR).at('the rulers of the first day');
const [YOUNGEST, OLDEST] = [25, 60], [HEIR, OLD_HEIR] = [18, 40];

// Families that own something carry the name of the village that they left: "ven", then its old words, worn by time. A lord at the Mere needs none.
const WITH_NAME = ['varagne', 'neresol'], [SHORTEST, LONGEST] = [6, 10];
function familyOf(town, luck) {
  const [{ region }] = nearestRegions({ longitude: PLACE[town].x, latitude: PLACE[town].y });
  return WITH_NAME.includes(region) ? wornName(town, luck) : '';
}
// A family name from the village that a family left.
export function wornName(town, luck) {
  const [{ region }] = nearestRegions({ longitude: PLACE[town].x, latitude: PLACE[town].y });
  for (;;) {
    const { words } = placeName({ place: town, seed: Math.floor(luck.next() * 2 ** 32) });
    const forms = formsOf(`ven ${words}`, region).filter((name) => name.length >= SHORTEST && name.length <= LONGEST);
    if (forms.length) return luck.pick(forms);
  }
}

const known = new Map();
function one(town, number, seed) {
  const key = number ? `${seed.seed} ${town} ${number}` : town;
  if (known.has(key)) return known.get(key);
  const luck = (number ? seed : firstDay).at('ruler', town, number), before = number ? one(town, number - 1, seed) : null;
  const since = before ? before.until : FIRST_YEAR, years = Math.round(luck.near(...(before ? [HEIR, OLD_HEIR] : [YOUNGEST, OLDEST])));
  const folk = { year: since, all: {}, seats: [], next: 1, claims: [], lost: [], secrets: [] };
  const { id, ...person } = newPerson(folk, luck, { home: town, group: town, years, family: before ? before.person.family : familyOf(town, luck.at('family')) });
  let until = since;
  do until++; while (!luck.happens(danger(until - since + years)));
  const found = { person: { ...person, asleep: true }, until };
  known.set(key, found);
  return found;
}

// Who rules a town that nothing happened to yet.
// Rule: people 44.
export function asleep(town, year, seed) {
  if (NO_RULER.has(town) || !isTown(town)) return null;
  let number = 0;
  while (one(town, number, seed).until <= year) number++;
  return one(town, number, seed).person;
}

const seat = (folk, holder, town, title, how, kind) => folk.seats.push({ id: `${town} ${folk.seats.length}`, title, land: town, place: town, how, ...kind, holder: holder.id, since: folk.year, weak: 0 });

// Something happens to a town, so its ruler gets a family.
// Rule: people 44.
export function wakes({ folk, lands }, town, seed) {
  if (!folk || seatOfTown(folk, town)) return;
  const sleeper = asleep(town, folk.year, seed);
  if (!sleeper) return;
  const luck = seed.at('family', town), { name, family, woman, faith, people, born } = sleeper;
  const ruler = newPerson(folk, luck, { home: town, group: town, name, family, woman, faith, people, years: folk.year - born, ...Object.fromEntries(STATS.map((stat) => [stat, sleeper[stat]])) });
  seat(folk, ruler, town, `Rules ${town}`, 'first child', { rules: true });
  household(folk, ruler, luck);
  const land = lands.find((land) => land.name === town);
  if (land) land.ruler = ruler;
}

// These things happen in all towns all the time, and no ruler decides about them.
const EACH_DAY = new Set(['keeps', 'shares', 'raid', 'an army on the way', 'hunger', 'a judgement', 'a judge says that the judgement was wrong', 'a sickness in a town', 'a bandit brings the cart back', 'a well is sweet again',
  'twins take turns as one guard', 'three villages call an old one their own', 'two villages pay for a wedding', 'hunters come to the road', 'a Levren waits at the road', 'a champion loses to a cook', 'too many Pascol']);
export const touched = (event) => (EACH_DAY.has(event.what) ? [] : [event.land, event.other, event.to, event.who].filter((name) => PLACE[name]));

const LORD = [['lord of', 'first child', { rules: true }]];
// In Varagne four families keep a city, and in Neresol a mayor and noble families, as in the old farm cities.
const SEATS = {
  Varagne: ['gate', 'scales', 'water', 'grain'].map((what) => [`Keeps the ${what} of`, 'first child', { office: true }]),
  Neresol: [['Mayor of', 'election', { rules: true }], ...Array(3).fill(['Head of a noble family of', 'first child', { noble: true }])],
};
// Rule: people 43.
export function cityRulers(folk, lands) {
  for (const { name, region } of lands.filter(({ name }) => isCity(name) && !seatOfTown(folk, name))) {
    (SEATS[region] ?? LORD).forEach(([title, how, kind], i) => {
      const luck = firstDay.at('city', name, i);
      const holder = newPerson(folk, luck, { home: name, group: name, years: Math.round(luck.near(YOUNGEST, OLDEST)), family: how === 'election' ? '' : familyOf(name, luck.at('family')) });
      // Each city votes in another year of five.
      seat(folk, holder, name, `${title} ${name}`, how, how === 'election' ? { ...kind, votes: Math.floor(5 * luck.next()) } : kind);
      household(folk, holder, luck);
    });
  }
  // Where a town votes or its heads choose, it has houses by its size.
  for (const seat of folk.seats.filter(({ how }) => how === 'election' || how === 'the heads choose')) houses(folk, seat, firstDay.at('houses', seat.land));
}
