// What people do for love, friendship and hate: they marry against the family, leave a marriage, become friends, promise their children, take revenge and forgive.
import { childrenOf, isAlive } from './people.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { OP, play, tune } from './rust.mjs';

const HOPES_FOR_A_NEW_LIFE = 'Mirova';
// world/rust/people has this too.
export const homesApart = (one, two) => (one.home === two.home ? 0 : PLACE[one.home] && PLACE[two.home] ? way(one.home, two.home).km : Infinity);
const friendsOf = (folk, one) => (one.friends ?? []).map((id) => folk.all[id]).filter(isAlive);

// The rules are in world/rust/people. These are their numbers.
// Rule: people 23.
const LOVES = 0.2, YOUNG = 28, AN_ENEMY = 3, NEAR = 600;
// Rule: people 24.
const WAR_IN_THE_HOUSE = 0.1, A_LARGE_QUARREL = 6, SENDS_HOME = 0.04, NO_CHILD = 10, TOO_OLD = 50;
// Rule: people 25.
const FRIENDS = 0.04, LOYAL = 5.5, NEIGHBORS = 400, SAME_AGE = 12, NO_QUARREL = 1, MANY_FRIENDS = 1;
// Rule: people 26.
const PROMISES = 0.06, CHILD = [2, 15], BREAKS = 0.6;
// Rules: people 28, people 29.
const REVENGE = 0.05, BRAVE = 5.5, FORGETS = 25, FORGIVES = 0.04, GOOD = 6, HAS_GUARDS = 1.4, OTHERS_FIGHT = 4;

tune('heart', {
  numbers: (word) => [
    LOVES, YOUNG, AN_ENEMY, NEAR, WAR_IN_THE_HOUSE, A_LARGE_QUARREL, SENDS_HOME, NO_CHILD, TOO_OLD, FRIENDS, LOYAL, NEIGHBORS, SAME_AGE, NO_QUARREL, MANY_FRIENDS,
    PROMISES, ...CHILD, BREAKS, REVENGE, BRAVE, FORGETS, FORGIVES, GOOD, HAS_GUARDS, OTHERS_FIGHT, word(HOPES_FOR_A_NEW_LIFE),
  ],
});

// Somebody killed a person with a name. The children and the friends do not forget who it was. "deaths" counts the dead of this feud.
// world/rust/people has this too.
// Rule: people 27.
export function wrongs(folk, by, victim, deaths = 1) {
  if (!by?.id || !victim?.id) return;
  const hates = [...childrenOf(folk, victim.id), ...friendsOf(folk, victim)].filter((one) => isAlive(one) && one.id !== by.id && !one.grudges?.some(({ who }) => who === by.id));
  for (const one of hates) (one.grudges ??= []).push({ who: by.id, of: victim.name, since: folk.year, deaths, house: true });
}

export function heart(folk, luck, tell, quarrel) {
  play(OP.heart, folk, { luck, tell, quarrel });
}
