// Anonymous sketches to exercise the brush independently of character,
// face, garment, brush ID and palette. Each handle is [x,y,z,radius,
// depth,roll] in mm (roll in radians), the usual cutLock convention.
import { brush, fixedFront } from "../strands/lock.mjs";
import { refine } from "./locks.mjs";
import { checkFaces } from "../strands/check-faces.mjs";
export const examples = [
  {
    label: "Cheek sweep",
    n: 25,
    guide: [
      [0, 0, 0, 4],
      [19, -18, 4, 15, 6],
      [33, -35, 11, 19, 9],
      [34, -55, 12, 23, 9],
      [40, -68, 10, 20, 7],
      [32, -86, 14, 17, 8],
      [22, -97, 21, 9, 3],
      [1, -108, 25, 0.16, 0.08],
    ],
  },
  {
    label: "Loose curl",
    n: 34,
    guide: [
      [0, 0, 0, 5],
      [14, -17, 2, 17, 5],
      [11, -35, 5, 16, 6],
      [15, -58, 8, 18, 5],
      [12, -79, 10, 15, 5, 0.06],
      [15, -99, 13, 16, 7, 0.24],
      [0, -123, 20, 10, 4, 0.58],
      [-9, -134, 26, 6, 3, 1.08],
      [-13, -146, 30, 4, 2, 1.21],
      [3, -161, 31, 0.15, 0.08, 1.29],
    ],
  },
  {
    label: "Short flick",
    n: 21,
    guide: [
      [0, 0, 0, 5],
      [-7, -15, 4, 13, 6],
      [-20, -26, 7, 14, 8],
      [-21, -46, 11, 16, 7],
      [-17, -59, 10, 12, 6],
      [-4, -72, 6, 12, 4],
      [14, -79, 4, 6, 2],
      [33, -75, 12, 0.12, 0.08],
    ],
  },
  {
    label: "Long wave",
    n: 40,
    guide: [
      [0, 0, 0, 3],
      [13, -25, 2, 13, 6],
      [26, -48, 10, 19, 6],
      [22, -67, 15, 15, 7],
      [8, -83, 13, 18, 6],
      [-5, -109, 14, 14, 6],
      [-22, -128, 18, 15, 6],
      [-23, -152, 26, 9, 3],
      [-16, -167, 31, 10, 4],
      [5, -181, 39, 6, 3],
      [24, -177, 50, 0.15, 0.09],
    ],
  },
];
export function draw({ guide, n }, mirror = 1) {
  const h = brush("sample");
  h.cutLock("unknown", guide, { facing: fixedFront, mirror, n, m: 7, back: 3, balance: 0.03 });
  return h;
}
export function fitted(entry) {
  const h = draw(entry);
  const p = h.strokes.get("unknown").section.el;
  const before = h.pos.slice();
  const [report] = refine(h, () => ({ fit: "auto" }));
  checkFaces(h);
  return {
    label: entry.label,
    before,
    after: h.pos,
    faces: h.faces.slice(),
    n: p.n,
    m: p.m,
    back: p.back,
    ridge: Math.round(p.m * (p.ink.side > 0 ? p.ink.ridge : 1 - p.ink.ridge)),
    report,
  };
}

// A small geometry-only proof. Ship just the four anonymous sample grids.
// The viewer rotates their actual sampled edges without an image filter.
export function proof() {
  return examples.map((entry) => {
    const { label, before, after, faces, m, back, ridge, n, report } = fitted(entry);
    const scaled = (positions) => Array.from(positions, (v) => Math.round(v * 1000) / 1000);
    return {
      label,
      before: scaled(before),
      after: scaled(after),
      faces,
      m,
      back,
      n,
      ridge,
      controls: report.fit.controls,
    };
  });
}
