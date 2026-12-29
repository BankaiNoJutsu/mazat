import { tieUp } from "./gather.mjs";
import { studio } from "./studio.mjs";
import { ease, bell } from "../salon/comb.mjs";
import { coil } from "../salon/bind.mjs";
import { vec, unit } from "../salon/comb.mjs";

export const strokeInk = { width: 0.197, face: 0.228, point: 0.071, from: 0.206, to: 1.081 };
export const wrapInk = { width: 0.227, face: 0.26, point: 0.067, from: 0.084, to: 1.104, lip: 0.079 };
export const band = (u, v, b) =>
  b ? 0.52 : 0.32 + 0.053 * Math.cos(v * 12.56637) + 0.11 * ease(0.32, 0.49, Math.abs(v - 0.5));
export const rope = (u, v, b) =>
  b
    ? 0.46
    : 0.045 +
      0.24 * ease(0.23, 0.49, Math.abs(u - 0.535)) +
      0.086 * ease(0.38, 0.47, Math.abs(u - 0.51)) -
      0.046 * bell(u - 0.394, 0.104);
function fan(rows) {
  const a = rows[1],
    b = rows[2],
    c = rows[0];
  for (let i = 0; i < 3; i++) c[i] = 1.538 * a[i] - 0.538 * b[i];
  return rows.map(([x, y, z, w, d], i) => {
    const r = ease(0, 6, i);
    return [
      x * (0.99 + 0.009 * r),
      y - 3.6 * (1 - r),
      z - 6 * (1 - r),
      Math.min(w * (0.525 + 0.475 * r), 24 + 6.3 * i),
      Math.min(d * (0.45 + 0.55 * r), 9 + 2 * i),
    ];
  });
}
function waves(s) {
  const { trace, head, surface, g, shadows } = s;
  head({ part: -5, dip: 2 });
  surface("back fall");
  // The hidden cap must land behind the visible low tuck even when
  // the camera looks through the gap between the ear and the shoulder.
  surface("nape underlayer", {
    role: "root",
    warp: (c) => {
      const lower = ease(1494, 1446, c.y) * ease(1375, 1412, c.y) * ease(59, 93, Math.abs(c.x));
      c.z -= (c.x < 0 ? 17.5 : 23) * lower;
      c.x *= 1 - 0.069 * lower;
      return c;
    },
  });
  const dirs = {
    "centre wave": [[-0.73, -0.91, 0.12], [-3, -6, 0], { start: 0.723, point: 0.629 }],
    "east wave": [[0.38, -1, -0.84], [1, 1, -7], { start: 0.692 }],
    "left tide": [[-1, -0.4, -0.68], [-1, 0, -1], { start: 0.709 }],
    "right tide": [[0.57, -0.92, -0.78], [1, 0, -2], { start: 0.7 }],
    "fall left": [[0.98, -0.52, 0.37], [3, -6, 2], { start: 0.728 }],
    "fall right": [[0.97, -0.28, 0.046], [7, -3, 3], { start: 0.749 }],
    "turn fringe": [[1, 0.81, -0.53], [2, -3, 3], { start: 0.42, point: 0.52 }],
    "loose bang": [[1, -0.35, 0.019], [-4, 2, 2], { point: 0.49 }],
    "small hook": [
      [1, 0.53, -0.24],
      [3, -2, 1],
    ],
    "cheek feather": [
      [-1, -0.23, 0.37],
      [3, -5, 2],
    ],
    "crown arc": [
      [0.57, -0.93, -0.18],
      [5, -2, 1],
    ],
    "near shoulder": [[-0.78, -0.37, 0.76], [0, 0, -5], { start: 0.786 }],
    "far shoulder": [[0.83, -1, 0.71], [0, -5, -1], { start: 0.713 }],
  };
  for (const [i, p] of g.parts.entries()) {
    const n = p.name;
    if (
      s.handled.has(n) ||
      /^whisper|left shoulder trace|right shoulder trace|left calligraphy|right calligraphy|part lace|crown bend|left veil|left lip|drift|tail echo/.test(
        n,
      )
    )
      continue;
    if (n === "centre wave") {
      s.draw(
        "back",
        n,
        [
          [2, 1655, -37, 8, 4],
          [6, 1658, -79, 26, 8],
          [13, 1626, -129, 42, 12],
          [2, 1565, -159, 48, 14],
          [-9, 1498, -165, 41, 12],
          [-6, 1438, -165, 41, 13],
          [16, 1352, -180, 41, 13],
          [17, 1303, -183, 29, 11],
          [7, 1254, -164, 13, 6],
          [-23, 1217, -160, 0.09, 0.04],
        ],
        {
          lead: dirs[n],
          n: 41,
          m: 9,
          back: 4,
          cup: 0.003,
          ink: { ...strokeInk, face: 0.305, width: 0.247, from: 0.27 },
        },
      );
      continue;
    }
    if (n === "west wave") {
      s.draw(
        "back",
        n,
        [
          [-7, 1660, -35, 11, 3],
          [-34, 1642, -105, 26, 8],
          [-54, 1586, -146, 40, 11],
          [-66, 1503, -148, 37, 10],
          [-70, 1416, -157, 37, 11],
          [-52, 1331, -175, 36, 11],
          [-46, 1282, -171, 24, 10],
          [-52, 1250, -157, 13, 6],
          [-86, 1231, -156, 0.07, 0.04],
        ],
        { n: 38, m: 8, cup: 0.0032, accent: true, ink: { ...strokeInk, face: 0.284, from: 0.277 } },
      );
      continue;
    }
    const drape = /^(fall |brush right|long curtain|.*shoulder|light off|swift)/.test(n);
    const zone =
      i <= 15
        ? "back"
        : drape
          ? "cheek"
          : /arc|cowlick/.test(n)
            ? "crest"
            : /feather|side echo|contour/.test(n)
              ? "cheek"
              : "fringe";
    (/^(centre wave|east wave|west wave|cowlick|turn fringe)/.test(n) ? s.panel : trace)(p, zone, {
      lead: dirs[n],
      shift:
        n === "deep turn"
          ? (v) => [4 * ease(0.34, 1, v), 0, -6.3 * ease(0.11, 0.52, v)]
          : n === "centre wave"
            ? (v) => [0, 0, -5 * ease(0.36, 0.58, v)]
            : n === "turn fringe"
              ? (v) => [0, 1, 6 * ease(0, 0.31, v)]
              : n.includes("shoulder")
                ? (v, c) => [0, -17 * ease(0.32, 0, v), -5 * ease(0.35, 0, v)]
                : null,
      edit: /^(fall |long curtain)/.test(n) ? fan : null,
      ink: { ...strokeInk, flank: drape, from: zone === "back" ? 0.33 : 0.173 },
      soft: zone === "back" || drape ? 0.037 : 0.046,
      tip: 0.089,
      depth: 1.11,
      accent: /^(fall right|west wave|left shoulder trace|loose bang|swift|minor arc)/.test(n),
    });
  }
  shadows.push(["turn fringe", "fall right", 29, 3, 6.2, 0.21, 0.26, 0.49, 0.846, 1, 39, 1]);
  return s.bake(
    { x: -4, z: 9, turn: 11, lean: -2, depth: 0.53, reach: 1.073, side: 0.8 },
    { floor: 1198, long: true, chain: { anchor: 1634, step: 151 } },
  );
}
function pony(s) {
  const { trace, surface, g, head } = s;
  head({ part: -10, dip: 1.95 });
  surface("lower hair tie", {
    role: "tie",
    island: band,
    warp: (p) =>
      p
        .sub(vec(0, 1441, -109))
        .multiply(vec(1.173, 1.27, 1.07))
        .add(vec(0, 1450, -113)),
  });
  s.draw(
    "crest",
    "ribbon inlet",
    [
      [0, 1544, -119, 24, 7],
      [0, 1508, -132, 50, 12],
      [0, 1483, -141, 45, 9],
      [0, 1462, -134, 37, 8],
      [0, 1449, -123, 26, 7],
      [0, 1437, -111, 17, 5],
    ],
    { cup: 0.0063, ink: { ...wrapInk, bias: 0.074 }, m: 9, back: 4 },
  );
  surface("low fall heart", {
    place: "back",
    warp: (p, u, v) =>
      p
        .sub(vec(0, 0, -109))
        .multiply(vec(0.903 - 0.27 * ease(0.35, 0.02, v), 1, 0.773))
        .add(vec(0, 0, -108)),
  });
  surface("arc core", { role: "root" });
  surface("soft hairline", { role: "root" });
  for (const p of g.parts) {
    const n = p.name;
    if (
      s.handled.has(n) ||
      /^(crown ground|roots|root satin|arc secondary|arc sidelight|arc overlay|collar)/.test(n)
    )
      continue;
    const i = Number(n.split(" ").at(-1));
    const lead = {
      "low fall section 0": [[0.57, -1, -0.27], [6, 0, -3], { start: 0.66 }],
      "low fall section 3": [[0.84, -1, -0.15], [6, -4, 0], { start: 0.63 }],
      "low fall section 6": [[-0.91, -1, 0.12], [-6, -4, 1], { start: 0.68 }],
      "short fall-1 -1": [[0.32, -1, -0.15], [1, -10, 3], { point: 0.67 }],
      "short fall1 1": [[-0.45, -1, 0.14], [-1, -8, 4], { point: 0.686 }],
    }[n];
    if (n.startsWith("free") || n.startsWith("low fall thin")) continue;
    if (n.startsWith("silk fringe")) {
      (n.includes("wisp") ? trace : s.panel)(p, "fringe", {
        lead: [1, 3, 6, 8].includes(i)
          ? [
              [0.09 * (i - 5), -1, -0.32],
              [0, [1.6, 0, 1, -0.2, 3, 0, -1, 1, 2][i], 0.71],
              { start: 0.61, point: 0.91 },
            ]
          : null,
        ink: { ...strokeInk, width: 0.16, face: 0.161, lip: 0.043 },
        accent: i === 2,
        width: 1.045,
      });
    } else if (n.startsWith("arc ")) {
      s.panel(p, "crest", {
        ink: { ...wrapInk, from: 0.233 },
        width: 1.016,
        depth: 1,
        loft: { square: 0.12, relief: 0.865 },
        shift: (v, p) => [
          Math.sign(p.x) * (i % 2 ? 2.8 : 0) * ease(0.2, 0.6, v),
          0,
          (i % 2 ? -2 : 1) * ease(0.1, 0.7, v),
        ],
        lead:
          n.startsWith("arc cascade") && [1, 5, 8, 11].includes(i)
            ? [[i < 7 ? 0.79 : -0.76, -0.53, 0.69], [0, 1, 0], { start: 0.74, point: 0.926 }]
            : null,
      });
    } else if (n.startsWith("low") || n.startsWith("lower")) {
      trace(p, "back", {
        lead,
        shift: (v, c) => [
          n.startsWith("lower tuck") ? -c.x * 0.54 * bell(c.y - 1447, 53) : 0,
          0,
          ([0, 1, 8].includes(i) ? -13 : 0) * ease(0.12, 0.215, v) + 17 * ease(0.149, 0, v),
        ],
        ink: { ...strokeInk, from: 0.174 },
        accent: /section [27]/.test(n),
        tip: 0.075,
      });
    } else
      (n.startsWith("short") ? s.panel : trace)(p, n.startsWith("pillar") ? "crest" : "cheek", {
        lead,
        tip: 0.087,
        accent: n === "free1",
      });
  }
  return s.bake(
    { x: -7, z: -26, lean: 1, turn: -5, depth: 0.47, reach: 0.89 },
    { floor: 1131, long: true, chain: { anchor: 1560, step: 118 } },
  );
}
function plaits(s) {
  const { head, g, trace, surface } = s;
  head({ part: 5, dip: 2.67 });
  for (const a of [-1, 1]) {
    s.draw(
      "cheek",
      "ear ribbon " + a,
      [
        [a * 33, 1638, 14, 7, 3],
        [a * 74, 1607, 53, 16, 6],
        [a * 91, 1562, 56, 17, 5.5],
        [a * 95, 1512, 46, 14, 6],
        [a * 90, 1479, 54, 10, 4],
        [a * 72, 1452, 72, 0.068, 0.03],
      ],
      { n: 24, m: 6, cup: 0.0021, ink: { ...strokeInk, face: 0.26, width: 0.238 } },
    );
  }
  surface("nape upsweep", { role: "root" });
  surface("wrap bed", {
    role: "root",
    warp: (pt) => pt.addScaledVector(unit(pt.x, 0, pt.z + 31), -4 * ease(1535, 1443, pt.y)),
  });
  s.draw(
    "back",
    "braid return",
    [
      [6, 1642, -78, 7, 3],
      [-26, 1603, -143, 28, 9],
      [-37, 1541, -162, 33, 11],
      [-31, 1487, -159, 31, 11],
      [-21, 1451, -153, 29, 9],
      [-33, 1416, -143, 15, 5],
      [-43, 1404, -123, 0.09, 0.04],
    ],
    {
      ink: { ...strokeInk, width: 0.27, face: 0.31, from: 0.125 },
      n: 30,
      m: 8,
      cup: 0.0092,
      lead: [[-0.48, -0.67, 0.644], [-5, 1, 2], { start: 0.63, point: 0.58 }],
    },
  );

  for (const p of g.parts) {
    const n = p.name;
    if (
      s.handled.has(n) ||
      /^(crown ground|roots|root satin|fine cowl edge|wrap neck trace|wrap last loose strand|short comet|side into plait|wrap back turn)/.test(
        n,
      )
    )
      continue;
    const a = n.includes("-1") ? -1 : 1;
    const i = Number(n.split(" ").at(-1));
    if (n.endsWith("crest")) continue;
    if (/^braid|^knot/.test(n)) {
      surface(p, {
        island: n.startsWith("braid") ? rope : band,
        place: "forward",
        ink: { flank: true },
        role: "plait",
      });
    } else if (n.startsWith("wrap")) {
      if (n.startsWith("wrap low hook")) continue;
      if (n.startsWith("wrap curl")) {
        s.draw(
          "cheek",
          "temple sweep " + a,
          [
            [a * 16, 1658, -25, 6, 3],
            [a * 67, 1648, -11, 23, 7],
            [a * 101, 1601, 0, 30, 9],
            [a * 122, 1536, -8, 39, 11],
            [a * 125, 1491, -17, 34, 10],
            [a * 113, 1451, -5, 22, 8],
            [a * 86, 1436, 19, 0.066, 0.03],
          ],
          { ink: { ...strokeInk, width: 0.214, from: 0.162, face: 0.274 }, n: 27, m: 8, edge: a, cup: 0.0082 },
        );
        continue;
      }
      const lead =
        n.startsWith("wrap fold") && [1, 4, 6].includes(i)
          ? [[i < 4 ? 0.64 : -0.73, -1, 0.62], [0, i === 4 ? 4 : -6, 0], { start: 0.621 }]
          : null;
      (n.startsWith("wrap fold") ? s.panel : trace)(p, "back", {
        lead,
        shift: (v) => [
          (i === 1 ? -4 : i === 6 ? 4 : 0) * ease(0.22, 0.63, v),
          0,
          (i === 4 ? -6 : i === 3 ? -9 : i === 5 ? -5 : 0) * ease(0.22, 0.57, v),
        ],
        ink: wrapInk,
        accent: i === 2,
        tip: 0.08,
      });
    } else if (n.startsWith("fore ")) {
      (n.endsWith("crest") ? trace : s.panel)(p, "fringe", {
        lead: [1, 3, 4, 7].includes(i)
          ? [
              [i < 3 ? 0.52 : i <= 4 ? 0.86 : -0.52, -1, -0.23],
              [i === 4 ? 3 : 0, i === 3 ? 3 : -3, 3],
              { point: 0.601 },
            ]
          : null,
        width: 1.016,
        shift: i === 0 || i === 8 || i === 7 ? (v) => [i === 0 ? 4 : -4, 0, -4 * ease(0.13, 0.52, v)] : null,
        tip: 0.089,
        ink: strokeInk,
        accent: i === 3,
      });
    } else if (/^tassel/.test(n)) {
      trace(p, "cheek", {
        lead: n.includes("split")
          ? null
          : [
              [a * 0.83, -1, 0.09],
              [3 * a, -6, 2],
            ],
        ink: { ...strokeInk, flank: true },
        accent: n.includes("split"),
      });
    } else {
      const lead = /^loose cowl/.test(n)
        ? [[-0.77 * a, -1, 0.3], [1 * a, -5, 3], { start: 0.508 }]
        : /^short comet/.test(n)
          ? [
              [a * 0.85, -0.68, 0.52],
              [3 * a, -3, 0],
            ]
          : null;
      (n.startsWith("loose cowl") ? s.panel : trace)(p, n.startsWith("lick") ? "crest" : "cheek", {
        lead,
        shift: n.startsWith("loose")
          ? (v) => [a * 4.5 * ease(0.12, 0.39, v), 0, 7 * ease(0.08, 0.41, v) * ease(0.92, 0.65, v)]
          : null,
        ink: strokeInk,
        accent: n.includes("edge"),
        tip: 0.075,
      });
    }
  }
  return s.bake({ x: 5, z: -6, lean: 3, turn: 8, reach: 0.89, depth: 0.59 }, { floor: 1267 });
}
function coiled(s) {
  const { g, head, surface, trace, h } = s;
  head({ part: 15, dip: 1.95 });
  const { warp, pigment } = tieUp({ y1: 1644 });
  surface("silk pull", { role: "root", warp });
  coil(h, {
    at: vec(0, 1651, -128),
    axis: unit(0.015, 0.68, -0.847),
    size: s.meta.compact ? 0.824 : 0.938,
    roll: 0.933,
    count: 7,
  });
  for (const p of g.parts) {
    const n = p.name;
    if (s.handled.has(n) || /^crown ground|^roots|^edge inlay|^spiral|^wave veil|^silk pull ear/.test(n)) continue;
    if (n === "wave fringe") {
      s.draw(
        "cheek",
        n,
        [
          [17, 1627, 43, 14, 5],
          [7, 1644, 68, 26, 9],
          [-21, 1636, 91, 39, 15],
          [-59, 1597, 89, 43, 13],
          [-83, 1547, 68, 36, 12],
          [-85, 1495, 61, 22, 8],
          [-82, 1444, 72, 17, 6],
          [-89, 1408, 65, 12, 5],
          [-90, 1384, 43, 7.3, 3],
          [-67, 1362, 41, 0.089, 0.04],
        ],
        {
          n: 39,
          m: 9,
          back: 4,
          ink: { ...strokeInk, face: 0.274, width: 0.222, overCollar: true },
          cup: 0.0092,
          lead: [[0.94, -0.4, -0.11], [3, -6, 2], { start: 0.786, point: 0.63 }],
        },
      );
      continue;
    }
    const d = n.includes("-") ? -1 : 1;
    let lead = {
      "wave fringe": [[0.84, -1, -0.62], [1, -5, 2], { start: 0.726, point: 0.55 }],
      "small curl": [[0.57, -1, 0.16], [4, 0, 1], { start: 0.52, point: 0.55 }],
      flip: [[-1, -0.49, -0.04], [3, 1, -3], { point: 0.46 }],
      "waved inner 1": [[0.78, -1, -0.12], [2, -5, 4], { start: 0.638, point: 0.51 }],
      "wave veil": [[-0.9, 0.27, -0.37], [-1, -6, -1], { start: 0.58, point: 0.541 }],
    }[n];
    if (n.startsWith("waved temple")) lead = [[0.51 * d, -1, -0.4], [d * 2, -3, 2], { start: 0.698 }];
    const fine = n.startsWith("wave end");
    const zone = /^(small curl|flip|wave veil)/.test(n)
      ? "fringe"
      : /^(wave |waved |silk pull ear)/.test(n)
        ? "cheek"
        : "crest";
    if (/^temple sweep main/.test(n)) lead = [[-d, 0.47, -0.62], [1, 2, -2], { start: 0.672, point: 0.74 }];
    (/^(temple sweep|wave fringe|knot feeder|temple tuck)/.test(n) ? s.panel : trace)(p, zone, {
      lead,
      shift: /^temple sweep/.test(n)
        ? (v, c) => [6.54 * d * Math.sin(v * Math.PI), 1.1, -1.43]
        : n === "wave fringe"
          ? (v, c) => [-2, 0, -4 * ease(0.66, 0.33, v)]
          : n === "flip"
            ? (v) => [2, -1, -10 * ease(0.14, 0.47, v)]
            : n === "wave end -1"
              ? (v) => [5, 0, -3]
              : null,
      accent: /^(wave end|waved inner|temple sweep main)/.test(n),
      tip: zone !== "crest" ? 0.067 : null,
      soft: 0.045,
      depth: 1.11,
      width: fine ? 0.89 : 1,
      ink: zone !== "crest" ? strokeInk : { ...wrapInk, from: 0.04, peak: 0.52 },
    });
  }
  return s.bake({ x: 15, z: 10, lean: 3, turn: -15, reach: 0.79, depth: 0.47, arcs: 1 }, { floor: 1354, pigment });
}
export function third(key) {
  const s = studio(key, { compact: key === "bun1", long: key === "waves" || key === "pony" });
  return { waves, pony, plaits, bun: coiled, bun1: coiled }[key](s);
}
