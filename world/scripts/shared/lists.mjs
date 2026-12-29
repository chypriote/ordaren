// Reads the lists of numbers of the first day, from the wiki.
import { readFileSync } from 'node:fs';

// A road without a name starts with an empty cell, so each line gets a comma in front.
const cells = (line) => [...`,${line}`.matchAll(/,(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain);

function read(path) {
  const [head, ...rows] = readFileSync(new URL(path, import.meta.url), 'utf8').trim().split('\n').map(cells);
  return rows.map((row) => Object.fromEntries(head.map((name, i) => [name, row[i]])));
}

// The farm cities. Each one has many villages around it.
export const CITIES = {
  Varagne: ['Benarve', 'Campouvre', 'Vauquet', 'Luscet', 'Maigel', 'Solvano', 'Durrive', 'Labrig'],
  Neresol: ['Bandur', 'Zommar', 'Galzot', 'Girest', 'Ruvalda', 'Mezzau', 'Bevvig'],
};

export const firstDay = (file) => read(`../../../wiki/numbers/${file}.csv`);
