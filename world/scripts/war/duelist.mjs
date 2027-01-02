// Says who fights a duel for an army, and what becomes of a knight of the court who wins one.
//
//   node world/scripts/war/duelist.mjs Lirost      five knights who won a duel for Lirost, and the rest of their lives
//   node world/scripts/war/duelist.mjs Lirost 40   the same, from another seed on
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { personName, withChance } from '../../../names/names.mjs';
import { chance } from '../shared/chance.mjs';
import { duel } from './duel.mjs';
import { firstDay } from '../shared/lists.mjs';
import { firstPeople } from '../people/people.mjs';
import { way } from '../shared/roads.mjs';
import { targets } from './target.mjs';
import { learn, trainingOf } from './training.mjs';

const places = firstDay('places');
const bearers = Object.values(firstPeople().all).filter(({ sword }) => sword).map(({ id, name, group, home, strength, courage, cleverness, training, sword }) => ({ id, name, order: group, lives: home, strength, courage, cleverness, training, sword }));
const price = (what) => +firstDay('prices').find((row) => row.what === what).in_grams_of_astrel;
const KNIGHT_COSTS = price('Duel by a knight of an order'), SWORD_COSTS = price('Duel by a knight with a living sword and a second knight');
// A famous order asks more, and so does a knight with much training. The prices are for a middle order and a usual knight of the kind.
const FAME = Object.fromEntries(firstDay('stats-that-are-not-5').filter(({ stat }) => stat === 'fame').map(({ who, value }) => [who, +value]));
const MIDDLE_FAME = 5, USUAL_SWORD_TRAINING = bearers.reduce((sum, { training }) => sum + training, 0) / bearers.length;
const asks = (base, knight, usual, now) => Math.round(base * (10 + (now[knight.order]?.fame ?? FAME[knight.order] ?? MIDDLE_FAME)) / (10 + MIDDLE_FAME) * knight.training / usual);

// A lord does not pay more than this part of all coins for one duel.
const PAYS = 0.05;

// Training counts most, then a living sword, then the rest.
const skill = ({ strength, courage, cleverness, training, sword }) => training + (sword ? 50 : 0) + 2 * (strength + courage + cleverness);
// A knight of an order without a living sword. About one of three has a dead one.
const KNIGHT = { strength: 8, courage: 7, cleverness: 6, training: 60, sword: '' }, HAS_A_DEAD_SWORD = 0.3;
// Nobody fights a duel against a person of the same name.
export function newName(place, luck, taken = []) {
  let name;
  do name = withChance(luck.next, () => personName({ place, people: 'ondavan', who: luck.pick(['women', 'men']) }));
  while (taken.includes(name));
  return name;
}

export function courtKnight(lord, luck, name = newName(lord, luck)) {
  const knight = {
    name, lord, is: 'court', age: Math.round(luck.near(19, 38)), fame: 0, sword: '',
    strength: Math.round(luck.near(5, 9)), courage: Math.round(luck.near(4, 8)), cleverness: Math.round(luck.near(3, 7)),
    ambition: Math.round(luck.near(1, 10)), loyalty: Math.round(luck.near(3, 9)),
  };
  return { ...knight, training: trainingOf(knight, knight.age) };
}

// The nearer an order lives, the more often a lord asks there. No order sends two people against each other.
// Rule: war 13.
function hired(lord, against, luck, now) {
  const coins = +(places.find(({ place }) => place === lord)?.coins_in_grams_of_astrel ?? 0) * PAYS;
  const near = luck.pick(bearers.filter(({ name, order }) => name !== against.name && order !== against.order), ({ lives }) => 1 / (way(lord, lives)?.km || Infinity) ** 2);
  // An order never sends a living sword with one knight only. The second one is called a squire, but is there to bring the sword home.
  const sword = asks(SWORD_COSTS, near, USUAL_SWORD_TRAINING, now);
  if (coins >= sword) return { ...near, is: 'hired', lord, costs: sword, squire: newName(near.lives, luck) };
  const costs = asks(KNIGHT_COSTS, { ...KNIGHT, order: near.order }, KNIGHT.training, now);
  if (coins < costs) return null;
  return { name: newName(near.lives, luck, [against.name]), order: near.order, is: 'hired', lord, costs, ...KNIGHT, deadSword: luck.happens(HAS_A_DEAD_SWORD) };
}

// An order sends its best sword bearer. A lord fights in person, which brings more honor, or pays a knight of an order, or sends a knight of the court.
// Rule: war 12.
export function champion(side, against, luck, now = {}) {
  if (side.bearers.length) return { ...[...side.bearers, side.leader].reduce((best, one) => (skill(one) > skill(best) ? one : best)), is: 'order', order: side.name };
  const court = side.champion ?? courtKnight(side.name, luck, newName(side.name, luck, [against.name]));
  const better = skill(side.leader) > skill(court);
  if (luck.happens(0.04 * side.leader.courage + (better ? 0.2 : 0))) return { ...side.leader, is: 'ruler' };
  return (luck.happens(0.5) && hired(side.name, against, luck, now)) || (court.name === against.name ? courtKnight(side.name, luck, newName(side.name, luck, [against.name])) : court);
}

export const called = ({ name, is, lord, order, costs, squire }, side) => {
  if (is === 'ruler') return `${name}, who rules ${side},`;
  if (is === 'hired') return `${name}, a knight of ${order} ${squire ? `with the squire ${squire}, ` : ''}whom ${lord} pays ${costs.toLocaleString('en')} g of Astrel,`;
  return is === 'order' ? `${name} of ${order}` : `${name}, a knight of the court of ${side},`;
};

const YOUNG = 30, OLD = 40;

// The rest of the life of a knight of the court who won a duel. "prize" is what the duel won for the lord: a town, "villages" or nothing.
// Rule: war 16.
export function life(knight, prize, luck) {
  const me = { ...knight, fame: knight.fame + 2 };
  const story = [];
  const tell = (year, what) => story.push({ year, what });
  const asked = { town: false, sword: false };

  // A lord with much loyalty to the own people gives a town more easily. A knight who hears no becomes bitter.
  const asksForTown = (year, which) => {
    asked.town = true;
    if (luck.happens(0.3 + 0.05 * me.fame)) {
      me.is = 'ruler';
      return tell(year, `asks to rule ${which}, and ${me.lord} says yes`);
    }
    me.loyalty -= 3;
    tell(year, `asks to rule ${which}, and ${me.lord} says no`);
  };
  const town = prize !== 'villages' && prize;
  if (town && me.ambition >= 5) asksForTown(0, town);
  else tell(0, `gets ${town ? `a house in ${town} and a village near it` : prize ? 'land in one of the new villages' : 'land and Astrel'} from ${me.lord}`);

  const fights = (year, other, why, fame, toTheDeath) => {
    const { winner, end } = duel(me, other, luck, toTheDeath);
    learn(me);
    if (winner === me.name) {
      me.fame += fame;
      return tell(year, `${why} and wins`);
    }
    me.fame = Math.max(0, me.fame - 3);
    me.is = end === 'dies' ? 'dead' : me.is;
    tell(year, `${why} and ${end}`);
  };

  for (let year = 1; me.is !== 'dead'; year++) {
    me.age++;
    me.training = trainingOf({ ...me, is: 'court', sword: '' }, me.age);
    if (me.age > OLD && me.age % 4 === 0) me.strength = Math.max(1, me.strength - 1);
    if (luck.happens(0.01 + 0.012 * Math.max(0, me.age - OLD))) {
      me.is = 'dead';
      tell(year, `dies at the age of ${me.age}`);
    } else if (me.is === 'ruler') continue;
    else if (me.is === 'court' && !asked.sword && me.age <= YOUNG && luck.happens(0.08 * me.ambition)) {
      asked.sword = true;
      const [order] = luck.pick(bearers.map(({ order, lives }) => [order, way(me.lord, lives)?.km || Infinity]), ([, km]) => 1 / km);
      // The contests are easy for a famous fighter, but affinity is a gift of few people.
      if (luck.happens(me.sword ? 0.7 : 0.35)) {
        me.is = 'order';
        tell(year, `walks to ${order} and wakes a sword there, so ${me.name} is now a knight of the order`);
      } else tell(year, `walks to ${order}, but no sword wakes there, and comes back`);
    } else if (me.is === 'court' && !asked.town && me.fame >= 4 && me.ambition >= 5 && luck.happens(0.03 * me.ambition)) asksForTown(year, 'a town');
    else if (me.is === 'court' && me.loyalty <= 2 && luck.happens(0.3)) {
      const other = luck.pick([targets(me.lord).find((aim) => aim.town !== prize).town, 'a company of Mirova']);
      me.is = other === 'a company of Mirova' ? 'company' : 'court';
      tell(year, me.is === 'company' ? `leaves ${me.lord} for ${other}` : `leaves ${me.lord} and swears to ${other}, the enemy`);
      Object.assign(me, { lord: me.is === 'court' ? other : me.lord, loyalty: 5 });
    } else if (me.is === 'court' && luck.happens(0.05)) fights(year, courtKnight('', luck, 'the other'), `fights a duel for ${me.lord} again`, 2, luck.happens(0.4));
    else if (luck.happens(0.02 * me.fame)) fights(year, courtKnight('', luck, 'the other'), 'meets somebody who wants the same fame,', 1, luck.happens(0.5));
  }
  return { story, ends: me };
}

export const lifeAsText = ({ story }) => story.map(({ year, what }) => (year ? `Year ${year}: ${what}.` : `${what[0].toUpperCase()}${what.slice(1)}.`)).join(' ');

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const [lord, first = 1] = argv.slice(2);
  for (let seed = +first; seed < +first + 5; seed++) {
    const luck = chance(seed);
    const knight = courtKnight(lord, luck);
    const prize = luck.happens(0.3) ? targets(lord)[0].town : 'villages';
    console.log(`${seed}. ${knight.name}, ${knight.age} years old, wins a duel for ${prize === 'villages' ? 'two villages' : prize}. ${lifeAsText(life(knight, prize, luck))}\n`);
  }
}
