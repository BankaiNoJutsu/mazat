import { bell, clamp, mix, pixel, put, rgb, smooth, tint } from "./paint.js";
import { paintLashes } from "./lashes.js";
import { makeupInk } from "../cosmetics.js";

// Vertices on the upper and lower rims of the shared 1024px face atlas.
// Measuring outwards from these edges keeps the paint on the right part
// of the lid as the socket is reshaped, closed, tilted or resized.
const upper = [[580, 563], [610, 561], [613, 550], [619, 538], [629, 527], [643, 519],
  [659, 515], [677, 514], [694, 516], [709, 521], [723, 526], [734, 533], [741, 541], [802, 522]];
const lower = [[580, 558], [610, 561], [612, 570], [618, 579], [628, 586], [642, 591],
  [657, 594], [673, 596], [688, 595], [704, 591], [717, 584], [726, 575], [732, 564],
  [739, 552], [741, 541], [802, 552]];

function heightAt(line, x) {
  const next = line.findIndex(([a]) => a > x);
  const [a, y] = line[next - 1], [b, v] = line[next];
  return y + (v - y) * (x - a) / (b - a);
}
function dab(pic, x, y, color, alpha) {
  if (alpha < 0.002) return;
  const data = pic.data;
  let k = (y * 1024 + x) * 4;
  for (let c = 0; c < 3; c++, k++)
    data[k] = Math.round(data[k] + (color[c] - data[k]) * clamp(alpha));
}
function pair(pic, x, y, color, alpha) {
  dab(pic, x, y, color, alpha);
  dab(pic, 1023 - x, y, color, alpha);
}

// Lid depth, wrap length past the outside corner, height of the tip,
// edge feather, and the depth of the lower rim. Units are atlas pixels.
const shadows = {
  wash:   { lid: 13, wing: 35, tip: 530, feather: 9, lower: 8 },
  halo:   { lid: 15, wing: 24, tip: 525, feather: 9, lower: 13 },
  sweep:  { lid: 15, wing: 43, tip: 518, feather: 7, lower: 9 },
  sunset: { lid: 14, wing: 42, tip: 531, feather: 4, lower: 10 },
};

function eyes(pic, m, sex) {
  const ink = rgb(makeupInk(m, sex).lashColor), shadow = rgb(m.shadowColor);
  const base = pixel(pic, 360, 512);
  const warmth = mix(base.map((c, i) => c * [0.69, 0.46, 0.55][i]), shadow, 0.18);
  const smoked = mix(shadow, [46, 18, 33], 0.48);
  const halo = m.shadow === "halo", sweep = m.shadow === "sweep", sunset = m.shadow === "sunset";
  const under = halo ? mix(shadow, [255, 88, 111], 0.51) : mix(shadow, smoked, 0.14);
  const light = mix(shadow, [255, 239, 208], 0.91);
  const style = shadows[m.shadow], strength = m.shadowStrength / 100;
  // The rim tint depends only on the row. Reuse it across both sockets.
  const rimColors = style && Array.from({ length: 36 }, (_, i) =>
    mix(shadow, under, smooth(0, 36, i + 0.5)));
  const weight = m.lower === "fine" ? 0.69 : m.lower === "outer" ? 1 : 0.76;
  for (let x = 581; x < 800; x++) {
    const X = x + 0.5;
    const u = (X - 610) / 131;
    const top = heightAt(upper, X), bottom = heightAt(lower, X);
    const outer = smooth(0.45, 1, u), inner = smooth(-0.05, 0.39, u);
    // Follow the two lid margins, then meet at one point. A faint wash
    // behind the shape and a narrow, saturated core keep a clean edge.
    const tip = style && clamp((X - 741) / style.wing);
    const lift = style && (X < 694 ? top - style.lid * (0.4 + inner * 0.6)
      : 516 - style.lid + (style.tip - 516 + style.lid) * ((X - 694) / (47 + style.wing)) ** 1.55);
    const drop = style && (X < 704 ? bottom + style.lower * smooth(0.12, 0.62, u)
      : 591 + style.lower + (style.tip - 591 - style.lower) * ((X - 704) / (37 + style.wing)) ** 1.23);
    const upperStrength = (sweep ? 0.38 : 0.55) + 0.46 * outer;
    const lowerStrength = halo ? bell(u - 0.64, 0.39) : smooth(0.36, 1.06, u) * (sunset ? 0.86 : 0.77);
    const towardTip = smooth(0.86, 1.13, u);
    const edge = smooth(m.lower === "fine" ? 0.29 : 0.47, 0.82, u) * smooth(1, 0.91, u);
    const intensity = style && strength * inner * (1 - tip ** 4);
    for (let y = 462; y < 638; y++) {
      const v = y + 0.5, a = top - v, b = v - bottom;
      if (intensity && v > lift - 35 && v < drop + 23) {
        const lowerRim = smooth(533, 569, v);
        const d = Math.min(v - lift, drop - v);
        const rim = smooth(-style.feather, style.feather * 0.62, d);
        const haze = smooth(-23, 6, d);
        const pigment = y < 533 ? shadow : y >= 569 ? under : rimColors[y - 533];
        const opacity = upperStrength + (lowerStrength - upperStrength) * lowerRim;
        const hit = intensity * (opacity + (1 - opacity) * towardTip);
        pair(pic, x, y, pigment, hit * (0.75 * rim + 0.25 * haze));
        if (sweep) {
          const wedge = outer * smooth(0.98, 0.42, tip) * smooth(-2, 8, d);
          pair(pic, x, y, smoked, strength * wedge * 0.48);
        }
        if (halo || sunset) {
          const flash = bell(u - 0.46, 0.16) * bell(a - 14, 2.3);
          pair(pic, x, y, light, strength * (0.82 * flash + (halo ? bell(u - 0.43, 0.19) * bell(a - 11, 8) * 0.37 : 0)));
        }
      }
      if (b < 0 || x >= 741) continue;
      if (m.underEye)
        pair(pic, x, y, warmth, m.underEye / 100 * bell(b - 4, 7.4) * bell(u - 0.61, 0.31) * 0.86);
      if (m.lower === "none") continue;
      const root = smooth(1.35 + 3.65 * edge * weight, 0.8 * edge, b);
      pair(pic, x, y, ink, root * edge * weight);
    }
  }
  // Lower lash tips are independent of the upper strip. Use local coordinates
  // so the last brushstroke always follows the corner as it rises.
  const strokes = {
    outer: [[713, 10, 5, 2.3], [721, 12, 5, 3.3]],
    dots: [[686, 0, 2, 1.4], [699, 0, 2.5, 2.1], [711, 0, 2, 2.4]],
    fan: [[692, 3, 4, 1.6], [707, 7, 6, 2.3], [719, 10, 5, 2.7]],
  };
  for (const [x0, dx, dy, w] of strokes[m.lower] ?? []) {
    const y0 = heightAt(lower, x0);
    for (let x = x0 - 4; x < x0 + dx + 5; x++)
      for (let y = Math.floor(y0) - 3; y < y0 + dy + 4; y++) {
        const t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy));
        const r = m.lower === "dots" ? Math.hypot(x - x0, (y - y0 - dy) * 0.69) - w :
          Math.hypot(x - x0 - t * dx, y - y0 - t * dy) - w * (1 - t);
        pair(pic, x, y, ink, 0.93 * smooth(0.82, -0.55, r));
      }
  }
}

function cheeks(pic, m) {
  const blush = rgb(m.blushColor), strength = m.blushStrength / 100;
  if (m.blush !== "none" && strength) {
    for (let x = 512; x < 839; x++)
      for (let y = 582; y < 739; y++) {
        const dx = x - 698, dy = y - 633;
        const high = smooth(590, 620, y);
        let alpha;
        if (m.blush === "lift") alpha = 0.47 * bell(dx - 22, 56) * bell(dy + 0.36 * dx + 1, 18);
        else if (m.blush === "bridge")
          alpha = (0.38 * bell(x - 512, 209) + 0.24 * bell(dx, 64)) * bell(dy - 1, 24);
        else alpha = 0.51 * bell(dx, 55) * bell(dy, 22);
        if (m.blush === "strokes") {
          alpha *= 0.77;
          const u = dx + 0.44 * (dy - 3) + 9;
          if (Math.abs(u) < 30)
            alpha += 0.49 * smooth(2.25, 0.72, Math.abs(u - Math.round(u / 11) * 11)) *
              smooth(10 - 0.13 * Math.abs(u), 3, Math.abs(dy - 3 + 0.06 * u));
        }
        pair(pic, x, y, blush, strength * high * alpha);
      }
  }
  // A tiny reflected brushmark just below the lower lid. Match its warmth
  // to the current skin so the same cheek color can be worn across tones.
  if (m.blush !== "none" && strength) {
    const glint = mix(pixel(pic, 678, 620), [255, 243, 231], 0.9);
    for (let y = 613; y <= 628; y++) for (let x = 662; x < 696; x++) {
      const dx = x - 677;
      const d = Math.hypot(dx / 5.6, (y - 620 + dx * 0.19) / 3.12);
      pair(pic, x, y, glint, strength * 1.15 * smooth(1.48, 0.33, d));
    }
  }
  // Side labels follow the character's own left and right.
  const spots = { eye: [[713, 625, 3.6]], cheek: [[685, 672, 4.1]], lip: [[591, 800, 3.5]],
    pair: [[713, 624, 3.4], [725, 631, 2.5]] };
  for (const [x0, y0, size] of spots[m.mark] ?? []) {
    const xc = m.markSide === "left" ? x0 : 1023 - x0;
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++)
      dab(pic, xc + x, y0 + y, [47, 24, 31], 0.93 * smooth(size + 0.96, size - 0.66, Math.hypot(x, y * (y0 < 640 ? 0.66 : 1))));
  }
}

// Work on the UV seam used by the mouth morphs, including the base mouth.
// Leave the ink over the teeth intact and the corners tapered on smiles.
function lips(pic, m, lipstick, mouth) {
  const gloss = m.finish === "gloss", stain = m.finish === "stain";
  const size = mouth === "petal" ? 1.22 : mouth === "sulk" || mouth === "bow" ? 1.08 : 1;
  const light = mix(lipstick, [255, 244, 215], 0.89);
  for (let y = 749; y < 806; y++) for (let x = 448; x < 576; x++) {
    const u = (x + 0.5 - 512) / 60, r = Math.abs(u);
    const span = Math.max(0, 1 - r * r);
    const h = (y + 0.5 - 775.6) / size;
    const lip = h < 0 ? 8.1 + 3.4 * bell(r - 0.27, 0.17) - 1.6 * bell(r, 0.14) : 12.4;
    const edge = smooth(lip * span ** 0.7 + 2.2, lip * span ** 0.7 - 2.3, Math.abs(h));
    const opacity = (stain ? bell(r, 0.57) * bell(h, 8.9) : edge * (1 - 0.46 * r)) *
      smooth(0.93, 0.46, r) * m.lipStrength / 100;
    if (!opacity) continue;
    const base = pixel(pic, x, y);
    tint(base, lipstick, opacity * (h < 0 ? 1 : 0.83) * (0.26 + 0.74 * smooth(0, 3.7, Math.abs(h))));
    if (gloss) {
      const shine = bell(h - 7.6 + u * u * 6.5, 1.76) *
        (smooth(0.21, 0.1, Math.abs(u + 0.13)) + smooth(0.1, 0.014, Math.abs(u - 0.19)));
      tint(base, light, shine * opacity * 1.13);
    }
    put(pic, x, y, base);
  }
}

export function applyMakeup(rig, opt) {
  const m = opt.makeup;
  if (!m) return;
  if (!opt.customLash && (m.lashes !== "base" || m.lashColor || m.liner !== "none"))
    rig.assign("lash", paintLashes(rig.get("lash"), m, rig.sex, rig.eye));
  const lids = m.lower !== "none" || m.shadow !== "none" || m.underEye;
  const complexion = m.blush !== "none" || m.mark !== "none";
  const lipstick = m.finish !== "base" && m.lipStrength;
  const id = rig.prim.skin.material;
  if (opt.customFace || !(lids || complexion || lipstick)) return;
  const pic = rig.changed.get(id) || rig.get("skin");
  if (pic.width !== 1024 || pic.height !== 1024) return;
  if (lids) eyes(pic, m, rig.sex);
  if (complexion) cheeks(pic, m);
  if (lipstick) lips(pic, m, opt.lipstick || [193, 73, 78], opt.mouth);
  rig.assign("skin", pic);
}
