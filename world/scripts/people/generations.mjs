// Lets the people with a name live for a year: they die, follow each other, marry and have children. Life changes their stats.
//
//   node world/scripts/people/generations.mjs Ferrun       who rules Ferrun in a hundred years, and how life changes each of them
//   node world/scripts/people/generations.mjs Ferrun 40    the same, from another seed
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { chance } from '../shared/chance.mjs';
import './court.mjs';
import './heart.mjs';
import { firstPeople, fullName, STATS } from './people.mjs';
import { seatOfTown } from './seats.mjs';
import { OP, play, tune } from './rust.mjs';
import { grudge } from '../war/target.mjs';

// Half of the adults die before the usual age, and one of ten becomes older than 60. The danger grows with each year.
// The usual age at death of an adult, in years of Ordaren: about 49 of our years, in all three peoples.
export const USUAL = 45;
const GROWS = 0.072;
const AT_20 = GROWS * Math.LN2 / (Math.exp(GROWS * (USUAL - 20)) - 1);
// The part of the children who die before the age of 5, and between 5 and 20.
export const [YOUNG, CHILD] = [30 / 100, 12 / 100];
const FIRST_YEAR = YOUNG / 2;
// Rule: people 2.
export const danger = (years) => (years < 1 ? FIRST_YEAR : years < 5 ? 1 - ((1 - YOUNG) / (1 - FIRST_YEAR)) ** (1 / 4) : years < 20 ? 1 - (1 - CHILD) ** (1 / 15) : Math.min(1, AT_20 * Math.exp(GROWS * (years - 20))));

const FIRST_MARRIAGE = 18, LAST_CHILD = 42;
const KEEPS_A_PROMISE = { love: 0.05, deal: 0.05, peace: 0.5 };
const MARRIES = 0.2, MARRIES_AGAIN = 0.1;
// So many of the marriages of a ruling family are with somebody from another family with a seat.
const WITH_A_FAMILY = 0.45;
const FAR_FOR_A_WEDDING = 3000, YEARS_BETWEEN = 13, TOO_OLD = 48, ENEMIES = 3.5;
const BIRTH = 0.26, DIES_AT_BIRTH = 0.012;
const WEAK = 42, OLD = 60;
// A hero dies from age and sickness so much less than others, and takes a free living sword so often, up to this age.
// Rules: heroes 3, heroes 4.
export const HERO_DANGER = 0.3, HERO_SWORD = 0.5, HERO_SWORD_UNTIL = 35;

tune('generations', {
  // Rust reads the danger of each age in whole years.
  numbers: () => [
    ...Array.from({ length: 201 }, (_, years) => danger(years)), FIRST_MARRIAGE, LAST_CHILD, KEEPS_A_PROMISE.love, KEEPS_A_PROMISE.deal, KEEPS_A_PROMISE.peace, MARRIES, MARRIES_AGAIN,
    WITH_A_FAMILY, FAR_FOR_A_WEDDING, YEARS_BETWEEN, TOO_OLD, ENEMIES, BIRTH, DIES_AT_BIRTH, WEAK, OLD, HERO_DANGER, HERO_SWORD, HERO_SWORD_UNTIL,
  ],
});

// Somebody follows on each seat whose holder is dead or has fled.
export function fillSeats(folk, luck, tell, mood = () => 5) {
  play(OP.fillSeats, folk, { luck, tell, mood });
}

// The chronicle needs the names later, when the world has forgotten some of these people.
const WHO = ['who', 'before', 'loser', 'regent', 'child', 'with', 'holds', 'heir', 'real', 'behind', 'next'];
export const withNames = (folk, event) => ({ ...event, names: Object.fromEntries(WHO.filter((what) => event[what]).map((what) => [what, fullName(folk.all[event[what]])])) });

// One year. "mood" says how much the people of a town love their ruler, and "quarrel" how much two towns hate each other, from 0 to 10.
// world/rust/people plays it: deaths, seats, court, love and hate, marriages, births, and what life changes.
// Rules: people 1, people 4, people 5, people 10.
export function aYear(folk, luck, { mood = () => 5, quarrel = grudge } = {}) {
  const events = [];
  play(OP.year, folk, { luck, tell: (event) => event && events.push(withNames(folk, event)), mood, quarrel });
  folk.year++;
  return events;
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const [town, seed = 1] = argv.slice(2);
  const [folk, luck] = [firstPeople(), chance(+seed)];
  const seat = seatOfTown(folk, town);
  const HOW = {
    'the heir follows': 'the next in the family', 'a child follows': 'still a child, with a regent', 'heirs fight': 'after a fight in the family', 'the family ends': 'from a new family',
    'an election': 'after an election', 'the regent does not leave': 'after a fight between the child and the regent', 'somebody comes back': 'with foreign fighters',
  };
  let now = folk.all[seat.holder], since = folk.year, how = seat.title;
  const say = () => {
    const life = now.life.map(({ year, stat, by, why }) => `${year}: ${stat} ${by > 0 ? '+' : ''}${by} (${why})`);
    console.log(`${since} to ${folk.year}: ${fullName(now)}, ${how}. ${STATS.map((stat) => `${stat} ${now[stat]}`).join(', ')}.${now.dead ? ` Dies at the age of ${now.dead - now.born}, of ${now.why}.` : ''}${life.length ? ` ${life.join('. ')}.` : ''}`);
  };
  for (let year = 0; year < 100; year++) {
    const events = aYear(folk, luck);
    if (seat.holder === now.id) continue;
    say();
    [now, since] = [folk.all[seat.holder], folk.year];
    how = HOW[events.findLast((event) => event.land === town && event.title === seat.title && HOW[event.what])?.what] ?? 'the next one';
  }
  say();
}
