// Decides what bread costs in each town, and to which towns each city sends its carts of grain.
// 1 is the price of a cart at the gate of a farm city with a full store. No rule here knows a coin.
import { LOAD, PULLER_EATS } from './village.mjs';
import { onWater } from './mere.mjs';
import { FOOT, NEWS, PLACE, way } from '../shared/roads.mjs';
import { firstDay, RULE } from '../shared/lists.mjs';
import { more } from '../shared/scales.mjs';

const HALF_YEAR = RULE.daysInAYear / 2;
const sum = (list, what) => list.reduce((all, one) => all + what(one), 0);

// The knights in the crevices buy where their strongholds stand: each one with its part of the people. The miners buy with them.
// Rule: food 36.
const STRONGHOLDS = ['fort', 'knight', 'post'];
const forts = firstDay('places').filter(({ place }) => STRONGHOLDS.includes(PLACE[place]?.t));
const knights = sum(forts, ({ people }) => +people);
const FORTS = forts.map(({ place, people }) => ({ at: place, part: people / knights }));
const whole = new Map();
const spots = (name) => { if (name === 'the crevices') return FORTS; let of = whole.get(name); if (!of) whole.set(name, of = [{ at: name, part: 1 }]); return of; };
const known = new Map();
const between = (one, two) => {
  let of = known.get(one);
  if (!of) known.set(one, of = new Map());
  let far = of.get(two);
  if (far === undefined) of.set(two, far = way(one, two)?.km ?? Infinity);
  return far;
};
const km = (one, two) => Math.min(...spots(one).flatMap((from) => spots(two).map((to) => between(from.at, to.at))));

// What 1,000 km add to the price: the food, the pay and the tolls of the people who pull the cart.
export const WAY = 0.8;
// A town that grows all its food pays this part of the way less, while its store is full.
const OWN_FIELDS = 0.6;
// Below this part of a full store, people begin to fear, and an empty store makes the price so much higher. When food is missing, the
// price goes up with each part of it.
const FEAR = 0.5, EMPTY = 1.5, MISSING = 10;
// Grain that finds no place in a store makes bread cheaper, down to this part of the price. At so much of what the people eat, it is halfway there.
const CHEAP = 0.5, TOO_MUCH = 0.05;

const isOpen = ({ city, hungry }) => city && !hungry;
const filled = ({ full }, has) => Math.min(1, Math.max(0, has) / full / FEAR);

// The price in each town. "has" gives the tons that are there until the next harvest. Below 0, so many tons are missing.
// The farm cities sell more than they buy, for the price at their gate. Every other city sells for its own price, so it adds the way that its
// grain came.
// Rules: food 27, food 31.
export function prices(lands, eats, has = ({ store }) => store) {
  const sellsMore = ({ city, sells, buys }) => city && sells > buys;
  const open = lands.filter((land) => isOpen(land) && has(land) >= 0), farms = new Set(open.filter(sellsMore));
  const price = (land, gates) => {
    const own = has(land), needs = eats(land), full = filled(land, own);
    // The cheapest city that still sells, with the way from it.
    const way = farms.has(land) ? 0 : sum(spots(land.name), ({ at, part }) => {
      let least = Infinity;
      for (const [city, asks] of gates) if (city !== land.name) least = Math.min(least, asks - 1 + WAY * between(at, city) / 1000);
      return part * least;
    });
    const pays = 1 - OWN_FIELDS * Math.min(1, land.fields / 2 / needs) * full;
    const glut = 1 - (1 - CHEAP) * more((land.unsold ?? 0) / needs, TOO_MUCH, 2);
    return +(Math.max(CHEAP, 1 + (way === Infinity ? 0 : way * pays) + EMPTY * (1 - full)) * glut * (1 + MISSING * Math.max(0, -own) / needs)).toFixed(5);
  };
  // In a year when no farm city sells, the grain still comes from there first.
  const gates = (farms.size ? [...farms] : lands.filter(sellsMore)).map((land) => [land.name, price(land, [])]);
  const cities = open.filter((land) => !farms.has(land)).map((land) => [land.name, price(land, gates)]);
  return new Map(lands.map((land) => [land.name, price(land, [...gates, ...cities])]));
}

// How dear bread is for a person at the Mere who buys grain from far away, compared with the first day.
export const atTheMere = ({ lands }) => { const mere = lands.filter(({ region, buys }) => region === 'Tranelle' && buys); return sum(mere, ({ people, price, usual }) => people * price / usual) / sum(mere, ({ people }) => people); };

// A buyer likes a near and cheap seller. The more of the grain is eaten on the way, the dearer is the rest. A seller with too few carts sends more of them to a dear town.
const NEARER = 3, DEARER = 2;
const near = (km) => 1 / Math.max(100, km) ** NEARER;

// The days until the first carts come: the news walks to the city, and the carts walk back.
const DAYS_PER_KM = 1 / NEWS + 1 / FOOT;
export const waits = (seller, buyer) => km(seller, buyer) * DAYS_PER_KM;
// The part of a load that arrives. The people who pull the cart eat the rest.
const uneaten = (km) => Math.max(0, 1 - km / FOOT * PULLER_EATS / LOAD);

// An ambitious ruler sells sooner: with each point of ambition, the ruler wants so much less in the store.
const SELLS_SOONER = 0.03;
export const wantsToKeep = (ruler) => 1 - SELLS_SOONER * (ruler?.ambition ?? 5);
// For the highest price, any town with a ruler of middle ambition goes down to about this part of a full store. It loads more of the rest when the
// gain is higher than this.
const KEEPS = 0.5, GAIN = 1;
const spare = ({ store, full, ruler }) => Math.max(0, store - KEEPS * full * wantsToKeep(ruler) / wantsToKeep());
// So often a buyer who got too little asks the other sellers. Nobody asks for less than one cart.
const ASKS = 6;
export const CART = LOAD / 1000;
const ways = new Map();
const wayOf = (at, city) => {
  let of = ways.get(at);
  if (!of) ways.set(at, of = new Map());
  let one = of.get(city);
  if (!one) { const far = between(at, city); of.set(city, one = { far, part: uneaten(far), near: near(far) }); }
  return one;
};

// Where the carts of this half year go. "sends" are the tons that each town wants to sell, "lacks" the tons that a land does not have
// without any cart, "fills" the tons that it wants to buy for its store on top of what
// it buys each year, and "price" what bread costs before the carts come.
// It gives the tons that come to each land now and after the next harvest, the tons that a town takes from its store (below 0 when
// nobody wants its carts, and they stay at home), how dear bread is for the buyers of each town, compared with a year of full stores,
// the tons that each town sells, and the tons that come over the border of a region. "deal" hears who sells how many tons to whom, and from how far.
// Rules: food 28, food 29.
export function carts(lands, { sends, lacks, fills = () => 0, eats, price, passes = 1, closed = false, deal = () => {}, affords = () => Infinity }) {
  const now = new Map(), later = new Map(), loads = new Map(), sold = new Map(), sells = new Map();
  const add = (map, land, tons) => map.set(land, (map.get(land) ?? 0) + tons);
  const dear = (land) => price.get(land.name) / land.usual;
  const shut = ({ name }) => closed && onWater(name);
  const left = new Map(lands.map((land) => [land, lacks.get(land) ?? 0]));
  let abroad = 0;
  // Carts to a hungry town. It gives the tons that leave the city. A town with an empty store waits for the carts, so late ones help less.
  const send = (city, land, tons, far) => {
    const part = uneaten(far), days = far * DAYS_PER_KM, soon = days <= HALF_YEAR;
    const comes = Math.min(tons * part, left.get(land), soon ? eats(land) * (1 - days / HALF_YEAR) : Infinity);
    if (!(comes > 0)) return 0;
    left.set(land, left.get(land) - comes);
    add(soon ? now : later, land, comes);
    return comes / part;
  };
  // What each buyer asks for. When knights are away from the passes, a part of the grain that crosses a border never arrives.
  // A town plans what it needs each year, so these carts are on the way in time. When food is missing, somebody must call them.
  // Who buys for the store waits until those who eat the grain now have it.
  const buyers = lands.filter((land) => !shut(land)).flatMap((land) => {
    let plans = land.buys / 2, stock = fills(land), calls = Math.max(0, left.get(land) - plans - stock);
    // No cart comes without coins. The store gets only what is left of them.
    const can = affords(land), eaten = plans + calls;
    if (eaten > can) [plans, calls, stock] = [plans * can / eaten, calls * can / eaten, 0];
    else stock = Math.min(stock, can - eaten);
    return spots(land.name).flatMap(({ at, part }) => [{ land, at, wants: plans * part }, { land, at, wants: calls * part, calls: true }, { land, at, wants: stock * part, stock: true }]).filter(({ wants }) => wants > CART);
  });
  const sellers = [...sends].filter(([, tons]) => tons > 0).map(([city, tons]) => ({ city, tons, left: tons, worth: 0 }));
  const cheap = sellers.map(({ city }) => 1 / price.get(city.name) ** DEARER);
  for (const buyer of buyers) {
    buyer.pays = dear(buyer.land) ** DEARER;
    buyer.from = [];
    sellers.forEach((seller, i) => {
      if (seller.city === buyer.land) return;
      const { far, part, near } = wayOf(buyer.at, seller.city.name), passed = seller.city.region === buyer.land.region ? 1 : passes;
      // Nobody buys more than each year when the grain and its way cost more than bread is worth in the town.
      const pays = !(buyer.stock || buyer.calls) || price.get(seller.city.name) + WAY * far / 1000 <= price.get(buyer.land.name);
      if (part > 0 && passed > 0 && pays) buyer.from.push({ seller, far, part, passed, likes: near * cheap[i] * part ** DEARER });
    });
  }
  const [eaters, stores] = [buyers.filter(({ stock }) => !stock), buyers.filter(({ stock }) => stock)];
  for (let i = 0; i < 2 * ASKS; i++) {
    const asked = new Map();
    for (const buyer of i < ASKS ? eaters : stores) {
      const wants = buyer.calls ? Math.min(buyer.wants, left.get(buyer.land)) : buyer.wants;
      // Nobody sends for less than one cart, but the last carts of an order also bring a small rest.
      if (wants <= (i % ASKS ? 0.001 : CART)) continue;
      let all = 0;
      for (const { seller, likes } of buyer.from) all += seller.left * likes;
      if (all > 0) for (const one of buyer.from) {
        const tons = wants * one.seller.left * one.likes / all / one.part;
        if (tons <= 0.001) continue;
        const list = asked.get(one.seller);
        if (list) list.push({ buyer, one, tons });
        else asked.set(one.seller, [{ buyer, one, tons }]);
      }
    }
    for (const [seller, list] of asked) {
      const all = sum(list, ({ tons }) => tons), much = sum(list, ({ tons, buyer }) => tons * buyer.pays), has = seller.left;
      for (const ask of list) {
        const { land, calls } = ask.buyer, tons = all <= has ? ask.tons : Math.min(ask.tons, has * ask.tons * ask.buyer.pays / much);
        const gone = calls ? send(seller.city, land, tons, ask.one.far) : tons, comes = gone * ask.one.part * (calls ? 1 : ask.one.passed);
        if (!calls) add(now, land, comes);
        if (comes > 0) deal(seller.city, land, comes, ask.one.far);
        ask.buyer.wants -= calls ? comes : gone * ask.one.part;
        seller.left -= gone;
        seller.worth += gone * dear(land);
        if (land.region !== seller.city.region) abroad += comes;
      }
    }
  }
  for (const { city, tons, left: home, worth } of sellers) {
    add(loads, city, -home);
    add(sells, city, tons - home);
    if (home < tons) sold.set(city, +(worth / (tons - home)).toFixed(5));
  }
  for (const [land, tons] of now) if (land.buys) left.set(land, Math.max(0, (lacks.get(land) ?? 0) - tons));
  // Then any town can load more carts from its store, for a town where the grain is worth more than at home and on the way.
  const offers = lands.filter((land) => left.get(land) > 0 && !shut(land)).flatMap((land) => lands.filter((city) => !city.hungry && city.ruler && city !== land && !lacks.get(city))
    .map((city) => { const far = km(city.name, land.name); return { city, land, far, gain: price.get(land.name) - price.get(city.name) - WAY * far / 1000 }; })).filter(({ gain }) => gain > 0).sort((one, two) => two.gain - one.gain);
  for (const { city, land, far, gain } of offers) {
    const has = spare(city) - (loads.get(city) ?? 0) - (sends.get(city) ?? 0);
    if (!(has > 0 && left.get(land) > 0)) continue;
    const rest = affords(land) - (now.get(land) ?? 0) - (later.get(land) ?? 0);
    if (!(rest > 0)) continue;
    const gone = send(city, land, Math.min(has * more(gain, GAIN), rest / uneaten(far)), far);
    add(loads, city, gone);
    add(sells, city, gone);
    if (gone > 0) deal(city, land, gone * uneaten(far), far);
    if (land.region !== city.region) abroad += gone * uneaten(far);
  }
  // A sum of many small loads is not exact, so a town could get a little more than it lacks.
  for (const all of [now, later]) for (const [land, tons] of all) all.set(land, +tons.toFixed(9));
  return { now, later, loads, sold, sells, abroad };
}
