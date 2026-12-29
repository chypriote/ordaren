// Gives the events of one half year their days and hours, and puts people on the roads. It reads the state and changes nothing.
// A time is the number of hours from the start of the half year.
import { kilometers } from '../../../names/regions.mjs';
import { has } from '../customs/customs.mjs';
import { far } from '../magic/beasts.mjs';
import { danger, traffic } from '../orders/tolls.mjs';
import { ARMY, FOOT, NEWS, PLACE, RAFT, path, way } from '../shared/roads.mjs';

export const LONG_DAY = 96, HALF_YEAR = 50 * LONG_DAY;
const DARK_NOON = 5 * LONG_DAY;
export { FOOT, ARMY, NEWS, RAFT };
// So many km a huge beast comes nearer in 24 hours: the first number when it starts, and the second one close to what draws it.
const BEAST = 10, BEAST_CLOSE = 40;
// The hours of a walk on which the beast gets faster with each step, and of a walk back.
const drawn = (km) => Math.ceil(km / (BEAST_CLOSE - BEAST) * Math.log(BEAST_CLOSE / BEAST) * 24);
const slow = (km) => Math.ceil(km / BEAST * 24);
// The tons on one cart.
const LOAD = 0.25;
// The usual caravan has so many carts and hired fighters. Traders wait at the gate until enough go the same way, so a caravan is up to
// three times smaller or larger.
const CARTS = 12, FIGHTERS = 3;

// The hours of a long day in which somebody moves.
export const WALK = [[0, 40], [48, 84]], LAVA = [[48, 96]], ALWAYS = [[0, 96]], HIGH_WATER = [[0, 24], [48, 72]];
// The parts of the two paved roads that lie on lava, in km.
const PAVED = { 'Colsass|Lacaten': 336, 'Picendre|Zommar': 330 };

const hour = (t) => t % LONG_DAY;
const within = (t, hours) => hours.some(([from, to]) => hour(t) >= from && hour(t) < to);
const nextIn = (t, hours) => { let at = t; while (!within(at, hours)) at++; return at; };
const dawn = (t) => Math.ceil(t / LONG_DAY) * LONG_DAY;

// The time after so many hours of movement.
function after(t, moving, hours) {
  const all = hours.reduce((sum, [from, to]) => sum + to - from, 0);
  const whole = Math.max(0, Math.ceil(moving / all) - 1);
  let at = t + whole * LONG_DAY, left = moving - whole * all;
  for (; left > 0; at++) if (within(at, hours)) left--;
  return at;
}

const island = (name) => PLACE[name].k.includes('on an island');

// The clans walk anywhere in the Dry Sea, and slower than on a path. Who is in a hurry takes the path when it is faster.
const OFF_PATHS = 2 / 3;
const inDrySea = (name) => PLACE[name].t === 'soren' || name === 'Sorenamai' || name === 'Modorumi';
const spot = (name) => ({ longitude: PLACE[name].x, latitude: PLACE[name].y });
function across(from, to, hurry) {
  if (!inDrySea(from) || !inDrySea(to)) return null;
  const anywhere = kilometers(spot(from), spot(to)) / OFF_PATHS;
  return Math.round(hurry ? Math.min(anywhere, path(from, to)) : anywhere);
}

// When somebody arrives who leaves at "t". "kmADay" is the usual way in 24 hours.
// Rules: days 2, days 3.
export function arrival(t, from, to, kmADay, part = 1, hurry = true) {
  const dry = across(from, to, hurry);
  const stops = dry === null ? [from, ...way(from, to).through, to] : [from, to];
  let at = t;
  for (let i = 1; i < stops.length; i++) {
    const [one, two] = [stops[i - 1], stops[i]];
    const km = (dry ?? way(one, two).km) * part;
    if (island(one) || island(two)) {
      at = nextIn(at, HIGH_WATER) + Math.ceil(km / RAFT * 24);
      continue;
    }
    const lava = (PAVED[[one, two].sort().join('|')] ?? 0) * part;
    for (const [far, hours] of [[km - lava, kmADay === NEWS ? ALWAYS : WALK], [lava, kmADay === NEWS ? ALWAYS : LAVA]]) {
      const moving = hours.reduce((sum, [start, end]) => sum + end - start, 0);
      at = after(at, Math.ceil(far / (kmADay * LONG_DAY / 24) * moving), hours);
    }
  }
  return at;
}

const setsOut = (t, from) => nextIn(t, island(from) ? HIGH_WATER : WALK);

// Here nobody comes back.
const ONE_WAY = ['a whole people walks', 'a clan walks to Mirova', 'all clans come out', 'younger children take land', 'somebody comes back'];
const BY_SURPRISE = 0.2;
// The days until the fighters are together. Knights and clans live with their weapons, and brigands are always ready.
const GATHERS = { villages: [5, 20], 'knights and clans': [1, 5], brigands: [0, 1] };
export function kindOf({ who, from }, orders) {
  if (who.startsWith('the brigands')) return 'brigands';
  return orders[who] || who === 'the slave hunters' || who.includes('clans') || ['clan', 'soren'].includes(PLACE[from].t) ? 'knights and clans' : 'villages';
}

// An army from its home to the fight and back. Gives the time of the fight and of its end.
// Rules: days 4, days 5, days 11.
function march(event, at, luck, journeys, orders) {
  const armies = event.armies.filter(({ from, to }) => from !== to);
  const part = event.meets ? 0.5 : 1;
  const hurry = event.won !== undefined;
  const set = armies.map((army) => ({ ...army, leave: setsOut(at + Math.round(24 * luck.near(...GATHERS[kindOf(army, orders)])), army.from) }));
  // In a fight for villages, a helper first walks to its friend, and the two march together.
  const friendOf = (army) => event.meets && set.find((one) => one.who === event.against?.[army.who]?.friend);
  const joins = set.flatMap((army) => {
    const friend = friendOf(army);
    return friend ? [{ army, friend, there: arrival(army.leave, army.from, friend.from, ARMY, 1, hurry) }] : [];
  });
  const ready = set.map((army) => {
    const { from, to, leave: gathered } = friendOf(army) || army;
    const leave = setsOut(Math.max(gathered, ...joins.filter(({ friend }) => friend.from === from).map(({ there }) => there)), from);
    return { who: army.who, from, to, leave, there: arrival(leave, from, to, ARMY, part, hurry), join: joins.find((one) => one.army === army) };
  });
  const last = Math.max(at, ...ready.map(({ there }) => there));
  const surprise = luck.happens(BY_SURPRISE);
  // Who walks away for good and meets no enemy has no fight at the end of the way.
  const walks = ONE_WAY.includes(event.what) && event.won === undefined;
  // A camp starts in the afternoon before the dawn of the fight.
  const battle = surprise ? dawn(last) + Math.floor(luck.next() * 24) : dawn(last + 56);
  const end = battle + (event.course ?? []).reduce((all, { days = 0 }) => all + days * 24, 0);
  // The side that was attacked, with its helpers.
  const attacked = [event.land, event.other].find((name) => name && name !== event.armies[0].who);
  const theirs = [attacked, ...(event.helped ?? []), ...Object.keys(event.against ?? {}).filter((name) => event.against[name].friend === attacked)];
  for (const { there, join, ...army } of ready) {
    const march = { what: 'army', event: event.id, who: army.who, from: army.from, to: army.to, ...(event.meets ? { meets: true } : {}) };
    if (walks) {
      journeys.push({ ...march, leave: army.leave, arrive: there });
      continue;
    }
    const arrive = surprise ? battle : battle - 56 + Math.floor(luck.next() * 8);
    // An army with a shorter way leaves later, by whole long days, so that the hours of its walk stay the same.
    const later = Math.max(0, Math.floor((arrive - there) / LONG_DAY) * LONG_DAY);
    const helper = join && { what: 'army', event: event.id, who: army.who };
    if (join) journeys.push({ ...helper, from: join.army.from, to: army.from, joins: join.friend.who, leave: join.army.leave + later, arrive: join.there + later });
    journeys.push({ ...march, leave: army.leave + later, arrive });
    if (ONE_WAY.includes(event.what)) continue;
    const beaten = event.won !== undefined && theirs.includes(army.who) === event.won;
    const leave = setsOut(beaten ? end : dawn(end + 1), army.to);
    const back = arrival(leave, army.to, army.from, ARMY, part, false);
    journeys.push({ ...march, from: army.to, to: army.from, home: true, leave, arrive: back });
    if (!join) continue;
    const on = setsOut(back, army.from);
    journeys.push({ ...helper, from: army.from, to: join.army.from, home: true, leave: on, arrive: arrival(on, army.from, join.army.from, ARMY, 1, false) });
  }
  return walks ? { end: last } : { battle, end };
}

// Farmers must be home for the harvest. Gives the hours to wait, for an army that would leave at "at" and be home at "home".
// Rule: days 10.
function wait(at, home, luck) {
  const harvest = (Math.floor(at / HALF_YEAR) + 1) * HALF_YEAR;
  // Whole long days, so that the hours of each walk stay the same.
  if (home <= harvest) return Math.floor(luck.next() * (Math.floor((harvest - home) / LONG_DAY) + 1)) * LONG_DAY;
  return at % HALF_YEAR < LONG_DAY ? 0 : Math.ceil((harvest - at) / LONG_DAY) * LONG_DAY;
}

// Rule: days 7.
function grain(event, at, journeys) {
  const [gives, asks] = [event.land, event.to];
  const asked = arrival(at, asks, gives, NEWS);
  journeys.push({ what: 'messenger', event: event.id, who: asks, from: asks, to: gives, leave: at, arrive: asked });
  if (event.what !== 'shares') return asked;
  const leave = setsOut(asked, gives), arrive = arrival(leave, gives, asks, FOOT);
  journeys.push({ what: 'grain', event: event.id, who: gives, from: gives, to: asks, carts: Math.ceil(event.tons / LOAD), leave, arrive });
  return arrive;
}

// A huge beast walks to a stack and back, and Domurdom walks to the next volcano. Gives the time when the event is over.
// Rule: days 12.
function beast(event, { at, end }, before, food, journeys) {
  const walks = (who, from, to, km, leave, more) => {
    const arrive = leave + (more?.home ? slow(km) : drawn(km));
    journeys.push({ what: 'beast', event: event.id, who, from, to, km: Math.round(km), leave, arrive, ...more });
    return arrive;
  };
  if (event.what === 'the Tremor walks') return { end: walks('Domurdom', event.land, event.other, far(event.land, event.other), at) };
  const { beast: who, place } = event, comes = event.what === 'a beast walks';
  let here = end ?? at;
  if (comes) {
    const { near, km } = before.beasts.live[who];
    here = walks(who, near, place, near === place ? km : far(near, place) + km, at);
  }
  // Without a limb, or when it has eaten, it goes back.
  if (event.what === 'a beast goes back' || (event.limb && !event.dies)) walks(who, place, place, food.beasts.live[who].km, here, { home: true });
  return comes ? { end: here } : {};
}

// Ur wanders without an event. Nobody can say where it is next.
// Rule: days 12.
function wanders(before, food, events, luck, journeys) {
  const [old, now] = [before.beasts.live.Ur, food.beasts.live.Ur];
  if (!old || !now || old.near === now.near || events.some((event) => event.beast === 'Ur')) return;
  const km = far(old.near, now.near), leave = Math.floor(luck.next() * HALF_YEAR);
  journeys.push({ what: 'beast', who: 'Ur', from: old.near, to: now.near, km: Math.round(km), leave, arrive: leave + drawn(km) });
}

// News of a large caravan goes far, and more hired fighters come to it. A small one goes a little faster. The last carts at the gate
// join the caravan before them, so no caravan is smaller than the smallest usual one.
// Rule: days 13.
function company(luck, left) {
  const wish = Math.round(CARTS * 3 ** (2 * luck.next() - 1));
  const carts = left - wish < CARTS / 3 ? Math.round(left) : wish;
  const large = carts / CARTS;
  return { carts, large, fighters: Math.max(1, Math.round(FIGHTERS * large ** 1.5)), speed: FOOT * large ** -0.1 };
}

// A band of bandits has so many people. Those who pull the carts also fight, each one half as well as a hired fighter.
const BAND = [4, 30], PULLER = 0.5;
// Against a usual caravan, bandits win in about this part of their attacks.
const USUALLY_WIN = 0.65;

// Bandits hear more of a large caravan, and attack it more often. More than one band can come. Fighters who fall are missing until
// the next town, so the next band wins more often. A caravan that lost its goods is not attacked again.
// Rule: days 14.
function walk(luck, from, to, leave, { carts, large, fighters, speed }, lost) {
  const attacks = -CARTS * Math.log(1 - lost / 1000) * large ** 0.7 / USUALLY_WIN;
  const stops = [from, ...way(from, to).through, to], fought = [];
  let at = leave, robbed;
  for (let i = 1; i < stops.length; i++) {
    const [one, two] = [stops[i - 1], stops[i]];
    const there = arrival(at, one, two, speed);
    const here = attacks * way(one, two).km / way(from, to).km;
    const times = [];
    while (luck.happens(here / (1 + here))) times.push(at + Math.floor(luck.next() * (there - at)));
    // The caravan hires new fighters in each town.
    let left = fighters;
    for (const time of times.sort((first, second) => first - second)) {
      if (robbed !== undefined) break;
      const band = luck.near(...BAND);
      const wins = band / (band + left + PULLER * carts);
      if (luck.happens(wins)) robbed = time;
      else fought.push(time);
      for (let fighter = left; fighter > 0; fighter--) if (luck.happens(wins / 2)) left--;
    }
    at = there;
  }
  return { arrive: at, fought, robbed };
}

// Grain goes where somebody buys it: most of it toward the Mere, and more of it to a place where people are hungry.
const TO_THE_MERE = 4, HUNGRY = 4;
// Rule: days 6.
function caravans(food, { year, half }, seed, closed, journeys, hungry) {
  const bandits = food.bandits['the crevices'] / food.firstBandits['the crevices'];
  for (const [road, carts] of traffic(food.roads, { arrives: food.arrives, bandits, year })) {
    const luck = seed.at(year, half, 'caravans', road.id);
    // The Mere lies at 0° of longitude. The carts without grain go both ways.
    const [near, far] = [road.from, road.to].sort((one, two) => Math.abs(PLACE[one].x) - Math.abs(PLACE[two].x));
    const lost = danger(road, { bandits, year });
    const [here, there] = [near, far].map((end) => (hungry.has(end) ? HUNGRY : 1));
    const toTheMere = TO_THE_MERE * here / (TO_THE_MERE * here + there);
    for (const [kind, ofThem] of [['grain', carts.grain], ['other', carts.other]]) {
      for (let i = 0, left = ofThem / 2; left >= CARTS / 3; i++) {
        const group = company(luck, left), { carts, fighters } = group;
        left -= carts;
        const [from, to] = (kind === 'grain' ? luck.happens(toTheMere) : i % 2) ? [far, near] : [near, far];
        // On the near face, the days of the dark noon stand at the start of the half year.
        const first = Math.abs(PLACE[from].x) < 90 ? DARK_NOON : 0;
        let leave = setsOut(first + Math.floor(luck.next() * (HALF_YEAR - first)), from);
        const shut = (t) => closed.find((one) => one.place === to && t >= one.from && t < one.until);
        while (shut(leave)) leave = setsOut(shut(leave).until, from);
        let { arrive, fought, robbed } = walk(luck, from, to, leave, group, lost);
        while (shut(arrive)) arrive = shut(arrive).until;
        journeys.push({ what: 'caravan', from, to, road: road.road, goods: kind, carts, fighters, leave, arrive, ...(robbed === undefined ? {} : { robbed }), ...(fought.length ? { fought } : {}) });
      }
    }
  }
}

// The next one takes the seat of the dead.
const FOLLOWS = ['a child follows', 'the heir follows'];

// The days of one half year. "before" is the state at its start, "end" is what harvest() gives for it, and "seed" is the chance of the world.
// Rules: days 1, days 8, days 9.
export function days(before, { food, events }, seed) {
  const { year, half } = before;
  const journeys = [], closed = [], ends = new Map();
  const orders = { ...before.orders.all, ...food.orders.all };
  const timed = events.map((event) => {
    const luck = seed.at(year, half, 'days', event.id);
    const after = ends.get(event.cause) ?? 0;
    // A war of farmers is planned around the harvest, unless the ruler pays an army all year.
    // The first army that walks leads the war. Who is attacked at home does not plan it.
    const lead = event.armies?.find(({ from, to }) => from !== to);
    const farmers = lead && event.won !== undefined && kindOf(lead, orders) === 'villages' && !has(food, 'armies that fight all year', lead.who);
    // The harvests open the half year.
    let at = event.what.endsWith('harvest') ? 0 : nextIn(after + 1 + (farmers ? 0 : Math.floor(luck.next() * Math.max(LONG_DAY, HALF_YEAR - after))), WALK);
    let time = { id: event.id, at };
    if (event.armies) {
      const made = [];
      let fight = march(event, at, luck, made, orders);
      if (farmers) {
        const later = wait(at, Math.max(...made.filter(({ who }) => who === lead.who).map(({ arrive }) => arrive)), luck);
        at += later;
        fight = { battle: fight.battle + later, end: fight.end + later };
        for (const journey of made) Object.assign(journey, { leave: journey.leave + later, arrive: journey.arrive + later });
      }
      journeys.push(...made);
      time = { ...time, at, ...fight };
      if (event.won !== undefined) for (const { to } of event.armies) closed.push({ place: to, from: fight.battle - 56, until: fight.end });
    }
    if (event.what === 'shares' || event.what === 'keeps') time.end = grain(event, at, journeys);
    if (FOLLOWS.includes(event.what)) time.seated = dawn(at + 1);
    if (event.beast || event.what === 'the Tremor walks') time = { ...time, ...beast(event, time, before, food, journeys) };
    ends.set(event.id, time.end ?? time.seated ?? at);
    return time;
  });
  const hungry = new Set(events.filter(({ what }) => what === 'hunger').map(({ land }) => land));
  caravans(food, { year, half }, seed, closed, journeys, hungry);
  wanders(before, food, events, seed.at(year, half, 'days', 'Ur'), journeys);
  return { events: timed, journeys };
}
