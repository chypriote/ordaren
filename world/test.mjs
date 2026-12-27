// node --test world/test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { army, arrives, defence, distance, protectorOf } from './army.mjs';
import { battle } from './battle.mjs';
import { chance } from './chance.mjs';
import { coalition } from './coalition.mjs';
import { risk, year } from './hold.mjs';
import { rate } from './lists.mjs';
import { way } from './roads.mjs';
import { siege } from './siege.mjs';
import { targets } from './target.mjs';
import { war } from './war.mjs';

const many = Array.from({ length: 1000 }, (_, i) => i + 1);
const halfway = (one, two) => [one, two].map((name) => army(name, distance(one, two) / 2));
const wins = (attacker, defender) => many.filter((seed) => battle(attacker, defender, chance(seed)).winner === attacker.name).length;
const EVEN = [['Ferrun', 'Foscar'], ['Coflens', 'Narmay'], ['Lirost', 'Graddon']];

test('the same seed gives the same battle', () => {
  const [one, two] = halfway('Ferrun', 'Foscar');
  assert.deepEqual(battle(one, two, chance(7)), battle(one, two, chance(7)));
});

test('between lords of the Mere, as many people die as the rates say', () => {
  const ends = EVEN.flatMap(([one, two]) => many.map((seed) => battle(...halfway(one, two), chance(seed))));
  const dead = (which) => ends.reduce((all, end) => { const side = end.sides.find(({ name }) => name === end[which]); return all + side.dead / side.came; }, 0) / ends.length * 100;
  assert.ok(Math.abs(dead('loser') - rate('Dead in a battle, losers')) < 4, `${dead('loser')} of 100 losers`);
  assert.ok(Math.abs(dead('winner') - rate('Dead in a battle, winners')) < 4, `${dead('winner')} of 100 winners`);
});

test('each part of an army changes how often it wins', () => {
  const [one, two] = halfway('Ferrun', 'Foscar');
  const before = wins(one, two);
  const { leader, fighters } = one;
  for (const better of [{ training: 9 }, { hope: 10 }, { leader: { ...leader, cleverness: 9 } }, { fighters: { ...fighters, knights: 200 } }, { days: 0 }]) {
    assert.ok(wins({ ...one, ...better }, two) > before, JSON.stringify(better));
  }
  assert.ok(wins(one, { ...two, walls: 9 }) < before, 'walls');
});

test('the smaller side can win, and a far army is small', () => {
  const [one, two] = halfway('Lirost', 'Graddon');
  assert.ok(wins(two, one) > 50);
  const total = ({ fighters }) => Object.values(fighters).reduce((all, n) => all + n, 0);
  assert.ok(total(army('Ferrun', 1500)) > total(army('Ferrun', 600)) / 2);
  assert.ok(total(army('Ferrun', 3000)) < total(army('Ferrun', 600)) / 10);
  assert.ok(army('Ferrun', 1500).carts > 1000);
});

test('nobody who has fallen leads or fights on', () => {
  for (const seed of many) {
    const { sides, leader } = battle(...halfway('Belisond', 'Luctarond'), chance(seed));
    for (const { fallen, dead, came } of sides) {
      assert.equal(new Set(fallen).size, fallen.length);
      assert.ok(dead <= came);
    }
    if (leader && leader.fate !== 'dies') assert.ok(!sides.some(({ fallen }) => fallen.includes(leader.name)));
  }
});

test('roads meet at a fork, and nobody walks through a grove', () => {
  assert.equal(way('Donselva', 'Montrem').km, 410);
  assert.ok(way('Valmor', 'Attenport').km > 10000);
  assert.deepEqual(way('Solvano', 'Quires').through, ['Ridouce']);
  assert.ok(way('Donselva', 'Vassarn').through.every((place) => place !== 'Pluvisem'));
});

test('the great quarrels of the first day come first', () => {
  for (const [who, other] of [['Ferrun', 'Foscar'], ['Coflens', 'Narmay'], ['Lirost', 'Graddon'], ['Solvano', 'Ridouce'], ['Severast', 'Passavent']]) assert.equal(targets(who)[0].town, other);
});

test('nobody attacks what already obeys', () => {
  const first = targets('Solvano', ['Ridouce', 'Quires']);
  assert.ok(first.every(({ town }) => !['Solvano', 'Ridouce', 'Quires'].includes(town)));
  assert.ok(targets('Foscar').every(({ town }) => protectorOf(town) !== 'Foscar'));
});

test('few people can land on an island', () => {
  assert.ok(arrives('Ferrun', 'Lumera', 900).fighters.farmers < army('Ferrun', 900).fighters.farmers / 3);
});

test('a siege ends with hunger, a traitor, the harvest or too few people', () => {
  const ends = (who, place) => many.map((seed) => siege(arrives(who, place, way(who, place).km), defence(place), place, way(who, place).km, chance(seed)));
  const near = ends('Lirost', 'Graddon');
  assert.ok(near.every(({ how }) => ['hunger', 'traitor', 'too few'].includes(how)));
  assert.ok(ends('Solvano', 'Ridouce').filter(({ how }) => how === 'harvest').length > 800);
});

test('a far town is harder to rule, but not always lost', () => {
  const held = { km: 300, people: 3000, guard: 90, loyalty: 5, years: 0, byForce: true, wanted: 0 };
  assert.ok(risk({ ...held, km: 3000 }) > 2 * risk(held));
  assert.ok(risk({ ...held, byForce: false }) < risk(held));
  assert.ok(risk({ ...held, wanted: 9 }) > risk(held));
  const obeys = many.filter((seed) => { const luck = chance(seed); let town = { ...held, km: 3000 }; do town = year(town, luck); while (town.event === 'obeys' && town.years < 10); return town.event === 'obeys'; });
  assert.ok(obeys.length > 100 && obeys.length < 700, `${obeys.length} of 1,000`);
});

test('each war makes a coalition smaller, and the far lords leave first', () => {
  const lords = ['Narmay', 'Lirost', 'Boccalt'];
  const size = (wars) => Object.values(coalition(lords, 'Coflens', 'Coflens', { wars }).army?.fighters ?? {}).reduce((all, n) => all + n, 0);
  assert.ok(size(0) > size(1) && size(1) > size(2));
  const { members } = coalition(lords, 'Coflens', 'Coflens', { wars: 2 });
  assert.equal(members.find(({ comes }) => comes).lord, 'Narmay');
});

test('the same seed gives the same war', () => {
  for (const seed of [1, 2, 3]) assert.deepEqual(war('Lirost', [], chance(seed)), war('Lirost', [], chance(seed)));
});

test('a beaten army brings a small part of its carts home, and more when more people live', () => {
  const [comes, waits] = [army('Ferrun', distance('Ferrun', 'Foscar')), defence('Foscar')];
  const lost = many.map((seed) => battle(comes, waits, chance(seed))).filter(({ loser }) => loser === 'Ferrun');
  const lives = ({ sides: [side] }) => 1 - side.dead / side.came;
  for (const end of lost) {
    assert.equal(end.takes + end.saved, comes.carts);
    assert.ok(end.saved > 0 && end.saved < comes.carts * 0.4);
  }
  const [few, most] = lost.filter(({ ran }) => ran).sort((one, two) => lives(one) - lives(two)).filter((_, i, all) => i === 0 || i === all.length - 1);
  assert.ok(few.saved < most.saved);
});
