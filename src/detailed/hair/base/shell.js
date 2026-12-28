import { stream } from "../../../fit.js";
// Depth atlas in the bind frame of the character, in canonical millimetres.
// A depth pair is also useful for checking the exported skin in motion.
export function shell(step = 4) {
  const x0 = -300,
    y0 = 448,
    width = 1 + Math.ceil(600 / step),
    height = 1 + Math.ceil((1520 - y0) / step);
  const fore = new Float32Array(width * height).fill(-Infinity),
    aft = new Float32Array(width * height).fill(Infinity);
  function add(a, faces) {
    for (let k = 0; k < faces.length; k += 3) {
      const i = 3 * faces[k],
        j = 3 * faces[k + 1],
        l = 3 * faces[k + 2];
      const y = Math.max(a[i + 1], a[j + 1], a[l + 1]);
      if (y < y0 || Math.min(a[i + 1], a[j + 1], a[l + 1]) > 1510) continue;
      const ax = (a[i] - x0) / step,
        bx = (a[j] - x0) / step,
        cx = (a[l] - x0) / step;
      const ay = (a[i + 1] - y0) / step,
        by = (a[j + 1] - y0) / step,
        cy = (a[l + 1] - y0) / step;
      const u = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        v = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx)));
      if (u > v) continue;
      const r = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
        s = Math.min(height - 1, Math.floor(Math.max(ay, by, cy)));
      const dx = bx - ax,
        dz = cx - ax,
        dy = by - ay,
        dw = cy - ay;
      const det = dx * dw - dy * dz;
      if (Math.abs(det) < 0.000001) continue;
      for (let t = r; t <= s; t++)
        for (let p = u; p <= v; p++) {
          const b = ((p - ax) * dw - (t - ay) * dz) / det,
            c = (dx * (t - ay) - dy * (p - ax)) / det;
          if (b < -0.000001 || c < -0.000001 || b + c > 1.000001) continue;
          const z = a[i + 2] + b * (a[j + 2] - a[i + 2]) + c * (a[l + 2] - a[i + 2]),
            o = p + t * width;
          if (z < aft[o]) aft[o] = z;
          if (z > fore[o]) fore[o] = z;
        }
    }
  }
  function index(x, y) {
    const j = Math.round((x - x0) / step),
      k = Math.round((y - y0) / step);
    if (j < 0 || j >= width || k < 0 || k >= height) return -1;
    return j + k * width;
  }
  return { fore, aft, index, step, width, height, add };
}
export function sampleSuit(model, frame, add, morph) {
  const { scale, delta } = frame;
  for (const mesh of model.doc.meshes)
    for (const p of mesh.primitives) {
      const mat = model.doc.materials[p.material]?.name;
      if (!/Body_|_CLOTH/i.test(mat)) continue;
      const data = stream(model, p.attributes.POSITION);
      let a;
      if (morph) a = morph(data, stream(model, p.attributes.JOINTS_0), stream(model, p.attributes.WEIGHTS_0));
      else {
        a = new Float32Array(data.length);
        for (let i = 0; i < a.length; i++) a[i] = ((data[i] - delta[i % 3]) * 1000) / scale;
      }
      add(a, stream(model, p.indices));
    }
}
