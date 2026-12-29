import { studio, reference } from "./studio.mjs";
import { base, directed, rootParts, shadeBack } from "./short.mjs";
import { bound, muted } from "./asymmetric.mjs";
import { strokeInk, wrapInk, band, rope } from "./third.mjs";
import { fringe } from "./shaggy.mjs";
import { inset, move } from "./sweep.mjs";
import { tieUp } from "./gather.mjs";
import { ease, bell, radial, vec, unit } from "../salon/comb.mjs";

// A folded chignon has its own axis. Stop the scalp strokes at the
// fastening and shade each turn from its own groove to its rolled lip.
export function petal(i = 0, roll = 1) {
  return {
    ...wrapInk,
    island: true,
    rim: 0.68,
    cover: 0.186,
    local: (u, v, b, x, y, z, occlusion) => {
      const q = roll > 0 ? u : 1 - u;
      const c = 0.169 + 0.058 * Math.sin(v * 5.2 + i * 1.873);
      const blink = ease(0.037, 0.37, v) * ease(0.996, 0.737, v);
      const lip = 0.185 * ease(c + 0.054, c - 0.083, q) + 0.137 * bell(q - c, 0.038) * blink;
      const groove =
        0.079 * bell(q - 0.717 - Math.sin(v * 6 + i) * 0.049, 0.031) * ease(0.36, 0.64, v) * ease(0.899, 0.674, v);
      return (
        -0.056 +
        lip +
        groove +
        0.134 * ease(0.79, 1, q) -
        0.059 * bell(q - 0.416, 0.182) * blink +
        0.094 * (1 - blink) +
        0.09 * ease(0.31, 0.57, occlusion) +
        0.093 * ease(1681, 1612, y) +
        (b ? 0.067 : 0)
      );
    },
  };
}
export function splitTie() {
  // Divide the brushed shell vertically and turn one half into each tie.
  // Do not superimpose centre seams on the existing double sweep.
  const curve = (c) => {
    const s = Math.sign(c.x),
      t = ease(1651, 1453, c.y),
      lat = Math.abs(c.x),
      back = ease(-62, -119, c.z);
    if (!back) return 0;
    let value = 0;
    for (let i of [0, 1, 2]) {
      const w = [12, 47, 85][i],
        k = (1 - t) * w + t * 49 + Math.sin(t * Math.PI) * [0.8, 4.2, 12][i] + 2.6 * s;
      const f = ease(0.03 + i * 0.06, 0.25 + i * 0.06, t) * ease(1, 0.919, t);
      const u = (lat - k) / (10 * (1 - t) + 4.8);
      value += f * (0.126 * bell(u, 0.54) + 0.058 * bell(u, 0.18) - 0.054 * bell(u - 0.882, 0.712));
    }
    return back * value * 0.545;
  };
  return {
    warp: (c) => c.addScaledVector(radial(c), -4.42 * curve(c)),
    pigment: (guide) => {
      for (const p of guide.parts)
        if (!p.ink.island && p.ink.role !== "liner" && p.ink.region !== "tail") {
          const under = p.sweep;
          p.sweep = (x, y, z, ...params) => {
            const rgb = under(x, y, z, ...params);
            rgb[0] = Math.max(26, rgb[0] - 154 * curve({ x, y, z }));
            return rgb;
          };
        }
    },
  };
}

function warrior(s, p, n, i, d) {
  if (n === "band") {
    s.surface(p, { role: "tie", island: band });
    return;
  }
  if (n === "top tail heart") {
    const { el } = s.surface(p, { role: "liner", place: "back", ink: { tailCore: true } });
    inset(s.h, el, (v) => 0.15 * ease(0.03, 0.28, v));
    return;
  }
  if (/^(top tail thin|wind line|short curl|trailing temple)/.test(n)) return;
  if (/^(top tail section|trailing plume)/.test(n)) {
    const lead = {
      0: [[0.361, -1, -0.584], [1, -10, -3], { start: 0.698, point: 0.64 }],
      2: [[-0.42, -0.91, -0.717], [-7, 1, -2], { start: 0.673, point: 0.589 }],
      3: [[0.739, -0.69, -0.348], [6, -9, 5], { start: 0.748, point: 0.621 }],
    }[i];
    s.trace(p, "tail", {
      lead,
      ink: { ...shadeBack, raised: true, from: 0.126, peak: 0.566 },
      tip: 0.078,
      keys: 16,
      soft: 0.037,
      width: 1.03,
      depth: 1.137,
      accent: i === 2 || i === 4,
      shift: (v) => [
        5.63 * Math.sin((v - 0.43) * 7) * ease(0, 0.43, v),
        0,
        (i === 0 ? -3.24 : 1.68) * ease(0.3, 0.63, v),
      ],
    });
    return;
  }
  if (n === "hair arc") {
    // Keep a dignified long open C over one cheek, breaking back away
    // from the face below the eye. Avoid a second twist across the eye.
    s.draw(
      "cheek",
      n,
      [
        [15, 1597, 68, 11, 4],
        [1, 1624, 97, 22, 7],
        [-23, 1628, 104, 31, 10],
        [-58, 1610, 92, 34, 13],
        [-85, 1579, 64, 31, 11],
        [-104, 1533, 41, 23, 8],
        [-104, 1485, 37, 16, 5],
        [-95, 1446, 45, 11, 4],
        [-101, 1407, 60, 6, 2.9],
        [-121, 1389, 67, 0.07, 0.031],
      ],
      {
        lead: [[-0.92, -0.738, 0.16], [-3, -5, 2], { start: 0.751, point: 0.56 }],
        cup: 0.0068,
        n: 35,
        m: 8,
        edge: -1,
        accent: true,
        ink: { ...strokeInk, face: 0.267, overCollar: true, raised: true, pompadour: true },
      },
    );
    return;
  }
  const lead = {
    lock: [[0.296, -1, -0.37], [2, -3, 1.87], { start: 0.584, point: 0.502 }],
    "fine turn": [[-0.57, -1, 0.13], [-5, 4, 1.53], { start: 0.51, point: 0.61 }],
    "crest base": directed(s, p, [1.54, 2.43, -2.15], { point: 0.938 }),
    "temple-1": [[0.8, -1, 0.27], [2, -2, 3.87], { start: 0.583, point: 0.615 }],
    "short brush": [[-0.4, -1, 0.09], [-1, -8, 5], { start: 0.738, point: 0.568 }],
  }[n];
  const zone = /^(lock|fine turn|crest base)/.test(n)
    ? "fringe"
    : /^(temple|short brush|counterbalance|break)/.test(n)
      ? "cheek"
      : "crest";
  (/^(crest base|cape curl|aim)/.test(n) ? s.panel : s.trace)(p, zone, {
    lead,
    tip: zone !== "crest" ? 0.078 : undefined,
    width: n === "throw" ? 1.29 : 1,
    shift: (v, c) => [
      n === "throw" ? 2.64 * bell(v - 0.57, 0.21) : 0,
      n === "lock" ? 1 : n === "crest base" ? 0.91 * Math.sin(Math.PI * v) : 0,
      n === "lock" ? 4 * ease(0.18, 0.53, v) : n === "break" ? -4.47 * ease(0.18, 0.54, v) : 0,
    ],
    ink:
      n === "crest base"
        ? {
            ...wrapInk,
            raised: true,
            pompadour: true,
            from: 0.082,
            peak: 0.478,
            width: 0.227,
            face: 0.272,
            lip: 0.04,
          }
        : zone === "crest"
          ? wrapInk
          : { ...strokeInk, from: 0.174, raised: true, pompadour: true },
    accent: n === "throw" || n === "counterbalance",
  });
}
function silk(s, p, n, i, d) {
  if (/^low wrap/.test(n)) {
    s.surface(p, { role: "tie", island: band });
    return;
  }
  if (n.endsWith("heart")) {
    const { el } = s.surface(p, { place: "back", ink: { drape: true } });
    inset(
      s.h,
      el,
      (v) => 0.12 + 0.157 * ease(0.035, 0.292, v),
      (v) => d * ease(0.24, 0.712, v) * 7.46 * Math.sin(7 * v - 1),
    );
    return;
  }
  if (n.includes("thin") || n.startsWith("folded ribbon")) return;
  if (n.startsWith("silky tie")) {
    const lead = [0, 2, 5].includes(i)
      ? [
          [d * (i === 0 ? -0.23 : i === 2 ? 0.581 : -0.434), -1, i === 0 ? -0.49 : -0.17],
          [d * (i === 2 ? 5 : -3), i === 0 ? -6 : i === 2 ? 3 : -9, i === 0 ? -4 : 2],
          { start: i === 2 ? 0.646 : 0.731, point: 0.622 },
        ]
      : null;
    s.panel(p, "tail", {
      ink: { ...strokeInk, drape: true, place: "back", from: 0.098, peak: 0.586, face: 0.26 },
      lead,
      width: 1.074,
      loft: { square: 0.33, relief: 0.784 },
      accent: i === 0 || i === 5,
      shift: (v, c) => [
        d * ease(0.24, 0.712, v) * ((i === 4 ? -6 : i === 1 ? 4 : 0) + 7.46 * Math.sin(7 * v - 1)),
        0,
        (i === 0 ? -4 : i === 3 ? 1.32 : 0) * ease(0.1, 0.57, v),
      ],
    });
    return;
  }
  if (n.startsWith("fore ")) {
    fringe(s, p, i, {
      chosen: [1, 3, 4, 6],
      kick: [0.723, 0.601, -0.567, -0.71],
      turn: 0.112,
      raise: 2.72,
      outer: 0.167,
    });
    return;
  }
  if (/^(crescent|turn|tip)/.test(n)) {
    const main = n.startsWith("turn");
    s.panel(p, "cheek", {
      lead: main ? [[-d * 0.86, -0.81, 0.314], [-3 * d, 1.94 * d - 3.7, 1], { point: 0.57, start: 0.633 }] : null,
      accent: main && d < 0,
      ink: main ? strokeInk : muted,
      width: main ? 1.13 : 0.986,
      shift: (v) => [
        d * (main ? 3.34 : -0.38) * ease(0.05, 0.437, v),
        0,
        (main ? 4.27 : n.startsWith("tip") ? -3.12 : 1.85) * ease(0.16, 0.453, v),
      ],
    });
    return;
  }
  throw Error("Unassigned low tie " + n);
}
function knot(s, p, n, i, d) {
  if (n === "chignon tulip" || n.startsWith("hair rope")) {
    s.surface(p, { role: "tie", island: n.startsWith("hair") ? rope : (u, v, b) => (b ? 0.53 : 0.234) });
    return;
  }
  if (n.startsWith("chignon ")) {
    const q = Number(n.slice(-1));
    const accent = n.startsWith("chignon tulip") && [1, 4, 7].includes(q);
    s.panel(p, "crest", { loft: { square: 0.069, relief: 0.962 }, soft: 0.023, ink: petal(q, -1), accent });
    return;
  }
  if (n.startsWith("fore ")) {
    fringe(s, p, i, {
      chosen: [2, 4, 6, 7],
      kick: [0.677, 0.553, 0.511, -0.598],
      size: i === 6 ? 1.23 : i === 7 ? 1.135 : 1.039,
      tuck: i === 6 ? 4.98 : i === 7 ? -4.03 : 0,
      turn: 0.27,
      accent: 6,
      raise: 1.25,
    });
    return;
  }
  if (n.startsWith("fine cheek") || n === "thin tips") return;
  if (n.startsWith("long angular")) {
    // Draw the two clear side planes in opposite arcs, leaving a slim
    // return behind the lower half. It ends a little higher on the right.
    s.draw(
      "cheek",
      n,
      [
        [22 * d, 1659, 1, 7, 3],
        [68 * d, 1639, 49, 18, 6],
        [96 * d, 1585, 51, 22, 8],
        [103 * d, 1517, 39, 19, 7],
        [97 * d, 1454, 46, 16, 5],
        [85 * d, 1397 + 6 * d, 53, 11, 4.5],
        [61 * d, 1364 + 7 * d, 62, 0.08, 0.03],
      ],
      {
        lead: [[-0.78 * d, -1, 0.192], [-d * 3.1, -4, 2], { start: 0.651, point: 0.658 }],
        n: 32,
        m: 8,
        edge: d,
        ink: { ...strokeInk, face: 0.243, overCollar: true },
        accent: d === -1,
        cup: 0.0068,
      },
    );
    return;
  }
  if (n === "parted tip") {
    // Overlap the part in one unbroken arc. The broad middle covers
    // the seam and the last turn leads back over the brow.
    s.draw(
      "fringe",
      n,
      [
        [30, 1636, 57, 4, 1.5],
        [39, 1617, 74, 9.2, 2.3],
        [46, 1593, 86, 10, 2.5],
        [51, 1570, 91, 9.7, 2.6],
        [51, 1551, 94.3, 7.7, 2.6],
        [44.4, 1535, 95, 4.9, 1.9],
        [30, 1521, 93.7, 0.08, 0.04],
      ],
      { ink: muted, fine: true, edge: 1, facing: () => vec(0.4, 0.03, 1) },
    );
    return;
  }
  const zone = n === "rise at part" ? "crest" : n.startsWith("tendril") ? "nape" : "cheek";
  s.trace(p, zone, {
    tip: 0.078,
    ink: { ...muted, overCollar: n.startsWith("second blade") },
    shift: (v) => [d * 1.89 * ease(0.24, 0.57, v), 0, 0],
  });
}
function braidUp(s, p, n, i, d) {
  if (n === "high twist roll") {
    s.surface(p, { role: "tie", island: (u, v, b) => (b ? 0.54 : 0.141) });
    return;
  }
  if (n.startsWith("plait over")) {
    s.surface(p, {
      role: "plait",
      island: rope,
      warp: (c, u, v) => c.addScaledVector(radial(c), 4.9 * Math.sin(Math.PI * v)),
    });
    return;
  }
  if (/^clean roll trace|^fine curl|^inverted wisp|^root inlay/.test(n)) return;
  if (n.startsWith("high twist")) {
    (n.includes("pleat") ? s.trace : s.panel)(p, "crest", {
      loft: { square: 0.12, relief: 0.936 },
      soft: 0.031,
      ink: petal(n.length, 1),
      accent: n.endsWith("outer roll"),
    });
    return;
  }
  if (n === "temple wave") {
    s.draw(
      "cheek",
      n,
      [
        [16, 1618, 54, 9, 3.8],
        [-4, 1636, 83, 26, 9],
        [-34, 1623, 96, 38, 13],
        [-70, 1594, 78, 33, 11],
        [-91, 1543, 58, 22, 8],
        [-91, 1491, 49, 15, 6],
        [-82, 1453, 57, 12, 4.8],
        [-93, 1411, 57, 9, 4],
        [-92, 1384, 49, 5, 2.7],
        [-73, 1367, 39, 0.078, 0.03],
      ],
      {
        lead: [[0.921, -0.527, -0.418], [3, -1, 3], { start: 0.761, point: 0.628 }],
        ink: { ...strokeInk, overCollar: true, face: 0.264, raised: true, pompadour: true },
        cup: 0.0079,
        n: 39,
        m: 9,
        back: 4,
        edge: -1,
        accent: true,
      },
    );
    return;
  }
  const lead = {
    "little hook 1": [[0.68, -0.94, -0.493], [2, 2, 1], { point: 0.515, start: 0.49 }],
    "long curl 1": [[-0.632, -1, -0.44], [-3, -3, -1], { point: 0.611, start: 0.741 }],
    "temple folding curl -1": [[0.73, -0.79, 0.27], [7, 2, 1], { point: 0.537, start: 0.672 }],
    "clean roll": directed(s, p, [0.27, 1.13, -2.76], { point: 0.913, start: 0.68 }),
    "spring root": [[-0.62, -1, 0.048], [-1, 3, 2], { point: 0.517, start: 0.57 }],
  }[n];
  const zone = /^(clean roll|little hook|spring root|marcel|rail|hairline rail)/.test(n)
    ? "fringe"
    : n.startsWith("tendril")
      ? "nape"
      : "cheek";
  (/^(clean roll|rail|marcel)/.test(n) ? s.panel : s.trace)(p, zone, {
    lead,
    tip: 0.076,
    ink: { ...strokeInk, overCollar: n.startsWith("long curl"), raised: true, pompadour: true },
    accent: n === "little hook 1",
    shift: (v) => [
      n.startsWith("long curl") ? 3.147 * ease(0.143, 0.463, v) : 0,
      0,
      n.startsWith("descending") ? 1.68 : 0,
    ],
  });
}
export function ties(key) {
  const long = key === "sleekpony",
    tail = key === "warrior",
    top = key === "knot";
  const x = long ? -11 : top ? -9 : tail ? 14 : 15;
  const s = studio(key, { crop: !long && !tail, long, shortTail: tail });
  base(s, x);
  const tie = long ? splitTie() : tieUp({ y1: tail ? 1617 : 1653, pin: tail ? 7 : 0 });
  for (const p of s.g.parts) {
    const n = p.name,
      i = Number(n.split(" ").at(-1)),
      d = n.includes("-1") ? -1 : 1;
    if (s.handled.has(n) || rootParts.test(n) || / crest$|^under pen|^brushed edge/.test(n)) continue;
    if (n === "silk pull") {
      s.surface(p, { role: "root", warp: tie.warp });
      continue;
    }
    if (long && n.startsWith("temple sweep")) {
      s.panel(p, "crest", {
        loft: { square: 0.32, relief: 0.815 },
        ink: { ...wrapInk, face: 0.232, width: 0.192, peak: 0.55, from: 0.113 },
        shift: (v, c) => [d * 1.12 * Math.sin(Math.PI * v), 1.876 * Math.sin(Math.PI * v), -1.8],
      });
      continue;
    }
    if (bound(s, p, d)) {
      // Carry the temple lock up under the raised quiff to keep the crown covered in profile.
      if (tail && n === "temple sweep upper1") {
        move(s.h, s.h.data[n].el, (v) => {
          const press = bell(v - 0.16, 0.18);
          return [6.2 * press, 1.89 * press, 14.6 * press];
        });
      }
      continue;
    }
    (long ? silk : tail ? warrior : top ? knot : braidUp)(s, p, n, i, d);
  }
  return s.bake(
    {
      x,
      z: -18,
      turn: tail ? -16 : top ? 12 : long ? -9 : -15,
      lean: tail ? 6 : top ? 8 : -8,
      depth: tail ? 0.681 : 0.494,
      reach: 0.63,
      arcs: tail ? 1 : 0,
      gather: tail,
    },
    { floor: tail ? 1280 : long ? 944 : 1354, pigment: tie.pigment, chain: { anchor: 1553, step: 118 } },
  );
}
