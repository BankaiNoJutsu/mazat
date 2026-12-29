import { Vector3 as V, Quaternion } from "three";
import { ease, mix } from "../salon/comb.mjs";
import { fair } from "./solve.mjs";

const sample = (rows, q) => {
  const t = Math.min(1, Math.max(0, q)) * (rows.length - 1);
  const k = Math.min(rows.length - 2, Math.floor(t));
  return rows[k].map((p, i) => p.clone().lerp(rows[k + 1][i], t - k));
};
const ridge = ({ m, ink }) => Math.round(m * (ink.side === 1 ? ink.ridge : 1 - ink.ridge));
const vector = ([x, y, z], sign) => new V(x * sign, y, z);
const cubic = (a, b, c, d, u) => {
  const r = 1 - u;
  return a
    .clone()
    .multiplyScalar(r * r * r)
    .addScaledVector(b, 3 * r * r * u)
    .addScaledVector(c, 3 * r * u * u)
    .addScaledVector(d, u * u * u);
};

// Shape the two edges and the ridge together. The controls give the
// departure from an existing root, the approach to the tip and the
// amount of the original section kept as it passes through the bend.
export function sweep(
  rows,
  stroke,
  { start = 0.48, offset = [0, 0, 0], exit, enter = 0.4, leave = 0.4, body = 1, point = 0.65, turn = 0 },
) {
  const {
      section: { el: p },
      opt: { mirror: s },
    } = stroke,
    c = ridge(p);
  const path = fair(rows, { radius: 0.05 });
  const a = sample(path, start),
    b = sample(path, start - 0.052);
  const down = a[c].clone().sub(b[c]).normalize();
  const end = rows.at(-1).map((q) => q.clone().add(vector(offset, s)));
  const forward = vector(exit, s).normalize(),
    span = end[c].distanceTo(a[c]);
  const rot = new Quaternion().setFromUnitVectors(down, forward);
  const profile = a.map((v, i) => {
    const lateral = v.clone().sub(a[c]);
    const pour = a[c]
      .clone()
      .addScaledVector(down, enter * span)
      .addScaledVector(lateral, body);
    const edge = lateral.applyQuaternion(rot).applyAxisAngle(forward, turn * s);
    const receive = end[c]
      .clone()
      .addScaledVector(forward, -leave * span)
      .addScaledVector(edge, point);
    return [v, pour, receive, end[i]];
  });
  return rows.map((row, j) => {
    const u = (j / p.n - start) / (1 - start);
    return u <= 0 ? row : profile.map((v) => cubic(...v, u));
  });
}

// A secondary stroke grows out of a specific band on its parent's face.
// Inset the attachment, feather the distal point along the lip. Follow a
// custom parent in 3D rather than projecting either lock in a hero view.
export function echo(
  rows,
  stroke,
  { from, to, lane, nib, relief = 1.25, width = 0.72, end = 0.2, release },
  parent,
) {
  const {
      section: { el: p },
    } = stroke,
    c = ridge(p);
  const { p: q, out } = parent;
  const at = (v) => {
    const rail = sample(out, v).slice(0, q.m + 1),
      fraction = (v - from) / (to - from);
    const u = mix(lane, nib, ease(0.12, 1, fraction)) * (q.ink.side > 0 ? 1 : -1) + (q.ink.side > 0 ? 0 : 1);
    const i = Math.min(q.m - 1, Math.max(0, Math.floor(u * q.m)));
    return rail[i].clone().lerp(rail[i + 1], u * q.m - i);
  };
  return rows.map((row, j) => {
    const v = j / p.n,
      t = mix(from, to, v);
    const a = sample(out, t);
    const wide = a[q.m].clone().sub(a[0]).normalize();
    const along = at(t + 0.002)
      .sub(at(t - 0.002))
      .normalize();
    const n = new V().crossVectors(wide, along).normalize();
    const face = at(t).addScaledVector(
      n,
      mix(-3, relief, ease(0.02, 0.43, v)) - ease(0.67, 1, v) * (relief - end),
    );
    if (release) face.addScaledVector(vector(release, stroke.opt.mirror), ease(0.327, 0.987, v));
    const old = row[p.m].clone().sub(row[0]).normalize();
    const rot = new Quaternion().setFromUnitVectors(old, wide);
    return row.map((pt) =>
      pt
        .clone()
        .lerp(
          pt.clone().sub(row[c]).applyQuaternion(rot).multiplyScalar(width).add(face),
          ease(0.02, 0.31, v),
        ),
    );
  });
}

// Clamped cubic B-spline, interpolating the first and last cages only.
// The internal handles define one continuous return rather than a series
// of separate interpolated elbows along the curl.
function spline(cage, t) {
  const last = cage.length - 1,
    edge = last - 2;
  const knot = (i) => Math.min(edge, Math.max(i - 3, 0));
  const x = t * edge,
    k = Math.min(Math.floor(x), edge - 1);
  const a = cage.slice(k, k + 4).map((p) => p.clone());
  for (let depth = 1; depth <= 3; depth++) {
    for (let j = 3; j >= depth; j--) {
      const lo = knot(k + j),
        hi = knot(k + j + 4 - depth);
      a[j] = a[j - 1].clone().lerp(a[j], (x - lo) / (hi - lo));
    }
  }
  return a[3];
}
// Each cage is a fraction of the fall, bow in two axes relative to
// length, section size and roll. One smooth section at the shoulder of
// the wave controls its thickness. No new vertices or UV seams.
export function wave(rows, stroke, { start, offset = [0, 0, 0], knots }) {
  const {
      section: { el: p },
      opt: { mirror: s },
    } = stroke,
    c = ridge(p);
  const path = fair(rows, { radius: 0.045 });
  const a = sample(path, start),
    b = sample(path, start - 0.045);
  const down = a[c].clone().sub(b[c]).normalize(),
    end = rows.at(-1).map((q) => q.clone().add(vector(offset, s)));
  const span = a[c].distanceTo(end[c]);
  const points = [
    a[c],
    ...knots.map(([t, x, z]) =>
      a[c]
        .clone()
        .lerp(end[c], t)
        .addScaledVector(vector([x, 0, z], s), span),
    ),
    end[c],
  ];
  const cage = [
    a,
    ...knots.map(([t, x, z, w, twist], k) => {
      const along = points[k + 2].clone().sub(points[k]).normalize();
      const rot = new Quaternion().setFromUnitVectors(down, along);
      return a.map((q) =>
        q
          .clone()
          .sub(a[c])
          .multiplyScalar(w)
          .applyQuaternion(rot)
          .applyAxisAngle(along, twist * s)
          .add(points[k + 1]),
      );
    }),
    end,
  ];
  const lines = a.map((_, i) => cage.map((row) => row[i]));
  return rows.map((row, j) => {
    const v = (j / p.n - start) / (1 - start);
    return v <= 0 ? row : lines.map((line) => spline(line, v));
  });
}
