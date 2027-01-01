// One century in which each ruler wants more, for crown.test.mjs. It sends back only what the test reads.
// node world/scripts/realms/reign.mjs <seed>
import { execFile } from 'node:child_process';
import { argv, execPath, stdout } from 'node:process';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deserialize, serialize } from 'node:v8';
import { alone, rulers } from '../shared/runs.mjs';
import { kings, shareOf } from './kings.mjs';

const play = (seed) => {
  const { food, events } = alone(seed, 100, ({ folk }) => { for (const { holder } of folk.seats) if (folk.all[holder]) folk.all[holder].ambition = 9; }, [rulers, kings]);
  return {
    grown: events.filter(({ what }) => what === 'a realm grows').map(({ year }) => year),
    crowns: events.filter(({ what }) => what === 'a crown'),
    shares: Object.values(food.kings).filter(({ crown }) => crown).map(({ lord }) => shareOf(food, lord)),
  };
};

// Plays the seed in a process of its own.
export async function reign(seed) {
  const { stdout: sent } = await promisify(execFile)(execPath, [fileURLToPath(import.meta.url), seed], { encoding: 'buffer', maxBuffer: Infinity });
  return deserialize(sent);
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) stdout.write(serialize(play(+argv[2])));
