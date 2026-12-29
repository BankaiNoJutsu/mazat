// Rendered from the editor's template projects with the same camera and
// light for every choice in a group. Only the selected WebPs are requested.
const renders = import.meta.glob("./guide-art/*.webp", {
  eager: true, import: "default", query: "?url",
});
function renderUrl(key) {
  const path = "./guide-art/" + key.toLowerCase().replaceAll(" ", "-") + ".webp";
  if (!renders[path]) throw Error("Missing guide image " + path);
  return renders[path];
}

const examples = {
  hair: {
    path: "Hair",
    groups: [
      { label: "Styles", type: "cuts", options: ["Wavy bob", "Twin braids", "Double buns"] },
      { label: "Hair color", type: "colors", options: ["Medium Brown", "Pink", "Light Blue"], colors: ["#8e6144", "#ffa3db", "#d2e7ff"] },
    ],
  },
  body: {
    path: "Body → Anime",
    groups: [{ label: "Physique", type: "shapes", options: ["Slim", "Athletic", "Curvy", "Hourglass"], initial: 1 }],
  },
  shade: {
    path: "Shading",
    groups: [{ label: "Preset", type: "orbs", options: ["Toon", "Simple", "AAA Anime", "Manga"], initial: 2 }],
  },
  cloth: {
    path: "Clothes → Tops",
    groups: [{
      label: "Fabric color", type: "colors",
      options: ["Poppy", "Honey", "Teal", "Cobalt", "Iris", "Ivory"],
      colors: ["#dd515d", "#f1ba45", "#17656d", "#3c6ce2", "#8564df", "#f5f4ec"],
    }],
  },
  gear: {
    path: "Clothes → Hair Accessories",
    groups: [{ label: "Satin bow", type: "sides", options: ["Both", "Left", "Right", "Mixed"], initial: 3 }],
    captions: {
      Both: "Matching bows on both sides.",
      Left: "Bow on Mika’s left, to your right.",
      Right: "Bow on Mika’s right, to your left.",
      Mixed: "Bow on Mika’s left and Sunwing ornament on her right.",
    },
  },
  face: {
    path: "Motion",
    groups: [{ label: "Expression", type: "expressions", options: ["Neutral", "Blink", "Happy", "Surprised", "Aa"] }],
  },
};
const cuts = { "Wavy bob": 230, "Twin braids": 234, "Double buns": 235 };

function option(group, label, index) {
  switch (group.type) {
    case "cuts":
      return `<img alt="" loading="lazy" src="${renderUrl("hair-" + cuts[label] + "-medium-brown")}">${label}`;
    case "shapes":
      return `<img alt="" loading="lazy" src="${renderUrl("body-" + label)}">${label}`;
    case "colors":
      return `<span style="background:${group.colors[index]}"></span>`;
    case "orbs":
      return `<span class="orb-${label.replaceAll(" ", "-")}"></span>${label}`;
    default:
      return label;
  }
}

export function mountExamples(article) {
  for (const figure of article.querySelectorAll("[data-example]")) {
    const id = figure.dataset.example;
    const { path, groups, captions } = examples[id];
    const values = groups.map(group => group.options[group.initial ?? 0]);
    const preview = document.createElement("img");
    preview.loading = "lazy";
    preview.className = "example-render";
    const panel = document.createElement("figcaption");
    panel.innerHTML = `<strong>${path}</strong>`;
    figure.append(preview, panel);

    const note = captions && document.createElement("output");
    function update() {
      const key = id === "hair" ? cuts[values[0]] + "-" + values[1] : values[0];
      preview.src = renderUrl(id + "-" + key);
      preview.alt = captions?.[values[0]] ?? path + " preview, " + values.join(", ");
      if (note) note.textContent = preview.alt;
    }
    groups.forEach((group, i) => {
      const row = document.createElement("fieldset");
      row.className = group.type;
      row.innerHTML = `<legend>${group.label}</legend>` + group.options.map((label, j) =>
        `<button type="button" title="${label}" aria-label="${label}" aria-pressed="${values[i] === label}">${option(group, label, j)}</button>`
      ).join("");
      const output = document.createElement("output");
      if (group.colors) {
        output.textContent = values[i];
        row.querySelector("legend").append(output);
      }
      row.onclick = (event) => {
        const button = event.target.closest("button");
        if (!button) return;
        row.querySelector('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
        button.setAttribute("aria-pressed", "true");
        values[i] = button.title;
        output.textContent = button.title;
        update();
      };
      panel.append(row);
    });
    if (note) panel.append(note);
    update();
  }
}
