import { studio, reference } from "./studio.mjs";
import { move } from "./sweep.mjs";
import { ease, vec, radial } from "../salon/comb.mjs";
import { strokeInk, wrapInk } from "./third.mjs";

export const brim = { ...strokeInk, width: 0.152, face: 0.177, lip: 0.045, from: 0.174, to: 1.134, point: 0.055 };
export const rootParts =
  /^(crown ground|root satin|roots |collar |arc secondary|arc sidelight|arc overlay|fine fringe)/;
export const shadeBack = { ...wrapInk, width: 0.225, face: 0.274, from: 0.196, peak: 0.718, to: 1.063 };
export function base(s, x = 0) {
  s.head({ part: x, dip: 2.27 });
  for (const p of s.g.parts)
    if (/^(arc core|soft hairline|bob lining|wrap bed|nape upsweep)$/.test(p.name)) {
      s.surface(p, {
        role: "root",
        warp:
          p.name === "soft hairline"
            ? undefined
            : (a, u, v) => a.addScaledVector(radial(a), -2.4 * ease(0.24, 0.63, v)),
      });
    }
}
// Direction follows the natural arc of each section. The last two
// centimetres of a cut edge turn in, never melt into the face.
export function directed(s, p, offset = [0, 0, 0], settings = {}) {
  const r = reference(s.g, p);
  const d = r.tip
    .clone()
    .sub(r.ridge(p.n - Math.max(2, Math.round(p.n * 0.132))))
    .normalize();
  return [d.toArray(), offset, { start: 0.647, point: 0.727, ...settings }];
}
export function bank(s, p, i, { scallop = 0, top = false, turn = 0, end = 0 } = {}) {
  const d = reference(s.g, p).tip.x < 0 ? -1 : 1;
  const x = reference(s.g, p).tip.x;
  const lead =
    (i % 4 === 2 || i % 5 === 1) && scallop < 0.9
      ? directed(s, p, [d * 0.82, Math.sin(i * 2.1) * 1.36, 1.34], { point: 0.95, start: 0.705 })
      : null;
  return s.panel(p, top ? "crest" : "back", {
    lead,
    ink: shadeBack,
    accent: i === 2 || i === 8,
    loft: { square: p.name.startsWith("arc") ? 0.54 : 0.16, relief: 0.903 },
    width: 1.008,
    shift: (v, c) => {
      const a = ease(0.15, 0.714, v),
        b = ease(0.5, 1, v);
      const h = radial(c);
      const m = (2.12 * Math.sin(2.85 * i + 0.638) + 3.41) * a;
      return [
        m * h.x + turn * b - 1.8 * d * b,
        scallop * 1.82 * Math.sin(i * 1.78) * b + end * b,
        m * h.z - 3.2 * a * ease(-74, -128, c.z),
      ];
    },
  });
}
export function round(key) {
  const s = studio(key, { crop: true }),
    { h, g, trace, panel } = s;
  const blunt = key === "blunt",
    classic = key === "classic",
    wavy = key === "wavy",
    swept = key === "swept";
  const origin = { classic: [-16, -24, 12], blunt: [2, -20, 0], wavy: [8, -26, 7], swept: [-18, 4, 14] }[key];
  base(s, origin[0]);
  if (wavy) {
    // Offset the two high points. The undercurl sits below the inner
    // rail instead of reversing the tangent at the cheek.
    s.draw(
      "back",
      "swell",
      [
        [7, 1655, -37, 9, 3],
        [22, 1635, -101, 32, 7],
        [23, 1593, -151, 49, 12],
        [-3, 1535, -179, 52, 14],
        [-11, 1493, -186, 54, 13],
        [-1, 1456, -182, 50, 12],
        [15, 1424, -173, 41, 11],
        [9, 1409, -162, 21, 6],
        [-10, 1397, -154, 0.086, 0.04],
      ],
      {
        n: 32,
        m: 9,
        back: 4,
        cup: 0.0086,
        balance: 0.148,
        lead: [[-1, -0.73, 0.21], [1, -3, 3], { start: 0.714 }],
        ink: { ...shadeBack, width: 0.253, face: 0.292 },
      },
    );
    for (const a of [-1, 1]) {
      const x = a === 1 ? 3 : -8;
      s.draw(
        "cheek",
        "loop " + a,
        [
          [a * 48, 1633, 31, 4, 2],
          [a * 86, 1591, 61, 16, 5],
          [a * 97, 1546, 57, 21, 8],
          [a * 96, 1503, 55, 19, 6],
          [a * 108, 1465, 42, 19, 7],
          [a * 109, 1439 + x, 39, 16, 6],
          [a * 93, 1417 + x, 56, 12, 5],
          [a * 82, 1391 + x, 53, 5, 2.5],
          [a * 92, 1379 + x, 39, 0.09, 0.04],
        ],
        {
          n: 31,
          m: 7,
          cup: 0.006,
          edge: a,
          balance: 0.25,
          lead: [[a * 0.9, -0.68, -0.43], [a * 3, -4, 1], { point: 0.514, start: 0.69 }],
          ink: shadeBack,
        },
      );
    }
  }
  if (blunt || classic) {
    s.draw(
      "back",
      "pin tuck",
      [
        [4, 1651, -74, 8, 3],
        [9, 1605, -142, 26, 8],
        [4, 1547, -173, 30, 9],
        [-4, 1485, -177, 26, 9],
        [-5, 1435, -167, 22, 7],
        [-2, blunt ? 1398 : 1424, -155, blunt ? 15 : 9, 4],
      ],
      { ink: { ...brim, width: 0.218, face: 0.251 }, n: 28, m: 8, cup: 0.0073 },
    );
  }
  for (const p of g.parts) {
    const n = p.name;
    const i = Number(n.split(" ").at(-1));
    if (
      s.handled.has(n) ||
      rootParts.test(n) ||
      /^(salon small|salon knot|salon thin|salon sharp|salon rear|wing filament|undulating)| trace$/.test(n)
    )
      continue;
    const a = reference(g, p).tip.x < 0 ? -1 : 1;
    if (/^salon panel/.test(n) || /^arc cascade/.test(n)) {
      if (wavy && i === 4) continue;
      if (wavy && [2, 3, 5, 6, 7].includes(i)) {
        panel(p, "back", {
          ink: shadeBack,
          accent: i === 5,
          loft: { square: 0.675, relief: 0.75 },
          shift: (v, c) => [
            a * (8.8 * Math.sin((v - 0.1) * 7.95 + 1.21) + 3.43) * ease(0.26, 0.6, v),
            0,
            (-5.64 - 7.4 * Math.sin(7 * v - 0.21)) * ease(0.28, 0.67, v),
          ],
        });
        continue;
      }
      if (swept && i === 8) {
        trace(p, "back", { ink: shadeBack, width: 0.989, depth: 0.87 });
        continue;
      }
      bank(s, p, i, { scallop: wavy ? 0.91 : blunt ? 0.19 : 0.51, end: classic ? -0.94 : 0 });
    } else if (n.startsWith("pressed ")) {
      panel(p, "fringe", {
        lead: [1, 4, 7].includes(i)
          ? [[0.065 * a, -1, -0.236], [0, i === 4 ? 0.67 : -0.56, 1.9], { point: 0.974, start: 0.682 }]
          : null,
        ink: brim,
        loft: { square: 0.07, relief: 0.92 },
        width: 1.04,
        accent: i === 3,
        shift: (v, c) => [0, -1.67 * ease(0.22, 0.78, v), 1.2 * ease(0.19, 0.64, v)],
      });
    } else if (n.startsWith("fore ")) {
      if (n.endsWith("crest")) continue;
      const tip = {
        classic: { 2: [0.64, -1, -0.061], 3: [0.92, -1, -0.27], 5: [-0.42, -1, -0.017], 6: [-0.83, -1, -0.26] },
        wavy: { 1: [0.81, -1, -0.36], 3: [0.82, -1, -0.31], 4: [-0.83, -1, -0.039], 6: [-0.77, -1, 0.04] },
        swept: { 1: [-0.58, -1, -0.71], 2: [-0.78, -0.64, -0.45], 3: [0.89, -1, -0.2], 4: [0.92, -0.53, -0.65] },
      }[key][i];
      const lead = tip
        ? [
            tip,
            [tip[0] * 2.38, i === 3 ? -4.5 : i === 1 ? -3 : 1.54, i === 3 ? 3.6 : 2.77],
            { start: 0.52, point: 0.576 },
          ]
        : null;
      panel(p, "fringe", {
        lead,
        // Let the upper temple overlap behind the kicked lock. End the
        // extra coverage above the tips so both points stay distinct.
        width: swept && i === 1 ? 1.217 : swept && i === 2 ? 1.185 : swept && i === 3 ? 1.117 : 1.009,
        ink: strokeInk,
        accent: i === 2 || (wavy && i === 7),
        shift: (v) => {
          const lap = swept && i === 1 ? ease(0.21, 0.56, v) * ease(0.999, 0.89, v) : 0;
          return [4.45 * lap, -ease(0.54, 0.94, v), (i % 3 === 0 ? 3.18 : -0.51) * ease(0.28, 0.84, v) - lap];
        },
      });
    } else if (/^tuck at nape|^thin nape|^swept nape/.test(n)) {
      trace(p, "nape", {
        low: true,
        tip: 0.08,
        soft: 0.071,
        shift: (v, c) => [a * 2 * ease(0.2, 0.54, v), 0, -2 * ease(0.2, 0.69, v)],
      });
    } else if (/^salon |^face light|^blunt temple/.test(n)) {
      const hem = /^face light|^blunt temple/.test(n);
      const lead = hem
        ? [
            [-0.57 * a, -1, 0.18],
            [a * 1.86, blunt ? -3.18 : -2.38, 2],
            { start: 0.594, point: blunt ? 0.891 : 0.762 },
          ]
        : null;
      panel(p, "cheek", {
        lead,
        loft: { square: 0.19, relief: 0.91 },
        accent: hem,
        ink: blunt ? brim : strokeInk,
        shift: (v) => [a * (hem ? 2 : 1.18) * ease(0.14, 0.62, v), 0.23, hem ? 1 : 0.12],
      });
    } else if (/^curl lead|^floating curl/.test(n)) {
      const outer = n.startsWith("floating");
      trace(p, "cheek", {
        lead: outer
          ? [[a * 0.72, -1, -0.62], [1 * a, -4, 2], { start: 0.607, point: 0.48 }]
          : [[-a, 0.26, 0.084], [a * 1, -5.17, 1.6], { start: 0.52, point: 0.636 }],
        ink: { ...strokeInk, from: 0.274, face: 0.289 },
        depth: 1.14,
        tip: 0.08,
        soft: 0.029,
        keys: 13,
        shift: (v) => [a * (outer ? 14 : 6.38) * ease(0.18, 0.64, v), 0, outer ? 11 : 6.52 * ease(0.22, 0.73, v)],
        accent: !outer,
      });
    } else {
      if (swept && n === "free-1") continue;
      const lead = {
        "kicked wing": [[0.65, 0.81, -0.73], [1.64, 3, 0], { point: 0.537, start: 0.471 }],
        "ear hook 1": [[-0.87, -1, 0.12], [-3, -6, 0], { point: 0.568 }],
        "side silk -1": [
          [0.38, -1, 0.34],
          [-1, -3, 4],
        ],
      }[n];
      (n === "kicked wing" ? panel : trace)(p, /^petal|kicked|soft split/.test(n) ? "fringe" : "cheek", {
        lead,
        ink: { ...strokeInk, from: 0.11 },
        width: n === "soft split" ? 1.23 : 1,
        shift:
          n === "kicked wing"
            ? (v) => [2, 0, 4 * ease(0, 0.45, v)]
            : n === "soft split"
              ? (v) => [-2.5 * ease(0.19, 0.69, v), 0, -0.52]
              : null,
        tip: n.startsWith("blade") ? null : 0.077,
        accent: n.startsWith("free"),
        depth: 1.03,
      });
    }
  }
  // Leave a single clean taper in front of the short, squared-off temple.
  if (swept) {
    for (const p of h.parts) {
      if (p.name === "side silk -1")
        move(h, p, (v) => {
          const f = ease(0.11, 0.44, v);
          return [-6.43 * f - 3.7 * ease(0.64, 0.95, v), 0, 4.08 * f + 2.7 * ease(0.62, 0.89, v)];
        });
      if (p.name === "blade-1 -1") move(h, p, (v) => [5.8 * ease(0.2, 0.52, v), 0, -5.4 * ease(0.23, 0.54, v)]);
    }
  }
  if (wavy) {
    // Give the short fall one linked S. Evaluate the same field on the
    // lining and lips so the painted edge turns with the curled silhouette.
    for (const p of h.parts) {
      if (p.name === "crown ground" || p.name === "soft hairline" || p.ink.region === "fringe") continue;
      move(h, p, (_, x, y, z) => {
        const lower = ease(1608, 1485, y);
        const wave = ((y - 1428 + z * 0.134 - x * 0.055) * Math.PI) / 88;
        const side = ease(41, 108, Math.abs(x));
        const rear = ease(-19, -144, z);
        const dx = 16 * side * Math.sign(x) * Math.sin(wave) + 13 * rear * Math.sin(wave + 0.17);
        const dz = 16 * side * Math.sin(wave + 1.017) - 5 * rear * Math.cos(wave);
        const cover = p.name === "arc core" ? 0.102 * lower : 0;
        return [
          lower * dx - cover * x,
          -lower * 2.6 * side * Math.cos(wave) + cover * 79,
          lower * dz - cover * (z + 30),
        ];
      });
    }
  }
  return s.bake({
    x: origin[0],
    z: origin[1],
    lean: origin[2] * 0.45,
    turn: origin[2],
    depth: blunt ? 0.53 : 0.627,
    side: 0.91,
    reach: blunt ? 1.078 : 0.94,
    arcs: 2,
  });
}
