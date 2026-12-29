// One side of a fold is broad and quiet. A narrow strip returns toward
// the next lock. The point where they meet is an artist's curve rather
// than the depth at which two pieces overlap. Units along and across
// are normalized on the actual lock. Use 0 at the root, 1 at the tip.
import { clamp, mix, ease, lift, bell, vec } from "../salon/comb.mjs";

import { dome } from "../strands/dome.mjs";
import { combs } from "../planes/combs.mjs";
import { rails } from "./paths.mjs";
function crownStrokes(key) {
  // Press the start of the part. Release along the *same* line before
  // the ends start to cross free locks. Nothing is drawn over the tips.
  return dome(
    combs[key].map(([s, p, path], j) => [
      s,
      p * (key === "curve" ? (j === 1 || j === 2 ? 0.87 : j > 8 ? 0.34 : 0.28) : j < 5 ? 0.643 : 0.198),
      path.map(([x, y, w = 0], i) => [x, y, w * (i === 1 ? 1.044 : 0.791), 2.351 * w]),
    ]),
  );
}

function pathKey(name) {
  return /^(bob flank|outer leaf) /.test(name)
    ? name.replace(/ -?1 (?=\d+$)/, " ")
    : name.replace(/ -?1$/, "");
}

export const paintBounds = { at: [0, 1], across: [0, 1], pressure: [0, 1.8], span: [0.04, 0.4] };
export function check(cut, name, edit) {
  const path = rails[cut]?.[pathKey(name)];
  if (!Array.isArray(path)) throw Error("No separate crease on " + name);
  if (!edit || typeof edit !== "object" || Array.isArray(edit)) throw Error("Supply a pressure edit");
  for (const [key, v] of Object.entries(edit)) {
    const [lo, hi] = Object.hasOwn(paintBounds, key) ? paintBounds[key] : [];
    if (!Number.isFinite(v) || !(v >= lo && v <= hi)) throw Error("Invalid crease " + key);
  }
  if (edit.across === undefined && edit.pressure === undefined) throw Error("Use across or pressure with at");
  const hit = where(cut, name, edit.at);
  if (!hit) throw Error("Edit inside the crease, between " + path[0][0] + " and " + path.at(-1)[0]);
  return hit;
}

function interval(path, v) {
  let j = 1;
  while (j < path.length - 1 && v > path[j][0]) j++;
  const f = (v - path[j - 1][0]) / (path[j][0] - path[j - 1][0]);
  return [j, f * (1 + 0.21 * (1 - f) * (2 * f - 1))];
}

// Use the locator's coordinates, always measured from the same lip.
// A mirrored copy can have its own independent pressure adjustment.
export function extent(cut, name) {
  const path = rails[cut]?.[pathKey(name)];
  return Array.isArray(path) ? [path[0][0], path.at(-1)[0]] : null;
}
export function where(cut, name, v) {
  const path = rails[cut]?.[pathKey(name)];
  if (!Array.isArray(path) || !Number.isFinite(v) || !(v > path[0][0] && v < path.at(-1)[0])) return null;
  const [j, t] = interval(path, v);
  const u = mix(path[j - 1][1], path[j][1], t);
  return { at: v, across: u < 0 ? 1 + u : u };
}
function brush(path, px, edit, hit) {
  const flip = path.some(([, u]) => u < 0);
  const orient = flip ? -1 : 1;
  for (let i = 0; i < path.length; i++) {
    const [v, u, a, g = 0] = path[i];
    if (
      ![u, v, a, g].every(Number.isFinite) ||
      a < 0 ||
      g < 0 ||
      u * orient < 0 ||
      Math.abs(u) + g > 1 ||
      v < 0 ||
      v > 1 ||
      (i && v <= path[i - 1][0])
    )
      throw Error("Invalid ridge " + path[i].join(","));
  }
  return (r, v) => {
    if (v < path[0][0] || v > path.at(-1)[0]) return 0;
    const x = flip ? 1 - r : r;
    const [j, blend] = interval(path, v);
    const first = path[j - 1],
      last = path[j];
    const get = (i) => mix(first[i] || 0, last[i] || 0, blend);
    let boundary = orient * get(1),
      pressure = get(2);
    if (edit) {
      const f = ease(edit.span ?? 0.16, 0, Math.abs(v - edit.at));
      const delta = (edit.across ?? hit.across) - hit.across;
      boundary = clamp(boundary + orient * delta * f);
      pressure *= mix(1, edit.pressure ?? 1, f);
    }
    const d = x - boundary;
    const softness = px * 1.25;
    const shade = ease(softness, -softness, d);
    const trough = lift(d, -3.9 * px, -1.35 * px, 0.12 * px, 1.69 * px);
    const highlight = ease(0, 2 * px, d) * ease(get(3) + px, get(3) * 0.52, d);
    return pressure * (0.27 * shade + 0.248 * trough - 0.207 * highlight);
  };
}

// Flatten only interior shading normals across one broad panel. Preserve
// middles at the roots, the silhouette, seams and all under surfaces.
function polishPlanes(guide, { start, m, n, stride, ink }, amount) {
  if (!ink.facets || ink.thin || m < 5 || !amount) return;
  const N = guide.normal;
  for (let j = 1; j < n; j++) {
    const offset = start + stride * j;
    const u0 = ink.side < 0 ? 0.38 : 0.62;
    const center = vec();
    for (let i = 1; i < m; i++)
      center.addScaledVector(vec().fromArray(N, offset + i * 3), bell(i / m - u0, 0.213));
    if (center.lengthSq() < 0.01) continue;
    center.normalize();
    const force = amount * lift(j / n, 0.162, 0.36, 0.856, 0.987);
    for (let i = 1; i < m; i++) {
      const k = offset + 3 * i,
        prev = vec().fromArray(N, k);
      const r = ink.side < 0 ? 1 - i / m : i / m;
      const w = force * ease(0.25, 0.72, prev.dot(center)) * (0.6 + 0.4 * ease(0.19, 0.32, r));
      prev.lerp(center, w).normalize().toArray(N, k);
    }
  }
}

export function ink(guide, adjustments = {}, paint) {
  const cut = guide.recipe.finish,
    paths = rails[cut];
  if (!paths) throw Error("Unknown cut: " + cut);
  const known = new Set(),
    short = cut === "curve" || cut === "shag";
  const { strength, edge, light, flat } = short
    ? { strength: 1, edge: 1.089, light: 0, flat: 0.634 }
    : { strength: 0.99, edge: 1.154, light: 0.022, flat: 0.713 };
  const handles = new Map();
  for (const [id, edit] of Object.entries(adjustments)) {
    if (!guide.parts.some((p) => p.name === id)) throw Error("Unknown lock " + id);
    handles.set(id, check(cut, id, edit));
  }
  const dabs = short ? crownStrokes(cut) : null;
  for (const p of guide.parts) {
    const { name, ink, sweep } = p,
      k = pathKey(name);
    if (ink.island || name === "loop") continue;
    const px = clamp(0.385 / p.width, 0.0046, 0.021);
    const rail = paths[k] ? brush(paths[k], px, adjustments[name], handles.get(name)) : null;
    if (rail) {
      known.add(k);
      polishPlanes(guide, p, flat);
    }
    const fine = ink.thin;
    const wrap = /^(side bend|inner turn|outer fall|mantle|spill|temple curl)$/.test(k);

    const hand = cut === "tails" && !(name.includes("ribbon") || name.includes("windward"));
    const pin = /^(pinstripe|nape wisp|ear return)/.test(k);
    if (pin) continue;
    const apply = paint?.({ guide, p, rail, k, short, hand });
    if (!short && !rail && !fine && !apply) continue;
    p.sweep = (x, y, z, t, w, u, v, under) => {
      const out = sweep(x, y, z, t, w, u, v, under);
      const original = 1 - out[0] / 154;
      const r = ink.side < 0 ? 1 - u : u;
      const face = ease(1622, 1510, y);
      const belly = lift(y, 1080, 1310, 1525, 1630);
      const base = short
        ? cut === "shag"
          ? -0.017 - 0.112 * face
          : 0.039 + 0.135 * face
        : -0.121 + 0.13 * belly + 0.032 * face - 0.054 * ease(1420, 1090, y);

      const roll = short ? ease(1667, 1604, y) : hand ? ease(1653, 1592, y) : ease(1642, 1574, y);
      const turn = wrap ? ease(0.112, 0.375, v) : ease(0.037, 0.207, v);
      const root = turn * roll;
      let q = original,
        fold;
      if (rail && !under) {
        const residual = short ? 0.381 : hand ? 0.284 : 0.276;
        const blade = rail(r, v);
        // A triangular step across the lip at the inside of a bend.
        let end = 0;
        if (k === "silk curl")
          end =
            lift(v, 0.594 + 0.123 * r, 0.665 + 0.124 * r, 0.744 - 0.067 * r, 0.776 - 0.031 * r) *
            ease(0.768, 0.417, r);
        if (k === "cheek wing")
          end =
            lift(v, 0.565 + 0.12 * r, 0.593 + 0.128 * r, 0.709 + 0.088 * r, 0.734 + 0.06 * r) *
            ease(0.67, 0.283, r);
        const inner =
          lift(v, 0.18, 0.38, 0.77, 0.995) * 0.066 * (ease(0.111, 0.032, r) + ease(0.891, 0.957, r));
        const touch = lift(v, 0.391, 0.68, 0.861, 0.99) * ease(0.815, 0.953, r) * 0.17;
        const covering = lift(v, 0.28, 0.49, 0.86, 0.997) * ease(0.5, 0.736, original);
        // A narrow unlit return lies below the wing. Let it turn away
        // before its point. Keep the cheek-side face much lighter.
        const underWing =
          k === "outer leaf 2" ? 0.384 * ease(0.389, 0.107, r) * lift(v, 0.55, 0.747, 0.96, 1) : 0;
        const turned = base + edge * (blade + inner + touch + 0.167 * end) + 0.254 * covering + underWing;
        if (apply) fold = edge * (blade + 0.43 * inner + 0.78 * touch + 0.202 * end) + underWing;
        q = mix(original, turned, root * (1 - residual));
      } else if (fine && !under) q = mix(original, 0.78 * original + 0.64 * base, root);
      else if (under && (fine || rail)) q = mix(original, base + 0.177 + 0.72 * original, root);
      const crown = short && !under && !fine && y > 1554 ? ease(1554, 1612, y) * dabs(x, y, z) : 0;
      out[0] = 154 * (1 - clamp(mix(original, q + crown, strength) - light * root, -0.539, 0.874));
      if (apply) out[0] = apply(v, r, under, root, original, base, out[0], crown, light, fold);
      return out;
    };
  }
  for (const k of Object.keys(paths)) if (!known.has(k)) throw Error("Unknown lock " + k);
}
