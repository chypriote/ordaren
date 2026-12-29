// node --test world/scripts/people/deeds.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quarrel } from '../food/hunger.mjs';
import { many, yearWith } from '../shared/runs.mjs';
import { judge } from '../towns/judge.mjs';
import { chance } from '../shared/chance.mjs';
import { court } from './court.mjs';
import { builders, companies, escapes, givers, hides, killers, peaces, priests, reach, statues, threats, whiteStones } from './deeds.mjs';
import { heirs, seatOfTown } from './seats.mjs';

const landOf = (food, town) => food.lands.find(({ name }) => name === town);
const ruler = (food, town) => food.folk.all[seatOfTown(food.folk, town).holder];
const set = (food, town, stats) => Object.assign(ruler(food, town), stats);
// One year of one act, for many seeds.
const told = (step, what, change, news = [], count = 600) => many.slice(0, count).flatMap((seed) => {
  const { food, events } = yearWith(seed, news, step, change);
  return events.filter((event) => event.what === what).map((event) => ({ ...event, food }));
});

const war = (town, stats) => (food) => {
  food.fought['Coflens and Narmay'] = { since: 15, last: 20 };
  for (const one of ['Coflens', 'Narmay']) set(food, one, stats);
};

test('people 30: a ruler calls a peace at Selmarc, and a signed peace takes most of the quarrel away', () => {
  const loyal = told(peaces, 'a peace at Selmarc', war('Coflens', { loyalty: 9, cleverness: 9 }), [], 1000);
  const signed = loyal.find(({ signs }) => signs), failed = loyal.find(({ signs }) => !signs);
  const before = yearWith(1, [], () => {}).food;
  assert.ok(quarrel(signed.food, 'Coflens', 'Narmay') < quarrel(before, 'Coflens', 'Narmay') - 3);
  assert.ok(quarrel(failed.food, 'Coflens', 'Narmay') >= quarrel(before, 'Coflens', 'Narmay'));
  assert.ok(landOf(signed.food, 'Narmay').tired > 20);
  assert.ok(loyal.filter(({ signs }) => signs).length > loyal.length / 2);
  assert.ok(loyal.length > told(peaces, 'a peace at Selmarc', war('Coflens', { loyalty: 2, cleverness: 2 }), [], 1000).length);
  assert.equal(told(peaces, 'a peace at Selmarc', () => {}).length, 0);
});

test('people 31: fighters without pay leave with a captain, and the roads have more bandits', () => {
  const lost = [{ what: 'a ransom', land: 'Coflens', other: 'Narmay' }];
  const left = told(companies, 'a company leaves', (food) => set(food, 'Coflens', { loyalty: 2 }), lost);
  const [{ food, many: fighters, who }] = left;
  assert.ok(food.folk.all[who].is === 'captain' && fighters > 0);
  assert.equal(food.bandits.Tranelle, food.firstBandits.Tranelle + fighters);
  assert.ok(left.filter(({ fights }) => fights).length > left.length * 0.8);
  const store = (event) => landOf(event.food, 'Coflens').store;
  assert.ok(store(left.find(({ wins }) => wins)) < store(left.find(({ wins }) => !wins)));
  assert.ok(left.every(({ fights, dead }) => fights === dead > 0));
  assert.ok(left.length > told(companies, 'a company leaves', (one) => set(one, 'Coflens', { loyalty: 9 }), lost).length);
  assert.equal(told(companies, 'a company leaves', () => {}).length, 0);
});

test('people 41: with a great hate, the side with little loyalty lays a trap, and then rulers seldom meet', () => {
  const hate = (loyalty) => (food) => {
    war('Coflens', { loyalty: 9, cleverness: 9, ambition: 5 })(food);
    set(food, 'Narmay', { loyalty, cleverness: 5, ambition: 9 });
    food.feelings['Coflens and Narmay'] = 8;
  };
  const traps = told(peaces, 'a trap at the peace meeting', hate(1), [], 1000);
  assert.ok(traps.length > 0 && traps.some(({ drinks }) => drinks) && traps.some(({ drinks }) => !drinks));
  for (const { land, other, with: guest, drinks, food } of traps) {
    assert.deepEqual([land, other], ['Narmay', 'Coflens']);
    assert.equal(Boolean(food.folk.all[guest].dead), drinks);
    assert.equal(food.wary, food.year + 50);
  }
  assert.ok(traps.length > 3 * told(peaces, 'a trap at the peace meeting', hate(9), [], 1000).length);
  const meets = (wary) => told(peaces, 'a peace at Selmarc', (food) => { war('Coflens', { loyalty: 9, cleverness: 9 })(food); food.wary = wary; }, [], 1000).filter(({ comes }) => comes).length;
  assert.ok(meets(0) > 2 * meets(99));
});

test('people 42: a company that wins can take the seat or a bridge', () => {
  const lost = [{ what: 'a ransom', land: 'Coflens', other: 'Narmay' }];
  const left = told(companies, 'a company leaves', (food) => set(food, 'Coflens', { loyalty: 2 }), lost, 2000);
  const took = left.filter(({ end }) => end === 'the town'), bridge = left.filter(({ end }) => end === 'a bridge');
  assert.ok(took.length > 0 && bridge.length > 0 && left.every(({ wins, end }) => wins || !end));
  assert.ok(took.every(({ who, food }) => seatOfTown(food.folk, 'Coflens').holder === who));
  assert.ok(bridge.every(({ food }) => landOf(food, 'Coflens').toll === food.year + 5));
});

test('people 32: about 1 of 4 finders hides a white stone, and the knights execute half of them', () => {
  const total = (food, what) => Object.values(food.orders.all).reduce((sum, one) => sum + one[what], 0);
  const before = yearWith(1, [], () => {}).food;
  const gone = many.slice(0, 100).map((seed) => { const { food } = yearWith(seed, [], whiteStones); assert.equal(total(food, 'coins'), total(before, 'coins')); return total(before, 'white') - total(food, 'white'); });
  const share = gone.reduce((sum, one) => sum + one, 0) / gone.length / total(before, 'finds');
  assert.ok(share > 0.25 * 0.5 * 0.8 && share < 0.25 * 0.5 * 1.2, `${share}`);
  const named = told(whiteStones, 'a white stone is sold', () => {}, [], 3000);
  assert.ok(named.length && named.length < many.length / 20);
  assert.ok(named.every(({ food, who, caught }) => !!food.folk.all[who].dead === caught));
  assert.ok(hides(9, 2) > 0.35 && hides(2, 9) < 0.15);
  const free = structuredClone(before);
  for (const order of Object.values(free.orders.all)) order.posts = [];
  assert.ok(reach(free, 'Falsariva', 'Campouvre') > reach(free, 'Falsariva', 'Barlegne'));
  assert.ok(reach(free, 'Falsariva', 'Barlegne') > reach(before, 'Falsariva', 'Barlegne'));
  const to = (market) => named.filter((event) => event.market === market).length;
  assert.ok(to('Campouvre') > to('Barlegne'));
});

test('people 33: a threatened ruler pays, kills, or lets the secret come out', () => {
  const all = told(threats, 'a threat', (food) => { food.secrets = []; food.folk.secrets = [{ what: 'murder', who: ruler(food, 'Coflens').id, land: 'Coflens', since: 15, victim: 'Nobody', blamed: 'Narmay' }]; }, [], 1000);
  const of = (end) => all.find((event) => event.end === end);
  const before = yearWith(1, [], () => {}).food;
  assert.equal(of('pays').food.folk.secrets.length, 1);
  assert.equal(landOf(of('pays').food, 'Coflens').obeys, landOf(before, 'Coflens').obeys - 1);
  assert.ok(of('kills').food.folk.all[of('kills').who].dead && of('kills').food.folk.secrets.length === 1);
  assert.equal(of('refuses').food.folk.secrets.length, 0);
});

const hate = (food) => {
  food.feelings['Coflens and Narmay'] = 10;
  set(food, 'Coflens', { ambition: 10, loyalty: 1 });
};

test('people 34: a ruler with ambition and without loyalty pays for the murder of an enemy', () => {
  const all = told(killers, 'a paid murder', hate, [], 1000).filter(({ other }) => other === 'Coflens');
  const before = yearWith(1, [], () => {}, hate).food;
  const known = all.find((event) => event.known), hidden = all.find((event) => event.killed && !event.known);
  assert.ok(all.some(({ killed }) => !killed));
  assert.ok(all.every((event) => event.food.folk.all[event.with] && event.with !== event.who));
  assert.ok(quarrel(known.food, 'Coflens', known.land) >= quarrel(before, 'Coflens', known.land));
  assert.equal(hidden.food.folk.all[hidden.before].why, 'murder');
  const wronged = ({ food, before: dead }) => Object.values(food.folk.all).filter(({ grudges }) => grudges?.some(({ of }) => of === food.folk.all[dead].name)).length;
  assert.ok(all.some((event) => event.killed && event.known && wronged(event)));
  assert.equal(wronged(hidden), 0);
  assert.equal(hidden.food.folk.secrets.filter(({ what }) => what === 'paid').length, 1);
  assert.equal(told(killers, 'a paid murder', (food) => { hate(food); set(food, 'Coflens', { loyalty: 10 }); }).filter(({ other }) => other === 'Coflens').length, 0);
  const later = many.slice(0, 300).flatMap((seed) => { const events = []; court(structuredClone(hidden.food.folk), chance(seed), (event) => event && events.push(event), { mood: () => 5, quarrel: () => 0 }); return events; }).find(({ what }) => what === 'a paid murder comes out');
  assert.deepEqual(later.quarrel, [hidden.land, 'Coflens', 4]);
  assert.ok(later.years < 100);
});

test('people 34: in a family feud, who does not dare to go pays for the murder', () => {
  const feud = (courage) => (food) => {
    const one = ruler(food, 'Coflens');
    Object.assign(one, { courage, loyalty: 1, grudges: [{ who: ruler(food, 'Narmay').id, of: 'Somebody', since: 19, deaths: 1, house: true }] });
  };
  const paid = (courage) => told(killers, 'a paid murder', feud(courage), [], 1000).filter(({ of }) => of === 'Somebody');
  const coward = paid(2);
  assert.ok(coward.length > paid(10).length);
  assert.ok(coward.every(({ land, other }) => land === 'Narmay' && other === 'Coflens'));
  assert.equal(coward[0].food.folk.all[coward[0].who].grudges.length, 0);
});

test('towns 13: a burned mill takes grain from the town', () => {
  const store = (crime) => {
    const { food } = yearWith(1, [], () => {});
    const land = landOf(food, 'Solvano');
    const before = land.store;
    judge(food, land, chance(1), () => {}, { crime, rich: false, how: 'works' });
    return land.store / before;
  };
  assert.ok(Math.abs(store('burned a mill') - 0.9) < 0.001);
  assert.equal(store('killed a neighbor'), 1);
});

const hunger = [{ what: 'hunger', land: 'Solvano' }];
const before = () => yearWith(1, [], () => {}).food;

test('people 35: after a hunger, a ruler builds a mill, and the town works more fields', () => {
  const clever = told(builders, 'a new mill or ditch', (food) => set(food, 'Solvano', { cleverness: 10 }), hunger, 2000);
  assert.ok(clever[0].mill && landOf(clever[0].food, 'Solvano').fields > landOf(before(), 'Solvano').fields);
  assert.ok(clever.length > told(builders, 'a new mill or ditch', (food) => set(food, 'Solvano', { cleverness: 1 }), hunger, 2000).length);
  assert.equal(told(builders, 'a new mill or ditch', () => {}).length, 0);
});

test('people 36: after a won war, a ruler puts up a statue, and the town is more famous', () => {
  const won = [{ what: 'attack', land: 'Narmay', who: 'Coflens', won: true }];
  const [first] = told(statues, 'a statue', (food) => { set(food, 'Coflens', { ambition: 10 }); landOf(food, 'Coflens').hungry = 3; }, won, 1000);
  assert.equal(first.land, 'Coflens');
  assert.equal(landOf(first.food, 'Coflens').fame, Math.min(10, landOf(before(), 'Coflens').fame + 1));
  assert.equal(landOf(first.food, 'Coflens').obeys, landOf(before(), 'Coflens').obeys - 1);
});

test('people 37: in a hunger, somebody of Rommola gives everything to the town', () => {
  const believe = (food) => { food.faith.shares.Solvano.Rommola = 0.8; };
  const [first] = told(givers, 'somebody gives everything away', believe, hunger, 1000);
  assert.ok(landOf(first.food, 'Solvano').store > landOf(before(), 'Solvano').store && first.food.faith.shares.Solvano.Rommola > 0.8);
  assert.equal(first.food.folk.all[first.who].is, 'monk');
  assert.equal(told(givers, 'somebody gives everything away', (food) => { delete food.faith.shares.Solvano.Rommola; }, hunger).length, 0);
});

test('people 38: a child of a ruling family becomes a priest, and takes no seat', () => {
  const all = told(priests, 'a child becomes a priest', () => {}, [], 3000);
  assert.ok(all.length > 0);
  for (const { food, who, holds } of all) {
    const seat = food.folk.seats.find(({ holder }) => holder === holds);
    assert.ok(food.folk.all[who].is === 'priest' && !heirs(food.folk, seat).some(({ id }) => id === who));
  }
});

test('people 39: somebody sells a secret to an enemy, who says it aloud', () => {
  const secret = (food) => { food.folk.secrets = [{ what: 'murder', who: ruler(food, 'Coflens').id, land: 'Coflens', since: 15, victim: 'Nobody', blamed: null }]; food.feelings['Coflens and Narmay'] = 10; };
  const [first] = told(threats, 'a secret is sold', secret, [], 2000);
  const start = yearWith(1, [], () => {}, secret).food;
  assert.equal(first.other, 'Narmay');
  assert.equal(first.food.folk.secrets.length, 0);
  assert.ok(quarrel(first.food, 'Coflens', 'Narmay') >= quarrel(start, 'Coflens', 'Narmay'));
});

test('people 40: a farmer who was sold comes home, and the town hates the seller more', () => {
  const sale = [{ what: 'prisoners go to the mines', land: 'Coflens', other: 'Boccalt', sold: 100 }];
  const [first] = told(escapes, 'a farmer escapes the mines', () => {}, sale);
  assert.ok(quarrel(first.food, 'Boccalt', 'Coflens') > quarrel(before(), 'Boccalt', 'Coflens'));
  assert.equal(landOf(first.food, 'Boccalt').obeys, Math.max(1, landOf(before(), 'Boccalt').obeys - 0.5));
});
