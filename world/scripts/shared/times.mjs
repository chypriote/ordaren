// A test reporter of all-tests.mjs. It keeps the time of each test in ../test-times.csv, so that nobody must run the tests to know it.
// "hash" is the start of the git hash of the test file (git hash-object <file>). A row changes only when its test file changes.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const scripts = fileURLToPath(new URL('..', import.meta.url));
const table = `${scripts}test-times.csv`;
const HEAD = 'file,hash,seconds,test';

const hashOf = (file) => {
  const text = readFileSync(scripts + file);
  return createHash('sha1').update(`blob ${text.length}\0`).update(text).digest('hex').slice(0, 12);
};

export default async function* times(events) {
  // The test is the last column, so its commas need no quotes.
  const rows = new Map();
  for (const line of existsSync(table) ? readFileSync(table, 'utf8').trim().split('\n').slice(1) : []) {
    const [file, hash, seconds, ...test] = line.split(',');
    if (existsSync(scripts + file)) rows.set(`${file},${test.join(',')}`, [hash, seconds]);
  }
  for await (const { type, data } of events) {
    if (type !== 'test:pass' || data.skip !== undefined || data.nesting) continue;
    const file = relative(scripts, data.file), key = `${file},${data.name}`, hash = hashOf(file);
    if (rows.get(key)?.[0] !== hash) rows.set(key, [hash, Math.round(data.details.duration_ms / 1000)]);
  }
  const lines = [...rows].map(([key, [hash, seconds]]) => {
    const comma = key.indexOf(',');
    return `${key.slice(0, comma)},${hash},${seconds},${key.slice(comma + 1)}`;
  });
  writeFileSync(table, `${[HEAD, ...lines.sort()].join('\n')}\n`);
}
