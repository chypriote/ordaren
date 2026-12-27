// The secrets of the first day about roads, wells, coins, slave hunts and grain. Each one comes out one day, or its people take it with them.
import { feel } from '../food/hunger.mjs';
import { change, isAlive } from '../people/people.mjs';
import { flees, seatOfTown } from '../people/seats.mjs';

const holds = (folk, id) => folk.seats.find(({ holder }) => holder === id);

// "who" is somebody from the list of people. "comes" gives the event, or null when it is not the time.
const SECRETS = {
  // The count of Vassarn pays a mason to make the stone bridge of Foscar weak.
  bridge: { who: '6', chance: 0.08, comes(food, count, luck) {
    const falls = luck.happens(0.6);
    feel(food, 'Vassarn', 'Foscar', falls ? 3 : 2);
    if (falls) food.passes *= 0.85;
    return { what: 'the bridge of Foscar', land: 'Vassarn', other: 'Foscar', falls };
  } },
  // The heir of Timpoz warns the Sorenai before each slave hunt. As the count, he can stop the hunts.
  hunts: { who: '47', chance: 0.02, always: ({ folk }) => seatOfTown(folk, 'Timpoz').holder === '47', comes(food, heir, luck) {
    const seat = seatOfTown(food.folk, 'Timpoz');
    const rules = seat.holder === heir.id;
    // The hunters have more fighters than the town.
    const leave = rules && luck.happens(0.1 * heir.courage);
    if (leave) food.mines.caught *= 0.5;
    if (!rules) flees(food.folk, heir, seat);
    return { what: 'the slave hunts', land: 'Timpoz', rules, leave };
  } },
  // Somebody from Cadorle, who lives in Gadolz, says which wells are poisoned.
  wells: { who: '173', chance: 0.06, comes(food, one, luck) {
    feel(food, 'Cadorle', 'Gadolz', 3);
    return { what: 'the poisoned wells', land: 'Gadolz', other: 'Cadorle', saved: luck.happens(0.5) };
  } },
  // The ruler of Permol keeps a part of the metal for the coins.
  coins: { who: '160', chance: 0.05, rules: true, comes(food, ruler, luck) {
    feel(food, 'Solvano', 'Permol', 2);
    const pays = luck.happens(0.08 * ruler.cleverness);
    if (!pays) flees(food.folk, ruler, holds(food.folk, ruler.id));
    return { what: 'the thin coins', land: 'Permol', other: 'Solvano', pays };
  } },
  // The keeper of the gate of Luscet pays the robbers of Mespont, and the other three families do not know it.
  robbers: { who: '125', chance: 0.06, comes(food, keeper) {
    feel(food, 'Benarve', 'Luscet', 2);
    const seat = holds(food.folk, keeper.id);
    if (seat) flees(food.folk, keeper, seat);
    return { what: 'the robbers of Mespont', land: 'Luscet', other: 'Benarve', falls: Boolean(seat) };
  } },
  // The heir of the grain office of Durrive gives grain to hungry villages at night.
  grain: { who: '208', chance: 0.04, comes(food, heir) {
    const land = food.lands.find(({ name }) => name === 'Durrive');
    land.obeys += 1.5;
    change(food.folk, heir, 'courage', 1, 'Said aloud who gave the grain');
    return { what: 'grain at night', land: 'Durrive', hungry: Boolean(land.hungry) };
  } },
};

export const firstSecrets = () => Object.keys(SECRETS);

// Rule: orders 18.
export function secretsYear(food, luck, tell) {
  if (food.year < 3) return;
  food.secrets = food.secrets.filter((name) => {
    const { who, chance, always, rules, comes } = SECRETS[name];
    const one = food.folk.all[who];
    if (!isAlive(one) || one.fled || (rules && !holds(food.folk, who))) return false;
    if (!always?.(food) && !luck.happens(chance)) return true;
    tell({ who, ...comes(food, one, luck) });
    return false;
  });
}
