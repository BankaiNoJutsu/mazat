// Long Layers. Keep the same vertices, normals, skin weights and UV
// islands. Paint the clumps as one surface. Treat
// the flyaway, silhouette and fringe independently of the colour.
import { abs, clamp, ease, lift, max, mix, bell } from "../shape.js";
import { turnLight } from "./surface40.js";
import { edges } from "./edge.js";
import { widthSampler } from "./contourMap.js";
import { paintFields } from "./streamLines.js";

function group(name) {
  const cap = /^(crown ground|root satin)/.test(name);
  const undercoat = /^(roots |soft hairline|collar |beneath ear|nape under)/.test(name);
  const face = /^(fore |glance)/.test(name),
    tip = /crest|glance/.test(name);
  const wisp = name === "lifted crescent";
  const side = /^(frame |echo |fluted fall |lower lip )/.test(name);
  const tail = /^(fall (wave|core|fold|inner)|around |turn |slipstream |breath )/.test(name);
  const thin = /^(turn |breath |slipstream )/.test(name);
  const curl = name.startsWith("fluted fall");
  return { cap, undercoat, face, tip, wisp, side, tail, thin, curl, name };
}
// A stroke at the silhouette is independent from ink painted on the
// material. It stays a single line around a changing, moving contour.
// Supply explicit weights here because the last pass faded them out
// along with the engraved ridges and micro-shadows.
function contour(p, v, exposed) {
  const rim = ease(0.115, 0.653, exposed);
  if (p.wisp) return 1;
  if (p.cap) return max(ease(0.42, 0.78, exposed), 0.388);
  if (p.name === "nape underlayer") return 0.5 * ease(0.33, 0.83, exposed);
  if (p.undercoat) return ease(0.2, 0.657, exposed);
  // A little drawing on the inset framing locks and the last
  // few millimetres of the fringe. Keep the rear sheets joined.
  if (p.face) {
    if (p.tip) return max(rim * mix(0.206, 0.633, ease(0.53, 0.92, v)), 0.367 * ease(0.734, 0.94, v));
    return max(rim * mix(0.36, 1, ease(0.357, 0.67, v)), 0.936 * ease(0.657, 0.803, v));
  }
  if (p.side) {
    if (p.curl) return max(rim, 0.99 * ease(0.412, 0.727, v)) * (1 - 0.79 * ease(0.942, 1, v));
    if (p.name.startsWith("lower lip ")) return max(rim, 0.69 * ease(0.2, 0.69, v));
    return max(rim * mix(0.456, 1, ease(0.2, 0.48, v)), 0.9 * ease(0.513, 0.773, v));
  }
  if (/^edge of fall|^fall edge/.test(p.name)) return ease(0.315, 0.739, exposed);
  if (p.tail) {
    if (p.name.startsWith("breath ")) return max(0.926, rim);
    if (p.thin) return max(rim, 0.768 * ease(0.454, 0.76, v));
    return max(rim, 0.886 * ease(0.817, 0.94, v));
  }
  return rim;
}
export function longPaint(h) {
  const outline = edges(40);
  turnLight(h);
  let fields;
  h.parts[0].releasePaint = () => {
    fields = null;
  };
  for (const part of h.parts) {
    delete part.ink.fuse;
    part.ink.direct = "c";
    const p = group(part.name);
    const vis = widthSampler(part, outline);
    part.sweep = (x, y, z, _tone, _edge, u, v, under) => {
      const X = abs(x),
        dy = ease(1656, 1448, y),
        end = ease(1329, 1031, y);
      const face = ease(4, 85, z),
        temple = ease(-74, 18, z);
      const dip = ease(1563, 1440, y);
      const rim = contour(p, v, vis(u, v, under));
      const depth = ease(1682, 1079, y),
        fade = ease(1649, 1044, y);
      const warmth = (0.19 * face + 0.077 * temple) * lift(y, 1330, 1435, 1511, 1616);
      if (p.wisp) return [154 - 154 * (0.025 + 0.1 * v), 255 * rim, 0, depth, 0];
      let value = 0.012 + 0.189 * dy - 0.062 * end;
      const inside = ease(-16, -45, z) * ease(-186, -103, z) * ease(1540, 1393, y) * ease(123, 77, X);
      value += 0.226 * inside;
      value -= 0.116 * bell(y - 1604, 72);
      const lining = p.name === "nape underlayer";
      const pocket =
        lift(y, 1203, 1330, 1464, 1521) *
        (lining ? ease(136, 106, X) * ease(-5, -26, z) : ease(128, 92, X) * ease(-21, -75, z));
      if (p.undercoat) value += 0.092 * dip * (1 - pocket);
      if (p.face) value += 0.046 * ease(0.53, 0.957, v);
      if (under) value += (p.thin ? 0.036 : 0.065) * dip * (1 - pocket);
      value += (fields ??= paintFields())(x, y, z);
      // Take the underside colour around the long, free cheek curl.
      // One tapered turn is enough to explain the ribbon's entire sweep.
      if (p.curl) {
        const bend = lift(v, 0.34, 0.61, 0.762, 0.996);
        const liftEdge = ease(0.074, 0, u - 0.07 - 0.194 * bend);
        value += liftEdge * bend * 0.205;
        value -= lift(v, 0.389, 0.57, 0.648, 0.777) * bell(u - 0.64, 0.285) * 0.155;
      }
      value = mix(value, 0.397 + 0.032 * ease(1353, 1477, y), pocket * (lining ? 0.99 : 0.892) * 0.3);
      return [154 - 154 * clamp(value, -0.338, 0.71), 255 * clamp(rim), warmth, depth, fade];
    };
  }
}
