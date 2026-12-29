import { studio, reference } from "./studio.mjs";
import { base, directed, rootParts } from "./short.mjs";
import { bound, muted } from "./asymmetric.mjs";
import { strokeInk, wrapInk, band, rope } from "./third.mjs";
import { petal } from "./ties.mjs";
import { tieUp } from "./gather.mjs";
import { coils } from "./coils.mjs";
import { catalog } from "./list.mjs";
import { ease, bell, radial, vec } from "../salon/comb.mjs";

function ribbons(s) {
  base(s, 3);
  const { surface, trace, panel } = s;
  for (const p of s.g.parts) {
    const n = p.name,
      a = n.includes("-1") ? -1 : 1,
      i = Number(n.split(" ").at(-1));
    if (s.handled.has(n) || rootParts.test(n) || n.endsWith(" split") || /^edge of fan/.test(n)) continue;
    if (bound(s, p, a)) continue;
    if (/^bow tie|^loop braid/.test(n)) {
      surface(p, { role: "plait", island: n.startsWith("bow") ? band : rope });
      continue;
    }
    if (/^lock|^hanging braid/.test(n)) {
      surface(p, {
        role: "plait",
        island: n.startsWith("lock") ? band : rope,
        place: "front",
        ink: { flank: true, longRope: true },
      });
      continue;
    }
    if (n.startsWith("silk fringe")) {
      const lead = [1, 3, 6, 8].includes(i)
        ? directed(s, p, [i === 3 ? 1.38 : -0.41, i === 6 ? -2.28 : 1.27, 0.6], { start: 0.728, point: 0.922 })
        : null;
      panel(p, "fringe", {
        lead,
        width: 1.04,
        ink: { ...muted, lip: 0.043, point: 0.04, width: 0.127 },
        accent: i === 6,
        loft: { square: 0.288, relief: 0.88 },
        shift: (v, c) => [0, 1.32 * ease(0.48, 0.88, v) * Math.sin(0.32 + 2.71 * i), -0.48],
      });
    } else if (n.startsWith("loop")) {
      // Bow is a closed return, not a blade. Loft around a continuous
      // ellipse with the ends hidden inside the same fastening.
      const d = n.startsWith("loop-1") ? -1 : 1;
      const angle = i < 0 ? 0.205 : 1.063;
      const c = Math.cos(angle),
        t = Math.sin(angle);
      const center = (v, r, w) => {
        const theta = v * 2 * Math.PI;
        const x = 21.3 - (21.3 + r) * Math.cos(theta),
          y = (9.7 + r) * Math.sin(theta);
        return vec(d * (98 + c * x - t * y), 1615 + t * x + c * y, -97 + w + (i < 0 ? 1 : -1) * x * 0.167);
      };
      s.h.surface(
        n,
        8,
        36,
        (u, v, b) => {
          const r = (b ? -1 : 1) * (1.4 + 4.72 * Math.sin(Math.PI * u) ** 0.76);
          return center(v, r, (u - 0.5) * 23);
        },
        { ink: { ...petal(i), static: true, role: "tie" }, back: 5, reverse: d > 0, tension: 0.26 },
      );
    } else if (n.startsWith("tag")) {
      trace(p, "cheek", {
        ink: { ...muted, flank: true, longRope: true },
        tip: 0.082,
        width: 1.09,
        accent: a < 0,
        lead: [[-a * 0.529, -0.862, 0.618], [-a * 2, -5, 1], { start: 0.52, point: 0.564 }],
      });
    } else if (n.startsWith("face leaf")) {
      s.draw(
        "cheek",
        n,
        [
          [a * 29, 1656, 2, 9, 3],
          [a * 69, 1623, 52, 21, 7],
          [a * 99, 1563, 59, 26, 9],
          [a * 108, 1510, 47, 21, 7.8],
          [a * 99, 1478, 47, 17, 5],
          [a * 81, 1453, 58, 10, 4],
          [a * 57, 1439 + 3 * a, 63, 0.07, 0.04],
        ],
        {
          n: 29,
          m: 7,
          cup: 0.0074,
          edge: a,
          accent: a > 0,
          lead: [[-0.965 * a, -0.38, 0.027], [-a * 3, 0, 2], { point: 0.51, start: 0.577 }],
          ink: { ...strokeInk, face: 0.243 },
        },
      );
    } else if (n.startsWith("temple leaf"))
      s.panel(p, "cheek", { ink: muted, width: 0.929, shift: (v) => [a * 2.8 * ease(0.06, 0.471, v), 0, 1.429] });
    else if (n.startsWith("tendril")) trace(p, "nape", { tip: 0.08, ink: muted });
    else throw Error("Unknown loop " + n);
  }
  return s.bake(
    { x: 3, z: -21, turn: 2, lean: 4, depth: 0.531, reach: 0.84, arcs: 2, gather: true },
    { floor: 1328 },
  );
}

function twist(s, alt) {
  const { surface, panel, trace } = s;
  const gather = tieUp({ y1: 1653, pin: 5, side: -1 });
  const size = [1, 0.875, 1.046, 0.934][alt];
  const sweep = [0, 5, -8, 3][alt],
    end = [0, 7, -5, 14][alt];
  const anchor = vec(-1, 1613, -113);
  const raise = (c) =>
    c
      .sub(anchor)
      .multiply(vec(size, size, Math.sqrt(size)))
      .add(anchor);
  s.head({ part: 14, dip: 2.48 });
  for (const p of s.g.parts) {
    const n = p.name,
      d = n.includes("-1") ? -1 : 1;
    if (n.startsWith("plait")) {
      surface(p, {
        role: "plait",
        island: rope,
        warp: (c, u, v) => c.addScaledVector(radial(c), 3.6 * Math.sin(v * Math.PI)),
      });
    } else if (n === "sweep") surface(p, { role: "root", warp: gather.warp });
    else if (n === "roll") {
      // The knot is built around a hidden pad. Keep the pad clear of
      // the crossing pleat as both change size with the variant.
      const heart = vec(-3, 1652, -117);
      surface(p, { role: "tie", warp: (c) => raise(c.lerp(heart, 0.104)), island: (u, v, b) => (b ? 0.41 : 0.105) });
    } else if (/^(outer roll|return|soft pleat|reverse fold|loose wrap)$/.test(n)) {
      const shift = (v, c) => raise(c.clone()).sub(c).toArray();
      (n === "soft pleat" ? trace : panel)(p, "crest", {
        loft: { square: 0.13, relief: 0.938 },
        soft: 0.032,
        ink: petal(n.length, -1),
        shift,
      });
    } else if (n === "wave fringe") {
      const x = sweep;
      // Front veil, cheek curl and the thin return share only their
      // roots. Let the main loop keep its width until it clears the eye.
      s.draw(
        "cheek",
        n,
        [
          [26, 1613, 27, 22, 7],
          [13, 1637, 57, 40, 14],
          [-23, 1636, 82, 55, 18],
          [-66, 1601, 76, 53, 16],
          [-87, 1555, 57, 36, 12],
          [-95, 1507, 49, 26, 8],
          [-77 + x * 0.43, 1455, 69, 18.5, 6],
          [-83 + x, 1411, 63, 14, 5],
          [-87 + x, 1384 + end, 44, 8.8, 3],
          [-57 + x, 1363 + end, 28, 0.066, 0.03],
        ],
        {
          n: 44,
          m: 10,
          back: 4,
          edge: -1,
          cup: 0.007,
          ink: { ...strokeInk, face: 0.289, raised: true, pompadour: true, overCollar: true },
          accent: true,
          lead: [[0.9, -0.486, -0.37], [alt === 2 ? -3 : 1, -1, -1], { start: 0.765, point: 0.649 }],
        },
      );
    } else if (n === "lift") {
      s.draw(
        "fringe",
        n,
        [
          [21, 1592, 50, 8, 4],
          [9, 1606, 83, 22, 9],
          [-29, 1604, 92, 33, 10],
          [-62, 1577, 78, 29, 10],
          [-83, 1532, 58, 24, 8],
          [-83, 1494, 62, 15, 6],
          [-62, 1463, 79, 7, 3],
          [-57, 1429, 82, 0.08, 0.03],
        ],
        { n: 31, m: 7, cup: 0.004, ink: { ...strokeInk, face: 0.21, raised: true }, edge: -1 },
      );
    } else if (/^(part accent|loose side|loose end|right edge|left ribbon)$/.test(n)) continue;
    else if (/^(pinch|nape|low twist)/.test(n)) {
      trace(p, "nape", { tip: 0.081, ink: muted, shift: (v) => [0, 2, 2.4 * ease(0.21, 0.74, v)] });
    } else if (/^(knot feeder|temple tuck|temple |upturn|swept wing)/.test(n)) {
      panel(p, "crest", {
        ink: { ...wrapInk, from: 0.118 },
        width: n === "knot feeder" ? 1.043 : 1,
        loft: { square: 0.224, relief: 0.88 },
        accent: n === "temple tuck",
        shift: (v, c) =>
          n === "knot feeder"
            ? [
                -9.3 * (1 - ease(0.126, 0.372, v)),
                -2.09 * (1 - ease(0.146, 0.365, v)),
                0.7 - 1.48 * ease(0.26, 0.71, v),
              ]
            : n === "swept wing"
              ? [
                  -8.6 * Math.sin(Math.PI * v),
                  -1.66 - 8.34 * bell(v - 0.203, 0.184),
                  -3.71 * Math.sin(Math.PI * v) - 7.41 * bell(v - 0.197, 0.219),
                ]
              : [Math.sign(c.x) * 1.53 * Math.sin(Math.PI * v), 0, -1.48 * ease(0.26, 0.71, v)],
        lead: n === "knot feeder" ? directed(s, p, [-2.14, 1.7, -1.66], { start: 0.759, point: 0.938 }) : null,
      });
    } else if (/^(right tendril|forelock|part curl|outer fall|crest swoop)/.test(n)) {
      const fore = n === "forelock" || n === "part curl" || n === "crest swoop";
      const lead = {
        forelock: [[-0.746, -0.83, 0.016], [-1, 3, 3], { point: 0.498, start: 0.51 }],
        "part curl": [
          [alt === 1 ? 0.39 : 0.638, -1, 0.123],
          [-1, alt === 3 ? -6 : 3, 0.67],
          { point: 0.534, start: 0.506 },
        ],
        "right tendril": [[-0.68, -1, -0.47], [-3, 2 + end, 2], { point: 0.537, start: 0.72 }],
        "crest swoop": [[0.655, -0.911, 0.15], [1, -3, 1], { point: 0.534, start: 0.648 }],
      }[n];
      trace(p, fore ? "fringe" : "cheek", {
        lead,
        width: n === "outer fall" ? 1.215 : 1,
        depth: 1.117,
        tip: 0.074,
        ink: { ...strokeInk, overCollar: !fore, raised: fore, pompadour: fore },
        accent: n === "outer fall",
        shift: (v) => [
          n === "outer fall"
            ? (sweep - 5) * ease(0.42, 0.76, v)
            : n === "right tendril"
              ? -sweep * 0.557 * ease(0.46, 0.83, v)
              : 0,
          0,
          (fore ? 3.8 : n === "right tendril" ? 2.6 : 3.42) * ease(0.18, 0.497, v),
        ],
      });
    } else throw Error("Unhandled twist part " + n);
  }
  return s.bake(
    { x: 15, z: -5, lean: 3, turn: -14, depth: 0.517, arcs: 0, reach: 0.57 },
    { floor: 1345, pigment: gather.pigment },
  );
}
export function finishes(key) {
  if (key === "hightop" || key === "afro") return coils(key);
  const double = key === "double";
  const s = studio(key, { crop: !double });
  return double ? ribbons(s) : twist(s, catalog[key].alt);
}
