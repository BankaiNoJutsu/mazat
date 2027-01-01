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

// Evaluate all parts of the face in one continuous field. In particular
// the inside of the eyelid and the iris must move with the cheek surface.
function portrait(x, y, z, amount) {
  const a = Math.abs(x) * 1000, h = y * 1000;
  const w = amount * 0.001 * ease(-0.002, 0.032, z) * ease(88, 60, a) *
    ease(1456, 1424, h) * ease(1295, 1313, h);
  const eye = bell(h - 1394, 25) * ease(0, 19, a);
  const jaw = bell(h - 1341, 23) * ease(0, 42, a);
  const chin = bell(h - 1314, 20) * bell(a, 32);
  const cheek = bell(h - 1366, 16) * bell(a - 42, 20);
  const nose = bell(h - 1365, 10) * bell(a, 9);
  const lip = bell(h - 1345, 6) * bell(a, 13);
  return [
    x + w * Math.sign(x) * (eye * (a - 34) * 0.135 - 4.5 * jaw - 0.9 * cheek + 0.9 * lip * ease(0, 9, a)),
    y + w * (eye * ((h - 1394) * 0.285 + (a - 37) * 0.062 - 1.1) + 4.3 * chin + 0.7 * cheek),
    z + w * (1.9 * cheek + 1.6 * lip - 2.3 * nose + 1.4 * chin - 0.8 * eye),
  ];
}

export function contourFace({ pos, targets, sync, indices }, normals, strength) {
  const skin = indices("skin"), before = geometric(pos, skin);
  const deltas = new Set(Object.values(targets));
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    const base = portrait(x, y, z, strength);
    // Rebase each absolute endpoint, including asymmetric winks and speech.
    // Leaving a zero delta alone also keeps the compact VRM sparse.
    for (const d of deltas) {
      if (!(d[i] || d[i + 1] || d[i + 2])) continue;
      const end = portrait(x + d[i], y + d[i + 1], z + d[i + 2], strength);
      for (let k = 0; k < 3; k++) d[i + k] = end[k] - base[k];
    }
    pos.set(base, i);
  }
  liftNormals(normals, normals, before, geometric(pos, skin));
  sync();
}
