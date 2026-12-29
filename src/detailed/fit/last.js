import { smooth, geometric, liftNormals } from "./warp.js";

// Two legacy heeled lasts were authored around a plantar-flexed foot, while
// the production donor is flat. Work in heel-to-toe coordinates. The arch
// follows the insole, the toes turn down and the ankle stays on the same rig.
export function plantar(r, kit, skin) {
  const id = kit.shoes;
  if (id !== "Shoes-Initial_080" && id !== "Shoes-Initial_081") return;
  const F = r.sex === "F",
    p = skin.POSITION,
    n = skin.NORMAL,
    faces = r.grid.faces;
  const old = geometric(p, faces);
  const h = F ? 1 : 1.23,
    l = F ? 1 : 1.296,
    ox = F ? 0.079 : 0.089;
  for (let k = 0; k < p.length; k += 3) {
    let x = Math.abs(p[k]),
      y = p[k + 1] / h,
      z = p[k + 2] / l;
    if (y > 0.153 || x > 0.18 || z < -0.11 || z > 0.16) continue;
    const front = smooth(-0.068, 0.066, z),
      toe = smooth(0.035, 0.115, z);
    const low = smooth(0.157, 0.073, y);
    const axis = ox + 0.002 * front;
    const narrow = 0.84 - 0.29 * toe;
    const a = axis + (x - axis) * narrow;
    const rise = 0.047 - (F ? 0.081 : 0.075) * smooth(-0.056, 0.055, z);
    const b = rise + y * (0.58 - 0.32 * toe + 0.19 * smooth(0.034, 0.1, y));
    // Reduce the ankle depth at the tongue, preserve the calcaneus at the back.
    const c =
      -0.047 +
      (z + 0.068) * 0.806 -
      0.049 * front -
      (y - 0.012) * (0.135 + 0.18 * toe) +
      0.01 * smooth(0.048, 0.087, y);
    const back = -0.049 + (z + 0.05) * 0.79;
    const t = smooth(-0.079, -0.001, z);
    const zz = back * (1 - t) + c * t;
    p[k] += Math.sign(p[k]) * low * (a - x);
    p[k + 1] += h * low * (b - y);
    p[k + 2] += l * low * (zz - z);
  }
  liftNormals(n, n, old, geometric(p, faces));
}

export function gaiter(r, kit, part, p) {
  // The original slip-on was a full leg shell painted on the body atlas.
  // The new shoe has its own shaped last. Only the old shell needs a tuck.
  if (kit.shoes !== "Shoes-Initial_1001" || part.slot !== "Shoes" || p.length !== 5035 * 3) return;
  const F = r.sex === "F",
    h = F ? 1 : 1.166;
  for (let k = 0; k < p.length; k += 3) {
    const t = smooth(0.58, 0.44, p[k + 1] / h);
    if (t <= 0) continue;
    const x = Math.abs(p[k]),
      y = p[k + 1] / h,
      z = p[k + 2] / h;
    const foot = smooth(0.164, 0.056, y);
    const axial = F ? 0.081 : 0.09;
    const calf = smooth(0.134, 0.28, y);
    p[k] += (axial - x) * Math.sign(p[k]) * t * (0.37 - 0.19 * calf - 0.026 * foot);
    const cz = -0.037 - 0.017 * calf;
    p[k + 2] += (cz - z) * h * t * (0.36 - 0.37 * foot - 0.292 * calf);
    p[k + 1] -= h * 0.03 * foot;
  }
}
