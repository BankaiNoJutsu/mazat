import { mapDome } from "../strands/dome.mjs";

// Measure the fastening in the same chart used to paint the scalp. A high
// tie leaves very little room for strokes behind the part. The loose sections
// of half-up styles have their own edge shading beyond the elastic.
export function fastening(h, half = false) {
  const points = [-1, 1].map((sign) => {
    const name = half ? "crest tie " + sign : "temple sweep upper" + sign;
    const p = h.parts.find((e) => e.name === name);
    if (!p) throw Error("Missing tie landmark " + name);
    const j = p.start + (half ? 0 : p.n * p.stride) + 3 * Math.round(p.m / 2);
    return mapDome(...h.pos.slice(j, j + 3));
  });
  const width = Math.abs(points[0][0] - points[1][0]) / 2;
  const depth = -(points[0][1] + points[1][1]) / 2;
  return { width: width < 25 ? 0 : width, depth, half };
}

// A fan of short tapered planes turns into the tie. A single gather converges
// at the centre. For a pair, part the hair down the back and brush each half
// outwards. Keep the underside free of overhead ink.
function gatherLines(line, s, x, z, pull) {
  const { width: w, depth: d, half } = pull;
  const offset = s * 4.6;
  if (!w) {
    const h = d + z;
    // A high knot leaves little space behind the part. Sweep in diagonally
    // from the temples here. A rounder fan makes a loop around the crown.
    if (d < 110) {
      const a = s > 0;
      line(
        s,
        [
          [x + 1.4 * s, z - 2],
          [0.83 * x + s * (a ? 8 : 4), z - 0.23 * h, 1.38, 6.3],
          [0.51 * x + s * (a ? 10 : 5), z - 0.54 * h, 1.15, 7.1],
          [s * 3, -d + 6],
        ],
        a ? 0.76 : 0.66,
      );
      line(
        s,
        [
          [s * (a ? 56 : 79) + x * 0.32, z + (a ? -5 : 7)],
          [s * (a ? 44 : 57) + x * 0.29, z - h * 0.33 + offset, 1.53, 9],
          [s * (a ? 26 : 39), z - h * 0.67 + offset, 2.12, 10.3],
          [s * (a ? 15 : 22), -d + 12, 1, 5.2],
          [s * 10, -d + 3],
        ],
        a ? 0.58 : 0.77,
      );
      return;
    }
    line(
      s,
      [
        [x + 2 * s, z - 1],
        [0.67 * x + s * 18, z - 0.26 * h, 1.68, 7],
        [0.24 * x + s * 20, z - 0.57 * h, 1.21, 6.4],
        [s * 8, -d + 12],
      ],
      s > 0 ? 0.76 : 0.66,
    );
    line(
      s,
      [
        [s * 37 + x * 0.51, z - 8],
        [s * 57 + x * 0.28, z - h * 0.32 + offset, 1.38, 7],
        [s * 48, z - 0.62 * h + offset, 1.92, 9.5],
        [s * 27, z - 0.8 * h, 1.13, 5.2],
        [s * 11, -d + 7],
      ],
      s > 0 ? 0.58 : 0.77,
    );
    // A wider swept-back section above the ear rolls into the same knot.
    line(
      s,
      [
        [s * 106, -9 + offset],
        [s * 94, -0.42 * d + offset, 1.57, 8],
        [s * 69, -0.64 * d, 2.5, 12],
        [s * 28, -d + 11],
      ],
      s > 0 ? 0.53 : 0.62,
    );
    return;
  }
  const t = s * w;
  line(
    -s,
    [
      [x + s * 2, z - 4],
      [x * 0.49 + 0.3 * t, z - 16 + offset, 1.95, 8.2],
      [0.6 * t, z - 0.36 * (d + z) - 12, 1.06, 7.2],
      [t * 0.96, -d + 6],
    ],
    0.8,
  );
  line(
    s,
    [
      [s * 4 + 0.21 * x, -84 + offset],
      [s * 25, -73 + offset, 1.55, 7],
      [t * 0.64, -d - 9 + offset, 1.88, 9],
      [t * 0.97, -d],
    ],
    s > 0 ? 0.85 : 0.74,
  );
  if (half) return;
  // Follow the centre part outwards instead of stamping mirrored chevrons.
  // Leave the short lower locks to their own shading near the neckline.
  line(
    s,
    [
      [s * (s < 0 ? 9 : 3), -128 - offset],
      [s * 30, -104 - offset, 1.63, 10],
      [0.67 * t, -d - 26, 2, 11],
      [t, -d - 9],
    ],
    s > 0 ? 0.62 : 0.73,
  );
  line(
    s,
    [
      [s * (s > 0 ? 11 : 3), -189 + 2.6 * offset],
      [s * 20, -155 + 2 * offset, 1.56, 9.1],
      [0.52 * t + 1.6 * offset, -d - 56 + 1.8 * offset, 2.62, 16.6],
      [t, -d - 14],
    ],
    s > 0 ? 0.69 : 0.76,
  );
  if (w < 120)
    line(
      s,
      [
        [s * (s > 0 ? 13 : 21), -216 - offset],
        [s * 46, -174 - offset, 3.24, 21],
        [t * 0.96, -d - 61 - offset, 3.27, 16],
        [t * 1.09, -d - 16],
      ],
      s > 0 ? 0.75 : 0.71,
    );
}

// Unwrapped strokes in the polar chart of the crown. Give each style a
// single origin and a direction. The ends fade inside the actual ridges.
export function crown({
  x = 0,
  z = -20,
  lean = 0,
  turn = 0,
  depth = 0.61,
  reach = 1,
  side = 1,
  arcs = 2,
  pull,
} = {}) {
  const out = [];
  const root = (s, t) => [x + s * t, z + t * 0.16];
  const line = (s, pts, gain = 1) => out.push([s, depth * gain, pts]);
  line(
    1,
    [
      [x - 1, z - (pull ? 5 : 12)],
      [x + lean * 0.25, z + 1, 2.6, 6],
      [x + lean * 0.51, z + 18, 1.47, 6],
      [x + lean, z + 55],
    ],
    pull ? 0.79 : 1.14,
  );
  for (const s of [-1, 1]) {
    const a = s === 1;
    const shift = turn * s;
    line(
      s,
      [
        pull ? [x + 2 * s, z + s * 6] : root(s, 1),
        [x + 23 * s, z + 4 + shift * 0.22 + (pull ? s * 6 : 0), pull ? 1.76 : 2.14, 8],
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
    if (pull) {
      gatherLines(line, s, x, z, pull);
      continue;
    }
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
