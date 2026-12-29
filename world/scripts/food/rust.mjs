// The border to world/rust/food, which holds the harvest, mines and village rules.
// JavaScript gives all numbers one time, so no rate of the world is here.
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

// --- Harvest rules (world/scripts/food/harvest.mjs) ---

// Rule: food 1. 1 is a normal harvest. The first 10 years are mild.
export function weather(year, luck) {
  return getWasm().weather(year, luck.seed >>> 0);
}

// The part of a normal harvest that tired soil gives. "stones" is the part of its need that it gets.
export function soil(stones) {
  return getWasm().soil(stones);
}

// hands: the people of today for each person of the first day. More people break new ground, but slowly.
// Rule: food 2.
export function grain({ fields, stones = 1, hands = 1, war = false }, sky) {
  return getWasm().grain(fields, stones, hands, war ? 1 : 0, sky);
}

// --- Mines rules (world/scripts/food/mines.mjs) ---

export function firstMines() {
  const w = getWasm();
  w.first_mines();
  const [sorenai, prisoners, caught, sold, easy] = read(0, 5);
  return { sorenai, prisoners, caught, sold, easy };
}

// One year later. Free miners take the empty places, so the number of workers stays the same.
// Rule: food 3.
export function dig(mines) {
  const w = getWasm();
  write([mines.sorenai, mines.prisoners, mines.caught, mines.sold, mines.easy], 0);
  w.dig();
  const [sorenai, prisoners, caught, sold, easy] = read(10, 5);
  return { sorenai, prisoners, caught, sold, easy };
}

export function stones(mines) {
  const w = getWasm();
  write([mines.easy], 0);
  return w.stones();
}

// Only the Sorenai see the strong stones well. A strong stone does the work of several weak ones, so without them a field needs more.
export function need(mines) {
  const w = getWasm();
  write([mines.sorenai], 0);
  return w.need();
}

// --- Village rules (world/scripts/food/village.mjs) ---

// What a person eats in a day, in kg of grain: 280 kg in a year.
export const FOOD = 0.7;
export const DAYS = 400;
export const EATS = FOOD * DAYS / 1000;

// What a person who pulls a cart eats in a day, in kg of grain.
export const PULLER_EATS = 0.8;
export const LOAD = 250;

// Births and deaths for 1,000 people in a year, without hunger, war or a great sickness.
export const BIRTHS = 37;
export const DEATHS = 36;

// Of each 10 of 100 food that is missing in a year, this part of the people dies, and this part leaves.
export const DIE = 0.1;
export const LEAVE = 0.3;

// Of the people who leave because of hunger, this part becomes bandits.
export const BANDITS = 0.05;

// A store right after a harvest. Who lives from fields eats a part of it until the next harvest, 200 days later. The rest is a reserve.
export function reserve(days, people, fields = 1) {
  const w = getWasm();
  write([days, people, fields], 0);
  return w.reserve();
}
