// node --test world/scripts/clans/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quarrel } from '../food/hunger.mjs';
import { chance } from '../shared/chance.mjs';
import { day as first, many } from '../shared/runs.mjs';
import { decides } from '../people/seats.mjs';
import { drinks, drySeaYear } from './drysea.mjs';
import { eats, medrenneYear } from './medrenne.mjs';
import { leaderOf } from './band.mjs';

const both = (food) => [...food.clans.medrenne.clans, ...food.clans.drySea.clans, food.clans.medrenne.others, food.clans.drySea.others];
const clan = (food, name) => both(food).find((one) => one.name === name);
const landIn = (food, town) => food.lands.find(({ name }) => name === town);
// The first day in the year 20, with a change. "sets" gives new numbers to some clans.
const day = (sets = {}, change = () => {}) => {
  const food = structuredClone(first);
  food.year = 20;
  for (const land of food.lands) if (land.ruler) land.ruler = decides(food.folk, land.name) ?? land.ruler;
  for (const [name, numbers] of Object.entries(sets)) Object.assign(clan(food, name), numbers);
  change(food);
  return food;
};
const goes = (food, step, seed = 1) => {
  const own = structuredClone(food), events = [];
  step(own, chance(seed), (event) => events.push(event));
  return { food: own, events };
};
const worlds = (food, step, count = 300) => many.slice(0, count).map((seed) => goes(food, step, seed));
const all = (runs, what) => runs.flatMap(({ events }) => events).filter((event) => event.what === what);
// The same set of worlds is computed only once.
const once = (make) => { const known = {}; return (...about) => known[JSON.stringify(about)] ??= make(...about); };
const count = (runs, what) => all(runs, what).length;
const OTHERS = 'the other clans', SOUTH = 'the other clans of the Dry Sea';

test('clans 1: a cold summer empties the store, all eat equally, and only a clan without a store loses people', () => {
  const after = (weather, store) => { const one = { ...clan(day(), 'Solnar'), ...(store === undefined ? {} : { store }) }; return { ...eats(one, weather), ...one }; };
  assert.ok(after(0.4).store < after(0.7).store && after(0.7).store < after(1).store);
  assert.equal(after(0.4).dead, 0);
  assert.ok(after(0.4, 0).dead > after(0.7, 0).dead && after(0.7, 0).dead > 0 && after(1, 0).dead === 0);
  assert.ok(after(0.4, 0).leave > 0 && after(0.4, 0).lean > after(1, 0).lean);
});

test('clans 2: an old quarrel and an empty store make a fight for a field, the winner takes a part of it, and few people die', () => {
  const calm = worlds(day(), medrenneYear), hungry = worlds(day({ Brandig: { lean: 2 } }), medrenneYear), what = 'two clans fight for a field';
  assert.ok(count(hungry, what) > 2 * count(calm, what) && count(calm, what) > 0, `${count(hungry, what)} and ${count(calm, what)}`);
  const pairs = all(hungry, what).map(({ land, other }) => [land, other].sort().join(' and '));
  assert.ok(pairs.filter((pair) => pair === 'Brandig and Solnar').length > pairs.length / 2);
  const { food, events } = hungry.find(({ events }) => events.length === 1 && events[0].what === what), [{ land, other, won, dead }] = events, before = day({ Brandig: { lean: 2 } });
  const [winner, loser] = won ? [land, other] : [other, land];
  assert.ok(clan(food, winner).field > clan(before, winner).field && clan(food, loser).field < clan(before, loser).field);
  assert.ok(dead > 0 && dead < 0.1 * (clan(before, land).people + clan(before, other).people), `${dead}`);
});

test('clans 3: a hungry clan robs the town that it hates, sooner with a brave leader', () => {
  const robs = once((lean, courage) => all(worlds(day({ Orsar: { lean } }, (food) => { leaderOf(food, 'Orsar').courage = courage; }), medrenneYear), 'a clan robs a town'));
  assert.equal(robs(0, 5).length, 0);
  assert.ok(robs(2, 9).length > robs(2, 2).length && robs(2, 2).length > 0);
  assert.ok(robs(2, 9).every(({ land, other }) => land === 'Orsar' && other === 'Fierpel'));
  const [won, lost] = [true, false].map((ends) => robs(2, 9).filter(({ won }) => won === ends).length);
  assert.ok(won > 0 && lost > 0, `${won} and ${lost}`);
});

test('clans 4: a marriage out of love brings two clans together, and seldom somebody brings a knife', () => {
  const news = (loyalty) => (food) => { food.news = [{ what: 'a marriage', promised: 'love', land: 'Solnar', other: 'Brandig', who: '473', with: '476' }]; for (const name of ['Solnar', 'Brandig']) leaderOf(food, name).loyalty = loyalty; };
  const loyal = worlds(day({}, news(8)), medrenneYear), falseOnes = worlds(day({}, news(1)), medrenneYear);
  assert.ok(count(loyal, 'two clans share a field') > 280 && count(falseOnes, 'a wedding with knives') > 5 * count(loyal, 'a wedding with knives'));
  const { food } = loyal.find(({ events }) => events[0]?.what === 'two clans share a field');
  assert.ok(quarrel(food, 'Petroz', 'Brandig') > quarrel(first, 'Petroz', 'Brandig'));
  assert.equal(clan(food, 'Solnar').with, 'Brandig');
  assert.ok(worlds(food, medrenneYear).every(({ events }) => !events.some(({ what, land, other }) => what === 'two clans fight for a field' && ['Solnar', 'Brandig'].includes(land) && ['Solnar', 'Brandig'].includes(other))));
});

test('clans 5: a clan that is hungry for years gives up its land, and another one takes it in', () => {
  const what = 'a clan leaves its land', leaves = once((lean) => worlds(day({ Petroz: { lean } }), medrenneYear));
  assert.ok(count(leaves(4), what) > 5 * count(leaves(1), what) && count(leaves(4), what) > 40);
  const { food, events } = leaves(4).find(({ events }) => events.some((one) => one.what === what && one.other !== 'Fierpel')), { other } = events.find((one) => one.what === what);
  assert.ok(!clan(food, 'Petroz') && clan(food, other).people > clan(first, other).people && !food.folk.seats.some(({ land }) => land === 'Petroz'));
  // Nobody wants to live with the clan that it hates.
  const to = all(leaves(4), what).map((one) => one.other);
  assert.ok(to.filter((name) => name === 'Solnar').length < to.filter((name) => name === 'Brandig').length);
});

test('clans 6: a hunger of years sends a whole people south, and it serves, takes a town or turns around', () => {
  const what = 'a whole people walks', ends = once((lean, loyalty) => all(worlds(day({ [OTHERS]: { lean } }, (food) => { for (const { ruler } of food.lands) if (ruler?.id) ruler.loyalty = loyalty; }), medrenneYear, 600), what));
  assert.equal(ends(0, 5).length, 0);
  const some = ends(5, 5), how = Object.groupBy(some, (one) => one.how);
  assert.ok(how.serves && how.takes && how.loses && how.dies, `${Object.entries(how).map(([name, list]) => `${name} ${list.length}`)}`);
  assert.ok(ends(5, 9).filter((one) => one.how === 'serves').length > 2 * ends(5, 2).filter((one) => one.how === 'serves').length);
  const taken = worlds(day({ [OTHERS]: { lean: 5 } }), medrenneYear, 600).find(({ events }) => events.some((one) => one.what === what && one.how === 'takes')), { land, who, before } = taken.events.find((one) => one.what === what);
  assert.equal(decides(taken.food.folk, land).id, who);
  assert.ok(taken.food.folk.all[before].fled && landIn(taken.food, land).people > landIn(first, land).people);
  assert.ok(taken.food.folk.seats.every(({ land: home, holder }) => home === land || holder !== who));
});

test('clans 7: the longer a lord holds a town of Medrenne, the sooner the clans stand together, and then it can be free', () => {
  const held = once((free) => worlds(day({}, (food) => { food.kings.Labrig = { lord: 'Labrig', small: [{ town: 'Barlegne', until: 90, free }] }; }), medrenneYear, 400));
  const what = 'the clans stand together';
  assert.ok(count(held(15), what) > 2 * count(held(0), what), `${count(held(15), what)} and ${count(held(0), what)}`);
  assert.equal(count(worlds(day(), medrenneYear), what), 0);
  const { food, events } = held(15).find(({ events }) => events.some((one) => one.what === what && one.won));
  assert.equal(food.kings.Labrig.small.length, 0);
  assert.equal(events.find((one) => one.what === what).other, 'Labrig');
});

test('clans 8: a cold summer at the ice empties a tank, thirst kills, and a clan that grows opens old wells', () => {
  const after = (comes, about = {}) => { const one = { ...clan(day(), 'Naerenshi'), ...about }; return { dead: drinks(one, comes), ...one }; };
  assert.ok(after(0.4).tank < after(0.7).tank && after(0.7).tank < after(1).tank && after(0.4).dead === 0);
  assert.ok(after(0.4, { tank: 0 }).dead > after(0.7, { tank: 0 }).dead && after(0.7, { tank: 0 }).dead > 0);
  const [many2, room] = [after(1, { people: 700 }), after(1, { people: 700, gets: 600 })];
  assert.ok(many2.gets - 475 > room.gets - 600 && room.gets > 600);
  // The water of a well comes from the ice of many years.
  const { food } = goes(day({}, (one) => { one.clans.drySea.wells = 0.8; }), drySeaYear);
  assert.ok(food.clans.drySea.wells > 0.7 && food.clans.drySea.wells < 0.91);
});

test('clans 9: a clan with a full tank shares its water with a thirsty neighbor, but not with an enemy', () => {
  const what = 'a clan shares its water', dry = once((change) => worlds(day({ Isulenshi: { tank: 0, gets: 100 } }, (food) => { food.feelings['Angareshi and Isulenshi'] = change; }), drySeaYear));
  const gives = (runs) => all(runs, what).filter(({ land, other }) => land === 'Angareshi' && other === 'Isulenshi').length;
  assert.ok(gives(dry(-5)) > 5 * gives(dry(0)) && gives(dry(-5)) > 50, `${gives(dry(-5))} and ${gives(dry(0))}`);
});

test('clans 10: thirst makes two clans fight for the mist, the winner gets a part of it, and nobody fights in a silent year', () => {
  const what = 'two clans fight for water', dry = day({ Tianoreshi: { dry: 2 } });
  const calm = worlds(day(), drySeaYear), thirsty = worlds(dry, drySeaYear);
  assert.ok(count(thirsty, what) > 1.5 * count(calm, what), `${count(thirsty, what)} and ${count(calm, what)}`);
  const { food, events } = calm.find(({ events }) => events.length === 1 && events[0].what === what), [{ land, other, won }] = events;
  assert.ok(clan(food, won ? land : other).gets > clan(food, won ? other : land).gets);
  assert.equal(count(worlds(day({}, (one) => { one.clans.drySea.silent = 20; }), drySeaYear), what), 0);
});

test('clans 11: a clan that is thirsty for years walks to Mirova, and stays there when it wins a well', () => {
  const what = 'a clan walks to Mirova', walks = once((dry) => worlds(day({ Yanureshi: { dry } }), drySeaYear, 600));
  assert.ok(count(walks(3), what) > 3 * count(walks(0.5), what) && count(walks(3), what) > 50);
  const ends = all(walks(3), what);
  assert.ok(ends.some(({ won }) => won) && ends.some(({ won }) => !won) && ends.every(({ other }) => ['Dolaqua', 'Malisti'].includes(other)));
  const { food } = walks(3).find(({ events }) => events.some((one) => one.what === what && one.won));
  assert.equal(clan(food, 'Yanureshi').place, 'Modorumi');
});

test('clans 12: when all tanks are empty, the clans come out together, and the end changes the slave hunts', () => {
  const what = 'all clans come out';
  assert.equal(count(worlds(day(), drySeaYear), what), 0);
  const runs = worlds(day({ [SOUTH]: { dry: 4 } }), drySeaYear, 600), ends = (won) => runs.find(({ events }) => events.some((one) => one.what === what && one.won === won)).food;
  assert.ok(ends(true).mines.caught < first.mines.caught && ends(true).clans.drySea.shore === 20);
  assert.ok(ends(false).mines.caught > first.mines.caught && ends(false).clans.drySea.shore === null);
});

test('clans 13: more hunters find more hidden places, and the marks of the Doloneshi make them find fewer', () => {
  const what = 'hunters find a hidden place', hunted = (caught, change = () => {}) => worlds(day({}, (food) => { food.mines.caught = caught; change(food); }), drySeaYear, 600);
  assert.equal(count(hunted(0), what), 0);
  const some = hunted(1500);
  assert.ok(count(some, what) > 2 * count(hunted(300), what));
  const lost = some.find(({ events }) => events.some((one) => one.what === what && one.taken > 20));
  assert.ok(lost.food.mines.sorenai > first.mines.sorenai);
  const known = (gone) => goes(day({}, ({ clans: { drySea } }) => { drySea.known = 3; if (gone) drySea.clans = drySea.clans.filter(({ name }) => name !== 'Doloneshi'); }), drySeaYear).food.clans.drySea.known;
  assert.ok(known(false) < known(true) && known(true) < 3);
});

test('clans 14: only a clan with people in the cages and a keeper without loyalty sells another one, and then nobody stays with it', () => {
  const what = 'one clan sells another', sells = once((loyalty, lost = 19) => worlds(day({ Angareshi: { lost } }, (food) => { leaderOf(food, 'Angareshi').loyalty = loyalty; }), drySeaYear, 600));
  assert.equal(count(sells(1, null), what), 0);
  assert.ok(count(sells(1), what) > 5 * count(sells(6), what) && count(sells(1), what) > 30, `${count(sells(1), what)} and ${count(sells(6), what)}`);
  assert.ok(all(sells(1), what).every(({ land, other }) => land === 'Angareshi' && other === 'Isulenshi'));
  const { food } = sells(1).find(({ events }) => events.some((one) => one.what === what && !one.kept)), before = clan(food, 'Angareshi').people;
  let next = food;
  for (let i = 0; i < 10; i++) { next.year++; next = goes(next, drySeaYear, 3).food; }
  assert.ok(clan(next, 'Angareshi').people < 0.75 * before);
});

test('clans 15: a small clan dies sooner, and a silent year follows, but not for traitors', () => {
  const what = 'a clan dies', dies = once((people, outcast) => worlds(day({ Meoranshi: { people, outcast } }), drySeaYear, 400));
  assert.ok(count(dies(8), what) > 5 * count(dies(30), what) && count(dies(8), what) > 100);
  const end = (outcast) => dies(5, outcast).find(({ events }) => events.some((one) => one.what === what)).food;
  assert.equal(end().clans.drySea.silent, 21);
  assert.equal(end(10).clans.drySea.silent, 0);
  assert.ok(!clan(end(), 'Meoranshi'));
});

test('clans 16: after a revolt that frees the slaves, the ring of the Oruneshi comes home', () => {
  const what = 'a dead clan returns', revolt = (falls) => (food) => { food.news = [{ what: 'a revolt in the crevices', falls }]; food.mines.sorenai = 1500; };
  assert.equal(count(worlds(day({}, revolt(true)), drySeaYear), what), 0);
  const runs = worlds(day({}, revolt(false)), drySeaYear), { food, events } = runs.find(({ events }) => events.some((one) => one.what === what));
  assert.ok(count(runs, what) > 100 && events.find((one) => one.what === what).who === '534');
  assert.ok(clan(food, 'Oruneshi').people > 100 && food.folk.all['534'].home === 'Modorumi');
  // It returns only once.
  food.year++;
  assert.equal(count(worlds(food, drySeaYear, 100), what), 0);
  const gets = (loyalty) => all(worlds(day({}, (one) => { revolt(false)(one); for (const { name } of one.clans.drySea.clans) if (leaderOf(one, name)) leaderOf(one, name).loyalty = loyalty; }), drySeaYear), what).filter((one) => one.gets).length;
  assert.ok(gets(7) > 2 * gets(2));
});

test('clans 17: the more the hunters catch, the sooner they find a place that never fought', () => {
  const what = 'a far settlement learns to fight';
  const found = (caught) => all(worlds(day({}, (food) => { food.mines.caught = caught; }), drySeaYear, 1000), what);
  assert.equal(found(0).length, 0);
  const some = found(1500);
  assert.ok(some.length > 2 * found(300).length, `${some.length}`);
  assert.ok(some.every(({ how, dead }) => (how === 'leave') === !dead));
});
