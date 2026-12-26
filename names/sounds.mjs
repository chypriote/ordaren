// How a name changes with the years. Each people and region has its own changes, the oldest first.
// A change touches only the people who are born after it, so a person keeps the form of their time.
const V = '[aeiou]', C = '[^aeiou]';
export const rx = (text) => new RegExp(text.replaceAll('V', V).replaceAll('C', C), 'g');
const SOFT = { p: 'b', t: 'd', c: 'g', s: 'z' };
const syllables = (name) => name.match(/[aeiou]+/g).length;

// "Weak vowels go": the last one, then the second one. An "e" stays where the end is too hard to say.
const lastVowelGoes = (name) => name.replace(rx('(C+)V$'), (_, end) =>
  end.replace(/(.)\1$/, '$1') + (/^(.|(.)\2|[lrn][dtfzmn]|st)$/.test(end) ? '' : 'e'));
const secondVowelGoes = (name) => name.replace(rx('^(C*V+[lrns]?C)V(?=(C)\\2?V+C)'), '$1').replace(rx('(C)(C)\\2'), '$1$2');

// The sounds that make the accent of a region. They change the names of people and of places.
export const ACCENT = {
  tranelle: [],
  olmiri: [],
  sorenai: [[6000, (name) => name.replace(/k/g, 'g')]],
  varagne: [[600, (name) => name.replace(rx('(?<=[aeio])l(?=[^aeioul])'), 'u')]],
  neresol: [
    [2200, (name) => name.replace(rx('(?<!s)[ptc]+(?=[aeioulr])'), (hard) => [...hard].map((c) => SOFT[c]).join(''))],
    [1200, (name) => name.replace(rx('(?<=^|[aeioulrn])s+(?=V)'), 'z')],
  ],
  medrenne: [[1300, (name) => name.replace(rx('(?<=V)[ptcs](?=V)'), (hard) => (hard === 'p' ? 'v' : SOFT[hard]))]],
};

export const CHANGES = {
  // Slow speech: a long word loses its start, or else its middle.
  tranelle: [
    [1800, (name) => (syllables(name) > 3 ? name.replace(rx('^V+(?=CV)'), '') : name)],
    [800, (name) => (syllables(name) > 3 ? name.replace(rx('^(C*V+(?:[lrn](?=C))?)C+V+'), '$1') : name)],
  ],
  // Weak vowels go. An "l" before another sound becomes "u".
  varagne: [
    [2000, (name) => (name.endsWith('a') ? name : lastVowelGoes(name))],
    [1400, (name) => name.replace(/a$/, 'e')],
    [900, secondVowelGoes],
    ...ACCENT.varagne,
  ],
  // Hard sounds become soft. Later, a long word loses its second vowel.
  neresol: [
    ...ACCENT.neresol,
    [700, (name) => name.replace(rx('(V[lnrdz])[oe]$'), '$1')],
    [400, (name) => (syllables(name) > 3 ? secondVowelGoes(name) : name)],
  ],
  // The soldiers of Varagne brought their speech. A hard sound then became soft, but only between two vowels.
  medrenne: [
    [2000, (name) => (name.endsWith('a') ? name : lastVowelGoes(name))],
    ...ACCENT.medrenne,
    [900, lastVowelGoes],
    [500, secondVowelGoes],
  ],
  // The Olmiri and the Sorenai keep their names much longer.
  olmiri: [[3000, (name) => name.replace(/mb/g, 'm').replace(/nd/g, 'n')]],
  sorenai: [[6000, (name) => name.replace(rx('(?<=V[^aeiouy])u(?=[^aeiouy]V+[^aeiou])'), '')]],
};

// A name that came to the place later has only the changes since then.
export function wear(name, where, yearsAgo, cameYearsAgo = Infinity) {
  let form = name.toLowerCase();
  for (const [since, change] of CHANGES[where]) if (yearsAgo < since && since <= cameYearsAgo) form = change(form);
  return form[0].toUpperCase() + form.slice(1);
}
