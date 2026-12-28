import { sweep, echo, wave } from "./form.mjs";
const focus = {
  shag: /^(return |low temple |cheek point |scissor |open sweep|brow shelf|brow hook|brow slip|leading sweep|vent|upper sweep|inside arc|inner dagger|wing |lower wing |outer echo)/,
  layers:
    /^(silk curl |silk slip |inner turn |temple curl |left sweep|part petal|shelter|under sweep|silver lip|wing near brow)/,
  curve: /^(cheek crescent |cheek quill |temple bevel |short return )/,
  tails: /^(cheek wing |cheek feather |side bend |high petal )/,
};
const styles = {
  curve: {
    "cheek crescent": {
      start: 0.45,
      offset: [-4, -1, -1],
      enter: 0.546,
      leave: 0.403,
      exit: [-0.929, -0.136, 0.221],
      body: 1.12,
      point: 0.607,
      radius: 0.044,
    },
    "cheek quill": {
      from: 0.335,
      to: 0.935,
      lane: 0.168,
      nib: 0.214,
      width: 0.552,
      relief: 0.513,
      end: -0.81,
      radius: 0.072,
    },
    "temple bevel": {
      start: 0.478,
      offset: [-7, -16, 4],
      enter: 0.54,
      leave: 0.384,
      exit: [-0.862, -0.351, 0.16],
      body: 0.907,
      point: 0.488,
    },
    "short return": {
      start: 0.492,
      offset: [4, 4, 14],
      enter: 0.552,
      leave: 0.411,
      exit: [-1, -0.15, 0.145],
      body: 1.241,
      point: 1.13,
      turn: 0.53,
      radius: 0.068,
    },
  },
  tails: {
    "cheek wing": {
      start: 0.433,
      offset: [-1, 0, -1],
      enter: 0.541,
      leave: 0.451,
      exit: [-0.912, 0.174, 0.139],
      body: 1.18,
      point: 0.742,
      radius: 0.049,
    },
    "cheek feather": {
      from: 0.267,
      to: 0.927,
      lane: 0.164,
      nib: 0.28,
      width: 0.608,
      relief: 0.812,
      end: -0.721,
    },
    "high petal": {
      start: 0.459,
      offset: [1, -7, 7],
      enter: 0.492,
      leave: 0.485,
      exit: [-0.794, 0.105, 0.267],
      body: 1.14,
      point: 0.514,
    },
    "side bend": {
      start: 0.455,
      offset: [-4, 5, 9],
      enter: 0.58,
      leave: 0.494,
      exit: [-0.955, 0.031, 0.269],
      body: 1.29,
      point: 0.744,
      turn: 0.078,
    },
  },
  shag: {
    return: {
      start: 0.463,
      offset: [-14, 1, 6],
      enter: 0.55,
      leave: 0.41,
      exit: [-0.965, -0.31, 0.14],
      body: 1.21,
      point: 0.62,
      radius: 0.053,
    },
    "cheek point": {
      from: 0.282,
      to: 0.874,
      lane: 0.52,
      nib: 0.59,
      width: 0.62,
      relief: 0.93,
      end: -0.68,
      radius: 0.072,
    },
    "low temple": {
      start: 0.354,
      offset: [-11, -8, 12],
      enter: 0.537,
      leave: 0.379,
      exit: [-0.79, -0.435, 0.33],
      body: 0.995,
      point: 0.51,
      radius: 0.069,
    },
    scissor: {
      start: 0.38,
      offset: [5, -2, -10],
      enter: 0.417,
      leave: 0.442,
      exit: [0.71, -0.45, -0.56],
      body: 0.92,
      point: 0.63,
    },
    "leading sweep": {
      start: 0.46,
      offset: [12, 6, -1],
      enter: 0.43,
      leave: 0.384,
      exit: [0.91, -0.367, -0.153],
      body: 0.95,
      point: 0.62,
      radius: 0.053,
    },
    vent: { from: 0.39, to: 0.883, lane: 0.46, nib: 0.71, relief: 0.63, width: 0.62, end: -0.48 },
  },
  layers: {
    "inner turn": {
      start: 0.449,
      offset: [8, -3, 5],
      enter: 0.51,
      leave: 0.413,
      exit: [-0.901, -0.387, 0.31],
      body: 1.052,
      point: 0.538,
      turn: 0.207,
      radius: 0.048,
    },
    "temple curl": {
      start: 0.428,
      offset: [-0.5, 4, -6],
      enter: 0.487,
      leave: 0.31,
      exit: [-0.492, -0.681, 0.42],
      body: 0.874,
      point: 0.542,
      radius: 0.054,
    },
    "silk curl": {
      radius: 0.045,
      start: 0.31,
      offset: [3, 1, -3],
      knots: [
        [0.143, 0.018, -0.025, 0.953, -0.051],
        [0.301, 0.017, -0.042, 0.91, -0.093],
        [0.49, 0.065, -0.037, 0.82, -0.024],
        [0.615, 0.076, -0.008, 0.664, 0.241],
        [0.717, -0.042, 0.051, 0.503, 0.771],
        [0.839, -0.121, 0.066, 0.291, 1.31],
        [0.952, -0.068, 0.037, 0.142, 1.67],
      ],
    },
    "silk slip": {
      from: 0.298,
      to: 0.763,
      lane: 0.688,
      nib: 1.076,
      relief: 1.25,
      width: 0.698,
      end: 0.683,
      release: [-11, 6.3, 6],
      radius: 0.065,
    },
  },
};
export function targets(key, name, mode) {
  if (!focus[key].test(name)) return;
  // Match the same region for comparison, without any per-lock settings.
  if (mode === "auto") return { fit: "auto" };
  if (mode === "shape") return styles[key]?.[name.replace(/ -?1$/, "")] ?? {};
  return {};
}
export function dress(source, stroke, spec, parent) {
  if (spec.knots) return wave(source, stroke, spec);
  if (spec.exit) return sweep(source, stroke, spec);
  if (spec.lane != null) return echo(source, stroke, spec, parent);
  return source;
}
