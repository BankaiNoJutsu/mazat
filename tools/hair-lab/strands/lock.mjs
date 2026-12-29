// A lock has a light-facing spine and two independent edges. Work in the
// unmirrored head frame. The across axis runs from the bevel to the broad
// face. The underside shares the first and last rail with the front.
import {
  guidedTurn,
  salon,
  vec,
  unit,
  clamp,
  ease,
  mix,
  min,
  max,
  abs,
  sin,
  PI,
  path,
} from "../salon/comb.mjs";
import { seatedKeys } from "./seat.mjs";
import { sculpt } from "./edit.mjs";
import { facet } from "./pigment.mjs";
const Z = unit(0, 0, 1);
const aim = (p) => unit(p.x, (p.y - 1552) * ease(1494, 1560, p.y) * 0.84, (p.z + 30) * 0.83);
const value = (a, v) => (typeof a === "function" ? a(v) : a);
const sideOf = (p, s) => vec(p.x * s, p.y, p.z);

// Monotone radii keep a small nib small beside a wide portion. The
// spatial guide can overshoot between keys but a radius must not.
function radii(rows, times, column) {
  const y = rows.map((k) => k[column]);
  const slopes = y.slice(1).map((v, i) => (v - y[i]) / (times[i + 1] - times[i]));
  const d = y.map((v, i) => {
    if (!i) return slopes[0];
    if (i === y.length - 1) return slopes[i - 1];
    const a = slopes[i - 1],
      b = slopes[i];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (t) => {
    let i = 1;
    while (i < y.length - 1 && times[i] < t) i++;
    const step = times[i] - times[i - 1],
      x = clamp((t - times[i - 1]) / step),
      q = 1 - x;
    return mix(y[i - 1], y[i], x * x * (3 - 2 * x)) + step * q * x * (q * d[i - 1] - x * d[i]);
  };
}

// Rows are [x,y,z,half span,depth,roll in radians]. Use the same
// location, twist and width keys as the previous round for A/B studies.
function curve(rows, options) {
  const { rate = 0.62, settle = 0.16, facing = aim, roll = 0 } = options;
  const keys = rows.map(([x, y, z, w, d = w * 0.42, r = 0]) => [x, y, z, w, d, r]);
  if (
    keys.length < 3 ||
    keys.some(([x, y, z, w, d, t]) => !Number.isFinite(x + y + z + w + d + t) || w <= 0 || d <= 0)
  )
    throw Error("Invalid lock curve");
  const spline = path(keys, { rate }),
    samples = guidedTurn(keys, 1, rate, facing, settle);
  const point = (v) => vec(...spline(v));
  const w = radii(keys, spline.times, 3),
    d = radii(keys, spline.times, 4);
  const tangent = (v) =>
    point(v + 0.0005)
      .sub(point(v - 0.0005))
      .normalize();
  const at = (v) => {
    const p = point(v),
      t = tangent(v);
    const across = vec()
      .crossVectors(t, samples(p, v))
      .normalize()
      .applyAxisAngle(t, spline(v)[5] + value(roll, v));
    const n = vec().crossVectors(across, t).normalize();
    // An offset on the inside of a curved stroke will loop if it
    // exceeds the local radius. Ease that edge in before it reverses.
    const lo = clamp(v - 0.027),
      hi = clamp(v + 0.027);
    const bend = tangent(hi)
      .sub(tangent(lo))
      .divideScalar(max(0.02, point(hi).distanceTo(point(lo))));
    const width = max(0.052, w(v)),
      height = max(0.024, min(d(v), width * 0.94));
    return { p, t, across, n, width, height, bend };
  };
  return { keys, at, times: spline.times };
}
const trim = (dist, k) => {
  const u = dist * k;
  if (u <= 0.54) return dist;
  return (dist * (0.54 + 0.365 * (1 - Math.exp(-((u - 0.54) / 0.365))))) / u;
};
function buildSurface(h, name, guide, opt) {
  const {
    edge = 1,
    mirror = 1,
    n = 22,
    m = 7,
    back = 3,
    balance = 0.3,
    shear = 0,
    tip = 0.46,
    facetWidth = 0.31,
    curl = 0,
    cup = 0,
    thin = false,
    zone = "head",
    fixed = false,
    deep = 0.76,
    ink = {},
    bevel = 0.47,
  } = opt;
  const side = edge * mirror;
  const ridge = clamp(Math.round(m * facetWidth), 1, m - 1) / m;
  const turn = (u) => (side > 0 ? u : 1 - u);
  const data = [];
  // Keep row zero and the tip identical under edits. Only interior
  // sampling density changes between the heavy and fine brushes.
  const row = (v) => {
    const index = Math.round(v * n);
    if (!data[index]) {
      const a = guide.at(v);
      const release = ease(0.68, 1, v);
      const sweep = clamp(value(balance, v), -0.5, 0.63) * (0.69 + 0.31 * sin(v * PI)) * (1 - 0.59 * release);
      const cut = a.height * (1 - tip * release);
      const width = a.width;
      const B = edge * a.bend.dot(a.across),
        C = -a.bend.dot(a.n);
      const left = trim(-width * (1 - sweep), B),
        right = trim(width * (1 + sweep), B);
      data[index] = { ...a, L: left, R: right, cut: trim(cut, C * 1.48) };
    }
    return data[index];
  };
  const point = (u, v, backFace) => {
    const a = row(v),
      r = turn(u);
    const q = r <= ridge ? (r - ridge) / ridge : (r - ridge) / (1 - ridge);
    const x = q < 0 ? -q * a.L : q * a.R;
    const l = abs(q);
    const underside = 1 + deep * Math.sqrt(max(0, 1 - q * q));
    // The narrow side turns under in one short bevel. The larger
    // side has an almost planar centre and a softer trailing lip.
    const top =
      q < 0 ? mix(l, l * l, 0.21) : mix(l * l, l, 0.24) + value(curl, v) * sin(PI * l) * sin(v * PI);
    // Cup the wings around a bundle at tight bends. Apply the same
    // offset to the lining so its edge remains watertight.
    const radius = value(cup, v);
    const wrap = radius * x * x * 0.5;
    const shift = value(shear, v) * x;
    const P = a.p
      .clone()
      .addScaledVector(a.across, edge * x)
      .addScaledVector(a.t, shift)
      .addScaledVector(a.n, -a.cut * (backFace ? underside : top) - wrap);
    return sideOf(P, mirror);
  };
  // A continuous guide can still turn sharply between two sampled
  // sections. Check the actual rails that will become triangles against
  // the chord. A negative span would double a lip back over the prior
  // section. Pull only endangered rows toward their guide positions.
  const sections = Array.from({ length: n + 1 }, (_, j) => {
    const v = j / n;
    const center = sideOf(row(v).p, mirror);
    const points = Array.from({ length: m + back + 1 }, (_, i) =>
      point(i <= m ? i / m : 1 - (i - m) / back, v, i > m),
    );
    return { center, points, scale: 1 };
  });
  const chord = vec(),
    rail = vec();
  for (let j = 0; j < n; j++) {
    const a = sections[j],
      b = sections[j + 1];
    chord.subVectors(b.center, a.center);
    const span = chord.lengthSq();
    if (span < 1e-9) throw Error("Overlapping rows in " + name);
    let overlap = 0;
    for (let i = 0; i < m + back; i++) {
      const delta = rail.subVectors(b.points[i], a.points[i]);
      overlap = max(overlap, 1 - delta.dot(chord) / span);
    }
    if (overlap <= 0.866) continue;
    const factor = 0.866 / overlap;
    for (let d = 0; d <= 2; d++) {
      const scale = mix(factor, 1, [0, 0.49, 0.884][d]);
      for (const k of [j - d, j + 1 + d]) {
        if (k > 0 && k < n) sections[k].scale = min(sections[k].scale, scale);
      }
    }
  }
  const surface = (u, v, b) => {
    const { center, points, scale } = sections[Math.round(v * n)];
    const i = b ? m + Math.round((1 - u) * back) : Math.round(m * u);
    return scale < 1 ? points[i].clone().lerp(center, 1 - scale) : points[i];
  };
  const paint = {
    role: thin ? "slip" : "lock",
    static: fixed,
    place: zone,
    rate: thin ? 0.85 : 1.2,
    side,
    ridge,
    thin,
    ...ink,
  };
  paint.facets = facet(paint);
  const part = h.surface(name, m, n, surface, {
    back,
    ink: paint,
    tension: 0.32,
    align: (_p, u, v, b, N) => {
      const a = row(v),
        r = turn(u),
        toward = sideOf(a.n, mirror),
        wide = sideOf(a.across, mirror);
      if (u === 0 || u === 1)
        return toward
          .multiplyScalar(bevel)
          .addScaledVector(wide, edge * (r < 0.5 ? -1 : 1))
          .normalize();
      if (b) return N.lerp(toward.negate(), 0.66);
      const bias = r < ridge ? -0.37 * (1 - r / ridge) : 0.29 * ((r - ridge) / (1 - ridge)) ** 2;
      return N.lerp(toward.addScaledVector(wide, bias * edge).normalize(), thin ? 0.71 : 0.79);
    },
  });
  return part;
}
// Start an extra tip inside a selected face. Use fractions along its
// parent plus millimetre offsets across, out and along the local frame.
// An edit to the primary stroke carries the branch with it.
function release(parent, rows, edge) {
  return rows.map(([v, along, out, move, w, d = w * 0.39, roll = 0]) => {
    const a = parent.guide.at(v);
    const p = a.p
      .clone()
      .addScaledVector(a.across, along * edge)
      .addScaledVector(a.n, out)
      .addScaledVector(a.t, move);
    return [...p.toArray(), w, d, roll];
  });
}
export function brush(name, { rounded = false, edits = {}, contour, rails } = {}) {
  const h = salon(name);
  h.strokes = new Map();
  h.omitted = new Set();
  if (contour) h.contour = contour;
  h.cutLock = (label, rows, options = {}) => {
    // Omit optional accents before allocating geometry or atlas space.
    if (edits[label] === null) {
      h.omitted.add(label);
      return;
    }
    const {
      fine = false,
      edge = 1,
      mirror = 1,
      zone = "head",
      fixed = false,
      ink = {},
      n = fine ? 14 : 22,
      m = fine ? 5 : 7,
      back = fine ? 2 : 3,
      rate = 0.62,
      roll = 0,
      facing = aim,
      settle = 0.16,
    } = options;
    const opt = { ...options, m, n, back, edge, mirror, zone, fixed, thin: fine, rate };
    if (h.strokes.has(label)) throw Error("Repeated lock " + label);
    const drawn = curve(rails?.(label, rows) ?? rows, opt);
    const initial = opt.seat ? curve(seatedKeys(h, drawn, opt), opt) : drawn;
    const edit = Object.hasOwn(edits, label) ? sculpt(initial, edits[label]) : null;
    const guide = edit ? curve(edit.revised, opt) : initial;
    const start = h.faces.length;
    const section = rounded
      ? h.lock(label, guide.keys, {
          edge,
          mirror,
          zone,
          static: fixed,
          kind: fine ? "slip" : "lock",
          ink: { ...ink, facets: null },
          n,
          m,
          back,
          rate,
          roll,
          settle,
          facing: (p, t) => sideOf(facing(sideOf(p, mirror), t), mirror),
        })
      : buildSurface(h, label, guide, opt);
    const info = { section, guide, opt, start, end: h.faces.length, edit };
    h.strokes.set(label, info);
    return info;
  };
  h.release = (label, parent, rows, options = {}) => {
    if (rounded) return null;
    const { mirror, edge, zone, fixed } = parent.opt;
    const keys = release(parent, parent.edit ? parent.edit.child(rows) : rows, edge);
    const child = h.cutLock(label, keys, {
      mirror,
      edge,
      zone,
      fixed,
      fine: true,
      balance: 0.19,
      facing: (_, t) => parent.guide.at(mix(rows[0][0], rows.at(-1)[0], t)).n,
      ...options,
    });
    child.parent = parent.section.el.name;
    return child;
  };
  return h;
}
export const face = (strength) => (p, v) =>
  aim(p)
    .lerp(Z, strength * ease(1645, 1560, p.y))
    .normalize();
export const fixedFront = () => Z;
