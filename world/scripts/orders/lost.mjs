// Decides who gets a great sword whose bearer is killed: the winner, or who comes first to a sword that lies.
import { newPerson } from '../people/people.mjs';
import { way } from '../shared/roads.mjs';
import { bearersOf, seatOfOrder } from './splits.mjs';

// A new knight with the sword, outside all orders, so all orders hunt this one.
function carries(food, winner, sword, home, luck) {
  const company = food.companies?.find(({ name }) => name === winner);
  const town = food.lands.find(({ name }) => name === winner);
  const one = newPerson(food.folk, luck, { home: company?.camp ?? town?.name ?? home, group: company ? `the company ${winner}` : winner, is: company ? 'knight of a company' : town ? 'court' : 'brigand', sword, years: Math.round(luck.near(22, 38)) });
  if (company) one.company = winner;
  return one;
}

// Takes the sword of "one", who is about to die. The one goes to a winning order, which gives the sword to another knight
// (people 10). Other winners carry it: "by", who killed and has none, or a new knight. The last sword of an order stays in it.
// Rule: orders 37.
export function wins(food, one, winner, luck, by) {
  if (!one.sword || (one.order && bearersOf(food, one.order).length < 2)) return;
  if (food.orders.all[winner]) { one.order = winner; return; }
  if (by && !by.sword) by.sword = one.sword;
  else carries(food, winner, one.sword, one.home, luck);
  one.sword = '';
}

// Everybody who hears of it comes at once. Who has the shortest way is there first, most of the time.
// Rule: orders 38.
function taken(food, lost, luck, tell) {
  const comers = [
    ...Object.keys(food.orders.all).map((name) => ({ name, from: seatOfOrder(food, name) })),
    ...food.lands.filter(({ ruler }) => ruler).map(({ name }) => ({ name, from: name })),
    ...(food.companies ?? []).map(({ name, camp }) => ({ name, from: camp })),
    ...(food.orders.nests ?? []).map(({ name, place }) => ({ name, from: place })),
  ];
  if (!comers.length) return false;
  const { name, from } = luck.pick(comers, (comer) => 1 / (100 + way(comer.from, lost.place).km) ** 2);
  const one = food.orders.all[name]
    ? newPerson(food.folk, luck, { home: from, group: name, order: name, is: 'bearer', sword: lost.sword, years: Math.round(luck.near(22, 38)) })
    : carries(food, name, lost.sword, from, luck);
  tell({ what: 'a lost sword is taken', land: name, other: lost.from, who: one.id, place: lost.place, beast: lost.beast });
  return true;
}

const DIES = [100, 150];
// The knight is dead where nobody else of the order stands, so the sword lies there.
export function lies(food, one, place, luck, tell, beast) {
  const lost = { sword: one.sword, from: one.order, place, beast, dies: food.year + Math.round(luck.near(...DIES)) };
  one.sword = '';
  if (!taken(food, lost, luck, tell)) (food.lost ??= []).push(lost);
}

// A sword that nobody got to lies on, until somebody comes or it is dead.
// Rule: orders 39.
export function lostSwords(food, luck, tell) {
  food.lost = (food.lost ?? []).filter((lost) => {
    if (food.year < lost.dies) return !taken(food, lost, luck.at(lost.place), tell);
    tell({ what: 'a lost sword dies', land: lost.from, place: lost.place });
    return false;
  });
}
