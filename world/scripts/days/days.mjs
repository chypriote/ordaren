// Gives the events of one half year their days and hours, and puts people on the roads. It reads the state and changes nothing.
// A time is the number of hours from the start of the half year.
import { danger, traffic } from '../orders/tolls.mjs';
import { rate } from '../shared/lists.mjs';
import { PLACE, path, way } from '../shared/roads.mjs';

export const LONG_DAY = 96, HALF_YEAR = 50 * LONG_DAY;
const DARK_NOON = 5 * LONG_DAY;
const [FOOT, ARMY, NEWS, RAFT] = ['Travel on foot, with or without a cart', 'Army on the march', 'News', 'Travel on a raft'].map(rate);
const [CARTS, LOAD] = [rate('Caravan'), rate('Load of a cart') / 1000];

// The hours of a long day in which somebody moves.
export const WALK = [[0, 40], [48, 84]], LAVA = [[48, 96]], ALWAYS = [[0, 96]], HIGH_WATER = [[0, 24], [48, 72]];
// The parts of the two paved roads that lie on lava, in km.
const PAVED = { 'Coflens|Picendre': 330, 'Colsass|Vannot': 336 };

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

// When somebody arrives who leaves at "t". "kmADay" is the usual way in 24 hours, with the rest and the sleep.
// Rules: days 2, days 3.
export function arrival(t, from, to, kmADay, part = 1) {
  // The clans of the Dry Sea walk on their own paths.
  const own = path(from, to);
  const stops = own < Infinity ? [from, to] : [from, ...way(from, to).through, to];
  let at = t;
  for (let i = 1; i < stops.length; i++) {
    const [one, two] = [stops[i - 1], stops[i]];
    const km = (own < Infinity ? own : way(one, two).km) * part;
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
const GATHERS = [5, 20], BY_SURPRISE = 0.2;

// An army from its home to the fight and back. Gives the time of the fight and of its end.
// Rules: days 4, days 5.
function march(event, at, luck, journeys) {
  const armies = event.armies.filter(({ from, to }) => from !== to);
  const part = event.meets ? 0.5 : 1;
  const ready = armies.map((army) => {
    const leave = setsOut(at + Math.round(24 * luck.near(...GATHERS)), army.from);
    return { ...army, leave, there: arrival(leave, army.from, army.to, ARMY, part) };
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
  for (const { there, ...army } of ready) {
    const march = { what: 'army', event: event.id, who: army.who, from: army.from, to: army.to, ...(event.meets ? { meets: true } : {}) };
    if (walks) {
      journeys.push({ ...march, leave: army.leave, arrive: there });
      continue;
    }
    const arrive = surprise ? battle : battle - 56 + Math.floor(luck.next() * 8);
    // An army with a shorter way leaves later, by whole long days, so that the hours of its walk stay the same.
    journeys.push({ ...march, leave: army.leave + Math.max(0, Math.floor((arrive - there) / LONG_DAY) * LONG_DAY), arrive });
    if (ONE_WAY.includes(event.what)) continue;
    const beaten = event.won !== undefined && theirs.includes(army.who) === event.won;
    const leave = setsOut(beaten ? end : dawn(end + 1), army.to);
    journeys.push({ ...march, from: army.to, to: army.from, home: true, leave, arrive: arrival(leave, army.to, army.from, ARMY, part) });
  }
  return walks ? { end: last } : { battle, end };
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

// Rule: days 6.
function caravans(food, { year, half }, seed, closed, journeys) {
  const bandits = food.bandits['the crevices'] / food.firstBandits['the crevices'];
  for (const [road, carts] of traffic(food.roads, { arrives: food.arrives, bandits, year })) {
    const luck = seed.at(year, half, 'caravans', road.id);
    // The grain goes toward the Mere, which lies at 0° of longitude. The other carts go both ways.
    const [near, far] = [road.from, road.to].sort((one, two) => Math.abs(PLACE[one].x) - Math.abs(PLACE[two].x));
    const lost = 1 - (1 - danger(road, { bandits, year }) / 1000) ** CARTS;
    for (const [kind, ofThem] of [['grain', carts.grain], ['other', carts.other]]) {
      for (let i = 0; i < Math.round(ofThem / 2 / CARTS); i++) {
        const [from, to] = kind === 'grain' || i % 2 ? [far, near] : [near, far];
        // On the near face, the days of the dark noon stand at the start of the half year.
        const first = Math.abs(PLACE[from].x) < 90 ? DARK_NOON : 0;
        let leave = setsOut(first + Math.floor(luck.next() * (HALF_YEAR - first)), from);
        const shut = (t) => closed.find((one) => one.place === to && t >= one.from && t < one.until);
        while (shut(leave)) leave = setsOut(shut(leave).until, from);
        let arrive = arrival(leave, from, to, FOOT);
        while (shut(arrive)) arrive = shut(arrive).until;
        const robbed = luck.happens(lost) ? leave + Math.floor(luck.next() * (arrive - leave)) : null;
        journeys.push({ what: 'caravan', from, to, road: road.road, goods: kind, leave, arrive, ...(robbed === null ? {} : { robbed }) });
      }
    }
  }
}

// The next one takes the seat of the dead.
const FOLLOWS = ['a child follows', 'the heir follows'];

// The days of one half year. "before" is the state at its start, "end" is what harvest() gives for it, and "seed" is the chance of the world.
// Rules: days 1, days 8, days 9.
export function days({ year, half }, { food, events }, seed) {
  const journeys = [], closed = [], ends = new Map();
  const timed = events.map((event) => {
    const luck = seed.at(year, half, 'days', event.id);
    const after = ends.get(event.cause) ?? 0;
    // The harvests open the half year.
    const at = event.what.endsWith('harvest') ? 0 : nextIn(after + 1 + Math.floor(luck.next() * Math.max(LONG_DAY, HALF_YEAR - after)), WALK);
    let time = { id: event.id, at };
    if (event.armies) {
      const fight = march(event, at, luck, journeys);
      time = { ...time, ...fight };
      if (event.won !== undefined) for (const { to } of event.armies) closed.push({ place: to, from: fight.battle - 56, until: fight.end });
    }
    if (event.what === 'shares' || event.what === 'keeps') time.end = grain(event, at, journeys);
    if (FOLLOWS.includes(event.what)) time.seated = dawn(at + 1);
    ends.set(event.id, time.end ?? time.seated ?? at);
    return time;
  });
  caravans(food, { year, half }, seed, closed, journeys);
  return { events: timed, journeys };
}
