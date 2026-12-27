// PROTOTYPE. node look.mjs [seed] [years]: how well do the events of a century fit into their half of the year?
import { run } from './run.mjs';
import { LONG } from './days.mjs';
const [seed = 1, years = 100] = process.argv.slice(2).map(Number);
let n = 0, steps = 0, late = {}, waited = {}, walks = 0, noPlace = {}, longest = [], best = [];
run(seed, years, ({ half, events, walks: w, start }) => {
  n += events.length; if (half % 40 === 10) walks += w().length;
  for (const e of events) { steps += e.steps.length; if (e.late) late[e.what] = (late[e.what] ?? 0) + 1; if (e.waited) waited[e.what] = (waited[e.what] ?? 0) + 1; if (!e.place && !/bad harvest/.test(e.what)) noPlace[e.what] = (noPlace[e.what] ?? 0) + 1; longest.push([e.end - e.start, `${e.what} ${e.land} ${e.other ?? e.to ?? ''} ${e.from ?? ''}`, half]); }
  const kinds = new Set(events.map((e) => e.what)); best.push([half, kinds.size, events.length, events.filter((e) => e.what === 'attack').map((e) => `${e.who}>${e.land}:${e.fights.how}${e.fights.then ? '/' + e.fights.then.how : ''}`).join(' ')]);
});
longest.sort((a, b) => b[0] - a[0]);
console.log({ seed, n, steps, perYear: n / years, late, waited, noPlace }, 'walks', walks);
console.log(longest.slice(0, 8).map(([h, w, y]) => `${(h / 24).toFixed(0)} days ${w} half ${y}`));
console.log(best.filter((b) => b[3]).map((b) => b.join(' ')).join('\n'));
