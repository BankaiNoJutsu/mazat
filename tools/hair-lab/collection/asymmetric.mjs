import { studio, reference } from "./studio.mjs";
import { base, bank, directed, rootParts, brim, shadeBack } from "./short.mjs";
import { strokeInk, wrapInk, band } from "./third.mjs";
import { ease, unit, vec, radial } from "../salon/comb.mjs";
import { tieUp } from "./gather.mjs";

export const muted = { ...strokeInk, face: 0.198, point: 0.052, width: 0.166, from: 0.205 };
export function bound(s, p, a) {
  const n = p.name;
  if (n === "silk pull") {
    s.surface(p, { role: "root" });
    return true;
  }
  if (/^edge inlay|^silk pull ear/.test(n)) return true;
  if (!n.startsWith("temple sweep")) return false;
  const main = n.includes("main"),
    top = n.includes("upper");
  // Hinge the temple near the hairline and send the other end to the
  // fastening. Both ends must remain embedded when the tail moves.
  const lead = main ? directed(s, p, [a, 1, -1.63], { point: 0.81 }) : null;
  s.panel(p, "crest", {
    lead,
    ink: { ...wrapInk, from: 0.076, peak: 0.51, face: top ? 0.22 : 0.3 },
    accent: main,
    loft: { square: 0.29, relief: 0.91 },
    shift: (v, c) => [a * (main ? 5.28 : 3.27) * Math.sin(v * Math.PI), top ? 0.82 : 0, -2.78 * ease(0.14, 0.64, v)],
  });
  return true;
}
export function ear(s, p, a, i) {
  const n = p.name;
  if (/^(high band|flare band)/.test(n)) {
    s.surface(p, {
      role: "tie",
      island: band,
      warp:
        n === "high band"
          ? (v) =>
              v
                .sub(vec(0, 1618, -143))
                .multiply(vec(1.22, 1.16, 1.19))
                .add(vec(0, 1618, -153))
          : undefined,
    });
    return true;
  }
  if (!/^ear-?1 /.test(n)) return false;
  if (/silk| lip/.test(n)) return true;
  const main = n.endsWith("length");
  const lead = main
    ? [[-0.42 * a, -1, 0.49], [a === 1 ? -1 : 2, a === 1 ? -5 : 3, 1.65], { start: 0.596, point: 0.795 }]
    : null;
  s.panel(p, "cheek", {
    lead,
    ink: main ? shadeBack : muted,
    accent: n.endsWith("facing"),
    shift: (v, c) => [a * (main ? 5.45 : 0.78) * ease(0.22, 0.57, v), 0, 2.13 * ease(0.55, 0.88, v)],
  });
  return true;
}
export function asymmetric(key) {
  const long = key === "sides",
    high = key === "angled",
    bang = key === "bangs",
    bob = key === "sidebob";
  const s = studio(key, { long, crop: !long }),
    { g, trace, panel, surface } = s;
  const origin = long ? [2, -15, 1] : high ? [12, -15, -6] : bang ? [0, -18, 0] : [24, -17, -9];
  base(s, origin[0]);
  for (const p of g.parts) {
    const n = p.name,
      i = Number(n.split(" ").at(-1)),
      a = n.includes("-1") ? -1 : 1;
    if (
      s.handled.has(n) ||
      rootParts.test(n) ||
      /^needle|crest$|wisp$|^overlap|^free|^back flick|^cut line|^tip/.test(n)
    )
      continue;
    if (long && (/ fold$/.test(n) || /^angled half/.test(n))) continue;
    if (bound(s, p, a) || ear(s, p, a, i)) continue;
    if (n.startsWith("arc cascade")) {
      if (i === 0 || i === (bob ? 8 : 9)) {
        const d = i === 0 ? -1 : 1;
        s.draw(
          "cheek",
          "face fold " + d,
          [
            [d * 44, 1649, -18, 7, 3],
            [d * 85, 1620, 23, 21, 7],
            [d * 112, 1560, 39, 30, 10],
            [d * 122, 1509, 28, 30, 9],
            [d * 121, 1466, 24, 26, 8],
            [d * (bang ? 113 : 108), 1431, 28, 19, 6],
            [d * (bang ? 126 : 72), bang ? 1404 : 1391, 42, 0.09, 0.047],
          ],
          {
            edge: d,
            n: 29,
            cup: 0.0087,
            ink: shadeBack,
            accent: d === 1,
            lead: bang ? null : [[-d * 0.91, -0.67, 0.17], [-d * 2, -2.6, 1.6], { start: 0.645, point: 0.56 }],
          },
        );
        continue;
      }
      if (bang) {
        trace(p, "back", {
          width: 1.082,
          shift: (v, c) => [0, 0, -4 * ease(0.08, 0.7, v)],
          ink: shadeBack,
          lead: i === 3 || i === 7 ? directed(s, p, [0, -3, 2]) : null,
        });
        continue;
      }
      bank(s, p, i, { scallop: 0.56, end: bang ? -2 : 1.37 });
      continue;
    }
    if (n.endsWith("heart")) {
      surface(p, {
        role: long ? "liner" : "root",
        place: long ? "back" : "head",
        warp: (c, u, v) => c.addScaledVector(radial(c), -2.3 * ease(0.12, 0.7, v)),
      });
      continue;
    }
    if (/^side silk/.test(n)) {
      // Come from high on the crown, cross the temple exactly once,
      // then narrow at the moving end rather than directly over the eye.
      const f = high ? 1444 : bang ? 1418 : 1432;
      s.draw(
        "cheek",
        n,
        [
          [a * 32, 1653, 8, 8, 3],
          [a * 63, 1630, 52, 21, 6],
          [a * 86, 1593, 68, 28, 9],
          [a * 100, 1543, 62, 26, 9],
          [a * 98, 1492, 57, 21, 8],
          [a * 89, f + 25, 56, 14, 5],
          [a * (high ? 66 : 60), f - (a < 0 ? 5 : 0), 53, 0.082, 0.046],
        ],
        {
          edge: a,
          lead: [[-a * 0.94, -0.57, 0.119], [-a * 1.8, -3, 3], { start: 0.604, point: 0.553 }],
          m: 8,
          n: 29,
          back: 3,
          cup: 0.0078,
          balance: 0.021,
          ink: { ...strokeInk, width: 0.251, from: 0.156, face: 0.282, gleam: 0.034 },
        },
      );
      continue;
    }
    if (/^side tie|^silk fall/.test(n)) {
      if (n.includes("thin")) continue;
      const sign = i < 4 ? 1 : -1;
      const lead = [0, 2, 5].includes(i)
        ? directed(s, p, long ? [sign * 5.78, i === 0 ? -8 : 1.53, 1.24] : [-3.64, i === 2 ? -8 : 1.58, 4], {
            start: 0.64,
            point: 0.571,
          })
        : null;
      trace(p, long ? "tail" : "nape", {
        lead,
        ink: { ...strokeInk, face: 0.286, from: 0.163 },
        tip: 0.079,
        depth: 1.154,
        width: 1.05,
        accent: i === 2,
        shift: (v) => [
          high ? (3.1 + 2 * Math.sin(i)) * ease(0.11, 0.5, v) : 0,
          0,
          Math.cos(2.64 * i) * 3.42 * ease(0.3, 0.52, v) + (high && i === 5 ? 7 * ease(0.08, 0.41, v) : 0),
        ],
      });
      continue;
    }
    if (n.startsWith("silk fringe ")) {
      panel(p, "fringe", {
        ink: brim,
        accent: i === 2,
        width: 1.02,
        loft: { square: 0.18, relief: 0.895 },
        lead: [0, 3, 5, 8].includes(i)
          ? [
              [0.08 * (i - 4), -1, -0.225],
              [0, i === 3 ? -2.6 : i === 5 ? 1 : -0.74, 1.67],
              { point: 0.887, start: 0.64 },
            ]
          : null,
      });
      continue;
    }
    if (n.startsWith("fore ")) {
      const tip = {
        angled: { 1: [0.58, -1, -0.13], 3: [-0.54, -1, -0.72], 4: [-0.75, -1, -0.123], 5: [-0.86, -1, -0.31] },
        bangs: { 0: [0.74, -1, -0.1], 3: [0.86, -1, -0.28], 4: [-0.7, -1, 0.061], 6: [-0.61, -1, -0.41] },
        sidebob: { 1: [0.52, -1, -0.16], 3: [-0.79, -1, -0.48], 4: [-0.77, -1, -0.37] },
      }[key][i];
      const lead = tip
        ? [tip, [tip[0] * 3.84, i === 4 ? -4.1 : i === 3 ? 1.7 : -2.66, 1.46], { start: 0.48, point: 0.605 }]
        : null;
      panel(p, "fringe", {
        lead,
        ink: { ...strokeInk, gleam: i % 2 ? 0.049 : 0 },
        accent: i === 3,
        shift: (v) => [
          (i === 4 ? -1.4 : 1.08) * v,
          0,
          (i === 4 ? 4.32 : i === 3 && bang ? -2 : i === 0 || i >= 6 ? -2.24 : 1.83) * ease(0.12, 0.68, v),
        ],
      });
    } else if (high && n.startsWith("jaw")) {
      s.draw(
        "cheek",
        n,
        [
          [a * 33, 1655, -12, 8, 3],
          [a * 82, 1626, 10, 23, 6],
          [a * 107, 1570, 21, 29, 10],
          [a * 117, 1508, 21, 28, 9],
          [a * 113, 1444, 20, 22, 8],
          [a * 94, 1404, 36, 12, 4],
          [a * 78, 1388, 47, 0.08, 0.036],
        ],
        {
          edge: a,
          lead: [[-0.86 * a, -0.63, 0.42], [-2 * a, 0, 1], { start: 0.58, point: 0.587 }],
          ink: { ...strokeInk, peak: 0.621 },
          accent: a > 0,
        },
      );
    } else if (/^graduation/.test(n)) {
      trace(p, "nape", { low: true, soft: 0.062, tip: 0.09, width: 0.883 });
    } else if (n.startsWith("lick")) {
      trace(p, "crest", { fine: true, tip: 0.071, width: 0.827 });
    } else if (/^part turn/.test(n)) {
      trace(p, "fringe", { lead: [[1, -0.33, -0.6], [4, -2, 4], { point: 0.583 }], ink: strokeInk });
    } else if (bob && /^(inside|ribbon)/.test(n)) {
      continue;
    } else if (n.startsWith("split end ")) {
      continue;
    } else {
      const feature = /^ribbon|^jaw|^angled half/.test(n);
      const lead = feature
        ? [
            [-a * (long ? 0.58 : 0.92), -0.84, 0.23],
            [-a * 3.2, a === 1 ? -2.6 : -5, 3.41],
            { start: 0.612, point: long ? 0.74 : 0.583 },
          ]
        : null;
      trace(p, "cheek", {
        lead,
        tip: 0.078,
        accent: /^ribbon|^jaw/.test(n),
        ink: feature ? strokeInk : muted,
        depth: 1.09,
        soft: 0.036,
        shift: (v) => [
          a * ((feature ? 4 : 1.74) * ease(0.31, 0.71, v) - (high ? 7 : 17) * ease(0.82, 0.29, v)),
          0,
          (feature ? 2.56 : -1.41) * ease(0.12, 0.674, v),
        ],
      });
    }
  }
  if (bang || bob) {
    // Under the rounded outer bank keep the nape unbroken, with staggered
    // lower tips, not a visible cut across the liner.
    for (const d of [-1, 1]) {
      s.draw(
        "nape",
        "return " + d,
        [
          [d * 24, 1564, -117, 9, 4],
          [d * 31, 1530, -134, 46, 10],
          [d * 27, 1487, -138, 51, 10],
          [d * 17, 1446, -133, 34, 8],
          [d * 17, 1416, -122, 25, 5],
          [d * 25, 1407, -104, 0.086, 0.043],
        ],
        { ink: { ...strokeInk, low: true }, edge: d, n: 22, m: 7, cup: 0.0097 },
      );
    }
  }
  return s.bake(
    {
      x: origin[0],
      z: origin[1],
      lean: origin[2],
      turn: high ? 18 : bob ? -11 : 2,
      depth: long ? 0.46 : 0.62,
      reach: high ? 0.85 : 0.947,
      arcs: high || long ? 1 : 2,
      gather: long,
    },
    {
      floor: long ? 1237 : 1392,
      chain: { anchor: 1575, step: 118 },
      ...(long ? { pigment: tieUp({ y1: 1618 }).pigment } : {}),
    },
  );
}
