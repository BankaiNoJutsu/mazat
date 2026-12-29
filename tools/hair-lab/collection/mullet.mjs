import { move } from "./sweep.mjs";
import { studio, reference } from "./studio.mjs";
import { base, directed, shadeBack, rootParts } from "./short.mjs";
import { feather, fringe, over, down, overEar, earLining } from "./shaggy.mjs";
import { strokeInk, wrapInk } from "./third.mjs";
import { petals } from "./petals.mjs";
import { ease, radial } from "../salon/comb.mjs";

function trailing(s, d, end) {
  // The long point crosses the collar. Its curvature stays on the outside
  // of the jaw and turns forward as the two lips draw in toward the tip.
  s.draw(
    "cheek",
    "long point",
    [
      [d * 26, 1654, 2, 8, 3],
      [d * 77, 1621, 27, 23, 7],
      [d * 109, 1557, 42, 25, 9],
      [d * 117, 1498, 37, 25, 8],
      [d * 108, 1439, 40, 21, 8],
      [d * 92, 1391, 58, 16, 6],
      [d * 63, end + 28, 85, 9, 4],
      [d * 31, end, 103, 0.08, 0.04],
    ],
    {
      n: 36,
      m: 8,
      edge: d,
      cup: 0.0076,
      ink: { ...strokeInk, face: 0.283, peak: 0.656, overCollar: true },
      accent: d < 0,
      lead: [[-d * 0.79, -0.6, 0.34], [-d * 2.53, 0, 4.1], { start: 0.704, point: 0.544 }],
    },
  );
  s.draw(
    "cheek",
    "long echo",
    [
      [d * 68, 1629, 26, 6, 2],
      [d * 97, 1565, 31, 17, 6],
      [d * 107, 1500, 17, 22, 7],
      [d * 103, 1431, 23, 22, 7],
      [d * 90, 1394, 41, 17, 5],
      [d * 69, end + 37, 65, 8.7, 4],
      [d * 56, end + 18, 84, 0.064, 0.034],
    ],
    { n: 31, m: 7, edge: d, cup: 0.0086, ink: { ...shadeBack, overCollar: true } },
  );
}
function windswept(s) {
  const { g, panel, trace } = s;
  // A shorter compact bank beneath the two diagonal tiers at the back.
  petals(s, { offset: -12, roll: 0.637, lean: 6, volume: -6.87, curl: -8, hem: 1445, earGap: 15, count: 9 });
  for (const p of g.parts) {
    const n = p.name,
      i = Number(n.split(" ").at(-1)),
      d = n.includes("-1") ? -1 : 1;
    if (s.handled.has(n) || rootParts.test(n) || over.test(n)) continue;
    if (/^fore \d+$/.test(n)) {
      fringe(s, p, i, { chosen: [1, 3, 6], kick: [0.495, 0.88, 0.59], outer: -1.6, accent: 1, turn: 0.652 });
      continue;
    }
    if (n.startsWith("wind ")) {
      const lead = [0, 4, 7].includes(i)
        ? directed(s, p, [i === 0 ? -2.1 : 4.3, i === 4 ? -4.83 : -1, 1.67], { start: 0.55, point: 0.537 })
        : null;
      panel(p, "fringe", {
        lead,
        loft: { square: 0.21, relief: 1.05 },
        ink: strokeInk,
        accent: i === 4,
        shift: (v, c) =>
          radial(c)
            .multiplyScalar((2.6 + 1.3 * Math.cos(i * 3.38)) * ease(0.14, 0.69, v))
            .toArray(),
      });
    } else if (n.startsWith("afterwind ")) {
      if (/^afterwind (fine|center|nape turn|ear flick|break|tail|middle tier)/.test(n)) continue;
      const lead = /middle tier|over crown|sweep|left flick/.test(n)
        ? directed(s, p, [3.1, -1.21, -3.6], { point: 0.617 })
        : null;
      trace(p, "back", {
        ink: { ...shadeBack, raised: true },
        lead,
        tip: 0.078,
        accent: n.includes("sweep"),
        depth: 1.04,
        width: 0.895,
        soft: 0.053,
        shift: (v, c) =>
          radial(c)
            .multiplyScalar((/over crown|sweep/.test(n) ? 5.64 : 3.57) * ease(0.142, 0.476, v))
            .toArray(),
      });
    } else if (
      /^(pointed side|ear point|spring|under |overlap |bevel |weight |fore crest |high wind|comet|look back |quick rise |lick)/.test(
        n,
      )
    ) {
      const face = n.startsWith("pointed");
      const wing = /overlap|fore crest |quick rise|look back/.test(n);
      const lead = face
        ? directed(s, p, [-4 * d, -5.43, 4.68], { point: 0.55 })
        : wing
          ? directed(s, p, [3 * d, 3.29, -1.2], { point: 0.48 })
          : null;
      trace(p, face || n.startsWith("near ear") ? "cheek" : "crest", {
        lead,
        ink: { ...(face ? strokeInk : wrapInk), raised: wing },
        tip: 0.067,
        depth: 1.13,
        width: 1.074,
        shift: (v, c) => [
          d * ease(0.11, 0.61, v) * (wing ? 5.13 : face ? 4.61 : 0.78),
          n.startsWith("overlap") ? 17.2 * ease(0.21, 0.97, v) : wing ? 0.75 : 0,
          face ? 3 : 0,
        ],
      });
    }
  }
  // Set the order of the right-hand layers after fitting the curves. The
  // short points go under the bevel at the temple, above the ear wisps.
  for (const p of s.h.parts) {
    const n = p.name;
    if (n === "afterwind swing down 1")
      move(s.h, p, (v) => [3.2 * ease(0.17, 0.43, v), 0, 4.8 * ease(0.1, 0.46, v)]);
    if (n === "afterwind left flick 1")
      move(s.h, p, (v) => [-4.68 * ease(0.15, 0.52, v), 0, -2.7 * ease(0.12, 0.66, v)]);
    if (n === "overlap -1")
      move(s.h, p, (v) => [
        -3.63 * ease(0.13, 0.42, v) * ease(1, 0.65, v),
        1.18,
        -4.73 * ease(0.17, 0.47, v) * ease(0.94, 0.66, v),
      ]);
    if (n === "quick rise -1")
      move(s.h, p, (v) => [-2.3 * ease(0.16, 0.58, v), -0.9 * ease(0.17, 0.74, v), -3.23 * ease(0.26, 0.74, v)]);
    if (n === "weight -1") move(s.h, p, (v) => [-4.57 * ease(0.12, 0.57, v), 0, -2.3 * ease(0.16, 0.74, v)]);
    if (n === "bevel -1") move(s.h, p, (v) => [-7.2 * ease(0.13, 0.6, v), 1.15, -2.1 * ease(0.16, 0.6, v)]);
    if (n === "look back -1")
      move(s.h, p, (v) => [-5.6 * ease(0.12, 0.52, v), 1.45 * ease(0.3, 0.72, v), 4 * ease(0.21, 0.58, v)]);
    if (n === "pointed side -1") move(s.h, p, (v) => [-4.7 * ease(0.12, 0.49, v), 0, 3.5 * ease(0.3, 0.71, v)]);
    if (n === "wind 0")
      move(s.h, p, (v) => [
        7.33 * ease(0.16, 0.53, v) - 7.38 * ease(0.64, 0.9, v),
        -2.4 * ease(0.17, 0.61, v),
        -5.7 * ease(0.37, 0.69, v),
      ]);
    if (n === "fore 0") move(s.h, p, (v) => [5.31 * ease(0.16, 0.46, v), 0, -3 * ease(0.11, 0.48, v)]);
    if (n === "wind 1") move(s.h, p, (v) => [3.4 * ease(0.16, 0.54, v), 0, -1.2 * ease(0.27, 0.52, v)]);
  }
  return s.bake({ x: -14, z: -22, turn: 19, lean: 14, reach: 0.886, depth: 0.558, arcs: 2 }, { floor: 1412 });
}
export function mullet(key) {
  const s = studio(key, { crop: true }),
    { g, trace, panel } = s;
  const spiky = key === "spiky",
    sleek = key === "sleek",
    wispy = key === "wispy";
  const x = spiky ? 4 : sleek ? 25 : wispy ? -14 : -13;
  base(s, x);
  if (key === "wind") return windswept(s);
  feather(s, {
    lift: spiky ? 1 : -0.64,
    lower: sleek ? -2.44 : 0,
    spread: spiky ? 0.927 : 1.014,
    sweep: spiky ? -2.84 : sleek ? 2.7 : -1,
    step: sleek ? { 5: 5.37, 4: -4.87 } : wispy ? { 6: 3.56, 8: 2.62 } : { 13: 13.35, 5: 1.95 },
    skip: sleek ? [9, 10] : wispy ? [9, 10, 11] : [10],
  });
  for (const d of [-1, 1]) {
    if (spiky || sleek) earLining(s, d, spiky);
    overEar(s, d, {
      depth: spiky ? 1.64 : 0.34,
      swing: spiky ? -16 : wispy ? -17 : -14,
      low: spiky ? 1 : wispy ? 7 : 11,
      edge: spiky ? -16 : -10,
    });
  }
  for (const p of g.parts) {
    const n = p.name,
      i = Number(n.split(" ").at(-1)),
      d = n.includes("-1") ? -1 : 1;
    if (s.handled.has(n) || rootParts.test(n) || over.test(n)) continue;
    if (/^fore /.test(n)) {
      fringe(
        s,
        p,
        i,
        {
          spiky: { chosen: [1, 4, 5, 7], kick: [0.49, 0.07, -0.32, -0.77], size: 1.354, outer: 1, accent: 4 },
          wispy: { chosen: [1, 2, 3, 6], kick: [0.679, 0.651, 0.725, -0.54], turn: 0.54, accent: 1 },
          sleek: { chosen: [1, 3, 4, 5], kick: [0.341, -0.56, -0.81, -0.756], turn: -0.56, accent: 5 },
        }[key],
      );
      continue;
    }
    if (n.startsWith("trailing")) trailing(s, d, spiky ? 1339 : 1324);
    if (n.startsWith("side silk")) down(s, { side: d, short: spiky ? 34 : sleek ? 33 : 30, edge: 4.5 });
    if (n.startsWith("outer jaw") && (wispy || d !== (spiky ? 1 : -1))) {
      trace(p, "cheek", {
        lead: directed(s, p, [d, -2.1, 2], { point: 0.57 }),
        ink: shadeBack,
        tip: 0.075,
        width: 1.026,
        shift: (v) => [d * 6.7 * ease(0.18, 0.54, v), 0, -2.61],
      });
    }
    if (spiky && /^(ear kick|inside kick|runner|cup|lick|angled crest)/.test(n)) {
      const hero = n.startsWith("ear kick") || n.startsWith("runner");
      const lead = hero ? directed(s, p, [d * 4.4, 3.5, -4.5], { point: 0.52 }) : null;
      trace(p, n.startsWith("runner") ? "back" : "crest", {
        lead,
        ink: hero ? strokeInk : wrapInk,
        tip: 0.067,
        width: hero ? 1.29 : 1.101,
        depth: 1.09,
        shift: (t, c) =>
          radial(c)
            .multiplyScalar((hero ? 4.63 : 1.25) * ease(0.27, 0.57, t))
            .toArray(),
      });
    }
    if (wispy && n.startsWith("behind ear"))
      trace(p, "back", { tip: 0.055, width: 0.907, ink: shadeBack, shift: (v) => [d * 3, 0, -3] });
    if (sleek && n.startsWith("wispy temple")) trace(p, "fringe", { tip: 0.072, ink: strokeInk });
  }
  // Seat the long fall between the side sweep and the narrower face curl.
  if (sleek) {
    for (const p of s.h.parts) {
      if (p.name === "scissor stroke 2")
        move(s.h, p, (v) => [-5.56 * ease(0.21, 0.57, v), 0, -4.69 * ease(0.21, 0.6, v)]);
      if (p.name === "fore 1")
        move(s.h, p, (v) => [
          5.72 * ease(0.13, 0.36, v) * ease(1, 0.7, v),
          0,
          -4.68 * ease(0.11, 0.38, v) * ease(1, 0.69, v),
        ]);
      if (p.name === "scissor stroke 0")
        move(s.h, p, (v) => [-5.18 * ease(0.19, 0.54, v), 0, -3 * ease(0.12, 0.82, v)]);
      if (p.name === "wispy temple -1")
        move(s.h, p, (v) => [4.7 * ease(0.22, 0.49, v), 0, -1.65 * ease(0.17, 0.5, v)]);
      if (p.name === "soft drop -1")
        move(s.h, p, (v) => [-8.71 * ease(0.13, 0.36, v) * ease(1.48, 0.69, v), 0, 4.82 * ease(0.11, 0.48, v)]);
      if (p.name === "long point")
        move(s.h, p, (v) => [
          -3.26 * ease(0.08, 0.29, v) * ease(0.85, 0.48, v),
          0,
          -2.9 * ease(0.09, 0.33, v) * ease(0.83, 0.51, v),
        ]);
    }
  }
  return s.bake(
    {
      x,
      z: -28,
      lean: sleek ? -17 : wispy ? 12 : 5,
      turn: sleek ? -22 : wispy ? 14 : 7,
      reach: 0.916,
      depth: 0.62,
      arcs: 2,
    },
    { floor: wispy ? 1360 : 1304 },
  );
}
