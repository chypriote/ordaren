// Decides who moves for a better life: to a town with work, cheap bread or a loved ruler, and what the old lord does. Young people with much
// ambition train in a city, and then walk to an order of knights.
import { quarrel, feel } from '../food/hunger.mjs';
import { startOf } from '../orders/splits.mjs';
import { change, newPerson } from '../people/people.mjs';
import { FOOT, way } from '../shared/roads.mjs';
import { less, more } from '../shared/scales.mjs';
import { letsIn } from '../towns/state.mjs';
import { carry, coinsOf } from '../trade/chest.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
// Nobody looks farther than this for a better town.
const HORIZON = 1500, NEAR = 400;
const between = (low, high, n) => Math.min(high, Math.max(low, n));

// How good life is in a town. A normal town of the first day is near 1.
export function appeal(food, land) {
  const empty = between(0.5, 2, land.atFirst / land.people), wealth = between(0.25, 4, coinsOf(land) / land.people / food.market.rich);
  const bandits = (food.bandits[land.region] ?? 0) / (food.firstBandits[land.region] || 1);
  return empty * Math.sqrt(Math.sqrt(wealth)) / Math.sqrt(Math.max(0.5, land.price)) * ((5 + land.obeys) / 10)
    * (land.hungry ? 0.6 : 1) * (food.wars.includes(land.name) ? 0.7 : 1) * (1 - 0.3 * more(bandits, 2, 2));
}

// A town whose fields are all worked has little room for more. A rich one has work also then.
const room = (food, land) => less(land.people / land.atFirst, 1.08 * Math.sqrt(Math.sqrt(between(0.5, 2, coinsOf(land) / land.people / food.market.rich))), 16);

const moving = (from, to, people) => {
  carry(from, to, people);
  from.people -= people;
  to.people += people;
};

const LEAVE_A_YEAR = 0.005, MUCH_BETTER = 0.4, AMBITIOUS = 0.0005, A_FEW = 1;
// A smaller loss in a year is not news.
const NEWS_OF = 20;

// Rules: moves 1, moves 2.
function townsMove(food, luck, tell) {
  const towns = food.lands.filter(({ ruler, region }) => ruler && region !== 'the crevices');
  // Nocant stands under the walls of the knights. Its people count with the crevices.
  const knights = food.lands.find(({ name }) => name === 'the crevices');
  const targets = [...towns.map((land) => ({ land, at: land.name, appeal: appeal(food, land), open: Math.min(1, letsIn(land)) * room(food, land) })), { land: knights, at: 'Nocant', appeal: 1, open: 1 }];
  const lost = new Map();
  for (const land of towns) {
    const own = luck.at('leave', land.name), here = appeal(food, land);
    const near = targets.filter((one) => one.land !== land && km(land.name, one.at) < HORIZON);
    if (!near.length) continue;
    const go = (share, wish) => {
      const weighed = near.map((one) => ({ ...one, wish: wish(one) * one.open * less(km(land.name, one.at), NEAR, 2) }));
      if (!weighed.some(({ wish }) => wish > 0)) return;
      const to = own.pick(weighed, ({ wish }) => wish);
      const people = land.people * share(to) * to.open * less(km(land.name, to.at), 2 * NEAR, 2);
      if (people < A_FEW) return;
      moving(land, to.land, people);
      const all = lost.get(land) ?? lost.set(land, { people: 0, to: new Map() }).get(land);
      all.people += people;
      all.to.set(to.at, (all.to.get(to.at) ?? 0) + people);
    };
    go((to) => LEAVE_A_YEAR * more(to.appeal / here - 1, MUCH_BETTER, 2), (one) => Math.max(0, one.appeal / here - 1) ** 2);
    go(() => AMBITIOUS, (one) => (one.land.people > land.people && one.land.city ? one.land.people : 0));
  }
  for (const land of towns) {
    const gone = lost.get(land);
    land.lost = (land.lost ?? 0) * 0.5 + (gone ? gone.people / land.people : 0);
    if (land.cares > 0) land.cares--;
    if (!gone) continue;
    const [to] = [...gone.to].sort((one, two) => two[1] - one[1])[0];
    if (gone.people >= NEWS_OF) tell({ what: 'people move', land: land.name, region: land.region, other: to, people: Math.round(gone.people) });
    answers(food, land, to, luck.at('answer', land.name), tell);
  }
}

// So large a loss in about two years makes the lord act one time in two.
const LOSS = 0.012, ACTS = 0.4, BUYS_FOR = 5, GUARDS = 0.03, QUARREL = 0.6;
// Rule: moves 3.
export function answers(food, land, to, luck, tell) {
  const { ruler } = land;
  if (!ruler.id || !luck.happens(ACTS * more(land.lost, LOSS))) return;
  const how = luck.pick(['improves', 'quarrels'], (one) => (one === 'improves' ? ruler.loyalty + ruler.cleverness : ruler.ambition + ruler.courage) ** 4);
  if (how === 'improves') {
    land.cares = BUYS_FOR;
    land.obeys = Math.min(10, land.obeys + 0.5);
    food.bandits[land.region] *= 1 - GUARDS * land.people / food.lands.reduce((all, one) => all + (one.region === land.region ? one.people : 0), 0);
  } else {
    // Nocant belongs to Severast, and no lord starts a war with an order for some farmers.
    if (to === 'Nocant') return;
    feel(food, land.name, to, QUARREL);
  }
  tell({ what: 'a lord keeps the people', land: land.name, region: land.region, other: to, who: ruler.id, how });
}

const CLAN_LEAVES = 0.002, LEAN = 0.5, CLAN_FAR = 700;
// Rule: moves 4.
function clansMove(food, luck) {
  const { clans } = food.clans.medrenne;
  for (const clan of clans) {
    const own = luck.at('clan', clan.name);
    const cities = food.lands.filter(({ city, ruler }) => city && ruler);
    const open = [
      ...cities.map((land) => ({ land, to: land, wish: appeal(food, land) * Math.min(1, letsIn(land)) * less(km(clan.name, land.name), CLAN_FAR, 2) })),
      ...clans.filter((one) => one !== clan && one.people > clan.people && one.lean < clan.lean).map((one) => ({ to: one, wish: less(quarrel(food, clan.name, one.name), 2) * less(km(clan.name, one.name), CLAN_FAR, 2) })),
    ].filter(({ wish }) => wish > 0);
    if (!open.length) continue;
    const { to, land } = own.pick(open, ({ wish }) => wish);
    const people = clan.people * CLAN_LEAVES * (1 + 4 * more(clan.lean, LEAN, 2));
    clan.people -= people;
    to.people += people;
    if (!land) { to.atFirst += people; to.wood += people * to.wood / to.people; }
  }
}

export function movesYear(food, luck, tell) {
  townsMove(food, luck, tell);
  clansMove(food, luck);
}

// A half year of training adds this to the skill of a normal person, and a long half year has about this many days.
const PRACTICE = 5, HALF_DAYS = 200, ENOUGH = 40, TAKES = 30, PLACES_A_DARK_NOON = 2;

// A young person who wants to be a knight. "lands" are the towns that have a ruler.
function young(food, luck, tell) {
  const towns = food.lands.filter(({ ruler, region }) => ruler && region !== 'the crevices');
  if (!towns.length) return;
  const home = luck.pick(towns, ({ people }) => people);
  const one = newPerson(food.folk, luck, { home: home.name, group: home.name, family: '', years: Math.round(luck.near(15, 19)), is: 'seeker', ambition: Math.round(luck.near(6, 10)), courage: Math.round(luck.near(4, 10)) });
  // Rule: moves 6.
  const straight = more(one.ambition - one.cleverness, 3);
  const seeker = { id: one.id, from: home.name, skill: 0 };
  food.seekers.push(seeker);
  if (luck.happens(straight / 2)) return leavesFor(food, seeker, one, luck, tell);
  const strongholds = Object.values(food.orders.all).map(({ name }) => startOf(food, name, home.name)).filter(Boolean);
  const atStronghold = (city) => Math.min(...strongholds.map((place) => km(city, place)));
  const cities = towns.filter(({ city }) => city);
  const city = luck.pick(cities, ({ name, fame }) => less(km(home.name, name), NEAR * (1 + one.ambition / 10), 4)
    * (fame / 5) ** (one.cleverness / 3) * (luck.at('close', name).happens(straight) ? less(atStronghold(name), NEAR, 4) : 1));
  if (!city) return leavesFor(food, seeker, one, luck, tell);
  one.home = seeker.city = city.name;
  tell({ what: 'leaves to train', land: home.name, region: home.region, other: city.name, who: one.id });
}

// Rule: moves 7.
function leavesFor(food, seeker, one, luck, tell) {
  const orders = Object.values(food.orders.all).map((order) => ({ order, place: startOf(food, order.name, one.home) })).filter(({ place }) => place && Number.isFinite(km(one.home, place)));
  if (!orders.length) return;
  const { order, place } = luck.pick(orders, ({ order, place }) => (order.fame / 5) ** (one.courage / 2) * less(km(one.home, place), 2 * NEAR, 2));
  const days = Math.ceil(km(one.home, place) / FOOT);
  Object.assign(seeker, { order: order.name, place, waits: 1 + Math.floor(days / HALF_DAYS) });
  tell({ what: 'sets out for an order', land: one.home, other: place, order: order.name, days, who: one.id });
}

// Half a year of each young person who wants to be a knight. It ends at a dark noon.
export function seekersHalf(food, luck, tell) {
  const places = {};
  for (const seeker of [...food.seekers]) {
    const one = food.folk.all[seeker.id], own = luck.at('seeker', seeker.id);
    const ends = () => food.seekers.splice(food.seekers.indexOf(seeker), 1);
    if (!one || one.dead || one.fled) { ends(); continue; }
    if (!seeker.order) {
      seeker.skill += PRACTICE * (0.75 + 0.05 * one.cleverness) * (1 - seeker.skill / 100);
      // Courage and ambition say when the training seems enough.
      if (own.happens(more(seeker.skill, ENOUGH - 2 * (one.courage + one.ambition - 12), 8))) leavesFor(food, seeker, one, own, tell);
      continue;
    }
    if (--seeker.waits > 0) continue;
    one.home = seeker.place;
    const order = food.orders.all[seeker.order];
    places[seeker.order] ??= PLACES_A_DARK_NOON;
    const taken = order && places[seeker.order] > 0 && own.happens(more(seeker.skill + one.courage, TAKES, 2));
    if (taken) {
      places[seeker.order]--;
      // The order counts this person among the young knights of the year.
      one.order = one.group = seeker.order;
      one.is = 'knight';
      change(food.folk, one, 'loyalty', 1, 'Became a knight');
    } else {
      one.home = seeker.city ?? seeker.from;
      one.is = '';
      change(food.folk, one, 'ambition', -1, 'No order took this person');
    }
    ends();
    tell({ what: taken ? 'joins an order' : 'an order says no', land: one.home, order: seeker.order, who: one.id });
  }
  young(food, luck.at('young'), tell);
}
