// Decides what the companies do: who starts one, whom they serve, whom they rob, where they camp, and when they end.
import { placeName, withChance } from '../../../names/names.mjs';
import { copied, firstDay, landIn } from '../shared/lists.mjs';
import { less, more } from '../shared/scales.mjs';
import { PLACE, way, ARMY } from '../shared/roads.mjs';
import { isAlive, newPerson } from '../people/people.mjs';
import { flees, seatOfTown, sit, WEAK_YEARS } from '../people/seats.mjs';
import { canSpend, payOf, spend } from '../war/pay.mjs';
import { coinsOf, gets } from '../trade/chest.mjs';
import { metalCart } from '../trade/market.mjs';

// The lands of the Ondavan and the crevices. The Sorenai keep their clans, and the Olmiri have no companies.
const REGIONS = ['Tranelle', 'Varagne', 'Neresol', 'Medrenne', 'the crevices'];
const km = (one, two) => way(one, two)?.km ?? Infinity;
const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);

export const firstCompanies = copied(() => firstDay('companies').map((row) => ({
  name: row.name, camp: row.camp, region: row.region, many: +row.fighters, most: +row.fighters, coins: +row.coins_in_grams_of_astrel,
  honour: +row.honour, fame: +row.fame, well: Boolean(row.well), hunts: Boolean(row.hunts), since: 0,
})));

const landOf = (food, camp) => landIn(food.lands, camp) ?? food.lands.filter(({ ruler }) => ruler).sort((one, two) => km(camp, one.name) - km(camp, two.name))[0];
const near = (food, camp, far) => food.lands.filter(({ name, ruler }) => ruler && km(camp, name) < far);

// The captain of a company. A new one comes when the old one dies.
// Rule: companies 2.
export function captain(food, company, luck) {
  const now = company.who && food.folk.all[company.who];
  if (now && isAlive(now)) return now;
  const stat = (low, high) => Math.round(luck.near(low, high));
  const one = newPerson(food.folk, luck, { home: company.camp, group: `the company ${company.name}`, is: 'captain', years: stat(22, 45), ambition: stat(3, 10), courage: stat(4, 10), loyalty: stat(1, 10), cleverness: stat(2, 9) });
  company.who = one.id;
  return one;
}

export const newName = (food, camp, luck) => {
  const taken = food.companies.map(({ name }) => name).concat(firstDay('companies-clans-and-bandits').map(({ name }) => name));
  let name;
  do ({ name } = withChance(luck.next, () => placeName({ place: camp, people: 'ondavan' }))); while (PLACE[name] || taken.includes(name));
  return name;
};

// More companies in a region make a new one less likely.
// Rule: companies 1.
const CROWDED = 5;
export const room = (food, region) => less(food.companies.filter((one) => one.region === region).length, CROWDED, 3);

export function found(food, { camp, region, many, why, honour = 4, who }, luck, tell) {
  if (!REGIONS.includes(region) || !PLACE[camp] || !luck.happens(room(food, region))) return null;
  const company = { name: newName(food, camp, luck), camp, region, many, most: many, coins: 0, honour, fame: 2, since: food.year };
  food.companies.push(company);
  if (who) {
    company.who = who.id;
    Object.assign(who, { is: 'captain', group: `the company ${company.name}`, home: camp, company: company.name });
  }
  const one = captain(food, company, luck);
  tell({ what: 'a company starts', land: camp, company: company.name, who: one.id, many, why });
  return company;
}

// A captain gathers the bandits of a region, more often when there are more of them than on the first day.
const GATHERS = 0.08, BAND = [50, 150];
// Rule: companies 3.
function gathers(food, luck, tell) {
  for (const region of REGIONS) {
    const own = luck.at('gathers', region);
    const many = Math.round(own.near(...BAND));
    if (food.bandits[region] < many || !own.happens(GATHERS * more(food.bandits[region], food.firstBandits[region], 6))) continue;
    const camps = food.lands.filter((land) => land.region === region && PLACE[land.name]);
    const land = region === 'the crevices' ? { name: own.pick(['Falsariva', 'Catrovie']) } : own.pick(camps);
    if (found(food, { camp: land.name, region, many, why: 'a captain', honour: 3 }, own, tell)) food.bandits[region] -= many;
  }
}

// A company eats. With no coins it robs, and who still cannot eat loses people to the bandits.
const EATS_OF_PAY = 0.25, HUNGRY = 0.2;
const upkeep = (food, company) => company.many * EATS_OF_PAY * payOf(landOf(food, company.camp));
// Rule: companies 4.
function eats(food, company) {
  const costs = upkeep(food, company), land = landOf(food, company.camp);
  const pays = Math.min(costs, company.coins);
  company.coins -= pays;
  gets(land, pays, 'companies');
  if (pays >= costs) return;
  const leave = Math.round(company.many * HUNGRY * (1 - pays / costs));
  company.many -= leave;
  food.bandits[company.region] += leave;
}

const FAR_FOR_A_RAID = 1200, ROBS = 0.33, ROBS_HUNGRY = 0.6, GRAIN = 0.04, COINS = 0.02;
// A mine sends a cart of metal. A robber takes some of the carts.
export const METAL_CARTS = 4;
export function robsMetal(food, land) {
  const value = Math.min(coinsOf(land) * COINS, METAL_CARTS * metalCart(land));
  gets(land, -value, 'metal carts');
  return value;
}
// Low honour and little loyalty rob, and so does a company without coins.
// Rules: companies 5, companies 6.
function robs(food, company, who, luck, tell) {
  const broke = company.coins < upkeep(food, company);
  if (!luck.happens(broke ? ROBS_HUNGRY : ROBS * (1 - company.honour / 10) * less(who.loyalty, 7, 4))) return;
  const aims = near(food, company.camp, FAR_FOR_A_RAID);
  if (!aims.length) return;
  const land = luck.pick(aims, ({ name, miners = 0 }) => (1 + miners) / (100 + km(company.camp, name)) ** 2);
  const tons = Math.min(land.store * GRAIN, company.many * 0.3);
  land.store -= tons;
  const coins = Math.min(coinsOf(land) * COINS, upkeep(food, company) * 2);
  gets(land, -coins, 'companies');
  const metal = land.miners ? robsMetal(food, land) : 0;
  company.coins += coins + metal;
  company.honour = Math.max(1, company.honour - 1);
  company.fame = Math.min(10, company.fame + 1);
  company.idle = 0;
  land.obeys = Math.max(1, land.obeys - 0.2);
  tell({ what: 'a company robs', land: land.name, company: company.name, who: company.who, tons, metal: metal > 0 });
}

// What a job brings: honour and fame.
const served = (company) => {
  company.honour = Math.min(10, company.honour + 1);
  company.fame = Math.min(10, company.fame + 1);
  company.idle = 0;
};
const wage = (food, company, land) => company.many * payOf(land) * (1 + company.fame / 10) / 2;

const FAR_TO_HIRE = 900, HIRES = 0.35, BANDIT_NEAR = 1.6;
// A near ruler at war hires a company from the part of the chest, sooner when a company of robbers is near, and a famous one first.
// A captain with little loyalty can change sides, more often when the other side is stronger.
// Rules: companies 7, companies 8.
export function hired(food, lands, [who, town], strength, luck) {
  const hires = [];
  for (const [side, enemy] of [[who, town], [town, who]]) {
    const own = luck.at(side), land = landIn(lands, side);
    if (!land?.ruler) continue;
    const taken = new Set(hires.map(({ company }) => company));
    const free = food.companies.filter((one) => !taken.has(one) && one.job === undefined && km(one.camp, side) < FAR_TO_HIRE && canSpend(land) > wage(food, one, land));
    const robbers = food.companies.some((one) => one.honour < 5 && km(one.camp, side) < FAR_TO_HIRE);
    if (!free.length || !own.happens(HIRES * (robbers ? BANDIT_NEAR : 1) * more(land.ruler.cleverness + land.ruler.ambition, 8, 2))) continue;
    const company = own.pick(free, ({ fame }) => fame ** 2);
    const loyalty = captain(food, company, own).loyalty;
    const changes = own.happens(less(loyalty, 4, 6) * more(strength(enemy) / strength(side), 1.5));
    hires.push({ company, by: side, side: changes ? enemy : side, changes, pays: wage(food, company, land) });
  }
  for (const hire of hires) if (!hire.changes) paysOff(food, lands, hire, hires, [who, town], strength, luck.at('off', hire.by));
  return hires;
}

const PAYS_OFF = 0.5, LARGE = 0.3, LEAST = 1.2, SPAN = 0.8, CHEATS = 0.6;
// The enemy can pay a hired company to stay out, once. A loyal captain often says no, and one with little loyalty can take the coins and fight.
// Rules: companies 18, companies 19.
function paysOff(food, lands, hire, hires, sides, strength, luck) {
  const { company, by, pays } = hire, from = sides.find((side) => side !== by), land = landIn(lands, from);
  if (!land?.ruler) return;
  if (!luck.happens(PAYS_OFF * more(land.ruler.cleverness, 5, 3) * more(company.many / Math.max(1, strength(from)), LARGE, 2))) return;
  const fighters = (side) => strength(side) + sum(hires.filter((one) => one.side === side), (one) => one.company.many);
  // How likely the side that hired the company wins.
  const chances = fighters(by) / Math.max(1, fighters(by) + fighters(from));
  const { loyalty } = captain(food, company, luck);
  const price = pays * (LEAST + SPAN * (loyalty / 10 + chances) / 2);
  const owes = sum(hires.filter((one) => one.by === from), (one) => one.pays);
  if (canSpend(land) <= price + owes) return;
  const takes = luck.happens(less(loyalty, 6) * less(chances, 0.6));
  hire.offer = { from, price, takes, fights: !takes || luck.happens(CHEATS * less(loyalty, 4)) };
}

// A company without a job that the coins can pay, a famous one first. A guild hires it for a short errand, so it pays
// a part of the price of a war, and the company can come from far away.
const ERRAND = 0.1, FAR_FOR_ERRAND = 1500;
export function forHire(food, city, coins) {
  const land = landIn(food.lands, city), pays = (one) => ERRAND * wage(food, one, land);
  const company = food.companies.filter((one) => one.job === undefined && km(one.camp, city) < FAR_FOR_ERRAND && coins > pays(one))
    .sort((one, two) => two.fame - one.fame)[0];
  return company && { company, pays: pays(company) };
}
export function paidFor(company, pays) {
  company.coins += pays;
  served(company);
}

// The army of a company, which walks to the fight.
export const companyArmy = (company, to) => ({
  name: company.name, fighters: { farmers: 0, soldiers: company.many }, days: km(company.camp, to) / ARMY, carts: 0, bearers: [], leader: null, training: 6, loyalty: 4, hope: 6, walls: 0,
});

// After the war, the ruler pays, and the enemy pays too when the captain took its offer. The dead of the company are gone.
// A captain who takes the offer loses honour and gets fame. One who says no gets more honour.
export function settle(food, lands, { company, by, pays, offer }, dead) {
  const pay = (name, value) => {
    const land = landIn(lands, name), paid = Math.min(value, coinsOf(land));
    gets(land, -paid, 'companies');
    spend(land, paid);
    company.coins += paid;
  };
  pay(by, pays);
  company.many = Math.max(0, company.many - dead);
  if (offer?.takes) {
    pay(offer.from, offer.price);
    company.honour = Math.max(1, company.honour - 3);
    company.fame = Math.min(10, company.fame + 1);
    company.idle = 0;
    return;
  }
  served(company);
  if (offer) company.honour = Math.min(10, company.honour + 1);
}

const PROTECTS = 0.12, YEARS = 3, RICH_TRADE = 1.1, CALMS = 0.1, DEAD = [0.1, 0.3];
// A town with much trade pays a company to stay and protect the region. It stays, there are fewer bandits, and it fights robbers there.
// Rules: companies 9, companies 10.
function protects(food, company, luck, tell) {
  if (company.job && food.year >= company.job.until) delete company.job;
  if (!company.job) {
    if (company.honour < 4) return;
    const towns = near(food, company.camp, FAR_TO_HIRE).filter((land) => land.sells > RICH_TRADE && canSpend(land) > wage(food, company, land) && !food.companies.some((one) => one.job?.land === land.name));
    if (!towns.length || !luck.happens(PROTECTS * company.fame / 5)) return;
    const land = luck.pick(towns, ({ sells }) => sells);
    company.job = { land: land.name, until: food.year + YEARS };
    tell({ what: 'a town hires a company', land: land.name, company: company.name, who: company.who });
  }
  const land = landIn(food.lands, company.job.land), pays = land.ruler ? Math.min(wage(food, company, land), coinsOf(land)) : 0;
  if (pays <= 0) { delete company.job; return; }
  gets(land, -pays, 'companies');
  spend(land, pays);
  company.coins += pays;
  company.camp = land.name;
  served(company);
  food.bandits[company.region] -= Math.min(food.bandits[company.region] * CALMS, company.many * CALMS);
  const foe = food.companies.find((one) => one !== company && one.honour < 5 && !one.job && km(one.camp, land.name) < FAR_TO_HIRE / 2);
  if (!foe || !luck.happens(0.5)) return;
  const won = luck.happens(more(company.many / Math.max(1, foe.many), 1, 2));
  const [loser, winner] = won ? [foe, company] : [company, foe];
  const dead = Math.round(loser.many * luck.near(...DEAD));
  loser.many -= dead;
  winner.fame = Math.min(10, winner.fame + 1);
  tell({ what: 'two companies fight', land: land.name, company: company.name, other: foe.name, won, dead });
}

const TAKES = 0.2;
// An ambitious captain with little loyalty takes the town that pays the company. The company ends then.
// Rule: companies 11.
function takes(food, company, who, luck, tell) {
  const land = company.job && landIn(food.lands, company.job.land), seat = land && seatOfTown(food.folk, land.name);
  if (!seat || !luck.happens(TAKES * more(who.ambition, 7, 8) * less(who.loyalty, 5, 6) * more(company.many, land.people / 50, 2))) return false;
  const old = food.folk.all[seat.holder];
  flees(food.folk, old, seat);
  sit(food.folk, seat, who);
  seat.weak = food.folk.year + WEAK_YEARS;
  who.is = '';
  land.obeys = 3;
  land.holder = null;
  land.people += company.many;
  gets(land, company.coins, 'companies');
  company.coins = company.many = 0;
  tell({ what: 'a company takes a town', land: land.name, company: company.name, who: who.id, holds: old.id });
  return true;
}

const HUNT = 0.05, FAR_TO_THE_SEA = 1500;
// Slave hunting is a job that any company can take, more often near the Dry Sea and with a captain with little loyalty.
// Rule: companies 12.
function hunts(company, who, luck) {
  if (!company.hunts && luck.happens(HUNT * less(km(company.camp, 'Timpoz'), FAR_TO_THE_SEA) * less(who.loyalty, 4, 6))) company.hunts = true;
}
export const hunters = (food) => sum(food.companies.filter((one) => one.hunts), ({ many }) => many);

const RECRUITS = 0.15;
// A famous company draws new people, out of the bandits of its region. It rebuilds after losses.
// Rule: companies 13.
function rebuilds(food, company) {
  const missing = Math.max(0, company.most * (0.5 + company.fame / 10) - company.many);
  const come = Math.round(Math.min(missing * RECRUITS * company.fame / 5, food.bandits[company.region]));
  company.many += come;
  food.bandits[company.region] -= come;
}

const IDLE = 3, MOVES = 0.3, WELL = 0.02, FAR_TO_MOVE = 1500;
// Years without a job lower the fame, and the company moves its camp to where the chances are. A company with a well seldom leaves it.
// Rules: companies 14, companies 15.
function moves(food, company, luck, tell) {
  company.idle = (company.idle ?? 0) + 1;
  if (company.idle <= IDLE) return;
  company.fame = Math.max(0, company.fame - 1);
  if (!luck.happens(company.well ? WELL : MOVES)) return;
  const aims = near(food, company.camp, FAR_TO_MOVE).filter(({ name }) => name !== company.camp && PLACE[name]);
  if (!aims.length) return;
  const land = luck.pick(aims, (one) => coinsOf(one) / (100 + km(company.camp, one.name)) * (food.wars.includes(one.name) ? 3 : 1));
  const from = company.camp;
  Object.assign(company, { camp: land.name, region: REGIONS.includes(land.region) ? land.region : company.region, idle: 0, well: false });
  tell({ what: 'a company moves', land: land.name, other: from, company: company.name, who: company.who });
}

const FEW = 20, FEW_UNKNOWN = 3;
// A company with too few people ends. A famous one can lose more.
// Rule: companies 16.
function ends(food, company, luck, tell) {
  if (company.many > 0 && !luck.happens(less(company.many, FEW + FEW_UNKNOWN * (10 - company.fame), 6))) return false;
  food.bandits[company.region] += company.many;
  gets(landOf(food, company.camp), company.coins, 'companies');
  tell({ what: 'a company ends', land: company.camp, company: company.name, who: company.who });
  return true;
}

const NEEDS_METAL = 0.08, FAR_FOR_METAL = 2500;
// The wells of the Sorenai need hard metal, so a clan robs the carts of a mine. It does not take the town.
// Rule: companies 17.
export function clansRob(food, luck, tell) {
  for (const clan of food.clans.drySea.clans) {
    const own = luck.at(clan.name);
    const mines = food.lands.filter((land) => land.miners && km(clan.place, land.name) < FAR_FOR_METAL);
    if (!mines.length || !own.happens(NEEDS_METAL)) continue;
    const land = own.pick(mines, ({ name }) => 1 / (100 + km(clan.place, name)) ** 2);
    const value = robsMetal(food, land);
    // The Sorenai take the metal home, so its worth is gone from the coins of the world.
    food.market = { ...food.market, lost: food.market.lost + value };
    if (value > 0) tell({ what: 'a clan robs metal carts', land: land.name, other: clan.name });
  }
}

// One year of all companies.
export function companiesYear(food, luck, tell) {
  for (const band of food.starting ?? []) if (found(food, band, luck.at('found', band.camp), tell)) food.bandits[band.region] -= band.many - band.own;
  food.starting = [];
  gathers(food, luck, tell);
  clansRob(food, luck.at('clans'), tell);
  food.companies = food.companies.filter((company) => {
    const own = luck.at(company.name);
    if (company.since === food.year && food.year > 0) return true;
    const who = captain(food, company, own.at('captain'));
    hunts(company, who, own.at('hunts'));
    protects(food, company, own.at('protects'), tell);
    if (takes(food, company, who, own.at('takes'), tell)) return false;
    if (!company.job) {
      robs(food, company, who, own.at('robs'), tell);
      moves(food, company, own.at('moves'), tell);
    }
    eats(food, company);
    rebuilds(food, company);
    return !ends(food, company, own.at('ends'), tell);
  });
}

