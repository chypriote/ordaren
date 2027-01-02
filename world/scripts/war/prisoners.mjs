// Decides what happens with the people whom the winner of a battle catches: a ransom, a walk home, or the mines in the crevices.
import { firstDay } from '../shared/lists.mjs';
import { quarrel } from '../food/hunger.mjs';
import { isAdult } from '../people/people.mjs';
import { coinsInside, coinsOf, crevicesOf, moves } from '../trade/chest.mjs';
import { owes } from './pay.mjs';
import { flees, heirs, leads, sit, WEAK_YEARS } from '../people/seats.mjs';

const towns = Object.fromEntries(firstDay('places').map((row) => [row.place, { coins: +row.coins_in_grams_of_astrel, fighters: +row.fighters_in_a_war }]));
const price = (what) => +firstDay('prices').find((row) => row.what.startsWith(what)).in_grams_of_astrel;
const DUKE = price('Ransom of a duke'), COUNT = price('Ransom of a count'), PRISONER = price('War prisoner without ransom');
// With so many coins for each fighter, a town can pay for a war.
const PAYS_A_WAR = 20;
const HUNGRY = 0.6;
// After so many years without a fight, the next war is a new one.
const PEACE = 10;
// Each year of war makes a ransom dearer, but the first years count more than the later ones: a quarter more after 5 years, half after 20.
const EACH_YEAR = 0.112;
// Farmers who fight are paid and fed, so each year of war also takes money from the chest.
const WAR_COSTS = 0.06;
// The reasons that the chronicle gives.
const LONG = 5, HATES = 8, NEEDS = 0.5;
// Who has as much ambition as loyalty is already in danger.
const LIKES_THE_SEAT = 0.2;
const BUYS = 0.09, CARAVAN_IS_FIRST = 0.5, SAME_PROVINCE = 0.25, MOST_AT_ONE_TIME = 200;

const pair = (one, two) => [one, two].sort().join(' and ');
// Two towns fight. This keeps the year when their war began.
export function fought(food, one, two) {
  const war = food.fought[pair(one, two)];
  food.fought[pair(one, two)] = { since: war && food.year - war.last <= PEACE ? war.since : food.year, last: food.year };
}

// The coins of a town and of all towns that obey it. Hungry people pay for bread first.
const wealth = ({ lands }, town) => lands.filter(({ name, holder }) => name === town || holder === town)
  .reduce((all, land) => all + coinsOf(land) * (land.hungry ? HUNGRY : 1), 0);

// How much a town needs money, from 0 to 1: it has few coins for many fighters, or it is hungry.
export function poverty(food, town) {
  const { coins: first = 0, fighters = 1 } = towns[town] ?? {};
  const land = food.lands.find(({ name }) => name === town);
  const coins = land ? coinsInside(land) : first, hungry = land?.hungry;
  return 0.1 + 0.2 * Math.min(2.5, PAYS_A_WAR * fighters / Math.max(1, coins)) + (hungry ? 0.25 : 0);
}

// How long the two towns are at war, how much the winner hates the loser, and how much it needs money. A long war also makes it need
// money, and "poor" is the same without the war.
function stateOf(food, winner, loser) {
  const years = food.year - (food.fought[pair(winner, loser)]?.since ?? food.year);
  const poor = poverty(food, winner);
  return { years, hate: quarrel(food, winner, loser), poor, needs: Math.min(0.9, poor + WAR_COSTS * Math.sqrt(years)) };
}

// The winner sets the price. Hate, a long war and a high seat make it dear. A poor winner asks for less, and gets it at once.
// The cost of the war makes nobody ask for less, because the winner wants it back.
// Rule: war 23.
export function ransomOf(food, { winner, loser, title }) {
  const { years, hate, poor } = stateOf(food, winner, loser);
  const usual = /^(emperor|king|duke)\b/.test(title) || food.kings[loser]?.crown ? DUKE : COUNT;
  return Math.round(usual * (0.4 + 0.12 * hate) * (1 + EACH_YEAR * Math.sqrt(years)) * (1.3 - 0.8 * poor) / 1000) * 1000;
}

// How probable it is that the winner sells the farmers to a slave caravan.
// Rule: war 24.
export function sells(food, winner, loser) {
  const { hate, needs } = stateOf(food, winner, loser);
  const [one, two] = [winner, loser].map((town) => food.lands.find(({ name }) => name === town)?.region);
  return Math.min(0.95, Math.max(0.02, 0.1 + 0.05 * hate + 0.6 * needs - (one === two ? SAME_PROVINCE : 0)));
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
  // Where the oldest follows, only the next oldest can want it.
  const grown = seat.how.startsWith('first') || seat.how === 'the oldest' ? heirs(folk, seat).filter((other) => isAdult(folk, other)) : [];
  const [heir] = seat.how === 'the oldest' ? grown : grown.sort((a, b) => wants(b) - wants(a));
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
  // Who cannot pay at once, pays for years.
  // Rule: war 42.
  const grams = ransomOf(food, { winner, loser, title: seat.title });
  const [part, whole] = [winner, loser].map((town) => grams / Math.max(1, wealth(food, town)));
  // A ransom of more than the whole wealth makes the rest longer too, but each more coin counts less.
  const gain = Math.min(1, part), weight = whole / (1 + whole / 2);
  const [soon, later] = [Math.max(1, Math.round(4 - 10 * gain)), Math.round(2 + 8 * weight)].map((rest) => year + rest);
  if (wins) owes(loses, wins, grams);
  if (wins) wins.tired = Math.min(wins.tired, soon);
  loses.tired = Math.max(loses.tired, later);
  if (kings[winner]) kings[winner].rest = Math.min(kings[winner].rest, soon);
  if (kings[loser]) kings[loser].rest = Math.max(kings[loser].rest, later);
  const { years, hate, poor } = stateOf(food, winner, loser);
  const why = years >= LONG ? 'the war is long' : hate >= HATES ? 'the hate is old' : poor < NEEDS / 2 ? `${winner} is rich and can wait` : null;
  tell({ what: 'a ransom', ...about, grams, weight, why, city: seat.how === 'election' });
}

// Farmers have no fixed price. Their own lord buys them back, the winner sells them, or they do hard work for some harvests and go home.
// Rule: war 24.
function farmers(food, { winner, loser, farmers: many }, luck, tell) {
  const land = food.lands.find(({ name }) => name === loser);
  const chance = sells(food, winner, loser);
  const first = luck.happens(CARAVAN_IS_FIRST) && luck.happens(chance);
  if (!first) {
    if (luck.happens(BUYS * land.ruler.loyalty)) { land.obeys = Math.min(9, land.obeys + 0.3); return; }
    land.obeys = Math.max(1, land.obeys - 0.3);
    if (!luck.happens(chance)) return;
  }
  const sold = Math.min(MOST_AT_ONE_TIME, many);
  food.mines.prisoners += sold;
  const buyer = crevicesOf(food), seller = food.lands.find(({ name }) => name === winner);
  if (buyer && seller) moves(buyer, seller, sold * PRISONER, 'prisoners');
  land.people -= sold;
  const { hate, needs } = stateOf(food, winner, loser);
  tell({ what: 'prisoners go to the mines', land: winner, other: loser, sold, first, why: needs >= NEEDS ? 'it needs money' : hate >= HATES ? 'the hate is old' : null });
}

// "taken" says that the winner rules the town of the loser now, so all of its people go home.
export function prisoners(food, caught, taken, luck, tell) {
  if (taken || !food.lands.some(({ name, ruler }) => name === caught.loser && ruler)) return;
  if (caught.farmers) farmers(food, caught, luck, tell);
  if (caught.leader?.fate === 'is caught') ransom(food, caught, luck, tell);
}
