// Signature accessories are authored in the existing 96.1 mm scalp frame.
// Fitting happens in a second pass once the actual hair mesh is available.
import { Vector3 } from "three";
import { headpieceNames, headpieceColors, earringNames, earringColors, sidedHeadpieces } from "./signature-head-data.js";
import { clipSeat } from "./signature-head-fit.js";

const { PI, cos, sin, atan2, abs, min, max } = Math;
const tau = 2 * PI;
const V = (x, y, z) => new Vector3(x, y, z);
const clamp = (v) => max(0, min(1, v));
const blend = (a, b, t) => a + t * (b - a);
const rgb = (hex) => hex.slice(1).match(/../g).map((v) => parseInt(v, 16));
const sides = (s) => s === "left" ? [1] : s === "right" ? [-1] : [-1, 1];

// Keep a padded brightness ramp per channel. This lets a single skinned draw
// batch carry the shadows in a fold as well as the reflections off its trim.
function atlas(defaults, colors, goggles) {
  const tint = ["primary", "secondary", "tertiary"].map((k, i) => rgb(colors?.[k] ?? defaults[i]));
  tint.push([120, 123, 149]);
  const shade = (k, l) => tint[k].map((v, j) =>
    l <= 1
      ? v * l + max(0, 1 - l) * [5, 6, 14][j]
      : blend(v, [255, 254, 250][j], clamp(l - 1)));
  return (u, v) => {
    if (!goggles || v < 0.5)
      return shade(Math.floor(u * 4), clamp((2 * v - 0.04) / 0.92) * 2);
    const x = (u - 0.5) / 0.43, y = (v - 0.75) / 0.218;
    const t = x + 0.38 * y;
    const rim = x ** 4 + y ** 4 > 0.8;
    const line = (-0.49 < t && t < -0.27) || (-0.21 < t && t < -0.145);
    const gloss = y > 0.24 + 0.11 * x;
    const strength = 0.58 + 0.25 * y + (gloss ? 0.29 : 0) + (line ? 0.45 : 0);
    return shade(2, strength * (rim ? 0.72 : 1));
  };
}

const spot = (k, l = 1) => [(k + 0.5) / 4, 0.02 + 0.23 * l];
const uniform = (n) => (typeof n === "function" ? n : () => n);
const circle = (w, h = w, n = 16) => Array.from({ length: n }, (_, i) =>
  [w * cos(tau * i / n), h * sin(tau * i / n)]);
const diamond = (w, h) => [[w, 0], [0, h], [-w, 0], [0, -h]];
function roundRect(w, h, r, n = 2) {
  const out = [];
  for (let j = 0; j < 4; j++) {
    const cx = (j === 0 || j === 3 ? 1 : -1) * (w * 0.5 - r);
    const cy = (j < 2 ? 1 : -1) * (h * 0.5 - r);
    for (let i = 0; i <= n; i++) {
      const a = (j + i / n) * PI / 2;
      out.push([cx + r * cos(a), cy + r * sin(a)]);
    }
  }
  return out;
}
const offset = (map, x, y, z, angle = 0) => (a, b, c) =>
  map(x + a * cos(angle) - b * sin(angle), y + a * sin(angle) + b * cos(angle), z + c);

// All components use the same palette, real bevels and continuous normals.
// The handedness is reversed along with the surface on the wearer's right.
function tools(surface, frame, mirror, retro) {
  function patch(n, m, color, fn, wrap = false, poles = false, reverse = false) {
    const ink = typeof color === "number" ? () => spot(color) : uniform(color);
    surface(n, m, (u, v, i, j) => {
      const pt = fn(u, v, i, j);
      pt.multiplyScalar(frame.unit);
      pt.y += frame.y;
      pt.z += frame.z;
      return [pt, ...ink(u, v, i, j)];
    }, mirror !== reverse, wrap, poles);
  }
  function stamp(map, shape, depth, channel, bevel = 0.13, lum = 1) {
    // The closed cap and base each have a single pole. Keep the silhouette
    // rounded but leave a distinct rim of reflected light on the upper edge.
    const sections = [
      [0, 0, 0.61], [1 - bevel, 0, 0.57], [1, 0.24, 0.76],
      [1, 0.66, 0.88], [1 - bevel, 1, 1.13], [0, 1, 1],
    ];
    const facet = typeof channel === "function";
    patch(shape.length, sections.length - 1,
      (u, v, i, j) => {
        const [x, y] = shape[i], [r,, l] = sections[j];
        if (facet) return channel(x * r, y * r, j, i);
        const sun = j === 4 ? 0.21 * sin(atan2(y, x) - 0.52) : 0;
        return spot(channel, min(1.98, lum * (l + sun)));
      },
      (u, v, i, j) => {
        const [x, y] = shape[i], [r, z] = sections[j];
        return map(x * r, y * r, depth * z);
      }, true, true);
  }
  function stud(map, x, y, z, r, color, lum = 1) {
    stamp(offset(map, x, y, z), circle(r, r, retro ? 6 : 10), r * 0.78, color, 0.34, lum);
  }
  function wire(map, path, radius, channel, segments, closed = false, lum = 1) {
    const n = retro ? max(5, Math.ceil(segments * 0.66)) : segments;
    const verts = Array.from({ length: n + 1 }, (_, i) => V(...path(i / n)));
    const axes = verts.map((_, i) => {
      const tangent = verts[i < n ? i + 1 : closed ? 1 : n].clone()
        .sub(verts[i > 0 ? i - 1 : closed ? n - 1 : 0]).normalize();
      const side = V(tangent.y, -tangent.x, 0).normalize();
      return [side, tangent.cross(side)];
    });
    patch(retro ? 5 : 7, n,
      (u) => spot(channel, min(1.9, (0.96 - 0.16 * sin(tau * u)) * lum)),
      (u, t, i, j) => {
        const [a, b] = axes[j];
        const pt = verts[j].clone().addScaledVector(a, radius * cos(tau * u)).addScaledVector(b, radius * sin(tau * u));
        return map(pt.x, pt.y, pt.z);
      }, true);
  }
  function ring(map, x, y, z, rx, ry, r, col, n = 16) {
    wire(map, (t) => [x + rx * cos(t * tau), y + ry * sin(t * tau), z], r, col, n, true);
  }
  return { patch, stamp, stud, wire, ring, retro };
}

const gleam = [[1, 0], [0.24, 0.2], [0, 1.3], [-0.24, 0.2], [-1, 0], [-0.24, -0.2], [0, -1.3], [0.24, -0.2]];
function sparkle(t, map, x, y, z, r, k = 2) {
  t.stamp(offset(map, x, y, z), gleam.map(([a, b]) => [a * r, b * r]), 0.6, k, 0.13, 1.65);
}

function earring(t, id, s, rise) {
  // Hang the pendant from the pierced lobe and follow the backward roll of
  // the helix with the two clasps. The ear is slightly higher on Rimor.
  const ear = (x, y, z) => V(s * (90 + 0.84 * x + 0.54 * z), -111 + y + rise, -3 - 0.54 * x + 0.84 * z);
  const { stamp, ring, wire, stud } = t;
  const cuff = (h, w, k, tilt) => {
    // Follow the rim of the helix, with the opening buried on the inner
    // side. The tiny bevels catch the key light even on a small portrait.
    const x = h > 25 ? 19.1 : 20.3;
    const rows = [
      [5.2, -w, 0.48], [7.3, -w, 0.72], [7.9, -w + 0.7, 1.18],
      [7.9, w - 0.7, 1.01], [7.2, w, 1.54], [5.2, w, 1.02], [5.2, -w, 0.44],
    ];
    for (let i = 1; i < rows.length; i++) {
      t.patch(17, 1, (u, v) => spot(k, rows[i][2] * (0.86 + 0.16 * cos((u - 0.29) * 14))),
        (u, v) => {
          const [r, dy] = rows[i + v - 1];
          const a = (u - 0.5) * 5.32;
          return ear(x + r * cos(a) - tilt * dy, h + dy + tilt * r * cos(a), -5.4 - r * sin(a));
        });
    }
  };
  if (id === "cuff") {
    cuff(30.6, 4.5, 0, 0.29);
    cuff(19, 2, 0, -0.045);
    const inset = offset(ear, 20.3, 31, 1.95, 0.27);
    stamp(inset, roundRect(9.8, 4.9, 1.4), 1, 1);
    stamp(offset(inset, 0, 0, 0.88), diamond(1.8, 1.8), 0.78, 2);
    stud(ear, 1, 0, 0, 5, 0);
    stamp(offset(ear, 1, 0, 3.4), diamond(3, 3.6), 1.1, 2);
    return;
  }
  if (id === "constellation") {
    cuff(32, 2.4, 0, 0.31);
    wire(ear, (u) => [1 + 18 * u + 10 * sin(PI * u), 33 * u * u, 1.95 + 1.2 * sin(PI * u)], 0.66, 0, 16);
    for (const [i, x, y, r] of [[0, 1, 0, 4.5], [1, 10, 6, 2.4], [2, 17, 13, 2.1], [3, 21, 26, 2.6]]) {
      stud(ear, x, y, i === 3 ? 1 : -1, r + 0.85, 0);
      stud(ear, x, y, i === 3 ? 3.4 : 0.78 * r, r * 0.8, i % 2 ? 1 : 2);
    }
    sparkle(t, ear, 20.5, 13, 4.8, 4.9, 0);
    return;
  }
  stud(ear, 0, 0, -0.8, 4.85, 0);
  stud(ear, 0, 0, 2.5, 3.3, 1);
  ring(ear, 0, -6, 1, 2.2, 4.5, 1.12, 0, 12);
  const hang = offset(ear, 1, -11, 1, 0.068);
  if (id === "heartDrop") {
    stamp(hang, diamond(2.7, 4.6), 2, 0);
    ring(hang, 0, -6, 0, 1.7, 3.2, 0.9, 0, 10);
    const heart = [
      [13, 0], [14, 4], [13.5, 8], [11, 10.7], [7.5, 11.8],
      [4.5, 11.5], [0, 8.6], [-4.5, 11.5], [-7.5, 11.8],
      [-11, 10.7], [-13.5, 8], [-14, 4], [-13, 0], [-10, -4],
      [0, -13], [10, -4],
    ];
    const mount = offset(hang, 0, -18, -2);
    stamp(mount, heart, 4, 0, 0.08);
    stamp(offset(mount, 0, 0, 3.7), heart.map(([x, y]) => [0.79 * x, 0.79 * y]), 1.8, 1);
    sparkle(t, mount, -6, 4, 5.6, 3.5);
    stud(mount, 6, -2, 5.7, 1.6, 2);
  } else if (id === "prismDrop") {
    // One translucent-looking crystal faceted into four painted planes.
    const crystal = offset(hang, 0, -19, 0);
    const points = [[9, 6], [0, 19], [-9, 6], [0, -22]];
    stamp(crystal, points, 1.8, 0, 0.07);
    stamp(offset(crystal, 0, 0, 1.8), points.map(([x, y]) => [x * 0.81, y * 0.86]),
      5, (x, y, j) => spot(1, j === 5 ? 1.46 : y > 0 && x < 0 ? 1.72 : y < 0 ? 0.5 : 0.86), 0.47);
    stamp(offset(crystal, 7.1, -5.5, 0.8), diamond(3.5, 8.3), 1.9, 2);
    stamp(offset(crystal, -8.1, 7, 0.9), diamond(2.4, 5.6), 1.9, 2);
    sparkle(t, crystal, -2, 3.4, 6.8, 3.4, 0);
  } else if (id === "tassel") {
    stamp(offset(hang, 0, -5, 0), diamond(7.3, 8.2), 2, 0);
    stamp(offset(hang, 0, -5, 2), diamond(5.6, 6.2), 0.8, 2);
    stud(hang, 0, -5, 2.8, 2.5, 0);
    ring(hang, 0, -15, 0, 2.5, 4.6, 1.1, 0, 12);
    for (const i of [-1, 0, 1]) {
      const hair = offset(hang, i * 1.4, -18, i === 0 ? 1.8 : -0.8, 0.13 * i);
      t.patch(10, 9, (u, v) => spot(1, 0.7 + 0.37 * sin(tau * u) ** 2 + 0.2 * v),
        (u, v, ix, j) => {
          const h = clamp((j - 1) / 7);
          const r = j === 0 || j === 9 ? 0 : 2 + (1 - h) ** 1.5 * 2.3;
          return hair(r * cos(tau * u) + 1.7 * sin(h * PI), (h - 1) * (31 - 5 * abs(i)), r * sin(tau * u));
        }, true, true, true);
    }
    stamp(offset(hang, 0, -20, 0), roundRect(10, 6.5, 2), 6, 0);
  }
}

// Circumferential offsets are in millimetres. Bend the clip to the head
// first; the fit pass then measures the locks at this exact patch of scalp.
function clip(t, id, s, { angle, height, scale }) {
  const base = (x, y, z) => {
    const a = angle + scale * x / 120, h = height + scale * y;
    // Let ribbon ends fall freely instead of curling back into the ear.
    const d = 120 + scale * z - 0.0033 * max(h + 14, -27) ** 2;
    return V(s * d * sin(a), h, d * cos(a));
  };
  const { stamp, stud, wire, ring, retro } = t;
  // The spring tongue reaches inside the lock under the decorative face.
  stamp(offset(base, 0, 0, -8), roundRect(25, 5.5, 2), 9, 0, 0.18, 0.48);
  if (id === "crossedPins") {
    for (const [i, tilt] of [[1, -0.53], [0, 0.48]]) {
      const map = offset(base, i ? 1 : -1, i ? -1.8 : 1.8, i ? 0 : 3.4, tilt);
      stamp(map, roundRect(49, 6, 2.7, 3), 3.1, i, 0.15);
      stamp(offset(map, -16.8, 0, 3), roundRect(3.5, 5.8, 1), 0.8, 2);
      stud(map, 18.7, 0, 3, 1.8, 2);
    }
  } else if (id === "orbitClip") {
    const map = offset(base, 0, 0, -0.5, 0.18);
    stamp(map, roundRect(49, 10, 4), 4, 0);
    stamp(offset(map, 0, 0, 3.7), roundRect(43, 3, 1.2), 1, 1);
    stud(map, 0, 0, 3, 11.6, 2);
    stud(map, 0, 0, 10, 9.5, 1);
    const orbit = offset(map, 0, 0, 10, 0.26);
    wire(orbit, (u) => [19 * cos(tau * u), 5.5 * sin(tau * u), -10.3 * sin(tau * u)], 1.4, 2, 30, true);
    sparkle(t, map, -10, 7, 14, 4.7);
    stud(map, 17, 5, 9, 2, 2);
  } else if (id === "sunwing") {
    const map = offset(base, -7, -9, 2, 0.45);
    // A fan of champlevé feathers, each one sweeping further toward the tie.
    for (let i = 0; i < 4; i++) {
      const length = [32, 43, 49, 39][i];
      const leaf = offset(map, 2, 1, 3.2 - i * 0.67, i * 0.44 - 0.44);
      const feather = (t, f) => leaf(
        2 + t * length, t ** 2 * 11 + f * 7.1 * sin(PI * (0.05 + 0.94 * t)) ** 0.83,
        t * 2.4 + 4.2 * sin(PI * t) - 1.6 * f * f,
      );
      for (const [from, to, k, l] of [[-1, -0.7, 0, 0.75], [-0.7, 0, 1, 0.83], [0, 0.69, 1, 1], [0.69, 1, 0, 1.15]]) {
        t.patch(10, 1, spot(k, l), (u, v) => feather(u, blend(from, to, v)));
      }
    }
    ring(map, 0, 0, 7, 12, 12, 1.7, 0, 24);
    stamp(offset(map, 0, 0, 6), diamond(12.9, 15.5), 4, 0);
    stamp(offset(map, 0, 0, 9), diamond(8.3, 10.6), 6, 2, 0.47);
    sparkle(t, map, -2.7, 2.7, 15, 4.4, 1);
    for (const x of [-12, -4]) {
      const len = x === -12 ? 15 : 24;
      wire(base, (u) => [x + 1.3 * u * u, -18 - len * u, 5 + 2 * u], 1, 0, 6);
      stamp(offset(base, x + 1.3, -21 - len, 6), diamond(3.3, 7), 2, 2);
    }
  } else {
    const lace = id === "laceRibbons";
    const bow = offset(base, 0, 0, 4, lace ? -0.15 : 0.18);
    // Model the two rounded, pinched loops as folded silk. A contrasting
    // bias binding runs along each of the tails and the inner pleat.
    for (const sign of [-1, 1]) {
      const map = (u, v, z) => bow(sign * u, v, z);
      const w = lace ? 24 : 31;
      const loop = (u, v) => {
        const a = tau * v, bulge = sin(u * PI), y = cos(a);
        return map(
          2 + (w - 2) * u + 1.8 * cos(a) * u,
          2 + u * (lace ? 4 : 6) + (4 + (lace ? 6 : 10) * u + 1.2 * bulge) * y,
          3 + (2 + 2 * u + 3.2 * bulge) * sin(a) + 1.4 * sin(3 * y) * (1.05 - u),
        );
      };
      t.patch(retro ? 10 : 16, retro ? 6 : 9, (v, u) =>
        spot(0, 0.62 + 0.38 * sin(tau * v) + 0.23 * sin(PI * u) - 0.12 * cos(4 * PI * v)),
        (v, u) => loop(u, v), true, false, sign < 0);
      t.patch(9, 1, 1, (u, v) => {
        const a = 0.34 + 0.05 * v;
        return loop(u, a).lerp(map(u * w, 3, 23), 0.018);
      }, false, false, sign > 0);
      const tail = (u, v) => {
        const x = 2 * u - 1;
        const h = v * (lace ? 58 - sign * 5 : 28 - sign * 3) - 5.4 * (1 - abs(x)) * v ** 6;
        return map(3 + 12 * v + 3.7 * sin(PI * v) + x * ((lace ? 5 : 8) + v),
          -h + 1.7 * x, 1.5 + 4.1 * sin(4.4 * v) + 0.9 * x + v * v * 7);
      };
      for (const [from, to, k] of [[0, 0.1, 1], [0.1, 0.9, 0], [0.9, 1, 1]]) {
        t.patch(k ? 1 : 4, retro ? 7 : 11, (u, v) =>
          spot(k, 0.82 + 0.14 * sin(5.5 * v) + 0.08 * cos(tau * u)),
          (u, v) => tail(blend(from, to, u), v), false, false, sign > 0);
      }
      if (lace) {
        for (const h of [0.67, 0.78]) t.patch(4, 1, 2, (u, v) =>
          tail(u, h + 0.055 * v).lerp(map(13, -36, 30), 0.018), false, false, sign > 0);
      }
    }
    stamp(offset(bow, 0, 0, 3), roundRect(12.5, 15, 3), 8.2, 1);
    stamp(offset(bow, 0, 0, 10.8), lace ? diamond(4.8, 6) : circle(4.7), 3.5, 2, 0.37);
  }
}

// Ellipse of the band through the crown. The cloth version narrows
// behind the ear, while the headset terminates in telescoping slides.
function band(t, phones) {
  const { patch, retro, stud, stamp } = t;
  const end = PI * (phones ? 0.506 : 0.567);
  const arc = (a, d, inset) => V(
    (118 + inset) * sin(a),
    -42 + (143 + inset) * cos(a),
    -6 + (phones ? 17 : 29) * cos(a) + d * (phones ? 1 : 0.37 + 0.63 * cos(a) ** 2),
  );
  const profile = phones ? [
    [-13, -3], [13, -3, 0, 0.67], [14, -1, 0, 0.82], [14, 3, 0, 1],
    [12, 5, 0, 1.23], [9, 5, 0, 0.89], [8, 5, 1, 0.84],
    [-8, 5, 0, 1.04], [-9, 5, 1, 0.84], [-12, 5, 0, 0.89],
    [-14, 3, 0, 1.17], [-14, -1, 0, 0.87], [-13, -3, 0, 0.72],
  ] : [
    [-13, -2], [13, -2, 0, 0.66], [14, 0, 1, 0.76], [13, 3, 1, 0.92],
    [12, 4.1, 2, 1.07], [10.5, 4.9, 1, 0.86], [7, 5.8, 0, 0.92],
    [4.8, 6, 1, 1.2], [-4.8, 6, 1, 1], [-7, 5.8, 1, 1.2],
    [-10.5, 4.9, 0, 0.92], [-12, 4.1, 1, 0.86], [-13, 3, 2, 1.07],
    [-14, 0, 1, 0.92], [-13, -2, 0, 0.86],
  ];
  for (let k = 1; k < profile.length; k++) {
    const [, , col, value] = profile[k];
    patch(retro ? 26 : 42, 1, spot(col, value), (u, v) => {
      const [d, h] = profile[k - 1 + v];
      return arc((2 * u - 1) * end, d, h);
    });
  }
  if (!phones) {
    const trim = (x, y, z) => arc(1.02 - y / 133, -x, z + 6);
    for (const [y, w] of [[-14, 2.8], [0, 6], [14, 2.8]])
      stamp(offset(trim, 0, y, -0.8), diamond(w, w * 1.5), 2.5, 2);
    stud(trim, 0, 0, 1.5, 3.5, 0);
    sparkle(t, trim, 0, 0, 4.6, 2.3);
  }
}
function earcup(t, s) {
  const { patch, retro, stamp, stud, ring } = t;
  const n = retro ? 18 : 30;
  const map = (x, y, z) => V(s * (102 + 0.13 * x + z), -85 + y, -8 - x + 0.13 * z + 0.09 * y);
  const bezel = (r, z, h) => stamp(offset(map, 0, 0, z), circle(r, r, n), h, 0, 0.057);
  // A padded seal, narrow crown and machined hub. Interrupt the enamel
  // ring under the mounting fork and carry the same accent onto the rail.
  const rows = [
    [1, -4], [26, -6, 0, 0.59], [36, -5, 0, 0.69], [40, -1, 0, 0.89],
    [41, 6, 0, 1.08], [40, 12, 0, 0.94], [37, 15, 0, 0.68],
    [39, 15, 0, 0.58], [40, 17, 1, 0.76], [40, 19, 1, 1.09],
    [39, 23, 0, 1.2], [37, 29, 0, 1.05], [34, 32, 0, 1.3],
    [31, 32, 0, 0.9], [30, 31, 0, 0.64], [27, 31, 1, 0.71],
    [25, 33, 1, 1.14], [22, 33, 1, 0.97], [21, 31, 1, 0.72], [1, 31, 0, 1],
  ];
  for (let i = 1; i < rows.length; i++) {
    const [,, k, l] = rows[i];
    patch(n, 1, spot(k, l), (u, v) => {
      const [r, d] = rows[i - 1 + v];
      return map(r * cos(tau * u), r * sin(tau * u), d);
    }, true);
  }
  bezel(20.3, 30.6, 4.6);
  // Five offset columns form a compact waveform, readable at thumbnail size.
  for (const [i, h] of [7, 14, 22, 11, 5].entries())
    stamp(offset(map, 4.9 * (i - 2), 0, 35, -0.12), roundRect(2.9, h, 1), 1, i === 2 ? 2 : 1);
  const slide = offset(map, 0, 46, 10);
  stamp(slide, roundRect(19, 30, 4), 9, 0);
  stamp(offset(slide, 0, 6, 8.6), roundRect(14, 3.6, 1), 0.9, 2);
  for (const sign of [-1, 1]) {
    const pin = offset(map, 30 * sign, 14, 26);
    const bracket = (distance, z) => (u, v) => {
      const a = sign * 1.17 * u, r = 33 + 14 * (1 - u) ** 3 + v * distance;
      return map(r * sin(a), r * cos(a), z - 8 * (1 - u) ** 2);
    };
    patch(13, 1, spot(0, 1.37), bracket(6, 33), false, false, sign < 0);
    for (const edge of [0, 1]) patch(13, 1, spot(0, 0.81),
      (u, v) => bracket(6, 33 - 6 * v)(u, edge), false, false, (sign < 0) !== !!edge);
    stud(pin, 0, 0, 2, 6.3, 0, 1.24);
    stud(pin, 0, 0, 6, 4.5, 2);
    stud(pin, 0, 0, 9, 1.9, 0);
  }
  ring(map, 0, 0, 35.1, 16, 16, 0.63, 0, n);
}

function goggles(t) {
  // Fit the elastic separately from the rigid lens rims. At the back the
  // band can disappear beneath a high bun without crushing the tie.
  const { patch, retro, stamp } = t;
  for (const [lo, hi, h, k, l] of [
    [-13, 13, 0, 0, 0.78], [-14, -11, 2.9, 0, 1.26], [-11, 11, 3.1, 0, 1],
    [11, 14, 2.9, 0, 1.21], [7, 9, 3.4, 1, 0.93],
  ]) patch(retro ? 42 : 72, 1, spot(k, l), (u, v) => {
    const a = (u - 0.5) * tau;
    return V((118 + h) * sin(a), -19 + 13 * cos(a) + blend(lo, hi, v), (130 + h) * cos(a));
  }, true);
  const bridge = (x, y, z) => V(x, -3 + y, 135 + z - 0.009 * x * x);
  stamp(bridge, roundRect(56, 19, 5), 11, 0);
  stamp(offset(bridge, 0, 3, 10), roundRect(43, 5, 2), 3.1, 1);
}

function lens(t, s) {
  const { stamp, stud, retro } = t;
  const map = (x, y, z) => {
    const a = 0.345 + x / 138;
    const radius = z - y * 0.125 - 0.0012 * y * y;
    return V(s * (123 + radius) * sin(a), -10 + y + x * 0.027, (130 + radius) * cos(a));
  };
  const lens = roundRect(66, 45, 15, retro ? 3 : 5);
  stamp(offset(map, 0, 0, -4), roundRect(87, 68, 17), 13, 0);
  stamp(offset(map, 0, 0, 6), roundRect(83, 64, 16), 11, 0, 0.074, 1.27);
  stamp(offset(map, 0, 0, 15.2), roundRect(77, 56, 16, 3), 4.7, 1, 0.057);
  stamp(offset(map, 0, 0, 19.2), roundRect(70, 49, 16, 3), 2.8, 0, 0.057, 0.68);
  stamp(offset(map, 0, 0, 21.6), lens, 3.4,
    (x, y) => [0.5 + s * 0.43 * x / 33, 0.75 + 0.218 * y / 22.5], 0.097);
  for (const h of [-21, 21]) {
    const pin = offset(map, 33, h, 16.4);
    stud(pin, 0, 0, 0, 3.9, 0, 0.74);
    stud(pin, 0, 0, 2.8, 2.7, 3, 1.58);
  }
  stamp(offset(map, 45, 0, 0), roundRect(13, 38, 3), 11, 0, 0.23);
  for (let i = -1; i <= 1; i++)
    stamp(offset(map, 45, i * 7, 10.6), roundRect(8, 3.8, 1.2), 1.5, 1);
  const buckle = (x, y, z) => {
    const a = 1.21 + x / 118;
    return V(s * (118 + z) * sin(a), -19 + 13 * cos(a) + y, (130 + z) * cos(a));
  };
  stamp(buckle, roundRect(24, 33, 4), 6, 3, 0.13, 1.19);
  stamp(offset(buckle, 0, 0, 5.4), roundRect(15, 24, 2), 2.4, 0);
  stamp(offset(buckle, 0, 0, 7.5), roundRect(4, 27, 1), 1.4, 1);
}

export function signatureHead({ scalp, surface, flush, material, p, male }, slot, { id, side, colors, fit }) {
  const ear = slot === "earrings";
  const label = (ear ? earringNames : headpieceNames)[id];
  if (!label) return;
  const defaults = (ear ? earringColors : headpieceColors)[id];
  const glasses = id === "workshopGoggles";
  const unit = scalp.max[0] / 96.1;
  const frame = { unit, y: scalp.max[1] - unit * 72, z: (scalp.min[2] + scalp.max[2]) * 0.5 };
  const mat = material(
    "Mazat · " + label, ear ? 0.00014 : 0.00024, [0.6, 0.54, 0.67],
    atlas(defaults, colors, glasses), glasses ? 256 : 64,
  );
  const kit = (s) => tools(surface, frame, s < 0, p.build === "PS2");
  if (ear) {
    for (const s of sides(side)) earring(kit(s), id, s, male ? 3 : 0);
  } else if (sidedHeadpieces.includes(id)) {
    const anchor = clipSeat(id, fit, p);
    for (const s of sides(side)) clip(kit(s), id, s, anchor);
  } else if (glasses) {
    goggles(kit(1));
    for (const s of [-1, 1]) lens(kit(s), s);
  } else {
    band(kit(1), id === "headphones");
    if (id === "headphones")
      for (const s of [-1, 1]) earcup(kit(s), s);
  }
  flush(mat, true);
}
