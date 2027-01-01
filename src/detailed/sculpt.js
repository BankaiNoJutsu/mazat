import { expandLower } from "./fit/lower.js";
import { contourBody, sculptAnatomy, sculptCurves } from "./contours.js";

// Absolute blend fields. All presets and all slider positions use the same surface.
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
function gain(t, lo) {
  const v = t * 0.01;
  return 0.5 * ((1 + lo) * v + (1 - lo) * Math.sqrt(v * v + 0.0025));
}
function add(dest, id, data, w) {
  for (let i = 0, j = 0; i < id.length; i++, j += 3) {
    const a = id[i] * 3;
    dest[a] += w * data[j];
    dest[a + 1] += w * data[j + 1];
    dest[a + 2] += w * data[j + 2];
  }
}
// Monotone Hermite arc through eight locally sculpted shapes. In particular
// no scalar inflation of the entire chest or interpolation of face normals.
function addArc(dest, arc, bust) {
  const { id, data: a, slope: m } = arc;
  const x = bust / 100,
    k = Math.min(6, Math.floor(x)),
    u = x - k;
  const dt = u * u,
    n = id.length * 3,
    w = 1 - (3 - 2 * u) * dt;
  const h1 = u * (1 - u) * (1 - u),
    h2 = dt * (u - 1);
  for (let i = 0, j = k * n; i < id.length; i++) {
    const t = id[i] * 3;
    for (let c = 0; c < 3; c++, j++)
      dest[t + c] += 0.001 * (w * a[j] + (1 - w) * a[j + n] + h1 * m[j] + h2 * m[j + n]);
  }
}
function normals(p, basis, N) {
  const { tri: f, weld: g } = basis;
  N.fill(0);
  for (let j = 0; j < f.length; j += 3) {
    const a = f[j] * 3,
      b = f[j + 1] * 3,
      c = f[j + 2] * 3;
    const x = p[b] - p[a],
      y = p[b + 1] - p[a + 1],
      z = p[b + 2] - p[a + 2];
    const X = p[c] - p[a],
      Y = p[c + 1] - p[a + 1],
      Z = p[c + 2] - p[a + 2];
    const nx = y * Z - z * Y,
      ny = z * X - x * Z,
      nz = x * Y - y * X;
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-15) continue;
    const d = x * X + y * Y + z * Z;
    const wa = Math.atan2(l, d) / l,
      wb = Math.atan2(l, x * x + y * y + z * z - d) / l,
      wc = Math.PI / l - wa - wb;
    const aa = g[f[j]] * 3,
      bb = g[f[j + 1]] * 3,
      cc = g[f[j + 2]] * 3;
    N[aa] += nx * wa;
    N[aa + 1] += ny * wa;
    N[aa + 2] += nz * wa;
    N[bb] += nx * wb;
    N[bb + 1] += ny * wb;
    N[bb + 2] += nz * wb;
    N[cc] += nx * wc;
    N[cc + 1] += ny * wc;
    N[cc + 2] += nz * wc;
  }
  for (let j = 0; j < N.length; j += 3) {
    const r = Math.sqrt(N[j] * N[j] + N[j + 1] * N[j + 1] + N[j + 2] * N[j + 2]);
    if (r > 1e-9) {
      N[j] /= r;
      N[j + 1] /= r;
      N[j + 2] /= r;
    }
  }
  return N;
}
// Transfer the authored normal using the shortest rotation from the old
// angle-weighted surface to the new. Do not re-smooth hair or the face seam.
function rotate(dst, src, u, v, { weld, lock }) {
  for (let i = 0; i < weld.length; i++) {
    if (weld[i] === 65535 || lock[weld[i]]) continue;
    const j = weld[i] * 3,
      a = i * 3;
    const x = u[j],
      y = u[j + 1],
      z = u[j + 2],
      X = v[j],
      Y = v[j + 1],
      Z = v[j + 2];
    const qx = y * Z - z * Y,
      qy = z * X - x * Z,
      qz = x * Y - y * X,
      qw = 1 + x * X + y * Y + z * Z;
    if (qw < 1e-4) continue;
    const nx = src[a],
      ny = src[a + 1],
      nz = src[a + 2];
    const cx = qy * nz - qz * ny,
      cy = qz * nx - qx * nz,
      cz = qx * ny - qy * nx;
    const xx = nx + cx + (qy * cz - qz * cy) / qw,
      yy = ny + cy + (qz * cx - qx * cz) / qw,
      zz = nz + cz + (qx * cy - qy * cx) / qw;
    const r = 1 / (Math.sqrt(xx * xx + yy * yy + zz * zz) || 1);
    dst[a] = xx * r;
    dst[a + 1] = yy * r;
    dst[a + 2] = zz * r;
  }
}
// The anchor has a fine underfold. Soften only the crease on lighter
// forms, where the same edges unroll into a broad transition to the ribs.
function rollNormals(n, temp, { id, edges, strength, weight }, amount) {
  const size = edges.length / id.length;
  for (let i = 0, j = 0; i < id.length; i++) {
    const dst = id[i] * 3,
      k = i * 3;
    let x = 0,
      y = 0,
      z = 0;
    for (let q = 0; q < size; q++, j++) {
      const src = edges[j] * 3,
        w = weight[j];
      x += n[src] * w;
      y += n[src + 1] * w;
      z += n[src + 2] * w;
    }
    const a = amount * strength[i],
      w = a / (Math.sqrt(x * x + y * y + z * z) || 1);
    x = x * w + (1 - a) * n[dst];
    y = y * w + (1 - a) * n[dst + 1];
    z = z * w + (1 - a) * n[dst + 2];
    const r = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    temp[k] = x * r;
    temp[k + 1] = y * r;
    temp[k + 2] = z * r;
  }
  for (let i = 0; i < id.length; i++) {
    const dst = id[i] * 3,
      k = i * 3;
    n[dst] = temp[k];
    n[dst + 1] = temp[k + 1];
    n[dst + 2] = temp[k + 2];
  }
}
// Correct shoulder separation smoothly at the limits of the pose envelope.
// The compact set of closest approach samples comes from the actual rig.
function fitWidth({ keys, basis, scale, margin }, v, co) {
  const u = keys.map((k) =>
    k.startsWith("cup") ? Math.max(0, 1 - Math.abs(Number(k.slice(3)) - v.bust / 100)) : co[k],
  );
  let d = -100;
  for (const r of basis) {
    let [x, y, z] = r[0];
    for (let i = 0; i < u.length; i++) {
      const a = r[i + 2];
      x += u[i] * a[0];
      y += u[i] * a[1];
      z += u[i] * a[2];
    }
    const dist = x + (y * y + z * z) / scale,
      slope = r[1][0] + (2 * (y * r[1][1] + z * r[1][2])) / scale;
    const e = (margin - dist) / clamp(slope, 0.68, 1.25);
    d = Math.max(d, e) + Math.max(0, 0.36 - Math.abs(e - d)) ** 2 / 1.44;
  }
  if (d < 1) d = Math.max(d + 1, 0) ** 2 / 4;
  return d > 24 ? 24 + 12 * Math.tanh((d - 24) / 12) : d;
}
function springPairs(bones, w, j) {
  const parent = bones.findIndex((n) => n === "J_Bip_C_UpperChest");
  const joints = bones.map((n) => /^J_Sec_[LR]_Bust[12]$/.test(n));
  const pairs = [];
  for (let i = 0; i < j.length; i += 4) {
    let main = -1;
    for (let t = i; t < i + 4; t++) if (j[t] === parent) main = t;
    for (let t = i; t < i + 4; t++) if (joints[j[t]] && w[t] > 1e-8 && main !== -1) pairs.push(t, main);
  }
  return pairs;
}
// Static mirrored two-joint redistributions. Stay within the VRM four-slot budget.
function refineWeights(transfers, j, w) {
  for (const [index, parent, child, amount] of transfers) {
    const start = index * 4;
    let x = -1,
      y = -1,
      free = -1;
    for (let i = start; i < start + 4; i++) {
      if (j[i] === parent) x = i;
      if (j[i] === child) y = i;
      if (!j[i] && !w[i]) free = i;
    }
    if (x < 0) x = free;
    if (y < 0) y = free;
    if (x < 0 || y < 0 || x === y) continue;
    const d = clamp(amount, -w[y], w[x]);
    if (!d) continue;
    j[x] = parent;
    j[y] = child;
    w[x] -= d;
    w[y] += d;
    for (let i = start + 1; i < start + 4; i++) {
      for (let k = i; k > start && w[k] > w[k - 1]; k--) {
        const weight = w[k - 1],
          id = j[k - 1];
        w[k - 1] = w[k];
        j[k - 1] = j[k];
        w[k] = weight;
        j[k] = id;
      }
    }
    for (let i = start; i < start + 4; i++) if (!w[i]) j[i] = 0;
  }
}
export function sculptor(sex, { p, n, w, j, bones }, b) {
  if (b.count * 3 !== p.length) throw Error("The Detailed surface and its shape data disagree.");
  refineWeights(b.transfers, j, w);
  const initP = p.slice(),
    initN = n.slice(),
    initW = w.slice();
  const slots = sex === "F" ? springPairs(bones, w, j) : [];
  const start = normals(initP, b, new Float64Array(p.length));
  const work = new Float64Array(p.length),
    end = new Float64Array(p.length);
  function shape(recipe) {
    const { values: v, silhouette, anatomy } = recipe;
    work.set(initP);
    n.set(initN);
    w.set(initW);
    const co = {};
    let changed = false,
      arms = 0,
      legs = 0;
    for (const { key, id, data, lo, move, reference, scale } of b.fields) {
      const factor = scale ? 0.44 + 0.56 * smooth(v.bust * 0.002) : 1;
      const d = (gain(v[key], lo) - reference) * factor * 0.001;
      co[key] = d * 1000;
      if (!d) continue;
      changed = true;
      add(work, id, data, d);
      arms += move[0] * d;
      legs += move[1] * d;
    }
    if (b.arc && v.bust !== 500) {
      addArc(work, b.arc, v.bust);
      changed = true;
      // Scale down the motion contribution on lighter volumes. Return the
      // difference to the same upper chest parent. Preserve the total of four.
      if (v.bust < 500) {
        const reduction = 0.63 * (1 - smooth(v.bust / 500));
        for (let i = 0; i < slots.length; i += 2) {
          const d = slots[i],
            r = slots[i + 1],
            a = initW[d] * reduction;
          w[d] -= a;
          w[r] += a;
        }
      }
    }
    if (b.stance && v.thighs > 48) {
      const t = v.thighs - 48;
      const x = ((0.001 * t * t) / (t + 5)) * (0.19 + 0.00054 * Math.max(0, 40 - v.hips));
      add(work, b.stance.id, b.stance.data, x);
      changed = true;
      legs += x;
    }
    if (b.pec) {
      const d = 0.000975 * (0.78 * smooth((69 - v.chest) / 95) + 0.22 * smooth((78 - v.definition) / 85));
      if (d) {
        add(work, b.pec.id, b.pec.data, d);
        changed = true;
      }
    }
    const gap = fitWidth(b.fit, v, co) * 0.001;
    if (gap) {
      add(work, b.fit.id, b.fit.data, gap);
      arms += gap;
      changed = true;
    }
    if (sex === "F" && silhouette) {
      contourBody(work, silhouette / 100);
      changed = true;
    }
    if (sex === "F" && anatomy) {
      sculptAnatomy(work, anatomy / 100);
      changed = true;
    }
    if (sex === "F" && sculptCurves(work, recipe)) changed = true;
    p.set(work);
    if (changed) rotate(n, initN, start, normals(work, b, end), b);
    if (b.soften && v.bust < 500) rollNormals(n, end, b.soften, 0.96 * (1 - smooth((v.bust - 116) / 384)));
    return [arms, legs];
  }
  // Apply the same final displacement as the fitted wardrobe. Reuse the
  // weld groups to keep shading continuous across the body UV islands.
  function volume(strength) {
    if (sex !== "F" || !strength) return;
    normals(p, b, work);
    expandLower(p, strength);
    rotate(n, n, work, normals(p, b, end), b);
  }
  return { shape, volume, springs: slots.length / 2 };
}
