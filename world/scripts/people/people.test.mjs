// node --test world/scripts/people/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { CITIES, rate } from '../shared/lists.mjs';
import { PLACE } from '../shared/roads.mjs';
import { court } from './court.mjs';
import { aYear, danger } from './generations.mjs';
import { firstPeople, isAlive, STATS } from './people.mjs';
import { decides, dies, follow, heirs, overthrow, seatOfTown } from './seats.mjs';
import { many } from '../shared/runs.mjs';

test('people 2: people die as often as the rates say', () => {
  const alive = (from, to) => Array.from({ length: to - from }, (_, i) => 1 - danger(from + i)).reduce((all, part) => all * part, 1);
  assert.ok(Math.abs(1 - alive(0, 5) - rate('Children who die before the age of 5') / 100) < 0.01);
  assert.ok(Math.abs(1 - alive(5, 20) - rate('Children who die between 5 and 20') / 100) < 0.01);
  assert.ok(Math.abs(alive(20, rate('Usual age at death of an adult')) - 0.5) < 0.03);
  assert.ok(Math.abs(alive(20, 60) - 0.1) < 0.03);
});

test('people 1, people 10: for a hundred years, somebody lives on each seat, the world follows some hundred people, and no sword is lost', () => {
  for (const seed of [1, 2, 3]) {
    const [folk, luck] = [firstPeople(), chance(seed)];
    for (let year = 0; year < 100; year++) {
      aYear(folk, luck);
      assert.ok(folk.seats.every(({ holder }) => folk.all[holder]));
      const alive = Object.values(folk.all).filter(isAlive);
      assert.ok(alive.length > 400 && alive.length < 1100, `${alive.length} in the year ${folk.year}`);
      assert.ok(alive.every(({ spouse, id }) => !spouse || folk.all[spouse].spouse === id));
      assert.equal(alive.filter(({ sword }) => sword).length, 122);
    }
  }
});

test('people 6, people 11: the first child follows, then a brother or a sister, and a child gets a regent', () => {
  const folk = firstPeople();
  const seat = seatOfTown(folk, 'Ferrun');
  assert.deepEqual(heirs(folk, seat).map(({ name }) => name), ['Leandrio', 'Perenella', 'Estevaro']);
  const [first, second] = heirs(folk, seat);
  for (const one of [first, folk.all[seat.holder]]) dies(folk, one, 'a sickness');
  follow(folk, seat, chance(1), () => {});
  assert.equal(seat.holder, second.id);
  assert.equal(decides(folk, 'Ferrun').name, 'Marvino');
});

test('people 7: only women follow in the fishing families', () => {
  const folk = firstPeople();
  const seats = folk.seats.filter(({ how }) => how === 'first daughter');
  assert.equal(seats.length, 8);
  assert.ok(seats.every((seat) => heirs(folk, seat).length && heirs(folk, seat).every(({ woman }) => woman)));
});

test('people 13: a ruler whom the people drive out wants to come back', () => {
  const ends = many.slice(0, 40).map((seed) => { const folk = firstPeople(); let end; overthrow(folk, 'Valmor', chance(seed), (event) => { end = { ...event, claims: folk.claims, holder: seatOfTown(folk, 'Valmor').holder }; }); return end; });
  assert.ok(ends.every(({ before, holder }) => before !== holder));
  assert.ok(ends.some(({ end }) => end === 'dies') && ends.filter(({ end }) => end === 'flees').every(({ claims, before }) => claims.some(({ who }) => who === before)));
});

test('people 17: the first secrets are about real people, and a family secret can come out', () => {
  const folk = firstPeople();
  assert.deepEqual(folk.secrets.map(({ who }) => folk.all[who].name), ['Estevar', 'Madoro', 'Cosande', 'Zever']);
  const told = many.slice(0, 300).flatMap((seed) => { const folk = firstPeople(), events = []; court(folk, chance(seed), (event) => event && events.push(event), { mood: () => 5, quarrel: () => 0 }); return events; });
  const out = told.filter(({ what }) => what === 'a birth comes out');
  assert.ok(out.some(({ land, other }) => land === 'Foscar' && other === 'Ferrun') && out.some(({ end }) => end === 'wants the seat'));
  assert.ok(told.every(({ what }) => what !== 'letters become a peace'));
});

test('people 17: the letters become a peace when Cosande rules Coflens', () => {
  const folk = firstPeople(), events = [];
  seatOfTown(folk, 'Coflens').holder = '34';
  court(folk, chance(1), (event) => event && events.push(event), { mood: () => 5, quarrel: () => 0 });
  assert.deepEqual(events.find(({ what }) => what === 'letters become a peace').quarrel, ['Coflens', 'Narmay', -4]);
});

test('people 18: the world blames an old enemy for a murder', () => {
  const told = many.slice(0, 400).flatMap((seed) => {
    const folk = firstPeople(), events = [];
    Object.assign(folk.all['34'], { ambition: 10, loyalty: 1 });
    court(folk, chance(seed), (event) => event && events.push(event), { mood: () => 5, quarrel: (one, two) => ([one, two].sort().join() === 'Coflens,Narmay' ? 8 : 0) });
    return events.filter(({ what, land }) => what === 'a murder' && land === 'Coflens').map((event) => ({ ...event, holder: seatOfTown(folk, 'Coflens').holder }));
  });
  assert.ok(told.length > 5 && told.every(({ blamed, who }) => blamed === 'Narmay' && who === '34'));
});

// Twelve centuries of people alone: the events, and the people at the end.
const lives = many.slice(0, 12).map((seed) => {
  const folk = firstPeople(), luck = chance(seed), events = [], stats = [];
  for (let year = 1; year <= 100; year++) {
    events.push(...aYear(folk, luck).map((event) => ({ year, ...event })));
    for (const one of Object.values(folk.all)) if (one.born === folk.year - 1 && one.parents.length === 2) stats.push([one, ...one.parents.map((id) => folk.all[id])].map((who) => who && STATS.map((stat) => who[stat])));
  }
  return { folk, events, stats };
});
const all = lives.flatMap(({ events }) => events);
const kind = (what) => all.filter((event) => event.what === what);
const average = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;

test('people 3: stats go from 1 to 10, and a child gets a small part from the parents', () => {
  const pairs = lives.flatMap(({ stats }) => stats).filter((list) => list.every(Boolean)).flatMap(([child, one, two]) => child.map((stat, i) => [stat, (one[i] + two[i]) / 2]));
  assert.ok(pairs.every(([stat]) => stat >= 1 && stat <= 10));
  const [high, low] = [pairs.filter(([, theirs]) => theirs >= 7), pairs.filter(([, theirs]) => theirs <= 3)].map((list) => average(list.map(([stat]) => stat)));
  assert.ok(high - low > 0.5 && high - low < 3, `${high} and ${low}`);
});

test('people 4: years in a seat, old age and a lost seat change the stats', () => {
  const changes = lives.flatMap(({ folk }) => Object.values(folk.all)).flatMap(({ life }) => life);
  const by = (why) => changes.filter((one) => one.why.includes(why)).map((one) => `${one.stat} ${one.by}`);
  for (const [why, what] of [['years in the seat', 'cleverness 1'], ['Old age', 'strength -1'], ['Forgets', 'cleverness -1'], ['Won the fight', 'courage 1']]) assert.deepEqual([...new Set(by(why))], [what]);
  assert.deepEqual([...new Set(by('Lost ').concat(by('Wants the seat back')))].sort(), ['ambition 1', 'loyalty -1']);
});

test('people 5: families with a seat marry each other, seldom an old enemy, and never another people', () => {
  const weddings = kind('a marriage').filter(({ promised }) => !promised);
  assert.ok(weddings.length > 100);
  assert.ok(weddings.filter(({ hate }) => hate >= 4).length < weddings.length * 0.2);
  for (const { folk } of lives) for (const { people, spouse } of Object.values(folk.all)) if (folk.all[spouse]) assert.equal(folk.all[spouse].people, people);
});

test('people 8: the cities of Neresol elect, and a clan chooses', () => {
  const lands = (what) => new Set(kind(what).map(({ land }) => land));
  for (const city of CITIES.Neresol) assert.ok(lands('an election').has(city), city);
  const folk = firstPeople();
  const clans = folk.seats.filter(({ how }) => how === 'the clan chooses');
  assert.ok(clans.length > 5 && clans.every(({ land }) => lands('they choose').has(land)));
});

test('people 9: after the death of a leader, a bearer of the order leads, and sometimes a duel ends with a death', () => {
  const duels = kind('the bearers duel');
  const deadly = duels.filter(({ dead }) => dead.length).length / duels.length;
  assert.ok(deadly > 0.02 && deadly < 0.5, `${deadly}`);
  for (const { folk } of lives) for (const { how, holder, land } of folk.seats) if (how === 'the bearers duel') assert.equal(folk.all[holder].order, land);
});

test('people 11, people 12: an ambitious regent keeps the seat, and an ambitious relative fights the heir', () => {
  const fights = (ambition, loyalty) => many.slice(0, 80).filter((seed) => {
    const folk = firstPeople(), events = [], seat = seatOfTown(folk, 'Ferrun');
    for (const one of heirs(folk, seat).slice(1)) Object.assign(one, { ambition, loyalty });
    dies(folk, folk.all[seat.holder], 'a sickness');
    follow(folk, seat, chance(seed), (event) => event && events.push(event));
    return events.some(({ what }) => what === 'heirs fight');
  }).length;
  assert.ok(fights(10, 1) > 40 && fights(3, 9) < fights(10, 1) / 4, `${fights(10, 1)} and ${fights(3, 9)}`);
  const stays = kind('the regent does not leave');
  assert.ok(stays.length && stays.length < kind('a child follows').length);
});

test('people 13: some who fled come back years later, or their children do', () => {
  const back = kind('somebody comes back');
  assert.ok(back.some(({ won }) => won) && back.some(({ won }) => !won) && back.some(({ years }) => years > 15));
  for (const { folk } of lives) for (const { fled, dead, home } of Object.values(folk.all)) if (fled && !dead && home !== 'Mirova') assert.ok(PLACE[home], home);
});

test('people 14: one ruler of two towns, and the second town that leaves at the next death', () => {
  assert.ok(kind('one ruler for two').length > 3 && kind('a realm breaks').length > 0);
  assert.ok(kind('a realm breaks').length <= kind('one ruler for two').length);
});

test('people 15, people 21: some towns live without a lord, and some ask for one again', () => {
  const without = [...kind('a town without a lord'), ...kind('a seat is given away')];
  assert.ok(kind('a town without a lord').length && kind('a seat is given away').length && kind('the family ends').some(({ by }) => by === 'knight'));
  assert.ok(kind('a lord again').length && kind('a lord again').length <= without.length);
});

test('people 16: the people accept a loyal heir more often', () => {
  const heir = (loyalty) => many.slice(0, 300).filter((seed) => {
    const folk = firstPeople();
    let end;
    for (const one of heirs(folk, seatOfTown(folk, 'Ferrun'))) one.loyalty = loyalty;
    overthrow(folk, 'Ferrun', chance(seed), (event) => { end = event; });
    assert.ok(['heir', 'rebel'].includes(end.by));
    return end.by === 'heir';
  }).length;
  assert.ok(heir(9) > 2 * heir(2));
});

test('people 19: a lost heir comes back, and most of them lie', () => {
  const comes = (mood) => many.slice(0, 300).flatMap((seed) => {
    const folk = firstPeople(), events = [];
    folk.lost.push({ land: 'Ferrun', name: 'Orsolo', family: '', woman: false, born: folk.year - 30, since: folk.year - 10 });
    for (let i = 0; i < 5; i++) { court(folk, chance(seed * 10 + i), (event) => event && events.push(event), { mood: () => mood, quarrel: () => 0 }); folk.year++; }
    return events.filter(({ what }) => what === 'a lost heir');
  });
  const [hated, loved] = [comes(1), comes(7)];
  assert.ok(hated.filter(({ isReal }) => isReal).length < hated.length / 2);
  assert.ok(hated.filter(({ end }) => end === 'wins').length > 3 * loved.filter(({ end }) => end === 'wins').length);
});

test('people 20: somebody of the court decides for an old ruler, until the court says it aloud', () => {
  assert.ok(kind('an old ruler').length > 5 && kind('the court finds out').length > 0);
  const folk = firstPeople(), seat = seatOfTown(folk, 'Ferrun');
  seat.behind = heirs(folk, seat)[1].id;
  assert.equal(decides(folk, 'Ferrun').id, seat.behind);
});

test('people 22: younger children go away to take land, but seldom', () => {
  const goes = kind('younger children take land');
  assert.ok(goes.length > 0 && goes.length < 12 && goes.every(({ many }) => many >= 3));
});
