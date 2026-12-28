// PROTOTYPE, throwaway. Scene, materials and buttons.
import * as T from 'three';
import { OrbitControls } from './lib/addons/controls/OrbitControls.js';
import { EffectComposer } from './lib/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './lib/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './lib/addons/postprocessing/OutputPass.js';
import { SCHOOLS, blade, engraving, stone, xAt } from './sword.js';

// for each school: the color of the core, of the stone around it and of a surge
const LOOK = {
  wood: { core: 0x46d46a, gem: 0x1d5a34, surge: 0x3dff6a },
  fire: { core: 0xff4a1e, gem: 0x7a1e10, surge: 0xff5a14 },
  earth: { core: 0xffab24, gem: 0x7a5210, surge: 0xffa018 },
  metal: { core: 0x9a5cff, gem: 0x3b1f70, surge: 0xa066ff },
  water: { core: 0x2f93ff, gem: 0x123c72, surge: 0x2aa0ff },
};
const NAMES = Object.keys(LOOK);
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
const coreLight = new T.PointLight(0xffffff, 0.035, 0.5, 2);
// three small lamps along the ridge light the hilt and the dark with the color of a surge
const bladeLights = [250, 600, 950].map((y) => Object.assign(new T.PointLight(0xffffff, 0, 1.4, 2), { userData: { y } }));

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
    s.vertexShader = 'varying vec3 vO;\n' + vertex + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;' + (vertex ? 'vE=ed;vS=st;' : ''));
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
  'varying float vE;varying vec2 vS;uniform float uSurge,uTime;uniform vec3 uColor;',
  { color_fragment: 'diffuseColor.rgb*=.9+.2*fb(vec3(vS.x*4.,vS.y*7.,vO.z*90.));diffuseColor.rgb*=1.+.14*vE;diffuseColor.rgb*=1.-.65*uSurge;',
    roughnessmap_fragment: 'roughnessFactor=clamp(roughnessFactor*(.65+.8*ns(vec3(vS.x*30.,vS.y*14.,vO.z*700.)))-.07*vE,.07,1.);',
    emissivemap_fragment: `float flow=fb(vec3(vS.x*5.,vS.y*4.5-uTime*2.2,uTime*.5));
      float spine=exp(-vS.x*vS.x*70.)*(.55+.45*sin(vS.y*17.-uTime*7.));
      totalEmissiveRadiance+=uColor*uSurge*(.08+1.9*smoothstep(.46,.72,flow)+2.2*spine+2.0*vE*vE);` },
  surge, 'attribute float ed;\nattribute vec2 st;\nvarying float vE;\nvarying vec2 vS;\n');

// ---------- a sword from one blade and one hilt ----------
const gem = stone();
const rock = (color) => patch(new T.MeshStandardMaterial({ color, roughness: 0.82, flatShading: true }), 'rock', '',
  { color_fragment: 'diffuseColor.rgb*=.6+.8*fb(vO*55.);',
    roughnessmap_fragment: 'roughnessFactor*=.8+.4*fb(vO*90.);' });
const gold = fitting(0xd99a45, 0.3, 0x8a3c12), silver = new T.MeshStandardMaterial({ color: 0xe6e9f0, metalness: 1, roughness: 0.3, envMapIntensity: 1.8, side: T.DoubleSide, flatShading: true }), sea = fitting(0xc3ccd0, 0.26, 0x4f7078);
const carve = new T.MeshStandardMaterial({ color: 0x17130f, roughness: 0.9 });
const grips = (leather, cord) => ({ leather: hide(leather), cord: hide(cord) });
// the materials of the hilts of each school, by the fills of the drawings
const MATS = {
  // old bronze with green in the hollows; the leaves are greener
  wood: { metal: fitting(0xb4a47c, 0.36, 0x2c3322), leaves: fitting(0x929c6c, 0.42, 0x6f7b4d), ...grips(0x3c4230, 0x67704c) },
  fire: { main: gold, gold, glow: new T.MeshStandardMaterial({ color: 0xf4cf74, emissive: 0xc8701a, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.4 }),
    ember: new T.MeshPhysicalMaterial({ color: 0x9a2412, roughness: 0.25, clearcoat: 1 }), ...grips(0x551f14, 0x8a3c26) },
  earth: { main: rock(0xa4957a), dark: rock(0x6b5a44), carve, ...grips(0x4a3626, 0x6e5640) },
  metal: { bright: silver, ...grips(0x221f2a, 0x46414f),
    dark: new T.MeshStandardMaterial({ color: 0x6d6b7c, metalness: 1, roughness: 0.42, side: T.DoubleSide, flatShading: true }),
    vein: new T.MeshStandardMaterial({ color: 0x5b3aa6, metalness: 0.6, roughness: 0.22 }) },
  water: { main: sea, carve, shell: new T.MeshPhysicalMaterial({ color: 0xc9dde0, roughness: 0.28, metalness: 0.55, clearcoat: 1, side: T.DoubleSide }),
    pearl: new T.MeshPhysicalMaterial({ color: 0xeef1ee, roughness: 0.18, clearcoat: 1, iridescence: 1 }), ...grips(0x1d3644, 0x34586a) },
};
const made = {};
function sword(school, b, h) {
  made[`${school}-b${b}`] ??= (() => {
    const spec = SCHOOLS[school].blades[b], material = steel.clone();
    material.onBeforeCompile = steel.onBeforeCompile; material.customProgramCacheKey = () => 'steel' + school + b;
    material.map = engraving(spec, '#777'); material.bumpMap = engraving(spec, '#000'); material.bumpScale = 2.2;
    return new T.Mesh(blade(spec), material);
  })();
  made[`${school}-h${h}`] ??= (() => {
    const hilt = new T.Group(), { parts, stone: at } = SCHOOLS[school].hilts[h].build(), look = LOOK[school];
    for (const [part, list] of Object.entries(parts)) for (const g of list) hilt.add(new T.Mesh(g, MATS[school][part]));
    for (const z of [-1, 1]) {
      const shell = new T.Mesh(gem.shell, new T.MeshPhysicalMaterial({ color: look.gem, emissive: look.gem, emissiveIntensity: 0.3, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.5, flatShading: true, depthWrite: false }));
      const core = new T.Mesh(gem.core, new T.MeshBasicMaterial({ color: new T.Color(look.core).multiplyScalar(4.2) }));
      core.position.set(at.x, at.y, z * at.z);
      shell.position.copy(core.position); shell.scale.set(1.2, 1.2, 0.65); core.scale.set(1.15, 1.15, 0.6); shell.renderOrder = 1;
      hilt.add(core, shell);
    }
    return hilt;
  })();
  return [made[`${school}-b${b}`], made[`${school}-h${h}`]];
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
// the address holds the choice: #school-blade-hilt
function fromHash() {
  const [school, b, h] = location.hash.slice(1).split('-'), num = (n, max) => (n >= 1 && n <= max ? n - 1 : 0);
  return { school: NAMES.includes(school) ? school : NAMES[0], blade: num(b, 4), hilt: num(h, 7) };
}
const state = { ...fromHash(), view: 'sword', light: 'fight' };

// ---------- views ----------
const BOTTOM = -0.47;
function frame() {
  const TIP = SCHOOLS[state.school].blades[state.blade].top / 1000, LENGTH = TIP - BOTTOM, MID = (TIP + BOTTOM) / 2;
  const a = camera.aspect, k = Math.tan((camera.fov * Math.PI) / 360);
  // keep the picture between the title and the buttons
  const top = $('header').getBoundingClientRect().bottom, bottom = innerHeight - $('nav').getBoundingClientRect().top;
  const free = Math.max(0.5, (innerHeight - bottom - (a < 1 ? top : 0)) / innerHeight);
  camera.setViewOffset(innerWidth, innerHeight, 0, (bottom - (a < 1 ? top : 0)) / 2, innerWidth, innerHeight);
  const fit = (w, h) => Math.max(h / (2 * k * free), w / (2 * k * a)) * 1.1;
  const tilt = state.view === 'sword' ? Math.atan(Math.min(2.2, Math.max(0.42, 1 / a))) - Math.PI / 2 : 0;
  holder.rotation.z = state.view === 'sword' ? tilt : 0;
  person.visible = state.view === 'size';
  let look, dist;
  if (state.view === 'hilt') {
    holder.position.set(0, 0, 0);
    look = new T.Vector3(0, -0.07, 0); dist = fit(0.48, 0.8);
  } else if (state.view === 'size') {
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
}

function show() {
  const { school } = state, look = LOOK[school], { blades, hilts } = SCHOOLS[school];
  if (state.hilt >= hilts.length) state.hilt = 0; // only some schools have a fourth part
  if (state.blade >= blades.length) state.blade = 0;
  const spec = blades[state.blade];
  holder.clear();
  holder.add(...sword(school, state.blade, state.hilt), coreLight, ...bladeLights);
  coreLight.color.set(look.core);
  coreLight.intensity = school === 'metal' ? 0.005 : school === 'water' ? 0.02 : 0.035;
  coreLight.position.set(0, 0, 0.09);
  // beside a slit: a lamp over it flares on the inside of the blade
  for (const l of bladeLights) l.position.set((xAt(spec.mid, l.userData.y) + (spec.slit ? 140 : 0)) / 1000, l.userData.y / 1000, 0.26);
  const lit = state.light === 'surge';
  surge.uSurge.value = lit ? 1 : 0;
  surge.uColor.value.set(look.surge);
  for (const l of bladeLights) { l.color.set(look.surge); l.intensity = lit ? 0.09 : 0; }
  $('#name').textContent = `Great sword of ${school}`;
  $('#text').textContent = `Blade ${state.blade + 1}: ${spec.name}. Hilt ${state.hilt + 1}: ${SCHOOLS[school].hilts[state.hilt].name}.`;
  for (const b of document.querySelectorAll('button[data-school]')) b.setAttribute('aria-pressed', b.dataset.school === school);
  for (const b of document.querySelectorAll('button[data-blade]')) { b.hidden = +b.dataset.blade >= blades.length; b.setAttribute('aria-pressed', +b.dataset.blade === state.blade); }
  for (const b of document.querySelectorAll('button[data-hilt]')) { b.hidden = +b.dataset.hilt >= hilts.length; b.setAttribute('aria-pressed', +b.dataset.hilt === state.hilt); }
  for (const b of document.querySelectorAll('button[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === state.view);
  for (const b of document.querySelectorAll('button[data-light]')) b.setAttribute('aria-pressed', b.dataset.light === state.light);
}

function choose(part, value) {
  state[part] = value;
  history.replaceState(null, '', `#${state.school}-${state.blade + 1}-${state.hilt + 1}`);
  show(); frame();
}
for (const b of document.querySelectorAll('button[data-school]')) b.onclick = () => choose('school', b.dataset.school);
for (const part of ['blade', 'hilt']) for (const b of document.querySelectorAll(`button[data-${part}]`)) b.onclick = () => choose(part, +b.dataset[part]);
addEventListener('hashchange', () => { Object.assign(state, fromHash()); show(); frame(); });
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
