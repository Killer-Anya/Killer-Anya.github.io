let specimenLanguage = "en";
let typeGrid = document.querySelector("#type-grid");
// Group by the displayed specimen, not every script the installed font supports.
const specimenGroups = [
  {
    code: "en",
    label: { en: "English", "zh-Hans": "英文", "zh-Hant": "英文" },
    keys: ["inter", "source-serif", "great", "ital"],
  },
  { code: "zh", label: { en: "中文" }, keys: ["han-sans", "han-serif", "zhi"] },
];
let chineseCopy = {
  hans: {
    lang: "zh-Hans-CN",
    hero: "龙",
    primary: "永东国",
    secondary: "酬爱郁灵鹰袋",
    phrase: "南去经三国，东来过五湖。",
    punctuation: "。，、；：？！“”「」【】",
  },
  hant: {
    lang: "zh-Hant-HK",
    hero: "龍",
    primary: "永東國",
    secondary: "酬愛鬱靈鷹袋",
    phrase: "南去經三國，東來過五湖。",
    punctuation: "。，、；：？！「」『』【】",
  },
};
const specimenFaces = specimenGroups.flatMap(({ code, keys }) =>
  keys.map((key, i) => ({
    ...typefaces.find((face) => face.key === key),
    specimen: code,
    number: i + 1,
  })),
);
let familyLoads = /* @__PURE__ */ new Map();
let weightNames = { 300: "Light", 400: "Regular", 700: "Bold" };
function specimenElement(tag, cls, content) {
  const el = document.createElement(tag);
  el.className = cls;
  if (content !== void 0) el.textContent = content;
  return el;
}
function fitSpecimens() {
  if (typeGrid.hidden) return;
  for (const line of typeGrid.querySelectorAll(".type-tile:not([hidden]) .type-line")) {
    line.style.letterSpacing = "";
    line.style.fontSize = "";
    const available = line.parentElement.clientWidth;
    const textRange = document.createRange();
    textRange.selectNodeContents(line);
    const needed = textRange.getBoundingClientRect().width;
    if (needed > available && available > 0)
      line.style.fontSize =
        ((parseFloat(getComputedStyle(line).fontSize) * available) / needed) * 0.99 + "px";
  }
}
new ResizeObserver(fitSpecimens).observe(typeGrid);
function availableWeight(family, weight, probe) {
  const descriptor = weight + ' 18px "' + family + '"';
  if (!familyLoads.has(descriptor)) {
    familyLoads.set(
      descriptor,
      document.fonts.load(descriptor, probe).then(
        (loaded) => loaded.length > 0,
        () => false,
      ),
    );
  }
  return familyLoads.get(descriptor);
}
async function loadSpecimen(face, card) {
  const body = card.querySelector(".type-body");
  const family = body.dataset.family;
  const weights = face.category === "Script" ? [400] : [300, 400, 700];
  const probe = body.lang ? body.querySelector(".type-aa").textContent + "中" : "Bb";
  body.style.setProperty("--sample-font", '"' + family + '",' + body.dataset.fallback);
  const loaded = (await Promise.all(weights.map((weight) => availableWeight(family, weight, probe)))).every(
    Boolean,
  );
  if (!card.isConnected) return;
  if (!loaded) {
    card.querySelector(".type-status").textContent =
      specimenLanguage === "en"
        ? "Fallback preview"
        : specimenLanguage === "zh-Hant"
          ? "替代字形"
          : "替代字形";
  }
  fitSpecimens();
}
let fontVisibility = new IntersectionObserver(
  (entries2) => {
    for (const entry of entries2) {
      if (!entry.isIntersecting) continue;
      const card = entry.target;
      fontVisibility.unobserve(card);
      loadSpecimen(
        specimenFaces.find((face) => face.key === card.dataset.key),
        card,
      );
    }
  },
  { root: typeGrid, rootMargin: "150px" },
);
function fontAction(face) {
  const link = specimenElement("a", "type-site");
  const file = specimenLanguage === "zh-Hant" && face.downloadHant ? face.downloadHant : face.download;
  const action = file
    ? specimenLanguage === "en"
      ? "Download font"
      : specimenLanguage === "zh-Hant"
        ? "下載字體"
        : "下载字体"
    : specimenLanguage === "en"
      ? "Get a license"
      : specimenLanguage === "zh-Hant"
        ? "取得官方授權"
        : "获取官方授权";
  link.href = file || face.website;
  if (file) {
    link.download = decodeURIComponent(file.split("/").pop());
  } else {
    link.target = "_blank";
  }
  link.rel = "noopener noreferrer";
  link.title = action + " · " + face.english;
  link.setAttribute("aria-label", link.title);
  const path = "M10 2.5v10m-4-4 4 4 4-4M3.5 13v3.5h13V13";
  link.innerHTML =
    '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    path +
    '"/></svg>';
  return link;
}
function renderSpecimens(language) {
  specimenLanguage = language;
  const previousScroll = typeGrid.scrollTop;
  const traditional = specimenLanguage === "zh-Hant";
  const copy = traditional ? chineseCopy.hant : chineseCopy.hans;
  typeGrid.setAttribute(
    "aria-label",
    specimenLanguage === "en" ? "Typeface specimens" : traditional ? "字體樣張" : "字体样张",
  );
  fontVisibility.disconnect();
  const cards = specimenFaces.map((face) => {
    const chinese = face.specimen === "zh";
    const card = specimenElement("article", chinese ? "type-tile type-cn" : "type-tile");
    card.dataset.key = face.key;
    card.dataset.specimen = face.specimen;
    card.hidden = !!chosenFilter.Type && face.specimen !== chosenFilter.Type;
    card.dataset.kind = face.category;
    card.tabIndex = -1;
    card.setAttribute("aria-label", face.name);
    const sheet = specimenElement("div", "type-sheet");
    const head = specimenElement("header", "type-head");
    const name = specimenElement("h2", "", face.english);
    head.append(fontAction(face), name);
    const body = specimenElement("div", "type-body");
    const sans = traditional
      ? '"PingFang HK","PingFang TC","Microsoft JhengHei",sans-serif'
      : '"PingFang SC","Microsoft YaHei",sans-serif';
    const serif = traditional ? '"Songti TC","PMingLiU",serif' : '"Songti SC",SimSun,serif';
    const fallback = {
      inter: "Arial,sans-serif",
      "source-serif": "Georgia,serif",
      great: '"Snell Roundhand",cursive',
      ital: '"Apple Chancery",cursive',
      "han-sans": sans,
      "han-serif": serif,
      zhi: traditional ? '"Kaiti TC","DFKai-SB",serif' : '"Kaiti SC",KaiTi,serif',
    };
    if (chinese) body.lang = copy.lang;
    body.dataset.family =
      face.english === "Inter"
        ? "SeasonInter"
        : "VLL " + face.english + (face.downloadHant && traditional ? " HK" : "");
    body.dataset.fallback = fallback[face.key];
    body.style.setProperty("--sample-font", fallback[face.key]);
    const left = specimenElement("div", "type-left");
    const weights = specimenElement("div", "type-weights");
    const script = face.category === "Script";
    [300, 400, 700].forEach((weight, i) => {
      const sample = specimenElement("span", "type-weight", chinese ? "中" : "Bb");
      sample.style.fontWeight = script ? "400" : String(weight);
      sample.title = script
        ? i === 0
          ? "Regular"
          : (i === 1 ? "Medium" : "Bold") + " (simulated)"
        : weightNames[weight] + " · " + weight;
      if (script && i) {
        sample.classList.add("sim-" + i);
        const note = specimenElement(
          "small",
          "",
          specimenLanguage === "en" ? "Sim." : specimenLanguage === "zh-Hant" ? "模擬" : "模拟",
        );
        note.style.webkitTextStroke = "0";
        sample.append(note);
      }
      weights.append(sample);
    });
    left.append(specimenElement("div", "type-aa", chinese ? copy.hero : "Aa"), weights);
    const right = specimenElement("div", "type-right");
    if (chinese) {
      for (const [cls, sample] of [
        ["cn-primary", copy.primary],
        ["cn-secondary", copy.secondary],
        ["cn-phrase", copy.phrase],
        ["cn-punctuation", copy.punctuation],
        ["cn-digits", "0123456789"],
      ])
        right.append(specimenElement("span", cls + " type-line", sample));
    } else {
      for (const [cls, sample] of [
        ["type-word", "Hamburgefontsiv"],
        ["type-letters", "ABCDEFGHIJKLMNOPQRSTUVWXYZ"],
        ["type-letters", "abcdefghijklmnopqrstuvwxyz"],
        ["type-sentence", "The quick brown fox jumps over the lazy dog."],
      ]) {
        right.append(specimenElement("span", cls + " type-line", sample));
      }
      const marks = specimenElement("div", "type-marks");
      marks.append(specimenElement("span", "", "0123456789"), specimenElement("span", "", "! @#¥%…&* ( )"));
      right.append(marks);
    }
    body.append(left, right);
    const foot = specimenElement("footer", "type-foot");
    foot.append(
      specimenElement("span", "", face.category),
      specimenElement("span", "type-status"),
      specimenElement("span", "", String(face.number).padStart(2, "0")),
    );
    if (face.key === "zhi" && traditional) {
      foot.querySelector(".type-status").textContent = "簡體字庫";
      foot.querySelector(".type-status").title = "志莽行書只有 Regular；字庫未收錄的繁體字使用系統後備字形。";
    }
    sheet.append(head, body, foot);
    card.append(sheet);
    return card;
  });
  typeGrid.replaceChildren(...cards);
  typeGrid.scrollTop = previousScroll;
  cards.forEach((card) => fontVisibility.observe(card));
}
