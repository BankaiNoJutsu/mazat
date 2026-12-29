// Stage reusable waist, charm and neck meshes for review. Like the existing
// Duty belt and Dog tags, the tape deforms and metal fittings use rigid spans.
// Run node tools/bake-signature-gear.mjs to check or add --stage to write candidates.
// Optional rasterizer: npm install --prefix exports/shirt-tools --no-save --package-lock=false @resvg/resvg-js@2.6.2
import { waistBlock } from "../src/signature-gear-fit.js";
import { accessoryBake } from "./accessory-bake.mjs";
import fs from "node:fs";
import { CatmullRomCurve3 } from "three";
import { shapes, V, shift, tau, clamp, ellipse, rounded } from "./signature-shapes.mjs";
import { atlas } from "./signature-print.mjs";
import { jacket, jacketPrint } from "./signature-jacket.mjs";

const { abs, sin, cos, PI, max, min } = Math;
const designs = [
  [
    "Waist",
    "Jacket",
    "Tied track jacket",
    ["#333453", "#35d7bb", "#ffce6c"],
    "Cool Casual Sporty Neutral Detailed",
    jacket,
  ],
  [
    "Waist",
    "Switchback",
    "Angled double belt",
    ["#37374b", "#eb5941", "#e6bb77"],
    "Edgy Cool Streetwear Neutral Detailed",
    switchback,
  ],
  [
    "Waist",
    "Orbit",
    "Draped chain belt",
    ["#302d40", "#9f76f4", "#d2d7e8"],
    "Edgy Alternative Streetwear Neutral Statement",
    orbit,
  ],
  [
    "Waist",
    "Meridian",
    "Celestial sash",
    ["#694196", "#2ba8a7", "#edbf6e"],
    "Elegant Fantasy Traditional Detailed Statement",
    meridian,
  ],
  [
    "Waist",
    "Transit",
    "Courier hip bag",
    ["#383b55", "#ff812d", "#bdc1d4"],
    "Cool Workwear Streetwear Neutral Detailed",
    transit,
  ],
  [
    "Charm",
    "Star",
    "Star keychain",
    ["#fbc344", "#fd7292", "#fff2be"],
    "Cute Playful Casual Feminine",
    star,
  ],
  [
    "Charm",
    "Token",
    "Flight tag",
    ["#d73c35", "#212235", "#cccbd5"],
    "Cool Streetwear Workwear Neutral",
    token,
  ],
  [
    "Charm",
    "Fox",
    "Fox charm",
    ["#f9e5c5", "#dd443e", "#dfad50"],
    "Cute Fantasy Traditional Detailed",
    fox,
  ],
  [
    "Neck",
    "Bass",
    "Neck headphones",
    ["#454160", "#c5e54a", "#ced1df"],
    "Cool Streetwear Futuristic Neutral Statement",
    bass,
  ],
  [
    "Neck",
    "Velvet",
    "Heart choker",
    ["#322537", "#e44360", "#ecc477"],
    "Cute Edgy Alternative Feminine Detailed",
    velvet,
  ],
  [
    "Neck",
    "Compass",
    "Compass pendant",
    ["#443142", "#3ec8bc", "#e9b358"],
    "Elegant Fantasy Neutral Detailed",
    compass,
  ],
  [
    "Neck",
    "Lanyard",
    "Race pass lanyard",
    ["#282843", "#16cbd3", "#c5c8d7"],
    "Cool Sporty Streetwear Neutral Detailed",
    lanyard,
  ],
];

const at = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const arc = (knots, n = 36) => new CatmullRomCurve3(knots).getSpacedPoints(n);
const turn = (map, angle) => (x, y, d) =>
  map(x, cos(angle) * y - sin(angle) * d, sin(angle) * y + cos(angle) * d);

// A broad taper with different rise at the front and the small of the back.
// Its support line follows the Solar skirt and jeans through field fitting.
const radius = 140;
function waist(male) {
  return (u, y, d) => {
    const a = u / radius;
    const [span, r, z] = waistBlock(male, y);
    return V((span + d) * sin(a), y, z + (r + d) * cos(a));
  };
}
function loop(g, frame, width, thickness, c, edge = 1) {
  g.tape(
    (u, v, d) => frame((u - 0.5) * tau * radius, (v - 0.5) * width, d),
    68,
    3,
    thickness,
    c,
    edge,
    edge,
    true,
  );
}
// Small metalwork stays planar. Bending a flat inset over an ellipse makes
// diagonal triangles cut through each other along the inside of the curve.
function flat(frame) {
  const anchor = frame(0, 0, 0);
  const ex = frame(1, 0, 0).sub(anchor).normalize();
  const ez = ex
    .clone()
    .cross(frame(0, 1, 0).sub(anchor))
    .normalize();
  const ey = ez.clone().cross(ex);
  return (x, y, z) =>
    anchor.clone().addScaledVector(ex, x).addScaledVector(ey, y).addScaledVector(ez, z);
}
function closure(g, map, w, h, c) {
  const f = flat(shift(map, 0, 0, 1));
  g.pad(f, 0, 0, 0, w, h, 4, c, 4);
  g.pad(f, 0, 0, 4, w - 7, h - 7, 1.5, c - 2, 3);
  g.pad(f, 0, 0, 5.5, w - 12, h - 11, 0.75, 2, 2);
  g.pad(f, -w * 0.18, 0, 6.2, w * 0.55, 4, 1.8, c, 1.6);
  g.stud(f, 2, 0, 6.3, 2.5, c);
  for (const s of [-1, 1]) g.pad(map, s * (w / 2 + 7), 0, -1, 8, h - 4, 6, 4, 1.6);
}

function switchback(g) {
  const wrap = waist(g.male);
  const main = (u, y, d) => wrap(u, 899 + y + 6 * sin(u / radius) - 4 * cos(u / radius), d);
  const angled = (u, y, d) => wrap(u, 872 + y - 49 * sin(u / radius) - 7 * cos(u / radius), d + 8);
  loop(g, main, 36, 6, "stitched");
  loop(g, angled, 22, 4, "stitched");
  for (const x of [-386, -265, -127, 80, 168, 320]) {
    g.pad(main, x, 0, 4, 15, 41, 5, 4, 2);
    g.pad(main, x, 0, 8.5, 9, 40, 1.2, 12, 1);
    g.stud(main, x, 10, 9.4, 2.3, 20);
  }
  for (const x of [58, 98, 138, 178, 218, 258, 298, -306, -346, -386, -426]) {
    g.ring(shift(angled, x, 0, 4.5), 3.4, 3.4, 1, 20, 10, 4);
    g.badge(shift(angled, x, 0, 4.5), ellipse(2.8, 2.8, 8), [[0, 1]], null, 24);
  }
  // The broad latch and tilted second buckle are separate closures.
  g.mount(main(15, 0, 5), () => closure(g, shift(main, 15, 0, 5), 52, 37, 20));
  g.mount(angled(72, 0, 3), () => closure(g, shift(angled, 72, 0, 3), 39, 26, 20));
  const f = shift(angled, 155, 0, 3);
  g.pad(f, 0, 0, 0, 53, 26, 4, 12, 2.2);
  g.pad(f, 0, 0, 4, 42, 15, 0.8, 2, 1.5);
  for (const x of [-12, 0, 12]) g.pad(shift(f, x, 0, 5, -0.4), 0, 0, 0, 6, 13, 0.8, 12, 0.5);
  g.pad(main, 410, 0, 5, 52, 27, 4, 2, 2);
  for (const x of [396, 408, 420]) g.pad(shift(main, x, 0, 9, -0.36), 0, 0, 0, 6, 17, 1, 12);
}

// Each open link follows the catenary. Rotate alternate links to thread
// the next link through, with the tube highlights following the bend.
function chain(g, f, length, rise, depth, links, metal) {
  const points = arc(
    at(12, (t) => f(t * length, -4 * t * (1 - t) * rise, depth + 12 * sin(t * PI))),
    2 * links,
  );
  const size = points.slice(1).reduce((sum, v, i) => sum + v.distanceTo(points[i]), 0) / links;
  for (let k = 0; k < links; k++) {
    const a = points[2 * k],
      p = points[2 * k + 1],
      b = points[2 * k + 2];
    const tangent = b.clone().sub(a).normalize();
    const radial = V(p.x * 0.7, 0, p.z - 6).normalize();
    const up = radial.cross(tangent).normalize();
    const front = tangent.clone().cross(up).normalize();
    const frame = (x, y, z) =>
      p.clone().addScaledVector(tangent, x).addScaledVector(up, y).addScaledVector(front, z);
    g.ring(turn(frame, k % 2 ? -0.73 : 0.44), size * 0.71, size * 0.39, size * 0.125, metal, 10, 5);
  }
}

function orbit(g) {
  const wrap = waist(g.male);
  const strap = (u, y, d) => wrap(u, 908 + y + 7 * sin(u / radius) - 6 * cos(u / radius), d);
  loop(g, strap, 25, 5, "stitched");
  for (const x of [-309, -155, -24, 232, 342]) {
    g.pad(strap, x, 0, 4, 14, 29, 4.2, 12, 1.5);
    g.stud(strap, x, 7, 8, 2.5, 20);
  }
  g.mount(strap(13, 0, 6), () => closure(g, shift(strap, 13, 0, 5), 44, 27, 20));
  const f = shift(strap, 55, -13, 8);
  for (const x of [0, 236]) {
    g.pad(f, x, 5, 0, 20, 31, 4, 3, 2);
    g.stud(f, x, 14, 4, 2.8, 20);
    g.ring(shift(f, x, -7, 5), 11, 11, 2.7, 20, 16);
  }
  const drape = shift(f, 0, -9, -2);
  chain(g, drape, 236, 55, 10, 19, 20);
  chain(g, drape, 236, 99, 10, 22, 20);
  const stone = shift(drape, 101, -60, 27);
  g.badge(
    stone,
    ellipse(10, 13, 8),
    [
      [0, 1],
      [2.5, 1, 17],
      [4, 0.86, 21],
    ],
    18,
    10,
  );
  g.badge(
    stone,
    ellipse(6.5, 9, 6),
    [
      [4, 1],
      [6, 0.78, 12],
      [7, 0.45, 14],
    ],
    null,
    15,
  );
}

function meridian(g) {
  const wrap = waist(g.male);
  const main = (u, y, d) => wrap(u, 925 + y - 18 * sin(u / radius) + 6 * cos(u / radius), d);
  loop(g, main, 63, 7, "fold", 1);
  loop(g, (x, y, d) => main(x, y + 18 * cos(x / radius + 0.32), 6 + d), 12, 4, 11, 9);
  const anchor = 108;
  // Two separate lined falls swing down the outside of the thigh. The
  // shorter outer tail opens a window onto the contrasting silk facing.
  for (const outer of [false, true]) {
    const length = outer ? 214 : 295;
    g.tape(
      (u, v, d) => {
        const t = 1 - v;
        const s = u - 0.5;
        const spread = t * (2 - t);
        const x = anchor + (outer ? -23 : 49) * spread + (outer ? 71 : 60) * s * (0.62 + spread * 0.75);
        const y = 910 - t * (length - (outer ? 68 : 49) * abs(s)) - 5 * s;
        const depth =
          (outer ? 18 : 12) + 18 * spread + 9 * sin(t * PI) + 5 * cos(u * tau + 2 * t) * spread;
        return wrap(x, y, d + depth);
      },
      10,
      23,
      2.5,
      outer ? "flag" : "lining",
      19,
      outer ? 2 : 9,
    );
  }
  const f = flat(shift(main, anchor, 4, 24));
  g.mount(f(0, 0, 0), () => {
    g.badge(
      f,
      ellipse(33, 33, 12),
      [
        [-20, 0.7],
        [-1, 1, 17],
        [2, 0.96, 21],
      ],
      16,
      2,
    );
    g.ring(shift(f, 0, 0, 3), 29, 29, 2, 20);
    for (let i = 0; i < 8; i++) {
      const blade = shift(f, 0, 0, 4, (i * tau) / 8);
      const tip = i % 2 ? 29 : 42;
      g.badge(
        blade,
        [
          [0, tip],
          [-7, 15],
          [0, 4],
          [7, 15],
        ],
        [
          [0, 1],
          [2, 1, 19],
        ],
        null,
        20,
      );
      g.badge(
        blade,
        [
          [0, tip],
          [-7, 15],
          [0, 5],
        ],
        [[2.2, 1]],
        null,
        22,
      );
    }
    g.badge(
      f,
      ellipse(17, 17, 12),
      [
        [4, 1],
        [8, 1, 18],
        [9, 0.85, 21],
      ],
      null,
      11,
    );
    g.badge(
      f,
      ellipse(13, 13, 8),
      [
        [9, 1],
        [13, 0.6, 12],
        [14, 0.35, 14],
      ],
      null,
      15,
    );
    g.stud(f, -3, 4, 13, 2.7, 21);
  });
}

function transit(g) {
  const wrap = waist(g.male);
  const strap = (x, y, d) => wrap(x, 901 + y - 20 * sin(x / radius), d);
  loop(g, strap, 29, 5, "stitched");
  for (const x of [-325, -217, -34, 217, 344]) {
    g.pad(strap, x, 0, 3, 15, 33, 6, 4, 1.5);
    g.pad(strap, x, 0, 9, 8, 32, 0.8, 12, 0.8);
  }
  g.mount(strap(-1, 0, 6), () => closure(g, shift(strap, -1, 0, 5), 41, 32, 20));
  // Segment the main face so its top, lining and zips follow the hip.
  const frame = shift(strap, 140, -15, 7, -0.12);
  for (const x of [-83, 83]) {
    g.pad(frame, x, 12, -4, 26, 26, 7, 3, 3);
    g.ring(shift(frame, x, 13, 2), 14, 12, 2.5, 19, 14);
  }
  const panel = (u, v, d) => {
    const x = (u - 0.5) * 154;
    const y = (v - 0.5) * 88 * (1 - 0.15 * (2 * u - 1) ** 8);
    const z = d * (1 - 0.14 * (2 * u - 1) ** 4 - 0.12 * (2 * v - 1) ** 4);
    return frame(x * (1 - 0.07 * (2 * v - 1) ** 6), y, z);
  };
  g.tape(panel, 20, 10, 32, "bag", 2, 1);
  for (const depth of [7, 27]) {
    for (const y of [0, 1])
      g.cord(
        at(19, (t) => panel(t, y, depth)),
        1.5,
        5,
      );
    for (const x of [0, 1])
      g.cord(
        at(7, (t) => panel(x, t, depth)),
        1.5,
        5,
      );
  }
  g.tape((u, v, d) => panel(u, 1 + d / 88, 11 + 12 * (1 - v)), 18, 1, 0.55, "zip", 1);
  g.tape((u, v, d) => panel(u, 0.78 + v * 0.08, 32.2 + d), 20, 1, 0.9, "zip", 1);
  const pull = shift(frame, 40, 23, 31, 0.14);
  g.mount(pull(0, -8, 4), () => {
    g.pad(pull, 0, 4, -1, 11, 8, 6, 20, 1.8);
    g.ring(shift(pull, 0, -4, 5), 4.7, 7, 1.8, 20, 12);
    g.pad(pull, 0, -18, 5, 11, 24, 3, 12, 2);
    g.pad(pull, 0, -23, 8, 8, 3, 1, 2, 0.5);
  });
  for (const x of [-43, -29]) g.pad(frame, x, 40, 18, 6, 12, 8, 12, 1);
}

// Reserve the wearer's right hip for small clip-ons. The buckle and the bag
// close on the other side. The lower drops swing with the adjacent thigh.
function clip(g, fixedDrop) {
  const wrap = waist(g.male);
  const f = (x, y, d) => wrap(-102 + x, 904 + y, 13 + d - 0.035 * min(y, 0));
  const hook = shift(f, 0, -49, 2);
  g.mount(f(0, fixedDrop ? -53 : 0, 0), () => {
    g.pad(f, 0, 0, -29, 13, 6, 32, 19, 2);
    g.pad(f, 0, -10, -2, 15, 25, 4, 20, 2);
    g.pad(f, 0, -9, 2, 10, 18, 1.2, 17, 1.5);
    g.stud(f, 0, -5, 3, 3.5, 20);
    g.ring(shift(f, 0, -28, 1), 12, 14, 2.8, 20, 18, 6);
    g.ring(turn(shift(f, 0, -45, 1), 0.9), 6, 9, 1.9, 19, 12);
    fixedDrop?.(hook);
  });
  return hook;
}
function star(g) {
  const f = clip(g);
  const path = Array.from({ length: 10 }, (_, i) => {
    const a = (i * tau) / 10 + PI / 2;
    const r = i % 2 ? 19 : 34;
    return [cos(a) * r, sin(a) * r];
  });
  const charm = flat(shift(f, -1, -35, 2, 0.1));
  g.mount(charm(0, 0, 4), () => {
    g.badge(
      charm,
      path,
      [
        [-3, 1],
        [2, 1, 18],
        [4, 0.9, 22],
      ],
      18,
      4,
    );
    g.badge(
      charm,
      path,
      [
        [4, 0.76],
        [5, 0.68, 3],
      ],
      null,
      5,
    );
    for (const x of [-7, 7]) {
      g.badge(shift(charm, x, 0, 5.3), ellipse(2.45, 5.1, 10), [[0, 1]], null, 24);
      g.badge(shift(charm, x - 0.5, 2, 5.5), ellipse(1.2, 1.4, 8), [[0, 1]], null, 25);
      g.badge(shift(charm, 1.57 * x, -4, 5.4), ellipse(3, 1.85, 8), [[0, 1]], null, 12);
    }
    g.ring(shift(charm, 0, 29, 1), 4, 6, 1.7, 20, 12);
  });
  const swing = shift(f, 12, -15, -1, 0.53);
  g.cord(
    at(8, (t) => swing(0, 27 - 75 * t, 0)),
    1.45,
    17,
  );
  for (const [y, r, c] of [
    [9, 5, 20],
    [0, 4.5, 4],
    [-12, 7, 12],
    [-26, 6, 20],
    [-37, 5.2, 12],
  ]) {
    g.badge(
      shift(swing, 0, y, 0),
      ellipse(r, r, 10),
      [
        [-r * 0.75, 0.34],
        [0, 1, c - 2],
        [r * 0.72, 0.66, c],
      ],
      c - 1,
      c + 1,
    );
  }
  g.badge(
    shift(swing, 0, -54, 0),
    path,
    [
      [0, 0.39],
      [1.5, 0.39, 10],
      [3, 0.31, 12],
    ],
    10,
    13,
  );
}
function token(g) {
  const f = clip(g);
  const tag = shift(f, -2, -56, 2, -0.12);
  g.tape((u, v, d) => tag((u - 0.5) * 30, 118 * (v - 0.5), d + 3 * sin(v * PI)), 4, 10, 3, "tab", 1, 3);
  g.ring(shift(tag, 0, 48, 5), 5, 5, 1.7, 20, 14);
  g.badge(shift(tag, 0, 48, 5), ellipse(4, 4, 10), [[0, 1]], null, 24);
  g.ring(turn(shift(tag, 0, 56, 3), 0.97), 4, 11, 2, 20, 12);
  const key = shift(f, 10, -9, -5, 0.43);
  g.ring(shift(key, 0, 0, 0), 9, 10, 2.5, 20, 14);
  g.pad(key, 0, -15, -1, 21, 23, 4, 12, 3);
  g.pad(key, 0, -15, 3, 14, 6, 1.25, 20, 1.5);
  g.badge(
    key,
    [
      [-4, -24],
      [-4, -62],
      [1, -66],
      [5, -61],
      [2, -57],
      [6, -53],
      [2, -49],
      [4, -45],
      [4, -24],
    ],
    [
      [0, 1],
      [2, 1, 17],
    ],
    18,
    20,
  );
  g.pad(key, -2, -44, 2, 1.8, 34, 0.5, 18, 0.3);
}

function fox(g) {
  // The enamel, narrow bail and cord form one pendant. Keep the ring in
  // contact with both pieces when a high step carries the hip forward.
  clip(g, (f) => {
    const face = flat(shift(f, 0, -33, 1, -0.12));
    const mask = [
      [0, -30],
      [20, -19],
      [34, -1],
      [30, 34],
      [11, 20],
      [0, 22],
      [-11, 20],
      [-30, 34],
      [-34, -1],
      [-20, -19],
    ];
    g.badge(
      face,
      mask,
      [
        [-4, 0.89],
        [-1, 1, 17],
        [2, 1, 9],
        [5, 0.91, 21],
      ],
      10,
      4,
    );
    for (const s of [-1, 1]) {
      const mirror = (path) => (s === 1 ? path : path.map(([x, y]) => [-x, y]).reverse());
      const mark = (path, c, d = 5.55) => g.badge(face, mirror(path), [[d, 1]], null, c);
      mark(
        [
          [14, 16],
          [26, 25],
          [27, 11],
        ],
        12,
      );
      mark(
        [
          [4, 0],
          [14, 9],
          [26, 8],
          [20, 6],
          [15, 6],
        ],
        12,
      );
      mark(
        [
          [6, -4],
          [20, -1],
          [26, 5],
          [22, -5],
          [18, -8],
          [12, -7],
        ],
        24,
      );
      mark(
        [
          [10, -4],
          [21, -3],
          [17, -5],
          [13, -5],
        ],
        21,
        5.9,
      );
      mark(
        [
          [13, -11],
          [24, -8],
          [15, -14],
        ],
        12,
      );
      mark(
        [
          [9, -15],
          [18, -15],
          [10, -19],
        ],
        12,
      );
    }
    g.badge(
      face,
      [
        [0, -18],
        [5, -12],
        [-5, -12],
      ],
      [[6, 1]],
      null,
      24,
    );
    g.badge(
      face,
      [
        [0, -3],
        [5, 8],
        [0, 19],
        [-5, 8],
      ],
      [[6, 1]],
      null,
      12,
    );
    g.badge(
      face,
      [
        [0, 4],
        [2, 10],
        [0, 14],
        [-2, 10],
      ],
      [[6.5, 1]],
      null,
      21,
    );
    g.ring(shift(face, 0, 25, 0), 5, 7, 1.8, 20, 12);
    const cord = shift(face, 0, -25, 0, 0.21);
    g.ring(shift(cord, 0, -5, 0), 5, 8, 1.5, 20, 12);
    g.stud(cord, 0, -17, -2, 6.5, 12);
    g.pad(cord, 0, -25, -3, 11, 7, 6, 20, 1);
    for (let i = 0; i < 10; i++) {
      const x = cos((tau * i) / 10),
        z = sin((tau * i) / 10);
      g.cord(
        at(7, (t) =>
          cord(
            (4 + t * 8) * x + 1.5 * sin(t * PI),
            -26 - t * (42 + 2 * Math.sin(i * 1.7)),
            (2 + t * 5) * z,
          ),
        ),
        2.4,
        10 + (i % 4),
        5,
      );
    }
  });
}

// Headphones rest on the trapezius, not the head. Two hard cups are mounted
// to the upper chest. The telescoping sides close behind the nape.
function bass(g) {
  const reach = g.male ? 91 : 84;
  const cups = g.male ? 69 : 62;
  const wing = (u, v, d) => {
    const a = (u - 0.5) * 3.63;
    return V((reach + d) * sin(a), 1280 + (v - 0.5) * 31 + 12 * cos(a), -21 - (67 + d) * cos(a));
  };
  const band = (u, v, d) => wing(1 - u, v, d);
  g.tape(band, 42, 3, 9, "stitched", 1, 2);
  g.tape((u, v, d) => band(u, 0.46 + v * 0.1, 9 + d), 42, 1, 0.85, 12, 10);
  for (const s of [-1, 1]) {
    const center = V(s * cups, 1242, g.male ? 76 : 91);
    const z = V(0.48 * s, 0.56, 0.72).normalize();
    const x = V(z.z, 0, -z.x).normalize();
    const y = z.clone().cross(x);
    const cup = (a, b, d) =>
      center.clone().addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, d);
    const bandEnd = wing(s > 0 ? 1 : 0, 0.5, 5);
    const arcSide = arc([
      bandEnd,
      V(s * (reach + 3), 1274, 22),
      V(s * (reach + 2), 1264, 44),
      cup(27 * s, 28, -1),
    ]);
    const handle = (u, v, d) => {
      const t = clamp(s > 0 ? 1 - u : u);
      const q = arcSide[Math.round(t * (arcSide.length - 1))].clone();
      return q.add(V(d * s, 19 * (v - 0.5), 0));
    };
    g.tape(handle, 36, 2, 5, 20, 17);
    g.tape((u, v, d) => handle(u, v * 0.6 + 0.2, 5.4 + d), 36, 2, 1, 2, 1);
    g.tape(
      (u, v, d) => handle(s > 0 ? 0.68 + u * 0.32 : u * 0.32, v * 1.4 - 0.2, 1.4 + d),
      9,
      2,
      8,
      4,
      1,
    );
    g.mount(center, () => {
      const cushion = ellipse(42, 45, 32),
        disk = ellipse(39, 42, 32);
      g.badge(
        cup,
        cushion,
        [
          [-18, 0.77],
          [-14, 0.95, 1],
          [-7, 1, 3],
          [0, 0.97, 4],
          [5, 0.88, 1],
        ],
        1,
        0,
      );
      g.badge(
        cup,
        disk,
        [
          [1, 0.96],
          [4, 1, 0],
          [8, 1, 12],
          [9, 1, 14],
          [12, 1, 2],
          [18, 0.96, 3],
          [21, 0.83, 5],
        ],
        0,
        1,
      );
      g.badge(
        cup,
        ellipse(30, 32.5, 32),
        [
          [21, 1],
          [22.5, 1, 17],
          [24, 0.93, 20],
        ],
        null,
        "speaker",
      );
      g.ring(shift(cup, 0, 0, 21), 30, 32.5, 0.9, 12, 32);
      const hinge = shift(cup, s * 31, 22, -5, 0.3 * s);
      g.pad(hinge, 0, 0, -5, 16, 24, 23, 3, 4);
      g.pad(hinge, 0, 0, 18, 11, 18, 1, 12, 2);
      g.stud(hinge, 0, 0, 19, 4, 18);
      for (const b of [-2, 4, 10]) g.pad(cup, s * 38, b, 10, 4.5, 4, 3.5, b === 10 ? 12 : 3, 0.8);
    });
  }
}

function velvet(g) {
  const rx = g.male ? 48 : 37;
  const frame = (x, y, d) => {
    const a = x / rx,
      taper = 0.17 * max(0, -y);
    return V(
      (rx + taper + d) * sin(a),
      (g.male ? 1297 : 1305) + y - 4 * cos(a),
      -24 + (g.male ? 46 + d : 44 + d) * cos(a),
    );
  };
  g.tape(
    (u, v, d) => frame(tau * rx * (u - 0.5), 27 * (v - 0.5), d),
    54,
    4,
    3.5,
    "stitched",
    1,
    2,
    true,
  );
  for (const s of [-1, 1]) {
    g.pad(frame, 31 * s, 0, 3, 6, 25, 2.4, 20, 1);
    for (const x of [22, 41, 55]) g.stud(frame, s * x, 0, 3.2, 2.4, 20);
  }
  const f = shift(frame, 0, -1, 4);
  g.mount(f(0, 0, 0), () => {
    const heart = [
      [0, -16],
      [14, -2],
      [17, 4],
      [16, 9],
      [12, 13],
      [6, 13.5],
      [0, 9],
      [-6, 13.5],
      [-12, 13],
      [-16, 9],
      [-17, 4],
      [-14, -2],
    ];
    g.badge(
      f,
      heart,
      [
        [-1, 1],
        [2, 1, 17],
        [3, 0.91, 21],
      ],
      18,
      20,
    );
    g.badge(
      f,
      heart,
      [
        [3, 0.79],
        [4, 0.73, 9],
        [7, 0.57, 12],
      ],
      11,
      13,
    );
    g.badge(
      f,
      [
        [-8, 2],
        [-5, 5],
        [-7, 7],
        [-10, 6],
      ],
      [[7.3, 1]],
      null,
      25,
    );
  });
  const drop = (x, y, d) => frame(x, y - 14, d + 3 - 0.42 * y);
  g.ring(shift(drop, 0, -4, 0), 3.6, 5, 1.15, 20, 12);
  g.badge(
    drop,
    [
      [0, -7],
      [-5, -16],
      [0, -24],
      [5, -16],
    ],
    [
      [1, 1],
      [2, 1, 18],
      [4, 0.63, 21],
    ],
    16,
    12,
  );
  g.pad(frame, rx * PI, 0, 2, 14, 25, 4, 19, 1.4);
  g.pad(frame, rx * PI, 0, 6, 8, 17, 1, 2, 1);
}

function compass(g) {
  const w = g.male ? 60 : 54;
  const z = g.male ? 89 : 116;
  const y = 1194;
  for (const s of [-1, 1]) {
    const line = arc([
      V(0, 1288, -75),
      V(0.76 * w * s, 1288, -63),
      V(1.1 * w * s, 1282, -12),
      V(1.01 * w * s, 1259, 42),
      V(0.68 * w * s, 1226, z * 0.68),
      V(0, y, z - 8),
    ]);
    g.cord(line, 2.2, 3, 7);
    for (const i of [20, 21, 22, 27, 29, 31, 34]) {
      const p = line[i],
        q = line[i + 1];
      g.cord([p, q], i === 29 ? 3.9 : 3.2, i === 29 ? 12 : 20, 8);
    }
  }
  const frame = turn((x, h, d) => V(x, y + h, z + d), g.male ? -0.27 : -0.68);
  g.mount(frame(0, -20, 0), () => {
    g.ring(shift(frame, 0, 0, -5), 5, 7, 1.7, 20, 12);
    const f = shift(frame, 0, -26, -3);
    g.badge(
      f,
      ellipse(21, 21, 24),
      [
        [-4, 0.84],
        [-2, 1, 17],
        [2, 1, 20],
        [3, 0.91, 21],
      ],
      17,
      1,
    );
    g.ring(shift(f, 0, 0, 4), 16, 16, 1, 20, 24);
    for (let i = 0; i < 8; i++) {
      const t = shift(f, 0, 0, 4, (-i * PI) / 4);
      if (i % 2) g.stud(t, 0, 13, 0, 1.7, 19, 7);
      else {
        g.badge(
          t,
          [
            [0, 23],
            [-5, 5],
            [0, 0],
            [5, 5],
          ],
          [
            [0, 1],
            [1, 1, 18],
          ],
          null,
          20,
        );
        g.badge(
          t,
          [
            [0, 23],
            [-5, 5],
            [0, 1],
          ],
          [[1.25, 1]],
          null,
          22,
        );
      }
    }
    g.badge(
      f,
      ellipse(7.7, 7.7, 8),
      [
        [5, 1],
        [7, 0.7, 12],
        [8, 0.44, 14],
      ],
      null,
      15,
    );
  });
}

function lanyard(g) {
  const w = g.male ? 64 : 60;
  const y = 1134,
    z = g.male ? 119 : 151;
  for (const s of [-1, 1]) {
    // Sweep a flat woven tape, progressively rotating the facing from the
    // nape over the shoulder to the V. Stagger the two ends at the keeper.
    const points = arc(
      [
        V(0, 1287, -76),
        V(0.76 * w * s, 1288, -64),
        V(1.05 * w * s, 1285, -16),
        V(1.05 * w * s, 1262, 43),
        V(0.87 * w * s, 1224, g.male ? 68 : 85),
        V(0.5 * w * s, 1179, g.male ? 102 : 132),
        V(s * 4, y, z - 2 + s),
      ],
      48,
    );
    const frames = points.map((p, i) => {
      const t = i / 48;
      const axis = points[min(48, i + 1)]
        .clone()
        .sub(points[max(0, i - 1)])
        .normalize();
      const n = V(0.55 * s * sin(PI * clamp(t / 0.6)), 1 - 0.56 * t, -0.87 + 1.87 * clamp(t / 0.67));
      const across = n.cross(axis).normalize();
      return [p, across, axis.cross(across)];
    });
    g.tape(
      (u, v, d) => {
        const [p, across, front] = frames[Math.round(48 * u)];
        return p
          .clone()
          .addScaledVector(across, (v - 0.5) * 16)
          .addScaledVector(front, d);
      },
      48,
      2,
      1.9,
      "lanyard",
      2,
      2,
    );
  }
  const keeper = (x, h, d) => V(x, y + h, z + d);
  g.mount(keeper(0, 0, 0), () => {
    g.pad(keeper, 0, 0, -6, 26, 17, 12, 3, 3);
    g.pad(keeper, 0, 0, 6, 20, 8, 1.7, 12, 1);
    g.pad(keeper, 0, 0, 7.7, 12, 4, 1, 3, 1);
    g.ring(shift(keeper, 0, -13, 1), 7, 8, 1.8, 20, 16);
    g.pad(keeper, 0, -21, -2, 6, 9, 5, 20, 1.5);
    g.pad(keeper, 0, -25, -3, 13, 8, 6, 4, 1.5);
  });
  const pass = shift(keeper, 2, -59, 0, 0.055);
  g.mount(pass(0, 0, 0), () => {
    g.badge(
      pass,
      rounded(101, 66, 6),
      [
        [-3, 0.96],
        [-2, 1, 5],
        [0, 1, 2],
        [1, 0.98, 6],
      ],
      3,
      4,
    );
    g.badge(
      pass,
      rounded(93, 57, 4),
      [
        [1, 1],
        [2, 0.995, 21],
      ],
      null,
      "card",
    );
    g.pad(pass, 0, 33, -3.2, 23, 8, 6, 20, 2.2);
    g.pad(pass, 0, 33, 2.8, 15, 3, 1.1, 2, 1);
    g.pad(pass, 0, 32, 4, 8, 14, 2, 3, 1.2);
    g.stud(pass, 0, 30, 6, 2.7, 20);
    for (const sign of [-1, 1]) g.pad(pass, sign * 36, -30.5, 1, 18, 2, 1.5, 12, 0.6);
  });
}

const lib = JSON.parse(fs.readFileSync("public/library/index.json"));
const { emit, finish } = accessoryBake("signature-gear", lib);
const rigs = Object.fromEntries(
  ["Astrid", "Rimor"].map((rig) => [
    rig,
    JSON.parse(fs.readFileSync("public/library/" + lib.rigs[rig])).doc,
  ]),
);
const catalog = [],
  tags = {};
for (const [slotSuffix, name, label, colors, tagList, build] of designs) {
  const slot = "Accessory" + slotSuffix,
    id = slot + "-" + name;
  const part = { map: id + ".png" },
    zone = { key: id + ".0", file: "zones/" + id + ".png" };
  const surface = atlas(name === "Jacket" ? jacketPrint : name, colors);
  emit(part.map, surface.rgb);
  emit(zone.file, surface.mask);
  for (const [rig, doc] of Object.entries(rigs)) {
    const g = shapes({ rig, doc, atlas: surface, neck: slotSuffix === "Neck" });
    build(g);
    const { bytes, ...info } = g.pack();
    const file = id + "-0" + rig + ".bin";
    emit(file, bytes);
    part[rig] = { file, ...info };
  }
  const dyes = colors.map((color, i) => ({
    color,
    key: zone.key + "." + ["primary", "secondary", "tertiary"][i],
  }));
  catalog.push({ id, slot, label, parts: [part], mask: [], layers: [], zone, dyes });
  tags[id] = tagList.split(" ");
  console.log(id, part.Astrid.n, "vertices", part.Astrid.count / 3, "triangles");
}
finish(catalog, tags);
