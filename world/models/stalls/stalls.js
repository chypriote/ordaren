// The painted stalls of stalls.glb, made by build.py. One unit is one meter, and the front of a stall looks toward +z.
// The page needs an import map with "three" and "three/addons/".
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// the parts that stand together in one place
const STALLS = { 'linen-roof': ['linen-roof'], 'stone-counter': ['stone-counter'], lamp: ['lamp', 'lamp_light'], 'reed-roof': ['reed-roof'] };

let scene;
export async function loadStalls() {
  scene ??= (await new GLTFLoader().loadAsync(new URL('stalls.glb', import.meta.url).href)).scene;
}
export function stall(name) {
  const group = scene.getObjectByName(STALLS[name][0]).clone();
  for (const part of STALLS[name].slice(1)) group.attach(scene.getObjectByName(part).clone());
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return group;
}
