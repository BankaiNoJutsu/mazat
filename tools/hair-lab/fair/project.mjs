// Fit an entire stroke, including its two lips and reverse, to a small
// clamped cubic spline. The same basis acts on every rail. This avoids
// fitting a nice centerline and then reintroducing the bumps via width
// and roll. No character-space axes, names or absolute lengths here.
import { Box3, Vector3 } from "three";

// Cox–de Boor basis with triple-stacked end spans. The first and last
// samples of the clamped spline are the original end sections.
function basis(count, t) {
  if (t === 1) return Float64Array.from({ length: count }, (_, i) => +(i === count - 1));
  const spans = count - 3,
    x = spans * t;
  const knot = (i) => Math.max(0, Math.min(i - 3, spans));
  const a = new Float64Array(count + 3);
  a[3 + Math.floor(x)] = 1;
  for (let d = 1; d <= 3; d++)
    for (let i = 0; i < count + 3 - d; i++) {
      const low = knot(i + d) - knot(i),
        high = knot(i + d + 1) - knot(i + 1);
      a[i] =
        (low ? (a[i] * (x - knot(i))) / low : 0) + (high ? (a[i + 1] * (knot(i + d + 1) - x)) / high : 0);
    }
  return a.slice(0, count);
}
function fit(rows, count) {
  const n = rows.length - 1;
  const F = rows.map((_, i) => basis(count, i / n));
  const left = rows[0],
    right = rows[n];
  const k = count - 2;
  const b = Array.from({ length: k }, () => left.map(() => new Vector3()));
  const a = Array.from({ length: k }, () => new Float64Array(k));
  // All right-hand sides use exactly the same small positive definite
  // system. The two endpoint controls have already been eliminated.
  for (let j = 1; j < n; j++) {
    const w = F[j];
    for (let u = 0; u < k; u++) {
      for (let v = 0; v < k; v++) a[u][v] += w[u + 1] * w[v + 1];
      for (let r = 0; r < left.length; r++)
        b[u][r]
          .addScaledVector(rows[j][r], w[u + 1])
          .addScaledVector(left[r], -w[u + 1] * w[0])
          .addScaledVector(right[r], -w[u + 1] * w[k + 1]);
    }
  }
  for (let j = 0; j < k; j++) {
    const q = a[j][j];
    if (!(q > 1e-12)) throw Error("Ill-conditioned lock fit");
    for (let l = j; l < k; l++) a[j][l] /= q;
    for (const p of b[j]) p.divideScalar(q);
    for (let i = 0; i < k; i++) {
      if (i === j) continue;
      const w = a[i][j];
      for (let l = j; l < k; l++) a[i][l] -= a[j][l] * w;
      for (let r = 0; r < left.length; r++) b[i][r].addScaledVector(b[j][r], -w);
    }
  }
  const cage = [left, ...b, right];
  let max = 0,
    sum = 0;
  const grid = rows.map((row, j) =>
    row.map((p, r) => {
      if (j === 0 || j === n) return p.clone();
      const v = new Vector3();
      for (let c = 0; c < count; c++) v.addScaledVector(cage[c][r], F[j][c]);
      const d = v.distanceToSquared(p);
      sum += d;
      max = Math.max(d, max);
      return v;
    }),
  );
  return {
    grid,
    controls: count,
    movement: Math.sqrt(max),
    rms: Math.sqrt(sum / (rows.length * left.length)),
  };
}
export function project(rows, kind, length) {
  // One arc uses a single cubic. A return has two interior knots. For
  // auto, prefer the simplest cage that follows this drawing closely.
  if (!["arc", "wave", "auto"].includes(kind) || !Number.isFinite(length) || length <= 0)
    throw Error("Invalid curve fit");
  const choices = kind === "auto" ? [4, 6, 8, 10, 12] : [kind === "arc" ? 4 : 6];
  let last;
  for (const choice of choices) {
    const count = Math.min(choice, rows.length);
    last = fit(rows, count);
    if ((last.rms <= 0.019 * length && last.movement <= 0.066 * length) || count === rows.length) break;
  }
  return last;
}

// A fitted stroke can be fair on its own yet dive beneath a neighbouring
// lock. Use one constraint for the entire cross section. Moving a single
// edge back independently can introduce the very dents we are removing.
// Distances are measured in the original authoring mesh, in millimetres.
const ease = (a, b, value) => {
  const u = Math.min(1, Math.max(0, (value - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function preserveLayers(h, p, rows, fit) {
  if (h.parts.length < 2) return fit;
  const gap = 10;
  const stop = Math.ceil(p.n * 0.77);
  const reach = [];
  // Use a broad phase per row. The fit is just a guide, so approximate
  // neighbours with the sampled surface before the final fairing solve.
  for (let j = 0; j < stop; j++) {
    const row = rows[j];
    const { min, max } = new Box3().setFromPoints(row).expandByScalar(gap);
    let d = gap * gap;
    for (let k = 0; k < h.pos.length; k += 3) {
      if (k === p.start) {
        k += p.stride * p.length - 3;
        continue;
      }
      const x = h.pos[k],
        y = h.pos[k + 1],
        z = h.pos[k + 2];
      if (x < min.x || x > max.x || y < min.y || y > max.y || z < min.z || z > max.z) continue;
      for (const v of row) d = Math.min(d, (x - v.x) ** 2 + (y - v.y) ** 2 + (z - v.z) ** 2);
      if (d < 16) break;
    }
    reach.push(1 - ease(4, gap, Math.sqrt(d)));
  }
  let held = 0;
  const grid = fit.grid.map((row, j) => {
    if (!j || j >= stop) return row;
    let cover = 0;
    for (const [i, w] of reach.entries())
      cover = Math.max(cover, w * (1 - ease(0, 0.2, Math.abs(i - j) / p.n)));
    const hold = 0.94 * cover * (1 - ease(0.24, 0.77, j / p.n));
    if (!hold) return row;
    if (hold > 0.5) held++;
    return row.map((point, c) => point.clone().lerp(rows[j][c], hold));
  });
  return { ...fit, grid, held };
}
