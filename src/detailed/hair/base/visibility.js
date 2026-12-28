// Directional visibility of the actual assembled comb. Orthographic projections
// use a common, metric texel pitch, so a long ponytail doesn't cost fine detail
// on the fringe. Used only when constructing the texture, never at draw time.
export function ambient({ pos, normal, index }, samples = 24) {
  const n = pos.length / 3;
  const total = new Float32Array(n),
    blocked = new Float32Array(n),
    cleared = new Float32Array(n);
  const X = new Float32Array(n),
    Y = new Float32Array(n),
    Z = new Float32Array(n);
  let depth = new Float32Array(100000);
  const scale = 846;
  for (let k = 0; k < samples; k++) {
    const angle = (k + 0.368) * 2.39996322973;
    const sn = Math.sin(angle),
      cs = Math.cos(angle);
    const y = 1 - 2 * ((k + 0.5) / samples) ** 1.27,
      r = Math.sqrt(1 - y * y),
      x = sn * r,
      z = cs * r;
    let l = 1e5,
      t = 1e5,
      h = -1e5,
      w = -1e5;
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const a = pos[j],
        b = pos[j + 1] - 1.55,
        c = pos[j + 2],
        u = sn * a + cs * c;
      const px = scale * (a * cs - c * sn),
        py = scale * (b * r - y * u);
      X[i] = px;
      Y[i] = py;
      Z[i] = scale * (r * u + b * y);
      l = Math.min(l, px);
      t = Math.min(t, py);
      w = Math.max(w, px);
      h = Math.max(h, py);
    }
    l = Math.floor(l) - 3;
    t = Math.floor(t) - 3;
    w = Math.ceil(w) - l + 4;
    h = Math.ceil(h) - t + 4;
    const size = w * h;
    if (size > depth.length) depth = new Float32Array(size + 65000);
    depth.fill(-Infinity, 0, size);
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i],
        b = index[i + 1],
        c = index[i + 2],
        ux = X[a] - l,
        uy = Y[a] - t;
      const vx = X[b] - l,
        vy = Y[b] - t,
        wx = X[c] - l,
        wy = Y[c] - t;
      const d = vx - ux,
        e = vy - uy,
        f = wx - ux,
        g = wy - uy,
        det = d * g - e * f;
      if (det < 0.15) continue;
      const ix = Math.ceil(Math.min(ux, vx, wx)),
        ex = Math.floor(Math.max(ux, vx, wx));
      const iy = Math.ceil(Math.min(uy, vy, wy)),
        ey = Math.floor(Math.max(uy, vy, wy));
      const A = Z[a],
        B = Z[b] - A,
        C = Z[c] - A;
      for (let j = iy; j <= ey; j++) {
        const top = (j - uy) * f,
          base = (j - uy) * d;
        for (let i = ix; i <= ex; i++) {
          const p = (i - ux) * g - top;
          if (p < 0) continue;
          const q = base - (i - ux) * e;
          if (q < 0 || q + p > det) continue;
          const o = j * w + i,
            zz = A + (B * p + C * q) / det;
          if (zz > depth[o]) depth[o] = zz;
        }
      }
    }
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const cosine = normal[j] * x + normal[j + 1] * y + normal[j + 2] * z;
      if (cosine < 0.01) continue;
      const a = X[i] - l,
        b = Y[i] - t,
        col = a | 0,
        row = b | 0,
        s = row * w + col;
      const bias = Z[i] + 0.84 + 1.2 * (1 - cosine);
      const x0 = a - col,
        y0 = b - row;
      const mask =
        (depth[s] > bias ? (1 - x0) * (1 - y0) : 0) +
        (depth[s + 1] > bias ? x0 * (1 - y0) : 0) +
        (depth[s + w] > bias ? y0 * (1 - x0) : 0) +
        (depth[s + w + 1] > bias ? x0 * y0 : 0);
      const light = (0.68 + 0.32 * y) * cosine;
      total[i] += light;
      blocked[i] += light * mask;
      if (mask < 0.65) cleared[i]++;
    }
  }
  for (let i = 0; i < n; i++) blocked[i] = total[i] > 0.001 ? Math.min(1, blocked[i] / total[i]) : 0.5;
  return { blocked, cleared };
}
