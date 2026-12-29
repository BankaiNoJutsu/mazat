import { ease, lift, mix, clamp } from "../salon/comb.mjs";
import { position } from "./project.mjs";

// A pointed overhang can cross more than one receiving lock.
// Read the lower edge from the brush mesh in side elevation, then
// paint its negative shape once across all supports, including their
// inside faces. The heights are in the draft's millimeter space.
function sweep(g, source, { start, end, spread, fade, peak }) {
  const p = g.parts.find((row) => row.name === source);
  const samples = Array.from({ length: 81 }, (_, i) => {
    const v = mix(start, end, i / 80);
    const [x, y, z] = position(g, p, p.ink.side < 0 ? 0.967 : 0.033, v);
    const f = clamp(Math.min((v - start) / (peak - start), (end - v) / (end - peak)));
    const l = mix(f * f, f, 0.45);
    return { x: Math.abs(x), y, t: -z, d: l * spread, a: lift(v, start, start + 0.067, fade, end) };
  });
  const lo = samples[0].t,
    hi = samples.at(-1).t;
  if (samples.some((s, i) => i && s.t < samples[i - 1].t))
    throw Error("A returning tip needs another guide plane: " + source);
  return (x, y, z) => {
    const t = -z;
    if (t < lo || t >= hi) return 0;
    let a = 0,
      b = samples.length - 1;
    while (a + 1 < b) {
      const h = (a + b) >> 1;
      if (samples[h].t <= t) a = h;
      else b = h;
    }
    const u = samples[a],
      v = samples[b],
      r = (t - u.t) / (v.t - u.t);
    const at = (k) => mix(u[k], v[k], r);
    const depth = at("x") - Math.abs(x);
    const height = at("y") - y;
    return (
      at("a") *
      ease(-0.37, 3.5, depth) *
      ease(56, 37, depth) *
      lift(height, -12, -3, at("d") - 0.58, at("d") + 0.58)
    );
  };
}
export function bridge(g, { upper = 15.74, lower = 10.3, solid = 0.367, faint = 0.27, bias = 0.033 } = {}) {
  for (const side of [-1, 1]) {
    const wing = sweep(g, "wing " + side, {
      spread: upper,
      peak: 0.825,
      fade: 0.932,
      end: 0.986,
      start: 0.514,
    });
    const spur = sweep(g, "lower wing " + side, {
      spread: lower,
      peak: 0.776,
      fade: 0.879,
      end: 0.979,
      start: 0.477,
    });
    for (const p of g.parts) {
      const second = p.name === "lower wing " + side;
      if (!second && p.name !== "outer leaf " + side + " 2" && p.name !== "chop " + side + " 3") continue;
      const prior = p.sweep;
      p.sweep = (x, y, z, t, w, u, v, under) => {
        const color = prior(x, y, z, t, w, u, v, under);
        const weight = wing(x, y, z),
          hint = second ? 0 : spur(x, y, z);
        if (Math.max(weight, hint) > 0.0001) {
          const alpha = Math.max(weight, hint);
          const depth = bias - 0.092 * ease(1590, 1490, y) + Math.max(weight * solid, hint * faint) / alpha;
          color[0] = mix(color[0], 154 * (1 - clamp(depth, -0.53, 0.874)), alpha);
        }
        return color;
      };
    }
  }
}
