// Counts the people in the crevices and the stones that they find, year by year.
// The rules are in world/rust/food, which the border rust.mjs loads.
import { firstMines, dig, stones, need } from './rust.mjs';

// Sorenai caught in the first year, by 30 hunts with 25 hunters. It becomes less with each year.
export const CAUGHT = 300;

export { firstMines, dig, stones, need };
