import { windowOf } from "./activities.mjs";
const actions = [
  ["run", "Run", "studio-208", 18, 201, 174, "Watch the arm pass the lower locks as it swings back."],
  ["side", "Side", "studio-208", 18, 251, 259, "The same run in profile. Follow the space above the elbow."],
  ["walk", "Walk", "studio-215", 0, 187, 198, "Compare the outer curl as the hand swings past the waist."],
  [
    "rest",
    "Rest",
    "kawaii-idle-01",
    99,
    109,
    114,
    "Check the silhouette at rest. The outer sections sit farther back in Stride.",
  ],
  [
    "kick",
    "Kick",
    "studio-225",
    11,
    136,
    153,
    "A remaining collision. The raised elbow still passes through the hair during the turn.",
  ],
  [
    "punch",
    "Punch",
    "studio-229",
    4,
    198,
    194,
    "A remaining collision. The shoulder and upper arm can still catch a lock.",
  ],
];
export const trials = ["tails", "layers"].flatMap((key) =>
  actions.map(([view, label, clip, frame, a, b, hint]) => ({
    key,
    view,
    label,
    clip,
    frame,
    az: key === "tails" ? a : b,
    pitch: view === "kick" ? 7 : 3,
    count: windowOf(clip).count,
    hint,
  })),
);
export const variants = ["flow", "stride"];
