let layoutGrid = document.getElementById("layout-grid");
let layouts = layoutColumns.flat();
function mountLayouts() {
  const template = document.getElementById("layout-template");
  for (const column of layoutColumns) {
    const group = document.createElement("div");
    group.className = "layout-column";
    for (const item of column) {
      const tile = template.content.firstElementChild.cloneNode(true);
      const image = tile.querySelector("img");
      image.width = item.width;
      image.height = item.height;
      image.src = layoutSource(item.id);
      tile.href = image.src;
      tile.download = item.download;
      tile.id = "layout-" + item.id;
      tile.querySelector(".layout-format").textContent = item.ratio + " · ↓ SVG";
      item.tile = tile;
      group.append(tile);
    }
    layoutGrid.append(group);
  }
}
function layoutSource(id) {
  return "library/layout/svg/" + id + ".svg";
}
function layoutName(item, locale) {
  return locale === "en" ? item.en : locale === "zh-Hant" ? item.hant : item.zh;
}
function renderLayoutLabels(locale) {
  if (!layoutGrid.childElementCount) mountLayouts();
  layoutGrid.setAttribute(
    "aria-label",
    locale === "en" ? "Layout wireframes" : locale === "zh-Hant" ? "版式線框圖" : "版式线框图",
  );
  const downloadLabel = locale === "en" ? "Download SVG" : locale === "zh-Hant" ? "下載 SVG" : "下载 SVG";
  for (const item of layouts) {
    const title = layoutName(item, locale);
    item.tile.querySelector(".layout-name").textContent = title;
    item.tile.setAttribute("aria-label", [title, item.ratio, downloadLabel].join(" · "));
  }
}

function layoutRatios(items) {
  const ratios = new Set(items.map((item) => item.ratio).filter(Boolean));
  const aspect = (ratio) => {
    const [width, height] = ratio.split(":").map(Number);
    return width > 0 && height > 0 ? width / height : 0;
  };
  // Sort from landscape to portrait, then keep named formats such as A4.
  return [...ratios].sort((a, b) => aspect(b) - aspect(a));
}
// Restore the curated two-column arrangement when the filter is cleared.
function filteredColumns(columns, ratio) {
  if (ratio === "") return columns;

  const [left, right] = columns;
  const ordered = [];
  const rowCount = Math.max(left.length, right.length);
  for (let row = 0; row < rowCount; row += 1) {
    if (row < left.length && left[row].ratio === ratio) ordered.push(left[row]);
    if (row < right.length && right[row].ratio === ratio) ordered.push(right[row]);
  }

  const nextLeft = [];
  const nextRight = [];
  ordered.forEach((item, index) => {
    (index % 2 === 0 ? nextLeft : nextRight).push(item);
  });
  return [nextLeft, nextRight];
}
