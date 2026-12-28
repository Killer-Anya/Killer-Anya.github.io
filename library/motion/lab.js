function createMotionLab({ name, defaults, wake, languageCode, translate }) {
  const tr = translate;
  let active = null;
  const panel = document.getElementById("atlas-lab");
  const find = (s) => document.querySelector(s),
    el = (id) => document.getElementById(id);
  const playIcon = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="m7 4 13 8-13 8z"/></svg>';
  const pauseIcon =
    '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
  const setTitle = (id, title) => {
    el(id).title = title;
    el(id).setAttribute("aria-label", title);
  };
  const pretty = (x) => (Math.abs(x) < 0.00001 ? "0" : Number(x.toFixed(3)).toString());
  const paintLab = createStudio(el("lab-view"));
  function plotData() {
    const pts = Array.from({ length: 181 }, (_, k) => active.exp.sample(k / 60).value);
    let low = Math.min(...pts),
      high = Math.max(...pts);
    if (high - low < 1e-7) {
      low -= 0.5;
      high += 0.5;
    }
    active.plot = { pts, low, high };
    active.plotCache = null;
  }
  function drawGraph() {
    const cv = el("lab-plot"),
      ctx = cv.getContext("2d"),
      { low, high, pts } = active.plot;
    const dpr = Math.min(2, devicePixelRatio || 1),
      w = cv.clientWidth,
      h = cv.clientHeight;
    if (!w || !h) return;
    const W = Math.round(w * dpr),
      H = Math.round(h * dpr);
    const x = (i) => 43 + ((w - 62) * i) / 180,
      y = (n) => 10 + ((high - n) / (high - low)) * (h - 36);
    if (!active.plotCache || cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
      const buffer = (active.plotCache = document.createElement("canvas"));
      buffer.width = W;
      buffer.height = H;
      const g = buffer.getContext("2d");
      g.scale(dpr, dpr);
      g.lineWidth = 1;
      g.font = "10px Menlo,monospace";
      g.fillStyle = "#a8a8a8";
      g.strokeStyle = "#29292b";
      g.textBaseline = "middle";
      g.textAlign = "right";
      for (const n of [low, (high + low) * 0.5, high]) {
        g.fillText(pretty(n), w > 300 ? 36 : 37, y(n), 36);
        g.beginPath();
        g.moveTo(x(0), y(n));
        g.lineTo(x(180), y(n));
        g.stroke();
      }
      g.textAlign = "center";
      for (let t = 0; t <= 3; t++) g.fillText(t + " s", x(t * 60), h - 10);
      g.strokeStyle = "#ededed";
      g.lineWidth = 1.55;
      g.lineJoin = "round";
      g.beginPath();
      pts.forEach((n, i) => g.lineTo(x(i), y(n)));
      g.stroke();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(active.plotCache, 0, 0);
    ctx.scale(dpr, dpr);
    const k = Math.round(active.clock.time * 60);
    ctx.fillStyle = ctx.strokeStyle = "#ff9c4d";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x(k), 4);
    ctx.lineTo(x(k), h - 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x(k), y(pts[k]), 4, 0, Math.PI * 2);
    ctx.fill();
    el("lab-value").textContent = pretty(pts[k]) + " " + active.m.probe[2];
  }

  function showSource() {
    const { m, p, clock, trail } = active,
      pre = el("lab-source");
    const [head, tail, body] = sourceFor(m, p, clock, trail, name(m));
    const mark = document.createElement("span");
    active.timeText = document.createTextNode(clock.time.toFixed(6));
    mark.append(head, active.timeText, tail);
    pre.replaceChildren(mark, body);
  }
  function updateClockUI() {
    const running = active.clock.playing;
    el("lab-play").innerHTML = running ? pauseIcon : playIcon;
    setTitle("lab-play", running ? tr("暂停", "Pause") : tr("播放", "Play"));
    el("lab-speed").value = String(active.clock.speed);
    el("lab-trail").setAttribute("aria-pressed", String(active.trail));
    showSource();
  }
  let animation = 0;
  function displayFrame() {
    const { exp, clock, trail } = active,
      k = Math.round(clock.time * 60);
    paintLab(exp, clock.time, trail);
    drawGraph();
    el("lab-time").textContent = (k / 60).toFixed(2) + " / 3 s";
    el("lab-scrub").value = k;
    active.timeText.nodeValue = clock.time.toFixed(6);
  }
  function animate(ms) {
    animation = 0;
    if (!active || !panel.open || document.hidden) return;
    const a = active.clock;
    a.tick(ms);
    displayFrame();
    if (a.playing) animation = requestAnimationFrame(animate);
  }
  function refreshLab() {
    cancelAnimationFrame(animation);
    active.clock.sync();
    updateClockUI();
    animate(performance.now());
  }
  function reconfigure() {
    const { m, p, clock } = active;
    active.exp = makeExperiment(m.model, p);
    active.clock = createClock(active.exp, clock.speed, clock.time, clock.playing);
    plotData();
    refreshLab();
  }
  function makeFields() {
    const form = el("lab-fields");
    form.replaceChildren();
    for (const d of active.m.params) {
      const row = document.createElement("div");
      row.className = "atlas-param";
      row.innerHTML =
        '<div class="atlas-pname"><label></label><div class="atlas-read"><input type="number"><span></span></div></div><input type="range"><div class="atlas-limits"><span></span><button></button><span></span></div>';
      const label = row.querySelector("label"),
        num = row.querySelector("input[type=number]"),
        range = row.querySelector("input[type=range]"),
        notes = row.querySelector(".atlas-limits");
      const title = tr(d.zh, d.en),
        unit = /[\u3400-\u9fff]/.test(d.unit) ? tr(d.unit, "—") : d.unit === "1" ? tr("无量纲", "—") : d.unit;
      label.textContent = title;
      label.htmlFor = num.id = "atlas-input-" + d.key;
      row.querySelector(".atlas-read span").textContent = unit;
      for (const control of [num, range]) {
        Object.assign(control, { min: d.min, max: d.max, step: d.step, value: active.p[d.key] });
        control.setAttribute("aria-label", title + " · " + unit);
      }
      notes.firstChild.textContent = d.min;
      notes.lastChild.textContent = d.max;
      notes.children[1].textContent = tr("默认 ", "Default ") + d.def;
      notes.children[1].title = tr("恢复此项默认值", "Restore this default");
      const fill = () =>
        range.style.setProperty("--part", ((range.value - d.min) * 100) / (d.max - d.min) + "%");
      function apply(value, keepText = false) {
        range.value = value;
        const fixed = Number(range.value);
        if (!keepText) num.value = fixed;
        fill();
        if (active.p[d.key] === fixed) return;
        active.p[d.key] = fixed;
        reconfigure();
      }
      notes.children[1].onclick = () => apply(d.def);
      range.oninput = () => apply(range.value);
      num.oninput = () => {
        if (num.value !== "" && num.validity.valid) apply(num.value, true);
      };
      num.onchange = num.onblur = () => apply(num.value === "" ? range.value : num.value);
      num.onkeydown = (e) => {
        if (e.key === "Enter") num.blur();
      };
      fill();
      const m = active.m;
      if (d.key === m.params[0].key) {
        row.classList.add("key");
        form.prepend(row);
      } else form.append(row);
    }
  }
  function setTab(code, expand = true) {
    panel.dataset.mode = expand ? (code ? "code" : "adjust") : "view";
    el("lab-extra").hidden = !expand;
    panel.scrollTop = 0;
    el("lab-tools").hidden = el("lab-reset").hidden = code;
    el("lab-lang-code").hidden = el("lab-save").hidden = !code;
    el("lab-values").hidden = code;
    el("lab-script").hidden = !code;
    el("lab-tune").setAttribute("aria-pressed", String(expand && !code));
    el("lab-code").setAttribute("aria-pressed", String(expand && code));
    find(".lab-scroll").scrollTop = 0;
  }
  let copiedTimer;
  function open(m, fromCard = true) {
    const p = defaults(m),
      exp = makeExperiment(m.model, p),
      clock = createClock(exp, 1, fromCard ? (m.clock?.time ?? m.phase) : m.phase, !reduce.matches);
    active = { m, p, exp, clock, trail: m.trace };
    const [qzh, qen, unit] = m.probe;

    el("lab-name").textContent = name(m);
    el("lab-equation").textContent = m.formula;
    el("lab-note").textContent = languageCode() === "zh-Hant" ? m.hant : tr(m.zh, m.desc);
    el("lab-method").textContent = tr("参数化粒子轨迹 · 3 秒循环", "Parametric particle paths · 3 s loop");
    el("lab-quantity").textContent = tr(qzh, qen) + "  (" + unit + ")";
    setTitle("lab-tune", tr("调节参数", "Adjust"));
    setTitle("lab-code", tr("查看代码", "View code"));
    el("lab-model").textContent = tr("查看运动模型", "About this model");
    el("lab-tools").textContent = tr("参数", "Parameters");
    el("lab-lang-code").textContent = tr("代码", "Code");
    el("lab-reset").textContent = tr("恢复默认", "Reset defaults");
    el("lab-runtime").textContent = tr(
      "HTML + JavaScript · Canvas 2D，无外部依赖。保存为 .html 后直接打开。包含当前进度、倍率和轨迹状态，点击画面切换播放。",
      "HTML + JavaScript · Canvas 2D, no dependencies. Save as .html. Includes playhead, speed and trails. Click the canvas to toggle playback.",
    );
    el("lab-save").textContent = tr("下载 .html", "Save .html");
    el("lab-save").href = "#";
    el("lab-save").download = m.id + ".html";
    clearTimeout(copiedTimer);
    find("#lab-copy span").textContent = tr("复制", "Copy");
    setTitle("lab-close", tr("关闭", "Close"));
    setTitle("lab-start", tr("从头播放", "Restart"));

    setTitle("lab-speed", tr("播放倍率", "Playback speed"));
    setTitle("lab-trail", tr("显示轨迹", "Show trails"));
    setTitle("lab-view", tr("左右拖动查看任意时刻", "Drag horizontally to scrub"));
    setTitle("lab-scrub", tr("拖动查看曲线和运动", "Scrub time"));
    find("#lab-trail span").textContent = tr("轨迹", "Trails");
    makeFields();
    plotData();
    setTab(false, false);
    if (!panel.open) {
      panel.showModal();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches && m.card.getClientRects().length) {
        const from = m.card.querySelector("canvas").getBoundingClientRect(),
          to = el("lab-view").getBoundingClientRect();
        const scale = from.width / to.width;
        const x = from.x + from.width / 2 - to.x - to.width / 2,
          y = from.y + from.height / 2 - to.y - to.height / 2;
        panel.animate(
          [
            { transform: "translate(" + x + "px," + y + "px) scale(" + scale + ")", opacity: 0.45 },
            { transform: "none", opacity: 1 },
          ],
          { duration: 265, easing: "cubic-bezier(.2,.8,.22,1)" },
        );
      }
    }
    panel.scrollTop = 0;
    find(".lab-theory").open = false;
    wake();
    refreshLab();
  }
  function toggle() {
    active.clock.playing = !active.clock.playing;
    if (active.clock.playing && active.clock.time >= 3) active.clock.seek(0);
    refreshLab();
  }
  function seek(t) {
    active.clock.playing = false;
    active.clock.seek(t);
    refreshLab();
  }

  el("lab-play").onclick = toggle;
  el("lab-start").onclick = () => {
    active.clock.seek(0);
    active.clock.playing = true;
    refreshLab();
  };
  el("lab-speed").onchange = (e) => {
    active.clock.speed = Number(e.target.value);
    refreshLab();
  };
  el("lab-trail").onclick = () => {
    active.trail = !active.trail;
    refreshLab();
  };
  el("lab-scrub").oninput = (e) => seek(Number(e.target.value) / 60);
  el("lab-reset").onclick = () => {
    active.p = defaults(active.m);
    active.trail = active.m.trace;
    active.clock.speed = 1;
    makeFields();
    reconfigure();
  };
  el("lab-tune").onclick = () => setTab(false, panel.dataset.mode !== "adjust");
  el("lab-code").onclick = () => setTab(true, panel.dataset.mode !== "code");

  el("lab-close").onclick = () => panel.close();
  panel.onclick = (e) => {
    if (e.target === panel) panel.close();
  };
  panel.onclose = () => {
    cancelAnimationFrame(animation);
    active = null;
    el("lab-fields").replaceChildren();
    el("lab-source").replaceChildren();
    wake();
  };
  panel.onkeydown = (e) => {
    if (e.target.closest("button, input,select,a,pre")) return;
    if (e.key === " ") {
      e.preventDefault();
      toggle();
    }
  };
  const surface = el("lab-view");
  let drag = null;
  surface.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    surface.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, t: active.clock.time };
  };
  surface.onpointermove = (e) => {
    if (!drag || !surface.hasPointerCapture(e.pointerId)) return;
    seek(drag.t + (3 * (e.clientX - drag.x)) / Math.min(surface.clientWidth, surface.clientHeight));
  };
  surface.onlostpointercapture = () => (drag = null);
  el("lab-save").onclick = (e) => {
    const url = URL.createObjectURL(
      new Blob([el("lab-source").textContent], { type: "text/html;charset=utf-8" }),
    );
    e.currentTarget.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  el("lab-copy").onclick = async () => {
    const text = el("lab-source").textContent;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const a = document.createElement("textarea");
      a.value = text;
      a.style.cssText = "position:fixed;left:-10000px;top:0";
      panel.append(a);
      a.select();
      try {
        ok = document.execCommand("copy");
      } catch {}
      a.remove();
    }
    if (!ok) {
      setTab(true);
      const selection = getSelection();
      selection.selectAllChildren(el("lab-source"));
    }
    const caption = find("#lab-copy span");
    clearTimeout(copiedTimer);
    caption.textContent = ok ? tr("已复制", "Copied") : tr("已选中，手动复制", "Selected · copy manually");
    copiedTimer = setTimeout(() => (caption.textContent = tr("复制", "Copy")), 1750);
  };
  document.addEventListener("visibilitychange", () => {
    wake();
    if (active) refreshLab();
  });
  new ResizeObserver(() => {
    if (active && panel.open) drawGraph();
  }).observe(el("lab-plot"));

  return { open, panel };
}
