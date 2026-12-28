import { smooth } from "./warp.js";

// Broad phase in the bind pose. Index the skin by its dominant outward axis
// to test the *interior* of a panel, including panels made of large triangles.
// A single displacement field carries seams, trim, embroidery and patches.
const W = 84,
  H = 88,
  D = 32,
  R = W * H * D;
const cell = (x, y, z, k) => ((42 + x * k) | 0) + W * (((2 + y * k) | 0) + H * ((15 + z * k) | 0));
function grid(s, skin) {
  const head = new Int32Array(R),
    k = 1 / (0.023 * (s === "F" ? 1 : 7 / 6));
  const src = skin.grid,
    { POSITION: p, NORMAL: n } = skin;
  const next = new Int32Array(p.length / 3);
  const max = s === "F" ? 1.325 : 1.56;
  for (let i = 0; i < src.visible.length + src.links.length / 2; i++) {
    const j = i < src.visible.length ? src.visible[i] : src.pos.length / 3 + i - src.visible.length,
      a = j * 3;
    const x = p[a],
      y = p[a + 1],
      z = p[a + 2];
    if (y > max || y < 0.075) continue;
    const h = cell(x, y, z, k);
    next[j] = head[h];
    head[h] = j + 1;
  }
  return { head, k, p, n, next };
}
const eligible = new Set([
  "Tops",
  "Bottoms",
  "InnerTop",
  "Onepiece",
  "Outerwear",
  "AccessoryBack",
  "AccessoryWaist",
  "AccessoryBand",
  "AccessoryShoulder",
  "AccessorySide",
  "AccessoryLeg",
  "AccessoryNeck",
]);
function contacts(g, part, pos, F, scale, pass, splat) {
  const { head, k, p, n, next } = g;
  const src = part.src,
    tri = src.t;
  const rigid = part.rigid;
  const upper = part.slot === "Tops" || part.slot === "Onepiece" || part.slot === "InnerTop";
  const special = part.slot === "Outerwear" || part.slot === "AccessoryBack";
  const yMin = 0.091 * scale,
    yMax = 1.325 * scale;
  const reach = 0.016 * scale;
  for (let i = 0; i < tri.length; i += 3) {
    const a = tri[i] * 3,
      b = tri[i + 1] * 3,
      c = tri[i + 2] * 3;
    const x = pos[a],
      y = pos[a + 1],
      z = pos[a + 2];
    if (y < yMin || y > yMax || Math.abs(x) > 0.615 * scale || Math.abs(z) > 0.222 * scale) continue;
    if (rigid?.some(([start, end]) => tri[i] >= start && tri[i] < end)) continue;
    const bx = pos[b],
      by = pos[b + 1],
      bz = pos[b + 2],
      cx = pos[c],
      cy = pos[c + 1],
      cz = pos[c + 2];
    const dx = bx - x,
      dy = by - y,
      dz = bz - z,
      ex = cx - x,
      ey = cy - y,
      ez = cz - z;
    let nx = dy * ez - dz * ey,
      ny = dz * ex - dx * ez,
      nz = dx * ey - dy * ex;
    const area = nx * nx + ny * ny + nz * nz;
    if (area < 1e-13) continue;
    const inv = 1 / Math.sqrt(area);
    nx *= inv;
    ny *= inv;
    nz *= inv;
    // Do not react to the inner facing of a cuff or the stitched reverse.
    if (nx * src.NORMAL[a] + ny * src.NORMAL[a + 1] + nz * src.NORMAL[a + 2] < -0.3) continue;
    const XX = dx * dx + dy * dy + dz * dz,
      XY = dx * ex + dy * ey + dz * ez,
      YY = ex * ex + ey * ey + ez * ez;
    const u = (x + bx + cx) / (3 * scale),
      v = (y + by + cy) / (3 * scale),
      w = (z + bz + cz) / (3 * scale);
    const chest =
      smooth(0.02, 0.11, w) * smooth(1, 1.085, v) * smooth(1.275, 1.18, v) * smooth(0.186, 0.118, Math.abs(u));
    const around = smooth(0.55, 0.86, v) * smooth(1.265, 1.2, v);
    const margin =
      scale *
      ((upper ? 0.0029 : 0.0021) +
        (upper ? 0.0009 : 0.0005) * around +
        (special ? 0.0012 : 0) +
        (F ? 0.0024 : 0.0013) * chest);
    const limit = scale * (0.01 + 0.005 * chest);
    const minX = (42 + (Math.min(x, bx, cx) - reach) * k) | 0,
      maxX = (42 + (Math.max(x, bx, cx) + reach) * k) | 0;
    const minY = (2 + (Math.min(y, by, cy) - reach) * k) | 0,
      maxY = (2 + (Math.max(y, by, cy) + reach) * k) | 0;
    const minZ = (15 + (Math.min(z, bz, cz) - reach) * k) | 0,
      maxZ = (15 + (Math.max(z, bz, cz) + reach) * k) | 0;
    let side = 1,
      need = 0,
      px = 0,
      py = 0,
      pz = 0;
    for (let iz = minZ; iz <= maxZ; iz++)
      for (let iy = minY; iy <= maxY; iy++)
        for (let ix = minX; ix <= maxX; ix++) {
          for (let s0 = head[ix + W * (iy + H * iz)] - 1; s0 >= 0; s0 = next[s0] - 1) {
            const q = s0 * 3;
            const u = p[q] - x,
              v = p[q + 1] - y,
              w = p[q + 2] - z;
            // Legacy fabric panels use both winding conventions in the same library.
            const alignment = nx * n[q] + ny * n[q + 1] + nz * n[q + 2];
            if (Math.abs(alignment) < 0.48) continue;
            const dir = alignment > 0 ? 1 : -1;
            const r = dir * (nx * u + ny * v + nz * w);
            if (r + margin < need || r > limit) continue;
            const du = u * dx + v * dy + w * dz,
              dv = u * ex + v * ey + w * ez;
            const alpha = (du * YY - dv * XY) / area;
            if (alpha < -0.065 || alpha > 1.065) continue;
            const beta = (dv * XX - du * XY) / area;
            if (beta < -0.065 || alpha + beta > 1.065) continue;
            need = r + margin;
            side = dir;
            px = p[q] - r * nx * dir;
            py = p[q + 1] - r * ny * dir;
            pz = p[q + 2] - r * nz * dir;
          }
        }
    if (need < 0.00005) continue;
    nx *= side;
    ny *= side;
    nz *= side;
    const force = Math.min(need, scale * (0.006 + chest * 0.004));
    splat(px, py, pz, nx, ny, nz, force);
    // Protect the surrounding triangle edges against interpolation error.
    if (Math.max(XX, YY) > 0.00035) {
      splat(x, y, z, nx, ny, nz, force * 0.88);
      splat(bx, by, bz, nx, ny, nz, force * 0.88);
      splat(cx, cy, cz, nx, ny, nz, force * 0.88);
    }
  }
}
function press(s, skin, parts, pieces) {
  const F = s === "F",
    scale = F ? 1 : 7 / 6;
  const check = parts
    .map((part, i) => (part.mesh === 1 && part.src && eligible.has(part.slot) ? i : -1))
    .filter((i) => i >= 0);
  if (!check.length) return;
  const { g, splat, offset, start, size } = makePress(s, skin, scale);
  const shift = [0, 0, 0];
  for (let pass = 0; pass < 3; pass++) {
    start();
    for (const i of check) contacts(g, parts[i], pieces[i].POSITION, F, scale, pass, splat);
    if (!size()) break;
    for (const i of check) {
      const p = pieces[i].POSITION;
      const fixed = parts[i].rigid || [];
      for (let k = 0; k < p.length; k += 3) {
        const x = p[k],
          y = p[k + 1],
          z = p[k + 2];
        offset(x, y, z, shift);
        p[k] += shift[0];
        p[k + 1] += shift[1];
        p[k + 2] += shift[2];
      }
      // Carry all rigid nodes by the displacement of their centre.
      for (const [a, b] of fixed) {
        let dx = 0,
          dy = 0,
          dz = 0;
        const base = parts[i].src.POSITION;
        for (let l = a * 3; l < b * 3; l += 3) {
          dx += p[l] - base[l];
          dy += p[l + 1] - base[l + 1];
          dz += p[l + 2] - base[l + 2];
        }
        dx /= b - a;
        dy /= b - a;
        dz /= b - a;
        for (let l = a * 3; l < b * 3; l += 3) {
          p[l] = base[l] + dx;
          p[l + 1] = base[l + 1] + dy;
          p[l + 2] = base[l + 2] + dz;
        }
      }
    }
  }
}
const SX = 58,
  SY = 65,
  SZ = 24,
  L = SX * SY * SZ;
// Scratch storage is reset at every solve, including a change of character.
const values = new Float32Array(4 * L),
  touched = new Uint32Array(L);
function makePress(s, skin, scale) {
  const g = grid(s, skin);
  const k = 1 / (0.024 * scale);
  let count = 0;
  function start() {
    for (let i = 0; i < count; i++) {
      const j = touched[i];
      values[j] = 0;
      values[j + 1] = 0;
      values[j + 2] = 0;
      values[j + 3] = 0;
    }
    count = 0;
  }
  values.fill(0);
  function splat(x, y, z, nx, ny, nz, amplitude) {
    const xx = x * k + 29,
      yy = y * k + 2,
      zz = z * k + 12;
    const a = Math.round(xx),
      b = Math.round(yy),
      c = Math.round(zz);
    const radius = y / scale > 1.008 && y / scale < 1.252 && z > 0.066 && Math.abs(x) < 0.146 * scale ? 3.48 : 2.62;
    const range = radius > 3 ? 3 : 2;
    for (let iz = c - range; iz <= c + range; iz++)
      for (let iy = b - range; iy <= b + range; iy++)
        for (let ix = a - range; ix <= a + range; ix++) {
          if (ix < 0 || ix >= SX || iy < 0 || iy >= SY || iz < 0 || iz >= SZ) continue;
          const r = 1 - ((xx - ix) ** 2 + (yy - iy) ** 2 + (zz - iz) ** 2) / (radius * radius);
          if (r <= 0) continue;
          const i = 4 * (ix + SX * (iy + SY * iz)),
            f = amplitude * r * r;
          if (f <= values[i + 3]) continue;
          if (!values[i + 3]) touched[count++] = i;
          values[i] = nx * f;
          values[i + 1] = ny * f;
          values[i + 2] = nz * f;
          values[i + 3] = f;
        }
  }
  function offset(x, y, z, out) {
    const X = x * k + 29,
      Y = y * k + 2,
      Z = z * k + 12;
    const a = X | 0,
      b = Y | 0,
      c = Z | 0;
    if (X < 0 || Y < 0 || Z < 0 || a >= SX - 1 || b >= SY - 1 || c >= SZ - 1) {
      out[0] = out[1] = out[2] = 0;
      return;
    }
    const xx = X - a,
      yy = Y - b,
      zz = Z - c;
    let dx = 0,
      dy = 0,
      dz = 0;
    for (let l = 0; l < 2; l++)
      for (let m = 0; m < 2; m++)
        for (let n = 0; n < 2; n++) {
          const i = 4 * (a + l + SX * (b + m + SY * (c + n)));
          const w = (l ? xx : 1 - xx) * (m ? yy : 1 - yy) * (n ? zz : 1 - zz);
          dx += w * values[i];
          dy += w * values[i + 1];
          dz += w * values[i + 2];
        }
    out[0] = dx;
    out[1] = dy;
    out[2] = dz;
  }
  return { g, splat, offset, start, size: () => count };
}
export { press };
