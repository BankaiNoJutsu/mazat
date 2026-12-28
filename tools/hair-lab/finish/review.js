(() => {
  const { cuts, dyes, samples, labels, title, planes, cel, layer, timeline, code, focus } = window.FINISHES;
  const first = planes ? samples[2] : samples[1];
  const ref = "ref",
    items = [...samples, ref],
    types = focus ? ["close", "full"] : ["close", "full", "film"],
    keys = Object.keys(cuts);
  const names = Object.fromEntries([...samples.map((kind, i) => [kind, labels[i]]), ["ref", "Reference"]]);
  const frames = timeline ? timeline[keys[0]].reduce((total, scene) => total + scene.count, 0) : 120;
  const changes = timeline
    ? {
        curve: [
          "Cheek curl",
          "Follow the short curl around the cheek. During the jump, watch where the red lining reappears at the nape.",
        ],
        shag: [
          "Temple sweep",
          "Try Right. The pointed lock above the ear casts one shadow across three smaller locks.",
        ],
        layers: [
          "Shoulder turn",
          "Look behind the ear as the lengths lift. In the kick and punch, the tips can still catch the arm.",
        ],
        tails: [
          "Tail curl",
          "Watch the fold under the tie as the tails swing. A few tips can still cross the arm in fast moves.",
        ],
      }
    : layer
      ? {
          curve: ["Cheek curl", "Follow the lower curl as it tucks behind the short lock at the cheek."],
          shag: ["Nape sweep", "Try Back. Follow the diagonal sweep across the shorter layers."],
          layers: ["Fringe", "Look at the pale sweep above the eye and the two locks underneath."],
          tails: ["Cheek wing", "Check the shadow where the cheek locks curl in toward the eye."],
        }
      : cel
        ? {
            curve: ["Cheek crescent", "Follow the slim tip around the cheek. Try Honey to check the edges."],
            shag: ["Brow sweep", "Look at the split over the nose and the shadows beneath the temple locks."],
            layers: ["Cheek curl", "Compare the split at eye level and the shadow below the chin."],
            tails: ["Cheek wing", "Check where the pink locks separate and curl back toward the eye."],
          }
        : {
            curve: [
              "Cheek crescent",
              "Follow the tapered cheek locks and the slim red lining in the back view.",
            ],
            shag: [
              "Brow sweep",
              "Look at the open space over the ear and where the short layers meet at the nape.",
            ],
            layers: ["Cheek curl", "Check the twist below the jaw and the offset part under the loop."],
            tails: ["Tail sweep", "Look for the new wisps by the ears and the fine tips at the nape."],
          };
  if (focus) Object.assign(changes, focus.details);
  const views = ["Front", "Turn", "Right", "Left", "Back", "Crown", "High back"];
  const tint = {
    curve: "linear-gradient(130deg,#474659 55%,#e53d6d 55%)",
    shag: "linear-gradient(130deg,#244154 55%,#93dcec 55%)",
    layers: "linear-gradient(130deg,#c7bfeb 55%,white 55%)",
    tails: "linear-gradient(130deg,#ffabbc 55%,#7ceed5 55%)",
  };
  const palette = {
    ink: "#262533",
    pearl: "#ebe6f7",
    honey: "#d99d80",
    dusk: "linear-gradient(135deg,#4a109c,#da729d)",
  };
  const $ = (id) => document.getElementById(id),
    q = (s) => document.querySelector(s),
    phone = matchMedia("(max-width:899px)");
  if (planes) {
    document.title = "Mazat · " + title;
    $("title").textContent = timeline
      ? "Layers in motion"
      : layer
        ? "Where locks overlap"
        : cel
          ? "Shaping the shadows"
          : "Sculpted locks";
    $("guide").textContent = timeline
      ? "Check the shadow under each lock. In Motion, choose a move to pause on the same frame across all three versions."
      : layer
        ? "Lab 05 and Layered share the same cut and lighting. Open Layers to lift the top lock and see the paint beneath it."
        : cel
          ? "Compare Lab 04 and Cel on the same hair. Try Lock detail to see where the tips split."
          : "Compare the cut, the part and the flow of each lock.";
    $("lab").querySelector("span").textContent = title;
    $("lab").setAttribute("aria-label", title);
    $("lab").href = "#";
    $("switcher").setAttribute("aria-label", "Compare haircuts");
    $("new-cut").hidden = false;
    if (cel) {
      const join = document.createElement("button");
      join.dataset.key = "join";
      join.textContent = "Join";
      $("isolate").append(join);
      if (layer) {
        $("detail").lastChild.textContent = "Layers";
        const bar = $("isolate");
        const under = bar.querySelector('[data-key="piece"]');
        const worn = bar.querySelector('[data-key="context"]');
        join.textContent = "Pair";
        under.textContent = "Under";
        bar.replaceChildren(worn, join, under);
        bar.setAttribute("aria-label", "Hair layers in Honey");
      }
    }
    const explain = timeline
      ? [
          "The cut in the Mazat editor.",
          "The experimental haircut with shadows painted beneath overlapping locks.",
          "The upper lock and the edge of its shadow move together. The ends still swing freely. Open Layers to see the two surfaces in Honey.",
        ]
      : layer
        ? [
            "The cut in the Mazat editor.",
            "The previous paint on these four experimental haircuts.",
            "The same locks with a new color texture. The lower lock carries the shadow at each selected overlap. Layers uses Honey for both versions.",
          ]
        : cel
          ? [
              "The existing hairstyle in Mazat.",
              "The experimental cut from Hair Lab 04.",
              "The same cut with sharper folds. Small tips inherit the light of their parent lock where they meet.",
            ]
          : [
              "The cut in the Mazat editor, including its existing color placement.",
              "The previous sculpt with its broad highlights softened.",
              "Reshaped tips and seams, with lines drawn across adjoining sections.",
            ];
    if (focus) {
      document.body.classList.add("focused");
      $("title").textContent = focus.name;
      $("guide").textContent = focus.guide;
      $("cuts").hidden = keys.length === 1;
      q('#size [data-zoom="film"]').hidden = true;
      $("detail").lastChild.textContent = focus.button;
      for (const b of $("isolate").children) b.textContent = focus.modes[b.dataset.key];
      $("isolate").setAttribute("aria-label", focus.name + " in Honey");
      $("switcher").setAttribute("aria-label", "Compare treatments");
    }
    for (const [i, dt] of $("treatment").querySelectorAll("dt").entries()) {
      dt.textContent = labels[i];
      dt.nextElementSibling.textContent = (focus?.explain ?? explain)[i];
    }
    $("treatment").querySelector("p").textContent =
      "The Mazat views share one pose, camera and lighting setup. ZZZ reference stills use their own lighting and proportions.";
    $("return").firstChild.textContent = timeline
      ? "Open Hair Lab 06 "
      : layer
        ? "Open Hair Lab 05 "
        : cel
          ? "Open Hair Lab 04 "
          : "Open Hair Lab 03 ";
  }
  if (focus) $("return").firstChild.textContent = focus.returnLabel + " ";
  const img = $("images"),
    viewer = $("viewer"),
    video = q("video"),
    large = $("enlarge"),
    report = $("report"),
    text = $("comment");
  const svg = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
  const btn = (root, label, fn) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    $(root).append(b);
    return b;
  };
  const pressed = (el, v) => el.setAttribute("aria-pressed", String(v));
  const options = (id, arr) => arr.forEach(([val, label]) => $(id).add(new Option(label, val)));
  const pressRows = (id, value) => {
    for (const b of $(id).children) pressed(b, b.dataset.key === value);
  };
  const cap = (x, a, b) => Math.max(a, Math.min(b, x));
  const file = (k, s, t, n) => "shots/" + s + "-" + k + "-" + t + "-" + n + ".webp";
  const toTitle = (s) => (s === ref ? "Reference · " + cuts[state.key].ref : names[s]);
  const editLink = timeline
    ? "https://hair-studio-06.mazat-study-b0464cbd2e864a.pages.dev/"
    : layer
      ? "https://hair-studio-05.mazat-study-b0464cbd2e864a.pages.dev/"
      : cel
        ? "https://hair-studio-04.mazat-study-b0464cbd2e864a.pages.dev/"
        : "https://hair-studio-03.mazat-study-b0464cbd2e864a.pages.dev/";
  function route() {
    const [k, look, dye, zoom, view, frame] = location.hash.slice(1).split("/");
    return {
      key: keys.includes(k) ? k : keys[0],
      look: items.includes(look) ? look : first,
      dye: Object.hasOwn(dyes, dye) ? dye : "inlay",
      zoom: types.includes(zoom) ? zoom : "close",
      view: /^[0-6]$/.test(view) ? +view : (focus?.start ?? 0),
      frame: cap(parseInt(frame) || 0, 0, frames - 1),
    };
  }
  const supportsMotion = Boolean(video.canPlayType('video/mp4; codecs="avc1.640029"'));
  const state = route();
  const film = () => state.zoom === "film";
  const number = () => state.view + (state.zoom === "full" ? 52 : 59);
  const source = (kind) =>
    kind === ref
      ? "refs/" + state.key + "-" + (state.zoom === "full" ? "" : "c") + state.view + ".webp"
      : file(state.key, kind, state.dye, number());
  const row = () => (film() ? samples : items);
  const group = () => (film() ? "film-" + state.frame : [state.dye, state.zoom, state.view].join("-"));
  const sceneAt = () =>
    timeline[state.key].find(({ start, count }) => state.frame >= start && state.frame < start + count);
  const description = () =>
    film()
      ? timeline
        ? sceneAt().label +
          " · Frame " +
          (state.frame - sceneAt().start + 1) +
          " · " +
          (state.frame / 30).toFixed(2) +
          "s"
        : "Motion · " + (state.frame / 30).toFixed(2) + "s"
      : dyes[state.dye] + " · " + (state.zoom === "full" ? "Full" : "Close") + " · " + views[state.view];
  let last = first,
    waiting = 0,
    delay,
    mark,
    manual = false;
  function hash() {
    const fields = [state.key, state.look, state.dye, state.zoom, state.view];
    if (film()) fields.push(state.frame);
    const next = "#" + fields.join("/");
    if (location.hash !== next)
      try {
        history.replaceState(null, "", next);
      } catch {}
  }
  const storeKey = "mazat-" + code + "-r1";
  const records = {};
  for (const key of keys) records[key] = { pick: "", notes: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey));
    for (const key of keys) {
      const record = saved?.[key];
      if (samples.includes(record?.pick)) records[key].pick = record.pick;
      for (const [id, n] of Object.entries(record?.notes || {})) {
        if (
          id !== "__proto__" &&
          n?.key === key &&
          items.includes(n.look) &&
          types.includes(n.zoom) &&
          Object.hasOwn(dyes, n.dye) &&
          Number.isInteger(n.view) &&
          views[n.view] &&
          Number.isInteger(n.frame) &&
          n.frame >= 0 &&
          n.frame < frames &&
          typeof n.text === "string" &&
          typeof n.label === "string" &&
          (!n.spot || (planes && [n.spot.x, n.spot.y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)))
        )
          records[key].notes[id] = n;
      }
    }
  } catch {}
  function remember() {
    try {
      localStorage.setItem(storeKey, JSON.stringify(records));
      manual = false;
    } catch {
      manual = true;
    }
    counts();
  }
  function counts() {
    let count = 0;
    for (const k of keys) {
      const rec = records[k];
      if (rec.pick) count++;
      q('[data-cut="' + k + '"] i').hidden = !rec.pick;
      q('[data-cut="' + k + '"]').setAttribute(
        "aria-label",
        cuts[k].title + (rec.pick ? ", picked " + names[rec.pick] : ""),
      );
    }
    $("count").textContent = count + "/" + keys.length;
    pressRows("pick", records[state.key].pick);
    $("saved").textContent = manual ? "Copy notes before closing" : "Saved here";
    $("saved").classList.toggle("warn", manual);
  }
  function comment() {
    const id = state.look + "-" + group();
    if (mark !== state.key + "-" + id) {
      mark = state.key + "-" + id;
      text.value = records[state.key].notes[id]?.text || "";
    }
    $("remark").textContent = "Note on " + names[state.look];
    $("note-for").value = state.look;
    $("note-for").querySelector("[value=ref]").disabled = film();
    $("position").textContent = description() + (records[state.key].notes[id]?.spot ? " · Marked" : "");
  }
  const noted = () => records[state.key].notes[state.look + "-" + group()];
  function recordSpot(spot) {
    const notes = records[state.key].notes,
      id = state.look + "-" + group();
    if (text.value.trim() || spot) {
      const at = spot
        ? " · Mark " +
          (film() ? "F" + state.frame : number()) +
          " " +
          spot.x.toFixed(4) +
          " " +
          spot.y.toFixed(4)
        : "";
      notes[id] = {
        ...state,
        label: toTitle(state.look) + " · " + description() + at,
        text: text.value,
        ...(spot ? { spot } : {}),
      };
    } else delete notes[id];
    remember();
  }
  text.oninput = () => recordSpot(noted()?.spot);
  text.onfocus = () => {
    if (film()) {
      video.pause();
      tick();
    }
  };
  for (const [key, cut] of Object.entries(cuts)) {
    const b = btn("cuts", "", () => change({ key }));
    b.dataset.key = key;
    b.dataset.cut = key;
    b.innerHTML =
      '<img alt="" src="' +
      file(key, first, "inlay", 59) +
      '"><span>' +
      cut.title +
      "</span><i hidden>" +
      svg("check") +
      "</i>";
  }
  for (const kind of samples) {
    const b = btn("pick", names[kind], () => {
      const r = records[state.key];
      r.pick = r.pick === kind ? "" : kind;
      remember();
      if (r.pick) choose(kind);
    });
    b.dataset.key = kind;
  }
  for (const kind of items) {
    const b = btn("switcher", names[kind], () => choose(kind));
    b.dataset.key = kind;
    const el = btn("images", "", () => zoom(kind));
    el.dataset.kind = kind;
    el.className = "frame";
    el.innerHTML = '<img draggable="false" alt=""><span></span>' + svg("zoom");
    const largeB = btn("choose", names[kind], () => big(kind));
    largeB.dataset.key = kind;
    if (kind !== ref) {
      const tag = document.createElement("span");
      tag.textContent = names[kind];
      $("movie-names").append(tag);
    }
  }
  options(
    "angle",
    views.map((s, i) => [i, s]),
  );
  options("dye", Object.entries(dyes));
  options("note-for", Object.entries(names));
  $("note-for").onchange = () => {
    const v = $("note-for").value;
    if (v === ref) $("refCheck").checked = true;
    video.pause();
    choose(v);
  };
  $("angle").onchange = () => change({ view: +$("angle").value });
  $("dye").onchange = () => change({ dye: $("dye").value });
  for (const b of $("size").children)
    b.onclick = () => {
      const zoom = b.dataset.zoom;
      if (!supportsMotion && zoom === "film") {
        $("helper").textContent = "Motion needs H.264 video. The still views are available.";
        return;
      }
      if (zoom === "film" && film()) {
        toggle();
        return;
      }
      change({ zoom, frame: 0 }, zoom === "film");
    };
  $("refCheck").onchange = () => {
    if (!$("refCheck").checked && state.look === ref) state.look = last;
    present();
  };
  function step(d) {
    const ring = [0, 1, 2, 6, 4, 3, 5];
    change({ view: ring[(ring.indexOf(state.view) + d + 7) % 7] });
  }
  $("prev").onclick = () => step(-1);
  $("next").onclick = () => step(1);
  const thumbs = Object.fromEntries(Array.from(img.children, (b) => [b.dataset.kind, b]));
  function choose(kind) {
    if (!row().includes(kind)) return;
    if (kind !== ref) last = kind;
    state.look = kind;
    present();
  }
  function present() {
    if (film() && state.look === ref) state.look = last;
    if (state.look !== ref) last = state.look;
    const override = !phone.matches && !$("refCheck").checked;
    if (override && state.look === ref) state.look = last;
    const m = film();
    $("refToggle").hidden = m;
    $("stepper").hidden = m;
    const toolbar = phone.matches ? q(".caption") : $("bar");
    if ($("stepper").parentElement !== toolbar)
      toolbar.insertBefore($("stepper"), phone.matches ? $("helper") : $("refToggle"));
    $("dye").closest("label").classList.toggle("disabled", m);
    $("timeline").disabled = !m;
    for (const b of $("switcher").children) b.hidden = m && b.dataset.key === ref;
    pressRows("switcher", state.look);
    pressRows("cuts", state.key);
    for (const b of $("size").children) pressed(b, state.zoom === b.dataset.zoom);
    for (const [s, el] of Object.entries(thumbs)) {
      el.hidden = override && s === ref;
      el.setAttribute("aria-current", String(s === state.look));
    }
    img.style.setProperty("--cols", override ? "3" : "4");
    $("movie-mask").style.setProperty("--shift", (-samples.indexOf(state.look) * 100) / 3 + "%");
    $("angle").value = String(state.view);
    const dye = m ? "inlay" : state.dye;
    $("dye").value = dye;
    $("dye").disabled = m;
    $("dot").style.background = palette[dye] || (dye === "inlay" ? tint[state.key] : cuts[state.key].pigment);
    $("helper").textContent = m
      ? phone.matches
        ? planes
          ? cel
            ? "Switch versions as the character turns."
            : "Switch cuts as the character turns."
          : "Switch finishes as the character turns."
        : "The three views share one timeline."
      : phone.matches
        ? "Swipe to turn. Tap to enlarge."
        : "Use the arrow keys to turn. Click a view to enlarge.";
    if (timeline) {
      $("chapters").hidden = !m;
      if (m) {
        showTime();
        $("helper").textContent = phone.matches
          ? "Tap a move to pause."
          : "Pick a move to pause. Step one frame with ← or →.";
      }
    }
    if (layer && phone.matches && !m && samples.slice(1).includes(state.look))
      $("helper").textContent = "Swipe to turn · Hold to compare";
    if (phone.matches && !m && state.look === ref)
      $("helper").textContent = "Reference · " + cuts[state.key].ref;
    if (!timeline || !m)
      $("context").textContent = phone.matches
        ? m
          ? "Accent · Motion"
          : ""
        : cuts[state.key].title + " · " + (m ? "Accent · Motion" : views[state.view]);
    for (const [i, el] of Array.from($("movie-names").children).entries())
      el.setAttribute("aria-current", String(samples[i] === state.look));
    $("choice").textContent = "Your pick · " + cuts[state.key].title;
    $("return").href =
      (focus?.previous ?? editLink) +
      "#" +
      (cel
        ? [state.key, focus ? samples[0] : samples[1], dye, m ? "close" : state.zoom, m ? 0 : state.view]
        : [state.key, m ? 59 : number(), dye, "all", m ? "close" : state.zoom]
      ).join("/");
    if (planes) {
      $("cut-note").textContent = changes[state.key][1];
      $("lab").href = "./";
    } else $("lab").href = $("return").href;
    counts();
    comment();
    hash();
  }
  function busy(pending, failed = false) {
    clearTimeout(delay);
    $("loading").hidden = true;
    $("retry").hidden = !failed;
    viewer.dataset.load = pending ? "busy" : "ready";
    viewer.setAttribute("aria-busy", String(pending));
    if (pending)
      delay = setTimeout(() => {
        $("loading").hidden = false;
      }, 220);
    for (const b of img.children) b.disabled = pending || failed;
  }
  async function stills() {
    const token = ++waiting;
    busy(true);
    try {
      const loaded = await Promise.all(
        items.map(async (kind) => {
          const im = new Image();
          im.draggable = false;
          im.src = source(kind);
          im.alt = cuts[state.key].title + " · " + toTitle(kind) + " · " + views[state.view];
          await im.decode();
          return [kind, im];
        }),
      );
      if (token !== waiting) return;
      for (const [kind, im] of loaded) {
        const el = thumbs[kind];
        el.querySelector("img").replaceWith(im);
        el.querySelector("span").textContent = toTitle(kind);
        el.setAttribute("aria-label", "Enlarge " + im.alt);
      }
      busy(false);
    } catch {
      if (token === waiting) busy(false, true);
    }
  }

  // Touch and keyboard use the same time source. Switching the visible
  // lane in a clip only updates CSS. Never create a second video decoder.
  // The first seek in WebKit can finish at t=0 after decoding a new clip.
  // Keep the note attached to the requested frame until it really is displayed.
  let bookmark = null,
    openFrame = false;
  // Some browsers show frame n+1 after seeking to the timestamp for n.
  // Fetch one indexed still only when a pause settles. Use the same
  // source for the entire strip, enlarged crop, and saved point.
  let pauseStrip, requested, pauseTimer;
  function pauseSource() {
    return "frames/" + state.key + "-" + state.frame + ".webp";
  }
  function clearStrip() {
    clearTimeout(pauseTimer);
    requested = null;
    pauseStrip?.remove();
    pauseStrip = null;
  }
  function updateStrip() {
    if (!timeline) return;
    if (!film() || !video.paused) {
      clearStrip();
      return;
    }
    const file = pauseSource();
    if (requested === file) return;
    clearStrip();
    requested = file;
    pauseTimer = setTimeout(async () => {
      const image = new Image();
      image.id = "freeze";
      image.alt = "";
      image.draggable = false;
      image.src = file;
      try {
        await image.decode();
        if (requested !== file || video.paused === false || pauseStrip) return;
        pauseStrip = image;
        $("movie-mask").append(image);
        showFreeze();
      } catch {
        if (requested !== file) return;
        requested = null;
        openFrame = false;
        $("helper").textContent = "Tap zoom to retry loading this frame.";
      }
    }, 65);
  }
  function inspectMovie(kind) {
    if (!timeline || !film() || !samples.includes(kind) || $("retry").hidden === false) return;
    video.pause();
    tick();
    updateStrip();
    if (!pauseStrip || video.readyState < 2 || viewer.dataset.load === "busy" || bookmark || video.seeking) {
      openFrame = kind;
      return;
    }
    openFrame = false;
    zoom(kind);
  }
  function showFreeze() {
    if (openFrame && !large.open) inspectMovie(openFrame);
  }
  if (timeline) {
    $("timeline").max = String(frames - 1);
    const zoomers = document.createElement("div");
    zoomers.id = "movie-zoom";
    $("movie").append(zoomers);
    for (const version of [...samples, "active"]) {
      const b = btn("movie-zoom", "", (e) => {
        e.stopPropagation();
        inspectMovie(version === "active" ? state.look : version);
      });
      b.setAttribute("aria-label", "Inspect " + (names[version] || "selected") + " frame");
      b.dataset.key = version;
      b.innerHTML = svg("zoom");
    }
    const chapters = document.createElement("div");
    chapters.id = "chapters";
    chapters.className = "tab";
    chapters.setAttribute("role", "group");
    chapters.setAttribute("aria-label", "Pause on a move");
    $("film").after(chapters);
    for (const { id, label } of timeline[keys[0]]) {
      const button = btn("chapters", label, () => {
        const scene = timeline[state.key].find((scene) => scene.id === id);
        video.pause();
        seek(scene.start + scene.frame);
      });
      button.dataset.key = id;
    }
    for (const n of [-1, 1]) {
      const b = btn("film", "", () => {
        video.pause();
        seek(state.frame + n);
      });
      b.className = "square frame-step";
      b.setAttribute("aria-label", n < 0 ? "Previous frame" : "Next frame");
      b.innerHTML = svg("arrow");
      b.id = n < 0 ? "rewind" : "advance";
      if (n < 0) $("timeline").before(b);
      else $("timeline").after(b);
    }
    const speed = document.createElement("select");
    speed.id = "speed";
    speed.setAttribute("aria-label", "Playback speed");
    $("film").append(speed);
    options("speed", [
      [0.25, "¼×"],
      [0.5, "½×"],
      [1, "1×"],
    ]);
    speed.value = "0.5";
    speed.onchange = () => {
      video.defaultPlaybackRate = video.playbackRate = Number(speed.value);
    };
    speed.onchange();
  }
  function showTime() {
    $("timeline").value = String(state.frame);
    $("clock").textContent = (state.frame / 30).toFixed(2) + "s";
    if (timeline) {
      updateStrip();
      const action = sceneAt();
      $("context").textContent =
        (phone.matches ? "" : cuts[state.key].title + " · ") +
        action.label +
        " · " +
        (state.frame - action.start + 1) +
        " / " +
        action.count;
      pressRows("chapters", action.id);
      $("timeline").setAttribute(
        "aria-valuetext",
        action.label + " frame " + (state.frame - action.start + 1) + " of " + action.count,
      );
      $("rewind").disabled = state.frame === 0;
      $("advance").disabled = state.frame === frames - 1;
    }
  }
  function tick() {
    if (!film() || video.readyState === 0 || video.seeking || bookmark || viewer.dataset.load === "busy")
      return;
    state.frame = cap(Math.floor(video.currentTime * 30 + 0.001), 0, frames - 1);
    showTime();
    comment();
  }
  function seek(i) {
    const target = cap(i, 0, frames - 1);
    state.frame = target;
    if (video.readyState > 0 && viewer.dataset.load !== "busy") {
      bookmark = { target, attempts: 0 };
      video.currentTime = (target + 0.045) / 30;
    }
    showTime();
    hash();
    comment();
  }
  function running() {
    const p = video.paused;
    if (!p) {
      clearStrip();
      openFrame = false;
    }
    $("run").innerHTML = svg(p ? "play" : "pause");
    $("run").setAttribute("aria-label", p ? "Play" : "Pause");
    if (p && film()) {
      tick();
      hash();
    }
  }
  function play() {
    video.play().catch(() => {
      running();
    });
  }
  function toggle() {
    if (video.paused) play();
    else video.pause();
  }
  video.onplay = running;
  video.onpause = running;
  video.ontimeupdate = tick;
  video.onseeked = () => {
    if (!film() || video.seeking) return;
    if (
      bookmark &&
      video.paused &&
      Math.floor(video.currentTime * 30 + 0.001) !== bookmark.target &&
      bookmark.attempts++ < 2
    ) {
      video.currentTime = (bookmark.target + 0.045) / 30;
      return;
    }
    bookmark = null;
    tick();
    showFreeze();
  };
  $("timeline").oninput = (e) => {
    const i = +e.target.value;
    video.pause();
    seek(i);
  };
  $("run").onclick = toggle;
  $("movie").onclick = (e) => {
    if (phone.matches) toggle();
    else {
      const b = $("movie").getBoundingClientRect();
      choose(samples[cap(Math.floor(((e.clientX - b.x) * 3) / b.width), 0, 2)]);
    }
  };
  // A static host may send the whole file on byte-range requests. Fetch
  // each strip once on demand, and give the decoder local seekable bytes.
  const streams = new Map();
  let direct = location.protocol === "file:";
  function stripURL(path) {
    if (direct) return path;
    if (!streams.has(path)) {
      const request = fetch(path)
        .then((r) => {
          if (!r.ok) throw Error("Clip unavailable");
          return r.blob();
        })
        .then((blob) => URL.createObjectURL(blob))
        .catch((e) => {
          streams.delete(path);
          throw e;
        });
      streams.set(path, request);
    }
    return streams.get(path);
  }
  async function clips(playNow) {
    const token = ++waiting;
    busy(true);
    video.onloadeddata = video.onerror = null;
    video.removeAttribute("src");
    video.load();
    const path = "motion/" + state.key + ".mp4";
    let next;
    try {
      next = await stripURL(path);
    } catch {
      if (token === waiting) {
        busy(false, true);
        running();
      }
      return;
    }
    if (token !== waiting) return;
    // Some WebKit decoders revert to the first frame if we seek at loadedmetadata.
    video.onloadeddata = () => {
      if (token !== waiting) return;
      busy(false);
      if (timeline) video.playbackRate = Number($("speed").value);
      if (state.frame > 0) seek(state.frame);
      else showFreeze();
      running();
    };
    video.onerror = () => {
      // Native WebKit media backends on some systems only support HTTP.
      if (token !== waiting) return;
      if (next.startsWith("blob:")) {
        direct = true;
        URL.revokeObjectURL(next);
        streams.delete(path);
        clips(playNow);
        return;
      }
      if (token === waiting) {
        busy(false, true);
        running();
      }
    };
    video.muted = true;
    video.preload = "auto";
    video.src = next;
    video.load();
    if (playNow && !document.hidden) play();
  }
  function change(next = {}, auto = false) {
    video.pause();
    bookmark = null;
    openFrame = false;
    clearStrip();
    Object.assign(state, next);
    if (!supportsMotion && film()) {
      state.zoom = "close";
      state.frame = 0;
    }
    img.hidden = film();
    $("movie").hidden = !film();
    $("film").hidden = !film();
    present();
    if (film()) clips(auto);
    else stills();
  }
  $("retry").onclick = () => change({}, film());
  phone.addEventListener("change", present);
  let p0,
    swipe = false,
    hold;
  // Preview the other paint without switching the note, mark or URL.
  const preview = (kind) => {
    for (const [s, el] of Object.entries(thumbs)) el.setAttribute("aria-current", String(s === kind));
    pressRows("switcher", kind);
  };
  function restore() {
    clearTimeout(hold);
    if (p0?.peeking) {
      preview(state.look);
      swipe = true;
      p0.peeking = false;
      setTimeout(() => (swipe = false), 330);
    }
  }
  img.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    p0 = { x: e.clientX, y: e.clientY };
    swipe = false;
    if (layer && phone.matches && samples.slice(1).includes(state.look) && viewer.dataset.load === "ready") {
      hold = setTimeout(() => {
        if (!p0 || !phone.matches || film()) return;
        try {
          img.setPointerCapture(e.pointerId);
        } catch {
          return;
        }
        p0.peeking = true;
        preview(state.look === samples[2] ? samples[1] : samples[2]);
      }, 240);
    }
  };
  img.onpointermove = (e) => {
    if (p0 && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) > 12) restore();
  };
  img.onpointercancel = img.onlostpointercapture = () => {
    restore();
    p0 = null;
  };
  img.onpointerup = (e) => {
    if (!p0) return;
    restore();
    const dx = e.clientX - p0.x,
      dy = e.clientY - p0.y;
    p0 = null;
    if (Math.abs(dx) > 35 && Math.abs(dx) > 1.42 * Math.abs(dy)) {
      swipe = true;
      step(dx < 0 ? 1 : -1);
      setTimeout(() => (swipe = false), 330);
    }
  };
  let mag = { scale: 1, x: 0, y: 0 };
  const box = $("large-image"),
    imageTarget = box.querySelector("img"),
    snapshot = document.createElement("canvas");
  let target = imageTarget;
  snapshot.setAttribute("role", "img");
  // Draw only the selected third of the indexed still. The canvas stays
  // in memory and only a normalized pick and frame number enter the note.
  function frozenFrame(kind) {
    const segment = pauseStrip.naturalWidth / 3;
    snapshot.width = segment;
    snapshot.height = pauseStrip.naturalHeight;
    snapshot
      .getContext("2d")
      .drawImage(
        pauseStrip,
        segment * samples.indexOf(kind),
        0,
        segment,
        snapshot.height,
        0,
        0,
        snapshot.width,
        snapshot.height,
      );
    snapshot.setAttribute("aria-label", cuts[state.key].title + " · " + names[kind] + " · " + description());
  }
  let at,
    section = null,
    marking = false;
  const lockKeys = samples.slice(1);
  const canPoint = () => planes && !section && lockKeys.includes(state.look);
  function showMark() {
    const spot = canPoint() && noted()?.spot;
    const pin = $("pin");
    pin.hidden = !spot;
    if (spot) {
      pin.style.left = box.clientWidth * (0.5 + mag.scale * (spot.x - 0.5)) + mag.x + "px";
      pin.style.top = box.clientHeight * (0.5 + mag.scale * (spot.y - 0.5)) + mag.y + "px";
    }
    $("mark-spot").hidden = !canPoint();
    $("mark-spot").textContent = marking ? "Cancel" : spot ? "Remove mark" : "Mark a spot";
    pressed($("mark-spot"), marking);
    $("large-hint").textContent = marking
      ? "Tap a point on the hair."
      : section
        ? "Honey · Tap to zoom. Drag to inspect."
        : "Tap to zoom. Drag to inspect.";
  }
  $("mark-spot").onclick = () => {
    if (noted()?.spot) {
      recordSpot();
      comment();
    } else marking = !marking;
    showMark();
  };
  function position() {
    const wx = (box.clientWidth * (mag.scale - 1)) / 2,
      wy = (box.clientHeight * (mag.scale - 1)) / 2;
    mag.x = cap(mag.x, -wx, wx);
    mag.y = cap(mag.y, -wy, wy);
    target.style.transform = "translate(" + mag.x + "px," + mag.y + "px) scale(" + mag.scale + ")";
    box.dataset.zoomed = String(mag.scale !== 1);
    showMark();
  }
  function big(kind) {
    if ((section && !lockKeys.includes(kind)) || (!section && !row().includes(kind))) return;
    const nextTarget = timeline && film() && !section ? snapshot : imageTarget;
    if (target !== nextTarget) {
      target.replaceWith(nextTarget);
      target = nextTarget;
    }
    marking = false;
    if (section) {
      section.kind = kind;
      target.src =
        "method/lock-" + state.key + "-" + kind + "-" + section.mode + "-" + section.angle + ".webp";
      target.alt = changes[state.key][0] + " · " + names[kind];
      $("turn-index").textContent = section.angle + 1 + "/3";
      $("large-name").textContent = target.alt + (layer ? " · Honey" : "");
      pressRows("isolate", section.mode);
    } else {
      choose(kind);
      if (target === snapshot) {
        frozenFrame(kind);
        $("large-name").textContent =
          names[kind] +
          " · " +
          sceneAt().label +
          " · " +
          (state.frame - sceneAt().start + 1) +
          "/" +
          sceneAt().count;
      } else {
        target.src = source(kind);
        target.alt = thumbs[kind].querySelector("img").alt;
        $("large-name").textContent = toTitle(kind) + " · " + views[state.view];
      }
    }
    pressRows("choose", kind);
    position();
  }
  function zoom(kind, detail = false) {
    if (swipe && !detail) return;
    if (kind === ref) $("refCheck").checked = true;
    section = detail ? { kind, mode: cel ? "join" : "piece", angle: 0 } : null;
    $("lock-bar").hidden = !detail;
    large.classList.toggle("with-lock", detail);
    for (const b of $("choose").children) b.hidden = !(detail ? lockKeys : row()).includes(b.dataset.key);
    mag = { scale: 1, x: 0, y: 0 };
    large.showModal();
    big(kind);
  }
  $("detail").onclick = () => {
    video.pause();
    zoom(focus && lockKeys.includes(state.look) ? state.look : first, true);
  };
  for (const b of $("isolate").children)
    b.onclick = () => {
      section.mode = b.dataset.key;
      mag = { scale: 1, x: 0, y: 0 };
      big(section.kind);
    };
  $("turn-piece").onclick = () => {
    section.angle = (section.angle + 1) % 3;
    mag = { scale: 1, x: 0, y: 0 };
    big(section.kind);
  };
  large.addEventListener("close", () => {
    section = null;
    if (target === snapshot) {
      snapshot.replaceWith(imageTarget);
      snapshot.width = snapshot.height = 0;
      target = imageTarget;
    }
    marking = false;
    at = null;
  });
  box.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    at = { x: e.clientX, y: e.clientY, old: { ...mag } };
    box.setPointerCapture(e.pointerId);
  };
  box.onpointermove = (e) => {
    if (!at || !e.isPrimary) return;
    mag.x = at.old.x + e.clientX - at.x;
    mag.y = at.old.y + e.clientY - at.y;
    position();
  };
  box.onpointerup = (e) => {
    if (!at || !e.isPrimary) return;
    const r = box.getBoundingClientRect();
    if (Math.hypot(e.clientX - at.x, e.clientY - at.y) < 6) {
      if (marking && canPoint()) {
        at = null;
        return;
      }
      mag =
        mag.scale === 1
          ? {
              scale: 2.2,
              x: 2.2 * (r.left + r.width / 2 - e.clientX),
              y: 2.2 * (r.top + r.height / 2 - e.clientY),
            }
          : { scale: 1, x: 0, y: 0 };
    }
    at = null;
    position();
  };
  // Close only after the tap's click is dispatched. Closing on pointerup
  // could send the trailing click to a swatch underneath the modal.
  box.onclick = (e) => {
    if (marking && canPoint()) {
      const bounds = target.getBoundingClientRect();
      if (!bounds.width || (target === snapshot ? !snapshot.width : !target.complete || !target.naturalWidth))
        return;
      recordSpot({
        x: cap((e.clientX - bounds.left) / bounds.width, 0, 1),
        y: cap((e.clientY - bounds.top) / bounds.height, 0, 1),
      });
      comment();
      marking = false;
      at = null;
      large.close();
      text.focus();
      return;
    }
  };
  box.onpointercancel = () => {
    at = null;
  };
  window.addEventListener("resize", () => {
    if (large.open) position();
  });
  for (const close of document.querySelectorAll("[data-close]"))
    close.onclick = () => close.closest("dialog").close();
  document.addEventListener("keydown", (e) => {
    if (report.open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.altKey || e.metaKey || e.ctrlKey)
      return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const stepBy = e.key === "ArrowLeft" ? -1 : 1;
      if (large.open && section) big(section.kind === lockKeys[0] ? lockKeys[1] : lockKeys[0]);
      else if (large.open) big(row()[(row().indexOf(state.look) + stepBy + row().length) % row().length]);
      else if (film()) {
        video.pause();
        seek(state.frame + stepBy);
      } else step(stepBy);
      e.preventDefault();
    }
    if (["1", "2", "3", "4"].includes(e.key)) {
      const look = items[+e.key - 1];
      if (look === ref) $("refCheck").checked = true;
      if (large.open) big(look);
      else choose(look);
    }
  });
  function serial() {
    const styles = keys.map((key) => ({
      key,
      name: cuts[key].title,
      pick: names[records[key].pick] || "",
      notes: Object.values(records[key].notes),
    }));
    return { study: code, styles };
  }
  function copyText() {
    const lines = ["Mazat · " + title];
    for (const { name, pick, notes } of serial().styles) {
      lines.push("", name + " · " + (pick || "Undecided"));
      for (const n of notes) lines.push(n.label + " — " + n.text);
    }
    return lines.join("\n");
  }
  $("notes").onclick = () => {
    video.pause();
    $("list").replaceChildren();
    $("manual").hidden = true;
    $("copied").textContent = "";
    $("privacy").textContent = manual
      ? "Storage unavailable. Copy your feedback before closing this page."
      : "Your notes stay in this browser. Tap a note to return to its view.";
    for (const cut of serial().styles) {
      const el = document.createElement("section"),
        h = document.createElement("h3");
      h.textContent = cut.name + " · " + (cut.pick || "Undecided");
      el.append(h);
      for (const n of cut.notes) {
        const b = document.createElement("button"),
          s = document.createElement("small");
        s.textContent = n.label;
        b.append(s, document.createTextNode(n.text));
        b.onclick = () => {
          report.close();
          const { key, view, frame, dye, look } = n;
          if (look === ref) $("refCheck").checked = true;
          change({ key, view, frame, dye, zoom: n.zoom, look });
          if (n.spot && n.zoom === "film") inspectMovie(look);
          else if (n.spot) zoom(look);
          viewer.scrollIntoView({ block: "center" });
        };
        el.append(b);
      }
      $("list").append(el);
    }
    report.showModal();
  };
  $("save").onclick = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(serial(), null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = timeline
      ? "Mazat-hair-lab-07.json"
      : layer
        ? "Mazat-hair-lab-06.json"
        : cel
          ? "Mazat-hair-lab-05.json"
          : planes
            ? "Mazat-hair-lab-04.json"
            : "Mazat-hair-finishes-03.json";
    if (focus) a.download = "Mazat-" + code + ".json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  $("copy").onclick = async () => {
    const msg = copyText();
    try {
      await navigator.clipboard.writeText(msg);
      $("copied").textContent = "Copied";
    } catch {
      $("copied").textContent = "Select the text and copy it.";
      $("manual").hidden = false;
      $("manual").value = msg;
      $("manual").select();
    }
  };
  window.addEventListener("hashchange", () => change(route()));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) video.pause();
  });
  remember();
  change();
})();
