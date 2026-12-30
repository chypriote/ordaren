// Reads the lists of the base: the numbers of the first day, and the numbers of the rules.
import { readFileSync } from 'node:fs';

// A road without a name starts with an empty cell, so each line gets a comma in front.
const cells = (line) => [...`,${line}`.matchAll(/,(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain);

function read(path) {
  const [head, ...rows] = readFileSync(new URL(path, import.meta.url), 'utf8').trim().split('\n').map(cells);
  return rows.map((row) => Object.fromEntries(head.map((name, i) => [name, row[i]])));
}

// Reading the first day from the lists takes much longer than copying it, so it is made one time and each world gets its own copy.
export const copied = (make) => { let first; return () => structuredClone(first ??= make()); };

export const rules = (file) => read(`../../../base/rules/${file}.csv`);

export const firstDay = (file) => read(`../../../base/first-day/${file}.csv`);

// The names of the places in one group, such as "town on stilts".
const groups = firstDay('groups-of-places');
export const inGroup = (name) => groups.filter(({ group }) => group === name).map(({ place }) => place);

// The farm cities of each region. Each one has many villages around it.
export const CITIES = Object.fromEntries(Object.entries(Object.groupBy(groups.filter(({ group }) => group === 'farm city'), ({ region }) => region))
  .map(([region, cities]) => [region, cities.map(({ place }) => place)]));

// Single numbers, each with its name.
const byName = (rows) => Object.fromEntries(rows.map(({ name, number }) => [name, +number]));
export const RULE = byName(rules('numbers'));
export const AT_FIRST = byName(firstDay('numbers'));

// The land of a town. It remembers where each land stood in the list last time, because the scripts ask for hundreds of towns.
const places = new Map();
export const landIn = (lands, town) => {
  if (lands[places.get(town)]?.name !== town) places.set(town, lands.findIndex(({ name }) => name === town));
  return lands[places.get(town)];
};
