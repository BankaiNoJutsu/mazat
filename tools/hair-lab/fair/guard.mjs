// Inspect the finished strip, including the actual triangulation. Measuring
// just the spine misses pinch points on the short edge of an inside turn.
import { Box3, Vector3 as V } from "three";
import { crosses } from "../flow/crossing.mjs";
const finite = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
const xyz = (v, max) => Array.isArray(v) && v.length === 3 && v.every((x) => finite(x, -max, max));
const controls = {
  smooth: {},
  fit: {},
  sweep: {
    start: [0.08, 0.86],
    enter: [0.03, 1.1],
    leave: [0.03, 1.1],
    point: [0.04, 2],
    body: [0.1, 2],
    turn: [-2, 2],
  },
  wave: { start: [0.08, 0.86] },
  echo: {
    from: [0, 0.95],
    to: [0.05, 1],
    lane: [0, 1],
    nib: [-0.5, 1.5],
    relief: [-3, 5],
    width: [0.18, 1.75],
    end: [-4, 5],
  },
};
export function validate(spec) {
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) throw Error("Expected a lock profile");
  const kind =
    "fit" in spec
      ? "fit"
      : "knots" in spec
        ? "wave"
        : "exit" in spec
          ? "sweep"
          : "lane" in spec
            ? "echo"
            : "smooth";
  for (const [k, v] of Object.entries(spec)) {
    if (k === "fit" && ["arc", "auto", "wave"].includes(v)) continue;
    if (k === "radius" && finite(v, 0.004, 0.2)) continue;
    if (k === "offset" && (kind === "wave" || kind === "sweep") && xyz(v, 80)) continue;
    if (k === "exit" && kind === "sweep" && xyz(v, 100) && Math.hypot(...v) > 1e-6) continue;
    if (
      k === "knots" &&
      kind === "wave" &&
      Array.isArray(v) &&
      v.length >= 2 &&
      v.length <= 32 &&
      v.every(
        (handle, i) =>
          Array.isArray(handle) &&
          handle.length === 5 &&
          finite(handle[0], 0.01, 0.999) &&
          (!i || handle[0] > v[i - 1][0]) &&
          finite(handle[1], -0.9, 0.9) &&
          finite(handle[2], -0.9, 0.9) &&
          finite(handle[3], 0.02, 2) &&
          finite(handle[4], -Math.PI, Math.PI),
      )
    )
      continue;
    if (k === "release" && kind === "echo" && xyz(v, 45)) continue;
    if (Object.hasOwn(controls[kind], k) && finite(v, ...controls[kind][k])) continue;
    throw Error("Invalid " + kind + " control " + k);
  }
  if (kind === "wave" && !("start" in spec)) throw Error("Choose a wave start");
  if (kind === "echo" && (!("nib" in spec) || !(spec.to - spec.from > 0.04)))
    throw Error("Choose a valid parent interval and tip for the echo");
  return kind;
}

export function inspector(h, stroke) {
  const {
    section: { el: p },
    start,
    guide,
    opt,
  } = stroke;
  const { n, m, back } = p;
  const size = m + back,
    stride = size + 1;
  const rows = Array.from({ length: n }, (_, j) => {
    const v = guide.at((j + 0.5) / n).n.clone();
    v.x *= opt.mirror;
    return v;
  });
  const startIndex = p.start / 3;
  const p0 = new V(),
    a = new V(),
    b = new V(),
    face = new V(),
    t = new V(),
    x = new V(),
    norm = new V();
  const at = (mesh, i) => {
    const v = h.faces[i] - startIndex;
    return mesh[Math.floor(v / stride)][v % stride];
  };
  return (mesh) => {
    let outward = 1,
      reverse = 1,
      area = Infinity,
      thin = Infinity,
      crease = null,
      fold = null,
      checked = 0;
    for (let j = 0; j <= n; j++) {
      const width = mesh[j][0].distanceTo(mesh[j][m]);
      thin = Math.min(thin, width);
      if (j === n) break;
      t.subVectors(mesh[j + 1][0], mesh[j][0])
        .add(mesh[j + 1][m])
        .sub(mesh[j][m]);
      x.subVectors(mesh[j][m], mesh[j][0])
        .add(mesh[j + 1][m])
        .sub(mesh[j + 1][0]);
      norm.crossVectors(x, t).normalize();
      for (let i = 0; i < 2 * size; i++) {
        const k = start + 3 * (j * 2 * size + i);
        p0.copy(at(mesh, k));
        a.copy(at(mesh, k + 1)).sub(p0);
        b.copy(at(mesh, k + 2)).sub(p0);
        face.crossVectors(a, b);
        area = Math.min(area, face.length() * 0.5);
        face.normalize();
        if (i < 2 * m) {
          const d = face.dot(rows[j]);
          if (d < outward) {
            outward = d;
            crease = j;
          }
        } else {
          const d = -face.dot(norm);
          if (d < reverse) {
            reverse = d;
            fold = j;
          }
        }
        checked++;
      }
    }
    return { outward, crease, reverse, fold, thin, area, checked };
  };
}

// Two distant sections can still pass through each other even when
// consecutive rows are well wound. Reject a non-coplanar self-crossing
// between non-neighboring rows of this lock. Distinct locks may overlap.
export function selfCross(h, stroke, mesh) {
  const {
    section: { el: p },
    start,
  } = stroke;
  const stride = p.stride / 3,
    width = 6 * (p.m + p.back);
  const intervals = mesh.slice(1).map((row, j) => new Box3().setFromPoints(row.concat(mesh[j])));
  const at = (k) => {
    const x = h.faces[k] - p.start / 3;
    return mesh[Math.floor(x / stride)][x % stride];
  };
  for (let i = 0; i < intervals.length; i++) {
    for (let j = i + 2; j < intervals.length; j++) {
      if (!intervals[i].intersectsBox(intervals[j])) continue;
      const from = start + i * width,
        other = start + j * width;
      for (let u = from; u < from + width; u += 3) {
        const a = at(u),
          b = at(u + 1),
          c = at(u + 2);
        for (let v = other; v < other + width; v += 3)
          if (crosses(a, b, c, at(v), at(v + 1), at(v + 2))) return [i, j];
      }
    }
  }
}
