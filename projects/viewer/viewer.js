function createView(
  pane,
  k,
  { word: word2, photoName: photoName2, neighbor: neighbor2, posterFor: posterFor2 },
) {
  let item = items[k];
  const art = pane.querySelector(".se-canvas"),
    play = pane.querySelector(".se-play"),
    status = pane.querySelector(".se-status");
  let { f, aspect, ax, ay, pivot, back } = item;
  let gpu,
    worker,
    dead = false,
    loaded = false,
    job = false,
    raf = 0,
    prev = 0,
    playing = false,
    phase = 0,
    sorted = [0, -1, 0],
    inSight = true;
  const base = { a: 0, e: 0, z: 1, x: 0, y: 0 };
  let target = { ...base },
    cur = { ...base };
  const camera = (q) => {
    const a = (q.a * Math.PI) / 180,
      e = (q.e * Math.PI) / 180,
      ca = Math.cos(a),
      sa = Math.sin(a),
      ce = Math.cos(e),
      se = Math.sin(e);
    const R = [ca, sa, 0],
      U = [-sa * se, ca * se, ce],
      v = [sa * ce, -ca * ce, se];
    const eye = [pivot * v[0], pivot * (1 + v[1]), pivot * v[2]];
    const fw = (0.45 * art.clientWidth) / Math.max(1, art.clientHeight),
      fh = 0.466;
    let fit = 1 / (0.932 * f);
    for (const d of [5.695, back]) {
      const hw = (aspect * d) / (2 * f),
        hh = d / (2 * f);
      const poly = [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh],
      ].map(([x, z]) => {
        const px = x - eye[0],
          py = d - eye[1],
          pz = z - eye[2],
          den = -(px * v[0] + py * v[1] + pz * v[2]);
        return [(px * R[0] + py * R[1]) / den, (px * U[0] + py * U[1] + pz * U[2]) / den];
      });
      for (let j = 0; j < 4; j++) {
        const [x, y] = poly[j],
          [s, t] = poly[(j + 1) % 4],
          nx = t - y,
          ny = x - s;
        fit = Math.min(fit, (nx * x + ny * y) / (fw * Math.abs(nx) + fh * Math.abs(ny)));
      }
    }
    const h = fit / q.z,
      mx = fw * (fit - h),
      my = fh * (fit - h);
    return { R, U, v, eye, h, o: [limit(q.x, -mx, mx), limit(q.y, -my, my)] };
  };
  const dock = pane.querySelector(".se-dock"),
    tools = dock.querySelector(".se-tools"),
    modes = tools.querySelector(".se-modes");
  const hint = dock.querySelector(".se-hint"),
    buttons = Array.from(tools.querySelectorAll("button"));
  const byTool = Object.fromEntries(buttons.map((b) => [b.dataset.tool, b]));
  let hintTimer,
    hoverTimer,
    mode = "orbit",
    frozen = false,
    unavailable = false;
  let momentum = { a: 0, e: 0, z: 0, x: 0, y: 0 },
    origin = { ...base };
  const zero = () => {
    for (const key in momentum) momentum[key] = 0;
  };
  function hideHint() {
    clearTimeout(hintTimer);
    clearTimeout(hoverTimer);
    hint.removeAttribute("data-show");
  }
  function hintText(text2, delay = 1e3) {
    hideHint();
    if (playing) return;
    hint.textContent = text2;
    hint.setAttribute("data-show", "");
    hintTimer = setTimeout(hideHint, delay);
  }
  function syncMode() {
    modes.dataset.mode = mode;
    for (const m of ["orbit", "pan"]) byTool[m].setAttribute("aria-pressed", String(m === mode));
    byTool.out.disabled = target.z <= 1.0001;
    byTool.in.disabled = target.z >= 4.1999;
    art.style.cursor = mode === "pan" ? "move" : "";
  }
  function updateLabels() {
    play.title = word2(playing ? "pause" : "play");
    play.setAttribute("aria-label", play.title);
    play.setAttribute("aria-pressed", String(playing));
    play.setAttribute("aria-expanded", String(!playing && !unavailable));
    tools.inert = playing || hidden || unavailable;
    tools.setAttribute("aria-label", word2("tools"));
    for (const b of buttons) b.setAttribute("aria-label", word2(b.dataset.tool));
    art.setAttribute("aria-label", photoName2(k) + ". " + word2("drag"));
    syncMode();
    hideHint();
  }
  function constrain() {
    if (loaded && transition) stopFX();
    target.a = limit(target.a, -ax, ax);
    target.e = limit(target.e, -ay, ay);
    [target.x, target.y] = camera(target).o;
    wake();
  }
  function wake() {
    if (!raf && !dead && !frozen && !hidden && !transition && loaded && inSight && !document.hidden)
      raf = requestAnimationFrame(draw);
  }
  function draw(t) {
    raf = 0;
    if (dead || hidden || frozen || !loaded || !inSight || !art.clientWidth) return;
    const dt = prev ? limit((t - prev) * 1e-3, 0, 0.05) : 1 / 60;
    prev = t;
    if (playing) {
      phase += dt;
      const u = Math.max(0, phase - 0.12),
        mix = 1 - (1 + u * 4.8) * Math.exp(-4.8 * u);
      target.a = origin.a * (1 - mix) + ax * 0.87 * Math.sin(u * 0.303) * mix;
      target.e = origin.e * (1 - mix) + ay * 0.63 * Math.sin(u * 0.469) * mix;
      target.z = 1 + (origin.z - 1) * (1 - mix);
      target.x = origin.x * (1 - mix);
      target.y = origin.y * (1 - mix);
    }
    let again = false;
    for (const key in cur) {
      const goal = target[key],
        v = momentum[key];
      if (reduce.matches || (Math.abs(goal - cur[key]) < 15e-6 && Math.abs(v) < 45e-5)) {
        cur[key] = goal;
        momentum[key] = 0;
      } else {
        const direct = fingers.size > 0;
        [cur[key], momentum[key]] = integrate(
          cur[key],
          v,
          goal,
          dt,
          direct ? 52 : playing ? 24 : 18.5,
          direct ? 0.93 : playing ? 0.94 : 0.84,
        );
        again = true;
      }
    }
    cur.z = limit(cur.z, 1, 4.2);
    cur.a = limit(cur.a, -ax, ax);
    cur.e = limit(cur.e, -ay, ay);
    const c = camera(cur);
    [cur.x, cur.y] = c.o;
    if (!job && sorted.some((p, i) => Math.abs(p - c.v[i]) > (again || playing ? 11e-4 : 2e-6))) {
      activeScene.job = job = true;
      worker.postMessage({ v: c.v });
    }
    gpu.draw(c, again || playing || job);
    if (again || playing) wake();
    else prev = 0;
  }
  function run(flag) {
    if (unavailable || playing === flag) return;
    if (flag) {
      phase = 0;
      origin = { ...cur };
      mode = "orbit";
      fingers.clear();
    }
    target = { ...cur };
    zero();
    prev = 0;
    playing = flag;
    updateLabels();
    wake();
  }
  function freeze(flag) {
    frozen = flag;
    prev = 0;
    hideHint();
    if (flag) {
      cancelAnimationFrame(raf);
      raf = 0;
      clearTimeout(warming);
    } else {
      wake();
      warm();
    }
  }
  function reset() {
    run(false);
    mode = "orbit";
    target = { ...base };
    syncMode();
    wake();
  }
  function pan(dx, dy) {
    const fact = camera(target).h / art.clientHeight;
    target.x -= dx * fact;
    target.y += dy * fact;
    constrain();
  }
  function turn3(dx, dy) {
    target.a += (dx * ax * 2.85) / art.clientWidth / Math.sqrt(target.z);
    target.e += (dy * ay * 3.35) / art.clientHeight / Math.sqrt(target.z);
    constrain();
  }
  function zoom(by, x, y) {
    const old = camera(target),
      box = art.getBoundingClientRect();
    target.z = limit(target.z * by, 1, 4.2);
    if (target.z < 1.0001) {
      target.z = 1;
      mode = "orbit";
    }
    const dh = old.h - camera(target).h;
    target.x += ((x - box.left - box.width / 2) / box.height) * dh;
    target.y += ((box.height / 2 - (y - box.top)) / box.height) * dh;
    constrain();
    syncMode();
  }
  function magnify(by) {
    const r = art.getBoundingClientRect();
    zoom(by, r.left + r.width / 2, r.top + r.height / 2);
    hintText(Math.round(target.z * 100) + "%", 815);
  }
  for (const b of buttons) {
    const name = b.dataset.tool;
    b.onclick = () => {
      if (name === "in" || name === "out") return magnify(name === "in" ? 1.35 : 1 / 1.35);
      if (name === "reset") reset();
      else {
        mode = name;
        if (mode === "pan" && target.z < 1.05) magnify(1.45);
        syncMode();
      }
      hintText(word2(name));
    };
    b.onpointerenter = (e) => {
      if (e.pointerType !== "mouse" || b.disabled) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => hintText(word2(name), 2100), 460);
    };
    b.onpointerleave = () => clearTimeout(hoverTimer);
    b.onfocus = () => {
      if (b.matches(":focus-visible")) hintText(word2(name), 1700);
    };
  }
  const fingers = /* @__PURE__ */ new Map();
  let tap = 0,
    start = null,
    moved = false;
  function pair() {
    const [a, b] = fingers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
  }
  art.onpointerdown = (e) => {
    if (unavailable) return;
    e.stopPropagation();
    hideHint();
    run(false);
    art.setPointerCapture(e.pointerId);
    start = { x: e.clientX, y: e.clientY };
    moved = fingers.size > 0;
    fingers.set(e.pointerId, start);
  };
  art.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return;
    const { clientX: x, clientY: y } = e,
      p = fingers.get(e.pointerId),
      old = fingers.size === 2 ? pair() : null;
    if (Math.hypot(x - start.x, y - start.y) > 4) moved = true;
    fingers.set(e.pointerId, { x, y });
    if (old) {
      const b = pair();
      if (old.d > 5 && b.d > 5) zoom(b.d / old.d, b.x, b.y);
      pan(b.x - old.x, b.y - old.y);
    } else if (fingers.size === 1) {
      if (e.shiftKey || e.buttons & 6 || mode === "pan") pan(x - p.x, y - p.y);
      else turn3(x - p.x, y - p.y);
    }
  };
  art.onpointerup = (e) => {
    fingers.delete(e.pointerId);
    if (e.pointerType === "touch" && !moved && !fingers.size) {
      const t = performance.now();
      if (tap && t - tap < 325) {
        reset();
        tap = 0;
      } else tap = t;
    }
  };
  art.onlostpointercapture = art.onpointercancel = (e) => fingers.delete(e.pointerId);
  art.oncontextmenu = (e) => e.preventDefault();
  art.ondblclick = reset;
  art.addEventListener(
    "wheel",
    (e) => {
      if (!loaded) return;
      e.preventDefault();
      run(false);
      zoom(
        Math.exp(limit(-e.deltaY * (e.ctrlKey ? 0.012 : 2e-3) * (e.deltaMode ? 16 : 1), -0.39, 0.39)),
        e.clientX,
        e.clientY,
      );
      hintText(Math.round(target.z * 100) + "%", 630);
    },
    { passive: false },
  );
  art.onkeydown = (e) => {
    if (unavailable) return;
    if (e.key === " ") {
      e.preventDefault();
      if (!e.repeat) run(!playing);
    }
    if (e.key === "0") reset();
    if (e.key === "+" || e.key === "=" || e.key === "-") {
      e.preventDefault();
      run(false);
      magnify(e.key === "-" ? 1 / 1.35 : 1.35);
    }
    if (e.shiftKey && e.key.startsWith("Arrow")) {
      e.preventDefault();
      e.stopPropagation();
      run(false);
      (mode === "pan" ? pan : turn3)(
        (e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0) * 28,
        (e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0) * 28,
      );
    }
  };
  play.onclick = (e) => {
    e.stopPropagation();
    run(!playing);
  };
  const reduceChanged = () => {
    if (reduce.matches) run(false);
  };
  reduce.addEventListener("change", reduceChanged);
  const ro = new ResizeObserver(wake);
  ro.observe(art);
  const observer = new IntersectionObserver(([r]) => {
    inSight = r.isIntersecting;
    if (inSight) {
      wake();
      warm();
    }
  });
  observer.observe(pane);
  const cache = /* @__PURE__ */ new Map();
  let warming = 0,
    debounce = 0,
    animation = 0,
    runId = 0,
    transition = null,
    lastDirection = 1,
    hidden = false;
  let activeScene = null,
    bridging = false;
  function remove(i) {
    const entry = cache.get(i);
    if (!entry) return;
    entry.worker.terminate();
    entry.drop?.();
    cache.delete(i);
  }
  function trim() {
    const keep = [k, neighbor2(1), neighbor2(-1)];
    for (const index2 of cache.keys()) if (!keep.includes(index2)) remove(index2);
  }
  function warm() {
    clearTimeout(warming);
    if (dead || hidden || document.hidden || !loaded || !inSight || frozen) return;
    warming = setTimeout(
      () => {
        if (hidden || dead || fingers.size || document.hidden || !inSight) {
          warm();
          return;
        }
        for (const i of [neighbor2(lastDirection), neighbor2(-lastDirection)])
          if (!cache.has(i)) {
            prepareScene(i);
            return;
          }
      },
      transition ? 195 : 165,
    );
  }
  function prepareScene(i) {
    if (cache.has(i) || dead || hidden || !gpu) return cache.get(i);
    const w = new Worker(workerURL);
    const e = { i, worker: w, job: false };
    cache.set(i, e);
    const fail = (err) => {
      if (cache.get(i) !== e) return;
      remove(i);
      if (i === k) failed(err);
    };
    w.onerror = fail;
    w.onmessage = ({ data: d }) => {
      if (dead || cache.get(i) !== e) return;
      if (d.error) {
        fail(d.error);
        return;
      }
      if (d.model) {
        if (d.order.length !== 1080720) {
          fail("invalid order");
          return;
        }
        e.initial = d.order;
        e.drop = gpu.stage(d.model, (texture) => {
          if (dead || cache.get(i) !== e) return;
          e.tex = texture;
          if (i === k && !hidden) activate(e);
          else warm();
        });
      } else {
        e.job = false;
        if (e === activeScene) {
          sorted = d.v;
          job = false;
          gpu.update(d.order);
          wake();
        }
        w.postMessage({ recycle: d.order.buffer }, [d.order.buffer]);
      }
    };
    sceneData(items[i])
      .then(([modelUrl, decoderUrl]) => {
        if (!dead && cache.get(i) === e) w.postMessage({ modelUrl, decoderUrl, v: [0, -1, 0] });
      })
      .catch(fail);
    return e;
  }
  function failed(why) {
    if (dead) return;
    stopFX();
    loaded = false;
    activeScene = null;
    unavailable = true;
    dock.hidden = true;
    playing = false;
    updateLabels();
    art.classList.remove("ready", "showing");
    status.hidden = false;
    if (posterFor2(k) !== pane.querySelector(".se-still"))
      pane.querySelector(".se-still").replaceWith(posterFor2(k));
    status.textContent = word2("fallback");
    play.hidden = true;
    console.warn("Season", k, why);
  }
  function stopFX() {
    cancelAnimationFrame(animation);
    animation = 0;
    transition = null;
  }
  function activate(e) {
    if (!e.tex || hidden || dead || e.i !== k) return;
    if (bridging && transition && transition.progress > 0.11) {
      transition.pending = e;
      return;
    }
    activeScene = e;
    worker = e.worker;
    job = e.job;
    sorted = [0, -1, 0];
    loaded = true;
    gpu.use(e.tex, e.initial);
    const c = camera(cur);
    if (bridging && !transition && !reduce.matches && gpu.capture()) {
      gpu.film(c);
      const bridge = (transition = { progress: 0, dir: 0, start: performance.now() });
      const blend = (now) => {
        if (bridge !== transition) return;
        const t = limit((now - bridge.start) / 195, 0, 1);
        gpu.blend(travel(t), 0);
        if (t < 1) animation = requestAnimationFrame(blend);
        else {
          stopFX();
          wake();
        }
      };
      gpu.blend(0, 0);
      animation = requestAnimationFrame(blend);
    } else if (transition) {
      gpu.film(c);
      gpu.blend(transition.progress, transition.dir);
    } else {
      gpu.draw(c, playing);
      gpu.prime();
    }
    bridging = false;
    art.classList.add("ready", "showing");
    status.hidden = true;
    play.hidden = false;
    wake();
    warm();
  }
  function beginFX(direction, poster, begin) {
    // 本地文件的跨源限制会阻止未缓存的图片上传至 WebGL。保留静态预览，等模型就绪。
    if (location.protocol === "file:" && !cache.get(k)?.tex) return;
    if (reduce.matches || !art.classList.contains("showing") || !gpu.capture()) return;
    let painted = false;
    if (!cache.get(k)?.tex && poster?.complete && poster.naturalWidth) {
      gpu.photograph(poster);
      bridging = painted = true;
    }
    const f2 = (transition = { progress: 0, dir: direction, start: begin, duration: swapDuration });
    const advance = (now) => {
      if (transition !== f2 || dead) return;
      if (!loaded && !painted) {
        if (poster?.complete && poster.naturalWidth) {
          gpu.photograph(poster);
          bridging = painted = true;
        } else {
          f2.start = now;
          animation = requestAnimationFrame(advance);
          return;
        }
      }
      const elapsed = limit((now - f2.start) / f2.duration, 0, 1);
      f2.progress = travel(elapsed);
      gpu.blend(f2.progress, direction);
      if (elapsed < 1) animation = requestAnimationFrame(advance);
      else {
        stopFX();
        if (f2.pending) activate(f2.pending);
        else if (loaded) wake();
      }
    };
    animation = requestAnimationFrame(advance);
  }
  function change(i, dir = 1, enter = false, begin = performance.now()) {
    if (dead) return;
    clearTimeout(debounce);
    clearTimeout(warming);
    cancelAnimationFrame(raf);
    raf = 0;
    stopFX();
    hideHint();
    bridging = false;
    if (enter || unavailable) playing = !reduce.matches;
    frozen = false;
    unavailable = false;
    dock.hidden = false;
    mode = "orbit";
    zero();
    origin = { ...base };
    hidden = false;
    activeScene = null;
    loaded = false;
    job = false;
    lastDirection = dir;
    k = i;
    item = items[i];
    ({ f, aspect, ax, ay, pivot, back } = item);
    cur = { ...base };
    target = { ...base };
    phase = 0;
    prev = 0;
    fingers.clear();
    art.classList.remove("ready");
    status.hidden = true;
    play.hidden = false;
    updateLabels();
    const poster = posterFor2(i);
    trim();
    try {
      if (!gpu) gpu = renderer(art);
      const existing = cache.get(k);
      beginFX(-dir, poster, begin);
      if (!transition) {
        art.classList.remove("showing");
        if (posterFor2(i) !== pane.querySelector(".se-still"))
          pane.querySelector(".se-still").replaceWith(posterFor2(i));
      }
      if (existing?.tex) activate(existing);
      else if (!existing) {
        const key = ++runId;
        const request = () => {
          if (!dead && !hidden && key === runId) prepareScene(i);
        };
        if (transition && poster.complete && poster.naturalWidth) debounce = setTimeout(request, 85);
        else request();
      }
    } catch (err) {
      failed(err);
    }
  }
  function suspend() {
    hidden = true;
    stopFX();
    freeze(true);
    clearTimeout(warming);
    clearTimeout(debounce);
    cancelAnimationFrame(raf);
    raf = 0;
    activeScene = null;
    loaded = false;
    art.classList.remove("ready", "showing");
    for (const j of cache.keys()) if (j !== k) remove(j);
  }
  art.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (dead) return;
    for (const i of cache.keys()) remove(i);
    gpu = null;
    failed("context lost");
  });
  art.addEventListener("webglcontextrestored", () => {
    if (!dead && !hidden) change(k);
  });
  return {
    updateLabels,
    wake,
    change,
    suspend,
    warm,
    freeze,
    dispose() {
      reduce.removeEventListener("change", reduceChanged);
      suspend();
      dead = true;
      for (const i of cache.keys()) remove(i);
      ro.disconnect();
      observer.disconnect();
      gpu?.dispose();
      gpu = null;
    },
  };
}
