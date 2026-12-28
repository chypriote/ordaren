// What the clans of Medrenne and of the Dry Sea have in common: the fighters of a clan, its leader, and what happens to its seat.
import { battle } from '../war/battle.mjs';
import { dies } from '../people/seats.mjs';
import { rate } from '../shared/lists.mjs';

const KM_IN_A_DAY = rate('Travel on foot, with or without a cart');

export const seatOfClan = ({ folk }, clan) => folk.seats.find(({ land }) => land === clan);
export const leaderOf = (food, clan) => food.folk.all[seatOfClan(food, clan)?.holder];

// The fighters of a clan, in the form that battle.mjs reads. Each clan hunts, so its people know their weapons as well as a farmer who has fought before.
export const band = (food, { name, people }, share, km, more = {}) => ({
  name, fighters: { farmers: Math.round(people * share) }, days: km / KM_IN_A_DAY, carts: 0, bearers: [], leader: leaderOf(food, name), training: 5, loyalty: 8, hope: 5, walls: 0, ...more,
});

// In a fight between two clans for a field or for water, nobody wants to kill all of the others. So many of the dead of a real battle die there.
export const SKIRMISH = 0.3;
// Two sides fight, and a leader who falls leaves the seat empty until the clan chooses again. "sides" are the bands, and "clans" the ones who lose people.
export function meet(food, sides, clans, luck, hard = 1) {
  const end = battle(...sides, luck);
  const dead = {};
  for (const { name, dead: all, fallen: leaders } of end.sides) {
    const fallen = dead[name] = Math.round(all * hard);
    const own = clans.filter((clan) => clan.name === name || clan.with === name);
    const people = own.reduce((sum, clan) => sum + clan.people, 0);
    for (const clan of own) clan.people -= fallen * clan.people / people;
    const leader = sides.find((side) => side.name === name).leader;
    if (leader && leaders.includes(leader.name) && food.folk.all[leader.id] === leader) dies(food.folk, leader, 'a battle');
  }
  return { won: end.winner === sides[0].name, dead, why: end.why };
}

// A clan that is gone needs no leader anymore.
export const noSeat = ({ folk }, clan) => { folk.seats = folk.seats.filter(({ land }) => land !== clan); };
