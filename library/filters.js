// Use the actual proportions of the layout, with a constant area for the frames.
function formatIcon(value) {
  const icon = document.createElement("span");
  icon.className = "format-icon";
  icon.setAttribute("aria-hidden", "true");
  if (!value) {
    icon.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3H3v4m14-4h4v4M3 17v4h4m10 0h4v-4"/><path class="active-fill" d="M14.417 7.800L14.772 7.801L15.150 7.813L15.556 7.879L15.916 8.084L16.121 8.444L16.187 8.850L16.199 9.228L16.200 9.582L16.200 14.417L16.199 14.772L16.187 15.150L16.121 15.556L15.916 15.916L15.556 16.121L15.150 16.187L14.772 16.199L14.417 16.200L9.582 16.200L9.228 16.199L8.850 16.187L8.444 16.121L8.084 15.916L7.879 15.556L7.813 15.150L7.801 14.772L7.800 14.417L7.800 9.582L7.801 9.228L7.813 8.850L7.879 8.444L8.084 8.084L8.444 7.879L8.850 7.813L9.228 7.801L9.582 7.800Z"/></svg>';
  } else if (value === "A4") {
    icon.innerHTML =
      '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"><path class="active-fill" d="M5.4 2.7h8.35l4.85 4.85V21.3H5.4Z"/><path d="M13.75 2.7v4.85h4.85" fill="white"/></svg>';
  } else {
    const item = layouts.find((entry) => entry.ratio === value);
    const aspect = item.width / item.height;
    const frame = document.createElement("span");
    frame.className = "format-mark";
    frame.style.setProperty("--aspect", aspect);
    frame.style.setProperty("--format-width", Math.min(1.8, 1.17 * Math.sqrt(aspect), 1.55 * aspect) + "em");
    icon.append(frame);
  }
  return icon;
}
// The collection filters are independent of the site's display language and global search.
const filterBar = $("#library-filters");
const chosenFilter = { Type: "", Layout: "" };
const ratios = layoutRatios(layouts);
function arrangeLayouts(ratio) {
  if ((layoutGrid.dataset.ratio || "") === ratio) return;
  const columns = filteredColumns(layoutColumns, ratio);
  columns.forEach((column, i) => {
    layoutGrid.children[i].replaceChildren(...column.map((item) => item.tile));
  });
  layoutGrid.dataset.ratio = ratio;
  layoutGrid.scrollTop = 0;
}
function syncFilters() {
  const value = chosenFilter[selected];
  for (const button of filterBar.children)
    button.setAttribute("aria-pressed", String(button.dataset.filter === value));
  if (selected === "Layout") arrangeLayouts(value);
  if (selected === "Type") {
    for (const card of typeGrid.children) card.hidden = !!value && card.dataset.specimen !== value;
    fitSpecimens();
  }
}
function renderFilters() {
  filterBar.hidden = selected !== "Type" && selected !== "Layout";
  if (filterBar.hidden) return;
  const isType = selected === "Type";
  filterBar.dataset.group = selected;
  filterBar.setAttribute("aria-label", text(isType ? "specimenLanguage" : "layoutFormat"));
  const options = isType
    ? specimenGroups.map(({ code, label }) => [code, label[libraryLanguage] || label.en])
    : ratios.map((ratio) => [ratio, ratio]);
  options.unshift(["", text("all")]);
  filterBar.replaceChildren(
    ...options.map(([value, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.filter = value;
      if (isType) {
        const total = document.createElement("sup");
        total.textContent = value
          ? specimenGroups.find((group) => group.code === value).keys.length
          : specimenFaces.length;
        total.setAttribute("aria-hidden", "true");
        button.append(label, total);
      } else {
        button.append(formatIcon(value), label);
      }
      button.setAttribute("aria-controls", isType ? typeGrid.id : layoutGrid.id);
      button.onclick = () => {
        if (chosenFilter[selected] === value) return;
        chosenFilter[selected] = value;
        if (isType) typeGrid.scrollTop = 0;
        syncFilters();
        $("#active-name").textContent = activeName();
      };
      return button;
    }),
  );
  syncFilters();
}

const tones = [
  ["", "All", "全部", "全部", ["#95ADB9", "#A18571", "#3D434F"]],
  ["warm", "Warm", "暖调", "暖調", ["#A18571", "#7E4D14", "#4F2C08"]],
  ["cool", "Cool", "冷调", "冷調", ["#95ADB9", "#779BBB", "#3B465A"]],
  ["neutral", "Neutral", "中性", "中性", ["#C9CAC5", "#989586", "#716D6E"]],
];
const paletteTone = ["warm", "neutral", "cool", "cool", "warm", "cool", "neutral"];

const toneBar = $("#color-filters");
let tone = "";
const filteredPalettes = () => (tone ? entries.filter((_, i) => paletteTone[i] === tone) : entries);
for (const [key, , , , swatches] of tones) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.tone = key;
  button.setAttribute("aria-controls", deck.id);
  const icon = document.createElement("span");
  icon.className = "swatch-fan";
  icon.setAttribute("aria-hidden", "true");
  for (const shade of swatches) {
    const leaf = document.createElement("i");
    leaf.style.backgroundColor = shade;
    icon.append(leaf);
  }
  button.append(icon, document.createElement("span"));
  button.onclick = () => {
    if (tone === key) return;
    tone = key;
    position = 0;
    render();
  };
  toneBar.append(button);
}
toneBar.addEventListener("keydown", moveSelection);
function renderCollections() {
  const locale = libraryLanguage === "en" ? 1 : libraryLanguage === "zh-Hans" ? 2 : 3;
  toneBar.hidden = selected !== "Color";
  if (!toneBar.hidden) {
    toneBar.setAttribute("aria-label", ["", "Palette tone", "色调", "色調"][locale]);
    tones.forEach((g, i) => {
      const b = toneBar.children[i];
      b.lastChild.textContent = g[locale];
      b.setAttribute("aria-pressed", String(g[0] === tone));
    });
  }
  cmf.show(selected === "CMF", libraryLanguage);
  naturalAtlas.show(selected === "Motion", libraryLanguage);
}
