import { geometric, liftNormals, smooth as ease } from "./fit/warp.js";

// The canonical female rig is in metres. Sculpt in millimetres, in rest
// space, before garment transfer and reconstruction of the skin normals.
const bell = (d, r) => Math.exp(-((d / r) ** 2));

export function contourBody(p, strength) {
  for (let i = 0; i < p.length; i += 3) {
    const x = Math.abs(p[i]) * 1000, y = p[i + 1] * 1000, z = p[i + 2] * 1000;
    if (y <= 125 || y >= 1230 || x >= 240) continue;
    const w = strength * 0.001 * ease(125, 220, y) * ease(1230, 1160, y) *
      ease(240, 188, x) * (1 - ease(1100, 1170, y) * ease(112, 148, x));
    const side = Math.sign(p[i]), outer = ease(68, 158, x);
    const front = ease(-40, 60, z), back = ease(25, -70, z);
    const calf = bell(y - 337, 72), knee = bell(y - 467, 60);
    const thigh = bell(y - 674, 112), hip = bell(y - 824, 88);
    const waist = bell(y - 1012, 78), ribs = bell(y - 1096, 78);
    // Sculpt both sides of each lower leg around its own axis. The inner
    // thigh stays fixed so high-volume physiques retain their clearance.
    const radial = Math.tanh((x - 90) / 33);
    const leg = radial * (3.7 * calf - 4.3 * knee - 2.7 * bell(y - 208, 52));
    const flank = 11 * thigh + 12 * hip - 2.8 * bell(y - 735, 50);
    const taper = ease(0, 99, x) * (9.8 * waist + 3.8 * ribs * (1 - front));
    p[i] += side * w * (leg + outer * flank - taper);
    const quad = 8 * thigh * bell(x - 108, 58) + 3 * knee * bell(x - 90, 24);
    const abdomen = 8 * waist + 3.5 * bell(y - 930, 70) - 2.6 * bell(y - 901, 49) * bell(x, 44);
    const lumbar = 6.5 * bell(y - 973, 89) - 14 * bell(y - 812, 85) * bell(x - 82, 72);
    p[i + 2] += w * (front * (quad - abdomen) + back * (lumbar - 5 * calf + 3.5 * knee));
  }
}

// Define the body under the outfit before the wardrobe samples the skin.
// Work in millimetres on the female starter, with the limbs in a T-pose.
export function sculptAnatomy(p, amount) {
  const gain = amount / 1000;
  for (let i = 0; i < p.length; i += 3) {
    const side = Math.sign(p[i]), x = Math.abs(p[i]) * 1000;
    const y = p[i + 1] * 1000, z = p[i + 2] * 1000;
    if (y < 115 || y > 1300) continue;
    let dx = 0, dy = 0, dz = 0;
    if (y < 945) {
      // Offset the two calf heads and carry a shallow shin ridge into
      // the patella. The lower leg narrows again above the ankle.
      const lateral = Math.tanh((x - 91) / 29);
      const gastrocnemius = bell(y - 366 + 19 * lateral, 72);
      const knee = bell(y - 501, 42);
      const quad = bell(y - 660 - 43 * lateral, 103);
      const front = ease(-35, 44, z), rear = ease(5, -74, z);
      dx += lateral * (3.5 * gastrocnemius - 2.2 * bell(y - 220, 65) - 2.7 * knee);
      dx += 7 * quad * ease(70, 144, x) - 3 * bell(y - 557, 43) * bell(x - 48, 30);
      dz += front * (5.1 * knee * bell(x - 89, 25) + 3.3 * bell(y - 338, 108) * bell(x - 85, 17) +
        6.5 * quad * bell(x - 95, 53));
      dz += rear * (4 * knee - 5.2 * gastrocnemius - 5 * quad);
    }
    if (y > 670 && x < 244) {
      // A higher iliac crest and a tilted pelvis lead into the lower back.
      // Limit changes near the inner thigh so the stance remains usable.
      const sidewall = ease(55, 145, x);
      const front = ease(-4, 73, z), back = ease(17, -67, z);
      const seat = bell(y - 826, 76) * bell(x - 87, 68);
      dx += sidewall * (11 * bell(y - 886, 62) + 5.5 * bell(y - 767, 79));
      dy += back * 6 * seat;
      dz += back * (7 * bell(y - 974, 75) - 12 * seat - 3 * bell(y - 1104, 74));
      const trunk = ease(156, 108, x) * ease(1190, 1130, y);
      const ribs = bell(y - 1064, 62);
      dx += trunk * ease(0, 86, x) * (6.3 * ribs + 3.4 * bell(y - 999, 66));
      const abdomen = bell(y - 966, 91);
      dz += trunk * front * (3.6 * abdomen * bell(x - 30, 23) - 1.8 * abdomen * bell(x, 8) -
        3.4 * bell(y - 1058 + 0.34 * x, 21) + 4.6 * bell(y - 907, 57));
      // Collarbone ridge, suprasternal notch, and shoulder blades.
      const clavicle = bell(y - 1221 - 0.22 * x, 9) * bell(x - 64, 55);
      dz += front * (3.2 * clavicle - 2.8 * bell(y - 1227, 16) * bell(x, 21));
      dz -= back * 4 * bell(y - 1185, 52) * bell(x - 81, 54);
    }
    if (x > 85 && y > 1120) {
      // Round the deltoid into the upper arm. Keep the wrist, fingers and
      // shoulder attachment clear of the extra forearm and triceps volume.
      const arm = ease(85, 139, x) * ease(1120, 1180, y);
      const delt = bell(x - 148, 45);
      const forearm = bell(x - 375, 53);
      const triceps = bell(x - 230, 52);
      dy += arm * (7.6 * delt + Math.tanh((y - 1232) / 22) * (3.5 * forearm + 4.4 * triceps));
      dz += arm * Math.tanh((z + 25) / 23) * (4.7 * delt + 2.5 * forearm + 3.3 * triceps);
    }
    const w = gain * ease(115, 180, y) * ease(1300, 1272, y);
    p[i] += side * w * dx;
    p[i + 1] += w * dy;
    p[i + 2] += w * dz;
  }
}

// Local contours on the female rest mesh. These are offsets in millimetres
// after physique and stance, before wardrobe transfer. X mirrors across the
// centreline. The rear of the pelvis is in the negative Z direction.
export function sculptCurves(p, { waistTaper = 0, hipCurve = 0, gluteLift = 0, thighSweep = 0 }) {
  if (!(waistTaper || hipCurve || gluteLift || thighSweep)) return false;
  for (let i = 0; i < p.length; i += 3) {
    const y = p[i + 1] * 1000;
    if (y <= 516 || y >= 1110) continue;
    const x = Math.abs(p[i]) * 1000, z = p[i + 2] * 1000;
    const front = ease(-15, 68, z), rear = ease(8, -86, z);
    let dx = 0, dy = 0, dz = 0;

    if (waistTaper && y > 885) {
      // Tuck the sides a little higher than the small of the back. Keep
      // the rib margin and lower abdomen round in profile.
      const waist = waistTaper * ease(885, 956, y) * ease(1110, 1060, y);
      const flank = bell(y - 1016 + 10 * front, 55);
      dx -= waist * 10 * flank * ease(0, 111, x);
      dz += waist * (6 * ease(0, -39, z) * bell(y - 985, 56) -
        front * (5 * flank - 3 * bell(y - 940, 35)));
    }
    if (hipCurve && y > 695 && y < 1015) {
      // Carry the high hip down the side of the pelvis, ending above
      // the widest part of the thigh. Leave the leg roots in place.
      const hip = hipCurve * ease(695, 761, y) * ease(1015, 970, y);
      const crest = bell(y - 921 + 15 * rear, 56);
      const arc = bell(y - 839, 72);
      dx += hip * ease(38, 125, x) * (14 * crest + 15 * arc);
      dz += hip * ease(20, 100, x) * (3 * front * crest - 5 * rear * arc);
    }
    if (gluteLift && y > 660 && y < 994 && z < 8) {
      // Lift each side around its own peak. Tilt the lower edge up
      // laterally and soften the return into the hamstrings.
      const lift = gluteLift * rear * ease(660, 714, y) * ease(994, 945, y);
      const peak = bell(x - 83, 62) * ease(0, 61, x);
      const seat = bell(y - 823 - 0.11 * (x - 83), 80);
      const fold = bell(y - 733 - 0.17 * (x - 83), 41);
      dx += lift * 4 * seat * bell(x - 138, 48) * ease(30, 95, x);
      dy += lift * peak * (11 * seat + 4 * fold);
      dz += lift * (5 * fold * bell(x - 83, 61) - seat * (33 * peak + 4));
    }
    if (thighSweep && y < 841) {
      // Offset the outside quad above the inner teardrop. The back
      // tapers earlier so the knee can flex. Preserve inner clearance.
      const sweep = thighSweep * ease(516, 574, y) * ease(841, 772, y);
      const lateral = ease(66, 151, x);
      const quad = bell(y - 625 - 41 * lateral, 92);
      dx += sweep * lateral * (14 * quad - 3 * bell(y - 757, 46));
      const inner = bell(y - 581, 48) * bell(x - 64, 30);
      dz += sweep * ease(14, 57, x) * (front * (16 * quad * bell(x - 115, 60) + 5 * inner) -
        9 * rear * bell(y - 649, 78) * bell(x - 106, 68));
    }
    // Millimetres times a 0–100 strength to metres.
    p[i] += Math.sign(p[i]) * dx * 0.00001;
    p[i + 1] += dy * 0.00001;
    p[i + 2] += dz * 0.00001;
  }
  return true;
}

// An eye includes the socket, lash strips, eyeball and catchlights. Curl
// the entire opening around its outer corner, with an independent arch
// on the upper edge. The coordinate field also runs on the blink seam.
function carveEyes(out, x, y, z, eye, amount) {
  const a = Math.abs(x) * 1000, h = y * 1000 - 1394;
  const w = amount * 0.001 * ease(0.015, 0.048, z) * ease(3, 16, a) *
    ease(70, 54, a) * ease(30, 12, Math.abs(h));
  if (!w) return;
  const corner = ease(35, 55, a), inner = ease(30, 14, a);
  const arch = bell(a - 31, 13), upper = ease(-6, 6, h);
  const sharp = eye === "Feline", round = eye === "Soft";
  const rise = sharp ? 1.9 : round ? -0.95 : 1.43;
  const peak = sharp ? 1.05 : round ? 1.9 : 1.45;
  const stretch = sharp ? 0.048 : round ? -0.045 : -0.015;
  const lower = round ? 1.5 : sharp ? 0.15 : 0.45;
  out[0] += w * Math.sign(x) * (stretch * (a - 34) + 1.2 * corner - 0.45 * inner);
  out[1] += w * (rise * corner - 0.8 * inner + peak * arch * upper +
    (lower - 1.4 * arch) * (1 - upper) + (sharp ? 0.65 : -0.3));
  out[2] += w * (1.25 * arch - 0.95 * corner - 1.5 * upper * bell(h - 12, 6));
}

// The lip seam and the inside of the mouth share this transform. Roll
// the lower lip forward and tuck the corners back into the cheek. Keep
// the outer contour broad enough to follow an open vowel without a step.
function carveLips(out, x, y, z, mouth, amount) {
  const a = Math.abs(x) * 1000, h = y * 1000 - 1342;
  const w = amount * 0.001 * ease(0.025, 0.059, z) * ease(31, 14, a) * ease(19, 5, Math.abs(h));
  if (!w) return;
  const tip = ease(5, 14, a), bow = bell(a - 4.4, 2.9) - 0.46 * bell(a, 2);
  const fullness = bell(a, 10), upper = bell(h - 1.65, 2.2), lower = bell(h + 2.15, 2.35);
  const lilt = mouth === "lilt", parted = mouth === "murmur";
  const turn = lilt ? 1.22 : parted ? -0.26 : -0.68;
  const lean = (lilt ? 0.54 : parted ? 0.05 : -0.28) * Math.tanh(x * 120);
  out[0] += w * Math.sign(x) * a * (parted ? 0.072 : lilt ? 0.118 : 0.124);
  out[1] += w * (turn * tip + lean + (parted ? 0.21 : 0.25) * bow * bell(h, 3.4) +
    fullness * (0.5 * upper - 0.71 * lower) + (lilt ? 0.35 : 0.04));
  out[2] += w * (fullness * (0.82 * upper + 1.08 * lower - 0.45 * bell(h, 1.3)) -
    0.75 * tip - 0.63 * bell(h + 5.5, 2.5) * fullness);
}

// Evaluate all parts of the face in one continuous field. In particular
// the inside of the eyelid and the iris must move with the cheek surface.
function portrait(x, y, z, amount, taper, profile) {
  const a = Math.abs(x) * 1000, h = y * 1000;
  const w = amount * 0.001 * ease(-0.002, 0.032, z) * ease(88, 60, a) *
    ease(1456, 1424, h) * ease(1295, 1313, h);
  const eye = bell(h - 1394, 25) * ease(0, 19, a);
  const jaw = bell(h - 1341, 23) * ease(0, 42, a);
  const chin = bell(h - 1314, 20) * bell(a, 32);
  const cheek = bell(h - 1366, 16) * bell(a - 42, 20);
  const nose = bell(h - 1365, 10) * bell(a, 9);
  const lip = bell(h - 1345, 6) * bell(a, 13);
  // A low upper lid and a longer horizontal opening. Move the entire
  // socket continuously so the sclera, liner and lashes agree in a blink.
  const lid = taper * 0.001 * ease(0.009, 0.046, z) * ease(4, 20, a) *
    ease(71, 53, a) * bell(h - 1394, 22);
  const lift = ease(36, 57, a);
  const out = [
    x + lid * Math.sign(x) * (a - 34) * 0.109 +
    w * Math.sign(x) * (eye * (a - 34) * 0.135 - 4.5 * jaw - 0.9 * cheek + 0.9 * lip * ease(0, 9, a)),
    y + lid * (1.7 * lift - 1.5 - 0.372 * (h - 1394)) +
    w * (eye * ((h - 1394) * 0.285 + (a - 37) * 0.062 - 1.1) + 4.3 * chin + 0.7 * cheek),
    z + w * (1.9 * cheek + 1.6 * lip - 2.3 * nose + 1.4 * chin - 0.8 * eye),
  ];
  if (profile.eyeContour) carveEyes(out, x, y, z, profile.eye, profile.eyeContour / 100);
  if (profile.lipContour) carveLips(out, x, y, z, profile.mouth, profile.lipContour / 100);
  return out;
}

export function contourFace({ pos, targets, sync, indices, eye }, normals, strength, taper = 0, options = {}) {
  const profile = { eye, mouth: options.mouth, eyeContour: options.eyeContour, lipContour: options.lipContour };
  const skin = indices("skin"), before = geometric(pos, skin);
  const deltas = new Set(Object.values(targets));
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    const base = portrait(x, y, z, strength, taper, profile);
    // Rebase each absolute endpoint, including asymmetric winks and speech.
    // Leaving a zero delta alone also keeps the compact VRM sparse.
    for (const d of deltas) {
      if (!(d[i] || d[i + 1] || d[i + 2])) continue;
      const end = portrait(x + d[i], y + d[i + 1], z + d[i + 2], strength, taper, profile);
      for (let k = 0; k < 3; k++) d[i + k] = end[k] - base[k];
    }
    pos.set(base, i);
  }
  liftNormals(normals, normals, before, geometric(pos, skin));
  sync();
}
