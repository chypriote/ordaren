// node --test world/scripts/people/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chance } from '../shared/chance.mjs';
import { rate } from '../shared/lists.mjs';
import { court } from './court.mjs';
import { aYear, danger } from './generations.mjs';
import { firstPeople, isAlive } from './people.mjs';
import { decides, dies, follow, heirs, overthrow, seatOfTown } from './seats.mjs';
import { many } from '../shared/runs.mjs';

test('people die as often as the rates say', () => {
  const alive = (from, to) => Array.from({ length: to - from }, (_, i) => 1 - danger(from + i)).reduce((all, part) => all * part, 1);
  assert.ok(Math.abs(1 - alive(0, 5) - rate('Children who die before the age of 5') / 100) < 0.01);
  assert.ok(Math.abs(1 - alive(5, 20) - rate('Children who die between 5 and 20') / 100) < 0.01);
  assert.ok(Math.abs(alive(20, rate('Usual age at death of an adult')) - 0.5) < 0.03);
  assert.ok(Math.abs(alive(20, 60) - 0.1) < 0.03);
});

test('for a hundred years, somebody lives on each seat, and the world follows some hundred people', () => {
  for (const seed of [1, 2, 3]) {
    const [folk, luck] = [firstPeople(), chance(seed)];
    for (let year = 0; year < 100; year++) {
      aYear(folk, luck);
      assert.ok(folk.seats.every(({ holder }) => folk.all[holder]));
      const alive = Object.values(folk.all).filter(isAlive);
      assert.ok(alive.length > 400 && alive.length < 1100, `${alive.length} in the year ${folk.year}`);
      assert.ok(alive.every(({ spouse, id }) => !spouse || folk.all[spouse].spouse === id));
      assert.equal(alive.filter(({ sword }) => sword).length, 122);
    }
  }
});

test('the first child follows, then a brother or a sister, and a child gets a regent', () => {
  const folk = firstPeople();
  const seat = seatOfTown(folk, 'Ferrun');
  assert.deepEqual(heirs(folk, seat).map(({ name }) => name), ['Leandrio', 'Perenella', 'Estevaro']);
  const [first, second] = heirs(folk, seat);
  for (const one of [first, folk.all[seat.holder]]) dies(folk, one, 'a sickness');
  follow(folk, seat, chance(1), () => {});
  assert.equal(seat.holder, second.id);
  assert.equal(decides(folk, 'Ferrun').name, 'Marvino');
});

test('only women follow in the fishing families', () => {
  const folk = firstPeople();
  const seats = folk.seats.filter(({ how }) => how === 'first daughter');
  assert.equal(seats.length, 8);
  assert.ok(seats.every((seat) => heirs(folk, seat).length && heirs(folk, seat).every(({ woman }) => woman)));
});

test('a ruler whom the people drive out wants to come back', () => {
  const ends = many.slice(0, 40).map((seed) => { const folk = firstPeople(); let end; overthrow(folk, 'Valmor', chance(seed), (event) => { end = { ...event, claims: folk.claims, holder: seatOfTown(folk, 'Valmor').holder }; }); return end; });
  assert.ok(ends.every(({ before, holder }) => before !== holder));
  assert.ok(ends.some(({ end }) => end === 'dies') && ends.filter(({ end }) => end === 'flees').every(({ claims, before }) => claims.some(({ who }) => who === before)));
});

test('the first secrets are about real people, and a family secret can come out', () => {
  const folk = firstPeople();
  assert.deepEqual(folk.secrets.map(({ who }) => folk.all[who].name), ['Estevar', 'Madoro', 'Cosande', 'Zever']);
  const told = many.slice(0, 300).flatMap((seed) => { const folk = firstPeople(), events = []; court(folk, chance(seed), (event) => event && events.push(event), { mood: () => 5, quarrel: () => 0 }); return events; });
  const out = told.filter(({ what }) => what === 'a birth comes out');
  assert.ok(out.some(({ land, other }) => land === 'Foscar' && other === 'Ferrun') && out.some(({ end }) => end === 'wants the seat'));
  assert.ok(told.every(({ what }) => what !== 'letters become a peace'));
});

test('the letters become a peace when Cosande rules Coflens', () => {
  const folk = firstPeople(), events = [];
  seatOfTown(folk, 'Coflens').holder = '34';
  court(folk, chance(1), (event) => event && events.push(event), { mood: () => 5, quarrel: () => 0 });
  assert.deepEqual(events.find(({ what }) => what === 'letters become a peace').quarrel, ['Coflens', 'Narmay', -4]);
});

test('the world blames an old enemy for a murder', () => {
  const told = many.slice(0, 400).flatMap((seed) => {
    const folk = firstPeople(), events = [];
    Object.assign(folk.all['34'], { ambition: 10, loyalty: 1 });
    court(folk, chance(seed), (event) => event && events.push(event), { mood: () => 5, quarrel: (one, two) => ([one, two].sort().join() === 'Coflens,Narmay' ? 8 : 0) });
    return events.filter(({ what, land }) => what === 'a murder' && land === 'Coflens').map((event) => ({ ...event, holder: seatOfTown(folk, 'Coflens').holder }));
  });
  assert.ok(told.length > 5 && told.every(({ blamed, who }) => blamed === 'Narmay' && who === '34'));
});
