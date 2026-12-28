// PROTOTYPE, throwaway. The false Argorsev: a living wood sword on the hilt of the real one, with all the work of the years since.
// Numbers are millimeters; meshes are in meters. The stone is at 0 and the blade goes up.
import * as T from 'three';
import { SCHOOLS, blade, engraving, tube, hoop, leaf } from '../../../../world/models/swords/sword.js';
import { hilt as realHilt } from './argorsev.js';
import { MAT, living, adder, richGrip } from './living.js';

const MM = 0.001;
const V = (x, y, z = 0) => new T.Vector3(x * MM, y * MM, z * MM);

export const INFO = { name: 'Argorsev', core: 0x46d46a, light: 0.02, tip: 1.15 };

const SPEC = SCHOOLS.wood.blades.find((b) => b.name === 'Waisted leaf');

export function bladeMesh() {
  const material = new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.28, side: T.DoubleSide });
  material.map = engraving(SPEC, '#777');
  material.bumpMap = engraving(SPEC, '#000'); material.bumpScale = 2.2;
  return Object.assign(new T.Mesh(blade(SPEC), material), { name: 'blade' });
}

MAT['venross-red'] = new T.MeshStandardMaterial({ color: 0xa8432f, metalness: 0.85, roughness: 0.2 });
MAT['leaves-green'] = new T.MeshStandardMaterial({ color: 0x5f7f4e, metalness: 0.8, roughness: 0.35, side: T.DoubleSide });
MAT['leaves-astrel'] = MAT.astrel.clone();

export function hilt() {
  const group = realHilt(); // the Roots with its caps, ties and red Venross
  const set = living(group, { core: 0x46d46a, gem: 0x1d5a34 });
  const add = adder(group);

  // the roots of the Spread roots hilt, from sword.js: the outward layer z is 1 or -1, s is left or right
  const ROOTS = [
    { width: 38, sweepBy: 0.42, wire: 'astrel', to: 0.84, points: (s, z) => [[s * 8, -62, z * 14], [s * 40, -28, z * 24], [s * 44, 10, z * 26], [s * 90, 30, z * 12], [s * 140, 14, z * 4], [s * 196, 58, 0]] },
    { width: 31, sweepBy: -0.42 * 0.35, wire: 'venross-yellow', to: 0.84, points: (s, z) => [[-s * 10, -52, z * 20], [s * 20, -34, z * 30], [s * 62, -22, z * 22], [s * 112, -6, z * 6], [s * 160, -26, z * 14], [s * 176, -70, 0]] },
    { width: 16, sweepBy: 0.42, points: (s, z) => [[s * 90, 30, z * 12], [s * 108, 68, z * 20], [s * 138, 76, z * 8], [s * 148, 108, z * 2]] },
    { width: 22, sweepBy: 0, points: (s, z) => [[s * 36, -10, z * 32], [s * 44, 50, z * 24], [s * 20, 92, z * 20], [s * 8, 150, z * 16], [s * 20, 215, z * 13], [s * 4, 280, z * 9]] },
  ];
  const swept = (p, k) => p.setZ(p.z + k * Math.max(0, Math.abs(p.x) - 30 * MM));
  for (const s of [-1, 1]) for (const z of [-1, 1]) for (const root of ROOTS) {
    const curve = new T.CatmullRomCurve3(root.points(s, z).map((p) => V(...p))), k = z * root.sweepBy;
    // a thin wire along the outer side of the long roots
    if (root.wire) add(root.wire, tube(Array.from({ length: 40 }, (_, i) => {
      const t = (root.to * i) / 39;
      return swept(curve.getPointAt(t).add(V(0, 0, z * ((root.width / 2) * (1 - 0.85 * t) * 1.12 + 1.5))), k);
    }), 0.0018, { seg: 80, round: 8 }));
    // a green stone at the end of each root
    const end = swept(curve.getPointAt(1).addScaledVector(curve.getTangentAt(1), (root.wire ? 10 : 6) * MM), k);
    set(end.x, end.y, end.z, 0.42);
  }

  for (const s of [-1, 1]) for (const z of [-1, 1]) {
    for (const [name, x, y, angle, length, depth] of [['leaves-green', 130, 20, 90 - s * 60, 62, 48], ['leaves-astrel', 98, -12, 90 - s * 120, 56, 18], ['leaves-green', 26, 120, 90 + s * 30, 54, 30]]) {
      add(name, ...leaf(s * x, y, angle, length, length * 0.29, z * depth));
    }
    add('pearls', new T.SphereGeometry(9 * MM, 24, 16).translate(s * 46 * MM, -26 * MM, z * 45 * MM));
    add('astrel', hoop(10, 10, 2.5).translate(s * 46 * MM, -26 * MM, z * 44 * MM));
    add('venross-green', new T.SphereGeometry(8 * MM, 24, 16).scale(1, 1, 0.65).translate(s * 112 * MM, -6 * MM, z * 18 * MM));
    add('astrel', hoop(10, 10, 2.5).translate(s * 112 * MM, -6 * MM, z * 18 * MM));
  }
  // a ring around the stone and a stone under the pommel
  for (const z of [-1, 1]) add('astrel', hoop(34, 38, 4).translate(0, 0, z * 36 * MM));
  set(0, -399 * MM, 0, 0.6);

  richGrip(add, -44, 250, 21, 31, [-56, -176, -296]);
  return group;
}
