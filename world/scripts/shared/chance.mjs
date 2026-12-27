// Chance for the living world. The same seed always gives the same numbers, so the same seed gives the same history.
// Rule: century 1.
export function chance(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    // True in this part of the cases, from 0 to 1.
    happens: (part) => next() < part,
    // One of the list. The ones with more weight come more often.
    pick: (list, weight = () => 1) => {
      let left = next() * list.reduce((all, one) => all + weight(one), 0);
      return list.find((one) => (left -= weight(one)) < 0) ?? list.at(-1);
    },
    // A number between the two. Numbers near the middle come more often.
    near: (low, high) => low + (high - low) * (next() + next() + next()) / 3,
  };
}
