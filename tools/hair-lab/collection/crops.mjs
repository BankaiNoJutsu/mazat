import { studio, reference } from "./studio.mjs";
import { base, brim, directed, rootParts, shadeBack } from "./short.mjs";
import { comb, smooth, clipped } from "./parted.mjs";
import { strokeInk, wrapInk } from "./third.mjs";
import { fringe, over, earLining } from "./shaggy.mjs";
import { petals } from "./petals.mjs";
import { ease, radial } from "../salon/comb.mjs";

function roundCut(s) {
  const { g, trace, panel } = s;
  base(s, 3);
  petals(s, {
    offset: 4,
    roll: 0.64,
    lean: 9,
    curl: -9,
    hem: 1441,
    volume: 2,
    round: 0.867,
    wiggle: 0.472,
    count: 10,
    shorten: 0.17,
  });
  for (const p of g.parts) {
    const n = p.name,
      d = n.endsWith("-1") ? -1 : 1,
      i = parseInt(n.split(" ").at(-1));
    if (n.startsWith("silk fringe") && !n.endsWith("wisp")) {
      if (i === 0 || i === 11) continue;
      const lead = [1, 4, 6, 8, 10].includes(i)
        ? directed(s, p, [i === 1 ? 1.78 : -1.78, i === 6 ? -2.56 : i === 8 ? -1.64 : 1.84, 1.63], {
            start: 0.604,
            point: 0.901,
          })
        : null;
      panel(p, "fringe", {
        lead,
        ink: { ...brim, peak: 0.72 },
        accent: i === 3 || i === 8,
        loft: { square: 0.216, relief: 0.931 },
        width: 1.093,
        shift: (v, c) =>
          radial(c)
            .multiplyScalar((1.88 + 1.17 * Math.sin(i * 2.44)) * ease(0.2, 0.53, v))
            .toArray(),
      });
    }
    if (/^notch/.test(n) && i === 1) trace(p, "fringe", { tip: 0.07, ink: brim, soft: 0.055, width: 0.874 });
  }
  // Three tight turns define the hem on either side. Their normals
  // continue around the jaw instead of meeting in a straight corner.
  for (const d of [1, -1]) {
    earLining(s, d);
    for (let i = 0; i < 3; i++) {
      const back = i * 29,
        h = i * 3.4;
      const key = (a, y, z, w, b, l = 1) => [
        d * (a + (i === 1 ? 3.33 : i === 2 ? 5 : 0)),
        y + h * l,
        z - back,
        (i === 2 ? 1.32 : 1.091) * w,
        b,
      ];
      const lead =
        i !== 2
          ? [[-d * 0.73, -0.478, 0.684], [-d * 2, i === 1 ? -2 : 0, 1.9], { point: 0.738, start: 0.609 }]
          : null;
      s.draw(
        "cheek",
        "rib " + d + " " + i,
        [
          key(46, 1650, 16, 9, 3, 0),
          key(85, 1616, 34, 24, 9, 0),
          key(113, 1564, 34, 28, 10, 0),
          key(120, 1523, 25, 29, 10, 0.2),
          key(118, 1497, 22, 26, 9, 0.44),
          key(108, 1477, 28, 20, 7, 0.08),
          key(95, 1463, 46, 12, 5, -0.35),
          key(i === 2 ? 91 : 76, i === 2 ? 1443 : 1450, i === 2 ? 43 : 62, 1.3, 0.74, -0.5),
        ],
        {
          edge: d,
          lead,
          n: 28,
          m: 8,
          cup: 0.0087,
          ink: { ...shadeBack, face: 0.221, width: 0.208 },
          accent: i === 1,
        },
      );
    }
  }
  return s.bake({ x: 4, z: -31, lean: 11, turn: 5, depth: 0.643, reach: 0.938, arcs: 2 }, { floor: 1437 });
}
export function crops(key) {
  const s = studio(key, { crop: true }),
    { g, panel, trace } = s;
  if (key === "bowl") return roundCut(s);
  const caesar = key === "caesar",
    spike = key === "spiked",
    fade = key === "taper";
  const x = caesar ? -10 : spike ? 3 : -18;
  if (spike) {
    base(s, x);
    petals(s, { offset: x, roll: 1.16, lean: 11, hem: 1442, volume: -1.26, earGap: 4, curl: -6, wiggle: 0.634 });
    for (const d of [-1, 1]) earLining(s, d, true);
  } else {
    base(s, x);
    s.surface("inset hairline", { role: "root", warp: (p) => p.addScaledVector(radial(p), -3.54) });
    petals(s, {
      offset: x,
      lean: caesar ? -9 : 7,
      roll: caesar ? -0.82 : 0.648,
      curl: -7,
      hem: 1440,
      volume: -1.7,
      wiggle: 0.612,
      shorten: 0.122,
      earGap: 17,
      count: 8,
    });
    for (const d of [-1, 1]) {
      for (const group of ["behind ear", "barber neck"])
        s.trace(group + " " + d, "nape", { tip: 0.078, low: true, ink: wrapInk });
      s.draw(
        "crest",
        "ear cover " + d,
        [
          [d * 46, 1650, 12, 8, 3],
          [d * 82, 1617, 37, 24, 7],
          [d * 97, 1586, 26, 21, 5],
          [d * 102, 1568, -4, 20, 5],
          [d * 101, 1557, -43, 17, 4.5],
          [d * 96, 1544, -68, 11, 4],
          [d * 89, 1531, -89, 0.08, 0.044],
        ],
        {
          edge: d,
          lead: [[-d * 0.35, -0.38, -0.91], [0, -3, -2], { start: 0.592, point: 0.61 }],
          n: 24,
          ink: { ...smooth, width: 0.158, face: 0.187 },
        },
      );
      s.draw(
        "crest",
        "temple line " + d,
        [
          [d * 52, 1644, 28, 7, 3],
          [d * 87, 1614, 47, 19, 5],
          [d * 99, 1583, 32, 20, 6],
          [d * 105, 1554, 5, 18, 5],
          [d * 103, 1532, -25, 13, 4],
          [d * 94, 1522, -63, 0.077, 0.042],
        ],
        { edge: d, n: 23, ink: { ...smooth, face: 0.17, width: 0.155, peak: 0.57 } },
      );
    }
  }
  for (const p of g.parts) {
    const n = p.name,
      d = n.endsWith("-1") ? -1 : 1,
      i = Number(n.split(" ").at(-1));
    if (s.handled.has(n) || rootParts.test(n) || clipped.test(n) || over.test(n)) continue;
    if (n.startsWith("fore ")) {
      fringe(
        s,
        p,
        i,
        caesar
          ? { chosen: [1, 3, 6, 7], kick: [0.53, -0.39, -0.63, -0.25], outer: -1.12, turn: -0.15 }
          : fade
            ? {
                chosen: [2, 5, 7, 9],
                kick: [0.305, 0.35, 0.62, 0.48],
                size: 1.121,
                outer: 0.66,
                turn: 0.44,
                raise: 1.17,
              }
            : { chosen: [1, 4, 5, 7], kick: [0.22, -0.58, 0.56, -0.77], outer: -1.41, turn: 0.43, accent: 6 },
      );
    } else if (/^(chisel |high layer |short outer )/.test(n)) {
      if ((fade && (i >= 7 || i === 5)) || (spike && i >= 8) || (caesar && i === 0)) continue;
      const hero = (fade ? [1, 4, 6] : caesar ? [1, 3, 5, 7] : [1, 4, 5, 7]).includes(i);
      const lead = hero
        ? directed(
            s,
            p,
            [
              caesar ? -3.27 : spike ? (i < 5 ? -1.4 : 4.6) : 3.1,
              caesar ? (i === 5 ? -4.2 : -2) : spike ? -4.61 : -3.67,
              1.6,
            ],
            { point: caesar ? 0.478 : 0.567, start: 0.52 },
          )
        : null;
      panel(p, "fringe", {
        lead,
        ink: { ...strokeInk, face: spike ? 0.258 : 0.215, raised: true, gleam: hero ? 0.063 : 0 },
        accent: i === 3 || i === 7,
        loft: { square: 0.248, relief: 0.993 },
        width: 1.118,
        shift: (v, c) =>
          radial(c)
            .multiplyScalar((hero ? 4.65 : 2.97) * ease(0.13, 0.57, v))
            .toArray(),
      });
    } else if (caesar) {
      if (/^(edge needle|crest angle|lick|behind|ridge |reverse|rear dart|cut high|temple satin|taper )/.test(n))
        continue;
      const hero = /^(peak |high point |diagonal fringe)/.test(n);
      const lead = hero
        ? directed(s, p, [d * 2.75, n.startsWith("high") ? 2.1 : -3.62, -2.4], { start: 0.61, point: 0.509 })
        : null;
      const zone = n.startsWith("diagonal")
        ? "fringe"
        : /^(widow |temple satin)/.test(n)
          ? "cheek"
          : /^(rear|ear point|reverse)/.test(n)
            ? "back"
            : "crest";
      trace(p, zone, {
        lead,
        tip: 0.071,
        ink: hero ? smooth : wrapInk,
        width: 1.063,
        depth: 1.177,
        accent: n.startsWith("peak"),
        shift: (v, c) =>
          radial(c)
            .multiplyScalar((hero ? 4.66 : 2.12) * ease(0.13, 0.5, v))
            .toArray(),
      });
    } else if (spike) {
      if (!/^temple coat (main|curve|spear|tip) |^cross/.test(n)) continue;
      const hero = /main|tip|spear|cross/.test(n);
      const short = /^cross/.test(n);
      const lead = hero
        ? directed(s, p, [d * 2.44, short ? -3.64 : -4.37, 1.27], { point: 0.545, start: 0.567 })
        : null;
      trace(p, short ? "fringe" : "cheek", {
        lead,
        tip: 0.07,
        ink: hero ? strokeInk : shadeBack,
        width: 1.08,
        shift: (v, c) =>
          radial(c)
            .multiplyScalar((n.includes("spear") ? 6.27 : hero ? 4.5 : 2.2) * ease(0.18, 0.54, v))
            .toArray(),
        accent: n.includes("main"),
      });
    } else {
      if (/^(velvet|kink|double taper|ear lift|crest toward|taper round|lobe|low sweep)/.test(n)) continue;
      const hero = /^(taper lift|shaped tip)/.test(n);
      const lead = hero ? directed(s, p, [-2 * d, -4.72, 1.91], { start: 0.545, point: 0.586 }) : null;
      trace(p, /^(shaped|down)/.test(n) ? "cheek" : "crest", {
        lead,
        tip: 0.074,
        ink: hero ? strokeInk : shadeBack,
        width: 1.113,
        depth: 1.145,
        shift: (v, c) =>
          radial(c)
            .multiplyScalar((hero ? 4.1 : 1.6) * ease(0.17, 0.63, v))
            .toArray(),
      });
    }
  }
  return s.bake(
    {
      x,
      z: caesar ? -44 : spike ? -25 : -54,
      lean: spike ? 7 : caesar ? -14 : 15,
      turn: fade ? 19 : caesar ? -18 : 11,
      depth: spike ? 0.671 : 0.728,
      reach: fade ? 0.839 : 0.92,
      side: 0.751,
      arcs: 2,
    },
    { floor: 1429 },
  );
}
