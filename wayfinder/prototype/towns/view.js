// PROTOTYPE, never on main. Shows one special building at a time.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { list as four } from './towns.js';
import { tiers } from './tiers.js';
const list = [...tiers, ...four];
const $ = i => document.getElementById(i), view = $('view');
const r = new T.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; view.append(r.domElement);
const s = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .5, 2500), ctl = new OrbitControls(cam, r.domElement); s.background = new T.Color('#c4dce2'); s.fog = new T.Fog('#c4dce2', 420, 1500);
s.add(new T.HemisphereLight('#dcebf0', '#8b7d62', 1.7)); const sun = new T.DirectionalLight('#ffe9c4', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; s.add(sun, sun.target);
const ground = new T.Mesh(new T.CircleGeometry(1600, 60), new T.MeshLambertMaterial({ color: '#98a273' })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.03; ground.receiveShadow = true; s.add(ground);
ctl.maxPolarAngle = 1.75; ctl.enableDamping = true;
let G, cur; const made = {};
let type;
function pose(az, pol) { const d = cur.dist * Math.max(1, 1.5 / cam.aspect), y = cur.y ?? cur.dist * .07; ctl.target.set(cur.bare ? 20 : 0, y, 0); cam.position.set(ctl.target.x + Math.sin(az) * Math.sin(pol) * d, y + Math.cos(pol) * d, Math.cos(az) * Math.sin(pol) * d); ctl.update() }
const press = (box, k) => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.k == k) }, button = (box, k, text, f) => { const e = document.createElement('button'); e.dataset.k = k; e.textContent = text; e.addEventListener('click', f); box.append(e) };
function go(k, n = 1) {
  const t = list.find(b => b.k == k) ?? list[0]; n = Math.min(Math.max(1, n | 0), t.v.length); cur = t.v[n - 1];
  if (t != type) { type = t; $('versions').replaceChildren(); t.v.forEach((v, i) => button($('versions'), i + 1, i + 1 + ' ' + v.n, () => go(t.k, i + 1))) } press($('list'), t.k); press($('versions'), n);
  if (G) s.remove(G); s.add(G = made[t.k + n] ??= cur.make());
  ground.visible = !cur.bare; s.fog.near = cur.clear ? 900 : 420; s.fog.far = cur.clear ? 1900 : 1500; ground.material.color.set(cur.g ?? '#98a273'); const q = cur.dist * .62; Object.assign(sun.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 1, far: q * 5 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.set(cur.west ? -q * 1.2 : q * .5, q * 1.5, q * 1.3);
  $('name').textContent = t.n + ': ' + cur.n.toLowerCase().replace(/tranelle|varagne|neresol|medrenne|mere/g, w => w[0].toUpperCase() + w.slice(1)); $('size').textContent = cur.size; $('why').textContent = cur.why; pose(cur.az, 1.13); history.replaceState(null, '', '#' + t.k + '/' + n);
}
for (const b of list) button($('list'), b.k, b.n, () => go(b.k));
$('front').addEventListener('click', () => pose(cur.az, 1.13)); $('back').addEventListener('click', () => pose(cur.az + (cur.back ?? Math.PI), 1.13)); $('top').addEventListener('click', () => pose(cur.az, .25));
const fit = () => { const w = view.clientWidth, h = view.clientHeight; r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix() }; new ResizeObserver(fit).observe(view); fit(); go(...location.hash.slice(1).split('/')); $('wait').remove();
r.setAnimationLoop(() => { ctl.update(); for (const o of G.children) if (o.userData.face) o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z); r.render(s, cam) }); window.test = { go, pose, look(p, t) { ctl.enableDamping = false; ctl.minPolarAngle = 0; ctl.target.set(...t); cam.position.set(...p); ctl.update() }, get az() { return cur.az } };
