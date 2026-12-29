// node --test world/scripts/towns/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { army } from '../war/army.mjs';
import { chance } from '../shared/chance.mjs';
import { firstFood } from '../food/food.mjs';
import { once } from '../shared/runs.mjs';
import { will } from '../realms/coalition.mjs';
import { chances, judge } from './judge.mjs';
import { newChief } from '../orders/brigands.mjs';
import { bows, dares, despair, firstState, letsIn, stateYear, today } from './state.mjs';
import { ground } from './streets.mjs';

test('towns 1, towns 2, towns 3, towns 4: streets are earth, and stone lies only where heavy loads arrive', () => {
  for (const region of ['Tranelle', 'Varagne', 'Neresol', 'Medrenne']) {
    assert.equal(ground({ region }), 'earth');
    assert.equal(ground({ region, wet: true }), 'planks');
    assert.equal(ground({ region, steep: true }), region === 'Neresol' ? 'lava stones' : 'earth');
    for (const place of ['harbour', 'bridge end', 'castle yard']) assert.equal(ground({ region, place }), 'stone');
    assert.equal(ground({ region, place: 'harbour', wet: true }), 'planks');
  }
  assert.throws(() => ground({ place: 'market' }));
});

const STATS = ['trust', 'welcome', 'defense', 'training', 'fame', 'obeys', 'hope'];
const landIn = (food, town) => food.lands.find(({ name }) => name === town);
// The state of some towns before and after years with this news.
const after = (news, towns, { years = 1, change = () => {} } = {}) => {
  const food = firstFood();
  change(food);
  const before = structuredClone(food);
  for (let i = 0; i < years; i++) stateYear({ ...food, news });
  return towns.map((town) => Object.fromEntries(STATS.map((stat) => [stat, +(landIn(food, town)[stat] - landIn(before, town)[stat]).toFixed(3)])));
};

test('towns 5: each town has seven stats from 1 to 10, and 5 is normal', () => {
  assert.deepEqual(STATS.map((stat) => firstState('Coflens')[stat]), [2, 5, 5, 8, 5, 4, 4]);
  for (const land of firstFood().lands) if (land.ruler) for (const stat of STATS) assert.ok(land[stat] >= 1 && land[stat] <= 10, `${land.name}: ${stat}`);
});

test('towns 6: a war moves the stats of both towns, and the people build higher walls after it', () => {
  const news = [{ what: 'attack', who: 'Lirost', land: 'Graddon', won: true, town: true, villages: 0 }];
  const [lirost, graddon] = after(news, ['Lirost', 'Graddon']);
  assert.ok(lirost.fame > 0 && lirost.hope > 0 && lirost.training > 0);
  assert.ok(graddon.fame < 0 && graddon.hope < 0 && graddon.training > 0 && graddon.defense < 0 && graddon.trust < 0);
  const food = firstFood();
  stateYear({ ...food, news });
  for (let i = 0; i < 20; i++) stateYear({ ...food, news: [] });
  assert.ok(landIn(food, 'Graddon').defense > firstState('Graddon').defense);
});

test('towns 6: help, hunger, bandits and a broken promise move the stats', () => {
  const [gives, gets] = after([{ what: 'shares', land: 'Coflens', to: 'Narmay' }], ['Coflens', 'Narmay']);
  assert.ok(gives.trust > 0 && gets.trust > gives.trust);
  assert.ok(after([{ what: 'keeps', land: 'Coflens', to: 'Narmay' }], ['Narmay'])[0].trust < 0);
  const [hungry, near] = after([{ what: 'hunger', land: 'Coflens', region: 'Tranelle', miss: 0.3, to: 'Narmay', leave: 9000 }], ['Coflens', 'Narmay']);
  assert.ok(hungry.hope < 0 && near.welcome < 0);
  assert.ok(after([{ what: 'raid', land: 'Valmor' }], ['Valmor'])[0].welcome < 0);
  assert.ok(after([{ what: 'attack', who: 'Lirost', land: 'Graddon', won: false, villages: 0, broke: 'Lirost' }], ['Lirost'])[0].fame < -1);
});

test('towns 7: quiet years bring the people back, but nobody repairs a wall in a hunger', () => {
  const change = (food) => Object.assign(landIn(food, 'Valmor'), { trust: 2, fame: 9, hope: 2, training: 8, welcome: 4, defense: 2 });
  const [quiet] = after([], ['Valmor'], { years: 10, change });
  assert.ok(quiet.trust > 0 && quiet.fame < 0 && quiet.hope > quiet.trust && quiet.training < 0 && quiet.welcome > 0 && quiet.defense > 0);
  const [hungry] = after([], ['Valmor'], { years: 5, change: (food) => { change(food); landIn(food, 'Valmor').hungry = 3; } });
  assert.ok(hungry.defense < 0 && hungry.hope === 0);
  // The welcome comes from the roads, so it goes back to where it was.
  assert.equal(+(4 + after([], ['Valmor'], { years: 100, change })[0].welcome).toFixed(3), firstState('Valmor').welcome);
});

test('towns 8: the stats change battles, help, the way of the hungry and who is attacked', () => {
  const food = firstFood();
  Object.assign(landIn(food, 'Lirost'), { training: 9, hope: 2, obeys: 7, defense: 8 });
  const { training, hope, loyalty, walls } = army('Lirost', 0, today(food));
  assert.deepEqual([training, hope, loyalty, walls], [9, 2, 7, 8]);
  assert.equal(army('Lirost', 0).training, 6);
  const lord = { wars: 1, years: 0, km: 500, hate: 3 };
  assert.ok(will({ ...lord, trust: 8 }) > will(lord) && will(lord) > will({ ...lord, trust: 2 }));
  assert.ok(letsIn({ welcome: 1.5 }) < 0.05 && letsIn({ welcome: 3 }) < letsIn({ welcome: 8 }) && letsIn({}) > 0.99);
  assert.ok(despair({ hope: 2 }) > 1 && despair({ hope: 5 }) === 1);
  assert.ok(dares({ fame: 8 }) < 1 && bows({ fame: 8 }) > 1);
});

const RULER = { id: '', name: '', ambition: 5, courage: 5, loyalty: 5, cleverness: 5, strength: 5 };
const court = (town, change = {}) => {
  const food = firstFood();
  return [food, Object.assign(landIn(food, town), { ruler: { ...RULER } }, change)];
};
const share = (list, end) => list[end] / Object.values(list).reduce((sum, n) => sum + n, 0);
const ends = (town, about, change) => chances(...court(town, change), { crime: 'killed a neighbor', rich: false, ...about });

test('towns 9: the judge starts from what people often do there, and need and money change it', () => {
  assert.equal(ends('Solvano').sold, 0);
  assert.equal(ends('Lumera').hangs, 0);
  assert.ok(ends('Lumera').leaves > 0 && ends('Coflens').sold > 0);
  assert.ok(share(ends('Coflens', { rich: true }), 'goes free') > 5 * share(ends('Coflens'), 'goes free'));
  const { atFirst } = court('Coflens')[1];
  assert.ok(share(ends('Coflens', {}, { people: 0.8 * atFirst }), 'works') > share(ends('Coflens'), 'works'));
  assert.ok(ends('Coflens', {}, { hungry: 3 }).sold > ends('Coflens').sold);
});

const judged = (town, sure, change, count = 300) => Array.from({ length: count }, (_, i) => {
  const [food, land] = court(town, change), events = [];
  const { obeys } = land;
  judge(food, land, chance(i + 1), (event) => events.push(event), { crime: 'killed a neighbor', ...sure });
  return { food, land, events, moved: +(land.obeys - obeys).toFixed(3) };
});

test('towns 10: loyalty falls when a rich person goes free or a poor one hangs, and rises when a rich one is punished', () => {
  const moved = (rich, how) => judged('Solvano', { rich, how }, { obeys: 7 }, 1)[0].moved;
  assert.ok(moved(true, 'goes free') < 0 && moved(false, 'hangs') < 0 && moved(true, 'works') > 0);
  assert.equal(moved(false, 'works'), 0);
});

test('towns 11: a death in public makes people afraid, or it starts the next revolt', () => {
  const revolts = once((obeys) => judged('Solvano', { rich: false, how: 'hangs' }, { obeys }).filter(({ events, land, food }) => {
    const rises = events.some(({ what, hanged }) => what === 'rising' && hanged);
    assert.equal(rises, !(land.afraid > food.year));
    return rises;
  }).length);
  assert.ok(revolts(2) > 60 && revolts(2) > 10 * revolts(8), `${revolts(2)} and ${revolts(8)}`);
});

test('towns 12: who escapes or must leave starts again somewhere, and an outlaw can lead brigands', () => {
  const left = judged('Lumera', { rich: false, how: 'leaves' });
  const lives = Object.groupBy(left, ({ events }) => events[0].later);
  assert.deepEqual(Object.keys(lives).sort(), ['a hired fighter', 'a new life', 'outlaw']);
  for (const { food, events } of left) assert.equal(food.folk.all[events[0].who]?.is, events[0].later === 'outlaw' ? 'outlaw' : undefined);
  const worked = judged('Solvano', { rich: false, how: 'works' }).map(({ events }) => events[0]);
  assert.ok(worked.some(({ escapes, later }) => escapes && !later) && worked.some(({ escapes, later }) => escapes && later) && worked.some(({ escapes }) => !escapes));
  const { food, events: [{ who }] } = judged('Valmor', { rich: false, how: 'leaves' }).find(({ events }) => events[0].later === 'outlaw');
  assert.equal(newChief(food, chance(1), 'Nocant'), who);
  // The next chief is a new person.
  assert.notEqual(newChief(food, chance(1), 'Nocant'), who);
});
