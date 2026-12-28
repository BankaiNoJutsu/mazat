// Match the light, ink and pigment range of Long Layers.
// Layout, edge weights and the places where locks turn are specific to
// each cut. All distances below are millimetres on the unfitted guide.
import { abs, clamp, ease, lift, max, min, mix, bell, atan2 } from "../shape.js";
import { edges } from "./edge.js";
import { turnLight } from "./surface40.js";
import { widthSampler } from "./contourMap.js";
import { brush } from "./streamLines.js";
import { pixie } from "./shadePixie.js";
import { bob } from "./shadeBob.js";
import { fringe } from "./shadeFringe.js";

const layouts = { 12: pixie, 27: bob, 37: fringe };

// Each group has the same ink profile as its counterpart in Long Layers.
// Inset undercuts stay together. Only the tips and the silhouette take a full stroke.
function group(name) {
  const cap = /^(crown ground|root satin)/.test(name);
  const inner =
    /^(roots |soft hairline|collar |beneath ear|nape under|fall bed|back under|tuck at nape|bob lining|shadow behind ear|root tuck|back of ear|ear arch)/.test(
      name,
    );
  const face = /^(fore |cross |inner hook|long hook|short arc|light band|framing curve|level )/.test(name);
  const fine = /^(brush across|shadow strand|longest wisp|petal |under bevel|plume pen|salon whisper)|crest/.test(
    name,
  );
  const side = /^(side (leaf|swoop|drop|flick)|light jaw|chin frame|second step|salon high drape)/.test(name);
  const outer = /^(back lap|back brush|salon |fall |side wing)/.test(name);
  const lock = /^(long hook|cross |inner hook|short arc|light band|framing curve|side flick)/.test(name);
  return { name, cap, inner, face, fine, side, outer, lock };
}
function contour(p, u, v, sample, y, id) {
  const rim = ease(0.115, 0.653, sample);
  // Keep a strong perimeter on the shared crown patch. Feather only
  // its rolled-in borders so these don't draw an extra cap from above.
  if (p.name === "root satin") {
    const inside = min(v, 1 - v);
    const end = lift(u, id === 27 ? 0.091 : 0.006, id === 27 ? 0.131 : 0.068, 0.795, 0.891);
    const turned = ease(id === 37 ? 0.097 : 0.065, id === 37 ? 0.145 : 0.116, inside);
    const centre = ease(0.311, 0.444, inside);
    const along = ease(1607, 1619, y);
    const pressed = id === 27 ? max(ease(1620, 1631, y), centre * along) : 1;
    return max(0.266, ease(0.378, 0.82, sample)) * end * turned * pressed;
  }
  if (id === 27) {
    if (p.name.startsWith("salon whisper")) return 0.235 * rim;
    if (/^light band|^framing curve|^longest wisp/.test(p.name))
      return max(0.136 * ease(0.75, 0.93, v), 0.744 * ease(0.58, 0.94, sample));
    if (/^light jaw/.test(p.name)) return max(0.36 * ease(0.75, 0.93, v), 0.893 * ease(0.36, 0.89, sample));
    if (/^fore /.test(p.name)) return max(0.26 * ease(0.734, 0.92, v), 0.95 * ease(0.27, 0.8, sample));
  }
  if (id === 37) {
    if (p.name.startsWith("level "))
      return max(0.838 * ease(0.973, 0.999, v), 0.319 * rim * ease(0.65, 0.94, v), rim * ease(0.945, 0.986, v));
    if (p.name === "nape underlayer") return 0.39 * ease(0.45, 0.823, sample);
    if (p.name.startsWith("fall outside")) return max(0.177 * ease(0.61, 0.94, v), ease(0.39, 0.867, sample));
    if (p.name.startsWith("edge of fall")) return max(ease(0.45, 0.891, sample), 0.206 * ease(0.741, 0.913, v));
    if (p.name.startsWith("petal ") || p.name.startsWith("under bevel"))
      return max(0.456 * ease(0.64, 0.91, v), 0.679 * rim);
  }
  if (p.cap) return max(ease(0.42, 0.78, sample), 0.388);
  if (p.inner) return ease(0.22, 0.719, sample);
  // On the pixie these three overlaps are short insets, never the outer cut.
  if (p.name.startsWith("side wing collected")) return max(ease(0.2, 0.733, sample), 0.367 * ease(0.878, 0.95, v));
  if (p.name.startsWith("side wing return")) return max(ease(0.41, 0.88, sample), 0.146 * ease(0.79, 0.97, v));
  if (p.name.startsWith("side swoop")) return max(ease(0.18, 0.723, sample), 0.297 * ease(0.821, 0.957, v));
  if (p.name === "brush across") return rim * 0.21;
  if (p.name.startsWith("back brush")) return max(ease(0.16, 0.771, sample), 0.233 * ease(0.81, 0.955, v));
  if (p.fine) return max(rim * mix(0.246, 0.729, ease(0.43, 0.89, v)), 0.492 * ease(0.686, 0.948, v));
  if (p.lock) return max(rim, 0.969 * ease(0.578, 0.824, v));
  if (p.face) return max(rim * mix(0.358, 1, ease(0.377, 0.693, v)), 0.909 * ease(0.668, 0.869, v));
  if (p.side) return max(rim * mix(0.46, 1, ease(0.203, 0.5, v)), 0.894 * ease(0.536, 0.796, v));
  if (p.outer) return max(rim, 0.854 * ease(0.815, 0.953, v));
  return rim;
}

// Shadow planes are laid out over the silhouette. Carry a single shape
// over all the meshes in its path rather than colouring either UV seam.
// Each fold's spine is its leading edge. Its coloured facet grows away
// from that edge and contracts to the exact same tip.
export function surface(bounds, scale) {
  const b = brush(bounds, scale);
  function fold(sign, spine, shade = 0.225, ink = 0.359, soft = 0.65) {
    const dark = [],
      fill = [];
    for (let i = 0; i < spine.length; i++) {
      const [x, y, w, d, t = 1] = spine[i];
      const a = spine[max(0, i - 1)],
        c = spine[min(i + 1, spine.length - 1)];
      const vx = c[1] - a[1],
        vy = a[0] - c[0],
        k = (-sign * d * 0.457) / max(1, Math.hypot(vx, vy));
      dark.push([x, y, w, t]);
      fill.push([x + k * vx, y + k * vy, d, t]);
    }
    b.wash(shade, fill, soft);
    b.line(ink, dark);
  }
  return { ...b, fold };
}
function makePaint(layout, isLong) {
  const front = surface([-120, 1433, 120, 1662], 3.17);
  const sides = [0, 1].map(() => surface([-109, isLong ? 1259 : 1409, 173, 1661], 2.62));
  const back = surface([-223, isLong ? 972 : 1394, 223, 1898], 2.61);
  layout(front, sides, back);
  return (x, y, z) => {
    let shade = 0;
    const X = abs(x);
    if (z > 18 && y > 1433 && y < 1662) shade += ease(18, 64, z) * front.get(x, y);
    if (X > 41 && y > 1259 && y < 1661) {
      const arc = 24 + atan2(-z - 24, X) * 116;
      shade += sides[x > 0 ? 1 : 0].get(arc, y) * ease(41, 80, X);
    }
    if (z < -53 || y > 1567) {
      const arc = atan2(x, -z - 24) * (133 + 43 * ease(1448, 1190, y));
      const h = mix(arc, x, max(ease(1257, 1090, y), ease(1393, 1563, y) * ease(105, 60, X), ease(1529, 1657, y)));
      const dial = y > 1552 ? 1552 + 124 * atan2(y - 1552, -z - 28) : y;
      const blend = mix(ease(-53, -132, z), ease(112, 78, X), ease(1567, 1639, y));
      shade += back.get(h, dial) * blend;
    }
    return shade;
  };
}
export function shadeGroup(h) {
  const id = h.cutIndex,
    edge = edges(id),
    layout = layouts[id],
    isLong = id === 37,
    px = id === 12;
  if (isLong) turnLight(h);
  if (edge.length * 3 !== h.pos.length) throw Error("Bake silhouette for cut " + id);
  let fields;
  h.parts[0].releasePaint = () => {
    fields = null;
  };
  for (const part of h.parts) {
    delete part.ink.fuse;
    part.ink.direct = "c";
    part.ink.subtle = true;
    const p = group(part.name);
    const vis = widthSampler(part, edge);
    part.sweep = (x, y, z, _tone, _old, u, v, under) => {
      const X = abs(x);
      const rim = contour(p, u, v, vis(u, v, under), y, id);
      const depth = ease(1682, isLong ? 1079 : 1412, y),
        fade = ease(1649, isLong ? 1044 : 1421, y);
      const warmth = (0.19 * ease(4, 85, z) + 0.077 * ease(-74, 18, z)) * lift(y, 1330, 1435, 1511, 1616);
      let value = 0.012 + 0.189 * ease(1656, 1448, y) - 0.062 * ease(1329, 1031, y) - 0.116 * bell(y - 1604, 72);
      const dip = ease(1563, 1440, y);
      const inside = ease(-16, -45, z) * ease(-186, -103, z) * ease(1540, 1393, y) * ease(123, 77, X);
      value += 0.226 * inside;
      if (p.inner) value += 0.092 * dip;
      if (p.face) value += 0.046 * ease(0.53, 0.957, v);
      if (under) value += (p.fine ? 0.036 : 0.065) * dip;
      value += (fields ??= makePaint(layout, isLong))(x, y, z);
      if (isLong) {
        const lining = p.name === "nape underlayer" || p.name.startsWith("beneath ear");
        const pocket =
          lift(y, 1203, 1330, 1464, 1521) *
          (lining ? ease(136, 106, X) * ease(-5, -26, z) : ease(128, 92, X) * ease(-21, -75, z));
        value = mix(value, 0.397 + 0.032 * ease(1353, 1477, y), pocket * (lining ? 0.99 : 0.892) * 0.3);
      } else {
        const tuck = ease(px ? 1517 : 1498, px ? 1443 : 1449, y) * ease(23, -71, z);
        value += tuck * (p.inner ? 0.133 : 0.057);
      }
      return [154 - 154 * clamp(value, -0.338, 0.71), 255 * clamp(rim), warmth, depth, fade];
    };
  }
}
