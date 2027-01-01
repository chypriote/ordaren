// The dangers in one place that stay until somebody ends them, and the bands that go against them.
import { rules, landIn } from '../shared/lists.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { less, more } from '../shared/scales.mjs';
import { seatOfOrder } from '../orders/splits.mjs';
import { fullName, isAdult, seatsOf } from '../people/people.mjs';
import { dies, seatOfTown } from '../people/seats.mjs';

export const KINDS = rules('troubles').map((row) => ({ ...row, where: new RegExp(row.where), ...Object.fromEntries(['per_century', 'dead', 'grain', 'obeys', 'grows', 'locals', 'alone'].map((what) => [what, +row[what]])) }));

export const firstTroubles = () => ({ open: [], bands: [] });

// How much more often a trouble comes when its cause happened in this year.
const CAUSED = 3;
// A town that has a trouble gets a second one seldom.
const TWICE = 0.1;
// The white stones of a stack that a great beast grows beside, and how far from it.
const NEAR_STACK = 300;

// Rule: troubles 1.
function starts(food, events, luck, tell) {
  const { troubles, lands, year, orders } = food;
  const places = lands.filter(({ name, ruler }) => (ruler && PLACE[name]) || name === 'the crevices');
  const stacks = Object.values(orders.all).map(({ name }) => seatOfOrder(food, name)).filter((place) => PLACE[place]);
  const nearStack = (name) => 1 + 10 * Math.max(0, ...stacks.map((stack) => { const km = PLACE[name] && way(stack, name)?.km; return km === undefined ? 0 : 1 - more(km, NEAR_STACK, 2); }));
  for (const kind of KINDS) {
    const own = luck.at(year, kind.name);
    const caused = kind.after && events.some(({ what }) => what === kind.after);
    if (!own.happens((kind.per_century / 100) * (caused ? CAUSED : 1) / (kind.after ? 1 + (CAUSED - 1) / 2 : 1))) continue;
    const fits = places.filter(({ name, region }) => kind.where.test(`${region} ${[].concat(PLACE[name]?.k ?? '').join(' ')}`));
    if (!fits.length) continue;
    const land = own.pick(fits, ({ name }) => (troubles.open.some(({ place }) => place === name) ? TWICE : 1) * (kind.name === 'great beast' ? nearStack(name) : 1));
    troubles.open.push({ kind: kind.name, place: land.name, since: year, size: 1 });
    tell({ what: 'a trouble starts', land: land.name, kind: kind.name, why: caused ? kind.after : null });
  }
}

// Rule: troubles 2.
function harms(land, kind, { size }) {
  const dead = Math.min(land.people / 20, kind.dead * size);
  land.people -= dead;
  land.store -= land.store * Math.min(1, kind.grain * size);
  if (land.obeys !== undefined) land.obeys = Math.max(1, land.obeys - kind.obeys);
  return dead;
}

const LARGE = 3, NEARLY_ALONE = 5;
const BAND_COMES = 0.12, KNOWN_AFTER = 2, ANSWERS = 3, FAR_FOR_A_BAND = 1500, EVEN = 2.5, KEEPS_TOGETHER = 20;

// A hero goes to a danger, seldom to a far one, so often in a year for each step of its size, and counts for so many in a fight.
const HERO_GOES = 0.3, WAY_OF_A_HERO = 3000, TOO_OLD = 50, HERO_WORTH = 3, DIES_LOST = 0.35, DIES_WON = 0.05;
// Which ambition makes a hero take the rule of a town that the hero freed.
const RULES = [7.5, 5];

// The crevices are no one place, so the way goes to Nocant in them.
const onRoad = (name) => (name === 'the crevices' ? 'Nocant' : name);
// Rulers stay at home.
const ready = (folk, one, place) => isAdult(folk, one) && !one.fled && folk.year - one.born <= TOO_OLD && !seatsOf(folk, one.id).length && PLACE[one.home] && way(one.home, onRoad(place));

// A hero hears of a danger, more often when it is large. The hero takes the own band, joins a near one, or gathers a new one.
// Rule: heroes 5.
function heroComes(food, trouble, luck) {
  if (!food.heroes) return null;
  const { folk, troubles } = food;
  const hero = Object.values(folk.all).find((one) => one.hero && ready(folk, one, trouble.place) && luck.happens(HERO_GOES * trouble.size * less(way(one.home, onRoad(trouble.place)).km, WAY_OF_A_HERO, 4)));
  if (!hero) return null;
  const own = troubles.bands.find((band) => band.hero === hero.id) ?? troubles.bands.find((band) => !band.hero && way(onRoad(band.from), hero.home)?.km < FAR_FOR_A_BAND);
  return Object.assign(own ?? { from: hero.home, people: Math.round(luck.near(3, 6)), wins: 0, since: food.year }, { hero: hero.id });
}

// A town without a rightful ruler, or a hero who won twice: an ambitious hero takes the rule.
// Rule: heroes 6.
function takesSeat(food, trouble, hero, luck, tell) {
  const { folk } = food;
  const seat = seatOfTown(folk, trouble.place);
  if (!seat || seatsOf(folk, hero.id).length || !luck.happens(more(hero.ambition, ...RULES))) return;
  const before = folk.all[seat.holder];
  Object.assign(seat, { holder: hero.id, since: folk.year, weak: 0 });
  for (const what of ['regent', 'behind', 'with']) delete seat[what];
  tell({ what: 'a hero takes a seat', land: trouble.place, who: hero.id, name: fullName(hero), before: fullName(before) });
}

// A band that is near goes to the next trouble. Or new people meet at it.
// Rule: troubles 5.
function comes(food, trouble, luck) {
  const age = food.year - trouble.since;
  const near = food.troubles.bands.find((band) => way(onRoad(band.from), onRoad(trouble.place))?.km < FAR_FOR_A_BAND && luck.happens(0.5));
  if (near) return near;
  if (!luck.happens(BAND_COMES * more(age + 1, KNOWN_AFTER, 2) * more(trouble.size + 1, ANSWERS, 2) * 2)) return null;
  return { from: trouble.place, people: Math.round(luck.near(3, 6)), wins: 0, since: food.year };
}

// Rules: troubles 5, troubles 6.
function fights(food, trouble, band, luck, tell) {
  const { bands } = food.troubles;
  let hero = band.hero && food.folk.all[band.hero];
  if (!hero || !ready(food.folk, hero, trouble.place)) hero = null;
  const won = luck.happens(more((band.people + (hero ? HERO_WORTH : 0)) / trouble.size, EVEN, 2));
  const fell = Boolean(hero) && luck.at('hero').happens(won ? DIES_WON : DIES_LOST);
  if (fell) {
    dies(food.folk, hero, 'a battle');
    delete band.hero;
  }
  const fallen = Math.min(band.people, Math.round(luck.near(0, won ? 1.4 : band.people)));
  band.people -= fallen;
  if (won) { band.wins++; band.since = food.year; } else trouble.size++;
  const at = bands.indexOf(band);
  if (at >= 0 && (band.people < 2 || band.wins > 1)) bands.splice(at, 1);
  else if (at < 0 && band.people >= 2 && won) bands.push(band);
  tell({ what: won ? 'a band ends a trouble' : 'a band fails', land: trouble.place, kind: trouble.kind, from: band.from, people: band.people, fallen, ...(hero && { who: hero.id, name: fullName(hero), fell }) });
  if (won && hero && !fell && (trouble.kind === 'usurper' || band.wins > 1)) takesSeat(food, trouble, hero, luck.at('seat'), tell);
  if (won && band.wins > 1 && band.people >= 2) {
    const as = luck.happens(0.5) ? 'a company' : 'a noble family';
    tell({ what: 'a band settles', land: trouble.place, from: band.from, as });
    // Others from the roads join the band.
    const region = landIn(food.lands, trouble.place)?.region, many = band.people + Math.round(Math.min(JOIN, food.bandits[region] ?? 0));
    // The company starts with the other ones, when their year comes.
    if (as === 'a company') food.starting = [...(food.starting ?? []), { camp: trouble.place, region, many, own: band.people, why: 'a band', honour: 7 }];
  }
  return won;
}

const JOIN = 30;
// One year of all troubles. "events" are the events of this year, the causes of new ones.
// Rules: troubles 3, troubles 4.
export function troublesYear(food, events, luck, tell) {
  const { troubles, lands, year } = food;
  troubles.bands = troubles.bands.filter((band) => year - band.since < KEEPS_TOGETHER);
  troubles.open = troubles.open.filter((trouble) => {
    const kind = KINDS.find(({ name }) => name === trouble.kind), land = lands.find(({ name }) => name === trouble.place);
    if (!land || land.people < 1) return false;
    const own = luck.at(year, trouble.kind, trouble.place, trouble.since);
    trouble.dead = (trouble.dead ?? 0) + harms(land, kind, trouble);
    const end = (how) => tell({ what: 'a trouble ends', land: land.name, kind: trouble.kind, how, dead: trouble.dead });
    // A hero who hears of it comes before the town helps itself.
    const led = heroComes(food, trouble, own.at('hero'));
    if (led) return !fights(food, trouble, led, own.at('fight'), tell);
    if (own.happens(kind.locals / trouble.size ** 2)) { end('locals'); return false; }
    if (own.happens(kind.alone * more(year - trouble.since, NEARLY_ALONE, 3))) { end('alone'); return false; }
    const band = comes(food, trouble, own.at('band'));
    if (band) return !fights(food, trouble, band, own.at('fight'), tell);
    if (own.happens(kind.grows)) {
      trouble.size++;
      if (trouble.size === LARGE) tell({ what: 'a trouble grows', land: land.name, kind: trouble.kind });
    }
    return true;
  });
  starts(food, events, luck, tell);
}

// What the chronicle says: how each kind starts, grows, and ends without a band.
const TEXT = {
  'great beast': [(land) => `An animal that lived for years beside a store of white stones grows very large, and takes people near ${land}`, 'The people of the town track the great beast, and kill it', 'The great beast finds no more stones, gets weak and dies'],
  wizard: [(land) => `A wizard comes to ${land}, sent away from a hidden town, and rules it with magic`, 'The people of the town kill the wizard in the deep night', 'The magic wears the wizard out'],
  cult: [(land) => `Travellers disappear near ${land}, because people in a hidden place give them to the dark`, 'The people of the town find the hidden place, and hang the ones who did it', 'A better time comes, and the cult breaks up'],
  usurper: [(land) => `Somebody takes the rule of ${land} by force`, 'The town rises and drives the usurper out', 'The usurper dies, and the old family comes back'],
  'island raiders': [(land) => `Families who lost their ground come from the islands with the tide, and rob ${land}`, 'The people of the town wait for them at high water, and beat them', 'The families get ground again, and stay away'],
  caldorso: [(land) => `Caldorso lose their ground, and come to the warm ovens of ${land}`, 'The people of the town kill them one by one', 'Their ground gets better, and they go back'],
  'held bridge': [(land) => `Fighters hold the bridge near ${land}, and take a toll`, 'The people of the town take the bridge back', 'Caravans take another way, and the fighters leave'],
  'risen mine': [(land) => `Prisoners and slaves take a mine in ${land}, and the path to it`, 'The guards take the mine back', 'The people in the mine run out of food, and go away'],
  'clan that goes south': [(land) => `A clan of Medrenne loses its herds, walks south, and fights for land at ${land}`, 'The people of the town drive the clan back', 'The clan gets land, and stays'],
  'company without pay': [(land) => `Fighters whom nobody pays hold the harbour of ${land}`, 'The town pays them, and they leave', 'The fighters go home one by one'],
  'killer without a face': [(land) => `In ${land}, somebody kills the members of one family after the other, for an old secret`, 'A judge of the town finds the killer', 'The last one of the family dies, and the killing stops'],
};
const NAME = (kind) => `the ${kind === 'caldorso' ? 'Caldorso' : kind}`;
const capital = (text) => text[0].toUpperCase() + text.slice(1);

export const TROUBLES_TOLD = {
  'a trouble starts': ({ land, kind }) => `${capital(TEXT[kind][0](land))}.`,
  'a trouble grows': ({ land, kind }) => `Nobody stops ${NAME(kind)} of ${land}, and it grows stronger.`,
  'a trouble ends': ({ land, kind, how }) => `${capital(TEXT[kind][how === 'locals' ? 1 : 2])}. ${capital(land)} is free of this trouble.`,
  'a band ends a trouble': ({ land, kind, from, fallen, name, fell }) => (name
    ? `${name} goes with a band from ${from} against ${NAME(kind)} of ${land}, and ends it.${fell ? ` ${name} dies there.` : ''}`
    : `A band from ${from} goes against ${NAME(kind)} of ${land}, and ends it.${fallen ? ' Not all of the band come back.' : ''}`),
  'a band fails': ({ land, kind, from, people, name, fell }) => `${name ? `${name} goes with a band from ${from}` : `A band from ${from} goes`} against ${NAME(kind)} of ${land}, and fails. ${fell ? `${name} dies there.` : people < 2 ? 'Nearly nobody comes back.' : 'The rest of the band flee.'}`,
  'a hero takes a seat': ({ land, name, before }) => `${land} gives the rule to ${name}, who freed it. ${before} must step down.`,
  'a band settles': ({ from, as }) => `The band from ${from} won twice. It stays together as ${as}.`,
};
