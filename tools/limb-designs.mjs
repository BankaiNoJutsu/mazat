import { tau } from "./limb-mesh.mjs";
const { PI, cos, sin, exp, abs, max } = Math;
const at = (a, b, t) => a + (b - a) * t;
const art = (y, height) => (u, v) => [8 + 280 * u, y + v * height];
const line = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

// A turned hem and a facing. The outer skin is continuous even where the
// binding or piping is a separate material on the UV atlas.
function cloth({ patch }, frame, tex, rows, edges, back = false, n = 32) {
  const [binding, inside, depth] = edges;
  patch(n, rows, (u, v) => frame((u - 0.5) * tau, v, 0), tex, true);
  for (const v of [0, 1]) {
    patch(n, 1, (u, w) => frame((u - 0.5) * tau, v, -depth * abs(w - 1 + v)), binding, true);
  }
  if (back) patch(n, rows, (u, v) => frame((u - 0.5) * tau, 1 - v, -depth), inside, true);
}
function dot({ disk }, frame, x, y, d, r, c, n = 10) {
  disk(frame, x, y, r, r, [[1, d], [1, d + 0.4, c - 2], [0.74, d + 1.25, c + 1]], c, n);
}
function eye({ disk }, frame, x, y, d, r, c) {
  disk(frame, x, y, r, r, [[1, d], [1, d + 0.6, c - 2], [0.81, d + 1.5, c + 1],
    [0.49, d + 1.5, c], [0.4, d + 0.5, c - 2]], 0, 12);
}
function gem({ badge }, frame, x, y, d, w, h, metal, accent) {
  const cut = [[0,-h],[w,0],[0,h],[-w,0]];
  badge(frame, cut, [[1, d], [1, d + 1.5, metal - 2], [0.88, d + 2.6, metal + 1],
    [0.75, d + 2.6, metal], [0.66, d + 2.1, metal - 2]], metal, x, y);
  badge(frame, cut, [[0.69, d + 2.1], [0.48, d + 4.2, accent], [0.25, d + 5.2, accent + 1]], accent + 2, x, y);
}

// Fold radii stay low enough for the wearer to bend an elbow. The UVs
// travel along the sleeve, with no independent stamps crossing the bend.
export function velocity(kit) {
  const { onArm, patch, plate, male } = kit;
  const shell = (a, v, d) => {
    const x = at(208, 496, v);
    const elbow = exp(-(((x - 301) / 30) ** 2));
    const edge = v < 0.11 || v > 0.89 ? 0.6 : 0;
    return onArm(x, a, 3.6 + elbow * 2.55 + d + edge);
  };
  cloth(kit, shell, art(9, 300), 38, [1, 2, 2.1]);
  for (const t of [0.094, 0.892]) {
    patch(32, 2, (u, v) => shell(tau * (u - 0.5), t + v * 0.011,
      0.35 + 0.6 * sin(PI * v)), 2, true);
  }
  // Moulded tab on the outside of the cuff with twin metal snaps.
  const rim = (u, v, d) => shell(0.46 + u / (male ? 27 : 22), 0.951 + v / 288, d);
  patch(10, 2, (u, v) => rim(36 * u - 18, 16 * v - 8, 0.85), 4);
  for (const u of [-11, 11]) dot(kit, rim, u, 0, 0.8, 2.5, 20);
  plate(rim, 0, 0, 1.3, 9, 5, 1, 10, 12, 1);
}

export function tempo(kit) {
  const { onArm, patch, tube } = kit;
  const base = (a, v, d) => onArm(399 + 97 * v, a, 3.5 + d);
  cloth(kit, base, art(3, 307), 16, [2, 3, 2]);
  // Crossing turns of non-elastic tape. Each top layer hides the
  // preceding one. At the inner seam all turns continue around the wrist.
  for (const [i, f] of [0.16, 0.4, 0.585].entries()) {
    const lift = 0.8 + i * 0.65;
    const band = (a, v, d) => base(a, f + (v - 0.5) * 0.212 +
      0.077 * cos(a + i * 2) - (i === 1 ? 0.078 : 0) * sin(a), d + lift);
    cloth(kit, band, art(34 + i * 51, 45), 3, [2, 3, 0.83]);
    patch(32, 1, (u, v) => band(tau * (u - 0.5), v * 0.07, 0.2), 3, true);
  }
  const keeper = (a, v, d) => base(a, 0.714 + v * 0.286, 2.6 + d);
  cloth(kit, keeper, art(230, 77), 4, [10, 9, 2.8]);
  for (const a of [-1.07, 1.07])
    tube(keeper, line(4, (v) => [a, 0.07 + v * 0.86, 0.3]), 0.75, 13, 5);
}

export function orbit(kit) {
  const { onArm, rigid, male, disk, plate, patch, sign } = kit;
  const s = male ? 1.16 : 1;
  const band = (a, v, d) => onArm(471 + (v - 0.5) * 24, a, 4.7 + d);
  cloth(kit, band, 4, 2, [1, 2, 2.5], true);
  for (const v of [0.075, 0.925])
    patch(32, 1, (u, t) => band(tau * u, v + t * 0.044, 0.16), 5, true);
  for (const a of [2.07, 2.38, 2.69, 3.0, 3.31, 3.62, 3.93]) {
    const p = (x, y, d) => band(a + x / 23, 0.5 + y / 24, d);
    disk(p, 0, 0, 1.65, 2.3, [[1, 0.15], [0.76, 0.25, 2]], 0, 8);
  }
  // Vented strap with brushed keeper rings and a single enamel inlay.
  const keep = (u, v, d) => band(1.46 + u / 24, 0.5 + v / 24, d);
  plate(keep, 0, 0, -1.4, 6.8, 26, 3.7, 9, 4, 1.2, 0.45);
  plate(keep, 0, 0, 2.1, 2, 11, 0.8, 2, 20, 0.7, 0.2);
  for (const a of [-1.45, -1.73])
    patch(3, 2, (u, v) => band(a + (u - 0.5) * 0.19, v, 1.8), 2);
  // Orient the chronograph over the back of the hand. On the opposite
  // wrist reverse its face artwork for a correctly ticking dial.
  const [ox, oy, oz] = band(0, 0.5, 0);
  const front = (u, v, d) => [ox + v * s, oy + d * s, oz + u * s];
  rigid("LowerArm", () => {
    for (const x of [-19, 19]) {
      plate(front, x, 0, -11, 6, 25, 12, 1, 3, 1, 0.75);
      plate(front, x, 0, 0.4, 5.7, 19, 1.6, 9, 11, 1.3, 0.5);
      for (const y of [-11, 11]) dot(kit, front, x, y, 0.5, 1.4, 12);
    }
    for (const x of [-10, 10])
      plate(front, x, 16, -1, 6, 6.5, 4.4, 2, 12, 1.6);
    plate(front, 0, 18, -0.5, 7, 6, 4.3, 9, 20, 1.4);
    disk(front, 0, 0, 19, 19, [[0.86,-4],[1,-1,1],[1,4,3],[0.96,5.2,12],
      [0.93,5.2,13],[0.89,5.6,4],[0.82,5.6,2],[0.8,5,12]],
      (x, y) => [148 + sign * x * 7.2, 147 + y * 7.2], 32);
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      dot(kit, front, 16.23 * cos(a), 16.23 * sin(a), 5.3, i % 3 ? 0.37 : 0.66, i % 3 ? 12 : 20, 6);
    }
  });
}

export function kite(kit) {
  const { onArm, patch, male } = kit;
  const bell = (a, v, d) => {
    const drop = (0.5 - 0.5 * sin(a)) ** 1.7;
    const x = at(325, 460 + 34 * drop + 3.5 * sin(6 * a), v);
    const f = max(0, v) ** 1.84;
    const wave = 4.7 * sin(6 * a + v * 0.55) + 2.6 * cos(4 * a)
      - 2.7 * (0.5 - 0.5 * cos(6 * a - 0.32)) ** 3;
    const r = 4.5 + d + f * (36 + 18 * drop + wave);
    return onArm(x, a, r * (male ? 1.1 : 1));
  };
  cloth(kit, bell, art(6, 302), 17, [20, 3, 2], true, 48);
  const rim = (a, v, d) => bell(a, 0.136 * v, d + 1.8);
  cloth(kit, rim, 4, 4, [2, 4, 2]);
  for (const t of [0.12, 0.82])
    patch(32, 1, (u, v) => rim(tau * u, t + v * 0.087, 0.13), 20, true);
  const front = (u, v, d) => rim(u / 35, 0.52 + v / 20, d);
  gem(kit, front, 0, 0, 0.3, 9.6, 14, 20, 12);
}

export function regent(kit) {
  const { onBand, patch, tube, rigid } = kit;
  const frame = (u, v, d) => onBand(v, u / 45, d);
  const strap = (a, v, d) => onBand((v - 0.5) * 17, a, d);
  cloth(kit, strap, art(10, 242), 2, [3, 2, 2]);
  for (const s of [-1, 1]) {
    const inset = (a, v, d) => onBand(s * 8.5 + (v - 0.5) * 3, a, 0.9 + d);
    cloth(kit, inset, 4, 1, [2, 3, 1.4]);
    // Polished edges on both sides and two delicate crossing wires.
    for (const t of [-1, 1])
      tube(frame, line(30, (u) => {
        const a = u * PI;
        return [s * 45 * a, t * (7 + 16 * sin(a) ** 2), 0.65];
      }), 1.12, 5, 5);
    for (const m of [-1, 1]) {
      patch(9, 4, (u, v) => {
        const x = (6 + u * 36) * s;
        const y = m * (4 + u * 12 + 6 * sin(u * PI) + (v - 0.5) * 7.2 * sin(PI * (0.03 + u * 0.94)));
        return frame(x, y, 1.3 + 2 * sin(v * PI));
      }, 4);
    }
    dot(kit, frame, 54 * s, 0, 0.2, 3, 4);
  }
  patch(32, 1, (u, v) => onBand((v - 0.5), tau * u, 0.3), 12, true);
  rigid("UpperArm", () => {
    gem(kit, frame, 0, 0, 1, 17, 25, 4, 20);
    for (const u of [-25, 25]) dot(kit, frame, u, 0, 0.4, 4.1, 20);
  });
}

export function beacon(kit) {
  const { onBand, patch, plate } = kit;
  const frame = (u, v, d) => onBand(v, u / 45, d);
  const belt = (a, v, d) => onBand((v - 0.5) * 55, a, d);
  cloth(kit, belt, art(4, 134), 4, [1, 1, 1.9]);
  // Stiffened badge seated flush against the knit band.
  const badge = (s, t, d) => frame(at(-40, 40, s), at(-19, 19, t), d);
  patch(20, 5, (s, t) => badge(s, t, 2.35), art(160, 143));
  for (const a of [0, 1]) {
    patch(20, 1, (u, v) => badge(u, a, (1 - abs(a - v)) * 2.4), 1);
    patch(1, 5, (u, v) => badge(a, v, abs(a - u) * 2.4), 1);
  }
  for (const x of [-50, 50]) {
    plate(frame, x, 0, 0.5, 6.5, 59, 2.7, 2, 4, 1);
    for (const y of [-20, 20]) dot(kit, frame, x, y, 3, 1.8, 19);
  }
  plate(frame, 66, 0, 0, 10, 49, 3.6, 9, 12, 2);
  plate(frame, 66, -12, 3.2, 6, 10, 1.1, 1, 4, 1);
}

// Outside of upper thigh is angle 0, front is PI/2. Keep hardware away
// from the adductors and ensure both straps clear the short racing skirt.
export function relay(kit) {
  const { onLeg, rigid, plate, disk, patch, tube } = kit;
  const theta = 0.89;
  const lineAt = (a, i) => 650 + (i ? 1 : -1) * (19 + 9 * sin(a - theta));
  for (const s of [0, 1]) {
    const band = (a, v, d) => onLeg(lineAt(a, s) - (v - 0.5) * 18, a, 4.7 + d);
    cloth(kit, band, art(s ? 10 : 168, 130), 3, [1, 2, 2.3], false, 40);
    const front = (x, y, d) => band(theta + 0.78 + x / 65, 0.5 + y / 18, d);
    for (let i = 0; i < 2; i++) eye(kit, front, i * 16, 0, 0.08, 3.3, 20);
    const tab = (x, y, d) => band(theta - 0.47 + x / 65, 0.5 + y / 18, d);
    plate(tab, 0, 0, 0.3, 10, 21, 2.3, 1, 4, 0.75);
    dot(kit, tab, 0, 0, 2.4, 2.5, 21);
  }
  const frame = (x, y, d) => onLeg(650 - y, theta + x / 64, d + 4.5);
  const central = (x, y, d) => frame(x, y + 0.25 * x, d);
  for (const s of [-1, 1])
    patch(5, 5, (u, v) => central(22 * u - 11, s * (8 + 20 * v), 3.1 + 0.75 * sin(v * PI)), 4);
  rigid("UpperLeg", () => {
    disk(central, 0, 0, 16.5, 16.5, [[1, 2.5], [1, 3.3, 17], [0.92, 4.9, 21],
      [0.78, 4.9, 20], [0.73, 3.7, 18], [0.73, 2.5, 17]], null, 20);
    for (const s of [-1, 1]) {
      plate(central, 0, 18 * s, 2.4, 20, 10, 3.6, 2, 4, 1.6);
      plate(central, 0, 18 * s, 5.8, 13, 4, 0.6, 9, 12);
    }
  });
  // Short folded tail hangs from the outer, lower strap.
  const tail = (u, v, d) => onLeg(636 - v, 0.13 + u / 66, 7 + d + 0.17 * v);
  patch(5, 8, (u, v) => tail(19 * u - 9.5, 61 * v, 0), 4);
  for (const i of [0, 1])
    patch(5, 1, (u, v) => tail(19 * u - 9.5, 34 + i * 10 + 5.4 * v + 6 * u, 0.4), 12);
  tube(tail, [[-9.5, 61, 0], [0, 61, 0], [9.5, 61, 0]], 1.6, 20);
  eye(kit, tail, 0, 13, 0, 3.6, 20);
}

export function drop(kit) {
  const { onLeg, rigid, plate, patch, tube } = kit;
  for (const s of [-1, 1]) {
    const band = (a, v, d) => onLeg(647 + s * 32 - (v - 0.5) * 23 - 5 * cos(a), a, d + 5);
    cloth(kit, band, art(s < 0 ? 76 : 4, 62), 3, [8, 9, 2.7], false, 36);
    const adjust = (x, y, d) => band(1.57 + x / 64, 0.5 + y / 23, d);
    plate(adjust, 0, 0, -0.7, 28, 30, 4.5, 9, 11, 3);
    plate(adjust, 0, 0, 3.6, 21, 23, 1, 0, 4);
    plate(adjust, 0, 0, 4.5, 4, 23, 1.6, 10, 20);
  }
  // The bag is a single thigh mount. Shape the reverse to the thigh and
  // use a separate projection for the straight seams and the pocket flap.
  const angle = 0.46;
  const [, , , joint] = onLeg(647, angle, 4);
  const [cx, cy, cz] = onLeg(647, angle, 3.3);
  const outward = (u, v, d) => {
    const h = d - 0.158 * v - 0.0026 * u * u;
    return [cx + cos(angle) * h - sin(angle) * u, cy - v,
      cz + sin(angle) * h + cos(angle) * u, joint];
  };
  rigid("UpperLeg", () => {
    plate(outward, 0, 0, -13, 90, 119, 24, 9, 3, 11, 3);
    plate(outward, 0, -1, 6, 93, 115, 21, 2, 4, 12, 4.1);
    plate(outward, 0, 8, 22, 88, 96, 12, 1, 4, 8, 3);
    plate(outward, 0, -20, 29, 89, 55, 6, 1,
      (x, y) => [147 + x * 3.1, 232 + y * 2.8], 6, 1.35);
    for (const s of [-1, 1]) {
      tube(outward, line(8, (v) => [s * 44.7, at(-44, 44, v), 14.2]), 1.55, 10, 5);
      plate(outward, s * 32, 23, 33, 13, 46, 2.2, 0, 11, 2);
      dot(kit, outward, s * 32, 37, 35, 3.3, 5);
    }
    for (let i = 0; i < 3; i++)
      plate(outward, 0, 19 + i * 10, 33.8, 45, 7, 1, 1, 5, 1);
    // Zipper and loop with a folded webbing grip.
    tube(outward, line(9, (u) => [at(-35, 35, u), -56, 18]), 2, 9);
    plate(outward, 28, -55.5, 15, 10, 5.2, 7.8, 9, 12, 1.2);
    tube(outward, [[28,-55,20],[41,-51,22],[51,-39,24],[47,-30,25],[40,-42,24],[28,-53,20]], 1.6, 20);
    plate(outward, 47, -25, 22, 11, 25, 4.8, 17, 20, 2);
    for (const y of [-21, -18]) plate(outward, 47, y, 26, 8, 1.5, 1.2, 9, 10, 0.3, 0.2);
    patch(8, 1, (u, v) => outward(80 * (u - 0.5), 48 + 2 * v, 34.4), 2);
  });
}

export function aster(kit) {
  const { onLeg, patch, tube, rigid } = kit;
  const wrap = (a, v, d) => onLeg(661 + 3 * sin(a) - (v - 0.5) * 31, a, 4.5 + d);
  cloth(kit, wrap, art(6, 286), 3, [2, 3, 2.7], false, 48);
  for (const edge of [0, 1]) {
    // The scallop is geometry rather than an alpha-cut fringe.
    patch(112, 3, (u, v) => {
      const a = tau * u;
      const rise = 0.075 + 0.168 * cos(7 * a) ** 2;
      return wrap(a, edge - (1 - edge - v) * rise, 0.22 + 0.8 * cos(14 * a));
    }, 11, true);
    tube(wrap, line(44, (u) => [tau * u, edge, 0.5]), 0.95, 12, 5);
  }
  const frame = (x, y, d) => onLeg(663 - y, 0.57 + x / 68, 5 + d);
  for (const s of [-1, 1]) {
    const loop = (u, v, d) => {
      const f = u * PI;
      const x = s * (3 + 32 * sin(f) + 1.6 * cos(f));
      const width = 8 + 13 * sin(f) + 2.3 * sin(2 * f);
      return frame(x, (v - 0.5) * width - 9.5 * sin(f) + 3 * cos(f) - 3 * sin(2 * f),
        4 + 6 * sin(f) + 5 * sin(2 * f) + d + 2.5 * sin(v * PI) * sin(f));
    };
    patch(16, 5, (u, v) => loop(s < 0 ? 1 - u : u, v, 0), 12);
    for (const v of [0.09, 0.91])
      patch(16, 1, (u, t) => loop(s < 0 ? 1 - u : u, v + t * 0.055, 0.27), 20);
    const tail = (u, v, d) => frame(
      s * (u * 15 + 18 * v + 6 * sin(v * PI)), 6 + (s < 0 ? 51 : 66) * v - 7 * v ** 3 * sin(u * PI),
      2 + d + v * 7 + 1.6 * sin(u * PI) + 2 * sin(v * tau));
    patch(6, 8, (u, v) => tail(s < 0 ? 1 - u : u, v, 0), 12);
    patch(1, 8, (u, v) => tail(0.82 + 0.05 * (s < 0 ? 1 - u : u), v, 0.29), 20);
  }
  rigid("UpperLeg", () => {
    gem(kit, frame, 0, 0, 6, 11, 14, 20, 4);
    tube(frame, [[0,9,7],[0,16,7],[0,23,8]], 0.9, 20);
    gem(kit, frame, 0, 28, 6, 5.7, 10, 20, 12);
  });
}

export function pulse(kit) {
  const { onLeg, patch, plate } = kit;
  for (const t of [255, 407]) {
    const band = (a, v, d) => onLeg(t - 22 * (v - 0.5), a, 5 + d);
    cloth(kit, band, 4, 3, [2, 2, 2.5]);
    const side = (x, y, d) => band(0.08 + x / 44, 0.5 + y / 22, d);
    plate(side, 0, 0, 0, 22, 26, 4.2, 2, 3, 3, 1.5);
    plate(side, 0, 0, 3.9, 16, 17.8, 1.35, 18, 20, 1.2);
    for (const i of [-1,1]) dot(kit, side, 0, i * 6, 5, 1.3, 4);
  }
  const shell = (u, v, d) => {
    const top = 446 - 18 * abs(u) ** 2;
    const narrow = 0.18 * Math.exp(-(((v - 0.77) / 0.28) ** 2));
    const angle = 1.46 + (1.12 - narrow) * u;
    const t = at(top, 219 + 32 * abs(u) ** 1.35, v);
    return onLeg(t, angle, d + 9 + 5 * (1 - abs(u)));
  };
  const front = (u, v, d) => shell((u - 0.5) * 2, v, d);
  patch(18, 14, (u, v) => front(u, v, 0), 2);
  patch(18, 14, (u, v) => front(0.041 + 0.918 * u, 0.023 + 0.95 * v, 1.7), art(6, 285));
  for (const e of [0, 1]) {
    patch(18, 1, (u, v) => front(u, e, -abs(v - 1 + e) * 4.8), 1);
    patch(1, 14, (u, v) => front(e, v, -abs(u - e) * 4.8), 1);
  }
  for (const s of [-1, 1]) {
    patch(1, 14, (u, v) => shell(s * 0.905 + u * 0.035, 0.05 + v * 0.86, 2.1), 20);
    for (const y of [0.14, 0.8]) {
      const face = (u, v, d) => shell(s * 0.76 + u / 44, y + v / 210, 1.65 + d);
      eye(kit, face, 0, 0, 0, 3.4, 12);
    }
  }
}

export function aegis(kit) {
  const { onArm, male, patch, bone, tube } = kit;
  const s = male ? 1.21 : 1;
  const pivot = male ? [179, 1417, -22] : [128, 1224, -20];
  const upper = bone("UpperArm");
  // A leather saddle attaches to the narrow band underneath. Keep this
  // support flexible through fitting. All plates ride the upper arm.
  const band = (a, v, d) => onArm(193 + 16 * v, a, 4 + d);
  cloth(kit, band, 1, 3, [3, 1, 2]);
  const shell = (x, a, d) => {
    const radius = (44 - 0.068 * x - 6 * (max(0, 24 - x) / 24) ** 2 + d) * s;
    return [pivot[0] + s * x, pivot[1] + radius * cos(a), pivot[2] + radius * sin(a), upper];
  };
  const pad = (u, v, d) => {
    const k = (2 * u - 1) ** 2;
    return shell(at(10 + 15 * k, 93 - 15 * k, v), (u - 0.5) * 3.26, d + 2 * sin(v * PI));
  };
  patch(22, 9, (u, v) => pad(u, v, 0), 1);
  for (const e of [0, 1]) {
    patch(22, 1, (u, v) => pad(u, e, -abs(v - 1 + e) * 7.5), 1);
    patch(1, 9, (u, v) => pad(e, v, -abs(u - e) * 6), 1);
  }
  // Curved cap and two nested lames. Start and end lengths taper
  // independently at each corner to maintain overlap without pinching.
  for (let i = 2; i >= 0; i--) {
    const panel = (u, v, d) => {
      const k = abs(2 * u - 1);
      const front = [0, 42, 65][i] + k * k * [14, 3, -2][i];
      const end = [61, 82, 101][i] - [13, 12, 14][i] * k ** 1.85;
      const a = (u - 0.5) * (3.16 - i * 0.082);
      return shell(at(front, end, v), a, 4.4 + 4.2 * (2 - i) + 2.2 * sin(v * PI) + d);
    };
    patch(20, 8, (u, v) => panel(u, v, 0), i === 0 ? art(5, 300) : i === 1 ? 10 : 4);
    for (const e of [0, 1]) {
      patch(20, 1, (u, v) => panel(u, e, -abs(v - 1 + e) * 5.1), 1);
      patch(1, 8, (u, v) => panel(e, v, -abs(u - e) * 5.1), 2);
    }
    tube(panel, line(24, (u) => [u, 1, 0]), 1.25 * s, i === 2 ? 20 : 12, 5);
    for (const t of [0.112, 0.888]) {
      const frame = (x, y, d) => panel(t + x / 180, (i ? 0.77 : 0.56) + y / (i ? 22 : 50), 0.45 + d);
      if (!i) eye(kit, frame, 0, 0, 0, 7, 12);
      dot(kit, frame, 0, 0, i ? 0.1 : 1, i ? 1.9 : 3.2, i ? 4 : 20);
    }
  }
}
