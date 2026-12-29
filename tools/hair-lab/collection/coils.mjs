// The close cuts have a continuous shaped hairline and a porous upper
// surface. Build rolled arcs on that surface, not pointy chips or a painted
// noise pattern. Anchor each one in the local length/volume frame.
import { widthSampler } from "../../../src/detailed/hair/cuts/contourMap.js";
import { vec, bell, ease } from "../salon/comb.mjs";
import { reference, studio } from "./studio.mjs";

const tone = (y, z, ring) =>
  0.175 * (1 - ease(10, 27, ring)) -
  0.09 * ease(1597, 1662, y) +
  0.05 * ease(1594, 1518, y) -
  (0.315 + 0.18 * ease(-91, -117, z)) * ease(15, 3, ring) * ease(53, -31, z);
function ground(s) {
  const { g, h } = s,
    p = g.parts[0],
    relief = widthSampler(p, p.radiance);
  const local = (u, v, b, x, y, z) => {
    const depth = relief(u, v, b),
      top = ease(0.16, 0.372, v);
    const shadow = 0.134 * (1 - ease(0.147, 0.678, depth)) - 0.069 * ease(0.69, 0.995, depth);
    return tone(y, z, v * p.n) + top * shadow;
  };
  // Reuse the measured taper, seam and pole fan. A regular rectangular
  // tessellation would generate an entire ring of zero-area triangles.
  s.surface(p, { role: "root", island: local, ink: { trim: (u, v) => ease(0.097, 0.324, v), cover: 0.126 } });
  h.faces.length = 0;
  for (const k of g.index) h.faces.push(k);
  h.parts[0].width = p.width;
  h.parts[0].height = p.height;
}

export function coils(key) {
  const s = studio(key, { coils: true, crop: true }),
    short = key === "hightop";
  ground(s);
  const p = s.g.parts[0],
    { at, normal } = reference(s.g, p);
  const point = (i, j) => at((i + p.m) % p.m, j);
  let id = 0;
  const fields = short
    ? [
        [26, 16],
        [32, 16],
        [38, 13],
        [45, 10],
        [52, 6],
        [59, 2],
      ]
    : [
        [24, 17],
        [30, 17],
        [37, 14],
        [44, 11],
        [51, 7],
        [58, 3],
      ];
  for (const [r, count] of fields) {
    for (let k = 0; k < count; k++) {
      const phase = 0.42 * Math.sin(r * 2.392),
        q = ++id;
      const angle = (k + 0.5 + phase + 0.17 * Math.sin(q * 3.7)) / count;
      const i = Math.round(angle * p.m),
        j = r + Math.round(Math.sin(q * 2.38) * 1.64);
      const span = Math.max(2, Math.round(43 / count));
      const x = point(i + span, j)
        .sub(point(i - span, j))
        .normalize();
      const dy = point(i, j + 3)
        .sub(point(i, j - 3))
        .multiplyScalar(1 / 6);
      const n = vec().crossVectors(x, dy).normalize();
      if (n.dot(normal(i, j)) < 0) n.negate();
      const y = vec().crossVectors(n, x).normalize();
      const pivot = point(i, j);
      const roll = q * 2.399 + 0.41 * Math.cos(q * 3.71);
      const right = x.clone().applyAxisAngle(n, roll),
        up = y.clone().applyAxisAngle(n, roll);
      const size = (short ? 0.952 : 1.167) * (1 + 0.135 * Math.cos(q * 2.182)) * (j > 52 ? 0.831 : 1);
      const path = (t) => {
        const a = (t - 0.481) * 2.031;
        const rise = (short ? 1.67 : 2.64) - 1.68 * ease(30, 23, j) - 11.25 * (2 * t - 1) ** 2;
        const position = pivot
          .clone()
          .addScaledVector(right, 16.54 * size * Math.sin(a))
          .addScaledVector(up, 17.1 * size * (Math.cos(a) - 0.919))
          .addScaledVector(n, rise);
        const w = size * (1.9 + 7.59 * Math.sin(t * Math.PI) ** 0.785) * (1.13 - 0.26 * t);
        return [...position.toArray(), w, 0.423 * w];
      };
      const rows = Array.from({ length: 8 }, (_, l) => path(l / 7));
      const lead =
        q % 5 === 2
          ? [
              vec(...rows[7])
                .sub(vec(...rows[6]))
                .normalize()
                .toArray(),
              up.clone().multiplyScalar(0.7).toArray(),
              { point: 0.893, start: 0.68 },
            ]
          : null;
      const curl = { j, n, axis: dy.clone().multiplyScalar(1 / Math.max(0.04, dy.lengthSq())), pivot };
      s.draw(j <= 31 && i >= 53 && i <= 95 ? "fringe" : "crest", "coil " + q, rows, {
        lead,
        edge: q % 2 ? 1 : -1,
        cup: 0.0005,
        n: 13,
        m: 5,
        back: 2,
        facing: () => n.clone(),
        ink: {
          curl,
          static: true,
          island: true,
          cover: 0.056,
          trim: () => 0.17,
          local: (u, v, b, x, y, z) =>
            tone(y, z, j) +
            0.126 * ease(30, 22, j) * ease(1620, 1583, y) +
            (b
              ? 0.138
              : 0.035 -
                0.086 * bell(u - 0.53, 0.27) +
                0.092 * ease(0.21, 0.51, Math.abs(u - 0.5)) +
                0.026 * (2 * v - 1) ** 2),
        },
      });
    }
  }
  const plan = s.bake([], { floor: 1471 });
  // Keep the rims soft against the fade, while letting the broad surface
  // catch the light. Avoid rows of detached dotted highlights.
  for (const p of s.h.parts)
    if (p.ink.curl) {
      const { n, j } = p.ink.curl;
      const normal = s.h.nor;
      for (let r = 0; r < p.length; r++)
        for (let col = 0; col <= p.m; col++) {
          const a = p.start + r * p.stride + col * 3,
            edge = Math.abs(col / p.m - 0.5);
          const w = 0.47 * (1 - ease(24, 33, j)) + 0.33 * ease(0.15, 0.46, edge);
          vec().fromArray(normal, a).lerp(n, w).normalize().toArray(normal, a);
        }
    }
  // Soften the shelf just above the lined front. Apply the same envelope
  // to all ribbons and the base, and transform the shading normals too.
  const { pos, nor } = s.h;
  const push = (y, z) => -(short ? 4.3 : 8.3) * ease(32, 80, z) * ease(1582, 1608, y) * ease(1658, 1615, y);
  for (let i = 0; i < pos.length; i += 3) {
    const y = pos[i + 1],
      z = pos[i + 2],
      d = push(y, z);
    if (d === 0) continue;
    const dy = (push(y + 0.01, z) - d) * 100,
      dz = (push(y, z + 0.01) - d) * 100;
    const nz = nor[i + 2] / (1 + dz);
    vec(nor[i], nor[i + 1] - dy * nz, nz)
      .normalize()
      .toArray(nor, i);
    pos[i + 2] += d;
  }
  return plan;
}
