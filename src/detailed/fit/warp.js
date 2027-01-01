import { transferKeys } from "../settings.js";

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const sat = (x) => clamp(x, 0, 1);
export const smooth = (a, b, x) => {
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const fields = new Map();
function create(s, surface) {
  const F = s === "F";
  const {
    pos,
    sites,
    index,
    weight,
    count,
    dims: [nx, ny, nz],
    stepInMeters: h,
    scale,
    visible,
  } = surface.grid;
  const area = ny * nz,
    len = nx * area,
    metre = 1 / h;
  const v = new Float32Array(len * 3),
    temp = new Float32Array(len * 3);
  const p = surface.POSITION,
    n = surface.NORMAL,
    delta = new Float32Array(pos.length);
  for (let k = 0; k < pos.length; k++) delta[k] = p[k] - pos[k];
  for (let i = 0, t = 0; i < sites.length; i++) {
    const j = sites[i],
      k = 3 * j;
    let dx = 0,
      dy = 0,
      dz = 0;
    for (let l = 0; l < count; l++, t++) {
      const r = 3 * index[t],
        w = weight[t];
      dx += w * delta[r];
      dy += w * delta[r + 1];
      dz += w * delta[r + 2];
    }
    // A hanging skirt should follow the pelvis rather than the crease
    // between the legs. Keep the vertical component gentle at the seat.
    const x = ((j / area) | 0) * 0.014,
      y = (((j % area) / nz) | 0) * 0.014,
      z = ((j % nz) - 15) * 0.014;
    let height = dy / 16384;
    if (F && y < 1 && z < 0) {
      const a = smooth(0.63, 0.78, y) * smooth(0.96, 0.85, y) * smooth(0.01, -0.08, z);
      height *= 1 - a * (0.39 + 0.39 * smooth(0.125, 0.02, x));
    }
    if (F && y > 1 && y < 1.25 && z > 0.05) height *= 1 - 0.36 * smooth(0.05, 0.125, z);
    v[k] = j < area ? 0 : dx / 16384;
    v[k + 1] = height;
    v[k + 2] = dz / 16384;
  }
  function blur(strength) {
    temp.set(v);
    for (let i = 0; i < sites.length; i++) {
      const j = sites[i],
        k = j * 3,
        ix = (j / area) | 0,
        iy = ((j % area) / nz) | 0,
        iz = j % nz;
      if (iz < 1 || iz > nz - 2 || iy < 1 || iy > ny - 2 || ix >= nx - 1) continue;
      if (ix > 18 && (iy === 74 || iz === 2 || iz === nz - 3)) continue;
      const r = ix === 18 && (iy < 74 || iz < 2 || iz > nz - 3) ? 0 : area * 3;
      for (let q = ix === 0 ? 1 : 0; q < 3; q++) {
        const a = k + q;
        v[a] =
          temp[a] * (1 - strength) +
          (strength / 6) *
            (temp[a - 3] +
              temp[a + 3] +
              temp[a - 3 * nz] +
              temp[a + 3 * nz] +
              temp[a + r] +
              temp[ix ? a - 3 * area : a + 3 * area]);
      }
    }
  }
  blur(0.63);
  const ids = new Int32Array(8),
    ws = new Float64Array(8);
  function point(x, y, z) {
    let X = Math.abs(x) * metre;
    const Y = clamp(y * metre, 0, ny - 1.00001),
      Z = clamp(z * metre + 15, 0, nz - 1.00001);
    if (X > 18) X = 18 + Math.min(nx - 19.00001, X - 18) * smooth(75, 82, Y) * smooth(12, 9, Math.abs(Z - 15));
    let a = X | 0,
      b = Y | 0,
      c = Z | 0;
    const dx = X - a,
      dy = Y - b,
      dz = Z - c,
      l = 1 - dx,
      m = 1 - dy,
      r = 1 - dz;
    const k = a * area + b * nz + c;
    ids[0] = k;
    ids[1] = k + 1;
    ids[2] = k + nz;
    ids[3] = k + nz + 1;
    ids[4] = k + area;
    ids[5] = k + area + 1;
    ids[6] = k + area + nz;
    ids[7] = k + area + nz + 1;
    ws[0] = l * m * r;
    ws[1] = l * m * dz;
    ws[2] = l * dy * r;
    ws[3] = l * dy * dz;
    ws[4] = dx * m * r;
    ws[5] = dx * m * dz;
    ws[6] = dx * dy * r;
    ws[7] = dx * dy * dz;
  }
  function raw(x, y, z, out, k) {
    point(x, y, z);
    let dx = 0,
      dy = 0,
      dz = 0;
    for (let a = 0; a < 8; a++) {
      const i = ids[a] * 3,
        w = ws[a];
      dx += v[i] * w;
      dy += v[i + 1] * w;
      dz += v[i + 2] * w;
    }
    out[k] = x < 0 ? -dx : dx;
    out[k + 1] = dy;
    out[k + 2] = dz;
  }
  // One-sided contact correction on the support lattice, shared across
  // touching layers. Solve for clearance along the displaced surface normal.
  const den = new Float32Array(len),
    sample = new Float64Array(3);
  for (let pass = 0; pass < 3; pass++) {
    temp.fill(0);
    den.fill(0);
    for (let i = 0; i < visible.length; i++) {
      const j = visible[i] * 3,
        x = pos[j],
        y = pos[j + 1],
        z = pos[j + 2];
      const X = Math.abs(x) / scale,
        Y = y / scale;
      if (Y > 1.321 || Y < 0.076 || X > 0.562) continue;
      raw(x, y, z, sample, 0);
      const u = n[j],
        w = n[j + 1],
        t = n[j + 2];
      const gap = (delta[j] - sample[0]) * u + (delta[j + 1] - sample[1]) * w + (delta[j + 2] - sample[2]) * t;
      const slack = smooth(0.106, 0.208, Y) * smooth(1.32, 1.25, Y) * smooth(0.555, 0.47, X);
      const req = clamp(gap + 0.0015 * scale, 0, 0.008) * slack;
      for (let a = 0; a < 8; a++) {
        const k = ids[a] * 3,
          c = ws[a],
          mul = c * req;
        den[ids[a]] += c;
        temp[k] += mul * (x < 0 ? -u : u);
        temp[k + 1] += mul * w;
        temp[k + 2] += mul * t;
      }
    }
    for (let i = 0; i < sites.length; i++) {
      const j = sites[i],
        k = 3 * j;
      const weight = 0.92 / (0.052 + den[j]);
      if (j >= area) v[k] += weight * temp[k];
      v[k + 1] += weight * temp[k + 1];
      v[k + 2] += weight * temp[k + 2];
    }
    blur(0.54);
  }
  return {
    s,
    h,
    v,
    scale,
    sample(x, y, z, out, k = 0) {
      raw(x, y, z, out, k);
      // Guard the unchanged face, hair, and ears. Off-body extensions of a
      // coat get a gradually attenuated displacement rather than a hard cut.
      const X = Math.abs(x) / scale,
        Y = y / scale,
        Z = Math.abs(z) / scale;
      const a =
        smooth(1.363, 1.29, Y) *
        smooth(0.396, 0.157, Z) *
        (X > 0.2 && Y < 1.15 ? 1 - smooth(0.205, 0.42, X) * smooth(1.15, 1.03, Y) : 1);
      out[k] *= a;
      out[k + 1] *= a;
      out[k + 2] *= a;
    },
  };
}
export function field(r, surface) {
  const key =
    r.sex + "/" + (r.silhouette || 0) + "/" + (r.anatomy || 0) + "/" +
    transferKeys.map(key => r[key] || 0).join("/") + "/" +
    Object.entries(r.values)
      .filter(([k]) => k !== "tone")
      .sort()
      .map(([k, x]) => k + x)
      .join(",");
  if (fields.has(key)) return fields.get(key);
  if (fields.size >= 3) fields.delete(fields.keys().next().value);
  const result = create(r.sex, surface);
  fields.set(key, result);
  return result;
}
// Rotate the original shading normals by the change in area normals.
// UV splits, custom shading and crease normals keep their authored character.
export function geometric(p, t) {
  const dst = new Float32Array(p.length);
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3,
      b = t[i + 1] * 3,
      c = t[i + 2] * 3;
    const x = p[b] - p[a],
      y = p[b + 1] - p[a + 1],
      z = p[b + 2] - p[a + 2];
    const X = p[c] - p[a],
      Y = p[c + 1] - p[a + 1],
      Z = p[c + 2] - p[a + 2];
    const dx = y * Z - z * Y,
      dy = z * X - x * Z,
      dz = x * Y - y * X;
    dst[a] += dx;
    dst[a + 1] += dy;
    dst[a + 2] += dz;
    dst[b] += dx;
    dst[b + 1] += dy;
    dst[b + 2] += dz;
    dst[c] += dx;
    dst[c + 1] += dy;
    dst[c + 2] += dz;
  }
  for (let i = 0; i < dst.length; i += 3) {
    const x = dst[i],
      y = dst[i + 1],
      z = dst[i + 2],
      r = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    dst[i] *= r;
    dst[i + 1] *= r;
    dst[i + 2] *= r;
  }
  return dst;
}
export function liftNormals(src, n, a, b) {
  for (let i = 0; i < n.length; i += 3) {
    const x = a[i],
      y = a[i + 1],
      z = a[i + 2],
      u = b[i],
      v = b[i + 1],
      w = b[i + 2];
    const rx = y * w - z * v,
      ry = z * u - x * w,
      rz = x * v - y * u,
      rw = 1 + x * u + y * v + z * w;
    const xx = src[i],
      yy = src[i + 1],
      zz = src[i + 2];
    const tx = ry * zz - rz * yy,
      ty = rz * xx - rx * zz,
      tz = rx * yy - ry * xx;
    const q = rw > 1e-4 ? 1 / rw : 0;
    const dx = xx + tx + (ry * tz - rz * ty) * q,
      dy = yy + ty + (rz * tx - rx * tz) * q,
      dz = zz + tz + (rx * ty - ry * tx) * q;
    const inv = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1);
    n[i] = dx * inv;
    n[i + 1] = dy * inv;
    n[i + 2] = dz * inv;
  }
}
