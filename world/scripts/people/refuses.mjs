// A betrayal needs the hand of somebody else: the cook who pours the wine, or the captain who turns the army. This person can say no.
import { newPerson } from './people.mjs';
import { dies } from './seats.mjs';
import { landIn } from '../shared/lists.mjs';
import { more } from '../shared/scales.mjs';

// So loyal is a person who says no in half of the cases. Most people do what the ruler wants, and nobody hears of them.
const SAYS_NO = 7;
// Gives the loyalty of the person who says no, or 0.
// Rule: people 45.
export function refuses(luck) {
  const loyalty = Math.round(luck.near(1, 10));
  return luck.happens(more(loyalty, SAYS_NO, 6)) ? loyalty : 0;
}

// A ruler with little loyalty hangs the person for it, and the town loves this ruler less.
export function saysNo(food, luck, tell, loyalty, { land, other, holds, ...about }) {
  const { folk, lands } = food, town = landIn(lands, land), ruler = folk.all[holds] ?? town.ruler;
  const one = newPerson(folk, luck, { home: land, years: Math.round(luck.near(25, 60)), loyalty, courage: Math.round(luck.near(5, 10)) });
  const hangs = !luck.happens(ruler.loyalty / 10);
  if (hangs) {
    dies(folk, one, 'hanged');
    if (town) town.obeys = Math.max(1, town.obeys - 1);
  }
  tell({ what: 'somebody says no', land, other, who: one.id, holds, hangs, ...about });
}
