// node --test world/scripts/heroes/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstFood } from '../food/food.mjs';
import { aYear } from '../people/generations.mjs';
import { firstPeople, isAlive, newPerson, seatsOf } from '../people/people.mjs';
import { seatOfTown } from '../people/seats.mjs';
import { chance } from '../shared/chance.mjs';
import { TROUBLES_TOLD, troublesYear } from '../troubles/troubles.mjs';
import { HEROES_TOLD, heroesYear, withHeroes } from './heroes.mjs';

const YEARS = 100, SEEDS = 4;
// Plays only the people, with heroes.
const play = (seed) => {
  const food = withHeroes(firstFood()), events = [], luck = chance(seed), born = new Map();
  for (let i = 0; i < YEARS; i++, food.year++) {
    aYear(food.folk, luck.at(i, 'people'));
    heroesYear(food, luck.at(i, 'heroes'), (event) => events.push(event));
    for (const one of Object.values(food.folk.all)) if (one.hero) born.set(one.id, one);
  }
  return { food, events, born: [...born.values()] };
};
const many = Array.from({ length: SEEDS }, (_, seed) => play(seed + 1));

test('heroes 1: 3 to 5 heroes are born in a century, and none without the switch', () => {
  const mean = many.reduce((sum, { born }) => sum + born.length, 0) / SEEDS;
  assert.ok(mean >= 2.5 && mean <= 5.5, `${mean}`);
  for (const { born } of many) assert.ok(born.every((one) => one.born > 1041 && one.parents.length));
  const food = firstFood();
  for (let i = 0; i < 20; i++, food.year++) { aYear(food.folk, chance(1).at(i)); heroesYear(food, chance(2).at(i), () => {}); }
  assert.ok(!Object.values(food.folk.all).some(({ hero }) => hero));
});

test('heroes 2: a hero has better stats', () => {
  const food = withHeroes(firstFood());
  let hero, before;
  for (let i = 0; !hero; i++, food.year++) {
    aYear(food.folk, chance(1).at(i));
    before = new Map(Object.values(food.folk.all).map((one) => [one.id, one.strength + one.courage + one.cleverness]));
    heroesYear(food, chance(3).at(i), () => {});
    hero = Object.values(food.folk.all).find((one) => one.hero);
  }
  assert.ok(hero.strength + hero.courage + hero.cleverness > before.get(hero.id) || before.get(hero.id) === 30);
});

// A group of young people, half of them heroes, after some years.
const crowd = (years, more = {}) => {
  const folk = firstPeople(), luck = chance(7);
  const people = Array.from({ length: 600 }, (_, i) => newPerson(folk, luck.at(i), { home: 'Valmor', group: 'Valmor', family: '', years: 20, is: 'brigand', ...more, hero: i % 2 === 0 }));
  for (let i = 0; i < years; i++) aYear(folk, luck.at('year', i));
  return people;
};

test('heroes 3: a hero dies less from age and sickness', () => {
  const people = crowd(30);
  const dead = (hero) => people.filter((one) => Boolean(one.hero) === hero && one.dead).length;
  assert.ok(dead(true) < dead(false) * 0.7, `${dead(true)} against ${dead(false)}`);
});

test('heroes 4: a hero takes a free living sword more often than others', () => {
  const people = crowd(12, { is: '' });
  const bearers = (hero) => people.filter((one) => Boolean(one.hero) === hero && one.sword).length;
  assert.ok(bearers(true) > 0 && bearers(false) === 0, `${bearers(true)} against ${bearers(false)}`);
});

const trouble = (size, kind = 'usurper') => ({ kind, place: 'Valmor', since: 1, size });
// One year of one trouble with a hero who lives there.
const fight = (seed, size) => {
  const food = withHeroes(firstFood()), events = [];
  const hero = newPerson(food.folk, chance(seed), { home: 'Valmor', group: 'Valmor', family: '', years: 25, ambition: 10, hero: true });
  food.troubles = { open: [trouble(size)], bands: [] };
  troublesYear(food, [], chance(seed), (event) => events.push(event));
  return { food, events, hero };
};
const fights = (size) => Array.from({ length: 300 }, (_, seed) => fight(seed, size));

test('heroes 5: a hero goes to a near trouble, more often to a large one, and can die there', () => {
  const led = (all) => all.filter(({ events, hero }) => events.some(({ who }) => who === hero.id)).length;
  const [small, large] = [fights(1), fights(3)];
  assert.ok(led(large) > led(small), `${led(large)} against ${led(small)}`);
  const lost = large.find(({ events }) => events.some(({ what, fell }) => what === 'a band fails' && fell));
  assert.ok(lost && lost.hero.dead && lost.food.troubles.open[0].size === 4);
});

test('heroes 6: an ambitious hero can take the seat of a freed town', () => {
  const taken = fights(1).find(({ events }) => events.some(({ what }) => what === 'a hero takes a seat'));
  const { food, hero, events } = taken;
  assert.equal(seatOfTown(food.folk, 'Valmor').holder, hero.id);
  assert.ok(isAlive(hero) && seatsOf(food.folk, hero.id).length === 1);
  const told = { ...TROUBLES_TOLD, ...HEROES_TOLD };
  for (const event of [...events, ...many.flatMap((one) => one.events)]) assert.ok(!/undefined|NaN/.test(told[event.what](event)), told[event.what](event));
});
