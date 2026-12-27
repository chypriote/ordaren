import { readFileSync, writeFileSync } from 'node:fs'; import { DATA } from './data.mjs';
const here = (f) => new URL(f, import.meta.url); const { ...d } = DATA; d.places = d.places.map(({ ...p }) => p);
writeFileSync(here('hundred-years.html'), readFileSync(here('page.html'), 'utf8').replace('/*DATA*/', () => JSON.stringify(d).replace(/</g, '\\u003c')).replace('/*RULES*/', () => ['wide.mjs', 'epics.mjs', 'stories.mjs', 'rules.mjs'].map((f) => readFileSync(here(f), 'utf8').replace(/^import .*$/m, '').replace(/^export /gm, '')).join('\n')));
