import { trace } from "./profile.mjs";
import { screen, frame, bounds, raster, position } from "./project.mjs";
import { mix, clamp, ease } from "../salon/comb.mjs";

// Closest texel of the caster in its authored projection. Distance outside
// the shape controls the width of a painted lip on the supporting lock.
// Carry the seed's depth along so tucked ends cannot print on the top lock.
export function expand({ width: w, height: h, front, scale }, limit) {
  const d = new Float32Array(w * h).fill(1e5);
  for (let p = 0; p < d.length; p++) if (front[p] !== -Infinity) d[p] = 0;
  function prop(p, q, cost) {
    const n = d[q] + cost;
    if (d[p] > n) {
      d[p] = n;
      front[p] = front[q];
    }
  }
  const a = 1 / scale,
    b = Math.SQRT2 * a;
  for (let j = 1; j < h - 1; j++)
    for (let k = 1; k < w - 1; k++) {
      const p = j * w + k;
      if (!d[p]) continue;
      prop(p, p - 1, a);
      prop(p, p - w - 1, b);
      prop(p, p - w, a);
      prop(p, p - w + 1, b);
    }
  for (let j = h - 2; j > 0; j--)
    for (let k = w - 2; k > 0; k--) {
      const p = j * w + k;
      if (!d[p]) continue;
      prop(p, p + 1, a);
      prop(p, p + w + 1, b);
      prop(p, p + w, a);
      prop(p, p + w - 1, b);
    }
  for (let i = 0; i < d.length; i++) if (d[i] > limit) front[i] = -1e4;
  return d;
}
function blend(p, k, u, v, w) {
  return mix(mix(p[k], p[k + 1], u), mix(p[k + w], p[k + w + 1], u), v);
}
export function stamp(guide, id, az, pitch, pad = 15, scale = 3.75) {
  const view = frame(az, pitch);
  const g = screen(guide, view);
  const box = bounds(g, id, pad + 3, scale);
  const map = raster(g, box, id);
  const distance = expand(map, pad + 1);
  const { front, left, top, width: w, height: h } = map;
  return function (x, y, z, v, out) {
    const a = (view.right(x, y, z) - left) * scale;
    const b = (top - view.up(x, y, z)) * scale;
    if (a <= 1 || b <= 1 || a >= w - 2 || b >= h - 2) return false;
    const i = a | 0,
      j = b | 0,
      k = j * w + i;
    const e = blend(distance, k, a - i, b - j, w);
    if (e >= pad) return false;
    const gap = blend(front, k, a - i, b - j, w) - view.depth(x, y, z);
    if (gap <= -0.85 || gap >= 54) return false;
    out.e = e;
    out.gap = gap;
    return true;
  };
}
function at(guide, p, u, v) {
  return 1 - p.sweep(...position(guide, p, u, v), 154, 0, u, v, false)[0] / 154;
}
// Estimate just the open paint of the receiving lock. Chromatic accents,
// tone stripes and rim strokes should never be multiplied by another stroke.
export function foundation(guide, p) {
  const n = Math.max(32, p.n * 2);
  const f = Array.from({ length: n + 1 }, (_, j) => {
    const a = Array.from({ length: 13 }, (_, k) => at(guide, p, (k + 0.45) / 13, j / n)).sort(
      (a, b) => a - b,
    );
    return 0.2 * a[2] + 0.31 * a[3] + 0.3 * a[4] + 0.19 * a[6];
  });
  const smooth = f.map(
    (_, j) =>
      (f[Math.max(0, j - 2)] +
        4 * f[Math.max(0, j - 1)] +
        6 * f[j] +
        4 * f[Math.min(n, j + 1)] +
        f[Math.min(n, j + 2)]) *
      0.0625,
  );
  return (v) => {
    const k = Math.min(n - 1, Math.floor(n * v));
    return mix(smooth[k], smooth[k + 1], v * n - k);
  };
}

// The traced edge keeps the painted shape continuous along the lock. Check
// depth again at the actual texel, so a taper that crossed through its
// support by a fraction of a millimeter can't leave a dark spot on top.
export function compile(guide, p, sample, info, side) {
  const { width, reach } = info;
  const edge = trace(guide, p, sample, info, side);
  return (x, y, z, u, v, hit) => {
    if (!edge(u, v, hit) || !sample(x, y, z, v, hit)) return false;
    const gate =
      ease(1.02, 3.81, hit.gap) *
      ease(reach, reach * 0.67, hit.gap) *
      ease(width * 1.7 + 1.6, width * 0.92, hit.e);
    hit.mask *= gate;
    hit.shade *= gate;
    return hit.mask > 0.0001;
  };
}
export function cover(guide, paths, { surface = guide, falloff } = {}) {
  const ids = new Map(guide.parts.map(({ name }, i) => [name, i]));
  const forms = new Map(),
    targets = new Map();
  for (const args of paths) {
    const [source, dst, az, pitch, width, tint, from, hold, turn, to, reach, side] = args;
    if (!ids.has(source) || !ids.has(dst) || source === dst) throw Error("Unknown pair " + args.join(","));
    if (
      Math.abs(side) !== 1 ||
      ![az, pitch, width, tint, from, hold, turn, to, reach].every(Number.isFinite) ||
      width <= 0 ||
      width > 10 ||
      tint <= 0 ||
      tint > 0.68 ||
      from < 0 ||
      hold <= from ||
      turn < hold ||
      to <= turn ||
      to > 1.01 ||
      reach < 5 ||
      reach > 52
    )
      throw Error("Invalid profile " + args.join(","));
    const id = ids.get(source),
      key = id + " " + az + " " + pitch;
    if (!forms.has(key)) forms.set(key, stamp(surface, id, az, pitch));
    const p = guide.parts[ids.get(dst)];
    if (!targets.has(p)) targets.set(p, []);
    const info = { width, tint, from, hold, turn, to, reach };
    const check = compile(surface, p, forms.get(key), info, side);
    const amount = falloff?.(source, dst);
    targets.get(p).push({ check, amount });
  }
  const underlays = [...targets].map(([p, stamps]) => ({ p, stamps, ground: foundation(guide, p) }));
  for (const { p, stamps, ground } of underlays) {
    const sweep = p.sweep,
      hit = {};
    p.sweep = (x, y, z, t, w, u, v, under) => {
      const out = sweep(x, y, z, t, w, u, v, under);
      if (under) return out;
      let weight = 0,
        shadow = 0;
      // A shoulder fit can move the caster and receiver while their UVs stay put.
      // In that case project on the dressed surface, in authoring space.
      const placed = surface !== guide ? position(surface, p, u, v) : null;
      for (const { check, amount } of stamps) {
        if (!(placed ? check(...placed, u, v, hit) : check(x, y, z, u, v, hit))) continue;
        // Free tips can depart from this edge. Erase the lower stroke as
        // before but avoid leaving a dark streak when they move away.
        if (amount) hit.shade *= amount(v);
        // Union the knockouts. Use one shadow even at a three-way junction.
        weight = Math.max(weight, hit.mask);
        shadow = Math.max(shadow, hit.shade);
      }
      if (weight > 0.0001) {
        const d = 1 - out[0] / 154;
        const shade = mix(d, ground(v), weight) + shadow;
        out[0] = 154 * (1 - clamp(shade, -0.539, 0.874));
      }
      return out;
    };
  }
  return { layers: paths.length, targets: targets.size, silhouettes: forms.size };
}
