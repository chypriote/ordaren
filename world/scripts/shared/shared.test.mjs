// node --test world/scripts/shared/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstDay } from './lists.mjs';
import { PLACE, way } from './roads.mjs';

test('roads meet at a fork, and nobody walks through a grove', () => {
  assert.equal(way('Donselva', 'Montrem').km, 530);
  assert.ok(way('Valmor', 'Attenport').km > 10000);
  assert.deepEqual(way('Solvano', 'Quires').through, ['Ridouce']);
  assert.ok(way('Donselva', 'Vassarn').through.every((place) => place !== 'Pluvisem'));
  assert.ok(!way('Fincrev', 'Luscet').through.includes('Grassaut'));
});

test('a road that shares its first part with another road leaves it at the fork', () => {
  assert.deepEqual(way('Boccalt', 'Caldrun').through, []);
  assert.ok(way('Boccalt', 'Caldrun').km < 1100);
});

test('two roads that run together meet there, also with no stop in common', () => {
  assert.ok(way('Picendre', 'Zafred').km < 1300);
});

// When this fails, run globe/town_numbers.py again.
test('each town and city on the globe has its numbers', () => {
  const places = Object.fromEntries(firstDay('places').map((row) => [row.place, row]));
  const none = Object.values(PLACE).filter(({ n, t }) => ['farm', 'town', 'shore', 'stilt', 'mine'].includes(t) && !(+places[n]?.people > 0));
  assert.deepEqual(none.map(({ n }) => n), []);
});
