"use strict";
const { lineup, groups, clips, views, tones, labelSize } = window.REVIEW;
const $ = (id) => document.getElementById(id);
const svg = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const cuts = Object.keys(lineup),
  keys = groups.flatMap((g) => g.keys);
const sorted = [...groups.filter((g) => g.batch), ...groups.filter((g) => !g.batch)];
const changes = window.REVIEW.changes || {};
const changed = Object.keys(changes);
const label = { stock: "Editor", prior: "Previous", mixed: "Mixed", ref: "Reference" };
const modes = { head: "Head", full: "Full", fringe: "Forehead", detail: "Details", motion: "Motion" };
const parts = {
  fringe: "Forehead",
  cheek: "Face frame",
  back: "Back",
  crest: "Crown",
  nape: "Nape",
  tail: "Tail",
  braid: "Braid",
  coil: "Coils",
  tie: "Tie",
};
const memo = "mazat.hair.11";
const data = {};
const unsaved = new Set();
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const cycle = (n, len) => ((n % len) + len) % len;
const pad = (n) => String(n).padStart(2, "0");
function write(k) {
  try {
    localStorage.setItem(memo + "." + k, JSON.stringify(data[k]));
    unsaved.delete(k);
  } catch {
    unsaved.add(k);
  }
  feedbackStatus();
}
function load(k) {
  try {
    return JSON.parse(localStorage.getItem(memo + "." + k) || "null");
  } catch {
    unsaved.add(k);
    return null;
  }
}
function valid(entry) {
  return (
    entry &&
    ["keep", "revise", ""].includes(entry.mark) &&
    Array.isArray(entry.notes) &&
    entry.notes.every((n) => typeof n?.text === "string" && n.view && typeof n.view.angle === "string")
  );
}
// Older exports only have a revision on the decision. Keep that link when
// the cut is marked again, so resolved notes don't read like new feedback.
function restoreNotes(entry) {
  if (entry.rev) for (const note of entry.notes) note.rev ??= entry.rev;
  return entry;
}
function earlier(k, note) {
  return note?.rev && note.rev !== lineup[k].revision ? "Earlier · " : "";
}
for (const k of cuts) {
  const entry = load(k);
  data[k] = valid(entry) ? restoreNotes(entry) : { mark: "", notes: [], rev: lineup[k].revision };
}
function state(k) {
  const item = data[k];
  if (item.rev !== lineup[k].revision && (item.mark || item.notes.length)) return "updated";
  return item.mark || (item.notes.length ? "notes" : !lineup[k].batch ? "pilot" : "new");
}
const done = (k) => ["keep", "revise", "pilot"].includes(state(k));
const left = () => cuts.filter((k) => !done(k));
const variant = (k) => (lineup[k].alt ? " · V" + (lineup[k].alt + 1) : "");
const title = (k) => lineup[k].title + variant(k);
const family = (k) => cuts.filter((q) => lineup[q].parent === lineup[k].parent);
const groupKeys = (group) => cuts.filter((k) => lineup[k].batch === group.batch);
const number = (g) => (g.batch ? "Batch " + pad(g.batch) : "Pilot");
const pick = (el, name, fn, active = false) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = name;
  b.setAttribute("aria-pressed", String(active));
  b.onclick = fn;
  el.append(b);
  return b;
};
function buttons(id, items, value, fn) {
  const el = $(id);
  el.replaceChildren();
  for (const [key, name] of Object.entries(items)) {
    const b = pick(el, name, () => fn(key), key === value);
    b.dataset.key = key;
  }
}
const first = left()[0] || sorted[0].keys[0];
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
let key = first,
  mode = "head",
  version = "mixed",
  tone = "studio",
  i = 0,
  match = false,
  picking = false,
  wipe = false,
  pass = false,
  compareEditor = false;
let currentClip = 0,
  chosenNote = -1,
  pin = null,
  cacheSeq = 0,
  transition = 0,
  stamp = "",
  errorTimer,
  hasMotion = false;

const view = $("view"),
  film = $("film");
const here = () => lineup[key],
  group = () => groups.find((g) => g.batch === here().batch);
const src = (k, file) => "art/" + k + "/" + file + "?r=" + lineup[k].revision;
const hasPrior = () => !!changes[key] && mode !== "motion";
const baseline = () => (hasPrior() && !compareEditor ? "prior" : "stock");
const activeMode = () => (match ? "match" : mode);
const entries = () => (mode === "motion" ? clips : views[activeMode()]);
function angle(m, index) {
  if (m === "motion") return clips[index].label;
  if (m === "detail") return ["Part", "Crown", "Rear crown", "Nape", "Low left", "Low right"][index];
  if (m === "match") return ["Front", "Turn", "Left", "Right", "Back", "Crown", "Rear turn"][index];
  if (m === "fringe" && index === 11) return "Part";
  const d = cycle(views[m][index][0], 360);
  return (
    { 0: "Front", 90: "Left", 180: "Back", 270: "Right" }[d] || (d < 180 ? "Left " + d : "Right " + (360 - d)) + "°"
  );
}
function closest(m, az, pitch) {
  let best = Infinity,
    index = 0;
  for (const [n, [y, p]] of views[m].entries()) {
    const score = Math.abs(cycle(y - az + 180, 360) - 180) + 2 * Math.abs(p - pitch);
    if (score < best) {
      index = n;
      best = score;
    }
  }
  return index;
}
function feedbackStatus() {
  const n = cuts.length - left().length,
    persistent = unsaved.size === 0;
  $("progress").textContent = n + "/" + cuts.length;
  const button = $("openChanges");
  button.hidden = !changed.length;
  button.textContent = changed.length + " changes";
  button.setAttribute(
    "aria-label",
    "Browse " + changed.length + " changes, " + changed.filter(done).length + " reviewed",
  );
  $("advance").querySelector("span").textContent = pass ? "Next change" : "Next style";
  $("saved").textContent = !persistent
    ? "Storage unavailable · export notes"
    : data[key].notes.length || data[key].mark
      ? "Saved here"
      : "";
  $("saved").style.color = persistent ? "" : "var(--peach)";
  $("status").dataset.state = state(key);
  $("status").textContent = {
    keep: "Keep",
    revise: "Revise",
    notes: "Needs a decision",
    pilot: "Approved in Lab 10",
    new: changes[key] ? "Updated" : "New",
    updated: "Updated",
  }[state(key)];
  for (const b of $("mark").children) b.setAttribute("aria-pressed", state(key) === b.dataset.value);
  for (const b of $("cuts").children) {
    const k = b.dataset.key;
    const fam = family(k),
      tag = b.querySelector(".tag");
    const s = fam.some((x) => state(x) === "updated" || (changes[x] && state(x) === "new"))
      ? "updated"
      : fam.some((x) => state(x) === "revise")
        ? "revise"
        : fam.every(done)
          ? state(k)
          : fam.some((x) => data[x].notes.length)
            ? "notes"
            : "new";
    tag.dataset.state = s;
    tag.hidden = s === "new" && !fam.some((x) => changes[x]);
    tag.innerHTML =
      s === "keep" || s === "pilot" ? svg("tick") : s === "revise" || s === "notes" ? svg("edit") : "Updated";
  }
  for (const b of $("variants").children) {
    const id = b.dataset.key,
      s = state(id);
    b.dataset.state = s;
    b.setAttribute("aria-label", title(id) + " · " + s);
  }
  const g = group(),
    list = groupKeys(g);
  $("batchInfo").textContent =
    g.batch || list.some((k) => state(k) === "updated")
      ? list.filter(done).length +
        " of " +
        list.length +
        " reviewed · " +
        left().length +
        " remaining across all batches"
      : "These four cuts were approved in Lab 10. Revisit any angle here.";
}
function navigation() {
  const g = group();
  $("batchTitle").textContent = number(g) + " · " + g.title;
  $("cuts").replaceChildren();
  for (const k of g.keys) {
    const b = pick($("cuts"), "", () => choose(k), k === here().parent);
    b.className = "cut";
    b.dataset.key = k;
    b.innerHTML =
      '<span class="pic"><img alt="" src="' +
      src(k, "thumb.webp") +
      '"><span class="tag"></span></span><span>' +
      title(k) +
      "</span>";
  }
  const fam = family(key);
  $("variants").hidden = fam.length < 2;
  buttons("variants", Object.fromEntries(fam.map((k, l) => [k, l ? "V" + (l + 1) : "Original"])), key, choose);
  $("title").textContent = title(key);
  const n = here().locks.length,
    d = here().locks.filter((r) => r.directed).length;
  $("stats").innerHTML =
    "<p>" +
    (n - d) +
    " automatically shaped locks · " +
    d +
    " directed by hand. Both treatments are baked into the exported mesh.</p><p>" +
    here().mixed.toLocaleString() +
    " hair triangles in Mixed · " +
    here().stock.toLocaleString() +
    " in the editor. " +
    here().chains +
    " spring chains.</p>";
  feedbackStatus();
}
function bars() {
  buttons("modes", modes, mode, setMode);
  const options = { stock: label.stock };
  if (hasPrior()) options.prior = label.prior;
  options.mixed = label.mixed;
  if (mode !== "motion") options.ref = label.ref;
  buttons("versions", options, version, setVersion);
  $("angles").replaceChildren(...entries().map((_, j) => new Option(angle(activeMode(), j), String(j))));
  $("angles").value = String(i);
  $("viewLabel").textContent = angle(activeMode(), i);
  const moving = mode === "motion",
    ref = version === "ref";
  view.classList.toggle("movie", moving);
  view.classList.toggle("reference", ref);
  view.classList.toggle("split", wipe);
  $("scrub").hidden = !moving;
  $("enlarge").hidden = moving;
  $("locate").hidden = moving || ref || wipe;
  $("split").hidden = moving || ref;
  $("prev").hidden = $("next").hidden = wipe;
  $("split").setAttribute("aria-pressed", wipe);
  $("locate").setAttribute("aria-pressed", picking);
  $("dyes").hidden = moving || ref;
  $("hint").textContent = moving
    ? "Honey · Scrub to compare the same frame"
    : picking
      ? "Tap the area you want to flag"
      : wipe
        ? label[baseline()] + " on the left · Drag to compare"
        : ref
          ? here().reference + " · Switch to Mixed to match the angle"
          : match
            ? "Matched to " + here().reference + " · Choose a view above to rotate freely"
            : "Drag to turn · Hold for " + label[other(version)];
  $("eyebrow").textContent =
    label[version] + (ref ? " · " + here().reference : moving ? " · Motion" : " · " + tones[tone]);
  const list = here().locks;
  $("info").textContent = ref
    ? "Study the shape and flow of " + here().reference + "’s hair at seven matched angles."
    : version === "prior"
      ? "The last Mixed version, at the same angle and color."
      : version === "stock"
        ? "The existing editor export with the same face and lighting."
        : changes[key] && !moving
          ? changes[key].detail + " · " + list.length + " locks"
          : list.length +
            " locks · " +
            list.filter((r) => r.directed).length +
            " directed · " +
            list.filter((r) => r.zone === "fringe").length +
            " across the forehead";
  const palette = {
    studio: here().pigment,
    honey: "#d4a37a",
    inlay: "linear-gradient(145deg," + here().pigment + " 36%,#efdbf1 88%)",
    ink: "#24222d",
    pearl: "#ede8f5",
    dusk: "linear-gradient(145deg,#4c3a75 36%,#ec8dad 88%)",
  };
  $("dyes").replaceChildren();
  for (const t of ["studio", "honey", "ink", "pearl", "dusk", "inlay"]) {
    const b = pick(
      $("dyes"),
      tones[t],
      () => {
        if (t !== tone) {
          tone = t;
          resetSpot();
          refresh();
        }
      },
      tone === t,
    );
    const s = document.createElement("i");
    s.style.setProperty("--color", palette[t]);
    b.prepend(s);
  }
  setCaption();
}
function setCaption(peek = false) {
  const text = peek
    ? label[other(version)]
    : pin
      ? pin.name
      : version === "ref"
        ? here().reference
        : wipe
          ? label[baseline()] + "   /   Mixed"
          : picking
            ? "Tap to pin"
            : "";
  $("caption").hidden = !text;
  $("caption").textContent = text;
  $("point").hidden = !pin || peek;
  if (pin) {
    $("point").style.left = pin.x * 100 + "%";
    $("point").style.top = pin.y * 100 + "%";
  }
}
function stepGroup(delta) {
  const g = sorted[cycle(sorted.indexOf(group()) + delta, sorted.length)];
  choose(groupKeys(g).find((k) => !done(k)) || g.keys[0]);
}
$("prevBatch").onclick = () => stepGroup(-1);
$("nextBatch").onclick = () => stepGroup(1);
function browse(filter = "all") {
  const updated = cuts.filter((k) => state(k) === "updated");
  $("filter").hidden = false;
  $("batchSheet").querySelector("h2").textContent = "Browse the collection";
  buttons(
    "filter",
    { all: "All", new: "To review", ...(updated.length ? { updated: "Updated" } : {}), revise: "Revisions" },
    filter,
    browse,
  );
  const box = $("batches");
  box.replaceChildren();
  for (const g of sorted) {
    const a = groupKeys(g),
      subset = a.filter((k) => filter === "all" || (filter === "new" ? !done(k) : state(k) === filter));
    if (!subset.length) continue;
    const b = pick(
      box,
      number(g) + " · " + g.title,
      () => {
        $("batchSheet").close();
        choose(subset.find((k) => state(k) === "updated") || subset.find((k) => !done(k)) || subset[0]);
      },
      group() === g,
    );
    const small = document.createElement("small");
    const changed = subset.filter((k) => state(k) === "updated").length;
    small.textContent = changed ? changed + " updated" : a.filter(done).length + "/" + a.length;
    b.append(small);
  }
  if (!box.childElementCount)
    box.textContent = filter === "revise" ? "No revisions yet." : "Everything is reviewed.";
}
$("openBatch").onclick = () => {
  browse();
  $("batchSheet").showModal();
};
// The change list is independent of saved feedback. A new phone can start
// with exactly the same views as one which already reviewed the last pass.
function chooseChange(k) {
  i = changes[k].i;
  mode = changes[k].mode || "head";
  version = "mixed";
  compareEditor = match = wipe = false;
  choose(k, true);
}
$("openChanges").onclick = () => {
  const sheet = $("batchSheet"),
    box = $("batches");
  $("filter").hidden = true;
  sheet.querySelector("h2").textContent = "This pass · " + changed.filter(done).length + " / " + changed.length;
  box.replaceChildren();
  for (const k of changed) {
    const b = pick(
      box,
      "",
      () => {
        sheet.close();
        chooseChange(k);
      },
      key === k,
    );
    b.dataset.key = k;
    b.className = "change";
    const img = new Image();
    img.alt = "";
    img.src = src(k, "thumb.webp");
    const name = document.createElement("span");
    name.textContent = title(k);
    const hint = document.createElement("small");
    hint.textContent = changes[k].detail;
    name.append(hint);
    const status = document.createElement("small");
    status.dataset.state = state(k);
    status.textContent = done(k) ? (state(k) === "keep" ? "Keep" : "Revise") : "Review";
    b.append(img, name, status);
  }
  sheet.showModal();
  sheet.scrollTop = 0;
};
function resetSpot() {
  pin = null;
  picking = false;
  chosenNote = -1;
  $("note").value = "";
  drawNotes();
}
function choose(k, inPass = false) {
  if (!has(lineup, k)) return;
  key = k;
  pass = inPass && !!changes[k];
  if (!hasPrior() && version === "prior") version = "mixed";
  endPeek();
  resetSpot();
  navigation();
  if (mode === "motion") {
    hasMotion = false;
    film.pause();
  }
  refresh();
  if (innerWidth <= 690) window.scrollTo({ top: 0, behavior: "instant" });
}
function setMode(m) {
  const [az, p] = mode === "motion" ? [0, 0] : entries()[i];
  if (m === "motion") {
    currentClip = 0;
    hasMotion = false;
    if (version === "ref" || version === "prior") version = "mixed";
  }
  if (match && version === "ref") version = "mixed";
  match = false;
  mode = m;
  wipe = false;
  i = m === "motion" ? 0 : m === "detail" ? 1 : m === "fringe" ? 5 : closest(m, az, p);
  resetSpot();
  refresh();
}
function setVersion(v) {
  if (v === version && !wipe) return;
  if (v === "ref") {
    if (!match) {
      i = closest("match", ...entries()[i]);
      match = true;
      mode = mode === "full" ? "full" : "head";
    }
  }
  wipe = false;
  version = v;
  if (hasPrior() && (v === "prior" || v === "stock")) compareEditor = v === "stock";
  resetSpot();
  refresh();
}
function turn(newI) {
  if (wipe) return;
  i = cycle(newI, entries().length);

  resetSpot();
  $("angles").value = String(i);
  $("viewLabel").textContent = angle(activeMode(), i);
  display();
}
$("prev").onclick = () => turn(i - 1);
$("next").onclick = () => turn(i + 1);
$("angles").onchange = () => {
  if (wipe) {
    wipe = false;
    bars();
  }
  turn(+$("angles").value);
};
$("advance").onclick = () => {
  const order = pass ? changed : sorted.flatMap(groupKeys),
    p = order.indexOf(key);
  const sequence = order.slice(p + 1).concat(order.slice(0, p));
  const k = sequence.find((k) => !done(k));
  if (k || !done(key)) (pass ? chooseChange : choose)(k || sequence[0] || key);
  else openReview();
};
document.addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]") || ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    turn(i + (e.key === "ArrowLeft" ? -1 : 1));
  }
  if (e.key === "c" && mode !== "motion") setVersion(other(version));
});
for (const b of document.querySelectorAll(".close")) b.onclick = () => b.closest("dialog").close();
// Each request contains six neighboring frames. Bound memory and reclaim
// image URLs as the review moves across the catalog.
const cache = new Map(),
  assetURLs = new Map();
const other = (v) => (v === "mixed" ? baseline() : "mixed");
function request(v, j) {
  const m = activeMode();
  if (v === "ref") return { url: "ref/" + here().ref + "-" + (mode === "full" ? "" : "c") + j + ".webp" };
  const part = m === "match" ? 0 : Math.floor(j / 6);
  if (v === "prior") {
    const suffix = "mixed-" + tone + "-" + m + part + ".bin?r=" + changes[key].revision;
    return { url: "previous/" + key + "/" + suffix, frame: j - part * 6 };
  }
  const code = v === "labels" ? v : v + "-" + tone;
  return { url: src(key, code + "-" + m + part + ".bin"), frame: j - part * 6 };
}
function bundle(url) {
  if (cache.has(url)) {
    const f = cache.get(url);
    cache.delete(url);
    cache.set(url, f);
    return f;
  }
  const loading = fetch(url)
    .then(async (response) => {
      if (!response.ok) throw Error("Frame request failed");
      const buf = await response.arrayBuffer();
      const table = new DataView(buf);
      const n = table.getUint32(0, true) / 4 - 1;
      if (!(n === 6 || n === 7) || table.getUint32(4 * n, true) !== buf.byteLength) throw Error("Incomplete frames");
      return Array.from(
        { length: n },
        (_, j) =>
          new Uint8Array(
            buf,
            table.getUint32(4 * j, true),
            table.getUint32(4 * j + 4, true) - table.getUint32(4 * j, true),
          ),
      );
    })
    .catch((err) => {
      cache.delete(url);
      throw err;
    });
  cache.set(url, loading);
  if (cache.size > 24) cache.delete(cache.keys().next().value);
  return loading;
}
async function source(v, j = i) {
  const { url, frame } = request(v, j);
  if (frame == null) return url;
  const token = url + "/" + frame;
  if (assetURLs.has(token)) return assetURLs.get(token);
  const buf = (await bundle(url))[frame];
  if (!assetURLs.has(token)) assetURLs.set(token, URL.createObjectURL(new Blob([buf], { type: "image/webp" })));
  if (assetURLs.size > 96) {
    for (const [k, src] of assetURLs) {
      if ([$("still").src, $("before").src, $("large").src].includes(src)) continue;
      assetURLs.delete(k);
      URL.revokeObjectURL(src);
      break;
    }
  }
  return assetURLs.get(token);
}
async function decoded(v, j) {
  const url = await source(v, j);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    if (!img.naturalWidth) throw Error("Image failed");
  }
  return url;
}
function busy(on) {
  clearTimeout(errorTimer);
  $("loading").hidden = true;
  if (on) errorTimer = setTimeout(() => ($("loading").hidden = false), 175);
}
function failed(n) {
  if (n !== transition) return;
  busy(false);
  $("retry").hidden = false;
}
function link() {
  const p = new URLSearchParams({ cut: key, view: mode, angle: String(i), tone, show: version });
  if (match) p.set("match", "1");
  if (pass) p.set("pass", "1");
  if (compareEditor && hasPrior()) p.set("base", "stock");
  const url = "#" + p.toString();
  if (location.hash !== url) {
    try {
      history.replaceState(null, "", url);
    } catch {}
  }
}
function refresh() {
  bars();
  display();
}
async function display() {
  const n = ++transition;
  endPeek();
  link();
  busy(true);
  $("retry").hidden = true;
  $("noteView").textContent = spotLabel();
  $("poster").src = src(key, "thumb.webp");
  if (mode === "motion") {
    showFilm();
    return;
  }
  film.pause();
  hasMotion = false;
  const changing = stamp !== key;
  if (changing) {
    $("still").removeAttribute("src");
    $("before").removeAttribute("src");
  }
  const v = version,
    j = i;
  try {
    if (wipe) {
      const [m, b] = await Promise.all([decoded("mixed", j), decoded(baseline(), j)]);
      if (n !== transition) return;
      $("still").src = m;
      $("before").src = b;
    } else {
      const s = await decoded(v, j);
      if (n !== transition) return;
      $("still").src = s;
      $("before").removeAttribute("src");
      if (v !== "ref")
        decoded(other(v), j)
          .then((otherUrl) => {
            if (n === transition) $("before").src = otherUrl;
          })
          .catch(() => {});
    }
    stamp = key;
    busy(false);
    if (v !== "ref" && !match && mode !== "detail" && !navigator.connection?.saveData) {
      const len = entries().length;
      for (const offset of [-1, 1]) {
        const q = cycle(i + offset, len);
        if (Math.floor(q / 6) !== Math.floor(i / 6)) bundle(request(v, q).url).catch(() => {});
      }
    }
  } catch {
    failed(n);
  }
}
$("retry").onclick = () => {
  hasMotion = false;
  cache.clear();
  display();
};
$("split").onclick = () => {
  wipe = !wipe;
  if (wipe) version = "mixed";
  resetSpot();
  view.style.setProperty("--split", "50%");
  refresh();
};
$("locate").onclick = () => {
  if (picking) picking = false;
  else {
    resetSpot();
    picking = true;
  }
  bars();
};
async function markSpot(x, y) {
  const n = transition;
  let name = angle(activeMode(), i),
    lock = null;
  if (version === "mixed") {
    const { url, frame } = request("labels", i);
    try {
      const bytes = (await bundle(url))[frame];
      const [w, h] = labelSize,
        target = Math.min(w - 1, Math.floor(x * w)) + w * Math.min(h - 1, Math.floor(y * h));
      let pixel = 0;
      for (let j = 0; j < bytes.length; j += 3) {
        pixel += bytes[j + 1] + 256 * bytes[j + 2];
        if (pixel > target) {
          lock = here().locks[bytes[j] - 2];
          if (lock) name = (parts[lock.zone] || "Lock") + " · " + lock.name;
          else if (bytes[j] === 1) name = "Foundation";
          break;
        }
      }
    } catch {
      name += " · Marked area";
    }
  }
  if (n !== transition) return;
  pin = { x: +x.toFixed(4), y: +y.toFixed(4), name };
  picking = false;
  // A pin itself is actionable feedback. Persist it immediately, even
  // when the reviewer switches views without typing a description.
  chosenNote = data[key].notes.push({ text: "", view: spot() }) - 1;
  bars();
  drawNotes();
  setMark("revise", false);
  $("note").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
let drag = null,
  hold;
function endPeek() {
  clearTimeout(hold);
  view.classList.remove("peek");
  setCaption();
}
function wipeAt(q) {
  view.style.setProperty("--split", clamp(q * 100, 1, 99) + "%");
}
view.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || e.target.closest("button,label") || mode === "motion") return;
  const rect = view.getBoundingClientRect();
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, origin: i, moved: false, rect };
  view.setPointerCapture(e.pointerId);
  if (wipe) {
    wipeAt((e.clientX - rect.left) / rect.width);
    return;
  }
  if (!picking && version !== "ref") {
    hold = setTimeout(() => {
      if (drag && !drag.moved && $("before").hasAttribute("src")) {
        view.classList.add("peek");
        setCaption(true);
      }
    }, 285);
  }
});
view.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (wipe) {
    wipeAt((e.clientX - drag.rect.left) / drag.rect.width);
    return;
  }
  if (Math.abs(dx) + Math.abs(dy) > 8) {
    drag.moved = true;
    endPeek();
  }
  if (!drag.moved || picking || Math.abs(dx) < Math.abs(dy)) return;
  const j = cycle(
    drag.origin + Math.round(-dx / (drag.rect.width / (match || mode === "detail" ? 5 : 11))),
    entries().length,
  );
  if (j !== i) turn(j);
});
function release(e) {
  if (!drag || drag.id !== e.pointerId) return;
  const { rect, moved } = drag;
  drag = null;
  endPeek();
  if (e.type === "pointerup" && picking && !moved)
    markSpot(clamp((e.clientX - rect.left) / rect.width, 0, 1), clamp((e.clientY - rect.top) / rect.height, 0, 1));
}
for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) view.addEventListener(event, release);
view.oncontextmenu = (e) => e.preventDefault();
function progress() {
  if (mode !== "motion") return;
  const frame = clamp(Math.round(film.currentTime * 30), 0, 235);
  $("time").value = String(frame);
  const clip = clips.findIndex((c) => frame < c.start + c.count);
  if (clip >= 0 && i !== clip) {
    i = currentClip = clip;
    $("viewLabel").textContent = angle(mode, i);
    $("angles").value = String(i);
  }
  if (chosenNote < 0) $("noteView").textContent = spotLabel();
}
const play = () => film.play().catch(() => playButton());
function showFilm() {
  film.style.transform = version === "stock" ? "" : "translateX(-50%)";
  film.defaultMuted = true;
  film.muted = true;
  const url = src(key, "turn.mp4");
  const show = (atStart) => {
    busy(false);
    if (atStart || currentClip !== i) {
      film.currentTime = clips[i].start / 30;
      currentClip = i;
    }
    if (atStart) play();
  };
  if (!hasMotion || film.getAttribute("src") !== url) {
    hasMotion = true;
    film.onerror = () => {
      if (mode === "motion") failed(transition);
    };
    film.onloadeddata = () => {
      if (mode === "motion" && film.getAttribute("src") === url) show(true);
    };
    film.src = url;
    film.loop = true;
    film.load();
  } else if (film.readyState >= 2) show(false);
}
function playButton() {
  $("playPause").innerHTML = svg(film.paused ? "play" : "pause");
  $("playPause").setAttribute("aria-label", film.paused ? "Play motion" : "Pause motion");
  if (!film.paused) requestAnimationFrame(scrubber);
}
function scrubber() {
  if (!film.paused && mode === "motion") {
    progress();
    requestAnimationFrame(scrubber);
  }
}
film.onplay = film.onpause = playButton;
film.ontimeupdate = progress;
$("playPause").onclick = () => (film.paused ? play() : film.pause());
$("time").oninput = (e) => {
  film.pause();
  film.currentTime = Number(e.target.value) / 30;
  progress();
};
$("speed").onclick = () => {
  film.playbackRate = film.playbackRate === 1 ? 0.5 : film.playbackRate === 0.5 ? 0.25 : 1;
  $("speed").textContent = film.playbackRate + "×";
};
let zoomScale = 1.7,
  zoomX = 0,
  zoomY = 0,
  zoomV = "mixed",
  zoomSeq = 0;
const box = $("zoomBox"),
  large = $("large"),
  pointers = new Map();
function zoomTo(z = zoomScale) {
  const previous = zoomScale;
  zoomScale = clamp(z, 1, 4);
  const w = box.clientWidth,
    h = box.clientHeight;
  const a = large.naturalWidth / (large.naturalHeight || 1) || 8 / 9;
  const dx = Math.max(0, (Math.min(w, h * a) * zoomScale - w) / 2),
    dy = Math.max(0, (Math.min(h, w / a) * zoomScale - h) / 2);
  zoomX = clamp((zoomX * zoomScale) / previous, -dx, dx);
  zoomY = clamp((zoomY * zoomScale) / previous, -dy, dy);
  large.style.transform = "translate(" + zoomX + "px," + zoomY + "px) scale(" + zoomScale + ")";
  $("scale").textContent = Number(zoomScale.toFixed(1)) + "×";
}
async function enlarge(v) {
  const n = ++zoomSeq;
  const alt = $("altZoom");
  alt.textContent = label[v] + " · Show " + label[v === "mixed" && match ? "ref" : other(v)];
  try {
    const url = await decoded(v, i);
    if (n !== zoomSeq || !$("zoomSheet").open) return;
    large.src = url;
    zoomV = v;
    zoomTo();
  } catch {
    alt.textContent = "Retry comparison";
  }
}
large.onload = () => zoomTo();
$("enlarge").onclick = () => {
  zoomX = zoomY = 0;
  zoomScale = 1.7;
  large.removeAttribute("src");
  $("zoomSheet").showModal();
  enlarge(version);
};
$("altZoom").onclick = () => enlarge(zoomV === "mixed" && match ? "ref" : other(zoomV));
$("plus").onclick = () => zoomTo(zoomScale + 0.4);
$("minus").onclick = () => zoomTo(zoomScale - 0.4);
box.addEventListener("pointerdown", (e) => {
  box.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
});
box.addEventListener("pointermove", (e) => {
  const old = pointers.get(e.pointerId);
  if (!old) return;
  const dist = () => {
    const [a, b] = pointers.values();
    return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
  };
  const d = dist();
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (d > 0) zoomTo((zoomScale * dist()) / d);
  else {
    zoomX += e.clientX - old[0];
    zoomY += e.clientY - old[1];
    zoomTo();
  }
});
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  box.addEventListener(event, (e) => pointers.delete(e.pointerId));
$("zoomSheet").onclose = () => pointers.clear();
box.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    zoomTo(zoomScale - Math.sign(e.deltaY) * 0.16);
  },
  { passive: false },
);

function spot() {
  const moving = mode === "motion";
  const shot = { version, mode, match, i, tone: moving ? "honey" : tone, angle: angle(activeMode(), i) };
  if (moving) shot.frame = clamp(Math.round(film.currentTime * 30), 0, 235);
  if (pin) shot.pin = pin;
  return shot;
}
function describe(s) {
  return [
    label[s.version],
    s.angle,
    s.version === "ref" ? "" : tones[s.tone],
    Number.isInteger(s.frame) ? "Frame " + s.frame : "",
    s.pin?.name,
  ]
    .filter(Boolean)
    .join(" · ");
}
function spotLabel() {
  const item = data[key].notes[chosenNote];
  return earlier(key, item) + describe(item?.view || spot());
}
function change() {
  const entry = data[key];
  entry.rev = here().revision;
  entry.ts = Date.now();
  write(key);
}
function setMark(mark, toggle = true) {
  const item = data[key];
  item.mark = toggle && item.mark === mark && state(key) !== "updated" ? "" : mark;
  change();
}
for (const b of $("mark").children) b.onclick = () => setMark(b.dataset.value);
function selectNote(n) {
  const item = data[key].notes[n];
  const v = item.view;
  chosenNote = n;
  pin = v.pin || null;
  wipe = picking = false;
  mode = v.mode;
  match = v.match;
  const lastPass = hasPrior() && v.version === "mixed" && item.rev === changes[key].revision;
  version = lastPass ? "prior" : v.version === "prior" && !hasPrior() ? "mixed" : v.version;
  if (hasPrior() && (version === "stock" || version === "prior")) compareEditor = version === "stock";
  tone = v.tone;
  i = v.i;
  if (mode === "motion") {
    hasMotion = false;
    currentClip = i;
  }
  $("note").value = item.text;
  bars();
  display();
  if (mode === "motion") {
    film.addEventListener(
      "loadeddata",
      () => {
        film.pause();
        film.currentTime = v.frame / 30;
      },
      { once: true },
    );
  }
  drawNotes();
  view.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function drawNotes() {
  const box = $("notes");
  box.replaceChildren();
  for (const [n, item] of data[key].notes.entries()) {
    if (n === chosenNote) continue;
    const row = document.createElement("div");
    row.className = "row";
    box.append(row);
    const b = pick(row, "", () => selectNote(n)),
      s = document.createElement("span");
    s.textContent =
      earlier(key, item) + item.view.angle + " · " + (item.text || item.view.pin?.name || "Marked area");
    b.append(s);
    const del = pick(row, "", () => {
      if (!confirm("Remove this note?")) return;
      data[key].notes.splice(n, 1);
      if (chosenNote > n) chosenNote--;
      change();
      drawNotes();
    });
    del.innerHTML = svg("x");
    del.setAttribute("aria-label", "Remove note");
  }
  $("noteView").textContent = spotLabel();
  $("clearPin").hidden = !pin;
  $("newNote").disabled = chosenNote === -1;
}
$("note").addEventListener("focus", () => {
  if (mode === "motion") film.pause();
});
$("note").oninput = (e) => {
  const item = data[key],
    message = e.target.value;
  if (!message.trim() && !pin) {
    if (chosenNote >= 0) {
      item.notes.splice(chosenNote, 1);
      chosenNote = -1;
    }
  } else if (chosenNote < 0) {
    chosenNote = item.notes.push({ text: message, view: spot() }) - 1;
    if (!item.mark || state(key) === "updated") item.mark = "revise";
  } else item.notes[chosenNote].text = message;
  change();
  drawNotes();
};
$("clearPin").onclick = () => {
  pin = null;
  if (chosenNote >= 0) {
    const notes = data[key].notes;
    delete notes[chosenNote].view.pin;
    if (!notes[chosenNote].text.trim()) {
      notes.splice(chosenNote, 1);
      chosenNote = -1;
    }
    change();
  }
  drawNotes();
  setCaption();
};
$("newNote").onclick = () => {
  resetSpot();
  setCaption();
  view.scrollIntoView({ behavior: "smooth", block: "start" });
};
function snapshot() {
  const results = [];
  const lines = ["Mazat hair review · Lab 11 · Mixed"];
  for (const g of sorted) {
    const included = groupKeys(g).filter((k) => data[k].mark || data[k].notes.length);
    if (!included.length) continue;
    lines.push("", number(g) + " · " + g.title);
    for (const k of included) {
      const item = data[k];
      const result = { key: k, id: lineup[k].id, title: title(k), ...item };
      results.push(result);
      lines.push(
        (state(k) === "updated" ? "Earlier version · " : "") +
          ({ keep: "Keep", revise: "Revise" }[item.mark] || "Note") +
          " · " +
          title(k),
      );
      for (const n of item.notes) {
        const p = n.view.pin;
        lines.push(
          earlier(k, n) +
            describe(n.view) +
            (p ? " (" + Math.round(p.x * 100) + "%, " + Math.round(p.y * 100) + "%)" : "") +
            (n.text.trim() ? " — " + n.text.trim() : ""),
        );
      }
    }
  }
  return { results, text: lines.join("\n") };
}
function openReview() {
  const { results, text } = snapshot();
  const n = results.reduce((v, x) => v + x.notes.length, 0);
  const pending = unsaved.size > 0 && results.length > 0;
  $("overview").textContent =
    results.length +
    " styles marked here · " +
    n +
    (n === 1 ? " note" : " notes") +
    " · " +
    left().length +
    " left to review";
  $("summary").value = text;
  $("notice").textContent = pending ? "Save a copy before closing" : "";
  $("download").disabled = $("copy").disabled = !results.length;
  if (!$("exportSheet").open) $("exportSheet").showModal();
}
$("openExport").onclick = openReview;
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(snapshot().text);
    $("notice").textContent = "Copied";
  } catch {
    $("summary").focus();
    $("summary").select();
    $("notice").textContent = "Select Copy in the menu";
  }
};
$("download").onclick = () => {
  const json = JSON.stringify({ lab: 11, date: new Date().toISOString(), reviews: snapshot().results }, null, 2);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  a.download = "Mazat-Hair-Lab-11-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  $("notice").textContent = "Export prepared";
};
$("loadJson").onclick = () => $("upload").click();
$("upload").onchange = async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  e.target.value = "";
  try {
    const d = JSON.parse(await file.text());
    if (d.lab !== 11 || !Array.isArray(d.reviews)) throw Error();
    const items = d.reviews.filter(
      (x) =>
        has(lineup, x.key) &&
        lineup[x.key].id === x.id &&
        valid(x) &&
        Number.isFinite(x.ts) &&
        x.notes.every((n) => {
          const s = n.view;
          const count = s.mode === "motion" ? clips.length : views[s.match ? "match" : s.mode]?.length;
          return (
            has(label, s.version) &&
            has(modes, s.mode) &&
            has(tones, s.tone) &&
            Number.isInteger(s.i) &&
            s.i >= 0 &&
            s.i < count
          );
        }),
    );
    const imported = items.filter((x) => x.ts > (data[x.key].ts || 0));
    for (const { key: k, mark, rev, ts, notes } of imported) {
      data[k] = restoreNotes({ mark, rev, ts, notes });
      write(k);
    }
    resetSpot();
    navigation();
    openReview();
    $("notice").textContent = imported.length + " newer reviews imported";
  } catch {
    $("notice").textContent = "Choose a Lab 11 JSON export";
  }
};
function restore() {
  const hash = new URLSearchParams(location.hash.slice(1));
  const k = hash.get("cut"),
    m = hash.get("view"),
    v = hash.get("show"),
    t = hash.get("tone");
  if (has(lineup, k)) key = k;
  if (has(modes, m)) mode = m;
  version = has(label, v) && !(mode === "motion" && v === "ref") && !(v === "prior" && !hasPrior()) ? v : "mixed";
  pass = !!changes[key] && hash.get("pass") === "1";
  compareEditor = version === "stock" || (version === "mixed" && hash.get("base") === "stock");
  if (has(tones, t)) tone = t;
  match = mode !== "motion" && (version === "ref" || hash.get("match") === "1");
  i = clamp(parseInt(hash.get("angle"), 10) || 0, 0, entries().length - 1);
  resetSpot();
  navigation();
  refresh();
}
window.addEventListener("hashchange", restore);
restore();
