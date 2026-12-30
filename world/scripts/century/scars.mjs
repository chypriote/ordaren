// Keeps what old wrongs leave behind. A town that another one hurt remembers it, and after 20 to 60 years a ruler uses the old story.
// Then the two towns are enemies again, and what comes next has this old cause.
import { feel } from '../food/hunger.mjs';
import { fresh } from '../shared/fresh.mjs';
import { landIn } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';

// Which events leave a scar: the town that was hurt, the town that did it, how deep it goes from 0 to 1, and if it was a broken word.
const MANY_DEAD = 0.05;
const dead = (event, town) => (typeof event.dead === 'number' ? event.dead : event.dead?.[town] ?? 0);
const WOUNDS = {
  'a trap at the peace meeting': ({ land, other }) => [[other, land, 1]],
  'a farmer escapes the mines': ({ land, other }) => [[land, other, 0.5]],
  'somebody is blamed': ({ land, other }) => [[other, land, 0.7]],
  'a lie comes out': ({ land, other, to }) => [[other, land, 0.4], [to, land, 0.4]],
  // The deeper the scar, the more of the town died.
  attack: (event, people) => [[event.land, event.who, more(dead(event, event.land) / people(event.land), MANY_DEAD, 3)], ...(event.broken ?? []).filter(({ how }) => how === 'betrays').map(({ name, to }) => [to, name, 1, true])],
  'a held town rises': (event, people) => [[event.land, event.other, more(event.dead / people(event.land), MANY_DEAD, 3)]],
};
// A small wound heals and leaves nothing.
const DEEP = 0.3;

// The people who saw it are too tired to fight again. Their grandchildren only know the story, and later nobody tells it.
const TOO_EARLY = 20, TOO_LATE = 60, STEEP = 6;
export const opens = (years) => more(years, TOO_EARLY, STEEP) * less(years, TOO_LATE, STEEP);
// An ambitious ruler looks for an old reason. After it, the two towns hate each other as after a broken word.
const WAKES = 0.03, OLD_HATE = 5;

// Once in a year. The deepest old scar of a town comes first.
// Rule: century 8.
export function scarsYear(food, events, luck, tell) {
  const { lands, year } = food, people = (town) => landIn(lands, town)?.people ?? Infinity;
  for (const event of events) for (const [town, by, deep, betrayed] of WOUNDS[event.what]?.(event, people) ?? []) {
    if (deep > DEEP && landIn(lands, town)?.ruler && landIn(lands, by)?.ruler) food.scars.push({ town, by, deep, year, what: event.what, cause: event.id, betrayed });
  }
  if (food.half !== 1) return;
  const opened = new Set();
  food.scars = food.scars.filter((scar) => {
    const { town, by, deep, what, cause, betrayed } = scar, years = year - scar.year, [land, other] = [town, by].map((name) => landIn(lands, name));
    // When nobody is left who tells it, the scar is gone. The same is true when one of the two towns is gone.
    if (!land || !other || (years > TOO_LATE && opens(years) < 0.05)) return false;
    if (opened.has(town) || !land.ruler?.id || !other.ruler || land.holder || other.holder === town || land.ruler === other.ruler) return true;
    if (!luck.at(town, by, scar.year).happens(WAKES * deep * opens(years) * land.ruler.ambition / 5 * fresh(food, 'an old wound opens', town))) return true;
    opened.add(town);
    feel(food, town, by, OLD_HATE);
    tell({ what: 'an old wound opens', land: town, other: by, who: land.ruler.id, about: what, betrayed, years, cause });
    return false;
  });
}
