const projectBook = (() => {
  var compact = matchMedia("(max-width:740px)");
  var root = document.getElementById("photography");
  var book = root.querySelector(".se-book");
  var sel = (s) => root.querySelector(s);
  var inside = (s) => spread.querySelector(s);
  var cover = sel(".se-cover");
  var intro = sel(".se-intro");
  var exit = sel(".se-exit");
  var spread = sel(".se-spread");
  var track = inside(".se-track");
  var menu = inside(".se-menu");
  var filter = inside(".se-filter");
  var panel = inside(".se-selector");
  var proof = sel(".se-proof");
  var live = sel(".se-live");
  var design = sel("#se-design");
  var slide = inside(".se-slide");
  var swatches = {
    all: "#98918b",
    spring: "#94b572",
    summer: "#5d9e9c",
    autumn: "#e48739",
    winter: "#839ab9",
  };
  var groups = Object.keys(swatches);
  var lang = 0;
  var active = false;
  var step = 0;
  var view = null;
  var turn = null;
  var current = 0;
  var season = "all";
  var order = [];
  var word = (k) => galleryLabels[k][lang];
  var num = (n) => String(n).padStart(2, "0");
  var photoName = (i) =>
    items[i].location[lang].replaceAll("|", lang === 0 ? " " : "，") || word("slot") + " " + num(i + 1);
  var label = (el, txt) => el.setAttribute("aria-label", txt);
  var values = (d) => [d.mm + " mm", "ƒ/" + d.ap, d.sh + " s", "ISO " + d.iso];
  var write = (container, values2, tag = "span") =>
    container.replaceChildren(
      ...values2.map((t) => {
        const n = document.createElement(tag);
        n.textContent = t;
        return n;
      }),
    );
  root.style.setProperty("--spring", spring);
  root.style.setProperty("--e", fade);
  var posters = /* @__PURE__ */ new Map();
  function posterFor(i, priority = "high") {
    if (!posters.has(i)) {
      const img = new Image();
      img.alt = "";
      img.draggable = false;
      img.decoding = "async";
      img.className = "se-still se-painted";
      if (items[i].placeholder) {
        img.style.background = 'center / contain no-repeat url("' + items[i].placeholder + '")';
        img.onload = () => img.style.removeProperty("background");
      }
      img.fetchPriority = priority;
      img.onerror = () => {
        img.onerror = null;
        img.classList.remove("se-painted");
        img.src = items[i].thumbnail;
      };
      img.src = items[i].preview;
      posters.set(i, img);
    }
    return posters.get(i);
  }
  const nearBook = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || !active || step || navigator.connection?.saveData) return;
    posterFor(current);
    const shell = new Image();
    shell.src = design.content.querySelector(".se-shell img").src;
  }, { rootMargin: "420px 0px" });
  nearBook.observe(root);
  let preloadTimer;
  function primeNeighbors() {
    clearTimeout(preloadTimer);
    const keep = [current, neighbor(1), neighbor(-1)];
    for (const i of posters.keys()) if (!keep.includes(i)) posters.delete(i);
    if (navigator.connection?.saveData) return;
    preloadTimer = setTimeout(() => {
      for (const i of keep.slice(1)) posterFor(i, "low");
    }, 300);
  }
  function neighbor(n) {
    return order[wrap(order.indexOf(current) + n)];
  }
  var dormant = 0;
  var cameraScreen = createScreen({ inside, getOrder: () => order, wrap });
  function describe() {
    const d = items[current],
      place = d.location[lang];
    if (!slide.childElementCount) return;
    write(inside(".se-meta h2"), place ? place.split("|") : []);
    inside(".se-lcd img").alt = photoName(current);
    label(inside(".se-z30"), word("zoomPhoto"));
    inside(".se-status").textContent = word("fallback");
    label(inside(".se-play"), word("play"));
    view?.updateLabels();
    live.textContent = photoName(current);
  }
  function proofOpen() {
    const d = items[current],
      q = (s) => proof.querySelector(s);
    view?.freeze(true);
    label(q("button"), word("dismiss"));
    label(proof, word("zoomPhoto"));
    q("img").src = items[current].original;
    q("img").alt = photoName(current);
    q("h2").textContent = d.location[lang].replaceAll("|", lang === 0 ? " " : "，");
    if (q("h2").textContent) proof.setAttribute("aria-labelledby", "se-proof-title");
    else proof.removeAttribute("aria-labelledby");
    q(".se-proof-when").textContent = d.date;
    q(".se-proof-gear").textContent = "Nikon Z 30  ·  NIKKOR Z DX " + d.lens + " ƒ/" + d.stop + " VR";
    write(q(".se-proof-stats"), values(d));
    q("small").hidden = !d.verified;
    q("small").textContent = d.verified ? word("exact") : "";
    proof.showModal();
    motion(
      proof,
      [
        { opacity: 0, transform: "translateY(15px) scale(.92)" },
        { opacity: 1, transform: "none" },
      ],
      440,
    );
  }
  var dismissing = false;
  function dismiss() {
    if (!proof.open || dismissing) return;
    dismissing = true;
    const a = motion(
      proof,
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "translateY(9px) scale(.955)" },
      ],
      210,
      fade,
    );
    if (!a) proof.close();
    else
      a.finished.then(
        () => proof.close(),
        () => {},
      );
  }
  proof.querySelector("button").onclick = dismiss;
  proof.oncancel = (e) => {
    e.preventDefault();
    dismiss();
  };
  proof.onclick = (e) => {
    if (e.target === proof || e.target.tagName === "IMG") dismiss();
  };
  proof.onclose = () => {
    dismissing = false;
    proof.querySelector("img").removeAttribute("src");
    view?.freeze(false);
  };
  function display(i, animate = true) {
    const before = order.indexOf(current),
      after = order.indexOf(i),
      distance = after - before;
    const dir = Math.sign(Math.abs(distance) > order.length / 2 ? -distance : distance) || 1;
    current = i;
    const d = items[i],
      q = (s) => slide.querySelector(s);
    if (!slide.childElementCount) {
      slide.append(design.content.cloneNode(true));
      q(".se-z30").onclick = proofOpen;
      const shell = q(".se-shell img");
      if (!shell.naturalWidth) {
        shell.style.background = 'center / 100% 100% no-repeat url("' + contactSheet.shell + '")';
        shell.onload = () => shell.style.removeProperty("background");
      }
    }
    q("time").textContent = d.date;
    q("time").dateTime = d.date.replaceAll(".", "-");
    q(".se-meta small").textContent = "© " + (d.date.slice(0, 4) || "2026") + " ShawnPang";
    const lens = slide.querySelectorAll(".se-kit span");
    lens[0].textContent = "NIKKOR Z DX " + d.lens;
    lens[1].textContent = "ƒ/" + d.stop + " VR";
    write(q(".se-data"), values(d), "i");
    const begin = performance.now();
    posterFor(i);
    primeNeighbors();
    cameraScreen.expose(i, dir, animate, begin);
    q(".se-art").style.setProperty("--ar", (d.aspect * 0.932) / 0.9);
    slide.dataset.i = String(i);
    if (!view) view = createView(slide, i, { word, photoName, neighbor, posterFor });
    view.change(i, dir, !animate, begin);
    describe();
    if (animate && !reduce.matches) {
      for (const el of [q(".se-meta"), q(".se-settings"), inside(".se-number b")]) {
        motion(
          el,
          [
            { opacity: 0.22, translate: "0 " + dir * 7 + "px" },
            { opacity: 1, translate: "0 0" },
          ],
          440,
          settling,
        );
      }
    }
  }
  function setLanguage(l) {
    lang = Math.max(0, ["en", "zh-Hans", "zh-Hant"].indexOf(l));
    intro.querySelector("h1").innerHTML =
      word("about") + "<strong>" + word("photo") + "<br>" + word("portfolio") + "</strong>";
    intro.querySelector(".se-open span").textContent = word("open");
    exit.title = word("exit");
    for (const [el, k] of [
      [book, "book"],
      [cover, "open"],
      [exit, "exit"],
      [track, "list"],
      [inside(".se-up"), "up"],
      [inside(".se-down"), "down"],
      [menu, "filter"],
    ])
      label(el, word(k));
    for (const t of track.children) label(t, photoName(+t.dataset.i));
    refreshMenu();
    describe();

  }
  var indices = (g) => items.flatMap((d, i) => (g === "all" || d.season === g ? [i] : []));
  const seasonMarks = {
    all: '<path fill="currentColor" stroke="none" d="M11 2a10 10 0 0 0-9 9h9zm2 0v9h9a10 10 0 0 0-9-9M2 13a10 10 0 0 0 9 9v-9zm11 0v9a10 10 0 0 0 9-9z"/>',
    spring: '<path d="M5 17C2 7 12 5 20 4c0 10-4 16-12 14M4 21 15 10"/>',
    summer:
      '<circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    autumn:
      '<path fill="currentColor" stroke="none" d="m12 2 3 5 2-1-1 6 4-3v3l2 1-6 5H8l-6-5 2-1V9l4 3-1-6 2 1Z"/><path d="M12 17v4"/>',
    winter:
      '<path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10.5l3.7-1L6.7 6M20 13.5l-3.7 1 1 3.5M4 13.5l3.7 1-1 3.5M20 10.5l-3.7-1 1-3.5"/>',
  };
  function seasonMark(key) {
    return (
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      seasonMarks[key] +
      "</svg>"
    );
  }
  function refreshMenu() {
    filter.querySelector("i").innerHTML = seasonMark(season);
    filter.querySelector("b").textContent = word(season);
    filter.style.setProperty("--swatch", swatches[season]);
    label(filter, word("filter") + " · " + word(season));
    menu.replaceChildren();
    for (const g of groups) {
      const count = indices(g).length,
        b = document.createElement("button");
      b.dataset.season = g;
      b.setAttribute("role", "menuitemradio");
      b.setAttribute("aria-checked", String(season === g));
      b.innerHTML = "<i>" + seasonMark(g) + "</i>" + word(g) + "<span>" + num(count) + "</span>";
      b.style.setProperty("--swatch", swatches[g]);
      b.disabled = !count;
      b.onclick = () => {
        closeMenu(true);
        season = g;
        refreshMenu();
        populate();
      };
      menu.append(b);
    }
  }
  function closeMenu(focus = false) {
    if (menu.hidden || menu.inert) return;
    filter.setAttribute("aria-expanded", "false");
    if (focus) filter.focus({ preventScroll: true });
    menu.inert = true;
    const a = motion(
      menu,
      [
        { opacity: 1, scale: "1" },
        { opacity: 0, scale: ".95 .9" },
      ],
      190,
      fade,
    );
    if (a)
      a.finished.then(
        () => {
          if (menu.inert) menu.hidden = true;
        },
        () => {},
      );
    else menu.hidden = true;
  }
  function openMenu() {
    menu.hidden = menu.inert = false;
    filter.setAttribute("aria-expanded", "true");
    motion(
      menu,
      [
        { opacity: 0, scale: ".91 .76" },
        { opacity: 1, scale: "1" },
      ],
      455,
    );
    menu.querySelector("[aria-checked=true]").focus({ preventScroll: true });
  }
  filter.onclick = () => (menu.hidden || menu.inert ? openMenu() : closeMenu(true));
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!menu.hidden && !menu.inert && !panel.contains(e.target)) closeMenu();
    },
    true,
  );
  document.addEventListener("focusin", (e) => {
    if (!menu.hidden && !menu.inert && !panel.contains(e.target)) closeMenu();
  });
  panel.onkeydown = (e) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End", "Escape"].includes(e.key)) return;
    if (e.key === "Escape" && (menu.hidden || menu.inert)) return;
    e.stopPropagation();
    e.preventDefault();
    if (e.key === "Escape") return closeMenu(true);
    if (menu.hidden || menu.inert) return openMenu();
    const b = [...menu.querySelectorAll("button:enabled")],
      idx = b.indexOf(document.activeElement);
    b[
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? b.length - 1
          : (idx + b.length + (e.key === "ArrowUp" ? -1 : 1)) % b.length
    ].focus({ preventScroll: true });
  };
  var pos = 0;
  var dest = 0;
  var frame = 0;
  var drag = null;
  var ignore = 0;
  function wrap(x, count = order.length) {
    return ((x % count) + count) % count;
  }
  function paint() {
    const tot = order.length,
      phone = compact.matches;
    Array.from(track.children).forEach((el, j) => {
      const dist = tot > 4 ? wrap(j - pos + tot / 2) - tot / 2 : j - pos,
        r = Math.abs(dist),
        s = Math.min(r, 1);
      const off = dist * (phone ? 102 : 111.1);
      el.style.setProperty("--offset", off + "%");
      el.style.setProperty("--s", 1 - (phone ? 0.16 : 0.081) * s);
      el.style.setProperty("--alpha", Math.max(0, 1 - s * 0.095 - Math.max(0, r - 1) * 0.24));
      el.style.pointerEvents = r > 2.95 ? "none" : "";
      el.style.zIndex = String(10 - Math.round(r));
    });
  }
  var velocity = 0;
  var lastStep = 0;
  function settle(now = performance.now()) {
    const dt = lastStep ? limit((now - lastStep) * 1e-3, 0, 0.05) : 0;
    lastStep = now;
    frame = 0;
    [pos, velocity] = integrate(pos, velocity, dest, dt, 22, 0.79);
    if (reduce.matches || (Math.abs(dest - pos) < 7e-4 && Math.abs(velocity) < 0.015)) {
      pos = dest;
      velocity = lastStep = 0;
    } else frame = requestAnimationFrame(settle);
    paint();
  }
  function updateThumbs() {
    const j = order.indexOf(current),
      hasFocus = track.contains(document.activeElement);
    for (const [n, el] of Array.from(track.children).entries()) {
      el.setAttribute("aria-selected", String(n === j));
      el.tabIndex = n === j ? 0 : -1;
      if (hasFocus && n === j) el.focus({ preventScroll: true });
    }
    inside(".se-number b").textContent = num(j + 1);
    inside(".se-number em").textContent = num(order.length);
  }
  function select(j, snap = true) {
    const idx = wrap(j);
    if (order[idx] !== current) {
      display(order[idx]);
      updateThumbs();
    }
    if (!snap) return;
    dest = order.length > 4 ? pos + wrap(idx - pos + order.length / 2) - order.length / 2 : idx;
    if (!frame) settle();
  }
  function move(n) {
    if (step === 1 && !turn) select(order.indexOf(current) + n);
  }
  function populate() {
    const nextList = indices(season);
    if (order.length && order.join() === nextList.join()) return;
    cancelAnimationFrame(frame);
    frame = velocity = lastStep = 0;
    order = nextList;
    if (!order.includes(current)) display(order[0], step === 1);
    track.replaceChildren();
    for (const [j, i] of order.entries()) {
      const el = document.createElement("button");
      el.className = "se-thumb";
      el.dataset.i = i;
      el.setAttribute("role", "option");
      label(el, photoName(i));
      el.innerHTML = '<img alt="" draggable="false">';
      el.firstChild.decoding = "async";
      const distance = Math.abs(j - order.indexOf(current));
      el.firstChild.fetchPriority = i === current ? "high" :
        Math.min(distance, order.length - distance) <= 2 ? "auto" : "low";
      el.firstChild.src = items[i].thumbnail;
      el.onclick = (e) => {
        if (e.detail && performance.now() < ignore) return;
        select(j);
      };
      track.append(el);
    }
    pos = dest = order.indexOf(current);
    updateThumbs();
    paint();
  }
  inside(".se-up").onclick = () => move(-1);
  inside(".se-down").onclick = () => move(1);
  compact.addEventListener("change", () => {
    if (turn) turn.finish();
    paint();
  });
  var wheel = 0;
  var wtime = 0;
  var lock = 0;
  track.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.metaKey || drag) return;
      e.preventDefault();
      const now = performance.now();
      const v = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 33 : 1);
      if (now - wtime > 115 || v * wheel < 0) wheel = 0;
      wtime = now;
      if (now < lock) return;
      wheel += v;
      if (Math.abs(wheel) >= 34) {
        move(Math.sign(wheel));
        wheel = 0;
        lock = now + 122;
      }
    },
    { passive: false },
  );
  track.onpointerdown = (e) => {
    if (turn || e.button || !e.isPrimary) return;
    ignore = 0;
    const t = e.target.closest(".se-thumb") || track;
    t.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, from: e.clientX, start: pos, moved: false };
  };
  track.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const diff = drag.from - e.clientX;
    if (Math.abs(diff) < 5 && !drag.moved) return;
    drag.moved = true;
    cancelAnimationFrame(frame);
    frame = velocity = lastStep = 0;
    pos = drag.start + diff / Math.max(1, track.firstChild.offsetWidth * (compact.matches ? 1.02 : 1.111));
    select(Math.round(pos), false);
    paint();
  };
  function dragEnd(e) {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.moved) {
      ignore = performance.now() + 240;
      select(Math.round(pos));
    }
    drag = null;
  }
  track.onpointerup = track.onlostpointercapture = track.onpointercancel = dragEnd;
  function pauseView() {
    clearTimeout(dormant);
    cameraScreen.clear();
    clearTimeout(preloadTimer);
    posters.clear();
    view?.suspend();
    dormant = setTimeout(() => {
      if (active && step === 1) return;
      view?.dispose();
      view = null;
      slide.replaceChildren();
    }, 12500);
  }
  function show(to) {
    step = to;
    root.dataset.step = String(step);
    root.dataset.busy = "0";
    cover.hidden = intro.hidden = !!step;
    spread.hidden = !step;
    if (!step) {
      pauseView();
      live.textContent = word("open");
    } else view?.wake();
  }
  function go(to) {
    if (!active || proof.open || to === step || turn) return;
    const keyboard =
      book.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
    closeMenu();
    clearTimeout(dormant);
    const arr = [];
    let timer = 0,
      ring;
    function finish() {
      if (!turn || turn.finish !== finish) return;
      clearTimeout(timer);
      turn = null;
      arr.forEach((a) => a.cancel());
      ring?.remove();
      show(to);
      if (keyboard) (to ? exit : cover).focus({ preventScroll: true });
    }
    turn = { finish };
    root.dataset.busy = "1";
    drag = null;
    cover.hidden = intro.hidden = spread.hidden = false;
    if (to) {
      posterFor(current);
      populate();
      display(current, false);
    } else view?.freeze(true);
    if (reduce.matches) {
      finish();
      return;
    }
    const ms = to ? 745 : 540;
    const fx = (el, frames, easing = to ? curve(6.45, 0.884) : curve(6, 0.929, true)) => {
      const a = el.animate(frames, {
        duration: ms,
        easing,
        fill: "both",
        direction: to ? "normal" : "reverse",
      });
      arr.push(a);
    };
    // Measure before the cover scales. The outer rim in the 1086 × 1448 source
    // is centered at (583, 890), radius 271. Both layouts use the same crop.
    const frame = book.getBoundingClientRect();
    const face = cover.getBoundingClientRect();
    const photo = cover.querySelector("img").getBoundingClientRect();
    const cx = photo.left + photo.width * (583 / 1086);
    const cy = photo.top + photo.height * (890 / 1448);
    const rim = photo.width * (271 / 1086);
    const x = cx - frame.left, y = cy - frame.top;
    const irisCenter = x + "px " + y + "px";
    cover.style.transformOrigin = (cx - face.left) + "px " + (cy - face.top) + "px";
    spread.style.transformOrigin = irisCenter;
    fx(cover, [
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(1.13)", opacity: 0.79, offset: 0.24 },
      { transform: "scale(1.52)", opacity: 0, offset: 0.53 },
      { transform: "scale(1.52)", opacity: 0 },
    ]);
    fx(intro, [
      { opacity: 1, translate: "0" },
      { opacity: 0, translate: compact.matches ? "0" : "-6% 0", offset: 0.49 },
      { opacity: 0, translate: compact.matches ? "0" : "-6% 0" },
    ]);
    const radius = Math.hypot(Math.max(x, frame.width - x), Math.max(y, frame.height - y)) + 2;
    ring = document.createElement("div");
    ring.className = "se-ring";
    book.append(ring);
    ring.style.left = x + "px";
    ring.style.top = y + "px";
    ring.style.width = radius * 2 + "px";
    const steps = [0, 0.035, 0.12, 0.32, 0.64, 0.88, 1].map((t) => rim + (radius - rim) * t),
      ticks = [0, 0.17, 0.28, 0.41, 0.63, 0.835, 1];
    fx(
      spread,
      steps.map((r, i) => ({
        clipPath: "circle(" + r + "px at " + irisCenter + ")",
        opacity: [0, 0.26, 0.82, 1, 1, 1, 1][i],
        offset: ticks[i],
      })),
    );
    fx(
      ring,
      steps.map((r, i) => ({
        transform: "translate(-50%,-50%) scale(" + r / radius + ")",
        opacity: [0, 0.65, 0.95, 0.65, 0.45, 0.12, 0][i],
        offset: ticks[i],
      })),
    );
    fx(inside(".se-art"), [
      { scale: "1.105", opacity: 0.6 },
      { scale: "1.08", opacity: 0.85, offset: 0.38 },
      { scale: "1", opacity: 1 },
    ]);
    fx(
      inside(".se-z30"),
      [
        { translate: "13% 0", opacity: 0 },
        { translate: "9% 0", opacity: 0, offset: 0.21 },
        { translate: "0 0", opacity: 1 },
      ],
      to ? curve(8, 0.74) : curve(6, 0.92, true),
    );
    timer = setTimeout(finish, ms + 300);
    Promise.all(arr.map((a) => a.finished.catch(() => null))).then(finish);
  }
  cover.onclick = intro.onclick = () => go(1);
  exit.onclick = () => go(0);
  window.addEventListener("keydown", (e) => {
    if (!proof.open && !root.contains(e.target)) {
      if (e.target !== document.body || root.getBoundingClientRect().top > innerHeight * 0.5 ||
          root.getBoundingClientRect().bottom < innerHeight * 0.5) return;
    }
    if (!active || proof.open || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || turn) return;
    if (e.key === "Escape" && !menu.hidden && !menu.inert) {
      e.preventDefault();
      return closeMenu(true);
    }
    if (!menu.hidden && !menu.inert) return;
    if (e.key === "Escape" || e.key === "Home") {
      e.preventDefault();
      return go(0);
    }
    if (step === 1 && ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      move(["ArrowDown", "ArrowRight"].includes(e.key) ? 1 : -1);
    } else if (!step && (e.key === "ArrowRight" || (e.key === "Enter" && !e.target.closest("button,a")))) {
      e.preventDefault();
      go(1);
    }
  });
  function open() {
    if (active) return;
    active = true;
    if (!navigator.connection?.saveData) posterFor(current, "low");
    clearTimeout(dormant);
    if (!indices(season).length) season = "all";
    setLanguage(document.documentElement.lang);
    if (step === 1) {
      populate();
      spread.hidden = false;
      display(current, false);
    }
    show(step);
  }
  function close() {
    if (active) {
      if (proof.open) proof.close();
      closeMenu();
      active = false;
      if (turn) turn.finish();
      pauseView();
      drag = null;
    }
    document.title = "Shawn Pang’s Blog · Visual Language";
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      view?.wake();
      view?.warm();
    }
  });
  return { open, close, setLanguage, home: () => go(0) };
})();
