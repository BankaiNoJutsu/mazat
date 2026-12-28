import { readFileSync } from "node:fs";
// Use an independent second set after tuning on the first five.
export const activities = ["kawaii-idle-01", "studio-239", "studio-208", "kawaii-idle-03", "studio-162"];
export const additional = [
  "studio-8454",
  "studio-8455",
  "studio-8456",
  "studio-8457",
  "studio-209",
  "studio-215",
  "studio-222",
  "studio-225",
  "studio-229",
  "kawaii-idle-02",
  "kawaii-idle-06",
  "studio-214",
];
const index = JSON.parse(readFileSync(new URL("../../../public/library/motion/index.json", import.meta.url)));
export function windowOf(id) {
  if (!id) return { label: "Head turn", count: 120 };
  const { duration, label } = index.find((q) => q.id === id);
  // Four seconds including natural loops for gait. Stop other
  // actions before the discontinuity between the last and first poses.
  const count = /^walk|^run/i.test(label) ? 120 : Math.min(120, Math.ceil(duration * 30 - 0.0001));
  return { label, count };
}
