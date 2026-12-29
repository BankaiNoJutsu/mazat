import { studio, reference } from "./studio.mjs";
import { base, directed, rootParts, shadeBack } from "./short.mjs";
import { strokeInk, wrapInk } from "./third.mjs";
import { petals } from "./petals.mjs";
import { ease, radial } from "../salon/comb.mjs";

// Clippers follow the occiput. Only the edge of the nape is left
// slightly irregular. Raised tips there make an ivy cut read as spikes.
export function comb(s, x, { neat = false, quiff = false, split = false, faded = false } = {}) {
  base(s, x);
  const close = neat || faded;
  const { g, trace, panel } = s;
  const short = close || (!split && !quiff);
  const haveBands = g.parts.some((p) => p.name.startsWith("clippered edge"));
  for (const p of g.parts) {
    const n = p.name,
      sign = n.endsWith("-1") ? -1 : 1;
    if (n === "inset hairline" || n === "back under") {
      s.surface(p, {
        role: "root",
        warp: (q, u, v) => q.addScaledVector(radial(q), n === "back under" ? -7.45 * ease(0.12, 0.6, v) : -1.81),
      });
    } else if (/^clippered edge (seam|blade|arc|wing|pivot) /.test(n)) {
      const edge = /seam|arc/.test(n);
      panel(p, "back", {
        loft: { square: 0.24, relief: 0.86 },
        ink: { ...wrapInk, face: edge ? 0.182 : 0.232, from: 0.164, peak: 0.644, lip: 0.049 },
        width: edge ? 1.123 : 1.086,
        lead: / arc /.test(n) ? directed(s, p, [sign * 3.24, -4.27, -1.2], { start: 0.54, point: 0.69 }) : null,
        shift: (v, c) =>
          radial(c)
            .multiplyScalar((neat ? 2.34 : 3.4) * ease(0.13, 0.57, v) + 2.37 * ease(0.54, 0.84, v))
            .toArray(),
      });
    } else if (/^barber (neck|roll)|^nape (flank|center|upper|taper)/.test(n)) {
      if (!short || n.startsWith("barber roll")) continue;
      trace(p, "nape", {
        width: 1.045,
        low: true,
        tip: 0.082,
        ink: { ...wrapInk, face: 0.116, low: false, shade: 0.64, bias: 0.024 },
        shift: (v) => [0, 2.54 * v, 4.63 * ease(0.17, 0.9, v)],
      });
    } else if (/^(comb guard|comb over ear|short temple|hook over ear|ear edge|inner comb|behind ear)/.test(n)) {
      if (!short && !/^(ear edge|behind ear)/.test(n)) continue;
      trace(p, n.startsWith("short") ? "cheek" : "crest", {
        tip: 0.073,
        ink: wrapInk,
        low: !n.startsWith("comb"),
        width: 1.1,
        shift: (v) => [sign * 1.74 * ease(0.17, 0.59, v), 0.8, 0],
      });
    }
  }
  if (!haveBands)
    petals(s, {
      offset: x,
      roll: quiff ? -0.84 : split ? 0.75 : -0.32,
      lean: quiff ? 11 : split ? 2 : 8,
      earGap: 19,
      curl: split ? -8 : -5,
      hem: split ? 1433 : quiff ? 1441 : 1451,
      round: close ? 0.55 : 0.145,
      wiggle: neat ? 0.52 : 0.782,
      volume: quiff ? -6 : split ? -3 : -8,
      shorten: split ? 0.08 : 0.24,
    });
}
export const smooth = {
  ...strokeInk,
  face: 0.207,
  width: 0.158,
  from: 0.158,
  peak: 0.602,
  to: 1.12,
  lip: 0.053,
  point: 0.056,
  raised: true,
  pompadour: true,
};
export const clipped =
  /^(roots |back |barber |clippered |ear edge|inset |hook over |behind ear|inner comb|short temple|nape |comb |fine )| flute$| accent$/;
function business(s, neat, x) {
  const { g, trace, panel, surface } = s;
  for (const p of g.parts) {
    const n = p.name,
      d = n.endsWith("-1") ? -1 : 1;
    if (s.handled.has(n) || rootParts.test(n) || (clipped.test(n) && !n.startsWith("back wave"))) continue;
    if (n.startsWith("part bridge")) {
      surface(p, { role: "root" });
      continue;
    }
    if (/^(accent|snap|brow light|cover guard|errant tip)/.test(n)) continue;
    const front =
      /^(brow |brush point|front rise|roll|ledge|part catch|fringe sweep|tucked fringe|sharp sweep)/.test(n);
    const hero = /^(front rise|roll|short brush|part catch|fringe sweep|tucked fringe|ear tuck|high comb)/.test(n);
    const top = /^(front rise|high comb|ear tuck|backhand|quarter crown)/.test(n);
    const lead = hero
      ? directed(
          s,
          p,
          [d * (top ? 1.85 : 3.65), n.startsWith("tucked") ? -4 : top ? 1.33 : -2.74, top ? -2 : 1.93],
          { start: 0.547, point: 0.59 },
        )
      : null;
    const push = /^front rise|^fringe sweep/.test(n) ? 5.83 : /^high comb|^roll|^short brush/.test(n) ? 3.5 : 1.57;
    panel(p, front ? "fringe" : "crest", {
      lead,
      ink: { ...smooth, face: hero ? 0.211 : 0.169, width: hero ? 0.16 : 0.138, gleam: hero ? 0.051 : 0 },
      accent: n.startsWith(neat ? "fringe sweep" : "front rise"),
      loft: { square: 0.227, relief: 1.012 },
      width: 1.09,
      shift: (t, c) =>
        radial(c)
          .multiplyScalar(push * ease(0.083, 0.373, t))
          .toArray(),
    });
  }
  // A thin curved leading edge bridges the hairline and the volume.
  if (!neat)
    s.draw(
      "fringe",
      "lifted return",
      [
        [x, 1604, 56, 4, 2],
        [-23, 1608, 84, 12, 5],
        [11, 1598, 90, 13, 5],
        [46, 1586, 79, 13, 5],
        [71, 1570, 59, 10, 4],
        [89, 1550, 33, 0.064, 0.043],
      ],
      { edge: 1, n: 23, lead: [[0.54, -0.64, -0.92], [1.5, -3, 1], { point: 0.63, start: 0.51 }], ink: smooth },
    );
  return s.bake(
    { x, z: -22, lean: neat ? -4 : -9, turn: neat ? 9 : 13, depth: 0.847, arcs: 1, reach: 0.887, side: 0.729 },
    { floor: 1429 },
  );
}
function seam(s) {
  const { g, trace, panel } = s;
  for (const p of g.parts) {
    const n = p.name,
      d = n.endsWith("-1") ? -1 : 1;
    if (
      s.handled.has(n) ||
      rootParts.test(n) ||
      clipped.test(n) ||
      /^(thinner|split needle|root bend|tuft|root lift|half part)/.test(n)
    )
      continue;
    const face = /^(part |half part|other bank|root feather|swoop|under wing)/.test(n);
    const tip = /^(split tip|lower curl|rear out)/.test(n);
    const wing = n.startsWith("wave");
    const hero = /^(swoop|temple|wave tip|part hook|other bank|split tip)/.test(n);
    const lead = hero
      ? directed(s, p, [wing ? d * 2.84 : -d * 3.56, wing ? 1.1 : d > 0 ? -6.7 : -1.54, 2.37], {
          start: 0.549,
          point: 0.536,
        })
      : null;
    const strength = /^(part hook|other bank|wave tip|swoop)/.test(n)
      ? 5.3
      : n.startsWith("temple")
        ? 4.01
        : n.startsWith("split tip")
          ? -7.4
          : 1.6;
    const opts = {
      lead,
      tip: 0.07,
      ink: tip
        ? shadeBack
        : wing
          ? smooth
          : { ...strokeInk, raised: hero, gleam: n.startsWith("swoop") ? 0.044 : 0 },
      width: 1.061,
      loft: { square: 0.236, relief: 0.94 },
      accent: n.startsWith("swoop"),
      shift: (v, c) =>
        radial(c)
          .multiplyScalar(strength * ease(0.05, 0.61, v))
          .toArray(),
    };
    (face || wing ? panel : trace)(
      p,
      face ? "fringe" : tip ? "back" : /^(temple|ear )/.test(n) ? "cheek" : "crest",
      opts,
    );
  }
  return s.bake(
    { x: -3, z: -27, lean: 8, turn: 4, side: 0.815, depth: 0.73, arcs: 2, reach: 0.929 },
    { floor: 1428 },
  );
}
function lift(s) {
  const { g, panel, trace } = s;
  // The quiff rolls toward its fastening at the temple. Fill the bend
  // with a continuous return so it also reads in the overhead view.
  s.draw(
    "crest",
    "supporting roll",
    [
      [-26, 1614, 49, 13, 6],
      [-24, 1657, 35, 35, 16],
      [12, 1674, 16, 45, 18],
      [60, 1658, -12, 49, 19],
      [90, 1626, -38, 40, 17],
      [102, 1590, -64, 24, 10],
      [87, 1556, -87, 0.074, 0.03],
    ],
    { m: 10, n: 32, edge: 1, cup: 0.0082, ink: smooth, back: 4 },
  );
  for (const p of g.parts) {
    const n = p.name,
      d = n.includes("-1") ? -1 : 1;
    if (
      s.handled.has(n) ||
      rootParts.test(n) ||
      clipped.test(n) ||
      /^(detached|between|brushed quiff (fine|facing|wing)|lift follow|ear lift|tip over rear|low aloft|inner wing)/.test(
        n,
      )
    )
      continue;
    const up = n.startsWith("brushed quiff");
    const hero =
      /^(brushed quiff (forelock|body|inner ridge|flick|turn under)|parted (up|ridge)|question|leading curl|rear overhang)/.test(
        n,
      );
    const outer = /body|forelock|flick/.test(n);
    const lead = hero
      ? directed(s, p, [d * (up ? 3.4 : 1.25), outer ? 4.3 : -3.37, outer ? -0.48 : 1.45], {
          start: 0.57,
          point: 0.587,
        })
      : null;
    const opts = {
      lead,
      tip: 0.076,
      ink: { ...smooth, face: up ? 0.212 : 0.187, width: outer ? 0.148 : 0.154, gleam: outer ? 0.051 : 0 },
      width: 1.052,
      loft: { square: 0.269, relief: 1 },
      accent: n.includes("forelock") || n.startsWith("parted ridge"),
      shift: (v, c) => {
        const delta = radial(c).multiplyScalar((outer ? 5.2 : hero ? 3.38 : 1.18) * ease(0.13, 0.548, v));
        if (up) {
          const length = ease(0.49, 0.985, v);
          delta.y += (outer ? 1.67 : -1.84) * ease(0.213, 0.67, v) - (n.endsWith("flick") ? -0.11 : 8) * length;
          delta.x -= (n.endsWith("flick") ? 5.81 : 11.64) * length;
        }
        return delta.toArray();
      },
    };
    if (up) {
      opts.facing = (c) => radial(c);
      opts.depth = 1.34;
      opts.cup = 0.005;
      opts.soft = 0.056;
      opts.width = n.endsWith("flank") ? 0.95 : 1.09;
    }
    // The inner roll is swept up and held together near the root. Only
    // the flicks and brow-facing tips have enough length to swing free.
    const free = (up && outer) || /^(question|leading|rolling)/.test(n);
    (!up && hero ? panel : trace)(p, free ? "fringe" : /^down/.test(n) ? "cheek" : "crest", opts);
  }
  s.draw(
    "fringe",
    "leading step",
    [
      [-32, 1596, 51, 7, 3],
      [-28, 1621, 87, 13, 6],
      [-4, 1640, 96, 15, 7],
      [34, 1633, 90, 13, 5],
      [66, 1615, 73, 10, 4],
      [91, 1600, 51, 0.08, 0.045],
    ],
    {
      ink: { ...smooth, face: 0.176, width: 0.185 },
      edge: 1,
      n: 24,
      lead: [[0.85, -0.54, -0.75], [2, -2, 0], { point: 0.54, start: 0.62 }],
    },
  );
  return s.bake(
    { x: -39, z: -17, lean: -3, turn: -16, side: 0.645, depth: 0.575, reach: 0.944, arcs: 2 },
    { floor: 1432 },
  );
}
export function parted(key) {
  const s = studio(key, { crop: true }),
    neat = key === "neat",
    split = key === "split",
    quiff = key === "quiff";
  const x = neat ? -34 : split ? -4 : quiff ? -42 : -43;
  comb(s, x, { neat, split, quiff });
  return split ? seam(s) : quiff ? lift(s) : business(s, neat, x);
}
