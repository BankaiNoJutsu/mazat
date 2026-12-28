import { vec, unit, diff, cross, path, ease, PI, sin, cos, mix, lift } from "../../src/detailed/hair/shape.js";
import { sections } from "./guides.mjs";

// Oriented tube with a folded cuff on each edge. An elastic at the base
// keeps its rig at the head. A second cuff travels with the braided ends.
function binding(h, name, center, rx, rz, length, slope, free) {
  const [x, y, z] = center;
  h.surface(
    name,
    36,
    9,
    (u, v) => {
      const a = 2 * PI * u,
        bevel = 0.76 + 0.24 * lift(v, 0, 0.2, 0.8, 1);
      const l = length * (0.5 - v);
      return vec(
        x + rx * sin(a) * bevel,
        y + l + sin(a) * 1.2 + slope * rz * cos(a) * bevel,
        z - rz * cos(a) * bevel + slope * l,
      );
    },
    {
      closed: true,
      tension: 0.17,
      ink: { role: "band", static: !free, local: true, place: free ? "back" : "head", drape: true },
    },
  );
}
export function grip(h, layout) {
  const {
    pin: [x, y, z],
  } = layout;
  // Sweep the gathered hair underneath both lips of the binding. This
  // soft collar closes the junction in side and underside views and
  // keeps the independently animated lengths inside the band.
  const rise = ease(1473, 1546, y);
  const socket = path([
    [y + 67, z + 64, 49, 33],
    [y + 40, z + 32 + 13 * rise, 52, 39],
    [y + 24, z + 11 + 12 * rise, 39, 30],
    [y + 10, z + 3, 28, 20],
    [y - 6, z - 1, 25, 17],
    [y - 17, z - 4, 24, 16],
    [y - 30, z - 9, 9, 6],
  ]);
  h.surface(
    "gather",
    32,
    17,
    (u, v) => {
      const [b, c, w, d] = socket(v),
        a = PI * 2 * u;
      return vec(x + w * sin(a), b + 0.21 * d * cos(a), c - d * cos(a));
    },
    { closed: true, ink: { role: "grip", static: true, place: "head" } },
  );
  binding(h, "hairband", [x, y - 2, z], 31, 23, 18, 0.21, false);
}

// Group the seven lanes into three. A figure eight projected in the
// section plane makes each bundle pass alternately over and under both
// neighbours. Shade in the phase of the weave rather than on a grid.
export function weave(h, layout) {
  const {
    pin: [x0, y0, z0],
    recipe: r,
  } = layout;
  const L = r.length * 0.78;
  const axis = path(
    [
      [x0, y0 + 8, z0 + 4],
      [1, y0 - 15, z0 - 4],
      [6, y0 - 0.22 * L, z0 - 22],
      [11, y0 - 0.46 * L, z0 - 14],
      [-2, y0 - 0.73 * L, z0 - 14],
      [-12, y0 - L, z0 - 5],
    ],
    { rate: 1 },
  );
  const tPoint = (t) => vec(...axis(t));
  const groups = [
    [0, 1],
    [2, 3, 4],
    [5, 6],
  ];
  for (const [i, g] of groups.entries()) {
    const fullness = g.reduce((sum, k) => sum + sections[k].body, 0) / g.length;
    const phase = (t) => 2 * PI * (i / 3 + 0.085 + r.turns * (0.77 * t + 0.23 * t * t));
    const center = (t) => {
      const p = tPoint(t),
        a = phase(t);
      const girth =
        r.fullness *
        (0.57 + 0.45 * ease(0.02, 0.15, t)) *
        (1 - 0.31 * ease(0.24, 0.98, t)) *
        (1 - 0.45 * ease(0.9, 1, t));
      const tangent = diff(tPoint(t + 0.0005), tPoint(t - 0.0005)).normalize();
      const n = cross(unit(1, 0, 0), tangent);
      const across = cross(tangent, n);
      p.addScaledVector(across, 21.3 * cos(a) * girth).addScaledVector(n, 11.7 * sin(2 * a) * girth);
      return { p, girth, n };
    };
    const frame = (t) => {
      const { p, girth, n } = center(t);
      const dir = diff(center(t + 0.00015).p, center(t - 0.00015).p).normalize();
      const side = cross(dir, n);
      const normal = cross(side, dir);
      const R = girth * (0.77 + 0.23 * fullness);
      return { p, side, normal, R };
    };
    let f;
    // 'plait' is reserved for rigid, pinned braid ornaments in Mazat.
    // These strands and the tassel need the same free-fall weights.
    h.surface(
      "weave " + i,
      12,
      Math.ceil(46 * r.turns),
      (u, v) => {
        if (u === 0) f = frame(v);
        const a = PI * 2 * u;
        return f.p
          .clone()
          .addScaledVector(f.side, 16.7 * f.R * sin(a))
          .addScaledVector(f.normal, 12.4 * f.R * cos(a));
      },
      {
        closed: true,
        reverse: false,
        tension: 0.25,
        ink: { role: "braid", place: "back", seed: i, local: true, phase, drape: true },
      },
    );
  }
  const end = tPoint(1),
    Y = end.y,
    Z = end.z;
  h.surface(
    "tie lining",
    17,
    8,
    (u, v) => {
      const a = PI * 2 * u,
        r = lift(v, 0, 0.27, 0.79, 1);
      return vec(end.x + 14 * sin(a) * r, Y + 11 - 24 * v, Z - 10 * cos(a) * r);
    },
    { closed: true, ink: { role: "braid tie", place: "back", local: true, drape: true } },
  );
  binding(h, "lower tie", end.toArray(), 17.7, 13.9, 14, 0, true);
  for (const [i, group] of groups.entries()) {
    const s = i - 1,
      d = sections[group[0]].wave;
    h.silk(
      "brush " + i,
      [
        [-12 + s * 7, Y + 9, Z + 2, 5, 3, s * 0.4, 0, -1],
        [-12 + s * 8, Y - 4, Z - 1, 7.4, 5.3, s * 0.54, 0, -1],
        [-14 + s * 14, Y - 24, Z - 7 + 4 * s * s, 13.7, 8.8, s * 0.63, 0, -1],
        [-10 + s * 16, Y - 44, Z - 4 + d * 7, 11.2, 7.8, s * 0.64, 0, -1],
        [4 + s * 12, Y - 62 + 6 * s, Z + 8 * d, 6.3, 4.3, s * 0.55, 0, -1],
        [14 + s * 14, Y - 71 + 15 * s, Z + 7 * d, 0.08, 0.07, s * 0.68, 0, -1],
      ],
      { m: 7, n: 23, ink: { role: "fall", seed: i + 2, side: i === 0 ? 1 : -1, place: "back", drape: true } },
    );
  }
}

// Turn each lane of the gather over a padded centre and tuck the tips
// through the eye. The offset of each lane is carried through a spiral
// from the underside at the grip to the visible leading fold.
export function wind(h, layout) {
  const {
    pin: [, y, z],
    high,
    recipe: r,
  } = layout;
  const normal = unit(0.06, mix(-0.05, 0.67, high), -1);
  const right = cross(normal, unit(0, 1, 0)),
    up = cross(right, normal);
  const mid = vec(0, y, z).addScaledVector(normal, 17);
  const size = 1.077 * r.fullness * Math.sqrt(r.length / 357);
  const here = (a, rho, d) =>
    mid
      .clone()
      .addScaledVector(right, cos(a) * rho * size)
      .addScaledVector(up, sin(a) * rho * 0.925 * size)
      .addScaledVector(normal, d * size);
  const at = (angle, v, loft = 0) => {
    const a = angle + (v - 0.5) * r.turns * 1.51;
    const b = PI * (-0.43 + 1.05 * v);
    const radius = 8 + 48 * cos(b) + 3.4 * sin(3 * a + v * 4) + 1.3 * sin(6 * a + v * 7.2);
    const depth = 44 * sin(b) - 15 * ease(0.8, 1, v);
    return here(a, radius + loft * cos(b), depth + loft * sin(b));
  };
  h.surface("coil center", 42, 21, (u, v) => at(2 * PI * u, v), {
    closed: true,
    reverse: true,
    ink: { role: "core", static: true, local: true },
  });
  const weights = sections.map((s) => s.body * (1 + 0.275 * s.wave));
  const total = weights.reduce((a, b) => a + b);
  let angle = 0.4;
  for (const { i, shade } of sections) {
    const step = (weights[i] * 2 * PI) / total,
      start = angle;
    angle += step;
    const loft = [6, 4, 9, 6, 7, 5, 7][i];
    h.surface(
      "coil " + i,
      9,
      30,
      (u, v, back) => {
        const k = v + 0.029 * sin(i + v * 4.22) * sin(v * PI);
        const turn = (u - 0.5) * 1.22 + 0.5 + 0.1 * sin(i + v * 4);
        const depth = lift(v, 0.02, 0.41, 0.64, 1) * loft;
        const bulge = sin(PI * u) ** 0.7;
        const dist = (back ? -6 * bulge : depth * bulge) + 3 * (u - 0.5) - 2;
        return at(start + turn * step, k, dist);
      },
      {
        back: 4,
        reverse: true,
        tension: 0.33,
        ink: { role: "coil", side: shade, seed: i, local: true, static: true },
      },
    );
  }
  // One thin arc drifts above a fold, then tucks into the rosette.
  for (const [i, phase] of [1.82, 4.67].entries()) {
    const rows = Array.from({ length: 11 }, (_, j) => {
      const v = 0.17 + 0.0662 * j,
        a = phase + v * 0.46;
      const raised = lift(v, 0.17, 0.48, 0.52, 0.81);
      const pos = at(a, v, -6 + raised * (i ? 22 : 18));
      const n = diff(pos, mid).normalize();
      return [...pos.toArray(), 0.24 + 2.6 * raised, 0.115 + 1.34 * raised, ...n.toArray()];
    });
    h.silk("loop " + i, rows, { m: 4, n: 25, back: 2, ink: { role: "fly", static: true, place: "head" } });
  }
}
