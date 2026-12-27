// Decides what happens with the people whom the winner of a battle catches: a ransom, a walk home, or the mines in the crevices.
import { firstDay } from '../shared/lists.mjs';
import { quarrel } from '../food/hunger.mjs';
import { isAdult } from '../people/people.mjs';
import { flees, heirs, leads, sit, WEAK_YEARS } from '../people/seats.mjs';

const COINS = Object.fromEntries(firstDay('places').map((row) => [row.place, +row.coins_in_grams_of_astrel]));
// In a short war between two towns without a quarrel, the ransom is this part of the coins of the loser. Nobody can pay more than MOST.
const SHARE = 0.12, MOST = 0.8;
const HUNGRY = 0.6;
// After so many years without a fight, the next war is a new one.
const PEACE = 10;
// The reasons that the chronicle gives for a dear ransom.
const LONG = 5, HATES = 8, RICHER = 2;
// Who has as much ambition as loyalty is already in danger.
const LIKES_THE_SEAT = 0.2;
const BUYS = 0.09, CARAVAN_IS_FIRST = 0.3, MOST_AT_ONE_TIME = 200;

const pair = (one, two) => [one, two].sort().join(' and ');
// Two towns fight. This keeps the year when their war began.
export function fought(food, one, two) {
  const war = food.fought[pair(one, two)];
  food.fought[pair(one, two)] = { since: war && food.year - war.last <= PEACE ? war.since : food.year, last: food.year };
}

// The coins of a town and of all towns that obey it. Fewer people pay less, and hungry people pay for bread first.
const wealth = ({ lands }, town) => lands.filter(({ name, holder }) => name === town || holder === town)
  .reduce((all, { name, people, atFirst, hungry }) => all + (COINS[name] ?? 0) * people / atFirst * (hungry ? HUNGRY : 1), 0);

// Hate and a long war make a ransom dear. A rich winner can wait for more, and a poor one takes what it gets now.
// Rule: war 23.
export function ransomOf(food, winner, loser) {
  const [has, pays] = [winner, loser].map((town) => wealth(food, town));
  const years = food.year - (food.fought[pair(winner, loser)]?.since ?? food.year);
  const share = SHARE * (0.5 + 0.15 * quarrel(food, winner, loser)) * Math.min(2, 1 + 0.05 * years) * Math.min(1.5, Math.max(0.7, Math.sqrt((has || pays) / pays)));
  return { grams: Math.round(pays * Math.min(MOST, share) / 1000) * 1000, years, weight: Math.min(MOST, share), gain: has ? pays * Math.min(MOST, share) / has : 0, richer: has / pays };
}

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
  // The coins pay the next war of the winner, and are missing in the war of the loser.
  const { grams, years, weight, gain, richer } = ransomOf(food, winner, loser);
  const [soon, later] = [Math.max(1, Math.round(4 - 10 * gain)), Math.round(2 + 12 * weight)].map((rest) => year + rest);
  if (wins) wins.tired = Math.min(wins.tired, soon);
  loses.tired = Math.max(loses.tired, later);
  if (kings[winner]) kings[winner].rest = Math.min(kings[winner].rest, soon);
  if (kings[loser]) kings[loser].rest = Math.max(kings[loser].rest, later);
  const why = years >= LONG ? 'the war is long' : quarrel(food, winner, loser) >= HATES ? 'the hate is old' : richer >= RICHER ? `${winner} is rich and can wait` : null;
  tell({ what: 'a ransom', ...about, grams, years, weight, why, city: seat.how === 'election' });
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
