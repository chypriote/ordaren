// PROTOTYPE. node export.mjs seed half: writes page/days.json, one year from this half on.
import { readFileSync, writeFileSync } from 'node:fs';
import { TELLS, TOLD } from '../../../world/scripts/century/century.mjs';
import { PLACE, way } from '../../../world/scripts/shared/roads.mjs';
import { kilometers } from '../../../names/regions.mjs';
import { HALF, newsAt, ROADS } from './days.mjs';
import { run } from './run.mjs';
const [seed = 2, first = 172] = process.argv.slice(2).map(Number), zero = first * HALF;
const { ROADS: LINES } = new Function(`${readFileSync(new URL('../../../globe/page/data.js', import.meta.url), 'utf8')}; return { ROADS };`)();
const far = ([a, b], [c, d]) => kilometers({ longitude: a, latitude: b }, { longitude: c, latitude: d });
const near = (line, name) => line.reduce((best, p, i) => { const km = far(p, [PLACE[name].x, PLACE[name].y]); return km < best.km ? { km, i } : best; }, { km: 1e9, i: 0 });
// The way on the map: along the drawn roads where one joins two stops, and straight elsewhere.
function line(stops) {
  return stops.slice(1).flatMap((to, i) => {
    const from = stops[i];
    const best = LINES.map(({ p }) => ({ p, a: near(p, from), b: near(p, to) })).filter(({ a, b }) => a.km < 30 && b.km < 30).sort((x, y) => Math.abs(x.a.i - x.b.i) - Math.abs(y.a.i - y.b.i))[0];
    if (!best) return [[PLACE[from].x, PLACE[from].y], [PLACE[to].x, PLACE[to].y]];
    const cut = best.p.slice(Math.min(best.a.i, best.b.i), Math.max(best.a.i, best.b.i) + 1);
    return best.a.i > best.b.i ? cut.reverse() : cut;
  }).filter((p, i, all) => i % 4 === 0 || i === all.length - 1).map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]);
}
const roads = ROADS.map((road) => ({ ...road, kms: road.stops.map((stop, i) => (i ? way(road.stops[i - 1], stop).km : 0)).reduce((all, km) => [...all, (all.at(-1) ?? 0) + km], []), line: line(road.stops) }));
const small = {
  raid: (e) => TOLD.raid(e), attack: (e) => TOLD.attack(e), rising: (e) => TOLD.rising(e),
  hunger: (e) => `${e.land} has too little grain until the next harvest. About ${Math.max(10, Math.round(e.dead / 10) * 10).toLocaleString('en')} people die. Why: ${e.why}.`,
  shares: (e) => `${e.ruler || `The council of ${e.land}`} sends grain to ${e.to}.`, keeps: (e) => `${e.ruler || `The council of ${e.land}`} keeps the grain, and ${e.to} gets nothing.`,
  'a marriage': (e) => `${e.names.who} of ${e.land} marries ${e.names.with} of ${e.other}.`, 'an election': (e) => `${e.land} votes, and ${e.names.who} wins.`, 'a sickness in a town': (e) => `A sickness goes through ${e.land}.`,
};
small['towns leave a realm'] = (e) => `${e.towns.join(' and ')} no longer obeys ${e.land}.`;
small['a realm grows'] = (e) => `${e.names.who} of ${e.land} wants ${e.other}, and ${e.won ? 'takes it' : 'loses'}.`;
const events = [], walks = [];
run(seed, (first + 2) / 2, ({ half, events: list, walks: all }) => {
  if (half < first - 1) return;
  for (const e of list) {
    if (e.end <= zero || !e.steps.length) continue;
    const told = (TELLS[e.what] && TELLS[e.what](e.rule)) || small[e.what]?.(e) || (e.names?.before ? `${e.names.before} is dead, and ${e.names.who} is now ${e.title ? e.title.replace(/^./, (l) => l.toLowerCase()) : 'the next one'}.` : `${e.land}: ${e.what}.`);
    const steps = e.steps.map(({ start, end, place, from, to, between, part, text, ...more }) => {
      const stops = from && to ? [from, ...way(from, to).through, to] : between ? [between[0], ...way(...between).through, between[1]] : null;
      return { start: start - zero, end: end - zero, place, text, ...more, ...(stops ? { line: line(stops), part: part ?? (between ? [0.5, 0.5] : [0, 1]), from, to } : {}) };
    });
    const big = Boolean((TELLS[e.what] && TELLS[e.what](e.rule)) || ['attack', 'rising', 'hunger'].includes(e.what));
    events.push({ what: e.what, land: e.land, big, told, start: e.start - zero, end: e.end - zero, place: e.place, steps, news: big ? Object.fromEntries(Object.keys(PLACE).filter((name) => PLACE[name].t !== 'soren').map((name) => [name, newsAt(e, name) - zero])) : null });
  }
  for (const w of all()) if (w.there > zero) walks.push([w.road * 2 + w.back, w.kind, w.leaves - zero, w.robbed ? w.robbed - zero : 0]);
});
const places = Object.values(PLACE).filter(({ t }) => t !== 'soren').map(({ n, x, y, m, t }) => [n, x, y, m ?? 0, t]);
const json = JSON.stringify({ seed, first, year: 1041 + first / 2, half: HALF, places, roads: roads.map(({ road, from, to, km, raft, stops, kms, line }) => ({ road, from, to, km, raft, stops, kms, line })), events, walks: walks.flat() });
writeFileSync(new URL('page/days.json', import.meta.url), json);
console.log(events.length, 'events', walks.length, 'journeys', Math.round(json.length / 1024), 'KB'); for (const e of events) console.log(Math.floor(e.start / 96 + 1), e.what, '|', e.told);
