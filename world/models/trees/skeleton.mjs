// The shape of a giant tree, taken from the accepted tree in peoples-and-trees: thick limbs, places of leaves and fruit.
import {writeFileSync} from 'node:fs';
const Tr = await import('../peoples-and-trees/trees.js');
const t = Tr.grow({kind: process.argv[3], seed: 'a', cell: 1.6});
writeFileSync(process.argv[2], JSON.stringify({caps: t.caps, leaves: t.M.map(m => m.elements.map(v => +v.toFixed(3))), fruit: t.fruit.map(p => p.toArray())}));
