// 样片不响应点击。只有右下角链接会下载独立的 Blender 材质。
const cmf = (() => {
  const grid = document.querySelector("#cmf-grid");
  const filters = document.querySelector("#cmf-filters");
  const materials = materialCatalog;
  const preview = (id) => "library/cmf/previews/" + id + ".webp";
  const group = (key) => materialGroups.find((row) => row[0] === key);
  let locale = 0,
    category = "all";
  const name = (m) => m.names[locale];
  const count = () => grid.childElementCount + [" materials", " 种材质", " 種材質"][locale];

  for (const m of materials) {
    m.fields = [
      ...m.names,
      ...group(m.group).slice(1, 4),
      m.tags,
      m.id,
      "CMF",
      "Material",
      "Blender",
      "材质",
      "材質",
    ].filter(Boolean);
  }

  function createFilters() {
    for (const [key, , , , image] of materialGroups) {
      const button = document.createElement("button");
      const icon = document.createElement("i");
      icon.setAttribute("aria-hidden", "true");
      if (image) icon.style.backgroundImage = "url(" + preview(image) + ")";
      else
        for (const id of ["walnut", "wool", "brass", "celadon"]) {
          const part = document.createElement("span");
          part.style.backgroundImage = "url(" + preview(id) + ")";
          icon.append(part);
        }
      button.type = "button";
      button.dataset.material = key;
      button.setAttribute("aria-controls", grid.id);
      button.append(icon, document.createElement("span"));
      button.onclick = () => select(key);
      filters.append(button);
    }
    filters.addEventListener("keydown", moveSelection);
  }

  function card(m) {
    const tile = document.createElement("figure");
    tile.className = "cmf-card";
    tile.dataset.id = m.id;
    const img = new Image();
    img.src = preview(m.id);
    img.alt = "";
    img.decoding = "async";
    const caption = document.createElement("figcaption");
    const title = document.createElement("b");
    title.textContent = name(m);
    const link = document.createElement("a");
    link.href = "library/cmf/packs/" + m.group + "/" + m.id + ".blend";
    link.download = m.id + ".blend";
    link.title = ["Download", "下载", "下載"][locale] + " " + name(m) + " · Blender (.blend)";
    link.setAttribute("aria-label", link.title);
    link.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>';
    caption.append(title, link);
    tile.append(img, caption);
    return tile;
  }

  function select(key, reset = true) {
    category = key;
    for (const button of filters.children) {
      const id = button.dataset.material;
      button.lastElementChild.textContent = group(id)[locale + 1];
      button.setAttribute("aria-pressed", String(id === key));
    }
    const shown = materials.filter((m) => key === "all" || m.group === key);
    grid.replaceChildren(...shown.map(card));
    if (reset) grid.scrollTop = 0;
    document.querySelector("#active-name").textContent = count();
  }
  function show(on, lang) {
    locale = ["en", "zh-Hans", "zh-Hant"].indexOf(lang);
    grid.hidden = filters.hidden = !on;
    if (!on) return;
    if (!filters.children.length) createFilters();
    filters.setAttribute("aria-label", ["Material categories", "材质分类", "材質分類"][locale]);
    grid.setAttribute("aria-label", ["Blender materials", "Blender 材质", "Blender 材質"][locale]);
    select(category, false);
  }
  function reveal(m) {
    select(m.group);
    const link = grid.querySelector('[data-id="' + m.id + '"] a');
    link.focus({ preventScroll: true });
    link.closest("figure").scrollIntoView({ block: "center" });
  }
  return { materials, name, count, show, reveal };
})();
