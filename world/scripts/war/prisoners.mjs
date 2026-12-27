// Decides what happens with the people whom the winner of a battle catches: a ransom, a walk home, or the mines in the crevices.
import { firstDay } from '../shared/lists.mjs';
import { isAdult } from '../people/people.mjs';
import { flees, heirs, leads, sit, WEAK_YEARS } from '../people/seats.mjs';

const price = (what) => +firstDay('prices').find((row) => row.what === what).in_grams_of_astrel;
const DUKE = price('Ransom of a duke'), COUNT = price('Ransom of a count or an heir');
// The money of a ransom pays the next war of the winner, and is missing in the war of the loser.
const SOON = 2, LATER = 6;
// Who has as much ambition as loyalty is already in danger.
const LIKES_THE_SEAT = 0.2;
const BUYS = 0.09, CARAVAN_IS_FIRST = 0.3, MOST_AT_ONE_TIME = 200;

// What a battle leaves for this script.
export const caughtIn = ({ winner, loser, leader, sides }) => ({ winner, loser, leader, farmers: sides.find(({ name }) => name === loser).caught });

// The leader of the losing side. The family pays, or the heir likes the empty seat.
// Rule: war 23.
function ransom(food, { winner, loser }, luck, tell) {
  const { folk, lands, kings, year } = food;
  const one = leads(folk, loser);
  const seat = folk.seats.find(({ land, holder }) => land === loser && holder === one?.id);
  if (!seat) return;
  const about = { land: loser, other: winner, title: seat.title, who: one.id };
  // The first heir is often a child, but a brother or a sister of the ruler can want the seat too.
  const wants = (heir) => heir.ambition - heir.loyalty;
  const [heir] = seat.how.startsWith('first') ? heirs(folk, seat).filter((other) => isAdult(folk, other)).sort((a, b) => wants(b) - wants(a)) : [];
  if (heir && luck.happens(Math.min(0.9, LIKES_THE_SEAT * Math.max(0, 1 + wants(heir))))) {
    flees(folk, one, seat);
    // Years later, this enemy helps the prisoner to come back.
    folk.claims.at(-1).helper = winner;
    const both = sit(folk, seat, heir);
    seat.weak = folk.year + WEAK_YEARS;
    tell({ what: 'nobody pays the ransom', ...about, heir: heir.id });
    return both && tell(both);
  }
  const [wins, loses] = [winner, loser].map((town) => lands.find(({ name }) => name === town));
  if (wins) wins.tired = Math.min(wins.tired, year + SOON);
  loses.tired = Math.max(loses.tired, year + LATER);
  if (kings[winner]) kings[winner].rest = Math.min(kings[winner].rest, year + SOON);
  if (kings[loser]) kings[loser].rest = Math.max(kings[loser].rest, year + LATER);
  tell({ what: 'a ransom', ...about, grams: seat.title.startsWith('duke') ? DUKE : COUNT, city: seat.how === 'election' });
}

// Farmers have no fixed price. Their own lord buys them back, or they go to the mines.
// Rule: war 24.
function farmers(food, { winner, loser, farmers: many }, luck, tell) {
  const land = food.lands.find(({ name }) => name === loser);
  const first = luck.happens(CARAVAN_IS_FIRST);
  if (!first && luck.happens(BUYS * land.ruler.loyalty)) { land.obeys = Math.min(9, land.obeys + 0.3); return; }
  const sold = Math.min(MOST_AT_ONE_TIME, many);
  food.mines.prisoners += sold;
  land.people -= sold;
  if (!first) land.obeys = Math.max(1, land.obeys - 0.3);
  tell({ what: 'prisoners go to the mines', land: winner, other: loser, sold, first });
}

// "taken" says that the winner rules the town of the loser now, so all of its people go home.
export function prisoners(food, caught, taken, luck, tell) {
  if (taken || !food.lands.some(({ name, ruler }) => name === caught.loser && ruler)) return;
  if (caught.farmers) farmers(food, caught, luck, tell);
  if (caught.leader?.fate === 'is caught') ransom(food, caught, luck, tell);
}
