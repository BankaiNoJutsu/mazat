import { max, min, ease, mix, PI, sin, cos, atan2 } from "../shape.js";

// A flat ink shape, defined by its spine and full width in millimetres.
// Widths converge at joins and collapse to a cusp, leaving the broad
// plane between two silhouettes unmarked. Overlaps meet as a union,
// without the ink accumulating at coarse atlas island boundaries.
export function field(rect = [-272, -288, 272, 268], scale = 2.41) {
  const [l, t, r, b] = rect,
    ox = -l * scale,
    oy = -t * scale;
  const W = Math.ceil((r - l) * scale) + 2,
    H = Math.ceil((b - t) * scale) + 2;
  const data = new Float32Array(W * H);
  function line(amount, points, soft = 0.43) {
    const p = points,
      n = p.length;
    let old = p[0];
    for (let j = 1; j < n; j++) {
      const B = p[j - 1],
        C = p[j],
        A = p[max(0, j - 2)],
        D = p[min(n - 1, j + 1)];
      const count = max(1, Math.ceil(Math.hypot(C[0] - B[0], C[1] - B[1]) / 1.8));
      for (let k = 1; k <= count; k++) {
        const f = k / count;
        const value = (i) => {
          const a = A[i],
            b = B[i],
            c = C[i],
            d = D[i];
          return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * b - 3 * c + d - a)));
        };
        const P = [value(0), value(1), mix(B[2], C[2], f), mix(B[3] ?? 1, C[3] ?? 1, f)];
        const dx = P[0] - old[0],
          dy = P[1] - old[1],
          d = dx * dx + dy * dy;
        if (d < 1e-7) {
          old = P;
          continue;
        }
        const pad = 0.5 * max(P[2], old[2]) + soft + 0.2;
        const x0 = max(0, Math.floor(ox + (min(old[0], P[0]) - pad) * scale)),
          x1 = min(W - 1, Math.ceil(ox + (max(old[0], P[0]) + pad) * scale));
        const y0 = max(0, Math.floor(oy + (min(old[1], P[1]) - pad) * scale)),
          y1 = min(H - 1, Math.ceil(oy + (max(old[1], P[1]) + pad) * scale));
        for (let y = y0; y <= y1; y++) {
          const v = (y - oy) / scale - old[1];
          for (let x = x0; x <= x1; x++) {
            const u = (x - ox) / scale - old[0];
            const q = min(1, max(0, (u * dx + v * dy) / d));
            const w = mix(old[2], P[2], q) * 0.5;
            const a = u - q * dx,
              b = v - q * dy;
            if (a * a + b * b > (w + soft) ** 2) continue;
            const amountAt = amount * mix(old[3] ?? 1, P[3], q);
            const value = amountAt * ease(w + soft, w - soft, Math.sqrt(a * a + b * b)) * min(1, w / (soft * 0.83));
            const i = y * W + x;
            data[i] = amount < 0 ? min(data[i], value) : max(data[i], value);
          }
        }
        old = P;
      }
    }
  }
  function get(X, Y) {
    const a = X * scale + ox,
      b = Y * scale + oy;
    if (a < 0 || b < 0 || a >= W - 1 || b >= H - 1) return 0;
    const x = a | 0,
      y = b | 0,
      u = a - x,
      v = b - y,
      k = y * W + x;
    return mix(mix(data[k], data[k + 1], u), mix(data[k + W], data[k + W + 1], u), v);
  }
  // Straight on, positive yaw is the wearer's left side. The centre
  // of the projection is above the ears. Draw over the same chart on
  // every mesh, then bake a standard colour texture at the bind pose.
  const arc = (amount, coords, w) =>
    line(
      amount,
      coords.map(([a, r, h, k]) => [sin((a * PI) / 180) * r, cos((a * PI) / 180) * r, h, k]),
      w,
    );
  return { line, arc, get };
}
export function dial(x, y, z) {
  const X = x * 1.042,
    Z = (z + 28) * 0.922;
  const d = Math.sqrt(X * X + Z * Z);
  const r = y < 1552 ? 157.08 + (1552 - y) * 0.906 : 100 * atan2(d, y - 1552);
  const s = r / max(0.01, d);
  return [X * s, Z * s, r, (atan2(X, Z) * 180) / PI];
}
// Attach fresh paint after the geometry has settled. The guide
// belongs to the baked texture, independent of tint and lighting.
export function onPaper(h, sample, finish) {
  for (const p of h.parts) {
    const { name, ink } = p;
    const local = finish(name, ink);
    if (!local) continue;
    delete ink.fuse;
    ink.paper = true;
    p.sweep = (x, y, z, val, e, u, v, under) => {
      const [X, Z, r, a] = dial(x, y, z);
      const [value, edge, bounce] = sample(X, Z, r, a, x, y, z, local, u, v, under, val, e);
      return [154 - 154 * value, edge, bounce];
    };
  }
}
