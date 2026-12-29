// Unwrapped strokes in the polar chart of the crown. Give each style a
// single origin and a direction. The ends fade inside the actual ridges.
export function crown({ x = 0, z = -20, lean = 0, turn = 0, depth = 0.61, reach = 1, side = 1, arcs = 2 } = {}) {
  const out = [];
  const root = (s, t) => [x + s * t, z + t * 0.16];
  const line = (s, pts, gain = 1) => out.push([s, depth * gain, pts]);
  line(
    1,
    [
      [x - 1, z - 12],
      [x + lean * 0.25, z + 1, 2.6, 6],
      [x + lean * 0.51, z + 18, 1.47, 6],
      [x + lean, z + 55],
    ],
    1.14,
  );
  for (const s of [-1, 1]) {
    const a = s === 1;
    const shift = turn * s;
    line(
      s,
      [
        root(s, 1),
        [x + 23 * s, z + 4 + shift * 0.22, 2.14, 8],
        [s * 62 + x * 0.51, z + 18 + shift * 0.43, 1.37, 6],
        [s * (104 + shift * 0.3), z + 32 + shift],
      ],
      a ? 0.88 : 1,
    );
    line(
      s,
      [
        [x + lean * 0.73 + s * 11, z + 32],
        [s * 45 + x * 0.62, 54 + shift * 0.48, 1.3, 6],
        [s * 87, 70 + shift * 0.55, 2.07, 9],
        [s * 130, 64 + shift, 1.08, 6],
        [s * 163, 41 + shift],
      ],
      side * (a ? 0.9 : 0.84),
    );
    line(
      s,
      [
        root(s, 0),
        [x * 0.73 + s * 21, z - 36, 2.48, 8],
        [s * 35 + x * 0.41 + turn, z - 78, 1.42, 7],
        [s * (44 + shift * 0.24), z - 121],
      ],
      0.87,
    );
    const bias = a ? 5 : -4;
    if (arcs > 0)
      line(
        s,
        [
          [s * 36 + x * 0.28, z - 39],
          [s * 66 + turn * 0.47, -94 + bias, 1.52, 7.1],
          [s * 82 + turn * 0.4, -147 + bias, 2.66, 12],
          [s * (85 + shift * 0.33), -186 * reach, 1.51, 9],
          [s * (84 + shift * 0.3), -223 * reach],
        ],
        a ? 0.98 : 1.04,
      );
    if (arcs > 1)
      line(
        s,
        [
          [s * 76, z - 8],
          [s * 121, -69 + bias + shift, 1.51, 8],
          [s * 150, -103 + bias + shift * 0.65, 2.61, 11],
          [s * 175, -149 * reach],
        ],
        side,
      );
    if (arcs > 2)
      line(
        s,
        [
          [s * 99, 14 + shift],
          [s * 139, 8 + shift, 1.67, 7],
          [s * 173, -13 + shift, 1.96, 10],
          [s * 211, -62 + shift],
        ],
        side * 0.79,
      );
  }
  return out;
}
export function move(h, p, fn) {
  for (let j = 0; j <= p.n; j++) {
    const at = p.start + p.stride * j;
    for (let i = at; i < at + p.stride; i += 3) {
      const a = fn(j / p.n, h.pos[i], h.pos[i + 1], h.pos[i + 2], (i - at) / 3);
      if (a) for (let k = 0; k < 3; k++) h.pos[i + k] += a[k];
    }
  }
}
// Pull a tubular filler inwards around its own curved spine. A global
// shrink pulls the filler out of the locks on the inside of a bend.
// Omit the closing UV seam when averaging a ring, then update both copies.
export function inset(h, part, ratio, drift = () => 0) {
  if (!part.closed || part.back) throw Error("Expected a closed bundle in " + part.name);
  const { pos } = h;
  for (let j = 0; j <= part.n; j++) {
    const row = part.start + part.stride * j,
      v = j / part.n,
      amount = ratio(v);
    const center = [0, 0, 0];
    for (let i = row; i < row + 3 * part.m; i += 3)
      for (let axis = 0; axis < 3; axis++) center[axis] += pos[i + axis] / part.m;
    const dx = drift(v);
    for (let i = row; i < row + part.stride; i += 3) {
      for (let axis = 0; axis < 3; axis++) pos[i + axis] += (center[axis] - pos[i + axis]) * amount;
      pos[i] += dx;
    }
  }
}
