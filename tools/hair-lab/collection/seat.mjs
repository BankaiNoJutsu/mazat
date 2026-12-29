// Long slider settings can take the point of a short tail past the
// short-cut support window. Give each bundle a single, monotone amount
// of compression. Each layer keeps its position relative to the others.
import { vec, clamp } from "../salon/comb.mjs";
export function seatBundle(mesh, frame) {
  const { pos, normal } = mesh,
    { step, fore, aft, index } = frame.surface();
  const mask = (p) => p.ink.region === "tail" || p.ink.tailCore;
  const groups = [[], []];
  for (const p of mesh.parts.filter(mask)) groups[+(pos[p.start] > 0)].push(p);
  const n = vec(),
    cache = new Map();
  function support(x, z) {
    const u = Math.round(x / step),
      v = Math.round(z / step),
      key = u * 1024 + v;
    if (cache.has(key)) return cache.get(key);
    let peak = 1280;
    for (let dy = 1448; dy > peak; dy -= step) {
      for (let dx = -2; dx <= 2; dx++) {
        const cell = index((u + dx) * step, dy);
        if (cell < 0 || fore[cell] < aft[cell]) continue;
        const depth = Math.max(aft[cell] - v * step, v * step - fore[cell], 0);
        peak = Math.max(peak, dy - 0.036 * (depth * depth + (dx * step) ** 2));
      }
    }
    cache.set(key, peak);
    return peak;
  }
  for (const group of groups) {
    let lo = Infinity,
      amount = 0;
    for (const p of group)
      for (let j = p.start + 1; j < p.start + p.length * p.stride; j += 3) lo = Math.min(lo, pos[j] * 1000);
    const span = 1548 - lo;
    const ramp = (y) => clamp((1548 - y) / span);
    const curve = (t) => t * t * (3 - 2 * t);
    if (lo >= 1429) continue;
    for (const p of group)
      for (let j = p.start; j < p.start + p.length * p.stride; j += 3) {
        const y = pos[j + 1] * 1000;
        if (y >= 1449) continue;
        const peak = support(pos[j] * 1000, pos[j + 2] * 1000);
        amount = Math.max(amount, (peak + 9 - y) / curve(ramp(y)));
      }
    if (amount <= 1) continue;
    amount = Math.min(span * 0.495, amount);
    for (const p of group)
      for (let j = p.start; j < p.start + p.length * p.stride; j += 3) {
        const t = ramp(pos[j + 1] * 1000);
        if (!t) continue;
        pos[j + 1] += amount * curve(t) * 0.001;
        n.fromArray(normal, j);
        n.y /= 1 - (6 * amount * t * (1 - t)) / span;
        n.normalize().toArray(normal, j);
      }
  }
}
