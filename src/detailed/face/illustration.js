import { bell, clamp, lerp, smooth } from "./paint.js";

// Work in the face atlas, with a warm reflected edge inside each painted
// shadow. The eyelids, cheek accents and lip detail deform with the skin.
function skin(pic, strength, accents) {
  const { width, height, data } = pic;
  if (width !== 1024 || height !== 1024) return;
  for (let y = 385; y < 906; y++) {
    const reference = data.slice(4 * (y * width + 482), 4 * (y * width + 482) + 3);
    for (let x = 203; x < 821; x++) {
      const u = x + 0.5 - 512, a = Math.abs(u), v = y + 0.5;
      const k = (y * width + x) * 4;
      const spot = (cx, cy, rx, ry) => bell(a - cx, rx) * bell(v - cy, ry);
      const side = smooth(298, 251, a) * smooth(385, 522, v) * smooth(906, 845, v);
      const turn = a + (u > 0 ? 19 : -12) + 0.00125 * (v - 600) ** 2;
      const plane = side * (0.57 * smooth(174, 267, turn) + 0.43 * smooth(239, 255, turn));
      const jaw = smooth(859, 885, v + 0.12 * a) * side;
      // Broken, tapered line below the outer third of the lower lid.
      const arc = v - 609 + 0.0039 * (a - 154) ** 2;
      const under = bell(arc, 1.4) * bell(a - 183, 27);
      const lid = bell(arc + 4.6, 2.3) * bell(a - 144, 23);
      const soft = spot(172, 634, 72, 28);
      const hatch = a + 0.57 * (v - 632);
      const strokes = bell(v - 632, 7.7) * (bell(hatch - 151, 0.94) + bell(hatch - 160, 1.2) +
        bell(hatch - 170, 1.1) + bell(hatch - 181, 0.86));
      const fleck = spot(168, 620, 7, 2) + spot(181, 617, 2.6, 1.65);
      // Paint a tiny displaced wedge and a pinpoint of light in place of
      // the paired nostril accents. Fade to the local bridge color.
      const bridge = bell(u + 0.28 * (v - 662), 18) * bell(v - 659, 29);
      const nose = smooth(0.5, -0.5, Math.abs(u - 4 - 0.86 * (v - 679)) - (v - 668) * 0.47) *
        smooth(666, 672, v) * smooth(686, 681, v);
      const noseTip = bell(u + 2.9, 3.9) * bell(v - 666, 3.5);
      // A hard edge on the shadow side and a warmer reflected plane
      // keep the nose readable when the face is reduced to a portrait.
      const facet = smooth(1.8, -1.8, Math.abs(u - 5 + 0.49 * (v - 660)) - (v - 634) * 0.35) *
        smooth(633, 645, v) * smooth(686, 669, v - 0.69 * u) * accents;
      const lip = spot(0, 779, 41, 9), lipLine = bell(v - 776.2 + 0.0016 * a * a, 1.7) * bell(a, 44);
      const gloss = bell(v - 783.4 + 0.0029 * a * a, 1.55) * (bell(u + 10, 6) + bell(u - 2, 2.7));
      const glow = spot(73, 687, 82, 57) + 0.68 * spot(0, 824, 42, 17);
      const shadow = plane * 0.14 + 0.052 * jaw + 0.23 * under + 0.124 * strokes +
        (0.125 + 0.14 * accents) * nose + 0.135 * facet + (0.13 + 0.28 * accents) * lipLine + 0.085 * spot(0, 795, 27, 4);
      const light = 0.55 * fleck + 0.41 * lid + (0.61 - 0.31 * accents) * noseTip + 0.64 * gloss + 0.062 * glow;
      for (let c = 0; c < 3; c++) {
        const src = data[k + c];
        const neutral = lerp(src, reference[c], 0.87 * spot(0, 681, 16, 11));
        const warm = soft * [0.004, -0.081, -0.018][c] + lip * [0.024, -0.21, -0.12][c] +
          bridge * [0.012, -0.071, -0.045][c];
        const col = neutral * (1 + warm - shadow * [0.64, 1.27, 0.94][c]) + (255 - src * 0.69) * light;
        data[k + c] = Math.round(clamp(lerp(src, col, strength), 0, 255));
      }
    }
  }
}

// A narrow lavender cast shadow on the whites stays under the upper lid
// when the iris turns. The white and highlight meshes have different UVs.
function sclera(pic, strength) {
  const { data, width, height } = pic;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const k = 4 * (y * width + x);
      const u = 4 * Math.abs((x + 0.5) / width - 0.5) - 1;
      const v = (y + 0.5) / height;
      const d = v - (0.46 - 0.067 * u + 0.097 * u * u);
      const shade = (0.26 * smooth(0.095, -0.1, d) + 0.74 * smooth(0.009, -0.01, d)) * strength;
      const corner = smooth(0.46, 0.94, Math.abs(u)) * strength;
      for (let c = 0; c < 3; c++) {
        const src = data[k + c];
        data[k + c] = Math.round(src * (1 - shade * [0.21, 0.218, 0.131][c] - corner * [0.012, 0.072, 0.045][c]));
      }
    }
  }
}

function linework(pic, strength, brow) {
  const { data, width, height } = pic;
  const src = data.slice();
  const radius = Math.round(height * (brow ? 0.011 : 0.013));
  for (let y = 0; y < height; y++) {
    const v = y / height;
    if (!brow && (v < 0.294 || v > 0.565)) continue;
    for (let x = 0; x < width; x++) {
      const k = (y * width + x) * 4;
      const u = Math.abs(x + 0.5 - width / 2) / width * 2;
      let pick = k;
      // Extend only the top edge. Keep the negative space between the
      // eyelashes and preserve the exact closure along the blink seam.
      for (let j = 1; j <= radius && y + j < height; j++) {
        const neighbor = k + j * width * 4;
        if (src[neighbor + 3] > src[pick + 3]) pick = neighbor;
      }
      if (!src[pick + 3]) continue;
      const pressure = smooth(0.045, 0.23, u) * smooth(0.85, 0.66, u);
      const glint = bell(v - 0.371 - 0.23 * (u - 0.4) ** 2, 0.011) * (bell(u - 0.47, 0.08) + bell(u - 0.62, 0.022));
      for (let c = 0; c < 3; c++) {
        const base = src[(src[k + 3] ? k : pick) + c];
        const ink = brow ? 0.36 * base + [39, 18, 31][c] : 0.57 * base + [9, 3, 11][c] + glint * [99, 52, 57][c];
        data[k + c] = Math.round(lerp(base, ink, strength));
      }
      data[k + 3] = Math.round(lerp(src[k + 3], src[pick + 3], strength * pressure));
    }
  }
}

export function inkFeatures(rig, opt, custom) {
  const amount = opt.illustration;
  for (const part of ["skin", "white", "brow", "lash"]) {
    if (custom(part)) continue;
    const pic = rig.changed.get(rig.prim[part].material) || rig.get(part);
    if (part === "skin") skin(pic, amount, rig.sex === "F" ? (opt.featureInk || 0) / 100 : 0);
    else if (part === "white") sclera(pic, amount);
    else linework(pic, amount, part === "brow");
    rig.assign(part, pic);
  }
}
