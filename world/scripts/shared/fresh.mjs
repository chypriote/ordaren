// Makes a story less likely when it happened a short time ago, and more likely when nobody has seen it for a long time.
import { more } from './scales.mjs';

// After so many years, a story is as likely as its own rule says. Later, it is up to two times as likely.
const IN_THE_WORLD = 8;
// The same story in the same town comes again after about a generation.
const IN_THE_TOWN = 25;

// From 0 to 2. "food.memory" (causes.mjs) keeps the last event of each kind, for the world and for each name.
// Rule: century 9.
export function fresh({ memory = {}, year }, what, town) {
  const since = (name) => { const last = memory[`${what}|${name}`]; return last && year - last[1] + 1; };
  return 2 * more(since('') ?? Math.max(year, IN_THE_WORLD), IN_THE_WORLD, 2) * (town && since(town) ? more(since(town), IN_THE_TOWN, 2) : 1);
}
