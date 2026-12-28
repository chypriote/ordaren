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
const RESTS = [[40, 48], [84, 96]];
// The hours in which people walk: on most roads, on the paved roads over the lava (in the dark, when the stones are cold), and on the shore of
// the Mere, where they pull rafts along the wooden roads (at high water). The wiki does not give the hours of high water: morning and evening are a guess.
const [DAY, LAVA, TIDE] = [0, 1, 2];
const GO = [[[0, 40], [48, 84]], [[48, 96]], [[0, 24], [48, 72]]];
const AWAKE = 72;
const [ON_FOOT, ARMY, NEWS, RAFT] = ['Travel on foot, with or without a cart', 'Army on the march', 'News', 'Travel on a raft'].map(rate);
const CARTS = rate('Caravan'), GUARDS = rate('Hired fighters in a caravan'), LOAD = rate('Load of a cart') / 1000;
const GROUP = 10, CARTS_LOST_AT_ONCE = 4;

// The rates give the way in 24 hours, as a middle over the whole long day. So who rests for a part of it walks faster in the other hours.
// A way is a number of km, or pieces with their km and their hours: [[404, DAY], [336, LAVA]].
export function arrives(start, way, inADay) {
  let at = start;
  for (let [left, hours] of typeof way === 'number' ? [[way, DAY]] : way) {
    const inAnHour = inADay * 4 / GO[hours].reduce((all, [from, to]) => all + to - from, 0);
    while (left > 0.01) {
      const hour = at % LONG, open = GO[hours].find(([, to]) => hour < to);
      if (!open) { at += LONG - hour; continue; }
      if (hour < open[0]) { at += open[0] - hour; continue; }
      const go = Math.min(left, (open[1] - hour) * inAnHour);
      left -= go; at += go / inAnHour;
    }
  }
  return Math.round(at);
}
// Two roads join Tagnova and Caldrun: one on land, and the wooden road, which the list gives from Caldrun to Tagnova.
// The two paved roads over the young lava: from where, to where, how far from the start they begin, and how long they are.
const PAVED = [['Colsass', 'Vannot', 0, 336], ['Zommar', 'Picendre', 260, 330]];
const SHORE = [['Tagnova', 'Bomola'], ['Bomola', 'Selmarc'], ['Selmarc', 'Malfan'], ['Malfan', 'Tendelo'], ['Tendelo', 'Ulonda'], ['Ulonda', 'Bostre'], ['Bostre', 'Caldrun'], ['Caldrun', 'Tagnova']];
const backwards = (pieces) => [...pieces].reverse();
function pieces(stops) {
  return stops.slice(1).flatMap((to, i) => {
    const from = stops[i], far = km(from, to), paved = PAVED.find((one) => one.includes(from) && one.includes(to));
    if (SHORE.some((one) => one.includes(from) && one.includes(to))) return [[far, TIDE]];
    if (!paved) return [[far, DAY]];
    const [start, , before, lava] = paved, line = [[before, DAY], [lava, LAVA], [far - before - lava, DAY]].filter(([one]) => one > 0);
    return start === from ? line : backwards(line);
  });
}
const wayOf = (from, to) => (from === to ? [[0, DAY]] : pieces([from, ...way(from, to).through, to]));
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
const OF = { 'the others unite': (e) => `Army against ${e.land}`, 'the lords unite': () => 'Army of the lords', 'brigands attack a town': (e) => `Brigands of ${e.place}`, 'brigands rob villages': (e) => `Brigands of ${e.place}` };
const people = (e) => Object.entries(e).filter(([key]) => ['who', 'before', 'loser', 'regent', 'child', 'with', 'holds', 'heir', 'real', 'behind', 'next'].includes(key)).map(([, id]) => id).filter((id) => /^\d+$/.test(id ?? ''));
const REACH = (title = '') => (title.startsWith('duke') ? 600 : title.startsWith('count') ? 300 : 150);
const size = ({ fighters }) => Object.values(fighters).reduce((all, n) => all + n, 0);

// Each builder gives the steps of one event, from the hour when it can start.
// An army leaves its home so that it comes near the enemy late in the day. It sets its camp, sleeps, and fights at the next dawn.
// In one of five cases, they meet by surprise in the morning and fight at once.
const LATE = [72, 84], EARLY = [2, 30], SURPRISE = 0.2;
const inTheLight = (at) => { const hour = at % LONG, rest = RESTS.find(([from, to]) => hour >= from && hour < to); return rest ? at - hour + rest[1] : at; };
function comesNear(ready, far, [low, high] = LATE) {
  let leaves = inTheLight(ready), there = arrives(leaves, far, ARMY);
  while (there % LONG < low || there % LONG >= high) { leaves = inTheLight(leaves + 2); there = arrives(leaves, far, ARMY); }
  return [leaves, there];
}
const dawn = (at) => Math.ceil(at / LONG) * LONG;
const battleDay = (there) => (there % LONG < LATE[0] ? there + 1 : dawn(there));
const meetsAt = (luck) => (luck.happens(SURPRISE) ? EARLY : LATE);

function attack(e, from, seats, luck) {
  const [home, other] = [place(e.who), place(e.land)];
  const steps = [];
  const add = (start, end, text, more = {}) => { steps.push({ start: Math.round(start), end: Math.round(end), text, ...more }); return Math.round(end); };
  const first = e.fights, field = first.how === 'field';
  const side = (fight, name) => fight?.sides.find((one) => one.name === name);
  const came = side(first.fight, e.who)?.came ?? side(first.then?.fight, e.who)?.came;
  const led = (name) => (e.leaders[name] ? ` with ${e.leaders[name].name}` : '');
  const many = (n) => (n ? `${n.toLocaleString('en')} fighters` : 'The fighters');
  const both = `${e.who} and ${e.land}`;
  const ready = add(from, from + REACH(seats[e.who]) / ON_FOOT * 24, `The fighters of the villages walk to ${home}.`, { place: home });

  // The fights themselves: "where" is the place on the map.
  const fight = (there, one, where, name, how) => {
    let at = there;
    if (one.camp) return add(at, at + one.camp.days * 24, `The army of ${e.who} camps around ${e.land} for ${one.camp.days} days. ${{ hunger: 'There is no food left, and the town opens.', traitor: 'Somebody opens a gate at night.', harvest: 'Then the farmers go home for the harvest.', 'too few': 'Then too few people are left, and they go.' }[one.camp.how]}`, { place: other, closed: other, fight: 1, label: `Siege of ${e.land}` });
    const begins = battleDay(at);
    if (begins > at + 1) add(at, begins, how === 'field' ? 'The two armies camp in sight of each other.' : `The army of ${e.who} camps in sight of ${e.land}.`, { ...where, camp: 1, label: how === 'field' ? `Camps of ${both}` : `Camp of ${e.who}` });
    const surprise = begins > at + 1 ? '' : 'Nobody expected the others so near. ';
    at = begins;
    if (one.duel) at = add(at, at + 1, `${surprise}Two people decide it: ${one.duel.called.join(' against ').replace(/,$/, '')}. ${one.duel.fight.loser} ${one.duel.fight.end}.${one.duel.kept ? '' : ' But the loser breaks the promise.'}`, { ...where, fight: 1, label: `Duel for ${e.land}` });
    if (one.fight) at = add(at, at + one.fight.hours, `${one.duel ? '' : surprise}${how === 'field' ? 'They meet on open land.' : 'They storm the walls.'} ${one.fight.winner} wins after ${one.fight.hours} hours. ${one.fight.sides.reduce((all, { dead }) => all + dead, 0).toLocaleString('en')} people die.${one.fight.turns.length ? ` ${one.fight.turns.map((turn) => `${turn[0].toUpperCase()}${turn.slice(1)}`).join('. ')}.` : ''}`, { ...where, fight: 1, label: name });
    return at;
  };
  // The beaten army leaves at once. The winner buries the dead and leaves on the next morning.
  const walksHome = (name, over, part, to, n, more = '') => {
    const leaves = winner && winner !== name ? inTheLight(over) : nextMorning(over), way = to === home ? [other, home] : [home, other];
    if (winner === name && leaves > over) add(over, leaves, `The army of ${name} stays and buries the dead.`, { ...(part ? { between: [home, other] } : { place: other }), camp: 1, label: `Camp of ${name}` });
    add(leaves, arrives(leaves, e.km * (part ? 1 : 2), ARMY), `The people of ${name} ${winner && winner !== name ? 'leave the field and ' : ''}walk home.${more}`, { from: way[0], to: way[1], part: part ? [0.5, 1] : [0, 1], army: n, of: `Army of ${name}`, going: 'going home' });
  };
  let winner = null;
  const [leaves, there] = comesNear(ready, e.km, meetsAt(luck));
  add(leaves, there, `${many(came)} of ${e.who}${led(e.who)} march against ${e.land}.`, { from: home, to: other, part: [0, field ? 0.5 : 1], army: came ?? 1500, of: `Army of ${e.who}`, going: field ? `going to fight the army of ${e.land}` : `going to ${e.land}` });
  if (field) { const n = side(first.fight, e.land)?.came; add(leaves, there, `${many(n)} of ${e.land}${led(e.land)} march against them.`, { from: other, to: home, part: [0, 0.5], army: n ?? 1500, of: `Army of ${e.land}`, going: `going to fight the army of ${e.who}` }); }
  let over = fight(there, first, field ? { between: [home, other] } : { place: other }, field ? `Battle of ${both}` : `Attack on ${e.land}`, field ? 'field' : 'walls');
  winner = first.fight?.winner ?? null;
  if (field) walksHome(e.land, over, true, other, first.fight ? size(side(first.fight, e.land).left) : 1500);
  let whole = !field;
  if (first.then && first.then.how !== 'stays at home') {
    const left = side(first.fight, e.who)?.left, [goes, near] = comesNear(over, e.km);
    add(goes, near, `${many(left && size(left))} of ${e.who}${led(e.who)} go on to ${e.land}.`, { from: home, to: other, part: [0.5, 1], army: left ? size(left) : 1500, of: `Army of ${e.who}`, going: `going to ${e.land}` });
    over = fight(near, first.then, { place: other }, `Attack on ${e.land}`, 'walls');
    winner = first.then.fight?.winner ?? null; whole = true;
  }
  walksHome(e.who, over, !whole, home, Math.round((came ?? 1500) * 0.7), e.town ? ` Guards stay in ${e.land}.` : '');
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
      steps.push({ start: leaves, end: arrives(leaves, wayOf(here, place(e.to)), ON_FOOT), ways: wayOf(here, place(e.to)), from: here, to: place(e.to), text: `${e.leave.toLocaleString('en')} hungry people walk from ${e.land} to ${e.to}.`, walk: e.leave });
    }
    return steps;
  }
  if (e.what === 'shares' || e.what === 'keeps') {
    const to = place(e.to), far = km(to, here);
    const asks = { start: at, end: Math.round(at + far / NEWS * 24), from: to, to: here, text: `A messenger of ${e.to} asks ${e.land} for grain.`, news: 1 };
    if (e.what === 'keeps') return [asks, { start: asks.end + 2, end: asks.end + 3, place: here, text: `${e.ruler || 'The council'} says no.` }];
    const leaves = nextMorning(asks.end), carts = Math.max(1, Math.round(e.tons / LOAD));
    return [asks, { start: leaves, end: arrives(leaves, wayOf(here, to), ON_FOOT), ways: wayOf(here, to), from: here, to, text: `${carts.toLocaleString('en')} carts with grain go from ${e.land} to ${e.to}.`, walk: carts * 2.5 }];
  }
  if (e.what === 'a marriage') {
    const from = place(e.other);
    if (!from || !here || from === here) return single(at, 8);
    const leaves = nextMorning(at), there = arrives(leaves, wayOf(from, here), ON_FOOT), feast = nextMorning(there) + AT['a marriage'] - 1;
    return [{ start: leaves, end: there, ways: wayOf(from, here), from, to: here, text: `${e.names.with ?? 'The family'} travels from ${e.other} to ${e.land}.`, walk: 20 }, ...single(feast, 8, { text: `The wedding of ${e.names.who} and ${e.names.with}.` })];
  }
  if (e.what === 'prisoners go to the mines') {
    const to = km(here, 'Nocant') < km(here, 'Trepass') ? 'Nocant' : 'Trepass', leaves = nextMorning(at);
    return [{ start: leaves, end: arrives(leaves, wayOf(here, to), ON_FOOT), ways: wayOf(here, to), from: here, to, text: `${e.sold} prisoners walk from ${e.land} to the mines behind ${to}.`, walk: e.sold }];
  }
  if (e.what === 'a sickness in a town' || e.what === 'a great sickness') return [{ start: at, end: at + LONG * Math.round(luck.near(8, 20)), place: here, slow: 1, text: `People in ${e.land} are sick.` }];
  if (ARMIES[e.what]) {
    const [who, to] = ARMIES[e.what](e).map((name) => name && place(name));
    if (who === to) return single(at, 6);
    if (!who || !to) return single(at, 6);
    const far = km(who, to), [leaves, there] = comesNear(at, far, meetsAt(luck)), begins = battleDay(there), over = begins + 6, back = nextMorning(over);
    const of = OF[e.what]?.(e) ?? `Army of ${/^(an order bends|brigands)/.test(e.what) ? e.other ?? e.place : e.land}`, last = to === place(e.other) || to === place(e.land) || to === e.place ? to : `the road at ${to}`;
    const camp = begins > there + 1 ? [{ start: there, end: begins, place: to, camp: 1, label: `Camp near ${to}`, text: `They camp in sight of ${last}.` }] : [];
    return [{ start: leaves, end: there, from: who, to, army: 500, of, going: `going to ${to}`, text: `The ${of.replace(/^./, (l) => l.toLowerCase())} marches from ${who} to ${last}.` }, ...camp, { start: begins, end: over, place: to, fight: 1, label: `Fight at ${to}`, text: `The fight at ${to}.` }, { start: back, end: arrives(back, far, ARMY), from: to, to: who, army: 400, of, going: 'going home', text: `The ${of.replace(/^./, (l) => l.toLowerCase())} walks home.` }];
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
export const ROADS = roads.map((row) => ({ road: row.road, from: row.from, to: row.to, through: row.through.split(' and ').filter((name) => PLACE[name]), order: row.order, river: /^The river (Lorn|Sarn)$/.test(row.through), km: roadKm(row), stops: [row.from, ...row.through.split(' and ').filter((name) => PLACE[name]), row.to], down: toTheMere(row.to) < toTheMere(row.from) })).map((road) => ({ ...road, ways: road.from === 'Tagnova' && road.to === 'Caldrun' ? [[road.km, DAY]] : road.stops.length > 1 && road.stops.slice(1).some((to, i) => km(road.stops[i], to)) ? pieces(road.stops) : [[road.km, DAY]] }));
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
    const { ways, river, down, from, to } = ROADS[road], noon = Math.max(dark(from), dark(to));
    // Boats and rafts go down the river. People pull them back up from the bank, and this takes twice as long.
    const goes = (back) => (leaves) => arrives(leaves, back ? backwards(ways) : ways, river ? (back ? RAFT / 2 : RAFT) : ON_FOOT);
    const sets = (back) => { const open = luck.pick(GO[(back ? ways.at(-1) : ways[0])[1]].filter(([from], i, all) => i === 0 || all[0][1] === 24)); return open[0]; };
    const go = (kind, carts, back) => {
      const many = Math.floor(carts / 2 / CARTS + luck.next());
      for (let i = 0; i < many; i++) {
        let leaves = start + morning(noon + Math.floor(luck.next() * (50 - noon)), Math.floor(luck.next() * 4));
        leaves += sets(back);
        let there = goes(back)(leaves);
        // Nobody walks to a town that an army closed. The caravan waits until the army goes, and leaves in a morning after it.
        const stop = closed.find((one) => [from, to].includes(one.place) && there > one.start && leaves < one.end);
        if (stop) { leaves = nextMorning(stop.end); there = goes(back)(leaves); }
        const robbed = luck.happens(row.lost_of_1000_carts / 1000 * CARTS / CARTS_LOST_AT_ONCE) ? Math.round(leaves + (there - leaves) * luck.next()) : 0;
        all.push({ road, back: back ? 1 : 0, kind, leaves, there, carts: CARTS, people: Math.round(CARTS * 2.5) + GUARDS, robbed, waits: stop ? 1 : 0 });
      }
    };
    go(0, carts.grain, !down);
    go(1, carts.other / 2, false); go(1, carts.other / 2, true);
    // Travellers walk with a caravan. Only where few carts go, they wait until ten want to go.
    const caravansHere = (carts.grain + carts.other) / 2 / CARTS, groups = row.travellers_on_foot_in_a_year / 2 / GROUP;
    for (let i = 0, many = Math.floor(Math.max(0, groups - caravansHere) + luck.next()); i < many; i++) {
      const back = luck.happens(0.5), leaves = start + morning(noon + Math.floor(luck.next() * (50 - noon)), Math.floor(luck.next() * 4)) + sets(back);
      all.push({ road, back: back ? 1 : 0, kind: 2, leaves, there: goes(back)(leaves), carts: 0, people: GROUP, robbed: 0, waits: 0 });
    }
  });
  return all.sort((one, two) => one.leaves - two.leaves);
}
export const partOf = (hour) => ['morning', 'afternoon', 'evening', 'deep night'][Math.floor((hour % LONG) / 24)];
