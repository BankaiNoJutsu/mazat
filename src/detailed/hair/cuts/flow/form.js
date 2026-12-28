import { abs, max, lift, ease, unit, vec } from "../../shape.js";
import { sets } from "./layouts.js";
export const collection = new Set(Object.keys(sets).map(Number));

// Transfer the original Loose Waves and Twisted Bun guides into the
// shared coloring pass without changing their neck and shoulder weights.
export function cloneWaves(h, source) {
  h.cut = source.flow;
  h.pos = Array.from(source.pos, (x) => 1000 * x);
  h.nor = Array.from(source.normal);
  h.faces = Array.from(source.index);
  h.parts = source.parts.map((p) => ({ ...p, ink: { ...p.ink } }));
}
export function prepare(h) {
  const spec = sets[h.cutIndex];
  // Suppress the old fine etched grooves under a hand-painted part.
  if (h.crown && !spec.protect) {
    h.crown.flow = () => ({ d: 0, t: 0 });
    if (!h.crown.bound && !h.crown.noPatch)
      h.crown.loft = {
        gain: -0.52,
        side: 1.95,
        front: 1.1,
        rear: 1.27,
        low: 1585,
        high: 1646,
        bend: 0.86,
        fringe: true,
        ...spec.loft,
      };
  }
  spec.prepare?.(h);
}

// Smooth illumination across the overlapping ribbons. Retain their
// actual silhouette and keep the underside normals pointing inward.
export function finishForm(h) {
  const id = h.cutIndex,
    spec = sets[id];
  spec.adjust?.(h);
  const P = h.pos,
    N = h.nor;
  for (const part of h.parts) {
    const { start, length, stride, name } = part;
    const type = spec.smooth?.(name);
    const front =
      type === "bang" ||
      /^(fore |silk fringe|kicked wing|soft split|petal$|part turn|under brush|foldover|crest base|throw|cape curl|hair arc|break|temple-1|short brush)/.test(
        name,
      );
    const temples =
      type === "lock" ||
      /^(side silk|blade|ear hook|ragged|ribbon[-1]|inside|curl lead|floating curl|open|berry|folded end|loose cowl|angled half|inner edge|ear length|ear facing|ear fold|ear silk|aim|close|far|jaw-?\d|side cut)/.test(
        name,
      );
    const shell =
      type === "shell" ||
      type === "sheet" ||
      /^(crown ground|root satin|arc |silk pull|temple sweep|wrap |fall |nape upsweep)/.test(name);
    if (!(shell || front || temples)) continue;
    const bob = type === "sheet" || name.startsWith("arc ");
    for (let i = start; i < start + length * stride; i += 3) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2],
        X = abs(x);
      const n = vec(N[i], N[i + 1], N[i + 2]);
      const w = lift(z, -201, -155, 100, 124) * ease(164, 107, X);
      if (w < 0.001) continue;
      const dst = unit(x / 114, (y - 1551) / 122, (z + 27) / 132);
      const head = ease(1534, 1632, y);
      if (bob || temples) {
        // The centre of the hem turns inwards. Only follow the dome down
        // to eye level, otherwise every lock looks like a separate tube.
        const turn = ease(1506, id === 28 ? 1455 : 1411, y);
        const lower = unit(x / 119, -0.268 * turn, (z + 27) / 129);
        dst.lerp(lower, 1 - head).normalize();
      }
      const g = shell
        ? bob
          ? 0.844 * ease(1387, 1463, y)
          : 0.773 * ease(1457, 1541, y)
        : temples
          ? 0.647 * ease(1426, 1503, y)
          : 0.482 * ease(1496, 1561, y);
      const align = ease(-0.26, 0.54, n.dot(dst));
      n.lerp(dst, w * align * max(g, 0.91 * head)).normalize();
      N[i] = n.x;
      N[i + 1] = n.y;
      N[i + 2] = n.z;
    }
  }
}
