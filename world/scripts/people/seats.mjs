// Decides who takes a seat when it is empty: an heir, the winner of a duel or an election, or somebody who takes it by force.
import { duel } from '../war/duel.mjs';
import { CITIES } from '../shared/lists.mjs';
import { ADULT, age, change, childrenOf, fullName, household, isAdult, isAlive, isFalse, newPerson, seatsOf, wantsMore } from './people.mjs';
import { wrongs } from './heart.mjs';
import { less } from '../shared/scales.mjs';
import { learn } from '../war/training.mjs';

const pickBest = (list, points) => list.map((one) => [one, points(one)]).sort((one, two) => two[1] - one[1])[0]?.[0];
// After a hard change, the neighbors see a weak time for some years.
export const WEAK_YEARS = 3;
const FLEES_TO = 'Mirova';
// The place on the globe from where somebody comes back with fighters.
const MIROVA_SHORE = 'Piassut';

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
  return [...found];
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

// Two people fight for a seat. The one who sits there has the guards. Gives the winner and how it ended.
function fight(folk, seat, holds, wants, luck) {
  let winner, end;
  const byDuel = luck.happens(0.4);
  if (byDuel) {
    const fought = duel({ ...holds, name: 'holds' }, { ...wants, name: 'wants' }, luck);
    learn(holds, wants);
    [winner, end] = [fought.winner === 'holds' ? holds : wants, fought.end === 'dies' ? 'dies' : 'flees'];
  } else {
    const strong = (one) => one.courage + one.cleverness + one.ambition;
    winner = luck.happens(1.3 * strong(holds) / (1.3 * strong(holds) + strong(wants))) ? holds : wants;
    end = luck.happens(0.5) ? 'dies' : 'flees';
  }
  const loser = winner === holds ? wants : holds;
  if (end === 'dies') {
    dies(folk, loser, byDuel ? 'a duel' : 'murder');
    wrongs(folk, winner, loser);
  }
  else flees(folk, loser, seat);
  change(folk, winner, 'courage', 1, `Won the fight for the seat: ${seat.title}`);
  return { winner, loser, end, byDuel };
}

const wantsIt = (one) => 1.7 * wantsMore(one) * isFalse(one);

// An heir takes the seat. A child gets a regent, and an ambitious relative can fight for the seat.
// Rule: people 12.
function heirTakes(folk, seat, [heir, ...others], luck, tell) {
  const before = folk.all[seat.holder];
  const about = { land: seat.land, title: seat.title, before: before.id };
  if (!isAdult(folk, heir)) {
    const parent = heir.parents.map((id) => folk.all[id]).find((one) => isAdult(folk, one) && !one.fled);
    const regent = parent ?? others.find((one) => isAdult(folk, one)) ?? newPerson(folk, luck, { home: heir.home, group: seat.land, years: 40, people: heir.people });
    const both = sit(folk, seat, heir);
    Object.assign(seat, { regent: regent.id, weak: folk.year + WEAK_YEARS });
    tell({ what: 'a child follows', ...about, who: heir.id, regent: regent.id, kin: parent ? 'parent' : others.includes(regent) ? 'relative' : 'none' });
    return tell(both);
  }
  const rival = others.find((one) => isAdult(folk, one) && luck.happens(wantsIt(one)));
  if (!rival) {
    const both = sit(folk, seat, heir);
    tell({ what: 'the heir follows', ...about, who: heir.id });
    return tell(both);
  }
  const { winner, loser, end, byDuel } = fight(folk, seat, heir, rival, luck);
  const both = sit(folk, seat, winner);
  seat.weak = folk.year + WEAK_YEARS;
  tell({ what: 'heirs fight', ...about, who: winner.id, loser: loser.id, heir: heir.id, end, byDuel });
  tell(both);
}

// Nobody of the family is left.
// Without a family, some towns live without a lord. Vetroner is far from all others, and the rich duchies always find somebody who wants them.
const WITHOUT_A_LORD = 0.15, OUT_OF_REACH = { Vetroner: 0.6, Ferrun: 0.05, Foscar: 0.05, Coflens: 0.05, Narmay: 0.05 };
// Rule: people 15.
function newFamily(folk, seat, luck, tell) {
  const old = folk.all[seat.holder];
  const isLord = /^(duke|count|lord)\b/.test(seat.title);
  if (isLord && luck.happens(OUT_OF_REACH[seat.land] ?? WITHOUT_A_LORD)) {
    Object.assign(seat, { wasLord: seat.title, title: `speaker of ${seat.land}`, how: 'the town chooses', free: folk.year });
    choose(folk, seat, luck, () => {});
    return tell({ what: 'a town without a lord', land: seat.land, title: seat.wasLord, before: old.id, who: seat.holder });
  }
  const one = newPerson(folk, luck, { home: seat.place, group: seat.land, years: Math.round(luck.near(25, 45)), people: old.people, woman: seat.how === 'first daughter' ? true : undefined, family: old.family ? `of ${seat.place}` : '' });
  household(folk, one, luck);
  sit(folk, seat, one);
  seat.weak = folk.year + WEAK_YEARS;
  tell({ what: 'the family ends', land: seat.land, title: seat.title, before: old.id, who: one.id, by: isLord ? 'knight' : seat.how === 'first daughter' ? 'woman' : 'trader' });
}

// The best sword bearers of an order duel until all others give up. Sometimes one dies.
const WANT_TO_LEAD = 3;
// Rule: people 9.
function bearersDuel(folk, seat, luck, tell) {
  const bearers = Object.values(folk.all).filter((one) => isAlive(one) && one.sword && one.order === seat.land);
  const want = bearers.map((one) => [one, one.ambition + one.courage / 2 + luck.near(0, 5)]).sort((one, two) => two[1] - one[1]).slice(0, WANT_TO_LEAD).map(([one]) => one);
  const dead = [];
  // The last bearer is dead, so another knight takes the sword and the seat.
  if (!want.length) {
    const old = folk.all[seat.holder];
    want.push(newPerson(folk, luck, { home: seat.place, group: seat.land, order: seat.land, is: 'bearer', sword: old.sword, years: 35 }));
    old.sword = '';
  }
  const winner = want.reduce((best, one) => {
    const end = duel({ ...best, name: 'one' }, { ...one, name: 'two' }, luck);
    learn(best, one);
    const [wins, loses] = end.winner === 'one' ? [best, one] : [one, best];
    // The others stop the duel most of the time, because the order needs both.
    if (end.end === 'dies' && luck.happens(0.4)) {
      dies(folk, loses, 'a duel');
      dead.push(loses.id);
    }
    return wins;
  });
  const before = seat.holder;
  sit(folk, seat, winner);
  tell({ what: 'the bearers duel', land: seat.land, title: seat.title, before, who: winner.id, dead });
}

const isNoble = (folk, one, city) => folk.seats.some(({ noble, land, holder }) => noble && land === city && folk.all[holder].family === one.family);
const CLOSE = 2.5;
// The families bid for the votes. "mood" is how much the people love the mayor of today, from 1 to 10.
// Rule: people 8.
export function election(folk, seat, luck, tell, mood = 5) {
  const nobles = folk.seats.filter(({ noble, land }) => noble && land === seat.land).flatMap(({ holder }) => [folk.all[holder], ...childrenOf(folk, holder)]);
  const now = folk.all[seat.holder];
  const traders = [1, 2].map(() => ({ trader: true, ambition: Math.round(luck.near(4, 9)), cleverness: Math.round(luck.near(4, 9)) }));
  const want = [...new Set([...nobles.filter((one) => isAlive(one) && age(folk, one) >= 25 && !one.fled), ...(isAlive(now) && !now.fled ? [now] : []), ...traders])];
  const points = new Map(want.map((one) => [one, one.ambition + one.cleverness + (one === now ? mood - 3 : 0) + luck.near(0, 10)]));
  const [first, second] = [...want].sort((one, two) => points.get(two) - points.get(one));
  const winner = first.trader ? newPerson(folk, luck, { home: seat.land, years: Math.round(luck.near(30, 50)), ambition: first.ambition, cleverness: first.cleverness }) : first;
  const before = seat.holder;
  const again = winner.id === before;
  if (!again) sit(folk, seat, winner);
  tell({ what: 'an election', land: seat.land, title: seat.title, before, who: winner.id, again, noble: isNoble(folk, winner, seat.land), close: points.get(first) - points.get(second) < CLOSE });
}

// Rule: people 8.
function choose(folk, seat, luck, tell) {
  const old = folk.all[seat.holder];
  const people = heirs(folk, seat).filter((one) => isAdult(folk, one));
  if (seat.grove) {
    const [taught] = Object.values(folk.all).filter((one) => isAlive(one) && one.is === 'apprentice' && one.group === seat.land && age(folk, one) >= 38);
    if (taught) taught.is = '';
    people.splice(0, people.length, taught ?? newPerson(folk, luck, { home: seat.place, group: seat.land, people: old.people, years: Math.round(luck.near(45, 65)), cleverness: Math.round(luck.near(5, 9)) }));
  } else for (let i = 0; i < 2; i++) people.push(newPerson(folk, luck, { home: seat.place, group: seat.land, people: old.people, years: Math.round(luck.near(25, 50)) }));
  const best = pickBest(people, (one) => one.courage + one.loyalty + one.cleverness + luck.near(0, 5));
  const before = seat.holder;
  sit(folk, seat, best);
  tell({ what: 'they choose', land: seat.land, title: seat.title, before, who: best.id, kin: Number(best.id) < folk.next - 2 });
}

function bestFighter(folk, seat, luck, tell) {
  const old = folk.all[seat.holder];
  const [one, two] = [0, 1].map(() => newPerson(folk, luck, { home: seat.place, group: seat.land, years: Math.round(luck.near(24, 40)), strength: Math.round(luck.near(5, 9)), courage: Math.round(luck.near(5, 9)) }));
  const { winner, end } = duel({ ...one, name: 'one' }, { ...two, name: 'two' }, luck);
  learn(one, two);
  const best = winner === 'one' ? one : two;
  if (end === 'dies') dies(folk, best === one ? two : one, 'a duel');
  sit(folk, seat, best);
  tell({ what: 'the best fighter leads', land: seat.land, title: seat.title, before: old.id, who: best.id });
}

function leaderNames(folk, seat, luck, tell) {
  const before = seat.holder;
  const best = pickBest(Object.values(folk.all).filter((one) => isAlive(one) && one.sword && one.order === seat.land && !seatsOf(folk, one.id).length), (one) => one.loyalty + (one.home === seat.place ? 3 : 0) + luck.near(0, 3));
  sit(folk, seat, best ?? newPerson(folk, luck, { home: seat.place, group: seat.land, years: 35 }));
  tell({ what: 'the leader names', land: seat.land, title: seat.title, before, who: seat.holder });
}

// The one who sits on the seat is dead or has fled. The ways of each land decide who is next.
export function follow(folk, seat, luck, tell, mood) {
  if (seat.how.startsWith('first')) {
    const list = heirs(folk, seat);
    return list.length ? heirTakes(folk, seat, list, luck, tell) : newFamily(folk, seat, luck, tell);
  }
  return { election, 'the clan chooses': choose, 'the town chooses': choose, 'each year': choose, 'the Tassur choose': choose, 'the best fighter': bestFighter, 'the bearers duel': bearersDuel, 'the leader names': leaderNames }[seat.how](folk, seat, luck, tell, mood);
}

// Who decides in a town: the regent of a child, the mayor, the keeper of the grain in Varagne, or the oldest woman of an island.
export function seatOfTown(folk, town) {
  const seats = folk.seats.filter(({ land, rules, title }) => land === town && (rules || title.startsWith('Keeps the grain')));
  return seats.length < 2 ? seats[0] : seats.reduce((old, one) => (folk.all[one.holder].born < folk.all[old.holder].born ? one : old));
}
export const decides = (folk, town) => {
  const seat = seatOfTown(folk, town);
  return seat && folk.all[seat.regent ?? seat.behind ?? seat.holder];
};

// Who leads the fighters: the leader of an order, the keeper of the gate in Varagne, and everywhere else the one who decides.
export const leads = (folk, name) => {
  const seat = folk.seats.find(({ land, title }) => land === name && (title === `Leader of ${name}` || title.startsWith('Keeps the gate')));
  return seat ? folk.all[seat.holder] : decides(folk, name);
};

// Hungry or angry people take the seat from the ruler.
// Rule: people 16.
export function overthrow(folk, town, luck, tell) {
  const seat = seatOfTown(folk, town);
  const old = folk.all[seat.holder];
  const about = { what: 'the people take the seat', land: town, title: seat.title, before: old.id };
  if (luck.happens(0.5)) dies(folk, old, 'a rising');
  else flees(folk, old, seat);
  about.end = old.dead ? 'dies' : 'flees';
  if (seat.how === 'election') {
    election(folk, seat, luck, () => {});
    return tell({ ...about, who: seat.holder, by: 'election' });
  }
  const heir = heirs(folk, seat).find((one) => isAdult(folk, one));
  // The people accept a child of the old ruler who promises to be different.
  if (heir && luck.happens(0.1 * heir.loyalty)) {
    sit(folk, seat, heir);
    change(folk, heir, 'loyalty', 1, 'Saw how the people drove out the ruler before');
    return tell({ ...about, who: heir.id, by: 'heir' });
  }
  if (heir) flees(folk, heir, seat);
  const leader = newPerson(folk, luck, { home: town, years: Math.round(luck.near(22, 45)), courage: Math.round(luck.near(6, 10)), woman: seat.how === 'first daughter' ? true : undefined, family: old.family ? `of ${town}` : '' });
  household(folk, leader, luck);
  sit(folk, seat, leader);
  seat.weak = folk.year + WEAK_YEARS;
  tell({ ...about, who: leader.id, by: 'rebel' });
}

// A mother or a father pushes the own child aside less often than another relative.
const OWN_CHILD = 0.3;
// The regent of a child must give the seat back when the child is grown up.
// Rule: people 11.
export function endOfRegent(folk, seat, luck, tell) {
  const [child, regent] = [folk.all[seat.holder], folk.all[seat.regent]];
  if (!isAlive(regent) || regent.fled) {
    const next = heirs(folk, seat).find((one) => isAdult(folk, one)) ?? newPerson(folk, luck, { home: seat.place, group: seat.land, years: 40, people: child.people });
    seat.regent = age(folk, child) >= ADULT ? null : next.id;
    return;
  }
  if (age(folk, child) < ADULT) return;
  seat.regent = null;
  if (seat.how === 'first daughter' || !luck.happens(Math.min(0.8, (child.parents.includes(regent.id) ? OWN_CHILD : 1) * 1.8 * wantsIt(regent)))) return;
  const { winner, loser, end, byDuel } = fight(folk, seat, regent, child, luck);
  if (winner === regent) sit(folk, seat, regent);
  seat.weak = folk.year + WEAK_YEARS;
  tell({ what: 'the regent does not leave', land: seat.land, title: seat.title, who: winner.id, loser: loser.id, child: child.id, regent: regent.id, end, byDuel });
}

// Who was driven out comes back with foreign fighters. A child can grow up with the same wish.
const CLAIM_YEARS = 60;
// Rule: people 13.
export function comesBack(folk, luck, tell) {
  folk.claims = folk.claims.filter((claim) => {
    const one = folk.all[claim.who];
    const seat = folk.seats.find(({ id }) => id === claim.seat);
    if (!seat || seat.holder === one.id || seat.how === 'election') return false;
    if (!isAlive(one)) {
      const years = Math.min(25, age(folk, one) - 20);
      if (one.dead !== folk.year || years < 0 || !luck.happens(0.5)) {
        // Nobody at home sees the body.
        if (seat.how === 'first child') folk.lost.push({ land: seat.land, name: one.name, family: one.family, woman: one.woman, born: one.born, since: folk.year });
        return false;
      }
      claim.who = newPerson(folk, luck, { home: FLEES_TO, parents: [one], years, fled: folk.year, group: FLEES_TO, woman: seat.how === 'first daughter' ? true : undefined }).id;
      return true;
    }
    if (age(folk, one) < ADULT + 2 || !luck.happens(0.0045 * (one.ambition + one.courage) * less(folk.year - claim.since, CLAIM_YEARS, 8))) return true;
    const holds = folk.all[seat.holder];
    const { winner, loser, end } = fight(folk, seat, holds, one, luck);
    if (winner === one) {
      delete one.fled;
      const both = sit(folk, seat, one);
      seat.weak = folk.year + WEAK_YEARS;
      tell(both);
    }
    tell({ what: 'somebody comes back', armies: [{ who: fullName(one), from: MIROVA_SHORE, to: seat.place }], land: seat.land, title: seat.title, who: one.id, holds: holds.id, won: winner === one, end, helper: claim.helper, years: folk.year - claim.since, loser: loser.id });
    return winner !== one && end !== 'dies';
  });
}

export const VOTES = Object.fromEntries(CITIES.Neresol.map((city) => [city, { Mezzau: 2, Girest: 3, Ruvalda: 3, Bevvig: 4 }[city] ?? 1]));
