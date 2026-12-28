import { path, vec, mix, abs, sin, cos, ease, lift, bell, PI } from "../../src/detailed/hair/shape.js";

// Seven broad sections travel from one scalp. Each row holds the lane,
// fullness, cut length, curl, end turn and which side takes the shadow.
// The gather operates on the whole set, including the buried sections.
export const sections = [
  [-1, 0.82, 0.78, 0.9, -1, 1],
  [-0.68, 0.99, 0.93, 0.68, 1, -1],
  [-0.36, 1.15, 0.84, -0.82, -1, 1],
  [0.01, 1.18, 1, -0.6, 1, 1],
  [0.38, 1.06, 0.93, 0.7, 1, -1],
  [0.73, 1.01, 0.87, -0.85, -1, 1],
  [1, 0.86, 0.73, -0.64, -1, -1],
].map(([lane, body, reach, wave, flick, shade], i) => ({ lane, body, reach, wave, flick, shade, i }));

export const recipes = {
  waves: { finish: "release", length: 324, fullness: 1.05, bend: 1 },
  pony: { finish: "tie", length: 321, fullness: 1, bend: 0.84, pin: 1473 },
  braid: { finish: "weave", length: 316, fullness: 1, pin: 1473, turns: 1.75 },
  bun: { finish: "wind", length: 357, fullness: 1, pin: 1629, turns: 1.57 },
};

export function arrangement(key, edit = {}) {
  if (!Object.hasOwn(recipes, key)) throw Error("Unknown arrangement");
  const recipe = { ...recipes[key] };
  for (const [k, n] of Object.entries(edit)) {
    const limits = {
      pin: key === "bun" ? [1586, 1642] : [1448, 1552],
      bend: [0.35, 1.36],
      length: [285, 395],
      turns: [1.15, 2.24],
      fullness: [0.8, 1.18],
    }[k];
    if (!limits || !Object.hasOwn(recipe, k) || !Number.isFinite(n) || n < limits[0] || n > limits[1])
      throw Error("Invalid control " + k);
    recipe[k] = n;
  }
  const y = recipe.pin ?? 1467;
  // The anchor sits just outside the head. All three bound finishes use
  // the same fitted arc so changing the elevation never detaches a tie.
  const u = (y - 1448) / (1642 - 1448);
  const z = path([[-137], [-149], [-159], [-165], [-167], [-163], [-155], [-145], [-129]])(u)[0];
  return { key, recipe, pin: [0, y, z], high: ease(1473, 1618, y), loose: key === "waves" };
}

// Compute one row over a cross section of the back of the skull, then
// tension it into a small collecting ellipse. A fixed part can feed either
// a low or raised fastening without moving the brow or exposing the scalp.
export function sectionPath(layout, lock) {
  const {
    pin: [, gy, gz],
    high,
    loose,
  } = layout;
  const { lane: s, body: b, wave: d, i } = lock;
  const a = abs(s),
    offset = sin(i * 1.83);
  // Until the gather takes over the seven tracks follow the curved
  // scalp. Sample the angle around the head, keeping a single hairline.
  const line = [
    [6 + 10 * s, 1655 - 3 * a, -52 + 29 * a, 6, 3, 0, 0.83, -0.47],
    [4 + 44 * s, 1659 - 15 * a, -82 + 49 * a, 14 * b, 7, 0.33 * s, 0.92, -0.46 + 0.25 * a],
  ];
  for (let k = 0; k < 7; k++) {
    const t = k / 6,
      f = loose ? 0 : ease(0.02, 1, t);
    const phi = s * (1.32 + 0.16 * t) + 0.027 * offset;
    const rootY = 1636 - 19 * a,
      endY = loose ? 1453 - 9 * a : gy + 4 + 2.3 * offset;
    const y = mix(rootY, endY, t) - (loose ? 0 : (4 + 21 * high) * sin(PI * t) * (a + 0.08));
    const latitude = (y - 1550) / 128;
    const delta = loose ? ease(0.21, 0.94, t) : 0;
    const rx = mix(
      112 * Math.sqrt(Math.max(0.12, 1 - latitude * latitude)),
      (111 + 2 * offset) * mix(1, layout.recipe.fullness, 0.64),
      delta,
    );
    const rz = mix(131 * Math.sqrt(Math.max(0.12, 1 - latitude * latitude)), 128 + 3 * s + 1.7 * offset, delta);
    const bite = loose ? 0 : 1.54 * bell(t - 0.29, 0.18);
    const theta = mix(phi - 0.274 * s * delta, 0.178 * s, f);
    const x = (rx - bite) * sin(theta) + 1.7 * d;
    const yoke = ease(0.73, 1, t);
    const z = loose
      ? -30 - rz * cos(theta) - delta * 13 * a * a
      : mix(-30 - (rz - bite) * cos(theta), gz - 10 + 6 * a, yoke);
    const width = mix((19 + (loose ? 15 : 11) * ease(0.05, 0.57, t)) * b, 8, f);
    line.push([x, y, z, width, width * 0.54, sin(theta), latitude * (1 - 0.988 * delta), -cos(theta)]);
  }
  return line;
}

// The exposed length has the same cut order and curl direction when
// released and when tied. The taper happens across an entire section.
export function lengths(h, layout, paths) {
  const {
    loose,
    recipe: r,
    pin: [, gy, gz],
  } = layout;
  // The fall for a tie is supported by a softer inner volume. Its root
  // lives inside the band, with the same centerline as the outer lanes.
  function arc(t) {
    const F = r.fullness;
    const q = loose ? 0 : ease(0.02, 0.36, t);
    return {
      x: (loose ? 0.77 : 1.24) * r.bend * (9 * sin(6.7 * t) - 1.6 * t),
      y: (loose ? 1447 : gy) - r.length * t,
      z: loose ? -122 - 8 * sin(6.1 * t) : gz - 2 - 14 * q - 9 * r.bend * sin(6.5 * t),
      width: loose
        ? F * (109 + 17 * ease(0.012, 0.305, t) - 23 * ease(0.305, 0.643, t) + 8 * ease(0.62, 0.91, t))
        : mix(24, 48 * F, q) - 5 * t,
      depth: loose ? 37 : mix(16, 26 * F, q),
    };
  }
  h.surface(
    "underfall",
    14,
    14,
    (u, v) => {
      const a = 2 * PI * u,
        t = v * (loose ? 0.768 : 0.764) - 0.01;
      const p = arc(t);
      const f = lift(v, 0, loose ? 0.213 : 0.186, 0.48, 0.989);
      return vec(
        p.x + p.width * 0.804 * sin(a) * f,
        p.y,
        p.z - p.depth * 0.397 * cos(a) * f + (loose ? 21 * sin(a) ** 2 : 0),
      );
    },
    { closed: true, ink: { role: "bed", place: "back", drape: true } },
  );
  for (const lock of sections) {
    const { lane: s, body: b, reach, wave: d, flick, shade: side, i } = lock;
    const a = abs(s),
      head = paths[i],
      start = loose ? head.at(-1)[1] : gy - 1;
    const half = (loose ? 34 : 18.5) * b * r.fullness;
    const run = r.length * reach;
    const root = loose
      ? head
      : [
          [s * 12, gy + 7, gz + 5, 6, 3, s * 0.73, 0, -1],
          [s * 19, gy - 8, gz - 14 + 11 * a * a, 9, 5, s * 0.82, 0, -1],
        ];
    const free = [];
    for (const [t, curve, depth, wide, turn] of [
      [0.08, -6, -3, 1.06, 0],
      [0.22, -12, -11, 1.23, 0],
      [0.36, 6, -3, 1.18, 0],
      [0.5, 21, 6, 1.15, 0],
      [0.637, 7, 10, 1.12, 0],
      [0.75, -13, 1, 1, 0],
      [0.865, -16, -5, 0.769, 0.04],
      [0.946, -10, -2, 0.512, 0.34],
      [1, 1, 7, 0.254, 0.72],
      [1.063, 8, 17, 0.004, 1],
    ]) {
      const localT = t * mix(reach, 1, ease(0.53, 0.99, t));
      const p = arc(localT);
      const settle = loose ? 1 : ease(0.04, 0.48, t);
      const c = loose ? mix(0.18, 0.96, ease(0.09, 0.87, t)) : 0.35 * settle;
      const bias = loose ? 33 : 16;
      const wave = loose ? 1 : 0.4;
      const spread = loose ? 1 : 0.98 + 0.05 * sin(4 * t);
      const a1 = mix(1.21, 0.82, ease(0.06, 0.58, localT));
      const x =
        p.x +
        (loose ? sin(s * a1) / sin(a1) : s) * p.width * spread +
        d * curve * r.bend * c +
        bias * turn * flick * r.bend;
      const y = start - run * t + 12 * turn * turn;
      const arcBack = loose
        ? ((70 - 32 * ease(-0.082, 0.3, localT)) * (1 - cos(s * a1))) / (1 - cos(a1))
        : 21 * a * a;
      const z =
        p.z - p.depth + arcBack + wave * (depth - 6 * d * sin(8 * localT)) * ease(0.026, 0.3, t) - 10 * turn;
      const w = half * wide * (loose ? 1 : mix(0.56, 1, settle));
      const theta = loose ? a1 : 1.24;
      free.push([
        x,
        y,
        z,
        w,
        w * (loose ? 0.56 : 0.71),
        sin(s * theta) + d * 0.08,
        0,
        -cos(s * theta) - 0.23 * t,
        0.16 * d * sin(t * 6) + turn * d * 0.22,
      ]);
    }
    const opts = {
      n: loose ? 49 : 36,
      m: 7,
      back: 3,
      bias: d * 0.14,
      flat: 0.79,
      ink: {
        role: "fall",
        place: "back",
        drape: true,
        side,
        seed: i,
        curtain: loose,
        start: loose ? 1455 : gy - 14,
      },
    };
    const lockStrip = h.silk("length " + i, [...root, ...free], opts);
    if (i === 1 || i === 5 || (loose && i === 3)) {
      const edge = i < 3 ? 0.111 : 0.874;
      h.accent(
        "escape " + i,
        lockStrip,
        [
          [edge, 0.52, -5, 1.23, 0.68],
          [edge, 0.65, 1.3, 3.7, 1.9],
          [edge, 0.78, 6.41, 3.1, 1.6],
          [edge, 0.894, 10, 1.7, 0.91],
          [edge, 0.957, 8, 0.07, 0.04],
        ],
        { n: 20, ink: { role: "fly", place: "back", drape: true, seed: i, side, rate: 0.72 } },
      );
    }
  }
  if (loose) drape(h, r);
}

// Separate the soft face section just before it would be gathered.
// The upper arc covers the helix and travels in front of the shoulder.
// Spacing and curl are asymmetric so the two ends read individually.
function drape(h, r) {
  for (const s of [-1, 1]) {
    const gap = s > 0 ? -6 : 9;
    const lift = s > 0 ? 16 : -6;
    const front = [
      [76, 1613, -3, 11, 6, 0.73, 0.62, 0.2],
      [99, 1582, -9, 20, 11, 0.91, 0.31, 0.14],
      [113, 1547, -21, 28, 13, 1, 0.1, 0.12],
      [118, 1512, -22, 38, 19, 1, 0, 0.14],
      [112, 1475, -9, 38, 19, 0.99, 0, 0.36],
      [103, 1443, 18, 37, 17, 0.88, 0.06, 0.48],
      [104, 1412, 41, 33, 16, 0.72, 0.09, 0.76],
      [118 + gap, 1386, 62, 31, 15, 0.51, 0.1, 0.91],
      [127 + gap, 1354, 88, 28, 14, 0.38, 0.03, 1],
      [120 + gap, 1325, 110, 27, 15, 0.34, 0.07, 0.97],
      [102 + gap, 1297, 136, 26, 15, 0.19, 0, 0.94],
      [88 + gap, 1263, 148, 23, 13, 0.25, -0.04, 0.92],
      [91 + gap, 1231 + lift, 158, 19, 10, 0.31, 0, 0.96],
      [108 + gap, 1205 + lift, 166, 14, 8, 0.43, 0, 0.86],
      [111 + gap, 1182 + lift, 169, 9, 5, 0.39, 0, 0.91],
      [108 + gap, 1168 + lift, 168, 5, 2, 0.28, 0, 0.96],
      [91 + gap, 1152 + lift, 163, 0.06, 0.03, 0.16, -0.04, 0.99],
    ].map(([x, y, z, w, d, ...n]) => {
      const free = ease(1466, 1222, y);
      const bend = 1 + free * (r.bend - 1);
      return [
        106 + (x - 106) * bend,
        y + free * (324 - r.length) * 0.75,
        z,
        w * r.fullness,
        d * r.fullness,
        ...n,
      ];
    });
    const opts = {
      mirror: s,
      n: 42,
      m: 8,
      back: 3,
      flat: 0.73,
      ink: { role: "fall", side: s, seed: s > 0 ? 6 : 1, place: "front", drape: true, start: 1523 },
    };
    const fore = h.silk("mantle " + s, front, opts);
    const echo = front.slice(2).map(([x, y, z, w, d, ...n], i) => {
      const t = i / (front.length - 3),
        air = ease(0.11, 0.65, t),
        roll = Math.sin(t * 5.7);
      return [
        x + (4 + 19 * air) * roll + 18 * air,
        y + 28 * air + (s < 0 ? -12 : 23) * air,
        z + 7 * air + 1,
        w * 0.46,
        d * 0.46,
        ...n,
      ];
    });
    h.silk("mantle lap " + s, echo, { ...opts, n: 32, m: 6, back: 3, ink: { ...opts.ink, side: -s, seed: 3 } });
    // Handover panel bridges the small wedge behind the moving ear.
    h.silk(
      "ear cover " + s,
      [
        [84, 1591, -27, 7.4, 4, 1, 0.23, 0.05],
        [103, 1561, -33, 19, 11, 1, 0.04, 0.03],
        [118, 1529, -35, 23, 13, 1, 0.05, -0.1],
        [118, 1501, -35, 26, 14, 0.99, 0.04, -0.08],
        [109, 1467, -27, 20, 12, 0.99, -0.12, 0.24],
        [97, 1444, -24, 8, 5, 0.91, -0.16, 0.36],
        [93, 1435, -23, 1, 0.58, 0.88, -0.19, 0.43],
      ],
      { mirror: s, m: 6, back: 3, n: 17, ink: { role: "root", static: true, place: "head" } },
    );
    const edge = s > 0 ? 0.92 : 0.08;
    h.accent(
      "mantle slip " + s,
      fore,
      [
        [edge, 0.27, -6, 1, 0.6],
        [edge, 0.43, 3, 4.02, 2.1],
        [edge, 0.56, 13, 4.48, 2.3],
        [edge, 0.7, 18, 3.43, 1.67],
        [edge, 0.817, 8, 2.1, 1.1],
        [edge, 0.92, 4, 0.04, 0.02],
      ],
      { n: 32, ink: { role: "fly", place: "front", drape: true, rate: 0.71 } },
    );
  }
}
