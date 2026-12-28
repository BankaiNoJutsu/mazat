import { ambient } from "./visibility.js";
import { clamp, fade, mix } from "./curves.js";
import { master, pigment, dipDye, fadeRamp } from "./ink.js";

const gutter = 4;
function blocks(mesh, visibility) {
  const { pos, uv } = mesh,
    parts = mesh.parts ?? [],
    panels = [];
  // Each tuft has its own island. Denser front pieces and exposed strands
  // take priority over tucked ends, tiny flyaways and the lower fill.
  const used = new Uint8Array(uv.length / 2);
  for (const { start, stride, length } of parts) {
    const n = stride / 3,
      i = start / 3,
      front = n === 4 ? 3 : 5;
    const rows = [];
    let angular = 0,
      best = 9,
      spread = 0;
    let breadth = 0,
      len = 0,
      clear = 0;
    for (let j = 0; j < length; j++) {
      const o = i + j * n,
        a = o * 3,
        b = a + (front - 1) * 3;
      const width = Math.hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]);
      breadth = Math.max(breadth, width);
      const mid = a + (front >> 1) * 3;
      if (j > 0)
        len += Math.hypot(
          pos[mid] - pos[mid - stride],
          pos[mid + 1] - pos[mid + 1 - stride],
          pos[mid + 2] - pos[mid + 2 - stride],
        );
      const row = {
        o,
        t: len,
        dist: 0,
        ao: [],
        v: [],
        level: (pos[mid + 1] - (mesh.attach?.delta[1] || 0)) / (mesh.attach?.scale || 1),
      };
      for (let c = 0; c < n; c++) used[o + c] = 1;
      for (let c = 0; c < front; c++) {
        row.ao.push(visibility[o + c]);
        row.v.push(uv[2 * (o + c) + 1]);
        clear += 1 - visibility[o + c];
      }
      const offset = Math.abs(row.v[front >> 1] - 0.338);
      if (offset < best) {
        best = offset;
        const angle = (k) =>
          Math.atan2(pos[k], pos[k + 2] - (mesh.attach?.delta[2] || 0) + 0.031 * (mesh.attach?.scale || 1));
        angular = angle(mid);
        const width = angle(b) - angle(a);
        spread = Math.sin(width);
      }
      rows.push(row);
    }
    const m = clear / (length * front),
      exponent = 0.39 + 0.61 * fade(0.015, 0.44, m);
    for (const row of rows) row.dist = row.t / Math.max(0.00001, len);
    const u = uv[2 * i],
      bank = Math.floor(u * 16);
    const flip = u > uv[2 * (i + front - 1)];
    const title = bank < 12 ? 1 : 0.93;
    const x = Math.min(0.072, Math.max(0.006, breadth)),
      y = clamp(len, 0.032, 0.585);
    const fine = x * exponent * title,
      span = y * (0.38 + 0.62 * exponent) * title;
    panels.push({
      front,
      rows,
      n,
      flip,
      bank,
      angular,
      spread,
      w: clamp(fine * 2420, 27, 168),
      h: clamp(span * 1650, 69, 772),
    });
  }
  if (used.includes(0)) panels.push({ coils: true, w: 60, h: 556, used });
  return panels;
}
function layout(panels) {
  const w = 2048,
    base = new Uint16Array(w / 8);
  function pack(factor) {
    base.fill(0);
    for (const panel of panels) {
      const width = Math.ceil((panel.w * factor + 2 * gutter) / 8),
        height = Math.ceil(panel.h * factor + 2 * gutter);
      let x = 0,
        low = Infinity;
      for (let start = 0; start + width <= base.length; start++) {
        let y = 0;
        for (let k = start; k < start + width; k++) y = Math.max(y, base[k]);
        if (y < low) {
          x = start;
          low = y;
          if (low === 0) break;
        }
      }
      panel.x = x * 8;
      panel.y = low;
      panel.width = width * 8;
      panel.height = height;
      base.fill(low + height, x, x + width);
    }
    return Math.max(...base);
  }
  panels.sort((a, b) => b.h - a.h);
  let h = pack(1),
    max = h < 1170 ? 1024 : 2048,
    ratio = 1;
  for (let i = 0; i < 7 && h > max; i++) {
    ratio *= 0.96 * Math.sqrt(max / h);
    h = pack(ratio);
  }
  if (h > max) throw Error("Unable to arrange " + panels.length + " paint panels");
  return { width: w, height: max };
}
function uvMap(panel, out, W, H) {
  const { x, y, width, height, n, rows, front, used } = panel;
  const sx = x + gutter + 0.5,
    sy = y + gutter + 0.5,
    w = width - 2 * gutter - 1,
    h = height - 2 * gutter - 1;
  if (panel.coils) {
    for (let j = 0; j < used.length; j++)
      if (!used[j]) {
        out[2 * j] = (sx + w * ((out[2 * j] * 16) % 1)) / W;
        out[2 * j + 1] = (sy + h * out[2 * j + 1]) / H;
      }
    return;
  }
  for (const row of rows) {
    for (let j = 0; j < n; j++) {
      const i = (row.o + j) * 2;
      const t = j >= front ? (j === front ? 0.92 : 0.08) : j / (front - 1);
      out[i] = (sx + t * w) / W;
      out[i + 1] = (sy + row.dist * h) / H;
    }
  }
}
function palette(hex, strength, shine, paint) {
  const { main, ink, sheen, t } = paint(hex);
  const table = new Uint32Array(256 * 80);
  for (let k = 0; k < 80; k++) {
    const d = k / 79,
      reflection = fade(0.55, 0.94, d),
      lit = 0.12 + 0.86 * Math.cos((d - 0.33) * 4.22);
    const bias = [
      lit * 7 + reflection * (3 - t * 5),
      lit * 6 + reflection * 1,
      lit * 4 + reflection * 12 * (0.72 - 0.25 * t),
    ];
    for (let j = 0; j < 256; j++) {
      const q = (j - 158) / 143,
        target = q < 0 ? ink : sheen;
      const [r, g, b] = main.map((x, c) =>
        Math.round(clamp(mix(x, target[c], Math.abs(q) * (q < 0 ? strength : shine)) + bias[c], 0, 255)),
      );
      table[k * 256 + j] = r | (g << 8) | (b << 16) | 0xff000000;
    }
  }
  return table;
}
// Use the angular position of the whole cut to align the broken planes.
// A short glint can start on a side-sweep and finish on the next fringe.
const waves = (() => {
  const f = new Float32Array(2048 * 4);
  for (let i = 0; i < 2048; i++) {
    const a = (i / 2048) * Math.PI * 2;
    const l = Math.sin(9 * a + 0.225),
      r = Math.sin(4 * a - 0.2),
      q = Math.cos(2 * a - 1.92);
    const flow = 0.339 + 0.026 * Math.cos(a + 0.16) + 0.019 * r + 0.009 * Math.cos(7 * a);
    const e = Math.abs(Math.sin(22 * a - 0.14));
    const h = 0.038 + 0.012 * l + 0.011 * r + 0.004 * q;
    f[i * 4] = flow - h * (0.61 + 0.15 * e + 0.205 * Math.cos(15 * a - 0.71));
    f[i * 4 + 1] = flow + h * (0.62 + 0.38 * e + 0.268 * Math.cos(11 * a + 0.21));
    f[i * 4 + 2] = 0.116 + 0.389 * fade(-0.61, 0.39, 0.3 + 0.52 * q + 0.37 * r + 0.29 * l);
    f[i * 4 + 3] = fade(0.12, 0.66, Math.sin(12 * a + 0.23) + 0.44 * Math.cos(5 * a - 0.23));
  }
  return f;
})();
function fill(panel, map, V, width, brush) {
  const { x, y, rows, front, bank, flip, width: W, height: H } = panel;
  const w = W - 2 * gutter - 1,
    h = H - 2 * gutter - 1;
  if (panel.coils) {
    for (let j = 0; j < H; j++) {
      const k = clamp((j - gutter) / h);
      for (let i = 0; i < W; i++) {
        const o = x + i + (y + j) * width;
        map[o] =
          158 + 1.114 * (brush[((1023 * k) | 0) * 2048 + 13 * 128 + ((127 * clamp((i - gutter) / w)) | 0)] - 128);
        V[o] = Math.round(79 * k);
      }
    }
    return;
  }
  let lower = 0;
  const edges = new Float32Array(W * 3);
  const lit = bank < 12 && bank !== 7 && bank !== 9;
  if (lit)
    for (let i = 0; i < W; i++) {
      const u = clamp((i - gutter) / w),
        a = panel.angular + (u - 0.5) * panel.spread;
      const j = (Math.round((a * 2048) / (Math.PI * 2)) & 2047) * 4;
      const l = flip ? u : 1 - u,
        bias = ((bank % 3) - 1) * 0.009;
      const cut = l - (0.26 + 0.098 * (bank % 5));
      const flick = bank % 2 === 0 ? clamp(1 - Math.abs(cut) / 0.17) : 0;
      edges[i * 3] = waves[j] + bias - 0.006 * u + flick * (0.011 + 0.019 * waves[j + 3]);
      edges[i * 3 + 1] = waves[j + 1] + bias - 0.009 * u;
      edges[i * 3 + 2] =
        (0.68 + 0.215 * (bank % 3)) *
        waves[j + 2] *
        (0.68 + 0.39 * waves[j + 3]) *
        fade(0.0, 0.14, u) *
        fade(1, 0.94, u);
    }
  const ao = new Float32Array(front),
    v = new Float32Array(front);
  // Blur in the guide direction rather than everywhere. Keep the borders of
  // a graphic shadow sharp across a lock and let its length follow the twist.
  function average(index, c) {
    return (
      0.25 * rows[Math.max(0, index - 1)].ao[c] +
      0.5 * rows[index].ao[c] +
      0.25 * rows[Math.min(index + 1, rows.length - 1)].ao[c]
    );
  }
  for (let j = 0; j < H; j++) {
    const z = clamp((j - gutter) / h);
    while (lower + 2 < rows.length && rows[lower + 1].dist < z) lower++;
    const a = rows[lower],
      b = rows[lower + 1];
    const ratio = clamp((z - a.dist) / Math.max(0.000001, b.dist - a.dist));
    for (let c = 0; c < front; c++) {
      ao[c] = mix(average(lower, c), average(lower + 1, c), ratio);
      v[c] = mix(a.v[c], b.v[c], ratio);
    }
    const broad = (ao[0] + 2 * ao[front >> 1] + ao[front - 1]) * 0.25;
    for (let i = 0; i < W; i++) {
      const u = clamp((i - gutter) / w),
        p = u * (front - 1),
        col = Math.min(front - 2, Math.floor(p)),
        f = p - col;
      const oldV = mix(v[col], v[col + 1], f);
      let value = mix(ao[col], ao[col + 1], f);
      value = 0.816 * value + 0.184 * broad;
      // A large, unbroken lit face and a narrower cut-in at half-shadow.
      const light = fade(0.275, 0.045, value);
      const dark = 0.091 * value + 0.223 * fade(0.185, 0.235, value) + 0.195 * fade(0.48, 0.614, value);
      const edge = 0.035 + 0.93 * (flip ? 1 - u : u);
      const texture = (brush[2048 * Math.floor(oldV * 1023.999) + 128 * bank + Math.floor(128 * edge)] - 128) / 127;
      const sweep = fade(0.52, 0.96, oldV) * fade(0.155, 0.94, value);
      const under = fade(0.05, 0.33, value);
      const margin = Math.min(u, 1 - u);
      const edgeShadow =
        fade(0.123, 0.111, margin) * (0.035 + 0.082 * under) * fade(0.08, 0.37, oldV) +
        0.125 * fade(0.038, 0.02, margin) * fade(0.021, 0.19, z);
      let accent = 0;
      if (lit && oldV < 0.53 && oldV > 0.165) {
        const dx = i * 3;
        const a = edges[dx],
          b = edges[dx + 1];
        if (oldV > a && oldV < b) accent = edges[dx + 2] * (0.48 + 0.52 * light);
        else if (oldV > a - 0.042 && oldV < b + 0.033) accent = 0.066 * edges[dx + 2];
      }
      const ink =
        texture * (texture < 0 ? 0.737 + 0.094 * value : 0.42 + 0.68 * light) -
        dark -
        0.043 * sweep +
        0.079 * light -
        edgeShadow +
        1.16 * accent;
      const o = x + i + (y + j) * width;
      map[o] = clamp(Math.round(158 + 143 * ink), 0, 255);
      V[o] = Math.round(79 * oldV);
    }
  }
}
// Line density is painted for each individual lock, not the whole head.
// Compression and external engines only need a small greyscale image, as
// this texture is sampled at vertices. Width drops under the crown, and
// grows over a detached tip, like a change in pressure on the same stroke.
function lineMap(panels, width, height) {
  const W = width >> 2,
    H = height >> 2,
    out = new Uint8Array(W * H);
  for (const p of panels) {
    const { x, y, rows, n, front, width: w, height: h, coils } = p;
    const a = x >> 2,
      b = (x + w) >> 2,
      l = Math.ceil((y - 2) * 0.25),
      hi = Math.ceil((y + h - 2) * 0.25);
    if (coils) {
      for (let i = l; i < hi; i++) out.fill(148, i * W + a, i * W + b);
      continue;
    }
    let j = 0;
    const shape = n === 4 ? 0.9 : n === 7 ? 0.86 : 1;
    const step = h - 2 * gutter - 1;
    for (let i = l; i < hi; i++) {
      const z = clamp((4 * i + 1.5 - y - gutter) / step);
      while (j + 2 < rows.length && rows[j + 1].dist < z) j++;
      const r = rows[j],
        s = rows[j + 1],
        k = clamp((z - r.dist) / Math.max(0.00001, s.dist - r.dist));
      const mid = front >> 1,
        depth = mix(r.ao[mid], s.ao[mid], k);
      const v = mix(r.v[mid], s.v[mid], k);
      const end = fade(0.41, 0.92, z) * fade(0.48, 0.81, v);
      const root = fade(0.025, 0.42, z);
      const t =
        shape *
        (0.116 + root * 0.39 + 0.42 * end + 0.2 * fade(0.08, 0.49, depth) * root - 0.066 * fade(0.75, 0.95, depth));
      const val = Math.round(255 * clamp(t));
      out.fill(val, i * W + a, i * W + b);
    }
  }
  return { width: W, height: H, data: out, channels: 1 };
}
export function paintMap(mesh) {
  if (!mesh?.parts?.length) return null;
  const { blocked } = ambient(mesh);
  const panels = blocks(mesh, blocked);
  const { width, height } = layout(panels),
    map = new Uint8Array(width * height),
    V = new Uint8Array(map.length);
  const brush = master();
  for (const panel of panels) {
    uvMap(panel, mesh.uv, width, height);
    fill(panel, map, V, width, brush);
  }
  const fades = panels.map(({ x, y, rows, width: w, height: h, bank }) => ({
    x,
    y,
    w,
    h,
    bank,
    curve: rows?.map((r) => [r.dist, r.level]),
  }));
  return { width, height, map, V, fades, line: lineMap(panels, width, height) };
}
// Dye follows the length of each strand, with a shared height cue across
// different tufts and braids. Lazy so the standard one-colour path pays
// neither the texture allocation nor the additional per-pixel pass.
function gradient({ width, height, V, fades }) {
  const map = new Uint8Array(width * height);
  let low = 1.473;
  for (const { curve } of fades) if (curve) for (const row of curve) low = Math.min(low, row[1]);
  const span = 1.586 - low;
  for (const { x, y, w, h, bank, curve: rows } of fades) {
    let k = 0;
    const bias = Math.sin(24.49 * bank + 0.81) * 0.053;
    for (let j = 0; j < h; j++) {
      const t = clamp((j - gutter) / (h - 2 * gutter - 1));
      const base = x + (y + j) * width;
      if (!rows) {
        map.fill(Math.round(255 * clamp((t - 0.04) / 0.81)), base, base + w);
        continue;
      }
      while (k + 2 < rows.length && rows[k + 1][0] < t) k++;
      const [a, b] = rows[k],
        [c, d] = rows[k + 1];
      const level = mix(b, d, clamp((t - a) / Math.max(0.00001, c - a)));
      const viaHeight = Math.max(-0.126, (1.586 - level) / span);
      const prev = fade(0.07, 0.25, span);
      for (let i = 0; i < w; i++) {
        const v = V[base + i] / 79;
        // Point the start of a colour split along the outer edge of a facet.
        const u = clamp((i - gutter) / (w - 2 * gutter - 1));
        const brush = bias + Math.abs(u - 0.5) * 0.108 + 0.02 * Math.cos(7 * u + bank);
        const phase = 0.42 * viaHeight + 0.58 * v + brush + 0.079 * fade(0.45, 0.94, v);
        const streak = 0.6 * v + 0.29 * viaHeight + brush;
        map[base + i] = Math.round(
          255 * clamp(mix(phase, Math.max(viaHeight * 0.69 + 0.31 * v + brush, streak), prev)),
        );
      }
    }
  }
  return map;
}
export function paintColor(sheet, hex, strength = 1, shine = 1, tips, reach, paint = pigment) {
  const { width, height, map, V } = sheet;
  const lut = palette(hex, strength, shine, paint),
    texels = new Uint32Array(map.length);
  if (!tips || tips === hex) for (let i = 0; i < map.length; i++) texels[i] = lut[V[i] * 256 + map[i]];
  else {
    const U = (sheet.fade ??= gradient(sheet));
    const end = palette(tips, strength, shine, paint);
    const f = Float32Array.from({ length: 256 }, (_, i) => fadeRamp(i / 255, reach));
    for (let i = 0; i < map.length; i++) {
      const ix = V[i] * 256 + map[i];
      const k = f[U[i]];
      texels[i] = !k ? lut[ix] : k === 1 ? end[ix] : dipDye(lut[ix], end[ix], k);
    }
  }
  return { width, height, data: new Uint8Array(texels.buffer), channels: 4 };
}
