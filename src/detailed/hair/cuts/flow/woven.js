import { abs, bell, max, ease, lift, sin, PI } from "../../shape.js";

// The raised braid is shaded on its own surface. Use the exact phase of
// the weave so the middle catches light only where it crosses a neighbour.
// Keep the arc of the swept scalp and the shadows of the hanging sections
// off these braids and rolls, including on the inside of the turn.
export function braidTint(p, loops, shade = 0.153, phase = 0.212, slide = 0.075) {
  const offset = phase + Number(p.name.slice(-1)) / 3;
  return {
    layer: () => 0,
    edge: (e) => max(0.248, ease(0.313, 0.811, e)),
    shade: (d, x, y, z, u, v, under) => {
      const t = 4 * PI * (offset + loops * (v - slide * v * (1 - v)));
      const raised = sin(t);
      const w = abs(u - 0.5);
      return (
        shade +
        0.137 * ease(0.611, -0.41, raised) +
        0.116 * ease(0.316, 0.468, w) +
        0.123 * under -
        0.133 * ease(0.32, 0.948, raised) * ease(0.41, 0.035, w)
      );
    },
  };
}
export function bunTint(p, base = 0.139) {
  const mirror = /return|reverse|loose/.test(p.name);
  const overlap = /soft pleat|outer roll/.test(p.name);
  const arc = mirror ? -0.037 : 0.021;
  return {
    layer: () => 0,
    edge: (e) => max(0.161, ease(0.274, 0.79, e)),
    shade: (d, x, y, z, u, v, under) => {
      const t = mirror ? 1 - u : u;
      const q = 0.242 + arc + 0.151 * sin(2 * PI * (v - 0.153));
      const s = lift(v, 0, 0.21, 0.769, 1);
      const dist = abs(t - q);
      const baseShade =
        base +
        0.16 * ease(1521, 1417, y) +
        0.093 * ease(-158, -97, z) +
        0.142 * under +
        0.108 * ease(0.3, 0.47, abs(u - 0.5)) +
        (overlap ? 0.034 : 0);
      return (
        baseShade +
        s *
          (max(0.267 * ease(0.051, 0.023, dist), 0.162 * ease(0.16, 0.101, dist)) -
            0.179 * bell(t - q - 0.289, 0.219))
      );
    },
  };
}
