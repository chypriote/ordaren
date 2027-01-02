// The page: one exchange. A knight cuts with a surge of fire, the other parries with a surge of water. build.py makes the movement and times.json.
import * as T from '../lib/three.min.js'; import { OrbitControls } from '../lib/OrbitControls.js'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sky, road, SUN } from '../surges/place.js'; import { Meeting } from '../surges/meet.js'; import { look } from '../surges/default.js'; import { LIST } from '../surges/list.js';
const $ = (s) => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FPS = 24, WHO = ['attack', 'parry'], SCHOOL = ['fire', 'water'];
// the names of the places that the surges ask for, as bones of the knight
const BONE = { pelvis: 'pelvis', chest: 'chest', head: 'head', handR: 'handR', farmR: 'farmR', elbowR: 'farmR', shoulderR: 'uarmR', footL: 'footL', footR: 'footR', shinL: 'shinL', shinR: 'shinR', toeL: 'footL', toeR: 'footR' };
const S = { t: 0, play: !calm, speed: 1 };
let END, renderer, scene, cam, orbit, place, X, knights, lamps = [], now = 0;

async function knight(w, times) {
  const gltf = await new GLTFLoader().loadAsync(`./${WHO[w]}.glb`), root = gltf.scene, sword = root.getObjectByName('Sword'), { grip, top } = times.swords[WHO[w]];
  if (w) { root.rotation.y = Math.PI; root.position.z = times.distance; }
  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  // a movement holds its last pose: a clip that has ended would start again
  const mixer = new T.AnimationMixer(root), long = Math.max(...gltf.animations.map((c) => c.duration)), go = (t) => mixer.setTime(Math.min(t, long - 1e-3)); for (const clip of gltf.animations) mixer.clipAction(clip).play();
  // the surges want the sword as a bone with the hand at 0 and the blade up
  const bone = new T.Group(); bone.position.y = grip; sword.add(bone);
  const mesh = sword.isMesh ? sword : sword.getObjectByProperty('isMesh', true), geo = mesh.geometry.clone().translate(0, -grip, 0);
  scene.add(root);
  // the places of the bones and the sword in every frame, so that the surges can ask for any moment
  const names = Object.entries(BONE).map(([k, n]) => [k, root.getObjectByName(n)]), film = [];
  for (let f = 0; f <= Math.ceil(END * FPS); f++) {
    go(f / FPS); root.updateMatrixWorld(true);
    const at = Object.fromEntries(names.map(([k, o]) => [k, o.getWorldPosition(V())])); at.sword = bone.getWorldPosition(V()); film.push({ at, q: bone.getWorldQuaternion(new T.Quaternion()) });
  }
  return { root, go, bone, geo, film, len: top - grip };
}
const frame = (w, t) => { const f = Math.max(0, Math.min(t * FPS, knights[w].film.length - 1.001)), i = Math.floor(f); return [knights[w].film[i], knights[w].film[i + 1], f - i]; };
const at = (w, name, t, out = V()) => { const [a, b, u] = frame(w, t); return out.copy(a.at[name]).lerp(b.at[name], u); };
const blade = (w, t) => { const [a, b, u] = frame(w, t); return { p: at(w, 'sword', t), y: V(0, 1, 0).applyQuaternion(a.q.clone().slerp(b.q, u)), len: knights[w].len }; };

function draw() {
  const t = S.t; for (const k of knights) k.go(t); X.set(t); lamps.forEach((l, i) => { const x = X.lights?.[i] ?? X.all.flatMap((s) => s.lights)[i]; l.intensity = x ? x.f(t) : 0; if (x) { l.position.copy(x.p); l.color.copy(x.c); l.distance = x.d; } }); place.userData.tick?.(calm ? 0 : now);
  orbit.update(); const u = t - X.T0, k = !calm && u > 0 ? (X.shake ?? 0) * Math.exp(-u * 6) * .035 : 0, o = cam.position.clone(); cam.position.x += Math.sin(t * 71) * k; cam.position.y += Math.sin(t * 83) * k; cam.updateMatrixWorld(); look(renderer, cam); renderer.render(scene, cam); cam.position.copy(o);
}
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 56 : 40; cam.updateProjectionMatrix(); }
function sync() { $('#play').dataset.on = S.play; $('#play').setAttribute('aria-label', S.play ? 'Pause' : 'Play'); document.querySelectorAll('[data-speed]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.speed == S.speed)); }
async function start() {
  const times = await (await fetch('./times.json')).json(); END = times.end;
  renderer = new T.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.TEST }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  scene = new T.Scene(); scene.add(sky()); { const e = new T.Scene(), w = (c, x, y, z, a, b, d) => { const m = new T.Mesh(new T.BoxGeometry(a, b, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); e.add(m); }; e.add(sky()); w(0x6b675f, 0, -3.2, 0, 90, 1, 90); w(0x5d6166, -22, 8, 0, 4, 26, 90); w(0x767c84, 60, -4, 0, 4, 14, 200); scene.environment = new T.PMREMGenerator(renderer).fromScene(e, .008, .1, 1000).texture; } scene.fog = new T.FogExp2(0x99a0a6, .0045);
  const sun = new T.DirectionalLight(0xffe0ba, 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 44 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .014; sun.position.set(0, 0, 1).addScaledVector(SUN, 20); sun.target.position.set(0, 0, 1); scene.add(sun, sun.target); for (let i = 0; i < 6; i++) { const l = new T.PointLight(0xffffff, 0, 9, 1.8); lamps.push(l); scene.add(l); }
  cam = new T.PerspectiveCamera(40, 1, .08, 1500); orbit = new OrbitControls(cam, $('#c')); orbit.enableDamping = true; orbit.minDistance = 1; orbit.maxDistance = 22; orbit.maxPolarAngle = 1.56; place = road(); scene.add(place);
  knights = await Promise.all([knight(0, times), knight(1, times)]);
  const T0 = times.hit - .02, H = V(...times.point), D = at(1, 'pelvis', times.hit);
  X = new Meeting(...SCHOOL, 'large', 'large', { T0, ready: times.ready, H, G: D.z, D, E: at(1, 'chest', times.hit), at, blade, num: [1, 1], other: [null, null], body: knights.map((k) => k.root), bone: knights.map((k) => k.bone), geo: knights.map((k) => k.geo) }); for (const x of X.all) scene.add(x.root);
  $('#name').textContent = `${LIST[SCHOOL[0]].attack[0][0]} against ${LIST[SCHOOL[1]].defense[0][0].toLowerCase()}`; $('#note').textContent = X.text;
  orbit.target.set(0, 1.15, times.distance / 2); cam.position.set(-6.8, 3, -.8); size(); addEventListener('resize', size);
  $('#time').max = END; $('#time').oninput = (e) => { S.t = +e.target.value; S.play = false; sync(); }; $('#play').onclick = () => { S.play = !S.play; sync(); }; document.querySelectorAll('[data-speed]').forEach((b) => b.onclick = () => { S.speed = +b.dataset.speed; sync(); }); sync(); document.body.classList.remove('busy');
  if (window.TEST) { window.G = { S, draw, cam, orbit }; return; }
  let last = performance.now(); renderer.setAnimationLoop((n) => { const dt = Math.max(0, Math.min((n - last) / 1000, .1)); last = n; now += dt; if (S.play) { S.t += dt * S.speed; if (S.t > END) S.t = 0; $('#time').value = S.t; } $('#clock').textContent = S.t.toFixed(2) + ' s'; draw(); });
}
start().catch((e) => { console.error(e); $('#what').textContent = 'The page could not start: ' + e.message; });
