import { traits } from "./traits.js";

// Dimensions in the same scalp frame (mm) as the other face gear. A single
// closed contour per eye drives the inner bevel, the rolled lip and the lens.
const { PI, cos, sin, hypot, abs, min, max, floor, exp } = Math;
const tau = PI * 2;
const clamp = (t) => min(1, max(0, t));
const blend = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((c, i) => blend(c, b[i], clamp(t)));
const tint = (a, t) => a.map((c) => clamp((c * t) / 255) * 255);
const soft = (t, w) => exp(-((t / w) ** 2));
const cubic = (a, b, c, d, t) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;

// Start at the inside corner and follow the bottom edge outwards.
// Keep the hinge position distinct from the upturned tips of the brow.
const shapes = {
  round: { oval: [42.25, -3.4, 30.8, 29.8], width: 2.15, depth: 1.32, hinge: [74, 4], inner: [12, 4], alpha: 0.105 },
  acetate: {
    path: [
      [11, 6],
      [11, -13, 18, -30, 40, -30],
      [61, -30, 71, -22, 74, 3],
      [77, 17, 71, 19, 60, 20],
      [48, 22, 37, 22, 25, 19],
      [14, 16, 11, 14, 11, 6],
    ],
    width: 4.4,
    depth: 2.6,
    hinge: [77, 10],
    inner: [12, 6],
    alpha: 0.11,
  },
  slim: {
    path: [
      [10, 5],
      [11, -13, 11, -19, 21, -19],
      [37, -20, 51, -20, 64, -17],
      [72, -15, 73, -11, 75, 6],
      [76, 12, 73, 13, 67, 13],
      [54, 13, 26, 13, 16, 12],
      [11, 12, 10, 10, 10, 5],
    ],
    width: 2.55,
    depth: 1.7,
    hinge: [76, 7],
    inner: [10, 5],
    alpha: 0.095,
  },
  catEye: {
    path: [
      [10, 2],
      [10, -14, 23, -25, 39, -25],
      [60, -25, 70, -13, 76, 5],
      [79, 14, 80, 18, 79, 19],
      [78, 21, 67, 20, 58, 19],
      [44, 18, 30, 14, 21, 11],
      [14, 9, 10, 6, 10, 2],
    ],
    width: 3.4,
    depth: 2.3,
    hinge: [79, 12],
    inner: [11, 4],
    alpha: 0.105,
  },
  rimless: {
    path: [
      [9, 1],
      [9, -10, 11, -13, 17, -18],
      [26, -25, 41, -26, 58, -24],
      [65, -23, 74, -16, 75, -10],
      [76, -4, 76, 7, 75, 12],
      [73, 18, 68, 19, 62, 19],
      [46, 19, 31, 17, 22, 14],
      [12, 11, 9, 8, 9, 1],
    ],
    width: 0.86,
    depth: 0.95,
    hinge: [74, 8],
    inner: [12, 4],
    alpha: 0.125,
  },
  readers: {
    path: [
      [11, -16],
      [16, -29, 25, -37, 40, -37],
      [58, -37, 67, -30, 71, -15],
      [72, -12, 71, -11, 69, -11],
      [48, -12, 32, -12, 14, -11],
      [10, -11, 10, -13, 11, -16],
    ],
    width: 2.1,
    depth: 1.55,
    hinge: [72, -12],
    inner: [12, -15],
    alpha: 0.1,
  },
  aviators: {
    path: [
      [9, 4],
      [9, -11, 30, -35, 52, -35],
      [68, -35, 77, -23, 77, -7],
      [77, 13, 71, 20, 59, 21],
      [44, 22, 24, 20, 16, 15],
      [11, 12, 9, 9, 9, 4],
    ],
    width: 2.25,
    depth: 1.55,
    hinge: [77, 8],
    inner: [10, 3],
    alpha: 0.87,
  },
  oval: { oval: [43, -5, 32.7, 16.5, 6.1], width: 3, depth: 2.25, hinge: [76, 4], inner: [10, -5], alpha: 0.91 },
  monocle: { oval: [42, -3.4, 30.25, 30.25], width: 3.25, depth: 1.94, alpha: 0.21 },
};
function boundary(shape) {
  if (shape.oval) {
    const [x, y, w, h, rise = 0] = shape.oval;
    return (t) => [x - w * cos(tau * t), y - h * sin(tau * t) - rise * cos(tau * t)];
  }
  const [start, ...arcs] = shape.path;
  return (t) => {
    const k = (t - floor(t)) * arcs.length,
      i = floor(k),
      v = k - i;
    const [x, y] = i ? arcs[i - 1].slice(4) : start;
    const [a, b, c, d, e, f] = arcs[i];
    return [cubic(x, a, c, e, v), cubic(y, b, d, f, v)];
  };
}

export function makeEyewear({ p, pt, eye, patch, bead: sphere, cord, material, flush, colors }) {
  const id = p.eyewear,
    shape = shapes[id];
  const [frame, lens, trim] = colors;
  const label = "Mazat · " + traits.eyewear[id];
  const low = p.build === "PS2",
    small = p.build === "Chibi";
  const bead = (center, rx, ry, rz, col, rot = 0) => sphere(center, rx, ry, rz, col, rot, low ? 6 : 8, 4);
  const side = p.eyewearSide === "right" ? -1 : 1;
  const width = small ? 1.065 : 1,
    height = small ? (["slim", "sprint", "oval", "medical", "patch"].includes(id) ? 1.3 : 1.17) : 1;
  const place = (x, y, z) => pt(x * width, eye + y * height - (small ? 4.35 : 0), z + (small ? 3 : 0));
  const close = id === "patch" || id === "medical";
  const glassDepth = (x, y) =>
    117.15 - 0.00476 * x * x - 0.015 * y - (close ? (small ? 3 : 10.7) * clamp((abs(x) - 65) / 17) ** 2 : 0);
  const face = (s, x, y, d = 0) => place(s * x, y, glassDepth(x, y) + d);
  const bright = [255, 248, 226],
    glint = [231, 249, 255];
  const palette = [
    frame,
    tint(frame, 0.62),
    mix(frame, bright, 0.29),
    tint(frame, 0.34),
    trim,
    tint(trim, 0.67),
    mix(trim, bright, 0.55),
    bright,
    lens,
    tint(lens, 0.6),
    mix(lens, glint, 0.52),
    glint,
    mix(frame, lens, 0.4),
    mix(frame, trim, 0.36),
    mix(frame, bright, 0.58),
    mix(lens, frame, 0.45),
  ];
  const hard = material(
    label,
    id === "rimless" ? 0.00008 : id === "medical" ? 0.00014 : 0.00022,
    [0.63, 0.62, 0.68],
    (u, v) => {
      const col = floor(u * 4) + floor(v * 4) * 4;
      if ((id === "medical" || id === "patch") && col === 0) {
        const x = u * 4,
          y = v * 4;
        const weft = 0.023 * sin(tau * 44 * x) * sin(tau * 41 * y);
        return tint(mix(frame, lens, 0.09 * soft(y - 0.1, 0.08)), 1.035 - 0.125 * (1 - y) ** 2 + weft);
      }
      if (id !== "acetate" || col !== 0) return palette[col];
      const t = (u * 4 - 0.5) * PI;
      const fleck = sin(13 * t + 0.6 * cos(17 * t)) + 0.57 * cos(22 * t) + 0.35 * sin(37 * t);
      return mix(tint(frame, 0.86), trim, 0.46 * clamp(fleck - 0.37));
    },
    ["acetate", "patch", "medical"].includes(id) ? 512 : 32,
  );
  const color = (i, u = 0.5) => [((i % 4) + u) * 0.25, (floor(i / 4) + 0.5) * 0.25];
  // Full-width continuous sections keep specular breaks on the bevels.
  function extrude(s, n, outline, profile) {
    const points = Array.from({ length: n }, (_, i) => {
      const t = i / n,
        [x, y] = outline(t),
        [a, b] = outline(t - 0.0001),
        [c, d] = outline(t + 0.0001);
      const length = hypot(d - b, c - a);
      return { x, y, nx: (d - b) / length, ny: (a - c) / length };
    });
    for (let r = 1; r < profile.length; r++) {
      const col = profile[r][2];
      patch(
        n,
        1,
        typeof col === "number" ? col : (u, v, i) => col(u, points[i]),
        (u, v, i) => {
          const { x, y, nx, ny } = points[i],
            [amount, z] = profile[r - 1 + v];
          const k = typeof amount === "number" ? amount : amount(x, y, u);
          return face(s, x + nx * k, y + ny * k, z);
        },
        s < 0,
        true,
      );
    }
  }
  function rim(s, outline, n) {
    const { depth: h, width: w } = shape,
      edge = id === "rimless";
    const lip = (x, y, u) => {
      if (id === "catEye") return w + 5.2 * soft(x - 74, 16) * clamp((y + 2) / 18) + 1.35 * clamp((y + 1) / 13);
      if (id === "acetate") return w + 2.05 * clamp((y + 2) / 16) + 1.8 * soft(x - 70, 10) * soft(y - 12, 8);
      if (id === "slim") return w * (0.57 + 0.77 * clamp((y + 4) / 13));
      if (id === "readers") return w * (0.35 + 0.75 * clamp((-y - 12) / 4));
      if (id === "oval") return w + 0.95 * clamp((y + 2) / 9);
      return w;
    };
    const shell = id === "acetate" ? (u) => color(0, 0.05 + 0.9 * abs(2 * u - 1)) : edge ? 10 : 0;
    const line = edge ? 10 : id === "monocle" || id === "round" || id === "aviators" ? 6 : 2;
    extrude(s, n, outline, [
      [-0.18, -h],
      [(...a) => lip(...a) * 0.86, -h, edge ? 8 : 1],
      [lip, -h * 0.66, edge ? 10 : 1],
      [lip, h * 0.56, shell],
      [(...a) => lip(...a) * 0.78, h, (u, { ny }) => color(ny < -0.3 ? (edge ? 8 : 1) : line)],
      [0.14 * w, h, shell],
      [-0.18, h * 0.56, edge ? 11 : 1],
      [-0.18, -h, edge ? 10 : 3],
    ]);
  }
  // Tapered bridge, with the side profile drawn separately from the
  // front elevation. The nose pads come down to the upper nasal slope.
  function bridge() {
    const [x, y] = shape.inner,
      key = id === "acetate",
      slim = id === "rimless";
    const rise = key ? 4.15 : id === "readers" ? 3.5 : id === "oval" ? 5 : 3.3;
    const base = key ? 3.25 : id === "catEye" || id === "oval" ? 2.35 : 1.45;
    const c = slim ? 4 : 0;
    patch(
      8,
      low ? 10 : 16,
      c,
      (u, v) => {
        const t = 2 * v - 1,
          a = tau * u;
        const posX = t * (x + (slim ? 3.8 : 1.45));
        const width = base * (1 + (key ? 0.44 : 0.14) * t * t);
        return face(1, posX, y + rise * (1 - t * t) + width * cos(a), 0.75 - 1.7 * (1 - t * t) + base * sin(a));
      },
      false,
      true,
    );
    if (id === "aviators") {
      cord((t) => face(1, (t - 0.5) * 49, 19.3 + 1.15 * sin(t * PI), 0.16), 1.07, 0);
      for (const s of [-1, 1]) bead(face(s, 21.65, 19.1, 0.44), 3.1, 1.4, 1.48, 2, 0.17 * s);
    }
    for (const s of [-1, 1]) {
      const padY = id === "readers" ? -20 : -4;
      cord((t) => face(s, x + 2.2 * t, y - 1 + (padY - y + 1) * t, -0.8 - 13 * t), 1, slim ? 4 : 1, 7);
      bead(face(s, x + 2, padY, -14.6), 2.35, 5.8, 3.9, key ? 1 : 13, -s * 0.21);
      if (slim) bead(face(s, x + 2.35, y, 2.26), 1.45, 1.45, 0.84, 6);
    }
  }
  function arm(s, hinge, thick = 1, mountColor = 0) {
    const [hx, hy] = hinge;
    const z = glassDepth(hx, hy),
      w = thick * 1.48;
    const endZ = small ? -21 : -25;
    const endX = small ? 80 : 85;
    patch(
      8,
      low ? 12 : 18,
      mountColor,
      (u, t) => {
        const a = tau * u,
          flared = soft(t, 0.105),
          end = soft(t - 1, 0.2);
        const x = hx + (94 - hx) * (1 - (1 - t) ** 5) + (endX - 94) * t ** 6;
        const y = blend(hy, 22, 1 - (1 - t) ** 3) + 2.2 * sin(PI * t) - 26 * t ** 8;
        return place(
          s * (x + cos(a) * w * (1 + 0.58 * flared)),
          y + sin(a) * w * (1.47 + 1.12 * flared + 0.52 * end),
          blend(z - 1, endZ, t),
        );
      },
      s > 0,
      true,
    );
    bead(place(s * endX, -4, endZ), w, 2 * w, w, mountColor);
    bead(face(s, hx, hy, -1.7), 2.9 * thick, 3.28 * thick, 3.45 * thick, mountColor);
    if (id !== "sprint") {
      const x = id === "rimless" ? hx - 4.1 : id === "catEye" ? 82.2 : id === "acetate" ? 76.35 : hx - 0.2;
      if (id === "rimless") cord((t) => face(s, blend(x, hx + 1, t), hy, 1.76), 1.16, 0, 4);
      bead(
        face(s, x, id === "catEye" ? 14.4 : hy, shape.depth + 0.45),
        id === "catEye" ? 2.42 : 1.34,
        1.07,
        0.85,
        4,
        0.56 * s,
      );
      if (id === "catEye" || id === "acetate")
        bead(
          face(s, id === "catEye" ? 78 : 73.5, id === "catEye" ? 21.6 : 14.2, shape.depth + 0.38),
          1.07,
          1.07,
          0.61,
          6,
        );
    }
  }
  function glazing(alpha = shape.alpha) {
    const sun = alpha > 0.6;
    return material(
      label + " lenses",
      0,
      [0.92, 0.93, 0.99],
      (u, v) => {
        const streak = u - 0.32 * v;
        const glimmer =
          (0.43 * clamp(3 - abs(streak - 0.56) / 0.017) + 0.36 * clamp(2 - abs(streak - 0.64) / 0.007)) *
          clamp((v - 0.28) * 2.2);
        const upper = mix(lens, sun ? [13, 15, 29] : [32, 52, 82], sun ? 0.57 : 0.18);
        const lower = mix(lens, id === "aviators" ? [240, 164, 105] : glint, sun ? 0.52 : 0.65);
        const base = mix(lower, upper, clamp(0.17 + 1.07 * v));
        return mix(base, glint, (sun ? 0.68 : 1) * glimmer + 0.18 * v ** 11);
      },
      256,
      alpha,
    );
  }
  function lenses(s, n, outline) {
    // Pair opposite arcs without collapsing an entire ring at the centre.
    const xy = (u, v) => {
      const t = (0.5 + (n / 2 - 1) * u) / n;
      return mix(outline(t), outline(1 - t), v);
    };
    patch(
      n / 2 - 1,
      low || small ? 3 : 5,
      (u, v) => {
        const [x, y] = xy(u, v);
        return [clamp((x - 8) / 72), clamp((y + 36) / 68)];
      },
      (u, v) => {
        const [x, y] = xy(u, v);
        return face(s, x, y);
      },
      s < 0,
    );
  }

  function shield() {
    const n = low ? 32 : 54;
    const edge = (t, v, d = 0) => {
      const x = t * 86,
        b = abs(t);
      const y = blend(-27 + 14.4 * soft(b, 0.165) + 12 * b * b + 14 * b ** 9, 20 + 6.8 * b * b - 8 * b ** 11, v);
      return place(x, y, 122.7 - 0.0045 * x * x - 9 * b ** 9 - 3 * (v - 0.5) ** 2 + d);
    };
    // Continuous shield, one floating brow and two swept corner grips.
    patch(
      n,
      8,
      0,
      (u, t) => {
        const a = tau * t;
        const p = edge(2 * u - 1, 1, 2.5 * sin(a));
        p.y += 3.3 * cos(a);
        return p;
      },
      true,
    );
    patch(n, 1, 4, (u, v) => edge(2 * u - 1, 0.95 + 0.037 * v, 2.48));
    for (const s of [-1, 1]) {
      arm(s, [84, 12], 1.72);
      patch(11, 2, 0, (u, v) => edge(s * (0.715 + 0.285 * u), 0.86 - 0.6 * u + 0.1 * v, 1.83), s < 0);
      patch(9, 1, 4, (u, v) => edge(s * (0.807 + 0.172 * u), 0.78 - 0.33 * u + 0.056 * v, 2.13), s < 0);
      cord((u) => edge(s * u * 0.207, 0, 0), 2.25, 1);
      bead(face(s, 12, -18, -8), 3.25, 6.1, 6.8, 1, -s * 0.57);
    }
    flush(hard, true);
    const mat = material(
      label + " lenses",
      0,
      [0.92, 0.96, 0.99],
      (u, v) => {
        const x = 2 * u - 1,
          t = v + 0.13 * x;
        const band = clamp((t - 0.39) * 13);
        const alloy = mix(tint(lens, 0.42), [22, 20, 55], 0.42);
        const base = mix(mix(lens, glint, 0.33 - 0.26 * v), alloy, band);
        const reflection = clamp(
          0.36 * soft(t - 0.37, 0.036) +
            0.34 * soft(x + 0.5 - 0.21 * v, 0.092) +
            0.17 * soft(x + 0.62 - 0.21 * v, 0.013) +
            0.18 * soft(t - 0.64, 0.11),
        );
        return mix(base, glint, reflection);
      },
      256,
      0.875,
    );
    patch(
      n,
      9,
      (u, v) => [u, v],
      (u, v) => edge(2 * u - 1, v),
    );
    flush(mat, true);
  }
  function monocle() {
    const x = side;
    // Continuous scalloped keeper on the outside, wire hook on the nose.
    for (const [a, b] of [
      [0.045, 0.12],
      [0.235, 0.286],
      [0.336, 0.405],
      [0.55, 0.61],
      [0.71, 0.77],
      [0.868, 0.93],
    ])
      cord(
        (t) => face(x, 42 - 31.9 * cos(tau * blend(a, b, t)), -3.4 - 31.9 * sin(tau * blend(a, b, t)), 1.89),
        0.52,
        4,
        10,
      );
    bead(face(x, 11.6, -4, -6.8), 2.4, 6.1, 6.1, 1, -x * 0.36);
    cord((t) => face(x, 12 - t * 2, -3 + 3 * t, -t * 7), 1.18, 0, 8);
    bead(face(x, 72, -15, 0), 3.96, 3.85, 2.9, 0);
    bead(face(x, 72, -15, 2.52), 2.7, 2.7, 1.15, 8);
    bead(face(x, 72.7, -14.1, 3.6), 1.02, 0.85, 0.44, 11);
    const path = (t) => place(x * cubic(73, 95, 106, 89, t), cubic(-16, -88, -100, 18, t), cubic(92, 88, 27, -4, t));
    const count = low ? 18 : 26;
    cord(path, 0.59, 1, count);
    for (let k = 0; k < count; k++) {
      const center = path((k + 0.5) / count);
      const along = path((k + 1) / count).sub(path(k / count)),
        h = along.length() * 0.58;
      along.normalize();
      const tangent = along
        .clone()
        .cross(pt(0, 0, 1).sub(pt(0, 0, 0)))
        .normalize();
      if (k % 2) tangent.applyAxisAngle(along, 1.02);
      const normal = tangent.clone().cross(along).normalize();
      patch(
        low ? 6 : 8,
        4,
        k % 2 ? 0 : 6,
        (u, v) => {
          const a = tau * u,
            b = tau * v,
            r = 0.49 * cos(b);
          return center
            .clone()
            .addScaledVector(tangent, (1.63 + r) * cos(a))
            .addScaledVector(along, (h + r) * sin(a))
            .addScaledVector(normal, 0.49 * sin(b));
        },
        false,
        true,
      );
    }
    bead(path(1), 2.25, 2.9, 2.5, 4);
  }
  function patchEye() {
    const s = side,
      white = id === "medical";
    const outline = boundary({
      path: white
        ? [
            [8, 6],
            [8, -24, 12, -30, 21, -30],
            [36, -30, 55, -28, 69, -25],
            [79, -23, 81, -16, 81, 0],
            [81, 17, 78, 21, 60, 22],
            [46, 24, 27, 24, 19, 23],
            [9, 22, 8, 18, 8, 6],
          ]
        : [
            [8, 10],
            [8, -8, 16, -29, 34, -32],
            [53, -35, 78, -17, 81, 4],
            [82, 14, 79, 19, 63, 20],
            [49, 22, 29, 22, 18, 20],
            [11, 19, 8, 16, 8, 10],
          ],
    });
    const n = low ? 36 : 60;
    const platePt = (x, y, d = 0) => face(s, x, y, d - 3.8 + 2.5 * soft(x - 43, 26) * soft(y + 2, 20));
    const panel = (u, v) => {
      const t = (0.5 + (n / 2 - 1) * u) / n;
      return mix(outline(t), outline(1 - t), v);
    };
    patch(
      n / 2 - 1,
      low ? 7 : 11,
      (u, v) => {
        const [x, y] = panel(u, v);
        return color(0, 0.02 + 0.96 * clamp((x - 8) / 72)).map((c, i) =>
          i ? 0.009 + 0.23 * clamp((y + 34) / 60) : c,
        );
      },
      (u, v) => {
        const [x, y] = panel(u, v);
        return platePt(x, y, 0.55);
      },
      s < 0,
    );
    extrude(s, n, outline, [
      [-0.2, -6.1],
      [0.9, -5, 1],
      [0.82, -3.62, 8],
      [-0.83, -3.13, 8],
      [-1.02, -4.3, 9],
    ]);
    const point = (u, f, z) => {
      const [x, y] = outline(u);
      return platePt(blend(x, 42, f), blend(y, -3, f), z);
    };
    if (white) {
      // Tape ends follow the cheek, with slightly angled folded corners.
      for (const k of [-1, 1]) {
        const tap = (u, v) => {
          const x = 9 + 73 * u - 3.6 * (v - 0.5);
          const y = k * (21 + 10 * (v - 0.5)) - 2 + (u - 0.5) * (k < 0 ? 9 : -7);
          return platePt(x, y, 1.05 + 0.75 * soft(y - k * 21, 5));
        };
        patch(20, 4, 4, tap, s < 0 !== k < 0);
        for (const a of [0.04, 0.95]) patch(1, 2, 6, (u, v) => tap(a + 0.015 * u, v), s < 0 !== k < 0);
      }
      for (let j = 0; j < 5; j++)
        patch(16, 1, 8, (u, v) => platePt(16 + 53 * u, -16 + 7 * j + 0.26 * v + 1.5 * (u - 0.5), 0.73), s < 0);
    } else {
      for (let j = 0; j < 34; j++) {
        patch(3, 1, 8, (u, v) => point((j + 0.69 * u) / 34, 0.078 + 0.021 * v, 1.25), s < 0);
      }
      // A small four-point inlay. Draw the tips into the pad instead of
      // placing a raised metal emblem in front of the face.
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          patch(
            8,
            1,
            4,
            (u, v) => platePt(52 + a * 8 * u, -5 + b * 11 * (0.014 + 0.986 * (1 - u) ** 2) * v, 0.99),
            s * a * b < 0,
          );
        }
      for (const [x, y, r] of [
        [63, 4, 1.55],
        [39, -13, 1.08],
      ])
        bead(platePt(x, y, 1), r, r, 0.54, 6);
      // Two bands follow different paths to the temples. The upper one
      // crosses the forehead, leaving the other eye completely exposed.
      const skull = [111.3, 110.8, 111.8, 110.8, 102.2, 94.24, 93.55, 93.3, 93.75, 94.4, 95.82, 97.6, 99.24];
      for (const cross of [false, true]) {
        const path = (t, v) => {
          // At the temples both bands taper into the same elastic.
          const a = cross ? blend(0.195, -PI, t) : blend(0.656, PI, t);
          // The back of this head sits considerably closer to the head
          // bone than the forehead. Sample the fitted profile every 15°.
          const f = abs(a);
          const rise = sin(t * PI),
            ease = 1 - (1 - t) ** 6;
          const h = cross ? blend(16, 31, ease) + 12.15 * rise : blend(9.6, 31, ease) + 5.5 * rise;
          const k = (12 * f) / PI,
            j = min(11, floor(k));
          const radius = blend(skull[j], skull[j + 1], k - j);
          const extraZ = (cross ? 1 : 2.9) * soft(t, 0.078);
          return pt(
            s * (radius + (small ? 1.1 : 0)) * sin(a),
            eye + h * (small ? 1.14 : 1) + 5.2 * (v - 0.5),
            (radius + (small ? 2 : 0)) * cos(a) + extraZ,
          );
        };
        for (const [v0, v1, c] of [
          [0, 0.135, 1],
          [0.135, 0.865, 0],
          [0.865, 1, 1],
        ])
          patch(low ? 32 : 56, 1, c, (t, v) => path(t, blend(v0, v1, v)), s < 0 !== cross);
      }
    }
    flush(hard, true);
  }
  if (id === "sprint") return shield();
  if (id === "patch" || id === "medical") return patchEye();
  const sides = id === "monocle" ? [side] : [-1, 1];
  const outline = boundary(shape);
  const n = shape.oval ? (low ? 32 : 48) : (shape.path.length - 1) * (low ? 6 : 8);
  for (const s of sides) {
    rim(s, outline, n);
    if (shape.hinge)
      arm(
        s,
        shape.hinge,
        id === "acetate" || id === "catEye" ? 1.38 : id === "slim" ? 1.11 : 0.87,
        ["round", "aviators", "readers"].includes(id) ? 4 : 0,
      );
  }
  if (id === "monocle") monocle();
  else bridge();
  flush(hard, true);
  const glass = glazing();
  for (const s of sides) lenses(s, n, outline);
  flush(glass, true);
}
