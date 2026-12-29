// Hair Lab only. Bake both samples in the existing islands of the exported
// cut. A line drawn at a fold must stay on the same face when its guide
// moves. Angles and widths are local to the lock, in millimetres.
import { validate, stripe, flick } from "./strokes.mjs";
import { paintMap } from "../../../src/detailed/hair/color.js";
import { ambient } from "../../../src/detailed/hair/base/visibility.js";
import { widthSampler } from "../../../src/detailed/hair/cuts/contourMap.js";
import { clamp, mix, abs, bell, ease, lift } from "../salon/comb.mjs";
import { encode } from "fast-png";
import assert from "node:assert/strict";

// Only the wide face takes a reflection. Lining, creases, flyaways and
// flyaway tips have none. Slide the echo in the direction of the turn.
// [along, across, full width fraction, half-height mm, slope mm, strength, echo]
const glints = {
  curve: {
    "center point 1": [0.431, 0.594, 0.525, 3.4, 2, 0.66],
    "center point -1": [0.44, 0.51, 0.45, 2.68, -2.4, 0.44],
    "edge 1 0": [0.55, 0.48, 0.7, 4.6, 3, 0.75],
    "edge 1 1": [0.546, 0.54, 0.613, 3.2, 2.8, 0.69],
    "edge 1 2": [0.555, 0.46, 0.48, 2.85, -3, 0.61],
    "edge -1 0": [0.55, 0.58, 0.49, 2.7, -2, 0.49],
    "corner 1": [0.413, 0.6, 0.43, 2.35, 3, 0.51],
    "cheek crescent 1": [0.388, 0.54, 0.36, 2.3, -5, 0.55, 1],
    "temple bevel -1": [0.4, 0.53, 0.54, 3.4, -5.2, 0.74],
    "outer sweep -1": [0.367, 0.49, 0.43, 3.4, -6, 0.59, 1],
    "center veil": [0.445, 0.43, 0.46, 3.9, 4, 0.52, 1],
  },
  shag: {
    "open sweep": [0.659, 0.56, 0.51, 3.35, -7.5, 0.52],
    "upper sweep": [0.476, 0.528, 0.53, 3.88, -5, 0.745, 1],
    "leading sweep": [0.584, 0.569, 0.627, 4.83, 4.3, 0.854, 1],
    "brow hook": [0.441, 0.487, 0.353, 2.75, 3.5, 0.45],
    "wing -1": [0.53, 0.52, 0.31, 2.55, 3.7, 0.67, 1],
    "wing 1": [0.544, 0.56, 0.4, 3.1, 4.4, 0.56],
    "rear part": [0.6, 0.51, 0.34, 3.9, -8, 0.51, 1],
    "outer leaf 1 1": [0.45, 0.53, 0.48, 4.15, 3, 0.56],
  },
  layers: {
    "left sweep": [0.522, 0.54, 0.53, 5.5, 5, 0.95, 1],
    "line of part": [0.38, 0.61, 0.5, 4, 4, 0.82, 1],
    "temple curl 1": [0.363, 0.6, 0.46, 3.7, -6, 0.9, 1],
    "silk curl -1": [0.335, 0.57, 0.48, 3.92, -5, 0.81],
    "mantle -1": [0.412, 0.63, 0.52, 6, 7, 0.76, 1],
    "outer fall 1": [0.24, 0.55, 0.35, 5.3, -3, 0.65],
  },
  tails: {
    "center fall": [0.506, 0.54, 0.6, 4.85, -3, 0.93, 1],
    "left panel": [0.497, 0.56, 0.49, 4, -4, 0.78],
    "cheek wing -1": [0.415, 0.59, 0.49, 4.5, 3.2, 0.91, 1],
    "high petal 1": [0.38, 0.56, 0.35, 3.77, -4, 0.85],
    "ribbon arc 5 1": [0.27, 0.61, 0.52, 6.1, 7, 0.87, 1],
    "ribbon arc 2 -1": [0.213, 0.55, 0.42, 6.6, 5, 0.86, 1],
    "ribbon arc 3 1": [0.225, 0.51, 0.32, 5, 4, 0.75],
    "ribbon curl -1": [0.245, 0.53, 0.52, 6.4, -7, 0.8, 1],
  },
};
function mark(spec, h) {
  if (!spec) return () => 0;
  const [v0, x, w, t, s, peak, echo] = spec;
  return (r, v) => {
    const a = (r - x) / w;
    if (a < -0.56 || a > 0.83) return 0;
    const y = (v - v0) * h - s * a;
    const rise = 1.32 * abs(a - 0.16) - 0.18;
    const top = ease(-1.08, -0.72, y / t + 0.34 * a);
    const end = ease(0.93, 0.49, y / t + rise);
    const main = lift(a, -0.51, -0.43, 0.235, 0.506) * top * end;
    const small = echo ? lift(a, 0.54, 0.61, 0.724, 0.79) * lift(y / t, -0.95, -0.65, -0.23, 0.3) * 0.71 : 0;
    return peak * (main + small);
  };
}
const isRibbon = (p) => p.name.startsWith("ribbon ");
export function finishBrush(guide, chart) {
  const vis = ambient(guide, 35).blocked;
  const cut = guide.recipe.finish;
  validate(cut, guide.parts);
  const lightBook = glints[cut];
  const controls = new Map();
  for (const [label, s] of Object.entries(lightBook)) {
    assert.ok(
      guide.parts.some((p) => p.name === label),
      "No lock called " + label,
    );
    assert.ok(
      s.slice(0, 3).every((v) => v > 0 && v < 1) && s[3] > 0 && s[5] > 0 && s[5] <= 1,
      "Invalid reflection",
    );
  }
  for (const p of guide.parts) {
    const { ink, sweep } = p;
    const covered = widthSampler(p, vis);
    const face = ink.facets && !ink.thin;
    const side = ink.side ?? 1;
    const first = ink.from ?? 0.105,
      last = ink.to ?? 0.986,
      high = ink.peak ?? 0.68;
    const lip = ink.ridge ?? 0.245;
    const hit = mark(lightBook[p.name], p.height);
    const accentDye = stripe(cut, p);
    const planeStroke = flick(cut, p);
    const sheet = ink.role === "sheet";
    const band = ink.island;
    const fall = ink.place === "back" || isRibbon(p);
    const outer = face || sheet || ink.role === "lock";
    // Each pixel is painted in the normal hair colour pipeline. Alpha,
    // line width, bounce light and height ramp remain unchanged.
    p.sweep = (x, y, z, t, w, u, v, under) => {
      const out = sweep(x, y, z, t, w, u, v, under);
      if (band) return out;
      const amount = covered(u, v, under);
      const open = ease(0.64, 0.12, amount);
      const crown = ease(1580, 1651, y);
      const r = side > 0 ? u : 1 - u;
      if (accentDye) out[4] = accentDye(r, v);
      let d = 1 - out[0] / 154;
      const middle = ease(1630, 1536, y);
      // Keep the crown quiet. Stronger plane changes belong to the
      // sculpted sections and the negative space below the jaw.
      d += 0.028 * crown + 0.013 * (1 - open) * (1 - crown);
      if (outer && !under) {
        const q = lift(v, first, high - 0.09, high, last);
        const s = lip * (0.45 + 0.55 * q);
        const flat = lift(v, first + 0.075, high - 0.18, high - 0.052, last - 0.025);
        const shade = face ? 0.158 : 0.051;
        const plane =
          flat * (ease(s + 0.019, s - 0.018, r) - 0.32 * ease(s + 0.02, s + 0.1, r) * ease(0.91, 0.53, r));
        const k = mix(middle, 1, fall ? 0.82 : 0.12);
        const depth = 0.663 + 0.337 * open;
        // The shadow and bright lip meet on a single tapered contour.
        // Never cross over the crest with unrelated engraved strokes.
        const accent = face ? 0.113 * bell(r - s, 0.012 + 0.016 * flat) * flat * flat : 0;
        const bright = face ? 0.061 * bell(r - s - 0.061, 0.034) * flat : 0;
        d += k * ((shade * plane + accent) * depth - bright * open);
        if (fall)
          d -= 0.076 * lift(v, 0.3, 0.58, 0.76, 0.915) * ease(0.28, 0.48, r) * ease(0.96, 0.76, r) * open;
      }
      if (under) d += 0.055 * middle;
      // High roots and the cap share a single pigment field. Occlusion
      // right where a lock leaves the cap would draw a dark ring on top.
      if (y > 1559 && !ink.grade && !isRibbon(p) && !ink.thin) {
        const highRoot = ease(1559, 1623, y);
        const flow = chart(x, y, z);
        const shade =
          0.021 +
          0.161 * ease(1644, 1454, y) -
          0.103 * bell(y - 1611, 77) +
          flow * (cut === "shag" ? 1.45 : 1.39);
        d = mix(d, shade, highRoot * 0.986);
      }
      if (!under && planeStroke) d += planeStroke(r, v) * (0.81 + 0.19 * open);
      if (cut === "shag" || cut === "tails") {
        d -=
          (cut === "shag" ? 0.159 : 0.081) * ease(1594, 1490, y) * ease(1420, 1474, y) * (0.6 + 0.4 * open);
      }
      out[0] = 154 * (1 - clamp(d, -0.36, 0.84));
      return out;
    };
    controls.set(p, (satin, gain, x, y, z, u, v, under) => {
      if (band) return 0.015;
      if (under || ink.role === "liner") return (0.01 + 0.338 * ease(1584, 1642, y)) / gain;
      const open = ease(0.51, 0.06, covered(u, v, under));
      const r = side > 0 ? u : 1 - u;
      const crown = ease(1580, 1640, y);
      const upper = 0.012 + 0.346 * crown;
      const satinLobe = 0.044 * bell(y - 1586, 25) * ease(-90, 85, z);
      return clamp(
        (upper * mix(0.78 + 0.22 * open, 0.973, ease(1528, 1595, y))) / gain +
          (satin ? hit(r, v) * (0.28 + 0.72 * open) + satinLobe / gain : 0),
      );
    });
  }
  // The lab uses the same unwrap for the reflection as for albedo,
  // including the circular crown and the gutters. This prevents a
  // reflection on the lining or on a neighbouring lock.
  return function mask(satin, gain) {
    const uv = new Float32Array(guide.uv.length);
    const parts = guide.parts.map((p) => {
      const field = controls.get(p);
      return {
        ...p,
        releasePaint: null,
        sweep: (x, y, z, _t, _w, u, v, b) => [255 * field(satin, gain, x, y, z, u, v, b), 0, 0],
      };
    });
    const tex = paintMap({ ...guide, parts, uv });
    assert.deepEqual(uv, guide.uv, "UV layout mismatch");
    return compact(tex);
  };
}
export function compact({ tone, width, height }) {
  const w = width >> 1,
    h = height >> 1;
  const data = new Uint8Array(w * h);
  // Average in linear light, then encode sRGB as required for MToon's
  // rim texture. Keep the albedo atlas at its original resolution.
  const table = Uint8Array.from({ length: 1021 }, (_, i) => {
    const a = i / 1020;
    return Math.round(255 * (a <= 0.0031308 ? a * 12.92 : 1.055 * Math.pow(a, 1 / 2.4) - 0.055));
  });
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const off = 2 * j * width + 2 * i;
      data[j * w + i] = table[tone[off] + tone[off + 1] + tone[off + width] + tone[off + width + 1]];
    }
  return encode({ width: w, height: h, channels: 1, depth: 8, data });
}
