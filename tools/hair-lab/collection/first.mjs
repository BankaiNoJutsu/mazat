import { crown, move, inset } from "./sweep.mjs";
import { ease, bell, lift } from "../salon/comb.mjs";
import { loft } from "./ribbon.mjs";
import { cut } from "../planes/design.mjs";
import { targets } from "../fair/profiles.mjs";
import { sweep } from "../whole/comb.mjs";
import { enroll, finish } from "./adapt.mjs";

// Keep the distinctive S curl and undercuts of the prior study. Give
// the prominent bangs a second, deliberately asymmetric gesture.
const beats = {
  layers: {
    "left sweep": sweep([-0.95, -0.41, -0.18], [-3, 1, -1], { point: 0.55, leave: 0.422 }),
    "part petal": sweep([-0.545, -1, 0.07], [-3, 0, 0], { start: 0.521, point: 0.63 }),
    "line of part": sweep([-0.977, -0.252, -0.028], [-4, 2, 2], { start: 0.47, point: 0.716 }),
    "wing near brow": sweep([0.109, -1, -0.274], [3, -4, -3], { point: 0.54 }),
    ripple: sweep([0.63, -0.93, 0.26], [8, -10, 5], { start: 0.638, point: 0.59 }),
  },
  shag: {
    "brow hook": sweep([0.875, -0.493, -0.104], [2, 2, 0], { point: 0.597, start: 0.52 }),
    "upper sweep": sweep([0.976, -0.234, 0.102], [1, 3, 1], { start: 0.552, leave: 0.35 }),
    "open sweep": sweep([0.975, -0.283, -0.179], [4, 2, -2], { start: 0.509, point: 0.59 }),
    "low keel": sweep([0.65, -1, 0.127], [4, 0, 2], { start: 0.58, point: 0.53 }),
    "nape diagonal": sweep([-0.98, -0.097, 0.356], [-3, 0, 3], { start: 0.57, point: 0.68 }),
  },
  curve: {
    "corner 1": sweep([-0.442, -1, 0.01], [-1, -3, 0], { start: 0.52, point: 0.656 }),
    "corner -1": sweep([-0.724, -1, 0.25], [-2, 0, 1], { start: 0.566, point: 0.706 }),
    "center veil": sweep([-0.663, -1, 0.37], [-3, 1, 4], { start: 0.54, point: 0.88 }),
  },
  tails: {
    "center fall": sweep([-0.68, -1, -0.264], [-4, -2, 2], { start: 0.58, point: 0.77, body: 1.115 }),
    "left panel": sweep([0.962, -0.489, -0.187], [3, -1, 1], { start: 0.515, point: 0.675, body: 1.074 }),
    pinstripe: sweep([0.89, -0.45, 0.066], [2, 2, -1], { start: 0.68, point: 0.562 }),
    "ribbon reprise 1": sweep([0.562, -1, 0.363], [1, -4, 1], { start: 0.63, point: 0.504 }),
    "ribbon reprise -1": sweep([0.3, -1, 0.568], [1, -7, 4], { start: 0.649, point: 0.573 }),
  },
};
const fringe = {
  layers: /^(shelter|part petal|under sweep|line of part|left sweep|silver lip|wing near brow)/,
  shag: /^(inside arc|inner dagger|brow |open sweep|upper sweep|leading sweep|vent)/,
  curve: /^(edge|corner) /,
  tails: /^(inside |left panel|center fall|little break|pinstripe)/,
};
function region(key, p) {
  const { name: n, ink: i } = p;
  if (/^(crown ground|soft lining|collar |ribbon core )/.test(n)) return;
  i.low = /^(ear seat|lining |temple seat|float |chop |turned lining|temple cushion)/.test(n);
  if (i.low) i.shade = 0.72;
  if (fringe[key].test(n)) {
    if (/^(left sweep|left panel|center fall|upper sweep|part petal|leading sweep|edge .* [124])/.test(n))
      i.gleam = /edge/.test(n) ? 0.051 : 0.084;
    return "fringe";
  }
  if (/^(tip at crown|loop)/.test(n)) return "crest";
  if (/^(ribbon |windward)/.test(n)) return "tail";
  if (/^(nape feather|chop |lining |low keel|nape wisp)/.test(n)) return "nape";
  if (
    /^(float |train |spill |thread |mantle |outer fall |ripple|outer leaf|nape diagonal|rear part|bob flank |fine kick|outer sweep|aftertip|center veil|low petal)/.test(
      n,
    )
  ) {
    if (key === "layers") i.drape = true;
    return "back";
  }
  return "cheek";
}
export function first(key, version) {
  const clean = key === "curve" ? { "center point 1": null, "center point -1": null } : {};
  const { h, recipe } = cut(key, {}, clean);
  for (const p of h.parts)
    if (/^(float |train |chop |lining |bob flank |fine kick )/.test(p.name))
      loft(h, p, { fairing: /^(train |bob flank)/.test(p.name) ? 0.051 : 0.079 });
  for (const p of h.parts) {
    const n = p.name;
    if (key === "layers") {
      if (/^train [0189]$/.test(n))
        move(h, p, (v, x, y, z) => [Math.sign(x) * 6.7 * bell(y - 1514, 47) * ease(-100, -49, z), 0, 0]);
      if (n === "train 4") move(h, p, (v, x, y, z) => [0, 0, -9.5 * lift(y, 1080, 1218, 1487, 1603)]);
      if (/^train [256]$/.test(n)) {
        const amount = n === "train 6" ? 2 : 8;
        move(h, p, (v, x, y, z) => [0, 0, amount * lift(y, 1080, 1218, 1480, 1607)]);
      }
      if (/^train [13468]$/.test(n)) {
        p.ink.face = 0.211;
        p.ink.width = 0.211;
        p.ink.from = 0.094;
        p.ink.to = 1.12;
        move(h, p, (v, x, y, z) => [0, 0, -3.38 * lift(y, 1050, 1257, 1508, 1616)]);
      }
    }
    if (key === "curve") {
      if (n.startsWith("edge ")) {
        // Close the small spaces formerly hidden by the two centre points.
        // Widen along the forehead rather than pushing the fringe forward.
        const [, side, index] = n.split(" ").map(Number);
        const mid = [9, 28, 46, 63, 76][index];
        const last = p.start + p.stride * p.n;
        const tips = h.pos.slice(last, last + p.stride);
        move(h, p, (v, x, y, z, k) => {
          const end = ease(0.6, 0.95, v);
          const across = ease(mid - 8, mid + 8, Math.abs(x));
          const step = end * ((index ? -1.38 : 0) * (1 - across) + (index < 3 ? 1.4 : 0) * across);
          const bevel = 1530.24 - 0.00000036 * tips[3 * k] ** 4;
          return [side * step, 0.51 * (bevel - tips[3 * k + 1]) * ease(0.67, 1, v), -Math.abs(x) * step * 0.009];
        });
      }
      if (n === "center veil")
        move(h, p, (v) => [-4 * ease(0.42, 1, v), 0, -2.9 * ease(0.19, 0.59, v) + 2.8 * ease(0.83, 1, v)]);
      if (n === "low petal") move(h, p, (v) => [-11 * ease(0.13, 1, v), 13 * ease(0.03, 1, v), 7 * ease(0, 0.7, v)]);
      if (n === "bob flank 1 0") move(h, p, (v) => [5 * ease(0.36, 1, v), 0, 0.9 * ease(0.36, 0.71, v)]);
      if (n === "bob flank -1 0")
        move(h, p, (v) => [-6 * ease(0.36, 1, v), -3 * ease(0.36, 1, v), 1.52 * ease(0.36, 0.8, v)]);
    }
    if (key === "tails" && n.startsWith("ribbon core ")) inset(h, p, (v) => 0.176 * ease(0.05, 0.32, v));
    if (key === "tails" && n.startsWith("ribbon reprise ")) {
      // The short curl stays behind the main sweep until its own tip
      // breaks the silhouette. This avoids a hard bar across the middle.
      move(h, p, (v) => [0, 0, 13.8 * ease(0, 0.23, v) * ease(0.91, 0.68, v)]);
    }
    if (key === "tails" && n.startsWith("ribbon arc 4 ")) {
      // Keep the outside ribbon over its neighbour for the whole central curve.
      move(h, p, (v) => [0, 0, -6.5 * ease(0.18, 0.5, v) * ease(0.96, 0.78, v)]);
    }
    if (key === "tails" && n === "little break") move(h, p, (v) => [0, 0, -6.53 * ease(0.16, 0.77, v)]);
  }
  const book = enroll(h, (p) => region(key, p));
  const profiles = { ...beats[key] };
  for (const { name } of book) {
    const style = targets(key, name, "shape");
    if (style && Object.keys(style).length) profiles[name] = style;
  }
  const meta = {
    silk: true,
    chain: { anchor: 1650, step: 150 },
    long: key === "layers",
    tucked: key === "tails",
    floor: recipe.floor,
  };
  const combs = {
    layers: crown({ x: 13, z: -19, lean: -21, turn: 15, depth: 0.64, arcs: 3 }),
    curve: crown({ x: 2, z: -20, lean: -3, turn: -6, depth: 0.672, arcs: 3 }),
    shag: crown({ x: -9, z: -28, lean: 12, turn: -19, depth: 0.638, reach: 0.92 }),
    tails: [],
  };
  const shadows = {
    layers: [["left sweep", "under sweep", -18, 2, 3.96, 0.207, 0.14, 0.41, 0.77, 0.99, 35, 1]],
    curve: [["center veil", "bob flank 1 0", 180, 2, 4.2, 0.204, 0.18, 0.48, 0.86, 0.99, 30, 1]],
    shag: [["leading sweep", "upper sweep", 0, 2, 3.89, 0.237, 0.18, 0.45, 0.78, 0.97, 32, 1]],
  };
  return finish({ book, h, meta, crown: combs[key], shadows: shadows[key] ?? [] }, key, profiles, version);
}
