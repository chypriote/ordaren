// The people with a name: who they are on the first day, how a new one appears, and how life changes them.
import { personName, withChance } from '../../../names/names.mjs';
import { copied, firstDay, inGroup } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';
import { teacherOf, trainingOf } from '../war/training.mjs';
import { OP, play, tune } from './rust.mjs';

export const STATS = ['ambition', 'courage', 'loyalty', 'cleverness', 'strength'];
export const ADULT = 18;

// How each seat goes to the next person. "rules" are the seats of a town or a land.
const SEATS = [
  [/^(duke|count|lord) of/, 'first child', { rules: true }],
  [/^Rules /, 'first child', { rules: true }],
  [/^Keeps the (gate|scales|water|grain) of/, 'first child', { office: true }],
  [/^Head of a noble family/, 'first child', { noble: true }],
  [/^One of the \d families/, 'first child', { family: true }],
  [/^Oldest woman/, 'first daughter', { rules: true }],
  [/^Mayor of/, 'election', { rules: true }],
  [/^Leader of the clan/, 'the clan chooses', { clan: true }],
  [/^Water keeper/, 'each year', { clan: true }],
  [/^Main Tassur/, 'the Tassur choose', { grove: true }],
  [/^(Leader of the|Leads the largest)/, 'the best fighter', { band: true }],
  [/^Leader of/, 'the bearers duel', { order: true }],
  [/^Commands/, 'the leader names', { order: true }],
];

// The lists tell this only in words: two who love each other in secret, and two whose marriage is a part of a deal.
const PROMISED = [['473', '476', 'love'], ['35', '55', 'deal']];

// The secrets of the first day that are about a family. The list of people tells them in words.
const SECRETS = [
  { what: 'birth', who: '31', real: '25' },
  { what: 'birth', who: '465', real: '4' },
  { what: 'letters', who: '34', with: '38' },
  { what: 'murder', who: '136', land: 'Zommar', since: 1036, blamed: 'the Venferrun', truth: 'the Nolzolo' },
];

// The page of a clan or a sea is not the page of a place, so a name comes from the nearest town.
const NAMES_OF = { Mirova: 'Piassut' };
const isOndavanClan = new Set(firstDay('people').filter(({ role }) => role.startsWith('Leader of the clan')).map(({ group }) => group));
const namePlace = (home) => NAMES_OF[home] ?? (isOndavanClan.has(home) ? 'Barlegne' : home);

// The lords of some towns do not go to the first child.
const OWN_WAY = Object.fromEntries(['the oldest', 'the heads choose'].flatMap((way) => inGroup(way).map((town) => [town, way])));

export const firstPeople = copied(() => {
  const all = {}, seats = [];
  for (const row of firstDay('people')) {
    const age = 1041 - row.born;
    const one = {
      id: row.id, name: row.name, family: row.family_name, woman: row.woman_or_man === 'woman', born: +row.born, people: row.people, faith: row.faith,
      home: row.lives_in, group: row.group, parents: row.parents ? row.parents.split(' ') : [], spouse: row.married_to || null, sword: row.sword, order: row.sword ? row.group : '', life: [],
      ...Object.fromEntries(STATS.map((stat) => [stat, +row[stat]])),
    };
    // The list gives the strength of today. A child still grows.
    if (age < ADULT) one.strength = Math.min(10, Math.round(one.strength + (ADULT - age) / 3));
    all[one.id] = one;
    const [, how, kind] = SEATS.find(([what]) => what.test(row.role)) ?? [];
    if (how) {
      const title = row.role.replace(/, (sits in the council|sword bearer|a rich trader|from a noble family)$/, '').replace(/ this year$/, '');
      seats.push({ id: `${row.group} ${seats.length}`, title, land: row.group, place: row.lives_in, how: kind.rules ? OWN_WAY[row.group] ?? how : how, ...kind, holder: one.id, since: 1041 - Math.max(0, Math.round((age - 24) / 2)), weak: 0 });
    } else one.is = /^(Wizard|Pupil)/.test(row.role) ? 'wizard' : /in the cabal$/.test(row.role) ? 'cabal' : /^Apprentice/.test(row.role) ? 'apprentice' : /^Slave/.test(row.role) ? 'slave' : row.sword ? 'bearer' : '';
  }
  // Brothers and sisters have the same parents, whose names the list does not give.
  for (const row of firstDay('people').filter(({ role }) => role.startsWith('Younger brother or sister'))) {
    const older = all[seats.find(({ land, rules }) => rules && land === row.group).holder];
    const parent = `p${older.id}`;
    all[parent] = { id: parent, name: '', dead: 1040, parents: [], born: 940, life: [] };
    all[older.id].parents = all[row.id].parents = [parent];
  }
  for (const one of Object.values(all)) {
    one.children = Object.values(all).filter(({ parents }) => parents.includes(one.id)).sort((first, second) => first.born - second.born).map(({ id }) => id);
  }
  // The oldest one first, because the old knights teach the young ones.
  for (const one of Object.values(all).filter(({ dead }) => !dead).sort((first, second) => first.born - second.born)) {
    if (one.sword) one.teacher = teacherOf(one, Object.values(all).filter(({ sword, order, training }) => sword && order === one.order && training));
    one.training = trainingOf(one, 1041 - one.born);
  }
  for (const [one, two, why] of PROMISED) [all[one].promised, all[two].promised] = [{ to: two, why }, { to: one, why }];
  return { year: 1041, all, seats, next: 1000, claims: [], lost: [], secrets: SECRETS.map((secret) => ({ ...secret })) };
});

export const isAlive = (one) => Boolean(one) && !one.dead;
export const age = (folk, one) => folk.year - one.born;
// How much somebody wants more, and how easily somebody breaks a promise, from 0 to 1. Most people do neither.
// Where "enough" is, and how fast the change is.
const WANTS_MORE = [7.5, 5], IS_FALSE = [3.5, 5];
// world/rust/people has these two too, and isAdult, childrenOf, seatsOf, change, kin and marry.
export const wantsMore = ({ ambition }) => more(ambition, ...WANTS_MORE);
export const isFalse = ({ loyalty }) => less(loyalty, ...IS_FALSE);
export const isAdult = (folk, one) => isAlive(one) && age(folk, one) >= ADULT;
// The oldest one first.
export const childrenOf = (folk, id) => (folk.all[id]?.children ?? []).map((child) => folk.all[child]).filter(Boolean);
export const seatsOf = (folk, id) => folk.seats.filter(({ holder }) => holder === id);
// "Severo of Ferrun" has no family name yet.
export const fullName = ({ name, family }) => (family ? `${name} ${family}` : name);

const limit = (n) => Math.min(10, Math.max(1, n));
// Life changes a person, and each change has a reason.
export function change(folk, one, stat, by, why) {
  if (!one.id || !isAlive(one)) return;
  const now = limit(one[stat] + by);
  if (now !== one[stat]) one.life.push({ year: folk.year, stat, by, why });
  one[stat] = now;
}

// A child gets a small part from the parents, and chance gives the rest.
const FROM_THE_PARENTS = 0.3;

tune('people', { numbers: () => [ADULT, FROM_THE_PARENTS, ...WANTS_MORE, ...IS_FALSE], namePlace, fullName });

// world/rust/people makes the new person. Fields that it does not know go to the person as they are.
// Rule: people 3.
export function newPerson(folk, luck, { home, years = 0, parents = [], people, woman, group, family, faith, ...more }) {
  return play(OP.newPerson, folk, {
    luck, more, others: parents,
    args: (put, word, places) => {
      // A null is like a missing one, except for these two.
      [home, people, group, family, faith, more.name, more.order, more.is, more.sword, more.job].forEach((text, i) => put(i < 6 || Object.hasOwn(more, ['order', 'is', 'sword', 'job'][i - 6]) ? word(text) : -3));
      put(years); put(woman === undefined ? -1 : woman ? 1 : 0); put(more.fled ?? NaN);
      STATS.forEach((stat) => put(more[stat] ?? NaN));
      put(places.length);
      places.forEach(put);
    },
  });
}

// Also when only a mother knows it: she does not let two children of one father marry.
export const kin = (folk, one, two) => {
  const parents = ({ id, parents }) => [...parents, ...folk.secrets.filter(({ what, who, real }) => what === 'birth' && who === id && real).map(({ real }) => real)];
  const [first, second] = [parents(one), parents(two)];
  return first.some((id) => second.includes(id)) || second.includes(one.id) || first.includes(two.id);
};

export function marry(folk, one, two) {
  const { home, group, family } = two;
  two.from = { home, group, family, since: folk.year };
  // Who has a seat, or gets one, stays at home. The other one comes, and takes the name of the family.
  Object.assign(two, { home: one.home, group: one.group, family: one.family || two.family });
  [one.spouse, two.spouse] = [two.id, one.id];
}

// A new ruler of 35 already has a family. world/rust/people makes it.
export function household(folk, one, luck) {
  play(OP.household, folk, { luck, others: [one], args: (put, word, [place]) => put(place) });
}
