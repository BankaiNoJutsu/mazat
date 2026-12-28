import { ease, clamp, abs, min, max, vec, mix, lift } from "./shape.js";
import { Quaternion } from "three";
// A pressure field in neutral-head space. Adjacent locks receive the
// same displacement even if they end at different heights. This preserves
// the designer's negative spaces and prevents a curl from flipping over
// when an inner edge touches the shoulder first.
function pressure(garment, sign) {
  const { index, width } = garment;
  const depths = sign > 0 ? garment.fore : garment.aft;
  const nx = 47,
    ny = 36,
    step0 = 10;
  const grid = new Float32Array(nx * ny);
  const X = (x) => x / step0 + 23,
    Y = (y) => (y - 1150) / step0;
  function add(x, y, z) {
    if (y > 1429) return;
    const i = index(x, y);
    if (i < 0) return;
    const u = clamp(Math.round(X(x)), 0, nx - 1),
      v = clamp(Math.round(Y(y)), 0, ny - 1);
    let value = 0;
    for (let r = -2; r <= 2; r++)
      for (let c = -2; c <= 2; c++)
        value = max(
          value,
          sign * (depths[i + r * width + c] - z) -
            0.64 * (r * r + c * c) +
            (sign > 0 ? 11 : 12) +
            ease(54, 157, abs(x)) * 6,
        );
    grid[u + nx * v] = max(grid[u + nx * v], min(value, 121) * ease(1434, 1393, y));
  }
  function bake() {
    const field = new Float32Array(nx * ny);
    for (let k = 0; k < grid.length; k++) {
      if (!grid[k]) continue;
      const u = k % nx,
        v = (k / nx) | 0,
        rx = 5.1 + grid[k] * 0.056,
        ry = 6.2 + grid[k] * 0.065;
      for (let i = max(0, Math.floor(u - rx)); i <= min(nx - 1, u + rx); i++)
        for (let j = max(0, Math.floor(v - ry)); j <= min(ny - 1, v + ry); j++) {
          const d = (i - u) ** 2 / (rx * rx) + (j - v) ** 2 / (ry * ry);
          field[i + nx * j] = max(field[i + nx * j], grid[k] * ease(1, 0.012, d));
        }
    }
    const soft = field.slice();
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        let o = i + j * nx;
        soft[o] = 0.52 * field[o] + 0.12 * (field[o + 1] + field[o - 1] + field[o - nx] + field[o + nx]);
      }
    return (x, y) => {
      if (y > 1498) return 0;
      const u = clamp(X(x), 0, nx - 1.001),
        v = clamp(Y(y), 0, ny - 1.001);
      const k = Math.floor(u) + nx * Math.floor(v);
      return (
        sign *
        mix(mix(soft[k], soft[k + 1], u % 1), mix(soft[k + nx], soft[k + nx + 1], u % 1), v % 1) *
        ease(1489, 1430, y)
      );
    };
  }
  return { add, bake };
}
export function weigh(indices, weights, i, frame, x, y, z, updo = false) {
  const { chain, shoulders } = frame;
  const back = z < 0;
  const free = back ? ease(145, 221, -z) : 0;
  const a = back ? ease(1528, 1353 - 52 * free, y) : ease(1510, 1388, y);
  const b = back ? ease(1514, 1345 - 44 * free, y) : ease(1499, 1372, y);
  const c = ease(1310, 1135, y);
  const joint = shoulders?.[x >= 0 ? 1 : 0] ?? -1;
  const w = [1 - a, a * (1 - b), a * b * (1 - c), a * b * c];
  const extra = updo ? 0 : ease(38, 124, abs(x)) * lift(y, 1206, 1364, 1439, 1538) * (back ? 0.156 : 0.053);
  const arm =
    joint < 0
      ? 0
      : ease(18, 146, abs(x)) * lift(y, 1108, 1302, 1358, 1525) * (updo ? 0.38 : back ? 0.224 : 0.402) + extra;
  // The shoulder and lower chest don't need to occupy slots together
  // where their support is small. Keep the dominant four weights.
  if (arm > 0.001) {
    const base = 1 - arm;
    for (let j = 0; j < 4; j++) w[j] *= base;
    w[2] += w[3];
    w[3] = 0;
  }
  let off = i * 4;
  for (let j = 0; j < 4; j++)
    if (w[j] > 0.000001) {
      let k = j;
      while (k > 0 && chain[k] === -1) k--;
      if (off !== i * 4 && indices[off - 1] === chain[k]) weights[off - 1] += w[j];
      else {
        indices[off] = chain[k];
        weights[off++] = w[j];
      }
    }
  if (arm > 0.001) {
    indices[off] = joint;
    weights[off] = arm;
  }
}
export function layWaves(mesh, frame, indices, weights) {
  const { pos: p, normal: n, parts } = mesh,
    rest = p.slice();
  const suit = frame.surface(),
    sides = [pressure(suit, -1), pressure(suit, 1)];
  const bank = new Uint8Array(p.length / 3);
  for (const { start, stride, length } of parts) {
    const end = start + stride * length;
    let count = 0,
      mean = 0;
    for (let i = start; i < end; i += 3)
      if (p[i + 1] < 1.431) {
        count++;
        mean += p[i + 2];
      }
    if (!count) continue;
    const side = mean / count > -0.023 ? 1 : 0;
    for (let i = start; i < end; i += 3) {
      const x = p[i] * 1000,
        y = p[i + 1] * 1000,
        z = p[i + 2] * 1000;
      bank[i / 3] = side;
      if (y >= 1532) continue;
      // The lower surface skims the shoulder. The visible, light-facing
      // crest remains fuller than the fabric-facing lip at the turn.
      const chest = lift(y, 1270, 1354, 1410, 1472);
      const spread = ease(60, 147, abs(x)) * lift(y, 1208, 1328, 1416, 1486);
      const support = ease(56, 129, abs(x));
      const offset = side
        ? -(0.302 * chest + 0.083 * ease(1438, 1327, y)) * z +
          17 * spread +
          7 * support * lift(y, 1270, 1340, 1385, 1440)
        : -spread * (5 + 32 * ease(-180, -65, z)) -
          support *
            (10 * lift(y, 1190, 1278, 1305, 1370) + 18 * lift(y, 1320, 1410, 1440, 1512) * ease(-166, -76, z));
      if (side) p[i] -= 0.009 * spread * Math.sign(x);
      p[i + 2] += 0.001 * offset;
      sides[side].add(x, y, z + offset);
    }
  }
  const fields = sides.map((s) => s.bake()),
    p1 = vec(),
    p2 = vec(),
    q = new Quaternion(),
    v = vec();
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] * 1000,
      y = p[i + 1] * 1000;
    if (y >= 1532) continue;
    p[i + 2] += 0.001 * fields[bank[i / 3]](x, y);
    weigh(indices, weights, i / 3, frame, x, y, p[i + 2] * 1000);
  }
  for (const { start, stride, length } of parts) {
    const end = start + stride * length;
    for (let i = start; i < end; i += 3) {
      if (p[i + 1] > 1.51) continue;
      const a = i - start < stride ? i : i - stride,
        b = i + stride >= end ? i : i + stride;
      p1.fromArray(rest, b).sub(v.fromArray(rest, a));
      p2.fromArray(p, b).sub(v.fromArray(p, a));
      if (min(p1.lengthSq(), p2.lengthSq()) < 1e-10) continue;
      q.setFromUnitVectors(p1.normalize(), p2.normalize());
      v.fromArray(n, i).applyQuaternion(q).normalize().toArray(n, i);
    }
  }
}
export function layEnds(mesh, frame, indices, weights) {
  const p = mesh.pos;
  for (const { start, length, stride, name } of mesh.parts) {
    if (!/^(wave fringe|outer fall|right tendril|left ribbon|right edge|loose side)/.test(name)) continue;
    for (let k = start; k < start + stride * length; k += 3) {
      const x = p[k] * 1000,
        y = p[k + 1] * 1000,
        z = p[k + 2] * 1000;
      if (y > 1532) continue;
      const fall = ease(1493, 1386, y);
      const lift = ease(40, 100, abs(x));
      const disp = fall * (0.005 + 0.017 * lift) * ease(91, 35, z);
      p[k + 2] += disp;
      const i = k / 3;
      weights.fill(0, i * 4, i * 4 + 4);
      indices.fill(0, i * 4, i * 4 + 4);
      weigh(indices, weights, i, frame, x, y, z, true);
    }
  }
}
