const naturalAtlas = (() => {
  const grid = document.querySelector("#motion-grid"),
    bar = document.querySelector("#motion-filters");
  const definitions = motionCatalog;
  let category = 0,
    locale = 0,
    shown = false,
    frame = 0,
    last = 0;
  const visible = new Set();
  const name = (m) => [m.en, m.cn, m.tw][locale];
  const defaults = (m) => ({ kind: m.kind, ...Object.fromEntries(m.params.map((d) => [d.key, d.def])) });
  const count = () =>
    grid.querySelectorAll(".motion-card:not([hidden])").length + [" motions", " 种动效", " 種動效"][locale];
  const traditional = {
    风: "風",
    势: "勢",
    扰: "擾",
    动: "動",
    数: "數",
    个: "個",
    随: "隨",
    机: "機",
    种: "種",
    热: "熱",
    电: "電",
    强: "強",
    调: "調",
    节: "節",
    参: "參",
    复: "複",
    制: "製",
    关: "關",
    闭: "閉",
    击: "擊",
    时: "時",
    码: "碼",
    载: "載",
    显: "顯",
    轨: "軌",
    迹: "跡",
    暂: "暫",
    认: "認",
    项: "項",
    无: "無",
    纲: "綱",
    从: "從",
    头: "頭",
    线: "線",
    运: "運",
    当: "當",
    态: "態",
    进: "進",
    后: "後",
    开: "開",
    选: "選",
    径: "徑",
    环: "環",
    换: "換",
    画: "畫",
    为: "為",
    转: "轉",
    长: "長",
    层: "層",
    点: "點",
    类: "類",
    状: "狀",
  };
  const translate = (zh, en) =>
    locale === 0
      ? en
      : locale === 1
        ? zh
        : zh.replace(/[一-鿿]/g, (c) => traditional[c] || c).replaceAll("恢複", "恢復");
  const { panel, open } = createMotionLab({
    name,
    defaults,
    wake,
    languageCode: () => document.documentElement.lang,
    translate,
  });
  const paths = [
    "M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5z",
    "M3 8h10a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M4 16h10a2.6 2.6 0 1 1-2.6 2.6",
    "M2 7q2.5-3 5 0t5 0 5 0 5 0M2 12q2.5-3 5 0t5 0 5 0 5 0M2 17q2.5-3 5 0t5 0 5 0 5 0",
    "M12 22c-6 0-9-6-6.6-11.5.4 2.5 1.6 3.5 2.6 4C7 9 13 7 11 2c6 2 4 8 7 9.5l1-3C23 17 17.5 22 12 22ZM10 21c-2-3 2-5 2-7 3 3 4 5 2 7",
    "M14.5 2 4 14h7l-1.5 8L20 9.7h-7Z",
  ];
  function tick(ms) {
    frame = 0;
    if (!shown || document.hidden || panel.open || !visible.size) return;
    if (!last || ms - last >= 1000 / 25 - 1) {
      last = ms;
      for (const m of visible) {
        if (m.card.hidden) continue;
        if (!m.draw) {
          const canvas = m.card.querySelector("canvas");
          const size = Math.max(184, Math.min(340, Math.round(canvas.clientWidth * devicePixelRatio)));
          canvas.width = canvas.height = size;
          m.draw = createStudio(canvas);
          m.demo = makeExperiment(m.model, defaults(m));
          m.clock = createClock(m.demo, 1, m.phase, !reduce.matches);
        }
        m.draw(m.demo, m.clock.tick(ms), true);
      }
    }
    if (!reduce.matches) frame = requestAnimationFrame(tick);
  }
  function wake() {
    cancelAnimationFrame(frame);
    last = 0;
    for (const m of visible)
      if (m.clock) {
        m.clock.playing = !reduce.matches;
        m.clock.sync();
      }
    if (shown && !document.hidden && !panel.open) frame = requestAnimationFrame(tick);
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        const m = target.record;
        if (isIntersecting && intersectionRatio > 0) visible.add(m);
        else {
          visible.delete(m);
          if (m.draw) {
            m.phase = m.clock.time;
            m.demo = m.draw = m.clock = null;
          }
        }
      }
      wake();
    },
    { threshold: [0, 0.001] },
  );
  function build() {
    motionGroups.forEach(({ id }, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[i] + '"/></svg><span></span>';
      button.dataset.kind = id;
      button.setAttribute("aria-controls", grid.id);
      button.onclick = () => filter(i);
      bar.append(button);
    });
    bar.addEventListener("keydown", moveSelection);
    for (const m of definitions) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "motion-card";
      button.record = m;
      button.dataset.model = m.id;
      button.innerHTML = '<canvas aria-hidden="true"></canvas><span></span>';
      button.setAttribute("aria-haspopup", "dialog");
      button.onclick = () => open(m);
      grid.append(button);
      m.card = button;
      observer.observe(button);
    }
  }
  function filter(index, reset = true) {
    category = index;
    Array.from(bar.children).forEach((button, i) => {
      button.lastElementChild.textContent = motionGroups[i].names[locale];
      button.setAttribute("aria-pressed", String(i === index));
    });
    for (const m of definitions) {
      m.card.hidden = !!category && m.group !== category;
      m.card.lastElementChild.textContent = name(m);
    }
    if (reset) grid.scrollTop = 0;
    document.querySelector("#active-name").textContent = count();
    wake();
  }
  function show(on, lang) {
    locale = ["en", "zh-Hans", "zh-Hant"].indexOf(lang);
    shown = on;
    bar.hidden = grid.hidden = !on;
    if (!on) return wake();
    if (!bar.children.length) build();
    bar.setAttribute("aria-label", ["Motion categories", "动效分类", "動效分類"][locale]);
    grid.setAttribute("aria-label", ["Natural motion", "自然运动", "自然運動"][locale]);
    filter(category, false);
  }
  function reveal(m) {
    filter(m.group);
    m.card.focus({ preventScroll: true });
    m.card.scrollIntoView({ block: "center" });
  }
  reduce.addEventListener("change", wake);
  return { definitions, name, show, reveal, count, panel };
})();
