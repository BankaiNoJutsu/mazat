import { apply as gathered } from "../plait/wrap.mjs";
import { polish } from "../salon/finish.mjs";
import { paintMap } from "../../../src/detailed/hair/color.js";
import { compact } from "../finish/paint.mjs";
import { replace } from "../finish/export.mjs";
import assert from "node:assert/strict";
import { radial, vec, ease, clamp, bell, mix, lift } from "../salon/comb.mjs";
import { dome } from "../strands/dome.mjs";
import { cover } from "../stack/cover.mjs";

// Find the inside of each turn on the fitted surface. The reflected plane
// and dark lip use this SAME edge. There is no second drawing crossing it.
function edgeField(p, points) {
  const { n, m, start, stride, ink } = p;
  const at = (j, k) => vec().fromArray(points, start + j * stride + k * 3);
  const mid = Array.from({ length: n + 1 }, (_, j) => at(j, 0).lerp(at(j, m), 0.5));
  const tangent = (j) =>
    mid[Math.min(j + 1, n)]
      .clone()
      .sub(mid[Math.max(0, j - 1)])
      .normalize();
  const samples = mid.map((_, j) => {
    const turn = tangent(Math.min(n, j + 1)).sub(tangent(Math.max(j - 1, 0)));
    return clamp(turn.dot(at(j, m).sub(at(j, 0)).normalize()) * ink.side, -1, 1);
  });
  const f = (j) => samples[clamp(j, 0, n)];
  const g = samples.map((_, j) => (f(j - 2) + 4 * f(j - 1) + 6 * f(j) + 4 * f(j + 1) + f(j + 2)) / 16);
  return (v) => {
    const y = clamp(v) * n,
      i = Math.min(n - 1, Math.floor(y));
    return mix(g[i], g[i + 1], y - i);
  };
}
function fold(h, p) {
  const { ink } = p;
  const {
    low,
    thin,
    shade,
    side,
    ridge,
    from = 0.13,
    peak = 0.694,
    to = 1,
    lip = 0.065,
    bias = 0,
    point = 0.105,
  } = ink;
  const width = ink.width ?? (thin ? 0.151 : 0.193);
  const turn = edgeField(p, h.pos);
  const end = p.start + p.stride * p.n;
  const blunt =
    Math.hypot(
      ...vec()
        .fromArray(h.pos, end + p.m * 3)
        .sub(vec().fromArray(h.pos, end))
        .toArray(),
    ) > 2;
  const base = low ? 0.105 : 0;
  const strength = ink.face ?? (thin ? 0.145 : 0.237);
  return {
    rim: ink.rim ?? (low ? 0.69 : thin ? 0.796 : 0.962),
    paint(u, v, under, y, occ) {
      const r = side > 0 ? u : 1 - u;
      const open = ease(0.6, 0.12, occ);
      if (under) return base + bias + 0.183 + 0.043 * ease(0.42, 0.93, v);
      const length = lift(v, from, peak - 0.125, peak, to);
      const lipEnd = blunt ? ease(0.13, 0.65, v) : length;
      const amount = mix(0.31, 1, open);
      const push = turn(v);
      const edge = clamp((width + 0.127 * push) * length + 0.021 + 0.029 * ease(0.41, 1, v), 0.012, 0.45);
      const plane = ease(edge + 0.015, edge - 0.014, r);
      const trough = plane * (0.88 + 0.15 * ease(edge, 0.01, r));
      const light = lift(r, edge + 0.02, edge + 0.108, 0.47, 0.85);
      const taper = lift(v, from + 0.062, peak - 0.087, peak + 0.025, to);
      const crease = taper * bell(r - edge, 0.009 + 0.012 * taper);
      const inner = length * (ease(0.79, 0.997, r) + 0.43 * ease(0.961, 1, r));
      const finish = point * ease(0.695, 0.99, v) * (0.28 + 0.57 * occ);
      const tint =
        shade *
        1.128 *
        (strength * trough * lipEnd +
          lip * inner +
          finish +
          strength * 0.58 * crease * amount -
          0.069 * length * light * open);
      return base + bias + tint + (ink.inset?.(r, v, y) ?? 0);
    },
  };
}
export function paint({ h, crown, shadows, recipe, meta }) {
  const chart = crown.length ? dome(crown, { base: 1450 }) : null;
  for (const p of h.parts) {
    const { ink } = p;
    if (ink.island) continue;
    if (ink.region) {
      ink.facets = fold(h, p);
      ink.cover = ink.low ? 0.143 : 0.128;
      const trim = ink.trim;
      ink.trim = (u, v, y, b) => (trim?.(u, v, y, b) ?? 1) * (0.24 + 0.76 * ease(0.135, 0.57, v));
    }
  }
  const guide = polish(h, recipe, meta.draw ?? (() => {}));
  // Over the back of the skull all raised roots turn into the same
  // volume. Keep light continuous across a surface ownership change.
  for (const p of guide.parts) {
    const { start, ink, length, stride } = p;
    if (ink.island || ink.region === "tail") continue;
    const a = vec(),
      n = vec();
    for (let j = 0; j < length; j++)
      for (let i = start + j * stride; i < start + (j + 1) * stride; i += 3) {
        a.fromArray(h.pos, i);
        const wrap = meta.silk
          ? Math.max(ease(33, -81, a.z) * ease(1491, 1575, a.y), ease(1564, 1635, a.y))
          : ease(33, -81, a.z) * ease(1491, 1575, a.y);
        if (wrap < 0.001) continue;
        n.fromArray(guide.normal, i);
        const up = radial(a);
        n.lerp(up, 0.844 * wrap * ease(-0.54, 0.11, n.dot(up)))
          .normalize()
          .toArray(guide.normal, i);
      }
  }
  for (const p of guide.parts) {
    const { ink, sweep } = p;
    if (ink.island) continue;
    const lifted = ink.region === "tail";
    const base = ink.role === "root";
    p.sweep = (x, y, z, t, w, u, v, under) => {
      const out = sweep(x, y, z, t, w, u, v, under);
      const top = ease(1570, 1658, y);
      const face = ease(1590, 1505, y);
      const wave = lift(y, 1110, 1250, 1460, 1635);
      const train = meta.long && z < -40;
      let d = 1 - out[0] / 154;
      if (!lifted) {
        // Carry the part only as far as the root. A separated upper strand
        // owns its visible side, even when the cap is directly beneath it.
        // A lock that floats free of the foundation owns its lighting and
        // its flow after the root. Stop the projected part there as well.
        const rootShare = ink.raised ? ease(0.53, 0.13, v) : 1;
        const occipital = ease(20, -72, z) * ease(1462, 1571, y) * rootShare;
        if (occipital > 0 && (!under || base)) {
          const shell = 0.005 + 0.165 * ease(1644, 1454, y) - 0.107 * bell(y - 1611, 77);
          d = mix(d, shell, 0.837 * occipital);
          out[1] *= 1 - 0.57 * occipital;
        }
        if (meta.silk) {
          const root = ease(1570, 1631, y) * rootShare;
          d = mix(d, 0.002 + 0.165 * ease(1644, 1454, y) - 0.108 * bell(y - 1611, 77), root);
          out[1] *= 1 - 0.92 * root;
        }
        if (chart && (base || (!under && !ink.low) || (meta.silk && y > 1540))) {
          const mask = base ? 1 : mix(ease(ink.endPart ?? 0.51, 0.04, v), 1, occipital);
          const apply = meta.silk ? Math.max(mask, ease(1554, 1612, y)) : mask;
          if (apply > 0) d += apply * rootShare * chart(x, y, z);
        }
        d -= 0.012 * top + (train ? 0.056 * wave + 0.012 : 0.014 * face);
      }
      if (!under && ink.region && !ink.low && !ink.thin) {
        const gleam = ink.gleam ?? 0;
        if (gleam) {
          const r = ink.side === 1 ? u : 1 - u;
          const a = r - 0.52;
          const at = (ink.level ?? 1581) + 5.2 * a - 3.4 * a * a - 4.4 * Math.abs(x / 115) ** 3;
          // Short facets. Break the reflection at the bevel and stagger
          // the small glint towards the light side on each successive turn.
          const facet =
            lift(r, 0.21, 0.28, 0.59, 0.78) * lift(y, at - 6 + 6 * Math.abs(a), at - 3, at + 1.75, at + 3.18);
          const fleck = lift(r, 0.075, 0.128, 0.15, 0.195) * lift(y, at - 2.8, at - 2, at + 2.6, at + 5.15);
          d -= gleam * (1.74 * facet + 1.44 * fleck);
        }
      }
      out[0] = 154 * (1 - clamp(d, -0.435, 0.846));
      return out;
    };
  }
  if (meta.tucked) {
    const cap = guide.parts[0],
      smooth = cap.sweep;
    gathered(guide, "crest");
    const combed = cap.sweep;
    cap.sweep = (x, y, z, ...args) => {
      const fade = ease(-37, 20, z);
      const rgb = combed(x, y, z, ...args);
      if (fade > 0) rgb[0] = mix(rgb[0], smooth(x, y, z, ...args)[0], fade);
      return rgb;
    };
  }
  if (shadows.length) cover(guide, shadows);
  return guide;
}

// Keep the same soft cap reflection as the matte control from Lab 09,
// with narrow painted glints on selected turns instead of a ring.
const masks = new WeakMap();
export function reflect(raw, guide) {
  if (!masks.has(guide)) {
    const uv = new Float32Array(guide.uv.length);
    const parts = guide.parts.map((p) => ({
      ...p,
      releasePaint: null,
      sweep: (x, y, z, _t, _w, u, v, under) => {
        const amount = p.ink.island ? 0.013 : 0.016 + 0.358 * ease(1584, 1644, y);
        return [255 * (under ? amount * 0.84 : amount), 0, 0];
      },
    }));
    const img = paintMap({ ...guide, parts, uv });
    assert.deepEqual(uv, guide.uv, "Reflection UV mismatch");
    masks.set(guide, compact(img));
  }
  return replace(raw, masks.get(guide), "matte", 1);
}
