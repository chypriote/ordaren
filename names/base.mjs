// Reads the lists that the names start from. No cell of these lists has a comma in it.
import { readFileSync } from 'node:fs';

export function linesOf(path) {
  const [head, ...rows] = readFileSync(new URL(`../base/${path}.csv`, import.meta.url), 'utf8').trim().split(/\r?\n/).map((line) => line.split(','));
  return rows.map((row) => Object.fromEntries(head.map((name, i) => [name, row[i]])));
}
