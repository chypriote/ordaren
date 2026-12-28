// Lets the people with a name live for a year: they die, follow each other, marry and have children. Life changes their stats.
//
//   node world/scripts/people/generations.mjs Ferrun       who rules Ferrun in a hundred years, and how life changes each of them
//   node world/scripts/people/generations.mjs Ferrun 40    the same, from another seed
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { chance } from '../shared/chance.mjs';
import { anotherFather, court } from './court.mjs';
import { rate } from '../shared/lists.mjs';
import { age, change, childrenOf, firstPeople, fullName, seatsOf, STATS, isAlive, marry, newPerson } from './people.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { comesBack, dies, election, endOfRegent, follow, heirs, seatOfTown, VOTES } from './seats.mjs';
import { grudge } from '../war/target.mjs';
import { less } from '../shared/scales.mjs';
import { trainingOf } from '../war/training.mjs';

// Half of the adults die before the usual age, and one of ten becomes older than 60. The danger grows with each year.
const USUAL = rate('Usual age at death of an adult');
const GROWS = 0.072;
const AT_20 = GROWS * Math.LN2 / (Math.exp(GROWS * (USUAL - 20)) - 1);
const [YOUNG, CHILD] = [rate('Children who die before the age of 5') / 100, rate('Children who die between 5 and 20') / 100];
const FIRST_YEAR = YOUNG / 2;
// Rule: people 2.
export const danger = (years) => (years < 1 ? FIRST_YEAR : years < 5 ? 1 - ((1 - YOUNG) / (1 - FIRST_YEAR)) ** (1 / 4) : years < 20 ? 1 - (1 - CHILD) ** (1 / 15) : Math.min(1, AT_20 * Math.exp(GROWS * (years - 20))));

const FIRST_MARRIAGE = rate('Age at the first marriage'), LAST_CHILD = 42;
const KEEPS_A_PROMISE = 0.05;
const MARRIES = 0.2, MARRIES_AGAIN = 0.1;
// So many of the marriages of a ruling family are with somebody from another family with a seat.
const WITH_A_FAMILY = 0.45;
const FAR_FOR_A_WEDDING = 3000, YEARS_BETWEEN = 13, TOO_OLD = 48, ENEMIES = 3.5;
const BIRTH = 0.26, DIES_AT_BIRTH = 0.012;
const WEAK = 42, OLD = 60;

const km = (one, two) => (one.home === two.home ? 0 : PLACE[one.home] && PLACE[two.home] ? way(one.home, two.home).km : Infinity);

function deaths(folk, all) {
  for (const one of Object.values(folk.all)) {
    const luck = all.at(one.id);
    if (!isAlive(one) || !luck.happens(danger(age(folk, one)))) continue;
    dies(folk, one, age(folk, one) > OLD ? 'old age' : 'a sickness');
    if (one.is === 'cabal') newPerson(folk, luck, { home: one.home, group: one.group, is: 'cabal', years: Math.round(luck.near(28, 45)), ambition: Math.round(luck.near(6, 10)) });
    if (one.is === 'apprentice') newPerson(folk, luck, { home: one.home, group: one.group, people: one.people, is: 'apprentice', years: Math.round(luck.near(18, 26)) });
  }
}

// The sword of a dead bearer goes to another knight of the order, who gets a name on this day.
// Rule: people 10.
function passSwords(folk, luck) {
  for (const one of Object.values(folk.all).filter(({ dead, sword }) => dead && sword)) {
    newPerson(folk, luck, { home: one.home, group: one.order, order: one.order, is: 'bearer', sword: one.sword, years: Math.round(luck.near(22, 38)), strength: Math.round(luck.near(4, 9)) });
    one.sword = '';
  }
}

// Somebody follows on each seat whose holder is dead or has fled.
export function fillSeats(folk, luck, tell, mood = () => 5) {
  for (const seat of folk.seats) {
    if (seat.regent) endOfRegent(folk, seat, luck, tell);
    const holder = folk.all[seat.holder];
    if (!isAlive(holder) || holder.fled) follow(folk, seat, luck, tell, mood(seat.land));
  }
}

// Who belongs to a family with a seat, and may marry.
const single = (folk, one) => isAlive(one) && !one.spouse && !one.sword && !one.is && !one.fled && age(folk, one) >= FIRST_MARRIAGE;

// Also when only a mother knows it: she does not let two children of one father marry.
const kin = (folk, one, two) => {
  const parents = ({ id, parents }) => [...parents, ...folk.secrets.filter(({ what, who, real }) => what === 'birth' && who === id && real).map(({ real }) => real)];
  const [first, second] = [parents(one), parents(two)];
  return first.some((id) => second.includes(id)) || second.includes(one.id) || first.includes(two.id);
};

// Rule: people 5.
function marriages(folk, all, tell, quarrel) {
  const free = Object.values(folk.all).filter((one) => single(folk, one));
  const first = new Set(folk.seats.filter(({ how }) => how.startsWith('first')).flatMap((seat) => [seat.holder, heirs(folk, seat)[0]?.id]));
  for (const one of free) {
    if (one.spouse || !isAlive(one)) continue;
    const luck = all.at(one.id);
    const other = folk.all[one.promised?.to];
    if (other && single(folk, other)) {
      // Both wait for each other.
      if (!luck.happens(KEEPS_A_PROMISE)) continue;
      const { why } = one.promised;
      delete one.promised;
      delete other.promised;
      const [from, to] = [one.group, other.group];
      const calm = Math.max(2, peace(folk, one, other));
      marry(folk, one, other);
      tell({ what: 'a marriage', land: from, other: to, who: one.id, with: other.id, promised: why, hate: quarrel(from, to), peace: calm });
      continue;
    }
    if (!luck.happens((one.widowed ? MARRIES_AGAIN : MARRIES) * less(age(folk, one), TOO_OLD, 12))) continue;
    // A family with an old enemy sometimes gives a child for a peace.
    const fits = free.filter((two) => single(folk, two) && !two.promised && two.woman !== one.woman && two.people === one.people && !(first.has(one.id) && first.has(two.id) && !luck.happens(0.15))
      && !kin(folk, one, two));
    // The two families look for somebody who lives near and has nearly the same age.
    const fit = (two) => less(Math.abs(two.born - one.born), YEARS_BETWEEN, 8) * less(km(one, two), FAR_FOR_A_WEDDING, 8);
    const best = luck.happens(WITH_A_FAMILY) && fits.length ? luck.pick(fits, (two) => fit(two) * (0.08 + 0.92 * less(quarrel(one.group, two.group), ENEMIES, 12)) / (100 + km(one, two))) : null;
    const two = best && luck.happens(fit(best)) ? best : null;
    if (!two) {
      marry(folk, one, newPerson(folk, luck, { home: one.home, group: one.group, people: one.people, woman: !one.woman, years: Math.max(FIRST_MARRIAGE, Math.round(age(folk, one) + luck.near(-6, 6))) }));
      continue;
    }
    const [stays, comes] = first.has(two.id) && !first.has(one.id) ? [two, one] : [one, two];
    const [from, calm] = [comes.group, peace(folk, one, two)];
    marry(folk, stays, comes);
    if (from !== stays.group) tell({ what: 'a marriage', land: stays.group, other: from, who: stays.id, with: comes.id, both: first.has(one.id) && first.has(two.id), hate: quarrel(stays.group, from), peace: calm });
  }
}

function births(folk, all) {
  for (const mother of Object.values(folk.all)) {
    const luck = all.at(mother.id);
    const years = age(folk, mother);
    if (!mother.woman || !isAlive(mother) || !mother.spouse || years > LAST_CHILD || !luck.happens(BIRTH * (1 - (years - FIRST_MARRIAGE) / 40))) continue;
    const father = folk.all[mother.spouse];
    if (mother.fled || father.fled) continue;
    anotherFather(folk, newPerson(folk, luck, { home: mother.home, group: mother.group, parents: [mother, father] }), luck);
    if (luck.happens(DIES_AT_BIRTH)) {
      dies(folk, mother, 'the birth of a child');
      father.widowed = true;
    }
  }
}

// Rule: people 4.
function lifeChanges(folk) {
  for (const { holder, since } of folk.seats) {
    const [one, why] = [folk.all[holder], `${folk.year - since} years in the seat`];
    if ([10, 20].includes(folk.year - since) && !one.life.some((before) => before.why === why)) change(folk, one, 'cleverness', 1, why);
  }
  for (const one of Object.values(folk.all)) {
    const years = age(folk, one);
    if (!isAlive(one)) continue;
    one.training = trainingOf(one, years);
    if (years < WEAK) continue;
    if ((years - WEAK) % 6 === 0) change(folk, one, 'strength', -1, 'Old age');
    if (years > OLD && years % 8 === 0) change(folk, one, 'cleverness', -1, 'Forgets things');
  }
}

function yearlyChoices(folk, luck, tell, mood) {
  for (const seat of folk.seats) {
    if (seat.how === 'election' && folk.year % 5 === (VOTES[seat.land] ?? seat.votes)) election(folk, seat, luck, tell, mood(seat.land));
    // Nobody wants the task, so most often the same person does it again.
    if (seat.how === 'each year' && luck.happens(0.25)) follow(folk, seat, luck, tell);
    if (seat.how === 'the best fighter' && luck.happens(0.04)) {
      dies(folk, folk.all[seat.holder], 'a duel');
      follow(folk, seat, luck, tell);
    }
    if (seat.grove && !Object.values(folk.all).some((one) => isAlive(one) && one.is === 'apprentice' && one.group === seat.land && age(folk, one) < 38)) {
      newPerson(folk, luck, { home: folk.all[seat.holder].home, group: seat.land, people: 'Olmiri', is: 'apprentice', years: Math.round(luck.near(18, 26)) });
    }
  }
}

// The world follows only the close family of a seat, and people with a sword or a secret. The others live on without a name.
// Rule: people 1.
function forget(folk) {
  const stays = new Set(folk.claims.map(({ who }) => who));
  const add = (id) => id && folk.all[id] && stays.add(id);
  const down = (id, deep) => {
    for (const child of childrenOf(folk, id)) {
      add(child.id);
      add(child.spouse);
      if (deep) down(child.id, deep - 1);
    }
  };
  for (const { who, real, with: other } of folk.secrets) [who, real, other].forEach(add);
  for (const { holder, regent, behind } of folk.seats) {
    [holder, regent, behind, folk.all[holder].spouse, ...folk.all[holder].parents].forEach(add);
    down(holder, 2);
    folk.all[holder].parents.forEach((id) => down(id, 2));
  }
  for (const one of Object.values(folk.all)) if (isAlive(one) && (one.sword || one.is || one.promised)) stays.add(one.id);
  for (const id of [...stays]) folk.all[id].parents.forEach(add);
  for (const id of Object.keys(folk.all)) if (!stays.has(id)) delete folk.all[id];
  for (const one of Object.values(folk.all)) if (one.spouse && !folk.all[one.spouse]) one.spouse = null;
}

// The chronicle needs the names later, when the world has forgotten some of these people.
const WHO = ['who', 'before', 'loser', 'regent', 'child', 'with', 'holds', 'heir', 'real', 'behind', 'next'];
export const withNames = (folk, event) => ({ ...event, names: Object.fromEntries(WHO.filter((what) => event[what]).map((what) => [what, fullName(folk.all[event[what]])])) });

// A marriage between two ruling families makes a quarrel smaller. In Varagne, four families rule a city, so one of them counts less.
function peace(folk, one, two) {
  const rules = [one, two].map((who) => [who.id, ...who.parents].flatMap((id) => seatsOf(folk, id)).reduce((most, seat) => Math.max(most, seat.rules ? 3 : seat.office ? 1 : 0), 0));
  return Math.min(...rules);
}

// One year. "mood" says how much the people of a town love their ruler, and "quarrel" how much two towns hate each other, from 0 to 10.
export function aYear(folk, luck, { mood = () => 5, quarrel = grudge } = {}) {
  const events = [];
  const tell = (event) => event && events.push(withNames(folk, event));
  const own = (part) => luck.at('people', folk.year, part);
  deaths(folk, own('deaths'));
  fillSeats(folk, own('seats'), tell, mood);
  comesBack(folk, own('claims'), tell);
  court(folk, own('court'), tell, { mood, quarrel });
  yearlyChoices(folk, own('choices'), tell, mood);
  marriages(folk, own('marriages'), tell, quarrel);
  births(folk, own('births'));
  lifeChanges(folk);
  passSwords(folk, own('swords'));
  forget(folk);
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
