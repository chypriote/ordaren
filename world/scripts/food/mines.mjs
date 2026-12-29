// Counts the people in the crevices and the stones that they find, year by year.
// The calculations dig(), stones() and need() are in world/rust/food, which the border rust.mjs loads.
import { dig, stones, need } from './rust.mjs';

// The people in the crevices: 5,000 Sorenai slaves, 2,300 free miners in 120 camps, and 700 war prisoners and criminals.
const WORKERS = 8000, FREE_MINERS = 2300, PRISONERS = 700;
const SORENAI = WORKERS - FREE_MINERS - PRISONERS;

// Sorenai caught in the first year, by 30 hunts with 25 hunters. It becomes less with each year.
export const CAUGHT = 300;

// Prisoners and criminals that go to slave caravans in a normal year.
const SOLD = 70;

export function firstMines() {
  return { sorenai: SORENAI, prisoners: PRISONERS, caught: CAUGHT, sold: SOLD, easy: 1 };
}

// One year later. Free miners take the empty places, so the number of workers stays the same.
// Rule: food 3.
export { dig };

export { stones, need };
