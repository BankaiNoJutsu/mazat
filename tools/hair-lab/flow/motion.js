(() => {
  const $ = (id) => document.getElementById(id);
  const video = document.querySelector("video"),
    strip = $("strip"),
    screen = $("screen"),
    slider = $("scrub");
  const controls = [...document.querySelectorAll("#transport button, #transport input"), $("peak")];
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
  const clips = new Map(),
    rates = [1, 0.5, 0.25];
  let generation = 0,
    frame = 27,
    key,
    angle,
    bookmark,
    rate = 0,
    raf;
  const clamp = (n) => Math.max(0, Math.min(119, n));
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
    $("instruction").textContent =
      lane === "both" ? "Tap either side to enlarge." : "Hold on the hair to compare. Tap to show both.";
    $("both").hidden = lane === "both";
    selected(".legend button", "show", lane);
    $("zoomL").setAttribute("aria-label", lane === "both" ? "Enlarge Lab 05" : "Show both");
    $("zoomR").setAttribute("aria-label", lane === "both" ? "Enlarge Flow" : "Show both");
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
    $("mirror").hidden = true;
  }
  strip.addEventListener("pointerdown", (e) => {
    cancelPeek();
    if (screen.dataset.view === "both" || !e.isPrimary || e.button !== 0) return;
    start = [e.clientX, e.clientY];
    hold = setTimeout(() => {
      const lane = screen.dataset.view === "cel" ? "flow" : "cel";
      screen.dataset.peek = lane;
      $("mirror").textContent = lane === "cel" ? "Lab 05" : "Flow";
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
  $("zoomL").onclick = () => view(screen.dataset.view === "both" ? "cel" : "both");
  $("zoomR").onclick = () => view(screen.dataset.view === "both" ? "flow" : "both");
  const actual = () => clamp(Math.floor(video.currentTime * 30 + 0.001));
  function stamp(n) {
    frame = clamp(n);
    slider.value = String(frame);
    slider.setAttribute("aria-valuetext", "Frame " + frame + " of 119");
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
      title + ", " + (v === "join" ? "close detail" : v) + ", Lab 05 on the left and Flow on the right";
    const movie = slug + ".mp4";
    function still() {
      if (token !== generation) return;
      state("poster");
      stamp(poster[k][v]);
      save();
      $("message").textContent = "Showing the key pose. Select the angle again to retry video.";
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
    const view = ["back", "side", "join"].includes(v) ? v : cut === "tails" ? "back" : "side";
    select(
      cut,
      view,
      /^\d{1,3}$/.test(i) ? clamp(Number(i)) : poster[cut][view],
      ["cel", "flow"].includes(lane) ? lane : "both",
    );
  }
  for (const el of document.querySelectorAll("#cuts button, #angles button")) {
    el.onclick = () => {
      const k = el.parentElement.id === "cuts" ? el.dataset.id : key;
      const v = el.parentElement.id === "angles" ? el.dataset.id : angle;
      if (k === key && v === angle && strip.dataset.state === "ready") return;
      tick();
      const wasPlaying = !video.paused || !!bookmark?.resume;
      select(k, v, frame, screen.dataset.view, wasPlaying);
    };
  }
  video.onplay = video.onpause = playing;
  $("prev").onclick = () => seek(frame ? frame - 1 : 119);
  $("next").onclick = () => seek((frame + 1) % 120);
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
