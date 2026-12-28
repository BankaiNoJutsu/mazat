// Continuous cel planes shared across sheets and a measured
// outline for the real silhouette. Paint once on the rest guide. Neither
// a runtime shader patch nor per-view data is needed after the bake.
import { edges } from "../edge.js";
import { sets } from "./layouts.js";
import { surface } from "../shadeGroup.js";
import { widthSampler } from "../contourMap.js";
import { abs, bell, clamp, atan2, ease, lift, max, min, mix } from "../../shape.js";

function paintCharts(spec) {
  const floor = spec.floor || 1350;
  const front = surface([-160, Math.max(1168, floor), 160, 1683], 3.13);
  const sides = [0, 1].map(() => surface([-114, Math.max(1140, floor), spec.wrapped ? 215 : 179, 1675], 2.72));
  const back = surface([-247, floor, 247, 1930], 2.63);
  spec.layout(front, sides, back);
  return (x, y, z, group) => {
    let shade = 0;
    const X = abs(x);
    // Taper the charts where the same lock is visible on two planes.
    if (z > 12 && y < 1669) shade += ease(12, 64, z) * front.get(x, y) * ease(1669, 1645, y);
    if ((X > 41 || (spec.wrapped && z < -75)) && y < 1674) {
      const arc = 24 + atan2(-z - 24, X) * 116;
      const side = spec.wrapped
        ? max(ease(41, 80, X), ease(-75, -126, z) * ease(1, 17, X) * ease(1667, 1615, y))
        : ease(41, 80, X);
      shade += sides[x > 0 ? 1 : 0].get(arc, y) * side;
    }
    if (z < -53 || y > 1567) {
      const arc = atan2(x, -z - 24) * (133 + 43 * ease(1448, 1190, y));
      const h = mix(arc, x, max(ease(1257, 1090, y), ease(1393, 1563, y) * ease(105, 60, X), ease(1529, 1657, y)));
      const latitude = y > 1552 ? 1552 + 124 * atan2(y - 1552, -z - 28) : y;
      // The raised waves have a much looser centre part. Flatten the
      // projection on top so the mark crosses the lift in one stroke.
      const dial = spec.dome
        ? mix(latitude, 1747 + (z + 28) * 1.132, ease(1597, 1632, y) * lift(z, -132, -100, 27, 69))
        : latitude;
      const blend = mix(ease(-53, -132, z), ease(112, 78, X), ease(1567, 1639, y));
      shade += back.get(h, dial) * blend;
    }
    return shade;
  };
}
function role(name) {
  if (name === "root satin") return "crown";
  if (name === "crown ground") return "ground";
  if (
    /^(collar |roots |soft hairline|nape under|shadow behind|arc core|lining|ear arch|back of ear|graduation|swept nape|underlay|beneath ear)/.test(
      name,
    )
  )
    return "liner";
  if (/( trace$|crest$|^free|^lick|filament|^overlap|^thin nape|^undulating)/.test(name)) return "fine";
  if (/^(fore |petal$|part turn|ear hook|soft split|kicked wing|silk fringe)/.test(name)) return "bang";
  if (/^(side silk|blade|ragged|ribbon[-1]|inside|curl lead|floating curl|back flick|split end)/.test(name))
    return "cheek";
  if (/^arc (secondary|overlay|sidelight)/.test(name)) return "overlap";
  if (/^arc /.test(name)) return "fall";
  return "base";
}
function edgeOf(group, u, v, sample, y, spec) {
  if (group === "crown") {
    const h = min(v, 1 - v);
    return (
      max(0.274, ease(0.378, 0.82, sample)) *
      lift(u, 0.089, 0.13, 0.795, 0.893) *
      ease(0.066, 0.119, h) *
      max(ease(1620, 1632, y), ease(0.31, 0.45, h) * ease(1607, 1619, y))
    );
  }
  if (group === "ground") return max(ease(0.42, 0.78, sample), 0.376);
  if (group === "liner") return ease(0.23, 0.765, sample);
  if (group === "fine") return max(0.233 * ease(0.67, 0.912, v), 0.689 * ease(0.47, 0.894, sample));
  if (group === "bang") return max(0.268 * ease(0.734, 0.92, v), 0.987 * ease(0.27, 0.8, sample));
  if (group === "cheek") return max(0.336 * ease(0.75, 0.934, v), 0.94 * ease(0.35, 0.869, sample));
  if (group === "overlap") return max(0.138 * ease(0.815, 0.971, v), 0.924 * ease(0.44, 0.919, sample));
  if (group === "fall") return max(0.328 * ease(0.864, 0.969, v), ease(0.288, 0.786, sample));
  return ease(0.184, 0.764, sample);
}

// On short cuts, a fine tip may turn past another patch before returning
// to the silhouette. Keep pigment on exposed edges, but carry one brushed
// surface continuously across the temple and the overlapping lock tips.
function band(id, x, y, z) {
  if (id === 0 || id === 9 || id === 6 || id === 17) {
    const side = ease(40, 73, abs(x)) * ease(86, 48, z);
    const back = ease(-58, -118, z);
    const backFall = id === 9 || id === 17 ? ease(-12, -84, z) : 0;
    const crest =
      id === 17 ? ease(41, 76, abs(x)) * lift(z, -50, 28, 81, 104) * lift(y, 1542, 1583, 1619, 1641) : 0;
    return max(crest, max(side, back) * lift(y, 1443 - 29 * backFall, 1497 - 39 * backFall, 1624, 1665));
  }
  if (id === 24) return ease(60, 91, abs(x)) * lift(y, 1411, 1469, 1612, 1655) * lift(z, -162, -91, 38, 75);
  if (id === 15) return ease(41, -68, z) * ease(1653, 1580, y) * ease(1415, 1454, y);
  return 0;
}
export function finishPaint(h) {
  const id = h.cutIndex,
    spec = sets[id],
    outline = edges(id);
  if (!outline || outline.length * 3 !== h.pos.length) throw Error("Bake silhouette for cut " + id);
  const bottom = spec.bottom || 1412;
  let charts;
  h.parts[0].releasePaint = () => {
    charts = null;
  };
  for (const p of h.parts) {
    delete p.ink.fuse;
    p.ink.direct = "c";
    p.ink.subtle = true;
    const group = spec.role?.(p.name, p) ?? role(p.name);
    const sample = widthSampler(p, outline);
    const ink = spec.region?.(group, p, h);
    p.sweep = (x, y, z, _tone, _old, u, v, under) => {
      const X = abs(x),
        edge = sample(u, v, under);
      const cohesive = band(id, x, y, z);
      let rim = ink?.edge?.(edge, u, v, y) ?? edgeOf(group, u, v, edge, y, spec);
      if (cohesive > 0) {
        // Retain the line against the face and ears. Exclude projected
        // slivers between stacked sheets, including small swept tips.
        const ear = ease(1517, 1554, y) * ease(-56, -16, z);
        const cutout = lift(z, -100, -52, 52, 88) * ease(1554, 1516, y);
        const end = id === 9 || id === 17 || id === 15 ? ease(-18, -100, z) : 0;
        const bottom = ease(1496 - 52 * end, 1449 - 27 * end, y);
        const open = max(bottom, cutout, ear * ease(24, 61, z) * ease(1584, 1544, y));
        rim = mix(rim, 0.66 * ease(0.895, 0.999, edge), cohesive * (1 - 0.86 * open));
      }
      // These short tips can be seen edge-on from the crown but are
      // surrounded by the same swept sheet at the temple.
      if (id === 9 && /^(brushed back|tight side)/.test(p.name)) {
        rim *= 1 - 0.97 * lift(y, 1535, 1560, 1610, 1635) * lift(z, -128, -94, -10, 24);
      }
      if (id === 17)
        rim *=
          1 -
          0.96 *
            max(
              lift(y, 1510, 1542, 1633, 1656) * lift(z, -111, -74, 34, 62),
              ease(42, 82, X) * lift(z, 5, 44, 74, 100) * lift(y, 1542, 1583, 1602, 1628),
            );
      const depth = ease(1682, bottom, y),
        fade = ease(1649, bottom + 9, y);
      const warmth = (0.19 * ease(4, 85, z) + 0.077 * ease(-74, 18, z)) * lift(y, 1330, 1435, 1511, 1616);
      let value = 0.012 + 0.189 * ease(1656, 1448, y) - 0.062 * ease(1329, 1031, y) - 0.116 * bell(y - 1604, 72);
      const dip = ease(1563, 1440, y);
      const inside = ease(-16, -45, z) * ease(-186, -103, z) * ease(1540, 1393, y) * ease(123, 77, X);
      value += 0.226 * inside;
      const unified = value;
      if (group === "liner") value += 0.092 * dip;
      if (group === "bang") value += 0.046 * ease(0.53, 0.957, v);
      if (under) value += (group === "fine" ? 0.036 : 0.065) * dip;
      const layer = ink?.layer?.(x, y, z, u, v, under) ?? 1;
      const field = layer > 0 || cohesive > 0 ? (charts ??= paintCharts(spec))(x, y, z, group) : 0;
      value += layer * field;
      if (spec.bob)
        value += ease(1499, spec.hem || 1443, y) * ease(23, -71, z) * (group === "liner" ? 0.133 : 0.056);
      if (ink?.shade) value = ink.shade(value, x, y, z, u, v, under);
      if (cohesive > 0) value = mix(value, unified + field, cohesive);
      return [154 - 154 * clamp(value, -0.338, 0.71), 255 * clamp(rim), warmth, depth, fade];
    };
  }
}
