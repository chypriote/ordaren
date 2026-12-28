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
const near = (line, [x, y]) => line.reduce((best, p, i) => { const km = far(p, [x, y]); return km < best.km ? { km, i } : best; }, { km: 1e9, i: 0 });
// All points of the drawn roads as one net. Roads join where two points lie near each other, so a way follows the roads also through a fork.
const net = LINES.filter(({ k }) => k !== 's').flatMap(({ p }, road) => p.map((at, i) => ({ at, road, i, to: [] })));
const cells = Map.groupBy(net, ({ at: [x, y] }) => `${Math.floor(x)} ${Math.floor(y)}`);
net.forEach((one, n) => {
  one.n = n;
  if (net[n + 1]?.road === one.road) { const km = far(one.at, net[n + 1].at); one.to.push([n + 1, km]); net[n + 1].to.push([n, km]); }
});
for (const one of net) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const two of cells.get(`${Math.floor(one.at[0]) + dx} ${Math.floor(one.at[1]) + dy}`) ?? []) if (two.road !== one.road) { const km = far(one.at, two.at); if (km < 25) one.to.push([two.n, km + 1]); }
const known = new Map();
function walk(from, to) {
  if (known.has(`${from} ${to}`)) return known.get(`${from} ${to}`);
  const ends = [from, to].map((name) => [PLACE[name].x, PLACE[name].y]), [start, goal] = ends.map((at) => near(net.map((one) => one.at), at).i);
  const best = new Map([[start, 0]]), before = new Map(), heap = [[0, start]];
  const push = (item) => { let i = heap.push(item) - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up; } };
  const pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; let i = 0; for (;;) { let small = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k][0] < heap[small][0]) small = k; if (small === i) break; [heap[i], heap[small]] = [heap[small], heap[i]]; i = small; } } return top; };
  while (heap.length) {
    const [km, here] = pop();
    if (here === goal) break;
    if (km > best.get(here)) continue;
    for (const [next, more] of net[here].to) if (km + more < (best.get(next) ?? 1e9)) { best.set(next, km + more); before.set(next, here); push([km + more, next]); }
  }
  const line = [];
  if (best.has(goal)) for (let at = goal; at !== undefined; at = before.get(at)) line.unshift(net[at].at);
  const found = [ends[0], ...line, ends[1]];
  known.set(`${from} ${to}`, found);
  return found;
}
const thin = (line) => line.filter((p, i, all) => i % 4 === 0 || i === all.length - 1).map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]);
const line = (stops) => thin(stops.slice(1).flatMap((to, i) => walk(stops[i], to)));
// A road of the list keeps its own line when the globe draws it from one end to the other.
const own = ({ from, to, stops }) => {
  const drawn = LINES.find(({ a, b, v, p }) => p.length > 10 && ((a === from && b === to) || (a === to && b === from)) && stops.slice(1, -1).every((stop) => v.includes(stop)) && [from, to].every((name) => near(p, [PLACE[name].x, PLACE[name].y]).km < 40));
  return drawn ? thin(drawn.a === from ? drawn.p : [...drawn.p].reverse()) : line(stops);
};
const roads = ROADS.map((road) => ({ ...road, kms: road.stops.map((stop, i) => (i ? way(road.stops[i - 1], stop).km : 0)).reduce((all, km) => [...all, (all.at(-1) ?? 0) + km], []), line: own(road) }));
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
const json = JSON.stringify({ seed, first, year: 1041 + first / 2, half: HALF, places, roads: roads.map(({ road, from, to, km, river, ways, stops, kms, line }) => ({ road, from, to, km, river, ways, stops, kms, line })), events, walks: walks.flat() });
writeFileSync(new URL('page/days.json', import.meta.url), json);
console.log(events.length, 'events', walks.length, 'journeys', Math.round(json.length / 1024), 'KB'); for (const e of events) console.log(Math.floor(e.start / 96 + 1), e.what, '|', e.told);
