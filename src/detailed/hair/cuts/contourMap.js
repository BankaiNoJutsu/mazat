// Authoring only. Test the actual triangles of the extruded outline
// against intact hair from multiple directions. Accumulate the proportion
// of each stroke along an exposed contour, separating contacts between
// neighboring sheets from edges against the face and open air.
import { sin, cos, max, min, PI, ease, mix } from "../shape.js";
function render(mesh, cell, fit) {
  const { pos, normal, index } = mesh,
    N = pos.length / 3;
  let W = 512 * cell,
    H = 848 * cell,
    cy = 1359;
  if (fit) {
    let lo = Infinity,
      hi = -Infinity,
      r = 0;
    for (let i = 0; i < pos.length; i += 3) {
      const h = pos[i + 1] * 1000;
      lo = min(lo, h);
      hi = max(hi, h);
      r = max(r, Math.hypot(pos[i] * 1000, pos[i + 2] * 1000 + 52));
    }
    cy = (lo + hi) / 2;
    W = Math.ceil(r + 6) * 2 * cell;
    H = Math.ceil(Math.hypot(r, (hi - lo) / 2) + 6) * 2 * cell;
  }
  const depth = new Float32Array(W * H);
  const X = new Float32Array(N),
    Y = new Float32Array(N),
    Z = new Float32Array(N);
  const positive = new Float32Array(N);
  const negative = new Float32Array(N);
  function project(az, el, weight) {
    const C = cos(az),
      S = sin(az),
      T = cos(el),
      B = sin(el);
    depth.fill(-1000);
    for (const stroke of [0, 1.19]) {
      for (let k = 0; k < N; k++) {
        const j = k * 3,
          x = pos[j] * 1e3 + stroke * normal[j],
          y = pos[j + 1] * 1e3 - cy + stroke * normal[j + 1],
          z = pos[j + 2] * 1e3 + 52 + stroke * normal[j + 2];
        const u = C * x - S * z,
          d = S * x + C * z;
        X[k] = W * 0.5 + u * cell;
        Y[k] = H * 0.5 + (T * y - B * d) * cell;
        Z[k] = B * y + T * d;
      }
      for (let k = 0; k < index.length; k += 3) {
        const a = index[k],
          b = index[k + 1],
          c = index[k + 2];
        const ax = X[a],
          ay = Y[a],
          az = Z[a];
        const bx = X[b] - ax,
          by = Y[b] - ay,
          bz = Z[b] - az;
        const cx = X[c] - ax,
          cy = Y[c] - ay,
          cz = Z[c] - az;
        const d = bx * cy - by * cx;
        if (stroke ? d > -0.00001 : d < 0.00001) continue;
        const x0 = max(0, Math.ceil(ax + min(bx, cx, 0))),
          x1 = min(W - 1, Math.floor(ax + max(bx, cx, 0)));
        const y0 = max(0, Math.ceil(ay + min(by, cy, 0))),
          y1 = min(H - 1, Math.floor(ay + max(by, cy, 0)));
        const i = cy / d,
          j = -cx / d,
          o = -by / d,
          p = bx / d;
        for (let y = y0; y <= y1; y++) {
          let l = (x0 - ax) * i + (y - ay) * j,
            m = (x0 - ax) * o + (y - ay) * p;
          let h = y * W + x0;
          for (let x = x0; x <= x1; x++, l += i, m += o, h++)
            if (l >= 0 && m >= 0 && l + m <= 1) {
              const v = az + l * bz + m * cz;
              if (v <= depth[h]) continue;
              if (!stroke) {
                depth[h] = v;
                continue;
              }
              const drop = v - depth[h];
              const open = ease(39, 114, drop);
              // An occluded gap between bang and face has the rear of the
              // hair behind it, unlike flat little overlaps within a group.
              const pos = weight * open,
                neg = weight * (1 - open);
              positive[a] += pos * (1 - l - m);
              positive[b] += pos * l;
              positive[c] += pos * m;
              negative[a] += neg * (1 - l - m);
              negative[b] += neg * l;
              negative[c] += neg * m;
            }
        }
      }
    }
  }
  return { project, positive, negative };
}
export function outlineField(mesh, tier = 1, fit = false) {
  const { project, positive, negative } = render(mesh, tier, fit);
  for (const [pitch, count, weight] of [
    [0, 40, 4],
    [16, 24, 1.9],
    [-16, 24, 1.6],
    [32, 20, 1],
    [-32, 20, 0.8],
    [55, 12, 0.62],
    [-55, 12, 0.37],
    [80, 6, 0.47],
    [-80, 6, 0.28],
  ])
    for (let i = 0; i < count; i++) {
      project((2 * PI * (i + (0.5 * pitch) / 55)) / count, (pitch * PI) / 180, weight);
    }
  const expand = new Float32Array(positive.length);
  for (const { start, stride, length, back } of mesh.parts) {
    const x0 = start / 3,
      w = stride / 3;
    const blur = (f, i, j, k) => {
      const a = f[k],
        b = f[i ? k - 1 : back ? k + w - 2 : k],
        c = f[i < w - 1 ? k + 1 : back ? k - w + 2 : k];
      const d = f[j ? k - w : k],
        e = f[j < length - 1 ? k + w : k];
      return a + 0.053 * (b + c) + 0.24 * (d + e);
    };
    for (let j = 0; j < length; j++)
      for (let i = 0; i < w; i++) {
        const k = x0 + j * w + i;
        const a = blur(positive, i, j, k),
          b = blur(negative, i, j, k);
        expand[k] = a / (a + b + 1.11);
      }
  }
  return expand;
}
export function widthSampler(p, field) {
  const { m, back, n, start } = p,
    w = m + 1 + back;
  return (u, v, inside) => {
    const j = min(n - 1, (n * v) | 0),
      y = n * v - j;
    const x = inside ? m + (1 - u) * back : m * u;
    const i = min(x | 0, w - 2),
      t = x - i,
      k = start / 3 + j * w + i;
    return mix(mix(field[k], field[k + 1], t), mix(field[k + w], field[k + w + 1], t), y);
  };
}
