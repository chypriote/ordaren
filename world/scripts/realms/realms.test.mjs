// How a realm grows, holds its towns and breaks.
// node --test world/scripts/realms/realms.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAlive } from '../people/people.mjs';
import { decides, seatOfTown } from '../people/seats.mjs';
import { chance } from '../shared/chance.mjs';
import { way } from '../shared/roads.mjs';
import { army, size } from '../war/army.mjs';
import { coalition } from './coalition.mjs';
import { risk, year } from './hold.mjs';
import { armyOf, kings, plans, titles } from './kings.mjs';
import { harvest } from '../food/food.mjs';
import { SLOW, alone, centuries, day, many, rulers, yearWith } from '../shared/runs.mjs';

const reignsOf = (seeds) => seeds.map((seed) => alone(seed, 100, ({ folk }) => { for (const { holder } of folk.seats) if (folk.all[holder]) folk.all[holder].ambition = 9; }, [rulers, kings]));
const reigns = reignsOf(many.slice(0, 15));

const allOf = (kind, runs = reigns) => runs.flatMap(({ events }) => events.filter(({ what }) => what === kind));

// Bonripos holds six towns, a third of the people of the Mere, and the others look at it for one year.
const against = (seed, freed, wars = 0) => {
  const food = structuredClone(day), towns = ['Coflens', 'Bostre', 'Narmay', 'Ulonda', 'Foscar', 'Ferrun'], luck = chance(seed), events = [];
  rulers(food, luck, () => {});
  food.year = 30;
  for (const { name, ruler } of food.lands) if (name === 'Bonripos') Object.assign(ruler, { ambition: 2 });
  for (const land of food.lands) if (towns.includes(land.name)) Object.assign(land, { holder: 'Bonripos', until: 60 });
  kings(food, luck, () => {});
  if (!food.kings.Bonripos) return null;
  Object.assign(food.kings.Bonripos, { freed, wars, calm: 0 });
  food.year = 31;
  kings(food, luck, (event) => events.push(event));
  const war = events.find(({ what, land }) => what === 'the others unite' && land === 'Bonripos');
  return war && { ...war, king: food.folk.all[war.who] };
};

test('realms 10, realms 11: a far town is harder to rule, but not always lost', () => {
  const held = { km: 300, people: 3000, guard: 90, loyalty: 5, years: 0, byForce: true, wanted: 0 };
  assert.ok(risk({ ...held, km: 3000 }) > 2 * risk(held));
  assert.ok(risk({ ...held, byForce: false }) < risk(held));
  assert.ok(risk({ ...held, wanted: 9 }) > risk(held));
  const obeys = many.filter((seed) => { const luck = chance(seed); let town = { ...held, km: 3000 }; do town = year(town, luck); while (town.event === 'obeys' && town.years < 10); return town.event === 'obeys'; });
  assert.ok(obeys.length > 100 && obeys.length < 700, `${obeys.length} of 1,000`);
});

test('realms 15: each war makes a coalition smaller, and the far lords leave first', () => {
  const lords = ['Narmay', 'Lirost', 'Boccalt'];
  const size = (wars) => Object.values(coalition(lords, 'Coflens', 'Coflens', { wars }).army?.fighters ?? {}).reduce((all, n) => all + n, 0);
  assert.ok(size(0) > size(1) && size(1) > size(2));
  const { members } = coalition(lords, 'Coflens', 'Coflens', { wars: 2 });
  assert.equal(members.find(({ comes }) => comes).lord, 'Narmay');
});

test('realms 16: the lords first free towns, and kill the ruler only when they come again', () => {
  const [first, again] = [null, 20].map((freed) => many.slice(0, 300).map((seed) => against(seed, freed)).filter(Boolean));
  // In a second war, fewer lords come, so some of these wars are lost.
  const second = many.slice(0, 300).map((seed) => against(seed, null, 1)).filter(Boolean);
  assert.ok(first.some(({ won }) => won) && second.some(({ won }) => !won));
  assert.ok(first.every(({ falls, place, king }) => !falls && place !== 'Bonripos' && isAlive(king)));
  assert.ok(again.some(({ falls }) => falls) && again.every(({ falls, king }) => Boolean(falls) !== isAlive(king)));
  // The more years have passed, the more often they go to the capital.
  assert.ok(again.filter(({ place }) => place === 'Bonripos').length > 0.9 * again.length && again.every(({ falls, place }) => !falls || place === 'Bonripos'));
});

// The same four towns, and what the others do in a year with these rulers and pacts.
const answers = (seed, change) => {
  const food = structuredClone(day), events = [];
  food.year = 31;
  for (const land of food.lands) if (['Coflens', 'Bostre', 'Narmay', 'Ulonda'].includes(land.name)) Object.assign(land, { holder: 'Bonripos', until: 60 });
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
  // The others already freed towns eleven years ago.
  food.kings.Bonripos = { lord: 'Bonripos', who: food.lands.find(({ name }) => name === 'Bonripos').ruler.id, since: 1, small: [], wars: 0, calm: 0, rest: 99, first: 20, freed: 20 };
  change(food, (name) => food.folk.all[food.lands.find((land) => land.name === name).ruler.id]);
  kings(food, chance(seed), (event) => events.push(event));
  return { food, events, find: (kind) => events.find(({ what, land }) => what === kind && land === 'Bonripos') };
};

test('realms 17: a clever ruler offers a town to the strongest lord, and one with little loyalty takes it', () => {
  const deals = (loyalty) => many.slice(0, 150).map((seed) => answers(seed, (food, leads) => {
    leads('Bonripos').cleverness = 9;
    for (const { ruler } of food.lands) if (ruler?.id && ruler.id !== leads('Bonripos').id) food.folk.all[ruler.id].loyalty = loyalty;
  })).filter(({ find }) => find('a lord leaves the coalition'));
  const [bad, loyal] = [deals(1), deals(10)];
  assert.ok(bad.length > 5 && loyal.length < bad.length / 3, `${bad.length} and ${loyal.length}`);
  for (const { food, find } of bad) {
    const { bought, gives, lords, falls } = find('a lord leaves the coalition'), war = find('the others unite');
    assert.ok(food.lands.find(({ name }) => name === gives).holder === bought && !lords.includes(bought));
    assert.ok(!war || (!falls && !war.lords.includes(bought)));
    assert.ok(food.feelings[[bought, lords[0]].sort().join(' and ')] > 0);
  }
});

test('realms 17: who swore to help one of the others comes more often, and who swore to help the ruler comes only with little loyalty', () => {
  const comes = (who, pacts, loyalty) => many.slice(0, 150).filter((seed) => answers(seed, (food, leads) => {
    food.kings.Bonripos.wars = 1;
    leads(who).loyalty = loyalty ?? leads(who).loyalty;
    food.pacts = pacts.map((towns) => ({ towns, kind: 'defence' }));
  }).find('the others unite')?.lords.includes(who)).length;
  const [usual, word] = [comes('Caldrun', []), comes('Caldrun', [['Caldrun', 'Ferrun']])];
  assert.ok(word > usual, `${usual} and ${word}`);
  const [free, loyal, bad] = [comes('Ferrun', []), comes('Ferrun', [['Ferrun', 'Bonripos']], 10), comes('Ferrun', [['Ferrun', 'Bonripos']], 1)];
  assert.ok(loyal < bad && bad < free, `${loyal}, ${bad} and ${free}`);
});

test('realms 3: a town has one ruler, and each ruler of towns has a realm', () => {
  for (const { food } of reigns) for (const { name, holder } of food.lands) if (holder) assert.ok(food.kings[holder] && holder !== name, `${name} and ${holder}`);
});

test('realms 3: an elected mayor with a crown ends the elections, also when the crown is gone', () => {
  const elects = (food, town) => food.folk.seats.some(({ land, how }) => land === town && how === 'election');
  for (const { food } of reigns) for (const { lord, crown, votes } of Object.values(food.kings)) if (crown && votes) assert.ok(!elects(food, lord), lord);
  // A mayor with a crown whom no other town obeys anymore.
  const runs = many.slice(0, 200).map((seed) => mayorKing(seed));
  const gone = runs.filter(({ events }) => events.some(({ what, land, votes }) => what === 'the crown is gone' && land === 'Zommar' && votes));
  assert.ok(gone.length);
  // The town chooses its way again in people/government.mjs, not here.
  assert.ok(gone.every(({ food }) => !elects(food, 'Zommar')));
});

const mayorKing = (seed, change = () => {}) => yearWith(seed, [], kings, (food) => {
  const { folk, kings: realms } = food;
  folk.seats.find(({ land, how }) => land === 'Zommar' && how === 'election').how = 'first child';
  realms.Zommar = { lord: 'Zommar', who: decides(folk, 'Zommar').id, called: 'the mayor', since: 5, small: [], wars: 0, calm: 60, rest: 60, crown: 10, votes: true, name: 'the realm' };
  change(food);
});

test('realms 22: a king gives up the crown when things are dire, and a very ambitious one holds on longer', () => {
  const gives = (ambition, change = () => {}) => many.slice(0, 300).filter((seed) => mayorKing(seed, (food) => { food.folk.all[food.kings.Zommar.who].ambition = ambition; change(food); }).events.some(({ what, gives }) => what === 'the crown is gone' && gives)).length;
  const hungry = (food) => { food.lands.find(({ name }) => name === 'Zommar').hungry = true; food.kings.Zommar.lost = food.year; };
  assert.ok(gives(1, hungry) > gives(1) && gives(1, hungry) > 2 * gives(10, hungry), `${gives(1, hungry)}, ${gives(1)} and ${gives(10, hungry)}`);
});

test('realms 23: the title follows how far the rule goes, and the crown', () => {
  const food = structuredClone(day);
  rulers(food, chance(1), () => {});
  const seat = () => seatOfTown(food.folk, 'Selmarc'), land = (name) => food.lands.find((one) => one.name === name);
  const title = () => { titles(food); return seat().title; };
  assert.equal(title(), 'lord of Selmarc');
  food.kings.Selmarc = { lord: 'Selmarc', small: [], crown: null };
  land('Bomola').holder = 'Selmarc';
  assert.equal(title(), 'lord of Selmarc');
  land('Lirost').holder = 'Selmarc';
  assert.match(title(), /^(count|duke) of Selmarc$/);
  food.kings.Selmarc.crown = 5;
  assert.equal(title(), 'king of Selmarc');
  land('Zommar').holder = 'Selmarc';
  assert.equal(title(), 'emperor of Selmarc');
  delete food.kings.Selmarc;
  assert.equal(title(), 'lord of Selmarc');
});

test('realms 1: only a brave and very ambitious ruler begins, and seldom a mayor', () => {
  const begins = (ambition, region) => many.slice(0, 60).reduce((all, seed) => all + alone(seed, 6, ({ lands, folk }) => { for (const one of Object.values(folk.all)) one.ambition = ambition; for (const land of lands) if (land.ruler?.id) land.ruler = folk.all[land.ruler.id]; }, [rulers, kings]).events.filter(({ what, land, first }) => what === 'a realm grows' && first && day.lands.find(({ name }) => name === land).region === region).length, 0);
  const [calm, lords, mayors] = [begins(6, 'Tranelle'), begins(10, 'Tranelle'), begins(10, 'Neresol')];
  assert.ok(calm < lords / 10 && lords > 3 * mayors, `${calm}, ${lords} and ${mayors}`);
  // The older the ruler, the more seldom this happens.
  const aged = (years) => many.slice(0, 40).reduce((all, seed) => all + yearWith(seed, [], kings, ({ folk, lands }) => { for (const { ruler } of lands) if (ruler?.id) Object.assign(folk.all[ruler.id], { ambition: 10, born: folk.year - years }); for (const land of lands) if (land.ruler?.id) land.ruler = folk.all[land.ruler.id]; }).events.filter(({ what, first }) => what === 'a realm grows' && first).length, 0);
  const [young, middle, old] = [30, 42, 55].map(aged);
  assert.ok(young > 1.5 * middle && middle > 1.5 * old && old > 0, `${young}, ${middle} and ${old}`);
});

test('realms 2: an army, a duel, an open gate or bread wins a town', () => {
  const ways = new Set(allOf('a realm grows').filter(({ won }) => won).map(({ how }) => how));
  for (const how of ['duel', 'opens']) assert.ok(ways.has(how), [...ways].join());
  assert.ok([...ways].some((how) => !['duel', 'opens', 'bread'].includes(how)));
  const bread = many.slice(0, 60).flatMap((seed) => yearWith(seed, [], kings, (food) => {
    Object.assign(food.lands.find(({ name }) => name === 'Ferrun').ruler, { ambition: 10, courage: 10, born: food.folk.year - 30 });
    for (const land of food.lands) if (land.name !== 'Ferrun') land.hungry = 3;
  }).events).filter(({ what, how }) => what === 'a realm grows' && how === 'bread');
  assert.ok(bread.length && bread.every(({ land, dead }) => land === 'Ferrun' && !dead));
});

test('realms 5: only a ruler with a crown goes to another region or to an order', SLOW, () => {
  const crownedOn = (events, land, year) => events.some((one) => one.what === 'a crown' && one.land === land && one.year <= year);
  for (const { events } of reigns) for (const { what, land, other, abroad, year } of events) {
    if (what === 'a realm grows' && abroad) assert.ok(crownedOn(events, land, year), land);
    if (what === 'an order bends the knee') assert.ok(crownedOn(events, other, year), other);
  }
  // A ruler to whom most of the Mere obeys for years.
  const strong = many.slice(0, 25).flatMap((seed) => alone(seed, 25, (food) => {
    food.news = [];
    food.kings.Ferrun = { lord: 'Ferrun', who: decides(food.folk, 'Ferrun').id, called: 'the king', since: 0, small: [], wars: 0, calm: 60, rest: 0, crown: 1, name: 'the realm' };
    Object.assign(decides(food.folk, 'Ferrun'), { ambition: 10, courage: 10, born: food.folk.year - 25 });
    for (const land of food.lands) if (land.region === 'Tranelle' && land.name !== 'Ferrun') Object.assign(land, { holder: 'Ferrun', until: 60 });
  }, [rulers, kings]).events);
  assert.ok(strong.some(({ what, abroad }) => what === 'a realm grows' && abroad));
  assert.ok(strong.some(({ what }) => what === 'an order bends the knee'));
});

test('realms 6: the cities of Neresol choose one leader only in a danger', () => {
  const chosen = (drum, ambition) => many.slice(0, 200).flatMap((seed) => yearWith(seed, [], kings, (food) => { food.beasts.drum = drum; for (const { ruler } of food.lands) if (ruler) ruler.ambition = ambition; }).events).filter(({ what }) => what === 'the cities choose one leader');
  assert.equal(chosen(0, 5).length, 0);
  const [kept, given] = [chosen(18, 10), chosen(18, 1)];
  assert.ok(kept.every(({ keeps }) => keeps) && given.some(({ keeps }) => !keeps));
  assert.ok([...kept, ...given].every(({ danger, towns }) => danger === 'the shaking' && towns.length));
});

test('realms 8, realms 9: a realm goes on or breaks at a death, and distance and hunger take towns', () => {
  // The ruler of five towns wears a crown and dies.
  const ends = many.slice(0, 100).flatMap((seed) => {
    const events = [], held = ['Coflens', 'Bostre', 'Narmay', 'Ulonda'];
    const { food } = yearWith(seed, [], kings, ({ lands }) => { for (const land of lands) if (held.includes(land.name)) Object.assign(land, { holder: 'Bonripos', until: 60 }); });
    if (!food.kings.Bonripos) return [];
    Object.assign(food.kings.Bonripos, { crown: true, name: 'a realm', who: 'somebody who died' });
    food.year = 21;
    kings(food, chance(seed), (event) => events.push(event));
    return events.filter(({ land }) => land === 'Bonripos').map(({ what }) => what);
  });
  const [goesOn, breaks] = ['the crown goes on', 'a realm breaks at a death'].map((kind) => ends.filter((what) => what === kind).length);
  assert.ok(goesOn > breaks && breaks > 5, `${goesOn} and ${breaks}`);
  assert.ok(allOf('a realm breaks at a death').every(({ towns }) => towns.length));
  assert.ok(allOf('towns leave a realm').some(({ why }) => why === 'far'));
  const hungry = many.slice(0, 40).flatMap((seed) => yearWith(seed, [], kings, (food) => { for (const land of food.lands) if (['Coflens', 'Narmay'].includes(land.name)) Object.assign(land, { holder: 'Bonripos', until: 60, hungry: 3 }); }).events);
  assert.ok(hungry.some(({ what, why }) => what === 'towns leave a realm' && why === 'hunger'));
});

test('realms 21: when a city falls, the near towns under its protection obey the winner more often than the far ones', () => {
  const obeys = allOf('a realm grows').filter(({ won }) => won).flatMap(({ land, other, towns }) => day.lands.filter(({ name, protector }) => protector === other && name !== land).map(({ name }) => ({ km: way(name, other).km, yes: towns.includes(name) })));
  const share = (list) => list.filter(({ yes }) => yes).length / list.length;
  const [near, far] = [obeys.filter(({ km }) => km < 300), obeys.filter(({ km }) => km >= 300)];
  assert.ok(far.length > 20 && share(near) > 2 * share(far), `${share(near)} of ${near.length} and ${share(far)} of ${far.length}`);
});

test('realms 12: the sea people burn the rafts of a large realm only', () => {
  const burns = (towns) => many.slice(0, 200).flatMap((seed) => yearWith(seed, [], kings, (food) => { for (const land of food.lands) if (towns.includes(land.name)) Object.assign(land, { holder: 'Bonripos', until: 60 }); }).events).filter(({ what }) => what === 'the sea people burn the rafts');
  assert.equal(burns(['Coflens', 'Bostre']).length, 0);
  assert.ok(burns(['Coflens', 'Bostre', 'Narmay', 'Ulonda', 'Foscar']).some(({ lords }) => lords.includes('Lumera')));
});

test('realms 13: the army of a realm is smaller than the armies of its towns', () => {
  const { food } = yearWith(1, [], () => {}, (one) => { for (const land of one.lands) if (['Coflens', 'Narmay'].includes(land.name)) Object.assign(land, { holder: 'Bonripos', until: 60 }); one.kings.Bonripos = { small: [] }; });
  const towns = ['Bonripos', 'Coflens', 'Narmay'].map((town) => size(army(town, 0)));
  const whole = size(armyOf(food, 'Bonripos', 'Bostre'));
  assert.ok(whole > towns[0] && whole < 0.9 * towns.reduce((sum, n) => sum + n, 0), `${whole} of ${towns}`);
});

test('realms 14: after a war against the others, a realm rests for at least three years', () => {
  let wars = 0;
  for (const { events } of reigns) for (const { land, year } of events.filter(({ what }) => what === 'the others unite')) {
    wars++;
    assert.ok(!events.some((one) => one.what === 'a realm grows' && one.land === land && !one.first && one.year > year && one.year < year + 3), `${land} in the year ${year}`);
  }
  assert.ok(wars > 0);
});

// Centuries without hunger have fewer crowns, so this counts them together with the four whole centuries.
test('realms 7: in some centuries somebody wears a crown at the Mere, and in most nobody does', SLOW, () => {
  const calm = many.slice(0, 16).map((seed) => alone(seed, 100, (food) => { food.news = []; }, [rulers, kings]));
  const all = [...calm, ...centuries()], crowns = all.filter(({ events }) => events.some(({ what, region }) => what === 'a crown' && region === 'Tranelle')).length;
  // Without hunger, about 15 of 100 centuries have a crown. In whole centuries, it is about 45 of 100.
  assert.ok(crowns && crowns < 0.65 * all.length, `${crowns} of ${all.length}`);
});

// The ruler of Ferrun, who wants Coflens: the way there and back is longer than the time between two harvests.
const ruler = (food, stats = {}) => {
  const who = decides(food.folk, 'Ferrun');
  Object.assign(who, { ambition: 5, cleverness: 5, ...stats });
  food.kings.Ferrun = { lord: 'Ferrun', who: who.id, since: 1, small: [], wars: 0, calm: 99, rest: 99 };
  food.lands.find(({ name }) => name === 'Ferrun').ruler = who;
  return who;
};
const toCoflens = (stats, change = () => {}) => {
  const food = structuredClone(day);
  ruler(food, stats);
  change(food);
  return plans(food, 'Ferrun', 'Coflens');
};
const tons = ({ need }) => Object.values(need).reduce((all, n) => all + n, 0);
const emptyCoflens = ({ lands }) => { lands.find(({ name }) => name === 'Coflens').store = 0; };

test('realms 19: a ruler saves grain before a war too far to be home for the harvest', () => {
  const near = structuredClone(day);
  ruler(near);
  assert.equal(plans(near, 'Ferrun', 'Bonripos'), null);
  const clever = toCoflens({}, emptyCoflens);
  assert.ok(tons(clever) > 0 && clever.away.Ferrun.harvests > 0);
  // A ruler who is not clever counts too little, and one who counts on the grain of the town saves less.
  assert.ok(tons(toCoflens({ cleverness: 2 }, emptyCoflens)) < tons(clever));
  assert.ok(tons(toCoflens({}, ({ lands }) => { lands.find(({ name }) => name === 'Coflens').store = 3000; })) < tons(clever));
  assert.ok(toCoflens({ ambition: 10 }).work > toCoflens({ ambition: 2 }).work);
  assert.equal(toCoflens({}, (food) => { food.customs.has['armies that fight all year'] = { Ferrun: 1 }; }), null);
  // The farmers work more while the ruler saves, so the store grows.
  const after = (plan) => {
    const food = structuredClone(day), who = ruler(food);
    if (plan) food.kings.Ferrun.plan = { ...clever, who: who.id };
    return harvest(food, chance(1)).food.lands.find(({ name }) => name === 'Ferrun').store;
  };
  assert.ok(after(true) > after(false), `${after(true)} and ${after(false)}`);
});

test('realms 20: the army of a far war misses the harvest, and the winner takes grain', () => {
  const stored = (away) => {
    const food = structuredClone(day);
    Object.assign(food.lands.find(({ name }) => name === 'Ferrun'), away && { away: { share: 0.5, harvests: 2 } });
    return harvest(food, chance(1)).food.lands.find(({ name }) => name === 'Ferrun');
  };
  assert.ok(stored(true).store < stored(false).store);
  assert.equal(stored(true).away.harvests, 1);
  // The stores are full, so the ruler marches now.
  const wars = many.slice(0, 200).map((seed) => yearWith(seed, [], kings, (food) => {
    const who = ruler(food, { ambition: 10, courage: 10 });
    // Towns near Coflens feed the army on its long way.
    for (const land of food.lands) if (['Narmay', 'Bostre', 'Ulonda', 'Foscar'].includes(land.name)) Object.assign(land, { holder: 'Ferrun', until: 60 });
    Object.assign(food.kings.Ferrun, { rest: 0, plan: { ...plans(food, 'Ferrun', 'Coflens'), who: who.id, need: { Ferrun: 0 } } });
  })).map(({ food, events }) => ({ food, war: events.find(({ what, planned }) => what === 'a realm grows' && planned) })).filter(({ war }) => war);
  const land = (food, town) => food.lands.find(({ name }) => name === town);
  assert.ok(wars.length && wars.every(({ food }) => land(food, 'Ferrun').away && !food.kings.Ferrun?.plan));
  assert.ok(wars.some(({ war }) => war.won));
  for (const { food, war } of wars) if (war.won) assert.ok(land(food, 'Coflens').store < land(day, 'Coflens').store && land(food, 'Ferrun').store > land(day, 'Ferrun').store);
});
