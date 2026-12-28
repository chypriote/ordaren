// PROTOTYPE, throwaway. Ticket 174: how do the yearly rules become days, roads and people?
// Turns what the rules decided for one half of a year into things with an hour, a place, a road and people.
// It has its own chance, so it can never change what the rules decide.
//
// Hours count from the first day of the living world. A long day has 96 hours: morning, afternoon, evening, deep night.
import { chance } from '../../../world/scripts/shared/chance.mjs';
import { firstDay, rate } from '../../../world/scripts/shared/lists.mjs';
import { PLACE, way } from '../../../world/scripts/shared/roads.mjs';
import { seatOf } from '../../../world/scripts/war/army.mjs';
import { traffic } from '../../../world/scripts/orders/tolls.mjs';

export const LONG = 96, HALF = 50 * LONG;
const DARK_NOON = 5, HARVEST = 46;
// The giant hides the sun only on the near face. On the far face, nobody knows the dark noon, and people walk.
const dark = (name) => (Math.abs(PLACE[name]?.x ?? 0) < 90 ? DARK_NOON : 0);
// People on the road follow the same rhythm as in the towns: they rest in the heat at the end of the afternoon, walk in the evening and in
// the first half of the deep night, and then sleep until the morning. News goes on from inn to inn.
const RESTS = [[40, 48], [84, 96]], WALKS = LONG - RESTS.reduce((all, [from, to]) => all + to - from, 0);
const AWAKE = 72;
const [ON_FOOT, ARMY, NEWS, RAFT] = ['Travel on foot, with or without a cart', 'Army on the march', 'News', 'Travel on a raft'].map(rate);
const CARTS = rate('Caravan'), GUARDS = rate('Hired fighters in a caravan'), LOAD = rate('Load of a cart') / 1000;
const GROUP = 10, CARTS_LOST_AT_ONCE = 4;

// The rates give the way in 24 hours, as a middle over the whole long day. So who rests for a part of it walks faster in the other hours.
export function arrives(start, km, inADay) {
  let left = km, at = start;
  const inAnHour = inADay * 4 / WALKS;
  while (left > 0.01) {
    const hour = at % LONG, [rest, wakes] = RESTS.find(([, to]) => hour < to);
    if (hour >= rest) { at += wakes - hour; continue; }
    const go = Math.min(left, (rest - hour) * inAnHour);
    left -= go; at += go / inAnHour;
  }
  return Math.round(at);
}
export const newsAt = (event, place) => {                                   // news goes from inn to inn, also at night
  const from = event.steps?.at(-1)?.place ?? event.place;
  if (!PLACE[from] || !PLACE[place]) return null;
  return Math.round(event.end + way(from, place).km / NEWS * 24);
};
const morning = (long, hour = 1) => long * LONG + hour;                      // long: 0 for the first long day of the half
const nextMorning = (at) => Math.ceil(at / LONG) * LONG + 1;
const leads = Object.fromEntries(firstDay('people').filter(({ role }) => /^Leader/.test(role)).map((one) => [one.group, one.lives_in]));
const place = (name) => (name === 'the crevices' ? 'Nocant' : PLACE[leads[name]] && !PLACE[name] ? leads[name] : (PLACE[name] ? name : (() => { try { const seat = seatOf(name); return PLACE[seat] ? seat : null; } catch { return null; } })()));
const km = (one, two) => (one === two ? 0 : way(one, two).km);

// The hour of the day at which each kind of thing happens. The others come at any waking hour.
const AT = {
  'a marriage': 50, 'an election': 26, 'a murder': 87, 'grain at night': 86, 'a famous sword': 88, 'an order breaks a road': 88, 'the bearers duel': 4, 'heirs fight': 86, 'raid': 87,
  'a new custom': 52, 'the leader names': 8, 'a crown': 6, 'letters become a peace': 8,
};
// Rules that move an army: who goes, from where, to where, and how many hours the fight lasts.
const middle = ({ from, to }) => (from && to && PLACE[from] && PLACE[to] ? (way(from, to).through[0] ?? to) : null);
// The events of the orders name only the main seat. Their knights come from the nearest guard house, so the days start at an end of the road.
const nearEnd = (e) => (e.from && place(e.land) && PLACE[e.from] && km(place(e.land), e.from) > 800 ? e.from : e.land);
const ARMIES = {
  'a realm grows': (e) => [[e.land, ...e.towns.filter((name) => name !== e.other)].filter((name) => PLACE[name]).sort((one, two) => km(one, e.other) - km(two, e.other))[0], e.other], 'an order takes a town': (e) => [way(e.from, e.other).km > e.km + 50 ? way(e.from, e.other).through.at(-1) : e.from, e.other], 'an order takes a road': (e) => [nearEnd(e), middle(e)], 'two orders fight': (e) => [nearEnd(e), middle(e)],
  'a ruler takes a pass': (e) => [e.land, e.to], 'the others unite': (e) => [e.lords[0], e.place], 'the lords unite': (e) => [e.lords[0], e.place], 'the realm of the knights attacks': (e) => [e.land, e.other],
  'brigands attack a town': (e) => [e.place, e.land], 'brigands rob villages': (e) => [e.place, e.land], 'an order hunts brigands': (e) => [e.land, e.place], 'an order bends the knee': (e) => [e.other, e.place],
  'a war between brothers': (e) => [e.land, e.place], 'an order burns a school': (e) => [e.land, e.other],
};
const people = (e) => Object.entries(e).filter(([key]) => ['who', 'before', 'loser', 'regent', 'child', 'with', 'holds', 'heir', 'real', 'behind', 'next'].includes(key)).map(([, id]) => id).filter((id) => /^\d+$/.test(id ?? ''));
const REACH = (title = '') => (title.startsWith('duke') ? 600 : title.startsWith('count') ? 300 : 150);
const size = ({ fighters }) => Object.values(fighters).reduce((all, n) => all + n, 0);

// Each builder gives the steps of one event, from the hour when it can start.
function attack(e, from, seats, luck) {
  const [home, other] = [place(e.who), place(e.land)];
  const steps = [];
  const add = (start, end, text, more = {}) => { steps.push({ start: Math.round(start), end: Math.round(end), text, ...more }); return Math.round(end); };
  const gathers = REACH(seats[e.who]);
  let at = add(from, from + gathers / ON_FOOT * 24, `The fighters of the villages walk to ${home}.`, { place: home });
  const first = e.fights, field = first.how === 'field';
  const side = (fight, name) => fight?.sides.find((one) => one.name === name);
  const came = side(first.fight, e.who)?.came ?? side(first.then?.fight, e.who)?.came;
  const leader = e.leaders[e.who]?.name;
  const march = (start, way, to, part, came2 = came) => { const leaves = nextMorning(start); return add(leaves, arrives(leaves, way, ARMY), `${came2 ? `${came2.toLocaleString('en')} fighters` : 'The army'} with ${leader ?? 'the council'} march${came2 ? '' : 'es'} from ${part ? 'the field' : home} to ${to}.`, { from: home, to: other, part: part ?? [0, field ? 0.5 : 1], army: came2 ?? 1500 }); };
  const fight = (start, one, where) => {
    if (one.duel) { const begins = nextMorning(start) + 2; start = add(begins, begins + 1, `Two people decide it: ${one.duel.called.join(' against ').replace(/,$/, '')}. ${one.duel.fight.loser} ${one.duel.fight.end}.${one.duel.kept ? '' : ' But the loser breaks the promise.'}`, { place: other, fight: 1 }); }
    if (one.camp) start = add(nextMorning(start), nextMorning(start) + one.camp.days * 24, `The army camps around ${e.land} for ${one.camp.days} days. ${{ hunger: 'There is no food left, and the town opens.', traitor: 'Somebody opens a gate at night.', harvest: 'Then the farmers go home for the harvest.', 'too few': 'Then too few people are left, and they go.' }[one.camp.how]}`, { place: other, closed: other, fight: 1 });
    if (one.fight) { const begins = nextMorning(start) + 3; start = add(begins, begins + one.fight.hours, `${where} ${one.fight.winner} wins after ${one.fight.hours} hours. ${one.fight.sides.reduce((all, { dead }) => all + dead, 0).toLocaleString('en')} people die.${one.fight.turns.length ? ` ${one.fight.turns.map((turn) => `${turn[0].toUpperCase()}${turn.slice(1)}`).join('. ')}.` : ''}`, { place: field && one === first ? null : other, between: field && one === first ? [home, other] : null, fight: 1 }); }
    return start;
  };
  const gathered = at;
  at = march(at, e.km, field ? 'the villages between the two' : e.land);
  const meets = (start, end, back, n) => steps.push({ start, end, from: other, to: home, part: back ? [0.5, 0] : [0, 0.5], army: n, text: back ? `The people of ${e.land} walk home.` : `${n.toLocaleString('en')} fighters of ${e.land}${e.leaders[e.land] ? ` with ${e.leaders[e.land].name}` : ''} march against them.` });
  if (field) meets(nextMorning(gathered), at, false, side(first.fight, e.land)?.came ?? 1500);
  at = fight(at, first, field ? 'They meet on open land.' : 'They storm the walls.');
  let far = e.km;
  if (field && first.fight) { const leaves = nextMorning(at); meets(leaves, arrives(leaves, e.km, ARMY), true, size(side(first.fight, e.land).left)); }
  if (first.then && first.then.how !== 'stays at home') { const left = side(first.fight, e.who)?.left; at = march(at, e.km, e.land, [0.5, 1], left && size(left)); at = fight(at, first.then, 'They storm the walls.'); far = 2 * e.km; }
  const leaves = nextMorning(at);
  add(leaves, arrives(leaves, far, ARMY), `The people of ${e.who} walk home${e.town ? `. Guards stay in ${e.land}` : ''}.`, { from: other, to: home, part: [far > e.km || !field ? 0 : 0.5, 1], army: Math.round((came ?? 1500) * 0.7) });
  return steps;
}

function build(e, from, seats, luck) {
  const here = place(e.land), hour = AT[e.what] ?? Math.floor(luck.next() * AWAKE);
  const single = (start, hours = 2, more = {}) => [{ start, end: start + hours, place: here, ...more }];
  const at = Math.floor(from / LONG) * LONG + hour + (from % LONG > hour ? LONG : 0);
  if (e.what === 'attack') return attack(e, from, seats, luck);
  if (e.what === 'hunger') {
    const until = Math.floor(from / HALF) * HALF + HARVEST * LONG;
    const steps = [{ start: at, end: until, place: here, text: `The stores of ${e.land} are nearly empty. This lasts until the next harvest.`, slow: 1 }];
    if (e.to && place(e.to)) {
      const leaves = nextMorning(at + LONG * Math.floor(luck.near(8, 22)));
      steps.push({ start: leaves, end: arrives(leaves, km(here, place(e.to)), ON_FOOT), from: here, to: place(e.to), text: `${e.leave.toLocaleString('en')} hungry people walk from ${e.land} to ${e.to}.`, walk: e.leave });
    }
    return steps;
  }
  if (e.what === 'shares' || e.what === 'keeps') {
    const to = place(e.to), far = km(to, here);
    const asks = { start: at, end: Math.round(at + far / NEWS * 24), from: to, to: here, text: `A messenger of ${e.to} asks ${e.land} for grain.`, news: 1 };
    if (e.what === 'keeps') return [asks, { start: asks.end + 2, end: asks.end + 3, place: here, text: `${e.ruler || 'The council'} says no.` }];
    const leaves = nextMorning(asks.end), carts = Math.max(1, Math.round(e.tons / LOAD));
    return [asks, { start: leaves, end: arrives(leaves, far, ON_FOOT), from: here, to, text: `${carts.toLocaleString('en')} carts with grain go from ${e.land} to ${e.to}.`, walk: carts * 2.5 }];
  }
  if (e.what === 'a marriage') {
    const from = place(e.other);
    if (!from || !here || from === here) return single(at, 8);
    const leaves = nextMorning(at), there = arrives(leaves, km(from, here), ON_FOOT), feast = nextMorning(there) + AT['a marriage'] - 1;
    return [{ start: leaves, end: there, from, to: here, text: `${e.names.with ?? 'The family'} travels from ${e.other} to ${e.land}.`, walk: 20 }, ...single(feast, 8, { text: `The wedding of ${e.names.who} and ${e.names.with}.` })];
  }
  if (e.what === 'prisoners go to the mines') {
    const to = km(here, 'Nocant') < km(here, 'Trepass') ? 'Nocant' : 'Trepass', leaves = nextMorning(at);
    return [{ start: leaves, end: arrives(leaves, km(here, to), ON_FOOT), from: here, to, text: `${e.sold} prisoners walk from ${e.land} to the mines behind ${to}.`, walk: e.sold }];
  }
  if (e.what === 'a sickness in a town' || e.what === 'a great sickness') return [{ start: at, end: at + LONG * Math.round(luck.near(8, 20)), place: here, slow: 1, text: `People in ${e.land} are sick.` }];
  if (ARMIES[e.what]) {
    const [who, to] = ARMIES[e.what](e).map((name) => name && place(name));
    if (who === to) return single(at, 6);
    if (!who || !to) return single(at, 6);
    const far = km(who, to), leaves = nextMorning(at), there = arrives(leaves, far, ARMY), begins = nextMorning(there) + 3, over = begins + 6, back = nextMorning(over);
    return [{ start: leaves, end: there, from: who, to, army: 500, text: `They march from ${who} to ${to}.` }, { start: begins, end: over, place: to, fight: 1, text: `The fight at ${to}.` }, { start: back, end: arrives(back, far, ARMY), from: to, to: who, army: 400, text: 'They walk home.' }];
  }
  if (e.before && /follow|choose|family ends|names|best fighter|heirs|council takes/.test(e.what)) {
    const seat = nextMorning(at + LONG * Math.floor(luck.near(1, 4))) + 5;
    return [{ start: at, end: at + 1, place: here, text: `${e.names.before} of ${e.land} dies.`.replace(` of ${e.land} of ${e.land}`, ` of ${e.land}`) }, ...single(seat, 4, { text: `${e.names.who} takes the seat in ${e.land}.` })];
  }
  return single(at, 3);
}

// Everything of one half of the calendar. "after" are the answers to the harvest before it, and "yearly" what the rules decide for this year.
export function daysOf(half, after, yearly, { seed, seats, busy = new Map(), dead = new Map() }) {
  const luck = chance(seed * 1000003 + half * 7919), start = half * HALF, out = [];
  const place1 = (e, low, high) => {
    // Who still walks or fights does nothing else. The order of the rules stays.
    const free = Math.max(0, ...people(e).map((id) => busy.get(id) ?? 0), ...(e.leaders ? Object.values(e.leaders).map((one) => busy.get(one?.id) ?? 0) : []));
    // A long way starts early, so that it ends in the half for which the rules decided it, when this is possible.
    const lasts = Math.max(...build(e, start + LONG * low, seats, chance(1)).map((step) => (step.slow ? 0 : step.end))) - start - LONG * low;
    const last = Math.max(low, Math.min(high, Math.floor((HALF - lasts) / LONG) - 2));
    const from = Math.max(start + LONG * (low + Math.floor(luck.next() * (last - low))), free);
    const steps = build(e, from, seats, luck);
    if (e.names?.before && /dies\.$/.test(steps[0].text ?? '')) {
      if (dead.has(e.before)) steps[0].text = `News: ${e.names.before} is dead.`;
      else dead.set(e.before, steps[0].start);
    }
    // The next one in the rules can only be the one who died in this event.
    if (e.end === 'dies' && e.loser) dead.set(e.loser, steps.at(-1).end);
    const end = Math.max(...steps.map((step) => step.end));
    for (const id of [...people(e), ...(e.leaders ? Object.values(e.leaders).map((one) => one?.id) : [])]) busy.set(id, steps.some(({ slow }) => slow) ? steps[0].start : end);
    out.push({ ...e, rule: e, start: steps[0].start, end, place: steps[0].place ?? steps[0].from, steps, late: Math.max(...steps.map((step) => (step.slow ? 0 : step.end))) > start + HALF, waited: free > start + LONG * high });
  };
  for (const e of after) if (e.region && /bad harvest/.test(e.what)) out.push({ ...e, rule: e, start: start - 4 * LONG, end: start, place: null, steps: [] });
    else place1(e, dark(place(e.land)), e.what === 'raid' ? HARVEST : e.what === 'attack' ? DARK_NOON + 3 : e.what === 'hunger' ? dark(place(e.land)) + 1 : 12);
  // The rules say it: an election comes after the first harvest of the year.
  for (const e of yearly) place1(e, dark(place(e.land)), HARVEST - 6);
  return out.sort((one, two) => one.start - two.start);
}

// The caravans and groups of one half. The rules give the number of carts, and this gives each caravan its morning.
const roads = firstDay('roads').filter((row) => PLACE[row.from] && PLACE[row.to]);
const toTheMere = (name) => Math.min(...['Selmarc', 'Caldrun', 'Bostre'].map((shore) => km(name, shore)));
export const ROADS = roads.map((row) => ({ road: row.road, from: row.from, to: row.to, through: row.through.split(' and ').filter((name) => PLACE[name]), order: row.order, raft: /river|island/i.test(row.through) || row.from === 'Porzate', km: roadKm(row), stops: [row.from, ...row.through.split(' and ').filter((name) => PLACE[name]), row.to], down: toTheMere(row.to) < toTheMere(row.from) }));
function roadKm({ from, to, through }) {
  const stops = [from, ...through.split(' and ').filter((name) => PLACE[name]), to];
  return stops.slice(1).reduce((all, name, i) => all + km(stops[i], name), 0) || 200;
}
export function caravans(half, food, { seed, closed = [] }) {
  const luck = chance(seed * 1000003 + half * 7919 + 1), start = half * HALF;
  const bandits = food.bandits['the crevices'] / food.firstBandits['the crevices'];
  const guarded = new Map([...traffic(food.roads, { arrives: food.arrives, bandits, year: food.year })].map(([part, carts]) => [part.id, carts]));
  const all = [];
  roads.forEach((row, road) => {
    const carts = guarded.get(`${row.road} ${row.from} ${row.to}`) ?? { grain: row.grain_carts_toward_the_mere_in_a_year * food.arrives, other: row.other_carts_both_ways_in_a_year * (0.6 + 0.4 * food.arrives) };
    const { km: far, raft, down, from, to } = ROADS[road], noon = Math.max(dark(from), dark(to));
    const go = (kind, carts, back) => {
      const many = Math.floor(carts / 2 / CARTS + luck.next());
      for (let i = 0; i < many; i++) {
        let leaves = start + morning(noon + Math.floor(luck.next() * (50 - noon)), Math.floor(luck.next() * 4));
        let there = arrives(leaves, far, raft ? RAFT : ON_FOOT);
        // Nobody walks to a town that an army closed. The caravan waits until the army goes, and leaves in a morning after it.
        const stop = closed.find((one) => [from, to].includes(one.place) && there > one.start && leaves < one.end);
        if (stop) { leaves = nextMorning(stop.end); there = arrives(leaves, far, raft ? RAFT : ON_FOOT); }
        const robbed = luck.happens(row.lost_of_1000_carts / 1000 * CARTS / CARTS_LOST_AT_ONCE) ? Math.round(leaves + (there - leaves) * luck.next()) : 0;
        all.push({ road, back: back ? 1 : 0, kind, leaves, there, carts: CARTS, people: Math.round(CARTS * 2.5) + GUARDS, robbed, waits: stop ? 1 : 0 });
      }
    };
    go(0, carts.grain, !down);
    go(1, carts.other / 2, false); go(1, carts.other / 2, true);
    // Travellers walk with a caravan. Only where few carts go, they wait until ten want to go.
    const caravansHere = (carts.grain + carts.other) / 2 / CARTS, groups = row.travellers_on_foot_in_a_year / 2 / GROUP;
    for (let i = 0, many = Math.floor(Math.max(0, groups - caravansHere) + luck.next()); i < many; i++) {
      const leaves = start + morning(noon + Math.floor(luck.next() * (50 - noon)), Math.floor(luck.next() * 4));
      all.push({ road, back: luck.happens(0.5) ? 1 : 0, kind: 2, leaves, there: arrives(leaves, far, raft ? RAFT : ON_FOOT), carts: 0, people: GROUP, robbed: 0, waits: 0 });
    }
  });
  return all.sort((one, two) => one.leaves - two.leaves);
}
export const partOf = (hour) => ['morning', 'afternoon', 'evening', 'deep night'][Math.floor((hour % LONG) / 24)];
