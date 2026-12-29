// Decides how much water the clans of the Dry Sea have, what a thirsty clan does, how slave hunters find a hidden place, and how a clan dies or returns.
import { band, leaderOf, meet, noSeat, SKIRMISH } from './band.mjs';
import { feel, quarrel } from '../food/hunger.mjs';
import { firstDay } from '../shared/lists.mjs';
import { DEATHS } from '../food/village.mjs';
import { CAUGHT } from '../food/mines.mjs';
import { isFalse, newPerson } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { PLACE } from '../shared/roads.mjs';
import { kilometers } from '../../../names/regions.mjs';
import { today } from '../towns/state.mjs';
import { army, join } from '../war/army.mjs';
import { weather } from '../food/harvest.mjs';

const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const spot = ({ x, y }) => ({ longitude: x, latitude: y });
// The Sorenai have their own paths, which no other people knows. A path is never straight.
const NOT_STRAIGHT = 1.3;
const km = (one, two) => (one === two ? 0 : Math.round(kilometers(spot(PLACE[one]), spot(PLACE[two])) * NOT_STRAIGHT));

// The clans with a name: where each one lives, and where its water comes from, as in the page Sorenai of the wiki.
const CLANS = {
  Nunareshi: ['Nunosemi', 'ice'], Tianoreshi: ['Mamenoga', 'mist'], Jinorashi: ['Baitegan', 'well'], Angareshi: ['Anganato', 'mist'],
  Naerenshi: ['Oremul', 'ice'], Yanureshi: ['Shionate', 'well'], Doloneshi: ['Doloneshi', 'well'], Meoranshi: ['Mizubari', 'ice'],
  Isulenshi: ['Anganato', 'mist'], Umiranshi: ['Modorumi', 'well'], Benorashi: ['Benisho', 'ice'], Sazaneshi: ['Meonangi', 'well'],
};
const DEAD = 'Oruneshi', OTHERS = 'the other clans of the Dry Sea', MIROVA = 'Modorumi';
// All of them with their slaves, as in the page about how many people live there, and a clan of the usual size.
const ALL = 65000, A_CLAN = 475, FIGHTERS = 120 / 475;
const inPlace = Object.fromEntries(firstDay('places').map(({ place, people }) => [place, +people]));

// Water is counted in years: what one person drinks in a year is 1. A tank of 550 cubic meters is enough for a village for about this part of a year.
const FULL = 0.7;
const first = (name, place, from, people) => ({ name, place, from, people, gets: people, atFirst: people, tank: FULL * people, dry: 0, tired: 0, lost: null });
export const firstDrySea = () => {
  const clans = Object.entries(CLANS).map(([name, [place, from]]) => first(name, place, from, Math.min(A_CLAN, inPlace[place] ?? A_CLAN)));
  return { clans, others: first(OTHERS, 'Sorenamai', 'ice', ALL - sum(clans, ({ people }) => people)), wells: 1, silent: 0, known: 1, shore: null, ring: true };
};

// Births among the Sorenai for 1,000 people in a year. Hunters take 5 of 1,000 each year, and they still survive.
const SORENAI_BIRTHS = 42;
const GROWS = (SORENAI_BIRTHS - DEATHS) / 1000;
// The water in the ground comes from the ice of many years.
const SLOW = 0.75, SAVES = 0.05, THIRST = 0.03, DIE = 0.3, FORGETS = 0.8, NEW_WELLS = 0.01, ROOM = 1.1, CROWDED = 1.08;

// One year of water. When the tank is not full, the keeper gives smaller shares, and the own one is the smallest.
// Rule: clans 8.
export function drinks(clan, comes) {
  const { people, gets } = clan, full = FULL * people;
  const tank = clan.tank + gets * comes - people * (clan.tank < full ? 1 - SAVES : 1);
  clan.tank = Math.min(full, Math.max(0, tank));
  const miss = Math.max(0, -tank) / people;
  clan.dry = clan.dry * FORGETS + (miss < THIRST ? 0 : Math.min(1, miss * 5));
  const dead = miss < THIRST ? 0 : people * miss * DIE;
  // Small shares also mean fewer children.
  clan.people += people * GROWS * less(people / clan.gets, CROWDED, 16) - dead;
  // When a clan grows, some of its young people open one of the covered wells that the clans once left. The best ones are taken first.
  if (clan.people > gets) clan.gets += people * NEW_WELLS * less(gets / clan.atFirst, ROOM, 8);
  return dead;
}

function water(food, luck, tell) {
  const { drySea } = food.clans, { clans, others } = drySea, { year } = food;
  const ice = weather(year, luck.at('ice')), own = luck.at('mist');
  drySea.wells = +(drySea.wells * SLOW + ice * (1 - SLOW)).toFixed(5);
  const from = { ice, well: drySea.wells, mist: weather(year, own) };
  const dead = sum([...clans, others], (clan) => drinks(clan, clan === others ? (from.ice + from.well + from.mist) / 3 : from[clan.from]));
  // The hunters take most of their people from the small clans in the north.
  others.people = Math.max(0, others.people - food.mines.caught);
  if (dead > 20) tell({ what: 'empty tanks', land: OTHERS, clans: clans.filter(({ tank }) => tank === 0).map(({ name }) => name), dead: Math.round(dead), why: ice < 1 ? 'the ice' : drySea.wells < 1 ? 'the wells' : 'too many people' });
}

const bandOf = (food, clan, far, more) => band(food, clan, FIGHTERS, far, more);
// A neighbor with water gives a part of it, when it has no old quarrel and a loyal keeper.
const FAR = 600, GIVES = 0.25, ASKS = 0.6, ENEMY = 3;
// Rule: clans 9.
function shares(food, luck, tell) {
  const { clans, others } = food.clans.drySea;
  for (const clan of clans.filter(({ tank }) => tank === 0)) {
    const own = luck.at('shares', clan.name);
    const near = clans.filter((one) => one !== clan && one.tank > 0).find((one) => own.happens(ASKS * more(one.tank / (FULL * one.people), 0.5) * less(quarrel(food, clan.name, one.name), ENEMY) * less(km(clan.place, one.place), FAR) * (leaderOf(food, one.name)?.loyalty ?? 5) / 6));
    const gives = near ?? (own.happens(ASKS * more(others.tank / (FULL * others.people), 0.5)) ? others : null);
    if (!gives) continue;
    const water = Math.min(gives.tank * GIVES, clan.people * GIVES);
    gives.tank -= water;
    clan.tank += water;
    if (near) feel(food, clan.name, near.name, -1);
    if (near) tell({ what: 'a clan shares its water', land: near.name, other: clan.name, who: leaderOf(food, near.name)?.id });
  }
}

// Two clans fight for a place where the mist comes, or for a field. Nobody breaks a well.
const FIGHTS = 0.05, OLD = 5, THIRSTY = 3, TAKES = 0.2, REST = 3, FAR_TO_FIGHT = 2500;
// Rule: clans 10.
function skirmish(food, luck, tell) {
  const { clans } = food.clans.drySea, { year } = food;
  for (const [i, one] of clans.entries()) for (const two of clans.slice(i + 1)) {
    const own = luck.at('mist', one.name, two.name), far = km(one.place, two.place);
    if (year < Math.max(one.tired, two.tired) || !own.happens(FIGHTS * more(quarrel(food, one.name, two.name), OLD) * less(far, FAR_TO_FIGHT) * (1 + THIRSTY * Math.max(one.dry, two.dry)))) continue;
    const [comes, waits] = one.dry >= two.dry ? [one, two] : [two, one];
    const armies = [{ who: comes.name, from: comes.place, to: waits.place }];
    const { won, dead } = meet(food, [bandOf(food, comes, far), bandOf(food, waits, 0)], clans, own.at('fight'), SKIRMISH);
    const [winner, loser] = won ? [comes, waits] : [waits, comes], takes = loser.gets * TAKES;
    loser.gets -= takes;
    winner.gets += takes;
    one.tired = two.tired = year + REST;
    feel(food, one.name, two.name, 0.5);
    tell({ what: 'two clans fight for water', armies, land: comes.name, other: waits.name, won, thirsty: comes.dry > 0.2, dead: sum(Object.values(dead), (n) => n), who: leaderOf(food, winner.name)?.id });
  }
}

// The companies of Mirova. New people come to them all the time, so each year begins with their usual number of fighters.
const companies = firstDay('companies-clans-and-bandits').filter(({ where }) => where.endsWith('of Mirova'));
const company = ({ name, fighters }, share = 1) => ({ name, fighters: { farmers: 0, soldiers: Math.round(fighters * share) }, days: 0, carts: 0, bearers: [], training: 6, loyalty: 4, hope: 5, walls: 0 });
const [HUNTERS] = firstDay('companies-clans-and-bandits').filter(({ name }) => name === 'Slave hunters');

const WALKS = 0.25, DRY = 1.5, ON_THE_SALT = 0.03, A_SHORE = 1.1, AT_THE_WELL = [0.2, 0.6], HELPS = 0.7, ALL_FIGHT = 1.5 * FIGHTERS;
// Rule: clans 11.
function toMirova(food, luck, tell) {
  const { drySea } = food.clans, { clans, others } = drySea;
  // One of the many clans whose names the wiki does not tell can go too.
  for (const clan of [...clans.filter(({ place }) => place !== MIROVA), others]) {
    const own = luck.at('walks', clan.name);
    if (!own.happens(WALKS * more(clan.dry, DRY, 8))) continue;
    const small = clan === others ? { ...clan, people: A_CLAN } : clan, far = clan === others ? 1500 : km(clan.place, MIROVA);
    const walk = small.people * ON_THE_SALT * far / 1000;
    // A company moves around the sea, so only a part of it stands at its well. They want the water of the company with the fewest fighters, and the Umiranshi, who live there, help them.
    const there = clans.find(({ place }) => place === MIROVA), weak = companies.toSorted((one, two) => one.fighters - two.fighters).slice(0, 2);
    // Behind them there is no water, so everybody who can hold a spear fights.
    const other = own.pick(weak), goes = { name: clan.name, people: small.people - walk };
    const side = bandOf(food, goes, far, { fighters: { farmers: Math.round((goes.people + (there?.people ?? 0) * HELPS) * ALL_FIGHT) }, loyalty: 9, hope: 8 });
    const { won, dead } = meet(food, [side, company(other, own.near(...AT_THE_WELL))], [], own.at('fight'));
    const all = walk + dead[clan.name];
    const armies = [{ who: clan === others ? 'A clan' : clan.name, from: clan.place, to: MIROVA }];
    clan.people -= all;
    if (won) {
      if (clan === others) { others.people -= goes.people - dead[clan.name]; if (there) { there.people += (goes.people - dead[clan.name]) / 2; there.gets += goes.people / 2 * A_SHORE; } }
      else Object.assign(clan, { place: MIROVA, from: 'well', gets: clan.people * A_SHORE, tank: clan.people * FULL / 2, dry: 0 });
    }
    clan.dry *= 0.5;
    drySea.known *= 1.05;
    tell({ what: 'a clan walks to Mirova', armies, land: clan === others ? 'A clan' : clan.name, other: other.name, won, dead: Math.round(all), who: leaderOf(food, clan.name)?.id });
  }
}

// The day when all clans count how many they are. They have more fighters than anybody in the north thinks.
const TOGETHER = 0.12, ALL_DRY = 0.8, SEND = [0.15, 0.4], SECRET = 1.6, FEARED = 0.4, COME = [0.1, 0.7];
// Rule: clans 12.
function allTogether(food, luck, tell) {
  const { drySea } = food.clans, { clans, others } = drySea, own = luck.at('together');
  if (drySea.shore || !own.happens(TOGETHER * more(others.dry, ALL_DRY, 8))) return;
  const lead = clans.map(({ name }) => leaderOf(food, name)).filter(Boolean).toSorted((one, two) => two.courage + two.loyalty - one.courage - one.loyalty)[0];
  const people = others.people * own.near(...SEND), hunters = { ...company(HUNTERS), training: 7 };
  // The companies hate each other, so none of them sends all of its fighters.
  const comes = bandOf(food, { name: OTHERS, people }, 1500, { leader: lead ?? null, hope: 7 });
  const { won, dead } = meet(food, [comes, join('Mirova', [...companies.map((one) => company(one, own.near(...COME))), hunters, army('Timpoz', 770, today(food))])], [], own.at('fight'));
  others.people -= dead[OTHERS];
  others.dry = 0;
  const land = food.lands.find(({ name }) => name === 'Timpoz');
  land.people -= dead.Mirova * 0.3;
  // The north knows now how many they are. After a won battle, few hunters dare to go south. After a lost one, all of them know the way.
  if (won) { drySea.shore = food.year; others.gets += people * A_SHORE; food.mines.caught *= FEARED; } else { food.mines.caught *= SECRET; drySea.known *= SECRET; }
  const armies = [{ who: OTHERS, from: others.place, to: MIROVA }, { who: 'Timpoz', from: 'Timpoz', to: MIROVA }];
  tell({ what: 'all clans come out', armies, land: 'Modorumi', who: lead?.id, won, came: Math.round(people * FIGHTERS), dead: dead[OTHERS] + dead.Mirova });
}

// The more hunters go south, the sooner one of them sees salt that is too clean. After each hunt, the Doloneshi move the marks.
const FINDS = 0.0045, NORMAL = CAUGHT, MOVES_MARKS = 0.5, SLOWLY = 0.7, CAGES = 0.4;
// Rule: clans 13.
function found(food, luck, tell) {
  const { drySea } = food.clans, { clans } = drySea, { year, mines } = food;
  const marks = clans.some(({ name }) => name === 'Doloneshi');
  drySea.known = 1 + (drySea.known - 1) * (marks ? MOVES_MARKS : SLOWLY);
  for (const clan of clans) {
    const own = luck.at('found', clan.name);
    // A large place defends itself, and hunters know it.
    if (!own.happens(FINDS * mines.caught / NORMAL * drySea.known * less(inPlace[clan.place] ?? A_CLAN, 2000))) continue;
    const leader = leaderOf(food, clan.name), fights = own.happens(0.08 * (leader?.courage ?? 5));
    let dead = 0, taken = 0, won = false;
    if (fights) {
      const hunt = { ...company(HUNTERS), name: 'the hunters', fighters: { farmers: 0, soldiers: Math.round(own.near(40, 120)) } };
      const end = meet(food, [hunt, bandOf(food, clan, 0)], [clan], own.at('fight'));
      [won, dead] = [!end.won, end.dead[clan.name]];
      if (!won) taken = clan.people * CAGES * own.near(0.4, 1);
    } else { dead = clan.people * own.near(0.03, 0.15); taken = clan.people * own.near(0, 0.1); clan.people -= dead; }
    clan.people -= taken;
    mines.sorenai += taken;
    clan.lost = taken > 20 ? year : clan.lost;
    if (!won) clan.gets *= 0.9;
    tell({ what: 'hunters find a hidden place', armies: [{ who: 'the slave hunters', from: 'Timpoz', to: clan.place }], land: clan.name, fights, won, dead: Math.round(dead), taken: Math.round(taken), who: leader?.id });
  }
}

const FAR_SOUTH = 0.004;
// The more the hunters catch, the farther they walk, until they find a small settlement of the far south that never fought.
// Rule: clans 17.
function farSouth(food, luck, tell) {
  const own = luck.at('far south');
  if (!own.happens(FAR_SOUTH * food.mines.caught / NORMAL)) return;
  const how = own.pick(['win', 'stranger', 'leave']);
  tell({ what: 'a far settlement learns to fight', land: 'the far south', how, dead: how === 'leave' ? 0 : Math.round(own.near(5, 40)) });
}

// Somebody whose own people are in the cages can buy them back with the way to another clan. It happened 700 years ago.
const SELLS = 0.18, PRICE = 0.35, KEEP_WORD = 0.4, ALONE = 0.93, FORGOTTEN = 40;
// Rule: clans 14.
function sells(food, luck, tell) {
  const { drySea } = food.clans, { clans } = drySea, { year, mines } = food;
  for (const clan of clans.filter(({ lost }) => lost && lost < year && year - lost < 6)) {
    const own = luck.at('sells', clan.name), leader = leaderOf(food, clan.name);
    const other = clans.filter((one) => one !== clan).toSorted((one, two) => quarrel(food, clan.name, two.name) - quarrel(food, clan.name, one.name) || km(clan.place, one.place) - km(clan.place, two.place))[0];
    if (!other || clan.outcast || !own.happens(SELLS * (leader ? isFalse(leader) : 0.15) * (1 + quarrel(food, clan.name, other.name) / 5))) continue;
    const taken = other.people * PRICE * own.near(0.5, 1.5), kept = own.happens(KEEP_WORD);
    other.people -= taken;
    other.lost = year;
    mines.sorenai += taken;
    if (kept) { clan.people += 40; mines.sorenai -= 40; }
    clan.outcast = year;
    tell({ what: 'one clan sells another', land: clan.name, other: other.name, who: leader?.id, kept, taken: Math.round(taken) });
  }
  // Nobody trades, speaks or marries with such a clan again, so its people leave it one by one.
  for (const clan of clans) if (clan.outcast) { const away = clan.people * (1 - ALONE) * less(year - clan.outcast, FORGOTTEN, 8); clan.people -= away; drySea.others.people += away; }
}

// A small clan can end in one bad winter. Then all others stop their fights for one year and close its tank.
const FEW = 12;
// Rule: clans 15.
function ends(food, luck, tell) {
  const { drySea } = food.clans, { year } = food;
  for (const clan of [...drySea.clans]) {
    if (!luck.at('ends', clan.name).happens(less(clan.people, FEW, 5))) continue;
    drySea.clans = drySea.clans.filter((one) => one !== clan);
    drySea.others.people += clan.people;
    if (!clan.outcast) drySea.silent = year + 1;
    tell({ what: 'a clan dies', land: clan.name, place: clan.place, outcast: Boolean(clan.outcast), who: leaderOf(food, clan.name)?.id });
    noSeat(food, clan.name);
  }
}

// When the slaves of the crevices are free, people come home who were born in the mines. Somebody among them has an old ring.
const COME_HOME = 0.5, HAS_THE_RING = 0.6, NEW_CLAN = [120, 400];
// Rule: clans 16.
function returns(food, luck, tell) {
  const { drySea } = food.clans, { folk, mines, news } = food;
  if (!news.some(({ what, falls }) => what === 'a revolt in the crevices' && !falls)) return;
  const own = luck.at('returns');
  // Of ten slaves, about four stay in the crevices, dead or alive, as in the rule for the revolt. Half of the others live through the walk.
  let home = mines.sorenai * 1.5 * COME_HOME;
  drySea.others.people += home;
  if (!drySea.ring || !own.happens(HAS_THE_RING)) return;
  const old = Object.values(folk.all).find((one) => !one.dead && one.group === DEAD);
  const who = old ?? newPerson(folk, own, { home: MIROVA, group: DEAD, people: 'Sorenai', faith: 'None', family: '', years: Math.round(own.near(35, 65)) });
  Object.assign(who, { is: '', home: MIROVA });
  home = Math.min(home, own.near(...NEW_CLAN));
  drySea.others.people -= home;
  drySea.ring = false;
  // The clans say yes or no together. Loyal keepers give the lava field back.
  const keepers = drySea.clans.map(({ name }) => leaderOf(food, name)).filter(Boolean);
  const land = own.happens(sum(keepers, ({ loyalty }) => loyalty) / Math.max(1, keepers.length) / 7);
  drySea.clans.push({ ...first(DEAD, land ? 'Nunosemi' : MIROVA, land ? 'ice' : 'well', home), gets: home * (land ? 1.1 : 0.95) });
  tell({ what: 'a dead clan returns', land: DEAD, who: who.id, first: Boolean(old), gets: land, people: Math.round(home) });
}

export function drySeaYear(food, luck, tell) {
  const { drySea } = food.clans;
  returns(food, luck, tell);
  water(food, luck, tell);
  shares(food, luck, tell);
  if (food.year > drySea.silent) skirmish(food, luck, tell);
  toMirova(food, luck, tell);
  allTogether(food, luck, tell);
  found(food, luck, tell);
  farSouth(food, luck, tell);
  sells(food, luck, tell);
  ends(food, luck, tell);
}
