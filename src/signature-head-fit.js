// The fitted hair arrives after garment assembly. Seat the metalwork on
// its final contour, then bake the fit into the ordinary VRM positions.
import { BufferGeometry, BufferAttribute, Ray, Vector3 } from "three";
import { bounds, stream, syncBounds } from "./fit.js";
import { materialRole } from "./avatar.js";
import { headpieceNames } from "./signature-head-data.js";
import { traitSides } from "./sides.js";

const { abs, min, max, atan2, hypot, sin, cos, PI } = Math;
const clamp = (x, lo, hi) => min(hi, max(lo, x));
const seats = {
  crossedPins: [0.72, -17],
  orbitClip: [0.76, -13],
  ribbonBow: [1.05, 9],
  laceRibbons: [0.96, -9],
  sunwing: [1.01, 0],
};
const closeCrops = new Set([
  "AllHair-caesar", "AllHair-quiff", "AllHair-ivy", "AllHair-neat", "AllHair-221",
  "AllHair-high-short", "AllHair-afro-short", "Tio",
]);
// Slide toward the crown as the clip goes up and toward the temple as
// it goes down. Both passes use this anchor in the same scalp coordinates.
export function clipSeat(id, fit, p) {
  const [a, h] = seats[id];
  const dy = fit?.position === "high" ? 23 : fit?.position === "low" ? -20 : 0;
  // A high fade exposes the temple. Keep its low position on the visible
  // hairline as well by moving the clips a little further behind the face.
  const cut = p.locks?.AllHair ?? p.style;
  const inset = closeCrops.has(cut) ? clamp((20 - dy) / 40, 0, 1) : 0;
  let angle = a - dy * 0.0045 + 0.205 * inset;
  let height = h + dy + 8 * inset;
  // Mount near the roots of the two strongly swept cuts. Their tips
  // extend far enough to become a separate silhouette beside the face.
  if (cut === "AllHair-tempest") {
    angle = 0.55 + (a - 0.72) * 0.4 - dy * 0.0038;
  } else if (cut === "AllHair-79e95dc780163479") {
    angle = a - dy * 0.0032 - 0.07;
    height = h + 16 + dy * 0.83;
  }
  return {
    angle, height,
    scale: (fit?.scale ?? 100) / 100,
  };
}
const byName = new Map(Object.entries(headpieceNames).map(([id, name]) => ["Mazat · " + name, id]));

function pinSeat(sample, contact, { angle, height, scale }, side) {
  // Sample a 3 × 3 patch above the temple. The support radius falls off
  // quadratically so a flyaway or a distant ponytail cannot lever up a clip.
  // Fit a single sloped surface instead of bending the entire ornament to
  // every lock. The spring tongue takes up the remaining few millimetres.
  const radii = new Float32Array(9).fill(-42), gap = 14 * scale;
  sample((x, y, z) => {
    const u = 120 * (atan2(side * x, z) - angle), v = y - height;
    if (abs(u) > 52 || abs(v) > 52) return;
    const r = hypot(x, z) + 0.0033 * (y + 14) ** 2 - 120;
    for (let i = 0; i < 9; i++) {
      const dx = u - gap * ((i % 3) - 1);
      const dy = v - gap * (Math.floor(i / 3) - 1);
      radii[i] = max(radii[i], r - 0.032 * (dx * dx + dy * dy));
    }
  });
  let dx = 0, dy = 0;
  for (let j = 0; j < 3; j++) {
    dx += radii[3 * j + 2] - radii[3 * j];
    dy += radii[6 + j] - radii[j];
  }
  dx = clamp(dx / (6 * gap), -0.42, 0.42);
  dy = clamp(dy / (6 * gap), -0.4, 0.4);
  const center = max(...radii.map((r, i) => r - gap * (dx * (i % 3 - 1) + dy * (Math.floor(i / 3) - 1))));
  // A lock sweeping past the edge of a clip can lift its center off the
  // hair. Check actual support along the jaw before placing the hardware.
  const support = contact(side * angle, height, scale) + 0.0033 * (height + 14) ** 2 - 120;
  const mount = clamp(min(0.57 * center + 0.43 * radii[4], support + 4 * scale), -27, 50);
  return (x, y, z) => {
    const a = atan2(x, z);
    const u = 120 * (a * side - angle), v = max(y - height, -24);
    const r = mount + clamp(dx * u + dy * v, -10 * scale, 13 * scale);
    return [x + r * sin(a), y, z + r * cos(a)];
  };
}

function ease(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
function bandSeat(sample, id, locks, cut) {
  // Estimate one smooth arch from the cross-section through both temples.
  // The lower of two opposing samples rejects a stray tuft or single pony.
  // Each range is in half-circles with 48 samples from front to back.
  const goggle = id === "workshopGoggles", phones = id === "headphones";
  const coils = !goggle && (cut === "AllHair-afro-short" || cut === "AllHair-high-short");
  const n = 96, units = n / (2 * PI), step = 118 / units;
  const radius = new Float32Array(n).fill(92);
  const rise = phones ? 17 : 29;
  const angle = (x, y, z) => goggle ? atan2(x, z * 118 / 130) : atan2(x, (y + 42) * 118 / 143);
  const lateral = (a, y, z) => goggle ? y + 19 - 13 * cos(a) : z + 6 - rise * cos(a);
  const distance = (x, y, z) => hypot(x, goggle ? z * 118 / 130 : (y + 42) * 118 / 143);
  sample((x, y, z) => {
    const a = angle(x, y, z), d = abs(lateral(a, y, z));
    if (d > 34 || (!goggle && abs(a) > 1.93)) return;
    const r = distance(x, y, z);
    if (r > 153) return;
    const k = units * a;
    for (let t = Math.round(k) - 3; t <= Math.round(k) + 3; t++) {
      const i = (t + n) % n;
      radius[i] = max(radius[i], r - 0.015 * d * d - 0.018 * ((k - t) * step) ** 2);
    }
  });
  function measure(start, end) {
    const values = [];
    for (let i = start; i <= end; i++) {
      const left = radius[i], right = radius[(n - i) % n];
      const gap = abs(left - right);
      values.push(min(left, right) + min(gap * 0.5, 3) * ease(23, 10, gap));
    }
    return values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
  }
  // A front cowlick can occupy the entire center lane. Cap its influence
  // using the nearby left and right roots so the hoop still sits on hair.
  const top = min(measure(0, 6), measure(4, 8) + 0.75, goggle ? 137 : 141) - 0.9;
  const side = clamp(measure(22, 26), phones ? 109 : coils ? 105 : 95, goggle ? 125 : 123);
  const rear = goggle ? min(measure(41, 48), 127) : top;
  const shoulder = clamp(measure(9, 15) - 0.5 * (top + side), -3, coils ? 15 : 8);
  const arch = (a) => {
    const c = cos(a);
    const peak = c < 0 ? rear : top;
    return side + (peak - side) * c * c + shoulder * sin(2 * a) ** 2 * ease(-0.24, 0.53, c);
  };
  // Compress only the narrow strip under the band. Ease off toward long
  // bunches, cowlicks and tails so they keep their volume and spring weights.
  const seat = side - 118;
  locks((x, y, z) => {
    const a = angle(x, y, z), d = abs(lateral(a, y, z));
    const band = (coils ? ease(52, 21, d) : ease(37, 16, d)) * (goggle ? 1 : ease(-78, -44, y));
    const cushion = phones ? ease(59, 37, hypot(y + 85, z + 8)) : 0;
    if (!band && !cushion) return;
    const r = distance(x, y, z);
    const excess = r - arch(a) + 2;
    const roll = clamp((excess + 5) / 10, 0, 1);
    const push = band * (excess > 5 ? excess : 5 * roll * roll) * (coils ? 1 : ease(40, 22, excess));
    const X = x - sin(a) * push;
    const pad = cushion * max(0, abs(X) - 102 - seat) * ease(167, 139, abs(X));
    if (!push && !pad) return;
    return [
      X - Math.sign(X) * pad,
      goggle ? y : y - cos(a) * push * 143 / 118,
      goggle ? z - cos(a) * push * 130 / 118 : z,
    ];
  });
  return (x, y, z) => {
    const a = angle(x, y, z), r = arch(a) - 118;
    if (goggle) return [x + sin(a) * r, y, z + cos(a) * r * 130 / 118];
    const cup = phones ? ease(-18, -42, y) : 0;
    const r0 = phones ? r : r - 8 * ease(-41, -72, y);
    const dx = (1 - cup) * sin(a) * r0 + cup * Math.sign(x) * seat;
    return [x + dx, y + (1 - cup) * cos(a) * r * 143 / 118, z];
  };
}

export function fitHeadpiece(model, p) {
  if (!p.headpiece || p.headpiece === "none") return;
  const { doc } = model;
  const hair = doc.nodes.find((node) => node.name === "Hair" && node.mesh != null);
  if (!hair) return;
  const scalp = bounds(model, /_HairBack_/);
  if (!scalp || !(scalp.max[0] > 0)) return;
  const unit = scalp.max[0] / 96.1;
  const Y = scalp.max[1] - 72 * unit, Z = (scalp.max[2] + scalp.min[2]) * 0.5;
  const wig = doc.meshes[hair.mesh].primitives;
  const strands = wig.filter((q) => materialRole(doc.materials[q.material].name) === "hair");
  const fields = new Set(strands.map((q) => q.attributes.POSITION));
  function locks(fn) {
    for (const idx of fields) {
      const pos = stream(model, idx);
      let changed = false;
      for (let i = 0; i < pos.length; i += 3) {
        const result = fn(pos[i] / unit, (pos[i + 1] - Y) / unit, (pos[i + 2] - Z) / unit);
        if (!result) continue;
        changed = true;
        pos[i] = result[0] * unit;
        pos[i + 1] = Y + result[1] * unit;
        pos[i + 2] = Z + result[2] * unit;
      }
      if (changed) syncBounds(doc.accessors[idx], pos);
    }
  }
  const cap = doc.meshes.flatMap((m) => m.primitives).find((q) => /_HairBack_/.test(doc.materials[q.material].name));
  const points = stream(model, cap.attributes.POSITION);
  const capIds = new Set(stream(model, cap.indices));
  function sample(fn) {
    for (const id of capIds) {
      const k = id * 3;
      fn(points[k] / unit, (points[k + 1] - Y) / unit, (points[k + 2] - Z) / unit);
    }
    locks(fn);
  }
  function contact(angle, height, scale) {
    const center = new Vector3(0, Y + unit * height, Z);
    const rays = [-1, 0, 1].map((i) => {
      const a = angle + i * 0.045 * scale;
      return new Ray(center, new Vector3(sin(a), 0, cos(a)));
    });
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
    let r = 0;
    for (const q of [cap, ...strands]) {
      const pos = stream(model, q.attributes.POSITION), ix = stream(model, q.indices);
      for (let k = 0; k < ix.length; k += 3) {
        const i = 3 * ix[k], j = 3 * ix[k + 1], l = 3 * ix[k + 2];
        if (center.y < min(pos[i + 1], pos[j + 1], pos[l + 1]) ||
            center.y > max(pos[i + 1], pos[j + 1], pos[l + 1])) continue;
        a.fromArray(pos, i);
        b.fromArray(pos, j);
        c.fromArray(pos, l);
        for (const ray of rays)
          if (ray.intersectTriangle(a, b, c, false, hit)) r = max(r, hit.distanceToSquared(center));
      }
    }
    return Math.sqrt(r) / unit;
  }
  const items = traitSides(p, "headpiece");
  for (const q of wig) {
    const id = byName.get(doc.materials[q.material].name);
    if (!id) continue;
    const item = items.find((x) => x.id === id);
    let right, left;
    if (Object.hasOwn(seats, id)) {
      const anchor = clipSeat(id, item?.fit, p);
      if (item?.side !== "left") right = pinSeat(sample, contact, anchor, -1);
      if (item?.side !== "right") left = pinSeat(sample, contact, anchor, 1);
    } else {
      left = right = bandSeat(sample, id, locks, p.locks?.AllHair);
    }
    const attr = q.attributes, pos = stream(model, attr.POSITION);
    for (let i = 0; i < pos.length; i += 3) {
      const warp = pos[i] < 0 ? right : left;
      const [x, y, z] = warp(pos[i] / unit, (pos[i + 1] - Y) / unit, (pos[i + 2] - Z) / unit);
      pos[i] = x * unit;
      pos[i + 1] = y * unit + Y;
      pos[i + 2] = z * unit + Z;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("normal", new BufferAttribute(stream(model, attr.NORMAL), 3));
    g.setIndex(new BufferAttribute(stream(model, q.indices), 1));
    g.computeVertexNormals();
    syncBounds(doc.accessors[attr.POSITION], pos);
  }
}
