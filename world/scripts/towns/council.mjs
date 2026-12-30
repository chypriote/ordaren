// Decides when the council of a town takes the seat away from the mayor.
import { election, flees, seatOfTown } from '../people/seats.mjs';
import { fresh } from '../shared/fresh.mjs';
import { less, more } from '../shared/scales.mjs';

const AGAINST = 0.012, TAKES_TOO_MUCH = 7, KEEPS_THE_RULE = 5;
// The mayor breaks a rule, and the council says no. The mayor goes, or closes the hall with fighters.
// Rule: towns 14.
export function council(food, lands, luck, tell) {
  for (const land of lands) {
    const seat = land.ruler?.id && seatOfTown(food.folk, land.name);
    if (!seat || seat.how !== 'election' || food.kings[land.name]?.crown) continue;
    const { ambition, loyalty, courage } = land.ruler, own = luck.at('council', land.name);
    if (!own.happens(AGAINST * more(ambition, TAKES_TOO_MUCH, 6) * less(loyalty, KEEPS_THE_RULE, 6) * fresh(food, 'a mayor against the council', land.name))) continue;
    const before = food.folk.all[seat.holder], closes = own.happens(courage / 20);
    if (closes) {
      // Nobody asks the council anymore.
      seat.how = 'first child';
      land.obeys = Math.max(1, land.obeys - 2);
    } else {
      flees(food.folk, before, seat);
      election(food.folk, seat, own.at('vote'), () => {});
    }
    tell({ what: 'a mayor against the council', land: land.name, before: before.id, who: seat.holder, closes });
  }
}
