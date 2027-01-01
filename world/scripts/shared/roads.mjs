// The way between two places on the roads of the globe: how long it is, and which places stand on it.
import { readFileSync } from 'node:fs';
import { kilometers } from '../../../names/regions.mjs';

// How far a walker, an army, news and a raft come in 24 hours, with the rest and the sleep, in km. News is this fast only along a road
// with inns. A raft has the wind or a river.
export const FOOT = 30, ARMY = 20, NEWS = 50, RAFT = 60;

const land = (name) => JSON.parse(readFileSync(new URL(`../../../base/land/${name}.json`, import.meta.url), 'utf8'));
export const PLACES = land('places'), ROADS = land('roads'), VILLAGES = land('villages');
export const PLACE = Object.fromEntries(PLACES.map((place) => [place.n, place]));

// A boat or a small path is never straight.
const NO_ROAD = 1.3;
// Two roads meet where a fork of one lies so near to the other one, in km.
const FORK_IS_NEAR = 25;
// Two lines lie on one road when they are so near to each other, in km. globe/check.py uses the same value.
const TOGETHER = 8;

const links = {};
const link = (one, two, km) => { (links[one] ??= []).push([two, km]); (links[two] ??= []).push([one, km]); };
const at = ({ x, y }) => ({ longitude: x, latitude: y });
const point = ([x, y]) => ({ longitude: x, latitude: y });

// Each road as its stops, with the km from its start. A fork has no name, so its position is its name.
// Only the Sorenai know their own paths.
const roads = ROADS.filter(({ k }) => k !== 's').map(({ a, v, b, s, p }) => {
  const line = [{ km: 0, ...point(p[0]) }];
  p.slice(1).forEach((next, i) => line.push({ km: line[i].km + kilometers(point(p[i]), point(next)), ...point(next) }));
  // A road that starts with 'the fork' shares a part with another road. Its line is only its own part.
  if (v[0] === 'the fork') return { line, stops: [{ name: 'the fork', km: 0 }, ...[...v.slice(1), b].map((name) => stopOn(line, name))] };
  const whole = s.reduce((sum, km) => sum + km, 0), scale = whole / line.at(-1).km;
  for (const spot of line) spot.km *= scale;
  let km = 0;
  const stops = [a, ...v, b].map((name, i) => { km += i ? s[i - 1] : 0; return { name, km }; });
  return { line, stops };
});
const forks = roads.flatMap(({ line, stops }) => stops.filter(({ name }) => !PLACE[name]).map((stop) => {
  const spot = nearest(line, ({ km }) => Math.abs(km - stop.km));
  stop.name = `${spot.longitude} ${spot.latitude}`;
  return { ...stop, ...spot };
}));
// One degree of latitude is more than 55 km. So two spots with latitudes farther apart than this are never within so many km. This test is
// much quicker than the distance, and the roads have many thousands of spots.
const isLevel = (a, b, km) => Math.abs(a.latitude - b.latitude) < km / 55;
for (const road of roads) {
  const latitudes = road.line.map(({ latitude }) => latitude);
  [road.low, road.high] = [Math.min(...latitudes), Math.max(...latitudes)];
}
const isBeside = ({ low, high }, { latitude }, km) => latitude > low - km / 55 && latitude < high + km / 55;
// Two roads with no stop in common can still run together. They meet where they come together and where they part.
roads.forEach((one, i) => roads.slice(i + 1).forEach((two) => {
  if (one.stops.some(({ name }) => two.stops.some((stop) => stop.name === name))) return;
  const both = one.line.filter((a) => isBeside(two, a, TOGETHER) && two.line.some((b) => isLevel(a, b, TOGETHER) && kilometers(a, b) < TOGETHER));
  for (const spot of both.length ? [both[0], both.at(-1)] : []) forks.push({ ...spot, name: `${spot.longitude} ${spot.latitude}` });
}));
for (const road of roads) {
  const { line, stops } = road;
  for (const fork of forks.filter((one) => isBeside(road, one, FORK_IS_NEAR) && !stops.some((stop) => stop.name === one.name))) {
    const level = line.filter((one) => isLevel(one, fork, FORK_IS_NEAR));
    const spot = level.length && nearest(level, (one) => kilometers(one, fork));
    if (spot && kilometers(spot, fork) < FORK_IS_NEAR) stops.push({ name: fork.name, km: spot.km });
  }
  stops.sort((one, two) => one.km - two.km).slice(1).forEach(({ name, km }, i) => link(stops[i].name, name, km - stops[i].km));
}
function nearest(spots, far) {
  let best, least = Infinity;
  for (const spot of spots) {
    const now = far(spot);
    if (now < least) [best, least] = [spot, now];
  }
  return best;
}
// A line that does not come to its place ends on another road, as one more fork.
function stopOn(line, name) {
  const spot = nearest(line, (one) => kilometers(one, at(PLACE[name])));
  return kilometers(spot, at(PLACE[name])) < FORK_IS_NEAR ? { name, km: spot.km } : { name: 'the fork', km: line.at(-1).km };
}

// Islands, groves and the Sorenai have no road to the others. They reach the two nearest places that have one.
const joined = new Set(['Valmor']);
for (const place of joined) for (const [next] of links[place]) joined.add(next);
const onRoad = PLACES.filter(({ n }) => joined.has(n));
const noRoad = PLACES.filter(({ n }) => !joined.has(n));
for (const place of noRoad) {
  onRoad.map((other) => [other.n, kilometers(at(place), at(other)) * NO_ROAD]).sort((one, two) => one[1] - two[1])
    .slice(0, 2).forEach(([other, km]) => link(place.n, other, km));
}

// The world thinks that Grassaut is dead, and only its own people know the paths to it.
const ENDS = new Set([...noRoad.map(({ n }) => n), 'Grassaut']);
const known = {};
// The places that a search found, the nearest first.
function put(heap, one) {
  let i = heap.push(one) - 1;
  for (let up; i && heap[up = (i - 1) >> 1][0] > one[0]; i = up) heap[i] = heap[up];
  heap[i] = one;
}
function takeFirst(heap) {
  const first = heap[0], one = heap.pop();
  if (!heap.length) return first;
  let i = 0;
  for (let next; (next = 2 * i + 1) < heap.length; i = next) {
    if (heap[next + 1]?.[0] < heap[next][0]) next += 1;
    if (heap[next][0] >= one[0]) break;
    heap[i] = heap[next];
  }
  heap[i] = one;
  return first;
}
// All shortest ways that start at one place. Nobody travels through a place without a road.
function waysFrom(start) {
  if (known[start]) return known[start];
  const ways = { [start]: { km: 0, last: null } }, open = [[0, start]];
  while (open.length) {
    const [far, here] = takeFirst(open);
    if (far > ways[here].km || (here !== start && ENDS.has(here))) continue;
    for (const [next, km] of links[here]) {
      if (ways[next]?.km <= far + km) continue;
      ways[next] = { km: far + km, last: here };
      put(open, [far + km, next]);
    }
  }
  return (known[start] = ways);
}

// As a bird flies, for two places that no road connects.
export const straight = (one, two) => kilometers(at(PLACE[one]), at(PLACE[two]));

function throughOf(from, { last }) {
  const through = [];
  for (let place = last; place && place !== from; place = known[from][place].last) if (PLACE[place]) through.unshift(place);
  return through;
}

// The scripts ask for the same ways millions of times, and a Map finds them faster than the object of a search.
const asked = new Map();
export function way(from, to) {
  let of = asked.get(from);
  if (!of) asked.set(from, of = new Map());
  let answer = of.get(to);
  if (answer) return answer;
  const found = waysFrom(from)[to];
  if (!found) throw new Error(`No way goes from ${from} to ${to}`);
  // Most callers want only the km.
  answer = { km: Math.round(found.km), get through() { return found.through ??= throughOf(from, found); } };
  of.set(to, answer);
  return answer;
}

// The "cities" (a Map from a name to a number) that stand on the way from a place to each of the others, and how many km longer the best way around
// each of them is. Gives for each other place a list of [number, km]. The two ends do not count. Where no way goes around, the km are NO_WAY_AROUND.
export const NO_WAY_AROUND = 100000;
export function citiesOnTheWay(from, others, cities) {
  const ways = waysFrom(from), next = {}, lists = {}, around = new Map();
  for (const [name, { last }] of Object.entries(ways)) if (last) (next[last] ??= []).push(name);
  // Only the ways behind the city change. They start again from all places that the city does not cut off.
  const without = (city) => {
    const behind = new Set(), far = {}, open = [], todo = [...(next[city] ?? [])];
    for (const name of todo) { behind.add(name); todo.push(...(next[name] ?? [])); }
    const reach = (name, km) => { if (km < (far[name] ?? Infinity)) { far[name] = km; put(open, [km, name]); } };
    for (const name of behind) for (const [other, km] of links[name]) if (other !== city && ways[other] && !behind.has(other) && (other === from || !ENDS.has(other))) reach(name, ways[other].km + km);
    while (open.length) {
      const [km, here] = takeFirst(open);
      if (km > far[here] || ENDS.has(here)) continue;
      for (const [other, more] of links[here]) if (behind.has(other)) reach(other, km + more);
    }
    return far;
  };
  const before = (name) => {
    if (lists[name]) return lists[name];
    const here = ways[name].last;
    if (!here || here === from) return (lists[name] = []);
    return (lists[name] = cities.has(here) ? [...before(here), here] : before(here));
  };
  return others.map((name) => before(name).map((city) => {
    if (!around.has(city)) around.set(city, without(city));
    return [cities.get(city), Math.min(NO_WAY_AROUND, (around.get(city)[name] ?? Infinity) - ways[name].km)];
  }));
}

// The paths that only the Sorenai know. Gives the km between two places on them, and Infinity when no path joins the two.
const paths = {};
for (const { a, v, b, s } of ROADS.filter(({ k }) => k === 's')) {
  [a, ...v, b].slice(1).forEach((two, i) => {
    const one = [a, ...v, b][i];
    (paths[one] ??= {})[two] = (paths[two] ??= {})[one] = s[i];
  });
}
export function path(from, to, seen = [from]) {
  if (from === to) return 0;
  const next = Object.entries(paths[from] ?? {}).filter(([name]) => !seen.includes(name));
  return Math.min(Infinity, ...next.map(([name, km]) => km + path(name, to, [...seen, name])));
}
