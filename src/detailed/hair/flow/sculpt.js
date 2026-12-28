import { abs, min, max, ease, clamp, lift, vec } from "./shape.js";
// Size controls for the two authored cuts. A fold always uses the same
// spatial field as its neighbour so the joins don't crawl apart. The
// gather, temple hairline and braid stay attached to the scalp.
const tail = /^(wave fringe|outer fall|right tendril|left ribbon|right edge|loose side)$/;
const back = /^(nape |loose end)/;
const coil = /^(roll|outer roll|return|soft pleat|reverse fold|loose wrap)$/;
export function dimensions(mesh, values = {}) {
  const body = clamp((values.hairVolume || 0) / 100, -1, 1),
    len = clamp((values.hairLength || 0) / 100, -1, 1);
  if (!body && !len) return mesh;
  const waves = mesh.flow === "waves";
  const { pos: p, normal: n } = mesh;
  // At most 30% compression in the lower arc. The previous vertical
  // squeeze exceeded 75% near the jaw on these new short tendrils.
  function sculpt(type, x, y, z, out) {
    let a = x,
      b = y,
      c = z;
    if (waves) {
      const loose = ease(1518, 1376, y);
      const end = max(0, 1502 - y);
      const rad = Math.hypot(x / 104, (z + 30) / 112, (y - 1556) / 116);
      const spread = max(loose, 0.88 * ease(0.985, 1.285, rad));
      const grip = 1 - 0.93 * ease(-14, -100, z) * lift(y, 1334, 1432, 1485, 1517);
      const q = grip * body * (body > 0 ? 0.135 : 0.078) * spread;
      b +=
        body * max(0, y - 1510) * 0.048 * spread -
        (len > 0 ? 0.356 : 0.246) * grip * len * end * ease(1502, 1448, y);
      // Pull a little of the horizontal reach back into a short wave.
      const shorten = min(len, 0) * loose * grip;
      a += q * x + 0.182 * shorten * (x - 77 * Math.sign(x) * ease(0, 94, abs(x)));
      c += q * 0.71 * (z + 27) + 0.142 * shorten * (z + 22);
    } else if (type === 1 || type === 2) {
      const long = type === 1,
        begin = long ? 1539 : 1492;
      const free = ease(begin, begin - 87, y);
      const vol = body * (body > 0 ? 0.13 : 0.072) * free;
      a += vol * x * 0.83;
      c += vol * (z + 23);
      b -= len * (long ? (len > 0 ? 0.337 : 0.263) : 0.178) * max(0, begin - y) * ease(begin, begin - 55, y);
    } else if (type === 3) {
      // The wrap changes diameter, never distance from its fastening.
      const d = 1 + body * 0.133;
      a = -1 + (x + 1) * d;
      b = 1640 + (y - 1640) * d;
      c = -110 + (z + 110) * d;
    }
    return out.set(a, b, c);
  }
  const P = vec(),
    X = vec(),
    Y = vec(),
    Z = vec(),
    u = vec(),
    v = vec(),
    w = vec();
  for (const { start, length, stride, name } of mesh.parts) {
    if (waves && name.startsWith("nape ")) continue;
    const type = waves ? 0 : tail.test(name) ? 1 : back.test(name) ? 2 : coil.test(name) ? 3 : 4;
    if (type === 4) continue;
    for (let j = start; j < start + length * stride; j += 3) {
      const x = 1000 * p[j],
        y = 1000 * p[j + 1],
        z = 1000 * p[j + 2];
      sculpt(type, x, y, z, P);
      p[j] = P.x / 1000;
      p[j + 1] = P.y / 1000;
      p[j + 2] = P.z / 1000;
      // Cofactor of the deformation gradient transports authored normals.
      sculpt(type, x + 0.025, y, z, X).sub(P);
      sculpt(type, x, y + 0.025, z, Y).sub(P);
      sculpt(type, x, y, z + 0.025, Z).sub(P);
      u.crossVectors(Y, Z).multiplyScalar(n[j]);
      v.crossVectors(Z, X).multiplyScalar(n[j + 1]);
      w.crossVectors(X, Y).multiplyScalar(n[j + 2]);
      u.add(v).add(w).normalize().toArray(n, j);
    }
  }
  return mesh;
}
