// Decides who makes the price of the grain in Varagne, if people trust the Venross, and what the guilds do.
import { feel, quarrel } from '../food/hunger.mjs';
import { change, isFalse, wantsMore } from '../people/people.mjs';
import { flees } from '../people/seats.mjs';
import { landIn } from '../shared/lists.mjs';
import { way } from '../shared/roads.mjs';
import { less, more } from '../shared/scales.mjs';
import { today } from '../towns/state.mjs';
import { targets } from '../war/target.mjs';
import { course, rule, war } from '../war/war.mjs';
import { march, protectorOf, seatOf } from '../war/army.mjs';
import { marchOf } from '../orders/splits.mjs';
import { guildYear } from './guilds.mjs';

// The first years are calm.
const CALM = 5;
const round = (number) => +number.toFixed(5);
const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);
const landOf = ({ lands }, town) => landIn(lands, town);
// Who decides in a town today: its own ruler, or the one who took it.
export const lordOf = (food, town) => { const land = landOf(food, town); return land.holder && landOf(food, land.holder) ? landOf(food, land.holder) : land; };

// The part of the worth of the grain that the price maker keeps on the first day. The quarrels of the first day already count it.
const USUAL = 0.15;
const MINT = 'Permol', FIRST_RULER = '160', THIN = 0.1;
export const firstTrade = () => ({
  price: { town: 'Solvano', keeps: USUAL, low: null, fair: null },
  coin: { ruler: FIRST_RULER, cheats: true, thin: THIN, doubt: 0, since: null, taken: null },
  guilds: [],
});

// Traders of the Mere come to these two ends of the roads through the crevices.
const TO_THE_MERE = ['Rocaud', 'Salpian'];
const known = {};
// The part of its grain that a town must sell to the price maker, because the walk there is much shorter than the walk to the Mere.
// Rule: trade 1.
export const depends = (town, maker) => (town === maker ? 0 : known[`${town} ${maker}`] ??= more(Math.min(...TO_THE_MERE.map((end) => way(town, end).km)) / way(town, maker).km, 2, 2));
const sellers = (food, maker = food.trade.price.town) => food.lands.filter(({ name, region, city, sells }) => region === 'Varagne' && city && sells && name !== maker && name !== lordOf(food, maker).name);
const reach = (food, maker) => sum(sellers(food, maker), ({ name }) => depends(name, maker));

// What a town gets for a cart of its grain today, compared with the first day.
// Rule: trade 2.
export const paid = ({ trade: { price } }, { name, region }) => (region === 'Varagne' ? round(1 - (price.keeps - USUAL) * depends(name, price.town)) : 1);

// What a city of Varagne can pay for stones, compared with the first day. The one who makes the price keeps a part of the grain of the others.
// Traders of the crevices do not like a thin coin, so everybody pays more.
const FEAR_THE_COIN = 0.2;
// Rules: trade 2, trade 6.
export function earns(food, land) {
  if (land.region !== 'Varagne') return 1;
  const { price, coin } = food.trade, isLord = land.name === lordOf(food, price.town).name;
  const grain = isLord ? 1 + (price.keeps - USUAL) * reach(food, price.town) / 2 : paid(food, land);
  return round(grain * (1 - FEAR_THE_COIN * coin.doubt));
}

// An ambitious ruler wants to keep more, and more again when bread is dear for the buyers of the city, because the sellers do not see that price. After a lost price, nobody dares it for about a generation.
const LEAST = 0.05, GREED = 0.6, GENERATION = 25, PRESSES = 0.25, MUCH_MORE = 0.15, SLOWLY = 0.15, ANGER = 3;
const wants = (food, ruler, { year, trade: { price } } = food) => LEAST + GREED * wantsMore({ ambition: ruler.ambition * Math.sqrt(landOf(food, price.town).dear) }) * (price.fair === null ? 1 : more(year - price.fair, GENERATION, 3));
// How much a town suffers from the price, and how much it hates the one who makes it.
const NEW_MARKET = 0.12, GOES_ALONG = 0.6, HURTS = 0.15, HATES = 6;
const suffers = (food, { name }) => more(food.trade.price.keeps * depends(name, food.trade.price.town), HURTS) * more(quarrel(food, name, lordOf(food, food.trade.price.town).name), HATES, 5);

function priceYear(food, luck, tell) {
  const { price } = food.trade, { year } = food;
  const ends = (how, about = {}) => {
    if (price.low) tell({ what: 'the low price ends', land: price.town, how, years: year - price.low.since, ...about });
    price.low = null;
  };
  // Who lost a war to one of the sellers cannot keep the price low.
  // Rule: trade 4.
  const lost = food.news.find(({ what, land, who, won }) => what === 'attack' && won && land === lordOf(food, price.town).name && depends(who, price.town) > 0);
  if (lost && !lost.town) {
    ends('a war', { other: lost.who, who: lordOf(food, price.town).ruler.id });
    Object.assign(price, { keeps: LEAST, fair: year });
  }
  const lord = lordOf(food, price.town), { ruler } = lord;
  if (!ruler?.id) return;
  if (price.low && price.low.lord !== lord.name) ends('a new lord', { other: lord.name, who: ruler.id });
  const goal = round(wants(food, ruler)), step = goal - price.keeps;
  const all = sellers(food);
  if (step > 0 && !price.low && luck.at('presses').happens(PRESSES * more(step, MUCH_MORE))) {
    price.keeps = goal;
    price.low = { since: year, who: ruler.id, lord: lord.name };
    const towns = all.filter(({ name }) => depends(name, price.town) > 0.25).map(({ name }) => name);
    tell({ what: 'a low price', land: price.town, lord: lord.name, who: ruler.id, towns });
  } else price.keeps = round(price.keeps + SLOWLY * step);
  if (price.low && ruler.id !== price.low.who && step < 0) ends('a new ruler', { who: ruler.id });
  for (const { name } of all) feel(food, name, lord.name, ANGER * (price.keeps - USUAL) * depends(name, price.town));

  // A clever ruler opens a market of the own town. It lives only when enough others come to it too.
  // Rule: trade 5.
  const own = luck.at('market');
  const opens = all.find((land) => land.ruler?.id && !land.holder && !land.hungry && own.happens(NEW_MARKET * suffers(food, land) * more(land.ruler.cleverness, 7, 4)));
  if (!opens) return;
  const fails = !own.happens(more(reach(food, opens.name) / reach(food, price.town), GOES_ALONG));
  tell({ what: 'a new market', land: opens.name, other: price.town, who: opens.ruler.id, fails });
  feel(food, opens.name, lord.name, 1);
  if (fails) return;
  Object.assign(price, { town: opens.name, keeps: LEAST, low: null, fair: year });
}

// How strong a low price brings two sellers together against the one who makes it.
const TOGETHER = 20;
// Rule: trade 3.
export function samePrice(food, one, two) {
  const { price } = food.trade, against = lordOf(food, price.town).name;
  if (!price.low || [one, two].includes(against)) return null;
  const [first, second] = [one, two].map((name) => (landOf(food, name).region === 'Varagne' && landOf(food, name).city && landOf(food, name).sells ? suffers(food, { name }) : 0));
  return { against, why: 'a price', strong: TOGETHER * Math.min(first, second) };
}

// The ruler of the mint can put less metal into each coin. Somebody ambitious who breaks promises easily does it sooner.
const CHEATS = 1.7, THINNER = 0.012, NEW_COINS = 0.94, COMES_OUT = 0.1, THIN_ENOUGH = 0.15, TRUSTS_AGAIN = 0.86, NO_DOUBT = 0.05, TAKES = 0.12, FAR = 2500;
const mintSeat = ({ folk }) => folk.seats.find(({ land, rules }) => land === MINT && rules);
const master = (food) => { const { taken } = food.trade.coin; return taken ? landOf(food, taken.by).ruler : food.folk.all[mintSeat(food).holder]; };

// Rules: trade 6, trade 7.
function coinYear(food, luck, tell) {
  const { coin } = food.trade, { folk, year } = food;
  if (coin.taken && (year >= coin.taken.until || !landOf(food, coin.taken.by).ruler?.id)) {
    tell({ what: 'the mine is free', land: MINT, other: coin.taken.by, years: year - coin.taken.since });
    coin.taken = null;
  }
  const ruler = master(food);
  // Each new ruler decides again. While everybody weighs the coins, few people dare it.
  if (ruler.id !== coin.ruler) Object.assign(coin, { ruler: ruler.id, cheats: luck.at('cheats').happens(CHEATS * (1 - coin.doubt) * wantsMore(ruler) * Math.sqrt(isFalse(ruler))) });
  coin.thin = round(coin.cheats ? coin.thin + THINNER : coin.thin * NEW_COINS);
  coin.doubt = round(coin.cheats ? coin.doubt : coin.doubt * TRUSTS_AGAIN);
  if (coin.since && coin.doubt < NO_DOUBT) {
    tell({ what: 'the coin is good again', land: MINT, years: year - coin.since });
    Object.assign(coin, { since: null, doubt: 0 });
  }
  if (coin.cheats && luck.at('comes out').happens(COMES_OUT * more(coin.thin, THIN_ENOUGH) * more(year, CALM))) {
    const own = luck.at('what follows'), by = coin.taken?.by;
    // Who says it aloud is the city with the most to lose.
    const other = by === 'Solvano' ? 'Vauquet' : 'Solvano';
    feel(food, other, by ?? MINT, 2);
    const pays = Boolean(by) || own.happens(0.08 * ruler.cleverness);
    coin.doubt = Math.max(coin.doubt, more(coin.thin, THIN_ENOUGH));
    coin.since ??= year;
    // Who gives metal back still sits there. Most of them do not try it again.
    if (pays) { coin.cheats = false; change(folk, ruler, 'ambition', -1, 'Had to give metal back'); } else flees(folk, ruler, mintSeat(food));
    tell({ what: 'the thin coins', land: by ?? MINT, other, who: ruler.id, pays, grain: coin.doubt > 0.5 });
  }
  if (!coin.doubt || coin.taken) return;
  // A coin that nobody trusts is a good reason to take the mine.
  const own = luck.at('mine'), now = today(food);
  const who = food.lands.find((one) => one.region === 'Varagne' && one.ruler?.id && !one.holder && !one.hungry && year >= one.tired
    && own.happens(TAKES * coin.doubt * wantsMore(one.ruler) * less(way(one.name, MINT).km, FAR) * (1 + quarrel(food, one.name, MINT) / 5)));
  const aim = who && targets(who.name, [], now).find(({ town }) => town === MINT);
  if (!aim) return;
  const end = war(who.name, [], own.at('fight'), { aim, now, leaders: { [who.name]: who.ruler } });
  if (end.how === 'stays at home') return;
  const dead = end.fight?.sides.find(({ name }) => name === who.name).dead ?? Math.round(end.camp?.dead.attacker ?? 0);
  who.people -= dead;
  who.tired = year + 4;
  feel(food, who.name, MINT, 1);
  if (end.won) Object.assign(coin, { taken: { by: who.name, since: year, until: year + rule(aim, aim.km, own).years } });
  const protector = protectorOf(MINT, today(food));
  const guards = !protector || seatOf(protector) === MINT ? [] : (food.orders.all[protector] ? marchOf(food, MINT, protector) : march(MINT, protector));
  tell({ what: 'a town takes the mine', armies: [...march(MINT, who.name), ...guards], km: aim.km, course: course(end), land: who.name, other: MINT, who: who.ruler.id, won: end.won, dead });
}

export function tradeYear(food, luck, tell) {
  priceYear(food, luck.at('price'), tell);
  coinYear(food, luck.at('coin'), tell);
  guildYear(food, luck.at('guilds'), tell);
}
