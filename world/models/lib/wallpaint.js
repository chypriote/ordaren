// A small paint without detail for walls that code draws: large soft stones of one color. T is the three.js of the page.
// One image covers 1 x 1 of the texture places (uv). In kit.js that is TS meters. No file loads: the page draws it.
const made = new Map();

export function wallPaint(T, color) {
  let map = made.get(color);
  if (map) return map;
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); let n = 7;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;     // the same stones at each load
  g.fillStyle = color; g.fillRect(0, 0, S, S);
  const rows = 4, h = S / rows;
  for (let r = 0; r < rows; r++) {
    for (let x = r % 2 ? -11 : 0; x < S; ) {
      const w = 18 + Math.floor(rnd() * 12), v = rnd() - .5;
      g.fillStyle = v > 0 ? `rgba(255,246,225,${v * .3})` : `rgba(45,35,25,${-v * .3})`;
      // a stone that leaves the image on one side comes back on the other
      for (const dx of [-S, 0, S]) g.fillRect(x + dx + 1, r * h + 1, w - 1.5, h - 1.5);
      x += w;
    }
  }
  map = new T.CanvasTexture(c); map.wrapS = map.wrapT = T.RepeatWrapping;
  if (T.SRGBColorSpace) map.colorSpace = T.SRGBColorSpace;
  made.set(color, map);
  return map;
}

// the same paint for a material of kit.js, which keeps its color in userData.col
const soft = {};
export const soften = (T, m) => m?.userData.col ? soft[m.uuid] ??= new T.MeshLambertMaterial({ map: wallPaint(T, m.userData.col), side: T.DoubleSide }) : m;
