import { test } from 'node:test';
import assert from 'node:assert/strict';
import { has } from '../customs/customs.mjs';
import { firstFood, harvest } from '../food/food.mjs';
import { far } from '../magic/beasts.mjs';
import { chance } from '../shared/chance.mjs';
import { many } from '../shared/runs.mjs';
import { PLACE } from '../shared/roads.mjs';
import { arrival, days, ARMY, FOOT, HALF_YEAR, HIGH_WATER, kindOf, LAVA, LONG_DAY, NEWS, RAFT, WALK } from './days.mjs';

const within = (t, hours) => hours.some(([from, to]) => t % LONG_DAY >= from && t % LONG_DAY < to);

// Some half years with their days.
function run(seed, count, withDays = true) {
  const luck = chance(seed), halves = [];
  let food = firstFood();
  for (let i = 0; i < count; i++) {
    const before = food, end = harvest(before, luck);
    food = end.food;
    halves.push({ before, end, ...(withDays ? days(before, end, luck) : {}) });
  }
  return { food, halves };
}
const { halves } = run(1, 100);
const journeys = halves.flatMap((half) => half.journeys);
const caravans = journeys.filter(({ what }) => what === 'caravan');
// Each event with its time and the journeys that it starts.
const timed = halves.flatMap(({ end, events, journeys }) => {
  const of = Map.groupBy(journeys, ({ event }) => event);
  return end.events.map((event, i) => ({ event, time: events[i], on: of.get(event.id) ?? [] }));
});
const fights = timed.filter(({ time, on }) => time.battle !== undefined && on.length);

test('days 1: the same seed gives the same days', () => {
  const again = run(1, 6).halves;
  again.forEach((half, i) => {
    assert.deepEqual(half.events, halves[i].events);
    assert.deepEqual(half.journeys, halves[i].journeys);
  });
});

test('days 1: the history is the same with and without the days', () => {
  const [one, two] = [run(2, 20), run(2, 20, false)];
  assert.equal(JSON.stringify(one.food), JSON.stringify(two.food));
  assert.equal(JSON.stringify(one.halves.map(({ end }) => end.events)), JSON.stringify(two.halves.map(({ end }) => end.events)));
});

test('days 1: an event comes after the event that caused it', () => {
  let after = 0;
  for (const { end, events } of halves) {
    const times = new Map(events.map((time) => [time.id, time]));
    end.events.forEach((event, i) => {
      const cause = times.get(event.cause);
      if (!cause) return;
      assert.ok(events[i].at > (cause.end ?? cause.seated ?? cause.at), event.what);
      after++;
    });
  }
  assert.ok(after > 100);
});

test('days 2: people walk at their hours, and news at all hours', () => {
  for (const { leave, from } of caravans) assert.ok(within(leave, WALK), `${from} at ${leave % LONG_DAY}`);
  const km = 600, walked = arrival(0, 'Mamenoga', 'Baitegan', FOOT);
  assert.ok(Math.abs(walked - km / FOOT * 24) < LONG_DAY, walked);
  assert.ok(within(walked - 1, WALK));
  assert.equal(arrival(0, 'Mamenoga', 'Baitegan', NEWS), km / NEWS * 24);
  // Two guard houses stand at the ends of the lava, Colsass on Orshon and Zafred on Brascalon. People come to them in the dark.
  for (const [from, to] of [['Buegiaro', 'Colsass'], ['Ameza', 'Zafred']]) assert.ok(within(arrival(0, from, to, FOOT) - 1, LAVA), to);
  // The clans walk anywhere in the Dry Sea, more slowly than on their paths.
  assert.ok(arrival(0, 'Mamenoga', 'Baitegan', FOOT, 1, false) > walked);
});

test('days 3: a raft leaves at high water and does not stop', () => {
  const at = 30, start = 48;
  assert.ok(!within(at, HIGH_WATER) && within(start, HIGH_WATER));
  const there = arrival(at, 'Madrel', 'Selmarc', FOOT);
  assert.ok(there >= start + 24 && there <= arrival(start, 'Madrel', 'Selmarc', FOOT));
  assert.equal(arrival(0, 'Madrel', 'Selmarc', FOOT), there - start);
  assert.ok(RAFT > FOOT);
});

test('days 4: an army gathers, camps and fights at dawn, or meets the enemy by surprise in the morning', () => {
  let surprises = 0;
  for (const { event, time, on } of fights) {
    // An army that has a short way leaves later, and does not stay on the road.
    for (const { from, to, meets, leave, arrive } of on.filter(({ home }) => !home)) assert.ok(arrive - arrival(leave, from, to, ARMY, meets ? 0.5 : 1) < 2 * LONG_DAY, `${event.what}: ${from} to ${to}`);
    // A helper on its way to its friend does not camp.
    const out = on.filter(({ home, joins }) => !home && !joins);
    const surprise = out.every(({ arrive }) => arrive === time.battle);
    if (surprise) assert.ok(time.battle % LONG_DAY < 24);
    else {
      assert.equal(time.battle % LONG_DAY, 0);
      for (const { arrive } of out) assert.ok(arrive >= time.battle - 56 && arrive < time.battle - 48, `${arrive} before ${time.battle}`);
    }
    surprises += surprise;
    assert.equal(time.end - time.battle, (event.course ?? []).reduce((all, { days = 0 }) => all + days * 24, 0));
  }
  assert.ok(surprises > 0.1 * fights.length && surprises < 0.35 * fights.length, `${surprises} of ${fights.length}`);
});

test('days 4: knights and clans are ready before villages, and brigands before all others', () => {
  const [{ before, end }] = halves;
  // Many attacks of one army on Foscar, and the mean time until it leaves.
  const ready = (who, from) => {
    const events = many.slice(0, 200).map((id) => ({ id, what: 'attack', armies: [{ who, from, to: 'Foscar' }], land: 'Foscar', won: true }));
    const made = days(before, { food: end.food, events }, chance(3));
    const at = new Map(made.events.map((time) => [time.id, time.at]));
    const out = made.journeys.filter(({ what, home }) => what === 'army' && !home);
    return out.reduce((all, one) => all + one.leave - at.get(one.event), 0) / out.length;
  };
  assert.equal(kindOf({ who: 'Quintavorn', from: 'Luscet' }, before.orders.all), 'knights and clans');
  const [villages, knights, brigands] = [ready('Graddon', 'Graddon'), ready('Quintavorn', 'Luscet'), ready('the brigands of Nocant', 'Nocant')];
  assert.ok(villages > knights && knights > brigands, `${villages}, ${knights}, ${brigands}`);
});

test('days 5: the beaten army goes home at once, and the winner leaves the next morning', () => {
  let beaten = 0, winners = 0;
  for (const { time, on } of fights) {
    for (const { home, leave } of on) {
      if (!home) continue;
      // A raft waits for high water.
      if (leave - time.end < 24) beaten++;
      else { winners++; assert.ok(leave > time.end); }
    }
  }
  assert.ok(beaten && winners);
});

test('days 6: no caravan leaves at the dark noon on the near face, and none enters a town while an army stands there', () => {
  assert.ok(caravans.every(({ from, leave }) => Math.abs(PLACE[from].x) >= 90 || leave >= 5 * LONG_DAY));
  for (const { end, events, journeys } of halves) {
    end.events.forEach((event, i) => {
      if (event.won === undefined || !event.armies) return;
      const { battle, end: until } = events[i];
      for (const { to } of event.armies) {
        for (const caravan of journeys.filter((one) => one.what === 'caravan' && one.to === to)) {
          assert.ok(caravan.arrive < battle - 56 || caravan.arrive >= until, `${to}: ${caravan.arrive}`);
        }
      }
    });
  }
  const robbed = caravans.filter((one) => one.robbed !== undefined);
  assert.ok(robbed.length > 0.05 * caravans.length && robbed.length < 0.5 * caravans.length, `${robbed.length} of ${caravans.length}`);
  assert.ok(robbed.every(({ robbed, leave, arrive }) => robbed >= leave && robbed < arrive));
});

test('days 6: most grain goes toward the Mere, and not all of it', () => {
  const grain = caravans.filter(({ goods }) => goods === 'grain');
  const toTheMere = grain.filter(({ from, to }) => Math.abs(PLACE[to].x) < Math.abs(PLACE[from].x)).length / grain.length;
  assert.ok(toTheMere > 0.65 && toTheMere < 0.95, toTheMere);
});

const [small, large] = [caravans.filter(({ carts }) => carts <= 8), caravans.filter(({ carts }) => carts >= 18)];

test('days 13: a large caravan has more fighters, a small one goes faster, and none has fewer than 4 carts', () => {
  assert.ok(small.length > 100 && large.length > 100, `${small.length} small, ${large.length} large`);
  assert.ok(caravans.every(({ carts }) => carts >= 4));
  assert.ok(small.reduce((most, { fighters }) => Math.max(most, fighters), 0) < large.reduce((least, { fighters }) => Math.min(least, fighters), Infinity));
  // On the same way, the small ones need less time.
  const time = (list) => list.reduce((all, { leave, arrive }) => all + arrive - leave, 0) / list.length;
  let faster = 0, slower = 0;
  for (const way of Map.groupBy(caravans, ({ from, to }) => `${from}|${to}`).values()) {
    const [one, two] = [way.filter(({ carts }) => carts <= 8), way.filter(({ carts }) => carts >= 18)];
    if (one.length && two.length) time(one) < time(two) ? faster++ : slower++;
  }
  assert.ok(faster > 5 * slower, `${faster} faster, ${slower} slower`);
});

test('days 14: a large caravan is attacked more often, and bandits win more often against a small one', () => {
  const attacks = ({ fought = [], robbed }) => fought.length + (robbed === undefined ? 0 : 1);
  const attacked = (list) => list.filter((one) => attacks(one)).length / list.length;
  const won = (list) => list.filter(({ robbed }) => robbed !== undefined).length / list.reduce((all, one) => all + attacks(one), 0);
  assert.ok(attacked(large) > 2 * attacked(small), `${attacked(large)} and ${attacked(small)}`);
  assert.ok(won(small) > 1.5 * won(large), `${won(small)} and ${won(large)}`);
  assert.ok(caravans.some((one) => attacks(one) > 1));
  // All attacks are on the way, and none comes after the goods are lost.
  assert.ok(caravans.every(({ fought = [], robbed, leave, arrive }) => fought.every((time) => time >= leave && time < arrive && !(time > robbed))));
});

test('days 7: a messenger asks for grain, and then the grain comes by cart', () => {
  const shared = timed.filter(({ event }) => event.what === 'shares');
  assert.ok(shared.length);
  for (const { event, on: [messenger, grain] } of shared) {
    assert.deepEqual([messenger.what, messenger.from, messenger.to], ['messenger', event.to, event.land]);
    assert.deepEqual([grain.what, grain.from, grain.to], ['grain', event.land, event.to]);
    assert.ok(grain.leave >= messenger.arrive && grain.carts >= 1);
  }
});

test('days 8: the next one takes the seat the next morning', () => {
  const heirs = timed.filter(({ event }) => ['a child follows', 'the heir follows'].includes(event.what));
  assert.ok(heirs.length);
  for (const { time } of heirs) assert.ok(time.seated % LONG_DAY === 0 && time.seated > time.at && time.seated - time.at <= LONG_DAY);
});

test('days 9: what is not finished at the end of a half year goes on into the next one', () => {
  assert.ok(journeys.some(({ leave, arrive }) => leave < HALF_YEAR && arrive > HALF_YEAR));
});

test('days 10: an army of farmers is home before the next harvest, or leaves right after one', () => {
  let home = 0, long = 0;
  for (const { before, end, events, journeys } of halves) {
    const orders = { ...before.orders.all, ...end.food.orders.all };
    end.events.forEach((event, i) => {
      const lead = event.armies?.[0];
      if (!lead || event.won === undefined || kindOf(lead, orders) !== 'villages' || has(end.food, 'armies that fight all year', lead.who)) return;
      const back = journeys.find((one) => one.event === event.id && one.who === lead.who && one.home);
      if (!back) return;
      const { at } = events[i];
      if (back.arrive <= (Math.floor(at / HALF_YEAR) + 1) * HALF_YEAR) return home++;
      assert.ok(at % HALF_YEAR < LONG_DAY, `${event.what} of ${lead.who} leaves at ${at}`);
      long++;
    });
  }
  assert.ok(home > long, `${home} home, ${long} too long`);
});

test('days 11: in a fight for villages, a helper joins its friend, and they march together', () => {
  let helpers = 0;
  for (const { event, on } of timed.filter(({ event }) => event.meets)) {
    for (const first of on.filter(({ joins }) => joins)) {
      const [friend, together] = [first.joins, first.who].map((name) => on.find((one) => one.who === name && !one.home && !one.joins));
      assert.equal(first.to, friend.from, event.what);
      assert.ok(first.arrive <= together.leave);
      assert.deepEqual([together.from, together.to, together.leave], [friend.from, friend.to, friend.leave]);
      helpers++;
    }
  }
  assert.ok(helpers);
});

test('days 10: who is attacked and stays at home does not plan the war', () => {
  const [{ before, end }] = halves;
  const armies = [{ who: 'Vauquet', from: 'Vauquet', to: 'Vauquet' }, { who: 'Luscet', from: 'Luscet', to: 'Vauquet' }];
  const events = [{ id: 1, what: 'the others unite', armies, land: 'Vauquet', won: true }];
  const [time] = days(before, { food: { ...end.food, roads: [] }, events }, chance(3)).events;
  assert.ok(Number.isFinite(time.at) && Number.isFinite(time.end), `${time.at}, ${time.end}`);
});

test('days 12: a huge beast gets faster as it comes closer, and walks back slowly when it loses a limb', () => {
  const [{ before, end }] = halves;
  const live = { Issurit: { near: 'Torlamp', km: 100 }, Ur: { near: 'Nocant', km: 100 } };
  const food = { ...end.food, roads: [], beasts: { ...end.food.beasts, live } };
  const events = [
    { id: 1, what: 'a beast walks', beast: 'Issurit', place: 'Torlamp', limb: true },
    { id: 2, what: 'the Tremor walks', land: 'Zommar', other: 'Picendre' },
  ];
  const { events: [walk, tremor], journeys } = days(before, { food, events }, chance(3));
  const [there, back, drum, ur] = journeys;
  const drawn = (km) => Math.ceil(km * Math.log(4) / 30 * 24);
  // On the first day, Issurit is 90 km from Torlamp.
  assert.deepEqual([there.what, there.who, there.km, there.leave, there.arrive - there.leave], ['beast', 'Issurit', 90, walk.at, drawn(90)]);
  // Faster than 10 km, and slower than 40 km all the way.
  assert.ok(drawn(90) < 90 / 10 * 24 && drawn(90) > 90 / 40 * 24);
  assert.equal(walk.end, there.arrive);
  assert.deepEqual([back.home, back.km, back.leave, back.arrive - back.leave], [true, 100, there.arrive, 240]);
  assert.deepEqual([drum.who, drum.from, drum.to, drum.arrive - drum.leave], ['Domurdom', 'Zommar', 'Picendre', drawn(far('Zommar', 'Picendre'))]);
  assert.equal(tremor.end, drum.arrive);
  assert.deepEqual([ur.who, ur.to], ['Ur', 'Nocant']);
});
