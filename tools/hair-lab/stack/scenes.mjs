// One strip across all three renderings keeps the selected frame on
// the same timestamp when switching columns on a phone.
import { windowOf } from "../flow/activities.mjs";

const edits = [
  ["turn", "Turn", null],
  ["jump", "Jump", "studio-222"],
  ["kick", "Kick", "studio-225"],
  ["punch", "Punch", "studio-229"],
];
// [featured frame, yaw, elevation, vertical span (m), drop below the head, offset behind]
const setup = {
  curve: [
    [83, 32, 5, 0.382],
    [35, 92, 5, 0.415],
    [26, -43, 2, 0.386],
    [7, 119, 8, 0.429],
  ],
  shag: [
    [27, 65, 3, 0.435],
    [35, 88, 4, 0.482],
    [29, -15, 2, 0.482],
    [5, -104, 6, 0.475],
  ],
  layers: [
    [82, 47, 5, 0.419],
    [35, 111, 4, 0.635, 0.084, 0.045],
    [4, 103, 7, 0.434],
    [5, -127, 5, 0.639, 0.134, 0.053],
  ],
  tails: [
    [91, -35, 4, 0.45],
    [35, 109, 4, 0.694, 0.123, 0.07],
    [16, 83, 3, 0.694, 0.119, 0.073],
    [7, 138, 7, 0.708, 0.128, 0.073],
  ],
};
export function timeline(key) {
  let start = 0;
  return edits.map(([id, label, clip], j) => {
    const [frame, az, pitch, span, drop = 0, back = 0] = setup[key][j],
      { count } = windowOf(clip);
    const scene = { id, label, clip, count, frame, start, az, pitch, span, drop, back };
    start += count;
    return scene;
  });
}
