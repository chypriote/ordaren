// What people do for love, friendship and hate: they marry against the family, leave a marriage, become friends, promise their children, take revenge and forgive.
import { age, change, childrenOf, isAdult, isAlive, isFalse, kin, marry, wantsMore } from './people.mjs';
import { less, more } from '../shared/scales.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { decides, dies, flees } from './seats.mjs';

const HOPES_FOR_A_NEW_LIFE = 'Mirova';
const houses = (folk) => folk.seats.filter(({ rules, how }) => rules && how === 'first child');
export const homesApart = (one, two) => (one.home === two.home ? 0 : PLACE[one.home] && PLACE[two.home] ? way(one.home, two.home).km : Infinity);
const isFree = (one) => isAlive(one) && !one.spouse && !one.sword && !one.is && !one.fled && !one.promised;
const leaves = (folk, one) => Object.assign(one, { fled: folk.year, home: HOPES_FOR_A_NEW_LIFE, group: HOPES_FOR_A_NEW_LIFE });

const LOVES = 0.2, YOUNG = 28, AN_ENEMY = 3, NEAR = 600;
// Rule: people 23.
function love(folk, luck, tell, quarrel) {
  for (const seat of houses(folk)) {
    const ruler = folk.all[seat.holder];
    for (const one of childrenOf(folk, ruler.id)) {
      const own = luck.at(one.id);
      if (!isFree(one) || !isAdult(folk, one) || one.group !== seat.land || !own.happens(LOVES * less(age(folk, one), YOUNG, 8))) continue;
      // The two must meet: at a market, a wedding or a talk about a peace. The family says no because of the old quarrel.
      const enemies = Object.values(folk.all).filter((two) => isFree(two) && isAdult(folk, two) && two.woman !== one.woman && two.people === one.people && two.group !== one.group && houses(folk).some(({ land }) => land === two.group) && !kin(folk, one, two))
        .filter((two) => own.happens(more(quarrel(one.group, two.group), AN_ENEMY, 6) * less(homesApart(one, two), NEAR, 4) * less(Math.abs(two.born - one.born), 10, 6)));
      if (!enemies.length) continue;
      const two = own.pick(enemies);
      const end = own.pick(['marry', 'run away', 'apart'], (how) => ({ marry: ruler.loyalty, 'run away': one.courage, apart: ruler.ambition })[how]);
      const about = { what: 'love against the family', land: one.group, other: two.group, who: one.id, with: two.id, holds: ruler.id, end };
      if (end === 'marry') Object.assign(about, { quarrel: [one.group, two.group, -2] });
      if (end === 'run away') Object.assign(about, { quarrel: [one.group, two.group, 1] });
      if (end === 'apart') for (const lover of [one, two]) change(folk, lover, 'loyalty', -1, 'The family took away the one they loved');
      else marry(folk, one, two);
      if (end === 'run away') [one, two].forEach((lover) => leaves(folk, lover));
      tell(about);
    }
  }
}

const WAR_IN_THE_HOUSE = 0.1, A_LARGE_QUARREL = 6, SENDS_HOME = 0.04, NO_CHILD = 10, TOO_OLD = 50;
// Rule: people 24.
function marriagesEnd(folk, luck, tell, quarrel) {
  for (const seat of houses(folk)) {
    const one = folk.all[seat.holder], two = folk.all[one.spouse], own = luck.at(one.id);
    if (!two?.from || two.from.group === one.group) continue;
    const hate = quarrel(one.group, two.from.group);
    const isEmpty = !childrenOf(folk, one.id).some(isAlive);
    const why = own.happens(WAR_IN_THE_HOUSE * more(hate, A_LARGE_QUARREL, 8)) ? 'the quarrel'
      : isEmpty && own.happens(SENDS_HOME * wantsMore(one) * more(folk.year - two.from.since, NO_CHILD, 6) * less(age(folk, one), TOO_OLD, 12)) ? 'no child' : null;
    if (!why) continue;
    const { home, group, family } = two.from;
    [one.spouse, two.spouse, one.widowed] = [null, null, true];
    Object.assign(two, { home, group, family, from: null });
    tell({ what: 'a marriage ends', land: one.group, other: group, who: two.id, with: one.id, why, quarrel: [one.group, group, why === 'no child' ? 1.5 : 1] });
  }
}

const FRIENDS = 0.04, LOYAL = 5.5, NEIGHBORS = 400, SAME_AGE = 12, NO_QUARREL = 1, MANY_FRIENDS = 1;
const friendsOf = (folk, one) => (one.friends ?? []).map((id) => folk.all[id]).filter(isAlive);
// Rule: people 25.
function friends(folk, luck, tell, quarrel) {
  const free = houses(folk).filter(({ holder, regent }) => isAdult(folk, folk.all[holder]) && !regent).map(({ holder, land }) => ({ one: folk.all[holder], land }));
  for (const { one, land } of free) {
    const own = luck.at(one.id);
    // Who has a friend looks less for the next one.
    if (!own.happens(FRIENDS * more(one.loyalty, LOYAL, 5) * less(friendsOf(folk, one).length, MANY_FRIENDS, 3))) continue;
    const fits = free.filter(({ one: two }) => two !== one && !one.friends?.includes(two.id) && homesApart(one, two) < Infinity);
    const near = fits.filter(({ one: two, land: other }) => own.happens(more(two.loyalty, LOYAL, 5) * less(homesApart(one, two), NEIGHBORS, 6) * less(Math.abs(one.born - two.born), SAME_AGE, 5) * less(quarrel(land, other), NO_QUARREL, 6)));
    if (!near.length) continue;
    const { one: two, land: other } = own.pick(near);
    (one.friends ??= []).push(two.id);
    (two.friends ??= []).push(one.id);
    tell({ what: 'two rulers become friends', land, other, who: one.id, with: two.id, quarrel: [land, other, -2] });
  }
}

const PROMISES = 0.06, CHILD = [2, 15], BREAKS = 0.6;
// Rule: people 26.
function promises(folk, luck, tell, quarrel) {
  const all = houses(folk);
  const youngest = (land) => childrenOf(folk, all.find((seat) => seat.land === land).holder).filter((one) => isFree(one) && age(folk, one) >= CHILD[0] && age(folk, one) <= CHILD[1]);
  for (const { land, holder } of all) {
    const own = luck.at('promise', holder), one = folk.all[holder];
    if (!own.happens(PROMISES * more(one.cleverness, LOYAL, 4))) continue;
    // A family gives a child for a peace only to an enemy who lives near. A quarrel in blood is too large for it.
    const with_ = all.filter((seat) => seat.land !== land && folk.all[seat.holder].people === one.people && own.happens(more(quarrel(land, seat.land), AN_ENEMY, 6) * less(homesApart(one, folk.all[seat.holder]), NEAR, 4)));
    const pairs = with_.flatMap((seat) => youngest(land).flatMap((child) => youngest(seat.land).filter((two) => two.woman !== child.woman && !kin(folk, child, two)).map((two) => [child, two, seat])));
    if (!pairs.length) continue;
    const [child, two, seat] = own.pick(pairs);
    child.promised = { to: two.id, why: 'peace', by: holder, since: folk.year };
    two.promised = { to: child.id, why: 'peace', by: seat.holder, since: folk.year };
    tell({ what: 'two houses promise their children', land, other: seat.land, who: child.id, with: two.id, quarrel: [land, seat.land, -1] });
  }
  for (const one of Object.values(folk.all)) {
    if (one.promised?.why !== 'peace') continue;
    const two = folk.all[one.promised.to], own = luck.at('breaks', one.id);
    if (!isAlive(one) || !isAlive(two) || one.fled || two.fled) { delete one.promised; if (two) delete two.promised; continue; }
    const seat = all.find(({ land }) => land === one.group), ruler = seat && folk.all[seat.holder];
    // A better offer comes when the child is nearly grown up.
    if (!ruler || age(folk, one) < CHILD[1] || !own.happens(BREAKS * wantsMore(ruler) * isFalse(ruler))) continue;
    const { since } = one.promised;
    delete one.promised;
    delete two.promised;
    tell({ what: 'a promise is broken', land: one.group, other: two.group, holds: ruler.id, who: one.id, with: two.id, years: folk.year - since, quarrel: [one.group, two.group, 2.5] });
  }
}

const REVENGE = 0.05, BRAVE = 5.5, FORGETS = 25, FORGIVES = 0.04, GOOD = 6, HAS_GUARDS = 1.4, OTHERS_FIGHT = 4;
const strong = (one) => one.courage + one.cleverness + one.strength;
// A child whose father or mother was killed: the killer can take it into the own house, or sends it away.
// Rule: people 28.
function orphans(folk, luck, tell) {
  for (const one of Object.values(folk.all)) {
    const hate = one.grudges?.find(({ since, house }) => house && since >= folk.year - 1);
    const by = hate && folk.all[hate.who];
    if (!isAlive(one) || !isAlive(by) || isAdult(folk, one) || one.fled || one.group !== by.group) continue;
    hate.house = false;
    const own = luck.at(one.id);
    const seat = houses(folk).find(({ holder }) => holder === by.id);
    if (!seat || one.id === seat.holder) continue;
    const stays = own.happens(more(by.loyalty, LOYAL, 3));
    if (stays) hate.soft = true;
    else flees(folk, one, seat);
    tell({ what: 'a child of the dead', land: seat.land, who: one.id, holds: by.id, of: hate.of, stays });
  }
}

// Rules: people 27, people 29.
function revenge(folk, luck, tell) {
  for (const one of Object.values(folk.all)) {
    if (!one.grudges?.length) continue;
    one.grudges = one.grudges.filter(({ who }) => isAlive(folk.all[who]));
    if (!isAdult(folk, one)) continue;
    for (const hate of [...one.grudges]) {
      const own = luck.at(one.id, hate.who), by = folk.all[hate.who];
      if (!isAlive(one) || !isAlive(by)) continue;
      const grown = folk.year - Math.max(hate.since, one.born + 18);
      const about = { who: one.id, holds: by.id, of: hate.of, land: by.group, other: one.group, years: folk.year - hate.since };
      const apart = one.group !== by.group;
      const isRuler = (who) => decides(folk, who.group)?.id === who.id;
      const rules = apart && isRuler(one) && isRuler(by);
      if (own.happens(FORGIVES * (hate.soft ? 3 : 1) * more(one.loyalty, GOOD, 5))) {
        one.grudges = one.grudges.filter((other) => other !== hate);
        tell({ what: 'somebody forgives', ...about, soft: hate.soft, quarrel: apart && [one.group, by.group, -1.5] });
        continue;
      }
      if (!own.happens(REVENGE * (rules ? OTHERS_FIGHT : hate.soft ? 0.4 : 1) * more(one.courage, BRAVE, 4) * less(grown, FORGETS, 4))) continue;
      one.grudges = one.grudges.filter((other) => other !== hate);
      // A ruler does not come at night. This ruler has fighters.
      if (rules) {
        tell({ what: 'a ruler wants revenge', ...about, quarrel: [one.group, by.group, 2.5] });
        continue;
      }
      const open = own.happens(0.05 * one.courage), guards = isRuler(by) ? HAS_GUARDS : 1;
      const wins = own.happens(strong(one) / (strong(one) + guards * strong(by)));
      const [dead, lives] = wins ? [by, one] : [one, by];
      const isCaught = !wins && !open && own.happens(0.4);
      if (!isCaught) {
        dies(folk, dead, open ? 'a duel' : 'revenge');
        wrongs(folk, lives, dead, (hate.deaths ?? 1) + 1);
      } else leaves(folk, one);
      // Who killed a ruler cannot stay.
      if (wins && !open && !one.sword && !houses(folk).some(({ holder }) => holder === one.id)) leaves(folk, one);
      tell({ what: 'revenge', ...about, open, end: isCaught ? 'caught' : wins ? 'kills' : 'dies', deaths: (hate.deaths ?? 1) + 1, quarrel: apart && [one.group, by.group, 1.5] });
    }
  }
}

// Somebody killed a person with a name. The children and the friends do not forget who it was. "deaths" counts the dead of this feud.
// Rule: people 27.
export function wrongs(folk, by, victim, deaths = 1) {
  if (!by?.id || !victim?.id) return;
  const hates = [...childrenOf(folk, victim.id), ...friendsOf(folk, victim)].filter((one) => isAlive(one) && one.id !== by.id && !one.grudges?.some(({ who }) => who === by.id));
  for (const one of hates) (one.grudges ??= []).push({ who: by.id, of: victim.name, since: folk.year, deaths, house: true });
}

export function heart(folk, luck, tell, quarrel) {
  love(folk, luck.at('love'), tell, quarrel);
  marriagesEnd(folk, luck.at('marriages end'), tell, quarrel);
  friends(folk, luck.at('friends'), tell, quarrel);
  promises(folk, luck.at('promises'), tell, quarrel);
  orphans(folk, luck.at('orphans'), tell);
  revenge(folk, luck.at('revenge'), tell);
}
