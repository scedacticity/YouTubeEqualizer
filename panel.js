(async () => {
  const saved = await chrome.storage.local.get([
    "values",
    "presets",
    "off",
    "opacity",
  ]);
  let p = clean(saved.values),
    off = !!saved.off,
    presets = new Map(saved.presets || []),
    timer,
    raf,
    scopeTimer;
  const looks = new Map([
    ["Lift shadows", { gamma: 135, contrast: 105 }],
    ["Low glare", { brightness: 82, temp: 25 }],
    ["Faded film", { contrast: 118, sat: 120, black: 8, white: 244 }],
    ["Monochrome", { gray: true, contrast: 110 }],
  ]);
  const host = document.createElement("div");
  host.id = "yve-panel";
  host.style.cssText =
    "all:initial;position:fixed;z-index:2147483646;top:74px;right:16px;color-scheme:dark";
  const ui = host.attachShadow({ mode: "open" });
  const rangeHTML = controls
    .map(
      ([id, label, min, max, d], i) =>
        (i === 1
          ? "<details><summary>Light & detail</summary>"
          : i === 6
            ? "</details><details><summary>Color & RGB</summary>"
            : i === 9
              ? "<h3>Channel gain</h3>"
              : "") +
        "<label>" +
        label +
        '<input type="range" id="' +
        id +
        '" min="' +
        min +
        '" max="' +
        max +
        '" value="' +
        d +
        '" aria-label="' +
        label +
        '" title="Double-click to reset"><output for="' +
        id +
        '"></output></label>',
    )
    .join("");
  ui.innerHTML = `<style>
*{box-sizing:border-box} [hidden]{display:none!important}
button,input,select{font:inherit;color:inherit;min-width:0}
button,select,input[type=text]{border:1px solid #424b53;border-radius:7px;background:#252b31;padding:6px 9px;cursor:pointer}
button:hover,select:hover{background:#35414a} :focus-visible{outline:2px solid #ffbf69;outline-offset:2px}
#dial{font:600 13px system-ui;color:#ffe2b4;background:#171c22;border:1px solid #96764e;border-radius:22px;box-shadow:0 2px 8px #0005;padding:8px 13px}
section{width:min(330px,96vw);background:#14191f;color:#e7eaed;font:13px system-ui;border:1px solid #46505a;border-radius:15px;box-shadow:0 9px 32px #0007;padding:14px;max-height:calc(100dvh - 88px);overflow:auto;scrollbar-width:thin}
header,footer,.row,label{display:flex;align-items:center;gap:7px}header{cursor:move;touch-action:none;margin-bottom:10px}
strong{font-size:15px;flex:1}h3{font-size:10px;text-transform:uppercase;letter-spacing:1.7px;color:#ffbf69;border-top:1px solid #343d44;padding-top:10px;margin:11px 0 5px}
#switch[aria-pressed=true],button[aria-pressed=true]{background:#ffbf69;color:#15191f;border-color:#ffbf69}
select,input[type=text]{flex:1}label{height:29px;display:grid;grid-template-columns:76px 1fr 49px}
input[type=range]{width:100%;margin:0;accent-color:#ffbc63;cursor:pointer}
output{text-align:right;font:12px ui-monospace,monospace;color:#ffd79c}
footer{justify-content:space-between;margin-top:10px}small{font-size:11px;color:#b2bec7;display:block;margin-top:8px}
canvas{width:100%;height:52px;margin-top:9px;background:#0b1015}#form{margin-top:6px}
section{width:min(310px,95vw);padding:11px;background:rgb(19 25 31 / var(--alpha,.88));color:white}
summary{cursor:pointer;padding:7px 0;font-weight:600;color:#ffcd8a;border-top:1px solid #70809077}
output{font-size:14px;font-weight:600}
#graph{width:100%;display:block;background:#0b141df5;border-radius:8px;cursor:crosshair}
#math{position:relative;margin:7px 0}
#formula{color:#abeee0;font:13px system-ui;white-space:pre-line;padding:6px 0;display:block}
#tip{position:absolute;bottom:calc(100% + 4px);left:0;right:0;background:#09141c;border:1px solid #79dac7;border-radius:8px;color:white;padding:9px;font:14px/1.45 system-ui;white-space:pre-line;pointer-events:none;z-index:1;display:none}
#math:hover #tip,#math:focus-visible #tip{display:block;bottom:auto;top:calc(100% - 1px)}
aside{position:fixed;bottom:68px;left:15px;background:#0b131df2;color:#f0f6fc;border:1px solid #587080;border-radius:10px;padding:8px 10px;max-width:92vw;box-shadow:0 4px 15px #0007;font:13px system-ui}
aside header{margin:0;color:#9ee7da;justify-content:space-between;font-weight:600}
aside button{padding:1px 6px}#numbers{white-space:pre;font:13px/1.5 ui-monospace,monospace;margin-top:3px}
#scope{font-size:12px}footer{margin-top:6px}
#proof{font:14px/1.48 system-ui;color:#f5f8fa;background:#101922;padding:0 9px;border-radius:9px;max-height:39vh;overflow:auto}
#proof p{margin:7px 0 12px;white-space:pre-line;overflow-wrap:anywhere}
#proof b{color:#ffcd8a}#proof pre{font:13px/1.6 ui-monospace,monospace;color:#a0efda;margin:7px 0;overflow:auto}
#astro{background:#101922;color:#f2f7fc;border-radius:8px;padding:0 9px;font:14px/1.42 system-ui}
#astro summary{border:0;color:#92efdc}
#astro p{margin:3px 0 8px}
#astro a{display:inline-block;color:#b7dcff;padding:3px 6px 7px 0;text-decoration:underline;text-underline-offset:3px}
#astro a:focus-visible{outline:2px solid #ffbf69}
#astroHead{font-weight:600}
</style>
<button id="dial" title="Video equalizer (E)">☼ YtEq</button>
<section hidden aria-label="Video equalizer">
<header><strong>☼ YtEq</strong><button id="switch" title="Bypass (B)"></button><button id="close" aria-label="Close equalizer">×</button></header>
<div class="row"><select id="preset" aria-label="Picture presets"></select><button id="save">Save as</button><button id="remove" hidden>Delete</button></div>
<div class="row" id="form" hidden><input type="text" id="name" placeholder="Preset name" maxlength="32"><button id="store">Save</button><button id="cancel">Cancel</button></div>
<div class="row" style="margin-top:9px"><strong>Stretch</strong><select id="mode" aria-label="Transfer function"></select></div>
<details id="astro"><summary>Why this stretch?</summary>
<p id="astroHead"></p><p id="astroText"></p><p id="astroTry"></p><nav aria-label="Astronomy references"></nav></details>
<div id="math" tabindex="0" aria-describedby="tip">
<svg id="graph" viewBox="0 0 286 146" role="img" aria-label="Normalized transfer curve. Dashed line is identity.">
<path stroke="#344653" fill="none" d="M36 12H274V120H36Z M36 39H274 M36 66H274 M36 93H274 M95.5 12V120 M155 12V120 M214.5 12V120"/>
<path stroke="#9aadb9" stroke-dasharray="4 4" d="M36 120L274 12"/>
<g fill="#dce8ed" font-family="system-ui" font-size="11">
<text x="16" y="16">1</text><text x="9" y="70">0.5</text><text x="16" y="122">0</text>
<text x="33" y="137">0</text><text x="133" y="137">Input x</text><text x="270" y="137">1</text>
<text x="42" y="26">y</text></g>
<path id="trace" stroke="#74ebd0" stroke-width="2.6" fill="none"/>
<circle id="dot" r="4" fill="#ffc167" stroke="#121b22"/></svg>
<span id="xy"></span><div id="tip" role="tooltip"></div></div>
<div id="formula"></div>
<label>Strength k<input id="strength" type="range" min="1" max="400" aria-label="Strength k"><output></output></label>
<label>Center m<input id="mid" type="range" min="5" max="95" aria-label="Midpoint m"><output></output></label>
${rangeHTML}</details>
<details id="theory"><summary>Math details</summary><div id="proof"></div></details>
<footer><button id="gray">Grayscale</button><button id="negative">Negative</button><button id="reset">Reset all</button></footer>
<footer><button id="scope">Histogram</button><button id="stats">Stats</button><span id="meter"></span></footer>
<canvas hidden width="256" height="60"></canvas><small id="note"></small>
<label>Opacity<input id="opacity" type="range" min="20" max="100" aria-label="Panel opacity"><output></output></label><small>E panel · B bypass · Double-click a slider to reset</small></section>
<aside hidden><header><span>Source Y′ · 8 bit</span><button id="dismiss" aria-label="Close statistics">×</button></header><div id="numbers" title="Y′ ≈ 0.2126 R′ + 0.7152 G′ + 0.0722 B′. Population σ. Percent at 0 and 255 before EQ. Sampled twice per second at 160 × 90."></div></aside>`;
  const $ = (s) => ui.querySelector(s),
    panel = $("section"),
    dial = $("#dial");
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  defs.setAttribute("width", "0");
  defs.setAttribute("height", "0");
  defs.style.cssText = "position:absolute;pointer-events:none";
  defs.innerHTML =
    '<defs><filter id="yve-tone-v1" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB"></filter></defs>';
  const filter = defs.querySelector("filter"),
    style = document.createElement("style");
  document.body.append(defs, style, host);
  let oldSvg = "";
  function apply() {
    const { svg, css } = picture(p, off);
    if (oldSvg !== svg) {
      filter.innerHTML = svg;
      oldSvg = svg;
    }
    const rule = css
      ? "#movie_player video, ytd-player video, ytd-reel-video-renderer video, #shorts-player video {filter:" +
        css +
        " !important}"
      : "";
    if (style.textContent !== rule) style.textContent = rule;
  }
  let probe = 0.5;
  function point() {
    const y = curve(p)(probe);
    $("#dot").setAttribute("cx", 36 + 238 * probe);
    $("#dot").setAttribute("cy", 120 - 108 * y);
    $("#xy").textContent =
      "x " +
      probe.toFixed(3) +
      "  →  y " +
      y.toFixed(3) +
      (off ? " · bypass" : "");
  }
  function proof() {
    if (!$("#theory").open) return;
    const box = $("#proof");
    const top = box.scrollTop;
    box.replaceChildren(
      ...mathDetails(p).map((text) => {
        const el = document.createElement(
          text.startsWith("x  ") ? "pre" : /^\d   /.test(text) ? "b" : "p",
        );
        el.textContent = text;
        return el;
      }),
    );
    box.scrollTop = top;
  }
  $("#theory").ontoggle = proof;
  let lastMode;
  function astronomy() {
    if (lastMode === p.mode) return;
    lastMode = p.mode;
    const [why, example, ...sources] = stretchNotes[p.mode];
    $("#astroHead").textContent = curves.get(p.mode)[0] + " · Astronomy";
    $("#astroText").textContent = why;
    $("#astroTry").textContent = example;
    const nav = $("#astro nav");
    nav.replaceChildren();
    function link(name, url) {
      const a = document.createElement("a");
      a.textContent = name + " ↗";
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      nav.append(a);
    }
    for (const ref of sources) {
      if (ref === "overview") link("Astropy · Image stretching", "https://docs.astropy.org/en/stable/visualization/normalization.html");
      else link("Astropy · " + ref, "https://docs.astropy.org/en/stable/api/astropy.visualization." + ref + ".html");
    }
    if (p.mode === "asinh") link("Lupton et al. (2004)", "https://doi.org/10.1086/382245");
  }
  function chart() {
    astronomy();
    proof();
    const f = curve(p);
    $("#mode").value = p.mode;
    const g = ["gamma", "square", "hybrid"].includes(p.mode),
      k = ["log", "hybrid", "asinh", "sigmoid"].includes(p.mode),
      m = p.mode === "sigmoid";
    $("#gamma").parentElement.hidden = !g;
    for (const id of ["strength", "mid"]) {
      const el = $("#" + id);
      el.parentElement.hidden = id === "mid" ? !m : !k;
      el.value = p[id];
      el.nextElementSibling.textContent =
        id === "mid" ? (p.mid / 100).toFixed(2) : (p.strength / 10).toFixed(1);
    }
    const params = [
      g ? "γ = " + (p.gamma / 100).toFixed(2) : "",
      k ? "k = " + (p.strength / 10).toFixed(1) : "",
      m ? "m = " + (p.mid / 100).toFixed(2) : "",
    ]
      .filter(Boolean)
      .join("    ");
    const expr = curves.get(p.mode)[1];
    $("#formula").textContent = expr;
    $("#tip").textContent = [expr, params, "Dashed line: y = x."]
      .filter(Boolean)
      .join("\n");
    for (const id of ["mode", "strength", "gamma", "mid"])
      $("#" + id).title = expr + "\n" + params;
    $("#trace").setAttribute(
      "d",
      Array.from(
        { length: 477 },
        (_, i) =>
          (i ? "L" : "M") +
          (36 + i / 2) +
          " " +
          (120 - 108 * f(i / 476)).toFixed(3),
      ).join(""),
    );
    point();
  }
  for (const [id, [label, expr]] of curves) {
    const opt = new Option(label, id);
    opt.title = expr;
    $("#mode").add(opt);
  }
  $("#mode").onchange = (e) => {
    p.mode = e.target.value;
    edit();
  };
  $("#graph").onpointermove = (e) => {
    const r = $("#graph").getBoundingClientRect();
    probe = Math.max(
      0,
      Math.min(1, (((e.clientX - r.left) * 286) / r.width - 36) / 238),
    );
    point();
  };
  for (const [id, d] of [
    ["strength", 100],
    ["mid", 50],
  ]) {
    const el = $("#" + id);
    el.oninput = () => {
      p[id] = +el.value;
      edit();
    };
    el.ondblclick = () => {
      p[id] = d;
      edit();
    };
  }
  const opacity = $("#opacity");
  opacity.value = saved.opacity ?? 88;
  function alpha() {
    panel.style.setProperty("--alpha", opacity.value / 100);
    opacity.nextElementSibling.textContent = opacity.value + "%";
  }
  alpha();
  opacity.oninput = alpha;
  opacity.onchange = () =>
    chrome.storage.local.set({ opacity: +opacity.value });
  function update(persist = true) {
    chart();
    for (const [id] of controls) {
      const slider = $("#" + id);
      slider.value = p[id];
      slider.nextElementSibling.textContent =
        id === "gamma"
          ? (p[id] / 100).toFixed(2)
          : p[id] +
            (id === "hue"
              ? "°"
              : ["black", "white", "sharp", "temp"].includes(id)
                ? ""
                : "%");
    }
    for (const k of ["gray", "negative"])
      $("#" + k).setAttribute("aria-pressed", p[k]);
    $("#switch").textContent = off ? "Bypassed" : "On";
    $("#switch").setAttribute("aria-pressed", !off);
    dial.textContent = off ? "YtEq off" : "☼ YtEq";
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(apply);
    if (persist) {
      clearTimeout(timer);
      timer = setTimeout(
        () =>
          chrome.storage.local.set({ values: p, off, presets: [...presets] }),
        200,
      );
    }
  }
  function choices(selected = "") {
    const menu = $("#preset");
    menu.replaceChildren(new Option("Custom", ""));
    for (const [prefix, map] of [
      ["look:", looks],
      ["user:", presets],
    ])
      for (const [name] of map) menu.add(new Option(name, prefix + name));
    menu.value = selected;
    $("#remove").hidden = !selected.startsWith("user:");
  }
  function edit() {
    off = false;
    $("#preset").value = "";
    $("#remove").hidden = true;
    update();
  }
  for (const [id, , , , d] of controls) {
    const s = $("#" + id);
    s.oninput = () => {
      p[id] = +s.value;
      edit();
    };
    s.ondblclick = () => {
      p[id] = d;
      edit();
    };
  }
  for (const k of ["gray", "negative"])
    $("#" + k).onclick = () => {
      p[k] = !p[k];
      edit();
    };
  $("#reset").onclick = () => {
    p = clean();
    edit();
  };
  $("#switch").onclick = () => {
    off = !off;
    update();
  };
  $("#preset").onchange = (e) => {
    const v = e.target.value;
    if (!v) return edit();
    p = clean((v.startsWith("look:") ? looks : presets).get(v.slice(5)));
    off = false;
    choices(v);
    update();
  };
  $("#save").onclick = () => {
    $("#form").hidden = false;
    $("#name").focus();
  };
  $("#cancel").onclick = () => {
    $("#form").hidden = true;
    $("#name").value = "";
    $("#note").textContent = "";
  };
  $("#store").onclick = () => {
    const n = $("#name").value.trim();
    if (!n || presets.has(n) || looks.has(n)) {
      $("#note").textContent = "Enter a new, unique name.";
      return;
    }
    presets.set(n, { ...p });
    choices("user:" + n);
    $("#cancel").click();
    update();
  };
  $("#remove").onclick = () => {
    presets.delete($("#preset").value.slice(5));
    choices();
    update();
  };
  const plot = $("canvas"),
    ctx = plot.getContext("2d"),
    sample = document.createElement("canvas");
  sample.width = 160;
  sample.height = 90;
  const src = sample.getContext("2d", { willReadFrequently: true });
  const stats = $("aside"),
    numbers = $("#numbers");
  function sampling() {
    clearInterval(scopeTimer);
    $("#scope").setAttribute("aria-pressed", !plot.hidden);
    $("#stats").setAttribute("aria-pressed", !stats.hidden);
    $("#note").textContent = "";
    $("#meter").textContent = "";
    if (!host.hidden && (!plot.hidden || !stats.hidden)) {
      scopeTimer = setInterval(draw, 500);
      draw();
    }
  }
  function stop() {
    plot.hidden = true;
    sampling();
  }
  function draw() {
    if (document.hidden || host.hidden) return;
    const v = [...document.querySelectorAll("video")]
      .filter((v) => {
        const r = v.getBoundingClientRect();
        return (
          v.readyState >= 2 &&
          r.width > 0 &&
          r.top < innerHeight &&
          r.bottom > 0
        );
      })
      .sort((a, b) => a.paused - b.paused)[0];
    if (!v) {
      numbers.textContent = "Waiting for video";
      return;
    }
    const q = v.getVideoPlaybackQuality?.();
    const drops = q
      ? q.droppedVideoFrames + " / " + q.totalVideoFrames + " dropped"
      : "";
    try {
      src.drawImage(v, 0, 0, 160, 90);
      const data = src.getImageData(0, 0, 160, 90).data,
        h = new Uint32Array(256);
      for (let i = 0; i < data.length; i += 4)
        h[(54 * data[i] + 183 * data[i + 1] + 19 * data[i + 2] + 128) >> 8]++;
      if (!plot.hidden) {
        ctx.clearRect(0, 0, 256, 60);
        ctx.fillStyle = "#ffbf69";
        const peak = Math.sqrt(Math.max(...h));
        h.forEach((n, i) =>
          ctx.fillRect(i, 60, 1, (-60 * Math.sqrt(n)) / peak),
        );
        $("#note").textContent = "Source luma · 0–255 · square-root scale";
      }
      if (!stats.hidden) numbers.textContent = summary(h) + "\n" + drops;
    } catch {
      plot.hidden = true;
      $("#scope").setAttribute("aria-pressed", false);
      $("#note").textContent = "Frame sampling unavailable";
      numbers.textContent = "Frame access blocked\n" + drops;
      sample.width = 160;
      clearInterval(scopeTimer);
    }
  }
  $("#scope").onclick = () => {
    plot.hidden = !plot.hidden;
    sampling();
  };
  $("#stats").onclick = () => {
    stats.hidden = !stats.hidden;
    sampling();
  };
  $("#dismiss").onclick = () => {
    stats.hidden = true;
    sampling();
  };
  function home() {
    Object.assign(host.style, {
      left: "auto",
      right: "16px",
      top: document.fullscreenElement ? "14px" : "74px",
    });
  }
  function toggle() {
    panel.hidden = !panel.hidden;
    dial.hidden = !panel.hidden;
    home();
    if (panel.hidden) {
      stop();
      ui.activeElement?.blur();
    }
  }
  dial.onclick = toggle;
  $("#close").onclick = toggle;
  for (const header of ui.querySelectorAll("header")) {
    const target = header.parentElement === stats ? stats : host;
    header.onpointerdown = (e) => {
      if (e.target.closest("button")) return;
      const r = target.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      header.setPointerCapture(e.pointerId);
      header.onpointermove = (a) =>
        Object.assign(target.style, {
          bottom: "auto",
          left:
            Math.max(0, Math.min(innerWidth - r.width, a.clientX - x)) + "px",
          right: "auto",
          top:
            Math.max(0, Math.min(innerHeight - r.height, a.clientY - y)) + "px",
        });
    };
    header.onlostpointercapture = () => (header.onpointermove = null);
  }
  window.addEventListener("resize", home);
  function place() {
    const parent = document.fullscreenElement || document.body;
    if (host.parentNode !== parent) parent.append(host);
    host.hidden = !/^\/(watch|shorts\/|live\/)/.test(location.pathname);
    if (host.hidden) stop();
    else sampling();
    home();
  }
  document.addEventListener("fullscreenchange", place);
  document.addEventListener("yt-navigate-finish", place);
  window.addEventListener("popstate", place);
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        host.hidden ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.isComposing
      )
        return;
      const el = e.composedPath()[0],
        key = e.key.toLowerCase();
      if (el === ui.querySelector("#name")) {
        e.stopPropagation();
        if (key === "enter") $("#store").click();
        if (key === "escape") $("#cancel").click();
        return;
      }
      if (
        el.isContentEditable ||
        el.closest("textarea,[role=textbox]") ||
        el.matches("input:not([type=range])")
      )
        return;
      if (key === "escape" && !panel.hidden) toggle();
      else if (key === "e") {
        if (!e.repeat) toggle();
      } else if (key === "b") {
        if (!e.repeat) $("#switch").click();
      } else {
        if (el.getRootNode() === ui) e.stopPropagation();
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  choices();
  place();
  update(false);
})();
