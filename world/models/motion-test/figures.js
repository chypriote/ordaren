// The two figures of the test: the regular knight (knight 2) and the Ondavan of dry Tranelle.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { second } from '../knights-picture/knights.js';
import { rig } from './rig.js';
const clamp = (x) => Math.max(0, Math.min(1, x));
// a skirt goes with the hips at the top and with the legs lower down
const skirt = (top, bottom, most = .75) => (p) => { const k = clamp((top - p.y) / (top - bottom)) * most, l = clamp(p.x / .2 + .5); return [['pelvis', 1 - k], ['thighL', k * l], ['thighR', k * (1 - l)]]; };
const LIMBS = ['uarm', 'farm', 'hand', 'thigh', 'shin', 'foot'], both = (names) => names.flatMap((n) => [n + 'R', n + 'L']);
const side = (p, names) => names.map((n) => n + (p.x < 0 ? 'R' : 'L'));

export function knight() {
  const g = second(false), DX = -527, UNIT = 1.8 / 1000, MID = (385 + 760) / 4 + 1100 + DX - 960, FLOOR = -8;
  // a point of the drawing (knights.js) in metres
  const P = (px, py, z = 0) => { const s = (4000 - z) / 4000; return [((px + DX - 960) * s - MID) * UNIT, (480 - (py - 640) * s - FLOOR) * UNIT, z * UNIT]; };
  const A = (X, Y, z) => P(1100 + X / 2, 60 + Y / 2, z), Bb = (X, Y, z) => P(1100 + X / 2, 560 + Y / 2, z);
  const joints = { pelvis: A(560, 1120, -4), belly: A(560, 960, -8), chest: A(560, 780, -10), neck: A(560, 540, -6), head: A(565, 470, -6), top: A(550, 300, -8),
    shoR: A(395, 700, 10), elbR: A(320, 920, 5), wriR: A(300, 1065, 25), tipR: Bb(250, 340, 70), shoL: A(750, 700, -10), elbL: A(850, 900, -10), wriL: A(885, 1030, 0), tipL: Bb(840, 330, 55),
    hipR: Bb(400, 100, -14), kneeR: Bb(370, 620, -6), ankR: Bb(385, 990, 4), toeR: Bb(260, 1090, 70), hipL: Bb(715, 100, -24), kneeL: Bb(745, 620, -16), ankL: Bb(760, 1000, -6), toeL: Bb(745, 1100, 70) };
  g.updateMatrixWorld();
  for (const m of g.children) { // drawing units to metres
    m.geometry.translate(-MID, -FLOOR, 0); m.geometry.scale(UNIT, UNIT, UNIT);
  }
  const hipY = joints.pelvis[1], cape = [], parts = [], swordParts = [];
  for (const mesh of [...g.children]) {
    mesh.geometry.computeBoundingBox(); const c = mesh.geometry.boundingBox.getCenter(new T.Vector3()), name = mesh.name;
    let weights;
    if (name == 'Sword') { swordParts.push(mesh); continue; }
    if (name == 'Cape') { weights = (p) => { const k = clamp((joints.neck[1] - p.y) / 1.1); return [['chest', 1 - k], ['pelvis', k]]; }; cape.push(mesh); }
    else if (name == 'Helmet' || name == 'Fin') weights = c.y > joints.neck[1] ? 'head' : 'neck';
    else if (name == 'Torso') weights = (p, near) => near(p, ['pelvis', 'belly', 'chest']);
    else if (name == 'Front cloth') weights = (p, near) => p.y > hipY ? near(p, ['belly', 'chest']) : skirt(hipY, hipY - .35, .6)(p);
    else if (name == 'Bands') weights = (p, near) => near(p, ['pelvis', 'belly', 'chest']);
    else if (name == 'Shoulders') weights = side(c, ['uarm'])[0]; // stiff plates turn with the upper arm
    else if (name == 'Hands') weights = side(c, ['hand'])[0];
    else if (name == 'Boots') weights = side(c, ['foot'])[0];
    else if (name == 'Hips') weights = c.y > hipY - .05 ? 'pelvis' : side(c, ['thigh'])[0];
    else if (name == 'Legs') weights = (p, near) => near(p, side(c, ['thigh', 'shin', 'foot']));
    else if (name == 'Arms') { const size = mesh.geometry.boundingBox.getSize(new T.Vector3()); weights = size.y > .3 ? (p, near) => near(p, side(c, ['uarm', 'farm'])) : near1(c, side(c, ['uarm', 'farm', 'hand']), joints); }
    parts.push({ mesh, weights });
  }
  for (const m of cape) m.userData.cloth = (pos, still, t) => { for (let i = 0; i < pos.count; i++) { const k = clamp((joints.neck[1] - still[i * 3 + 1]) / 1.1); pos.setZ(i, pos.getZ(i) - k * k * (.08 + .06 * Math.sin(t * 5 + still[i * 3] * 7 + k * 3))); } };
  const group = new T.Group(), blade = new T.Group(); blade.add(...swordParts); group.add(...parts.map((p) => p.mesh), blade);
  const grip = new T.Vector3(...Bb(228, 368, 92)).lerp(new T.Vector3(...Bb(268, 262, 76)), .5), d = new T.Vector3(...Bb(24, 1096, 100)).sub(grip).normalize(), flat = new T.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize();
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(flat, d, new T.Vector3().crossVectors(flat, d)));
  return { group, pose: rig(joints, parts, { group: blade, grip, q }), joints };
}
// a small plate goes with the nearest bone
function near1(c, names, joints) { const ends = { uarm: ['sho', 'elb'], farm: ['elb', 'wri'], hand: ['wri', 'tip'] }; let best, d = 9; for (const n of names) { const [a, b] = ends[n.slice(0, -1)].map((k) => new T.Vector3(...joints[k + n.slice(-1)])); const e = new T.Line3(a, b).closestPointToPoint(c, true, new T.Vector3()).distanceTo(c); if (e < d) { d = e; best = n; } } return best; }

export async function ondavan() {
  const { scene } = await new GLTFLoader().loadAsync('../peoples-picture/ondavan.glb');
  const J = { pelvis: [-.01, .93, 0], belly: [-.01, 1.04, 0], chest: [-.01, 1.18, 0], neck: [-.01, 1.43, 0], head: [-.02, 1.52, .03], top: [-.02, 1.7, .04] };
  for (const [s, x] of [['R', -1], ['L', 1]]) Object.assign(J, { ['sho' + s]: [x * .17 - .01, 1.35, -.01], ['elb' + s]: [x * .23 - .01, 1.09, -.01], ['wri' + s]: [x * .27 - .01, .84, .01], ['tip' + s]: [x * .28 - .01, .68, .02], ['hip' + s]: [x * .09 - .02, .9, 0], ['knee' + s]: [x * .12 - .02, .5, 0], ['ank' + s]: [x * .14 - .02, .11, -.02], ['toe' + s]: [x * .15 - .02, .03, .13] });
  const meshes = []; scene.traverse((o) => { if (o.isMesh) meshes.push(o); }); scene.updateMatrixWorld(true);
  const group = new T.Group(), head = /^(Hat|Straw|Mane|Face|Brow|Ear|Eye|Iris|Lid|Lip|Nostril)/, legs = ['Ankle wrap', 'Cord', 'Sole'];
  const parts = meshes.map((mesh) => {
    mesh.geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld); mesh.position.set(0, 0, 0); mesh.quaternion.identity(); mesh.scale.set(1, 1, 1); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
    const name = (mesh.userData.name || mesh.name).replace(/_/g, ' ');
    let weights;
    if (head.test(name)) weights = 'head';
    else if (legs.includes(name)) weights = (p, near) => near(p, side(p, ['shin', 'foot']));
    else if (/Arm fur/.test(name)) weights = (p) => [[side(p, ['farm'])[0], 1]];
    else if (/Night wrap|Back fur|Collar/.test(name)) weights = 'chest';
    else if (/Robe skirt|Overlap/.test(name)) weights = skirt(.95, .35);
    else if (/Sash|Knot/.test(name)) weights = (p, near) => p.y > .9 ? near(p, ['pelvis', 'belly']) : [['pelvis', 1]];
    else if (name == 'Robe top' || name == 'Fold') weights = (p, near) => p.y < .95 ? skirt(.95, .35)(p) : near(p, ['pelvis', 'belly', 'chest']);
    else if (name == 'Sleeve') weights = (p, near) => near(p, ['chest', ...side(p, ['uarm'])]);
    else if (name == 'Fur') weights = (p, near) => p.y > 1.4 ? [['head', 1]] : near(p, ['chest', ...side(p, ['farm', 'hand'])]);
    else weights = (p, near) => Math.abs(p.x + .01) > .17 && p.y > .6 ? near(p, ['chest', ...side(p, ['uarm', 'farm', 'hand'])]) : p.y < .9 ? near(p, side(p, ['thigh', 'shin', 'foot'])) : near(p, ['pelvis', 'belly', 'chest', 'neck', 'head']);
    return { mesh, weights };
  });
  return { group, pose: rig(J, parts), joints: J };
}
