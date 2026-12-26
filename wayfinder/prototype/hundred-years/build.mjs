import { readFileSync, writeFileSync } from 'node:fs'; import { DATA } from './data.mjs';
const here = (f) => new URL(f, import.meta.url); const { pos, ...d } = DATA; d.places = d.places.map(({ ...p }) => p);
writeFileSync(here('hundred-years.html'), readFileSync(here('page.html'), 'utf8').replace('/*DATA*/', () => JSON.stringify(d).replace(/</g, '\\u003c')).replace('/*RULES*/', () => readFileSync(here('rules.mjs'), 'utf8').replace('export function', 'function')));
