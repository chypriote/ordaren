// Says who comes when several lords stand together against one ruler, and with how many people.
//
//   node world/scripts/realms/coalition.mjs Coflens Narmay Lirost Boccalt Bonripos
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { arrives, distance, join, part, size } from '../war/army.mjs';
import { grudge } from '../war/target.mjs';
import { less, more } from '../shared/scales.mjs';

// With less will than this, a lord most often stays at home.
const STAYS_AT_HOME = 0.25, THE_BORDER = 1500;

// The will of one lord to fight with the others, from 0 to 1. It gets lower with each war, won or lost, with the years, and with
// the way from home. A lord who hates the ruler comes more willingly, and one who trusts the neighbors too. "danger" is high when the ruler stands at the own border, from 0 to 1.
// Rule: realms 15.
export function will({ wars, years, km, hate, danger = 0, trust = 5 }) {
  const first = Math.min(1, 0.6 + hate * 0.04 + 0.2 * danger + (trust - 5) * 0.03);
  return first * 0.75 ** wars * 0.97 ** years / (1 + km / 6000);
}

// "where" is the place of the battle: a town that they free, or later the capital.
export function coalition(lords, ruler, where, { wars = 0, years = 0, hates = (lord) => grudge(lord, ruler), now = {}, luck } = {}) {
  const members = lords.map((lord) => {
    const km = distance(lord, where);
    const wants = will({ wars, years, km, hate: hates(lord), danger: less(distance(lord, ruler), THE_BORDER), trust: now[lord]?.trust });
    return { lord, km, will: +wants.toFixed(3), comes: luck ? luck.at(lord).happens(more(wants, STAYS_AT_HOME, 8)) : wants >= STAYS_AT_HOME };
  });
  const armies = members.filter(({ comes }) => comes).map(({ lord, km, will: share }) => {
    const whole = arrives(lord, where, km, [], now);
    return { ...whole, fighters: part(whole.fighters, share) };
  });
  return { members, army: armies.length ? join('the coalition', armies) : null };
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const [ruler, ...lords] = argv.slice(2);
  for (const wars of [0, 1, 2, 3, 4]) {
    const { members, army: all } = coalition(lords, ruler, ruler, { wars, years: wars * 4 });
    const comes = all ? size(all) : 0;
    console.log(`After ${wars} wars: ${comes} fighters. ${members.map(({ lord, will: share, comes: yes }) => `${lord} ${yes ? share : 'stays at home'}`).join(', ')}`);
  }
}
