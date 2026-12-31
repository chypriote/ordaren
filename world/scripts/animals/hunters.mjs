// Decides when hungry hunters come to the roads and the fields of a town, and what the town does about it. In the farm valleys and around
// the Mere, this is the Levren, and its prey is the Pascol, which eats the grain: wiki/animals/hunters-on-the-roads.md
import { farmVillage } from '../food/village.mjs';
import { less } from '../shared/scales.mjs';

// So many of all people walk 1,000 km alone in a year. Then about 250 die in the farm valleys, as the wiki says.
const ALONE = 0.0043;
// Of 1,000 people who walk alone for 1,000 km in the wild land, so many are killed by an animal. A group of ten or more loses almost
// nobody. Where people killed too much of the prey, a hungry hunter comes closer to roads and fields, and kills 3 times as many.
const KILLED = 20 / 1000, HUNGRY = 3;
const COMES = 0.09;
const SOME_GRAIN = 0.04, MUCH_GRAIN = 0.12;
// Groups get larger, and hired fighters cost more, so fewer carts go.
const FEWER_CARTS = 0.9;

// The normal rate of deaths already holds these dead, because they are few.
// Rule: animals 3.
export const killed = (people, hungry = false) => people * ALONE * KILLED * (hungry ? HUNGRY : 1);
export const carts = ({ prey }, year) => (prey && year < prey.safe ? FEWER_CARTS : 1);
// The part of the harvest that the Pascol eats.
// Rule: animals 2.
export const eaten = ({ prey }, year) => (!prey || year < prey.from || year >= prey.until ? 0 : prey.kills ? MUCH_GRAIN : SOME_GRAIN);

// The towns at the volcano side of Neresol have villages at the lava.
const AT_THE_LAVA = ['Bandur', 'Zommar', 'Galzot'], KILL_THEM = 0.04, CLEVER = 7, [SOONEST, LATEST] = [6, 25];
// Farmers kill the last heat hunters. Then there are too many steam jumpers, they give false alarms, and one day nobody leaves.
// Rule: animals 5.
function lava(land, year, bad, luck, tell) {
  if (land.quiet) {
    if (year !== land.quiet.until) return;
    const dead = Math.round(+farmVillage('Neresol').people * luck.near(0.3, 0.9));
    land.people -= dead;
    return tell({ what: 'a village under lava', land: land.name, region: land.region, dead, years: year - land.quiet.since });
  }
  if (!AT_THE_LAVA.includes(land.name) || !bad.has(land.region) || !luck.happens(KILL_THEM * less(land.ruler.cleverness, CLEVER))) return;
  land.quiet = { since: year, until: year + Math.round(luck.near(SOONEST, LATEST)) };
  tell({ what: 'the heat hunters are killed', land: land.name, region: land.region });
}

// Rules: animals 1, animals 2.
export function huntersYear(food, all, tell) {
  const { lands, news, year } = food;
  const bad = new Set(news.filter(({ what }) => what.endsWith('bad harvest')).map(({ region }) => region));
  for (const land of lands) {
    const luck = all.at(year, land.name);
    if (land.prey?.kills && year === land.prey.from) tell({ what: 'too many Pascol', land: land.name, years: year - land.prey.since });
    if (land.prey && year >= land.prey.until) delete land.prey;
    if (land.ruler) lava(land, year, bad, luck.at('lava'), tell);
    if (land.prey || !land.ruler || !land.fields || !bad.has(land.region) || !luck.happens(COMES)) continue;
    // A clever ruler knows what comes later.
    const kills = !luck.happens(0.1 * land.ruler.cleverness);
    const [years, later] = [Math.round(luck.near(3, 5)), Math.round(luck.near(4, 7))];
    land.prey = kills ? { kills, since: year, safe: year + 1, from: year + later, until: year + later + years } : { kills, since: year, safe: year + years, from: year, until: year + years };
    tell({ what: 'hunters come to the road', land: land.name, region: land.region, kills, dead: Math.round(killed(land.people, true)) });
  }
}
