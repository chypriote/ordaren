import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood, harvest } from '../food/food.mjs';
import { chance } from '../shared/chance.mjs';
import { rate } from '../shared/lists.mjs';
import { PLACE } from '../shared/roads.mjs';
import { arrival, days, HALF_YEAR, HIGH_WATER, LAVA, LONG_DAY, WALK } from './days.mjs';

const [FOOT, ARMY, NEWS, RAFT] = ['Travel on foot, with or without a cart', 'Army on the march', 'News', 'Travel on a raft'].map(rate);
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
  // Between Colsass and Vannot, 336 km lie on lava, and people walk them in the dark.
  assert.ok(within(arrival(0, 'Colsass', 'Vannot', FOOT) - 1, LAVA));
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
    const out = on.filter(({ home }) => !home);
    for (const { leave } of out) assert.ok(leave >= time.at + 5 * 24, event.what);
    // An army that has a short way leaves later, and does not stay on the road.
    for (const { from, to, meets, leave, arrive } of out) assert.ok(arrive - arrival(leave, from, to, ARMY, meets ? 0.5 : 1) < 2 * LONG_DAY, `${event.what}: ${from} to ${to}`);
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
