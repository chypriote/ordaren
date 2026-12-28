// PROTOTYPE, throwaway. Scene, materials and buttons.
import * as T from 'three';
import { OrbitControls } from './lib/addons/controls/OrbitControls.js';
import { EffectComposer } from './lib/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './lib/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './lib/addons/postprocessing/OutputPass.js';
import { CORE, Y0, TIP, blade, stone, HILTS } from './sword.js';

const DESIGNS = {
  painting: { name: 'A · From your painting', text: 'Branches of metal with leaves, a bud as pommel, a raised rib in the blade.', profile: 'painting',
    metal: [0x9a8a52, 0.36, 0x1f2a16], dark: [0x3a3a2c, 0.55], leather: 0x2b4222, cord: 0x55703f, leaf: 0x7f8f4e },
  plain: { name: 'B · Old and plain', text: 'A straight guard with two leaf ends, a wheel as pommel, one groove in the blade. Age shows on the hilt.', profile: 'plain',
    metal: [0x77726a, 0.42, 0x1d130c], dark: [0x3b332b, 0.6], leather: 0x4a2e19, cord: 0x6d4a2e, leaf: 0x77726a },
  grown: { name: 'C · Grown', text: 'Roots of metal hold the stone, climb the blade and wind down the grip. Veins are cut into the blade.', profile: 'grown',
    metal: [0xaeb4ad, 0.3, 0x262d29], dark: [0x3a3f3c, 0.55], leather: 0x252d2a, cord: 0x46524d, leaf: 0xaeb4ad },
};
const LIGHTS = { fight: null, wood: 0x3dff6a, fire: 0xff5a14 };
const KEYS = Object.keys(DESIGNS);
const $ = (s) => document.querySelector(s);

// ---------- scene ----------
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

// Polished steel needs dark and bright things around it: a dark room with soft lamps.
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
// No direct lamps: their reflection on polished steel is so bright that the blade seems to glow.
const coreLight = new T.PointLight(CORE, 0.035, 0.5, 2);
const bladeLight = new T.PointLight(0xffffff, 0, 2.5, 2);

const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
// only the core and a surge are bright enough to glow, not a reflection on plain steel
composer.addPass(new UnrealBloomPass(new T.Vector2(256, 256), 0.42, 0.35, 2.3));
composer.addPass(new OutputPass());

// ---------- materials ----------
const NOISE = `
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.15+ns(p*8.7)*.08;}`;
function patch(material, name, head, chunks, uniforms = {}, vertex = '') {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = 'varying vec3 vO;\n' + vertex + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;' + (vertex ? 'vE=ed;' : ''));
    s.fragmentShader = 'varying vec3 vO;\n' + head + NOISE + '\n' + s.fragmentShader;
    for (const [chunk, code] of Object.entries(chunks)) s.fragmentShader = s.fragmentShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`);
  };
  material.customProgramCacheKey = () => name;
  return material;
}
// metal with darker hollows and patches
const fitting = (color, rough, patina) => patch(
  new T.MeshStandardMaterial({ color, metalness: 1, roughness: rough, side: T.DoubleSide }), 'fitting', 'uniform vec3 uPatina;',
  { color_fragment: 'float p=smoothstep(.42,.72,fb(vO*75.));diffuseColor.rgb=mix(diffuseColor.rgb,uPatina,p*.7);',
    roughnessmap_fragment: 'roughnessFactor=clamp(roughnessFactor*(.7+.7*fb(vO*130.))+p*.22,.08,1.);' },
  { uPatina: { value: new T.Color(patina) } });
const hide = (color) => patch(new T.MeshStandardMaterial({ color, roughness: 0.68 }), 'hide', '',
  { color_fragment: 'diffuseColor.rgb*=.55+.9*fb(vO*240.);',
    roughnessmap_fragment: 'roughnessFactor*=.75+.5*fb(vO*90.);' });

const surge = { uSurge: { value: 0 }, uColor: { value: new T.Color() }, uTime: { value: 0 } };
const steel = patch(
  new T.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.2, side: T.DoubleSide }), 'steel',
  'varying float vE;uniform float uSurge,uTime;uniform vec3 uColor;',
  { color_fragment: 'diffuseColor.rgb*=.9+.2*fb(vec3(vO.x*90.,vO.y*7.,vO.z*90.));diffuseColor.rgb*=1.+.14*vE;diffuseColor.rgb*=1.-.65*uSurge;',
    roughnessmap_fragment: 'roughnessFactor=clamp(roughnessFactor*(.65+.8*ns(vec3(vO.x*700.,vO.y*14.,vO.z*700.)))-.07*vE,.07,1.);',
    emissivemap_fragment: `float flow=fb(vec3(vO.x*38.,vO.y*11.-uTime*2.4,uTime*.7));
      totalEmissiveRadiance+=uColor*uSurge*(.1+2.1*smoothstep(.46,.78,flow)*.9+2.0*vE*vE);` },
  surge, 'attribute float ed;\nvarying float vE;\n');

// leaf veins, cut into the blade of design C
function veins() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 2048;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = '#000'; x.lineCap = 'round';
  const line = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[2], p[3], p[4], p[5]); x.stroke(); };
  line(5, 128, 2048, 128, 1024, 128, 120);
  for (let i = 0; i < 15; i++) for (const s of [-1, 1]) {
    const y = 1930 - i * 116 - (s > 0 ? 55 : 0);
    line(3, 128, y, 128 + s * 45, y - 30, 128 + s * 92, y - 150);
    line(1.5, 128 + s * 40, y - 42, 128 + s * 52, y - 90, 128 + s * 44, y - 140);
  }
  const map = new T.CanvasTexture(c);
  map.anisotropy = 8;
  return map;
}
const VEINS = veins();

// ---------- the three swords ----------
const gem = stone();
function build(id) {
  const D = DESIGNS[id], sword = new T.Group();
  const bladeMat = steel.clone();
  bladeMat.onBeforeCompile = steel.onBeforeCompile; bladeMat.customProgramCacheKey = () => 'steel' + id;
  if (id === 'grown') { bladeMat.bumpMap = VEINS; bladeMat.bumpScale = 2.2; }
  sword.add(new T.Mesh(blade(D.profile), bladeMat));
  const hilt = HILTS[id](), leafMat = fitting(D.leaf, D.metal[1], D.metal[2]);
  const mats = { metal: fitting(...D.metal), dark: fitting(...D.dark, D.metal[2]), leather: hide(D.leather), cord: hide(D.cord), leaves: leafMat };
  for (const [part, list] of Object.entries(hilt)) for (const g of list) sword.add(new T.Mesh(g, mats[part]));
  for (const z of [-1, 1]) {
    const shell = new T.Mesh(gem.shell, new T.MeshPhysicalMaterial({ color: 0x1d5a34, emissive: 0x07301a, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.5, flatShading: true, depthWrite: false }));
    const core = new T.Mesh(gem.core, new T.MeshBasicMaterial({ color: new T.Color(CORE).multiplyScalar(4.2) }));
    core.position.set(0, 0.12, z * 0.0175);
    shell.position.copy(core.position); shell.scale.z = 0.55; shell.renderOrder = 1; core.scale.z = 0.5;
    sword.add(core, shell);
  }
  return sword;
}

// ---------- a person for scale, 1.75 m ----------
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

const holder = new T.Group();
scene.add(holder, person);
const swords = {};
const state = { design: KEYS.includes(location.hash.slice(1)) ? location.hash.slice(1) : KEYS[0], view: 'sword', light: 'fight' };

// ---------- views ----------
const BOTTOM = -0.34, LENGTH = TIP - BOTTOM, MID = (TIP + BOTTOM) / 2;
function frame() {
  const a = camera.aspect, k = Math.tan((camera.fov * Math.PI) / 360);
  // keep the picture between the title and the buttons
  const top = $('header').getBoundingClientRect().bottom, bottom = innerHeight - $('nav').getBoundingClientRect().top;
  const free = state.view === 'hilt' ? 1 : Math.max(0.5, (innerHeight - bottom - (a < 1 ? top : 0)) / innerHeight);
  camera.setViewOffset(innerWidth, innerHeight, 0, (bottom - (a < 1 ? top : 0)) / 2, innerWidth, innerHeight);
  const fit = (w, h) => Math.max(h / (2 * k * free), w / (2 * k * a)) * 1.1;
  const tilt = state.view === 'sword' ? Math.atan(Math.min(2.2, Math.max(0.42, 1 / a))) - Math.PI / 2 : 0;
  holder.rotation.z = state.view === 'sword' ? tilt : 0;
  person.visible = state.view === 'size';
  let look, dist;
  if (state.view === 'hilt') {
    holder.position.set(0, 0, 0);
    look = new T.Vector3(0, -0.11, 0); dist = fit(0.42, 0.72);
  } else if (state.view === 'size') {
    holder.position.set(0.55, -BOTTOM, 0);
    person.position.set(-0.05, 0, 0);
    look = new T.Vector3(0.25, 0.88, 0); dist = fit(1.25, 1.85);
  } else {
    const dir = new T.Vector3(-Math.sin(tilt), Math.cos(tilt), 0);
    holder.position.copy(dir).multiplyScalar(-MID);
    look = new T.Vector3(); dist = fit(Math.abs(dir.x) * LENGTH + 0.25, Math.abs(dir.y) * LENGTH + 0.2);
  }
  orbit.target.copy(look);
  camera.position.set(look.x + dist * 0.12, look.y + dist * 0.06, look.z + dist);
  orbit.update();
}

function show() {
  swords[state.design] ??= build(state.design);
  holder.clear();
  holder.add(swords[state.design], coreLight, bladeLight);
  coreLight.position.set(0, 0.12, 0.07);
  bladeLight.position.set(0, 0.7, 0.12);
  const color = LIGHTS[state.light];
  surge.uSurge.value = color ? 1 : 0;
  if (color) { surge.uColor.value.set(color); bladeLight.color.set(color); }
  bladeLight.intensity = color ? 0.5 : 0;
  $('#name').textContent = DESIGNS[state.design].name;
  $('#text').textContent = DESIGNS[state.design].text;
  for (const b of document.querySelectorAll('button[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === state.view);
  for (const b of document.querySelectorAll('button[data-light]')) b.setAttribute('aria-pressed', b.dataset.light === state.light);
}

function step(d) {
  state.design = KEYS[(KEYS.indexOf(state.design) + d + KEYS.length) % KEYS.length];
  history.replaceState(null, '', '#' + state.design);
  show();
}
$('#prev').onclick = () => step(-1);
$('#next').onclick = () => step(1);
addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (KEYS.includes(h)) { state.design = h; show(); } });
for (const b of document.querySelectorAll('button[data-view]')) b.onclick = () => { state.view = b.dataset.view; show(); frame(); };
for (const b of document.querySelectorAll('button[data-light]')) b.onclick = () => { state.light = b.dataset.light; show(); };

function resize() {
  const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  composer.setPixelRatio(ratio); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  frame();
}
addEventListener('resize', resize);
show();
resize();
renderer.setAnimationLoop((ms) => { surge.uTime.value = ms / 1000; orbit.update(); composer.render(); });
