// Decides who takes a seat when it is empty: an heir, the winner of a duel or an election, or somebody who takes it by force.
import { duel } from '../war/duel.mjs';
import { CITIES, firstDay } from '../shared/lists.mjs';
import { ADULT, change, childrenOf, isAdult, isAlive, seatsOf } from './people.mjs';
import { learn } from '../war/training.mjs';
import { OP, play, tune } from './rust.mjs';

// After a hard change, the neighbors see a weak time for some years.
export const WEAK_YEARS = 3;
const FLEES_TO = 'Mirova';
// The place on the globe from where somebody comes back with fighters.
const MIROVA_SHORE = 'Piassut';

// world/rust/people has heirs, sit, flees, dies, seatOfTown and decides too, and the larger rules that use them.
// All who can follow, the first one first: the children with their own children, then brothers and sisters with theirs.
// Rules: people 6, people 7.
export function heirs(folk, seat) {
  const found = new Set();
  const can = (one) => isAlive(one) && !one.fled && !one.sword && one.is !== 'priest' && one.id !== seat.holder && (seat.how !== 'first daughter' || one.woman);
  const down = (id) => {
    for (const child of childrenOf(folk, id)) {
      if (can(child)) found.add(child);
      if (seat.how !== 'first daughter' || child.woman) down(child.id);
    }
  };
  down(seat.holder);
  for (const parent of folk.all[seat.holder].parents) down(parent);
  // The oldest of the whole family follows, so uncles, aunts and cousins count too.
  if (seat.how !== 'the oldest') return [...found];
  for (const parent of folk.all[seat.holder].parents) for (const grandparent of folk.all[parent]?.parents ?? []) down(grandparent);
  return [...found].sort((one, two) => one.born - two.born);
}

export function sit(folk, seat, one) {
  const others = seatsOf(folk, one.id).filter(({ rules, how, land }) => rules && how === 'first child' && land !== seat.land);
  Object.assign(seat, { holder: one.id, regent: null, behind: null, since: folk.year });
  // Who already rules another town stays there, and rules both. It is news only when the two seats come together.
  if (seat.rules && seat.how === 'first child' && others.length) {
    const together = seat.with === others[0].id;
    [seat.with, others[0].with] = [others[0].id, seat.id];
    return together ? null : { what: 'one ruler for two', land: seat.land, title: seat.title, other: others[0].land, who: one.id };
  }
  if (!others.length) {
    for (const lives of [one, folk.all[one.spouse]]) if (lives) Object.assign(lives, { home: seat.place, group: seat.land });
  }
  return null;
}

export function flees(folk, one, seat) {
  Object.assign(one, { fled: folk.year, home: FLEES_TO, group: FLEES_TO });
  change(folk, one, 'loyalty', -1, `Lost ${seat.title}`);
  change(folk, one, 'ambition', 1, 'Wants the seat back');
  folk.claims.push({ who: one.id, seat: seat.id, since: folk.year });
}

export function dies(folk, one, why) {
  Object.assign(one, { dead: folk.year, why });
  const partner = folk.all[one.spouse];
  if (partner) partner.spouse = null;
}

// Without a family, some towns live without a lord. Vetroner is far from all others, and the rich duchies always find somebody who wants them.
const WITHOUT_A_LORD = 0.15, OUT_OF_REACH = { Vetroner: 0.6, Ferrun: 0.05, Foscar: 0.05, Coflens: 0.05, Narmay: 0.05 };
// The best sword bearers of an order duel until all others give up.
const WANT_TO_LEAD = 3;
const CLOSE = 2.5;
// So many points the largest bid of an election adds, next to ambition, cleverness and chance.
const BIDS = 3;
// A mother or a father pushes the own child aside less often than another relative.
const OWN_CHILD = 0.3;
// Somebody who was driven out can come back for so many years.
const CLAIM_YEARS = 60;
// The ways by which the family on the seat is a ruling family.
export const RULING = ['first child', 'the oldest', 'the heads choose', 'the leader of a rising'];
// A larger town has more houses of heads, by the root of its people. Two at the least, because one cannot vote.
// Rule: people 46.
const PEOPLE_FOR_A_HOUSE = 400, FEWEST_HOUSES = 2;
const peopleOf = Object.fromEntries(firstDay('places').map((row) => [row.place, +row.people]));
export const housesOf = (town) => (peopleOf[town] ? Math.max(FEWEST_HOUSES, Math.round(Math.sqrt(peopleOf[town] / PEOPLE_FOR_A_HOUSE))) : undefined);
// How often the leader of a rising leaves the seat to the family or to the heads: half of the time with this stat, and how fast it grows.
export const AMBITIOUS = 8, STEEP_AMBITION = 8, CLEVER = 8, STEEP_CLEVER = 8;
export const VOTES = Object.fromEntries(CITIES.Neresol.map((city) => [city, { Mezzau: 2, Girest: 3, Ruvalda: 3, Bevvig: 4 }[city] ?? 1]));

tune('seats', {
  numbers: (word) => [WEAK_YEARS, WANT_TO_LEAD, CLOSE, WITHOUT_A_LORD, OWN_CHILD, CLAIM_YEARS, word(FLEES_TO), AMBITIOUS, STEEP_AMBITION, CLEVER, STEEP_CLEVER, BIDS],
  votes: VOTES, outOfReach: OUT_OF_REACH, shore: MIROVA_SHORE, duel, houses: housesOf,
});

const placeOfSeat = (folk, seat) => folk.seats.indexOf(seat);

// The one who sits on the seat is dead or has fled. The ways of each land decide who is next.
// The rules are in world/rust/people: heirs fight, a new family, a town chooses, the bearers duel.
// Rules: people 9, people 12, people 15, people 46, people 47, people 48.
export function follow(folk, seat, luck, tell, mood) {
  play(OP.follow, folk, { luck, tell, args: (put) => { put(placeOfSeat(folk, seat)); put(mood ?? NaN); } });
}

// The families bid for the votes, and pay (towns/votes.mjs). "mood" is how much the people love the mayor of today, from 1 to 10.
// Rule: people 8.
export function election(folk, seat, luck, tell, mood = 5) {
  play(OP.election, folk, { luck, tell, args: (put) => { put(placeOfSeat(folk, seat)); put(mood); } });
}

// Who decides in a town: the regent of a child, the mayor, the keeper of the grain in Varagne, or the oldest woman of an island.
const byTown = new WeakMap();
function seatsIn({ seats }, town) {
  let found = byTown.get(seats);
  if (found?.many !== seats.length) byTown.set(seats, found = { many: seats.length, all: Map.groupBy(seats, ({ land }) => land) });
  return found.all.get(town) ?? [];
}
export function seatOfTown(folk, town) {
  const seats = seatsIn(folk, town).filter(({ rules, title }) => rules || title.startsWith('Keeps the grain'));
  return seats.length < 2 ? seats[0] : seats.reduce((old, one) => (folk.all[one.holder].born < folk.all[old.holder].born ? one : old));
}
export const decides = (folk, town) => {
  const seat = seatOfTown(folk, town);
  return seat && folk.all[seat.regent ?? seat.behind ?? seat.holder];
};

// Who leads the fighters: the leader of an order, the keeper of the gate in Varagne, and everywhere else the one who decides.
export const leads = (folk, name) => {
  const seat = seatsIn(folk, name).find(({ title }) => (title === `Leader of ${name}` || title.startsWith('Keeps the gate')));
  return seat ? folk.all[seat.holder] : decides(folk, name);
};

// The town gets its houses of heads, as many as its size asks.
export function houses(folk, seat, luck) {
  play(OP.houses, folk, { luck, args: (put) => put(placeOfSeat(folk, seat)) });
}

// Hungry or angry people take the seat from the ruler.
// Rule: people 16.
export function overthrow(folk, town, luck, tell) {
  // When the town votes or takes an heir, gives what tell() gives.
  let said;
  play(OP.overthrow, folk, { luck, tell: (event) => { const gives = tell(event); if (event.by !== 'rebel') said = gives; }, args: (put, word) => put(word(town)) });
  return said;
}

// The regent of a child must give the seat back when the child is grown up.
// Rule: people 11.
export function endOfRegent(folk, seat, luck, tell) {
  play(OP.endOfRegent, folk, { luck, tell, args: (put) => put(placeOfSeat(folk, seat)) });
}

// Who was driven out comes back with foreign fighters. A child can grow up with the same wish.
// Rule: people 13.
export function comesBack(folk, luck, tell) {
  play(OP.comesBack, folk, { luck, tell });
}
