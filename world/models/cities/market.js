// The painted market stalls of the cities. stalls/stalls.js gives the shapes and the goods of each town.
// City.make() opens the market of its town, and then each call of stall() sets the next stall of that town.
import { stamp } from '../buildings/painted.js';
import { loadStalls, townStalls, merged, material, lampParts } from '../stalls/stalls.js';

await loadStalls();
const made = new Map();
let town, queue, next;
export function openMarket(name) { town = name; queue = null; next = 0 }

// a stall at x, z, inside on(). Its front looks toward +z before it turns by ry
export function stall(x, z, ry) {
  queue ??= townStalls(town, 40);
  const choice = queue[next++ % queue.length], key = JSON.stringify(choice);
  if (!made.has(key)) { const { geo, map } = merged(choice); made.set(key, [[geo, material(map)]]) }
  stamp(made.get(key), x, 0, z, ry);
}

// the oil lamp in a cage, with its lamp glass at x + .42
let light;
export const lamp = (x, z) => stamp(light ??= lampParts(), x, 0, z);
