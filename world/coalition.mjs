// Says who comes when several lords stand together against one ruler, and with how many people.
//
//   node world/coalition.mjs Coflens Narmay Lirost Boccalt Bonripos
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { arrives, distance, join } from './army.mjs';
import { grudge } from './target.mjs';

const STAYS_AT_HOME = 0.25;

// The will of one lord to fight with the others, from 0 to 1. It gets lower with each war, won or lost, with the years, and with
// the way from home. A lord who hates the ruler comes more willingly. "danger" means that the ruler stands at the own border.
export function will({ wars, years, km, hate, danger }) {
  const first = Math.min(1, 0.6 + hate * 0.04 + (danger ? 0.2 : 0));
  return first * 0.75 ** wars * 0.97 ** years / (1 + km / 6000);
}

// "where" is the place of the battle: a town that they free, or later the capital.
export function coalition(lords, ruler, where, { wars = 0, years = 0 } = {}) {
  const members = lords.map((lord) => {
    const km = distance(lord, where);
    const wants = will({ wars, years, km, hate: grudge(lord, ruler), danger: distance(lord, ruler) < 1500 });
    return { lord, km, will: +wants.toFixed(3), comes: wants >= STAYS_AT_HOME };
  });
  const armies = members.filter(({ comes }) => comes).map(({ lord, km, will: part }) => {
    const whole = arrives(lord, where, km);
    return { ...whole, fighters: Object.fromEntries(Object.entries(whole.fighters).map(([kind, n]) => [kind, Math.round(n * part)])) };
  });
  return { members, army: armies.length ? join('the coalition', armies) : null };
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  const [ruler, ...lords] = argv.slice(2);
  for (const wars of [0, 1, 2, 3, 4]) {
    const { members, army: all } = coalition(lords, ruler, ruler, { wars, years: wars * 4 });
    const comes = all ? Object.values(all.fighters).reduce((sum, n) => sum + n, 0) : 0;
    console.log(`After ${wars} wars: ${comes} fighters. ${members.map(({ lord, will: part, comes: yes }) => `${lord} ${yes ? part : 'stays at home'}`).join(', ')}`);
  }
}
