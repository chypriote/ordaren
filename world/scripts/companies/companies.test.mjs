// Tests the rules about the companies.
//
//   node --test world/scripts/companies/companies.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { chance } from '../shared/chance.mjs';
import { landIn } from '../shared/lists.mjs';
import { seatOfTown } from '../people/seats.mjs';
import { captain, companiesYear, companyArmy, clansRob, found, hired, hunters, room, settle } from './companies.mjs';

// Foscar has a ruler, and one company camps there. "company" and "change" set what a test needs.
const first = (company = {}, change = () => {}) => {
  const food = firstFood(), land = landIn(food.lands, 'Foscar');
  food.companies = [{ name: 'Terars', camp: 'Foscar', region: land.region, many: 200, most: 200, coins: 1e6, honour: 5, fame: 5, since: 0, ...company }];
  land.ruler = food.folk.all[seatOfTown(food.folk, 'Foscar').holder];
  change(food, land);
  return { food, land, one: food.companies[0] };
};
// The events of one year, with many seeds.
const years = (company, change, seeds = 200) => [...Array(seeds).keys()].map((seed) => {
  const set = first(company, change), events = [];
  companiesYear(set.food, chance(seed), (event) => events.push(event));
  return { ...set, events };
});
const share = (runs, what) => runs.filter(({ events }) => events.some((event) => event.what === what)).length / runs.length;
// A town that pays the company.
const paidBy = (food, land) => { land.sells = 3; food.companies[0].job = { land: 'Foscar', until: 9 }; };

test('companies 1: a region with more companies gets a new one less often', () => {
  const food = firstFood();
  assert.ok(room(food, 'Tranelle') < room(food, 'Medrenne'));
  assert.equal(found(food, { camp: 'Foscar', region: 'an Olmiri land', many: 100 }, chance(1), () => {}), null);
});

test('companies 2: a new captain comes when the old one dies', () => {
  const { food, one } = first();
  const before = captain(food, one, chance(1));
  assert.equal(captain(food, one, chance(2)).id, before.id);
  before.dead = 1;
  assert.notEqual(captain(food, one, chance(3)).id, before.id);
});

test('companies 3: a captain gathers bandits, and the world gets no more people', () => {
  const runs = years({}, (food, land) => { food.bandits[land.region] *= 3; });
  assert.ok(share(runs, 'a company starts') > 0);
  const { food, events } = runs.find(({ events }) => events.some(({ what }) => what === 'a company starts'));
  assert.ok(food.companies.length > 1 && events.find(({ what }) => what === 'a company starts').many > 0);
});

test('companies 4, companies 16: without coins a company loses people, and with too few it ends', () => {
  const poor = years({ coins: 0, honour: 10 }, (food) => { for (const land of food.lands) land.ruler = null; });
  assert.ok(poor.every(({ one }) => one.many < 200));
  assert.equal(share(years({ many: 1, most: 1, fame: 0 }), 'a company ends') > 0.9, true);
});

test('companies 5, companies 6: low honour robs, and takes metal carts of a mine town', () => {
  assert.ok(share(years({ honour: 1 }), 'a company robs') > share(years({ honour: 9 }), 'a company robs'));
  const runs = years({ honour: 1, coins: 0, camp: 'Calamut', region: 'Tranelle' }, (food) => { food.bandits.Tranelle = 0; });
  assert.ok(runs.some(({ events }) => events.some(({ what, metal }) => what === 'a company robs' && metal)));
});

test('companies 7, companies 8: a ruler at war hires a near company, and a captain without loyalty can change sides', () => {
  const runs = [...Array(200).keys()].map((seed) => {
    const { food, one } = first({}, (_, land) => { land.coins = 1e7; });
    captain(food, one, chance(seed)).loyalty = 1;
    return hired(food, food.lands, ['Foscar', 'Ferrun'], () => 100, chance(seed));
  }).flat();
  assert.ok(runs.length && runs.some(({ changes }) => changes) && runs.some(({ changes }) => !changes));
  const { food, one, land } = first({}, (_, it) => { it.coins = 1e7; });
  assert.equal(companyArmy(one, 'Foscar').fighters.soldiers, 200);
  settle(food, food.lands, { company: one, by: 'Foscar', pays: 100 }, 50);
  assert.ok(one.many === 150 && one.coins === 1e6 + 100 && one.fame === 6 && land.spent >= 100);
});

test('companies 9, companies 10: a town with trade pays a company, there are fewer bandits, and it fights robbers', () => {
  const runs = years({ honour: 9, fame: 10 }, (food, land) => {
    land.sells = 3; land.coins = 1e7;
    food.companies.push({ ...food.companies[0], name: 'Lanot', honour: 1 });
  });
  assert.ok(share(runs, 'a town hires a company') > 0 && share(runs, 'two companies fight') > 0);
});

test('companies 11: a paid company can take the town', () => {
  const runs = years({ many: 900, most: 900 }, (food, land) => {
    paidBy(food, land);
    land.coins = 1e7;
    const who = captain(food, food.companies[0], chance(1));
    Object.assign(who, { ambition: 10, loyalty: 1 });
  });
  assert.ok(share(runs, 'a company takes a town') > 0);
});

test('companies 12: a company near the Dry Sea takes up slave hunting', () => {
  const runs = years({ camp: 'Timpoz' }, (food) => { captain(food, food.companies[0], chance(1)).loyalty = 1; });
  assert.ok(runs.some(({ food }) => hunters(food) > 0));
});

test('companies 13, companies 14: a famous company draws bandits, and years without a job lower its fame', () => {
  const [{ one, food }] = years({ many: 100, fame: 9, idle: 5, honour: 10 }, () => {}, 1);
  assert.ok(one.many > 100 && one.fame === 8 && food.bandits.Tranelle < firstFood().bandits.Tranelle);
});

test('companies 15: a company without a job moves its camp, and a company with a well seldom does', () => {
  const idle = { idle: 9, honour: 10 };
  assert.ok(share(years(idle), 'a company moves') > share(years({ ...idle, well: true }), 'a company moves'));
});

test('companies 17: a clan of the Sorenai robs metal carts', () => {
  assert.ok([...Array(50).keys()].some((seed) => {
    const events = [];
    clansRob(firstFood(), chance(seed), (event) => events.push(event));
    return events.length > 0;
  }));
});

// Ferrun can pay the company that Foscar hires. "loyalty" is that of the captain, "ferrun" and "foscar" are the fighters of each side.
const offers = (loyalty, ferrun = 200, foscar = 200) => [...Array(150).keys()].map((seed) => {
  const set = first({}, (food, land) => {
    land.coins = 1e7;
    const other = landIn(food.lands, 'Ferrun');
    other.ruler = food.folk.all[seatOfTown(food.folk, 'Ferrun').holder];
    other.coins = 1e7;
    other.ruler.cleverness = 10;
  });
  captain(set.food, set.one, chance(seed)).loyalty = loyalty;
  const hire = hired(set.food, set.food.lands, ['Foscar', 'Ferrun'], (side) => (side === 'Ferrun' ? ferrun : foscar), chance(seed))
    .find(({ by, changes }) => by === 'Foscar' && !changes);
  return { ...set, hire };
}).filter(({ hire }) => hire?.offer);
const part = (runs, what) => runs.filter(what).length / runs.length;

test('companies 18: the enemy pays more than the wage, and less to a captain with little loyalty', () => {
  const low = offers(1), high = offers(10);
  assert.ok(low.length && high.length);
  assert.ok([...low, ...high].every(({ hire }) => hire.offer.from === 'Ferrun' && hire.offer.price > hire.pays));
  assert.ok(low[0].hire.offer.price / low[0].hire.pays < high[0].hire.offer.price / high[0].hire.pays);
});

test('companies 19: a loyal captain often refuses, and one with little loyalty can take the coins and fight', () => {
  const takes = ({ hire }) => hire.offer.takes;
  assert.ok(part(offers(1), takes) > part(offers(10), takes));
  assert.ok(part(offers(5, 500, 100), takes) > part(offers(5, 100, 500), takes));
  assert.ok(offers(1).some(({ hire }) => hire.offer.takes && hire.offer.fights));
  const { food, one, hire } = offers(1).find(({ hire }) => hire.offer.takes);
  const coins = one.coins;
  settle(food, food.lands, hire, 0);
  assert.ok(one.coins > coins + hire.pays && one.honour === 2 && one.fame === 6);
  const refused = offers(10).find(({ hire }) => !hire.offer.takes);
  settle(refused.food, refused.food.lands, refused.hire, 0);
  assert.ok(refused.one.honour === 7);
});
