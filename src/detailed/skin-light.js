import { stream } from "../fit.js";
import { smooth } from "./fit/warp.js";

// Soft contact and bounced light in the fitted rest pose. Use landmarks
// on the detailed female rig instead of fixed pixel positions on its UVs.
// The directional key and specular response still come from MToon.
const spot = (d, r) => Math.exp(-((d / r) ** 2));
function warmth(x, y, z) {
  const front = smooth(-0.018, 0.05, z);
  const side = smooth(0.16, 0.08, x);
  const neck = 0.19 * spot(y - 1.309, 0.038) * spot(x, 0.056);
  const pit = 0.11 * spot(y - 1.164, 0.048) * spot(x - 0.15, 0.047);
  const rib = 0.094 * spot(y - 1.067, 0.039) * side * front;
  const flank = 0.072 * spot(y - 0.985, 0.081) * spot(x - 0.074 - (0.985 - y) * 0.24, 0.021);
  const stomach = 0.034 * spot(y - 0.973, 0.067) * (spot(x, 0.012) - spot(x - 0.035, 0.022));
  const thigh = 0.16 * spot(y - 0.749, 0.124) * smooth(0.073, 0.003, x);
  const knee = 0.073 * spot(y - 0.463, 0.046) * spot(x - 0.09, 0.049);
  const shin = 0.033 * spot(y - 0.32, 0.116) * spot(x - 0.091, 0.027);
  const leg = 0.049 * spot(y - 0.639, 0.1) * spot(x - 0.111, 0.041);
  return neck + pit + rib + front * (flank + stomach - leg) + thigh + knee - shin;
}

export function bodyLight(model, prim, image, strength) {
  const { width, height, channels, data } = image;
  const p = stream(model, prim.attributes.POSITION), uv = stream(model, prim.attributes.TEXCOORD_0);
  const triangles = stream(model, prim.indices);
  const weights = new Float32Array(p.length / 3);
  for (let i = 0; i < weights.length; i++)
    weights[i] = strength * warmth(Math.abs(p[3 * i]), p[3 * i + 1], p[3 * i + 2]);
  // Interpolate once per texel. Adjacent triangles can share a pixel along
  // a seam or overlap on a mirrored island. Never compound their shadows.
  const mask = new Int8Array(width * height);
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i], b = triangles[i + 1], c = triangles[i + 2];
    if (Math.max(Math.abs(weights[a]), Math.abs(weights[b]), Math.abs(weights[c])) < 0.002) continue;
    const x = uv[2 * a] * width - 0.5, y = uv[2 * a + 1] * height - 0.5;
    const u = (uv[2 * b] - uv[2 * a]) * width, v = (uv[2 * b + 1] - uv[2 * a + 1]) * height;
    const s = (uv[2 * c] - uv[2 * a]) * width, t = (uv[2 * c + 1] - uv[2 * a + 1]) * height;
    const det = u * t - v * s;
    if (Math.abs(det) < 1e-6) continue;
    const left = Math.max(0, Math.ceil(x + Math.min(0, u, s))), right = Math.min(width - 1, x + Math.max(0, u, s));
    const top = Math.max(0, Math.ceil(y + Math.min(0, v, t))), bottom = Math.min(height - 1, y + Math.max(0, v, t));
    for (let j = top; j <= bottom; j++)
      for (let k = left; k <= right; k++) {
        const m = ((k - x) * t - (j - y) * s) / det, n = ((j - y) * u - (k - x) * v) / det;
        if (m < -0.0001 || n < -0.0001 || m + n > 1.0001) continue;
        mask[j * width + k] = Math.round(512 * ((1 - m - n) * weights[a] + m * weights[b] + n * weights[c]));
      }
  }
  for (let i = 0; i < mask.length; i++) {
    const k = channels * i;
    if (!mask[i] || data[k] <= data[k + 2]) continue;
    const amount = mask[i] / 512;
    for (let c = 0; c < 3; c++) {
      const base = data[k + c];
      const delta = amount > 0 ? base * [0.57, 1.13, 1][c] : 255 - 0.48 * base;
      data[k + c] = Math.min(255, Math.round(base - amount * delta));
    }
  }
}
