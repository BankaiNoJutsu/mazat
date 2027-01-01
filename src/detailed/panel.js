import { hasBangs } from "./hair/fringe.js";
import { celPreset } from "../shading.js";
import { contourKeys, detailedDefaults, detailedSettings, detailedLimits, designs, detailGroups, fullCut, hairMotionFor, hairMotions } from "./settings.js";
import { makeupPanel } from "./makeup-panel.js";
import { sculptLabels } from "../physiques.js";
import { hairColors } from "../hair.js";
import { t } from "../i18n.js";

const sectionFields = {
  Body: ["values", "preset", "motion", "skinColor", "silhouette", "proportions", "anatomy", ...contourKeys],
  Face: [...Object.keys(designs), "makeup", "faceSculpt", "lidTaper", "eyeContour", "lipContour", "featureInk"],
  Hair: ["hairMotion", "tips", "reach", "saturation", "shine", "fringe", "strands", "streaks", "bangs"],
  Shading: ["studioLight", "illustration"],
};

export function resetDetailed(p, initial, section) {
  if (!p.detailed && !initial.detailed) return;
  for (const field of sectionFields[section] ?? []) {
    if (initial.detailed?.[field] !== undefined)
      (p.detailed ??= {})[field] = structuredClone(initial.detailed[field]);
    else if (p.detailed) delete p.detailed[field];
  }
  if (p.detailed && !Object.keys(p.detailed).length) delete p.detailed;
}

const sizes = "ABCDEFGH";
function cupSize(x) {
  const lo = Math.floor(x / 100),
    fraction = x % 100;
  return fraction ? sizes[lo] + "–" + sizes[lo + 1] + " · " + fraction + "%" : sizes[lo];
}
const percent = (n) => n + "%";
const bodyLabels = {
  ...sculptLabels,
  bust: "Cup size",
  fullness: "Upper fullness",
  traps: "Trapezius",
  tone: "Skin detail",
};

export function detailedPanel({ root, node, p, stock, change, lib, libraryUrl, options, heading, hexInput }) {
  const { body } = stock;
  const r = detailedSettings(body, p.detailed);
  const defaults = detailedSettings(body);
  const update = (write, control) =>
    change((q) => write((q.detailed ??= detailedDefaults(body)), q), control && "detailed." + control);
  const ranges = new Map();
  function range(parent, key, title, value, [min, max, step], commit, reset, format = String) {
    const label = node("label", "range", title);
    const output = node("output", ""),
      input = node("input", "");
    input.type = "range";
    input.setAttribute("aria-label", t(title));
    input.min = min;
    input.max = max;
    input.step = step;
    input.dataset.detailControl = key;
    const display = (num) => {
      input.value = num;
      output.textContent = format(num);
      input.setAttribute("aria-valuetext", output.textContent);
      input.style.setProperty("--pct", (100 * (num - min)) / (max - min) + "%");
    };
    display(value);
    input.oninput = () => {
      const v = Number(input.value);
      display(v);
      commit(v);
    };
    input.ondblclick = reset;
    label.append(output, input);
    parent.append(label);
    return display;
  }
  function detail(key, title) {
    range(
      root, key, title, r[key], [0, 100, 1],
      (x) => update((d) => (d[key] = x), key),
      () => update((d) => (d[key] = defaults[key])),
      percent,
    );
  }
  function face(key, title) {
    if (key === "eye" && r.sex === "F") {
      detail("faceSculpt", "Face sculpt");
      detail("lidTaper", "Eyelid taper");
      detail("eyeContour", "Eye contour");
      detail("lipContour", "Lip contour");
      if (p.shading?.preset === "AAA Anime") detail("featureInk", "Facial accents");
    }
    const items = designs[key];
    heading(title, items.find((x) => x.id === r[key])?.name || "Base");
    const images = items.map(({ id, name }) => ({
      value: id,
      label: name,
      img: "detailed/face/" + r.sex + "-" + key + "-" + id + ".webp",
    }));
    if (!items.some(({ id }) => id === "base")) images.push({ value: "base", label: "Base" });
    options(
      images,
      r[key],
      (id) =>
        update((d, q) => {
          d[key] = id;
          // Each iris has an authored palette. A manual recolor applies
          // until the next design is selected.
          if (key === "iris" && id !== "base") q.eyeColor = "";
        }),
      "detail-picks " + key + "-picks",
    );
    root.lastElementChild.dataset.design = key;
  }
  function hair() {
    heading("Hair motion", r.hairMotion === "auto" ? hairMotions[hairMotionFor(fullCut(p))] : "");
    options(
      Object.entries(hairMotions).map(([value, label]) => ({ value, label })),
      r.hairMotion,
      (id) => update((d) => (d.hairMotion = id)),
      "motion-strength hair-motion",
    );
    if (hasBangs(fullCut(p))) detail("bangs", "Sculpted bangs");
    const swatches = hairColors(lib.hair).map((x) => ({ ...x, value: x.label }));
    for (const [key, label, limit] of [
      ["saturation", "Color strength", 100],
      ["shine", "Hair shine", 150],
      ["strands", "Strand detail", 100],
      ["fringe", "Fringe shadow", 100],
    ]) {
      if (key === "fringe" && !celPreset(p.shading?.preset ?? "Anime")) continue;
      range(
        root,
        key,
        label,
        r[key],
        [0, limit, 1],
        (x) => update((d) => (d[key] = x), key),
        () => update((d) => (d[key] = defaults[key])),
        percent,
      );
      if (key === "saturation") {
        const endpoints = node("div", "detail-range-labels");
        for (const [name, value] of [
          ["Natural", 0],
          ["Classic", 100],
        ]) {
          const button = node("button", "quiet", name);
          button.onclick = () => update((d) => (d.saturation = value));
          endpoints.append(button);
        }
        root.append(endpoints);
      }
    }
    heading("Dyed tips", r.tips || "None");
    options(
      [{ value: "", label: "None" }, ...swatches],
      r.tips,
      (value) => update((d) => (d.tips = value)),
      "swatches hair-colors detail-tips",
    );
    if (r.tips) {
      detail("streaks", "Color streaks");
      range(
        root,
        "reach",
        "Color reach",
        Math.round(100 * r.reach),
        [0, 100, 1],
        (x) => update((d) => (d.reach = x / 100), "reach"),
        () => update((d) => (d.reach = defaults.reach)),
        percent,
      );
    }
  }
  function physique() {
    const all = detailGroups[body];
    const thumb = (name) => "models/animedetailed-" + body + "-" + name + ".webp";
    if (r.sex === "F") {
      detail("proportions", "Figure proportions");
      detail("anatomy", "Anatomy detail");
      detail("silhouette", "Body contour");
    }
    heading("Physique");
    const grid = node("div", "physique-grid");
    const active = Object.keys(all).find((name) =>
      Object.keys(all[name]).every((k) => r.values[k] === all[name][k]),
    );
    for (const name of Object.keys(all)) {
      const button = node("button", "physique");
      button.setAttribute("aria-pressed", active === name);
      const img = node("img", "");
      img.alt = "";
      img.src = libraryUrl(thumb(name));
      button.append(img, node("span", "", name));
      button.onclick = () =>
        update((d) => {
          d.preset = name;
          d.values = {};
        });
      grid.append(button);
    }
    root.append(grid);
    const refresh = (values) => {
      for (const [i, button] of [...grid.children].entries()) {
        const v = Object.values(all)[i];
        button.setAttribute(
          "aria-pressed",
          Object.keys(v).every((k) => v[k] === values[k]),
        );
      }
      for (const [key, display] of ranges) display(values[key]);
    };
    // Blends resolve to absolute slider values. A reopened project never
    // depends on transient UI state or a second deformation pass.
    let snapshot = { ...r.values };
    const mix = node("details", "detail-blend");
    const summary = node("summary", "", "Blend presets");
    const select = node("select", "wide");
    select.setAttribute("aria-label", t("Blend toward"));
    for (const name of Object.keys(all)) select.add(new Option(t(name), name));
    select.value = Object.keys(all).find((k) => k !== r.preset);
    mix.append(summary, select);
    const blend = (x) => {
      const dest = all[select.value];
      const out = {};
      for (const key of Object.keys(dest)) {
        const step = detailedLimits(key)[2];
        out[key] = Math.round((snapshot[key] + ((dest[key] - snapshot[key]) * x) / 100) / step) * step;
      }
      Object.assign(r.values, out);
      refresh(out);
      update((d) => {
        d.values = out;
      }, "blend");
    };
    const display = range(
      mix,
      "blend",
      "Blend",
      0,
      [0, 100, 1],
      blend,
      () => {
        display(0);
        blend(0);
      },
      percent,
    );
    mix.ontoggle = () => {
      if (mix.open) {
        snapshot = { ...r.values };
        display(0);
      }
    };
    select.onchange = () => blend(Number(mix.querySelector("input").value));
    root.append(mix);
    const groups = {
      Chest: r.sex === "F" ? ["bust", "lift", "separation", "fullness"] : ["chest", "definition"],
      Torso: ["ribs", "waist", "back"],
      "Shoulders & arms": ["frame", "traps", "neck", "delts", "arms", "forearms"],
      "Lower body": ["hips", "seat", "thighs", "calves"],
      "Skin detail": ["tone"],
    };
    for (const [label, keys] of Object.entries(groups)) {
      if (label !== "Skin detail") heading(label);
      if (r.sex === "F" && label === "Lower body") {
        detail("lowerVolume", "Hip and thigh volume");
        detail("lowerFit", "Lower body fit");
      }
      for (const key of keys) {
        ranges.set(
          key,
          range(
            root,
            key,
            bodyLabels[key],
            r.values[key],
            detailedLimits(key),
            (x) => {
              mix.open = false;
              r.values[key] = x;
              refresh(r.values);
              update((d) => {
                (d.values ??= {})[key] = x;
              }, "body." + key);
            },
            () =>
              update((d) => {
                if (d.values) delete d.values[key];
              }),
            key === "bust" ? cupSize : key === "tone" ? percent : String,
          ),
        );
        if (r.sex === "F") {
          if (key === "waist") detail("waistTaper", "Waist taper");
          if (key === "hips") detail("hipCurve", "Hip curve");
          if (key === "seat") detail("gluteLift", "Glute lift");
          if (key === "thighs") detail("thighSweep", "Thigh sweep");
        }
        if (key === "bust") {
          const labels = node("div", "detail-range-labels cups");
          for (const [i, name] of [...sizes].entries()) {
            const button = node("button", "", name);
            button.setAttribute("aria-label", t("Cup size") + " " + name);
            button.onclick = () =>
              update((d) => {
                (d.values ??= {}).bust = 100 * i;
              });
            labels.append(button);
          }
          root.append(labels);
        }
      }
    }
    if (r.sex === "F") {
      const label = node("label", "skin-detail", "Secondary motion");
      const check = node("input", "");
      check.type = "checkbox";
      check.checked = r.motion;
      check.onchange = () => update((d) => (d.motion = check.checked));
      label.append(check);
      root.append(label);
    }
  }
  return {
    r, face, hair, physique,
    lighting() {
      detail("illustration", "Illustration");
      detail("studioLight", "Studio shading");
    },
    ...makeupPanel({ root, p, r, node, change, update, range, heading, options, hexInput }),
  };
}
