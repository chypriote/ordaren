// node --test world/scripts/customs/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chance } from '../shared/chance.mjs';
import { CUSTOMS, customsYear, has } from './customs.mjs';
import { faithYear } from './faith.mjs';
import { hardTime, sickness, sicknessYear } from './sickness.mjs';
import { firstFood } from '../food/food.mjs';
import { decides } from '../people/seats.mjs';
import { alone, centuries, day, many, once, rulers, yearWith } from '../shared/runs.mjs';

test('customs 1: a new way begins only where the old one failed, and only in its own region', () => {
  const begins = (news) => many.slice(0, 100).flatMap((seed) => yearWith(seed, news, customsYear).events.filter(({ what, custom }) => what === 'a new custom' && custom === 'elections'));
  assert.equal(begins([]).length, 0);
  assert.equal(begins([{ what: 'rising', land: 'Bandur', how: 'falls' }]).length, 0);
  const all = begins([{ what: 'rising', land: 'Maigel', how: 'falls' }]);
  assert.ok(all.length > 3 && all.every(({ land }) => land === 'Maigel'));
});

test('customs 2: a law goes from town to town, and a city that elects has seats with elections', () => {
  const food = structuredClone(day), luck = chance(4);
  rulers(food, luck, () => {});
  food.customs.has.elections = { Maigel: 20 };
  const count = [];
  for (food.year = 21; food.year < 61; food.year++) { customsYear(food, luck, () => {}); count.push(Object.keys(food.customs.has.elections ?? {}).length); }
  assert.ok(count[2] < 5 && count.at(-1) > count[2], count.join(' '));
  for (const { name } of food.lands) if (name !== 'Maigel' && has(food, 'elections', name)) assert.ok(food.folk.seats.some(({ land, how }) => land === name && how === 'election'));
});

test('customs 8, customs 13: the believers in a town are never more than all people, and new faiths need a beast', () => {
  for (const { states } of centuries()) for (const { faith } of states) for (const share of Object.values(faith.shares)) {
    const whole = Object.values(share).reduce((sum, part) => sum + part, 0);
    assert.ok(whole >= 0 && whole <= 1 && Object.values(share).every((part) => part >= 0));
  }
  const begins = (news) => many.slice(0, 40).flatMap((seed) => yearWith(seed, news, faithYear).events).filter(({ what }) => what === 'a new faith');
  assert.equal(begins([]).length, 0);
  assert.ok(begins([{ what: 'a beast walks', beast: 'Issurit', place: 'Torlamp', stones: 18000 }]).every(({ faith }) => faith === 'the faith without magic'));
  assert.ok(begins([{ what: 'people fight a beast', beast: 'Ur', place: 'Trepass', limb: true }]).length > 5);
});

test('customs 12: people walk to the giant only after a hard hunger or a great sickness, and very rarely', () => {
  const walks = (news) => many.filter((seed) => yearWith(seed, news, faithYear).events.some(({ what }) => what === 'the walk to the giant')).length;
  assert.equal(walks([]), 0);
  const after = walks([{ what: 'hunger', region: 'Varagne', dead: 20000 }]);
  assert.ok(after > 3 && after < 30, `${after} of 1000`);
});

test('customs 15: a great sickness comes about once in a century, and sometimes twice', () => {
  const times = many.slice(0, 200).map((seed) => alone(seed, 100, () => {}, [(food, luck, tell) => { food.passes = 1; sicknessYear(food, luck, tell); }]).events.filter(({ what }) => what === 'a great sickness').length);
  const share = (least) => times.filter((n) => n >= least).length / 200;
  assert.ok(share(1) > 0.55 && share(1) < 0.85, `${share(1)} with one or more`);
  assert.ok(share(2) > 0.2 && share(2) < 0.5, `${share(2)} with two or more`);
});

test('customs 15, customs 16: a great sickness kills about one of ten in a region, and fewer behind a closed gate', () => {
  for (const seed of many.slice(0, 40)) {
    const people = ({ lands }) => Object.fromEntries(lands.map((land) => [land.name, land.people]));
    let before;
    const { food, events: [{ closed }] } = yearWith(seed, [], (one, luck, tell) => { before = people(one); sickness(one, 'Neresol', luck, tell); });
    const after = people(food), part = (names) => 1 - names.reduce((sum, name) => sum + after[name], 0) / names.reduce((sum, name) => sum + before[name], 0);
    const open = food.lands.filter(({ region, name }) => region === 'Neresol' && !closed.includes(name)).map(({ name }) => name);
    assert.ok(part(open) > 0.05 && part(open) < 0.16);
    for (const name of closed) assert.ok(part([name]) < 0.03);
    assert.equal(after.Valmor, before.Valmor);
  }
});

// How many years a new way needs from its first town to most of the region.
const spread = (custom, town, change = () => {}) => many.slice(0, 45).map((seed) => {
  const food = structuredClone(day), luck = chance(seed);
  rulers(food, luck, () => {});
  change(food);
  food.customs.has[custom] = { [town]: 20 };
  let years = 400;
  for (food.year = 21; food.year < 420 && years === 400; food.year++) customsYear(food, luck, (event) => { if (event.what === 'most towns have the new custom' && event.custom === custom) years = food.year - 20; });
  return years;
}).sort((one, two) => one - two)[22];
test('customs 3: a law is faster than a weapon, and a custom of daily life is the slowest', () => {
  for (const [custom, town, least, most] of [['elections', 'Maigel', 20, 50], ['long spears in close rows', 'Ferrun', 30, 80], ['the village chooses its leader', 'Maigel', 100, 300], ['people learn to read', 'Ferrun', 100, 300]]) {
    const years = spread(custom, town);
    assert.ok(years >= least && years <= most, `${custom}: ${years} years`);
  }
});

test('customs 2: a hungry land takes a new way more slowly', () => {
  assert.ok(spread('long spears in close rows', 'Ferrun', ({ lands }) => { for (const land of lands) land.hungry = 3; }) > 1.3 * spread('long spears in close rows', 'Ferrun'));
});

test('customs 4, customs 5: only the ways in the list can come', () => {
  const rules = readFileSync(new URL('rules.md', import.meta.url), 'utf8');
  const list = rules.slice(rules.indexOf('**customs 4.'), rules.indexOf('**customs 5.')).split('\n').filter((line) => line.startsWith('| ')).slice(2).map((line) => line.split(' | ')[0].slice(2));
  assert.deepEqual(list.toSorted(), Object.keys(CUSTOMS).sort());
  assert.ok(!/machine|crossbow|gunpowder|cannon|bow\b|animal/.test(Object.keys(CUSTOMS).join()));
  for (const { states } of centuries()) for (const { customs } of states) assert.ok(Object.keys(customs.has).every((custom) => list.includes(custom)));
});

// Each seed lives a hundred years of customs alone.
const alones = many.slice(0, 40).map((seed) => alone(seed, 100, (food) => { food.news = []; }, [customsYear]));
test('customs 6: the hunt for the Sorenai can end, a hunger brings it back, and the prisoners stay in the mines', () => {
  const events = alones.flatMap((run) => run.events), ends = events.filter(({ what, falls }) => what === 'an order closes its road to slave caravans' || (what === 'a revolt in the crevices' && !falls));
  assert.ok(ends.length && !events.some(({ what }) => what === 'the slave hunts come back'));
  for (const { food } of alones) assert.equal(food.mines.prisoners, day.mines.prisoners);
  const back = many.slice(0, 60).filter((seed) => yearWith(seed, [{ what: 'hunger', region: 'Varagne', land: 'Luscet', miss: 0.3 }], customsYear, ({ customs }) => { customs.hunts = { end: 10, rest: 0, before: 300 }; }).events.some(({ what }) => what === 'the slave hunts come back'));
  assert.ok(back.length);
});

test('customs 7: after a great loss, somebody of that town makes one thing', () => {
  const made = many.slice(0, 400).flatMap((seed) => yearWith(seed, [{ what: 'hunger', region: 'Tranelle', land: 'Foscar', miss: 0.05 }], customsYear).events).filter(({ what }) => what === 'somebody makes one thing');
  assert.ok(made.length && made.every(({ land }) => land === 'Foscar'));
});

test('customs 8: a faith moves slowly', () => {
  const before = day.faith.shares, { food } = alone(3, 20, (one) => { one.news = []; }, [rulers, faithYear]);
  const moved = Object.entries(food.faith.shares).flatMap(([town, share]) => Object.entries(share).map(([faith, part]) => Math.abs(part - (before[town][faith] ?? 0))));
  assert.ok(Math.max(...moved) > 0.005 && Math.max(...moved) < 0.1, `${Math.max(...moved)}`);
});

test('customs 9: a monk speaks in a hunger, and the believers rule for about one generation', () => {
  const hungry = (food) => { for (const land of food.lands) land.hungry = 3; };
  const speaks = many.slice(0, 150).flatMap((seed) => yearWith(seed, [], faithYear, hungry).events).filter(({ what }) => what === 'a monk speaks against a ruler');
  assert.deepEqual([...new Set(speaks.map(({ how }) => how))].sort(), ['falls', 'gives', 'martyr']);
  assert.ok(many.slice(0, 40).every((seed) => yearWith(seed, [], faithYear).events.every(({ what }) => what !== 'a monk speaks against a ruler')));
  const ends = many.slice(0, 20).flatMap((seed) => alone(seed, 80, (food) => { food.news = []; food.faith.rules.Maigel = { faith: 'Molpane', since: 0 }; }, [faithYear]).events).filter(({ what }) => what === 'the believers rule no longer');
  assert.ok(ends.length > 10 && ends.filter(({ years }) => years >= 17).length > 0.9 * ends.length, ends.map(({ years }) => years).join());
});

test('customs 10, customs 11: a broken peace of a temple costs believers, and a loyal ruler repairs the houses', () => {
  const breaks = many.slice(0, 200).flatMap((seed) => { const { food, events } = yearWith(seed, [], faithYear, ({ lands }) => { for (const { ruler } of lands) if (ruler) Object.assign(ruler, { courage: 9, loyalty: 1 }); }); return events.filter(({ what }) => what === 'a ruler breaks the peace of a temple').map((event) => [event, food]); });
  assert.ok(breaks.length > 5);
  for (const [{ land }, food] of breaks) assert.ok(food.lands.find(({ name }) => name === land).obeys <= day.lands.find(({ name }) => name === land).obeys);
  const repairs = (loyalty) => many.slice(0, 80).flatMap((seed) => yearWith(seed, [{ what: 'the Tremor walks', land: 'Bandur', other: 'Zommar' }], faithYear, ({ lands }) => { for (const { ruler } of lands) if (ruler) ruler.loyalty = loyalty; }).events).filter(({ what, repairs: yes }) => what === 'a disaster is a judgement' && yes).length;
  assert.ok(repairs(9) > 2 * repairs(2));
});

test('customs 12: when they bring a sickness, the west and the Mere hate each other for years', () => {
  const { food, events } = alone(1, 12, (one) => { one.news = []; one.faith.anger = 9; }, [(one, luck, tell) => { one.passes = 1; faithYear(one, luck, tell); if (one.year < 9) assert.ok(one.passes < 1); }]);
  assert.ok(food.passes === 1 && events.some(({ what, year }) => what === 'the anger is over' && year === 9));
});

test('customs 14: dark cults grow only in a hunger or near a beast, where people do not love the ruler', () => {
  const cults = (hungry, obeys) => many.slice(0, 60).flatMap((seed) => Object.keys(yearWith(seed, [], faithYear, ({ lands }) => { for (const land of lands) Object.assign(land, { hungry, obeys }); }).food.faith.cults)).length;
  assert.ok(cults(3, 2) > 0);
  assert.equal(cults(0, 2), 0);
  assert.ok(cults(3, 8) < cults(3, 2) / 5);
});

test('customs 17: 8 to 25 years after a great sickness, the farmers ask for more', () => {
  for (const seed of many.slice(0, 20)) {
    const { events } = alone(seed, 40, () => {}, [rulers, (food, luck, tell) => { food.passes = 1; if (food.year === 5) sickness(food, 'Neresol', luck, tell); sicknessYear(food, luck, tell); }]);
    assert.ok(events.some(({ what, region, year }) => what === 'life after the disaster' && region === 'Neresol' && year >= 13 && year <= 30));
  }
});

test('customs 18: a rich order with soldiers that rules a town can make knights without affinity', () => {
  const rich = (food) => Object.assign(food.orders.all.Severast, { foot: 160, coins: 1e6, poor: false });
  const rules = (food) => { rich(food); food.orders.all.Severast.towns = [{ town: 'Vannot', dues: 0 }]; };
  const starts = (change) => many.slice(0, 100).filter((seed) => has(yearWith(seed, [], customsYear, change).food, 'knights without affinity', 'Severast')).length;
  assert.equal(starts(rich), 0);
  assert.equal(starts((food) => { rules(food); food.orders.all.Severast.poor = true; }), 0);
  assert.equal(starts((food) => { rules(food); food.orders.all.Severast.foot = 0; }), 0);
  const loyal = once((loyalty) => starts((food) => { rules(food); food.folk.all[food.folk.seats.find(({ title }) => title === 'Leader of Severast').holder].loyalty = loyalty; }));
  assert.ok(loyal(2) > 5 * loyal(9), `${loyal(2)} and ${loyal(9)}`);
  const { food } = yearWith(1, [], customsYear, (one) => { rich(one); one.customs.has['knights without affinity'] = { Severast: 10 }; });
  const order = food.orders.all.Severast;
  assert.deepEqual([order.foot, order.knights], [152, day.orders.all.Severast.knights + 8]);
});

test('customs 17: after a hard hunger or lava, life can be better too', () => {
  const after = (miss) => many.filter((seed) => { const sick = { after: [] }; hardTime(sick, 'Neresol', 20, miss, chance(seed)); return sick.after.length; }).length;
  assert.ok(after(0.6) > 3 * after(0.2), `${after(0.6)} and ${after(0.2)}`);
  const food = firstFood();
  Object.assign(food, { year: 20 });
  food.lands.find(({ name }) => name === 'Bandur').ruler = decides(food.folk, 'Bandur');
  food.sick.after = [{ region: 'Neresol', year: 20, why: 'the lava' }];
  const events = [];
  sicknessYear(food, chance(1), (event) => events.push(event));
  assert.ok(events.some(({ what, why }) => what === 'life after the disaster' && why === 'the lava'));
});
