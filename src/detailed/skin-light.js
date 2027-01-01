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

// The illustrated finish has a fixed, warm secondary light under the
// moving MToon key. Interpolate the field first, then cut the shadow
// boundary per texel so its shape stays smooth on low-density areas.
function planes(x, y, z, nx, ny, nz) {
  const leg = smooth(0.49, 0.67, y) * smooth(0.94, 0.79, y);
  const thigh = smooth(0.084, 0.012, Math.abs(x)) * leg;
  // Keep the back open to bounced light when the camera turns around.
  const face = 0.184 * nx + 0.48 * ny + 0.66 * Math.abs(nz) + 0.05;
  const front = smooth(-0.02, 0.045, z);
  return 0.5 * face + 0.42 - 0.18 * thigh -
    front * 0.12 * spot(y - 1.064, 0.036);
}

// Model the oblique and quadriceps planes with soft reflected light.
// Use the fitted normals so the accents follow the sides as width changes.
function contourLight(x, y, z, nx, nz, contours) {
  const { waistTaper = 0, hipCurve = 0, gluteLift = 0, thighSweep = 0 } = contours;
  if (y <= 0.516 || y >= 1.11) return 0;
  const lateral = Math.sign(x) * nx;
  const front = smooth(0.12, 0.85, nz);
  const side = spot(lateral - 0.63, 0.27);
  const waist = waistTaper * spot(y - 0.996, 0.061) * front *
    (0.071 * side - 0.034 * spot(Math.abs(x) - 0.035, 0.024));
  const crest = hipCurve * front * side * spot(y - 0.937 + 0.36 * Math.abs(x), 0.026);
  const fold = gluteLift * smooth(-0.018, -0.1, z) * spot(y - 0.737 - 0.16 * (Math.abs(x) - 0.083), 0.036);
  const thigh = thighSweep * front * spot(y - 0.656 - 0.048 * lateral, 0.091);
  const quad = 0.094 * side - 0.06 * spot(lateral - 0.16, 0.28);
  return (waist - 0.047 * crest + 0.105 * fold + thigh * quad) * 0.01;
}

// Spread color beyond UV boundaries to avoid bright stitches between
// the thigh islands once the texture is minified by a player.
function padIslands(key, mask, width) {
  const row = new Uint8Array(key.length);
  for (let pass = 0; pass < 4; pass++) {
    row.set(key);
    for (let i = width; i < key.length - width; i++) {
      if (row[i]) continue;
      const source = row[i - width] ? i - width : row[i + width] ? i + width :
        i % width && row[i - 1] ? i - 1 : (i + 1) % width && row[i + 1] ? i + 1 : -1;
      if (source >= 0) {
        key[i] = row[source];
        mask[i] = mask[source];
      }
    }
  }
}

export function bodyLight(model, prim, image, strength, illustration = 0, contours) {
  const { width, height, channels, data } = image;
  const p = stream(model, prim.attributes.POSITION), uv = stream(model, prim.attributes.TEXCOORD_0);
  const triangles = stream(model, prim.indices);
  const weights = new Float32Array(p.length / 3);
  const light = illustration && new Float32Array(weights.length);
  const normals = illustration && stream(model, prim.attributes.NORMAL);
  for (let i = 0; i < weights.length; i++) {
    const j = 3 * i, x = p[j], y = p[j + 1], z = p[j + 2];
    weights[i] = strength * warmth(Math.abs(x), y, z);
    if (light) {
      const elbow = spot(Math.abs(x) - 0.365, 0.058) * spot(y - 1.202, 0.074);
      const fingers = smooth(0.543, 0.65, Math.abs(x));
      weights[i] += illustration * (0.073 * elbow + 0.066 * fingers);
      if (contours)
        weights[i] += illustration * contourLight(x, y, z, normals[j], normals[j + 2], contours);
      light[i] = planes(x, y, z, normals[j], normals[j + 1], normals[j + 2]);
    }
  }
  // Interpolate once per texel. Adjacent triangles can share a pixel along
  // a seam or overlap on a mirrored island. Never compound their shadows.
  const mask = new Int8Array(width * height);
  const key = illustration && new Uint8Array(mask.length);
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i], b = triangles[i + 1], c = triangles[i + 2];
    if (!light && Math.max(Math.abs(weights[a]), Math.abs(weights[b]), Math.abs(weights[c])) < 0.002) continue;
    const neck = key && Math.max(p[3 * a + 1], p[3 * b + 1], p[3 * c + 1]) > 1.24;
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
        const pixel = j * width + k;
        mask[pixel] = Math.round(512 * ((1 - m - n) * weights[a] + m * weights[b] + n * weights[c]));
        if (key) {
          let value = (1 - m - n) * light[a] + m * light[b] + n * light[c];
          if (neck) {
            const x = (1 - m - n) * p[a * 3] + m * p[b * 3] + n * p[c * 3];
            const y = (1 - m - n) * p[a * 3 + 1] + m * p[b * 3 + 1] + n * p[c * 3 + 1];
            const cut = y - 0.31 * Math.abs(x - 0.009) + 0.23 * x;
            const w = smooth(0.083, 0.045, Math.abs(x)) * smooth(1.24, 1.267, y);
            value += w * (0.71 - 0.53 * smooth(1.271, 1.285, cut) - value);
          }
          key[pixel] = Math.max(1, Math.min(255, Math.round(255 * value)));
        }
      }
  }
  if (key) padIslands(key, mask, width);
  for (let i = 0; i < mask.length; i++) {
    const k = channels * i;
    const v = key ? key[i] / 255 : 0;
    if ((!mask[i] && !v) || data[k] <= data[k + 2]) continue;
    const amount = mask[i] / 512;
    const fall = v && illustration * (0.088 * smooth(0.76, 0.27, v) + 0.089 * smooth(0.486, 0.43, v));
    const shine = v && illustration * (0.051 * smooth(0.74, 0.91, v) + 0.088 * spot(v - 0.858, 0.013));
    for (let c = 0; c < 3; c++) {
      const base = data[k + c];
      const delta = amount > 0 ? base * [0.57, 1.13, 1][c] : 255 - 0.48 * base;
      const warm = base * fall * [0.48, 1.15, 0.90][c] - (255 - base * 0.64) * shine;
      data[k + c] = Math.min(255, Math.round(base - amount * delta - warm));
    }
  }
}
