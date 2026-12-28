// Writes each sword as a .glb file for a 3D editor. Open the page with ?export and keep the downloads.
// Sword N has blade N and hilt N. All have the stone at 0, so a blade fits each hilt of its school.
// The surge and the noise on the materials are code of the page, and are not in the files.
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// an editor cannot use a bump map: turn the gray of the cuts into a normal map
function normals(height, strength = 2) {
  const { width: w, height: h } = height;
  const from = height.getContext('2d').getImageData(0, 0, w, h).data;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), to = ctx.createImageData(w, h);
  const at = (x, y) => from[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = new T.Vector3((at(x - 1, y) - at(x + 1, y)) * strength, (at(x, y + 1) - at(x, y - 1)) * strength, 1).normalize();
    to.data.set([(n.x + 1) * 127.5, (n.y + 1) * 127.5, (n.z + 1) * 127.5, 255], (y * w + x) * 4);
  }
  ctx.putImageData(to, 0, 0);
  return new T.CanvasTexture(c);
}

function bladeOf(mesh) {
  const geometry = mesh.geometry.clone();
  geometry.deleteAttribute('ed'); geometry.deleteAttribute('st');
  const material = mesh.material.clone();
  material.normalMap = normals(material.bumpMap.image);
  material.bumpMap = null;
  material.name = 'blade';
  const out = new T.Mesh(geometry, material);
  out.name = 'blade';
  return out;
}

// one mesh for each material, so that an editor shows a short list of parts
function hiltOf(group) {
  const parts = {};
  for (const mesh of group.children) {
    mesh.updateMatrix();
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    g.applyMatrix4(mesh.matrix);
    g.deleteAttribute('uv');
    if (mesh.material.flatShading) g.computeVertexNormals();
    (parts[mesh.name] ??= { material: mesh.material, list: [] }).list.push(g);
  }
  const hilt = new T.Group();
  hilt.name = 'hilt';
  for (const [name, { material, list }] of Object.entries(parts)) {
    // the core shines by itself; an editor needs that as emissive light
    const color = name === 'core' && material.color.clone().multiplyScalar(1 / 4.2); // the page makes it 4.2 times brighter
    const made = color ? new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 3 }) : material.clone();
    made.name = name;
    const mesh = new T.Mesh(mergeVertices(mergeGeometries(list)), made);
    mesh.name = name;
    hilt.add(mesh);
  }
  return hilt;
}

export async function save(sword, schools) {
  for (const [school, { blades }] of Object.entries(schools)) for (let i = 0; i < blades.length; i++) {
    const [blade, hilt] = sword(school, i, i), whole = new T.Group();
    whole.name = blades.length > 1 ? `${school}-${i + 1}` : school;
    whole.add(bladeOf(blade), hiltOf(hilt));
    const data = await new GLTFExporter().parseAsync(whole, { binary: true });
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([data])), download: `${whole.name}.glb` });
    link.click();
  }
}
