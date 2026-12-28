// Widths in mm on the shared rest-pose charts. The edge of a shadow
// is crisp, the body of it just under three times as wide. Lift an
// intervening plane selectively, preserving open space around the roots.
export function fold(b, s, points, d = 0.231, lead = 0.357, span = 2.92) {
  b.fold(
    s,
    points.map(([x, y, w = 0, width]) => [x, y, w, width ?? span * w]),
    d,
    lead,
  );
}
export function edge(b, s, points, d = 0.318) {
  b.blade(
    s * 1.97,
    points.map(([x, y, w = 0]) => [x, y, w]),
    d,
    0.139,
  );
}
export function liftPlane(b, p, a = 0.154) {
  b.wash(
    -a,
    p.map(([x, y, w = 0]) => [x, y, w]),
    5.11,
  );
}
export function sidesOf(views, fn) {
  views.forEach((chart, k) => fn(chart, k ? 1 : -1));
}
