import { draft } from "../salon/index.mjs";
import { sweep } from "../whole/comb.mjs";
import { enroll, finish } from "./adapt.mjs";
import { loft } from "./ribbon.mjs";
import { crown, move } from "./sweep.mjs";
import { ease } from "../salon/comb.mjs";

const parts = {
  bob: {
    lead: sweep([0.5, -1, -0.18], [3, -2, 0], { start: 0.461, point: 0.643 }),
    west: sweep([0.65, -1, 0.03], [-2, 2, 0], { point: 0.718 }),
    "sweeping turn": sweep([0.879, 0.27, -0.83], [5, 3, -1], { start: 0.48, point: 0.58 }),
    "left cheek": sweep([0.91, -0.277, 0.615], [-3, 3, 0], { point: 0.663 }),
    "tip answer": sweep([0.34, -1, -0.16], [2, 5, 0], { start: 0.63, point: 0.466 }),
    "jaw release": sweep([0.859, -0.08, 0.872], [5, 0, 1], { point: 0.605 }),
    "frame 1": sweep([0.94, -0.295, -0.5], [4, -2, -3], { point: 0.621 }),
    "wing 1": sweep([0.57, 0.19, -0.9], [-4, 4, -2], { start: 0.54, point: 0.5 }),
    "bank 3": sweep([0.856, -0.665, -0.187], [3, -1, -3], { start: 0.58, point: 0.655 }),
    "bank 6": sweep([-0.819, -0.58, -0.04], [-4, 2, -4], { start: 0.58, point: 0.73 }),
    crossflow: sweep([-0.909, -0.335, 0.224], [-1, -2, -1], { point: 0.439, start: 0.544 }),
    fan: sweep([0.88, -0.434, 0.168], [4, -4, -1], { start: 0.535, point: 0.587 }),
  },
  fringe: {
    "straight edge 1": sweep([0.14, -1, -0.07], [1, 0, 0], { point: 1.17, start: 0.66, body: 1.03 }),
    "straight edge 4": sweep([0.133, -1, -0.07], [1, 0.7, 1], { point: 1.18, start: 0.64, body: 1.01 }),
    "straight edge 5": sweep([0.091, -1, -0.198], [0, -0.38, 1], { point: 1.16, start: 0.67, body: 1 }),
    "straight edge 7": sweep([-0.061, -1, -0.118], [0, 0.75, 0], { point: 1.12, start: 0.69 }),
    "cheek panel 1 0": sweep([-0.254, -1, 0.112], [-2, -6, 2], { point: 0.952, start: 0.55 }),
    "cheek panel -1 0": sweep([0.222, -1, 0.13], [2, -5, 2], { point: 0.923, start: 0.57 }),
    "silk edge 1": sweep([-0.259, -1, 0.207], [-3, -8, 3], { start: 0.52, point: 0.52 }),
    "silk edge -1": sweep([0.293, -1, 0.082], [3, -7, 2], { point: 0.606 }),
    "ribbon 1": sweep([0.299, -1, -0.048], [2, -4, -3], { start: 0.695, point: 1.019 }),
    "ribbon 3": sweep([0.071, -1, -0.157], [-7, 2, -5], { start: 0.713, point: 1.011 }),
    "ribbon 5": sweep([0.23, -1, -0.073], [6, 4, -4], { start: 0.69, point: 0.978 }),
    "ribbon 8": sweep([-0.215, -1, 0.026], [-3, -6, 0], { start: 0.631, point: 0.883 }),
  },
  coronet: {
    "cheek 1": sweep([-0.576, -1, 0.245], [4, -2, 0], { point: 0.69 }),
    "cheek -1": sweep([0.59, -1, 0.17], [-2, -4, 1], { point: 0.633 }),
    "fan east": sweep([0.274, -1, -0.266], [1, 2, -1], { point: 0.66, start: 0.623 }),
    "main fan": sweep([0.84, -0.503, -0.641], [-3, 1, -2], { point: 0.73, start: 0.531 }),
    forelock: sweep([0.819, -0.63, -0.32], [0, 2, -1], { point: 0.511 }),
    "forehead accent": sweep([0.62, -1, 0.028], [-2, 1, -1], { point: 0.546 }),
    "root west": sweep([0.343, -1, 0.05], [-2, 0, -2], { point: 0.76 }),
    "open petal": sweep([-0.817, -0.437, -0.815], [-4, 0, -1], { point: 0.696 }),
    "brow accent": sweep([-0.55, -1, -0.416], [3, 1, 0], { point: 0.51 }),
  },
  sweep: {
    "soft part": sweep([-0.975, -0.372, -0.61], [-1, 1, -1], { start: 0.491, point: 0.607 }),
    west: sweep([-0.739, 0.146, -0.973], [-2, 2, -1], { point: 0.69 }),
    "left flick": sweep([-0.71, 0.487, -0.898], [-4, 3, -1], { point: 0.625 }),
    "west tapered step": sweep([-0.754, -0.35, -0.477], [0, 3, -1], { point: 0.563 }),
    turn: sweep([0.92, -0.292, -0.62], [1, 3, 0], { point: 0.674 }),
    "open fan": sweep([0.925, -0.402, -0.791], [3, -1, -3], { point: 0.741 }),
    sweep: sweep([0.787, -0.641, -0.185], [3, 0, 1], { start: 0.502, point: 0.632 }),
    "finer point": sweep([0.701, -0.827, -0.132], [-3, 2, 1], { point: 0.531 }),
    "middle blade": sweep([0.68, -0.903, -0.32], [1, -6, 1], { start: 0.566, point: 0.584 }),
    wing: sweep([0.569, 0.141, -0.863], [-2, 1, -3], { point: 0.539 }),
    "feather 4": sweep([0.546, -1, -0.083], [3, -3, -2], { point: 0.695, start: 0.623 }),
    "feather 6": sweep([-0.518, -1, -0.307], [-1, -3, 0], { point: 0.629, start: 0.58 }),
  },
};
const roots = {
  bob: { x: -16, z: 2, lean: -19, turn: 12, depth: 0.657, arcs: 3 },
  fringe: { x: 1, z: -32, lean: 2, turn: -2, depth: 0.51, arcs: 3 },
  coronet: { x: -19, z: 8, lean: 2, turn: 6, depth: 0.51, arcs: 1 },
  sweep: { x: -29, z: -23, lean: -11, turn: -16, depth: 0.68, arcs: 3 },
};
function region(k, p) {
  const n = p.name,
    i = p.ink;
  if (/^petal /.test(n) || p.back < 2 || n === "soft lining") return;
  if (/^inner fall |liner|lining|velvet|underfall|guard|behind |^nape leaf/.test(n)) {
    i.low = true;
    i.shade = 0.68;
  }
  if (
    /^(lead|west$|west fold|slender tip|tip answer|part petal|inner curl|sweeping turn|thread fine|straight edge|root west|open petal|brow accent|under fan|fan east|main fan|fold$|forelock|filament|forehead accent|soft part|strand|west tapered|turn$|open fan|fan break|sweep|finer point|middle blade|accent|crest)/.test(
      n,
    )
  ) {
    if (/^(lead|west$|sweeping turn|straight edge [046]|main fan|root west|open fan|sweep$|west tapered)/.test(n))
      i.gleam = k === "fringe" ? 0.038 : 0.062;
    return "fringe";
  }
  if (/^(nape |behind ear|turn behind|flick behind|lower point)/.test(n) && k !== "coronet") return "nape";
  if (k === "coronet" && /^(temple|curve|fold |draw |back |nape |petal |turning |lower |tuck)/.test(n))
    return "crest";
  if (
    k === "fringe" &&
    /^(under tuck|silk tuck|raised pleat|tied fold|turn under|knot|tie return|temple lap)/.test(n)
  )
    return "crest";
  if (/^(feather|parted tip|bank |crossflow|fan$|delayed|ribbon|inner fall|tail slip)/.test(n)) return "back";
  return "cheek";
}
export function second(key) {
  const k = key === "coronet1" ? "coronet" : key;
  const { h, draw, recipe } = draft(k, key === "coronet1" ? { roll: 0.882, weave: 0.824, sweep: 0.47 } : {});
  for (const p of h.parts)
    if (p.back >= 2 && p.name !== "soft lining") {
      if (
        /^(bank |crossflow|fan$|high wing|tail slip 8|ribbon |inner fall |cheek panel|straight edge|feather |nape leaf |velvet |ear lining)/.test(
          p.name,
        )
      )
        loft(h, p, { fairing: 0.053, square: /straight edge/.test(p.name) ? 0.16 : 0.78, relief: 0.82 });
    }
  for (const p of h.parts) {
    const name = p.name,
      ink = p.ink;
    if (k === "bob") {
      if (name === "bank 4")
        move(h, p, (v) => {
          const under = ease(0.33, 0.63, v);
          return [3.81 * under, 1.14 * under, 9 * under];
        });
      if (name === "wing 1") move(h, p, (v) => [6.22 * ease(0.24, 0.63, v), 0, 1.4 * ease(0.12, 0.51, v)]);
      if (name === "bank 7") move(h, p, (v) => [3.42 * ease(0.24, 0.7, v), 0, -5.8 * ease(0.29, 0.64, v)]);
      if (name === "crossflow")
        move(h, p, (v) => [
          3 * ease(0.5, 1, v),
          -1 * ease(0.36, 1, v),
          -14 * ease(0.21, 0.694, v) + 5 * ease(0.86, 1, v),
        ]);
      if (name === "fan")
        move(h, p, (v) => [-2 * ease(0.4, 0.85, v), 0, -3 * ease(0.31, 0.64, v) + 8.6 * ease(0.58, 0.874, v)]);
      if (name === "bank 6") move(h, p, (v) => [3 * ease(0.6, 1, v), -2 * ease(0.51, 1, v), 5 * ease(0.4, 0.71, v)]);
      if (name === "delayed end 6")
        move(h, p, (v) => [7 * ease(0.4, 1, v), -3 * ease(0.2, 1, v), 6 * ease(0.2, 0.75, v)]);
      if (name === "bank 3") move(h, p, (v) => [-5 * ease(0.5, 1, v), 2 * ease(0.6, 1, v), -3 * ease(0.4, 0.78, v)]);
      if (name === "nape leaf 3") move(h, p, (v) => [1, 3 * ease(0.36, 1, v), 2.63]);
      if (/^(fan$|crossflow|bank [236])/.test(name))
        Object.assign(ink, { width: 0.219, face: 0.28, from: 0.155, to: 1.046 });
    }
    if (k === "sweep") {
      if (name === "feather 4")
        move(h, p, (v) => [-12 * ease(0.45, 1, v), -7 * ease(0.5, 1, v), -7 * ease(0.34, 0.73, v)]);
      if (name === "feather 5") move(h, p, (v) => [0, -5 * ease(0.55, 1, v), -9 * ease(0.25, 0.65, v)]);
      if (name.startsWith("feather")) Object.assign(ink, { width: 0.233, face: 0.291, from: 0.131, to: 1.03 });
      if (name === "turn behind 1" || name === "turn behind -1")
        move(h, p, (v, x) => [
          Math.sign(x) * 5.6 * ease(0.39, 1, v),
          -3.6 * ease(0.42, 1, v),
          -3.2 * ease(0.46, 0.78, v),
        ]);
    }
    if (k === "fringe") {
      if (name.startsWith("straight edge")) {
        const j = Number(name.at(-1));
        move(h, p, (v, x, y, z, u) => [
          0,
          [0, 0.6, 0.3, 0.6, 1, 0.7, 0.8, 0.8, 0.35][j] * ease(0.33, 1, v),
          (-4.3 + 1.1 * Math.cos(j * 1.77)) * ease(0.38, 0.94, v),
        ]);
        Object.assign(ink, { width: 0.144, face: 0.177, lip: 0.033, point: 0.046 });
      }
      if (name.startsWith("cheek panel")) {
        const a = Number(name.at(-1)),
          s = name.includes("-") ? -1 : 1;
        move(h, p, (v, x, y, z) => [
          -s * (0.43 + a * 0.49) * ease(0.37, 1, v),
          -2.5 * (1 - a * 0.28) * ease(0.37, 1, v),
          (a < 2 ? 1 : 0) * ease(0.48, 1, v),
        ]);
      }
      if (name.startsWith("ribbon "))
        Object.assign(ink, { width: 0.196, face: 0.21, from: 0.384, to: 1.092, point: 0.06 });
      if (/^(raised pleat|silk tuck|tied fold|turn under)/.test(name))
        Object.assign(ink, { width: 0.275, face: 0.267, lip: 0.097, peak: 0.54, from: 0.06, to: 1.09 });
    }
    if (k === "coronet") {
      if (/^cheek /.test(name))
        move(h, p, (v, x) => [Math.sign(x) * 2 * ease(0.37, 1, v), -7.6 * ease(0.41, 1, v), 1 * ease(0.45, 1, v)]);
      if (/^(fold |draw |back |temple |nape )/.test(name))
        Object.assign(ink, { width: 0.248, face: 0.264, from: 0.088, to: 1.126, lip: 0.08 });
    }
  }
  const book = enroll(h, (p) => region(k, p));
  const meta = { silk: true, floor: recipe.floor, long: k === "fringe", chain: { anchor: 1590, step: 137 } };
  if (k === "coronet") meta.draw = draw;
  const shadows = k === "bob" ? [["crossflow", "fan", 180, 3, 4.8, 0.183, 0.35, 0.65, 0.912, 1, 39, 1]] : [];
  return finish({ h, book, meta, crown: crown(roots[k]), shadows }, key, parts[k]);
}
