import { unit, ease } from "../salon/comb.mjs";
export const sweep = (exit, offset = [0, 0, 0], extra = {}) => ({
  start: 0.43,
  exit,
  offset,
  enter: 0.43,
  leave: 0.392,
  point: 0.615,
  body: 1.015,
  ...extra,
});
export const rear = (p) => unit(p.x * 0.74, (p.y - 1553) * ease(1480, 1584, p.y), Math.min(-9, p.z + 31));
export const lining = { fine: true, m: 5, back: 2, n: 16, low: true };
export const sides = [-1, 1];

// Thin, staggered lining beneath the parted back. Ends clear the occiput,
// then turn away from the neck into separate points. All keys are in mm.
export function neckline(lock, rows, { fan = 0, lift = 0 } = {}) {
  for (const [i, [az, dir, y, width]] of rows.entries()) {
    const a = (az * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    const key = (r, d, h, w, b, offset = 0) => [s * r + offset * c, h, -30 - d * c + offset * s, w, b];
    const accent = fan && i % 3 !== 1;
    const end = y + lift;
    lock(
      "nape",
      "underleaf " + i,
      [
        key(89, 101, 1569, 9, 4),
        key(102, 114, 1521, width * 0.93, 9),
        key(96, 109, 1486, width, 9.2, dir * 0.17),
        key(85, 96, 1470 + 0.13 * (end - 1461), width * 0.907, 8, dir * 0.48),
        key(
          81 + fan * 0.13,
          91 + fan * 0.16,
          fan < 0 ? end + 0.71 * (1469 - end) : 1447 + 0.42 * (end - 1430),
          width * 0.71,
          6.4,
          dir * 0.71,
        ),
        key(
          86 + fan * 0.44,
          91 + fan * 0.39,
          end + (fan < 0 ? 0.326 * (1469 - end) : 18),
          width * 0.39,
          4.2,
          dir * 0.94,
        ),
        key(95 + fan * 0.92, 96 + fan * 0.81, end, 0.067, 0.046, dir),
      ],
      {
        n: 19,
        m: 6,
        back: 3,
        facing: () => unit(s, 0, -c),
        balance: 0.14,
        edge: dir > 0 ? -1 : 1,
        cup: 0.003,
        accent: accent ? [0.266, 0.639] : false,
        ink: { bias: 0.063, face: 0.21, peak: 0.609, lip: 0.06 },
      },
    );
  }
}
