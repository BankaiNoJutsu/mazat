// One change per sample. The first view faces the change and the other
// two let a reviewer check the continuity of the rest of the silhouette.
export const details = {
  bob: {
    name: "Belle",
    file: "belle",
    short: "Bob",
    title: "An off-center part",
    note: "Follow the sweep across the brow, the outward flick on one side and the overlapping ends at the nape.",
    study:
      "Belle’s short and long locks turn in different directions. Look at how the ends cross the cheek and tuck into the back.",
    probes: [
      [
        "fringe",
        0.12,
        "Shorter fringe",
        "The center lock ends higher over the brow. The part and sides stay fixed.",
        [0, 2, 20],
      ],
      [
        "swing",
        0.05,
        "Quieter flick",
        "The tips sit closer to the cheek and ear. The bangs keep their curve.",
        [1, 4, 11],
      ],
      [
        "length",
        18,
        "Longer nape",
        "A longer lower section fills the space under the ears without raising the crown.",
        [8, 12, 5],
      ],
    ],
  },
  fringe: {
    name: "Hoshimi Miyabi",
    file: "miyabi",
    short: "Fringe",
    title: "A clean cut across the brow",
    note: "Check the gaps in the bangs, the steps beside the cheeks and the gathered strands above the long fall.",
    study:
      "Miyabi’s fringe breaks a clean lower edge with narrow openings. The side pieces step down beside the face.",
    probes: [
      [
        "step",
        0.45,
        "Shorter sides",
        "The cheek panels end closer to the eyes. The straight bangs and long back stay put.",
        [3, 0, 6],
      ],
      [
        "width",
        0.7,
        "Narrower panels",
        "A little more of the face shows through at each temple.",
        [0, 2, 20],
      ],
      [
        "length",
        -40,
        "Shorter ends",
        "Only the lower lengths move. Check the tips against the waist.",
        [12, 8, 6],
        "full",
      ],
    ],
  },
  coronet: {
    name: "Evelyn",
    file: "evelyn",
    short: "Bun",
    title: "A fitted braid and a rolled bun",
    note: "Trace the braid over the crown and behind the ears. Check the tucked center of the low bun from the back.",
    study:
      "Evelyn’s braid follows the curve of the skull. Notice the broad folds, the changes in direction and how the loose pieces frame the face.",
    probes: [
      [
        "roll",
        0.75,
        "Smaller bun",
        "The roll shrinks to three quarters of its size. The plait and hairline stay fixed.",
        [10, 12, 7],
      ],
      [
        "weave",
        0.75,
        "Narrower braid",
        "The three strands cross in the same places, with less volume over the crown.",
        [5, 3, 49],
      ],
      [
        "sweep",
        0,
        "Higher forelock",
        "Only the lock that crosses the brow and its fine strand turn up earlier.",
        [0, 3, 22],
      ],
    ],
  },
  sweep: {
    name: "Wise",
    file: "wise",
    short: "Fade",
    title: "A lifted sweep",
    note: "Check the diagonal fringe, the layered flicks over the ears and the transition to the short nape.",
    study:
      "Wise’s larger sections break into a few fine points. This cut keeps a shorter nape. Welt Yang is the second reference for how the brow opens at the part.",
    probes: [
      [
        "lift",
        0.04,
        "Lower part",
        "Reduce the lift above the part. The temple line and the taper stay fixed.",
        [3, 0, 6],
      ],
      [
        "wing",
        0.42,
        "Closer sides",
        "The upper tips sweep back more closely. The center lock keeps its length.",
        [0, 4, 19],
      ],
      [
        "slope",
        0.68,
        "Shorter sweep",
        "Open the brow by shortening the diagonal sweep without moving the part.",
        [1, 0, 3],
      ],
    ],
  },
};
export const alternate = (name, control) => "variant-" + name + "-" + control + "-honey";
