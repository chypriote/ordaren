// Writes each animal as a .glb file for a 3D editor. Open the page with ?export and keep the downloads.
// The movements and the noise on the materials are code of the page, and are not in the files.
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { ladrin, sail, unzavel, pendavel, aratol, raspel, fly } from './models.js';

// The pose of each file. The Unzavel hangs as in its picture. The two other sails are open, as in flight.
const MADE = {
  ladrin, lampavel: sail, aratol, raspel, pendavel, zanzel: fly,
  unzavel: () => { const g = unzavel(); g.fold(0, 0, 0, 1); g.rotation.z = Math.PI / 2; return g; },
};

// plain copies for an editor: no data that only the shaders of the page read
function clean(root, name) {
  root.name = name;
  root.traverse(o => {
    for (const [list, part] of [[o.paddles, 'paddle'], [o.legs, 'leg'], [o.plates, 'plate']]) list?.forEach((p, i) => (p.name = `${part}-${i + 1}`));
    if (o.head) o.head.name = 'head';
    if (!o.isMesh) return;
    o.geometry = o.geometry.clone();
    o.geometry.deleteAttribute('rest');
    if (!o.material.vertexColors) o.geometry.deleteAttribute('color');
  });
  return root;
}

export async function save() {
  for (const [name, make] of Object.entries(MADE)) {
    const data = await new GLTFExporter().parseAsync(clean(make(), name), { binary: true });
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([data])), download: `${name}.glb` });
    link.click();
  }
}
