// How the plain words that the first people said about a place wear down to the name of a town.
import { ACCENT, rx } from './sounds.mjs';

// At first people said two words. Then they joined them, and later many mouths made them shorter.
const JOINED = 3000;
export const SHORT = 1000;

const starts = (word, ...patterns) => patterns.map((pattern) => word.match(rx(pattern))?.[0]).filter(Boolean);
const capital = (name) => name[0].toUpperCase() + name.slice(1);
const accent = (name, region, yearsAgo) =>
  ACCENT[region].filter(([since]) => since > yearsAgo).reduce((form, [, change]) => change(form), name);

// The names of today have fewer sounds than the old words.
const spell = (word) => word
  .replace(/’/g, '').replace(/gn/g, 'n').replace(/gli/g, 'gl').replace(/qua/g, 'ca').replace(/uie/g, 'ue')
  .replace(/uo/g, 'o').replace(/c+h/g, 'c').replace(/(?<=t)ie(?=r)/g, 'e');

// The first word keeps its start. Its first vowel can go, as in Timpoz from "ultimi pozzi".
const firstParts = (word) => [word, word.replace(rx('^V+C(?=CV)'), '')]
  .flatMap((form) => [form, ...starts(form, '^C*V', '^C*V+C', '^C*V+CC', '^C*V+C+V', '^C*V+C+V+C')]);

// The second word loses its last vowel, its middle or its end. A soft "c" at the end becomes "z", as in Gadolz.
const lastParts = (word) => {
  const single = word.replace(rx('(?<=V)([^aeious])\\1(?=V)'), '$1');
  return [single, single.replace(rx('(?<=C)V+$'), ''), single.replace(rx('(V+C+)V(C+V)$'), '$1$2'),
    ...starts(single, '^C*V', '^C*V+C', '^C*V+CC', '^C*V+C+V')]
    .map((part) => (/^[ei]/.test(single.slice(part.length)) ? part.replace(/c$/, 'z') : part));
};

const join = (first, last) => (first + (first.at(-1) === last[0] ? last.slice(1) : last))
  .replace(rx('(C)\\1(?=C)'), '$1').replace(/z+(?=[pct])/, 's');

// No heap of hard sounds in the middle or at the end.
const canSay = (name) => name.match(rx('C+'))
  .every((sounds) => /^(.|(.)\2|.[lr]|[lrns].[lr]?|m[pbmn]|mp[lr]|[gd]n)$/.test(sounds)) 
  && !rx('VVV|C[lrmn]$|sz|qu?$').test(name.replace(/[lr][mn]$/, ''));

// All names that the old words can have after so many years. Chance picks one of them.
export function placeForms(words, region, yearsAgo) {
  if (yearsAgo >= JOINED) return [capital(words)];
  // In Medrenne, a sound became soft between two vowels before the last vowel went.
  const [early, late] = region === 'medrenne' ? [accent, (name) => name] : [(word) => word, accent];
  const all = words.split(' ');
  const [first, last] = [all[0], all.at(-1)].map((word) => early(spell(word), region, yearsAgo));
  if (yearsAgo >= SHORT) {
    const joined = [first.replace(rx('(?<=V.*)V$'), ''), first].map((start) => late(join(start, last), region, yearsAgo));
    return [capital(joined.find(canSay) ?? joined[1])];
  }
  const names = firstParts(first).flatMap((start) => lastParts(last).map((end) => late(join(start, end), region, yearsAgo)));
  return [...new Set(names)]
    .filter((name) => name.length >= 5 && canSay(name) && [2, 3].includes(name.match(rx('V+')).length)).map(capital);
}
