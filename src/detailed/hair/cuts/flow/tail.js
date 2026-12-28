import { abs, bell, ease, min, max, mix, sin, cos, PI, atan2 } from "../../shape.js";
// The charts for gathered hair converge on a real tie. Free lengths have
// a different centreline. Sample them relative to the turn of each tail,
// without ever transferring the contour of the back of the head onto it.
export function spine(rows) {
  return (y) => {
    const last = rows.length - 1;
    let j = 1;
    while (j < last && y < rows[j][0]) j++;
    const a = rows[j - 1],
      b = rows[j],
      c = rows[max(0, j - 2)],
      d = rows[min(j + 1, last)];
    const u = min(1, max(0, (y - a[0]) / (b[0] - a[0])));
    const at = (i) =>
      mix(a[i], b[i], u * u * (3 - 2 * u)) +
      u *
        (1 - u) *
        (a[0] - b[0]) *
        (((1 - u) * (b[i] - c[i])) / (c[0] - b[0]) - (u * (d[i] - a[i])) / (a[0] - d[0]));
    return [at(1), at(2), at(3)];
  };
}
// [azimuth at the root, bias, bend, start, widest, end, width, lit edge]
// The coloured side of a turn gets wider than the leading edge, then
// ends in the same point. No repeated parallel hatch lines on the ends.
function cutsAt(grooves, alpha, t) {
  let value = 0,
    light = 0;
  for (const [at, k, d, a, b, c, w, s = 1] of grooves) {
    if (t < a || t > c) continue;
    const time = (t - a) / (c - a),
      arc = at + k * (time - 0.5) + d * sin(time * PI);
    let f = alpha - arc;
    if (f > PI) f -= 2 * PI;
    if (f < -PI) f += 2 * PI;
    const along = min((t - a) / (b - a), (c - t) / (c - b));
    const width = w * (along * (2 - along)) ** 0.84;
    const amount = ease(0, 0.235, along);
    const q = s * f;
    const cut = 0.226 * ease(0.02, -0.026, abs(q - width * 0.43) - width * 0.514);
    const core = 0.354 * ease(0.02, -0.018, abs(f) - width * 0.118);
    value = max(value, amount * max(cut, core));
    light = max(light, 0.121 * amount * bell(q + width * 0.56, 0.226));
  }
  return value - light;
}
export function tail(rows, grooves, opts = {}) {
  const track = spine(rows),
    top = rows[0][0],
    end = rows.at(-1)[0],
    dir = opts.sign ?? 1;
  return (p) => {
    const fine = /trace|thread|thin|pen |flick|fly|loose end/.test(p.name),
      heart = /heart|bed|core/.test(p.name);
    return {
      layer: () => 0,
      edge: (e, u, v) =>
        fine
          ? max(0.169 * ease(0.64, 0.96, v), 0.741 * ease(0.47, 0.879, e))
          : max((heart ? 0.102 : 0.272) * ease(0.802, 0.968, v), ease(0.233, 0.817, e)),
      shade: (value, x, y, z, u, v, under) => {
        const [X, Z, angle] = track(y);
        const t = (top - y) / (top - end);
        const phi = atan2(dir * x - X, Z - z);
        const am = cutsAt(grooves, phi, t) * ease(opts.start ?? 0.04, opts.roll ?? 0.19, v);
        const outside = ease(-0.82, 0.74, cos(phi));
        const body = mix(0.112, 0.22, ease(0.02, 0.57, t)) - 0.101 * ease(0.64, 1, t) + 0.157 * (1 - outside);
        const curl = (heart ? 0.12 : 0.03) * ease(0.38, 0.95, v);
        const tie = 0.13 * ease(0.237, 0, v);
        return body + curl + am + tie + (under ? 0.033 : 0) + 0.048 * ease(0.82, 1, v) + angle;
      },
    };
  };
}
export const fasten = {
  layer: () => 0,
  edge: (e) => ease(0.26, 0.71, e),
  shade: (value, x, y, z, u, v, under) => 0.456 + 0.086 * under + 0.075 * ease(0.41, 0.49, abs(v - 0.5)),
};

// Bunches fan back below the collar, while the low pigtails bend
// right over the front of the shoulder. Tilt the local axis to follow
// the length of the bundle so each fold runs in the way it hangs.
export function pair(rows, grooves, frame, opts = {}) {
  return [-1, 1].map((sign) => {
    const sample = tail(rows, grooves, { sign, ...opts });
    if (!frame) return sample;
    const [Y, Z, a] = frame,
      c = Math.cos(a),
      s = Math.sin(a);
    return (p) => {
      const view = sample(p);
      return {
        ...view,
        shade: (v, x, y, z, ...uv) =>
          view.shade(v, x, Y + (y - Y) * c - (z - Z) * s, Z + (z - Z) * c + (y - Y) * s, ...uv),
      };
    };
  });
}
