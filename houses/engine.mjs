// Reusable Three.js house models. The accepted house data and the shape
// functions stay in world/models/buildings; this module exposes them as an API.
import { build, vary, reseed } from '../world/models/buildings/kit.js';
import { lands } from '../world/models/buildings/houses.js';
import { more } from '../world/models/buildings/models.js';

const VARIANTS = ['A', 'B', 'C', 'D'];

export const houseCatalog = lands.map((land) => ({
  id: land.k,
  name: land.t,
  material: land.m,
  houses: land.v.map((house, index) => ({
    index,
    name: house.n,
    plan: house.s,
    reason: house.y,
    frequency: house.often,
    floorVariants: (house.tall ?? 0) + 1,
    models: VARIANTS,
  })),
}));

function findLand(input) {
  const land = lands.find((item) => item.k === input || item.t === input);
  if (!land) throw new RangeError(`Unknown house land: ${input}`);
  return land;
}

function findHouse(land, input) {
  const index = Number.isInteger(input) ? input : land.v.findIndex((item) => item.n === input);
  if (index < 0 || index >= land.v.length) throw new RangeError(`Unknown house in ${land.t}: ${input}`);
  return index;
}

function variantIndex(input) {
  const index = typeof input === 'string' ? VARIANTS.indexOf(input.toUpperCase()) : input;
  if (!Number.isInteger(index) || index < 0 || index >= VARIANTS.length) {
    throw new RangeError(`House model must be one of ${VARIANTS.join(', ')}`);
  }
  return index;
}

/**
 * Build one accepted house as a Three.js Group.
 *
 * @param {{land: string, house: string|number, variant?: string|number,
 *   floorVariant?: number, seed?: number}} options
 * `land` is a catalog id or display name. `house` is its name or zero-based
 * index. A-D select the four modeled forms. `floorVariant` selects an
 * accepted height form where a house has more than one. The seed controls
 * procedural material detail and defaults to the preview's stable seed.
 */
export function createHouse({ land: landId, house: houseId, variant = 'A', floorVariant = 0, seed } = {}) {
  const land = findLand(landId);
  const index = findHouse(land, houseId);
  const model = variantIndex(variant);
  const definition = land.v[index];
  const maxFloorVariant = definition.tall ?? 0;
  if (!Number.isInteger(floorVariant) || floorVariant < 0 || floorVariant > maxFloorVariant) {
    throw new RangeError(`Floor variant for ${definition.n} must be from 0 to ${maxFloorVariant}`);
  }
  const modelSeed = seed ?? 11 + index + model * 31;
  if (!Number.isSafeInteger(modelSeed) || modelSeed <= 0 || modelSeed >= 2147483647) {
    throw new RangeError('Seed must be a positive integer below 2147483647');
  }
  reseed(modelSeed);

  let group;
  if (model === 0) {
    group = build(() => definition.f(floorVariant));
  } else {
    const form = more[land.k][index][model - 1];
    const { s, m, l: left, r, b, f } = form;
    const dx = (left - r) / 2 * s[0] * (m ? -1 : 1);
    const dz = (b - f) / 2 * s[2];
    group = vary(build(() => {
      if (!form.n) definition.f(floorVariant);
      form.e();
    }), s, m, dx, dz);
  }
  group.name = `${land.k}-${index}-${VARIANTS[model]}`;
  group.userData = {
    land: land.k,
    house: definition.n,
    plan: definition.s,
    variant: VARIANTS[model],
    floorVariant,
    seed: modelSeed,
  };
  return group;
}

/**
 * Choose a house class by its accepted frequency, and choose one of its four
 * modeled forms. The same seed always returns the same choice and model.
 */
export function generateHouse({ land: landId, seed } = {}) {
  const land = findLand(landId);
  if (!Number.isSafeInteger(seed) || seed <= 0 || seed >= 2147483647) {
    throw new RangeError('Seed must be a positive integer below 2147483647');
  }
  let state = seed;
  const random = () => (state = state * 16807 % 2147483647) / 2147483647;
  const total = land.v.reduce((sum, house) => sum + house.often, 0);
  let pick = random() * total;
  let index = land.v.findIndex((house) => (pick -= house.often) < 0);
  if (index < 0) index = land.v.length - 1;
  const variant = Math.floor(random() * VARIANTS.length);
  const group = createHouse({ land: land.k, house: index, variant, seed });
  group.userData.generated = true;
  return group;
}

export { VARIANTS as HOUSE_MODELS };
