// How a name changes with the years. Each people, region and sub-region has its own changes, the oldest first.
// A change touches only the people who are born after it, so a person keeps the form of their time.
// `since` = how many years ago the change happened. Larger = older = affects more people.
// Each sub-region has a distinct accent based on its geographic isolation and neighboring influences.
// Olmiri and Sorenai are included as sub-regions so their accents blend with surrounding Ondavan areas.
const V = '[aeiou]', C = '[^aeiou]';
export const rx = (text) => new RegExp(text.replaceAll('V', V).replaceAll('C', C), 'g');
const SOFT = { p: 'b', t: 'd', c: 'g', s: 'z' };
const syllables = (name) => name.match(/[aeiou]+/g).length;

// "Weak vowels go": the last one, then the second one. An "e" stays where the end is too hard to say.
const lastVowelGoes = (name) => name.replace(rx('(C+)V$'), (_, end) =>
  end.replace(/(.)\1$/, '$1') + (/^(.|(.)\2|[lrn][dtfzmn]|st)$/.test(end) ? '' : 'e'));
const secondVowelGoes = (name) => name.replace(rx('^(C*V+[lrns]?C)V(?=(C)\\2?V+C)'), '$1').replace(rx('(C)(C)\\2'), '$1$2');

// The sounds that make the accent of a region. Each entry is a complete list of accent changes
// for that region or sub-region.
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

  // Tranelle sub-regions.
  // Mere: standard (the center of Tranelle, islands share with coast).
  'tranelle-mere': [],
  // North: Olmiri blend (mb→m, nd→n, rn→r) — near Olmiri groves.
  'tranelle-north': [[3000, (name) => name.replace(/mb/g, 'm').replace(/nd/g, 'n').replace(/rn/g, 'r')]],
  // Southwest: conservative, no accent changes (but delayed word shortening in CHANGES).
  'tranelle-southwest': [],
  // Southeast: aggressive (s→z, c→ch) — near Neresol border.
  'tranelle-southeast': [
    [1800, (name) => name.replace(rx('(?<=^|[aeioulrn])s+(?=V)'), 'z')],
    [1500, (name) => name.replace(/c(?=[aeiou])/g, 'ch')],
  ],
  // Mirova: Sorenai blend (k→g) — fighter companies near Sorenai settlements.
  'tranelle-mirova': [[4000, (name) => name.replace(/k/g, 'g')]],

  // Varagne sub-regions.
  // Lakes: standard (the great lake is the center of Varagne).
  'varagne-lakes': [[600, (name) => name.replace(rx('(?<=[aeio])l(?=[^aeioul])'), 'u')]],
  // Valleys: standard l→u — merged east/west valleys (Benarve, Campouvre, Luscet, Vauquet, Maigel).
  'varagne-valleys': [[600, (name) => name.replace(rx('(?<=[aeio])l(?=[^aeioul])'), 'u')]],
  // Fold hills: l→u only before consonants — south hills, isolated.
  'varagne-foldhills': [[600, (name) => name.replace(rx('(?<=[aeio])l(?=[^aeioul])'), 'u')]],

  // Neresol sub-regions.
  // West: standard (the volcano belt is the center of Neresol).
  'neresol-west': [
    [2200, (name) => name.replace(rx('(?<!s)[ptc]+(?=[aeioulr])'), (hard) => [...hard].map((c) => SOFT[c]).join(''))],
    [1200, (name) => name.replace(rx('(?<=^|[aeioulrn])s+(?=V)'), 'z')],
  ],
  // Steppes: conservative, no s→z — far northeast, steppe people.
  'neresol-steppes': [
    [1400, (name) => name.replace(rx('(?<!s)[ptc]+(?=[aeioulr])'), (hard) => [...hard].map((c) => SOFT[c]).join(''))],
  ],
  // East: t→ts before vowels — far east, isolated salt basin.
  'neresol-east': [
    [2200, (name) => name.replace(rx('(?<!s)[ptc]+(?=[aeioulr])'), (hard) => [...hard].map((c) => SOFT[c]).join(''))],
    [1200, (name) => name.replace(rx('(?<=^|[aeioulrn])s+(?=V)'), 'z')],
    [1000, (name) => name.replace(rx('t(?=V)'), 'ts')],
  ],

  // Medrenne sub-regions.
  // Far north: no softening, very conservative — isolated Petroz clan.
  'medrenne-farnorth': [],
  // North: slight softening — clan territory (Barlegne valleys).
  'medrenne-north': [[1000, (name) => name.replace(rx('(?<=V)[ptcs](?=V)'), (hard) => (hard === 'p' ? 'v' : SOFT[hard]))]],
  // Shared: standard softening — trade hub (Permol, Crizev).
  'medrenne-shared': [[1300, (name) => name.replace(rx('(?<=V)[ptcs](?=V)'), (hard) => (hard === 'p' ? 'v' : SOFT[hard]))]],
  // Southwest: aggressive, final softening — isolated mountain passes.
  'medrenne-southwest': [
    [1800, (name) => name.replace(rx('(?<=V)[ptcs](?=V)'), (hard) => (hard === 'p' ? 'v' : SOFT[hard]))],
    [1000, (name) => name.replace(rx('(?<=V)[ptc]$'), (hard) => (hard === 'p' ? 'b' : SOFT[hard]))],
  ],

  // Olmiri: soft, mb→m, nd→n (already defined above as 'olmiri').
  // Sorenai: k→g (already defined above as 'sorenai').
};

// Base changes for each of the four regions and the two other peoples.
const BASE_CHANGES = {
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

// Sub-region changes: complete change lists for each sub-region.
// Each sub-region has genuinely different changes based on geographic isolation.
export const CHANGES = {
  ...BASE_CHANGES,

  // Tranelle sub-regions.
  'tranelle-mere': [...BASE_CHANGES.tranelle],
  'tranelle-north': [...BASE_CHANGES.tranelle, ...ACCENT['tranelle-north']],
  'tranelle-southwest': [
    // Conservative: delays the word shortening (isolated southwest).
    [1300, (name) => (syllables(name) > 3 ? name.replace(rx('^V+(?=CV)'), '') : name)],
    [500, (name) => (syllables(name) > 3 ? name.replace(rx('^(C*V+(?:[lrn](?=C))?)C+V+'), '$1') : name)],
  ],
  'tranelle-southeast': [...BASE_CHANGES.tranelle, ...ACCENT['tranelle-southeast']],
  'tranelle-mirova': [
    ...BASE_CHANGES.tranelle,
    ...ACCENT['tranelle-mirova'],
    // Mirova also keeps names longer (fighter companies, not farmers).
    [2500, (name) => (syllables(name) > 3 ? name.replace(rx('^V+(?=CV)'), '') : name)],
  ],

  // Varagne sub-regions.
  'varagne-lakes': [...BASE_CHANGES.varagne],
  'varagne-valleys': [...BASE_CHANGES.varagne],
  'varagne-foldhills': [
    // Conservative: delayed vowel loss + l→u only before consonants (south hills).
    [2200, (name) => (name.endsWith('a') ? name : lastVowelGoes(name))],
    [1600, (name) => name.replace(/a$/, 'e')],
    [1000, secondVowelGoes],
    ...ACCENT['varagne-foldhills'],
  ],

  // Neresol sub-regions.
  'neresol-west': [...BASE_CHANGES.neresol],
  'neresol-steppes': [
    // Conservative: softens hard sounds but keeps s (no s→z).
    ...ACCENT['neresol-steppes'],
    [700, (name) => name.replace(rx('(V[lnrdz])[oe]$'), '$1')],
    [400, (name) => (syllables(name) > 3 ? secondVowelGoes(name) : name)],
  ],
  'neresol-east': [
    // Aggressive: softens, s→z, and t→ts (far east, isolated).
    ...ACCENT['neresol-east'],
    [700, (name) => name.replace(rx('(V[lnrdz])[oe]$'), '$1')],
    [400, (name) => (syllables(name) > 3 ? secondVowelGoes(name) : name)],
  ],

  // Medrenne sub-regions.
  'medrenne-farnorth': [
    // Far north: very conservative, keeps old forms longest (isolated Petroz clan).
    [1500, (name) => (name.endsWith('a') ? name : lastVowelGoes(name))],
    [800, lastVowelGoes],
    [400, secondVowelGoes],
  ],
  'medrenne-north': [
    // North clans: delayed changes, slight softening.
    [1600, (name) => (name.endsWith('a') ? name : lastVowelGoes(name))],
    ...ACCENT['medrenne-north'],
    [800, lastVowelGoes],
    [400, secondVowelGoes],
  ],
  'medrenne-shared': [...BASE_CHANGES.medrenne],
  'medrenne-southwest': [
    // Aggressive: early vowel loss + final softening (isolated passes).
    [2500, lastVowelGoes],
    ...ACCENT['medrenne-southwest'],
    [1200, lastVowelGoes],
    [700, secondVowelGoes],
  ],

  // Olmiri and Sorenai: already defined in BASE_CHANGES.
};

// A name that came to the place later has only the changes since then.
export function wear(name, where, yearsAgo, cameYearsAgo = Infinity) {
  let form = name.toLowerCase();
  const changes = CHANGES[where] ?? [];
  for (const [since, change] of changes) if (yearsAgo < since && since <= cameYearsAgo) form = change(form);
  return form[0].toUpperCase() + form.slice(1);
}
