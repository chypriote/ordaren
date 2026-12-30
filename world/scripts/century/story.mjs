// Follows the few long stories of a century: a cut tree, a league of the orders, a school of magic, a crown, a huge beast. A story
// is great when it has many different steps and lasts for years. While the world is quiet, the pressure for the next one rises.
import { feel, friendship, quarrel } from '../food/hunger.mjs';
import { more } from '../shared/scales.mjs';

const GROVES = ({ forest }) => forest.groves.map(({ name }) => name);
const without = (names, not) => [...new Set(names)].filter((name) => name && name !== not);

// "begins" starts a story, and "steps" are what can follow. "also" follows only when it names somebody of the story.
// "lasts" says that it is not over yet. "ends" says who hates or likes whom from then on, for always.
// Rules: century 11, century 13.
export const STORIES = {
  'the tree': {
    lasts: ({ forest }) => forest.closed,
    begins: ['an apprentice tells'],
    steps: ['a new great sword', 'the forest closes', 'the orders punish one of them', 'the orders hunt together', 'the hunt for the druids', 'a war at the edge of the forest', 'the forest opens', 'a town goes ashore'],
    also: ['two orders fight', 'an order breaks', 'an order dies'],
    ends(food) {
      const { cut, law, dead } = food.magic.wood ?? {};
      if (!cut) return null;
      return { how: law ? 'a law' : dead ? 'an empty grove' : 'a closed door', land: cut.order, other: dead ?? cut.grove, hate: GROVES(food).map((grove) => [cut.order, grove]), like: [] };
    },
  },
  'the league': {
    lasts: ({ orders }) => orders.league,
    begins: ['the orders make a league'],
    steps: ['the lords unite', 'the knights found a realm', 'the realm of the knights attacks', 'the league ends'],
    also: ['towns are free again', 'all roads close', 'two orders fight', 'an order breaks', 'an order dies', 'an order takes a town'],
    ends: (food, story) => neighbors(food, story, 'an oath'),
  },
  'the school': {
    begins: ['an open school'],
    steps: ['an accident of a student', 'an order burns a school', 'a student comes back', 'magic for everybody', 'the cabal finds a wizard', 'the schools break', 'the art comes back'],
    also: ['two orders fight', 'an order breaks', 'an order dies', 'all five flows'],
    ends(food, { land, enemy }) {
      if (food.magic.open) return { how: 'wizards', land, other: enemy, hate: [], like: [] };
      return enemy && { how: 'a gate', land, other: enemy, hate: [[land, enemy]], like: [] };
    },
  },
  'the crown': {
    lasts: ({ kings }, { land }) => kings[land]?.crown,
    begins: ['the others unite', 'a crown'],
    also: ['a crown', 'the others unite', 'a lord leaves the coalition', 'the crown goes on', 'an order bends the knee', 'the sea people burn the rafts', 'towns leave a realm', 'a realm breaks at a death', 'a mayor gives towns back', 'the crown is gone', 'the cities choose one leader', 'all roads close', 'a held town rises', 'heirs fight', 'a murder', 'a ruler takes a pass', 'a trap at the peace meeting', 'a new custom'],
    ends: (food, story) => neighbors(food, story, 'neighbors'),
  },
  'the beast': {
    begins: ['a beast walks'],
    steps: ['people fight a beast', 'an order without a home', 'a beast goes back', 'a new faith', 'the end of a new faith', 'the watch begins again'],
    also: ['brigands move in', 'an order dies', 'an order is taken in', 'brigands attack a town'],
    ends: (food, { land, place }) => ({ how: 'an empty road', land, other: place, hate: [], like: [] }),
  },
};
const FRIENDS = 5;
// The lords who fought together, or the towns that it touched when no lords came together.
function neighbors(food, { land, lords, names }, how) {
  const [first, ...others] = (lords.length ? lords : names.filter((name) => name !== land && !food.orders.all[name] && known(food, name))).slice(0, FRIENDS);
  return first && { how, land: first, other: land, lords: [first, ...others], hate: [first, ...others].map((lord) => [lord, land]), like: others.map((lord) => [first, lord]) };
}

export const firstStory = () => ({ since: 0, now: [], told: {}, stays: [] });

// After so many years without a great story, a step is up to nine times as likely.
const QUIET = 30, MOST = 8;
// The same kind waits for about as long as people can remember it from their grandparents. Another one waits while one is running.
const REMEMBERED = 80, WHILE_ANOTHER = 0.5;
// How much more easily an open conflict takes its next step, or a new one begins.
// Rules: century 11, century 12.
export function push({ story, year }, kind) {
  const told = story.told[kind], running = story.now.find((one) => one.kind === kind), other = story.now.some((one) => one.kind !== kind && isGreat(one));
  return (running || told === undefined ? 1 : more(year - told, REMEMBERED)) * (other && !running ? WHILE_ANOTHER : 1) * (1 + MOST * more(year - story.since, QUIET, 3));
}

// A great story has more than five different steps, over ten years or more, and three or more towns or orders are in it.
const STEPS = 6, YEARS = 10, NAMES = 3;
export const isGreat = ({ steps, since, last, names }) => steps.length >= STEPS && last - since >= YEARS && names.length >= NAMES;

const parties = ({ land, other, members = [], from, place }) => [land, other, place, ...members, from].flat().filter((name) => typeof name === 'string' && name);
const stepOf = ({ what, again }) => (again ? `${what} again` : what);

// Which story an event belongs to.
function follows({ story, kings }, event) {
  for (const [kind, { begins, steps = [], also = [] }] of Object.entries(STORIES)) {
    const one = story.now.find((now) => now.kind === kind && (kind !== 'the crown' || [event.land, event.other].includes(now.land)));
    if (one && ([...begins, ...steps].includes(event.what) || (also.includes(event.what) && parties(event).some((name) => one.names.includes(name))))) add(one, event);
    else if (!one && begins.includes(event.what)) {
      // A crown begins with the first town that this family took.
      const rise = kind === 'the crown' && kings[event.land]?.began;
      const first = { kind, land: event.land, place: event.place ?? null, since: rise || event.year, last: event.year, cause: event.id, steps: rise ? ['a realm grows'] : [], names: [], lords: [], enemy: null };
      story.now.push(first);
      add(first, event);
    }
  }
}
function add(one, event) {
  const step = stepOf(event);
  // Ten battles are one step. An old enemy who takes one more town does not keep the story alive.
  const { begins, steps = [] } = STORIES[one.kind], isNew = !one.steps.includes(step);
  if (isNew) one.steps.push(step);
  if (isNew || [...begins, ...steps].includes(event.what)) Object.assign(one, { last: event.year, cause: event.id });
  one.names = without([...one.names, ...parties(event)]);
  if (['the lords unite', 'the others unite'].includes(event.what)) one.lords = without([...one.lords, ...(event.lords ?? [])], one.land);
  if (event.what === 'an order burns a school') one.enemy = event.land;
}

// A story in which nothing happens for so many years is over.
const SILENT = 12;
// Each year, the two sides tell the story again, so their hate or their friendship comes back to this.
const STAYS = 6, COMES_BACK = 0.2;
const known = (food, name) => Boolean(food.orders.all[name] || food.lands.some((land) => land.name === name) || GROVES(food).includes(name));
// Rules: century 11, century 13.
export function storyYear(food, events, luck, tell) {
  const { story, year, half } = food;
  for (const event of events) follows(food, event);
  if (half === 1) return;
  story.stays = story.stays.filter(({ one, two }) => known(food, one) && known(food, two));
  for (const { one, two, likes } of story.stays) {
    const now = likes ? friendship(food, one, two) : quarrel(food, one, two);
    if (now < STAYS) feel(food, one, two, (likes ? -1 : 1) * COMES_BACK * (STAYS - now));
  }
  for (const one of [...story.now]) {
    if (STORIES[one.kind].lasts?.(food, one)) { one.last = year; continue; }
    if (!luck.at(one.kind, one.land).happens(more(year - one.last, SILENT, 6))) continue;
    story.now = story.now.filter((other) => other !== one);
    if (!isGreat(one)) continue;
    const end = STORIES[one.kind].ends(food, one);
    if (!end) continue;
    story.told[one.kind] = story.since = year;
    const { hate, like, ...about } = end;
    for (const [list, likes] of [[hate, false], [like, true]]) for (const [first, second] of list) story.stays.push({ one: first, two: second, likes });
    tell({ what: 'what stays', kind: one.kind, ...about, years: year - one.since, steps: one.steps, from: one.cause });
  }
}
