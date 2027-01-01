import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armsSvg, color, patternSvg } from './arms.mjs';

test('palette names and hex', () => {
  assert.equal(color('dark blue'), '#16283f');
  assert.equal(color('#123456'), '#123456');
  assert.throws(() => color('gold'));
});

test('plain coat with a symbol', () => {
  const svg = armsSvg(
    { name: 'x', field: 'red', symbol: { file: 'symbols/tower.svg', color: 'white' } },
    new URL('.', import.meta.url).pathname);
  assert.match(svg, /<svg/);
  assert.match(svg, /#8e2323/);
  assert.match(svg, /feTurbulence/);
});

test('pattern and mark layers', () => {
  assert.match(patternSvg({ kind: 'band', color: 'black' }), /<rect/);
  assert.throws(() => patternSvg({ kind: 'fur', color: 'black' }));
});

test('a banner has its own shape, and the patterns of the banners exist', () => {
  const svg = armsSvg({ name: 'x', shape: 'banner', field: 'brown', pattern: { kind: 'zigzag', color: 'sand' } });
  assert.match(svg, /M110 10/);
  assert.doesNotMatch(svg, /M12 10/);
  for (const kind of ['waves', 'rays']) assert.match(patternSvg({ kind, color: 'sand' }), /<path/);
});
