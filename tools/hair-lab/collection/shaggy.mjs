import { move } from "./sweep.mjs";
import { studio, reference } from "./studio.mjs";
import { base, shadeBack, directed, rootParts } from "./short.mjs";
import { strokeInk, wrapInk } from "./third.mjs";
import { petals } from "./petals.mjs";
import { radial, ease, vec } from "../salon/comb.mjs";

// For layered cuts keep two lengths. The long underlayer only emerges at
// the hem. Each outer ribbon can be shaped without crossing the one below.
export function feather(
  s,
  { lower = 0, lift = 0, spread = 1, near = 0, sweep = 0, trim = 0, step = {}, skip = [] } = {},
) {
  const outer = s.g.parts.filter((p) => /^scissor stroke /.test(p.name));
  const primary = [1, Math.floor((outer.length - 1) * 0.47), outer.length - 2];
  for (const p of s.g.parts) {
    if (p.name === "scissor bed") {
      s.surface(p, { role: "root", warp: (c, u, v) => c.addScaledVector(radial(c), -4.8 * ease(0.08, 0.64, v)) });
      continue;
    }
    const lap = p.name.startsWith("scissor lap ");
    if (!lap && !outer.includes(p)) continue;
    if (!lap && near > 0 && (p === outer[0] || p === outer.at(-1))) continue;
    const i = Number(p.name.split(" ").at(-1)),
      side = reference(s.g, p).tip.x < 0 ? -1 : 1;
    if (!lap && skip.includes(i)) continue;
    const flow = i * 2.281 + 1.89,
      kick = Math.sin(flow);
    const lead =
      !lap && primary.includes(i)
        ? directed(s, p, [side * (i % 2 ? -2 : 3), -4 - kick, 1.3 * side], { start: 0.604, point: 0.545 })
        : null;
    s.panel(p, lap ? "nape" : "back", {
      lead,
      accent: !lap && (i === 1 || i === outer.length - 3),
      loft: { square: lap ? 0.25 : 0.368, relief: lap ? 0.871 : 0.951 },
      width: lap ? 0.793 : spread,
      ink: lap
        ? { ...shadeBack, low: true, face: 0.112, lip: 0.05 }
        : { ...shadeBack, face: 0.278, lip: 0.083, point: 0.078, peak: 0.652 },
      shift: (v, c) => {
        const a = ease(0.127, 0.473, v),
          t = ease(0.43, 0.89, v),
          q = ease(0.71, 0.978, v);
        const sideward = ease(56, 111, Math.abs(c.x));
        // Protect the overlap at the nape. The underside should exit below
        // the end of the stroke instead of meeting it in its last turn.
        const yc = ease(1586, 1470, c.y),
          heel = ease(1431, 1381, c.y);
        const scale = lap
          ? -4.53 * a - yc * (13.3 - heel * 6.2)
          : a * (3.82 + (step[i] ?? 0) + lift + 2.68 * kick + near * sideward) + yc * 5.7;
        const d = radial(c);
        return [
          scale * d.x + sweep * t + (lap ? 0 : 0.83) * side * q,
          lower * q + (lap ? 2.14 + trim * heel : 1.8 * kick) * t,
          scale * d.z - (lap ? 1 : 2.24) * a,
        ];
      },
    });
  }
}

export const over =
  /^scissor |^root tuck|^collar |^air |^fine |^free| crest$| flute$|^barber |^back (lap|brush|under)|^inset hairline|^behind ear |^hook over ear/;
export function fringe(
  s,
  p,
  i,
  {
    turn = 0,
    chosen = [1, 3, 5, 7],
    kick = [],
    style = 0,
    outer = 0,
    raise = 0,
    accent = 3,
    size = 1.039,
    tuck = 0,
  } = {},
) {
  const d = reference(s.g, p).tip.x < 0 ? -1 : 1;
  const j = chosen.indexOf(i);
  const exit = kick[j] ?? -d * 0.53 + turn;
  const lead =
    j === -1
      ? null
      : [
          [exit, -1, -0.185 - 0.09 * Math.sin(i)],
          [exit * 3.23, [1, -3.26, -5.38, 2.1][j % 4], 1.74],
          { start: 0.52, point: 0.549 },
        ];
  s.panel(p, "fringe", {
    lead,
    accent: accent === i,
    ink: { ...strokeInk, face: 0.227, gleam: i % 3 === 0 ? 0.042 : 0, lip: 0.077 },
    loft: { square: 0.247, relief: 0.906 },
    width: size,
    shift: (v, c) => {
      const q = ease(0.145, 0.694, v);
      const r = radial(c);
      const push = q * (outer + Math.sin(i * 2.74 + style) * 1.873);
      const offset = tuck * ease(0.32, 0.78, v) * ease(1.06, 0.906, v);
      return [r.x * push + turn * q * 3.54 + offset, raise * ease(0.5, 0.94, v), r.z * push + 0.94 * q];
    },
  });
}
export function down(s, { side = 1, style = "soft", edge = 0, short = 0, invert = 1 } = {}) {
  const d = side,
    z = edge;
  s.draw(
    "cheek",
    style + " drop " + d,
    [
      [d * 26, 1657, 8 + z, 9, 3],
      [d * 67, 1632, 42 + z, 21, 8],
      [d * 102, 1570, 53 + z, 26, 10],
      [d * 112, 1518, 45 + z, 27, 10],
      [d * 106, 1470 + short * 0.51, 42 + z, 24, 9],
      [d * 86, 1442 + short * 0.81, 51 + z, 15, 6],
      [d * 58, 1423 + short, 62 + z, 0.078, 0.04],
    ],
    {
      n: 29,
      m: 8,
      edge: d,
      balance: 0.105,
      cup: 0.009,
      ink: { ...strokeInk, face: 0.255, lip: 0.077 },
      accent: d > 0,
      lead: [
        [-0.94 * d, -0.6, 0.387],
        [-d * 3.4, d * invert === -1 ? -5.4 : 3.4, 0.8],
        { start: 0.583, point: 0.546 },
      ],
    },
  );
}
// These are broad enough to cover the full ear, including the lobe,
// without adding bulk to the upper temple. A pair of narrow curtains
// previously made a gap where both pointed ends turned inward.
export function overEar(s, d, { swing = 0, depth = 0, low = 0, loose = 0, edge = 0 } = {}) {
  const pt = (x, y, z, w, h, m = 0) => [d * (x + depth * m), y + low * m, z + swing * m + edge, w, h];
  s.draw(
    "cheek",
    "ear drape " + d,
    [
      pt(57, 1649, -15, 10, 4),
      pt(91, 1619, -17, 22, 7),
      pt(113, 1564, -21, 33, 9, 0.13),
      pt(118, 1515, -29, 39, 9, 0.41),
      pt(117, 1483, -29, 37, 10, 0.62),
      pt(110, 1457, -23, 28, 9, 0.8),
      pt(94 + loose, 1440, -12, 16, 6, 0.94),
      pt(79 + loose, 1427, 5, 0.082, 0.037, 1),
    ],
    { edge: d, n: 29, m: 8, cup: 0.0086, ink: { ...wrapInk, face: 0.198, from: 0.184, peak: 0.717 }, accent: false },
  );
}
// Blend beneath the visible panels at the ear. This cover reaches
// behind the auricle but stops before it can become a separate point.
export function earLining(s, d, deep = false) {
  if (deep)
    s.draw(
      "nape",
      "ear return " + d,
      [
        [d * 61, 1602, -87, 7, 3],
        [d * 81, 1540, -95, 24, 7],
        [d * 94, 1505, -85, 31, 8],
        [d * 101, 1470, -78, 35, 8],
        [d * 94, 1449, -74, 24, 6],
        [d * 76, 1431, -71, 0.074, 0.041],
      ],
      {
        edge: d,
        n: 23,
        m: 7,
        cup: 0.0067,
        low: true,
        ink: { ...shadeBack, face: 0.119, width: 0.139, lip: 0.044, shade: 0.623 },
      },
    );
  s.draw(
    "cheek",
    "ear underlap " + d,
    [
      [d * 77, 1612, -50, 12, 3],
      [d * 98, 1573, -56, 25, 6],
      [d * 110, 1527, -49, 36, 7],
      [d * 111, 1491, -47, 33, 7],
      [d * 105, 1467, -51, 19, 5],
      [d * 87, 1450, -64, 0.07, 0.04],
    ],
    {
      edge: d,
      n: 21,
      m: 7,
      cup: 0.0067,
      low: true,
      ink: { ...shadeBack, face: 0.133, width: 0.124, lip: 0.036, low: false, shade: 0.67 },
    },
  );
}
export function shaggy(key) {
  const s = studio(key, { crop: true }),
    { g, trace, panel } = s;
  const soft = key === "soft",
    swept = key === "sweptshag",
    layer = key === "layered",
    crop = key === "softcrop";
  const x = soft ? -3 : swept ? 19 : layer ? 6 : -14;
  base(s, x);
  if (crop)
    petals(s, { count: 9, offset: x, hem: 1441, roll: 1.08, curl: -11, lean: 11, volume: -1.24, round: 0.067 });
  else
    feather(s, {
      lift: layer ? 1 : 0,
      lower: swept ? -3 : -0.5,
      trim: layer ? 15 : 1,
      near: soft ? 1.83 : swept ? 0.5 : 0,
      sweep: swept ? -3.27 : 0,
    });
  for (const d of [-1, 1]) {
    if (soft || swept)
      overEar(s, d, {
        swing: swept ? -17 : -8,
        depth: swept ? 1 : -1.2,
        low: swept ? 18 : 2,
        edge: swept ? -8 : -3,
      });
    if (swept) earLining(s, d, true);
    if (crop)
      s.draw(
        "cheek",
        "temple knuckle " + d,
        [
          [d * 36, 1651, 7, 9, 3],
          [d * 72, 1618, 47, 22, 7],
          [d * 101, 1566, 52, 26, 9],
          [d * 109, 1516, 39, 24, 9],
          [d * 102, 1488, 23, 17, 7],
          [d * 83, 1465, 42, 0.08, 0.038],
        ],
        {
          n: 27,
          edge: d,
          cup: 0.0071,
          lead: [[-d * 0.655, -0.86, 0.28], [-d * 3.32, 1.63, 4.62], { start: 0.621, point: 0.55 }],
          ink: strokeInk,
        },
      );
  }
  for (const p of g.parts) {
    const n = p.name,
      i = Number(n.split(" ").at(-1)),
      d = n.includes("-1") ? -1 : 1;
    if (s.handled.has(n) || rootParts.test(n) || over.test(n)) continue;
    if (n.startsWith("fore ")) {
      fringe(
        s,
        p,
        i,
        {
          soft: { chosen: [1, 4, 5, 7], kick: [0.55, 0.42, -0.16, -0.484] },
          sweptshag: { chosen: [1, 3, 6, 7], kick: [0.49, -0.465, -0.051, -0.71], turn: -0.46, accent: 6 },
          layered: { chosen: [1, 2, 5, 6], kick: [0.84, 0.58, -0.575, -0.88], accent: 5 },
          softcrop: { chosen: [3, 4, 7], kick: [-0.351, 0.089, -0.378], accent: 4, outer: -1.64 },
        }[key],
      );
      continue;
    }
    if (soft) {
      if (n.startsWith("drape")) {
        down(s, { side: d, short: 25, edge: 3.41 });
        continue;
      }
      if (n.startsWith("jaw turn")) {
        trace(p, "cheek", {
          lead: [[-0.66 * d, -0.85, 0.52], [3 * d, d < 0 ? -8 : 0, 1], { start: 0.629, point: 0.641 }],
          tip: 0.087,
          ink: shadeBack,
          shift: (v) => [7.3 * d * ease(0.15, 0.58, v), 0, 3.17],
        });
      }
      if (n.startsWith("back outline"))
        trace(p, "nape", {
          tip: 0.065,
          ink: wrapInk,
          width: 0.871,
          shift: (v) => [d * 3 * ease(0.11, 0.42, v), 0, -3],
        });
    } else if (swept) {
      if (n.startsWith("long fringe")) {
        s.draw(
          "fringe",
          "diagonal",
          [
            [19, 1664, -8, 8, 3],
            [33, 1647, 47, 21, 6],
            [31, 1600, 94, 29, 10],
            [15, 1549, 101, 30, 11],
            [4, 1503, 100, 24, 8],
            [-16, 1474, 92, 14, 5],
            [-42, 1459, 77, 0.07, 0.042],
          ],
          {
            lead: [[-0.88, -0.47, -0.276], [-3, 1, 2], { start: 0.572, point: 0.559 }],
            edge: 1,
            n: 30,
            ink: strokeInk,
            accent: true,
          },
        );
      } else if (n.startsWith("fold away")) down(s, { side: d, short: d < 0 ? -4 : 18, edge: 1.3 });
      else if (n.startsWith("arc"))
        trace(p, "cheek", {
          lead: directed(s, p, [d * 3, -4.2, 1.36], { point: 0.538 }),
          ink: shadeBack,
          tip: 0.072,
        });
    } else if (layer) {
      if (n.startsWith("soft curl")) {
        down(s, { side: d, edge: -1.75, short: d < 0 ? 3 : 1 });
        continue;
      }
      if (n.startsWith("upturn")) continue;
      if (n.startsWith("tap ")) continue;
      if (n.startsWith("diagonal tuck")) {
        trace(p, "crest", {
          tip: 0.069,
          ink: strokeInk,
          width: 0.96,
          shift: (t) => [d * 2.4, 6 * ease(0.12, 0.82, t), -4 * t],
        });
        continue;
      }
      const hooked = /^crest |^little hook/.test(n);
      trace(p, hooked ? "crest" : "cheek", {
        lead: hooked ? directed(s, p, [d * 7.3, d > 0 ? 3.1 : -2.9, -2], { point: 0.53 }) : null,
        width: 1.09,
        depth: 1.113,
        tip: 0.07,
        shift: (v) => (n.startsWith("crest ") ? [d * 4.5 * ease(0.114, 0.47, v), 3.4, 0] : [0, 0, 0]),
        ink: hooked ? strokeInk : wrapInk,
        accent: hooked && d < 0,
      });
    } else {
      if (n.startsWith("soft crest ")) {
        if (i === 9 || i === 6) continue;
        panel(p, "fringe", {
          lead: [1, 5, 8].includes(i)
            ? directed(s, p, [i === 5 ? -3 : 1.9, i === 1 ? -5.5 : -1.7, 2], { point: 0.578 })
            : null,
          loft: { square: 0.22, relief: 0.94 },
          ink: strokeInk,
          accent: i === 1 || i === 7,
          shift: (v, c) =>
            radial(c)
              .multiplyScalar(ease(0.09, 0.67, v) * (i % 2 === 1 ? 4.1 : 1.52))
              .toArray(),
        });
      } else if (/^temple coat (central|spiral|tuck) -?1$/.test(n)) {
        const hero = /central|brow/.test(n);
        trace(p, "cheek", {
          lead: hero ? directed(s, p, [-2.27 * d, d < 0 ? -3 : -5, 2.33], { start: 0.56, point: 0.568 }) : null,
          tip: 0.072,
          ink: hero ? strokeInk : shadeBack,
          width: 1.083,
          depth: 1.088,
          shift: (t) => [d * (n.includes("brow") ? -3.56 : hero ? 4.85 : 1.17) * ease(0.17, 0.62, t), 0, 0],
        });
      }
    }
  }
  // Shorten the stray points beside the eyes and leave the long diagonal alone.
  if (swept) {
    for (const p of s.h.parts) {
      const n = p.name,
        d = n.endsWith("-1") ? -1 : 1;
      if (n.startsWith("soft drop"))
        move(s.h, p, (v) => [d * 2.86 * ease(0.21, 0.52, v), 0, 6.8 * ease(0.25, 0.56, v)]);
      if (n === "scissor bed") move(s.h, p, (v, x, y, z) => [0, 0, -11.4 * ease(41, 69, x) * ease(1602, 1532, y)]);
      if (n === "scissor lap 7")
        move(s.h, p, (v) => [10.46 * ease(0.2, 0.62, v), 4.8 * ease(0.16, 0.7, v), -8.66 * ease(0.14, 0.64, v)]);
      if (n === "fore 2")
        move(s.h, p, (v) => [-7.9 * ease(0.26, 0.65, v), 2 * ease(0.24, 0.8, v), -4.39 * ease(0.13, 0.52, v)]);
      if (n === "fore 1" || n === "fore 0")
        move(s.h, p, (v) => [-3.65 * ease(0.19, 0.66, v), 3.1 * ease(0.64, 0.94, v), -11.72 * ease(0.13, 0.55, v)]);
      if (n === "fore 4") move(s.h, p, (v) => [4.8 * ease(0.49, 0.92, v), -1.6, 5.4 * ease(0.35, 0.73, v)]);
      if (n === "fore 3")
        move(s.h, p, (v) => [-3.8 * ease(0.41, 0.85, v), 7.43 * ease(0.62, 0.94, v), -4.27 * ease(0.18, 0.7, v)]);
      if (n === "fore 6")
        move(s.h, p, (v) => [-3.6 * ease(0.4, 0.91, v), 6.3 * ease(0.47, 0.96, v), 6.2 * ease(0.22, 0.76, v)]);
      if (n === "fore 7") move(s.h, p, (v) => [8.44 * ease(0.39, 0.9, v), 0, -3.26 * ease(0.22, 0.77, v)]);
    }
  }
  return s.bake(
    {
      x,
      z: -24,
      turn: swept ? -19 : soft ? 4 : layer ? 16 : 8,
      lean: swept ? -7 : 4,
      depth: crop ? 0.582 : 0.685,
      reach: crop ? 0.905 : 0.958,
      arcs: 2,
    },
    { floor: crop ? 1427 : 1371 },
  );
}
