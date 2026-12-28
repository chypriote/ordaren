// Decides the small things that happen in a town. They change nothing in the world, but they make the large events stand out.
import { less, more } from '../shared/scales.mjs';

const ONCE = 0.025, FULL_STORE = 0.6, PRACTICE = 5, HOPE = 5, WRONG = 0.25, AFTER_A_BAD_HARVEST = 4;
// The hunters of the roads live in the farm valleys and around the Mere.
const WITH_HUNTERS = ['Tranelle', 'Varagne', 'Neresol'];

// Each one is more or less often with its cause. Nobody needs a cause for twins.
const HOW_OFTEN = {
  'two villages pay for a wedding': (land) => (land.hungry ? 0 : more(land.store / land.full, FULL_STORE, 6)),
  'a champion loses to a cook': (land) => more(land.training, PRACTICE, 6),
  'twins take turns as one guard': () => 0.5,
  'a well is sweet again': (land) => (land.hungry ? 0 : 0.5),
  'three villages call an old one their own': (land) => (land.hungry ? 0 : more(land.hope, HOPE, 6)),
  'a bandit brings the cart back': (land, { bandits, firstBandits }) => more(bandits[land.region] / firstBandits[land.region], 1, 2),
  'a Levren waits at the road': (land, food, bad) => (WITH_HUNTERS.includes(land.region) ? 0.3 * (bad.has(land.region) ? AFTER_A_BAD_HARVEST : 1) : 0),
};

const STUPID_RULE = 0.012, NOT_CLEVER = 5, HANGED = 3;
// A village stops work because of one new rule. The ruler takes it away, or hangs some of them.
// Rule: towns 16.
function stopsWork(land, luck, tell) {
  const { ruler } = land;
  if (!ruler.id || !luck.happens(STUPID_RULE * less(ruler.cleverness, NOT_CLEVER, 6))) return;
  const goes = luck.happens(ruler.loyalty / 10);
  if (!goes) land.people -= HANGED;
  land.obeys = Math.min(9, Math.max(1, land.obeys + (goes ? 0.5 : -1)));
  tell({ what: 'a village stops work', land: land.name, who: ruler.id, goes, dead: goes ? 0 : HANGED });
}

// Rule: towns 15.
export function smallThings(food, lands, events, luck, tell) {
  const bad = new Set(events.filter(({ what }) => what.endsWith('bad harvest')).map(({ region }) => region));
  for (const land of lands.filter(({ ruler }) => ruler)) {
    stopsWork(land, luck.at('work', land.name), tell);
    for (const [what, often] of Object.entries(HOW_OFTEN)) {
      if (luck.at(what, land.name).happens(ONCE * often(land, food, bad))) tell({ what, land: land.name, region: land.region });
    }
  }
  for (const { land, region } of events.filter(({ what }) => what === 'a judgement')) {
    if (luck.at('wrong', land).happens(WRONG)) tell({ what: 'a judge says that the judgement was wrong', land, region });
  }
}
