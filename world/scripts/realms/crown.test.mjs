// Who can take a crown.
// node --test world/scripts/realms/crown.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLACE } from '../shared/roads.mjs';
import { year } from './hold.mjs';
import { kings, shareOf } from './kings.mjs';
import { SLOW, alone, many, rulers } from '../shared/runs.mjs';

const reignsOf = (seeds) => seeds.map((seed) => alone(seed, 100, ({ folk }) => { for (const { holder } of folk.seats) if (folk.all[holder]) folk.all[holder].ambition = 9; }, [rulers, kings]));
const allOf = (kind, runs) => runs.flatMap(({ events }) => events.filter(({ what }) => what === kind));

test('realms 1, realms 3, realms 4: a crown needs a large part of a region, and no lord starts in the first five years', SLOW, () => {
  // Played here and not at the top of the file, so that a run without --long does not play them.
  const reigns = reignsOf(many.slice(0, 15));
  assert.ok(allOf('a realm grows', reigns).every(({ year }) => year > 5));
  // A crown is rare: in 15 centuries, luck alone can give only 2.
  const long = [...reigns, ...reignsOf(many.slice(15, 60))], crowns = allOf('a crown', long);
  assert.ok(crowns.length > 3, `${crowns.length} crowns`);
  for (const { realm, towns } of crowns) assert.ok(!PLACE[realm] && towns.length > 1);
  for (const { food } of long) for (const { lord, crown } of Object.values(food.kings)) if (crown) assert.ok(shareOf(food, lord) > 0.2);
});
