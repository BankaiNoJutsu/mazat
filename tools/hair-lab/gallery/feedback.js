// Notes are keyed by view. A hidden note or an unvoted style still makes
// it into both exports. Never read back from storage when exporting.
function feedback({ data, getContext, restore, icon, pause }) {
  const { cuts, catalog, revision } = data;
  const storageKey = "mazat.hairlab." + revision;
  const $ = (id) => document.getElementById(id);
  const note = $("note");
  let stored = true;
  let rows = {};
  try {
    rows = JSON.parse(localStorage.getItem(storageKey) || "{}") || {};
  } catch {
    stored = false;
  }
  const records = Object.fromEntries(
    cuts.map((key) => [
      key,
      {
        vote: ["Keep", "Revise", "Prefer current"].includes(rows[key]?.vote) ? rows[key].vote : "",
        notes: Object.fromEntries(
          Object.entries(rows[key]?.notes || {}).filter(
            ([, value]) =>
              typeof value?.text === "string" &&
              typeof value.label === "string" &&
              value.key === key &&
              Number.isInteger(value.view),
          ),
        ),
      },
    ]),
  );
  const save = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
      stored = true;
    } catch {
      stored = false;
    }
    $("savehint").classList.toggle("alert", !stored);
    $("savehint").textContent = stored ? "Saved here" : "Unsaved · Copy notes";
  };
  let ctx = null;
  function status() {
    let count = 0;
    for (const key of cuts) {
      const tab = document.querySelector('[data-cut="' + key + '"]');
      const v = records[key].vote;
      tab.dataset.vote = v;
      tab.querySelector("i").innerHTML = v ? icon(v === "Revise" ? "note" : "tick") : "";
      tab.setAttribute("aria-label", catalog[key].title + (v ? ", " + v : ""));
      if (v) count++;
    }
    $("counter").textContent = count + " / " + cuts.length;
    for (const btn of $("vote").querySelectorAll("button"))
      btn.setAttribute("aria-pressed", btn.dataset.vote === records[ctx.key].vote);
  }
  function bookmarks() {
    const bar = $("bookmarks");
    bar.replaceChildren();
    for (const [id, info] of Object.entries(records[ctx.key].notes)) {
      if (!info.text.trim()) continue;
      const btn = document.createElement("button");
      btn.textContent = info.label;
      btn.title = info.text;
      btn.classList.toggle("active", id === ctx.id);
      btn.onclick = () => {
        restore(info);
        if (!info.section && !info.spot) note.focus({ preventScroll: true });
      };
      bar.append(btn);
    }
  }
  function render() {
    ctx = getContext();
    const entry = records[ctx.key].notes[ctx.id];
    note.value = entry?.text || "";
    $("viewlabel").textContent = entry?.label || ctx.label;
    if (!stored) {
      $("savehint").textContent = "Unsaved · Copy notes";
      $("savehint").classList.add("alert");
    }
    status();
    bookmarks();
  }
  note.addEventListener("focus", () => {
    pause();
    if (getContext().time != null) render();
  });
  note.addEventListener("input", () => {
    if (!ctx) return;
    const notes = records[ctx.key].notes;
    if (note.value.trim()) notes[ctx.id] = { ...(notes[ctx.id] || ctx), text: note.value };
    else delete notes[ctx.id];
    save();
    bookmarks();
  });
  $("vote").addEventListener("click", (e) => {
    const v = e.target.closest("button")?.dataset.vote;
    if (!v) return;
    const r = records[ctx.key];
    r.vote = r.vote === v ? "" : v;
    save();
    status();
  });
  const entries = () =>
    cuts.map((k) => ({
      key: k,
      title: catalog[k].title,
      vote: records[k].vote || "Unreviewed",
      notes: Object.values(records[k].notes).filter((n) => n.text.trim()),
    }));
  function show() {
    pause();
    render();
    const list = entries();
    $("storage").textContent =
      (stored ? "Saved in this browser. " : "Local storage is unavailable. Copy or save before leaving. ") +
      "Both exports include all four styles and every note.";
    $("summary").value = [
      "Mazat hair lab · " + revision,
      ...list.map((row) =>
        [row.vote + " · " + row.title, ...row.notes.map((n) => n.label + " — " + n.text.trim())].join("\n"),
      ),
    ].join("\n\n");
    $("copymsg").textContent = "";
    $("review").showModal();
  }
  $("copy").onclick = async () => {
    const s = $("summary");
    let ok = false;
    try {
      await navigator.clipboard.writeText(s.value);
      ok = true;
    } catch {
      s.focus();
      s.select();
      s.setSelectionRange(0, s.value.length);
      try {
        ok = document.execCommand("copy");
      } catch {}
    }
    $("copymsg").textContent = ok ? "Copied to clipboard" : "Text selected. Use Copy to copy your feedback.";
  };
  $("save").onclick = () => {
    const blob = new Blob(
      [JSON.stringify({ study: revision, created: new Date().toISOString(), styles: entries() }, null, 2)],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Mazat-hair-lab-" + revision + ".json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  $("export").onclick = show;
  function playhead() {
    const next = getContext();
    if (next.id === ctx.id) return;
    // Follow the playing clip without rebuilding the vote controls or
    // bookmarks at frame rate. Focus pauses and binds the note to a frame.
    const details = records[next.key].notes[next.id];
    $("viewlabel").textContent = next.label;
    note.value = details?.text || "";
    ctx = next;
  }
  // A macro comparison is an independent note context. Keep it in the
  // same in-memory collection so a failed device save never loses it
  // from the review or the download.
  function detail(context, text) {
    const notes = records[context.key].notes;
    if (text == null) return notes[context.id]?.text || "";
    if (text.trim()) notes[context.id] = { ...context, text };
    else delete notes[context.id];
    save();
    bookmarks();
    return stored;
  }
  return { show, render, playhead, detail };
}
