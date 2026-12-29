// Counts the people in the crevices and the stones that they find, year by year.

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
// Only the Sorenai see the strong stones well. A strong stone does the work of several weak ones, so without them a field needs more.
export const need = ({ sorenai }) => 1 + 70 / 100 * Math.max(0, 1 - sorenai / SORENAI);
