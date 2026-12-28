// An authored bend can move many rows from the old elbow. Read the
// ribbon itself to set the edge of the shaded plane. Leave the wide
// cheek-facing region calm. Preserve the existing outline, dye and gloss.
import { cel } from "../fold/export.mjs";
import { join } from "../fold/join.mjs";
import { ease, lift, clamp, mix } from "../salon/comb.mjs";
import { takeover } from "../stack/paint.mjs";
import { facet, falloff } from "../stack/facet.mjs";
import { cover } from "../stack/cover.mjs";
import { contours } from "../stack/contours.mjs";
import { bridge } from "../stack/bridge.mjs";
import { apply } from "../plait/wrap.mjs";
import { refine } from "./locks.mjs";
import { targets } from "./profiles.mjs";
import { Vector3 as V } from "three";

function hinges(guide, p) {
  const row = (j, i) => new V().fromArray(guide.pos, p.start + j * p.stride + i * 3);
  const center = Array.from({ length: p.n + 1 }, (_, j) => row(j, p.m).lerp(row(j, 0), 0.5));
  const direction = center.slice(1).map((pt, j) => pt.clone().sub(center[j]).normalize());
  const depth = center.map((_, j) => {
    const near = direction[Math.max(0, j - 2)],
      far = direction[Math.min(p.n - 1, j + 1)];
    const along = row(j, p.m).sub(row(j, 0)).normalize().multiplyScalar(p.ink.side);
    return clamp(far.clone().sub(near).dot(along), -1, 1);
  });
  return (v) => {
    const y = clamp(v) * p.n,
      k = Math.min(p.n - 1, Math.floor(y));
    const d = (j) => depth[Math.min(p.n, Math.max(0, j))];
    const a = (j) => (d(j - 2) + 4 * d(j - 1) + 6 * d(j) + 4 * d(j + 1) + d(j + 2)) / 16;
    return mix(a(k), a(k + 1), y - k);
  };
}

function paint(args) {
  const before = facet(args);
  const { k, guide, p } = args;
  if (
    ![
      "silk curl",
      "inner turn",
      "return",
      "cheek crescent",
      "cheek wing",
      "side bend",
      "low temple",
    ].includes(k)
  )
    return before;
  const roll = hinges(guide, p);
  const curl = k === "silk curl",
    dark = k === "side bend" || k === "inner turn" || k === "low temple";
  return (v, r, under, root, prev, base, tone, crown, light, fold) => {
    const prior = before ? before(v, r, under, root, prev, base, tone, crown, light, fold) : tone;
    if (under) return prior;
    const motion = roll(v);
    const body = lift(v, 0.186, 0.393, 0.895, 1.014);
    const across = p.ink.side === 1 ? r : 1 - r;
    const rising = ease(0.34, 0.719, v);
    const width = curl
      ? 0.139 + 0.098 * rising + 0.15 * motion + 0.28 * ease(0.705, 0.878, v)
      : dark
        ? 0.203 + 0.152 * motion + 0.038 * rising
        : 0.086 + 0.192 * motion + 0.091 * rising;
    const edge = clamp(width, 0.013, 0.84);
    const shade = ease(edge + 0.017, edge - 0.014, across);
    const streak =
      lift(across, edge + 0.014, edge + 0.058, edge + 0.101, edge + 0.204) * (curl ? 0.046 : 0.014);
    const velvet = 0.02 * ease(0.655, 0.992, across);
    const ink = dark ? 0.074 : 0.006;
    // A narrow folded lip tapers to a single point. Its edge curves with
    // the same surface change as the larger side plane.
    const touch = lift(v, 0.305, 0.475, 0.577, 0.833);
    const crease =
      touch * ease(0.014 * touch + 0.009, 0.002 * touch, Math.abs(across - edge - 0.041 * touch));
    const shaded =
      ink +
      shade * (curl ? 0.251 : dark ? 0.211 : 0.192) +
      velvet -
      streak +
      crease * (curl ? 0.095 : dark ? 0.026 : 0.048);

    const value = 154 * (1 - clamp(base + shaded, -0.53, 0.87));
    return mix(prior, value, body);
  };
}

function shadows(key) {
  return contours[key].flatMap((mask) => {
    const [over, under] = mask;
    if (key === "shag" && over.startsWith("wing ")) return [];
    const copy = mask.slice();
    if (/^(silk slip|cheek quill|cheek feather) /.test(over)) {
      copy[4] *= 0.72;
      copy[5] *= 0.56;
    }
    if (over.startsWith("silk curl ") && under.startsWith("inner turn ")) {
      copy[4] *= 0.66;
      copy[5] *= 0.57;
    }
    if (over.startsWith("temple bevel ") || over.startsWith("cheek crescent ")) copy[5] *= 0.76;
    return [copy];
  });
}

export function finish(key, { mode = "shape", params, edits, handles, choose, fitted } = {}) {
  let stats, author;
  const job = cel(key, params, edits, handles, {
    prepare: ({ h }) => {
      author = h;
      stats = mode === "before" ? [] : refine(h, choose ?? ((name) => targets(key, name, mode)));
    },
    pigment: takeover,
    paint: mode === "shape" ? paint : facet,
    after: (guide) => {
      const surface = fitted ? { ...guide, pos: fitted } : guide;
      if (key === "tails") {
        for (const side of [-1, 1]) {
          const get = (id) => guide.parts.find((p) => p.name === id + " " + side);
          join(surface, get("ribbon reprise"), get("ribbon arc 3"), {
            reach: 19,
            from: 0.243,
            to: 0.56,
            pigment: takeover,
          });
        }
      }
      const list =
        mode === "shape"
          ? shadows(key)
          : contours[key].filter(([name]) => key !== "shag" || !name.startsWith("wing "));
      cover(guide, list, { surface, falloff });
      if (key === "shag") bridge(guide);
      if (key === "tails") apply(guide, "crest");
    },
  });
  job.guide.recipe.curveStudy = mode;
  return { ...job, stats, h: author };
}
