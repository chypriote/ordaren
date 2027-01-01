// The two figures of the test: the painted knight (../knights/picture/knight.glb) and the Ondavan of dry Tranelle.
// The knight file has no sword, so the sword is the one of knight 2 of ../knights-picture.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { second } from '../knights-picture/knights.js';
import { rig } from './skeleton.js';
const clamp = (x) => Math.max(0, Math.min(1, x));
const side = (p, names) => names.map((n) => n + (p.x < 0 ? 'R' : 'L'));

// the sword of knight 2, in metres
function blade() {
  const DX = -527, UNIT = 1.8 / 1000;
  const Bb = (X, Y, z) => { const s = (4000 - z) / 4000; return new T.Vector3((1100 + X / 2 + DX - 960) * s, 480 - (560 + Y / 2 - 640) * s + 8, z).multiplyScalar(UNIT); };
  const group = new T.Group(); group.add(...second(false).children.filter((m) => m.name == 'Sword'));
  for (const m of group.children) m.geometry.scale(UNIT, UNIT, UNIT).translate(0, 8 * UNIT, 0);
  const grip = Bb(228, 368, 92).lerp(Bb(268, 262, 76), .5), d = Bb(24, 1096, 100).sub(grip).normalize(), flat = new T.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize();
  return { group, grip, q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(flat, d, new T.Vector3().crossVectors(flat, d))) };
}

// cloth that hangs from a height: firm there and above, free well below it
const hang = (top, long) => (y) => clamp(1 - (top - y) / long);

// a .glb figure: its meshes in world space, each with the bones that it follows
async function load(url, WIDE, choose, holds = () => null) {
  const { scene } = await new GLTFLoader().loadAsync(url);
  const meshes = []; scene.traverse((o) => { if (o.isMesh) meshes.push(o); }); scene.updateMatrixWorld(true);
  const J = { pelvis: [-.01, .93, 0], belly: [-.01, 1.04, 0], chest: [-.01, 1.18, 0], neck: [-.01, 1.43, 0], head: [-.02, 1.52, .03], top: [-.02, 1.7, .04] };
  for (const [s, x] of [['R', -1], ['L', 1]]) for (const [n, [w, y, z]] of Object.entries({ sho: [.2, 1.36, -.01], elb: [.25, 1.11, -.02], wri: [.287, .83, .045], knu: [.285, .715, .085], mid: [.28, .655, .085], tip: [.275, .6, .085], hip: [.09, .9, 0], knee: [.12, .5, 0], ank: [.14, .11, -.02], toe: [.15, .03, .13] })) J[n + s] = [x * w - .01, y, z];
  for (const p of Object.values(J)) { p[0] *= WIDE; if (p !== J.wriR && p !== J.wriL) p[2] *= WIDE; } // a knight is a little wider than a person
  const group = new T.Group();
  const parts = meshes.map((mesh) => {
    mesh.geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld); mesh.position.set(0, 0, 0); mesh.quaternion.identity(); mesh.scale.set(1, 1, 1); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
    const name = (mesh.userData.name || mesh.name).replace(/_\d+$/, '').replace(/_/g, ' ') /* one part can be many meshes, as Fold_1 */;
    return { mesh, weights: choose(name, mesh), hands: /^(Body|Sleeve)/.test(name), body: /^Body/.test(name), hold: holds(name) };
  });
  return { group, parts, J };
}

// the body under the clothes
const body = (p, near) => near(p, ['pelvis', 'belly', 'chest', 'neck', 'head', ...side(p, ['uarm', 'farm', 'hand', 'thigh', 'shin', 'foot'])]);

export async function knight() {
  const { group, parts, J } = await load('../knights/picture/knight.glb', 1.08, (name, mesh) => {
    mesh.geometry.computeBoundingBox(); const c = mesh.geometry.boundingBox.getCenter(new T.Vector3()), s = c.x < 0 ? 'R' : 'L', one = (n) => n + s;
    if (/^(Helmet|Fin|Visor)/.test(name)) return 'head';
    if (/Gorget|Shoulder rush/.test(name) || (/Shoulder edge/.test(name) && Math.abs(c.x) < .2)) return 'chest';
    if (/^Shoulder/.test(name)) return one('shoulder'); // stiff plates turn half as far as the arm
    if (/Forearm|Elbow/.test(name)) return one('farm');
    if (/Under sleeve/.test(name)) return one('uarm');
    if (/Boot cuff|^Shin|Leg wrap|Knee/.test(name)) return one('shin');
    if (/^Boot/.test(name)) return one('foot');
    if (/^Thigh/.test(name)) return one('thigh');
    if (/Robe skirt|Overlap|Front cloth/.test(name)) return 'pelvis';
    if (/Vest|Metal band|Stud|Belt|Sash/.test(name)) return (p, near) => near(p, ['pelvis', 'belly', 'chest']);
    if (/Robe top|Fold|Collar/.test(name)) return (p, near) => p.y < 1.02 ? [['pelvis', 1]] : near(p, ['pelvis', 'belly', 'chest']);
    if (name == 'Sleeve') return (p, near) => near(p, ['chest', ...side(p, ['uarm'])]);
    return body;
  }, (name) => name == 'Front cloth' ? hang(.99, .25) : /^(Robe skirt|Overlap|Robe top|Fold)$/.test(name) ? hang(.98, .2) : null);
  thin(parts, J, .66);
  const sword = blade(), whole = new T.Group(); whole.add(group, sword.group);
  return { group: whole, pose: rig(J, parts, sword, .11) };
}

export async function ondavan() {
  const head = /^(Hat|Straw|Mane|Face|Brow|Ear|Eye|Iris|Lid|Lip|Nostril)/, legs = ['Ankle wrap', 'Cord', 'Sole'];
  const { group, parts, J } = await load('../peoples-picture/ondavan.glb', 1, (name) => {
    let weights;
    if (head.test(name)) weights = 'head';
    else if (legs.includes(name)) weights = (p, near) => near(p, side(p, ['shin', 'foot']));
    else if (/Arm fur/.test(name)) weights = (p) => [[side(p, ['farm'])[0], 1]];
    else if (/Night wrap|Back fur|Collar/.test(name)) weights = 'chest';
    else if (/Robe skirt|Overlap/.test(name)) weights = 'pelvis';
    else if (/Sash|Knot/.test(name)) weights = (p, near) => p.y > .9 ? near(p, ['pelvis', 'belly']) : [['pelvis', 1]];
    else if (name == 'Robe top' || name == 'Fold') weights = (p, near) => p.y < 1.02 ? [['pelvis', 1]] : near(p, ['pelvis', 'belly', 'chest']);
    else if (name == 'Sleeve') weights = (p, near) => near(p, ['chest', ...side(p, ['uarm'])]);
    else if (name == 'Fur') weights = (p, near) => p.y > 1.4 ? [['head', 1]] : near(p, ['chest', ...side(p, ['farm', 'hand'])]);
    else weights = body;
    return weights;
  }, (name) => /^(Robe skirt|Overlap|Fold|Robe top)$/.test(name) ? hang(1, .3) : name == 'Sash end' ? hang(.96, .1) : null);
  thin(parts, J, .36);
  return { group, pose: rig(J, parts, null, .085) };
}

// the legs under a skirt are thinner than in the file, so that they do not come through the cloth
function thin(parts, J, low) {
  for (const { mesh } of parts.filter((p) => p.hands && p.body)) {
    const a = mesh.geometry.attributes.position, p = new T.Vector3();
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i); if (p.y < low || p.y > .98 || Math.abs(p.x) > .22) continue;
      const s = p.x < -.01 ? 'R' : 'L', [top, end] = p.y > J['knee' + s][1] ? ['hip', 'knee'] : ['knee', 'ank'], u = (J[top + s][1] - p.y) / (J[top + s][1] - J[end + s][1]);
      const x = J[top + s][0] + (J[end + s][0] - J[top + s][0]) * u, z = J[top + s][2] + (J[end + s][2] - J[top + s][2]) * u, k = .3 + .7 * Math.max(0, (low + .1 - p.y) / .1, (p.y - .9) / .08);
      a.setXYZ(i, x + (p.x - x) * k, p.y, z + (p.z - z) * k);
    }
  }
}
