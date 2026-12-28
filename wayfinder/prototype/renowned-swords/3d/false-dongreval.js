// PROTOTYPE, throwaway. The false Dongreval: a living water sword on the hilt of the real one, with all the work of the years since.
// Numbers are millimeters; meshes are in meters. The stone is at 0 and the blade goes up.
import * as T from 'three';
import { SCHOOLS, blade, engraving, tube, hoop } from '../../../../world/models/swords/sword.js';
import { hilt as realHilt } from './dongreval.js';
import { living, adder, richGrip } from './living.js';

const MM = 0.001;
const V = (x, y, z = 0) => new T.Vector3(x * MM, y * MM, z * MM);

export const INFO = { name: 'Dongreval', core: 0x2f93ff, light: 0.02, tip: 1.37 };

const SPEC = SCHOOLS.water.blades.find((b) => b.name === 'Crest');

export function bladeMesh() {
  const material = new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.28, side: T.DoubleSide });
  material.map = engraving(SPEC, '#777');
  material.bumpMap = engraving(SPEC, '#000'); material.bumpScale = 2.2;
  return Object.assign(new T.Mesh(blade(SPEC), material), { name: 'blade' });
}

export function hilt() {
  const group = realHilt(); // the Fountain with its small stones and red Venross
  living(group, { core: 0x2f93ff, gem: 0x123c72 });
  const add = adder(group);

  // the jets of the Fountain hilt, from sword.js: [distance from the grip line, height] points, turned around it
  const JETS = [
    { width: 17, turns: [0, 180], points: [[12, -2], [92, 6], [162, -10], [196, -60], [194, -110]] },
    { width: 17, turns: [40, 140, 220, 320], points: [[10, 4], [58, 64], [112, 74], [152, 36], [158, -20]] },
    { width: 14, turns: [72, 108, 252, 288], points: [[8, 8], [30, 112], [66, 152], [104, 134], [116, 88]] },
  ];
  for (const jet of JETS) for (const turn of jet.turns) {
    const a = (turn * Math.PI) / 180;
    const curve = new T.CatmullRomCurve3(jet.points.map(([d, h]) => V(d * Math.cos(a), h, d * Math.sin(a))));
    const radius = (t) => jet.width * 0.82 * (1 - 0.45 * t) * MM;
    const frames = curve.computeFrenetFrames(300, false);
    // a wire of Astrel that winds around the jet
    add('astrel', tube(Array.from({ length: 301 }, (_, i) => {
      const t = 0.08 + (0.84 * i) / 300, j = Math.round(t * 300), w = t * 11 * Math.PI * 2;
      return curve.getPointAt(t).addScaledVector(frames.normals[j], Math.cos(w) * (radius(t) + 1.4 * MM)).addScaledVector(frames.binormals[j], Math.sin(w) * (radius(t) + 1.4 * MM));
    }), 0.0012, { seg: 600, round: 8 }));
    add('moltren', tube(Array.from({ length: 5 }, (_, i) => curve.getPointAt(0.8 + i * 0.025)), () => radius(0.84) + 2.2 * MM, { seg: 16, round: 20 }));
    // a pearl on the highest point of the jet
    let top = 0;
    for (let i = 1; i <= 100; i++) if (curve.getPointAt(i / 100).y > curve.getPointAt(top).y) top = i / 100;
    const at = curve.getPointAt(top), y = at.y + radius(top) + 6 * MM;
    add('pearls', new T.SphereGeometry(8.5 * MM, 24, 16).translate(at.x, y, at.z));
    add('astrel', hoop(7, 7, 2.5).rotateX(Math.PI / 2).translate(at.x, y - 6 * MM, at.z));
  }

  // pearls in a ring around the stone
  for (const z of [-1, 1]) {
    add('astrel', hoop(34, 38, 4).translate(0, 0, z * 34 * MM));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      add('pearls', new T.SphereGeometry(6.5 * MM, 20, 14).translate(Math.cos(a) * 36 * MM, Math.sin(a) * 40 * MM, z * 36 * MM));
    }
  }

  richGrip(add, -40, 268, 19.5, 21, [-70, -168, -266]);
  return group;
}
