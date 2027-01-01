// Decides how near the wood cutters come to the six groves, when the Olmiri fight or close the forest, what a beam costs at the Mere, what happens to
// the towns on stilts, how long the old roots for charcoal last, and if the young stay in a grove.
import { band, leaderOf, meet, SKIRMISH } from '../clans/band.mjs';
import { push } from '../century/story.mjs';
import { feel, quarrel } from '../food/hunger.mjs';
import { firstDay, inGroup, landIn } from '../shared/lists.mjs';
import { BIRTHS, DEATHS } from '../food/village.mjs';
import { wantsMore } from '../people/people.mjs';
import { leads } from '../people/seats.mjs';
import { PLACE } from '../shared/roads.mjs';
import { less, more } from '../shared/scales.mjs';
import { kilometers } from '../../../names/regions.mjs';
import { today } from '../towns/state.mjs';
import { army, march, part } from '../war/army.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const round = (number) => +number.toFixed(5);
const spot = ({ x, y }) => ({ longitude: x, latitude: y });
const known = {};
const km = (one, two) => known[`${one} ${two}`] ??= Math.round(kilometers(spot(PLACE[one]), spot(PLACE[two])));
const landOf = ({ lands }, town) => landIn(lands, town);

const places = firstDay('places');
const GROVES = inGroup('grove');
// Who sends cutters, the grove that they come near to, the part of the wood of the Mere that they bring, and how near they are: at 1, they stand at the houses.
const CUTTERS = firstDay('wood-cutters').map(({ town, grove, part_of_the_wood_of_the_mere: brings, how_near: near }) => ({ town, grove, brings: +brings, near: +near }));
const ON_STILTS = inGroup('town on stilts');

export const firstForest = () => ({
  groves: GROVES.map((name) => { const people = +places.find(({ place }) => place === name).people; return { name, people, atFirst: people, lost: 0, shares: false, told: null }; }),
  cutters: CUTTERS.map((one) => ({ ...one, fear: 0, tired: 0 })),
  beam: 1, closed: null, deal: null, stilts: Object.fromEntries(ON_STILTS.map((town) => [town, 1])), roots: { left: ROOTS, holds: null }, cut: null,
});

const GROWS = (BIRTHS - DEATHS) / 1000;
// The fruit falls all year, so no weather brings hunger. But a grove has only the fruit of the trees around it.
const ROOM = 1.05, TO_TOWN = 0.012, FAR = 700, NO_TREE = 0.6, FEW = 0.8, TALKS = 0.12, STAYS = 0.25, AGAIN = 40;
const TOWN = 'Tagnova';
// Rules: forest 1, forest 2.
function groves(food, luck, tell) {
  const { groves: all, cutters } = food.forest, { year } = food;
  for (const grove of all) {
    const near = Math.max(0, ...cutters.filter((one) => one.grove === grove.name).map((one) => one.near));
    const room = grove.atFirst * ROOM * (1 - near / 3) * (grove.name === 'Umbraprim' && food.magic.oldTree === false ? NO_TREE : 1);
    const young = grove.people * TO_TOWN * less(km(grove.name, TOWN), FAR) * (grove.shares ? STAYS : 1);
    grove.people += grove.people * GROWS * (2 * less(grove.people / room, 1, 8)) - young;
    landOf(food, TOWN).people += young;
    grove.lost *= 0.8;
    const own = luck.at('young', grove.name), leader = leaderOf(food, grove.name);
    if (grove.shares || !leader || !own.happens(TALKS * less(km(grove.name, TOWN), 2 * FAR) * (grove.told ? more(year - grove.told, AGAIN) : 1) * less(grove.people / grove.atFirst, FEW, 16))) continue;
    // The Tassur can teach a child from outside, for the first time. If not, the grove becomes smaller each year.
    grove.shares = own.happens(0.05 * (leader.loyalty + leader.cleverness));
    grove.told = year;
    if (grove.shares) feel(food, TOWN, grove.name, -2);
    tell({ what: 'the young leave a grove', land: grove.name, other: TOWN, who: leader.id, shares: grove.shares });
  }
}

const GOES = 0.05, HEALS = 0.965, FORGETS_FEAR = 0.8, AFRAID = 0.5, GENERATION = 25, HATES = 0.12;
// Each year the cutters take the best trees, and the next good ones stand nearer to the grove. They go faster when a beam is dear and the lord wants more. Dead cutters and a promise hold them back. Young trees close old gaps.
// Rule: forest 3.
function comeNearer(food) {
  const { cutters, closed, deal, beam, roots } = food.forest;
  for (const one of cutters) {
    const { ruler } = landOf(food, one.town);
    one.fear *= FORGETS_FEAR;
    const step = closed ? 0 : GOES * Math.sqrt(beam) * (0.5 + wantsMore(ruler)) * (1.5 - roots.left / 2) * less(one.fear, AFRAID) * (deal === null ? 1 : more(food.year - deal, GENERATION, 3));
    one.near = round((one.near + step * (1 - one.near)) * HEALS);
    if (!closed) feel(food, one.town, one.grove, HATES * more(one.near, 0.5));
  }
}

// In the forest, an arrow comes from above and nobody sees who shot it. Tornasel stands in the grass, with only a hedge.
const COVER = { Tornasel: 2 }, IN_THE_TREES = 6, BOWS = 8, FIGHTERS = 0.6;
const side = (food, grove, share, more = {}) => band(food, grove, FIGHTERS * share, 0, { training: BOWS, walls: COVER[grove.name] ?? IN_THE_TREES, loyalty: 9, hope: 7, ...more });
const guards = (food, town, grove, share) => { const lord = army(town, km(town, grove), today(food)); return { ...lord, fighters: part(lord.fighters, share), leader: leads(food.folk, town) ?? null }; };

const ARMS = 0.09, TOO_NEAR = 0.45, SEND = [0.05, 0.2], ANGRY = [0.2, 0.5], REST = 4, BACK = 0.5;
// The cutters come with guards of their lord, and a grove takes its bows.
// Rule: forest 4.
function fights(food, luck, tell) {
  const { cutters, groves: all } = food.forest, { year } = food;
  for (const one of cutters) {
    const own = luck.at('cutters', one.town), grove = all.find(({ name }) => name === one.grove), leader = leaderOf(food, grove.name);
    if (food.forest.closed || year < one.tired || !own.happens(ARMS * more(one.near, TOO_NEAR, 3) * (leader?.courage ?? 5) / 5)) continue;
    const { won, dead } = meet(food, [guards(food, one.town, grove.name, own.near(...SEND)), side(food, grove, own.near(...ANGRY))], [grove], own.at('fight'), SKIRMISH);
    landOf(food, one.town).people -= dead[one.town];
    grove.lost += dead[grove.name] / grove.people;
    one.tired = year + REST;
    if (won) one.near = round(one.near + (1 - one.near) / 5); else { one.near = round(one.near * BACK); one.fear += 1; }
    feel(food, one.town, grove.name, 0.5);
    tell({ what: 'a grove fights the cutters', armies: march(grove.name, one.town), land: grove.name, other: one.town, who: leader?.id, with: landOf(food, one.town).ruler.id, won: !won, dead: dead[one.town] + dead[grove.name] });
  }
}

const MOVES = 0.25, MUCH_FEAR = 0.8, KEEPS_PEACE = 7;
// After a lost fight, or because the lord is wise, the cutters go where fewer people wait for them.
// Rule: forest 5.
function otherEdge(food, luck, tell) {
  const { cutters, closed } = food.forest;
  for (const one of cutters) {
    const own = luck.at('edge', one.town), { ruler } = landOf(food, one.town);
    if (closed || !ruler.id || !own.happens(MOVES * more(one.fear + one.near * more((ruler.loyalty + ruler.cleverness) / 2, KEEPS_PEACE, 8), MUCH_FEAR))) continue;
    const to = own.pick(GROVES.filter((name) => name !== one.grove), (name) => less(quarrel(food, one.town, name), 5) / km(one.town, name) ** 3), from = one.grove;
    feel(food, one.town, from, -1);
    Object.assign(one, { grove: to, near: 0.05, fear: one.fear / 2 });
    tell({ what: 'the cutters go to another edge', land: one.town, other: from, to, who: ruler.id });
  }
}

const GATHERING = 7, EVERY = 10, TOO_MUCH = 2, LONG = 12, TRIES = 0.06, ALL_COME = 0.7, WAR = [0.4, 0.8], OPENS = 0.12, AFTER_THE_LAW = 3;
// Every ten years, all Tassur meet. They close the forest when cutters stand near several groves. When somebody cuts a sacred tree, nobody waits for a meeting. Roots close the paths then, and arrows do the rest.
// Rule: forest 6.
function gathering(food, luck, tell) {
  const { forest, year } = food, { cutters, groves: all, cut } = forest;
  forest.cut = null;
  if (forest.closed) return;
  if (!cut && year % EVERY !== GATHERING) return;
  const anger = sum(cutters, ({ near, town, grove }) => near * quarrel(food, town, grove) / 5) + sum(all, ({ lost }) => 5 * lost);
  if (!cut && !luck.at('gathering').happens(more(anger, TOO_MUCH, 5))) return;
  const [worst] = cut ? [{ grove: cut, town: null }] : cutters.toSorted((one, two) => two.near - one.near);
  forest.closed = year;
  tell({ what: 'the forest closes', land: worst.grove, other: worst.town, tree: Boolean(cut), who: leaderOf(food, worst.grove)?.id });
}

// All groves send bows to one place, but the way through the trees is long.
export function bowsOf(food, grove) {
  const farmers = Math.round(sum(food.forest.groves, ({ name, people }) => people * FIGHTERS * ALL_COME * (name === grove.name ? 1 : less(km(name, grove.name), 800, 2))));
  return side(food, grove, 1, { fighters: { farmers } });
}

// Without beams, a lord sends an army, or gives his word where nobody will cut.
// Rule: forest 7.
function opens(food, luck, tell) {
  const { forest, year } = food, { cutters, groves: all } = forest;
  if (!forest.closed || forest.closed === year) return;
  const end = () => { forest.closed = null; };
  for (const one of cutters) {
    const own = luck.at('war at the edge', one.town), land = landOf(food, one.town);
    if (!land.ruler.id || land.hungry || land.holder || year < Math.max(land.tired, one.tired) || !own.happens(TRIES * push(food, 'the tree') * forest.beam / 3 * 2 * wantsMore(land.ruler) + 0.01)) continue;
    const grove = all.find(({ name }) => name === one.grove);
    const { won, dead } = meet(food, [guards(food, one.town, grove.name, own.near(...WAR)), bowsOf(food, grove)], [], own.at('fight'));
    land.people -= dead[one.town];
    for (const each of all) each.people *= 1 - dead[grove.name] / sum(all, ({ people }) => people);
    one.tired = land.tired = year + REST;
    feel(food, one.town, grove.name, 2);
    const armies = march(grove.name, one.town, ...all.filter((each) => each !== grove).map(({ name }) => name));
    tell({ what: 'a war at the edge of the forest', armies, land: one.town, other: grove.name, who: land.ruler.id, with: leaderOf(food, grove.name)?.id, won, years: year - forest.closed, dead: dead[one.town] + dead[grove.name] });
    if (won) { one.near = 0.5; return end(); }
  }
  const own = luck.at('a deal');
  const speaks = cutters.map(({ town }) => landOf(food, town).ruler).filter(({ id }) => id).toSorted((one, two) => two.loyalty + two.cleverness - one.loyalty - one.cleverness)[0];
  if (!speaks || !own.happens(OPENS * (food.magic.wood?.law ? AFTER_THE_LAW : 1) * more(year - forest.closed, LONG, 2) * 2 * more(speaks.loyalty, 5, 2))) return;
  const town = cutters.find((one) => landOf(food, one.town).ruler === speaks).town;
  tell({ what: 'the forest opens', land: town, who: speaks.id, years: year - forest.closed });
  for (const one of cutters) { one.near = Math.min(one.near, 0.1); feel(food, one.town, one.grove, -1); }
  forest.deal = year;
  end();
}

const DEARER = 5, SLOWLY = 0.4, USUAL = 1;
// A beam becomes dear when fewer cutters bring wood.
// Rule: forest 8.
function price(food) {
  const { forest } = food;
  const comes = forest.closed ? 0.1 : sum(forest.cutters, ({ brings, fear }) => brings * (1 - more(fear, 1.2) / 2));
  forest.beam = round(forest.beam + SLOWLY * (USUAL + DEARER * (1 - comes) - forest.beam));
}

// The wood is full of resin, so a stilt stands for about 40 years. Who cannot pay for new ones sees the floor sink.
const NO_CARTS = 0.5;
const LIFE = 40, PAYS = 2.5, WEAK = 0.55, ASHORE = 0.3, GO = [0.15, 0.4], SMALL = 5000;
// Rule: forest 9.
function stilts(food, luck, tell) {
  const { forest } = food;
  for (const town of ON_STILTS) {
    const land = landOf(food, town), own = luck.at('stilts', town);
    forest.stilts[town] = round(Math.min(1, forest.stilts[town] - 1 / LIFE + (2 - forest.stilts[town]) / LIFE * less(forest.beam, PAYS) / less(USUAL, PAYS) * (1 - NO_CARTS * (land.lack?.wood ?? 0))));
    if (!own.happens(ASHORE * less(forest.stilts[town], WEAK, 16) * less(land.people, 5 * SMALL, 2))) continue;
    const [near] = food.lands.filter(({ name, region, ruler }) => region === 'Tranelle' && ruler?.id && !ON_STILTS.includes(name)).toSorted((one, two) => km(town, one.name) - km(town, two.name));
    const go = land.people * own.near(...GO), gives = own.happens(more(near.ruler.loyalty, 5, 2) * less(quarrel(food, town, near.name), 5));
    for (const what of ['people', 'atFirst']) { land[what] -= go; near[what] += go; }
    // The empty houses give wood for the others.
    forest.stilts[town] = round((forest.stilts[town] + 1) / 2);
    feel(food, town, near.name, gives ? -2 : 2);
    if (!gives) near.obeys = Math.max(1, near.obeys - 0.5);
    tell({ what: 'a town goes ashore', land: town, other: near.name, who: near.ruler.id, gives, went: Math.round(go) });
  }
}

// Dead roots of the burnt woods give the hottest charcoal. Nobody can make new ones, so each year fewer are left.
const DUKES = ['Ferrun', 'Foscar'], ROOTS = 0.6, DIGS = 0.009, AT_WAR = 3, LAST = 0.35, MORE_HATE = 0.15;
// Rule: forest 10.
function roots(food, tell) {
  const { forest: { roots, beam }, news } = food, [one, two] = DUKES;
  const before = roots.left;
  // In a war, the smiths work day and night. When wood is dear, more people burn roots.
  const dig = DIGS * Math.sqrt(beam) * sum(DUKES, (town) => landOf(food, town).people / landOf(food, town).atFirst / 2) * (DUKES.some((town) => news.some(({ what, who, land }) => what === 'attack' && [who, land].includes(town))) ? AT_WAR : 1);
  roots.left = round(roots.left * (1 - dig));
  if (!roots.holds) feel(food, one, two, MORE_HATE * less(roots.left, LAST));
  if (before > LAST && roots.left <= LAST) tell({ what: 'the last roots', land: one, other: two, who: landOf(food, one).ruler.id, with: landOf(food, two).ruler.id });
  // Who wins a war now holds the last woods with roots, and the other one buys charcoal.
  const war = news.find((event) => event.what === 'attack' && DUKES.includes(event.who) && DUKES.includes(event.land));
  const winner = war && (war.won ? war.who : war.land);
  if (!war || winner === roots.holds || roots.left > LAST) return;
  roots.holds = winner;
  tell({ what: 'a duke holds the last roots', land: winner, other: DUKES.find((name) => name !== winner), who: landOf(food, winner).ruler.id });
}

export function forestYear(food, luck, tell) {
  groves(food, luck, tell);
  comeNearer(food);
  fights(food, luck, tell);
  otherEdge(food, luck, tell);
  gathering(food, luck, tell);
  opens(food, luck, tell);
  price(food);
  stilts(food, luck, tell);
  roots(food, tell);
}
