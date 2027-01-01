import { Matrix4, Vector3 } from "three";
import { stream, syncBounds } from "./fit.js";
import { bindMatrices } from "./sculpt.js";
import { sat, smooth, geometric, liftNormals } from "./detailed/fit/warp.js";

export const dressPattern = /dress|sheath|gown|yukata|robe|tunic|apron|academy uniform|travel coat|corset set/i;
// Positions in this field are measured in hip half-widths (x, z) and
// hip-to-knee lengths (drop). Zero drop is the top of the thigh.
// A broad shape needs to distribute the forward swing across a wider
// area. Fitted cuts rely more on the shin just above the knee.
const cuts = {
  straight: { frontEnd: 0.31, power: 0.6, lift: 0.85, start: 0.2, end: 0.8, backWidth: 0.52 },
  pleated: { frontEnd: 0.25, power: 0.6, lift: 0.5, start: 0.125, end: 0.39, backWidth: 2.1 },
  bell: { frontEnd: 0.36, power: 0.7, lift: 0.14, start: 0.05, end: 0.31, backWidth: 2.1 },
  gathered: { frontEnd: 0.415, power: 0.7, lift: 0.28, start: 0.2, end: 0.44, backWidth: 2.1 },
};
const mix = (a, b, t) => a + (b - a) * t;

// A one-piece may also have sleeves, shoes and a body-shaped underlayer.
// Only a continuous panel reaching across the centre below the hip can
// carry an entire skirt. Look at the indexed surface, not the shared mesh.
function cut(info, p, vertices, hip, length) {
  if (info.skirt) return info.bell ? "bell" : info.flared ? "pleated" : "straight";

  // Skip the standard body topology used for fitted underlayers.
  if (p.length === 5035 * 3) return;
  const unit = hip.x;
  let width = 0, front = 0, peak = 0, longest = 0;
  for (const i of vertices) {
    const drop = (hip.y - p[3 * i + 1]) / length;
    longest = Math.max(longest, drop);
    if (drop < 0.12 || drop > 1.1) continue;
    const x = Math.abs(p[3 * i]) / unit, z = (p[3 * i + 2] - hip.z) / unit;
    width = Math.max(width, x);
    if (x < 0.65 && z > 0.75) {
      front++;
      if (drop < 0.66) peak = Math.max(peak, z);
    }
  }
  if (front < 2 || width < 1.3) return;
  if (longest < 1.5 && peak * unit / length > 0.515) return "bell";
  return width * unit / length < 0.674 ? "straight" : "gathered";
}

// The farther a panel hangs from the thigh axis, the farther an inward
// twist carries it sideways. A hard left/right seam reverses the centre
// triangles. Spread that transition across the cloth and ease into the
// nearer leg at the outside. The seat needs a much narrower blend.
function sharing(x, width, rate) {
  let u = Math.abs(x) / width;
  u *= 1 + rate * Math.min(0.9, u * u);
  return 0.5 + Math.sign(x) * 0.5 * (u < 0.8 ? u : 1 - 0.2 * Math.exp(-5 * (u - 0.8)));
}

// Cross-fade from one thigh to the other across the front. Approach
// independent lower legs gradually for cuts that reach below the knee.
function leftShare(kind, dress, x, z, drop, ratio) {
  const top = smooth(0.34, 0, drop);
  let span, rate;
  if (kind === "straight") {
    span = 2.48 + 0.88 * smooth(0, 0.46, drop) + 0.48 * top;
    span += 0.84 * ratio * smooth(0.52, 0.2, drop);
    if (!dress) span += 0.33 * smooth(0.12, 0.5, drop);
    if (dress) span += 0.7 * smooth(0.5, 0.78, drop);
    span = mix(span, dress ? 4.3 : 3.28, smooth(0.55, 1.15, drop));
    rate = 1.43 * smooth(0.84, 0.36, drop);
  } else {
    if (kind === "pleated") span = 2.3 + ratio * 0.36 + 1.35 * smooth(0, 0.94, drop) + 0.46 * top;
    else span = kind === "bell" ? 5.45 + 1.7 * top : 4.15 + 0.35 * top;
    span = mix(span, 4.9, smooth(0.55, 1.15, drop));
    rate = kind === "pleated" ? 0.8 : 0.2;
  }
  const width = mix(cuts[kind].backWidth, span, smooth(-0.32, 0.69, z));
  const hem = dress ? smooth(1.1, 1.65, drop) : smooth(1.17, 1.91, drop);
  return sharing(x, mix(width, 0.87, hem), rate);
}

function skirtWeights(kind, dress, x, z, drop, ratio, lowerFit) {
  const { frontEnd, power, lift, start, end } = cuts[kind];
  const bell = kind === "bell", straight = kind === "straight", train = dress && !bell;
  const front = smooth(-0.28, 0.86, z), ax = Math.abs(x);
  let left = leftShare(kind, dress, x, z, drop, ratio);

  // Ramp from pelvis to legs. Keep the back anchored longer so the cloth
  // stays over the seat as the front is lifted by the advancing knee.
  const startLeg = -0.27;
  const share = sat((drop - startLeg) / (frontEnd - startLeg));
  const forward = Math.pow(mix(share, smooth(startLeg, frontEnd, drop), 0.12), power);
  let seat = bell ? 0.5 : 0.63;
  if (straight)
    seat = 1 - 0.42 * smooth(0.4, 1.3, drop) * smooth(1.75, 1.32, drop) * smooth(1.36, 0, ax);
  if (train) seat = mix(seat, 1, smooth(0.26, 0.63, drop));
  let leg = mix(seat * smooth(-0.01, 0.43, drop), forward, front);
  if (straight && !dress && lowerFit && leg) {
    // With less room in front, the advancing thigh must carry its own
    // panel sooner. Keep the centre shared and anchor the back longer
    // on the pelvis so the opposite leg cannot drag it across the seat.
    const snug = lowerFit * 0.01 * smooth(-0.26, 0.04, drop) * smooth(1.3, 0.66, drop);
    left = sat(left + (left - 0.5) * 0.63 * snug * front * smooth(0, 0.45, ax));
    leg = sat(leg + snug * mix(-0.25, 0.023, front));
  }

  // Transfer part of each leg's influence to the shin, even above the
  // joint. The broad front panels can then swing clear of a bent knee.
  const shin = train
    ? smooth(0.33 + 0.33 * front, 1.58 + 0.05 * front, drop)
    : smooth(0.5 + 0.16 * front, 1.38 + 0.16 * front, straight ? drop : drop - 0.17);
  const frontPanel = smooth(0.01, 1.24, z) * smooth(2.15, 1.35, ax);
  const hem = lift * smooth(start, end, drop) *
    smooth(straight ? 1.57 : 1.18, straight ? 1.14 : 0.75, drop) * frontPanel;
  const bend = bell || kind === "gathered"
    ? smooth(0.26, 0.64, drop) * smooth(1.76, 1.3, drop) *
      smooth(0.1, 1.7, z) * smooth(4.4, 2.35, ax)
    : 0;
  const low = Math.max(shin, hem, bend);
  const mid = straight ? smooth(0.22, 0.46, drop) * smooth(1.39, 0.91, drop) * smooth(0, 1, z) : 0;
  const shift = Math.sign(x) * Math.min(0.98, (dress ? 0.72 : 1.19) * ax) * mid;
  const follow = (dress ? 0.33 : 0.23) * mid;
  const leftShin = Math.min(1, low * (1 + shift) + follow);
  const rightShin = Math.min(1, low * (1 - shift) + follow);
  return [
    1 - leg,
    leg * (1 - leftShin) * left, leg * (1 - rightShin) * (1 - left),
    leg * leftShin * left, leg * rightShin * (1 - left),
  ];
}

// Blend with the existing waistband instead of introducing a rigid seam.
// Keep glTF's four strongest influences, combining any repeated joints.
function writeWeights(weights, ids, target, fade, j, w, a) {
  weights.clear();
  if (fade < 1)
    for (let n = a; n < a + 4; n++)
      if (w[n]) weights.set(j[n], (weights.get(j[n]) || 0) + w[n] * (1 - fade));
  for (let n = 0; n < target.length; n++)
    if (target[n]) weights.set(ids[n], (weights.get(ids[n]) || 0) + target[n] * fade);
  const best = [...weights].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = best.reduce((s, pair) => s + pair[1], 0);
  for (let n = 0; n < 4; n++) {
    j[a + n] = best[n]?.[0] ?? 0;
    w[a + n] = best[n] ? best[n][1] / sum : 0;
  }
}

// Add local clearance where the cut would otherwise meet the moving leg.
// Keep the silhouette of full skirts. Only ease pleats at wider hips.
function addEase({ kind, dress, reduced, ratio, unit, lowerFit }, p, k, x, z, d) {
  const ax = Math.abs(x);
  if (kind === "pleated") {
    // A high waistband on the upper hip needs room for the opposite thigh
    // when the knees turn in. Leave the side seam and flat centre alone.
    const slack = reduced
      ? 0.045 * smooth(0.08, -0.12, d) * smooth(0.9, 1.32, ax)
      : 0.073 * smooth(0.46, 0.15, d) * smooth(0.54, 1.14, ax);
    p[k + 2] += unit * slack * smooth(-0.29, -0.21, d) * smooth(2.04, 1.58, ax) * smooth(0.12, 0.7, z);
    p[k] += Math.sign(x) * unit * ratio * 0.065 * smooth(-0.29, -0.19, d) *
      smooth(0.2, -0.05, d) * smooth(1.25, 1.95, ax);
  }
  if (kind === "straight") {
    const hip = dress || reduced ? 0.098 * smooth(0.26, -0.04, d) : 0.18 * smooth(0.46, 0.14, d);
    p[k + 2] += unit * hip * smooth(-0.31, -0.14, d) * smooth(0.2, 1, z) * smooth(2.3, 1, ax);
    if (!dress) {
      const ease = smooth(0.05, 0.78, z) * smooth(-0.184, 0.385, d) * smooth(2.25, 1.05, ax);
      const seat = smooth(-0.18, -0.95, z) * smooth(0.55, 1.31, d) * smooth(1.92, 0.6, ax);
      const depth = reduced
        ? 0.445 * (1 + 0.3 * smooth(0.47, 1, d))
        : 0.48 + 0.07 * smooth(0.37, 0.65, d) + 0.16 * smooth(0.65, 1.14, d);
      // A fitted straight skirt already follows the projected thigh.
      // Retain movement ease near the knees and leave loose cuts alone.
      const snug = lowerFit * 0.01 * smooth(1.05, 0.52, d);
      p[k + 2] += unit * (ease * depth * (1 - 0.67 * snug) - 0.13 * seat);
    }
  }
  if (dress) {
    const hip = smooth(2.55, 1.18, z) * smooth(0.12, 1, z) * smooth(-0.27, 0.14, d);
    const knee = smooth(0.18, 0.64, d) * smooth(0, 1.5, z) * smooth(3.45, 2.1, z) * smooth(2.5, 1.25, ax);
    const hem = smooth(1.18, 1.78, d) * (smooth(0, 0.48, z) * smooth(2.9, 1.2, z) - 0.36 * smooth(-0.12, -0.85, z));
    p[k + 2] += unit * (0.6 * hip * smooth(2.8, 1.1, ax) + 0.28 * knee + 0.4 * hem);
    p[k + 2] -= unit * 0.13 * smooth(-0.05, -0.88, z) * smooth(0.16, 0.55, d) *
      smooth(1.66, 1.02, d) * smooth(-2.15, -1.4, z);
    p[k] += Math.sign(x) * unit * 0.16 * smooth(0.88, 1.88, ax) * smooth(2.8, 1.98, ax) * smooth(-0.19, 0.14, d);
  }
}

function panel(kind, vertices, g, hip, length, ids, dress, reduced, lowerFit) {
  const { POSITION: p, WEIGHTS_0: w, JOINTS_0: j } = g;
  const unit = Math.max(hip.x, length * 0.233);
  const ratio = smooth(0.238, 0.27, unit / length);
  // The mobile and retro exporters collapse rows of vertices. Smaller
  // offsets keep long triangles from forming creases across those rows.
  const fit = { kind, dress, reduced, ratio, unit, lowerFit };
  const weights = new Map();
  for (const i of vertices) {
    const k = i * 3, drop = (hip.y - p[k + 1]) / length;
    const fade = smooth(-0.29, -0.14, drop);
    if (!fade) continue;
    const x = p[k] / unit, z = (p[k + 2] - hip.z) / unit;
    const target = skirtWeights(kind, dress, x, z, drop, ratio, lowerFit);
    writeWeights(weights, ids, target, fade, j, w, i * 4);
    addEase(fit, p, k, x, z, drop);
  }
}

// Run once on fresh, fitted geometry. Use the actual joint slots and
// inverse binds so a different body, rig or slider preset scales the field.
// Only standard glTF vertex attributes change. No pose-time correction.
export function fitSkirts(model, { reduced = false, lowerFit = 0 } = {}) {
  const { doc } = model;
  const node = doc.nodes.find((n) => n.name === "Body" && n.mesh != null);
  const parts = doc.meshes[node.mesh].primitives.filter((q) => {
    const f = doc.materials[q.material].extras?.mazatFabric;
    return f?.skirt || (f?.slot === "Onepiece" && dressPattern.test(f.label) && !model.mounts?.[f.key]?.length);
  });
  if (!parts.length) return;
  const skin = doc.skins[node.skin], bones = doc.extensions.VRMC_vrm.humanoid.humanBones;
  const ids = ["hips", "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg"]
    .map((name) => skin.joints.indexOf(bones[name]?.node));
  if (ids.includes(-1)) return;
  const bind = bindMatrices(model, skin);
  const pivot = (id) => new Vector3().setFromMatrixPosition(new Matrix4().fromArray(bind, 16 * id).invert());
  const hip = pivot(ids[1]), length = hip.y - pivot(ids[3]).y;
  if (!(hip.x > 0 && length > 0)) return;
  for (const q of parts) {
    const a = q.attributes, info = doc.materials[q.material].extras.mazatFabric;
    const p = stream(model, a.POSITION), t = stream(model, q.indices);
    const vertices = new Set(t);
    const kind = cut(info, p, vertices, hip, length);
    if (!kind) continue;
    const before = (kind !== "bell" || !info.skirt) && geometric(p, t);
    panel(kind, vertices, {
      POSITION: p, WEIGHTS_0: stream(model, a.WEIGHTS_0), JOINTS_0: stream(model, a.JOINTS_0),
    }, hip, length, ids, !info.skirt, reduced, lowerFit);
    if (before) {
      const n = stream(model, a.NORMAL);
      liftNormals(n, n, before, geometric(p, t));
      syncBounds(doc.accessors[a.POSITION], p);
    }
  }
}
