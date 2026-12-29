import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createHouse, generateHouse, houseCatalog } from './engine.mjs';

const $ = (id) => document.getElementById(id);
const landInput = $('land'), houseInput = $('house'), variantInput = $('variant');
const floorInput = $('floor'), seedInput = $('seed'), view = $('view');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#bcd9e2');
const camera = new THREE.PerspectiveCamera(35, 1, .1, 2000);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
view.prepend(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * .49;
scene.add(new THREE.HemisphereLight('#fff6e6', '#716a57', 2));
const sun = new THREE.DirectionalLight('#fff0d4', 3);
sun.position.set(-30, 60, 35);
sun.castShadow = true;
scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#b5a07a' }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

let current;
for (const land of houseCatalog) landInput.add(new Option(land.name, land.id));

function selectedLand() { return houseCatalog.find((land) => land.id === landInput.value); }
function updateHouses() {
  const land = selectedLand();
  houseInput.replaceChildren(...land.houses.map((house) => new Option(house.name, house.index)));
  updateFloors();
}
function updateFloors() {
  const house = selectedLand().houses[Number(houseInput.value)];
  setFloorForms(house);
  renderHouse();
}
function setFloorForms(house) {
  $('floor-wrap').hidden = house.floorVariants === 1;
  floorInput.replaceChildren(...Array.from({ length: house.floorVariants }, (_, i) => new Option(String.fromCharCode(97 + i), i)));
}
function renderHouse() {
  showHouse(createHouse({
    land: landInput.value,
    house: Number(houseInput.value),
    variant: variantInput.value,
    floorVariant: Number(floorInput.value || 0),
    seed: Number(seedInput.value),
  }));
}
function showHouse(houseModel) {
  if (current) {
    scene.remove(current);
    current.traverse((object) => { if (object.isMesh) object.geometry.dispose(); });
  }
  current = houseModel;
  scene.add(current);
  const house = selectedLand().houses[Number(houseInput.value)];
  $('facts').textContent = `${house.plan}\n${house.reason}\n${house.frequency} of 20 houses`;
  const bounds = new THREE.Box3().setFromObject(current);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const distance = Math.max(size.x, size.y, size.z) * 2.4;
  controls.target.set(center.x, center.y, center.z);
  camera.position.set(center.x + distance * .8, center.y + distance * .65, center.z + distance);
  camera.near = Math.max(.05, distance / 1000);
  camera.far = distance * 100;
  camera.updateProjectionMatrix();
  controls.update();
}

function randomHouse() {
  const houseModel = generateHouse({ land: landInput.value, seed: Number(seedInput.value) });
  const house = selectedLand().houses.find((item) => item.name === houseModel.userData.house);
  houseInput.value = String(house.index);
  setFloorForms(house);
  variantInput.value = houseModel.userData.variant;
  floorInput.value = String(houseModel.userData.floorVariant);
  showHouse(houseModel);
}

landInput.addEventListener('change', updateHouses);
houseInput.addEventListener('change', updateFloors);
for (const input of [variantInput, floorInput, seedInput]) input.addEventListener('change', renderHouse);
$('export').addEventListener('click', async () => {
  const data = await new GLTFExporter().parseAsync(current, { binary: true });
  const url = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }));
  const house = selectedLand().houses[Number(houseInput.value)];
  const safe = `${landInput.value}-${house.name}-${variantInput.value}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const link = Object.assign(document.createElement('a'), { href: url, download: `${safe}.glb` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$('random').addEventListener('click', randomHouse);

new ResizeObserver(() => {
  const { width, height } = view.getBoundingClientRect();
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}).observe(view);

updateHouses();
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });
