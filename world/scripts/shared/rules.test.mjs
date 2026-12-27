// Each rule needs a script that follows it and a test, and this test finds the ones without. It reads "// Rule: war 3." above the
// function that does it, and "war 3" in the name of a test, before the colon.
//
//   node --test world/scripts/shared/rules.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const files = readdirSync(root, { recursive: true }).map(String);
const read = (end) => files.filter((file) => file.endsWith(end)).map((file) => [file.replaceAll('\\', '/'), readFileSync(new URL(file, root), 'utf8')]);
const numbers = (text) => text.match(/[a-z]+ \d+/g) ?? [];
const all = (texts, line) => texts.flatMap(([, text]) => [...text.matchAll(line)].flatMap(([, found]) => numbers(found)));

const rules = read('rules.md').flatMap(([file, text]) => [...text.matchAll(/^- \*\*([a-z]+ \d+)\./gm)].map(([, rule]) => ({ rule, file })));
const tests = read('.test.mjs').filter(([file]) => file !== 'shared/rules.test.mjs');
const scripts = read('.mjs').filter(([file]) => !file.endsWith('.test.mjs'));
const names = new Set(rules.map(({ rule }) => rule));

test('each rule has its own number, and stands in the folder of its name', () => {
  assert.equal(names.size, rules.length);
  for (const { rule, file } of rules) assert.equal(file, `${rule.split(' ')[0]}/rules.md`);
  const named = all(read('rules.md'), /^\|.*\| ([^|]*) \|$/gm);
  assert.deepEqual(named.filter((rule) => !names.has(rule)), [], 'rules that a table names and that do not exist');
});

for (const [what, found] of [['script', all(scripts, /^ *\/\/ Rules?: (.*)\.$/gm)], ['test', all(tests, /^test\('([a-z]+ \d+(?:, [a-z]+ \d+)*):/gm)]]) {
  test(`each rule has a ${what}, and each ${what} names a rule that exists`, () => {
    assert.deepEqual([...names].filter((rule) => !found.includes(rule)), [], `rules without a ${what}`);
    assert.deepEqual(found.filter((rule) => !names.has(rule)), [], `rules that a ${what} names and that do not exist`);
  });
}
