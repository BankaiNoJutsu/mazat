// Sample reflectance in bind space, then rasterize it into each cut's own
// unwrapped coordinates. The ribbon can bend with hair and head movement.
// Only the mask is static. The bright lobe and rim use MToon's view normals.
import { encode } from "fast-png";
import { stream } from "../fit.js";
const clamp = (x) => Math.max(0, Math.min(1, x));
function ramp(l, h, x) {
  const t = clamp((x - l) / (h - l));
  return t * t * (3 - 2 * t);
}
function gleam(x, y, z) {
  const a = Math.atan2(x, z);
  const large = Math.sin(a * 8 + 0.8 * Math.sin(a * 4 + 1));
  const small =
    Math.asin(0.98 * Math.sin(39 * a + 1.7 * Math.cos(6 * a))) / 1.28;
  const plane =
    0.107 - 0.019 * Math.sin(a) ** 2 + 0.0031 * large + 0.0018 * small;
  const d = y - plane;
  const width = 0.0051 + 0.0023 * large + 0.0024 * small;
  const notch = Math.cos(a * 16 + 0.3) * 0.5 + 0.5;
  const g = ramp(width + 0.00088, width - 0.00088, Math.abs(d));
  const spark =
    ramp(0.0023, 0.0005, Math.abs(d - 0.009)) *
    Math.max(0, Math.sin(13 * a)) ** 4;
  const halo = Math.exp(-((d / 0.012) ** 2));
  const crown = (0.022 + 0.622 * ramp(0.113, 0.15, y)) * (0.94 + 0.06 * small);
  const lobes =
    0.11 + 0.89 * (0.5 + 0.5 * Math.cos(3 * a - 0.94 + 0.3 * large)) ** 1.68;
  return clamp(
    crown +
      ((0.945 * g + 0.074 * halo) * (0.63 + 0.37 * notch) + 0.49 * spark) *
        lobes,
  );
}
function pivot(d) {
  const pos = [0, 0, 0];
  for (
    let i = d.extensions.VRMC_vrm.humanoid.humanBones.head.node;
    i !== -1;

  ) {
    const t = d.nodes[i].translation;
    if (t) for (let j = 0; j < 3; j++) pos[j] += t[j];
    i = d.nodes.findIndex((node) => node.children?.includes(i));
  }
  return pos;
}
export function reflect(model, prims) {
  const d = model.doc;
  const [cx, cy, cz] = pivot(d);
  const face = d.meshes
    .flatMap((m) => m.primitives)
    .find((p) => /_Face_.*_SKIN/.test(d.materials[p.material]?.name));
  const scale = d.accessors[face.attributes.POSITION].max[0] / 0.0971;
  const size = 768,
    data = new Uint8Array(size * size);
  for (const p of prims) {
    const uv = stream(model, p.attributes.TEXCOORD_0);
    const I = stream(model, p.indices),
      P = stream(model, p.attributes.POSITION);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i],
        b1 = I[i + 1],
        c = I[i + 2];
      const x = uv[a * 2] * size - 0.5,
        y = uv[a * 2 + 1] * size - 0.5;
      const x1 = uv[2 * b1] * size - 0.5,
        y1 = uv[2 * b1 + 1] * size - 0.5;
      const x2 = uv[2 * c] * size - 0.5,
        y2 = uv[2 * c + 1] * size - 0.5;
      const dx = x1 - x,
        dy = y1 - y,
        s = x2 - x,
        t = y2 - y;
      const det = dx * t - dy * s;
      if (Math.abs(det) < 1e-7) continue;
      const r = 1 / det;
      const l = Math.max(0, Math.ceil(Math.min(x, x1, x2))),
        h = Math.min(size - 1, Math.max(x, x1, x2));
      const lo = Math.max(0, Math.ceil(Math.min(y, y1, y2))),
        hi = Math.min(size - 1, Math.max(y, y1, y2));
      for (let j = lo; j <= hi; j++)
        for (let k = l; k <= h; k++) {
          const p = ((k - x) * t - (j - y) * s) * r,
            q = ((j - y) * dx - (k - x) * dy) * r;
          if (p < -0.0001 || q < -0.0001 || p + q > 1.0001) continue;
          const u = 1 - p - q;
          const i0 = a * 3,
            i1 = b1 * 3,
            i2 = c * 3;
          const ax = (P[i0] * u + P[i1] * p + P[i2] * q - cx) / scale;
          const ay =
            (P[i0 + 1] * u + P[i1 + 1] * p + P[i2 + 1] * q - cy) / scale;
          const az =
            (P[i0 + 2] * u + P[i1 + 2] * p + P[i2 + 2] * q - cz) / scale;
          const v = gleam(ax, ay, az);
          data[j * size + k] = Math.round(
            (1.055 * v ** (1 / 2.4) - 0.055) * 255,
          );
        }
    }
  }
  for (let pass = 0; pass < 3; pass++) {
    const old = data.slice();
    for (let i = 0; i < data.length; i++)
      if (!old[i]) {
        data[i] =
          old[i - size] || old[i + size] || old[i - 1] || old[i + 1] || 0;
      }
  }
  for (let i = 0; i < data.length; i++) if (!data[i]) data[i] = 98;
  return encode({ width: size, height: size, channels: 1, depth: 8, data });
}
