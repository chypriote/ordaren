// Counts the people in the crevices and the stones that they find, year by year.
import { rate } from '../shared/lists.mjs';

const WORKERS = rate('People who work in the crevices');
const PRISONERS = rate('War prisoners and criminals in the mines');
const SORENAI = WORKERS - rate('Free miners') - PRISONERS;
const [LIVES, PRISONER_LIVES] = [rate('Years that a Sorenai slave lives in the crevices'), rate('Years that a war prisoner or criminal lives in the mines')];
const FINDS = rate('Colored stones that one worker finds');
const [CAUGHT, FEWER_CAUGHT] = [rate('Sorenai caught in the first year'), 1 + rate('Sorenai caught, change') / 100];
const [SOLD, MORE_SOLD] = [rate('War prisoners and criminals sold to slave caravans'), 1 + rate('War prisoners and criminals sold, change') / 100];
const HARDER = 1 - rate('Easy stones lost') / 100;
// The lords do not sell more and more people for ever.
const MOST_SOLD = 4 * SOLD;

export const firstMines = () => ({ sorenai: SORENAI, prisoners: PRISONERS, caught: CAUGHT, sold: SOLD, easy: 1 });

// One year later. Free miners take the empty places, so the number of workers stays the same.
// Rule: food 3.
export function dig(mines) {
  return {
    sorenai: mines.sorenai * (1 - 1 / LIVES) + mines.caught,
    prisoners: mines.prisoners * (1 - 1 / PRISONER_LIVES) + mines.sold,
    caught: mines.caught * FEWER_CAUGHT,
    sold: Math.min(MOST_SOLD, mines.sold * MORE_SOLD),
    easy: mines.easy * HARDER,
  };
}

export const stones = ({ easy }) => WORKERS * FINDS * easy;
// Only the Sorenai see the strong stones well. Without strong stones, a field needs more of them.
export const need = ({ sorenai }) => 1 + rate('More stones that the fields need when nobody finds strong stones') / 100 * Math.max(0, 1 - sorenai / SORENAI);
