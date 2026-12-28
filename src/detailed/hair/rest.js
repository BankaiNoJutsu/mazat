import { ease, clamp, abs, min, max, vec, mix, lift } from "./shape.js";
import { Quaternion } from "three";
// A pressure field in neutral-head space. Adjacent locks receive the
// same displacement even if they end at different heights. This preserves
// the designer's negative spaces and prevents a curl from flipping over
// when an inner edge touches the shoulder first.
function pressure(garment, sign) {
  const { index, width, step } = garment;
  const depths = sign > 0 ? garment.fore : garment.aft;
  const nx = 61,
    ny = 89,
    step0 = 10;
  const grid = new Float32Array(nx * ny);
  const X = (x) => x / step0 + 30,
    Y = (y) => (y - 620) / step0;
  function add(x, y, z) {
    if (y > 1429 || y < 623) return;
    // Long bunches reach the edge of the torso map at full volume. Sample
    // the last complete neighbourhood and extend its pressure to the ends.
    const i = index(clamp(x, -300 + 2 * step, 300 - 2 * step), y);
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
            (sign > 0 ? 9 : 12) +
            ease(54, 157, abs(x)) * 6,
        );
    grid[u + nx * v] = max(grid[u + nx * v], min(value, 212 + 68 * ease(1090, 839, y)) * ease(1434, 1393, y));
  }
  function bake() {
    const field = new Float32Array(nx * ny);
    for (let k = 0; k < grid.length; k++) {
      if (!grid[k]) continue;
      const u = k % nx,
        v = (k / nx) | 0,
        rx = sign > 0 ? 4.5 + grid[k] * 0.042 : 5.1 + grid[k] * 0.056,
        ry = sign > 0 ? 4.9 + grid[k] * 0.047 : 6.2 + grid[k] * 0.065;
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
      if (y > 1498 || y < 618) return 0;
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
function weigh(indices, weights, i, frame, x, y, z) {
  const { chain, shoulders } = frame;
  const back = z < 0;
  const free = back ? ease(145, 221, -z) : 0;
  const a = back ? ease(1530, 1334 - 30 * free, y) : ease(1529, 1359, y);
  const b = back ? ease(1520, 1320 - 28 * free, y) : ease(1517, 1342, y);
  // Finish the shoulder blend before handing off to the spine. Two torso
  // influences leave room for both of their spring joints in a four-weight
  // skin. Even a nearly zero shoulder weight could otherwise pin a row.
  const c = ease(1276, 1095, y),
    d = ease(1095, 944, y),
    e = ease(944, 780, y);
  const joint = shoulders?.[x >= 0 ? 1 : 0] ?? -1;
  const w = [1 - a, a * (1 - b), a * b * (1 - c), a * b * c * (1 - d), a * b * c * d * (1 - e), a * b * c * d * e];
  const extra = ease(8, 160, abs(x)) * lift(y, 1160, 1360, 1419, 1531) * (back ? 0.15 : 0.065);
  const seated = ease(8, 158, abs(x)) * lift(y, 1086, 1302, 1358, 1531) * (back ? 0.193 : 0.368) + extra;
  // Gather the layer tucked behind each ear toward its own raised
  // shoulder. Keep the ends and the front of the fringe independent.
  const tuck = 0.145 * ease(12, 105, abs(x)) * lift(y, 1310, 1424, 1458, 1531) * ease(70, -53, z);
  const arm = joint < 0 ? 0 : mix(seated, 1, tuck) * (back ? ease(1190, 1232, y) : 1);
  // A shoulder share must never switch off the chest. At the ends the
  // skull/neck fade is already complete, leaving a joint slot free. This
  // keeps the influence continuous across the entire width of each curl.
  if (arm > 0) for (let j = 0; j < 6; j++) w[j] *= 1 - arm;
  let off = i * 4;
  for (let j = 0; j < 6; j++)
    if (w[j] > 0) {
      let k = j;
      while (k > 0 && chain[k] === -1) k--;
      if (off !== i * 4 && indices[off - 1] === chain[k]) weights[off - 1] += w[j];
      else if (off - i * 4 >= (arm > 0 ? 3 : 4)) weights[off - 1] += w[j];
      else {
        indices[off] = chain[k];
        weights[off++] = w[j];
      }
    }
  if (arm > 0) {
    indices[off] = joint;
    weights[off] = arm;
  }
}
export function laySilk(mesh, frame, indices, weights) {
  const { pos: p, normal: n, parts } = mesh,
    rest = p.slice();
  const suit = frame.surface(),
    sides = [pressure(suit, -1), pressure(suit, 1)];
  const bank = new Uint8Array(p.length / 3);
  for (const { start, stride, length, name, ink } of parts) {
    const end = start + stride * length;
    if (name.startsWith("nape ")) {
      bank.fill(2, start / 3, end / 3);
      // The bottom of the liner can become the longest layer when the
      // visible pigtails are shortened. It needs its own collar sample.
      for (let i = start; i < end; i += 3) {
        if (p[i + 1] < 1.4 && p[i + 2] < -0.109) sides[0].add(p[i] * 1000, p[i + 1] * 1000, p[i + 2] * 1000);
      }
      continue;
    }
    if (ink.place === "head" || ink.pivot || ink.static) {
      bank.fill(3, start / 3, end / 3);
      continue;
    }
    let count = 0,
      mean = 0;
    for (let i = start; i < end; i += 3)
      if (p[i + 1] < 1.431) {
        count++;
        mean += p[i + 2];
      }
    if (!count) continue;
    const side = ink.place === "back" ? 0 : ink.place === "front" ? 1 : mean / count > -0.023 ? 1 : 0;
    for (let i = start; i < end; i += 3) {
      const x = p[i] * 1000,
        y = p[i + 1] * 1000,
        z = p[i + 2] * 1000;
      bank[i / 3] = side;
      if (y >= 1532) continue;
      sides[side].add(x, y, z);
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
    if (bank[i / 3] === 3) continue;
    if (bank[i / 3] === 2) {
      const f = ease(-72, -127, p[i + 2] * 1000) * ease(1455, 1383, y);
      p[i + 2] += 0.001 * fields[0](x, y) * f;
      const off = (i / 3) * 4;
      indices[off + 1] = frame.chain[1] < 0 ? frame.joint : frame.chain[1];
      weights[off] = 1 - 0.65 * f;
      weights[off + 1] = 0.65 * f;
      continue;
    }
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
