import { fade, clamp } from "./curves.js";
import { stream } from "../../../fit.js";
import { image } from "./ink.js";
// Local, shallow occlusion on the forehead from this specific silhouette.
// Coordinates are in the bind pose, all terms scale with the fitted head.
// Do not cast onto eyes, lips, brows or the makeup decal materials.
const SIZE = 412,
  WORLD = 1700,
  Y = 1.421;
function project(mesh, { scale, delta }) {
  const { pos, index } = mesh,
    n = pos.length / 3;
  const depth = new Float32Array(SIZE * SIZE);
  const X = new Float32Array(n),
    H = new Float32Array(n),
    Z = new Float32Array(n);
  const inv = 1 / scale;
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    const x = (pos[j] - delta[0]) * inv,
      y = (pos[j + 1] - delta[1]) * inv,
      z = (pos[j + 2] - delta[2]) * inv;
    X[i] = (x - 0.048 * z) * WORLD + SIZE / 2;
    H[i] = (y - 0.353 * z - Y) * WORLD;
    Z[i] = z;
  }
  for (let k = 0; k < index.length; k += 3) {
    const i = index[k],
      j = index[k + 1],
      l = index[k + 2];
    if (Math.max(Z[i], Z[j], Z[l]) < 0.013) continue;
    const ax = X[i],
      ay = H[i],
      dx = X[j] - ax,
      dy = H[j] - ay,
      ex = X[l] - ax,
      ey = H[l] - ay,
      det = dx * ey - dy * ex;
    if (det < 0.015) continue;
    const left = Math.max(0, Math.ceil(Math.min(ax, X[j], X[l]))),
      right = Math.min(SIZE - 1, Math.floor(Math.max(ax, X[j], X[l])));
    const low = Math.max(0, Math.ceil(Math.min(ay, H[j], H[l]))),
      high = Math.min(SIZE - 1, Math.floor(Math.max(ay, H[j], H[l])));
    const a = Z[i],
      b = Z[j] - a,
      c = Z[l] - a;
    for (let y = low; y <= high; y++) {
      const v = y - ay;
      for (let x = left; x <= right; x++) {
        const f = (x - ax) * ey - v * ex,
          g = dx * v - dy * (x - ax);
        if (f < 0 || g < 0 || f + g > det) continue;
        const zz = a + (b * f + c * g) / det;
        if (zz > depth[x + SIZE * y]) depth[x + SIZE * y] = zz;
      }
    }
  }
  return depth;
}
export function facePicture(model) {
  const d = model.doc,
    material = d.materials.findIndex((m) => /_Face_\d+_SKIN/i.test(m.name));
  if (material < 0) return;
  const q = d.meshes.flatMap((m) => m.primitives).find((p) => p.material === material);
  const t = d.materials[material].pbrMetallicRoughness?.baseColorTexture?.index;
  if (t == null || !q) return;
  const view = d.bufferViews[d.images[d.textures[t].source].bufferView];
  return { material, q, bytes: model.binary.subarray(view.byteOffset, view.byteOffset + view.byteLength) };
}
export function imprint(model, frame, mesh, face, strength = 1) {
  if (!face) return;
  const { q } = face;
  const source = face.pic || image(face.bytes);
  if (!mesh || !strength) return source;
  const { width, height } = source;
  const pic = { width, height, channels: 4, data: source.data.slice() };
  const xyz = stream(model, q.attributes.POSITION),
    uv = stream(model, q.attributes.TEXCOORD_0),
    idx = stream(model, q.indices);
  const z = project(mesh, frame);
  const mask = new Uint8Array(width * height);
  const w = width,
    h = height,
    inv = 1 / frame.scale;
  const x0 = frame.delta[0],
    y0 = frame.delta[1],
    z0 = frame.delta[2];
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k],
      b = idx[k + 1],
      c = idx[k + 2];
    if (Math.max(xyz[3 * a + 1], xyz[3 * b + 1], xyz[3 * c + 1]) < y0 + 1.465 * frame.scale) continue;
    if (Math.max(xyz[3 * a + 2], xyz[3 * b + 2], xyz[3 * c + 2]) < z0 + 0.012 * frame.scale) continue;
    const u = uv[2 * a] * w - 0.5,
      v = uv[2 * a + 1] * h - 0.5;
    const du = uv[2 * b] * w - u - 0.5,
      dv = uv[2 * b + 1] * h - v - 0.5,
      eu = uv[2 * c] * w - u - 0.5,
      ev = uv[2 * c + 1] * h - v - 0.5;
    const det = du * ev - dv * eu;
    if (Math.abs(det) < 0.001) continue;
    const xlo = Math.max(0, Math.ceil(u + Math.min(0, du, eu))),
      xhi = Math.min(w - 1, Math.floor(u + Math.max(0, du, eu)));
    const ylo = Math.max(0, Math.ceil(v + Math.min(0, dv, ev))),
      yhi = Math.min(h - 1, Math.floor(v + Math.max(0, dv, ev)));
    const x = (xyz[3 * a] - x0) * inv,
      y = (xyz[3 * a + 1] - y0) * inv,
      d = (xyz[3 * a + 2] - z0) * inv;
    const bx = (xyz[3 * b] - xyz[3 * a]) * inv,
      by = (xyz[3 * b + 1] - xyz[3 * a + 1]) * inv,
      bz = (xyz[3 * b + 2] - xyz[3 * a + 2]) * inv;
    const cx = (xyz[3 * c] - xyz[3 * a]) * inv,
      cy = (xyz[3 * c + 1] - xyz[3 * a + 1]) * inv,
      cz = (xyz[3 * c + 2] - xyz[3 * a + 2]) * inv;
    for (let j = ylo; j <= yhi; j++)
      for (let i = xlo; i <= xhi; i++) {
        const s = ((i - u) * ev - (j - v) * eu) / det,
          t = ((j - v) * du - (i - u) * dv) / det;
        if (s < -0.0001 || t < -0.0001 || s + t > 1.0001) continue;
        const X = x + bx * s + cx * t,
          H = y + by * s + cy * t,
          D = d + bz * s + cz * t;
        if (D < 0.012 || H < 1.465) continue;
        const a = (X - 0.048 * D) * WORLD + SIZE / 2,
          b = (H - 0.353 * D - Y) * WORLD;
        if (a < 2 || a >= SIZE - 2 || b < 2 || b >= SIZE - 2) continue;
        const fx = a | 0,
          fy = b | 0,
          l = a - fx,
          r = b - fy,
          o = fy * SIZE + fx;
        const e = D + 0.0006;
        const m =
          (1 - r) * ((1 - l) * (z[o] > e) + l * (z[o + 1] > e)) +
          r * ((1 - l) * (z[o + SIZE] > e) + l * (z[o + SIZE + 1] > e));
        const shelter = fade(1.465, 1.537, H) * fade(0.012, 0.041, D);
        const tone = m * shelter;
        mask[j * w + i] = 255 * clamp(tone);
      }
  }
  const data = pic.data;
  for (let i = w + 1; i < mask.length - w - 1; i++) {
    const weight = (mask[i] * 4 + mask[i - 1] + mask[i + 1] + mask[i - w] + mask[i + w]) * (strength / (8 * 255));
    if (!weight) continue;
    data[4 * i] = Math.round(data[4 * i] * (1 - 0.1 * weight));
    data[4 * i + 1] = Math.round(data[4 * i + 1] * (1 - 0.188 * weight));
    data[4 * i + 2] = Math.round(data[4 * i + 2] * (1 - 0.142 * weight));
  }
  return pic;
}
