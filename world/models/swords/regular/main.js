// Scene and buttons. Open the page with ?export to write each sword as a .glb file.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SWORDS } from './swords.js';

const $ = (s) => document.querySelector(s);
const renderer = new T.WebGLRenderer({ canvas: $('#view'), antialias: true });
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;
const scene = new T.Scene();
scene.background = new T.Color(0x14171b);
const camera = new T.PerspectiveCamera(26, 1, 0.01, 60);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.minDistance = 0.15;
orbit.maxDistance = 9;

// Steel needs dark and bright things around it: a dark room with soft lamps (as for the great swords).
{
  const room = new T.Scene();
  room.background = new T.Color(0x4a525e);
  const lamp = (color, power, x, y, z, w, h) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  lamp(0xfff1dc, 2.4, -3, 2.5, 3, 3.5, 1.2);
  lamp(0xcfe0ff, 1.8, 4, 0.5, 2, 0.8, 5);
  lamp(0xffffff, 2.2, 0, 5, 0, 5, 5);
  lamp(0x8fa4c4, 1.4, -4, -0.5, -2, 1.5, 4);
  lamp(0x6b5a46, 0.8, 0, -4, 1, 8, 8);
  lamp(0xffffff, 1.1, 1, 1.2, 5, 5, 0.35);
  lamp(0xe8e2d6, 0.75, -1.5, 0.3, 5, 3, 3);
  scene.environment = new T.PMREMGenerator(renderer).fromScene(room, 0.02).texture;
}
const sun = new T.DirectionalLight(0xfff4e4, 0.8);
sun.position.set(-2, 3, 4);
scene.add(sun);

// a person for scale, 1.7 m
const person = new T.Group();
{
  const mat = new T.MeshBasicMaterial({ color: 0x333a44 });
  const limb = (a, b, r) => {
    const A = new T.Vector3(...a, 0), B = new T.Vector3(...b, 0);
    const m = new T.Mesh(new T.CapsuleGeometry(r, A.distanceTo(B), 6, 14), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize());
    m.scale.z = 0.4; person.add(m);
  };
  const head = new T.Mesh(new T.SphereGeometry(0.105, 24, 16), mat); head.position.y = 1.595; person.add(head);
  limb([0, 0.96], [0, 1.31], 0.15);
  for (const s of [-1, 1]) { limb([s * 0.09, 0.9], [s * 0.13, 0.06], 0.065); limb([s * 0.2, 1.35], [s * 0.27, 0.8], 0.045); }
}

const NAMES = Object.keys(SWORDS);
const made = Object.fromEntries(NAMES.map((n) => [n, SWORDS[n].make()]));
const holder = new T.Group();
scene.add(holder, person);
// the address holds the choice: #all, #long, #long-hilt and so on
function fromHash() {
  const [name, close] = location.hash.slice(1).split('-');
  return { name: NAMES.includes(name) ? name : 'all', close: close === 'hilt' };
}
let state = fromHash();

function show() {
  holder.clear();
  holder.rotation.z = 0;
  holder.position.set(0, 0, 0);
  const { name, close } = state, all = name === 'all';
  person.visible = all;
  $('#close-group').hidden = all;
  let look, width, height;
  NAMES.forEach((n, i) => {
    const sword = made[n];
    sword.position.set(0, 0, 0);
    if (!all && n !== name) return;
    if (all) {
      const low = new T.Box3().setFromObject(sword).min.y;
      sword.position.set(0.15 + i * 0.36, -low, 0);
    }
    holder.add(sword);
  });
  if (all) {
    person.position.set(-0.35, 0, 0);
    look = new T.Vector3(0.35, 0.86, 0); width = 1.9; height = 1.85;
  } else {
    const box = new T.Box3().setFromObject(holder);
    look = box.getCenter(new T.Vector3()); width = box.max.x - box.min.x + 0.1; height = box.max.y - box.min.y + 0.1;
    if (close) { look.set(0, -0.07, 0); width = 0.34; height = 0.5; }
    else if (camera.aspect > 1) { // a wide screen shows a sword lying down
      holder.rotation.z = -Math.PI / 2;
      holder.position.set(-look.y, 0, 0);
      look.set(0, 0, 0); [width, height] = [height, width];
    }
  }
  const k = Math.tan((camera.fov * Math.PI) / 360);
  const dist = Math.max(height / (2 * k * 0.72), width / (2 * k * camera.aspect)) * 1.08;
  orbit.target.copy(look);
  camera.position.set(look.x + dist * 0.12, look.y + dist * 0.06, look.z + dist);
  orbit.update();
  $('#name').textContent = all ? 'Regular swords' : SWORDS[name].title;
  $('#text').textContent = all ? 'From left: long sword, court sword, school sword, child sword, next to a person of 1.7 m.'
    : `${(new T.Box3().setFromObject(made[name]).getSize(new T.Vector3()).y).toFixed(2)} m long.`;
  for (const b of document.querySelectorAll('button[data-name]')) b.setAttribute('aria-pressed', b.dataset.name === name);
  $('#close').setAttribute('aria-pressed', close);
}

function choose(name, close) {
  state = { name, close };
  history.replaceState(null, '', `#${name}${close ? '-hilt' : ''}`);
  show();
}
for (const b of document.querySelectorAll('button[data-name]')) b.onclick = () => choose(b.dataset.name, false);
$('#close').onclick = () => choose(state.name, !state.close);
addEventListener('hashchange', () => { state = fromHash(); show(); });

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  show();
}
addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(() => { orbit.update(); renderer.render(scene, camera); });

if (location.search === '?export') {
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  for (const n of NAMES) {
    const sword = SWORDS[n].make();
    const data = await new GLTFExporter().parseAsync(sword, { binary: true });
    Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([data])), download: `${sword.name}.glb` }).click();
  }
}
