// Counts the people in the crevices and the stones that they find, year by year.
// The calculations dig(), stones() and need() are in world/rust/food, which the border rust.mjs loads.
import { minesRules } from './rust.mjs';

// The people in the crevices: 5,000 Sorenai slaves, 2,300 free miners in 120 camps, and 700 war prisoners and criminals. Most prisoners
// are farmers of the losing side, from the wars around the Mere. About one of five is a criminal.
const WORKERS = 8000, FREE_MINERS = 2300, PRISONERS = 700;
const SORENAI = WORKERS - FREE_MINERS - PRISONERS;
// Years that a Sorenai slave lives in the crevices, and a prisoner in the mines. Prisoners do not know the walls, and 1 of 10 dies each year.
const [LIVES, PRISONER_LIVES] = [15, 10];
// Colored stones that one worker finds in a year. Anybody can find a stone.
const FINDS = 6.25;
// Sorenai caught in the first year, by 30 hunts with 25 hunters. It becomes less with each year.
export const CAUGHT = 300;
const FEWER_CAUGHT = 1 + -3 / 100;
// Prisoners and criminals that go to slave caravans in a normal year. Harder wars send more, to take the places of the Sorenai.
const [SOLD, MORE_SOLD] = [70, 1 + 9 / 100];
// The miners go deeper, and the easy stones become less.
const HARDER = 1 - 0.5 / 100;
// The lords do not sell more and more people for ever.
const MOST_SOLD = 4 * SOLD;
// Only the Sorenai see the strong stones well. A strong stone does the work of several weak ones, so without them a field needs this much more.
const MORE_NEED = 70 / 100;

// Stones in a year for all uses but the fields: water, amulets, altars, weapons and meat.
export const FOR_OTHER_USES = 8000;

export const firstMines = () => ({ sorenai: SORENAI, prisoners: PRISONERS, caught: CAUGHT, sold: SOLD, easy: 1 });

// dig(mines): one year later. Free miners take the empty places, so the number of workers stays the same.
// Rule: food 3.
export const { dig, stones, need } = minesRules([WORKERS, SORENAI, LIVES, PRISONER_LIVES, FINDS, FEWER_CAUGHT, MORE_SOLD, MOST_SOLD, HARDER, MORE_NEED]);
