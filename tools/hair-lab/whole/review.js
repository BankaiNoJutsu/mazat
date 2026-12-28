"use strict";
const { revision, library, clips, areas, tones, fringeAngles, soloAngles } = window.REVIEW;
const $ = (id) => document.getElementById(id);
const nodes = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const wrap = (n, total) => ((n % total) + total) % total;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
function button(label, fn, cls = "") {
  const el = document.createElement("button");
  el.textContent = label;
  el.onclick = fn;
  el.className = cls;
  return el;
}
function options(el, rows, value) {
  el.replaceChildren(...rows.map(([id, name]) => new Option(name, id)));
  el.value = value;
}
const pressed = (el, choice) => el.setAttribute("aria-pressed", String(choice));
function selectIn(el, data, active) {
  for (const key of nodes("button", el)) pressed(key, key.dataset[data] === active);
}
function choose(el, data, fn) {
  for (const b of nodes("button", el)) b.onclick = () => fn(b.dataset[data]);
}
const cuts = Object.keys(library);
const title = {
  stock: "Current",
  auto: "Auto",
  mixed: "Mixed",
  ref: "Reference",
  revise: "Revise",
  draft: "Guide",
};
const views = { head: "Head", full: "Full", fringe: "Forehead", motion: "Motion" };
const frameCount = clips.reduce((n, c) => n + c.count, 0);
const params = new URLSearchParams(location.search);
const param = (name, values, fallback) => (values.includes(params.get(name)) ? params.get(name) : fallback);
const paramInt = (name, fallback) =>
  params.has(name) && /^\d{1,3}$/.test(params.get(name)) ? +params.get(name) : fallback;
let cut = param("cut", cuts, cuts[0]),
  version = param("version", ["stock", "auto", "mixed", "ref"], "mixed");
let view = param("view", Object.keys(views), "head"),
  tone = param("tone", Object.keys(tones), "honey");
let angle = paramInt("angle", view === "fringe" ? 71 : view === "full" ? 0 : 24);
let split = params.get("compare") === "1",
  mapping = params.get("map") === "1";
let tick = clamp(paramInt("frame", 0), 0, frameCount - 1);
const video = $("video"),
  canvas = $("render"),
  ctx = canvas.getContext("2d", { alpha: false });
const divider = $("division"),
  amount = divider.querySelector("input");
let highlighted = -1;
let marking = false,
  point = null;
function setPin(active = false, p = null) {
  marking = active;
  point = p;
  $("stage").toggleAttribute("data-mark", active);
  pressed($("pin"), active || !!p);
  $("pin").setAttribute("aria-label", active ? "Cancel pin" : p ? "Clear mark" : "Mark a point for feedback");
  $("pin-instructions").hidden = !active;
  $("pin-spot").hidden = !p;
  if (p) {
    $("pin-spot").style.left = p.x * 100 + "%";
    $("pin-spot").style.top = p.y * 100 + "%";
  }
}
$("pin").onclick = () => {
  if (playing) pause();
  setPin(!marking && !point);
};
let held = false,
  pair = [],
  mask,
  serial = 0,
  delay,
  loading,
  toastTimer;
const motion = () => view === "motion";
const item = () => library[cut];
const clip = () => clips.find((c) => c.start + c.count > tick);
const markTime = () => clip().label + " · " + (tick - clip().start + 1) + " / " + clip().count;
const photo = (v = version, i = angle, k = cut, t = tone) =>
  v === "ref"
    ? "ref/" + k + "-" + (i >= 59 ? "c" : "") + (i >= 59 ? i - 59 : i - 52) + ".webp"
    : "images/" + [v, k, t, i].join("-") + ".webp";
const idPhoto = () => "ids/" + [version, cut, angle].join("-") + ".png";
const pose = (i) => "motion/" + cut + "-" + i + ".webp";
const refLabel = ["Front", "Turn", "Right", "Left", "Back", "Crown", "Rear right"];
const refDegrees = [0, 39, 89, -89, 180, 0, 144];
const special = ["High front", "Crown", "High back", "Nape"];
const shortAngle = (x) =>
  !x
    ? "Front"
    : Math.abs(x) === 180
      ? "Back"
      : (x < 0 ? "Left" : "Right") + (Math.abs(x) === 90 ? "" : " " + Math.abs(x) + "°");
const norm = (x) => wrap(x + 180, 360) - 180;
const matched = (i) => i >= 52 && i < 66;
const refIndex = (i) => (i < 59 ? i - 52 : i - 59);
const degrees = (i) =>
  i >= 66
    ? fringeAngles[i - 66]
    : matched(i)
      ? refDegrees[refIndex(i)]
      : i >= 48
        ? i === 48
          ? 0
          : 180
        : norm(i * 15);
function nameAngle(i) {
  if (i >= 66) return i === 77 ? "High front" : shortAngle(degrees(i));
  if (matched(i)) return refLabel[refIndex(i)];
  if (i >= 48) return special[i - 48];
  return shortAngle(degrees(i));
}
function nearest(i) {
  if (matched(i)) return refIndex(i);
  if (i === 48 || i === 49 || i === 77) return 5;
  if (i === 50) return 6;
  let best = 0;
  const d = (j) => Math.abs(norm(refDegrees[j] - degrees(i)));
  for (const j of [1, 2, 3, 4, 6]) if (d(j) < d(best)) best = j;
  return best;
}
function atView(i, v, ref) {
  if (ref) return (v === "full" ? 52 : 59) + nearest(i);
  const yaw = degrees(i);
  if (v === "fringe")
    return i === 48 || i === 49 || i === 77 || (matched(i) && refIndex(i) === 5)
      ? 77
      : 71 + clamp(Math.round(yaw / 15), -5, 5);
  if (v === "head" && i >= 48 && i < 52) return i;
  if (matched(i)) return (v === "head" ? 59 : 52) + refIndex(i);
  return (v === "head" ? 24 : 0) + wrap(Math.round(yaw / 15), 24);
}
const span = (start, count) => Array.from({ length: count }, (_, i) => i + start);
function cameras() {
  if (version === "ref") return span(view === "full" ? 52 : 59, 7);
  if (view === "fringe") return span(66, fringeAngles.length);
  return [
    ...span(view === "head" ? 24 : 0, view === "head" ? 28 : 24),
    ...span(view === "head" ? 59 : 52, 7),
  ];
}
function lanes() {
  if (held) return [version === "stock" ? "mixed" : "stock"];
  if (!split) return [version];
  if (version === "ref") return ["mixed", "ref"];
  if (version === "auto") return ["auto", "mixed"];
  if (version === "stock") return ["stock", "auto"];
  return ["stock", "mixed"];
}
function pop(msg) {
  if (document.querySelector("dialog[open]")) return;
  $("toast").textContent = msg;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 2550);
}
// A phone should have to decode only its current treatment and nearby angles.
const cache = new Map();
function fetchFrame(src) {
  const prior = cache.get(src);
  if (prior) {
    cache.delete(src);
    cache.set(src, prior);
    return prior;
  }
  const promise = new Promise((ok, fail) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => ok(image);
    image.onerror = () => {
      cache.delete(src);
      fail(new Error(src));
    };
    image.src = src;
  });
  cache.set(src, promise);
  if (cache.size > 12) cache.delete(cache.keys().next().value);
  return promise;
}
function adjacent(i, delta) {
  if (version === "ref") {
    const step = [0, 1, 2, 6, 4, 3, 5];
    return (i < 59 ? 52 : 59) + step[wrap(step.indexOf(refIndex(i)) + delta, 7)];
  }
  if (view === "fringe") return 66 + wrap(i - 66 + delta, fringeAngles.length);
  if (i >= 48 && i < 52) return 48 + wrap(i - 48 + delta, 4);
  if (matched(i)) i = (view === "full" ? 0 : 24) + wrap(Math.round(degrees(i) / 15), 24);
  return (view === "full" ? 0 : 24) + wrap(i + delta, 24);
}
function warm() {
  clearTimeout(delay);
  if (held || motion() || navigator.connection?.saveData) return;
  const token = serial;
  delay = setTimeout(() => {
    if (token !== serial) return;
    const nearby = [photo(version, adjacent(angle, -1)), photo(version, adjacent(angle, 1))];
    for (const v of ["stock", "auto", "mixed"]) if (v !== version) nearby.push(photo(v));
    for (const src of nearby) fetchFrame(src).catch(() => {});
  }, 280);
}
const w = canvas.width,
  h = canvas.height;
const paint = document.createElement("canvas");
paint.width = w;
paint.height = h;
const brush = paint.getContext("2d", { willReadFrequently: true });
function tint(img) {
  // The mask contains actual surface IDs from a depth-tested render of this VRM.
  brush.drawImage(img, 0, 0, w, h);
  const pixels = brush.getImageData(0, 0, w, h),
    p = pixels.data;
  const ids = new Uint8Array(w * h);
  const colors = [
    [0, 0, 0],
    [157, 153, 181],
    ...item().locks.map((lock, i) => {
      const directed = version === "mixed" && lock.directed;
      const light = 0.72 + ((i * 3) % 5) * 0.081;
      return (directed ? [255, 193, 111] : [80, 217, 201]).map((x) => x * light);
    }),
  ];
  for (let i = 0, j = 0; i < p.length; i += 4, j++) {
    const id = (ids[j] = p[i]),
      rgb = colors[id];
    if (highlighted >= 0 && id !== highlighted + 2) {
      p[i] = 10;
      p[i + 1] = 9;
      p[i + 2] = 17;
      p[i + 3] = 69;
      continue;
    }
    if (id === 0 || !rgb) {
      p[i + 3] = 0;
      continue;
    }
    p[i] = rgb[0];
    p[i + 1] = rgb[1];
    p[i + 2] = rgb[2];
    p[i + 3] = highlighted >= 0 ? 234 : 199;
  }
  brush.putImageData(pixels, 0, 0);
  return ids;
}
function showFrame() {
  if (!pair.length) return;
  const parts = lanes();
  if (parts.length !== pair.length) return;
  for (const [i, { image, lane }] of pair.entries()) {
    const width = image.videoWidth || image.naturalWidth,
      height = image.videoHeight || image.naturalHeight;
    if (!width || !height) continue;
    const edge = parts.length === 1 ? w : Math.round((w * amount.value) / 100);
    ctx.save();
    if (parts.length === 2) {
      ctx.beginPath();
      ctx.rect(i ? edge : 0, 0, i ? w - edge : edge, h);
      ctx.clip();
    }
    const sw = lane == null ? width : width / 3;
    ctx.drawImage(image, (lane ?? 0) * sw, 0, sw, height, 0, 0, w, h);
    ctx.restore();
  }
  if (mask) ctx.drawImage(paint, 0, 0);
  if ($("zoom-window").open) enlarge();
}
function frameReady() {
  clearTimeout(loading);
  $("working").hidden = true;
  $("retry").hidden = true;
  canvas.setAttribute("aria-busy", "false");
}
async function render() {
  const request = ++serial;
  clearTimeout(loading);
  clearTimeout(delay);
  $("retry").hidden = true;
  mask = null;
  pair = [];
  $("working").hidden = true;
  canvas.setAttribute("aria-busy", "true");
  const parts = lanes(),
    usesMap = mapping && !held;
  if (motion() && playing && video.readyState >= 2) {
    drawVideo();
    return;
  }
  loading = setTimeout(() => ($("working").hidden = false), 230);
  try {
    const urls = motion() ? [pose(tick)] : parts.map((v) => photo(v));
    if (usesMap) urls.push(idPhoto());
    const images = await Promise.all(urls.map(fetchFrame));
    if (request !== serial) return;
    if (usesMap) mask = tint(images.pop());
    if (motion() && playing && video.readyState >= 2) return drawVideo();
    pair = motion() ? splitFilm(images[0]) : images.map((image) => ({ image }));
    showFrame();
    frameReady();
    warm();
  } catch {
    if (request !== serial) return;
    frameReady();
    $("retry").hidden = false;
  }
}
$("retry").onclick = () => render();
amount.oninput = () => {
  setPin();
  divider.style.setProperty("--pct", amount.value + "%");
  showFrame();
};

// All three treatments are columns of one film. Compare the exact same
// sample on pause, even when a browser seeks to the wrong key frame.
let playing = false,
  raf = 0,
  filmToken = 0;
const splitFilm = (image) => lanes().map((v) => ({ image, lane: ["stock", "auto", "mixed"].indexOf(v) }));
function readTick() {
  $("ticker").textContent = markTime();
  $("scrub").value = tick;
  $("angle-title").textContent = clip().label;
  $("angle").value = clip().id;
  $("scrub").setAttribute("aria-valuetext", markTime());
}
function drawVideo() {
  if (!playing || !motion() || video.readyState < 2) return;
  const i = clamp(Math.floor(video.currentTime * 30), 0, frameCount - 1);
  if (i !== tick) {
    tick = i;
    readTick();
  }
  pair = splitFilm(video);
  showFrame();
  frameReady();
}
function animate() {
  if (!playing) return;
  drawVideo();
  raf = requestAnimationFrame(animate);
}
function playback(flag) {
  playing = flag;
  $("play-film").setAttribute("aria-label", flag ? "Pause" : "Play");
  $("play-film")
    .querySelector("use")
    .setAttribute("href", flag ? "#pause" : "#play");
}
// A phone may reject an MP4 when a static host ignores byte ranges.
// Reuse the seek bar's lossless timing and aligned WebP strips in that
// case. Keep the three lanes together, even on a slow connection.
let framesOnly = false;
async function playStills(token) {
  framesOnly = true;
  video.pause();
  video.removeAttribute("src");
  video.load();
  while (token === filmToken) {
    const rate = Number($("speed").value);
    const step = rate === 1 ? 2 : 1;
    const period = (1000 * step) / (30 * rate);
    const next = (tick + step) % frameCount;
    const due = performance.now() + period;
    const pending = fetchFrame(pose(next));
    for (let i = 1; i <= 3; i++) fetchFrame(pose((next + i * step) % frameCount)).catch(() => {});
    const image = await pending;
    const wait = due - performance.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    if (token !== filmToken) return;
    ++serial;
    tick = next;
    readTick();
    pair = splitFilm(image);
    showFrame();
    frameReady();
  }
}
function pause(redo = true) {
  ++filmToken;
  cancelAnimationFrame(raf);
  video.pause();
  playback(false);
  if (redo && motion()) render();
}
async function play() {
  setPin();
  const token = ++filmToken;
  if (video.dataset.cut !== cut) {
    framesOnly = false;
    video.src = "motion/" + cut + ".mp4";
    video.dataset.cut = cut;
  }
  video.playsInline = true;
  video.muted = true;
  video.loop = true;
  video.playbackRate = Number($("speed").value);
  playback(true);
  ++serial;
  clearTimeout(loading);
  loading = setTimeout(() => ($("working").hidden = false), 230);
  const sec = (tick + 0.1) / 30;
  const seek = () => {
    if (token === filmToken) video.currentTime = sec;
  };
  try {
    if (!framesOnly) {
      if (video.readyState >= 1) seek();
      else video.addEventListener("loadedmetadata", seek, { once: true });
      try {
        await video.play();
        if (token === filmToken) animate();
        return;
      } catch {
        if (token !== filmToken) return;
      } finally {
        video.removeEventListener("loadedmetadata", seek);
      }
    }
    await playStills(token);
  } catch {
    if (token !== filmToken) return;
    pause();
    pop("Playback unavailable. Drag the timeline to inspect frames.");
  }
}
$("scrub").max = frameCount - 1;
$("scrub").oninput = (e) => {
  setPin();
  pause(false);
  tick = Number(e.target.value);
  readTick();
  render();
};
$("play-film").onclick = () => (playing ? pause() : play());
$("speed").onchange = (e) => (video.playbackRate = Number(e.target.value));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && playing) pause();
});
function turn(delta) {
  setPin();
  if (motion()) {
    pause(false);
    tick = wrap(tick + delta, frameCount);
    readTick();
  } else {
    angle = adjacent(angle, delta);
    $("angle").value = angle;
    $("angle-title").textContent = nameAngle(angle);
  }
  render();
}
$("angle").onchange = (e) => {
  setPin();
  if (motion()) {
    const c = clips.find((c) => c.id === e.target.value);
    pause(false);
    tick = c.start;
    readTick();
  } else {
    angle = +e.target.value;
    $("angle-title").textContent = nameAngle(angle);
  }
  render();
};
$("prev").onclick = () => turn(-1);
$("next").onclick = () => turn(1);
function drawControls() {
  const m = motion(),
    ref = version === "ref";
  if (m || ref || version === "stock") mapping = false;
  if (mapping) split = false;
  if (!mapping) highlighted = -1;
  if (m) {
    options(
      $("angle"),
      clips.map((c) => [c.id, c.label]),
      clip().id,
    );
    readTick();
  } else {
    angle = atView(angle, view, ref);
    options(
      $("angle"),
      cameras().map((i) => [i, nameAngle(i) + (matched(i) && !ref ? " · Match" : "")]),
      angle,
    );
    $("angle-title").textContent = nameAngle(angle);
  }
  for (const id of ["prev", "next"])
    $(id).setAttribute("aria-label", (id === "prev" ? "Previous " : "Next ") + (m ? "frame" : "angle"));
  selectIn($("modes"), "view", view);
  selectIn($("versions"), "version", version);
  selectIn($("styles"), "cut", cut);
  selectIn($("tones"), "tone", tone);
  pressed($("map"), mapping);
  pressed($("split"), split);
  $("map").disabled = m;
  $("map").title = m ? "Use a still view to inspect individual locks" : "";
  $("film").hidden = !m;
  $("ref-credit").hidden = !ref || split;
  $("ref-credit").textContent = item().reference + " · HoYoverse";
  $("ticker").hidden = !m || split;
  $("legend").hidden = $("map-help").hidden = !mapping || highlighted >= 0;
  $("focus-lock").hidden = highlighted < 0;
  if (highlighted >= 0) $("focus-lock").textContent = lockTitle(item().locks[highlighted]) + " · Show all ×";
  $("legend").querySelector(".sun").hidden = version !== "mixed";
  $("palette").hidden = m || ref;
  $("tone-label").textContent = tones[tone];
  divider.hidden = !split;
  const compare = lanes();
  if (split) {
    const [left, right] = nodes("b", divider);
    left.textContent = title[compare[0]];
    right.textContent = ref ? item().reference : title[compare[1]];
  }
  $("hint").textContent = split
    ? m
      ? "Slide to compare · Honey · Arrows step one frame"
      : "Slide to compare · Arrows turn both views"
    : highlighted >= 0
      ? "Tap a lock to inspect it · Drag to turn"
      : mapping
        ? "Drag to turn · Hold for Current"
        : m
          ? "Honey · Scrub or tap an arrow to step one frame"
          : ref
            ? "Reference stills · Switch to Mixed at the same angle"
            : version === "stock"
              ? "Drag to turn · Hold to see Mixed"
              : "Drag to turn · Hold to see Current";
  canvas.setAttribute(
    "aria-label",
    item().title +
      " · " +
      views[view] +
      " · " +
      (mapping ? "Lock map" : compare.map((v) => title[v]).join(" and ")),
  );
}
function update() {
  setPin();
  $("toast").hidden = true;
  held = false;
  if (version === "ref" && !["head", "full"].includes(view)) view = "head";
  drawControls();
  render();
}
function changeCut(k, scroll = false) {
  if (playing) pause(false);
  if (cut !== k) highlighted = -1;
  cut = k;
  $("style-title").textContent = item().title;
  $("intent").textContent = item().description;
  $("total").textContent = item().locks.length;
  $("auto-total").textContent = item().auto + " Auto";
  $("lead-total").textContent = item().locks.length - item().auto + " Directed";
  $("auto-meter").style.width = (item().auto / item().locks.length) * 100 + "%";
  $("brow").textContent = "Isolate all " + item().fringe + " forehead locks →";
  const { reference, study, triangles, current } = item();
  $("context").textContent =
    reference +
    " · " +
    study +
    ". The reference stills are shown for comparison under their own lighting. The character belongs to HoYoverse.";
  $("cost").textContent =
    "Hair triangles · " +
    triangles.toLocaleString("en-US") +
    " in both experiments and " +
    current.toLocaleString("en-US") +
    " in Current.";
  for (const b of $("tones").children) {
    const t = b.dataset.tone;
    if (t === "studio" || t === "inlay")
      b.style.setProperty(
        "--dye",
        t === "studio"
          ? item().color
          : "linear-gradient(132deg," +
              item().color +
              " 46%," +
              { hime: "#7edbd9", wolf: "#f64773", curtain: "#e8e8fa", side: "#f887be" }[k] +
              " 55%)",
      );
  }
  update();
  feedback();
  if (scroll) window.scrollTo({ top: 0, behavior: "instant" });
}
for (const [k, entry] of Object.entries(library)) {
  const b = button("", () => changeCut(k));
  const img = document.createElement("img");
  img.src = photo("mixed", 60, k, "studio");
  img.alt = "";
  const name = document.createElement("b"),
    label = document.createElement("small");
  name.textContent = entry.title;
  label.textContent = entry.locks.length + " locks";
  name.append(label);
  const badge = document.createElement("i");
  badge.hidden = true;
  b.dataset.cut = k;
  b.append(img, name, badge);
  $("styles").append(b);
}
const dyes = {
  honey: "#dea77f",
  pearl: "#f1edf1",
  ink: "#262231",
  dusk: "linear-gradient(140deg,#402e55 47%,#f482bf)",
};
for (const [k, label] of Object.entries(tones)) {
  const b = button("", () => {
    tone = k;
    update();
  });
  b.title = label;
  b.setAttribute("aria-label", label);
  b.dataset.tone = k;
  if (dyes[k]) b.style.setProperty("--dye", dyes[k]);
  $("tones").append(b);
}
choose($("modes"), "view", (v) => {
  if (playing && v !== "motion") pause(false);
  if (version === "ref" && ["fringe", "motion"].includes(v)) version = "mixed";
  view = v;
  update();
});
choose($("versions"), "version", (v) => {
  if (v === "ref" && playing) pause(false);
  if (v === "ref" && view === "fringe") angle = 59 + nearest(angle);
  version = v;
  update();
});
$("split").onclick = () => {
  split = !split;
  mapping = false;
  update();
};
$("map").onclick = () => {
  if (!["mixed", "auto"].includes(version)) version = "mixed";
  mapping = !mapping;
  split = false;
  update();
};
// One horizontal drag turns the cut. Vertical swipes keep scrolling the page.
function swipe(node, { spin, tap, hold, holdEnd, unit }) {
  let drag = null;
  const done = (e, cancel) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    clearTimeout(d.timer);
    if (d.held) holdEnd();
    else if (!cancel && !d.moved) tap?.(e);
  };
  node.onpointerdown = (e) => {
    if (drag || e.button !== 0 || !e.isPrimary) return;
    node.setPointerCapture(e.pointerId);
    const d = (drag = { x: e.clientX, y: e.clientY, id: e.pointerId, distance: 0, moved: false });
    d.timer = setTimeout(() => {
      if (d === drag && !d.moved) {
        d.held = true;
        hold();
      }
    }, 350);
  };
  node.onpointermove = (e) => {
    const d = drag;
    if (!d || d.id !== e.pointerId || d.held) return;
    const delta = e.clientX - d.x;
    if (!d.moved && Math.hypot(delta, e.clientY - d.y) < 7) return;
    d.moved = true;
    clearTimeout(d.timer);
    const steps = Math.trunc(-delta / unit());
    if (steps !== d.distance) {
      spin(steps - d.distance);
      d.distance = steps;
    }
  };
  node.onpointerup = (e) => done(e, false);
  node.onpointercancel = node.onlostpointercapture = (e) => done(e, true);
  node.oncontextmenu = (e) => e.preventDefault();
}
swipe(canvas, {
  spin: turn,
  unit: () =>
    motion() ? 7 : Math.max(18, canvas.clientWidth / (version === "ref" ? 5 : view === "fringe" ? 8 : 12)),
  hold: () => {
    if (playing) pause(false);
    held = true;
    render();
  },
  holdEnd: () => {
    held = false;
    render();
  },
  tap: (e) => {
    const rect = canvas.getBoundingClientRect(),
      x = Math.floor(((e.clientX - rect.left) * w) / rect.width),
      y = Math.floor(((e.clientY - rect.top) * h) / rect.height);
    if (marking) {
      if (canvas.getAttribute("aria-busy") === "true" || !pair.length) {
        pop("Wait for this view to load");
        return;
      }
      const n = mask ? mask[y * w + x] - 2 : -1;
      const pos = {
        x: +(x / w).toFixed(5),
        y: +(y / h).toFixed(5),
        layer: lanes()[split && x / w >= amount.value / 100 ? 1 : 0],
      };
      if (n >= 0 && item().locks[n]) pos.lock = item().locks[n].name;
      setPin(false, pos);
      edit();
      return;
    }
    if (!mask || !mapping) return;
    const i = mask[y * w + x] - 2;
    if (i >= 0 && item().locks[i]) openInspector(item().locks[i].zone, String(i));
    else pop(i === -1 ? "Scalp base or tie · Select a colored lock" : "Tap inside a colored lock");
  },
});

// Keep each named guide addressable, even if a lock is fully buried in a cut.
$("focus-lock").onclick = () => {
  highlighted = -1;
  update();
};
const inspector = $("inspector"),
  detail = $("detail"),
  closeup = detail.getContext("2d", { alpha: false });
let zone = "all",
  lock = "all",
  direction = 2,
  treatment = "mixed",
  detailToken = 0,
  peek = false;
const group = () => item().sets.find((s) => s.id === zone);
const part = () => item().locks[lock];
const fit = () => (treatment === "mixed" && !(part()?.directed ?? group().lead) ? "auto" : treatment);
const lockTitle = (r) => areas[r.zone] + " " + r.no;
const soloTag = (i) =>
  soloAngles[i] === 0 ? "Center" : (soloAngles[i] > 0 ? "+" : "") + soloAngles[i] + "°";
function lockOptions(id) {
  const available = item().locks.flatMap((r, i) =>
    zone === "all" || zone === r.zone
      ? [
          [
            String(i),
            (zone === "all" ? lockTitle(r) : "Lock " + r.no) + " · " + (r.directed ? "Directed" : "Auto"),
          ],
        ]
      : [],
  );
  lock = available.some((r) => r[0] === String(id)) ? String(id) : zone;
  options($("lock"), [[zone, "Group · " + group().count + " locks"], ...available], lock);
}
async function renderPart() {
  const token = ++detailToken;
  const v = peek ? (fit() === "draft" ? "auto" : "draft") : fit();
  const single = part();
  $("find-lock").hidden = !single || v === "draft";
  const lead = single ? single.directed : group().lead > 0;
  const name = single ? lockTitle(single) : group().name;
  let leadTab = $("treatments").querySelector("[data-treatment=mixed]");
  leadTab.hidden = !lead;
  leadTab.textContent = single ? "Directed" : "Mixed";
  selectIn($("treatments"), "treatment", v);
  $("yaw").textContent = soloTag(direction);
  $("detail-badge").textContent = single
    ? name + " · " + (single.directed ? "Directed" : "Auto")
    : group().count + " locks · " + group().lead + " directed";
  $("detail-hint").textContent = "Drag to turn · Hold for " + (fit() === "draft" ? "Automatic" : "the guide");
  detail.setAttribute("aria-label", name + " · " + (v === "mixed" && single ? "Directed" : title[v]));
  detail.setAttribute("aria-busy", "true");
  const filename = (vv, direction) => "locks/" + [vv, cut, lock, direction].join("-") + ".webp";
  const file = filename(v, direction);
  try {
    const img = await fetchFrame(file);
    if (token !== detailToken) return;
    closeup.drawImage(img, 0, 0, detail.width, detail.height);
    detail.dataset.source = file;
    if (!navigator.connection?.saveData)
      fetchFrame(filename(v === "draft" ? "auto" : "draft", direction)).catch(() => {});
  } catch {
    if (token !== detailToken) return;
    delete detail.dataset.source;
    closeup.clearRect(0, 0, detail.width, detail.height);
    $("detail-hint").textContent = "Image unavailable. Tap this image to retry.";
  } finally {
    if (token === detailToken) detail.setAttribute("aria-busy", "false");
  }
}
function openInspector(
  groupId = "all",
  id = groupId,
  variant = version === "auto" ? "auto" : "mixed",
  step = 2,
) {
  if (playing) pause();
  zone = item().sets.some((s) => s.id === groupId) ? groupId : "all";
  treatment = variant;
  direction = step;
  peek = false;
  $("inspect-title").textContent = item().title + " · Locks";
  options(
    $("zone"),
    item().sets.map((s) => [s.id, s.name]),
    zone,
  );
  lockOptions(id);
  renderPart();
  inspector.showModal();
  inspector.scrollTop = 0;
}
function movePiece(delta) {
  const select = $("lock");
  select.selectedIndex = wrap(select.selectedIndex + delta, select.length);
  lock = select.value;
  renderPart();
}
function rotate(delta) {
  direction = wrap(direction + delta, soloAngles.length);
  renderPart();
}
$("open-locks").onclick = () => openInspector(view === "fringe" ? "fringe" : "all");
$("summary").onclick = () => openInspector();
$("brow").onclick = () => openInspector("fringe");
$("zone").onchange = (e) => {
  zone = e.target.value;
  lockOptions(zone);
  direction = 2;
  renderPart();
};
$("lock").onchange = (e) => {
  lock = e.target.value;
  renderPart();
};
$("less").onclick = () => movePiece(-1);
$("more-locks").onclick = () => movePiece(1);
$("back-lock").onclick = () => rotate(-1);
$("forward-lock").onclick = () => rotate(1);
$("find-lock").onclick = () => {
  if (!part() || fit() === "draft") return;
  inspector.close();
  // A non-directed lock uses the same vertices in both fits. Locate it
  // in the mixed cut unless Auto was specifically selected.
  version = treatment === "auto" ? "auto" : "mixed";
  highlighted = Number(lock);
  angle = item().cameras[version][highlighted];
  view = angle >= 66 ? "fringe" : angle < 24 || (angle >= 52 && angle < 59) ? "full" : "head";
  mapping = true;
  update();
  window.scrollTo({ top: 0, behavior: "instant" });
};
choose($("treatments"), "treatment", (v) => {
  treatment = v;
  renderPart();
});
swipe(detail, {
  spin: rotate,
  unit: () => Math.max(31, detail.clientWidth / 6),
  hold: () => {
    peek = true;
    renderPart();
  },
  holdEnd: () => {
    peek = false;
    renderPart();
  },
  tap: () => {
    if (!detail.dataset.source) renderPart();
  },
});
for (const el of nodes("[data-close]")) el.onclick = () => el.closest("dialog").close();
for (const el of nodes("dialog"))
  el.addEventListener("click", (e) => {
    if (e.target !== el) return;
    const rc = el.getBoundingClientRect();
    if (e.clientX < rc.left || e.clientX > rc.right || e.clientY < rc.top || e.clientY > rc.bottom)
      el.close();
  });
document.addEventListener("keydown", (e) => {
  if (
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    !["ArrowLeft", "ArrowRight"].includes(e.key) ||
    e.target.matches("select,textarea,input")
  )
    return;
  const d = e.key === "ArrowLeft" ? -1 : 1;
  if (!document.querySelector("dialog[open]")) turn(d);
  else if (inspector.open && !$("note").open) rotate(d);
  else return;
  e.preventDefault();
});
// A single magnified copy also works for split frames and the color map.
const zoom = $("zoom-window"),
  loupe = $("loupe"),
  glass = loupe.getContext("2d"),
  level = $("zoom-level");
const fingers = new Map();
let x = 0,
  y = 0,
  last,
  scale = 1.6;
function enlarge() {
  const { clientWidth: width, clientHeight: height } = loupe;
  const dpr = Math.min(devicePixelRatio, 2.5);
  if (!width || !height || !zoom.open) return;
  const tw = Math.round(width * dpr),
    th = Math.round(height * dpr);
  if (loupe.width !== tw || loupe.height !== th) {
    loupe.width = tw;
    loupe.height = th;
  }
  const fraction = Math.min(width / w, height / h) * scale;
  const sw = w * fraction,
    sh = h * fraction;
  const lx = Math.max(0, (sw - width) / 2),
    ly = Math.max(0, (sh - height) / 2);
  x = clamp(x, -lx, lx);
  y = clamp(y, -ly, ly);
  glass.setTransform(dpr, 0, 0, dpr, 0, 0);
  glass.clearRect(0, 0, width, height);
  glass.drawImage(canvas, (width - sw) / 2 + x, (height - sh) / 2 + y, sw, sh);
}
function rescale(s, px = 0, py = 0) {
  let n = clamp(s, 1, 4);
  x = px + ((x - px) * n) / scale;
  y = py + ((y - py) * n) / scale;
  scale = n;
  level.value = scale;
  enlarge();
}
function fingerPos() {
  if (!fingers.size) return;
  const [a, b = a] = fingers.values();
  return {
    x: (a.x + b.x - loupe.clientWidth) / 2,
    y: (a.y + b.y - loupe.clientHeight) / 2,
    d: Math.hypot(b.x - a.x, b.y - a.y),
  };
}
loupe.onpointerdown = (e) => {
  loupe.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, e);
  last = fingerPos();
};
loupe.onpointermove = (e) => {
  if (!fingers.has(e.pointerId)) return;
  fingers.set(e.pointerId, e);
  const now = fingerPos();
  x += now.x - last.x;
  y += now.y - last.y;
  rescale(last.d && now.d ? (scale * now.d) / last.d : scale, now.x, now.y);
  last = now;
};
loupe.onpointerup =
  loupe.onpointercancel =
  loupe.onlostpointercapture =
    (e) => {
      fingers.delete(e.pointerId);
      last = fingerPos();
    };
loupe.ondblclick = () => rescale(scale >= 2 ? 1 : 2.6);
loupe.onwheel = (e) => {
  e.preventDefault();
  rescale(
    scale * Math.exp(-e.deltaY * 0.002),
    e.clientX - loupe.clientWidth / 2,
    e.clientY - loupe.clientHeight / 2,
  );
};
level.oninput = () => rescale(+level.value);
$("minus").onclick = () => rescale(scale - 0.35);
$("plus-zoom").onclick = () => rescale(scale + 0.35);
$("zoom-in").onclick = () => {
  if (playing) pause();
  x = y = 0;
  fingers.clear();
  zoom.showModal();
  rescale(1.6);
};
window.addEventListener("resize", () => {
  if (zoom.open) enlarge();
});

// Store plain data only. A note remembers the exact frame or isolated lock it describes.
const storageKey = "mazat." + revision;
const empty = () => Object.fromEntries(cuts.map((k) => [k, { pick: "", notes: [] }]));
let reviews = empty(),
  editIndex = -1,
  pending = null;
function unavailable() {
  $("notice").hidden = false;
  $("storage").textContent = "Copy or download this review before leaving. Local saving is unavailable.";
}
try {
  const old = JSON.parse(localStorage.getItem(storageKey));
  if (old)
    for (const k of cuts) {
      const r = old[k];
      if (!r || !Array.isArray(r.notes)) continue;
      reviews[k].pick = ["stock", "auto", "mixed", "revise"].includes(r.pick) ? r.pick : "";
      reviews[k].notes = r.notes.filter(
        (n) => n && typeof n.message === "string" && typeof n.label === "string" && n.location?.cut === k,
      );
    }
} catch {
  unavailable();
}
const review = () => reviews[cut];
const total = () => cuts.filter((k) => reviews[k].pick).length;
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(reviews));
  } catch {
    unavailable();
  }
  feedback();
}
function feedback() {
  const r = review();
  $("count").textContent = total() + "/" + cuts.length;
  for (const b of $("styles").children) {
    const icon = b.querySelector("i"),
      pick = reviews[b.dataset.cut].pick;
    icon.hidden = !pick;
    icon.toggleAttribute("data-fix", pick === "revise");
    icon.textContent = pick === "revise" ? "!" : "✓";
    icon.setAttribute("aria-label", title[pick] || "");
  }
  $("clear").hidden = !r.pick;
  selectIn($("picks"), "vote", r.pick);
  $("marks").replaceChildren(
    ...r.notes.map((note, index) => {
      const li = document.createElement("li"),
        msg = document.createElement("div");
      msg.textContent = note.message;
      li.append(
        button(note.label, () => returnTo(note.location)),
        msg,
        button("Edit", () => edit(index), "edit"),
        button(
          "Remove",
          () => {
            if (confirm("Remove this note?")) {
              r.notes.splice(index, 1);
              save();
            }
          },
          "edit",
        ),
      );
      return li;
    }),
  );
  $("go-on").firstChild.nodeValue = total() === cuts.length ? "Review all four " : "Next hairstyle ";
}
function capture() {
  const where = {
    cut,
    view,
    version,
    tone,
    angle,
    tick,
    split,
    pct: Number(amount.value),
    mapping,
    highlighted,
  };
  if (inspector.open) {
    const v = fit(),
      name = part() ? lockTitle(part()) : group().name;
    const style = v === "mixed" && part() ? "Directed" : title[v];
    const label = [name, style, soloTag(direction)].join(" · ");
    return {
      label,
      location: { ...where, solo: { id: lock, zone, name: part()?.name ?? name, treatment: v, direction } },
    };
  }
  const treatment = split
    ? lanes()
        .map((v) => title[v])
        .join(" / ")
    : title[version];
  const place = point && "Pin " + Math.round(point.x * 100) + "%, " + Math.round(point.y * 100) + "%";
  if (point) where.pin = point;
  const label = [
    treatment,
    highlighted >= 0 ? lockTitle(item().locks[highlighted]) : mapping ? "Lock map" : "",
    motion() ? markTime() : views[view] + " · " + nameAngle(angle),
    version === "ref" ? item().reference : motion() ? "Honey" : tones[tone],
    place,
  ]
    .filter(Boolean)
    .join(" · ");
  return { label, location: where };
}
function returnTo(where) {
  pause(false);
  if (
    !Object.hasOwn(views, where.view) ||
    !Object.hasOwn(tones, where.tone) ||
    !["stock", "mixed", "auto", "ref"].includes(where.version)
  )
    return;
  view = where.view;
  version = where.version;
  tone = where.tone;
  angle = clamp(where.angle, 0, 77);
  tick = clamp(where.tick, 0, frameCount - 1);
  split = !!where.split;
  mapping = !!where.mapping;
  highlighted =
    Number.isInteger(where.highlighted) && library[where.cut].locks[where.highlighted]
      ? where.highlighted
      : -1;
  amount.value = where.pct;
  divider.style.setProperty("--pct", amount.value + "%");
  changeCut(where.cut, true);
  const p = where.pin;
  if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) setPin(false, p);
  const s = where.solo;
  if (s) openInspector(s.zone, s.id, s.treatment, s.direction);
}
function edit(index = -1) {
  if (playing) pause();
  editIndex = index;
  pending = index < 0 ? capture() : review().notes[index];
  $("entry").value = pending.message || "";
  $("note-title").textContent = index < 0 ? "Add note" : "Edit note";
  $("stamp").textContent = item().title + " · " + pending.label;
  $("note").showModal();
  $("entry").focus();
}
$("note").addEventListener("close", () => {
  if (point) setPin();
});
$("note-form").onsubmit = (e) => {
  e.preventDefault();
  const message = $("entry").value.trim();
  if (!message) {
    $("entry").focus();
    return;
  }
  const note = { ...pending, message };
  if (editIndex < 0) review().notes.push(note);
  else review().notes[editIndex] = note;
  $("note").close();
  save();
  if (inspector.open) $("detail-hint").textContent = "Note added to " + item().title;
  else pop("Note saved for this view");
};
$("add-lock").onclick = $("add-remark").onclick = () => edit();
choose($("picks"), "vote", (v) => {
  review().pick = v;
  save();
});
$("clear").onclick = () => {
  review().pick = "";
  save();
};
$("go-on").onclick = () => {
  if (total() === cuts.length) return receipt();
  let i = cuts.indexOf(cut);
  let next = cuts[wrap(i + 1, cuts.length)];
  for (let n = 1; n < cuts.length; n++) {
    const k = cuts[wrap(i + n, cuts.length)];
    if (!reviews[k].pick) {
      next = k;
      break;
    }
  }
  changeCut(next, true);
};
function summary() {
  return cuts.map((k) => {
    const { pick, notes } = reviews[k];
    return { cut: k, style: library[k].title, pick, notes };
  });
}
function receipt() {
  if (playing) pause();
  $("toast").hidden = true;
  const rows = summary();
  $("receipt").replaceChildren(
    ...rows.map(({ cut: k, style, pick, notes }) => {
      const b = button(style, () => {
        $("review").close();
        changeCut(k, true);
      });
      const status = document.createElement("small");
      status.textContent = [
        title[pick] || "No pick",
        notes.length ? notes.length + " note" + (notes.length > 1 ? "s" : "") : "",
      ]
        .filter(Boolean)
        .join(" · ");
      b.append(status);
      return b;
    }),
  );
  $("plain").value = [
    "Mazat Hair Lab 10 · " + total() + "/" + cuts.length,
    ...rows.map((r) =>
      [
        (title[r.pick] || "No pick") + " · " + r.style,
        ...r.notes.map((n) => n.label + " — " + n.message),
      ].join("\n"),
    ),
  ].join("\n\n");
  $("plain").hidden = true;
  $("copy").textContent = "Copy review";
  $("review").showModal();
}
$("open-review").onclick = receipt;
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("plain").value);
    $("copy").textContent = "Copied";
  } catch {
    $("plain").hidden = false;
    $("plain").focus();
    $("plain").select();
    $("plain").setSelectionRange(0, $("plain").value.length);
    $("copy").textContent = "Select and copy";
  }
};
$("download").onclick = () => {
  const a = document.createElement("a"),
    body = { revision, captured: new Date().toISOString(), styles: summary() };
  a.href = URL.createObjectURL(new Blob([JSON.stringify(body, null, 2)], { type: "application/json" }));
  a.download = "Mazat-Hair-Lab-10.json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
changeCut(cut);
if (params.has("group")) {
  const g = params.get("group");
  openInspector(g, params.get("lock") || g);
}
