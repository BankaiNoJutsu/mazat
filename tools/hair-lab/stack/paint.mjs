import { ease, mix, clamp, lift } from "../salon/comb.mjs";
import { cover, foundation } from "./cover.mjs";
import { contours } from "./contours.mjs";
import { cel } from "../fold/export.mjs";

// Share the parent's pigment at the buried root. Release it decisively
// before the split shows its own cool side, retaining the existing normals.
export const takeover = (w) => ease(0.6, 0.88, w);

// Preserve the large light plane, rebuilding small edge accents once
// instead of carrying a second, slightly offset copy of an earlier stroke.
export function paintLock({ guide, p, k, rail, short, hand }) {
  if (!rail) {
    const isWing = /^chop -?1 3$/.test(p.name);
    const horn = /^upper horn /.test(p.name);
    const sheet = /^bob flank -?1 [45]$/.test(p.name);
    const arc = /^ribbon arc [012345] /.test(p.name);
    const train = /^train /.test(p.name);
    if (!isWing && !sheet && !horn && !arc && !train) return;
    const seat = foundation(guide, p);
    return (v, r, under, root, old, base, tone, crown, light, fold) => {
      if (under) return tone;
      const strength = isWing
        ? lift(v, 0.116, 0.211, 0.83, 0.997)
        : horn
          ? lift(v, 0.242, 0.433, 0.842, 0.999)
          : sheet
            ? lift(v, 0.191, 0.33, 0.87, 0.995)
            : arc
              ? lift(v, 0.084, 0.219, 0.864, 0.99)
              : lift(v, 0.125, 0.227, 0.69, 0.812);
      const depth = seat(v);
      let d = mix(base, depth, 0.42);
      if (isWing) {
        const flank = ease(0.357, 0.63, v);
        d = mix(base, depth, 0.41) + 0.026 + 0.127 * flank;
      }
      if (horn) d += 0.138 * lift(v, 0.343, 0.525, 0.775, 0.984) * ease(0.231, 0.129, r);
      if (sheet) d += 0.045 + 0.091 * ease(0.79, 0.957, r);
      if (arc || train)
        d =
          mix(base, depth, 0.648) +
          (arc ? 0.038 : 0.045) +
          0.083 * ease(0.159, 0.031, r) +
          0.029 * ease(0.731, 0.91, r);
      return mix(tone, 154 * (1 - clamp(d, -0.53, 0.87)), strength * (arc ? 0.738 : train ? 0.584 : 0.981));
    };
  }
  const seat = foundation(guide, p),
    boost = short ? 1.085 : hand ? 1.126 : 1.096;
  const flip = /(open sweep|inside arc|wing|outer sweep|part petal)/.test(k);
  return (v, r, under, root, old, base, tone, crown, light, fold) => {
    if (under) return tone;
    const lift0 = short ? 0.42 : hand ? 0.29 : 0.325;
    const depth = seat(v);
    const mid = lift(v, 0.209, 0.475, 0.831, 0.992);
    const edge = flip ? 1 - r : r;
    const bend = (0.018 * ease(0.62, 0.99, edge) - 0.018 * lift(edge, 0.12, 0.353, 0.534, 0.82)) * mid;
    const field = mix(base, depth, lift0) + bend;
    const weight = k === "silk curl" || k === "inner turn" || k === "cheek wing" ? 1.18 : 1;
    const edgeColor = field + boost * weight * (fold < 0 ? fold * 0.536 : fold);
    const shade =
      k === "ribbon reprise"
        ? mix(0.235 + 0.045 * ease(0.21, 0.03, r), edgeColor, ease(0.134, 0.435, v))
        : edgeColor;
    const roll = ease(0.02, 0.96, root);
    const out = mix(old, shade, roll) + crown * (1 - roll) - light * root;
    return 154 * (1 - clamp(out, -0.539, 0.874));
  };
}

// Lip width is in authoring millimeters, shade is baked darkness. A local
// study can tune one relationship without changing the shared recipe.
export function recipe(key, edit) {
  const paths = contours[key];
  if (!paths) throw Error("No layer study for " + key);
  if (!edit) return paths;
  const { lock, over, lip, shade } = edit;
  if (lip !== undefined && !(Number.isFinite(lip) && lip > 0 && lip <= 10))
    throw Error("Use a positive lip up to 10 mm");
  if (shade !== undefined && !(Number.isFinite(shade) && shade > 0 && shade <= 0.68))
    throw Error("Use a positive shade up to .68");
  const row = paths.find((a) => a[0] === over && a[1] === lock);
  if (!row) throw Error("No painted overlap from " + over + " to " + lock);
  return paths.map((a) => {
    if (a !== row) return a;
    const b = a.slice();
    b[4] = lip ?? b[4];
    b[5] = shade ?? b[5];
    return b;
  });
}
export function layered(key, params, edits, handles = {}, edit) {
  const paths = recipe(key, edit);
  const job = cel(key, params, edits, handles, {
    paint: paintLock,
    pigment: takeover,
    after: (g) => cover(g, paths),
  });
  job.guide.recipe.paintStudy = "layer";
  if (edit) job.guide.recipe.overlap = { ...edit };
  return job;
}
