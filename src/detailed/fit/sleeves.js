import panels from "./sleeve-bindings.json" with { type: "json" };

// Two independent UV borders meet on the centre back. In the original
// garment they separate by roughly 10 mm toward the hem.
const seam = [
  [1011, 1010, 1009, 1008, 774, 768, 767, 761, 755, 752, 748, 743, 737, 732, 728, 723, 720, 33, 24, 15, 5, 1, 0],
  [
    982, 980, 979, 978, 305, 300, 299, 294, 289, 282, 277, 272, 265, 259, 253, 247, 244, 240, 235, 232, 229, 227,
    228,
  ],
];
export function finishPoncho(part, n) {
  if (part.key !== "Outerwear-Initial_010.0") return;
  for (let q = 0; q < seam[0].length; q++) {
    const a = 3 * seam[0][q],
      b = 3 * seam[1][q];
    const len = Math.hypot(n[a] + n[b], n[a + 1] + n[b + 1], n[a + 2] + n[b + 2]);
    if (len > 1e-6) for (let k = 0; k < 3; k++) n[a + k] = n[b + k] = (n[a + k] + n[b + k]) / len;
  }
}

// A poncho bridges the arms and the trunk. The original outer columns were
// driven almost entirely by the upper arm, including vertices at the wrist.
// The offline pose fit stores mirrored corrections to those columns only.
// Apply after body shaping and any underlayer clearance, before normals.
export function tailorPoncho(sex, part, g) {
  if (part.key !== "Outerwear-Initial_010.0") return;
  const { POSITION: p, WEIGHTS_0: w, JOINTS_0: j } = g;
  if (p.length !== 1015 * 3) throw Error("Re-fit the updated plain poncho topology.");
  for (let q = 0; q < seam[0].length; q++) {
    const a = seam[0][q],
      b = seam[1][q];
    for (let k = 0; k < 3; k++) p[3 * a + k] = p[3 * b + k] = (p[3 * a + k] + p[3 * b + k]) * 0.5;
    for (let k = 0; k < 4; k++) {
      j[4 * b + k] = j[4 * a + k];
      w[4 * b + k] = w[4 * a + k];
    }
  }
  const chest = sex === "F" ? 28 : 4,
    arm = sex === "F" ? 76 : 149;
  for (const [a, b, x, y, z, upper, hips, humerus, radius] of panels[sex]) {
    for (let side = 0; side < 2; side++) {
      const v = side ? b : a,
        i = v * 3,
        k = v * 4;
      p[i] += (side ? -x : x) * 1e-6;
      p[i + 1] += y * 1e-6;
      p[i + 2] += z * 1e-6;
      j[k] = chest;
      j[k + 1] = 1;
      j[k + 2] = arm + side * 19;
      j[k + 3] = j[k + 2] + 1;
      w[k] = upper * 1e-6;
      w[k + 1] = hips * 1e-6;
      w[k + 2] = humerus * 1e-6;
      w[k + 3] = radius * 1e-6;
    }
  }
}
