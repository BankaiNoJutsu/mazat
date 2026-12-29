(() => {
  "use strict";
  const { study, cuts, tones, degrees } = window.LAB;
  const $ = (id) => document.getElementById(id);
  const names = Object.keys(cuts),
    phases = ["close", "full", "detail", "film"];
  const guides = {
    shag: "Watch where the two points meet the cheek. The lower one now follows the upper lock, then separates before the tip.",
    layers:
      "Follow the long S-curve past the jaw. The inner strand turns back sooner so the two ends have room to separate.",
    curve: "Look at the arc in front of the ear and how it narrows as it curves toward the cheek.",
    tails: "The shorter lock sits inside the main sweep. The crown keeps the Tucked finish from Lab 08.",
  };
  const text = {
    base: "The starting version, with the original curves and paint.",
    smooth: "Smooth softens short kinks while keeping both ends in place.",
    form: "New curves with the earlier paint. The shadows still describe the original bend.",
    shape: "New curves with the shadow edges fitted to the locks.",
    ref: "ZZZ reference. The proportions and lighting are different. Compare the direction of the curve and the spacing between tips.",
  };
  const colors = { honey: "#d99f74", pearl: "#e9e5f8", ink: "#373449", dusk: "#866194", studio: "#92939a" };
  const angles = ["Front", "Turn", "Right", "Left", "Back", "Crown", "High back"];
  const order = [0, 1, 2, 4, 3, 5, 6];
  const group = { scene: "In place", group: "Group", solo: "Single lock" };
  const deg = (d) => (d > 0 ? "Right " + d + "°" : d < 0 ? "Left " + -d + "°" : "Front");
  const baseOf = (k) => cuts[k].base;
  const baseName = (k) => (k === "tails" ? "Tucked" : "Lab 07");
  const label = (k, l) =>
    ({
      shape: "Shaped",
      smooth: "Smooth",
      form: "Shaped · Original paint",
      revise: "Revise",
      ref: cuts[k].ref,
    })[l] || baseName(k);
  const allowed = (v, list, def) => (list.includes(v) ? v : def);
  const num = (v, max, def) => (Number.isInteger(+v) && +v >= 0 && +v < max ? +v : def);
  const clip = (k, i) => cuts[k].clips.find((c) => i >= c.start && i < c.start + c.count);
  const frames = (k) => cuts[k].clips.reduce((a, v) => a + v.count, 0);
  const mod = (n, d) => ((n % d) + d) % d;
  const fullKey = study + "-review-v1";
  const viewFromHash = () => {
    const [k, l, t, m, a, f, p, d] = location.hash.slice(1).split("/");
    const key = allowed(k, names, names[0]),
      zoom = allowed(m, phases, "close");
    let look = allowed(l, [baseOf(key), "base", "smooth", "shape", "form", "ref"], "shape");
    if (look === baseOf(key)) look = "base";
    if (look === "form" && zoom === "film") look = "shape";
    return {
      key,
      look,
      tone: Object.hasOwn(tones, t) ? t : "honey",
      zoom: look === "ref" && !["close", "full"].includes(zoom) ? "close" : zoom,
      view: num(a, 7, 1),
      frame: num(f, frames(key), 0),
      part: Object.hasOwn(group, p) ? p : "scene",
      degree: allowed(+d, degrees, 39),
    };
  };
  const hash = (s) => "#" + [s.key, s.look, s.tone, s.zoom, s.view, s.frame, s.part, s.degree].join("/");
  let s = viewFromHash(),
    held = false,
    aiming = false,
    expanded = false;
  const films = $("strip");
  const main = $("main"),
    alt = $("alternate");
  const panels = [main, alt].map((el) => ({
    el,
    img: el.querySelector("img"),
    surface: el.querySelector("canvas"),
    tag: el.querySelector(".tag"),
  }));
  const playing = () => !films.paused && !films.ended;
  const film = () => s.zoom === "film";
  const detail = () => s.zoom === "detail";
  const focus = () => (held ? (s.look === "base" ? "shape" : "base") : s.look);
  const actual = (key, l) => (l === "base" ? baseOf(key) : l);
  const still = (v, l = v.look) => {
    const { key, view, tone, zoom, part, degree, frame } = v;
    if (l === "ref") return "refs/" + key + "-" + (zoom === "full" ? "" : "c") + view + ".webp";
    if (zoom === "film") return "motion/" + key + "-" + frame + ".webp";
    const id = [actual(key, l), key, tone].join("-");
    if (zoom === "detail") return "locks/" + [id, part, degree].join("-") + ".webp";
    return "shots/" + id + "-" + (view + (zoom === "close" ? 59 : 52)) + ".webp";
  };
  const description = (v) => {
    const c = clip(v.key, v.frame);
    const which =
      v.zoom === "film"
        ? c.label + " · " + (v.frame - c.start + 1) + "/" + c.count
        : v.zoom === "detail"
          ? group[v.part] + " · " + deg(v.degree)
          : (v.zoom === "close" ? "Face" : "Full") + " · " + angles[v.view];
    return [label(v.key, v.look), which, v.look === "ref" ? "" : tones[v.zoom === "film" ? "honey" : v.tone]]
      .filter(Boolean)
      .join(" · ");
  };
  function btn(label, attrs, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    Object.assign(b.dataset, attrs);
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  function choices(id, name, current) {
    for (const b of $(id).querySelectorAll("button"))
      b.setAttribute("aria-pressed", b.dataset[name] === current ? "true" : "false");
  }
  function wire(id, prop, fn) {
    $(id).onclick = (e) => {
      const button = e.target.closest("button");
      if (button) fn(button.dataset[prop]);
    };
  }
  function options(id, items, selected) {
    const el = $(id);
    if (el.dataset.list !== JSON.stringify(items)) {
      el.dataset.list = JSON.stringify(items);
      el.replaceChildren(...items.map(([k, name]) => new Option(name, k)));
    }
    el.value = selected;
  }
  function persistHash() {
    history.replaceState(null, "", hash(s));
    $("automatic").hash = hash(s);
  }
  function pose(clear = true) {
    if (clear) {
      resetZoom();
      clearAim();
    }
    persistHash();
    const { key, look, zoom, tone, degree, part, view } = s;
    const { name, ref } = cuts[key];
    document.title = name + " · Mazat Hair Lab 09";
    $("title").textContent = name;
    $("guide").textContent = guides[key];
    $("caption").textContent = look === "ref" ? ref + " · " + text.ref : text[look];
    $("credit").textContent =
      "The reference for " + name + " is " + ref + " from Zenless Zone Zero. Mazat uses its own geometry.";
    $("modes").querySelector('[data-mode="detail"]').title = "Inspect the cheek locks";
    $("color").hidden = look === "ref" || film();
    $("angle").parentNode.hidden = film();
    $("pin").hidden = look === "ref";
    $("color").firstElementChild.style.background = colors[tone] || cuts[key].pigment;
    $("board").classList.toggle("motion", film());
    $("sections").hidden = !detail();
    $("playback").hidden = !film();
    $("paint").hidden = !["shape", "form"].includes(look) || film();
    $("prior").checked = look === "form";

    $("context").textContent = film()
      ? "Honey · 30 fps"
      : look === "ref"
        ? ref
        : detail()
          ? ""
          : look === "shape" || look === "form"
            ? ""
            : "Drag to turn";
    $("hold").textContent = "Hold for " + (look === "base" ? "Shaped" : baseName(key));
    for (const button of document.querySelectorAll('[data-look="base"],[data-vote="base"]'))
      button.textContent = baseName(key);
    choices("cuts", "key", key);
    choices("modes", "mode", zoom);
    choices("versions", "look", look === "form" ? "shape" : look);
    choices("sections", "part", part);
    options("tone", Object.entries(tones), tone);
    options(
      "angle",
      detail() ? degrees.map((d) => [d, deg(d)]) : angles.map((a, i) => [i, a]),
      detail() ? degree : view,
    );
    $("prev").setAttribute("aria-label", film() ? "Previous frame" : "Previous view");
    $("next").setAttribute("aria-label", film() ? "Next frame" : "Next view");
    if (film()) {
      $("scrub").max = frames(key) - 1;
      updateTransport();
    }
    compare();
    review();
  }
  function change(p) {
    const keepFilm =
      film() && (!p.zoom || p.zoom === "film") && !p.key && p.look !== "ref" && p.frame == null;
    if (!keepFilm) stop();
    if (p.key && p.key !== s.key && films.getAttribute("src")) {
      films.removeAttribute("src");
      films.load();
    }
    if (p.look === "ref" && (film() || detail())) {
      p.zoom = "close";
      p.view = 1;
    }
    if (["detail", "film"].includes(p.zoom) && s.look === "ref" && !p.look) p.look = "shape";
    if (p.zoom === "film" && s.look === "form" && !p.look) p.look = "shape";
    held = false;
    s = { ...s, ...p };
    pose();
  }

  const images = new Map();
  function load(url) {
    if (!images.has(url)) {
      const img = new Image();
      img.decoding = "async";
      images.set(
        url,
        new Promise((done, reject) => {
          img.onload = () => done(img);
          img.onerror = () => {
            images.delete(url);
            reject(new Error("Could not load " + url));
          };
          img.src = url;
        }),
      );
      while (images.size > 16) images.delete(images.keys().next().value);
    }
    return images.get(url);
  }
  let serial = 0,
    waitId;
  const busy = main.querySelector(".busy");
  const dual = () => getComputedStyle(alt).display !== "none";
  const pair = () => [focus(), s.look === "base" ? "shape" : "base"];
  const lane = (look) => (look === "base" ? 0 : look === "smooth" ? 1 : 2);
  function draw(stream) {
    const looks = pair();
    for (const [i, { img, surface }] of panels.entries()) {
      if (i && !dual()) continue;
      surface.hidden = false;
      img.hidden = true;
      surface
        .getContext("2d", { alpha: false })
        .drawImage(stream, lane(looks[i]) * 608, 0, 608, 684, 0, 0, 608, 684);
    }
  }
  function compare() {
    const count = ++serial;
    const looks = pair().slice(0, dual() ? 2 : 1);
    panels.forEach(({ tag }, i) => (tag.textContent = label(s.key, looks[i] || "base")));
    $("overlay").hidden = !held && !aiming;
    $("overlay").textContent = held ? label(s.key, focus()) : "Tap the spot to mark";
    $("ring").hidden = held || !draft().spot;
    clearTimeout(waitId);
    busy.hidden = true;
    if (film() && playing()) {
      if (films.readyState >= 2) draw(films);
      return;
    }
    const urls = looks.map((l) => still(s, l));
    waitId = setTimeout(() => {
      if (serial === count) {
        busy.textContent = "Loading…";
        busy.hidden = false;
      }
    }, 240);
    Promise.all(urls.map(load))
      .then((results) => {
        if (serial !== count || (film() && playing())) return;
        clearTimeout(waitId);
        busy.hidden = true;
        if (film()) draw(results[0]);
        else {
          for (const [i, image] of results.entries()) {
            const { img, surface } = panels[i];
            img.src = image.src;
            img.alt = cuts[s.key].name + " · " + description({ ...s, look: looks[i] });
            img.hidden = false;
            surface.hidden = true;
          }
          for (const l of [s.look === "base" ? "shape" : "base", "smooth", "shape"]) {
            if (!urls.includes(still(s, l))) load(still(s, l)).catch(() => {});
          }
        }
      })
      .catch(() => {
        if (serial === count) {
          clearTimeout(waitId);
          busy.hidden = false;
          busy.textContent = "View unavailable · Retry";
        }
      });
  }
  busy.onclick = compare;
  function turn(d) {
    if (film()) return chooseFrame(mod(s.frame + d, frames(s.key)));
    if (detail()) change({ degree: degrees[mod(degrees.indexOf(s.degree) + d, degrees.length)] });
    else change({ view: order[mod(order.indexOf(s.view) + d, order.length)] });
  }
  function chooseCut(key) {
    if (key !== s.key) change({ key, view: 1, frame: 0, degree: 39 });
  }
  for (const [key, c] of Object.entries(cuts)) {
    const button = btn(c.name, { key });
    const im = new Image();
    im.alt = "";
    im.style.setProperty("--focus-y", { shag: 30, layers: 5, curve: 13, tails: 3 }[key] + "%");
    im.src = still({ ...s, key, view: 1, tone: "inlay", look: "shape", zoom: "full" });
    button.prepend(im);
    $("cuts").append(button);
  }
  wire("cuts", "key", chooseCut);
  wire("modes", "mode", (zoom) => {
    if (s.zoom !== zoom) change({ zoom });
  });
  wire("versions", "look", (look) => {
    if (s.look !== look) change({ look });
  });
  wire("sections", "part", (part) => change({ part }));
  $("prior").onchange = (e) => change({ look: e.target.checked ? "form" : "shape" });
  $("tone").onchange = (e) => change({ tone: e.target.value });
  $("angle").onchange = (e) => change(detail() ? { degree: +e.target.value } : { view: +e.target.value });
  $("prev").onclick = () => turn(-1);
  $("next").onclick = () => turn(1);
  window.onhashchange = () => change(viewFromHash());
  const screenSize = matchMedia("(max-width:1070px)");
  screenSize.addEventListener("change", compare);

  function heldView(on) {
    if (held === on || aiming) return;
    held = on;
    compare();
  }
  const hold = $("hold");
  hold.onpointerdown = (e) => {
    if (e.button) return;
    hold.setPointerCapture(e.pointerId);
    heldView(true);
  };
  hold.onpointerup = hold.onpointercancel = hold.onlostpointercapture = () => heldView(false);
  hold.oncontextmenu = (e) => e.preventDefault();
  hold.onkeydown = (e) => {
    if (e.key === " " || e.key === "Enter") heldView(true);
  };
  hold.onkeyup = hold.onblur = () => heldView(false);
  let pointer,
    zoom = 1,
    anchor;
  function resetZoom() {
    zoom = 1;
    main.style.setProperty("--z", 1);
  }
  function scaleAt(x, y) {
    anchor = [x, y];
    zoom = 2.15;
    main.style.setProperty("--x", x * 100 + "%");
    main.style.setProperty("--y", y * 100 + "%");
    main.style.setProperty("--z", zoom);
  }
  function enlarge() {
    expanded = !expanded;
    resetZoom();
    document.body.classList.toggle("zoom", expanded);
    $("enlarge").setAttribute("aria-label", expanded ? "Close enlargement" : "Enlarge");
    $("enlarge").title = expanded ? "Close enlargement" : "Enlarge";
    $("enlarge")
      .querySelector("use")
      .setAttribute("href", expanded ? "#close" : "#magnify");
    for (const el of document.querySelectorAll("header,nav,aside,footer")) el.inert = expanded;
    compare();
  }
  $("enlarge").onclick = enlarge;
  function clearAim() {
    aiming = false;
    main.classList.remove("aiming");
    $("pin").setAttribute("aria-pressed", "false");
  }
  $("pin").onclick = () => {
    if (playing()) pauseHere();
    if (aiming) clearAim();
    else {
      aiming = true;
      main.classList.add("aiming");
      $("pin").setAttribute("aria-pressed", "true");
    }
    compare();
  };
  main.onpointerdown = (e) => {
    if (!e.isPrimary || e.target.closest("button,label,.busy") || e.button) return;
    main.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, turned: false };
  };
  main.onpointermove = (e) => {
    if (!pointer || e.pointerId !== pointer.id || aiming || zoom > 1) return;
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y;
    if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.3)) {
      pointer.turned = true;
      turn(Math.sign(dx));
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    }
  };
  main.onpointercancel = () => {
    pointer = null;
  };
  main.onpointerup = (e) => {
    const p = pointer;
    pointer = null;
    if (!p || p.id !== e.pointerId || p.turned || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) return;
    const r = main.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    if (aiming) {
      const map = (v, i) => +(zoom === 1 ? v : anchor[i] + (v - anchor[i]) / zoom).toFixed(5);
      updateDraft({ spot: { x: map(x, 0), y: map(y, 1) } });
      resetZoom();
      clearAim();
      compare();
      save();
      review();
      if (!expanded) $("aim").textContent = "Point marked · " + description(s);
    } else if (expanded) {
      if (zoom > 1) resetZoom();
      else scaleAt(x, y);
    } else if (film()) toggle();
    else enlarge();
  };
  document.addEventListener("keydown", (e) => {
    if ($("share").open || e.target.matches("input,textarea,select")) return;
    if (e.key === "Escape") {
      if (aiming) {
        clearAim();
        compare();
      } else if (expanded) enlarge();
    }
    if (e.key === "ArrowLeft") turn(-1);
    if (e.key === "ArrowRight") turn(1);
    if (e.key === " " && !e.target.closest("button")) {
      e.preventDefault();
      if (film()) toggle();
      else heldView(true);
    }
  });
  document.addEventListener("keyup", (e) => {
    if (e.key === " ") heldView(false);
  });

  // Pausing swaps the H.264 strip for its matching lossless-source WebP.
  // Decoded frames for the three cuts share one clock, even at quarter speed.
  let clockToken = 0,
    lastFrame = -1;
  function updateTransport() {
    const active = clip(s.key, s.frame);
    $("scrub").value = s.frame;
    $("frame").textContent = 1 + s.frame - active.start + "/" + active.count;
    $("play").setAttribute("aria-label", playing() ? "Pause" : "Play");
    $("play")
      .querySelector("use")
      .setAttribute("href", playing() ? "#pause" : "#go");
    choices("clips", "clip", active.id);
  }
  function stop() {
    ++clockToken;
    films.pause();
    lastFrame = -1;
  }
  function pauseHere() {
    stop();
    updateTransport();
    persistHash();
    compare();
    review();
  }
  function chooseFrame(frame) {
    stop();
    s.frame = frame;
    clearAim();
    updateTransport();
    persistHash();
    compare();
    review();
  }
  function refresh(token, time) {
    if (token !== clockToken || !playing() || !film()) return;
    if (films.readyState >= 2) {
      busy.hidden = true;
      const frame = Math.max(
        0,
        Math.min(frames(s.key) - 1, Math.floor(30 * (time ?? films.currentTime) + 0.001)),
      );
      if (frame !== lastFrame) {
        lastFrame = s.frame = frame;
        draw(films);
        updateTransport();
        $("aim").textContent = description(s);
      }
    }
    if (films.requestVideoFrameCallback)
      films.requestVideoFrameCallback((_, meta) => refresh(token, meta.mediaTime));
    else requestAnimationFrame(() => refresh(token));
  }
  function trouble() {
    if (!film()) return;
    pauseHere();
    $("context").textContent = "Playback unavailable. Drag the slider to step through.";
  }
  function toggle() {
    if (playing()) return pauseHere();
    const path = "motion/" + s.key + ".mp4";
    const token = ++clockToken;
    if (films.getAttribute("src") !== path) films.src = path;
    films.muted = true;
    films.playbackRate = +$("speed").value;
    if (s.frame >= frames(s.key) - 1) s.frame = 0;
    films.currentTime = s.frame / 30;
    clearAim();
    resetZoom();
    $("ring").hidden = $("overlay").hidden = true;
    ++serial;
    clearTimeout(waitId);
    busy.textContent = "Loading…";
    busy.hidden = false;
    const start = films.play();
    updateTransport();
    review();
    start
      .then(() => {
        if (token !== clockToken) return;
        refresh(token);
      })
      .catch(() => {
        if (token === clockToken) trouble();
      });
  }
  for (const c of cuts[names[0]].clips) $("clips").append(btn(c.label, { clip: c.id }));
  wire("clips", "clip", (id) => chooseFrame(cuts[s.key].clips.find((c) => c.id === id).start));
  $("play").onclick = toggle;
  $("speed").onchange = (e) => (films.playbackRate = +e.target.value);
  $("scrub").oninput = (e) => chooseFrame(+e.target.value);
  films.onended = () => {
    if (film()) chooseFrame(frames(s.key) - 1);
  };
  films.onerror = () => {
    if (film() && films.getAttribute("src")) trouble();
  };
  document.onvisibilitychange = () => {
    if (document.hidden && film()) pauseHere();
  };
  window.addEventListener("blur", () => heldView(false));

  const clean = () => ({ pick: "", notes: [], drafts: {} });
  const records = Object.fromEntries(names.map((k) => [k, clean()]));
  let saved = true;
  try {
    const loaded = JSON.parse(localStorage.getItem(fullKey) || "{}");
    for (const key of names) {
      const r = loaded?.[key];
      if (!r || !Array.isArray(r.notes) || typeof r.drafts !== "object" || !r.drafts) continue;
      const valid = (n) =>
        n &&
        typeof n.text === "string" &&
        n.key === key &&
        [baseOf(key), "smooth", "shape", "form", "ref"].includes(n.look) &&
        Object.hasOwn(tones, n.tone) &&
        phases.includes(n.zoom) &&
        angles[n.view] &&
        clip(key, n.frame) &&
        Object.hasOwn(group, n.part) &&
        degrees.includes(n.degree) &&
        (!n.spot || [n.spot.x, n.spot.y].every((p) => Number.isFinite(p) && p >= 0 && p <= 1));
      records[key] = {
        pick: allowed(r.pick, ["base", "shape", "smooth", "revise"], ""),
        notes: r.notes.filter(valid),
        drafts: Object.fromEntries(Object.entries(r.drafts).filter(([, d]) => valid(d))),
      };
    }
  } catch {
    saved = false;
  }
  const notesFor = (key) => [
    ...records[key].notes,
    ...Object.values(records[key].drafts).filter((n) => n.text.trim() || n.spot),
  ];
  const activeDraft = () =>
    [
      s.look,
      film() ? "honey" : s.look === "ref" ? "ref" : s.tone,
      s.zoom,
      film() ? s.frame : detail() ? s.part + s.degree : s.view,
    ].join("/");
  const draft = () =>
    records[s.key].drafts[activeDraft()] || {
      ...s,
      tone: film() ? "honey" : s.tone,
      look: actual(s.key, s.look),
      text: "",
    };
  function updateDraft(fields) {
    const d = { ...draft(), ...fields },
      notes = records[s.key].drafts;
    if (!d.spot && !d.text) delete notes[activeDraft()];
    else notes[activeDraft()] = d;
  }
  function save() {
    try {
      localStorage.setItem(fullKey, JSON.stringify(records));
      saved = true;
    } catch {
      saved = false;
    }
    status();
  }
  function status() {
    $("saved").textContent = saved
      ? "Saved on this device"
      : "Storage unavailable. Copy review before leaving.";
    let n = 0;
    for (const el of $("cuts").children) {
      const done = !!records[el.dataset.key].pick;
      el.classList.toggle("done", done);
      if (done) n++;
    }
    $("count").textContent = n + "/" + names.length;
  }
  function restore(n) {
    const { key, look, tone, zoom, view, frame, part, degree } = n;
    change({ key, look: look === baseOf(key) ? "base" : look, tone, zoom, view, frame, part, degree });
    if (n.spot) {
      const ring = $("ring");
      ring.hidden = false;
      ring.style.left = n.spot.x * 100 + "%";
      ring.style.top = n.spot.y * 100 + "%";
    }
    $("board").scrollIntoView({ block: "start" });
  }
  function review() {
    const record = records[s.key],
      d = draft();
    choices("votes", "vote", record.pick);
    $("aim").textContent = description(s);
    $("note").disabled = playing();
    $("note").value = playing() ? "" : d.text;
    $("note").placeholder = playing() ? "Pause to leave a note" : "What would you change?";
    $("add").disabled = playing() || !(d.text.trim() || d.spot);
    $("ring").hidden = $("unpin").hidden = playing() || !d.spot;
    if (d.spot) {
      $("ring").style.left = 100 * d.spot.x + "%";
      $("ring").style.top = 100 * d.spot.y + "%";
    }
    $("notes").replaceChildren();
    for (const n of notesFor(s.key)) {
      if (!record.notes.includes(n) && n === d) continue;
      const li = document.createElement("li"),
        head = document.createElement("span");
      head.textContent = description(n) + (n.spot ? " · Mark" : "");
      const view = btn(n.text.trim() || "Marked spot", {}, () => restore(n));
      view.prepend(head);
      const remove = btn("", {}, () => {
        if (record.notes.includes(n)) record.notes = record.notes.filter((row) => row !== n);
        else for (const [k, item] of Object.entries(record.drafts)) if (item === n) delete record.drafts[k];
        save();
        review();
      });
      remove.innerHTML = '<svg><use href="#close"/></svg>';
      remove.setAttribute("aria-label", "Remove note");
      li.append(view, remove);
      $("notes").append(li);
    }
    const next = names[names.indexOf(s.key) + 1];
    $("advance").textContent = next ? "Next · " + cuts[next].name : "Review & export";
    if (!saved) status();
  }
  wire("votes", "vote", (vote) => {
    const row = records[s.key];
    row.pick = row.pick === vote ? "" : vote;
    save();
    review();
  });
  $("note").oninput = (e) => {
    updateDraft({ text: e.target.value });
    $("add").disabled = !(e.target.value.trim() || draft().spot);
    save();
  };
  $("note").onfocus = () => {
    if (playing()) pauseHere();
  };
  $("unpin").onclick = () => {
    updateDraft({ spot: undefined });
    save();
    review();
  };
  $("add").onclick = () => {
    const note = draft();
    if (!note.text.trim() && !note.spot) return;
    records[s.key].notes.push(note);
    delete records[s.key].drafts[activeDraft()];
    save();
    review();
  };
  $("advance").onclick = () => {
    const key = names[names.indexOf(s.key) + 1];
    if (key) {
      chooseCut(key);
      window.scrollTo(0, 0);
    } else $("export").click();
  };
  function exportNotes() {
    return {
      study,
      styles: names.map((key) => ({
        key,
        name: cuts[key].name,
        choice: records[key].pick === "base" ? baseOf(key) : records[key].pick,
        notes: notesFor(key),
      })),
    };
  }
  function asText() {
    const result = ["Mazat hair review · Hair Lab 09"];
    for (const { key, name, choice, notes } of exportNotes().styles) {
      const pick = choice ? (choice === "revise" ? "Revise" : "Prefer " + label(key, choice)) : "No pick";
      result.push(" ", name + " · " + pick);
      for (const n of notes) {
        const mark = n.spot ? " · Mark " + n.spot.x + ", " + n.spot.y : "";
        result.push(
          description(n) + mark + (n.text.trim() ? " — " + n.text.trim() : ""),
          location.origin + location.pathname + hash(n),
        );
      }
    }
    return result.join("\n");
  }
  $("export").onclick = () => {
    if (playing()) pauseHere();
    $("summary").value = asText();
    $("notice").textContent = "";
    $("share").showModal();
  };
  $("dismiss").onclick = () => $("share").close();
  $("download").onclick = () => {
    const data = new Blob([JSON.stringify(exportNotes(), null, 2) + "\n"], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(data);
    link.download = "Mazat-hair-lab-" + study + ".json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  };
  $("copy").onclick = async () => {
    const out = $("summary");
    try {
      await navigator.clipboard.writeText(out.value);
      $("notice").textContent = "Review copied.";
    } catch {
      out.focus();
      out.select();
      $("notice").textContent = "Copy the selected text.";
    }
  };
  pose();
  status();
})();
