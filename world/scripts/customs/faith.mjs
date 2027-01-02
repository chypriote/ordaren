// Decides how the faiths move from town to town, what monks and believers do, and when a dark cult grows. Where each faith is at home
// stands in wiki/peoples/ondavan/temples-and-monasteries.md. The kinds come from the family "Faith" in events.md.
import { feel } from '../food/hunger.mjs';
import { change, newPerson } from '../people/people.mjs';
import { less, more } from '../shared/scales.mjs';
import { PLACE, way } from '../shared/roads.mjs';
import { dies, overthrow } from '../people/seats.mjs';
import { sickness } from './sickness.mjs';

const km = (one, two) => way(one, two)?.km ?? Infinity;
const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const FAITHS = ['Molpane', 'Rommola', 'Pelmora'];
const NO_MAGIC = 'the faith without magic', SILENCE = 'the faith of the silence';
const HOUSES = Object.values(PLACE).filter(({ n, t }) => t === 'monastery' || t === 'temple' || n === 'Tarras').map(({ n, t, k }) => ({ name: n, temple: t !== 'monastery', faiths: FAITHS.filter((faith) => k.includes(faith) || k.includes('all three')) }));

// The part of the people who believe, on the first day. A monastery on the road brings more of its own faith.
const HOME = {
  Tranelle: { Rommola: 0.5, Pelmora: 0.05, Molpane: 0.05 },
  Varagne: { Molpane: 0.6 },
  Neresol: { Pelmora: 0.6 },
};
const AT_THE_LAKE = ['Solvano', 'Durrive', 'Labrig'], NEAR_A_HOUSE = 900, BRINGS = 0.15;
const nearest = (town, faith) => HOUSES.filter(({ faiths }) => !faith || faiths.includes(faith)).map((house) => ({ ...house, far: km(town, house.name) })).sort((one, two) => one.far - two.far)[0];
export function firstFaith(lands) {
  const shares = Object.fromEntries(lands.filter(({ ruler }) => ruler).map(({ name, region }) => {
    const share = AT_THE_LAKE.includes(name) ? { Molpane: 0.05 } : { ...HOME[region] };
    for (const faith of FAITHS) share[faith] = (share[faith] ?? 0) + BRINGS * less(nearest(name, faith).far, NEAR_A_HOUSE, 8);
    return [name, share];
  }));
  return { shares, cults: {}, rules: {}, rest: {}, anger: 0, ended: {} };
}

const all = (share) => sum(Object.values(share), (part) => part);
// Nobody has two faiths, so the others lose when one grows.
function grows(food, town, faith, by) {
  const share = food.faith.shares[town];
  if (!share) return;
  share[faith] = Math.max(0, (share[faith] ?? 0) + by);
  const most = all(share);
  if (most > 0.97) for (const one of Object.keys(share)) share[one] *= 0.97 / most;
}
const strongest = (food, town) => Object.entries(food.faith.shares[town] ?? {}).sort((one, two) => two[1] - one[1])[0] ?? [null, 0];

// Parents teach it to their children, so a faith needs generations. It goes with the caravans to the nearest towns.
const MOVES = 0.005, NEAR = 1500, NO_CARAVAN = 3 * NEAR;
const ALL_FAITHS = [...FAITHS, NO_MAGIC, SILENCE];
// The neighbors of all towns as two rows of numbers: the place of a neighbor in the list, and how much it counts.
let near;
function neighborsOf(towns) {
  if (near?.towns.join() === towns.join()) return near.all;
  const all = towns.map((town) => {
    const rows = towns.map((other, i) => [i, other === town ? Infinity : km(town, other)]).filter(([, far]) => far < NO_CARAVAN);
    return { who: Int32Array.from(rows, ([i]) => i), weights: Float64Array.from(rows, ([, far]) => less(far, NEAR, 8) / Math.max(100, far)) };
  });
  near = { towns, all };
  return all;
}
// Rule: customs 8.
function moves(food) {
  const { shares } = food.faith, towns = Object.keys(shares), neighbors = neighborsOf(towns);
  const before = ALL_FAITHS.map((faith) => Float64Array.from(towns, (town) => shares[town][faith] ?? 0));
  towns.forEach((town, i) => {
    const { who, weights } = neighbors[i], whole = weights.reduce((all, one) => all + one, 0);
    if (!whole) return;
    ALL_FAITHS.forEach((faith, f) => {
      const old = before[f];
      let around = 0;
      for (let n = 0; n < who.length; n++) around += weights[n] * old[who[n]];
      if (around || old[i]) grows(food, town, faith, MOVES * (around / whole - old[i]));
    });
  });
}

const rests = ({ faith, year }, what, years) => { if (year < (faith.rest[what] ?? 0)) return true; faith.rest[what] = year + years; return false; };
const calm = ({ faith, year }, what) => year < (faith.rest[what] ?? 0);
const monk = (food, luck, home, faith) => newPerson(food.folk, luck, { home, faith, is: 'monk', family: '', years: Math.round(luck.near(25, 60)), courage: Math.round(luck.near(6, 10)) });
const obey = (land, by) => { land.obeys = Math.min(9, Math.max(1, land.obeys + by)); };

// Monks have no fighters. They have people who believe them.
const SPEAKS = 0.036, MANY_BELIEVE = 0.4, BELIEVERS_RULE = 0.5;
// Rule: customs 9.
function speaks(food, luck, tell) {
  const { faith, folk, lands } = food;
  for (const land of lands) {
    const [name, share] = strongest(food, land.name);
    if (!land.hungry || !land.ruler?.id || calm(food, 'a monk') || !luck.happens(SPEAKS * share * more(share, MANY_BELIEVE, 8) * less(land.ruler.loyalty, 5.5, 3))) continue;
    rests(food, 'a monk', 6);
    const one = monk(food, luck, land.name, name), ruler = land.ruler;
    const how = luck.pick(['gives', 'falls', 'martyr'], (end) => ({ gives: ruler.loyalty, falls: 8 - land.obeys, martyr: ruler.courage })[end]);
    const about = { what: 'a monk speaks against a ruler', land: land.name, who: one.id, before: ruler.id, faith: name, how };
    if (how === 'gives') { obey(land, 1.5); change(folk, ruler, 'loyalty', 1, 'Listened to a monk in a hunger'); }
    if (how === 'martyr') {
      dies(folk, one, 'an execution');
      obey(land, -1);
      for (const town of Object.keys(faith.shares)) grows(food, town, name, town === land.name ? 0.1 : 0.03 * less(km(town, land.name), NEAR, 8));
    }
    if (how === 'falls') {
      overthrow(folk, land.name, luck, (next) => { about.next = next.who; about.end = next.end; about.by = next.by; });
      obey(land, 2);
      if (luck.happens(BELIEVERS_RULE)) { faith.rules[land.name] = { faith: name, since: food.year, who: one.id }; about.rules = true; }
    }
    tell(about);
  }
}

// It works for one generation. Then the monks ask a little more each year.
const ENOUGH = 20, TOO_MUCH = 0.07;
// Rule: customs 9.
function believersRule(food, luck, tell) {
  const { faith, lands, year } = food;
  for (const [town, rule] of Object.entries(faith.rules)) {
    const land = lands.find(({ name }) => name === town), years = year - rule.since;
    grows(food, town, rule.faith, 0.01);
    const asks = more(years, ENOUGH, 12);
    obey(land, 0.05 - 0.15 * asks);
    if (!luck.happens(TOO_MUCH * asks)) continue;
    delete faith.rules[town];
    tell({ what: 'the believers rule no longer', land: town, faith: rule.faith, years });
  }
}

// After hunger, war or sickness, people of the far face walk to the place where the giant stands straight above.
const MANY_DEAD = 12000, WALKS = 0.015, GO = [0.015, 0.05], DIE = [0.08, 0.25], STAY = [0.05, 0.2], BRING_A_SICKNESS = 0.25, ANGRY = [4, 12];
const GOAL = 'Trevoz', ROOM = ['Valmor', 'Vassarn', 'Foscar', 'Bonripos', 'Tendelo'];
// Rule: customs 12.
function walk(food, luck, tell) {
  const { faith, lands, news, sick, year } = food;
  for (const region of ['Varagne', 'Neresol']) {
    const isSick = sick.last[region] >= year - 1;
    const starved = sum(news.filter((one) => one.what === 'hunger' && one.region === region), ({ dead }) => dead);
    if (calm(food, 'the walk') || !luck.happens(WALKS * (isSick ? 1 : more(starved, MANY_DEAD, 8)))) continue;
    const why = isSick ? 'the sickness' : 'the hunger';
    rests(food, 'the walk', 60);
    const own = lands.filter((land) => land.region === region);
    const part = luck.near(...GO);
    let many = 0;
    for (const land of own) { const goes = land.people * part * (0.3 + all(faith.shares[land.name])); many += goes; land.people -= goes; }
    const [dead, stay] = [many * luck.near(...DIE), many * luck.near(...STAY)];
    for (const land of own) land.people += (many - dead - stay) / own.length;
    const place = luck.pick(ROOM);
    lands.find(({ name }) => name === place).people += stay;
    const from = own.toSorted((one, two) => all(faith.shares[two.name]) - all(faith.shares[one.name]))[0].name;
    for (const land of own) grows(food, land.name, strongest(food, from)[0], 0.03);
    tell({ what: 'the walk to the giant', land: from, region, place: GOAL, many: Math.round(many), dead: Math.round(dead), stay: Math.round(stay), new: place, why });
    if (!luck.happens(BRING_A_SICKNESS)) continue;
    // The people at the Mere do not forget who brought it.
    faith.anger = year + Math.round(luck.near(...ANGRY));
    sickness(food, 'Tranelle', luck, tell, region);
  }
  if (year < faith.anger) food.passes *= 0.8;
  if (year === faith.anger) tell({ what: 'the anger is over', land: 'Valmor' });
}

// By custom, nobody is taken out of a temple or a monastery by force.
const BY_FORCE = 0.0025;
// Rule: customs 10.
function byForce(food, luck, tell) {
  for (const land of food.lands) {
    const { ruler } = land;
    if (!ruler?.id || !luck.happens(BY_FORCE * more(ruler.courage, 6, 8) * less(ruler.loyalty, 5.5, 8))) continue;
    const house = nearest(land.name), faith = luck.pick(house.faiths);
    if (!luck.happens(less(house.far, NEAR, 8))) continue;
    // The nearer a town is and the more people believe, the angrier it gets.
    const angry = (one) => less(km(one.name, house.name), 2 * NEAR, 8) * more(food.faith.shares[one.name][faith] ?? 0, 0.3, 8);
    for (const one of food.lands.filter(({ ruler }) => ruler)) { if (one === land || one.holder === land.name) obey(one, -2 * angry(one)); else feel(food, one.name, land.name, angry(one)); }
    const towns = food.lands.filter((one) => one.ruler && angry(one) > 0.5);
    tell({ what: 'a ruler breaks the peace of a temple', land: land.name, who: ruler.id, place: house.name, temple: house.temple, faith, taken: luck.pick(['a murderer', 'a count who lost the land', 'a runaway slave', 'somebody who knew too much']), towns: towns.filter((one) => one !== land && one.holder === land.name).map(({ name }) => name) });
  }
}

// People read a disaster as a judgement.
const SHAKES = 0.012, READ = 0.6;
// Rule: customs 11.
function judgement(food, luck, tell) {
  const { lands, news } = food;
  const walks = news.find(({ what }) => what === 'the Tremor walks');
  const town = walks ? luck.pick([walks.land, walks.other]) : luck.happens(SHAKES) ? luck.pick(lands.filter(({ region }) => region === 'Neresol')).name : null;
  const land = town && lands.find(({ name }) => name === town);
  if (!land?.ruler?.id || !luck.happens(READ)) return;
  const repairs = luck.happens(0.1 * land.ruler.loyalty);
  obey(land, repairs ? 1.5 : -1.5);
  if (!repairs) grows(food, town, 'Pelmora', 0.1);
  tell({ what: 'a disaster is a judgement', land: town, who: land.ruler.id, tremor: Boolean(walks), repairs });
}

// A faith comes to a town where most people have none.
const ARRIVES = 0.02;
function arrives(food, luck, tell) {
  for (const land of food.lands) {
    if (!land.hungry || !land.ruler?.id || calm(food, 'a missionary') || !luck.happens(ARRIVES * less(all(food.faith.shares[land.name]), 0.35, 8))) continue;
    rests(food, 'a missionary', 15);
    const [faith] = nearest(land.name).faiths;
    const forbids = luck.happens(0.08 * land.ruler.ambition);
    const one = monk(food, luck, land.name, faith);
    grows(food, land.name, faith, forbids ? 0.05 : 0.3);
    obey(land, forbids ? -0.5 : 0.5);
    tell({ what: 'a faith arrives', land: land.name, who: one.id, faith, forbids });
  }
}

const NAMES_A_HEAD_MONK = 0.004;
function namesAHeadMonk(food, luck, tell) {
  for (const land of food.lands) {
    if (!land.ruler?.id || !luck.happens(NAMES_A_HEAD_MONK * more(land.ruler.ambition, 7, 10))) continue;
    const house = nearest(land.name);
    if (house.temple || house.faiths.length > 1 || !luck.happens(less(house.far, NEAR_A_HOUSE, 8))) continue;
    const accept = luck.happens(0.5);
    if (!accept) obey(land, -1);
    tell({ what: 'a ruler names the head monk', land: land.name, who: land.ruler.id, place: house.name, faith: house.faiths[0], accept });
  }
}

// Two new faiths can begin, each one only near the thing that a huge beast did.
const BEGINS = 0.5, LAUGH = 0.03, FAR_ENOUGH = 2500;
// Rule: customs 13.
function newFaith(food, luck, tell) {
  const { faith, lands, news } = food;
  const eaten = news.find((one) => one.what === 'a beast walks' && one.stones > 0);
  const leg = news.find((one) => one.beast === 'Ur' && one.limb);
  for (const [name, event] of [[NO_MAGIC, eaten], [SILENCE, leg]]) {
    if (event && !faith.rest[name] && luck.happens(BEGINS)) {
      rests(food, name, 1000);
      const near = lands.filter((land) => land.ruler).map((land) => [land, km(land.name, event.place)]).sort((one, two) => one[1] - two[1]);
      const one = monk(food, luck, near[0][0].name, name);
      for (const [i, [land, far]] of near.entries()) grows(food, land.name, name, i ? 0.08 * less(far, FAR_ENOUGH, 8) : 0.2);
      tell({ what: 'a new faith', land: near[0][0].name, who: one.id, faith: name, place: event.place });
    } else if (faith.rest[name] && !faith.ended[name] && luck.happens(LAUGH)) {
      faith.ended[name] = food.year;
      const spreads = luck.happens(0.5);
      for (const town of Object.keys(faith.shares)) if (faith.shares[town][name]) { if (spreads) grows(food, town, name, faith.shares[town][name]); else delete faith.shares[town][name]; }
      const [most] = Object.entries(faith.shares).sort((one, two) => (two[1][name] ?? 0) - (one[1][name] ?? 0));
      tell({ what: 'the end of a new faith', land: most[0], faith: name, spreads });
    }
  }
}
// People of this faith throw their stones away, so more of them are left for the fields.
export const givesUp = ({ faith, lands }) => sum(lands.filter(({ name }) => faith.shares[name]), (land) => land.people * (faith.shares[land.name][NO_MAGIC] ?? 0)) / sum(lands, (land) => land.people);

// A few people believe that dark deeds bring beasts from hell, and that these clean the world. The magic of the dying stays in the ground.
const CULT = 0.004, IN_THE_GROUND = 20, FOUND = 0.05, TOO_FAR = 0.4;
// Rule: customs 14.
function cults(food, luck, tell) {
  const { faith, lands, magic, year } = food;
  for (const land of lands) {
    const cult = faith.cults[land.name];
    if (!cult) {
      if (land.ruler && (land.hungry || food.beasts.walks) && luck.happens(CULT * less(land.obeys, 5, 8))) faith.cults[land.name] = { since: year, dead: 0 };
      continue;
    }
    magic.ground[land.name] = (magic.ground[land.name] ?? 0) + IN_THE_GROUND;
    const dead = Math.round(luck.near(0, 6));
    cult.dead += dead;
    land.people -= dead;
    if (!luck.happens(FOUND)) continue;
    delete faith.cults[land.name];
    const innocent = luck.happens(TOO_FAR) ? Math.round(luck.near(5, 60)) : 0;
    if (innocent) { obey(land, -1); land.people -= innocent; }
    tell({ what: 'a dark cult is found', land: land.name, years: year - cult.since, dead: cult.dead, innocent });
  }
}

export function faithYear(food, luck, tell) {
  moves(food);
  for (const one of [speaks, believersRule, walk, byForce, judgement, arrives, namesAHeadMonk, newFaith, cults]) one(food, luck.at(food.year, one.name), tell);
}
