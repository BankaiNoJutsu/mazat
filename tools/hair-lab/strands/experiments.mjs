// The review uses one-control edits to the actual modelling recipes.
// A named parent and its attached tip also have a separate, controlled
// section comparison on exactly the same guide.
export const details = {
  curve: {
    name: "Jane Doe",
    file: "jane",
    short: "Bob",
    title: "A turned-under bob",
    note: "Look at the blunt fringe, the crescent beside the jaw and the notch at the nape. Accent puts a red lining behind the outside layer.",
    study:
      "Jane’s cut contrasts a short fringe with two longer points. Follow the dark outer locks around the cheek to the flash of red underneath.",
    probes: [
      ["tuck", 0.05, "Open the ends", "The side tips turn inward less. The bangs stay put.", [2, 6, 15]],
      ["scallop", 0.14, "Even bangs", "Shorten just the two longer points over the brow.", [0, 3, 20]],
      [
        "length",
        22,
        "Longer bob",
        "Drop the lower edge behind the cheek. The top stays at the same height.",
        [7, 11, 1],
      ],
    ],
    lock: {
      name: "Cheek crescent",
      parent: "cheek crescent 1",
      child: "cheek quill 1",
      turns: [28, 77, -14],
      caption: "A broad face rolls under the cheek. A second, finer point slides over the turning edge.",
    },
  },
  shag: {
    name: "Lighter",
    file: "lighter",
    short: "Shag",
    title: "A slanted fringe",
    note: "Check how the central lock breaks over one brow. The shorter pieces above the ears turn the other way.",
    study:
      "Look at the contrast between Lighter’s broad fringe, the outward flicks at the temples and the smaller points along the neck.",
    probes: [
      [
        "sweep",
        0.08,
        "Lift the fringe",
        "The front tips lift away from the eyes while the crown stays put.",
        [0, 2, 22],
      ],
      ["turn", 0.11, "Softer wings", "Reduce the outward turn at the temples.", [1, 5, 11]],
      ["trail", 16, "Longer nape", "Extend the narrow pieces at the back of the neck.", [14, 12, 6]],
    ],
    lock: {
      name: "Brow sweep",
      parent: "leading sweep",
      child: "vent",
      turns: [8, 58, -32],
      caption:
        "The ridge runs off center. The small split on the broad side takes the same turn as the brow.",
    },
  },
  layers: {
    name: "Vivian",
    file: "vivian",
    short: "Layers",
    title: "A curl beside the jaw",
    note: "Watch the side lock turn at the cheek, narrow at the jaw, then open again. Switch to Full to check the longer wave.",
    study:
      "Vivian’s face-framing curl changes width as it turns. The light streaks pick out a small number of long shapes.",
    probes: [
      ["curl", 0.18, "Relax the curl", "Open the turn by the cheek without changing the fringe.", [1, 5, 21]],
      [
        "swoop",
        0.19,
        "Shorter sweep",
        "Expose a little more of the brow under the diagonal fringe.",
        [0, 2, 21],
      ],
      [
        "flare",
        0.31,
        "Narrow the fall",
        "Bring the long outer waves closer to the back.",
        [12, 9, 6],
        "full",
      ],
    ],
    lock: {
      name: "Silk curl",
      parent: "silk curl 1",
      child: "silk slip 1",
      turns: [17, 74, -23],
      caption:
        "Watch the lower third. The broad face twists away, shows a thin edge and opens again before the tip.",
    },
  },
  tails: {
    name: "Aria",
    file: "aria",
    short: "Tails",
    title: "Gathered volume",
    note: "Follow the folds toward each tie, then the outer locks as they lift off the main tail. Try Accent to pick out the thin front streak.",
    study:
      "Aria’s color accents follow individual locks. Notice the tension at the roots, the layered cheek pieces and the open space around their tips.",
    probes: [
      ["lift", -30, "Lower ties", "Move both ties down together with the roots of the tails.", [4, 12, 49]],
      ["kick", 0.03, "Open the cheeks", "Let the cheek tips fall farther from the face.", [1, 0, 3]],
      [
        "arc",
        0.14,
        "Narrow the swing",
        "Take the outer sweep out of the lengths while keeping the ties in place.",
        [12, 16, 1],
        "full",
      ],
    ],
    lock: {
      name: "Tail flick",
      parent: "ribbon reprise 1",
      child: "windward trace 1",
      turns: [146, 210, 97],
      caption:
        "This short end peels away from the larger tail. Its finer tip follows the same bend when the tail moves.",
    },
  },
};
