// One history of the harvests, for stores.test.mjs. It sends back only what the test reads.
// node world/scripts/food/history.mjs <seed> <whether it goes on to the year 25: 1 or 0>
import { execFile } from 'node:child_process';
import { argv, execPath, stdout } from 'node:process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { years } from '../shared/runs.mjs';
import { harvest } from './food.mjs';

const hard = (events) => events.filter(({ what, region, miss }) => what === 'hunger' && region === 'Tranelle' && miss > 0.05).length;
const isLow = ({ lands }) => lands.filter(({ pays, store, full }) => pays && store < 0.6 * full).length >= 3;

const play = (seed, goesOn) => {
  const { luck, food, events } = years(seed, 12);
  const low = isLow(food);
  if (!goesOn) return { low };
  const early = hard(events.filter(({ year }) => year <= 8));
  for (let half = 0, now = food; half < 2 * 13; half++) { const end = harvest(now, luck); now = end.food; events.push(...end.events); }
  return { low, early, late: hard(events) };
};

// Plays the history in a process of its own.
export async function history(seed, goesOn) {
  const { stdout: sent } = await promisify(execFile)(execPath, [fileURLToPath(import.meta.url), seed, +goesOn], { encoding: 'buffer', maxBuffer: Infinity });
  return JSON.parse(sent);
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) stdout.write(JSON.stringify(play(+argv[2], +argv[3])));
