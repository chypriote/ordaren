// node --test world/scripts/forest/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leaderOf } from '../clans/band.mjs';
import { quarrel } from '../food/hunger.mjs';
import { decides } from '../people/seats.mjs';
import { chance } from '../shared/chance.mjs';
import { day as first, many, once } from '../shared/runs.mjs';
import { forestYear } from './forest.mjs';

const grove = (food, name) => food.forest.groves.find((one) => one.name === name);
const cutters = (food, town) => food.forest.cutters.find((one) => one.town === town);
const landIn = (food, town) => food.lands.find(({ name }) => name === town);
const lords = (stats) => (food) => { for (const { town } of food.forest.cutters) Object.assign(landIn(food, town).ruler, stats); };
const near = (much) => (food) => { for (const one of food.forest.cutters) one.near = much; };
const closed = (since, beam = 5) => (food) => Object.assign(food.forest, { closed: since, beam });
// The first day in the year 20, in which no gathering meets, with some changes.
const day = (...changes) => {
  const food = structuredClone(first);
  food.year = 20;
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
  for (const change of changes) change(food);
  return food;
};
const goes = (food, seed = 1, years = 1) => {
  const own = structuredClone(food), events = [];
  for (let i = 0; i < years; i++) { forestYear(own, chance(seed).at(i), (event) => events.push(event)); own.year++; }
  return { food: own, events };
};
const worlds = (...changes) => { const food = day(...changes); return many.slice(0, 200).map((seed) => goes(food, seed)); };
const all = (runs, what) => runs.flatMap(({ events }) => events).filter((event) => event.what === what);
const count = (runs, what) => all(runs, what).length;
const only = (runs, what, is = () => true) => runs.find(({ events }) => events.length === 1 && events[0].what === what && is(events[0]));

test('forest 1: a grove grows to the number that its trees feed, and near cutters or a dead tree leave room for fewer', () => {
  const after = (name, ...changes) => grove(goes(day(...changes), 1).food, name).people;
  const full = (many) => (food) => { grove(food, 'Umbraprim').people *= many; };
  assert.ok(after('Umbraprim', full(0.7)) / 0.7 > after('Umbraprim') && after('Umbraprim', full(1.5)) / 1.5 < after('Umbraprim'));
  assert.ok(after('Umbraprim', (food) => { food.magic.oldTree = false; }) < after('Umbraprim'));
  assert.ok(after('Tornasel', near(0.9)) < after('Tornasel', near(0)));
});

test('forest 2: more young people leave the grove that is nearest to Tagnova, and a loyal, clever Tassur keeps them with a child from outside', () => {
  const calm = goes(day(near(0)), 1, 20).food, stays = (name) => grove(calm, name).people / grove(first, name).people;
  assert.ok(stays('Fermafoi') < stays('Acolinoi') && stays('Acolinoi') < stays('Nebianova'));
  const what = 'the young leave a grove', runs = (part, stats) => worlds(near(0), (food) => { grove(food, 'Fermafoi').people *= part; Object.assign(leaderOf(food, 'Fermafoi'), stats); });
  const wise = runs(0.6, { loyalty: 9, cleverness: 9 }), hard = runs(0.6, { loyalty: 2, cleverness: 2 }), shares = (list) => all(list, what).filter(({ shares }) => shares).length;
  assert.ok(count(wise, what) > 10 && count(runs(1, {}), what) < count(wise, what) / 5);
  assert.ok(shares(wise) > 2 * shares(hard), `${shares(wise)} and ${shares(hard)}`);
  const later = (shared) => grove(goes(day(near(0), (food) => { grove(food, 'Fermafoi').shares = shared; }), 1, 5).food, 'Fermafoi').people;
  assert.ok(later(true) > later(false));
});

test('forest 3: cutters come nearer when a beam is dear, the lord is ambitious or the old roots are few, and slower after a fight or a promise', () => {
  const after = (...changes) => cutters(goes(day(...changes, (food) => { for (const one of food.forest.cutters) one.tired = 99; })).food, 'Lirost').near;
  const usual = after(lords({ ambition: 5 }));
  assert.ok(after(lords({ ambition: 9 })) > usual && after(lords({ ambition: 5 }), (food) => { food.forest.beam = 3; }) > usual && after(lords({ ambition: 5 }), (food) => { food.forest.roots.left = 0.1; }) > usual);
  assert.ok(after(lords({ ambition: 5 }), (food) => { cutters(food, 'Lirost').fear = 2; }) < usual && after(lords({ ambition: 5 }), (food) => { food.forest.deal = 18; }) < usual);
  const hate = (much) => quarrel(goes(day(near(much), (food) => { for (const one of food.forest.cutters) one.tired = 99; })).food, 'Lirost', 'Tornasel');
  assert.ok(hate(0.9) > hate(0.1));
});

test('forest 4: a grove fights when the cutters are near, sooner with a brave Tassur, and Tornasel loses more often than a grove between the trees', () => {
  const what = 'a grove fights the cutters', runs = (much, courage = 5) => worlds(near(much), (food) => { for (const { name } of food.forest.groves) leaderOf(food, name).courage = courage; });
  const brave = runs(0.8, 9);
  assert.ok(count(brave, what) > 1.5 * count(runs(0.8, 3), what) && count(runs(0.05), what) < count(brave, what) / 10);
  const wins = (name) => { const list = all(brave, what).filter(({ land }) => land === name); return list.filter(({ won }) => won).length / list.length; };
  assert.ok(wins('Tornasel') < wins('Fermafoi'), `${wins('Tornasel')} and ${wins('Fermafoi')}`);
  const [won, lost] = [true, false].map((ends) => only(brave, what, (event) => event.won === ends)), at = ({ food, events: [{ other }] }) => cutters(food, other).near;
  assert.ok(at(won) < 0.5 && at(lost) > 0.8 && won.events[0].dead > 0);
});

test('forest 5: frightened cutters and those of a loyal, clever lord go to another edge, and the old quarrel becomes smaller', () => {
  const what = 'the cutters go to another edge', runs = (stats, fear, much) => worlds(lords(stats), near(much), (food) => { for (const one of food.forest.cutters) Object.assign(one, { fear, tired: 99 }); });
  const wise = { loyalty: 9, cleverness: 9 }, hard = { loyalty: 2, cleverness: 2 };
  assert.ok(count(runs(wise, 0, 0.8), what) > 3 * count(runs(hard, 0, 0.8), what) && count(runs(hard, 2, 0.2), what) > 3 * count(runs(hard, 0, 0.2), what));
  const { food, events: [{ land, other, to }] } = only(runs(wise, 0, 0.8), what);
  assert.ok(to !== other && cutters(food, land).grove === to && cutters(food, land).near < 0.1 && quarrel(food, land, other) <= Math.max(0, quarrel(first, land, other) - 0.5));
});

test('forest 6: the Tassur close the forest at a gathering when cutters are near many groves, or at once when somebody cuts a sacred tree', () => {
  const what = 'the forest closes', at = (year) => (food) => { food.year = year; }, hate = (food) => { for (const { town, grove } of food.forest.cutters) food.feelings[[town, grove].sort().join(' and ')] = 6; };
  const angry = worlds(near(0.8), hate, at(27));
  assert.ok(count(angry, what) > 100 && count(worlds(near(0.1), hate, at(27)), what) < 10);
  assert.equal(count(worlds(near(0.8), hate, at(25)), what), 0);
  const tree = worlds((food) => { food.forest.cut = 'Pluvisem'; });
  assert.equal(count(tree, what), 200);
  assert.ok(all(tree, what).every(({ land, tree }) => land === 'Pluvisem' && tree) && tree[0].food.forest.cut === null);
  const { food } = angry.find(({ events }) => events.some((one) => one.what === what));
  assert.ok(food.forest.beam > 1.5);
});

test('forest 7: a closed forest opens after a won war of an ambitious lord, or after the promise of a loyal one', () => {
  const war = 'a war at the edge of the forest', deal = 'the forest opens', runs = (stats, since = 10, beam = 5) => worlds(closed(since, beam), lords(stats));
  const wants = runs({ ambition: 9, loyalty: 2 }), loyal = runs({ ambition: 3, loyalty: 9 });
  assert.ok(count(wants, war) > 3 * count(loyal, war) && count(wants, war) > count(runs({ ambition: 9, loyalty: 2 }, 10, 1), war));
  assert.ok(count(loyal, deal) > 2 * count(wants, deal) && count(loyal, deal) > count(runs({ ambition: 3, loyalty: 9 }, 18), deal));
  const { food } = only(loyal, deal);
  assert.ok(food.forest.closed === null && food.forest.deal === 20);
  // Each lost war kills more people than a fight for one tree.
  assert.ok(all(wants, war).some(({ won }) => !won) && all(wants, war).every(({ dead }) => dead > 0));
  for (const { food, events } of wants) if (count([{ events }], war) && !events.some(({ won, what }) => won || what === deal)) assert.equal(food.forest.closed, 10);
});

test('forest 8: a beam costs the usual price while all cutters work, more when some are afraid, and much more in a closed forest', () => {
  const after = (...changes) => goes(day(...changes, (food) => { for (const one of food.forest.cutters) one.tired = 99; for (const land of food.lands) land.tired = 99; })).food.forest.beam;
  const afraid = after((food) => { for (const one of food.forest.cutters) one.fear = 3; });
  assert.ok(Math.abs(after() - 1) < 0.02 && afraid > 1.2 && after(closed(20, 1)) > afraid);
  assert.ok(after(closed(20, 5)) > 5);
});

test('forest 9: old stilts and dear beams send a part of a small town ashore, and a loyal lord gives them land', () => {
  const what = 'a town goes ashore', runs = (state, loyalty = 5) => worlds((food) => { for (const town of Object.keys(food.forest.stilts)) food.forest.stilts[town] = state; for (const land of food.lands) if (land.ruler) land.ruler.loyalty = loyalty; });
  const old = runs(0.4, 9), gives = (list) => all(list, what).filter(({ gives }) => gives).length / count(list, what);
  assert.ok(count(old, what) > 100 && count(runs(1), what) === 0 && gives(old) > gives(runs(0.4, 2)) + 0.3);
  const { food, events: [{ land, other, went }] } = only(old, what);
  assert.ok(Math.abs(landIn(first, land).people - landIn(food, land).people - went) < 1 && landIn(food, other).people > landIn(first, other).people);
  const later = once((beam) => goes(day((food) => { food.forest.beam = beam; if (beam > 1) food.forest.closed = 20; for (const land of food.lands) land.tired = 99; }, lords({ loyalty: 0.1 })), 3, 8).food.forest.stilts.Malfan);
  assert.ok(later(5) < 0.9 && later(1) > 0.97, `${later(5)} and ${later(1)}`);
});

test('forest 10: the old roots become fewer, faster in a war, the two dukes hate each other more, and the winner holds the last ones', () => {
  const war = (won) => (food) => { food.news = [{ what: 'attack', who: 'Ferrun', land: 'Foscar', won }]; }, left = (much) => (food) => { food.forest.roots.left = much; }, calm = (food) => { food.feelings['Ferrun and Foscar'] = -4; };
  const roots = (...changes) => goes(day(...changes)).food.forest.roots, hate = (much) => quarrel(goes(day(left(much), calm)).food, 'Ferrun', 'Foscar');
  assert.ok(roots(war(true)).left < roots().left && roots().left < first.forest.roots.left);
  assert.ok(hate(0.1) > hate(0.6));
  assert.equal(count([goes(day(left(0.351)))], 'the last roots'), 1);
  assert.equal(roots(war(true), left(0.2)).holds, 'Ferrun');
  assert.equal(roots(war(false), left(0.2)).holds, 'Foscar');
  assert.equal(roots(war(true)).holds, null);
});
