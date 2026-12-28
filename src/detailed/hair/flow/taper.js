import { vec, unit, diff, along, cross, sum } from "./shape.js";
// Carry the roll of the edge around a change of direction. At a hook,
// the leading edge has farther to travel than the inside edge. Use the
// angle bisector of consecutive tangents as the local cross section.
export function tail(before, keys, reverse = false) {
  const points = keys.map((row) => vec(...row));
  return keys.map(([x, y, z, width, rise, nx, ny, nz, turn = 0], i) => {
    const P = points[i];
    const last = i ? points[i - 1] : vec(...before);
    const next = points[i + 1] || P;
    const prevDir = diff(P, last).normalize(),
      nextDir = diff(next, P).normalize();
    const tangent = along(prevDir, nextDir, 0.5).normalize();
    const axis = cross(tangent, unit(nx, ny, nz)).applyAxisAngle(tangent, turn);
    const normal = cross(axis, tangent);
    if (reverse) axis.negate();
    return [-1, -0.5, 0, 0.5, 1].flatMap((x) => sum(sum(P, axis, x * width), normal, -rise * x * x).toArray());
  });
}
