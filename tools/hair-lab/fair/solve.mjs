// Geometry-only. All columns follow the same linear solve, so an affine
// transform (including a mirror) commutes with the pass. Coordinates in mm.
import { Vector3 as V } from "three";

function check(rows) {
  const n = rows.length - 1,
    m = rows[0]?.length;
  if (
    n < 3 ||
    m < 2 ||
    !rows.every(
      (row) => row.length === m && row.every((p) => p.isVector3 && Number.isFinite(p.x + p.y + p.z)),
    )
  )
    throw Error("Expected a finite grid of 3D points, at least four rows by two rails");
}

// Minimise squared distance to the drawing plus the squared changes in
// velocity and acceleration. End sections are eliminated, never averaged.
// D2 penalises kinks. D3 resists little reversals on either side of them.
// Changing lengthwise resolution scales the two penalties as n^4 and n^6.
export function fair(rows, { radius = 0.065, tension = 0.32 } = {}) {
  check(rows);
  if (
    !(
      Number.isFinite(radius) &&
      Number.isFinite(tension) &&
      radius >= 0 &&
      radius <= 0.25 &&
      tension >= 0 &&
      tension <= 4
    )
  )
    throw Error("Invalid fairing strength");
  const n = rows.length - 1,
    span = radius * n;
  const A = Array.from({ length: n + 1 }, (_, i) => {
    const a = new Float64Array(4);
    a[0] = 1;
    return a;
  });
  function penalty(d, weight) {
    for (let j = 0; j + d.length <= n + 1; j++)
      for (let a = 0; a < d.length; a++) for (let b = 0; b <= a; b++) A[j + a][a - b] += weight * d[a] * d[b];
  }
  penalty([1, -2, 1], tension * span ** 4);
  penalty([-1, 3, -3, 1], span ** 6);
  // A[j][d] stores entry (j, j-d). The off-diagonal entries of the
  // last row carry the fixed tip through elimination. Both storage and
  // factorisation are linear in row count, even on a long custom guide.
  const out = rows.map((row) => row.map((p) => p.clone()));
  for (let j = 1; j < n; j++) {
    const lo = Math.max(1, j - 3);
    for (let k = lo; k <= j; k++) {
      let v = A[j][j - k];
      for (let i = lo; i < k; i++) v -= A[j][j - i] * A[k][k - i];
      A[j][j - k] = k === j ? Math.sqrt(v) : v / A[k][0];
    }
    for (let c = 0; c < rows[j].length; c++) {
      const p = out[j][c];
      if (j <= 3) p.addScaledVector(rows[0][c], -A[j][j]);
      if (n - j <= 3) p.addScaledVector(rows[n][c], -A[n][n - j]);
      for (let i = lo; i < j; i++) p.addScaledVector(out[i][c], -A[j][j - i]);
      p.divideScalar(A[j][0]);
    }
  }
  for (let j = n - 1; j >= 1; j--)
    for (let c = 0; c < rows[j].length; c++) {
      const p = out[j][c];
      for (let i = j + 1; i <= Math.min(n - 1, j + 3); i++) p.addScaledVector(out[i][c], -A[i][i - j]);
      p.divideScalar(A[j][0]);
    }
  return out;
}

// Measure sudden changes in direction on both contact edges in 3D so
// a rail that only looks smooth head-on cannot evade the authoring check.
const turn = (a, b) => (180 / Math.PI) * Math.atan2(new V().crossVectors(a, b).length(), a.dot(b));
export function quality(rows, m) {
  check(rows);
  const n = rows.length - 1;
  let peak = 0,
    variation = 0,
    worst,
    travel = 0,
    shortest = Infinity;
  if (!Number.isInteger(m) || m < 1 || m >= rows[0].length) throw Error("Invalid second edge");
  for (const col of [0, m]) {
    const dir = [];
    for (let j = 1; j <= n; j++) {
      const d = rows[j][col].clone().sub(rows[j - 1][col]),
        dist = d.length();
      shortest = Math.min(shortest, dist);
      if (dist < 1e-7) throw Error("A rail has no length");
      dir.push(d.normalize());
    }
    let last = null;
    for (let j = 1; j < n; j++) {
      const theta = turn(dir[j - 1], dir[j]);
      const bend = new V().crossVectors(dir[j - 1], dir[j]);
      if (last) variation += last.distanceTo(bend);
      last = bend;
      travel += theta;
      if (theta > peak) {
        peak = theta;
        worst = { row: j, col };
      }
    }
  }
  return { peak, variation: (variation * 180) / Math.PI, travel, shortest, worst };
}
