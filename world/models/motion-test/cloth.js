// Cloth that moves by its own weight: each point falls, keeps its speed, holds to its neighbours and stays outside the legs.
// A point high up follows the body closely, and a point low down hangs free.
const STEP = 1 / 60, GRAVITY = -5, DAMP = .93, ROUNDS = 4;

// pieces: { still: the points as the figure stands, faces: three point numbers for each triangle, hold: 1 follows the body, 0 is free }
// All pieces are one cloth, so that a seam between two of them stays closed.
export function cloth(pieces) {
  const still = pieces.flatMap((p) => [...p.still]), faces = [], holds = [];
  for (const p of pieces) { const from = holds.length; for (const f of p.faces) faces.push(f + from); for (let i = 0; i < p.still.length / 3; i++) holds.push(p.hold(p.still[i * 3 + 1])); }
  // a file with flat faces has many points at one place: they move as one
  const ids = new Map(), of = [], first = [];
  for (let i = 0; i < still.length / 3; i++) { const key = [0, 1, 2].map((j) => still[i * 3 + j].toFixed(3)).join(); if (!ids.has(key)) { ids.set(key, first.length); first.push(i); } of.push(ids.get(key)); }
  const n = first.length, edges = new Map();
  const link = (a, b) => { if (a == b) return; const key = a < b ? a + ' ' + b : b + ' ' + a; if (!edges.has(key)) edges.set(key, [a, b, Math.hypot(...[0, 1, 2].map((j) => still[first[a] * 3 + j] - still[first[b] * 3 + j]))]); };
  for (let i = 0; i < faces.length; i += 3) for (let k = 0; k < 3; k++) link(of[faces[i + k]], of[faces[i + (k + 1) % 3]]);
  const k = first.map((i) => holds[i]), x = new Float64Array(n * 3), old = new Float64Array(n * 3);
  const starts = pieces.map((_, i) => pieces.slice(0, i).reduce((s, p) => s + p.still.length / 3, 0));
  let ready = false;

  // target: the points as the skeleton puts them. legs: [from, to, radius] for each part of a leg
  return function step(target, legs) {
    const goal = (p, j) => target[first[p] * 3 + j];
    if (!ready) { for (let p = 0; p < n; p++) for (let j = 0; j < 3; j++) x[p * 3 + j] = old[p * 3 + j] = goal(p, j); ready = true; }
    for (let p = 0; p < n; p++) for (let j = 0; j < 3; j++) {
      const at = p * 3 + j, v = (x[at] - old[at]) * DAMP; old[at] = x[at];
      x[at] += v + (j == 1 ? GRAVITY * STEP * STEP : 0);
      x[at] += (goal(p, j) - x[at]) * (.035 + .965 * k[p] ** 3);
    }
    for (let round = 0; round < ROUNDS; round++) {
      for (const [a, b, len] of edges.values()) {
        const d = [0, 1, 2].map((j) => x[b * 3 + j] - x[a * 3 + j]), l = Math.hypot(...d) || 1e-6, wa = 1 - k[a] + .02, wb = 1 - k[b] + .02, f = (l - len) / l * .9 / (wa + wb);
        for (let j = 0; j < 3; j++) { x[a * 3 + j] += d[j] * f * wa; x[b * 3 + j] -= d[j] * f * wb; }
      }
      for (let p = 0; p < n; p++) for (const [a, b, r] of legs) {
        const ab = [b.x - a.x, b.y - a.y, b.z - a.z], ap = [x[p * 3] - a.x, x[p * 3 + 1] - a.y, x[p * 3 + 2] - a.z];
        const u = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2))), d = ap.map((v, j) => v - ab[j] * u), l = Math.hypot(...d) || 1e-6;
        if (l < r) for (let j = 0; j < 3; j++) x[p * 3 + j] += d[j] * (r / l - 1);
      }
    }
    return (piece, i, out) => out.fromArray(x, of[starts[piece] + i] * 3);
  };
}
