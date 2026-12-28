// Local orthographic projections in the unposed authoring space, in mm.
// A sample on a receiving blade must be behind the overhang in this view.
import { rad, mix } from "../salon/comb.mjs";
export function frame(az = 0, pitch = 0) {
  if (!Number.isFinite(az) || !Number.isFinite(pitch)) throw new Error("Expected view angles");
  const a = rad(az),
    b = rad(pitch),
    sa = Math.sin(a),
    ca = Math.cos(a),
    sb = Math.sin(b),
    cb = Math.cos(b);
  return {
    right: (x, y, z) => ca * x - sa * z,
    up: (x, y, z) => cb * (y - 1500) - sb * (sa * x + ca * z),
    depth: (x, y, z) => sb * (y - 1500) + cb * (sa * x + ca * z),
  };
}

export function screen(guide, view) {
  const { pos, index, parts } = guide;
  const { right, up, depth } = view;
  const x = new Float32Array(pos.length / 3),
    y = new Float32Array(x.length),
    z = new Float32Array(x.length);
  const owner = new Int16Array(x.length);
  for (let i = 0, k = 0; i < x.length; i++) {
    while (k + 1 < parts.length && i * 3 >= parts[k + 1].start) k++;
    const a = pos[3 * i] * 1000,
      b = pos[3 * i + 1] * 1000,
      c = pos[3 * i + 2] * 1000;
    x[i] = right(a, b, c);
    y[i] = up(a, b, c);
    z[i] = depth(a, b, c);
    owner[i] = k;
  }
  return { x, y, z, owner, index };
}

export function bounds({ x, y, owner }, id, pad, scale) {
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  for (let i = 0; i < x.length; i++)
    if (owner[i] === id) {
      x0 = Math.min(x0, x[i]);
      x1 = Math.max(x1, x[i]);
      y0 = Math.min(y0, y[i]);
      y1 = Math.max(y1, y[i]);
    }
  if (![x0, x1, y0, y1, pad, scale].every(Number.isFinite) || scale <= 0 || pad < 0)
    throw Error("Invalid projection");
  return {
    left: x0 - pad,
    top: y1 + pad,
    width: Math.ceil(scale * (x1 - x0 + 2 * pad)) + 1,
    height: Math.ceil(scale * (y1 - y0 + 2 * pad)) + 1,
    scale,
  };
}

// Paint one overhang or draw the entire assembly for inspection. Both faces
// count. Using the depth of a centerline here can invert the layer order.
export function raster({ x, y, z, owner, index }, box, id = -1) {
  const { left, top, width: w, height: h, scale: s } = box;
  if (w * h > 12000000) throw new Error("Projection is too large");
  const front = new Float32Array(w * h).fill(-Infinity);
  const part = id < 0 ? new Int16Array(w * h).fill(-1) : null;
  for (let k = 0; k < index.length; k += 3) {
    const i = index[k],
      j = index[k + 1],
      m = index[k + 2];
    const key = owner[i];
    if (id >= 0 && key !== id) continue;
    const ax = s * (x[i] - left),
      ay = s * (top - y[i]);
    const bx = s * (x[j] - x[i]),
      by = s * (y[i] - y[j]),
      cx = s * (x[m] - x[i]),
      cy = s * (y[i] - y[m]);
    const den = bx * cy - by * cx;
    if (Math.abs(den) < 1e-8) continue;
    const i0 = Math.max(0, Math.ceil(ax + Math.min(0, bx, cx))),
      i1 = Math.min(w - 1, Math.floor(ax + Math.max(0, bx, cx)));
    const j0 = Math.max(0, Math.ceil(ay + Math.min(0, by, cy))),
      j1 = Math.min(h - 1, Math.floor(ay + Math.max(0, by, cy)));
    for (let b = j0; b <= j1; b++)
      for (let a = i0; a <= i1; a++) {
        const u = ((a - ax) * cy - (b - ay) * cx) / den,
          v = ((b - ay) * bx - (a - ax) * by) / den;
        if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
        const q = z[i] + u * (z[j] - z[i]) + v * (z[m] - z[i]),
          p = b * w + a;
        if (q > front[p]) {
          front[p] = q;
          if (part) part[p] = key;
        }
      }
  }
  return { ...box, front, part };
}

// Evaluate a lock at material coordinates, independent of the UV packing.
export function position(guide, p, u, v) {
  const m = p.m * u,
    n = p.n * v;
  const i = Math.min(m | 0, p.m - 1),
    j = Math.min(n | 0, p.n - 1);
  const k = p.start + j * p.stride + i * 3,
    P = guide.pos;
  const x = (c) =>
    1000 *
    mix(mix(P[k + c], P[k + 3 + c], m - i), mix(P[k + p.stride + c], P[k + p.stride + c + 3], m - i), n - j);
  return [x(0), x(1), x(2)];
}
