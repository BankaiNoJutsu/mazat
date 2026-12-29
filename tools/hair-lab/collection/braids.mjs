import { move } from "./sweep.mjs";
import { studio, reference } from "./studio.mjs";
import { base, directed, rootParts, shadeBack } from "./short.mjs";
import { bound, muted } from "./asymmetric.mjs";
import { strokeInk, wrapInk, band, rope } from "./third.mjs";
import { fringe, down } from "./shaggy.mjs";
import { tieUp } from "./gather.mjs";
import { coil } from "../salon/bind.mjs";
import { ease, unit, vec, radial } from "../salon/comb.mjs";

// The tie and the interleaved loops have their own coordinates. Never
// smooth two pieces of a plait as if they were one broad blade.
function braidLine(s, p, long) {
  const n = p.name;
  if (/^(border|cross weave|clasp)/.test(n)) {
    const clasp = n === "clasp";
    s.surface(p, {
      role: clasp ? "tie" : "plait",
      island: clasp ? band : rope,
      warp: (c, u, v) => {
        // Seat the rear plait against the gathered panels. Its two
        // halves descend together, right through to the metal loop.
        if (long) {
          const press = clasp
            ? 3.5
            : (2.13 * ease(0.04, 0.2, v) + 2.42 * ease(0.42, 0.79, v)) * ease(1.032, 0.81, v);
          return c.addScaledVector(radial(c), -press);
        }
        return c.addScaledVector(radial(c), 4.72 * ease(0.03, 0.41, v) * ease(1.05, 0.87, v));
      },
    });
    return true;
  }
  if (/^(braid-?1\/|knot-?1)/.test(n)) {
    s.surface(p, {
      island: n.startsWith("braid") ? rope : band,
      role: "plait",
      place: "front",
      ink: { flank: true },
    });
    return true;
  }
  return false;
}
function smallPony(s, p, i, twin) {
  const n = p.name;
  if (n === "braid tail binding") {
    s.surface(p, { role: "tie", island: band });
    return true;
  }
  if (n === "petite tail heart") {
    s.surface(p, { role: "liner", place: "back", ink: { tailCore: true } });
    return true;
  }
  if (n.startsWith("petite tail thin")) return true;
  if (!n.startsWith("petite tail section")) return false;
  const d = twin ? -1 : 1;
  const lead =
    i === 0
      ? [[-d * 0.48, -1, 0.36], [-2 * d, -5, -1], { start: 0.66, point: 0.63 }]
      : i === 2
        ? [[-d * 0.73, -1, 0.117], [-4 * d, -7, 1], { start: 0.68, point: 0.685 }]
        : null;
  s.trace(p, "tail", {
    tip: 0.076,
    lead,
    soft: 0.047,
    accent: i === 1,
    depth: 1.1,
    ink: { ...strokeInk, from: 0.04, peak: 0.584 },
    shift: (v, c) => [
      (i === 1 ? 3.5 : i === 5 ? -2.87 : 0) * d * ease(0.24, 0.64, v),
      0,
      (i === 0 ? -5.7 : i === 3 ? 3 : 0) * ease(0.21, 0.58, v),
    ],
  });
  return true;
}
function support(c) {
  const t = Math.exp(-(((c.y - 1541) / 58) ** 2)) * ease(-22, -108, c.z);
  return -5.66 * t;
}
function longSection(s, p, i, a) {
  const n = p.name;
  if (n === "fall bed" || n === "nape underlayer") {
    s.surface(p, {
      place: "back",
      role: n === "fall bed" ? "liner" : "root",
      ink: { drape: true },
      warp: (c) => {
        c.z += support(c);
        return c;
      },
    });
  } else if (n.includes("outside gliss") || n.startsWith("plume pen") || n.startsWith("lift ") || n === "sweep away")
    return;
  else if (/^(fall |gathered fall|beneath ear |edge of fall )/.test(n)) {
    const plume = n.startsWith("fall plume");
    const j = plume ? Number(n.slice(-1)) : -1;
    const tip = reference(s.g, p).tip,
      side = tip.x > 0 ? 1 : -1;
    const lead =
      n === "gathered fall"
        ? [[0.51, -1, 0.64], [3, -9, -2], { start: 0.73 }]
        : [1, 4].includes(j)
          ? directed(s, p, [-side * 4, -6.5, 0], { point: 0.74, start: 0.697 })
          : null;
    ((plume && j !== 3) || n.startsWith("fall edge") || n === "gathered fall" ? s.panel : s.trace)(p, "back", {
      lead,
      ink: { ...shadeBack, drape: true, from: 0.257 },
      loft: { square: 0.394, relief: 0.84 },
      accent: j === 1 || n === "gathered fall",
      shift: (v, c) => {
        const t = ease(0.15, 0.76, v),
          w = n === "gathered fall" ? -4.8 : j === 3 ? -3 : j === 2 ? 5 : n.includes("edge of") ? 4 : 0;
        return [
          side * (j === 2 || j === 3 ? 5 : 1.32) * t,
          0,
          -w * t +
            support(c) * (n === "gathered fall" ? 0.29 : 1) +
            (n === "gathered fall" ? 8.7 * Math.sin(Math.PI * ease(0.01, 0.64, v)) : 0),
        ];
      },
    });
  } else if (n.startsWith("frame ")) {
    s.panel(p, "cheek", {
      lead: [[-a * 0.746, -1, 0.33], [-2 * a, a === 1 ? 2 : -3, 2], { start: 0.61, point: 0.58 }],
      ink: { ...strokeInk, width: 0.212, face: 0.256 },
      width: 1.047,
      accent: a < 0,
      shift: (v) => [2.32 * a * ease(0.21, 0.49, v), 0, 3.98 * ease(0.18, 0.541, v)],
    });
  } else if (n.startsWith("echo ") || n.startsWith("lower lip ")) {
    s.trace(p, "cheek", {
      ink: muted,
      tip: 0.072,
      width: 0.973,
      shift: (v) => [a * 4 * ease(0.36, 0.89, v), 0, 1.15],
    });
  } else if (n.startsWith("lick")) s.trace(p, "crest", { ink: muted });
  else throw Error("Unassigned braid element " + n);
}
export function braids(key) {
  const long = key === "sidebraid",
    bob = key === "braidbob",
    twin = key === "twinbraids";
  const s = studio(key, { crop: !long && !twin, long, shortTail: !long && !bob });
  const { g, trace, panel } = s;
  const part = long ? -17 : bob ? 3 : twin ? 2 : -7;
  base(s, part);
  const gather = tieUp(bob ? { y0: 1668, y1: 1468 } : { y0: 1447, y1: 1574 });
  if (bob) coil(s.h, { at: vec(0, 1462, -136), axis: unit(-0.052, -0.43, -1), size: 0.848, roll: -0.84, count: 6 });
  for (const p of g.parts) {
    const n = p.name,
      a = n.includes("-1") ? -1 : 1,
      i = Number(n.split(" ").at(-1));
    if (s.handled.has(n) || rootParts.test(n) || / crest$|^rosette|^under pen/.test(n)) continue;
    if (n === "silk pull") {
      s.surface(p, { role: "root", warp: gather.warp });
      continue;
    }
    if (bob && n.startsWith("temple sweep")) {
      const mid = n.includes("curl");
      panel(p, "crest", {
        ink: { ...wrapInk, from: 0.144, peak: 0.52, face: mid ? 0.266 : 0.18 },
        loft: { square: 0.36, relief: 0.88 },
        accent: mid,
        shift: (v, c) => [
          a * ((mid ? -3.89 : 2.2) * Math.sin(Math.PI * v) - 3.8 * ease(0.4, 0.15, v)),
          mid ? 3.6 : 1.18,
          (-1.7 - 0.4 * a) * ease(0.12, 0.5, v),
        ],
      });
      continue;
    }
    if (twin && n.startsWith("temple sweep main")) {
      panel(p, "crest", {
        ink: { ...wrapInk, from: 0.1, peak: 0.54, face: 0.257 },
        loft: { square: 0.304, relief: 0.95 },
        shift: (v, c) => [-a * 3.18 * Math.sin(Math.PI * v), -0.845, 0],
      });
      continue;
    }
    if (braidLine(s, p, long) || smallPony(s, p, i, twin) || bound(s, p, a)) continue;
    if (n.startsWith("fore ")) {
      if (twin && i > 1 && i < 6) {
        const dir = [0, 0, 0.69, 0.37, -0.226, -0.66][i];
        panel(p, "fringe", {
          lead:
            i < 5
              ? [
                  [dir, -1, -0.314],
                  [dir * 3.2, i === 3 ? 2.5 : i === 4 ? -1.4 : 2.6, 0.25],
                  { point: 0.532, start: 0.482 },
                ]
              : null,
          accent: i === 2,
          width: i === 5 ? 1.252 : 1.072,
          ink: { ...strokeInk, gleam: i === 3 ? 0.066 : 0 },
          shift: (v) => [0, 0, -4.57 * ease(0.2, 0.86, v)],
        });
        continue;
      }
      fringe(
        s,
        p,
        i,
        long
          ? { chosen: [1, 3, 6], kick: [0.628, 0.77, -0.416], turn: 0.3, outer: 1.29, size: 1.041 }
          : twin
            ? { chosen: [], outer: 0.37, size: i === 6 ? 1.184 : 1.058, tuck: i === 6 ? -1.14 : 0 }
            : { chosen: [1, 3, 6], kick: [0.67, 0.778, -0.81], turn: 0.07, outer: 1, style: 1.8, raise: 1.85 },
      );
    } else if (long) longSection(s, p, i, a);
    else if (n.startsWith("silk fringe")) {
      const lead = [2, 4, 7].includes(i)
        ? directed(s, p, [i === 4 ? 1 : -0.2, i === 4 ? -2 : 1.38, 1.52], { point: 0.974 })
        : null;
      panel(p, "fringe", { ink: muted, lead, accent: i === 2, width: 1.044, loft: { square: 0.35, relief: 0.94 } });
    } else if (n.startsWith("ring ")) {
      s.surface(p, { role: "plait", island: rope, warp: (c) => c.addScaledVector(radial(c), 2.57) });
    } else if (n.startsWith("tassel")) {
      trace(p, "cheek", {
        ink: { ...muted, flank: true },
        lead: n.includes("split") ? null : [[a * 0.57, -1, 0.38], [a * 4, -3, 1], { start: 0.61 }],
        accent: n.includes("split"),
        tip: 0.09,
      });
    } else if (n.startsWith("ear return")) {
      panel(p, "crest", {
        ink: { ...wrapInk, from: 0.156 },
        shift: (v, c) => [5.33 * a * Math.sin(v * Math.PI), 1, -2.74],
      });
    } else if (/^(chin wing|graduated side|side into plait)/.test(n)) {
      if (!twin) down(s, { style: bob ? "sickle" : "scoop", side: a, edge: bob ? -5 : 2, short: bob ? 9 : 14 });
      else {
        // Lay a broad feeder under the first knot. Its last row is inside
        // the braid instead of tapering to a thin visible point beside it.
        s.draw(
          "cheek",
          n,
          [
            [a * 26, 1659, -1, 8, 3],
            [a * 66, 1636, 39, 21, 7],
            [a * 99, 1586, 47, 25, 9],
            [a * 110, 1527, 38, 23, 9],
            [a * 98, 1484, 39, 19, 8],
            [a * 85, 1459, 45, 15, 7],
            [a * 86, 1442, 53, 10, 5],
            [a * 86, 1430, 58, 3.45, 1.2],
          ],
          {
            lead: [[-0.12 * a, -1, 0.61], [0, -0.3, 1], { point: 0.926, start: 0.67 }],
            n: 28,
            m: 8,
            edge: a,
            accent: a > 0,
            ink: { ...strokeInk, flank: true, face: 0.263, from: 0.189 },
            cup: 0.005,
          },
        );
      }
    } else if (/^(petal|temple fringe|inside graduation|light wing|jaw skim|thin fall)/.test(n)) {
      const fine = /^(thin|light)/.test(n);
      (fine ? trace : panel)(p, "cheek", {
        width: fine ? 0.834 : 0.98,
        tip: 0.084,
        ink: muted,
        shift: (v) => [a * 2.3 * ease(0.03, 0.41, v), 0, (fine ? 3.1 : 1) * ease(0.14, 0.59, v)],
      });
    } else throw Error("Unassigned braid element " + n);
  }
  // Feed the three braid strands from beneath one temple panel so
  // the two fringe roots cannot punch through at the first crossing.
  if (long) {
    for (const p of s.h.parts) {
      if (p.name === "echo 1")
        move(s.h, p, (v) => [3.25 * ease(0.05, 0.25, v) * ease(0.89, 0.46, v), 0, 1.4 * ease(0.11, 0.44, v)]);
      if (p.name === "fore 7" || p.name === "fore 6")
        move(s.h, p, (v) => [-8.4 * ease(0.26, 0.54, v) * ease(1.03, 0.78, v), 0, -2.6 * ease(0.27, 0.64, v)]);
      if (p.name === "frame 1")
        move(s.h, p, (v) => [6.9 * ease(0.1, 0.39, v) * ease(0.96, 0.66, v), 0, 3.1 * ease(0.19, 0.53, v)]);
      if (p.name === "edge of fall 1")
        move(s.h, p, (v) => [6.4 * ease(0.23, 0.41, v) * ease(0.88, 0.54, v), 0, 1.6 * ease(0.29, 0.66, v)]);
      if (p.name === "fall edge1")
        move(s.h, p, (v) => [3.57 * ease(0.26, 0.5, v) * ease(0.78, 0.58, v), 0, -4.4 * ease(0.24, 0.53, v)]);
    }
  }
  return s.bake(
    {
      x: part,
      z: -18,
      turn: long ? 14 : twin ? 7 : -3,
      lean: long ? 6 : -3,
      depth: long ? 0.65 : 0.73,
      reach: long ? 0.814 : bob ? 0.68 : 0.764,
      arcs: bob ? 0 : 2,
      gather: !long && !bob,
    },
    {
      floor: long ? 1221 : twin ? 1274 : 1390,
      pigment: long ? null : gather.pigment,
      chain: long ? { anchor: 1573, step: 129 } : undefined,
    },
  );
}
