// Reads the lists of numbers: the first day from the wiki, and the rates from this folder.
import { readFileSync } from 'node:fs';

const cells = (line) => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain);

function read(path) {
  const [head, ...rows] = readFileSync(new URL(path, import.meta.url), 'utf8').trim().split('\n').map(cells);
  return rows.map((row) => Object.fromEntries(head.map((name, i) => [name, row[i]])));
}

export const firstDay = (file) => read(`../wiki/numbers/${file}.csv`);

const rates = read('rates.csv');
export function rate(what) {
  const row = rates.find((one) => one.what === what);
  if (!row) throw new Error(`rates.csv has no line "${what}"`);
  return +Object.values(row)[1];
}
