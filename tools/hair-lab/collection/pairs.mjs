import { studio, reference } from "./studio.mjs";
import { base, directed, rootParts, shadeBack, bank } from "./short.mjs";
import { bound, muted } from "./asymmetric.mjs";
import { strokeInk, wrapInk, band } from "./third.mjs";
import { fringe } from "./shaggy.mjs";
import { move } from "./sweep.mjs";
import { ease, radial } from "../salon/comb.mjs";

export function pair(s, p, { long = false, low = false, high = false, twist = 0 } = {}) {
  const n = p.name,
    a = n.includes("-1") ? -1 : 1,
    i = Number(n.split(" ").at(-1));
  if (/^(band |crest tie )/.test(n)) {
    s.surface(p, { role: "tie", island: band });
    return true;
  }
  if (!/^(long pair|tucked pair|pigtail |long pencil|looping side|lilting)/.test(n)) return false;
  if (n.endsWith("heart")) {
    const pos = low ? "front" : "back";
    s.surface(p, {
      place: pos,
      ink: { tailCore: !long && !low, drape: long, flank: low },
      warp: (c, u, v) => c.addScaledVector(radial(c), -1.42 * ease(0.07, 0.63, v)),
    });
    return true;
  }
  if (/thin/.test(n)) return true;
  const line = n.includes("section");
  const feature = i === 0 || i === (long ? 3 : 2);
  const accent = i === 1 || i === 6 || (!line && a > 0);
  const offset = (angle) => [
    a * (angle + (a === 1 ? 3 : 0)),
    (i === 0 ? -9 : i === 3 ? -3 : i === 2 ? 5 : 0) + (a === 1 ? 2.4 : -1.6),
    low ? 2 : 0,
  ];
  const lead = !feature
    ? null
    : long
      ? [[a * (i === 0 ? 0.414 : -0.246), -0.98, 0.734], offset(i === 0 ? -6 : 7), { start: 0.709, point: 0.62 }]
      : low
        ? [[-a * (i === 0 ? 0.254 : 0.455), -1, 0.61], offset(-2), { start: 0.676, point: 0.633 }]
        : [
            [a * (i === 0 ? (high ? -0.576 : -1.27) : -0.663), -0.92, i === 0 ? 0.375 : -0.281],
            offset(i === 0 ? -5 : 1),
            { start: 0.676, point: 0.591 },
          ];
  const ink = {
    ...strokeInk,
    width: long ? 0.245 : 0.212,
    face: long ? 0.32 : 0.258,
    from: 0.075,
    peak: 0.561,
    flank: low,
    drape: long,
  };
  const move = (v, c) => {
    const t = ease(0.14, 0.68, v),
      arc = Math.sin(v * Math.PI),
      h = long ? 13 : high ? 6 : 2.5;
    const push = i === 0 ? 1 : i === 4 ? -0.66 : 0.2;
    const lift = high && !long ? ease(0, 0.36, v) * ease(0.65, 0, v) : 0;
    return [
      a * (arc * h * push + twist * t + lift * 3.52),
      (a === -1 ? 0 : 1.36) * t + lift * 13,
      (low ? (i === 2 ? 7.3 : 2.4) : i === 3 ? -4.84 : i === 4 ? 3.6 : -2.08) * t,
    ];
  };
  // Flow one tail over the far shoulder and its partner over the near
  // side. Stagger both the bend and the cut so they keep a common rhythm.
  const zone = low ? "cheek" : "tail";
  (long && line && i !== 6 ? s.panel : s.trace)(p, zone, {
    lead,
    accent,
    ink,
    soft: long ? 0.036 : 0.043,
    edge: a,
    width: line ? 1.04 : 0.83,
    depth: 1.09,
    tip: 0.083,
    shift: move,
    loft: { square: 0.197, relief: 0.85 },
  });
  return true;
}
function wings(s, p, i) {
  const a = p.name.includes("-1") ? -1 : 1;
  if (p.name === "shaded hairline") {
    s.surface(p, { role: "root" });
    return;
  }
  if (p.name.startsWith("under sweep") || p.name === "media1") return;
  if (p.name.startsWith("soft underpart")) {
    s.draw(
      "fringe",
      "parting fold",
      [
        [3, 1653, 7, 7, 3],
        [4, 1641, 48, 11, 4],
        [8, 1613, 81, 18, 7],
        [19, 1581, 97, 18, 5.2],
        [38, 1552, 93, 14, 5],
        [59, 1536, 76, 6.7, 3],
        [69, 1523, 59, 0.077, 0.03],
      ],
      {
        lead: [[0.47, -0.53, -0.68], [0, -2, 2], { start: 0.535, point: 0.61 }],
        ink: strokeInk,
        cup: 0.006,
        n: 26,
        m: 7,
      },
    );
    return;
  }
  if (p.name.startsWith("fore ")) {
    const d = reference(s.g, p).tip.x < 0 ? -1 : 1;
    const lead =
      i === 2 || i === 5 || i === 3
        ? [[d * 0.837, -0.723, -0.57], [1.5 * d, i === 3 ? 2 : -4, 1.64], { start: 0.535, point: 0.79 }]
        : null;
    s.panel(p, "fringe", {
      lead,
      accent: i === 5,
      width: 1.073,
      ink: { ...strokeInk, face: 0.258, peak: 0.619 },
      shift: (v) => [d * 1.17 * ease(0.21, 0.52, v), 0, (i === 2 || i === 5 ? 3.72 : 0) * Math.sin(Math.PI * v)],
    });
  } else if (p.name.startsWith("long arc")) {
    s.draw(
      "cheek",
      p.name,
      [
        [37 * a, 1659, -2, 6, 2],
        [71 * a, 1632, 38, 19, 7],
        [103 * a, 1581, 55, 24, 8.5],
        [109 * a, 1518, 45, 23, 7.5],
        [106 * a, 1460, 38, 19, 6],
        [92 * a, 1413, 46, 15, 6],
        [78 * a, 1391, 49, 9, 3],
        [59 * a, a === 1 ? 1381 : 1371, 54, 0.077, 0.038],
      ],
      {
        lead: [[-0.82 * a, -0.66, 0.39], [a * 2.47, a === 1 ? 3.1 : -2.7, 3.3], { start: 0.588, point: 0.614 }],
        accent: a > 0,
        edge: a,
        ink: { ...strokeInk, overCollar: true, face: 0.273, width: 0.202 },
        cup: 0.0057,
        n: 31,
        m: 7,
      },
    );
  } else if (/^(inner curtain|parallel fold|tucked away|media)/.test(p.name)) {
    if (p.name.startsWith("parallel")) return;
    s.trace(p, "cheek", {
      tip: 0.066,
      ink: { ...muted, overCollar: true },
      width: 0.93,
      shift: (v) => [a * 2.46 * ease(0.3, 0.8, v), 0, -1.87],
    });
  } else throw Error("Unhandled tail element " + p.name);
}
export function pairs(key) {
  const long = key === "bunches",
    low = key === "lowtails",
    twin = key === "twintails",
    high = key === "shorttails";
  const s = studio(key, { long, crop: !long && !low, shortTail: twin || high });
  const x = twin ? 4 : long ? -13 : high ? -11 : 1;
  base(s, x);
  for (const p of s.g.parts) {
    const n = p.name,
      a = n.includes("-1") ? -1 : 1,
      i = Number(n.split(" ").at(-1));
    if (s.handled.has(n) || rootParts.test(n) || / crest$|^free|^arc nested|^under forelock/.test(n)) continue;
    if (pair(s, p, { long, low, high, twist: high ? 5.6 : long ? -7.48 : low ? 3.6 : 1.327 }) || bound(s, p, a))
      continue;
    if (twin) {
      wings(s, p, i);
      continue;
    }
    if (low && /^fore (0|1|7|8)$/.test(n)) {
      const d = i < 2 ? -1 : 1;
      s.panel(p, "fringe", {
        ink: muted,
        shift: (v, c) => {
          const f = ease(0.176, 0.454, v);
          return [-d * f * 1.8, -2 * f, -6.4 * f];
        },
      });
      continue;
    }
    if (n.startsWith("arc cascade")) {
      if (!high && (i === 0 || i === 9)) {
        const d = i === 0 ? -1 : 1;
        s.draw(
          "cheek",
          "jaw panel " + d,
          [
            [d * 37, 1654, -11, 10, 3],
            [d * 85, 1622, 13, 25, 8],
            [d * 106, 1578, 32, 32, 10],
            [d * 115, 1528, 30, 33, 13],
            [d * 118, 1481, 33, 29, 10],
            [d * 109, 1449, 32, 20, 7],
            [d * 88, 1426, 31, 11, 5],
            [d * 61, low ? 1423 : 1407, 44, 0.09, 0.04],
          ],
          {
            lead: [[-d, -0.145, 0.531], [-2 * d, 3 * d, 2], { start: 0.584, point: 0.584 }],
            ink: { ...strokeInk, face: 0.281, from: 0.147 },
            n: 28,
            m: 8,
            edge: d,
            balance: 0.138,
            cup: 0.006,
          },
        );
        continue;
      }
      bank(s, p, i, { scallop: high ? 0.13 : 0.976, top: long || low, end: low ? -1.87 : 1.28 });
      if (high && i === 4) {
        move(s.h, s.h.data[n].el, (v) => [0, 0, -4.86 * ease(0.22, 0.63, v) * ease(1, 0.79, v)]);
      }
    } else if (n.startsWith("silk fringe")) {
      const lead = [2, 5, 7].includes(i)
        ? directed(s, p, [0.74, i === 5 ? -2.78 : 1.41, 1.36], { point: 0.819, start: 0.558 })
        : null;
      s.panel(p, "fringe", {
        lead,
        accent: i === 7,
        width: 1.038,
        ink: { ...muted, face: 0.224, from: 0.18 },
        shift: (v) => [(i === 6 ? -4.1 : i === 5 ? 1.3 : 0) * ease(0.18, 0.71, v), 0, -2.18 * ease(0.41, 0.77, v)],
        loft: { square: 0.31, relief: 0.83 },
      });
    } else if (n.startsWith("fore ")) {
      fringe(
        s,
        p,
        i,
        high
          ? { chosen: [1, 3, 5, 6], kick: [0.78, 0.51, 0.84, -0.385], turn: 0.22, style: 1, outer: 0.77 }
          : {
              chosen: [2, 3, 4, 6],
              kick: [0.72, 0.46, -0.38, -0.734],
              accent: 4,
              raise: 3.34,
              size: 1.087,
              outer: -0.29,
            },
      );
    } else if (n.startsWith("cast ")) {
      s.trace(p, "fringe", {
        lead: i === 0 ? [[0.73, -1, -0.19], [2, 0, 2], { point: 0.51 }] : null,
        tip: 0.065,
        ink: muted,
        shift: (v) => [0, 0, 3.66 * ease(0.2, 0.51, v)],
      });
    } else if (n.startsWith("lick")) s.trace(p, "crest", { ink: muted });
    else if (/^(cheek ribbon|cusp|jawline hair|side silk|high curl)/.test(n)) {
      if (n.startsWith("jawline") || n.startsWith("cusp")) continue;
      if (n.startsWith("cheek ribbon")) {
        const z = low ? 4 : -1;
        s.draw(
          "cheek",
          n,
          [
            [32 * a, 1652, 6, 9, 3.6],
            [72 * a, 1619, 59, 22, 7],
            [94 * a, 1569, 64 + z, 24, 8.5],
            [100 * a, 1511, 50 + z, 21, 8],
            [95 * a, 1473, 49 + z, 17, 6.5],
            [85 * a, 1453, 52 + z, 11, 4],
            [62 * a, low ? 1432 : 1422, 55 + z, 0.068, 0.031],
          ],
          {
            lead: [
              [-a * 0.974, -0.428, 0.064],
              [-a * 3.41, a === 1 ? 4.21 : -2, 0.77],
              { start: 0.59, point: 0.596 },
            ],
            accent: a < 0,
            ink: { ...strokeInk, from: 0.132, face: 0.21 },
            edge: a,
            cup: 0.005,
            n: 27,
            m: 7,
          },
        );
        continue;
      }
      const main = /^(cheek ribbon|high curl)/.test(n);
      (high && main ? s.trace : s.panel)(p, "cheek", {
        tip: 0.064,
        lead: main
          ? [[-a * (high ? 0.733 : 0.924), -0.86, 0.11], [0, -4 + a * 1.73, 2], { point: 0.53, start: 0.602 }]
          : null,
        ink: main ? strokeInk : muted,
        width: main ? 1.062 : 0.929,
        accent: main && a < 0,
        shift: (v) => [
          a * (main ? 4.7 : 1.52) * ease(0.12, 0.54, v),
          0,
          (main ? 3.62 : -0.45) * ease(0.16, 0.45, v),
        ],
      });
    } else throw Error("Unhandled pair element " + n);
  }
  return s.bake(
    {
      x,
      z: -19,
      turn: high ? 21 : twin ? -6 : 3,
      lean: high ? 14 : twin ? 2 : -5,
      depth: 0.665,
      reach: twin ? 0.789 : 0.921,
      arcs: twin ? 1 : 2,
      gather: high ? "half" : twin,
    },
    { floor: long ? 979 : low ? 1253 : 1360, chain: long ? { anchor: 1590, step: 131 } : undefined },
  );
}
