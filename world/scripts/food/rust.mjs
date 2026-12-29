// The border to world/rust/food, which holds the harvest, mines and village rules.
// Each script gives its numbers one time, so no number of the world is in Rust. They stay on the board.
import { readFileSync } from 'node:fs';

// A browser can load the file in another way here.
function load() {
  const wasm = new WebAssembly.Instance(
    new WebAssembly.Module(readFileSync(new URL('./food.wasm', import.meta.url))),
    {}
  ).exports;
  return wasm;
}

let wasm;
function getWasm() {
  if (!wasm) wasm = load();
  return wasm;
}

// The board is a Float64Array of 256 numbers in the WASM memory.
// board() returns a pointer (byte offset) to it.
function boardView() {
  const w = getWasm();
  const ptr = w.board();
  return new Float64Array(w.memory.buffer, ptr, 256);
}

function write(values, from = 0) {
  const board = boardView();
  for (let i = 0; i < values.length; i++) board[from + i] = values[i];
}

function read(place, length) {
  const board = boardView();
  return Array.from(board.subarray(place, place + length));
}

// The places of the numbers on the board, the same as in world/rust/food/src/lib.rs. A call uses the places below 100.
const HARVEST = 100, MINES = 110, VILLAGE = 130;

// numbers: with, without, most hands, war.
export function harvestRules(numbers) {
  write(numbers, HARVEST);
  return {
    soil: (stones) => getWasm().soil(stones),
    grain: ({ fields, stones = 1, hands = 1, war = false }, sky) => getWasm().grain(fields, stones, hands, war ? 1 : 0, sky),
  };
}

// numbers: workers, sorenai, lives, prisoner lives, finds, fewer caught, more sold, most sold, harder, more need.
export function minesRules(numbers) {
  write(numbers, MINES);
  return {
    dig(mines) {
      write([mines.sorenai, mines.prisoners, mines.caught, mines.sold, mines.easy]);
      getWasm().dig();
      const [sorenai, prisoners, caught, sold, easy] = read(10, 5);
      return { sorenai, prisoners, caught, sold, easy };
    },
    stones(mines) {
      write([mines.easy]);
      return getWasm().stones();
    },
    need(mines) {
      write([mines.sorenai]);
      return getWasm().need();
    },
  };
}

// numbers: days, days until the next harvest, eats.
export function villageRules(numbers) {
  write(numbers, VILLAGE);
  return {
    reserve(days, people, fields = 1) {
      write([days, people, fields]);
      return getWasm().reserve();
    },
  };
}
