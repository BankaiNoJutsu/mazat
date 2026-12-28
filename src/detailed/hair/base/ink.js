// Procedural cel atlas in sRGB. A single sampler works on ordinary MToon 1.0.
// Each lock chooses a painted column. Its guide controls where those shapes
// fall on the head, keeping the light break aligned from part to temple.
import { encode, decode, convertIndexedToRgb } from "fast-png";
import { mix, fade, noise, clamp } from "./curves.js";
const W = 2048,
  H = 1024,
  C = 16;
export const atlasWidth = W;
let plate = null;
export function paintU(x, bank) {
  return (bank + mix(0.035, 0.965, clamp(x))) / C;
}
export const rgb = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .map((c) => parseInt(c, 16));
export function pigment(hex) {
  const c = rgb(hex),
    v = (c[0] + 2 * c[1] + c[2]) / 4,
    t = fade(15, 196, v);
  // Keep the swatch recognisable even under a warm key. On very saturated
  // colours reserve a little dynamic range so the cel edge can still read.
  const dark = 1 - fade(14, 112, v),
    white = fade(200, 246, v);
  const soften = 0.024 + 0.166 * fade(54, 159, Math.max(...c) - Math.min(...c));
  const main = c.map((x, k) =>
    clamp(
      mix(x, Math.max(83, v), soften) +
        [17, 22, 27][k] * dark +
        [-3, -3, -3][k] * t +
        [-14, -10, -2][k] * white +
        [1, 2, 4][k],
      0,
      255,
    ),
  );
  const ink = main.map((x, k) =>
    clamp(x * ([0.315, 0.266, 0.431][k] + t * 0.171) + [1, 2, 8][k] + white * [2, 13, 18][k], 6, 255),
  );
  const sheen = main.map((x, k) =>
    clamp(x + ([54, 55, 63][k] + [2, 1, 3][k] * t) * (1 - 0.51 * fade(181, 250, x)) + (v - x) * 0.125, 0, 255),
  );
  const edge = main.map((x, k) => clamp(x * (0.23 + t * 0.219) + [4, 4, 10][k] + white * [12, 15, 23][k], 4, 255));
  return { v, t, main, ink, sheen, edge };
}
export function master() {
  if (plate) return plate;
  const map = new Uint8Array(W * H);
  // Glints are drawn once in section space. They have long tails and
  // clipped tips on the outside, tiny broken flakes on the leading edge.
  const strokes = [
    [
      [0.06, 0.26, 0.325, 0.345, 0.03],
      [0.33, 0.91, 0.342, 0.354, 0.02],
    ],
    [
      [0.29, 0.79, 0.317, 0.342, 0.033],
      [0.84, 0.94, 0.345, 0.353, 0.018],
    ],
    [[0.04, 0.88, 0.324, 0.359, 0.048]],
    [
      [0.08, 0.38, 0.34, 0.324, 0.017],
      [0.46, 0.67, 0.318, 0.323, 0.03],
      [0.69, 0.86, 0.317, 0.324, 0.008],
    ],
    [
      [0.04, 0.37, 0.337, 0.316, 0.03],
      [0.32, 0.91, 0.324, 0.332, 0.043],
    ],
    [
      [0.21, 0.6, 0.329, 0.332, 0.03],
      [0.65, 0.88, 0.346, 0.352, 0.022],
    ],
    [
      [0.08, 0.18, 0.316, 0.323, 0.022],
      [0.24, 0.84, 0.331, 0.31, 0.031],
    ],
    [],
    [[0.11, 0.81, 0.325, 0.345, 0.026]],
    [],
    [[0.16, 0.75, 0.326, 0.346, 0.034]],
    [
      [0.15, 0.34, 0.355, 0.339, 0.013],
      [0.4, 0.82, 0.332, 0.332, 0.015],
    ],
  ];
  function glint(k, x) {
    const data = strokes[k] || [];
    let strength = 0,
      lo = 0,
      hi = 0;
    for (const [a, b, y, z, w] of data) {
      if (x < a || x > b) continue;
      const t = (x - a) / (b - a);
      const r = 1 - Math.abs(t - 0.58) * 1.52;
      const curve = mix(y, z, t) + 0.012 * Math.sin(Math.PI * t);
      const drop = clamp(1 - Math.abs(t - 0.71) / 0.105);
      const s = fade(0, 0.12, t) * fade(0.995, 0.95, t);
      lo = curve - w * (0.47 * r + 0.11 * fade(0.69, 0.27, t));
      hi = curve + w * (0.35 + 0.45 * r - 0.4 * drop) * r * s;
      strength = 0.22 + 0.29 * noise(k, 21) + 0.043 * r;
    }
    return { lo, hi, strength };
  }
  // Sample at the centre to leave mip gutters across every atlas island.
  for (let i = 0; i < W; i++) {
    const k = Math.floor((i * C) / W),
      random = (n) => noise(k + 83, n);
    const flip = k % 2,
      soft = k >= 8 && k < 12;
    let x = clamp((((((i + 0.5) * C) / W) % 1) - 0.035) / 0.93);
    if (flip) x = 1 - x;
    const a = random(0),
      b = random(1),
      c = random(2),
      d = random(3);
    const radius = clamp(1 - Math.abs(x - (0.45 + 0.16 * (b - 0.5))) / (0.37 + 0.12 * a));
    const slice = clamp((x - 0.07) * 5) * clamp((0.94 - x) * 5);
    const stroke = glint(k, x);
    const fleckX = 0.17 + random(31) * 0.64;
    const shoulder = 0.185 + 0.096 * d;
    for (let j = 0; j < H; j++) {
      const y = (j + 0.5) / H,
        tip = fade(0.6, 0.99, y);
      const shell = clamp(Math.sin(y * Math.PI), 0, 1);
      const bend = 0.5 - y;
      const left = 0.04 + 0.033 * c + 0.093 * bend * bend + 0.064 * tip;
      const right = 0.962 - 0.022 * d - 0.08 * (1 - shell) - 0.065 * tip;
      const fork = left + Math.max(0, y - 0.49) * (0.18 + 0.25 * a);
      const wedge = right - Math.max(0, 0.3 - y) * (0.38 + 0.45 * d);
      const margin = Math.min(x - left, right - x);
      // Suppress etched lines on the small secondaries.
      let shade = 0.01 + 0.08 * (1 - a) + 0.08 * tip + 0.235 * (1 - fade(0.01, 0.3, y));
      shade += 0.06 * (1 - fade(0.0, 0.195, margin));
      if (x < fork || x > wedge) shade += soft ? 0.119 : 0.193;
      if (margin < -0.04) shade += 0.047;
      if (x < 0.031 || x > 0.963) shade += 0.125;
      if (!soft && k < 12) {
        // Two pressure strokes enter from the root or tip and disappear on the lit plane.
        const tail = x - (0.16 + 0.34 * b) * (1.025 - y) ** 0.72 - 0.055;
        if (y > 0.52 + 0.14 * b && tail > 0 && tail < (y - 0.52 - 0.14 * b) * 0.095) shade += 0.34;
        const slit = wedge - x - (0.017 + c * 0.072) - 0.045 * y;
        if (y < shoulder && slit > 0 && slit < (shoulder - y) * 0.15) shade += 0.42;
        if (x > 0.78 + 0.09 * b - 0.12 * y && x < 0.837 + 0.09 * b - 0.22 * y && y < 0.32) shade += 0.15;
      }
      // Broad, stepped falloffs leave long uninterrupted planes.
      if (y > 0.36 + 0.34 * x && (x < 0.18 + y * 0.07 || x > 0.92 - 0.09 * tip)) shade += 0.085;
      // Shadow deliberately occupies just one side of a blade. Other sections
      // end in a graphic sweep or a long negative taper entering from the tip.
      if (k % 4 === 1 || k === 6) {
        const q = 0.224 + 0.111 * a + 0.09 * Math.sin(3 * y);
        if (x < q) shade += 0.117 * fade(0, 0.33, y);
        if (x < q + 0.054 && x > q + 0.014 && y > 0.51 + 0.17 * d) shade += 0.11;
      }
      if (k === 3 || k === 10 || k === 12) {
        if (x > 0.97 - y * 0.27) shade += 0.16;
        if (x > 0.91 - 0.26 * y && x < 0.94 - 0.27 * y && y > 0.55) shade += 0.16;
      }
      if (k === 0 || k === 4 || k === 11) {
        const t = 0.31 + 0.44 * y;
        if (x > t && x < t + 0.024 * (1 - y * 1.56) && y < 0.59) shade += 0.31 * (1 - y);
      }
      if (k === 2 || k === 0 || k === 5 || k === 10) {
        if (y > 0.66 + 0.11 * (1 - x) && x > 0.75 * (1.22 - y)) shade += 0.07;
        if (x < 0.14 + 0.12 * tip && x > 0.1 + 0.066 * tip) shade += 0.16;
      }
      if (y < 0.13 - 0.07 * x) shade += 0.13;
      if (k === 7 || k === 9 || k === 12) shade += 0.061;
      let light = 0;
      if (k < 12 && k !== 7 && k !== 9) {
        const wash = 0.12 * slice * clamp(1 - Math.abs(y - 0.34) / 0.094);
        light += wash;
        if (y > stroke.lo && y < stroke.hi) light += 0.42 * stroke.strength;
        const fleck = x - fleckX - (y - 0.3) * 1.05;
        if (k % 3 === 0 && Math.abs(fleck) < 0.034 && Math.abs(y - 0.299) < 0.007 * (1 - Math.abs(fleck / 0.034)))
          light += 0.54;
        if (
          (k === 1 || k === 4 || k === 6) &&
          Math.abs(y - 0.383 + 0.055 * (x - 0.45)) < 0.0028 &&
          x > 0.53 &&
          x < 0.67
        )
          light += 0.34;
        if (y > 0.215 && y < 0.64 && x > 0.745 + 0.08 * y && x < 0.751 + 0.08 * y + 0.009 * shell)
          light += 0.11 * fade(0, 0.11, Math.min(y - 0.215, 0.64 - y));
      } else if (k === 13) light = 0.042 * radius;
      if (k === 14) shade += 0.215;
      if (k === 15) shade += 0.54;
      const val = light - shade + 0.03;
      map[j * W + i] = Math.round(128 + 127 * clamp(val, -1, 1));
    }
  }
  plate = map;
  return map;
}
// Interpolate two lit palettes *after* the cel ramps, so the ink, bounce
// and glints follow the dye. The exported VRM retains a single colour image.
export function dipDye(a, b, t) {
  const u = Math.round(256 * t),
    v = 256 - u;
  const rb = (((a & 0xff00ff) * v + (b & 0xff00ff) * u + 0x800080) >>> 8) & 0xff00ff;
  const g = (((a & 0xff00) * v + (b & 0xff00) * u + 0x8000) >>> 8) & 0xff00;
  return rb | g | 0xff000000;
}
export function fadeRamp(t, reach = 0.5) {
  const start = 0.87 - 0.77 * reach,
    end = Math.min(1, start + 0.29 + reach * 0.18);
  return fade(start, end, t);
}
export function atlas(hex, strength = 1, shine = 1, tips, reach, paint = pigment) {
  const { main, ink, sheen, t: lightness } = paint(hex),
    mask = master();
  // Spread a slight reflected hue over the lower lengths. The choice of colour
  // remains dominant even in dark swatches. No view-dependent matcap is needed.
  const lut = new Uint32Array(256 * 72);
  for (let v = 0; v < 256; v++) {
    let t = (v - 128) / 127;
    const col = t < 0 ? ink : sheen;
    for (let i = 0; i < 72; i++) {
      const d = i / 71,
        reflection = fade(0.52, 0.97, d);
      const cool = 0.72 - 0.25 * lightness;
      const lit = 0.12 + 0.86 * Math.cos((d - 0.33) * 4.22);
      const bias = [
        lit * 7 + reflection * (3 - lightness * 5),
        lit * 6 + reflection * 1,
        lit * 4 + reflection * 12 * cool,
      ];
      const [r, g, b] = main.map((x, j) =>
        Math.round(clamp(mix(x, col[j], Math.abs(t) * (t < 0 ? strength : shine)) + bias[j], 0, 255)),
      );
      lut[i * 256 + v] = r | (g << 8) | (b << 16) | 0xff000000;
    }
  }
  if (tips && tips !== hex) {
    const tint = paint(tips);
    for (let i = 0; i < 72; i++) {
      const d = i / 71,
        r = fadeRamp((d - 0.04) / 0.81, reach);
      if (!r) continue;
      for (let v = 0; v < 256; v++) {
        const a = i * 256 + v,
          t = (v - 128) / 127,
          col = t < 0 ? tint.ink : tint.sheen;
        const [b, c, e] = tint.main.map((x, j) =>
          Math.round(clamp(mix(x, col[j], Math.abs(t) * (t < 0 ? strength : shine)), 0, 255)),
        );
        lut[a] = dipDye(lut[a], b | (c << 8) | (e << 16) | 0xff000000, r);
      }
    }
  }
  const data = new Uint32Array(W * H);
  for (let y = 0; y < H; y++) {
    const offset = Math.floor((y / H) * 72) * 256;
    for (let i = y * W; i < (y + 1) * W; i++) data[i] = lut[mask[i] + offset];
  }
  return { data: new Uint8Array(data.buffer), channels: 4, width: W, height: H };
}
export function image(bytes) {
  const o = decode(bytes);
  if (o.palette) {
    o.data = convertIndexedToRgb(o);
    o.channels = o.data.length / (o.width * o.height);
  }
  if (o.channels === 4) return o;
  const rgba = new Uint8Array(o.width * o.height * 4);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += o.channels) {
    rgba[i] = o.data[j];
    rgba[i + 1] = o.data[j + 1];
    rgba[i + 2] = o.data[j + 2];
    rgba[i + 3] = 255;
  }
  return { width: o.width, height: o.height, channels: 4, data: rgba };
}
export const png = (im) => encode(im, { zlib: { level: 3 } });
export function dye(pic, c, type) {
  const { width, height } = pic,
    data = pic.data.slice();
  for (let i = 0; i < data.length; i += 4) {
    const v = type === "brow" ? 1 : 0.84 + (0.16 * Math.max(data[i], data[i + 1], data[i + 2])) / 255;
    for (let k = 0; k < 3; k++) data[i + k] = Math.round(c[k] * v);
  }
  return { data, width, height, channels: 4 };
}
