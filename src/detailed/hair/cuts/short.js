import { vec, unit, path, ease, PI, sin, cos, abs, bell, lift, mix, max, radial } from "../shape.js";
import { stroke as S } from "../color.js";
import { furl, seed, relief } from "./brush.js";
import { bobNape, temples, ears } from "./nape.js";

// The hairline and the upper edge of an ear are the fixed anchors.
// Height, roll, weight and taper belong to the cut. Everything but the
// undercut narrows in the last 25 mm above the nape as well.
export function combBack(h, o = {}) {
  const {
    sd = 0,
    part = 0,
    vol = 0,
    bulk = 0,
    wide = 0,
    neat = 0,
    round = 0,
    ear = 0,
    shelf = 0,
    slope = 0,
    rise = 0,
    curl = 0,
    length = 0,
    sway = 0,
    apron = 44,
    shift = 0,
    lift: up = 0,
    flow = 0,
    reach = 0.863,
    span = 1.903,
    fold = 1,
    fan = 0,
    label = "back",
  } = o;
  const r = seed(7721 + sd);
  const root = h.parts.length;
  const shape = path(
    o.rows || [
      [1673, 0.1, 0.1, -27],
      [1671, 30, 35, -28],
      [1658, 57, 69, -29],
      [1638, 82, 94, -31],
      [1609, 99, 111, -30],
      [1578, 108, 121, -30],
      [1546, 110, 123, -30],
      [1518, 106, 119, -29],
      [1491, 97, 110, -28],
      [1468, 85, 98, -26],
      [1448, 69, 82, -25],
      [1433, 56, 66, -23],
      [1421, 45, 54, -22],
    ],
  );
  const at = (q, t) => {
    const absA = abs(q),
      S = Math.sign(q),
      [y, w, d, c] = shape(t);
    const crown = ease(0.44, 0, t),
      R = lift(t, 0.14, 0.48, 0.68, 0.986),
      K = ease(0.582, 0.992, t);
    const shelfS = lift(t, 0.33, 0.592, 0.714, 0.907);
    const wing = ease(1.037, 1.87, absA),
      rear = 1 - ease(0.55, 1.7, absA);
    const lobe = bell(absA - 1.513, 0.38);
    const u = K * ease(0.12, 0.802, absA);
    const a = q + flow * R + 0.037 * cos(q * 6 + t) * fan * R + 0.178 * u * q + S * sway * R * 0.221;
    const x = sin(a),
      z = cos(a);
    const ripple = fold * R * (0.44 * sin(q * 7.134 + t * 1.7) + 0.45 * cos(q * 11.13 + 3.29 * t));
    const bump = R * (bulk + wide * (1 - 0.58 * rear)) + lobe * lift(t, 0.32, 0.56, 0.776, 0.971) * ear;
    const arc = round * shelfS;
    const W = w + ripple + bump + arc + K * (8 + 4.7 * lobe + curl * wing - 4 * rear) + vol * R;
    const D = d + ripple + (bulk + vol) * R + shelf * shelfS + arc - 0.46 * neat * K;
    const X = W * x + part * crown + shift * R;
    const Z = c - D * z + (6 + neat) * K * rear;
    const Y =
      y +
      up * crown +
      K * (apron * wing + rise * rear + length) +
      slope * x * R +
      2.07 * shelfS * (sin(q * 4 + 1) + 0.3 * cos(q * 9));
    const p = vec(X, Y, Z);
    const norm = unit(x, max(-0.584, (Y - 1553) * 0.0089), -z)
      .lerp(radial(p), ease(1496, 1650, Y) * 0.86)
      .normalize();
    return { p, n: norm };
  };
  const overlays = [];
  for (let j = 0; j < 26; j++) {
    const u = (j + r() * 0.928) / 26;
    overlays.push(
      S(-0.105 - 0.118 * r(), [
        [u, 0.388, 0],
        [u + 0.008 * sin(j), 0.701, 0.004],
        [u, 0.947, 0.005 + r() * 0.008],
      ]),
    );
  }
  function border(q) {
    return (
      reach + 0.013 * sin(7 * q + sd) + 0.011 * sin(12 * q) - (0.079 + 0.013 * fan) * ease(1.16, 1.819, abs(q))
    );
  }
  const under = (u, v, b) => {
    const q = (2 * u - 1) * span;
    const { p, n } = at(q, v * border(q)),
      f = lift(v, 0.63, 0.78, 0.92, 1);
    const collapse = ease(0.796, 0.997, v) + ease(span - 0.266, span, abs(q));
    const depth = b ? 10.2 * sin(PI * u) ** 0.41 : 0;
    p.addScaledVector(n, -2.61 - collapse * 9.37 - depth);
    p.y += f * depth * 0.3;
    return p;
  };
  h.surface(label + " under", 50, 21, under, {
    back: 20,
    cap: o.closedUnder !== false,
    tension: 0.23,
    ink: {
      static: true,
      edge: 0.198,
      contrast: 0.226,
      shade: 0.087,
      strokes: overlays,
      root: 0.16,
      end: 0.107,
      left: 0.116,
      right: 0.133,
      weight: 0.107,
    },
    align: (p, u, v, b, N) =>
      N.lerp(
        at((2 * u - 1) * span, v * border((2 * u - 1) * span)).n.multiplyScalar(b ? -1 : 1),
        0.743,
      ).normalize(),
  });
  const leaf = (id, keys, o = {}) => {
    const rows = keys.map(([q, t, w, d, b = 0, l = 0]) => [q, t, w, d, b, l]);
    // Relax the turn from the stem to the trailing edge. Keep the last
    // 6 mm thin even for the shorter pieces, so the ends come to rest
    // on the section below them instead of appearing to stick through.
    const out = [rows[0]];
    for (let j = 1; j < rows.length; j++)
      for (let a of [0.216, 0.784]) out.push(rows[j - 1].map((x, k) => mix(x, rows[j][k], a)));
    out.push(rows.at(-1));
    const { ink, sub, ...f } = o;
    return furl(h, label + " " + id, out, at, {
      m: sub ? 6 : 8,
      back: sub ? 3 : 4,
      n: sub ? 20 : 24,
      shine: sub ? 0.181 : 0.216,
      align: 0.791,
      edge: 0.753,
      full: !sub,
      limit: sub ? 5.47 : 7.63,
      thickness: sub ? 0.211 : 0.233,
      lines: sub ? 0.919 : 1.267,
      edges: 0.71,
      band: 1575 + sin(r() * 6.1) * 6.2,
      ink: {
        rate: 1.114,
        root: 0.135,
        end: 0.052,
        left: 0.04,
        right: 0.061,
        contrast: 0.312,
        edge: sub ? 0.426 : 0.392,
        weight: sub ? 0.289 : 0.331,
        shade: sub ? 0.036 : 0.061,
        ...ink,
      },
      ...f,
    });
  };
  const separate = (row, j) => {
    const [
      q,
      turn,
      to,
      end,
      w,
      body = 9,
      flare = 1,
      bulge = 0.053,
      lean = 0.018,
      ink = 0,
      start = 0.071,
      lip = 0.001,
    ] = row;
    const n = (t) => mix(start, end, t);
    const small = w < 0.209;
    const W = w;

    const cap = lip > 0.025;

    const p = leaf(
      "lap " + j,
      [
        [q * 0.713, start, W * 0.41, -7.461],
        [q * 0.897, n(0.229), W * 0.92, 1.79],
        [q, n(0.412), W * 1.12, body * 0.714, 0.163, lean * 0.38],
        [mix(q, turn, 0.577) + bulge, n(0.564), W * 1.163, body - 0.216, 0.082, lean * 0.71],
        [turn, n(0.71), W * (cap ? 1.021 : 0.917), body + 0.681, -0.087, lean],
        [
          mix(turn, to, 0.207),
          n(0.815),
          W * (cap ? 0.91 : 0.61),
          body + flare * 0.186 + 0.894,
          -0.11,
          lean * 0.825,
        ],
        [
          mix(turn, to, 0.529),
          n(0.916),
          max(lip, W * (cap ? 0.746 : 0.312)),
          body + 0.52 + flare * 0.57,
          -0.029,
          lean * 0.497,
        ],
        [
          mix(turn, to, 0.777),
          n(0.971),
          max(lip, W * (cap ? 0.644 : 0.109)),
          body - 0.391 + flare * 0.83,
          0.042,
          lean * 0.164,
        ],
        [to, end, max(0.00053, lip), body - 1.18 + flare, 0, 0],
      ],
      { sub: small, shine: 0.147 + 0.119 * r(), ink: { shade: body < 8 ? 0.101 : 0.033, root: 0.161 } },
    );
    if (ink) {
      const turn = (u) => (ink < 0 ? 1 - u : u);
      relief(
        h,
        label + " brush " + j,
        label + " lap " + j,
        [
          [turn(0.317), 0.164, -4.1, 1.91, 1.27],
          [turn(0.246), 0.367, 0.66, 3.384, 1.877],
          [turn(0.231), 0.526, 2.376, 4.718, 2.498],
          [turn(0.166), 0.687, 2.73, 3.372, 2.163],
          [turn(0.265), 0.811, 1.1, 1.926, 1.083],
          [turn(0.439), 0.921, -0.916, 0.065, 0.035],
        ],
        { m: 5, n: 18, ink: { edge: 0.294, weight: 0.204, contrast: 0.225, root: 0.141 } },
      );
    }
    return p;
  };
  for (let [j, row] of o.panels.entries()) separate(row, j);
  for (let [j, row] of (o.turns || []).entries()) separate(row, j + o.panels.length);
  if (o.roots !== false) {
    bobNape(h, { sd, lean: flow * 2, soft: o.bobSoft || 0 });
    temples(h, { subtle: 0.6 });
    if (o.tuck) ears(h, root);
  }
  return { at, leaf, separate, root };
}
