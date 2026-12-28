// PROTOTYPE, throwaway. What the two false swords share: living stones, rare materials and the rich grip.
// Numbers are millimeters; meshes are in meters.
import * as T from 'three';
import { stone, tube, hoop } from '../../../../world/models/swords/sword.js';

const MM = 0.001;
const V = (x, y, z = 0) => new T.Vector3(x * MM, y * MM, z * MM);

const metal = (color, roughness) => new T.MeshStandardMaterial({ color, metalness: 0.85, roughness, side: T.DoubleSide });
export const MAT = {
  astrel: metal(0xe6e8e3, 0.26), moltren: metal(0x35507a, 0.2), polsier: metal(0x8d8983, 0.45),
  'venross-green': metal(0x5f7f4e, 0.3), 'venross-yellow': metal(0xc9a13c, 0.3),
  pearls: new T.MeshPhysicalMaterial({ color: 0xf2e8ee, metalness: 0.2, roughness: 0.15, clearcoat: 1, iridescence: 1 }),
};

// a sword with living stones: the colors are those of the school swords
export function living(group, colors) {
  group.remove(...group.children.filter((m) => m.name === 'stone' || m.name === 'dead-core'));
  const gem = stone();
  const shellOf = new T.MeshPhysicalMaterial({ color: colors.gem, emissive: colors.gem, emissiveIntensity: 0.3, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.5, flatShading: true, depthWrite: false });
  const coreOf = new T.MeshBasicMaterial({ color: new T.Color(colors.core).multiplyScalar(4.2) });
  const small = new T.MeshBasicMaterial({ color: new T.Color(colors.core).multiplyScalar(2.6) });
  // one stone, k times the size of the stone in the middle
  const set = (x, y, z, k, material = small) => {
    const shell = new T.Mesh(gem.shell, shellOf), core = new T.Mesh(gem.core, material);
    for (const m of [shell, core]) { m.position.set(x, y, z); group.add(m); }
    shell.scale.set(1.2 * k, 1.2 * k, 0.65 * k); core.scale.set(1.15 * k, 1.15 * k, 0.6 * k);
    shell.name = 'stones'; core.name = 'core'; shell.renderOrder = 1;
  };
  for (const side of [-1, 1]) set(0, 0, side * 33 * MM, 1, coreOf);
  return set;
}

export const adder = (group) => (name, ...list) => {
  for (const g of list) group.add(Object.assign(new T.Mesh(g, MAT[name]), { name }));
};

// crossed Polsier wire on the grip and rings of Astrel with a band of Moltren
export function richGrip(add, from, length, wire, ring, rings) {
  for (const turn of [1, -1]) {
    add('polsier', tube(Array.from({ length: 217 }, (_, i) => {
      const t = i / 216, a = turn * t * 9 * Math.PI * 2, r = wire * (1 + 0.1 * Math.sin(Math.PI * t));
      return V(Math.cos(a) * r, from - length * t, Math.sin(a) * r * 0.86);
    }), 0.0013, { seg: 432, round: 8 }));
  }
  for (const y of rings) {
    for (const dy of [-8, 8]) add('astrel', hoop(ring, ring * 0.86, 4).rotateX(Math.PI / 2).translate(0, (y + dy) * MM, 0));
    add('moltren', hoop(ring, ring * 0.86, 4.5).rotateX(Math.PI / 2).translate(0, y * MM, 0));
  }
}
