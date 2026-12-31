// Shows one of the seven renowned swords: ?sword= names it. ?export writes the .glb files of all seven with the code of the school swords.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const SWORDS = {
  brangelnar: ['Brangelnar', 'The fire sword of the Cindeval, lost in the Mirage, with the Twist hilt.'],
  dardembra: ['Dardembra', 'The metal sword of the Cindeval, alive, which a knight carries and does not know. The Storm star hilt.'],
  maforlis: ['Maforlis', 'The earth sword of the Cindeval, dead, at Belisond, with the Vines on the One rock hilt.'],
  argorsev: ['Argorsev', 'The wood sword of the Cindeval, dead, hidden by Severast, with the Roots hilt.'],
  dongreval: ['Dongreval', 'The water sword of the Cindeval, dead, hidden by Luctarond, with the Fountain hilt.'],
  'false-argorsev': ['False Argorsev', 'The living wood sword that Severast shows as Argorsev.'],
  'false-dongreval': ['False Dongreval', 'The living water sword that Luctarond shows as Dongreval.'],
};
const query = new URLSearchParams(location.search);
const name = query.get('sword') in SWORDS ? query.get('sword') : 'brangelnar';
const { INFO, bladeMesh, hilt } = await import(`./${name}.js`);
const $ = (s) => document.querySelector(s);
document.title = `${SWORDS[name][0]} in 3D`;
[$('h1').textContent, $('header p').textContent] = [SWORDS[name][0], `${SWORDS[name][1]} Drag to turn it.`];
for (const [key, [label]] of Object.entries(SWORDS)) {
  const link = Object.assign(document.createElement('a'), { href: `?sword=${key}`, textContent: label });
  if (key === name) link.setAttribute('aria-current', 'page');
  $('#swords').append(link);
}
const renderer = new T.WebGLRenderer({ canvas: $('#view'), antialias: true });
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
const scene = new T.Scene();
scene.background = new T.Color(0x0e1013);
const camera = new T.PerspectiveCamera(26, 1, 0.01, 60);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.minDistance = 0.15;
orbit.maxDistance = 9;

// the dark room with soft lamps of the school swords
{
  const room = new T.Scene();
  room.background = new T.Color(0x3b424d);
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
  lamp(0xffe2bc, 1.8, -5, 0, 1.5, 1, 4);
  scene.environment = new T.PMREMGenerator(renderer).fromScene(room, 0.02).texture;
}
const coreLight = new T.PointLight(INFO.core, INFO.light, 0.5, 2);
coreLight.position.set(0, 0, 0.09);

const composer = new EffectComposer(renderer, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new T.Vector2(256, 256), 0.42, 0.35, 2.3));
composer.addPass(new OutputPass());

// a person for scale, 1.75 m
const person = new T.Group();
{
  const mat = new T.MeshBasicMaterial({ color: 0x2b3038 });
  const limb = (a, b, r) => {
    const A = new T.Vector3(...a, 0), B = new T.Vector3(...b, 0);
    const m = new T.Mesh(new T.CapsuleGeometry(r, A.distanceTo(B), 6, 14), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize());
    m.scale.z = 0.4; person.add(m);
  };
  const head = new T.Mesh(new T.SphereGeometry(0.105, 24, 16), mat); head.position.y = 1.645; person.add(head);
  limb([0, 1.0], [0, 1.36], 0.15);
  for (const s of [-1, 1]) { limb([s * 0.09, 0.93], [s * 0.13, 0.06], 0.065); limb([s * 0.2, 1.4], [s * 0.27, 0.82], 0.045); }
}

const made = [bladeMesh(), hilt()];
const holder = new T.Group();
holder.add(...made, coreLight);
scene.add(holder, person);

const BOTTOM = -0.47, TIP = INFO.tip;
let view = location.hash === '#close' ? 'hilt' : location.hash === '#size' ? 'size' : 'sword';
function frame() {
  const LENGTH = TIP - BOTTOM, MID = (TIP + BOTTOM) / 2;
  const a = camera.aspect, k = Math.tan((camera.fov * Math.PI) / 360);
  const top = $('header').getBoundingClientRect().bottom, bottom = innerHeight - $('#panel').getBoundingClientRect().top;
  const free = Math.max(0.5, (innerHeight - bottom - (a < 1 ? top : 0)) / innerHeight);
  camera.setViewOffset(innerWidth, innerHeight, 0, (bottom - (a < 1 ? top : 0)) / 2, innerWidth, innerHeight);
  const fit = (w, h) => Math.max(h / (2 * k * free), w / (2 * k * a)) * 1.1;
  const tilt = view === 'sword' ? Math.atan(Math.min(2.2, Math.max(0.42, 1 / a))) - Math.PI / 2 : 0;
  holder.rotation.z = tilt;
  person.visible = view === 'size';
  let look, dist;
  if (view === 'hilt') {
    holder.position.set(0, 0, 0);
    look = new T.Vector3(0, -0.12, 0); dist = fit(0.42, 0.72);
  } else if (view === 'size') {
    holder.position.set(0.55, -BOTTOM, 0);
    person.position.set(-0.05, 0, 0);
    look = new T.Vector3(0.25, 0.9, 0); dist = fit(1.25, 1.95);
  } else {
    const dir = new T.Vector3(-Math.sin(tilt), Math.cos(tilt), 0);
    holder.position.copy(dir).multiplyScalar(-MID);
    look = new T.Vector3(); dist = fit(Math.abs(dir.x) * LENGTH + 0.25, Math.abs(dir.y) * LENGTH + 0.2);
  }
  orbit.target.copy(look);
  camera.position.set(look.x + dist * 0.12, look.y + dist * 0.06, look.z + dist);
  orbit.update();
  for (const b of document.querySelectorAll('button[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === view);
}
for (const b of document.querySelectorAll('button[data-view]')) b.onclick = () => { view = b.dataset.view; frame(); };

function resize() {
  const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  composer.setPixelRatio(ratio); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  frame();
}
addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(() => { orbit.update(); composer.render(); });
if (query.has('export')) {
  const { save } = await import('../export.js');
  const all = {};
  for (const key of Object.keys(SWORDS)) all[key] = await import(`./${key}.js`);
  await save((key) => [all[key].bladeMesh(), all[key].hilt()], Object.fromEntries(Object.keys(SWORDS).map((key) => [key, { blades: [1] }])));
}
