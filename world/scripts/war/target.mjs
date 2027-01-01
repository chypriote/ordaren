// Says what a lord, a city or an order attacks first: the easiest town. This is most often the closest one, because a far army
// is smaller and tired. A very strong town or a huge grudge can send it farther.
//
//   node world/scripts/war/target.mjs Coflens
import { argv } from 'node:process';
import { pathToFileURL } from 'node:url';
import { army, arrives, defence, protectorOf, seatOf } from './army.mjs';
import { compare } from './battle.mjs';
import { coinsInside } from '../trade/chest.mjs';
import { CITIES, firstDay } from '../shared/lists.mjs';
import { more } from '../shared/scales.mjs';
import { PLACE, way } from '../shared/roads.mjs';

const quarrels = firstDay('quarrels');
// Nobody knows where the Sorenai live, and the world thinks that Grassaut is dead.
const HIDDEN = [...Object.values(PLACE).filter(({ t }) => t === 'soren').map(({ n }) => n), 'Grassaut'];
export const towns = firstDay('places').map(({ place }) => place).filter((place) => !HIDDEN.includes(place));

// They have villages between them, and can fight for these.
const LORDS = [...new Set(firstDay('villages-of-the-lords').map(({ lord }) => lord)), ...Object.values(CITIES).flat()];

const DAYS_THAT_HALVE_THE_WISH = 30;
// A foreign town on the way can close its gate, or attack from behind.
const A_TOWN_ON_THE_WAY = 0.5;

// How strong the quarrel between two of them is on the first day, from 0 to 10. It is read once for each two of them.
const grudges = new Map(), namesIn = (text) => text.split(/, | and /);
const keeps = (one, two, strong) => {
  if (!grudges.has(one)) grudges.set(one, new Map());
  grudges.get(one).set(two, Math.max(strong, grudges.get(one).get(two) ?? 0));
};
for (const row of quarrels) for (const one of namesIn(row.who)) for (const two of namesIn(row.against)) { keeps(one, two, +row.strength_1_to_10); keeps(two, one, +row.strength_1_to_10); }
export const grudge = (one, two) => grudges.get(one)?.get(two) ?? 0;
export const grudgesOf = (one) => [...grudges.get(one)?.keys() ?? []];

// Two lords with an old quarrel also meet halfway, and fight for the villages between them. No town changes its ruler then.
// The older the quarrel, the more they want these villages.
export const OLD_QUARREL = 5;

// Rules: war 1, war 2.
export function rate(aim) {
  const odds = aim.ratio ** 3 / (1 + aim.ratio ** 3);
  const wish = odds * (1 + 4 * (aim.hate / 10) ** 3) * 0.5 ** (aim.km / 20 / DAYS_THAT_HALVE_THE_WISH) * A_TOWN_ON_THE_WAY ** aim.onTheWay.length;
  // The last digits differ between computers, and one digit can change a whole century.
  return { ...aim, ratio: +aim.ratio.toFixed(3), wish: +wish.toFixed(4) };
}

// How much the coins of a town attract a ruler. A town with the coins of an average town gives 1, and ambition makes the difference larger.
const LIKES_COINS = 1, chests = firstDay('places').map((row) => +row.coins_in_grams_of_astrel).filter(Boolean);
const AVERAGE = chests.reduce((all, coins) => all + coins, 0) / chests.length;
// A town that sells so much metal in half a year, in grams of Astrel, is half as interesting as the richest mine.
const METAL_OF_A_MINE_TOWN = 15000, WANTS_METAL_MONEY = 0.5;
const METALS = firstDay('goods').filter((row) => [row.column_in_goods_of_places, row.instead_of].includes('metal'))
  .map((row) => ({ name: row.column_in_goods_of_places, price: +row.cart_in_grams_of_astrel }));
// How much the ruler of "taker" wants a town for its metal: more when it sells more, and when the own town lacks metal. An ambitious ruler also wants the money.
// Rule: war 52.
export function wantsMetal(land, { lack, ruler }) {
  const sold = METALS.reduce((all, { name, price }) => all + (land.wares?.[name]?.sells ?? 0) * price, 0);
  return sold / (sold + METAL_OF_A_MINE_TOWN) * ((lack?.metal ?? 0) + WANTS_METAL_MONEY * (ruler.ambition / 10) ** 2);
}
// Rules: war 41, war 52. "taker" is the town of the ruler.
export const attracts = (land, { ambition }, taker) => +((((1 + coinsInside(land) / AVERAGE) / 2) ** (LIKES_COINS * (ambition / 10) ** 2)) * (taker ? 1 + wantsMetal(land, taker) : 1)).toFixed(4);

// The towns that somebody can attack, the best one first. "holds" are the places that already obey.
// Rules: war 3, war 4.
export function targets(who, holds = [], now = {}) {
  const seat = seatOf(who);
  const homes = [seat, ...holds, ...towns.filter((town) => protectorOf(town, now) === who)];
  const forTowns = towns.filter((town) => !homes.includes(town)).map((town) => {
    const { km, through } = homes.map((home) => way(home, town)).reduce((best, one) => (one.km < best.km ? one : best));
    const comes = arrives(who, town, km, holds, now);
    const ratio = compare(comes, defence(town, now));
    const hate = Math.max(grudge(who, town), grudge(who, protectorOf(town, now)));
    const onTheWay = through.filter((place) => towns.includes(place) && !homes.includes(place));
    return rate({ town, km, ratio, hate, onTheWay });
  });
  const forVillages = LORDS.filter((lord) => lord !== who && LORDS.includes(who) && grudge(who, lord) > 0).map((lord) => {
    const km = Math.round(way(seat, lord).km / 2);
    const aim = rate({ town: lord, villages: true, km, ratio: compare(army(who, km, now), army(lord, km, now)), hate: grudge(who, lord), onTheWay: [] });
    return { ...aim, wish: +(aim.wish * more(aim.hate, OLD_QUARREL, 8)).toFixed(4) };
  });
  return [...forTowns, ...forVillages].sort((one, two) => two.wish - one.wish || one.km - two.km);
}

if (import.meta.url === pathToFileURL(argv[1] ?? '').href) {
  for (const { town, villages, km, ratio, hate, onTheWay, wish } of targets(argv[2], argv.slice(3)).slice(0, 6)) {
    console.log(`${villages ? 'The villages between it and ' : ''}${town}: wish ${wish}, ${km} km, ${ratio} times as strong, quarrel ${hate}${onTheWay.length ? `, on the way: ${onTheWay.join(', ')}` : ''}`);
  }
}
