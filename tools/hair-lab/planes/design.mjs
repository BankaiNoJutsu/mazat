// Hair Lab · Sculpted planes. This draft is opt-in and leaves Study 03 intact.
import { draft } from "../salon/index.mjs";
import { ease } from "../salon/comb.mjs";
import { outer } from "../strands/pigment.mjs";
import { tuck } from "../strands/tuck.mjs";

const shag = {
  "nape diagonal": { taper: 0.295, twist: -8, bend: 4 },
  "rear part": { taper: 0.26, bend: 5 },
  "low keel": { taper: 0.226, twist: 5, bend: -8, trim: 0.062 },
  "inside arc": { taper: 0.27 },
  "inner dagger": { taper: 0.14, bend: -1, trim: 0.081 },
  "leading sweep": { taper: 0.175, bend: 3.3, trim: 0.038 },
  "upper sweep": { taper: 0.125, bend: 2.5 },
  "brow hook": { taper: 0.21, bend: -1.5 },
  "open sweep": { taper: 0.21, bend: -1.85, twist: 4 },
  "tip at crown": { bend: 3, twist: -21, width: 1.27, taper: -0.19 },
};
for (const s of [-1, 1]) {
  const plus = s === 1;
  for (const [i, angle] of [-6, -9, -9, -7].entries())
    shag["nape feather " + i + " " + s] = {
      taper: 0.194 + i * 0.024,
      bend: angle + (plus ? i : 0),
      twist: -6,
      trim: [0.034, 0.074, 0.111, 0.078][i],
    };
  for (const [i, angle] of [1, 5, -3].entries())
    shag["outer leaf " + s + " " + i] = { taper: 0.146 + 0.048 * i, bend: angle, twist: -3 };
  for (const [name, spec] of Object.entries({
    return: { taper: 0.12, bend: 1 },
    scissor: { taper: 0.17, bend: 4 },
    wing: { taper: 0.15, bend: plus ? -3 : -5 },
    "lower wing": { taper: 0.273, bend: 3 },
    "low temple": { taper: 0.243, bend: 3 },
  }))
    shag[name + " " + s] = spec;
}
const curve = {
  "center veil": { taper: 0.148, bend: 3.8 },
  "low petal": { taper: 0.164, bend: -6.4 },
  aftertip: { width: 0.88, push: -1.46, trim: 0.027 },
};
for (const s of [-1, 1]) {
  for (const [name, p] of Object.entries({
    "center point": { taper: 0.162, trim: s > 0 ? 0.032 : 0.057, push: -2.5 },
    "short return": { taper: 0.194, trim: 0.004, push: 1.18, bend: 2.37 },
    "cheek crescent": { taper: 0.171, bend: s > 0 ? -2 : 1.5, push: 1.55, twist: -3 },
    "cheek quill": { width: 0.819, trim: 0.052, bend: 2.89 },
    "temple bevel": { taper: 0.235, trim: 0.034, twist: 3.75 },
    "outer sweep": { taper: 0.246, twist: -7, push: 5.8 },
    "turned lining": { taper: 0.167, bend: 4 },
  }))
    curve[name + " " + s] = p;
}
// A shaped sheet shares its profile with every attached detail. The root
// stays in the same orbit. The two lips meet at a single tapered point.
const contours = {
  layers: {
    "train 0": { turn: 5, taper: 0.216, lift: -1.02, from: 0.38 },
    "train 1": { turn: 4, taper: 0.15, lift: 0.86, from: 0.46, end: 0.64 },
    "train 3": { turn: 10, taper: 0.132, lift: 1.24, from: 0.41, end: -1.12 },
    "train 4": { turn: -11, taper: 0.211, lift: 0.43, from: 0.5 },
    "train 6": { turn: -12, taper: 0.083, lift: 1.8, from: 0.53, end: 0.98 },
    "train 7": { turn: -4, taper: 0.161, lift: -0.84, from: 0.5 },
    "train 8": { turn: -6, taper: 0.227, lift: 0.58, from: 0.44, end: -0.61 },
    "train 9": { turn: 3, taper: 0.256, lift: -1.6, from: 0.32 },
  },
  curve: {
    "lining 1": { turn: -11, taper: 0.447, lift: -1.6, from: 0.46, end: 1.2 },
    "lining 2": { turn: -4, taper: 0.162, lift: 1.9, from: 0.44 },
    "lining 4": { turn: -12, taper: 0.29, lift: -2.8, from: 0.32, end: -1.92 },
    "bob flank 2": { turn: 3, taper: 0.18, lift: 1.97, from: 0.42 },
    "bob flank 3": { turn: 5, taper: 0.08, lift: 0.5, from: 0.418 },
    "bob flank 4": { turn: 4, taper: 0.161, lift: 0.7, from: 0.48, seat: 4.7 },
  },
};
function sheets(key) {
  const rules = contours[key];
  if (!rules) return;
  return (label) => {
    const spec = rules[label.replace(/ -?1 (?=\d+$)/, " ")];
    if (!spec) return;
    const { turn = 0, taper = 0, lift = 0, from = 0.5, end = 0, seat = 0 } = spec;
    return ([a, t, w, r], v) => {
      const plane = ease(from, 0.998, v),
        lap = ease(from + 0.041, 0.97, v);
      return [
        a + turn * lap,
        t + 0.01 * end * lap,
        w * (1 - taper * plane),
        r + lift * plane - seat * ease(0.18, 0.51, v) * ease(0.78, 0.54, v),
      ];
    };
  };
}
// Long curtains and cheek curls have different edge lengths, so the fine
// returns stay readable in profile while the wide lock catches the light.
const layers = {
  ripple: { width: 1.067, twist: -6.8, taper: 0.223, trim: 0.023 },
  "part petal": { width: 1.124, taper: 0.165, trim: 0.027, bend: 1.69 },
  "under sweep": { taper: 0.315, bend: -2.58, trim: 0.027 },
  "left sweep": { width: 1.04, taper: 0.15, bend: 2.4, twist: 4 },
  "silver lip": { width: 0.89, taper: 0.181, trim: 0.014 },
  loop: { width: 0.91, depth: 0.92, twist: 4, taper: 0.22 },
};
for (const s of [-1, 1]) {
  const left = s > 0;
  for (const [name, params] of Object.entries({
    spill: { taper: 0.159, width: 1.081, bend: 4.25, push: -1.22, trim: 0.04 },
    mantle: { taper: 0.129, width: 1.061, twist: 5, bend: -4 },
    "outer fall": { taper: 0.197, trim: left ? 0.049 : 0.015, bend: -4.4 },
    "inner turn": { taper: 0.205, trim: left ? 0.046 : 0.071, bend: 3.41, twist: 8 },
    "silk curl": {
      width: 1.072,
      depth: 0.852,
      twist: left ? -15.5 : -19,
      taper: 0.223,
      trim: left ? 0.021 : 0.009,
      bend: -1.43,
    },
    "silk slip": { taper: 0.347, trim: 0.025, width: 0.91 },
    "temple curl": { width: 1.01, twist: -11, taper: 0.224, bend: 1.16, trim: left ? 0.048 : 0.012 },
  }))
    layers[name + " " + s] = params;
}
const tails = {
  "inside left": { width: 1.056, taper: 0.246, trim: 0.037, bend: 3.2 },
  "inside right": { taper: 0.196, trim: 0.048, bend: -1.7 },
  "inside petal": { taper: 0.192, trim: 0.014 },
  "left panel": { taper: 0.154, trim: 0.036, twist: 7.5 },
  "center fall": { taper: 0.249, trim: 0.029, twist: 6, bend: 2.52 },
  "little break": { taper: 0.27, trim: 0.042, width: 0.93 },
  pinstripe: { width: 1.11, bend: 4.14, trim: 0.018, twist: -7 },
};
for (const s of [-1, 1]) {
  for (const [name, p] of Object.entries({
    "nape wisp": { taper: 0.27, trim: 0.066, bend: 1.2, twist: 8.4 },
    "cheek wing": {
      width: 1.034,
      depth: 0.872,
      taper: 0.209,
      bend: -2,
      trim: s === 1 ? 0.022 : 0.0095,
      twist: -9,
    },
    "cheek feather": { taper: 0.203, bend: 2.9, trim: 0.03 },
    "side bend": { taper: 0.23, trim: 0.036, twist: 5, bend: 1.48 },
    "high petal": { taper: 0.316, twist: -3.4, trim: 0.02 },
    "ribbon curl": { taper: 0.166, trim: s > 0 ? 0.007 : 0.038, twist: 6, bend: 8.11 },
    "ribbon reprise": { width: 1.12, taper: 0.195, bend: 3.44, twist: -7.9 },
    "ribbon stripe": { width: 1.09, trim: 0.029, taper: 0.205 },
    "windward trace": { taper: 0.143, width: 0.964 },
    "windward flick": { taper: 0.18, trim: 0.036, bend: 4.7 },
  }))
    tails[name + " " + s] = p;
  for (const [i, k] of [4, 6, 3, -6, -4, 5].entries())
    tails["ribbon arc " + i + " " + s] = {
      taper: 0.158 + (i % 2) * 0.035,
      trim: [0.031, 0.042, 0.026, 0.008, 0.028, 0.011][i],
      twist: -k * 0.86,
      bend: k + s * 1.13,
    };
}
// Recut the nape return in the original root frame. Sweep outward before
// clearing the edge so there is a continuous tip, even viewed from below.
function nape(name, rows) {
  if (!name.startsWith("nape wisp ")) return;
  const s = name.endsWith("-1") ? -1 : 1;
  return [
    rows[0],
    [9, 1509, -138, 3.8, 2],
    [20, 1500, -138, 4.6, 2.3],
    [32, 1492, -132, 7.7, 3.46],
    [43, 1478, -120, 9.93, 4.12],
    [46, 1466, -108, 7.8, 3.92],
    [42, 1450, -101, 4.3, 2.23],
    [23 + 4 * s, 1436 + 4 * s, -96, 0.053],
  ];
}
function wisps(h) {
  for (const s of [-1, 1]) {
    h.cutLock(
      "ear return " + s,
      [
        [92, 1602, 23, 4],
        [107, 1578, 17, 9],
        [109, 1555, 6, 12, 4],
        [105, 1528, -3, 10.6, 3.4],
        [102, 1502, -7, 8.8, 3],
        [101, 1482, -4, 5, 2.6],
        [91, 1463 + s * 2, 8, 0.041],
      ],
      { n: 8, m: 4, back: 2, mirror: s, edge: 1, fine: true, ink: { dye: outer, face: 0.214, bias: 0.072 } },
    );
  }
}
const changes = { shag, curve, layers, tails };
export function cut(key, params = {}, overrides = {}) {
  if (!Object.hasOwn(changes, key)) throw Error("Unknown planes cut " + key);
  const edits = { ...changes[key] };
  for (const [name, edit] of Object.entries(overrides)) edits[name] = edit === null ? null : { ...edits[name], ...edit };
  const model = draft(key, params, {
    edits,
    contour: sheets(key),
    rails: key === "tails" ? nape : undefined,
    details: key === "tails" ? wisps : undefined,
  });
  const { h, recipe } = model;
  model.tucks = [];
  if (key === "shag")
    model.tucks.push(
      ...tuck(h, {
        under: (n) => /^chop .* [12]$/.test(n),
        over: (n) => /^(outer leaf|nape diagonal|rear part)/.test(n),
        clearance: 2.85,
        maxMove: 12,
      }),
    );
  recipe.variant = "planes";
  return model;
}
