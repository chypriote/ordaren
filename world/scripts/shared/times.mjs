// A test reporter of all-tests.mjs. It keeps the time of each test in ../test-times.csv, so that nobody must run the tests to know it.
// "hash" is made from the test file, each script that it imports, the .wasm and .json files beside them, and base/.
// A row changes only when its hash changes.
//
//   node world/scripts/shared/times.mjs     lists the test files whose times are old
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { argv } from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const scripts = fileURLToPath(new URL('..', import.meta.url));
const table = `${scripts}test-times.csv`;
const HEAD = 'file,hash,seconds,test';

const root = resolve(scripts, '../..');
const DATA = /\.(wasm|json|csv|md)$/;

const hashes = new Map();
function hashOf(test) {
  if (hashes.has(test)) return hashes.get(test);
  const files = new Set([scripts + test]), folders = new Set();
  // A set gives also the files that are added while it is read.
  for (const file of files) {
    folders.add(dirname(file));
    for (const [, path] of readFileSync(file, 'utf8').matchAll(/^(?:import|export)\b[^'\n]*'(\.[^']+\.mjs)'/gm)) files.add(resolve(dirname(file), path));
  }
  // The pages of the rules and this table are no data of a test.
  for (const folder of folders) for (const name of readdirSync(folder)) if (/\.(wasm|json)$/.test(name)) files.add(join(folder, name));
  for (const entry of readdirSync(join(root, 'base'), { recursive: true, withFileTypes: true })) if (entry.isFile() && DATA.test(entry.name)) files.add(join(entry.parentPath, entry.name));
  const hash = createHash('sha1');
  for (const file of [...files].sort()) hash.update(relative(root, file)).update(readFileSync(file));
  hashes.set(test, hash.digest('hex').slice(0, 12));
  return hashes.get(test);
}

const read = () => (existsSync(table) ? readFileSync(table, 'utf8').trim().split('\n').slice(1) : []).map((line) => line.split(','));

export default async function* times(events) {
  // The test is the last column, so its commas need no quotes.
  const rows = new Map();
  for (const [file, hash, seconds, ...test] of read()) {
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

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const old = new Set(read().filter(([file, hash]) => !existsSync(scripts + file) || hashOf(file) !== hash).map(([file]) => file));
  console.log(old.size ? [...old].join('\n') : 'No time is old.');
}
