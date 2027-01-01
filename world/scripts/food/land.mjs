// Decides what happens to a town and its land: its people walk away, strangers ask for one winter, the guards of a caravan rob it, and a
// great building falls.
import { canSpend, spend } from '../war/pay.mjs';
import { firstDay } from '../shared/lists.mjs';
import { feel } from './hunger.mjs';
import { CITIES, landIn } from '../shared/lists.mjs';
import { newPerson } from '../people/people.mjs';
import { dies, flees, seatOfTown, sit, WEAK_YEARS } from '../people/seats.mjs';
import { fillSeats } from '../people/generations.mjs';
import { letsIn } from '../towns/state.mjs';
import { fresh } from '../shared/fresh.mjs';
import { less, more } from '../shared/scales.mjs';
import { way } from '../shared/roads.mjs';

const landOf = landIn;

const AFTER_LAVA = 0.3, AFTER_HUNGER = 0.05, HARD_HUNGER = 0.3, PART = [0.15, 0.35], ON_THE_ROAD = 0.06, TAKEN_IN = 0.1, FIGHT = 0.5, EVEN = 0.2;
// Lava or a hard hunger can make a large part of a town of Neresol walk away together.
// Rule: food 21.
function walk(food, lands, events, luck, tell) {
  for (const event of events) {
    const lava = event.what === 'the Tremor walks';
    if (!lava && !(event.what === 'hunger' && event.region === 'Neresol' && event.miss >= HARD_HUNGER)) continue;
    const from = landOf(lands, event.land), own = luck.at('walk', event.land);
    if (!from?.ruler || !own.happens(lava ? AFTER_LAVA : AFTER_HUNGER)) continue;
    // A near and large town with bread draws them. When no town has bread, they stay.
    const near = lands.filter((land) => land !== from && land.ruler?.id && !land.hungry);
    if (!near.length) continue;
    const went = Math.round(from.people * own.near(...PART));
    from.people -= went;
    const to = own.pick(near, (land) => land.people / Math.max(1, way(from.name, land.name).km) ** 2);
    const arrive = went * (1 - ON_THE_ROAD * Math.min(5, way(from.name, to.name).km / 1000));
    const about = { what: 'a town walks away', land: to.name, other: from.name, why: lava ? 'the lava' : 'the hunger', went };
    if (own.happens(TAKEN_IN * to.ruler.loyalty * Math.min(1, letsIn(to)))) {
      to.people += arrive;
      tell({ ...about, how: 'serves', dead: Math.round(went - arrive) });
    } else if (own.happens(FIGHT) && own.happens(more(arrive / to.people, EVEN))) {
      const fell = arrive * own.near(0.05, 0.2), theirs = to.people * own.near(0.01, 0.04);
      to.people += arrive - fell - theirs;
      to.obeys = 3;
      const seat = seatOfTown(food.folk, to.name), before = food.folk.all[seat.holder];
      flees(food.folk, before, seat);
      const leader = newPerson(food.folk, own, { home: to.name, group: to.name, years: Math.round(own.near(25, 45)), courage: Math.round(own.near(6, 10)) });
      sit(food.folk, seat, leader);
      seat.weak = food.folk.year + WEAK_YEARS;
      tell({ ...about, how: 'takes', who: leader.id, before: before.id, dead: Math.round(went - arrive + fell + theirs) });
    } else {
      // Nobody lets them in, and many die before they are home again.
      const back = arrive * own.near(0.5, 0.8);
      from.people += back;
      tell({ ...about, how: 'dies', dead: Math.round(went - back) });
    }
  }
}

const STRANGERS = 0.008, LEAVES = 4, AFRAID_OF_THEM = 5;
// Who walks from hunger asks at a gate for one winter, and the ruler says yes.
// Rule: food 22.
function strangers(food, lands, events, luck, tell, mood) {
  for (const { land: town, to: name, leave, bandits } of events.filter(({ what, to }) => what === 'hunger' && to)) {
    const to = landOf(lands, name), from = landOf(lands, town), own = luck.at('strangers', town, name);
    if (!to?.ruler?.id || to.shut > food.year || !own.happens(STRANGERS * fresh(food, 'strangers stay one winter', name))) continue;
    const many = leave - bandits, ruler = to.ruler;
    let end = own.pick(['leave', 'stay', 'asks back'], (one) => ({ leave: LEAVES, stay: to.welcome, 'asks back': 10 - to.welcome })[one]);
    if (end === 'stay') to.obeys = Math.min(10, to.obeys + 1.5);
    else { to.people -= many; from.people += many; }
    if (end === 'asks back') {
      feel(food, to.name, town, 1);
      if (own.happens(less(to.obeys, AFRAID_OF_THEM))) end = 'hanged';
    }
    tell({ what: 'strangers stay one winter', land: to.name, other: town, who: ruler.id, end, many });
    if (end === 'hanged') {
      dies(food.folk, ruler, 'hanged');
      fillSeats(food.folk, own.at('seat'), tell, mood);
    }
  }
}

const BUILDS = 0.025, PROUD = 8;
// A great hall costs as much as a large stone house of a rich family.
const HALL = +firstDay('prices').find(({ what }) => what === 'Large stone house of a rich family').in_grams_of_astrel;
// A proud ruler builds a great hall, somebody warns, and the hall falls with people on it.
// Rule: food 23.
function buildings(food, lands, luck, tell) {
  for (const name of CITIES.Varagne) {
    const land = landOf(lands, name), own = luck.at('hall', name);
    if (!land?.ruler?.id || food.fallen.includes(name) || canSpend(land) < HALL || !own.happens(BUILDS * more(land.ruler.ambition, PROUD, 8) * fresh(food, 'a great building falls'))) continue;
    spend(land, HALL);
    const dead = Math.round(own.near(30, 200));
    land.people -= dead;
    land.obeys = Math.max(1, land.obeys - 1);
    food.fallen.push(name);
    tell({ what: 'a great building falls', land: name, who: land.ruler.id, dead, hangs: own.happens(0.5) });
  }
}

const GUARDS = 0.19, SHUT = 10, CARGO = 3;
// A hired fighter and a bandit look the same, and nobody asks at the gate. The town that loses a caravan gives strangers no work.
// Rule: food 25.
function guards(food, lands, luck, tell) {
  const bandits = food.bandits['the crevices'] / food.firstBandits['the crevices'];
  if (!luck.happens(GUARDS * more(bandits, 1, 2) * fresh(food, 'the guards are the bandits'))) return;
  const land = luck.pick(lands.filter(({ ruler, buys }) => ruler && buys > 0));
  const warns = luck.happens(0.3);
  if (!warns) land.store = Math.max(0, land.store - CARGO);
  land.shut = food.year + SHUT;
  tell({ what: 'the guards are the bandits', land: land.name, warns });
}

export function landYear(food, lands, events, luck, tell, mood) {
  const now = [...events];
  walk(food, lands, now, luck, tell);
  strangers(food, lands, now, luck, tell, mood);
  // Once in a year.
  if (food.half === 1) {
    buildings(food, lands, luck, tell);
    guards(food, lands, luck.at('guards'), tell);
  }
}
