// node --test world/scripts/shared/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { way } from './roads.mjs';

test('roads meet at a fork, and nobody walks through a grove', () => {
  assert.equal(way('Donselva', 'Montrem').km, 410);
  assert.ok(way('Valmor', 'Attenport').km > 10000);
  assert.deepEqual(way('Solvano', 'Quires').through, ['Ridouce']);
  assert.ok(way('Donselva', 'Vassarn').through.every((place) => place !== 'Pluvisem'));
  assert.ok(!way('Fincrev', 'Luscet').through.includes('Grassaut'));
});
