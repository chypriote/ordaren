// All chance of the living world comes from here. The same seed always gives the same numbers, so the same seed gives the same history.

const mix = (number) => {
  let mixed = Math.imul(number ^ (number >>> 16), 0x85ebca6b);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 0xc2b2ae35);
  return (mixed ^ (mixed >>> 16)) >>> 0;
};
// Makes a new seed from a seed and some names. The seed is mixed first. Without this, one world gets in the year 22 the rolls that another world had in the year 12.
const seedOf = (seed, names) => {
  let mixed = mix(seed ^ 0x811c9dc5);
  for (const letter of names.join('/')) mixed = Math.imul(mixed ^ letter.codePointAt(0), 0x01000193);
  return mix(mixed);
};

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
    // Rust plays a part of the chance. It needs the seed and the state, and gives the new state back.
    seed: seed >>> 0,
    save: () => state,
    load: (to) => { state = to >>> 0; },
    // The own rolls of a subject, such as at('weather', 40, 'Tranelle'). They depend only on the seed and the names, not on the rolls before.
    // The same names give the same rolls again, so the year must be one of them.
    // Rule: century 5.
    at: (...names) => chance(seedOf(seed >>> 0, names)),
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
