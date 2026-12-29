// Bake the cut in its neutral pose. Every stroke follows either a lock
// or a common crown chart. The resulting MToon model needs no salon code.
import { outlineField, widthSampler } from "../../../src/detailed/hair/cuts/contourMap.js";
import { ambient } from "../../../src/detailed/hair/base/visibility.js";
import { surface } from "../../../src/detailed/hair/cuts/shadeGroup.js";
import { edge, fold, liftPlane } from "../../../src/detailed/hair/cuts/flow/planes.js";
import { vec, radial, abs, bell, clamp, ease, lift, min, max, mix, sin, cos, PI, atan2 } from "./comb.mjs";

// Comb normals at the root so it reads as one surface. Let independent
// pieces turn back to their own planes as they separate over the brow.
function normals(h) {
  const N = h.nor,
    P = h.pos;
  for (const { start, stride, length, ink } of h.parts) {
    if (ink.island) continue;
    for (let i = start; i < start + stride * length; i += 3) {
      const p = vec().fromArray(P, i),
        n = vec().fromArray(N, i);
      const { y } = p;
      const dst = radial(p);
      const elevated = ease(1523, 1656, y);
      const globe = ink.role === "root";
      const bias = globe ? 0.82 : ink.role === "sheet" ? 0.34 : 0.115;
      const w =
        ease(-0.19, 0.55, n.dot(dst)) * (0.9 * elevated + bias * (1 - elevated)) * ease(1444, 1528, y);
      n.lerp(dst, w).normalize().toArray(N, i);
    }
  }
}
function atlas() {
  const top = surface([-133, -181, 133, 112], 3.6);
  const plane = surface([-440, 1360, 440, 1673], 2.76);
  const grid = (b) => ({
    fold: (s, p, colour = 0.176, line = 0.242, w = 2.73) => fold(b, s, p, colour, line, w),
    cut: (s, p, amount = 0.227) => edge(b, s, p, amount),
    lift: (p, amount = 0.107) => liftPlane(b, p, amount),
    soften: (p, amount = 0.11, w = 5) => b.wash(amount, p, w),
  });
  return {
    top: grid(top),
    plane: grid(plane),
    sample: (x, y, z) => {
      const s = atan2(x, z + 30) * 118;
      return (
        (y < 1361 ? 0 : plane.get(s, y) * ease(1361, 1403, y) * ease(1660, 1610, y)) +
        top.get(x, z) * ease(1589, 1642, y)
      );
    },
  };
}
const shapes = {
  root: [0.005, 0, 0.74],
  liner: [0.29, 0, 0.14],
  sheet: [0.021, 0.17, 0.87],
  lock: [0.008, 0.23, 0.93],
  piece: [0.028, 0.16, 0.79],
  slip: [-0.025, 0.045, 0.69],
  stroke: [0.051, 0.095, 0.43],
  band: [0.042, 0.19, 0.75],
  twist: [0.105, 0.21, 0.82],
};
// A facet is asymmetric. Fade its coloured shoulder and let the narrow
// ridge end independently. A clipped highlight marks selected turns only.
function paintLock(ink, serial) {
  const { role, side = 1, seed = serial, accent = 1, gain = 1, point = 0.3, gloss = 1 } = ink;
  const [raw, sh, rim] = shapes[role] || shapes.lock;
  const first = ink.from ?? 0.23 + 0.11 * sin(1.77 * seed);
  const end = ink.to ?? 0.96 - 0.049 * cos(seed * 3.141);
  const amount = (ink.face ?? sh) * gain;
  const width = ink.width ?? 0.19 + 0.078 * cos(seed * 2.1);
  const drift = ink.drift ?? 0.056 * sin(seed * 3.62);
  const cresc = role === "slip" || role === "stroke";
  const high = ink.peak ?? 0.716;
  const tone = ink.bias ?? raw;
  return {
    rim: ink.rim ?? rim,
    paint: (u, v, under, y, buried) => {
      const r = side > 0 ? u : 1 - u;
      const a = lift(v, first, high, high, end);
      const k = max(0.001, a);
      const at = 0.029 + width * k + drift * sin((v - 0.33) * 5.6) * k;
      let n = tone;
      if (under) n += cresc ? 0.06 : 0.19;
      n += amount * (0.66 * ease(at + 0.024, at - 0.012, r) + 0.38 * bell(r - at, 0.017 + 0.016 * a)) * a;
      n += amount * 0.53 * lift(v, 0.47, 0.71, 0.88, 1) * ease(0.76, 0.997, r);
      n += point * ease(0.715, 1, v) * (0.19 + 0.47 * buried);
      n += amount * 0.57 * ease(0.83, 1, r) * lift(v, 0.19, 0.55, 0.72, 1);
      if (ink.inset) n += ink.inset(r, v, y);
      // A small disconnected blade runs part way into a broad lock.
      if (ink.flute) {
        const [x, start, finish, lean = 0.2, weight = 0.16] = ink.flute;
        const t = clamp((v - start) / (finish - start)),
          f = sin(PI * t);
        const ridge = x + lean * t * t + 0.028 * f;
        n += weight * ease(0.006 + 0.038 * f, 0.005 * f, abs(r - ridge)) * f;
      }
      if (gloss && !under && !cresc) {
        const q = r - 0.42;
        const centre = 1576 + 3.1 * sin(seed * 2.2) + q * (4 + 3 * sin(seed));
        const lobe =
          lift(r, 0.24, 0.34, 0.43, 0.66) * lift(y, centre - 6, centre - 3, centre + 1, centre + 1.9);
        const flash = lift(r, 0.691, 0.716, 0.77, 0.795) * bell(y - centre - 1.72, 2.55);
        n -= gloss * accent * (lobe * 0.086 + flash * 0.102) * ease(0.4, 0.06, buried);
      }
      return n;
    },
  };
}
// Contact pigment under a fitted accessory is a distance field on
// the receiving hair. It follows a changed binding instead of leaving
// the old shadow behind. Sample once per vertex, before conversion to m.
function contact(h) {
  const { line, width } = h.binding;
  const curve = Array.from({ length: 97 }, (_, i) => line(i / 96));
  const field = new Float32Array(h.pos.length / 3);
  const p = vec();
  for (const { ink, start, length, stride } of h.parts) {
    if (ink.island) continue;
    for (let i = start; i < start + length * stride; i += 3) {
      p.fromArray(h.pos, i);
      let distance = Infinity;
      for (const c of curve) distance = min(distance, p.distanceToSquared(c));
      const x = Math.sqrt(distance) / width;
      field[i / 3] = 0.122 * ease(1.7, 0.94, x) + 0.054 * ease(1.04, 0.76, x);
    }
  }
  return field;
}
export function polish(h, recipe, draw, tier = 1) {
  normals(h);
  const pigment = h.binding ? contact(h) : null;
  const guide = h.finish();
  guide.recipe = recipe;
  const field = outlineField(guide, tier, true);
  // A directional visibility bake identifies overlapping sheets in 3D.
  // Use a short, stepped penumbra only on the receiving pieces, retaining
  // the open crown, broad bright faces and free ends.
  const shade = ambient(guide, 35).blocked;
  let book;
  const chart = () => {
    if (!book) {
      book = atlas();
      draw(book);
    }
    return book;
  };
  guide.parts[0].releasePaint = () => {
    book = null;
  };
  const last = recipe.floor ?? 1398;
  for (const [i, p] of guide.parts.entries()) {
    const { ink } = p,
      { role } = ink;
    ink.direct = "c";
    ink.subtle = true;
    const stroke = widthSampler(p, field),
      cover = widthSampler(p, shade);
    const shadow = pigment && !ink.island ? widthSampler(p, pigment) : null;
    const { paint, rim } = ink.facets ?? paintLock(ink, i);
    p.sweep = (x, y, z, _t, _w, u, v, under) => {
      const occ = cover(u, v, under),
        blocked = ease(0.112, 0.65, occ);
      const exposure = stroke(u, v, under);
      const top = ease(1583, 1654, y);
      const back = ease(-40, -124, z),
        inner = ease(1534, 1438, y) * ease(-185, -90, z) * back;
      const light = bell(y - 1611, 77);
      let d =
        0.007 + 0.165 * ease(1644, 1454, y) - 0.107 * light + 0.17 * inner - 0.082 * ease(1355, 1007, y);
      let broad = 1;
      if (ink.island) {
        d = 0.062 + ink.local(u, v, under, x, y, z, occ);
      } else {
        if (y > 1361) d += chart().sample(x, y, z) * (ink.chart ?? 1);
        if (role === "sheet" || role === "piece") broad = ease(1622, 1525, y);
        if (role === "lock") broad = ease(1646, 1573, y);
        if (ink.pompadour) broad = max(broad, 0.89 * ease(0.09, 0.53, v));
        // The lining sometimes reaches the surface of a rounded part.
        // It should only darken the underside of the loose lengths.
        if (recipe.base === "study-03" && role === "liner") broad = ease(1594, 1480, y);
        d += paint(u, v, under, y, occ) * broad;
        if (shadow) d += shadow(u, v, under);
      }
      const occlude = ink.cover ?? (role === "liner" ? 0.265 : 0.18);
      d += occlude * (0.41 * blocked + 0.59 * ease(0.23, 0.371, occ)) * (1 - 0.88 * top);
      // The outline mask is tied to actual free edges. Keep buried joins
      // uninked, even when the camera looks almost along the hair surface.
      let line = rim * ease(0.31, 0.84, exposure);
      if (role === "root") line = max(line, 0.265 * ease(0.04, 0.46, exposure));
      else if (!ink.island) line *= ease(0.74, 0.14, occ);
      if (role === "slip") line = max(line, 0.28 * ease(0.35, 0.93, v) * (1 - blocked));
      if (ink.tip) line = max(line, ink.tip * ease(0.879, 0.986, v) * (1 - blocked));
      if (ink.trim) line *= ink.trim(u, v, y, under);
      if (shadow) line *= ease(0.14, 0.02, shadow(u, v, under));
      // Long root segments viewed at grazing angles may be visible above
      // the base but run through its painted parting. Let the continuous
      // cap carry the upper contour. Leave the silhouette of loose tips
      // and the braid alone.
      if (!ink.island && (role === "lock" || role === "sheet" || role === "piece"))
        line *= mix(1, 0.075 + 0.531 * ease(0.736, 0.982, exposure), ease(1578, 1634, y));
      if (role === "liner") line = 0;
      const grad = ease(1650, last + 7, y);
      const dye = ink.dye ? ink.dye(u, v, under, y, z, grad) : grad;
      if (ink.grade) d += ink.grade(u, v, under, x, y, z, occ);
      const skin = ease(-2, 77, z) * lift(y, 1360, 1430, 1533, 1608) * (ink.warm ?? 0.162);
      if (!Number.isFinite(d + line + dye)) throw Error("Non-finite " + p.name);
      return [154 * (1 - clamp(d, -0.407, 0.858)), 255 * clamp(line), skin, ease(1683, last, y), dye];
    };
  }
  return guide;
}
