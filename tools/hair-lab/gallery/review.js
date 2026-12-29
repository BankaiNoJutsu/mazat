(() => {
  const data = window.HAIR_STUDY;
  const { catalog, cuts, looks, checks, stats } = data;
  const $ = (id) => document.getElementById(id);
  const icon = (k) => '<svg aria-hidden="true"><use href="#icon-' + k + '"/></svg>';
  const swatches = {
    honey: "#cc9678",
    ink: "#393847",
    pearl: "#ece9fa",
    dusk: "linear-gradient(146deg,#82039f 23%,#e89abb 88%)",
  };

  const extra = data.details ? salon(data, icon, pause) : null;
  const startAt = extra?.angles ?? { waves: 2, pony: 8, braid: 10, bun: 15 };
  const description = {
    waves: "The loose sections sweep over both shoulders. Check the flow from the crown down to the ends.",
    pony: "The back sections gather at the nape. Compare the tie, the side view and the shape of the tail.",
    braid:
      "There’s no single braided ponytail in the library. Compare the weave with Loose Braids or the tie with Low Pony.",
    bun: "The same sections wrap around a higher tie. Check the coil from above and the sweep up from the nape.",
  };
  const tests = {
    waves: ["Gentler wave", "Only the bend changes. The ends relax while the part and cheek locks stay put."],
    pony: [
      "Higher tie",
      "Only the tie moves. The strokes along the side of the head turn toward its new position.",
    ],
    braid: [
      "Looser weave",
      "Three sections cross fewer times along the same central curve. The two ties stay in place.",
    ],
    bun: [
      "Smaller coil",
      "The coil shrinks to 82% of its original size. The part, hairline and pin stay fixed.",
    ],
  };
  if (extra) for (const k of cuts) description[k] = data.details[k].note;
  const specials = ["Part", "Crown", "High back", "Nape"];
  const shortcuts = [
    ["Front", 0],
    ["Side", 6],
    ["Back", 12],
    ["Part", 48],
    ["Crown", 49],
    ["Nape", 51],
  ];
  const [entry, angle, dye, layout, size, reference] = location.hash.slice(1).split("/");
  const key = cuts.includes(entry) ? entry : cuts[0];
  const state = {
    key,
    view: /^\d+$/.test(angle) && +angle < (extra ? 52 + 2 * data.plates.length : 52) ? +angle : startAt[key],
    tone: Object.hasOwn(looks, dye) ? dye : extra ? "studio" : "honey",
    layout: extra ? extra.layout(layout) : ["both", "stock", "study"].includes(layout) ? layout : "both",
    size: ["full", "close", "film"].includes(size) ? size : extra ? "close" : "full",
    source: extra ? "default" : reference === "pony" ? "pony" : "plaits",
  };
  const stock = () => (state.key === "braid" ? state.source : catalog[state.key].source);
  const shot = (id, k) => "shots/" + id + "-" + k + ".webp";
  const movie = () => state.size === "film";
  const expanded = () => document.body.classList.contains("expanded");
  const frames = $("frames");
  const stills = [...frames.querySelectorAll("#stock img, #study img")],
    movies = [...frames.querySelectorAll("video")];
  const [clock, follow] = movies;
  let chosenAngle = cuts.includes(entry),
    restorePair = false;
  let held = false,
    request = 0,
    loading,
    preload,
    lastKey = "",
    filmRequest = 0,
    paused = true;
  const rotation = () => (state.view >= 52 ? extra.turn(state.view) : state.view % 24);
  const stepOf = (view) => (view >= 48 && view < 52 ? (view === 48 ? 0 : 12) : rotation());
  const close = () => state.size === "close";
  function label(v) {
    if (v >= 52) return extra.label(v);
    if (v >= 48) return specials[v - 48];
    const i = v % 24;
    if (i % 6 === 0) return ["Front", "Right", "Back", "Left"][i / 6];
    return i < 12 ? "Right " + i * 15 + "°" : "Left " + (24 - i) * 15 + "°";
  }
  function getContext() {
    const tone = movie() ? "honey" : state.tone;
    const time = movie() ? Math.min(239, Math.round(filmTime() * 30)) / 30 : null;
    const origin = stock();
    const name = movie()
      ? "Motion " + time.toFixed(2) + "s"
      : state.view >= 48 && state.view < 52
        ? label(state.view)
        : (close() ? "Close" : "Full") + " · " + label(state.view);
    const target = state.key === "braid" ? " vs " + catalog[origin].title : "";
    return {
      ...state,
      tone,
      time,
      origin,
      stillTone: state.tone,
      id: [origin, movie() ? "film-" + time.toFixed(2) : state.view, tone].join("-"),
      label: name + " · " + looks[tone].name + target + (extra?.context(state) ?? ""),
    };
  }

  function button(text, kind, val) {
    const b = document.createElement("button");
    b.textContent = text;
    b.dataset[kind] = val;
    return b;
  }
  for (const [i, k] of cuts.entries()) {
    const b = button("", "cut", k);
    b.className = "cut";
    b.innerHTML =
      '<img src="thumbs/' +
      k +
      '.webp" alt=""><span><small>0' +
      (i + 1) +
      "</small><b>" +
      catalog[k].title +
      '</b></span><i aria-hidden="true"></i>';
    b.onclick = () => select(k);
    $("cuts").append(b);
    const t = button(data.details?.[k].short ?? ["Waves", "Pony", "Braid", "Bun"][i], "example", k);
    t.onclick = () => method(k);
    $("method-cuts").append(t);
  }
  for (const [k, t] of Object.entries(looks)) {
    const b = button("", "color", k);
    b.style.setProperty("--color", swatches[k]);
    b.className = "swatch";
    b.title = t.name;
    b.setAttribute("aria-label", t.name);
    b.onclick = () => {
      state.tone = k;
      render();
    };
    $("swatches").append(b);
  }
  function buildAngles(id, expandedSet = false) {
    for (const [name, v] of expandedSet
      ? [...shortcuts.slice(0, 5), ["High back", 50], shortcuts.at(-1)]
      : shortcuts) {
      const b = button(name, "angle", v);
      b.onclick = () => {
        chosenAngle = true;
        state.view = v >= 48 ? v : v + (close() ? 24 : 0);
        if (extra) state.view = extra.align(state);
        render();
      };
      $(id).append(b);
    }
  }
  buildAngles("angles");
  buildAngles("spotbar", true);
  const votes = feedback({ data, getContext, restore, icon, pause });
  const locks = data.round === "03" ? lockStudy({ data, icon, votes, pause, getContext }) : null;
  const marks = data.round === "03" ? markedViews({ data, icon, votes, pause, getContext }) : null;
  extra?.watch(render, (next) => {
    chosenAngle = true;
    Object.assign(state, next);
    render();
  });
  function setPressed(key, selected) {
    document
      .querySelectorAll("[data-" + key + "]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset[key] === String(selected)));
  }
  function updateSlider(input, value) {
    input.value = value;
    input.style.setProperty("--v", (100 * value) / Number(input.max) + "%");
  }
  function render() {
    $("warning").hidden = true;
    const { key, view, tone, size } = state;
    const visible = extra?.update(state) ?? state.layout;
    const index = cuts.indexOf(key);
    $("name").textContent = catalog[key].title;
    $("index").textContent = "0" + (index + 1) + " / 04";
    $("description").textContent = description[key];
    $("variant").querySelector("span").textContent = extra
      ? "Compare 3 edits"
      : "See the " + tests[key][0].toLowerCase();
    $("reference").hidden = key !== "braid";
    $("source").value = state.source;
    $("stockname").textContent = key === "braid" ? catalog[stock()].title : "";
    $("colorname").textContent = looks[tone].name;
    $("advance").querySelector("span").textContent =
      index === 3 ? "Review all notes" : "Next · " + catalog[cuts[index + 1]].title;
    $("orientation").textContent = label(view);
    $("degrees").setAttribute("aria-valuetext", label(view));
    updateSlider($("degrees"), stepOf(view));
    setPressed("cut", key);
    setPressed("color", tone);
    setPressed("size", size);
    setPressed(
      "angle",
      view >= 52 ? extra.shortcut(view) : view >= 48 ? view : rotation() === 18 ? 6 : rotation(),
    );
    setPressed("mode", visible);
    $("spotbar").hidden = !expanded() || movie();
    $("still").hidden = $("turn").hidden = movie();
    $("movie").hidden = $("playback").hidden = !movie();
    $("hint").textContent = movie()
      ? "Same motion · Honey"
      : ["all", "refs"].includes(visible)
        ? view >= 52
          ? "Matched angle"
          : "Nearest reference"
        : "Drag to turn";
    $("hold").hidden = movie() || !["study", "stock"].includes(visible);
    $("work").dataset.layout = visible;
    marks?.render(visible);
    frames.classList.toggle("film", movie());
    frames.setAttribute(
      "aria-label",
      movie() ? "Play or pause the moving comparison" : "Drag or use the arrow keys to turn the hair",
    );
    const hash = [key, view, tone, state.layout, size, state.source].join("/");
    try {
      history.replaceState(null, "", "#" + hash);
    } catch {}
    const toneId = movie() ? "honey" : tone;
    const ids = ["stock-" + stock() + "-" + toneId, "study-" + key + "-" + toneId];
    if (movie()) showMotion(ids);
    else {
      if (lastKey) {
        pause();
        lastKey = "";
        pendingSeek = null;
        filmRequest++;
        mediaLoad?.abort();
      }
      showStills(ids, view);
    }
    votes.render();
  }

  // Decode the matched pair before switching. Fast scrubbing across a
  // slow connection must never put different camera angles side by side.
  const cache = new Map();
  function ready(url) {
    if (!cache.has(url)) {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      const loaded = img.decode
        ? img.decode()
        : new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
          });
      cache.set(
        url,
        loaded.then(() => img),
      );
      if (cache.size > 28) cache.delete(cache.keys().next().value);
    }
    return cache.get(url);
  }
  function warning(text) {
    $("warning").textContent = text;
    $("warning").hidden = false;
  }
  async function showStills(ids, v) {
    const ticket = ++request;
    clearTimeout(loading);
    clearTimeout(preload);
    loading = setTimeout(() => {
      $("waiting").hidden = false;
    }, 330);
    for (const m of movies) m.hidden = true;
    for (const img of stills) img.hidden = false;
    const files = ids.map((id) => shot(id, v));
    const photo = extra?.photo(state);
    if (photo) files.push(photo);
    try {
      const imgs = await Promise.all(files.map(ready));
      if (ticket !== request) return;
      if (photo) extra.display(state, imgs[2]);
      for (const [i, img] of imgs.slice(0, 2).entries()) {
        // Keep rendered markup and cached image bytes together, including
        // on file URLs and Safari when the user reverses a drag.
        const node = stills[i];
        node.src = img.src;
        node.alt =
          (i ? "Experiment · " + catalog[state.key].title : "Current · " + catalog[stock()].title) +
          " · " +
          label(v) +
          " · " +
          looks[state.tone].name;
      }
      if (v < 48 && !navigator.connection?.saveData)
        preload = setTimeout(() => {
          if (request !== ticket) return;
          for (const delta of [-1, 1, -2, 2])
            for (const id of ids) {
              const nearby = shot(id, ((v + 24 + delta) % 24) + (v >= 24 ? 24 : 0));
              ready(nearby).catch(() => cache.delete(nearby));
            }
        }, 150);
    } catch {
      if (ticket === request) {
        files.forEach((p) => cache.delete(p));
        warning("Couldn’t load that view. Try selecting it again.");
      }
    } finally {
      if (ticket === request) {
        clearTimeout(loading);
        $("waiting").hidden = true;
      }
    }
  }
  function select(next) {
    const automatic = !chosenAngle && (extra || state.size === "full");
    state.key = next;
    if (automatic) state.view = extra ? extra.changeSize(startAt[next], close()) : startAt[next];
    render();
  }
  function turn(step) {
    if (movie()) {
      pause();
      seek((filmTime() + 8 + step * 0.1) % 8);
      return;
    }
    chosenAngle = true;
    const old = stepOf(state.view);
    state.view = ((old + step + 240) % 24) + (close() ? 24 : 0);
    render();
  }
  function restore(n) {
    chosenAngle = true;
    Object.assign(state, {
      key: n.key,
      tone: n.stillTone ?? n.tone,
      size: n.size,
      view: n.view,
      source: n.source,
      layout: n.layout,
    });
    render();
    if (n.section && locks) {
      locks.open(n.section);
      return;
    }
    if (n.spot && marks) {
      marks.open(n);
      return;
    }
    if (movie() && n.time != null) {
      pause();
      // Setting currentTime before metadata is ready sets the start position.
      seek(n.time);
    }
  }
  $("source").onchange = () => {
    state.source = $("source").value;
    render();
  };
  $("advance").onclick = () => {
    const next = cuts[cuts.indexOf(state.key) + 1];
    if (!next) return votes.show();
    select(next);
    if (matchMedia("(max-width:940px)").matches) $("cuts").scrollIntoView({ block: "start" });
  };
  $("prev").onclick = () => turn(-1);
  $("next").onclick = () => turn(1);
  $("degrees").oninput = (e) => {
    chosenAngle = true;
    state.view = Number(e.target.value) + (close() ? 24 : 0);
    render();
  };
  for (const b of document.querySelectorAll("[data-mode]"))
    b.onclick = () => {
      state.layout = b.dataset.mode;
      if (extra) state.view = extra.align(state);
      render();
    };
  for (const b of document.querySelectorAll("[data-size]"))
    b.onclick = () => {
      const next = b.dataset.size;
      if (next !== "film")
        state.view =
          state.view >= 52
            ? extra.changeSize(state.view, next === "close")
            : stepOf(state.view) + (next === "close" ? 24 : 0);
      state.size = next;
      render();
    };
  function expand() {
    const on = document.body.classList.toggle("expanded");
    // Paired portraits are each less than half a phone screen wide.
    // Give a still the whole screen on entry, then restore the pair on exit.
    if (on) {
      restorePair = state.layout === "both" && !movie() && matchMedia("(max-width:640px)").matches;
      if (restorePair) state.layout = "study";
    } else if (restorePair) {
      state.layout = "both";
      restorePair = false;
    }
    render();
    $("enlarge").title = on ? "Exit expanded view" : "Expand comparison";
    $("enlarge").setAttribute("aria-label", $("enlarge").title);
    $("enlarge").innerHTML = icon(on ? "close" : "expand");
    for (const k of [document.querySelector("header"), $("cuts"), $("options")]) k.inert = on;
  }
  $("enlarge").onclick = expand;
  function hold(active) {
    if (movie() || !["study", "stock"].includes(state.layout)) return;
    held = active;
    $("work").dataset.layout = active ? (state.layout === "stock" ? "study" : "stock") : state.layout;
    $("hold").textContent = active ? "Release to return" : "Hold to compare";
  }
  const compare = $("hold");
  compare.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    compare.setPointerCapture(e.pointerId);
    hold(true);
  });
  for (const type of ["lostpointercapture", "pointercancel", "pointerup"])
    compare.addEventListener(type, () => hold(false));
  compare.addEventListener("contextmenu", (e) => e.preventDefault());
  let drag;
  frames.addEventListener("pointerdown", (e) => {
    if (movie() || e.button || e.target.closest("button") || !e.isPrimary) return;
    frames.setPointerCapture(e.pointerId);
    frames.classList.add("drag");
    drag = { x: e.clientX, step: 0 };
  });
  frames.addEventListener("pointermove", (e) => {
    if (!drag || !frames.hasPointerCapture(e.pointerId)) return;
    const shift = Math.max(12, Math.min(33, frames.clientWidth / 24));
    const next = Math.round((drag.x - e.clientX) / shift);
    if (drag.step !== next) {
      turn(next - drag.step);
      drag.step = next;
    }
  });
  frames.addEventListener("lostpointercapture", () => {
    drag = null;
    frames.classList.remove("drag");
  });
  frames.addEventListener("click", (e) => {
    if (movie() && !e.target.closest("button")) toggle();
  });
  addEventListener("keydown", (e) => {
    if (
      document.querySelector("dialog[open]") ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.target.matches("textarea,input,select")
    )
      return;
    const key = e.key;
    if (key === "Escape" && expanded()) {
      expand();
      return;
    }
    if (key === "ArrowLeft" || key === "ArrowRight") {
      turn(key === "ArrowLeft" ? -1 : 1);
      e.preventDefault();
    }
    if (key === " " && !e.target.closest("button") && !e.repeat) {
      movie() ? toggle() : hold(true);
      e.preventDefault();
    }
    if (!expanded() && /^[1-4]$/.test(key)) select(cuts[+key - 1]);
  });
  addEventListener("keyup", (e) => {
    if (e.key === " " && held) hold(false);
  });
  addEventListener("blur", () => {
    if (held) hold(false);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pause();
      votes.render();
    }
  });

  // Both silent films start on the same animation frame. A shared
  // scrubber makes studying the join during quick turns repeatable.
  let timer,
    pendingSeek = null;
  const filmTime = () => pendingSeek ?? clock.currentTime;
  // Some static hosts return the entire MP4 on every byte-range request.
  // Each clip is short. Fetch it once on demand and use a seekable local
  // Blob so both decoders can reach the exact frame on those hosts too.
  const streams = new Map();
  let mediaLoad,
    directVideo = location.protocol === "file:";
  function movieURL(id) {
    const path = "motion/" + id + ".mp4";
    if (directVideo) return path;
    if (!streams.has(path)) {
      const request = fetch(path)
        .then((response) => {
          if (!response.ok) throw Error("Video unavailable");
          return response.blob();
        })
        .then((blob) => URL.createObjectURL(blob))
        .catch((error) => {
          streams.delete(path);
          throw error;
        });
      // At most eight short clips. The browser releases the blob URLs
      // when navigating away, including after a back/forward cache entry.
      streams.set(path, request);
    }
    return streams.get(path);
  }
  async function openClip(video, id, url, signal) {
    const open = (src) =>
      new Promise((resolve, reject) => {
        const finish = () => {
          video.onloadedmetadata = null;
          video.onerror = null;
          signal.removeEventListener("abort", cancel);
        };
        const cancel = () => {
          finish();
          reject(Error("Movie changed"));
        };
        signal.addEventListener("abort", cancel, { once: true });
        video.onloadedmetadata = () => {
          finish();
          resolve();
        };
        video.onerror = () => {
          finish();
          reject(Error("Unsupported media source"));
        };
        video.preload = "auto";
        video.src = src;
        video.load();
      });
    try {
      await open(url);
    } catch (error) {
      if (signal.aborted || !url.startsWith("blob:")) throw error;
      // WebKit builds that delegate playback to a native player may
      // require an HTTP source. Retry this clip and remember its preference.
      directVideo = true;
      await open("motion/" + id + ".mp4");
    }
  }
  function setPlaying(playing) {
    paused = !playing;
    $("toggle").setAttribute("aria-label", playing ? "Pause motion" : "Play motion");
    $("toggle").innerHTML = icon(playing ? "pause" : "play");
  }
  function pause() {
    cancelAnimationFrame(timer);
    movies.forEach((v) => v.pause());
    setPlaying(false);
  }
  function readClock() {
    const t = filmTime();
    updateSlider($("scrub"), t);
    $("clock").textContent = t.toFixed(2) + " / 8 s";
  }
  const tick = () => {
    if (paused || !movie()) return;
    if (
      clock.readyState >= 2 &&
      follow.readyState >= 2 &&
      !follow.seeking &&
      Math.abs(follow.currentTime - clock.currentTime) > 0.099
    )
      follow.currentTime = clock.currentTime;
    readClock();
    votes.playhead();
    timer = requestAnimationFrame(tick);
  };
  async function play() {
    const rev = filmRequest;
    setPlaying(true);
    if (pendingSeek != null) return;
    try {
      await Promise.all(movies.map((v) => v.play()));
      if (rev !== filmRequest || paused) return;
      cancelAnimationFrame(timer);
      tick();
    } catch {
      if (rev !== filmRequest || paused) return;
      pause();
      warning("Tap Play to start both views.");
    }
  }
  function toggle() {
    $("warning").hidden = true;
    if (!lastKey && movie()) {
      render();
      return;
    }
    if (paused) play();
    else {
      pause();
      votes.render();
    }
  }
  function seek(t) {
    if (pendingSeek != null) pendingSeek = t;
    else
      for (const v of movies) {
        const target = Math.min(239 / 30, t);
        // On a freshly opened movie a native WebKit player can report
        // seeked at zero while showing the first frame. Retry just once.
        const revision = filmRequest;
        v.onseeked = () => {
          if (v.seeking) return;
          v.onseeked = null;
          if (paused && revision === filmRequest && Math.abs(v.currentTime - target) > 0.04)
            v.currentTime = target;
        };
        v.currentTime = target;
      }
    readClock();
    votes.render();
  }
  $("toggle").onclick = toggle;
  $("scrub").oninput = (e) => {
    pause();
    seek(+e.target.value);
  };
  $("rate").onclick = () => {
    const v = clock.playbackRate === 1 ? 0.5 : 1;
    for (const m of movies) m.playbackRate = v;
    $("rate").setAttribute("aria-pressed", v === 0.5);
  };
  async function showMotion(ids) {
    const k = ids.join(".");
    if (k === lastKey) return;
    lastKey = k;
    request++;
    const ticket = ++filmRequest;
    mediaLoad?.abort();
    mediaLoad = new AbortController();
    pause();
    pendingSeek = 0;
    setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
    clearTimeout(loading);
    clearTimeout(preload);
    $("waiting").hidden = true;
    loading = setTimeout(() => {
      $("waiting").hidden = false;
    }, 330);
    for (const [i, v] of movies.entries()) {
      stills[i].hidden = true;
      v.hidden = false;
      v.loop = true;
      v.muted = true;
      v.playsInline = true;
      v.defaultPlaybackRate = $("rate").getAttribute("aria-pressed") === "true" ? 0.5 : 1;
      v.poster = shot(ids[i], 10);
      v.onseeked = null;
      v.removeAttribute("src");
      v.load();
    }
    readClock();
    try {
      const urls = await Promise.all(ids.map(movieURL));
      if (ticket !== filmRequest) return;
      await Promise.all(movies.map((v, i) => openClip(v, ids[i], urls[i], mediaLoad.signal)));
      if (ticket !== filmRequest) return;
      const frame = pendingSeek;
      pendingSeek = null;
      if (frame > 0) seek(frame);
      if (!paused) play();
    } catch {
      if (ticket !== filmRequest) return;
      lastKey = "";
      pendingSeek = null;
      pause();
      warning("Couldn’t load the comparison. Tap Play to retry.");
    } finally {
      if (ticket === filmRequest) {
        clearTimeout(loading);
        $("waiting").hidden = true;
      }
    }
  }
  function method(key) {
    setPressed("example", key);
    const ref = key === "braid" ? state.source : catalog[key].source;
    $("testname").textContent = catalog[key].title;
    if (extra) extra.method(key, label);
    else {
      $("change").textContent = tests[key][0];
      $("edittext").textContent = tests[key][1];
      for (const [id, prefix] of [
        ["recipe", "study"],
        ["edit", "option"],
      ]) {
        const el = $(id);
        el.src = "method/" + prefix + "-" + key + ".webp";
        el.alt = catalog[key].title + " · " + (id === "recipe" ? "Experiment" : tests[key][0]);
      }
    }
    $("counts").replaceChildren();
    for (const [k, id] of [
      ["Current · " + catalog[ref].title, "stock-" + ref],
      ["Experiment", "study-" + key],
    ]) {
      const r = stats[id];
      const row = document.createElement("div");
      row.className = "pair";
      const title = document.createElement("span");
      title.textContent = k;
      const metric = document.createElement("span");
      metric.textContent = r.triangles.toLocaleString("en-US") + " tris · " + r.chains + " springs";
      row.append(title, metric);
      $("counts").append(row);
    }
    $("checks").replaceChildren();
    for (const [code, name] of Object.entries(checks)) {
      const f = document.createElement("figure");
      const image = document.createElement("img");
      image.src = "method/" + key + "-" + code + ".webp";
      image.alt = name;
      const cap = document.createElement("figcaption");
      cap.textContent = name;
      f.append(image, cap);
      $("checks").append(f);
    }
    extra?.wardrobe(key);
  }
  $("about").onclick = $("variant").onclick = () => {
    pause();
    votes.render();
    method(state.key);
    $("method").showModal();
    $("method").scrollTop = 0;
  };
  for (const c of document.querySelectorAll("[data-close]")) c.onclick = () => c.closest("dialog").close();
  for (const d of document.querySelectorAll("dialog"))
    d.addEventListener("click", (e) => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    });
  render();
})();
