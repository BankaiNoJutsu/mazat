(() => {
  const $ = (id) => document.getElementById(id);
  const video = document.querySelector("video"),
    strip = $("strip"),
    screen = $("screen"),
    slider = $("scrub");
  const controls = [...document.querySelectorAll("#transport button, #transport input"), $("peak")];
  const actions = window.mazatStride;
  const [left, right] = actions ? ["flow", "stride"] : ["cel", "flow"];
  const names = { cel: "Lab 05", flow: "Flow", stride: "Stride" };
  const entry = (k, v) => actions?.find((s) => s.key === k && s.view === v);
  const bars = [];
  if (actions) {
    document.body.classList.add("actions");
    const views = $("angles");
    views.setAttribute("aria-label", "Movement");
    views.replaceChildren(
      ...actions
        .filter((row) => row.key === "tails")
        .map((s) => {
          const button = document.createElement("button");
          button.dataset.id = s.view;
          button.textContent = s.label;
          return button;
        }),
    );
    for (const [i, button] of [...document.querySelectorAll(".legend button:not(#both)")].entries()) {
      const side = i ? right : left;
      button.dataset.show = side;
      button.firstChild.textContent = names[side] + " ";
      button.setAttribute("aria-label", "Enlarge " + names[side]);
    }
    // Bars are a count of affected frames, never an estimate of the
    // exposed area. Each button goes directly to the next crossing.
    const details = document.createElement("details");
    details.id = "diagnostic";
    const summary = document.createElement("summary");
    summary.textContent = "Check for clipping";
    details.append(summary);
    for (const side of [left, right]) {
      const jump = document.createElement("button"),
        track = document.createElement("span"),
        amount = document.createElement("span");
      const name = document.createElement("strong");
      name.textContent = names[side];
      jump.append(name, track, amount);
      details.append(jump);
      bars.push({ jump, track, amount, side });
    }
    const info = document.createElement("p");
    info.textContent =
      "Orange marks frames where the long locks intersect the body or outfit, including hidden areas. Tap a row to jump to the next mark.";
    details.append(info);
    $("instruction").after(details);
  }
  function mark(sample) {
    if (!sample) return;
    bars.forEach(({ jump, track, amount, side }, i) => {
      const band = sample.bands[i];
      const hits = band.split("1").length - 1;
      amount.textContent = hits + " / " + sample.count;
      jump.disabled = !hits;
      jump.setAttribute(
        "aria-label",
        names[side] +
          ", " +
          hits +
          " of " +
          sample.count +
          " frames with crossings" +
          (hits ? ". Next crossing" : ""),
      );
      jump.onclick = () => {
        if (strip.dataset.state !== "ready") return;
        const after = band.indexOf("1", frame + 1);
        seek(after === -1 ? band.indexOf("1") : after);
      };
      const colors = [...band].map(
        (v, j) =>
          (v === "1" ? "#ffa475" : "#383943") +
          " " +
          (100 * j) / band.length +
          "% " +
          (100 * (j + 1)) / band.length +
          "%",
      );
      track.style.backgroundImage = "linear-gradient(90deg," + colors.join(",") + ")";
    });
  }
  const poster = { tails: { back: 27, side: 64, join: 64 }, layers: { back: 64, side: 27, join: 26 } };
  const text = {
    tails: {
      back: "Watch the left pigtail bend just below its tie at the first turn.",
      side: "Follow the gap between the hanging locks and the upper arm.",
      join: "Watch the short, lighter lock emerge halfway down the tail. Its root is narrower and takes color from the lock underneath.",
    },
    layers: {
      back: "Compare how the long outer locks settle as the head turns back.",
      side: "Follow the curve from the ear past the shoulder to the pale tip.",
      join: "Watch the change of direction below the ear. Flow spreads the turn over a longer stretch of hair.",
    },
  };
  if (actions)
    for (const s of actions) {
      poster[s.key][s.view] = s.frame;
      text[s.key][s.view] = s.hint;
    }
  const clips = new Map(),
    rates = [1, 0.5, 0.25];
  let generation = 0,
    frame = 27,
    key,
    angle,
    bookmark,
    rate = 0,
    raf;
  const clamp = (n) => Math.max(0, Math.min(Number(slider.max), n));
  const link = () => "#" + [key, angle, frame, screen.dataset.view].join("/");
  function save() {
    if (location.hash === link()) return;
    try {
      history.replaceState(null, "", link());
    } catch {}
  }
  function selected(sel, attr, value) {
    for (const el of document.querySelectorAll(sel))
      el.setAttribute("aria-pressed", String(el.dataset[attr] === value));
  }
  function view(lane) {
    cancelPeek();
    screen.dataset.view = lane;
    screen.dataset.zoom = lane === right ? "right" : lane === left ? "left" : "both";
    $("instruction").textContent =
      lane === "both" ? "Tap either side to enlarge." : "Hold on the hair to compare. Tap to show both.";
    $("both").hidden = lane === "both";
    selected(".legend button", "show", lane);
    $("zoomL").setAttribute("aria-label", lane === "both" ? "Enlarge " + names[left] : "Show both");
    $("zoomR").setAttribute("aria-label", lane === "both" ? "Enlarge " + names[right] : "Show both");
    save();
  }
  for (const el of document.querySelectorAll(".legend button"))
    el.onclick = () => view(screen.dataset.view === el.dataset.show ? "both" : el.dataset.show);
  // Peek at the other half of the same frame. A vertical pan or pinch
  // belongs to the browser, and releasing a long press must not zoom out.
  let hold, start;
  function cancelPeek() {
    clearTimeout(hold);
    start = null;
    delete screen.dataset.peek;
    delete screen.dataset.compare;
    $("mirror").hidden = true;
  }
  strip.addEventListener("pointerdown", (e) => {
    cancelPeek();
    if (screen.dataset.view === "both" || !e.isPrimary || e.button !== 0) return;
    start = [e.clientX, e.clientY];
    hold = setTimeout(() => {
      const lane = screen.dataset.view === left ? right : left;
      screen.dataset.compare = lane === left ? "left" : "right";
      screen.dataset.peek = lane;
      $("mirror").textContent = names[lane];
      $("mirror").hidden = false;
    }, 180);
  });
  strip.addEventListener("pointermove", (e) => {
    if (start && !screen.dataset.peek && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 14)
      cancelPeek();
  });
  document.addEventListener("pointerup", () => {
    if (screen.dataset.peek) {
      const ignore = (e) => {
        if (strip.contains(e.target)) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      };
      strip.addEventListener("click", ignore, { once: true, capture: true });
      setTimeout(() => strip.removeEventListener("click", ignore, true), 110);
    }
    cancelPeek();
  });
  document.addEventListener("pointercancel", cancelPeek);
  window.addEventListener("blur", cancelPeek);
  strip.oncontextmenu = (e) => e.preventDefault();
  $("zoomL").onclick = () => view(screen.dataset.view === "both" ? left : "both");
  $("zoomR").onclick = () => view(screen.dataset.view === "both" ? right : "both");
  const actual = () => clamp(Math.floor(video.currentTime * 30 + 0.001));
  function stamp(n) {
    frame = clamp(n);
    slider.value = String(frame);
    if (bars.length)
      $("diagnostic").style.setProperty("--cursor", ((frame + 0.5) / (Number(slider.max) + 1)) * 100 + "%");
    slider.setAttribute("aria-valuetext", "Frame " + frame + " of " + slider.max);
    $("time").textContent = (frame / 30).toFixed(2) + " s";
  }
  function tick() {
    if (!bookmark && !video.seeking && strip.dataset.state === "ready") stamp(actual());
  }
  function update() {
    tick();
    if (!video.paused) raf = requestAnimationFrame(update);
  }
  function playing() {
    cancelAnimationFrame(raf);
    const pause = video.paused;
    $("play").setAttribute("aria-label", pause ? "Play" : "Pause");
    $("play")
      .querySelector("use")
      .setAttribute("href", pause ? "#i-play" : "#i-pause");
    if (pause) {
      tick();
      save();
    } else update();
  }
  function play() {
    video.play().catch(() => playing());
  }
  function toggle() {
    if (video.paused) play();
    else video.pause();
  }
  function state(name) {
    strip.dataset.state = name;
    for (const o of controls) o.disabled = name !== "ready";
  }
  function seek(n, resume = false) {
    video.pause();
    stamp(n);
    save();
    bookmark = { target: frame, retries: 0, resume };
    video.currentTime = (frame + 0.15) / 30;
  }
  function landed() {
    if (video.seeking || !bookmark) return;
    const { target, resume } = bookmark;
    // A new WebKit decoder may first land on the first keyframe.
    if (actual() !== target && bookmark.retries++ < 2) {
      video.currentTime = (target + 0.45) / 30;
      return;
    }
    bookmark = null;
    state("ready");
    tick();
    save();
    if (resume && !document.hidden) play();
  }
  async function media(path) {
    if (location.protocol === "file:") return path;
    // Fetch only visited angles. Seek against local bytes even on a host
    // that replies with the complete clip for every byte range request.
    if (!clips.has(path))
      clips.set(
        path,
        fetch(path)
          .then((r) => {
            if (!r.ok) throw Error("Missing motion strip");
            return r.blob();
          })
          .then((data) => URL.createObjectURL(data))
          .catch((e) => {
            clips.delete(path);
            throw e;
          }),
      );
    return clips.get(path);
  }
  async function select(k, v, n, lane, resume = false, direct = false) {
    const token = ++generation;
    state("busy");
    video.pause();
    bookmark = null;
    video.onloadeddata = video.onerror = video.onseeked = null;
    video.removeAttribute("src");
    video.load();
    key = k;
    angle = v;
    const sample = entry(k, v);
    slider.max = String(sample ? sample.count - 1 : 119);
    mark(sample);
    stamp(n);
    view(lane);
    const title = k === "tails" ? "High Pigtails" : "Long Layers";
    $("hint").textContent = text[k][v];
    $("lab").href =
      "https://hair-studio-05.mazat-study-b0464cbd2e864a.pages.dev/#" +
      k +
      "/cel/inlay/close/" +
      (v === "back" ? 4 : 2);
    selected("#cuts button", "id", key);
    selected("#angles button", "id", angle);
    $("message").textContent = "";
    $("manual").hidden = true;
    const slug = k + "-" + v;
    $("cover").src = slug + ".jpg";
    $("cover").alt =
      title +
      ", " +
      (v === "join" ? "close detail" : v) +
      ", " +
      names[left] +
      " on the left and " +
      names[right] +
      " on the right";
    const movie = slug + ".mp4";
    function still() {
      if (token !== generation) return;
      state("poster");
      stamp(poster[k][v]);
      save();
      $("message").textContent = "Showing the key pose. Tap the selected tab to retry video.";
    }
    let src = movie;
    if (!direct)
      try {
        src = await media(movie);
      } catch {
        src = movie;
      }
    if (token !== generation) return;
    video.onerror = () => {
      if (token !== generation) return;
      if (src.startsWith("blob:")) select(k, v, n, lane, resume, true);
      else still();
    };
    video.onseeked = landed;
    video.onloadeddata = () => {
      if (token !== generation) return;
      video.onloadeddata = null;
      video.playbackRate = rates[rate];
      seek(frame, resume);
    };
    video.muted = true;
    video.src = src;
    video.load();
  }
  function navigate() {
    const [k, v, i, lane] = location.hash.slice(1).split("/");
    const cut = k === "layers" ? "layers" : "tails";
    const view = actions
      ? entry(cut, v)
        ? v
        : "run"
      : ["back", "side", "join"].includes(v)
        ? v
        : cut === "tails"
          ? "back"
          : "side";
    select(
      cut,
      view,
      /^\d{1,3}$/.test(i) ? Number(i) : poster[cut][view],
      [left, right].includes(lane) ? lane : "both",
    );
  }
  for (const el of document.querySelectorAll("#cuts button, #angles button")) {
    el.onclick = () => {
      const k = el.parentElement.id === "cuts" ? el.dataset.id : key;
      const v = el.parentElement.id === "angles" ? el.dataset.id : angle;
      if (k === key && v === angle && strip.dataset.state === "ready") return;
      tick();
      const wasPlaying = !video.paused || !!bookmark?.resume;
      const retain =
        !actions || v === angle || (["side", "run"].includes(angle) && ["side", "run"].includes(v));
      select(k, v, retain ? frame : poster[k][v], screen.dataset.view, wasPlaying);
    };
  }
  video.onplay = video.onpause = playing;
  $("prev").onclick = () => seek(frame ? frame - 1 : Number(slider.max));
  $("next").onclick = () => seek((frame + 1) % (Number(slider.max) + 1));
  $("peak").onclick = () => seek(poster[key][angle]);
  $("play").onclick = toggle;
  $("speed").onclick = () => {
    rate = (rate + 1) % rates.length;
    video.playbackRate = rates[rate];
    $("speed").textContent = rates[rate] + "×";
  };
  slider.oninput = () => seek(Number(slider.value));
  let timer;
  $("copy").onclick = async () => {
    video.pause();
    tick();
    save();
    const url = location.href.split("#")[0] + link();
    clearTimeout(timer);
    $("manual").hidden = true;
    try {
      await navigator.clipboard.writeText(url);
      $("message").textContent = "Frame link copied.";
      timer = setTimeout(() => {
        if ($("message").textContent === "Frame link copied.") $("message").textContent = "";
      }, 1900);
    } catch {
      $("message").textContent = "Copy this link to share the paused frame.";
      $("manual").hidden = false;
      $("manual").value = url;
      $("manual").select();
    }
  };
  document.addEventListener("keydown", (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.closest("button,input,a") ||
      strip.dataset.state !== "ready"
    )
      return;
    if (e.code === "Space") {
      e.preventDefault();
      toggle();
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      seek(frame + (e.key === "ArrowLeft" ? -1 : 1));
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) video.pause();
  });
  window.addEventListener("hashchange", navigate);
  navigate();
})();
