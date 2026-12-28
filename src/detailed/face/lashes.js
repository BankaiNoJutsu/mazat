import { rgb, image, mix, clamp, smooth, put } from "./paint.js";
import { makeupInk } from "../cosmetics.js";

// The two eyelids have mirrored UV islands. In these coordinates the inner
// rim runs from (6,112) to (357,113) then turns down to (388,145).
// The mesh ends at y=75 above the lashes, including on a closed eye.
// Each entry gives the ridge height, its outer sweep and tapered tufts
// [root x, tip x, tip y, root width]. Keep small gaps between the tufts.
const profiles = {
  fine: [101, 394, 103, []],
  clean: [96, 405, 94, []],
  silk: [91, 405, 93, [[277, 322, 83, 33], [333, 381, 85, 32]]],
  wisp: [95, 398, 96, [[152, 166, 86, 10], [213, 239, 84, 12], [256, 281, 87, 9],
    [290, 329, 81, 17], [318, 349, 87, 10], [338, 389, 86, 14]]],
  doll: [88, 403, 98, [[171, 175, 83, 17], [223, 241, 77, 27], [277, 309, 78, 38],
    [305, 346, 84, 19], [341, 389, 81, 43]]],
  flutter: [89, 407, 91, [[184, 220, 82, 17], [234, 274, 77, 25], [265, 304, 85, 14],
    [286, 350, 77, 32], [327, 379, 83, 28], [351, 394, 86, 15]]],
  sweep: [90, 420, 86, [[265, 332, 82, 52], [315, 376, 80, 35]]],
  tapered: [97, 410, 90, [[333, 377, 85, 39]]],
  spike: [91, 411, 92, [[210, 224, 82, 30], [284, 323, 77, 52], [341, 391, 84, 43]]],
  velvet: [81, 409, 87, [[276, 314, 76, 47], [319, 362, 77, 46], [346, 391, 82, 23]]],
};

// Small supersampled scan converter for the ink. The worker and the
// command-line exporter share it without a canvas or DOM dependency.
function fill(mask, scale, start, curves, value) {
  const edge = [];
  let [x, y] = start;
  for (const [a, b, c, d, u, v] of curves) {
    for (let n = 1; n <= 24; n++) {
      const t = n / 24, s = 1 - t;
      const X = s ** 3 * x + 3 * s * t * (s * a + t * c) + t ** 3 * u;
      const Y = s ** 3 * y + 3 * s * t * (s * b + t * d) + t ** 3 * v;
      edge.push([X * scale, Y * scale]);
    }
    x = u;
    y = v;
  }
  const rows = [];
  let [a, b] = edge.at(-1);
  for (const [x, y] of edge) {
    const lo = Math.ceil(Math.min(b, y) - 0.5), hi = Math.ceil(Math.max(b, y) - 0.5);
    for (let row = lo; row < hi; row++)
      (rows[row] ??= []).push(a + (row + 0.5 - b) / (y - b) * (x - a));
    a = x;
    b = y;
  }
  rows.forEach((list, i) => {
    list.sort((a, b) => a - b);
    const offset = i * 432 * scale;
    for (let j = 0; j + 1 < list.length; j += 2)
      mask.fill(value, offset + Math.ceil(list[j] - 0.5), offset + Math.ceil(list[j + 1] - 0.5));
  });
}

function draw(m, eye) {
  const scale = 4;
  const mask = new Uint8Array(432 * 150 * scale * scale);
  const pen = (start, ...curves) => fill(mask, scale, start, curves, 1);
  const liner = (start, ...curves) => fill(mask, scale, start, curves, 2);
  const profile = profiles[m.lashes];
  const lift = eye === "Round" ? -2 : eye === "Hooded" || eye === "Sharp" ? 2 : 0;
  let top = 90;
  if (profile) {
    const [level, x, y, spikes] = profile;
    top = level + lift;
    const outer = y - (eye === "Feline" || eye === "Sharp" ? 2 : 0);
    const ridge = m.lashes === "tapered" ? 83 : top;
    pen([9, 114],
      [98, 111, 149, top - 1, 226, top],
      [302, top, 356, ridge + 11, x, outer],
      [x - 14, 108, 396, 126, 386, 141],
      [382, 124, 370, 116, 352, 116],
      [239, 116, 136, 116, 9, 114]);
    for (const [a, b, c, w] of spikes) {
      const v = Math.max(76, c + lift * 0.5);
      if (["wisp", "silk", "flutter", "sweep", "tapered"].includes(m.lashes)) {
        const r = b - a;
        pen([a - w, 109], [a - w * 0.6, 93, b - r * 0.51, v + 15, b, v],
          [b - r * 0.26, v + 10, a + w * 0.4, 103, a + w * 0.56, 110],
          [a, 110, a, 109, a - w, 109]);
        continue;
      }
      pen([a - w * 0.6, 110],
        [a - w * 0.56, v + 9, b - (b - a) * 0.46, v + 10, b, v],
        [b - (b - a) * 0.16, v + 9, a + w * 0.65, 102, a + w * 0.6, 111],
        [a, 111, a, 110, a - w * 0.6, 110]);
    }
  }
  if (m.liner !== "none") {
    // Draw the tracing along the lid margin and turn it just before the
    // outer corner. The wing is part of the mobile lid, not the cheek.
    liner([43, 113], [189, 107, 283, 104, 369, 107],
      [387, 108, 395, 108, 389, 131], [378, 104, 281, 121, 43, 113]);
    if (m.liner === "wing" || m.liner === "split") {
      liner([270, 106], [316, 98, 365, 106, 419, 87],
        [397, 108, 396, 117, 384, 129], [376, 108, 314, 112, 270, 106]);
      if (m.liner === "split")
        liner([380, 115], [404, 118, 412, 107, 423, 103],
          [411, 122, 402, 125, 386, 130], [386, 125, 383, 121, 380, 115]);
    } else if (m.liner === "drop") {
      liner([246, 103], [324, 94, 395, 104, 415, 122],
        [402, 119, 397, 130, 387, 143], [388, 111, 330, 108, 246, 103]);
    }
  }
  return { mask, top, scale };
}

export function paintLashes(pic, m, sex, eye) {
  const { mask, top, scale } = draw(m, eye);
  const { lashColor, linerColor } = makeupInk(m, sex);
  const ink = rgb(lashColor), liner = rgb(linerColor);
  const edge = mix(ink, [14, 4, 20], 0.52);
  const glint = mix(ink, [249, 151, 126], 0.28);
  const out = image(2048, 512);
  const keep = m.lashes === "base";
  const src = pic.data;
  for (let y = 0; y < 308; y++) {
    for (let x = 0; x < 924; x++) {
      const u = x * 0.5, v = y * 0.5;
      const k = 4 * (Math.floor((y + 0.5) * pic.height / 512) * pic.width +
        Math.floor((1024 + x + 0.5) * pic.width / 2048));
      let oldAlpha = src[k + 3] / 255;
      if (!keep && v > 69) oldAlpha = 0;
      const offset = (y * 432 * scale + x) * 2;
      let body = 0, line = 0;
      if (x < 864 && y < 300)
        for (let j = 0; j < 4; j++) {
          const value = mask[offset + (j & 1) + (j >> 1) * 432 * scale];
          if (value === 2) line += 0.25;
          if (value === 1) body += 0.25;
        }
      if (!oldAlpha && !body && !line) continue;
      const pigment = mix(ink, edge, smooth(top + 8, 112, v) * 0.86);
      const glimmer = v - top - 6 - 0.00025 * (u - 213) ** 2;
      const accent = smooth(44, 11, Math.abs(u - 202)) * smooth(2.45, 1.1, Math.abs(glimmer));
      let col = mix(pigment, glint, accent * (u < 222 || u > 229 ? 0.86 : 0.04));
      const old = oldAlpha * (1 - body - line);
      if (old && (!m.lashColor || v < 69))
        col = mix(col, src.subarray(k, k + 3), old / (old + body));
      const alpha = clamp(old + body + line);
      col = mix(col, liner, line / alpha);
      put(out, 1024 + x, y, col, alpha);
      put(out, 1023 - x, y, col, alpha);
    }
  }
  return out;
}
