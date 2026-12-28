import { coilSize } from "./cuts/flow/coils.js";
import { dimensions as original } from "./flow/sculpt.js";
import { max, clamp, ease, vec, lift } from "./shape.js";
export function dimensions(mesh, values = {}) {
  if (mesh.flow !== "silk") return original(mesh, values);
  if (mesh.parts[0]?.name === "curl dome") return coilSize(mesh, values);
  const body = clamp((values.hairVolume || 0) / 100, -1, 1),
    len = clamp((values.hairLength || 0) / 100, -1, 1);
  if (!body && !len) return mesh;
  const { pos: p, normal: n } = mesh;
  const P = vec(),
    X = vec(),
    Y = vec(),
    Z = vec(),
    u = vec(),
    v = vec(),
    w = vec();
  function size(t, x, y, z, out) {
    if (t.pivot) {
      const [a, b, c] = t.pivot,
        f = 1 + body * 0.129,
        fl = 1 + len * 0.167;
      return out.set(a + (x - a) * f, b + (y - b) * f, c + (z - c) * fl);
    }
    const fixed = t.hairline ? 1 - ease(1540, 1498, y) * ease(-31, -72, z) : 1;
    const active = t.place || "head";
    const start = t.start ?? (active === "head" ? 1550 : 1499);
    const free = ease(start, start - (active === "head" ? 52 : 79), y);
    const shell = Math.hypot(x / 101, (z + 30) / 112, (y - 1556) / 116);
    const loft = ease(1.007, 1.26, shell);
    let rooted =
      active === "head"
        ? 1 - ease(1598, 1505, y) * ease(22, 66, z)
        : 1 - 0.91 * ease(-10, -108, z) * lift(y, 1344, 1420, 1480, 1527);
    // Above the shoulder keep the cut attached. Below it extend the
    // curtain continuously, without compressing several rings into a
    // single crease when reducing the length.
    if (t.drape) rooted = 1 - 0.704 * ease(-4, -96, z) * lift(y, 1281, 1410, 1455, 1573);
    const edge = t.fitted ? 1 - lift(y, 1436, 1471, 1524, 1559) * lift(z, -89, -53, -18, 6) : 1;
    const q = fixed * rooted * edge * body * (body > 0 ? 0.119 : 0.07) * max(0.92 * loft, 0.83 * free);
    let a = x * (1 + q),
      b = y + body * max(0, y - 1518) * 0.057 * loft,
      c = z + q * 0.73 * (z + 29);
    const amount = t.drape ? 1 - 0.914 * lift(y, 1167, 1411, 1528, 1575) : active === "head" ? 1 : rooted;
    b -=
      fixed *
      len *
      (active === "head" ? 0.127 : len > 0 ? 0.302 : 0.245) *
      max(0, start - y) *
      free *
      amount *
      (t.stretch ?? 1);
    return out.set(a, b, c);
  }
  for (const { name, start, stride, length, ink } of mesh.parts) {
    if (name.startsWith("nape ") || ink.static) continue;
    for (let j = start; j < start + length * stride; j += 3) {
      const x = p[j] * 1000,
        y = p[j + 1] * 1000,
        z = p[j + 2] * 1000;
      size(ink, x, y, z, P);
      p[j] = P.x * 0.001;
      p[j + 1] = P.y * 0.001;
      p[j + 2] = P.z * 0.001;
      size(ink, x + 0.025, y, z, X).sub(P);
      size(ink, x, y + 0.025, z, Y).sub(P);
      size(ink, x, y, z + 0.025, Z).sub(P);
      u.crossVectors(Y, Z).multiplyScalar(n[j]);
      v.crossVectors(Z, X).multiplyScalar(n[j + 1]);
      w.crossVectors(X, Y).multiplyScalar(n[j + 2]);
      u.add(v).add(w).normalize().toArray(n, j);
    }
  }
  return mesh;
}
