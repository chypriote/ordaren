// Decides what lies on the ground at one place in a town of the Ondavan: rules.md, "Streets".
const HEAVY = ['harbour', 'bridge end', 'castle yard'];

// "place" is 'street' or one of the places with heavy loads. A harbour on wet ground is a floor of planks.
export function ground({ place = 'street', region, wet = false, steep = false }) {
  if (place !== 'street' && !HEAVY.includes(place)) throw new Error(`streets.mjs does not know the place "${place}"`);
  if (HEAVY.includes(place) && !(place === 'harbour' && wet)) return 'stone';
  if (wet) return 'planks';
  return steep && region === 'Neresol' ? 'lava stones' : 'earth';
}
