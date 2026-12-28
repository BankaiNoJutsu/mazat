import { ease, abs, lift, bell, vec, max } from "./shape.js";
// Combed against the head in model millimetres. The same map acts on
// the painted ribbons, their reverse faces and any flyaways resting on
// them. Keep the artist's root pattern, curl order and highlight arcs.
function wrap(x, y, z, V) {
  const w = abs(x);
  const arch = z + 0.0049 * x * x + max(0, y - 1610) * 0.36;
  // Main bangs turn over the forehead. At the temples the plane of the
  // face rotates away, so let the thinner wisps graze the brow instead.
  const outer = lift(y, 1462, 1508, 1565, 1620) * ease(21, 62, w);
  const brow = lift(y, 1486, 1541, 1611, 1678) * ease(10, 104, arch) * (1 - 0.99 * outer * ease(131, 74, arch));
  const cranium = lift(y, 1380, 1494, 1602, 1670);
  const back = cranium * ease(-65, -154, z);
  const crown = lift(y, 1510, 1580, 1614, 1673);
  const cheek = lift(y, 1385, 1458, 1479, 1513);
  const fall = lift(y, 1185, 1309, 1424, 1477);
  const behind = ease(22, -107, z);
  const ear = bell(y - 1508, 27) * ease(13, -25, z);
  const behindEar = bell(y - 1491, 28) * ease(63, 94, w) * lift(z, -49, -20, 1, 17);
  const temple = 0.042 * crown + 0.065 * cheek + 0.035 * cranium * (1 - crown);
  const narrow = x * ease(41, 109, w) * temple * (1 - ear) * (1 - 0.94 * outer * ease(-4, 24, z));
  const neck = x * 0.128 * fall;
  return V.set(
    x - narrow - neck - x * 0.018 * behindEar,
    y - 2.2 * brow,
    z -
      20 * brow +
      11 * back +
      2.4 * behindEar -
      6 * cheek * ease(39, 86, z) +
      behind * lift(y, 1160, 1316, 1432, 1519) * (15 * ease(-55, -164, z) + 6),
  );
}
export function lineUp(h) {
  const { pos: p, nor: n } = h;
  const P = vec(),
    X = vec(),
    Y = vec(),
    Z = vec(),
    u = vec(),
    v = vec(),
    w = vec();
  for (let j = 0; j < p.length; j += 3) {
    const x = p[j],
      y = p[j + 1],
      z = p[j + 2];
    wrap(x, y, z, P).toArray(p, j);
    wrap(x + 0.025, y, z, X).sub(P);
    wrap(x, y + 0.025, z, Y).sub(P);
    wrap(x, y, z + 0.025, Z).sub(P);
    u.crossVectors(Y, Z).multiplyScalar(n[j]);
    v.crossVectors(Z, X).multiplyScalar(n[j + 1]);
    w.crossVectors(X, Y).multiplyScalar(n[j + 2]);
    u.add(v).add(w).normalize().toArray(n, j);
  }
}
