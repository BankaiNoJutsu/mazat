import { vec, clamp, ease } from "../salon/comb.mjs";
import { fair } from "../fair/solve.mjs";

// The earlier angular sheets cut the hem on a second curve. Near the
// point that can reverse one lip while the other is still travelling.
// Re-loft around the outer ridge, spacing sections by distance, limiting
// shear across the bevel and tapering the lining with the face.
export function loft(h, p, { fairing = 0.065, square = 0.8, relief = 0.72, slim = 1, tip = 0 } = {}) {
  const { start, stride, m, n, back } = p;
  const at = (j, i) => vec().fromArray(h.pos, start + stride * j + i * 3);
  const raw = Array.from({ length: n + 1 }, (_, j) => [
    at(j, 0),
    at(j, m),
    at(j, Math.floor(m / 2)).lerp(at(j, Math.ceil(m / 2)), 0.5),
  ]);
  const points = fair(raw, { radius: fairing });
  const arc = [0];
  for (let j = 1; j <= n; j++) {
    const step = points[j].reduce((x, v, i) => x + v.distanceTo(points[j - 1][i]), 0) / 3;
    arc.push(arc[j - 1] + Math.max(0.001, step));
  }
  const stations = points.map((_, j) => {
    const d = (arc[n] * j) / n;
    let k = 1;
    while (k < n && arc[k] < d) k++;
    const t = (d - arc[k - 1]) / (arc[k] - arc[k - 1]);
    const [a, b, c] = points[k - 1].map((v, i) => v.clone().lerp(points[k][i], t));
    const mid = a.clone().lerp(b, 0.5);
    const w = b.clone().sub(a).multiplyScalar(0.5);
    const up = c.clone().sub(mid);
    return { mid, w, up, c };
  });
  const directions = stations.map((s, j) => {
    const next = stations[Math.min(n, j + 1)],
      prev = stations[Math.max(0, j - 1)];
    return next.mid.clone().sub(prev.mid).lerp(next.c.clone().sub(prev.c), 0.42).normalize();
  });
  const { grid, norm } = h.data[p.name];
  for (let j = 0; j <= n; j++) {
    const { mid, w, up } = stations[j],
      dir = directions[j];
    const width = Math.max(0.045, w.length());
    const axis = w.clone().addScaledVector(dir, -w.dot(dir) * square);
    if (axis.length() < 0.001 || width < 0.18) {
      const prev = stations[j < n / 2 ? j + 1 : j - 1].w;
      axis.copy(prev).addScaledVector(dir, -prev.dot(dir));
    }
    const span = Math.max(0.05, width * slim * (1 - tip * ease(0.68, 1, j / n)));
    axis.normalize();
    const normal = axis.clone().cross(dir).normalize();
    const d = clamp(up.dot(normal) * relief, Math.min(0.04, span * 0.32), Math.min(span * 0.49, 12));
    const center = mid.addScaledVector(normal, (up.dot(normal) - d) * 0.46);
    for (let i = 0; i <= m + back; i++) {
      const under = i > m,
        r = under ? 1 - (2 * (i - m)) / back : (i * 2) / m - 1;
      const lift = 1 - r * r;
      const pos = grid[j][i]
        .copy(center)
        .addScaledVector(axis, span * r)
        .addScaledVector(normal, d * (under ? -0.72 : 1) * lift);
      const N = norm[j][i]
        .copy(normal)
        .multiplyScalar(under && i < m + back ? -1 : 1)
        .addScaledVector(axis, (lift === 0 ? 1.29 : 0.34) * r)
        .normalize();
      pos.toArray(h.pos, start + j * stride + i * 3);
      N.toArray(h.nor, start + j * stride + i * 3);
    }
  }
}
