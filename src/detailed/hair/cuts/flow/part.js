// The part has a single seed at the brow, not a grid of little rake marks.
// Offset the turns on either side of the same seam and follow the actual
// position of the cowlick. s changes which side takes the deeper fold.
export function fork(r, p, q, s = 1, y = 1760, span = 1, slope = 0) {
  const at = (d) => p + (q - p) * d,
    a = at(0.38);
  r.blade(
    1.79 * s,
    [
      [p + s * slope, 1904, 0],
      [p + s * slope * 0.5, 1858, 1.65],
      [p, 1815, 1.09],
      [p, y, 2.36],
      [a, y - 28, 1.86],
      [q, y - 55, 2.54],
      [q + s, y - 69, 0],
    ],
    0.336,
    0.103,
  );
  const x = (n) => p + s * n * span;
  r.blade(
    -s * 2.14,
    [
      [p, y, 3.4],
      [x(-12), y + 4, 4.18],
      [x(-32), y + 5, 2.09],
      [x(-64), y, 0],
    ],
    0.339,
    0.129,
  );
  r.blade(
    s * 1.94,
    [
      [p, y, 2.8],
      [x(16), y + 3, 3.81],
      [x(36), y + 2, 1.52],
      [x(60), y - 2, 0],
    ],
    0.309,
    0.117,
  );
  r.line(0.271, [
    [a, y - 28, 1.65],
    [a - 8 * s, y - 26, 2.68],
    [a - 26 * s, y - 24, 0],
  ]);
  r.fold(
    -s,
    [
      [q, y - 55, 2.78, 2.48],
      [q - 13 * s, y - 63, 4.03, 8.89],
      [q - 35 * s, y - 87, 2.27, 4.65],
      [q - 57 * s, y - 121, 0, 0],
    ],
    0.221,
    0.341,
  );
  r.blade(
    1.79 * s,
    [
      [q, y - 55, 2.2],
      [q + 16 * s, y - 69, 2.95],
      [q + 34 * s, y - 100, 0],
    ],
    0.312,
    0.106,
  );
  r.wash(
    -0.141,
    [
      [x(7), y - 17, 0],
      [x(25), y - 22, 12],
      [x(61), y - 34, 0],
    ],
    6.75,
  );
}

// Cropped shag and mullet parts dissipate near the crown. Leave clean
// space between the short root and each front lock. The two sides leave
// the root at different heights so they read as overlapping planes.
export function shortFork(r, x, q, s, y, span, bias) {
  const run = y + 41,
    at = (t) => x + (q - x) * t;
  const wing = (u) => x + s * u * span;
  r.blade(
    1.56 * s,
    [
      [x + bias * 0.85, run, 0],
      [x + bias * 0.23, y + 21, 1.05],
      [x, y, 2.12],
      [at(0.5), y - 25, 1.7],
      [q, y - 43, 2.4],
      [q + s, y - 56, 0],
    ],
    0.316,
    0.091,
  );
  r.blade(
    -1.93 * s,
    [
      [x, y + 3, 1.82],
      [wing(-13), y + 8, 3.63],
      [wing(-34), y + 16, 1.88],
      [wing(-58), y + 29, 0],
    ],
    0.319,
    0.105,
  );
  r.blade(
    1.58 * s,
    [
      [at(0.22), y - 12, 1.45],
      [wing(16), y - 8, 3.64],
      [wing(35), y + 1, 1.62],
      [wing(57), y + 16, 0],
    ],
    0.312,
    0.105,
  );
  r.fold(
    -s,
    [
      [q, y - 42, 1.98, 2.1],
      [q - 17 * s, y - 47, 3.9, 8.52],
      [q - 39 * s, y - 61, 1.95, 4.2],
      [q - 64 * s, y - 88, 0, 0],
    ],
    0.208,
    0.327,
  );
  r.blade(
    1.8 * s,
    [
      [q, y - 43, 2.1],
      [q + 20 * s, y - 54, 2.68],
      [q + 47 * s, y - 87, 0],
    ],
    0.29,
    0.091,
  );
  r.wash(
    -0.103,
    [
      [wing(6), y - 23, 0],
      [wing(27), y - 27, 11],
      [wing(51), y - 34, 0],
    ],
    6,
  );
}
