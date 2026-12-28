// Orthographic preview of the authoring mesh. All edges are straight
// segments between sample vertices. Never draw a display-only spline.
(() => {
  const $ = (selector) => document.querySelector(selector);
  const cases = window.SAMPLES;
  const colors = [
    ["#d5a584", "#ae7768", "#89535b"],
    ["#cccaec", "#9995c7", "#706ba0"],
    ["#94c9c4", "#5e9e9a", "#436c72"],
    ["#e3b5c4", "#bc859d", "#895a7d"],
  ];
  if (/^#[a-z0-9/-]+$/i.test(location.hash)) $("#back").hash = location.hash;
  let style = "surface";
  const scale = 3;
  const route = (points, path = new Path2D()) => {
    for (let i = 0; i < points.length; i++) path[i ? "lineTo" : "moveTo"](points[i].x, points[i].y);
    return path;
  };
  function prepare(sample, index) {
    const section = document.createElement("section");
    section.innerHTML = '<div class="row"><h2></h2><span></span></div><figure></figure>';
    section.querySelector("h2").textContent = sample.label;
    section.querySelector("span").textContent = sample.faces.length / 3 + " triangles";
    const canvases = [];
    for (const phase of ["Sketch", "Automatic"]) {
      const wrap = document.createElement("div"),
        title = document.createElement("figcaption"),
        canvas = document.createElement("canvas");
      title.textContent = phase;
      canvas.setAttribute("aria-label", sample.label + " · " + phase);
      canvas.width = 200 * scale;
      canvas.height = 300 * scale;
      wrap.append(canvas, title);
      section.querySelector("figure").append(wrap);
      canvases.push(canvas);
    }
    $("#results").append(section);
    const { m, n, back, faces, ridge } = sample;
    const stride = m + back + 1;
    function turn(angle) {
      const sin = Math.sin(angle),
        cos = Math.cos(angle);
      const sets = [sample.before, sample.after].map((raw) => {
        const vectors = [];
        for (let i = 0; i < raw.length; i += 3) {
          const col = vectors.length % stride,
            x = raw[i],
            z = raw[i + 2];
          vectors.push({ x: x * cos - z * sin, y: -raw[i + 1], z: x * sin + z * cos, col });
        }
        return vectors;
      });
      const all = sets.flat(),
        xs = all.map((p) => p.x),
        ys = all.map((p) => p.y);
      const left = Math.min(...xs),
        right = Math.max(...xs),
        top = Math.min(...ys),
        bottom = Math.max(...ys);
      const s = Math.min(160 / (right - left), 226 / (bottom - top));
      for (const p of all) {
        p.x = 100 + (p.x - (left + right) / 2) * s;
        p.y = 165 + (p.y - (top + bottom) / 2) * s;
      }
      const lines = sets.map((v) => {
        const path = (c) => route(Array.from({ length: n + 1 }, (_, j) => v[j * stride + c]));
        const lip = path(0);
        lip.addPath(path(m));
        return { lip, ridge: path(ridge) };
      });
      sets.forEach((pts, k) => {
        const ctx = canvases[k].getContext("2d");
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, 200, 300);
        ctx.lineJoin = ctx.lineCap = "round";
        const paint = colors[index];
        const triangles = [];
        const silhouette = new Path2D();
        for (let f = 0; f < faces.length; f += 3) {
          const tri = [pts[faces[f]], pts[faces[f + 1]], pts[faces[f + 2]]];
          // The underside is modelled. Only paint camera-facing triangles so
          // a thin, hidden panel cannot spill through a turning tip.
          const [a, b, c] = tri;
          if ((b.x - a.x) * (c.y - a.y) >= (b.y - a.y) * (c.x - a.x)) continue;
          const path = route(tri);
          path.closePath();
          silhouette.addPath(path);
          const col = Math.max(...tri.map((v) => v.col));
          const face = col > m ? 2 : col <= ridge ? 1 : 0;
          triangles.push({ path, face, z: (tri[0].z + tri[1].z + tri[2].z) / 3 });
        }
        triangles.sort((a, b) => a.z - b.z);
        ctx.lineWidth = 2.15;
        ctx.strokeStyle = "#23212f";
        ctx.stroke(silhouette);
        ctx.lineWidth = 0.69;
        for (const { face, path } of triangles) {
          ctx.fillStyle = ctx.strokeStyle = paint[face];
          ctx.fill(path);
          ctx.stroke(path);
          if (style === "mesh") {
            ctx.strokeStyle = "rgba(30,27,47,.55)";
            ctx.lineWidth = 0.5;
            ctx.stroke(path);
            ctx.lineWidth = 0.69;
          }
        }
        if (style === "edges") {
          ctx.strokeStyle = "#29253c";
          ctx.lineWidth = 0.8;
          ctx.stroke(lines[k].ridge);
          ctx.strokeStyle = "#fcf8f1";
          ctx.lineWidth = 1.55;
          ctx.stroke(lines[k].lip);
          if (k) {
            ctx.setLineDash([3.5, 3]);
            ctx.strokeStyle = "#ffbd72";
            ctx.lineWidth = 1.85;
            ctx.stroke(lines[0].lip);
            ctx.setLineDash([]);
          }
        }
      });
    }
    return turn;
  }
  const turns = cases.map(prepare);
  const update = () => {
    $("output").textContent = $("#angle").value + "°";
    turns.forEach((f) => f((Number($("#angle").value) * Math.PI) / 180));
  };
  $("#angle").oninput = update;
  for (const b of document.querySelectorAll("[data-style]"))
    b.onclick = () => {
      style = b.dataset.style;
      for (const el of document.querySelectorAll("[data-style]"))
        el.setAttribute("aria-pressed", el === b ? "true" : "false");
      update();
    };
  // These VRMs use the same baseline albedo. Only change the
  // geometry treatment or camera when the user switches comparisons.
  const { cuts, degrees } = window.LAB;
  const view = $("#viewProof");
  let crop = "group",
    chosen = 1;
  const names = ["Front", "Turn", "Right", "Left", "Back", "Crown", "High back"];
  const angle = { face: 1, locks: 39 };
  const images = [];
  function build() {
    for (const [key, cut] of Object.entries(cuts)) {
      const section = document.createElement("section");
      const title = document.createElement("h2");
      title.textContent = cut.name;
      const row = document.createElement("div");
      row.className = "versions";
      for (const [index, label] of ["Original", "Automatic", "Directed"].entries()) {
        const box = document.createElement("div");
        const text = document.createElement("span");
        text.textContent = label;
        const photo = new Image(800, 900);
        photo.alt = cut.name + " · " + label;
        box.append(text, photo);
        row.append(box);
        images.push({ photo, name: [[cut.base, "auto", "form"][index], key, "honey"].join("-") });
      }
      section.append(title, row);
      $("#onCuts").append(section);
    }
  }
  function show() {
    if (!images.length) build();
    for (const { photo, name } of images) {
      photo.src =
        crop === "face"
          ? "shots/" + name + "-" + (59 + angle.face) + ".webp"
          : "locks/" + name + "-" + crop + "-" + angle.locks + ".webp";
    }
  }
  function mark(field, value) {
    for (const btn of document.querySelectorAll("[data-" + field + "]"))
      btn.setAttribute("aria-pressed", String(btn.dataset[field] === String(value)));
  }
  function setup(scope) {
    crop = scope;
    mark("crop", crop);
    const face = crop === "face";
    view.replaceChildren();
    const add = (label, value) => view.add(new Option(label, value));
    if (face) names.forEach(add);
    else degrees.forEach((d) => add(d < 0 ? "Left " + -d + "°" : d > 0 ? "Right " + d + "°" : "Front", d));
    view.value = String(face ? angle.face : angle.locks);
    show();
  }
  view.onchange = () => {
    angle[crop === "face" ? "face" : "locks"] = Number(view.value);
    show();
  };
  $("#onCuts").dataset.active = String(chosen);
  for (const btn of document.querySelectorAll("[data-compare]"))
    btn.onclick = () => {
      chosen = Number(btn.dataset.compare);
      mark("compare", chosen);
      $("#onCuts").dataset.active = String(chosen);
    };
  for (const btn of document.querySelectorAll("[data-crop]")) btn.onclick = () => setup(btn.dataset.crop);
  function panel(which) {
    const onCuts = which === "cuts";
    mark("proof", which);
    for (const name of ["Text", "Nav", "Foot"]) {
      $("#cut" + name).hidden = !onCuts;
      $("#sketch" + name).hidden = onCuts;
    }
    $("#results").hidden = onCuts;
    $("#onCuts").hidden = !onCuts;
    if (onCuts) setup(crop);
    else update();
  }
  for (const btn of document.querySelectorAll("[data-proof]"))
    btn.onclick = () => {
      const which = btn.dataset.proof;
      panel(which);
      if (/^https?:$/.test(location.protocol)) {
        const url = new URL(location.href);
        if (which === "cuts") url.searchParams.set("view", "cuts");
        else url.searchParams.delete("view");
        history.replaceState(null, "", url);
      }
    };
  panel(new URL(location.href).searchParams.get("view") === "cuts" ? "cuts" : "sketch");
})();
