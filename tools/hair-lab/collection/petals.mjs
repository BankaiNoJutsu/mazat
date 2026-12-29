import { move } from "./sweep.mjs";
import { vec, unit, radial, rad, ease } from "../salon/comb.mjs";
import { rear, neckline } from "../whole/comb.mjs";
import { studio, reference } from "./studio.mjs";
import { strokeInk, wrapInk } from "./third.mjs";
import { base, directed, rootParts, shadeBack } from "./short.mjs";

// Shape the rear as overlapping lengths of unequal width. Angle is
// measured outward from the nape, in the head's rest frame. One broad
// dominant curve each side of the part, with smaller turns inset below.
export function petals(
  s,
  {
    count = 9,
    offset = 0,
    roll = 1,
    curl = -7,
    hem = 1435,
    volume = 0,
    lean = 0,
    round = 0,
    split = 0,
    fan = -6,
    wiggle = 1,
    shorten = 0,
    earGap = 0,
  } = {},
) {
  const row = (a, x, y, r, z, w, d) => [x + r * Math.sin(rad(a)), y, -30 - z * Math.cos(rad(a)), w, d];
  const low = [-74, -59, -41, -19, 4, 20, 39, 57, 73].map(
    (a) => a - Math.sign(a) * earGap * ease(44, 71, Math.abs(a)),
  );
  neckline(
    s.draw,
    low.map((a, i) => [
      a,
      [2, 4, 7, -11, 6, 10, 1, -8, -6][i],
      Math.min(hem > 1445 ? 1460 : 1469, hem + 2 + [9, 1, 4, -5, 5, -4, 2, 6, 10][i] + Math.abs(a) * shorten),
      18.7,
    ]),
    { fan },
  );
  for (let i = 0; i < count; i++) {
    const v = i / (count - 1),
      side = v < 0.5 ? -1 : 1,
      t = 2 * v - 1;
    const a = t * 77 + wiggle * 2.65 * Math.sin(i * 3.74),
      c = Math.cos(rad(a));
    const b = a + lean * c,
      k = b + roll * c * 9 + side * split;
    const tuck = earGap * ease(0.34, 1, Math.abs(t));
    const under = k * (1 - 0.044 * tuck) + 0.044 * tuck * side * 48;
    const end = hem + Math.abs(a) * shorten + 16 * Math.abs(t) ** 2 + wiggle * (9 * Math.sin(i * 4.31 - 0.34) - 3);
    const volumeAt = volume + wiggle * 4.91 * Math.cos(i * 2.34 - 0.7);
    const curve = roll * 11 * c + side * split;
    const angle = under + curl * side + roll * 3.36;
    const size = (185 / count + 3.5) * (1.03 + 0.147 * Math.sin(i * 2.89)) + 0.8 * round;
    const reach = size * (0.42 - 0.24 * Math.abs(t)) * round + 0.098;
    const r = volumeAt;
    const primary = i === 2 || i === Math.floor(count * 0.5) || i === count - 3;
    const exitX = Math.cos(rad(angle)) * (curve * 0.37 + curl * side) - Math.sin(rad(angle)) * 15;
    const lead = primary
      ? [
          [exitX, -24, 14 * c + 4],
          [side * (i % 2 ? 3 : -1), -4, -0.75],
          { start: 0.67, point: round ? 0.844 : 0.584 },
        ]
      : null;
    const compact = ease(1402, 1465, end);
    const contour = [
      row(a - lean * 0.68, offset * 0.67, 1652, 49, 52, 8, 3),
      row(a, offset * 0.43, 1625, 89, 101, size * 0.84, 8),
      row(b, offset * 0.23, 1585, 110 + r, 124 + r, size * 1.28, 11),
      row(0.69 * k + 0.31 * under, 0, 1540, 115 + r, 127 + r, size * 1.28, 11.8),
      row(under + 0.17 * curve, 0, 1504, 108 + r, 122 + r, size * 1.18, 10),
      row(
        under + 0.08 * curve + 0.53 * (angle - under),
        0,
        end + 0.32 * (1501 - end),
        89 + r + 9 * compact + 3 * round,
        103 + r + 7 * compact,
        size * (0.783 + 0.07 * round),
        7,
      ),
      row(angle, 0, end, 77 + r + 6 * compact + 5 * round, 82 + r + 8 * compact + 6 * round, reach, reach * 0.356),
    ];
    s.draw("back", "swept petal " + i, contour, {
      n: 28,
      edge: side,
      m: 7,
      back: 3,
      cup: 0.0067,
      balance: 0.116,
      facing: rear,
      lead,
      accent: i === 2 || i === count - 2,
      ink: { ...shadeBack, width: 0.217, face: 0.259, peak: 0.753, from: 0.236, lip: 0.084 },
    });
  }
}
const entries = {
  pixie: { x: -7, lean: 6, z: -27, roll: 0.93, curl: -7, split: 0, volume: -1, hem: 1427 },
  sidepix: { x: 22, lean: -13, z: -18, roll: -1.16, curl: -9, split: -3, volume: 0, hem: 1430 },
  splitpix: { x: -10, lean: 12, z: -24, roll: 1.12, curl: 2, split: -6, volume: 2.4, hem: 1429 },
  roundpix: {
    x: -12,
    lean: 4,
    z: -32,
    roll: 0.83,
    curl: -4,
    split: 0,
    volume: 4.6,
    hem: 1430,
    round: 0.915,
    wiggle: 0.74,
  },
};
export function pixies(key) {
  const s = studio(key, { crop: true }),
    { g, trace, panel } = s;
  const r = entries[key],
    long = key === "sidepix",
    round = key === "roundpix",
    split = key === "splitpix";
  base(s, r.x);
  petals(s, { ...r, offset: r.x, count: round ? 10 : 9, earGap: round ? 0 : long ? 14 : 15 });
  for (const p of g.parts) {
    const n = p.name,
      i = Number(n.split(" ").at(-1)),
      d = n.includes("-1") ? -1 : 1;
    if (
      s.handled.has(n) ||
      rootParts.test(n) ||
      /^back |^ear arch|^root tuck|^shadow|^side wing|flute$|crest$|^air|^thin|^fine arc|^brush across|^crown chain|^pixie curve rim|^calligraphy/.test(
        n,
      )
    )
      continue;
    if (round && /^pixie curve (turned tip|twist|fold back)/.test(n)) continue;
    if (round && n.startsWith("pixie curve temple petal")) {
      s.draw(
        "cheek",
        n,
        [
          [d * 67, 1646, -24, 7, 3],
          [d * 100, 1602, -7, 24, 9],
          [d * 119, 1543, -6, 38, 10],
          [d * 121, 1492, -6, 33, 10],
          [d * 113, 1460, 5, 19, 7],
          [d * 95, 1441, 26, 0.08, 0.04],
        ],
        {
          edge: d,
          n: 28,
          lead: [[-d * 0.766, -0.485, 0.84], [d * 2.1, -1.1, 2.7], { start: 0.612, point: 0.682 }],
          ink: shadeBack,
        },
      );
      continue;
    }
    if (n.startsWith("fore ")) {
      const chosen = { pixie: [1, 3, 4, 6], sidepix: [1, 3, 5, 7], splitpix: [1, 4, 5, 7], roundpix: [1, 3, 5, 6] }[
        key
      ];
      const values = {
        pixie: [0.72, 0.58, -0.468, -0.53],
        sidepix: [0.47, -0.38, 0.5, -0.74],
        splitpix: [0.94, -0.66, -0.74, -0.34],
        roundpix: [0.42, -0.64, -0.59, -0.72],
      };
      const a = values[key][chosen.indexOf(i)];
      const lead = a
        ? [
            [a, -1, -0.289],
            [2.65 * a, i === 5 ? -4.85 : i === 3 ? -2.73 : 1.6, 1.68],
            { start: 0.481, point: 0.566 },
          ]
        : null;
      panel(p, "fringe", {
        lead,
        ink: { ...strokeInk, face: 0.251, gleam: i % 3 === 2 ? 0.047 : 0 },
        accent: i === 1 || i === 5,
        loft: { square: 0.383, relief: 0.891 },
        width: 1.04,
        shift: (v) => [i === 5 ? -1.88 * v : 0, 0, (i % 2 ? 1.77 : -0.38) * ease(0.14, 0.73, v)],
      });
      continue;
    }
    if (
      /^pixie ear ledge|^pixie over temple|^split sweep|^pixie curve around ear|^pixie curve twist|^side swoop/.test(
        n,
      )
    ) {
      const lead = /over temple|split sweep|around ear|swoop/.test(n)
        ? directed(s, p, [2.3 * d, -2.1, -4], { start: 0.499, point: 0.572 })
        : null;
      trace(p, "crest", {
        lead,
        tip: 0.074,
        depth: 1.106,
        shift: (v) => [d * (lead ? 4 : 1.83) * ease(0.17, 0.53, v), 1.2, -3 * ease(0.61, 0.97, v)],
        ink: { ...wrapInk, face: 0.243, from: 0.15, peak: 0.583 },
      });
      continue;
    }
    const front = /^cross |^long hook|^inner hook|^break |^tucks /.test(n);
    const waved = /^long hook|^cross |^curling drop|^ear arc|^side drop|^arc /.test(n);
    const lead = waved ? directed(s, p, [d * 2.14, -5.0, 2.74], { start: 0.536, point: 0.53 }) : null;
    trace(p, front ? "fringe" : "cheek", {
      lead,
      tip: 0.074,
      accent: waved && d === 1,
      width: 1.037,
      depth: 1.07,
      ink: strokeInk,
      shift: (v) => [d * (front ? 0.44 : 3.16) * ease(0.35, 0.66, v), 0, (waved ? 2.72 : 0) * ease(0.32, 0.66, v)],
    });
  }
  // These arcs form the thin sideburns. Keep the ear visible on three cuts.
  for (const d of [-1, 1]) {
    const y = round ? 1446 : long ? 1461 : split ? 1473 : 1476;
    const x = round ? 16 : long ? 7 : 0;
    s.draw(
      "cheek",
      "sideburn " + d,
      [
        [d * 52, 1645, 2, 5, 2],
        [d * 83, 1611, 36, 18, 7],
        [d * 102, 1565, 39, 26, 9],
        [d * (104 + x), 1517, 31, 19 + x * 0.34, 8],
        [d * (95 + x), y + 11, 34, 8.89, 4],
        [d * (82 + x), y, 46, 0.069, 0.035],
      ],
      { n: 24, m: 7, cup: 0.0089, edge: d, ink: { ...strokeInk, width: 0.22 } },
    );
  }
  // The sideburn stays inside the two sweeping locks over the ear.
  if (round) {
    for (const p of s.h.parts) {
      const n = p.name,
        d = n.endsWith("-1") ? -1 : 1;
      if (n.startsWith("sideburn"))
        move(s.h, p, (v) => [-d * 9.75 * ease(0.28, 0.62, v), 0, -1.45 * ease(0.29, 0.72, v)]);
      if (n.startsWith("curling drop"))
        move(s.h, p, (v) => [d * 7.3 * ease(0.18, 0.45, v), 0, 2.9 * ease(0.2, 0.76, v)]);
      if (n.startsWith("pixie curve around ear"))
        move(s.h, p, (v) => [d * 5.18 * ease(0.22, 0.53, v), 0, -3.84 * ease(0.22, 0.55, v)]);
      if (n.startsWith("under roll")) move(s.h, p, (v) => [-d * 4.82 * ease(0.19, 0.53, v), 0, 0]);
    }
  }
  return s.bake(
    { x: r.x, z: r.z, turn: r.lean, lean: r.lean * 0.48, depth: 0.672, reach: 0.904, arcs: 2 },
    { floor: 1415 },
  );
}
