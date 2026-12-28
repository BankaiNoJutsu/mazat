// Let a fine split take its first colour and direction from the lock
// it grows out of. Cache the correspondence per vertex, never per frame.
// No fixed atlas coordinates. The mapping is rebuilt if the cut changes.
import { Triangle } from "three";
import { vec, ease, mix, clamp } from "../salon/comb.mjs";

function triangles(guide, source) {
  const { pos, index } = guide,
    base = source.start / 3,
    k = source.stride / 3;
  const faces = [];
  const end = base + k * source.length;
  const vertices = Array.from({ length: k * source.length }, (_, j) => vec().fromArray(pos, 3 * (base + j)));
  const front = (i) => i >= base && i < end && (i - base) % k <= source.m;
  for (let j = 0; j < index.length; j += 3) {
    const a = index[j],
      b = index[j + 1],
      c = index[j + 2];
    if (!front(a) || !front(b) || !front(c)) continue;
    const ids = [a - base, b - base, c - base];
    const shape = new Triangle(...ids.map((i) => vertices[i]));
    if (shape.getArea() > 1e-13) faces.push({ shape, ids });
  }
  if (!faces.length) throw Error("No supporting face on " + source.name);
  return faces;
}

function closest(point, faces, source, N) {
  const q = vec(),
    bary = vec(),
    k = source.stride / 3;
  let winner,
    least = Infinity;
  for (const { shape, ids } of faces) {
    shape.closestPointToPoint(point, q);
    const d = point.distanceToSquared(q);
    if (d >= least || !shape.getBarycoord(q, bary)) continue;
    least = d;
    winner = { ids, weights: bary.toArray() };
  }
  let a = 0,
    b = 0;
  const normal = vec();
  for (const [i, id] of winner.ids.entries()) {
    const w = winner.weights[i];
    a += (w * (id % k)) / source.m;
    b += (w * Math.floor(id / k)) / source.n;
    normal.addScaledVector(vec().fromArray(N, source.start + 3 * id), w);
  }
  return { a: clamp(a), b: clamp(b), normal: normal.normalize(), mm: 1000 * Math.sqrt(least) };
}

// All four corners contribute continuous coordinates. Blending the curve
// parameters instead of vertex colours preserves the fine painted seam.
function sampler(field, m, n) {
  const k = m + 1;
  return (u, v) => {
    const x = u * m,
      y = v * n,
      i = Math.min(m - 1, x | 0),
      j = Math.min(n - 1, y | 0),
      p = i + j * k;
    return mix(mix(field[p], field[p + 1], x - i), mix(field[p + k], field[p + k + 1], x - i), y - j);
  };
}

export function join(
  guide,
  child,
  source,
  { reach = 8, from = 0.335, to = 0.665, strength = 1, edge = 0, pigment } = {},
) {
  if (
    !source ||
    !child ||
    child === source ||
    ![reach, from, to, strength, edge].every(Number.isFinite) ||
    !(strength >= 0 && strength <= 1 && Math.abs(edge) < 1) ||
    !(reach > 0.53 && from >= 0 && from < to && to <= 1)
  )
    throw Error("Invalid lock join");
  const { m, n, stride, start, sweep } = child;
  const N = guide.normal;
  const faces = triangles(guide, source);
  const P = guide.pos;
  const size = (m + 1) * (n + 1);
  const across = new Float32Array(size),
    along = new Float32Array(size),
    amount = new Float32Array(size);
  let hits = 0;
  for (let j = 0; j <= n; j++) {
    // Include two rows beyond the taper so extrapolation cannot cause a
    // small painted streak at the end of the transition.
    if (j / n > to + 2 / n) break;
    const root = ease(to, from, j / n);
    for (let i = 0; i <= m; i++) {
      const v = start + stride * j + 3 * i;
      const d = vec().fromArray(N, v);
      const { a, b, normal, mm } = closest(vec().fromArray(P, v), faces, source, N);
      const r = child.ink.side < 0 ? 1 - i / m : i / m;
      const lip = edge ? ease(Math.abs(edge), 1, edge > 0 ? r : 1 - r) : 1;
      const blend = root * strength * ease(reach, 0.53, mm) * lip;
      if (blend > 0.45) hits++;
      const at = (m + 1) * j + i;
      across[at] = a;
      along[at] = b;
      amount[at] = blend;
      // Silhouette normals also drive the stock outline. Never rotate
      // those or the reverse side to conceal an interior attachment.
      if (i > 0 && i < m && blend > 0)
        d.lerp(normal, blend * ease(-0.124, 0.475, d.dot(normal)))
          .normalize()
          .toArray(N, v);
    }
  }
  const x0 = sampler(across, m, n),
    y0 = sampler(along, m, n),
    patch = sampler(amount, m, n);
  child.sweep = (x, y, z, t, w, u, v, under) => {
    const row = sweep(x, y, z, t, w, u, v, under);
    if (v > to + 1 / n || under) return row;
    const blend = patch(u, v);
    const weight = pigment ? pigment(blend) : blend;
    if (weight < 0.001) return row;
    const shade = source.sweep(x, y, z, t, w, x0(u, v), y0(u, v), false);
    // Leave the dye index and outline alone. A split can have an intentional
    // accent, even if its initial lighting exactly matches its neighbour.
    for (const k of [0, 2, 3]) row[k] = mix(row[k], shade[k], weight);
    return row;
  };
  return { source: source.name, child: child.name, hits };
}

export function attach(guide, strokes, extra = [], pigment) {
  const parts = new Map(guide.parts.map((p) => [p.name, p]));
  const rows = [];
  for (const [name, info] of strokes) if (info.parent) rows.push([name, info.parent]);
  return rows
    .concat(extra)
    .map(([child, parent, opts]) => join(guide, parts.get(child), parts.get(parent), { ...opts, pigment }));
}
