// node --test world/scripts/towns/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ground } from './streets.mjs';

test('towns 1, towns 2, towns 3, towns 4: streets are earth, and stone lies only where heavy loads arrive', () => {
  for (const region of ['Tranelle', 'Varagne', 'Neresol', 'Medrenne']) {
    assert.equal(ground({ region }), 'earth');
    assert.equal(ground({ region, wet: true }), 'planks');
    assert.equal(ground({ region, steep: true }), region === 'Neresol' ? 'lava stones' : 'earth');
    for (const place of ['harbour', 'bridge end', 'castle yard']) assert.equal(ground({ region, place }), 'stone');
    assert.equal(ground({ region, place: 'harbour', wet: true }), 'planks');
  }
  assert.throws(() => ground({ place: 'market' }));
});
