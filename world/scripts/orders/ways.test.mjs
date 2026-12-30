// Ways that the orders open and break.
// node --test world/scripts/orders/ways.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ordersYear } from './orders.mjs';
import { secretsYear } from './secrets.mjs';
import { SLOW, alone, many, rulers } from '../shared/runs.mjs';

// Ten centuries of the rulers and the orders alone, without a harvest that fails.
const live = (seed) => alone(seed, 100, () => {}, [rulers, (food, luck, tell) => ordersYear(food, luck, tell), secretsYear]);

test('orders 5, orders 6: some new ways fail, and a broken road is closed for two or five years', SLOW, () => {
  const runs = many.slice(0, 10).map(live);
  const kind = (what) => runs.flatMap(({ events }) => events.filter((event) => event.what === what));
  // One century has only about four new ways, so ten centuries are too few to count how many fail.
  const ways = [...runs, ...many.slice(10, 40).map(live)].flatMap(({ events }) => events.filter(({ what }) => what === 'a new way')), failed = ways.filter(({ fails }) => fails).length / ways.length;
  assert.ok(failed > 0.15 && failed < 0.55, `${failed}`);
  const broken = kind('an order breaks a road');
  assert.ok(broken.every(({ years }) => [2, 5].includes(years)) && broken.some(({ seen }) => seen) && broken.some(({ seen }) => !seen));
});
