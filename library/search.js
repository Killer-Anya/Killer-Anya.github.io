const searchField = $("#search");
const clearSearch = $("#clear-search");
function resetSearch() {
  searchField.value = "";
  searchField.focus({ preventScroll: true });
  showResults();
}
clearSearch.onclick = resetSearch;
$(".lookup").addEventListener("click", (event) => {
  if (!event.target.closest("button,input")) searchField.focus();
});
document.addEventListener("keydown", (event) => {
  if (
    naturalAtlas.panel.open ||
    event.key !== "/" ||
    event.isComposing ||
    event.defaultPrevented ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    $("#about").hidden ||
    event.target.isContentEditable ||
    event.target.closest("input,textarea,select")
  )
    return;
  event.preventDefault();
  searchField.focus({ preventScroll: true });
  searchField.scrollIntoView({ block: "center", behavior: reduce.matches ? "instant" : "smooth" });
  searchField.select();
});
let catalog = {
  Color: entries,
  Type: typefaces,
  Layout: layouts,
  Motion: naturalAtlas.definitions,
  CMF: cmf.materials,
};
let index = entries
  .map((e, i) => ({
    group: "Color",
    i,
    name: e.title.split(",")[0],
    fields: [
      e.title,
      ...e.keywords,
      e.id,
      e.date.replace("-", "."),
      e.date,
      ...e.moods,
      ...e.tags,
      ...e.colors.flatMap((c) => [c.hex, c.role]),
      "Color",
      "色彩",
      "配色",
      "摄影",
      "攝影",
      "内蒙古",
      "內蒙古",
      "呼伦贝尔",
      "呼倫貝爾",
    ],
  }))
  .concat(
    typefaces.map((f, i) => ({
      group: "Type",
      i,
      name: f.name,
      fields: [
        f.english,
        f.category,
        f.publisher,
        f.license,
        ...f.languages,
        ...f.keywords.split(" "),
        "Type",
        "字体",
        "字體",
      ],
    })),
  );
layouts.forEach((item, i) => {
  index.push({
    group: "Layout",
    i,
    name: item.en,
    fields: [item.en, item.zh, item.hant, item.id, item.ratio, "Layout", "版式", "排版", "线框", "線框"],
  });
});
cmf.materials.forEach((m, i) => index.push({ group: "CMF", i, name: m.names[0], fields: m.fields }));
naturalAtlas.definitions.forEach((m, i) => index.push({ group: "Motion", i, name: m.en, fields: m.fields }));
function patternFor(query) {
  const escapeChar = (char) => ("^$.*+?()[]{}|\\".includes(char) ? "\\" + char : char);
  const parts = query.split(/(\s*[-–—]\s*|\s+)/u);
  return new RegExp(
    parts
      .map((part, i) =>
        i % 2 ? (/[-–—]/.test(part) ? "\\s*[-–—]\\s*" : "\\s+") : Array.from(part, escapeChar).join(""),
      )
      .join(""),
    "giu",
  );
}
function highlight(label2, pattern) {
  const result = document.createDocumentFragment();
  let start = 0;
  for (const match of label2.matchAll(pattern)) {
    result.append(label2.slice(start, match.index));
    const mark = document.createElement("mark");
    mark.textContent = match[0];
    result.append(mark);
    start = match.index + match[0].length;
  }
  result.append(label2.slice(start));
  return result;
}
function openResult(hit) {
  selected = hit.group;
  position = hit.i;
  if (selected === "CMF") {
    render();
    cmf.reveal(cmf.materials[hit.i]);
    return;
  }
  if (selected === "Motion") {
    render();
    naturalAtlas.reveal(naturalAtlas.definitions[hit.i]);
    return;
  }
  if (selected === "Color" && tone) {
    const localIndex = filteredPalettes().indexOf(entries[hit.i]);
    if (localIndex < 0) tone = "";
    else position = localIndex;
  }
  // A global search hit must stay reachable even after narrowing the grid.
  if (chosenFilter[selected]) {
    const target =
      selected === "Layout"
        ? layouts[hit.i].ratio
        : specimenFaces.find((face) => face.key === typefaces[hit.i].key)?.specimen;
    if (chosenFilter[selected] !== target) chosenFilter[selected] = "";
  }
  render();
  if (selected === "Layout") {
    const tile = layouts[hit.i].tile;
    tile.focus({ preventScroll: true });
    tile.scrollIntoView({ block: "center", inline: "nearest" });
    return;
  }
  const face = typefaces[hit.i];
  const dest2 =
    selected === "Type"
      ? (!typeGrid.hidden && typeGrid.querySelector('[data-key="' + face.key + '"]')) || typeGrid
      : deck;
  dest2.focus({ preventScroll: true });
  if (selected === "Type" || matchMedia("(max-width:740px)").matches)
    dest2.scrollIntoView({ block: "center" });
}
function showResults() {
  const list = $("#results"),
    query = $("#search").value.normalize("NFKC").trim(),
    status = $("#match-count");
  clearSearch.hidden = !searchField.value;
  list.replaceChildren();
  status.textContent = "";
  if (!query) return;
  const pattern = patternFor(query);
  const hits = [];
  for (const item of index) {
    const name =
      item.group === "CMF"
        ? cmf.name(cmf.materials[item.i])
        : item.group === "Motion"
          ? naturalAtlas.name(naturalAtlas.definitions[item.i])
          : item.group === "Layout"
            ? layoutName(layouts[item.i], libraryLanguage)
            : item.name;
    const offset = name.search(pattern);
    const context = offset < 0 ? item.fields.find((s) => s && s.search(pattern) >= 0) : "";
    if (offset >= 0 || context)
      hits.push({ item, name, context, priority: offset === 0 ? 0 : offset > 0 ? 1 : 2 });
  }
  hits.sort((a, b) => a.priority - b.priority);
  status.textContent =
    hits.length +
    (libraryLanguage === "en"
      ? hits.length === 1
        ? " match"
        : " matches"
      : libraryLanguage === "zh-Hans"
        ? " 项"
        : " 項");
  if (!hits.length) {
    const li = document.createElement("li");
    li.textContent = text("noMatches");
    list.append(li);
    return;
  }
  for (const { item, name, context } of hits) {
    const li = document.createElement("li"),
      button = document.createElement("button"),
      copy = document.createElement("span"),
      title = document.createElement("span"),
      group = document.createElement("small");
    copy.className = "match-copy";
    title.append(highlight(name, pattern));
    copy.append(title);
    if (context) {
      const detail = document.createElement("span");
      detail.className = "match-context";
      detail.append(highlight(context, pattern));
      copy.append(detail);
    }
    group.append(highlight(text(item.group), pattern));
    button.append(copy, group);
    button.onclick = () => openResult(item);
    li.append(button);
    list.append(li);
  }
}
$("#search").oninput = showResults;
$("#search").onkeydown = (e) => {
  if (e.isComposing) return;
  if (e.key === "ArrowDown") {
    $("#results button")?.focus();
    e.preventDefault();
  }
  if (e.key === "Enter") {
    $("#results button")?.click();
    e.preventDefault();
  }
  if (e.key === "Escape") {
    resetSearch();
  }
};
$("#results").onkeydown = (e) => {
  const opts = Array.from($("#results").querySelectorAll("button")),
    i = opts.indexOf(document.activeElement);
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    (
      opts[Math.max(-1, Math.min(opts.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))] || $("#search")
    ).focus();
  }
  if (e.key === "Escape") {
    resetSearch();
  }
};
