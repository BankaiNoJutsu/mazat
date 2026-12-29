import { Vector3 as V, Matrix4, Quaternion } from "three";
import { project, preserveLayers } from "./project.mjs";
import { fair, quality } from "./solve.mjs";
import { inspector, validate, selfCross } from "./guard.mjs";
import { dress, targets } from "./profiles.mjs";

export class UnsafeLock extends Error {}
const normal = (p, q) => new V().crossVectors(p, q).normalize();
const direction = (p, q) => p.clone().sub(q).normalize();
function axis(g, m, i) {
  const next = g[Math.min(i + 1, g.length - 1)],
    prev = g[Math.max(0, i - 1)];
  const across = direction(g[i][m], g[i][0]);
  const ahead = next[0].clone().sub(prev[0]).add(next[m]).sub(prev[m]);
  const front = normal(across, ahead);
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(across, normal(front, across), front),
  );
}
function rows(p, pos) {
  return Array.from({ length: p.n + 1 }, (_, j) =>
    Array.from({ length: p.m + p.back + 1 }, (_, i) =>
      new V().fromArray(pos, p.start + p.stride * j + 3 * i),
    ),
  );
}
function store(h, stroke, source, output) {
  const {
    section: { el: p, grid, norm },
  } = stroke;
  // Transport the stylised normals with the changing surface. An outline
  // should rotate with an edge, including the seam on the reverse side.
  for (let j = 0; j <= p.n; j++) {
    const delta = axis(output, p.m, j).multiply(axis(source, p.m, j).invert());
    for (let i = 0; i <= p.m + p.back; i++) {
      const a = p.start + j * p.stride + i * 3;
      const point = output[j][i];
      if (!Number.isFinite(point.x + point.y + point.z)) throw Error("Bad lock " + p.name);
      point.toArray(h.pos, a);
      grid[j][i].copy(point);
      norm[j][i].fromArray(h.nor, a).applyQuaternion(delta).normalize().toArray(h.nor, a);
    }
  }
}
// The automatic pass is conservative. A new silhouette is opt-in. Both
// paths must survive the actual front and underside triangles and the bend
// and taper checks below. Fallbacks go in the report, never silently into
// an artist's custom drawing.
const distance = (a, b) => {
  let max = 0;
  for (let j = 0; j < a.length; j++)
    for (let i = 0; i < a[j].length; i++) max = Math.max(max, a[j][i].distanceTo(b[j][i]));
  return max;
};
export function measure(rows, m) {
  const score = quality(rows, m);
  let length = 0,
    wide = 0,
    terminal = 0,
    spine = 0;
  const mid = (i) => rows[i][0].clone().lerp(rows[i][m], 0.5);
  for (let j = 0; j < rows.length; j++) {
    const w = rows[j][m].distanceTo(rows[j][0]);
    if (j > 0) {
      spine += mid(j).distanceTo(mid(j - 1));
      for (const i of [0, m]) length += 0.5 * rows[j][i].distanceTo(rows[j - 1][i]);
      if (j > rows.length * 0.74) terminal += Math.max(0, w - rows[j - 1][m].distanceTo(rows[j - 1][0]));
    }
    wide = Math.max(wide, w);
  }
  const count = Math.min(rows.length - 1, 8);
  let gesture = 0,
    prior = mid(0);
  for (let i = 1; i <= count; i++) {
    const at = mid(Math.round((i * (rows.length - 1)) / count));
    gesture += at.distanceTo(prior);
    prior = at;
  }
  return { ...score, length, wide, terminal, spine, gesture };
}
function assess(original, score, faces, displacement, auto, n, fit) {
  const fail = (name, row) => name + " at row " + row;
  if (!(faces.area > 1e-8 && faces.thin > 1e-4)) return "zero thickness or area";
  if (!(faces.outward > 1e-4)) return fail("front fold", faces.crease);
  if (!(faces.reverse > 1e-4)) return fail("back fold", faces.fold);
  if (displacement > (auto ? 0.072 : 0.42) * original.length) return "excess displacement";
  if (score.terminal > Math.max(original.terminal, score.wide * 0.04) + 0.003) return "tip widened";
  // Sawtooth edges can be much longer than the intended gesture.
  // Check the centerline with evenly spaced landmarks as well. A fit
  // can lose small zigzags but must retain the long return of a curl.
  if (
    auto &&
    (fit
      ? score.gesture < 0.925 * original.gesture ||
        score.spine < 0.854 * original.spine ||
        score.length < 0.78 * original.length
      : score.length < 0.916 * original.length)
  )
    return "length lost";
  if (auto && score.peak > original.peak + 0.001) return fail("sharp step", score.worst?.row);
  if (auto && score.variation > original.variation + 0.001) return "uneven bend";
  if (score.peak > Math.max(32, 360 / n)) return fail("sharp step", score.worst?.row);
  if (!(score.shortest > 1e-5)) return "stalled edge";
}
function solve(h, name, stroke, source, spec, parent, strength) {
  const {
    section: { el: p },
  } = stroke;
  const kind = validate(spec);
  const check = inspector(h, stroke);
  const original = measure(source, p.m);
  const r = spec.radius ?? Math.min(0.115, Math.max(0.048, 1.42 / p.n) + (original.peak > 70 ? 0.03 : 0));
  if (kind === "echo" && !parent) throw Error("No earlier parent lock selected for " + name);
  const fit =
    kind === "fit" ? preserveLayers(h, p, source, project(source, spec.fit, original.length)) : null;
  const profile = fit ? fit.grid : dress(source, stroke, spec, parent);
  let reason;
  const shaped = kind !== "smooth";
  const trials = shaped ? [1, 0.87, 0.68, 0.44, 0] : [0];
  const steps = [1, 1.24, 0.8, 1.36, 1.52, 0.56, 1.94, 0.31, 0.144];
  for (const blend of trials) {
    const path =
      blend === 1
        ? profile
        : !blend
          ? source
          : source.map((row, j) =>
              fit && (!j || j === p.n) ? row : row.map((v, i) => v.clone().lerp(profile[j][i], blend)),
            );
    for (const weight of steps) {
      const radius = Math.min(0.245, r * strength * weight);
      const out = fair(path, { radius });
      const score = measure(out, p.m);
      const faces = check(out);
      const displacement = distance(source, out);
      const fail = assess(original, score, faces, displacement, !blend || !!fit, p.n, fit);
      if (fail) {
        reason ??= fail;
        continue;
      }
      const cross = selfCross(h, stroke, out);
      if (cross) {
        reason ??= "self-crossing at rows " + cross.join(" and ");
        continue;
      }
      const report = { name, kind, blend, radius, displacement, original, score, faces };
      if (fit) report.fit = { type: spec.fit, controls: fit.controls, rms: fit.rms, held: fit.held ?? 0 };
      if (reason) report.recovered = reason;
      return { p, stroke, source, out, report };
    }
  }
  throw new UnsafeLock(
    "Cannot safely shape " + name + ": " + reason + ". Reduce the bend or split this lock.",
  );
}

export function refine(h, choose = () => ({}), { strength = 1 } = {}) {
  if (!Number.isFinite(strength) || strength <= 0 || strength > 2) throw Error("Invalid lock strength");
  const done = new Map();
  for (const [name, stroke] of h.strokes) {
    const spec = choose(name, stroke);
    if (spec == null) continue;
    const p = stroke.section.el;
    const source = rows(p, h.pos);
    done.set(name, solve(h, name, stroke, source, spec, done.get(stroke.parent), strength));
  }
  // Never leave half a haircut edited after an invalid later guide.
  for (const { stroke, source, out } of done.values()) store(h, stroke, source, out);
  return [...done.values()].map((item) => item.report);
}
export function revise(h, key, mode) {
  return refine(h, (name) => targets(key, name, mode));
}
