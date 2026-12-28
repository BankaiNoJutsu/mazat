import { vec, fade, radial } from "./curves.js";
export function curls(g, row) {
  const box = row.id.endsWith("high-short");
  const pos = g.pos.slice(),
    uv = g.uv.slice();
  // Preserve a continuous shell and the compact temple corners. Group the
  // curls into softer asymmetrical masses without imposing a curl pattern on the atlas.
  for (let i = 0; i < pos.length; i += 3) {
    const c = vec().fromArray(pos, i),
      v = uv[(2 * i) / 3 + 1],
      r = radial(c);
    const w = fade(0, 0.56, v),
      u = c.y - 1.617;
    const clump = Math.sin(63 * c.x + 12 * c.z + 21 * u) * Math.cos(54 * c.z - 44 * u + 9 * c.x);
    const sweep = Math.sin(27 * c.x - 19 * c.z + 24 * u) * Math.sin(33 * c.z - 48 * u);
    const amp = box ? 0.0027 : 0.0042;
    c.addScaledVector(r, w * (amp * (clump + 0.75 * sweep) + (box ? 0.0008 : 0.0026)));
    c.y -= w * (box ? 0.0018 : 0.0065) * fade(0.031, -0.092, c.x);
    if (!box) {
      c.x *= 1 + 0.023 * w;
      c.z += 0.0022 * w;
    }
    c.toArray(pos, i);
  }
  return { pos };
}
