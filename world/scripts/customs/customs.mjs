// Decides how customs, laws and weapons change. A new way begins where an event made the old one fail, and goes from town to town along
// the roads: rules.md . Only what stands in this list can change.
import { change, isAlive, newPerson } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';
import { seatOfTown } from '../people/seats.mjs';
import { leaderOf, seatOfOrder } from '../orders/splits.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const seats = ({ folk }, town) => folk.seats.filter(({ land, rules, office }) => land === town && (rules || office));
const obey = (land, by) => { land.obeys = Math.min(9, Math.max(1, land.obeys + by)); };
const holds = ({ lands }, town) => lands.filter(({ holder }) => holder === town).length;

// The part of the towns next to one with the new way that take it in a year.
// Rule: customs 3.
const SPEED = { law: 0.045, weapon: 0.028, custom: 0.013 };
// "starts" gives the towns where the old way failed since last year, and "takes" says who can copy it. "among" gives others than towns.
const failed = ({ news }, what, also = () => true) => news.filter((one) => one.what === what && also(one)).map(({ land }) => land);
// An order with coins for a year and more.
const isRich = (order) => Boolean(order) && !order.poor && order.coins > order.usual;
// Rules: customs 1, customs 4, customs 5.
export const CUSTOMS = {
  'the children divide the land': {
    kind: 'law', region: 'Tranelle', chance: 0.6,
    starts: (food) => failed(food, 'a realm breaks at a death'),
    // A lord with one town for three children has nothing to divide.
    takes(food, { name, ruler }) {
      const children = ruler.children.filter((id) => isAlive(food.folk.all[id])).length;
      return children > 1 && children <= holds(food, name) + 1;
    },
  },
  'the village chooses its leader': {
    kind: 'custom', region: 'Varagne', chance: 0.05,
    starts: (food, luck) => failed(food, 'hunger', ({ miss }) => luck.happens(more(miss, 0.15))),
    comes: (food, land) => obey(land, 1),
  },
  elections: {
    kind: 'law', region: 'Varagne', chance: 0.12,
    starts: (food) => failed(food, 'rising', ({ how }) => how === 'falls'),
    takes: (food, { name }) => !food.kings[name]?.crown && seats(food, name).some(({ how }) => how === 'first child'),
    comes(food, land) { for (const seat of seats(food, land.name)) if (seat.how === 'first child') Object.assign(seat, { how: 'election', votes: food.year % 5 }); },
    goes(food, land) { for (const seat of seats(food, land.name)) if (seat.how === 'election') seat.how = 'first child'; },
  },
  'one family keeps the seat': {
    kind: 'law', region: 'Neresol', chance: 0.006,
    starts: ({ lands }, luck) => lands.filter(({ region, obeys }) => region === 'Neresol' && luck.happens(less(obeys, 6, 8))).map(({ name }) => name),
    takes: (food, { name, ruler }, luck) => luck.happens(more(ruler.ambition, 7.5, 12)) && !food.kings[name]?.crown && seatOfTown(food.folk, name)?.how === 'election',
    comes(food, land) { seatOfTown(food.folk, land.name).how = 'first child'; obey(land, -1.5); },
    goes(food, land) { if (!food.kings[land.name]?.crown) seatOfTown(food.folk, land.name).how = 'election'; obey(land, 1); },
  },
  'the nobles own the fields': {
    kind: 'custom', region: 'Neresol', chance: 0.001,
    starts: ({ lands }) => lands.filter(({ region, hungry }) => region === 'Neresol' && !hungry).map(({ name }) => name),
    comes: (food, land) => obey(land, -1),
  },
  'armies that fight all year': {
    kind: 'weapon', chance: 0.04,
    starts: (food, luck) => Object.values(food.kings).filter(({ crown, lord }) => crown || luck.happens(more(holds(food, lord), 3.5, 8))).map(({ lord }) => lord),
    takes: (food, { ruler }, luck) => luck.happens(more(ruler.ambition, 5.5, 8)),
  },
  'long spears in close rows': {
    kind: 'weapon', chance: 0.05,
    starts: (food) => [...failed(food, 'rising', ({ how }) => how === 'beats them'), ...failed(food, 'an order takes a town'), ...failed(food, 'a realm grows', ({ won }) => !won)],
  },
  'siege towers': {
    kind: 'weapon', chance: 0.1,
    starts: (food) => failed(food, 'a realm grows', ({ won, how, land }) => !won && how === 'storm' && has(food, 'armies that fight all year', land)),
    takes: (food, { name }) => has(food, 'armies that fight all year', name),
  },
  'people learn to read': {
    kind: 'custom', chance: 0.0004,
    starts: ({ lands }) => lands.map(({ name }) => name),
  },
  'rich traders have a family name': {
    kind: 'custom', region: 'Tranelle', chance: 0.0008,
    starts: ({ lands }) => lands.filter(({ region, hungry }) => region === 'Tranelle' && !hungry).map(({ name }) => name),
  },
  // The orders copy it from each other. A leader who holds to the tradition does not.
  // Rule: customs 18.
  'knights without affinity': {
    kind: 'law', chance: 1,
    among: (food) => Object.keys(food.orders.all).map((name) => ({ name, ruler: leaderOf(food, name), place: seatOfOrder(food, name), region: 'the orders' })),
    starts: (food) => Object.values(food.orders.all).filter(({ towns }) => towns.length).map(({ name }) => name),
    takes: (food, { name, ruler }, luck) => food.orders.all[name].foot > 0 && isRich(food.orders.all[name]) && luck.happens(less(ruler.loyalty, 5.5, 8)),
  },
};

export const firstCustoms = () => ({ has: {}, most: {}, hunts: { end: null, rest: 0 }, made: 0 });
export const has = ({ customs }, what, town) => Boolean(customs.has[what]?.[town]);

const NOT_BEFORE = 5, READS = 1.5, BUSY = 0.4, GOES_BACK = 0.004, MOST = 0.5;
// Rule: customs 2.
function spreads(food, luck, tell) {
  const { customs, lands, wars, year } = food;
  for (const [what, custom] of Object.entries(CUSTOMS)) {
    const own = (custom.among?.(food) ?? lands).filter(({ region, ruler }) => ruler?.id && (!custom.region || region === custom.region));
    const towns = customs.has[what] ?? {};
    const places = new Map(own.map(({ name, place }) => [name, place])), at = (town) => places.get(town) ?? town;
    const ownNames = new Set(places.keys());
    // An order can end and a town can be destroyed, and then nobody copies it anymore.
    for (const name of Object.keys(towns)) if (custom.among ? !ownNames.has(name) : !lands.some((land) => land.name === name)) delete towns[name];
    const can = (land) => !towns[land.name] && (custom.takes?.(food, land, luck) ?? true);
    const old = Object.keys(towns);
    const comes = (land) => { towns[land.name] = year; customs.has[what] = towns; custom.comes?.(food, land); };
    if (!old.length) {
      const names = custom.starts(food, luck);
      const first = own.find((land) => names.includes(land.name) && can(land) && luck.happens(custom.chance));
      if (!first) continue;
      comes(first);
      // The cabal wants to be the only group that can read the old books.
      const cabal = what === 'people learn to read' && Object.values(food.folk.all).find((one) => isAlive(one) && one.is === 'cabal');
      if (cabal && luck.happens(0.5)) { delete customs.has[what]; tell({ what: 'a school of letters burns', land: first.name, holds: cabal.id }); continue; }
      tell({ what: 'a new custom', custom: what, land: first.name, who: first.ruler.id });
      continue;
    }
    for (const land of own) {
      if (!can(land)) continue;
      let near, far = Infinity;
      for (const town of old) { const now = km(at(town), at(land.name)); if (near === undefined || now < far) [near, far] = [town, now]; }
      const speed = SPEED[custom.kind] / (1 + far / 1500) * (has(food, 'people learn to read', near) && has(food, 'people learn to read', land.name) ? READS : 1) * (land.hungry || wars.includes(land.name) ? BUSY : 1);
      if (luck.happens(speed)) comes(land);
    }
    for (const town of old) {
      const land = lands.find(({ name }) => name === town);
      if (!luck.happens(GOES_BACK)) continue;
      delete towns[town];
      custom.goes?.(food, land);
      if (!Object.keys(towns).length) { delete customs.has[what]; delete customs.most[what]; tell({ what: 'the old custom comes back', custom: what, land: town, years: year - Math.min(...old.map((one) => towns[one] ?? year)) }); }
    }
    const region = custom.region ?? own.find(({ name }) => name === old[0])?.region;
    const there = own.filter((land) => land.region === region);
    if (!customs.most[what] && there.filter(({ name }) => towns[name]).length > MOST * there.length) {
      customs.most[what] = year;
      tell({ what: 'most towns have the new custom', custom: what, land: old[0], region });
    }
  }
}

// Of the soldiers of an order with this custom, so many become knights in a rich year: twice as many as the tradition takes with affinity.
const KNIGHTED = 0.05;
// Rule: customs 18.
function knighting({ customs, orders }) {
  for (const name of Object.keys(customs.has['knights without affinity'] ?? {})) {
    const order = orders.all[name];
    if (!isRich(order)) continue;
    const many = Math.round(order.foot * KNIGHTED);
    order.foot -= many;
    order.knights += many;
  }
}

// War prisoners always do the hard work. Only the hunt for the Sorenai can end, and hungry cities bring it back.
const REVOLT = 0.004, CLOSED = 0.005, KILLS_IT = 0.35, BACK = 0.05;
// Rule: customs 6.
function hunts(food, luck, tell) {
  const { customs, mines, orders, news, year } = food;
  const { hunts: state } = customs;
  if (state.end) {
    const hungry = news.filter(({ what, region }) => what === 'hunger' && region === 'Varagne').reduce((all, { miss }) => all + more(miss, 0.1), 0);
    if (!hungry || !luck.happens(BACK * Math.min(3, hungry))) return;
    Object.assign(mines, { caught: state.before / 2 });
    tell({ what: 'the slave hunts come back', land: 'Luscet', years: year - state.end });
    state.end = null;
    state.rest = year + 20;
    return;
  }
  if (year < 10 || year < state.rest) return;
  if (luck.happens(REVOLT * mines.sorenai / 2500)) {
    const falls = luck.happens(KILLS_IT);
    const dead = Math.round(mines.sorenai * luck.near(0.1, 0.4));
    mines.sorenai -= dead;
    if (!falls) Object.assign(state, { end: year, before: mines.caught });
    if (!falls) { mines.sorenai *= 0.4; mines.caught = 0; }
    state.rest = year + 20;
    tell({ what: 'a revolt in the crevices', land: 'the crevices', dead, falls });
    return;
  }
  const order = Object.values(orders.all).find((one) => { const leader = food.folk.all[food.folk.seats.find(({ title }) => title === `Leader of ${one.name}`)?.holder]; return leader && luck.happens(CLOSED * more(leader.loyalty, 7, 8)); });
  if (!order) return;
  Object.assign(state, { end: year, before: mines.caught });
  mines.caught = 0;
  tell({ what: 'an order closes its road to slave caravans', land: order.name, who: food.folk.seats.find(({ title }) => title === `Leader of ${order.name}`).holder });
}

// After a great loss, somebody with a talent makes one thing, and never again.
const MAKES = 0.012;
const THINGS = ['a bridge', 'a song', 'a bell', 'a painted wall', 'a lamp for the harbour'];
// Rule: customs 7.
function oneThing(food, luck, tell) {
  if (!luck.happens(MAKES)) return;
  const lost = food.news.filter(({ what }) => ['hunger', 'a great sickness', 'the Tremor walks'].includes(what)).map(({ land }) => land);
  const land = luck.pick(food.lands.filter(({ name, ruler }) => ruler && (!lost.length || lost.includes(name))));
  if (!land) return;
  const one = newPerson(food.folk, luck, { home: land.name, family: '', years: Math.round(luck.near(20, 60)), cleverness: 9 });
  change(food.folk, one, 'cleverness', 1, 'Made one thing, and never again');
  tell({ what: 'somebody makes one thing', land: land.name, who: one.id, thing: luck.pick(THINGS), breaks: luck.happens(0.3) });
}

export function customsYear(food, luck, tell) {
  if (food.year >= NOT_BEFORE) spreads(food, luck.at(food.year, 'customs'), tell);
  knighting(food);
  hunts(food, luck.at(food.year, 'hunts'), tell);
  oneThing(food, luck.at(food.year, 'one thing'), tell);
}
